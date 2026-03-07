export async function onRequestPost() {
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
    headers: { "content-type":"application/json", "set-cookie": cookie, "cache-control":"no-store" }
  });
}
