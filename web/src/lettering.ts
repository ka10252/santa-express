// 케이크 레터링 (design-src/imagegen/out/lettering/letter.js 를 옮김)
// box = 케이크 그림과 같은 크기의 상자(position:relative). 좌표는 그림 크기 기준 %.
import { LETTERING_FONTS, LetteringFont } from './data';

const NS = 'http://www.w3.org/2000/svg';
const U = 5; // 1% = 5단위 → 그림 전체 500x500

export const LET_CAKES: Record<string, { spot: { l: number; t: number; w: number; h: number }; fit: { pad: number; minW: number }; color: string; cyl?: { cx: number; R: number; b: number } }> = {
  berry: { spot: { l: 27, t: 46, w: 46, h: 24 }, fit: { pad: 6, minW: 0 }, color: '#ad2a24' },
  wreath: { spot: { l: 13, t: 44, w: 74, h: 26 }, fit: { pad: 2, minW: 150 }, color: '#f2d9b4', cyl: { cx: 50, R: 40, b: 18 } },
};

const FILTER = `<filter id="paint" x="-20%" y="-30%" width="140%" height="160%" color-interpolation-filters="sRGB">
  <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="2" seed="7" result="n"/>
  <feDisplacementMap in="SourceGraphic" in2="n" scale="1.3" xChannelSelector="R" yChannelSelector="G" result="d"/>
  <feColorMatrix in="d" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 1 0" result="a"/>
  <feOffset in="a" dx="-0.7" dy="-0.9" result="ao"/>
  <feComposite in="a" in2="ao" operator="out" result="edge"/>
  <feGaussianBlur in="edge" stdDeviation="0.4" result="edgeb"/>
  <feFlood flood-color="#4a1c10" flood-opacity=".22"/><feComposite in2="edgeb" operator="in" result="dark"/>
  <feComposite in="dark" in2="a" operator="in" result="dark2"/>
  <feTurbulence type="fractalNoise" baseFrequency="0.8 0.25" numOctaves="1" seed="2" result="g"/>
  <feColorMatrix in="g" type="matrix" values="0 0 0 0 1  0 0 0 0 0.95  0 0 0 0 0.85  0 0 0 0.35 -0.12" result="g2"/>
  <feComposite in="g2" in2="a" operator="in" result="grain"/>
  <feMerge><feMergeNode in="d"/><feMergeNode in="grain"/><feMergeNode in="dark2"/></feMerge>
</filter>`;

export function letteringFontsReady() {
  return Promise.all(['Yellowtail', 'Pacifico', 'Nanum Pen Script', 'Jua'].map(f => document.fonts.load(`40px '${f}'`, 'Merry 메리')))
    .catch(() => {}).then(() => document.fonts.ready);
}
function ensureFilter() {
  if (document.getElementById('paint')) return;
  const s = document.createElementNS(NS, 'svg');
  s.setAttribute('width', '0'); s.setAttribute('height', '0'); s.setAttribute('aria-hidden', 'true');
  s.style.position = 'absolute';
  s.innerHTML = '<defs>' + FILTER + '</defs>';
  document.body.appendChild(s);
}
function text(attrs: Record<string, string | number>) {
  const t = document.createElementNS(NS, 'text');
  for (const [k, v] of Object.entries(attrs)) t.setAttribute(k, String(v));
  return t;
}

// 글자 하나하나의 자리(그림 500x500 좌표)를 계산해 돌려준다. 화면(SVG)과 이미지 저장(canvas)이 같이 쓴다
export interface Glyph { ch: string; x: number; y: number; size: number; rot: number; sx: number }
export interface Layout { glyphs: Glyph[]; color: string; font: string; flat?: { lines: string[]; k: number; cx: number; cy: number; bx: number; by: number; gap: number } }

export function drawLettering(box: HTMLElement, cake: string, lines: string[], font: LetteringFont): Layout | null {
  ensureFilter();
  let svg = box.querySelector('svg.letter') as SVGSVGElement | null;
  if (!svg) {
    svg = document.createElementNS(NS, 'svg') as SVGSVGElement;
    svg.setAttribute('class', 'letter');
    svg.setAttribute('viewBox', '0 0 500 500');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible;pointer-events:none;z-index:2';
    box.appendChild(svg);
  }
  svg.innerHTML = '';
  const C = LET_CAKES[cake];
  if (!C || !lines.length) return null;
  const F = LETTERING_FONTS[font], col = C.color;
  const g = document.createElementNS(NS, 'g');
  g.setAttribute('filter', 'url(#paint)');
  svg.appendChild(g);
  const base = { 'font-family': F.f, fill: col, stroke: col, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' };
  const t = text({ ...base, 'font-size': 40, 'text-anchor': 'middle', 'letter-spacing': F.gap, 'stroke-width': 1.1 });
  lines.forEach((ln, i) => {
    const sp = document.createElementNS(NS, 'tspan');
    sp.setAttribute('x', '0'); sp.setAttribute('dy', i ? '1.1em' : '0'); sp.textContent = ln;
    t.appendChild(sp);
  });
  g.appendChild(t);
  const b = t.getBBox();
  const S = C.spot;
  const W = Math.max(b.width + 2 * C.fit.pad, C.fit.minW), H = b.height + 2 * C.fit.pad;
  const k = Math.min(S.w * U / W, S.h * U / H);
  const cx = (S.l + S.w / 2) * U, cy = (S.t + S.h / 2) * U;
  const bx = b.x + b.width / 2, by = b.y + b.height / 2;

  const glyphs: Glyph[] = [];
  const chars = [...lines.join('')];
  const n = t.getNumberOfChars();
  for (let i = 0; i < n && i < chars.length; i++) {
    if (!chars[i].trim()) continue;
    const e = t.getExtentOfChar(i), p = t.getStartPositionOfChar(i);
    const x0 = cx + k * (e.x + e.width / 2 - bx);
    const y0 = cy + k * (p.y - by);
    if (!C.cyl) { glyphs.push({ ch: chars[i], x: x0, y: y0, size: 40 * k, rot: 0, sx: 1 }); continue; }
    const R = C.cyl.R * U, eb = C.cyl.b * U, ccx = C.cyl.cx * U;
    const th = Math.max(-1.3, Math.min(1.3, (x0 - ccx) / R));
    const c = Math.cos(th);
    glyphs.push({ ch: chars[i], x: ccx + R * Math.sin(th), y: y0 - eb * (1 - c), size: 40 * k, rot: Math.atan2(-eb * Math.sin(th), R * c) * 180 / Math.PI, sx: c });
  }
  if (!C.cyl) {
    t.setAttribute('transform', `translate(${cx},${cy}) scale(${k}) translate(${-bx},${-by})`);
    return { glyphs, color: col, font: F.f };
  }
  for (const gl of glyphs) {
    const el = text({ ...base, 'font-size': gl.size, 'text-anchor': 'middle', 'stroke-width': 1.1 * gl.size / 40, transform: `translate(${gl.x},${gl.y}) rotate(${gl.rot}) scale(${gl.sx},1)` });
    el.textContent = gl.ch;
    g.appendChild(el);
  }
  t.remove();
  return { glyphs, color: col, font: F.f };
}
