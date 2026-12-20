let allNews = [];
const list = document.getElementById('news-list');

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}

function render(items) {
  list.innerHTML = items.map(n => `
    <article class="news-card">
      ${n.image_url ? `<img src="${esc(n.image_url)}" alt="" style="width:100%;border-radius:10px">` : ''}
      <div class="meta">${esc(n.category || 'اخبار محلی')} · ${esc(n.created_at || '')}</div>
      <h3>${esc(n.title)}</h3>
      <p>${esc(n.summary || '')}</p>
      <a href="/article?id=${encodeURIComponent(n.id)}">ادامه خبر ←</a>
    </article>
  `).join('') || '<p>هنوز خبری برای نمایش منتشر نشده است.</p>';
}

fetch('/api/news')
  .then(r => {
    if (!r.ok) throw Error();
    return r.json();
  })
  .then(data => {
    allNews = data;
    render(data);
  })
  .catch(() => {
    list.textContent = 'بارگذاری خبرها با مشکل روبه‌رو شد.';
  });

document.getElementById('search').addEventListener('input', e => {
  const q = e.target.value.trim();
  render(allNews.filter(n => (n.title + n.summary + n.category).includes(q)));
});

document.getElementById('tip-form').addEventListener('submit', async e => {
  e.preventDefault();
  const status = document.getElementById('form-status');
  const data = Object.fromEntries(new FormData(e.target));

  try {
    const r = await fetch('/api/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });

    const d = await r.json();
    if (!r.ok) throw Error(d.error || 'خطا');

    status.textContent = 'سوژه شما دریافت شد و پس از بررسی تحریریه پیگیری می‌شود.';
    e.target.reset();
  } catch (err) {
    status.textContent = err.message || 'ارسال سوژه با مشکل روبه‌رو شد.';
  }
});
