// 엽서 뒷면 + 편지. 쓰기(edit)와 읽기(read) 둘 다 이 모양으로
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { bodyMax, IMG, LETTER_FONTS, LIMITS, letterLine, letterSize, loadLetterFont } from '../data';
import { T } from '../i18n';

interface Props {
  w: number; font: number; to: string; from: string; body: string;
  edit?: boolean; onTo?: (v: string) => void; onFrom?: (v: string) => void; onBody?: (v: string) => void;
  toLocked?: boolean; onEnd?: () => void; onMore?: (more: boolean) => void; style?: Record<string, string | number>; label?: string;
}
export function LetterBack(p: Props) {
  const f = LETTER_FONTS[p.font];
  const size = letterSize(p.font, p.w);
  const sc = useRef<HTMLDivElement>(null);
  const ta = useRef<HTMLTextAreaElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(0);
  useEffect(() => { loadLetterFont(p.font).then(() => setReady(n => n + 1)); }, [p.font]);
  const down = useRef(false); // 읽기: 한 번이라도 아래로 내렸으면 '계속 읽기' 안내는 다시 안 띄움
  // 쓰는 중에는 원래 크기. 쓰는 칸은 글이 늘면 칸도 늘린다 (스크롤은 엽서 안에서)
  // 읽기(받는 화면 · 편지 미리 보기): 글이 적으면 내용 글씨를 키워 칸을 채운다(한두 마디는 최대 2배, 그 외 1.6배, 칸의 90%까지). 이름 줄은 그대로
  useLayoutEffect(() => {
    const el = sc.current!, box = el.parentElement!, t = ta.current;
    const set = (k: number) => { el.style.fontSize = size * k + 'px'; el.style.lineHeight = letterLine(size, size * k) + 'px'; if (t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; } };
    if (p.edit || !p.body.trim()) { set(1); return; }
    const c = inner.current!;
    const avail = (box.classList.contains('solo') ? box.clientHeight : el.clientHeight) * 0.9;
    let k = bodyMax(p.body);
    for (; k > 1; k = Math.round((k - 0.05) * 100) / 100) { set(k); if (c.offsetHeight <= avail) break; }
    set(Math.max(1, k));
    const left = () => { if (el.scrollTop > 8) down.current = true; p.onMore?.(!down.current && el.scrollHeight > el.clientHeight + 4); };
    left(); el.addEventListener('scroll', left, { passive: true });
    return () => el.removeEventListener('scroll', left);
  }, [p.body, p.font, p.w, p.edit, size, ready]);
  // 읽기: 끝까지 내리면 알림
  useEffect(() => {
    if (p.edit || !p.onEnd) return;
    const el = sc.current!;
    const check = () => { if (el.scrollTop + el.clientHeight >= el.scrollHeight - 6) p.onEnd?.(); };
    const t = setTimeout(check, 1200);
    el.addEventListener('scroll', check, { passive: true });
    return () => { clearTimeout(t); el.removeEventListener('scroll', check); };
  }, [p.edit, p.onEnd]);
  const hasTo = !!p.to.trim(), hasFrom = !!p.from.trim();
  const style = { fontFamily: `'${f.fam}',var(--serif)`, fontSize: size + 'px', ...f.extra };
  return (
    <div class="pcard" style={{ width: p.w, height: p.w * 1.5, ...p.style }} role="group" aria-label={p.label || T().letter}>
      <img src={IMG('card_back.webp')} alt="" />
      <div class={`ltext${!p.edit && !hasTo && !hasFrom ? ' solo' : ''}`} style={style}>
        {/* To 는 위, From 은 아래에 고정. 편지 내용만 가운데서 스크롤.
            쓰기 화면이 아니면 비워 둔 To/From 줄은 빼고, 둘 다 비었으면 내용만 가운데 정렬 */}
        {(p.edit || hasTo) && <div class="lname">To. {p.edit && !p.toLocked ? <NameInput v={p.to} ph={T().toPh} on={p.onTo} /> : <span>{p.to}</span>}</div>}
        <div class={`lscroll${p.edit ? '' : ' fade'}`} ref={sc} tabIndex={p.edit ? -1 : 0}>
          {p.edit ? (
            <textarea ref={ta} class="lbody" spellcheck={false} value={p.body} maxLength={LIMITS.body} placeholder={T().bodyPh} aria-label={T().letter} rows={4}
              onInput={e => p.onBody?.((e.target as HTMLTextAreaElement).value)} />
          ) : <div ref={inner} class="lin-body">{p.body}<div style="height:.5em" /></div>}
        </div>
        {(p.edit || hasFrom) && <div class="lname from">From. {p.edit ? <NameInput v={p.from} ph={T().fromPh} on={p.onFrom} /> : <span>{p.from}</span>}</div>}
      </div>
    </div>
  );
}

// 이름 칸: 넣은 이름(또는 안내 글)이 잘리지 않게 글자 수만큼 넓힌다
function NameInput({ v, ph, on }: { v: string; ph: string; on?: (v: string) => void }) {
  const n = Math.max([...ph].length, [...v].length);
  return <input class="lin" value={v} maxLength={LIMITS.name} placeholder={ph} aria-label={ph} style={{ width: `calc(${n}em + 6px)` }}
    onInput={e => on?.((e.target as HTMLInputElement).value)} />;
}
