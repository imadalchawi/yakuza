export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);

  const corsHeaders = {
    "access-control-allow-origin": url.origin,
    "access-control-allow-methods": "GET,PUT,OPTIONS",
    "access-control-allow-headers": "content-type,x-admin-email,x-admin-password",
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
    const body = raw ? raw : JSON.stringify({ people: [] });
    return new Response(body, {
      status: 200,
      headers: { "content-type": "application/json", ...corsHeaders },
    });
  }

  if (request.method === "PUT") {
    // Require admin credentials (set as env vars on Pages)
    const adminEmail = (env.ADMIN_EMAIL || "").toString();
    const adminPassword = (env.ADMIN_PASSWORD || "").toString();

    const hdrEmail = (request.headers.get("x-admin-email") || "").toString();
    const hdrPass = (request.headers.get("x-admin-password") || "").toString();

    if (!adminEmail || !adminPassword || hdrEmail !== adminEmail || hdrPass !== adminPassword) {
      return new Response(JSON.stringify({ error: "Unauthorized" }), {
        status: 401,
        headers: { "content-type": "application/json", ...corsHeaders },
      });
    }

    let payload;
    try {
      payload = await request.json();
    } catch {
      return new Response(JSON.stringify({ error: "Invalid JSON" }), {
        status: 400,
        headers: { "content-type": "application/json", ...corsHeaders },
      });
    }

    const people = Array.isArray(payload?.people) ? payload.people : [];

    await KV.put(key, JSON.stringify({ people }));

    return new Response(JSON.stringify({ ok: true, count: people.length }), {
      status: 200,
      headers: { "content-type": "application/json", ...corsHeaders },
    });
  }

  return new Response(JSON.stringify({ error: "Method Not Allowed" }), {
    status: 405,
    headers: { "content-type": "application/json", ...corsHeaders },
  });
}
