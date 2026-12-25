let allNews = [];
const list = document.getElementById('news-list');

function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, char => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[char]));
}

function safeImageUrl(value) {
  try {
    const url = new URL(String(value || ''));
    return url.protocol === 'https:' ? url.href : '';
  } catch {
    return '';
  }
}

function render(items) {
  if (!list) return;
  list.innerHTML = items.map(news => {
    const image = safeImageUrl(news.image_url);
    return `
      <article class="news-card">
        ${image ? `<img src="${esc(image)}" alt="${esc(news.title || 'تصویر خبر')}" loading="lazy" decoding="async" style="width:100%;border-radius:10px">` : ''}
        <div class="meta">${esc(news.category || 'اخبار محلی')} · ${esc(news.created_at || '')}</div>
        <h3>${esc(news.title)}</h3>
        <p>${esc(news.summary || '')}</p>
        <a href="/article?id=${encodeURIComponent(news.id)}">ادامه خبر ←</a>
      </article>
    `;
  }).join('') || '<p>هنوز خبری برای نمایش منتشر نشده است.</p>';
}

if (list) {
  fetch('/api/news')
    .then(response => {
      if (!response.ok) throw new Error('دریافت خبرها ناموفق بود.');
      return response.json();
    })
    .then(data => {
      allNews = Array.isArray(data) ? data : [];
      render(allNews);
    })
    .catch(() => {
      list.textContent = 'بارگذاری خبرها با مشکل روبه‌رو شد. لطفاً کمی بعد دوباره تلاش کنید.';
    });
}

const search = document.getElementById('search');
if (search) {
  search.addEventListener('input', event => {
    const query = event.target.value.trim().toLocaleLowerCase();
    render(allNews.filter(news =>
      [news.title, news.summary, news.category]
        .some(value => String(value || '').toLocaleLowerCase().includes(query))
    ));
  });
}

const tipForm = document.getElementById('tip-form');
if (tipForm) {
  tipForm.addEventListener('submit', async event => {
    event.preventDefault();
    const status = document.getElementById('form-status');
    const submitButton = tipForm.querySelector('button[type="submit"]');
    const data = Object.fromEntries(new FormData(tipForm));

    try {
      if (submitButton) submitButton.disabled = true;
      if (status) status.textContent = 'در حال ارسال سوژه...';
      const response = await fetch('/api/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'ارسال سوژه ناموفق بود.');
      if (status) status.textContent = 'سوژه شما دریافت شد و پس از بررسی تحریریه پیگیری می‌شود.';
      tipForm.reset();
    } catch (error) {
      if (status) status.textContent = error.message || 'ارسال سوژه با مشکل روبه‌رو شد.';
    } finally {
      if (submitButton) submitButton.disabled = false;
    }
  });
}
