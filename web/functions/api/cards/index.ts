// 카드 만들기: 내용 저장 + 받는 사람마다 링크 + 나만 보는 수정 링크
import { Env, json, bad, rid, hashPin, parseData, parseNames, parseLock, EXPIRES_AT, expired } from '../../_lib';

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  if (expired()) return bad('closed', 410);
  let b: any;
  try { b = await request.json(); } catch { return bad('json'); }
  const data = parseData(b.data); if (typeof data === 'string') return bad(data);
  const names = parseNames(b.to); if (typeof names === 'string') return bad(names);
  const lock = parseLock(b.lock); if (typeof lock === 'string') return bad(lock);
  if (lock.on && !lock.pin) return bad('pin');
  const parent = typeof b.parent === 'string' && /^[A-Za-z0-9]{6,16}$/.test(b.parent) ? b.parent : null;
  if (parent && names.length > 1) return bad('reply to one');
  const now = Date.now(), id = rid(12), edit = rid(24);
  const salt = lock.on ? rid(12) : null, hash = lock.on ? await hashPin(salt!, lock.pin!) : null;
  const links = names.map((to, i) => ({ id: rid(10), to, i }));
  const stmts = [
    env.DB.prepare('INSERT INTO cards (id, edit_token, parent_link, data, lock_salt, lock_hash, lock_hint, lang, created_at, updated_at, expires_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
      .bind(id, edit, parent, JSON.stringify(data), salt, hash, lock.on ? lock.hint : null, b.lang === 'en' ? 'en' : 'ko', now, now, EXPIRES_AT),
    ...links.map(l => env.DB.prepare('INSERT INTO links (id, card_id, to_name, ord, created_at) VALUES (?,?,?,?,?)').bind(l.id, id, l.to, l.i, now)),
  ];
  await env.DB.batch(stmts);
  return json({ cardId: id, editToken: edit, links: links.map(l => ({ id: l.id, to: l.to })) }, 201);
};
