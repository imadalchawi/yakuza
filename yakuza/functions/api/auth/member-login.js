function normalizeEmail(email){ return String(email||"").trim().toLowerCase(); }

function b64ToBytes(b64){
  const bin = atob(b64);
  return Uint8Array.from(bin, c => c.charCodeAt(0));
}
async function pbkdf2Hash(password, saltBytes, iterations){
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name:"PBKDF2", hash:"SHA-256", salt: saltBytes, iterations: Number(iterations)||150000 },
    keyMaterial,
    256
  );
  const hashBytes = new Uint8Array(bits);
  return btoa(String.fromCharCode(...hashBytes));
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

  const KV = env.YAKUZA_KV;
  if(!KV){
    return new Response(JSON.stringify({ error:"KV missing" }), {
      status: 500,
      headers: { "content-type":"application/json", ...corsHeaders }
    });
  }

  let body;
  try{ body = await request.json(); }catch{ body = {}; }
  const email = normalizeEmail(body.email);
  const password = String(body.password || "");
  if(!email || !password){
    return new Response(JSON.stringify({ ok:false }), { status: 400, headers: { "content-type":"application/json", ...corsHeaders }});
  }

  const key = "yakuzagang:data:v1";
  const raw = await KV.get(key);
  const data = raw ? JSON.parse(raw) : { people: [] };
  const people = Array.isArray(data.people) ? data.people : [];

  const idx = people.findIndex(p => normalizeEmail(p?.auth?.email) === email);
  if(idx < 0) return new Response(JSON.stringify({ ok:false }), { status: 401, headers: { "content-type":"application/json", ...corsHeaders }});

  const person = people[idx];
  const auth = person.auth || {};
  // If hashed
  if(auth.hashB64 && auth.saltB64){
    const hash = await pbkdf2Hash(password, b64ToBytes(auth.saltB64), auth.iterations || 150000);
    if(hash !== auth.hashB64){
      return new Response(JSON.stringify({ ok:false }), { status: 401, headers: { "content-type":"application/json", ...corsHeaders }});
    }
    return new Response(JSON.stringify({ ok:true, memberId: person.id, name: person.name }), { status: 200, headers: { "content-type":"application/json", "cache-control":"no-store", ...corsHeaders }});
  }

  // Legacy plaintext support (if stored)
  if(auth.password){
    if(String(auth.password) !== password){
      return new Response(JSON.stringify({ ok:false }), { status: 401, headers: { "content-type":"application/json", ...corsHeaders }});
    }
    // Migrate to hash
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iterations = 150000;
    const hashB64 = await pbkdf2Hash(password, salt, iterations);
    const saltB64 = btoa(String.fromCharCode(...salt));
    people[idx].auth = { email, hashB64, saltB64, iterations };
    await KV.put(key, JSON.stringify({ people }));
    return new Response(JSON.stringify({ ok:true, memberId: person.id, name: person.name }), { status: 200, headers: { "content-type":"application/json", "cache-control":"no-store", ...corsHeaders }});
  }

  // No password saved
  return new Response(JSON.stringify({ ok:false }), { status: 401, headers: { "content-type":"application/json", ...corsHeaders }});
}
