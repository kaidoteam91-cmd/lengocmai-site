// Link cũ /sp/<mã mẫu> -> link mới /<brand>/<mã mẫu> (Kaido 29/11), giữ link đã gửi Zalo/Facebook không chết.
const DATA = "https://raw.githubusercontent.com/kaidoteam91-cmd/lengocmai-site/data/products.json";
const slug = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export async function onRequest(ctx) {
  try {
    let key = String(ctx.params.id || ""); try { key = decodeURIComponent(key); } catch (e) {}
    const d = await (await fetch(DATA, { cf: { cacheTtl: 300, cacheEverything: true } })).json();
    const x = d.items.find(i => i.id == key) || d.items.find(i => i.id.startsWith(key));
    if (x) {
      const u = new URL(ctx.request.url);
      return Response.redirect(new URL(`/${slug(x.b)}/${encodeURIComponent(x.id)}${u.search}`, u).href, 301);
    }
  } catch (e) {}
  return ctx.next();  // mẫu không còn: mở trang, web tự về trang đầu
}
