// 수정 링크: 불러오기(GET) · 고치기(PUT) · 지우기(DELETE)
import { Env, json, bad, rid, hashPin, parseData, parseNames, parseLock, expired } from '../../../_lib';

async function load(env: Env, token: string) {
  if (!/^[A-Za-z0-9]{16,32}$/.test(token)) return null;
  return env.DB.prepare('SELECT * FROM cards WHERE edit_token = ?').bind(token).first<any>();
}
async function linksOf(env: Env, cardId: string) {
  const r = await env.DB.prepare('SELECT id, to_name, opened_at FROM links WHERE card_id = ? ORDER BY ord').bind(cardId).all<any>();
  return r.results.map(l => ({ id: l.id, to: l.to_name, opened: !!l.opened_at }));
}

export const onRequestGet: PagesFunction<Env> = async ({ params, env }) => {
  const c = await load(env, String(params.token));
  if (!c) return bad('not found', 404);
  return json({ cardId: c.id, data: JSON.parse(c.data), lock: { on: !!c.lock_hash, hint: c.lock_hint || '' }, parent: c.parent_link, lang: c.lang, links: await linksOf(env, c.id) });
};

export const onRequestPut: PagesFunction<Env> = async ({ params, request, env }) => {
  if (expired()) return bad('closed', 410);
  const c = await load(env, String(params.token));
  if (!c) return bad('not found', 404);
  let b: any;
  try { b = await request.json(); } catch { return bad('json'); }
  const data = parseData(b.data); if (typeof data === 'string') return bad(data);
  const names = parseNames(b.to); if (typeof names === 'string') return bad(names);
  const lock = parseLock(b.lock); if (typeof lock === 'string') return bad(lock);
  if (c.parent_link && names.length > 1) return bad('reply to one');
  let salt = c.lock_salt, hash = c.lock_hash, hint = c.lock_hint;
  if (!lock.on) { salt = hash = hint = null; }
  else {
    if (lock.pin) { salt = rid(12); hash = await hashPin(salt, lock.pin); }
    else if (!hash) return bad('pin');
    hint = lock.hint;
  }
  const now = Date.now();
  // 이름이 같은 받는 사람은 링크를 그대로 두고, 빠진 이름은 지우고, 새 이름은 새 링크
  const old = await linksOf(env, c.id);
  const keep = new Set<string>();
  const next = names.map((to, i) => {
    const hit = old.find(o => o.to === to && !keep.has(o.id));
    if (hit) { keep.add(hit.id); return { id: hit.id, to, i, isNew: false }; }
    return { id: rid(10), to, i, isNew: true };
  });
  const stmts = [
    env.DB.prepare('UPDATE cards SET data = ?, lock_salt = ?, lock_hash = ?, lock_hint = ?, updated_at = ? WHERE id = ?').bind(JSON.stringify(data), salt, hash, hint, now, c.id),
    ...old.filter(o => !keep.has(o.id)).map(o => env.DB.prepare('DELETE FROM links WHERE id = ?').bind(o.id)),
    ...next.map(l => l.isNew
      ? env.DB.prepare('INSERT INTO links (id, card_id, to_name, ord, created_at) VALUES (?,?,?,?,?)').bind(l.id, c.id, l.to, l.i, now)
      : env.DB.prepare('UPDATE links SET ord = ? WHERE id = ?').bind(l.i, l.id)),
  ];
  await env.DB.batch(stmts);
  return json({ cardId: c.id, editToken: c.edit_token, links: next.map(l => ({ id: l.id, to: l.to })) });
};

export const onRequestDelete: PagesFunction<Env> = async ({ params, env }) => {
  const c = await load(env, String(params.token));
  if (!c) return bad('not found', 404);
  await env.DB.batch([env.DB.prepare('DELETE FROM links WHERE card_id = ?').bind(c.id), env.DB.prepare('DELETE FROM cards WHERE id = ?').bind(c.id)]);
  return json({ ok: true });
};
