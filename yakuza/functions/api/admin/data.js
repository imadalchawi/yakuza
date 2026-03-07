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
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name:"HMAC", hash:"SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  return b64urlEncode(new Uint8Array(sig));
}
async function verifyAdminSession(request, env){
  const secret = (env.SESSION_SECRET || "").toString();
  if(!secret) return false;
  const cookie = request.headers.get("Cookie") || "";
  const m = cookie.match(/(?:^|;\s*)yk_admin=([^;]+)/);
  if(!m) return false;
  const token = m[1];
  const parts = token.split(".");
  if(parts.length !== 2) return false;
  const [payloadB64, sig] = parts;
  const expected = await hmacSign(secret, payloadB64);
  if(expected !== sig) return false;

  let payload;
  try{ payload = JSON.parse(new TextDecoder().decode(b64urlDecode(payloadB64))); }
  catch { return false; }

  const now = Math.floor(Date.now()/1000);
  if(!payload.exp || now > payload.exp) return false;
  return true;
}

function normalizeEmail(email){ return String(email||"").trim().toLowerCase(); }

export async function onRequest(context){
  const { request, env } = context;
  const url = new URL(request.url);

  const corsHeaders = {
    "access-control-allow-origin": url.origin,
    "access-control-allow-methods": "GET,OPTIONS",
    "access-control-allow-headers": "content-type",
  };

  if(request.method === "OPTIONS"){
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  if(request.method !== "GET"){
    return new Response(JSON.stringify({ error:"Method Not Allowed" }), {
      status: 405,
      headers: { "content-type":"application/json", ...corsHeaders }
    });
  }

  const ok = await verifyAdminSession(request, env);
  if(!ok){
    return new Response(JSON.stringify({ error:"Unauthorized" }), {
      status: 401,
      headers: { "content-type":"application/json", "cache-control":"no-store", ...corsHeaders }
    });
  }

  const KV = env.YAKUZA_KV;
  const key = "yakuzagang:data:v1";
  const raw = await KV.get(key);
  const data = raw ? JSON.parse(raw) : { people: [] };
  const people = Array.isArray(data.people) ? data.people : [];

  const adminPeople = people.map(p => {
    const auth = p && p.auth ? p.auth : null;
    const email = auth && auth.email ? normalizeEmail(auth.email) : "";
    const hasPassword = !!(auth && (auth.hashB64 || auth.password));
    return { ...p, auth: { email, hasPassword } };
  });

  return new Response(JSON.stringify({ people: adminPeople }), {
    status: 200,
    headers: { "content-type":"application/json", "cache-control":"no-store", ...corsHeaders }
  });
}
