// 이미지 2장 만들기: 테이블(배경+케이크+문구+엽서, 9:16) · 편지(엽서 뒷면, 2:3)
import { bodyMax, IMG, LETTER_FONTS, letterLine, letterSize, loadLetterFont, CardData } from './data';
import { drawLettering, letteringFontsReady } from './lettering';

const img = (src: string) => new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

async function letteringGlyphs(d: CardData) {
  if (!d.lettering?.lines.length) return null;
  await letteringFontsReady();
  const box = document.createElement('div');
  box.style.cssText = 'position:fixed;left:-9999px;top:0;width:500px;height:500px;visibility:hidden';
  document.body.appendChild(box);
  const lay = drawLettering(box, d.cake, d.lettering.lines, d.lettering.font);
  box.remove();
  return lay;
}

export async function tableImage(d: CardData, withCard: boolean): Promise<Blob> {
  const W = 1080, H = 1920, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d')!;
  const bg = await img(IMG(`bg_${d.bg}.webp`));
  const s = Math.max(W / bg.width, H / bg.height), iw = bg.width * s, ih = bg.height * s, top = (H - ih) / 2;
  x.drawImage(bg, (W - iw) / 2, top, iw, ih);
  const floor = top + 0.875 * ih;
  const cw = (withCard ? 0.556 : 0.6) * W, ccx = (withCard ? 0.417 : 0.5) * W, cl = ccx - cw / 2, ct = floor - cw;
  // 케이크 아래 그림자
  const sh = x.createRadialGradient(ccx, floor - cw * 0.04, 0, ccx, floor - cw * 0.04, cw * 0.45);
  sh.addColorStop(0, 'rgba(42,20,10,.45)'); sh.addColorStop(1, 'rgba(42,20,10,0)');
  x.save(); x.translate(ccx, floor - cw * 0.04); x.scale(1, 0.16); x.translate(-ccx, -(floor - cw * 0.04));
  x.fillStyle = sh; x.fillRect(ccx - cw * 0.5, floor - cw * 0.5, cw, cw); x.restore();
  x.drawImage(await img(IMG(`cake_${d.cake}.webp`)), cl, ct, cw, cw);
  const lay = await letteringGlyphs(d);
  if (lay) {
    const k = cw / 500;
    x.fillStyle = lay.color; x.strokeStyle = lay.color; x.lineJoin = 'round'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
    for (const gl of lay.glyphs) {
      x.save();
      x.translate(cl + gl.x * k, ct + gl.y * k); x.rotate(gl.rot * Math.PI / 180); x.scale(gl.sx, 1);
      x.font = `${gl.size * k}px ${lay.font}`; x.lineWidth = 1.1 * gl.size / 40 * k;
      x.fillText(gl.ch, 0, 0); x.strokeText(gl.ch, 0, 0);
      x.restore();
    }
  }
  if (withCard) {
    const pw = 0.256 * W, ph = pw * 1.5, pl = 0.683 * W, pb = floor - 6 * W / 360 + 4 * W / 360;
    const card = await img(IMG(`card_${d.postcard}.webp`));
    x.save(); x.translate(pl, pb); x.rotate(6 * Math.PI / 180);
    x.shadowColor = 'rgba(30,18,12,.45)'; x.shadowBlur = 30; x.shadowOffsetX = 10; x.shadowOffsetY = 24;
    const bw = 3 * W / 360;
    x.fillStyle = '#FBF7F0'; x.fillRect(-bw, -ph - bw, pw + 2 * bw, ph + 2 * bw);
    x.shadowColor = 'transparent';
    const cs = Math.max(pw / card.width, ph / card.height);
    x.beginPath(); x.rect(0, -ph, pw, ph); x.clip();
    x.drawImage(card, (pw - card.width * cs) / 2, -ph + (ph - card.height * cs) / 2, card.width * cs, card.height * cs);
    x.restore();
  }
  return new Promise(r => c.toBlob(b => r(b!), 'image/jpeg', 0.9));
}

function wrap(x: CanvasRenderingContext2D, text: string, maxW: number) {
  const out: string[] = [];
  for (const para of text.split('\n')) {
    if (!para) { out.push(''); continue; }
    let line = '';
    for (const word of para.split(/(\s+)/)) {
      if (!word) continue;
      const test = line + word;
      if (x.measureText(test).width <= maxW || !line.trim()) {
        if (x.measureText(test).width <= maxW) { line = test; continue; }
        // 한 단어가 한 줄보다 길면 글자 단위로 자른다
        for (const ch of word) { if (x.measureText(line + ch).width > maxW && line) { out.push(line); line = ''; } line += ch; }
        continue;
      }
      out.push(line.trimEnd()); line = word.trimStart();
    }
    out.push(line.trimEnd());
  }
  return out;
}

export async function letterImage(d: CardData, to: string): Promise<Blob> {
  const W = 1080, H = 1620, c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x = c.getContext('2d')!;
  x.drawImage(await img(IMG('card_back.jpg')), 0, 0, W, H);
  const f = LETTER_FONTS[d.letter.font];
  await loadLetterFont(d.letter.font);
  const left = W * 0.11, right = W * 0.89, top = H * 0.12, bottom = H * 0.89, maxW = right - left;
  // 엽서와 같게: To 는 위, From 은 아래에 고정. 내용은 그 사이에 맞춰 줄인다
  // 비워 둔 To/From 은 그리지 않는다. 둘 다 비었으면 내용만 가운데 정렬
  const hasTo = !!to.trim(), hasFrom = !!d.from.trim(), solo = !hasTo && !hasFrom;
  const nameRows = (hasTo ? 1 : 0) + (hasFrom ? 1 : 0);
  // 이름 줄은 기본 크기(ns). 내용(size)은 짧으면 키우고(엽서와 같게 한두 마디 2배 · 그 외 1.6배, 칸의 90%), 길면 줄인다
  const ns = letterSize(d.letter.font, W);
  const room = (bottom - top) - ns * 1.6 * nameRows - (nameRows ? ns * 1.2 : 0); // To·From 줄과 그 사이 여백
  let size = ns * bodyMax(d.letter.body), lines: string[] = [];
  for (let i = 0; i < 60; i++) {
    x.font = `${size}px '${f.fam}'`;
    lines = wrap(x, d.letter.body, maxW);
    const fill = size > ns ? room * 0.9 : room;
    if (lines.length * letterLine(ns, size) <= fill || size < 18) break;
    size = size > ns && size * 0.96 < ns ? ns : size * 0.96;
  }
  await document.fonts.load(`${size}px '${f.fam}'`, '가');
  const nameFont = `${ns}px '${f.fam}'`, bodyFont = `${size}px '${f.fam}'`;
  x.font = nameFont;
  x.fillStyle = '#5A3020'; x.textBaseline = 'top';
  const wg = f.fam === 'WoodGarden';
  if (wg) { x.strokeStyle = '#5A3020'; x.lineWidth = size * 0.035; }
  const put = (ln: string, y: number, cx = false) => { const lx = cx ? (W - x.measureText(ln).width) / 2 : left; x.fillText(ln, lx, y); if (wg) x.strokeText(ln, lx, y); };
  if (hasTo) put(`To. ${to}`, top + ns * 0.25);
  if (hasFrom) put(`From. ${d.from}`, bottom - ns * 1.6 + ns * 0.25);
  x.font = bodyFont; if (wg) x.lineWidth = size * 0.035;
  // 내용은 To · From 사이(둘 다 없으면 엽서 전체) 가운데
  const a = hasTo ? top + ns * 1.6 + ns * 0.7 : top, z = hasFrom ? bottom - ns * 1.6 - ns * 0.5 : bottom;
  const bodyTop = a + Math.max(0, ((z - a) - lines.length * letterLine(ns, size)) / 2);
  lines.forEach((ln, i) => put(ln, bodyTop + i * letterLine(ns, size) + (letterLine(ns, size) - size) / 2, solo));
  return new Promise(r => c.toBlob(b => r(b!), 'image/jpeg', 0.92));
}

// 기기 공유창으로 사진첩 저장. 안 되면 화면에 띄워 길게 눌러 저장하게 한다
export async function saveBlobs(files: { blob: Blob; name: string }[]): Promise<'shared' | 'show' | 'cancel'> {
  const fs = files.map(f => new File([f.blob], f.name, { type: 'image/jpeg' }));
  const nav = navigator as any;
  if (nav.canShare?.({ files: fs })) {
    try { await nav.share({ files: fs }); return 'shared'; } catch (e: any) { if (e?.name === 'AbortError') return 'cancel'; }
  }
  return 'show';
}
