const esc = (value = "") =>
  String(value).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));

const safeUrl = (value = "") => {
  try {
    const u = new URL(String(value));
    return u.protocol === "https:" ? u.href : "";
  } catch {
    return "";
  }
};

export async function onRequestGet({ request, env }) {
  const url = new URL(request.url);
  const id = url.searchParams.get("id");

  if (!/^\d+$/.test(id || "")) {
    return new Response("خبر پیدا نشد.", { status: 404 });
  }

  if (!env.DB) {
    return new Response("پایگاه داده در دسترس نیست.", { status: 503 });
  }

  const item = await env.DB.prepare(
    "SELECT id,title,summary,body,category,image_url,video_url,created_at,updated_at FROM news WHERE id=? AND status='published'"
  ).bind(Number(id)).first();

  if (!item) {
    return new Response("خبر پیدا نشد یا منتشر نشده است.", {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8" }
    });
  }

  const base = url.origin;
  const canonical = base + "/article?id=" + Number(item.id);
  const title = esc(item.title);
  const summary = esc(item.summary || item.title);
  const image = safeUrl(item.image_url);
  const video = safeUrl(item.video_url);

  const paragraphs = String(item.body || "")
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(Boolean)
    .map(line => "<p>" + esc(line) + "</p>")
    .join("\n");

  const date = esc(item.created_at || "");

  const schema = {
    "@context": "https://schema.org",
    "@type": "NewsArticle",
    "headline": String(item.title || ""),
    "description": String(item.summary || ""),
    "datePublished": String(item.created_at || ""),
    "dateModified": String(item.updated_at || item.created_at || ""),
    "mainEntityOfPage": canonical,
    "publisher": {
      "@type": "Organization",
      "name": "صدای گچساران و باشت"
    },
    ...(image ? { "image": [image] } : {})
  };

  const html = `<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title} | صدای گچساران و باشت</title>
<meta name="description" content="${summary}">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="${esc(canonical)}">
<meta property="og:type" content="article">\n<meta property="og:locale" content="fa_IR">\n<meta name="twitter:card" content="summary_large_image">\n<meta name="twitter:title" content="${title}">\n<meta name="twitter:description" content="${summary}">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${summary}">
<meta property="og:url" content="${esc(canonical)}">
${image ? `<meta property="og:image" content="${esc(image)}">\n<meta name="twitter:image" content="${esc(image)}">` : ""}
<script type="application/ld+json">${JSON.stringify(schema).replace(/</g, "\\u003c")}</script>
<link rel="stylesheet" href="/assets/style.css">
</head>
<body>
<header class="site-header">
<div class="wrap header-inner">
<a class="brand" href="/">صدای گچساران و باشت</a>
<a href="/">بازگشت به صفحه اصلی</a>
</div>
</header>
<main class="wrap">
<article class="news-card" style="margin:24px 0">
${image ? `<img src="${esc(image)}" alt="${title}" loading="eager" decoding="async" style="width:100%;height:auto;border-radius:12px">` : ""}
<div class="meta">${esc(item.category || "اخبار محلی")} · ${date}</div>
<h1>${title}</h1>
<p>${summary}</p>
<div class="article-body">${paragraphs}</div>
${video ? `<p><a href="${esc(video)}" rel="noopener">مشاهده ویدئو</a></p>` : ""}
<p>صدای گچساران و باشت؛ بازتاب‌دهنده رویدادها و مسائل منطقه.</p>
</article>
</main>
</body>
</html>`;

  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=60"
    }
  });
}
