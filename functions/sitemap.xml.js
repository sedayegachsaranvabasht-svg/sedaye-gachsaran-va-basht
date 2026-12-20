const escapeXml = value =>
  String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&apos;"
  }[c]));

export async function onRequestGet({ request, env }) {
  const origin = new URL(request.url).origin;

  const urls = [
    origin + "/",
    origin + "/about.html",
    origin + "/contact.html",
    origin + "/privacy.html"
  ];

  if (env.DB) {
    const { results = [] } = await env.DB.prepare(
      "SELECT id FROM news WHERE status='published' ORDER BY id DESC"
    ).all();

    for (const item of results) {
      urls.push(origin + "/article?id=" + Number(item.id));
    }
  }

  const entries = urls.map(url =>
    "<url><loc>" + escapeXml(url) + "</loc></url>"
  ).join("");

  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    entries +
    '</urlset>';

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=300"
    }
  });
}
