// Link theo brand (Kaido 29/11): /<brand> là trang brand, /<brand>/<mã mẫu> là trang sản phẩm.
// Gắn tiêu đề, mô tả và ảnh xem trước để link gửi Zalo/Facebook hiện đúng brand và mẫu.
import { onRequest as sitemap } from "../sitemap.xml.js";
const RAW = "https://raw.githubusercontent.com/kaidoteam91-cmd/lengocmai-site/data/";
const CDN = "https://cdn.shopify.com/s/files/";
const slug = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const vnd = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".") + "₫";
const ex = u => !u ? "" : u[0] == "~" ? CDN + u.slice(1) : u.startsWith("//") ? "https:" + u : u;
const get = f => fetch(RAW + f, { cf: { cacheTtl: 300, cacheEverything: true } }).then(r => r.ok ? r.json() : null).catch(() => null);

export async function onRequest(ctx) {
  const key = String(ctx.params.brand || "").toLowerCase();
  if (key == "sitemap.xml" && ![].concat(ctx.params.path || []).filter(Boolean).length) return sitemap(ctx); // Kaido 17/12
  const rest = [].concat(ctx.params.path || []).filter(Boolean);
  if (!/^[a-z0-9-]+$/.test(key) || rest.length > 1) return ctx.next();
  const h = await get("home.json");
  const b = h && Object.keys(h.brands || h.brandSale || {}).find(x => slug(x) == key);
  if (!b) return ctx.next();
  const url = ctx.request.url.split("?")[0];
  let meta = null;
  if (!rest.length) {
    const pct = (h.brandSale || {})[b], n = (h.brands && h.brands[b] && h.brands[b].n) || 0;
    meta = {
      title: `${b}${pct ? ` sale đến -${pct}%` : ""} | Săn Sale cuối năm`,
      desc: `${n ? n + " mẫu " : ""}${b} chính hãng đang sale tại LE NGOC MAI. Bấm để xem và liên hệ đặt.`
    };
  } else {
    let id = rest[0]; try { id = decodeURIComponent(id); } catch (e) {}
    const d = await get("products.json");
    const x = d && (d.items.find(i => i.id == id) || d.items.find(i => i.id.startsWith(id)));
    if (x && slug(x.b) != key) return Response.redirect(new URL(`/${slug(x.b)}/${encodeURIComponent(x.id)}`, url).href, 301);
    if (x) {
      const rateOk = d.rateOk !== false && !(d.rateGoodAt && Date.now() - Date.parse(d.rateGoodAt) > 72 * 36e5);
      const showP = rateOk || x.b == "Alo Yoga";
      const pct = x.w > x.p ? Math.round((1 - x.p / x.w) * 100) : 0;
      let img = ex((x.i || [])[0]);
      if (/^https:\/\/cdn\.shopify\.com\//.test(img)) img += "?width=1200";
      meta = {
        title: `${x.n}${x.col ? " · " + x.col : ""}${showP ? " · " + vnd(x.p) : ""}`,
        desc: showP
          ? `${x.b}${pct ? " giảm " + pct + "%" : ""}, giá ${vnd(x.p)} tại LE NGOC MAI. Hàng chính hãng, bấm để xem size và liên hệ đặt.`
          : `Hàng chính hãng ${x.b} tại LE NGOC MAI. Bấm để xem size và liên hệ báo giá.`,
        img, product: true
      };
    }
  }
  const res = await ctx.next();
  if (!meta || !(res.headers.get("content-type") || "").includes("text/html")) return res;
  const set = v => ({ element(e) { e.setAttribute("content", v) } });
  const out = new HTMLRewriter()
    .on("title", { element(e) { e.setInnerContent(meta.title + " | LE NGOC MAI") } })
    .on('meta[name="description"]', set(meta.desc))
    .on('meta[property="og:title"]', set(meta.title))
    .on('meta[name="twitter:title"]', set(meta.title))
    .on('meta[property="og:description"]', set(meta.desc))
    .on('meta[name="twitter:description"]', set(meta.desc))
    .on('meta[property="og:url"]', set(url));
  if (meta.product) out.on('meta[property="og:type"]', set("product"));
  if (meta.img) out
    .on('meta[property="og:image"]', set(meta.img))
    .on('meta[name="twitter:image"]', set(meta.img))
    .on('meta[property="og:image:width"]', { element(e) { e.remove() } })
    .on('meta[property="og:image:height"]', { element(e) { e.remove() } });
  const r = out.transform(res);
  const hd = new Headers(r.headers); hd.set("cache-control", "public, max-age=300");
  return new Response(r.body, { status: r.status, headers: hd });
}
