// Sitemap cho Google (Kaido 17/12): trang chủ, trang brand và mọi trang mẫu, lấy từ dữ liệu mới nhất ở nhánh data.
const RAW = "https://raw.githubusercontent.com/kaidoteam91-cmd/lengocmai-site/data/products.json";
const slug = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

export async function onRequest(ctx) {
  const base = new URL("/", ctx.request.url).origin;
  let d = null;
  try {
    const r = await fetch(RAW, { cf: { cacheTtl: 1800, cacheEverything: true } });
    if (r.ok) d = await r.json();
  } catch (e) {}
  const day = ((d && d.updated) || new Date().toISOString()).slice(0, 10);
  const urls = [`<url><loc>${base}/</loc><lastmod>${day}</lastmod><changefreq>hourly</changefreq><priority>1.0</priority></url>`];
  if (d && d.items) {
    const brands = [...new Set(d.items.map(i => i.b))];
    for (const b of brands) urls.push(`<url><loc>${base}/${slug(b)}</loc><lastmod>${day}</lastmod><changefreq>hourly</changefreq><priority>0.8</priority></url>`);
    const seen = new Set();
    for (const i of d.items) {
      const u = `${base}/${slug(i.b)}/${encodeURIComponent(i.id)}`;
      if (seen.has(u)) continue; seen.add(u);
      urls.push(`<url><loc>${esc(u)}</loc><lastmod>${day}</lastmod></url>`);
    }
  }
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
  return new Response(xml, { headers: { "content-type": "application/xml; charset=utf-8", "cache-control": "public, max-age=1800" } });
}
