// 받는 링크(/c/<id>)를 메신저에 붙여 넣었을 때 보이는 미리보기 제목·설명. 공유할 때는 링크만 보내고 글은 따로 보내지 않는다
import { Env, expired } from '../_lib';
import { linkCard } from '../api/l/[id]';

export const onRequestGet: PagesFunction<Env> = async ({ params, request, env }) => {
  const page = await env.ASSETS.fetch(new URL('/', request.url));
  let to = '', en = false, found = false, bg = '', lock = false;
  try {
    const r = await linkCard(env, String(params.id));
    if (r) {
      found = true; to = String(r.to_name || '').trim(); en = r.lang === 'en';
      lock = !!r.lock_hash;
      try { const b = JSON.parse(r.data).bg; if (typeof b === 'string' && /^[a-z]{2,12}$/.test(b)) bg = b; } catch { /* 없음 */ }
    }
  } catch { /* 미리보기만 바꾸지 못할 뿐 */ }
  if (!found || expired()) return page; // 없는 링크·기간 끝은 기본 미리보기
  // 카톡 등 미리보기: 제목 'ㅇㅇ님, 크리스마스 선물이 도착했어요 🎁', 설명 '선물을 확인해보세요'
  const title = en ? (to ? `${to}, your Christmas gift has arrived 🎁` : 'Your Christmas gift has arrived 🎁')
    : (to ? `${to}님, 크리스마스 선물이 도착했어요 🎁` : '크리스마스 선물이 도착했어요 🎁');
  const desc = en ? 'Open your gift' : '선물을 확인해보세요';
  return new HTMLRewriter()
    .on('meta[property="og:title"]', { element: e => { e.setAttribute('content', title); } })
    .on('meta[property="og:description"]', { element: e => { e.setAttribute('content', desc); } })
    .on('title', { element: e => { e.setInnerContent(title); } })
    // 받는 화면을 불러오는 동안 빈 화면 대신 보낸 사람이 고른 배경 + 닫힌 상자를 바로 그리도록 배경 이름·잠금 여부를 넣는다
    .on('head', { element: e => { if (bg) e.append(`<meta name="card-bg" content="${bg}"><meta name="card-lock" content="${lock ? 1 : 0}"><link rel="preload" as="image" href="/img/bg_${bg}.webp"><link rel="preload" as="image" href="/img/box_lid.webp">`, { html: true }); } })
    .transform(page);
};
