function b64urlEncode(bytes){
  let s = btoa(String.fromCharCode(...bytes));
  return s.replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
function b64urlDecode(str){
  str = str.replace(/-/g,'+').replace(/_/g,'/');
  while(str.length % 4) str += '=';
  const bin = atob(str);
  return Uint8Array.from(bin, c => c.charCodeAt(0));
}
async function hmacSign(secret, data){
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  return b64urlEncode(new Uint8Array(sig));
}
function parseJson(req){
  return req.json().catch(()=> ({}));
}

export async function onRequestPost({ request, env }) {
  const adminEmail = (env.ADMIN_EMAIL || "").toString();
  const adminPassword = (env.ADMIN_PASSWORD || "").toString();
  const secret = (env.SESSION_SECRET || "").toString();

  if(!adminEmail || !adminPassword){
    return new Response("Server not configured", { status: 500 });
  }
  if(!secret){
    return new Response("Missing SESSION_SECRET", { status: 500 });
  }

  const body = await parseJson(request);
  const email = (body.email || "").toString();
  const password = (body.password || "").toString();

  if(email !== adminEmail || password !== adminPassword){
    return new Response(JSON.stringify({ ok:false, error:"Invalid credentials" }), {
      status: 401,
      headers: { "content-type":"application/json", "cache-control":"no-store" }
    });
  }

  const now = Math.floor(Date.now()/1000);
  const exp = now + 60*60*12; // 12 hours
  const payload = JSON.stringify({ v:1, iat: now, exp });
  const payloadB64 = b64urlEncode(new TextEncoder().encode(payload));
  const sig = await hmacSign(secret, payloadB64);
  const token = `${payloadB64}.${sig}`;

  const cookie = [
    `yk_admin=${token}`,
    "Path=/",
    "HttpOnly",
    "Secure",
    "SameSite=Strict",
    `Max-Age=${60*60*12}`
  ].join("; ");

  return new Response(JSON.stringify({ ok:true, role:"admin" }), {
    status: 200,
    headers: {
      "content-type":"application/json",
      "set-cookie": cookie,
      "cache-control":"no-store"
    }
  });
}
