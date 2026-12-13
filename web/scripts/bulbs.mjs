// 배경 그림에서 전구(작고 밝은 따뜻한 점) 자리를 찾아 src/bulbs.json 으로 저장한다
// 다시 만들기: node scripts/bulbs.mjs
import sharp from 'sharp';
import { writeFileSync } from 'fs';
const BGS = ['fire', 'tree', 'dinner', 'attic', 'terrace', 'velvet'];
const W = 400, H = 600, out = {};
for (const bg of BGS) {
  const { data } = await sharp(`public/img/bg_${bg}.webp`).resize(W, H).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const L = new Float32Array(W * H), warm = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) { const r = data[i * 3], g = data[i * 3 + 1], b = data[i * 3 + 2]; L[i] = .3 * r + .59 * g + .11 * b; warm[i] = r - b; }
  const at = (x, y) => L[y * W + x];
  const cand = [];
  for (let y = 8; y < H * .7; y++) // 테이블 윗면(반사광)은 뺀다
    for (let x = 8; x < W - 8; x++) {
    const v = at(x, y);
    if (v < 200 || warm[y * W + x] < 25) continue;
    let max = true;
    for (let dy = -3; dy <= 3 && max; dy++) for (let dx = -3; dx <= 3; dx++) if ((dx || dy) && at(x + dx, y + dy) > v) { max = false; break; }
    if (!max) continue;
    // 둘레(반지름 7)가 충분히 어두워야 작은 점: 불꽃·창문 같은 큰 밝은 덩어리는 뺀다
    let ring = 0, n = 0;
    for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; ring += at(Math.round(x + 7 * Math.cos(a)), Math.round(y + 7 * Math.sin(a))); n++; }
    ring /= n;
    if (v - ring < 55) continue;
    cand.push({ x, y, s: v - ring });
  }
  cand.sort((a, b) => b.s - a.s);
  const pts = [];
  for (const c of cand) { if (pts.every(p => Math.hypot(p.x - c.x, p.y - c.y) > 9)) pts.push(c); if (pts.length >= 60) break; }
  out[bg] = pts.map(p => [+(p.x / W).toFixed(4), +(p.y / H).toFixed(4)]);
  console.log(bg, pts.length);
}
writeFileSync('src/bulbs.json', JSON.stringify(out));
