// 공유: 폰 기본 공유창(아이폰 · 갤럭시)을 연다. 공유창이 없는 기기(컴퓨터 등)는 링크 복사로 대신한다
export async function copyText(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* 아래로 */ }
  const ta = document.createElement('textarea');
  ta.value = text; ta.style.cssText = 'position:fixed;opacity:0'; document.body.appendChild(ta); ta.select();
  let ok = false; try { ok = document.execCommand('copy'); } catch { /* 없음 */ }
  ta.remove(); return ok;
}

// 돌려주는 값: 'shared' | 'copied' | 'failed'(취소 포함)
export async function shareLink(url: string) {
  if (navigator.share) {
    // 링크만 보낸다(따로 가는 글 없이). 미리보기 문구는 서버(functions/c/[id].ts)가 정한다
    try { await navigator.share({ url }); return 'shared'; } catch (e: any) { if (e?.name === 'AbortError') return 'failed'; }
  }
  return (await copyText(url)) ? 'copied' : 'failed';
}
