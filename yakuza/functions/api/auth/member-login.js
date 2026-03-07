function b64ToBytes(b64){
  const bin = atob(b64);
  return Uint8Array.from(bin, c => c.charCodeAt(0));
}
function normalizeEmail(email){
  return String(email||"").trim().toLowerCase();
}
async function pbkdf2Hash(password, saltB64, iterations){
  const enc = new TextEncoder();
  const salt = b64ToBytes(saltB64);
  const keyMaterial = await crypto.subtle.importKey("raw", enc.encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits(
    { name:"PBKDF2", hash:"SHA-256", salt, iterations: Number(iterations)||150000 },
    keyMaterial,
    256
  );
  const hashBytes = new Uint8Array(bits);
  return btoa(String.fromCharCode(...hashBytes));
}
function safePerson(person){
  const { auth, ...rest } = person || {};
  return rest;
}

export async function onRequestPost({ request, env }) {
  const KV = env.YAKUZA_KV;
  if(!KV) return new Response("KV missing", { status: 500 });

  const body = await request.json().catch(()=> ({}));
  const email = normalizeEmail(body.email);
  const password = String(body.password||"");
  if(!email || !password) return new Response("Bad Request", { status: 400 });

  const key="yakuzagang:data:v1";
  const raw = await KV.get(key);
  const data = raw ? JSON.parse(raw) : { people: [] };
  const people = Array.isArray(data.people) ? data.people : [];

  const person = people.find(p => normalizeEmail(p?.auth?.email) === email);
  if(!person || !person.auth) return new Response("Invalid credentials", { status: 401 });

  // If legacy plaintext password exists (auth.password), accept it and migrate.
  if(person.auth.password && person.auth.password === password){
    // migrate to hash
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const saltB64 = btoa(String.fromCharCode(...salt));
    const iterations = 150000;
    const hashB64 = await pbkdf2Hash(password, saltB64, iterations);
    person.auth = { email, hashB64, saltB64, iterations };
    await KV.put(key, JSON.stringify({ people }));
    return new Response(JSON.stringify({ ok:true, memberId: person.id, name: person.name }), {
      status: 200,
      headers: { "content-type":"application/json", "cache-control":"no-store" }
    });
  }

  if(!person.auth.hashB64 || !person.auth.saltB64){
    return new Response("Invalid credentials", { status: 401 });
  }
  const hash = await pbkdf2Hash(password, person.auth.saltB64, person.auth.iterations);
  if(hash !== person.auth.hashB64){
    return new Response("Invalid credentials", { status: 401 });
  }

  return new Response(JSON.stringify({ ok:true, memberId: person.id, name: person.name }), {
    status: 200,
    headers: { "content-type":"application/json", "cache-control":"no-store" }
  });
}
