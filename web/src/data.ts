// 고를 수 있는 것들 (docs/asset-plan.md 확정 목록)
export const IMG = (f: string) => `/img/${f}`;

export const BGS = [
  { id: 'fire', ko: '벽난로 앞', en: 'Fireplace' },
  { id: 'tree', ko: '트리 옆 거실', en: 'By the tree' },
  { id: 'dinner', ko: '디너 테이블', en: 'Dinner table' },
  { id: 'attic', ko: '다락방 창가', en: 'Attic window' },
  { id: 'terrace', ko: '눈 오는 테라스', en: 'Snowy terrace' },
  { id: 'velvet', ko: '벨벳 방', en: 'Velvet room' },
] as const;

export const CAKES = [
  { id: 'snowman', ko: '눈사람', en: 'Snowman', lettering: false },
  { id: 'tree', ko: '트리', en: 'Tree', lettering: false },
  { id: 'santa', ko: '산타', en: 'Santa', lettering: false },
  { id: 'berry', ko: '딸기 사각', en: 'Strawberry', lettering: true },
  { id: 'wreath', ko: '리스', en: 'Wreath', lettering: true },
] as const;

export const CARDS = [
  { id: 'd', ko: '밤하늘 썰매', en: 'Night sleigh' },
  { id: 'a', ko: '귀여운 낙서', en: 'Doodles' },
  { id: 'b', ko: '줄무늬 트리', en: 'Striped tree' },
  { id: 'c', ko: '빈티지 체크', en: 'Vintage check' },
  { id: 'e', ko: '심플 리스', en: 'Simple wreath' },
  { id: 'f', ko: '펜 그림', en: 'Pen sketch' },
  { id: 'g', ko: '겨울 패턴', en: 'Winter pattern' },
  { id: 'h', ko: '타원 창', en: 'Oval window' },
] as const;

// 편지 글씨체 5종. size = 엽서 폭 290px일 때 크기(보이는 크기를 맞춘 값). 엽서 폭에 비례
export const LETTER_FONTS = [
  { fam: 'Sonpyeonji', file: 'Sonpyeonji.woff2', ko: '나눔 손편지체', en: 'Nanum Letter', size: 19, extra: {} },
  { fam: 'NostalgicYaongiMom', file: 'NostalgicYaongiMom.woff2', ko: '그리운 야옹이엄마', en: 'Yaongi', size: 15, extra: {} },
  { fam: 'WoodGarden', file: 'WoodGarden.woff2', ko: '나눔 나무정원', en: 'Wood Garden', size: 17, extra: { WebkitTextStroke: '.6px currentColor' } },
  { fam: 'Heejoy', file: 'Heejoy.woff2', ko: '히조이', en: 'Heejoy', size: 16, extra: {} },
  { fam: 'BusanDandiHandwriting', file: 'BusanDandiHandwriting.woff2', ko: '부산단디손글씨', en: 'Busan Dandi', size: 14, extra: {} },
] as const;
// 짧은 편지 글씨를 키우는 최대 배율(엽서 화면 · 저장 이미지 같게). 가장 작은 글씨는 size(기본 크기)
// 한두 마디(공백 빼고 15자 이하)는 최대 2배, 그보다 긴 편지는 최대 1.6배. 칸에 안 들어가면 그 아래로 줄인다
export const bodyMax = (body: string) => [...body.replace(/\s/g, '')].length <= 15 ? 2 : 1.6;
// 줄 간격: 기본 크기에선 1.5배, 키운 만큼은 1.15배만 더해 글씨가 커져도 줄 사이가 확 벌어지지 않게
export const letterLine = (base: number, size: number) => base * 1.5 + (size - base) * 1.15;
export const letterSize = (i: number, cardW: number) => Math.round(LETTER_FONTS[i].size * cardW / 290 * 10) / 10;

const loadedFonts = new Set<number>();
export function loadLetterFont(i: number) {
  if (loadedFonts.has(i)) return document.fonts.load(`20px '${LETTER_FONTS[i].fam}'`, '가');
  loadedFonts.add(i);
  const f = LETTER_FONTS[i];
  const face = new FontFace(f.fam, `url(/fonts/${f.file})`, { display: 'swap' });
  document.fonts.add(face);
  return face.load().catch(() => face);
}

// 케이크 레터링: 영문 필기체 2종 (한글은 비슷한 손글씨로 대체)
export const LETTERING_FONTS = {
  thin: { ko: '영문 필기체', en: 'Script', f: "'Yellowtail','Nanum Pen Script'", gap: 0.5 },
  round: { ko: '통통 필기체', en: 'Round script', f: "'Pacifico','Jua'", gap: 3 },
} as const;
export type LetteringFont = keyof typeof LETTERING_FONTS;

export const LIMITS = { names: 10, name: 10, body: 500, hint: 20, lines: 3, line: 16 };
export const KEEP_UNTIL = '2027-02-28';

export interface CardData {
  bg: string; cake: string; postcard: string;
  lettering: { lines: string[]; font: LetteringFont } | null;
  letter: { font: number; body: string }; from: string;
}
export const hasLettering = (cake: string) => !!CAKES.find(c => c.id === cake)?.lettering;
