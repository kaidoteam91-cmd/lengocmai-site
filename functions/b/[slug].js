// Link cũ /b/<brand> -> link mới /<brand> (Kaido 29/11), giữ link đã gửi Zalo/Facebook không chết.
export function onRequest(ctx) {
  const u = new URL(ctx.request.url);
  const key = String(ctx.params.slug || "").toLowerCase().replace(/[^a-z0-9-]/g, "");
  return Response.redirect(new URL("/" + key + u.search, u).href, 301);
}
