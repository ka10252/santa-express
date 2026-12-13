// 받는 링크 열기. 비밀번호를 건 카드는 맞힌 기기(x-unlock)에만 내용을 준다
import { Env, json, bad, unlockToken, expired } from '../../_lib';

export async function linkCard(env: Env, id: string) {
  if (!/^[A-Za-z0-9]{6,16}$/.test(id)) return null;
  return env.DB.prepare('SELECT l.id AS link_id, l.to_name, l.opened_at, l.fails, l.locked_until, c.* FROM links l JOIN cards c ON c.id = l.card_id WHERE l.id = ?').bind(id).first<any>();
}
export async function fullPayload(env: Env, r: any) {
  let parentFrom: string | null = null;
  if (r.parent_link) {
    const p = await linkCard(env, r.parent_link);
    if (p) parentFrom = p.to_name;
  }
  return { locked: false, to: r.to_name, data: JSON.parse(r.data), lang: r.lang, reply: !!r.parent_link, parentFrom };
}

export const onRequestGet: PagesFunction<Env> = async ({ params, request, env }) => {
  if (expired()) return bad('expired', 410);
  const r = await linkCard(env, String(params.id));
  if (!r) return bad('not found', 404);
  if (r.lock_hash) {
    const tok = request.headers.get('x-unlock');
    if (!tok || tok !== await unlockToken(env, r.link_id, r.lock_hash)) {
      const d = JSON.parse(r.data);
      return json({ locked: true, hint: r.lock_hint || '', bg: d.bg, from: d.from, lang: r.lang, retryAfter: r.locked_until && r.locked_until > Date.now() ? r.locked_until - Date.now() : 0 });
    }
  }
  if (!r.opened_at) await env.DB.prepare('UPDATE links SET opened_at = ? WHERE id = ?').bind(Date.now(), r.link_id).run();
  return json(await fullPayload(env, r));
};
