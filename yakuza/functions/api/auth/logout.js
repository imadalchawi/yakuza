export async function onRequest(context){
  const { request } = context;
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
  const cookie = [
    "yk_admin=",
    "Path=/",
    "HttpOnly",
    "Secure",
    "SameSite=Strict",
    "Max-Age=0"
  ].join("; ");
  return new Response(JSON.stringify({ ok:true }), {
    status: 200,
    headers: { "content-type":"application/json", "set-cookie": cookie, "cache-control":"no-store", ...corsHeaders }
  });
}
