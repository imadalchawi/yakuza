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

function stripPrivate(person){
  const { auth, ...rest } = person || {};
  return rest;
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

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);

  const corsHeaders = {
    "access-control-allow-origin": url.origin,
    "access-control-allow-methods": "GET,PUT,OPTIONS",
    "access-control-allow-headers": "content-type",
  };

  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: corsHeaders });
  }

  const KV = env.YAKUZA_KV;
  if (!KV) {
    return new Response(JSON.stringify({ error: "KV binding YAKUZA_KV is missing" }), {
      status: 500,
      headers: { "content-type": "application/json", ...corsHeaders },
    });
  }

  const key = "yakuzagang:data:v1";

  if (request.method === "GET") {
    const raw = await KV.get(key);
    const data = raw ? JSON.parse(raw) : { people: [] };
    const people = Array.isArray(data.people) ? data.people : [];
    // Public: never expose auth
    return new Response(JSON.stringify({ people: people.map(stripPrivate) }), {
      status: 200,
      headers: { "content-type": "application/json", "cache-control":"no-store", ...corsHeaders },
    });
  }

  if (request.method === "PUT") {
    // Admin only: require HttpOnly session cookie
    const ok = await verifyAdminSession(request, env);
    if (!ok) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "content-type": "application/json", "cache-control":"no-store", ...corsHeaders },
      });
    }

    let payload;
    try { payload = await request.json(); }
    catch {
      return new Response(JSON.stringify({ error: "Invalid JSON" }), {
        status: 400,
        headers: { "content-type": "application/json", ...corsHeaders },
      });
    }

    const incoming = Array.isArray(payload?.people) ? payload.people : [];

    // Read current to preserve existing password hashes when admin leaves password blank
    const raw = await KV.get(key);
    const current = raw ? JSON.parse(raw) : { people: [] };
    const currentPeople = Array.isArray(current.people) ? current.people : [];
    const byId = new Map(currentPeople.map(p => [p.id, p]));

    const out = [];
    for(const p of incoming){
      const person = { ...p };
      if(person.auth && person.auth.email){
        const email = normalizeEmail(person.auth.email);
        const plain = String(person.auth.password || "");
        const prev = byId.get(person.id);
        if(plain.length > 0){
          const salt = crypto.getRandomValues(new Uint8Array(16));
          const iterations = 150000;
          const hashB64 = await pbkdf2Hash(plain, salt, iterations);
          const saltB64 = btoa(String.fromCharCode(...salt));
          person.auth = { email, hashB64, saltB64, iterations };
        } else if(prev && prev.auth && prev.auth.hashB64 && prev.auth.saltB64 && normalizeEmail(prev.auth.email) === email){
          // keep existing hash
          person.auth = { email, hashB64: prev.auth.hashB64, saltB64: prev.auth.saltB64, iterations: prev.auth.iterations || 150000 };
        } else if(prev && prev.auth && prev.auth.password && normalizeEmail(prev.auth.email) === email){
          // legacy plaintext stored previously; keep it (will migrate on member login)
          person.auth = { email, password: prev.auth.password };
        } else {
          // email only, no password
          person.auth = { email };
        }
      }
      out.push(person);
    }

    await KV.put(key, JSON.stringify({ people: out }));

    return new Response(JSON.stringify({ ok: true, count: out.length }), {
      status: 200,
      headers: { "content-type": "application/json", "cache-control":"no-store", ...corsHeaders },
    });
  }

  return new Response(JSON.stringify({ error: "Method Not Allowed" }), {
    status: 405,
    headers: { "content-type": "application/json", ...corsHeaders },
  });
}
