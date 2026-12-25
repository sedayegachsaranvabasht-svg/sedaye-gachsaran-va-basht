import { requireAdmin } from '../../_utils/auth.js';

const jsonError = (message, status = 400) =>
  Response.json({ error: message }, { status });

const cleanText = (value, max) => String(value ?? '').trim().slice(0, max);

const safeHttpsUrl = value => {
  const raw = cleanText(value, 2048);
  if (!raw) return '';
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
};

export async function onRequestGet({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  if (!env.DB) return jsonError('پایگاه داده متصل نیست.', 503);
  const { results = [] } = await env.DB.prepare(
    'SELECT * FROM news ORDER BY id DESC'
  ).all();
  return Response.json(results, {
    headers: { 'Cache-Control': 'private, no-store' }
  });
}

export async function onRequestPost({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  if (!env.DB) return jsonError('پایگاه داده متصل نیست.', 503);

  let body;
  try { body = await request.json(); } catch {
    return jsonError('اطلاعات ارسالی معتبر نیست.');
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return jsonError('ساختار اطلاعات ارسالی معتبر نیست.');
  }

  const title = cleanText(body.title, 220);
  const summary = cleanText(body.summary, 600);
  const articleBody = cleanText(body.body, 30000);
  const category = cleanText(body.category || 'گچساران', 80);
  const imageUrl = safeHttpsUrl(body.image_url);
  const videoUrl = safeHttpsUrl(body.video_url);

  if (!title || !articleBody) return jsonError('عنوان و متن خبر الزامی است.');
  if (body.title?.length > 220 || body.summary?.length > 600 || body.body?.length > 30000) {
    return jsonError('طول یکی از فیلدها بیش از حد مجاز است.');
  }
  if (imageUrl === null || videoUrl === null) {
    return jsonError('نشانی عکس و ویدئو باید یک لینک معتبر HTTPS باشد.');
  }

  const status = body.status === 'published' ? 'published' : 'draft';
  const values = [title, summary, articleBody, category, imageUrl, videoUrl, status];

  if (body.id !== undefined && body.id !== '') {
    const id = Number(body.id);
    if (!Number.isSafeInteger(id) || id < 1) return jsonError('شناسه خبر نامعتبر است.');
    const result = await env.DB.prepare(
      'UPDATE news SET title=?, summary=?, body=?, category=?, image_url=?, video_url=?, status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?'
    ).bind(...values, id).run();
    if (!result.meta?.changes) return jsonError('خبر موردنظر پیدا نشد.', 404);
  } else {
    await env.DB.prepare(
      'INSERT INTO news(title, summary, body, category, image_url, video_url, status) VALUES(?,?,?,?,?,?,?)'
    ).bind(...values).run();
  }

  return Response.json({ ok: true }, {
    headers: { 'Cache-Control': 'private, no-store' }
  });
}

export async function onRequestDelete({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  if (!env.DB) return jsonError('پایگاه داده متصل نیست.', 503);

  const id = Number(new URL(request.url).searchParams.get('id'));
  if (!Number.isSafeInteger(id) || id < 1) return jsonError('شناسه نامعتبر است.');
  const result = await env.DB.prepare('DELETE FROM news WHERE id=?').bind(id).run();
  if (!result.meta?.changes) return jsonError('خبر موردنظر پیدا نشد.', 404);
  return Response.json({ ok: true }, {
    headers: { 'Cache-Control': 'private, no-store' }
  });
}
