export async function onRequestPost({ request, env }) {
  if (!env.DB) return Response.json({ error: 'پایگاه داده متصل نیست.' }, { status: 503 });

  let body;
  try { body = await request.json(); } catch {
    return Response.json({ error: 'درخواست نامعتبر است.' }, { status: 400 });
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return Response.json({ error: 'ساختار اطلاعات ارسالی معتبر نیست.' }, { status: 400 });
  }

  // Honeypot field: ordinary visitors leave this hidden field empty.
  if (String(body.website || '').trim()) {
    return Response.json({ ok: true });
  }

  const title = String(body.title || '').trim();
  const area = String(body.area || '').trim();
  const message = String(body.message || '').trim();
  const phone = String(body.phone || '').trim();

  if (!title || !message || title.length > 160 || area.length > 120 ||
      message.length > 10000 || phone.length > 40) {
    return Response.json({ error: 'عنوان، محل، شرح سوژه یا شماره تماس را بررسی کنید.' }, { status: 400 });
  }

  await env.DB.prepare(
    'INSERT INTO submissions(title, area, message, phone, status) VALUES(?,?,?,?,?)'
  ).bind(title, area, message, phone, 'pending').run();

  return Response.json({ ok: true }, {
    headers: { 'Cache-Control': 'private, no-store' }
  });
}
