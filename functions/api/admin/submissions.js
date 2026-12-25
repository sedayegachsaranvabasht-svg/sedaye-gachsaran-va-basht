import { requireAdmin } from '../../_utils/auth.js';

export async function onRequestGet({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  if (!env.DB) return Response.json({ error: 'پایگاه داده متصل نیست.' }, { status: 503 });
  const { results = [] } = await env.DB.prepare(
    'SELECT * FROM submissions ORDER BY id DESC'
  ).all();
  return Response.json(results, {
    headers: { 'Cache-Control': 'private, no-store' }
  });
}

export async function onRequestPatch({ request, env }) {
  const denied = await requireAdmin(request, env);
  if (denied) return denied;
  if (!env.DB) return Response.json({ error: 'پایگاه داده متصل نیست.' }, { status: 503 });

  let body;
  try { body = await request.json(); } catch {
    return Response.json({ error: 'اطلاعات نامعتبر است.' }, { status: 400 });
  }

  const id = Number(body?.id);
  const allowed = ['pending', 'reviewed', 'published', 'rejected'];
  if (!Number.isSafeInteger(id) || id < 1 || !allowed.includes(body?.status)) {
    return Response.json({ error: 'شناسه یا وضعیت سوژه نامعتبر است.' }, { status: 400 });
  }

  const result = await env.DB.prepare(
    'UPDATE submissions SET status=? WHERE id=?'
  ).bind(body.status, id).run();
  if (!result.meta?.changes) {
    return Response.json({ error: 'سوژه موردنظر پیدا نشد.' }, { status: 404 });
  }

  return Response.json({ ok: true }, {
    headers: { 'Cache-Control': 'private, no-store' }
  });
}
