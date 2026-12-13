// 장면: 배경 + 테이블 위 케이크(+문구) + 엽서. 배경 그림 속 테이블 선에 케이크를 놓는다
import { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { IMG, LetteringFont } from '../data';
import { drawLettering, letteringFontsReady } from '../lettering';
import BULBS from '../bulbs.json';
import FLAMES from '../flames.json';

const BG_W = 800, BG_H = 1200, TABLE = 0.875; // 배경 그림에서 테이블 앞선 높이

export interface Geo { W: number; H: number; iw: number; ih: number; left: number; top: number; floor: number }
export function useGeo(reserve = 0) {
  const ref = useRef<HTMLDivElement>(null);
  const [g, setG] = useState<Geo | null>(null);
  useLayoutEffect(() => {
    const el = ref.current!;
    const calc = () => {
      const W = el.clientWidth, H = el.clientHeight;
      const s = Math.max(W / BG_W, H / BG_H), iw = BG_W * s, ih = BG_H * s;
      // reserve: 아래에 버튼 자리를 비워 두려고 장면을 위로 올림 (올린 만큼 아래는 어두운 바탕)
      const top0 = (H - ih) / 2, top = top0 - Math.max(0, reserve - (H - (top0 + TABLE * ih)));
      setG({ W, H, iw, ih, left: (W - iw) / 2, top, floor: top + TABLE * ih });
    };
    calc();
    const ro = new ResizeObserver(calc); ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, g] as const;
}

export function cakeRect(g: Geo, withCard: boolean, scale = 1) {
  let w = (withCard ? 0.556 : 0.6) * g.W * scale;
  w = Math.min(w, g.floor * 0.62);
  const cx = (withCard ? 0.417 : 0.5) * g.W;
  return { left: cx - w / 2, top: g.floor - w, w };
}

export function Cake({ cake, lettering, style, alt }: { cake: string; lettering?: { lines: string[]; font: LetteringFont } | null; style: Record<string, string | number>; alt?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const key = cake + '|' + (lettering ? lettering.font + '|' + lettering.lines.join('\n') : '');
  useEffect(() => {
    let live = true;
    const draw = () => { if (live && box.current) drawLettering(box.current, cake, lettering?.lines || [], lettering?.font || 'thin'); };
    draw();
    letteringFontsReady().then(draw);
    return () => { live = false; };
  }, [key]);
  return (
    <div class="cakebox" ref={box} style={style}>
      <img src={IMG(`cake_${cake}.webp`)} alt={alt || ''} draggable={false} />
    </div>
  );
}

// mood: 만들기 화면용. 위에서부터 잔잔한 어둠(첫 화면보다 연하게) + 전구·불빛을 기본보다 또렷하게(첫 화면보다는 약하게)
export function Scene({ bg, mode = 'stage', children, veil = 0, reserve = 0, mood = false }: { bg: string; mode?: 'stage' | 'full'; children?: (g: Geo) => ComponentChildren; veil?: number; reserve?: number; mood?: boolean }) {
  const [ref, g] = useGeo(reserve);
  return (
    <>
    {mode === 'stage' && <img class="stageback" src={IMG(`bg_${bg}.webp`)} alt="" draggable={false} />}
    <div class={`scene ${mode}${mood ? ' mood' : ''}`} ref={ref}>
      {g && <img class="bgimg" src={IMG(`bg_${bg}.webp`)} alt="" draggable={false} style={{ left: g.left, top: g.top, width: g.iw, height: g.ih }} />}
      {g && mood && <div class="shade" />}
      {g && <Twinkle bg={bg} g={g} />}
      {g && <Flames bg={bg} g={g} />}
      {g && children?.(g)}
      {veil > 0 && <div class="veil" style={{ background: `rgba(20,10,6,${veil})` }} />}
    </div>
    </>
  );
}

// 난로불·양초 자리(배경마다 손으로 찍음)에 따뜻한 빛이 불규칙하게 일렁이게. [x, y, 반지름(그림 너비 비율), 난로면 1]
function Flames({ bg, g }: { bg: string; g: Geo }) {
  const pts = (FLAMES as Record<string, number[][]>)[bg] || [];
  return (
    <div class="flames" aria-hidden="true">
      {pts.map(([x, y, rr, hearth], i) => {
        const r = rr * g.iw, h = ((i + 3) * 2654435761) % 1000 / 1000;
        const d = (hearth ? 1.6 : 1.9) + h * 1.1;
        return <span key={i} class={hearth ? 'hearth' : ''} style={{ left: g.left + x * g.iw - r, top: g.top + y * g.ih - r, width: r * 2, height: r * 2 }}>
          <i style={{ animationDuration: d.toFixed(2) + 's', animationDelay: (-h * 3).toFixed(2) + 's' }} />
          <b style={{ animationDuration: (d * .55).toFixed(2) + 's', animationDelay: (-h * 2).toFixed(2) + 's' }} />
        </span>;
      })}
    </div>
  );
}

// 만드는 화면의 테이블: 고른 것들이 하나씩 쌓인다
export function Table({ g, cake, lettering, postcard }: { g: Geo; cake?: string | null; lettering?: { lines: string[]; font: LetteringFont } | null; postcard?: string | null }) {
  if (!cake && !postcard) return null;
  const r = cakeRect(g, !!postcard);
  const pw = 0.256 * g.W, ph = pw * 1.5;
  return (
    <>
      {cake && <Cake cake={cake} lettering={lettering} style={{ left: r.left, top: r.top, width: r.w, height: r.w }} />}
      {postcard && <img class="postcard-mini" src={IMG(`card_${postcard}.webp`)} alt="" style={{ left: 0.683 * g.W, top: g.floor - 6 - ph + 4, width: pw, height: ph }} />}
    </>
  );
}

// 배경 속 전구 자리(scripts/bulbs.mjs 로 찾음)에 따뜻한 빛을 얹어 하나씩 다른 박자로 깜빡이게
function Twinkle({ bg, g }: { bg: string; g: Geo }) {
  const pts = (BULBS as Record<string, number[][]>)[bg] || [];
  const r = Math.max(7, g.iw * 0.02);
  return (
    <div class="twinkle" aria-hidden="true">
      {pts.map(([x, y], i) => {
        const h = (i * 2654435761) % 1000 / 1000; // 점마다 고정된 무작위 값
        const hot = bg === 'fire' && x > .7 && y > .36 && y < .64; // 첫 화면 거실의 트리 전구만 더 밝게
        return <span key={i} class={hot ? 'hot' : undefined} style={{ left: g.left + x * g.iw - r, top: g.top + y * g.ih - r, width: r * 2, height: r * 2,
          animationDuration: (1.8 + h * 2.2).toFixed(2) + 's', animationDelay: (-h * 4).toFixed(2) + 's' }} />;
      })}
    </div>
  );
}
