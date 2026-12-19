
const $ = s => document.querySelector(s);
const login = $('#login');
const dash = $('#dashboard');
const statusBox = $('#status');
const form = $('#newsForm');

async function api(url, opt = {}) {
  const r = await fetch(url, {
    ...opt,
    headers: {
      'Content-Type': 'application/json',
      ...(opt.headers || {})
    }
  });
  let d = {};
  try { d = await r.json(); } catch {}
  if (!r.ok) throw Error(d.error || 'خطا در ارتباط با سرور');
  return d;
}

function say(t) {
  statusBox.textContent = t;
}

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}

function show() {
  login.classList.add('hidden');
  dash.classList.remove('hidden');
  load();
}

async function check() {
  try {
    await api('/api/admin/news');
    show();
  } catch {
    login.classList.remove('hidden');
  }
}

$('#loginForm').addEventListener('submit', async e => {
  e.preventDefault();
  try {
    await api('/api/login', {
      method: 'POST',
      body: JSON.stringify({
        password: new FormData(e.target).get('password')
      })
    });
    show();
  } catch (x) {
    alert(x.message);
  }
});

$('#logoutBtn').onclick = async () => {
  await api('/api/logout', { method: 'POST' });
  location.reload();
};

$('#newBtn').onclick = () => {
  form.reset();
  form.elements.id.value = '';
  say('فرم خبر جدید آماده است.');
  window.scrollTo(0, 0);
};

$('#clearBtn').onclick = () => {
  form.reset();
  form.elements.id.value = '';
};

$('#refreshBtn').onclick = load;

form.addEventListener('submit', async e => {
  e.preventDefault();

  const data = Object.fromEntries(new FormData(form));
  const selectedStatus = data.status;
  const selectedId = data.id;
  const selectedTitle = data.title;

  try {
    say('در حال ذخیره خبر...');

    await api('/api/admin/news', {
      method: 'POST',
      body: JSON.stringify(data)
    });

    const [news] = await Promise.all([load()]);

    const saved = news?.find(n =>
      selectedId
        ? String(n.id) === String(selectedId)
        : n.title === selectedTitle
    );

    if (saved && saved.status === selectedStatus) {
      say(selectedStatus === 'published'
        ? 'خبر با موفقیت منتشر شد و وضعیت انتشار تأیید شد.'
        : 'خبر با موفقیت به‌صورت پیش‌نویس ذخیره شد.');
    } else {
      say('خبر ذخیره شد، اما وضعیت انتشار تأیید نشد. دوباره بررسی کنید.');
    }

    // فرم و وضعیت انتخاب‌شده حفظ می‌شوند.
    Object.keys(data).forEach(k => {
      if (form.elements[k]) form.elements[k].value = data[k];
    });

  } catch (x) {
    say(x.message);
  }
});

async function load() {
  try {
    const [news, tips] = await Promise.all([
      api('/api/admin/news'),
      api('/api/admin/submissions')
    ]);

    $('#newsItems').innerHTML = news.map(n => `
      <div class="item">
        <b>${esc(n.title)}</b>
        <p>${esc(n.category)} · ${esc(n.status)}</p>
        <button data-edit="${n.id}">ویرایش</button>
        <button class="danger" data-del="${n.id}">حذف</button>
      </div>
    `).join('') || 'هنوز خبری ثبت نشده است.';

    $('#tips').innerHTML = tips.map(t => `
      <div class="item">
        <b>${esc(t.title)}</b>
        <p>${esc(t.area || '')} · ${esc(t.message)}</p>
        <p>تماس: ${esc(t.phone || 'ثبت نشده')}</p>
        <select data-tip="${t.id}">
          <option value="pending" ${t.status === 'pending' ? 'selected' : ''}>در انتظار بررسی</option>
          <option value="reviewed" ${t.status === 'reviewed' ? 'selected' : ''}>بررسی شد</option>
          <option value="published" ${t.status === 'published' ? 'selected' : ''}>منتشر شد</option>
          <option value="rejected" ${t.status === 'rejected' ? 'selected' : ''}>رد شد</option>
        </select>
      </div>
    `).join('') || 'هنوز سوژه‌ای دریافت نشده است.';

    news.forEach(n => {
      const el = document.querySelector(`[data-edit="${n.id}"]`);
      el.onclick = () => {
        Object.keys(n).forEach(k => {
          if (form.elements[k]) form.elements[k].value = n[k] ?? '';
        });
        say('خبر برای ویرایش آماده است.');
        window.scrollTo(0, 0);
      };
    });

    document.querySelectorAll('[data-del]').forEach(el => {
      el.onclick = async () => {
        if (confirm('این خبر حذف شود؟')) {
          await api('/api/admin/news?id=' + el.dataset.del, {
            method: 'DELETE'
          });
          load();
        }
      };
    });

    document.querySelectorAll('[data-tip]').forEach(el => {
      el.onchange = async () => {
        await api('/api/admin/submissions', {
          method: 'PATCH',
          body: JSON.stringify({
            id: el.dataset.tip,
            status: el.value
          })
        });
        say('وضعیت سوژه به‌روزرسانی شد.');
      };
    });

    return news;
  } catch (x) {
    say(x.message);
    return [];
  }
}

check();
