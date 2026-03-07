function b64urlEncode(bytes){
  let s = btoa(String.fromCharCode(...bytes));
  return s.replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
async function hmacSign(secret, data){
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name:"HMAC", hash:"SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  return b64urlEncode(new Uint8Array(sig));
}

export async function onRequest(context){
  const { request, env } = context;
  const url = new URL(request.url);

  const corsHeaders = {
    "access-control-allow-origin": url.origin,
    "access-control-allow-methods": "POST,OPTIONS",
    "access-control-allow-headers": "content-type",
  };

  if(request.method === "OPTIONS"){
    return new Response(null, { status: 204, headers: corsHeaders });
  }
  if(request.method !== "POST"){
    return new Response(JSON.stringify({ error:"Method Not Allowed" }), {
      status: 405,
      headers: { "content-type":"application/json", ...corsHeaders }
    });
  }

  const adminEmail = (env.ADMIN_EMAIL || "").toString();
  const adminPass  = (env.ADMIN_PASSWORD || "").toString();
  const secret     = (env.SESSION_SECRET || "").toString();
  if(!adminEmail || !adminPass || !secret){
    return new Response(JSON.stringify({ error:"Server not configured" }), {
      status: 500,
      headers: { "content-type":"application/json", ...corsHeaders }
    });
  }

  let body;
  try{ body = await request.json(); }catch{ body = {}; }
  const email = (body.email || "").toString().trim();
  const password = (body.password || "").toString();

  if(email !== adminEmail || password !== adminPass){
    return new Response(JSON.stringify({ ok:false }), {
      status: 401,
      headers: { "content-type":"application/json", "cache-control":"no-store", ...corsHeaders }
    });
  }

  const exp = Math.floor(Date.now()/1000) + 60*60*12; // 12h
  const payload = b64urlEncode(new TextEncoder().encode(JSON.stringify({ exp, role:"admin" })));
  const sig = await hmacSign(secret, payload);
  const token = `${payload}.${sig}`;

  const cookie = [
    `yk_admin=${token}`,
    "Path=/",
    "HttpOnly",
    "Secure",
    "SameSite=Strict",
    "Max-Age=43200"
  ].join("; ");

  return new Response(JSON.stringify({ ok:true }), {
    status: 200,
    headers: { "content-type":"application/json", "set-cookie": cookie, "cache-control":"no-store", ...corsHeaders }
  });
}
