// '써 보고 싶어요' 같은 관심 표시를 센다 (가짜 문 조사)
import { Env, json, bad } from '../_lib';
export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  let b: any;
  try { b = await request.json(); } catch { return bad('json'); }
  const feature = String(b.feature || '');
  if (!/^[a-z_]{2,24}$/.test(feature)) return bad('feature');
  const ref = typeof b.ref === 'string' ? b.ref.slice(0, 32) : null;
  await env.DB.prepare('INSERT INTO interest (feature, ref, created_at) VALUES (?,?,?)').bind(feature, ref, Date.now()).run();
  return json({ ok: true });
};
