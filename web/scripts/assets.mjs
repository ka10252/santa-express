// 디자인 원본(design-src/imagegen/out)에서 웹용 그림을 만든다. 확정 목록: docs/asset-plan.md
import sharp from 'sharp';
import { mkdirSync, copyFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = join(ROOT, 'design-src/imagegen/out');
const OUT = join(ROOT, 'web/public');
mkdirSync(join(OUT, 'img'), { recursive: true });
mkdirSync(join(OUT, 'fonts'), { recursive: true });

const jobs = [
  // 배경 6종 (세로 2:3)
  ...Object.entries({
    fire: 'layer_test/bg_fireplace__2.png', tree: 'batch_2/bg_tree__1.png', dinner: 'batch_2/bg_dinner__1.png',
    attic: 'batch_2/bg_attic__1.png', terrace: 'batch_8/bg_terrace_v3__1.png', velvet: 'batch_3/bg_velvet__1.png',
  }).flatMap(([k, f]) => [[f, `bg_${k}.webp`, 800, 82], [f, `bg_${k}_s.webp`, 200, 70]]),
  // 케이크 5종 (투명)
  ...Object.entries({
    snowman: 'batch_9/cake_snowman_v4__1.png', tree: 'batch_6/cake_tree_v2__1.png', santa: 'batch_9/cake_santa_v3__1.png',
    berry: 'batch_9/cake_strawberry_square_v3__1.png', wreath: 'batch_9/cake_wreath_front_v3__1.png',
  }).map(([k, f]) => [f, `cake_${k}.webp`, 640, 85]),
  // 엽서 앞면 8종 (2:3)
  ...Object.entries({
    a: 'postcard_1/card_A_cute_doodle__1.png', b: 'postcard_1/card_B_classic_tree__1.png', c: 'postcard_1/card_C_vintage_check__1.png',
    d: 'postcard_2/card_D_notext__1.png', e: 'postcard_1/card_E_simple__1.png', f: 'postcard_2/card_F_pen__1.png',
    g: 'postcard_2/card_G_pattern__1.png', h: 'postcard_3/card_H_oval_v2__1.png',
  }).flatMap(([k, f]) => [[f, `card_${k}.webp`, 720, 82], [f, `card_${k}_s.webp`, 200, 72]]),
  ['restyle_1/card_back_v3__1.png', 'card_back.webp', 900, 82],
  ['restyle_1/card_back_v3__1.png', 'card_back.jpg', 1080, 86],
  ['restyle_1/env_paper_v2__1.png', 'env_paper.webp', 320, 75],
  ['restyle_3/box_lid_ribbon_v3__1.png', 'box_lid.webp', 720, 85],
  ['restyle_4/box_open_empty_v3__1.png', 'box_open.webp', 720, 85],
  ['brand/logo.png', 'logo.webp', 900, 90],
  ['restyle_1/wax_seal_v2__1.png', 'seal.webp', 240, 85],
];

for (const [src, out, w, q] of jobs) {
  const img = sharp(join(SRC, src)).resize({ width: w, withoutEnlargement: true });
  const dst = join(OUT, 'img', out);
  if (out.endsWith('.webp')) await img.webp({ quality: q, alphaQuality: 90 }).toFile(dst);
  else await img.jpeg({ quality: q, mozjpeg: true }).toFile(dst);
}
// 카톡 미리보기(카카오는 jpg/png), 아이콘
await sharp(join(SRC, 'share/kakao_share_800x400.png')).jpeg({ quality: 86, mozjpeg: true }).toFile(join(OUT, 'img/kakao_share.jpg'));
for (const f of ['icon_192.png', 'icon_512.png', 'apple-touch-icon.png', 'icon_32.png']) copyFileSync(join(SRC, 'brand', f), join(OUT, f));
// 편지 글씨체 5종
// 나눔 2종(OFL)은 자주 쓰는 한글 2350자 + 영문·기호만 남긴 woff2 를 쓴다 (원본 7MB → 1MB). 만드는 법:
//   pyftsubset <원본>.woff --text-file=hangul2350.txt --unicodes="U+0020-007E,U+00A0-00FF,U+2010-2027,U+2030-205E,U+3000-303F,U+3131-318E,U+2190-21FF,U+2600-26FF,U+FF01-FF5E" --flavor=woff2 --layout-features='*'
//   (hangul2350.txt = EUC-KR 완성형 한글 2350자). 나머지 3종은 글꼴 허락 범위를 지키려고 고치지 않고 그대로 쓴다.
for (const f of ['NostalgicYaongiMom.woff2', 'Heejoy.woff2', 'BusanDandiHandwriting.woff2'])
  copyFileSync(join(ROOT, 'design-src/artifacts/letterfonts/fonts', f), join(OUT, 'fonts', f));
console.log('done', jobs.length + 1, 'images');
