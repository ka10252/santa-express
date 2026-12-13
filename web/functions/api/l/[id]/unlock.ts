// 비밀번호 확인: 5번 틀리면 1분 기다림
import { Env, json, bad, hashPin, unlockToken, expired } from '../../../_lib';
import { linkCard, fullPayload } from '../[id]';

const TRIES = 5, WAIT = 60_000;
export const onRequestPost: PagesFunction<Env> = async ({ params, request, env }) => {
  if (expired()) return bad('expired', 410);
  const r = await linkCard(env, String(params.id));
  if (!r) return bad('not found', 404);
  if (!r.lock_hash) return json({ ok: true, token: '', card: await fullPayload(env, r) });
  const now = Date.now();
  if (r.locked_until && r.locked_until > now) return json({ ok: false, retryAfter: r.locked_until - now, remaining: 0 }, 429);
  let pin = '';
  try { pin = String((await request.json<any>()).pin ?? ''); } catch { return bad('json'); }
  if (!/^\d{4}$/.test(pin)) return bad('pin');
  if (await hashPin(r.lock_salt, pin) === r.lock_hash) {
    await env.DB.prepare('UPDATE links SET fails = 0, locked_until = NULL, opened_at = COALESCE(opened_at, ?) WHERE id = ?').bind(now, r.link_id).run();
    return json({ ok: true, token: await unlockToken(env, r.link_id, r.lock_hash), card: await fullPayload(env, r) });
  }
  const fails = (r.fails || 0) + 1;
  if (fails >= TRIES) {
    await env.DB.prepare('UPDATE links SET fails = 0, locked_until = ? WHERE id = ?').bind(now + WAIT, r.link_id).run();
    return json({ ok: false, remaining: 0, retryAfter: WAIT }, 429);
  }
  await env.DB.prepare('UPDATE links SET fails = ? WHERE id = ?').bind(fails, r.link_id).run();
  return json({ ok: false, remaining: TRIES - fails, retryAfter: 0 });
};
