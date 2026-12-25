// Legacy article pages are routed to the server-rendered, SEO-friendly endpoint.
const id = new URLSearchParams(location.search).get('id');
if (/^\d+$/.test(id || '')) {
  location.replace('/article?id=' + encodeURIComponent(id));
} else {
  const article = document.getElementById('article');
  if (article) article.textContent = 'خبر پیدا نشد یا شناسه خبر معتبر نیست.';
}
