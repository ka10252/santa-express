export interface Env { DB: D1Database; LOCK_SECRET: string; ASSETS: Fetcher }

export const EXPIRES_AT = Date.parse('2027-02-28T23:59:59+09:00');
export const MAX_TO = 10, NAME_MAX = 10, BODY_MAX = 500, HINT_MAX = 20, LETTER_LINES = 3, LETTER_LINE_MAX = 16;
export const BGS = ['fire', 'tree', 'dinner', 'attic', 'terrace', 'velvet'];
export const CAKES = ['snowman', 'tree', 'santa', 'berry', 'wreath'];
export const LETTERING_CAKES = ['berry', 'wreath'];
export const CARDS = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

export const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
export const bad = (msg: string, status = 400) => json({ error: msg }, status);

const ABC = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function rid(n: number) {
  const b = crypto.getRandomValues(new Uint8Array(n));
  let s = '';
  for (const x of b) s += ABC[x % ABC.length];
  return s;
}
const hex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
export async function sha256(s: string) { return hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))); }
export async function hmac(secret: string, msg: string) {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(msg)));
}
export const hashPin = (salt: string, pin: string) => sha256(`${salt}:${pin}`);
export const unlockToken = (env: Env, linkId: string, lockHash: string) => hmac(env.LOCK_SECRET || 'dev', `${linkId}:${lockHash}`);

const str = (v: unknown, max: number) => typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b-\u001f]/g, '').slice(0, max) : '';
const clean = (v: unknown, max: number) => str(v, max).trim();

export interface CardData {
  bg: string; cake: string; postcard: string;
  lettering: { lines: string[]; font: 'thin' | 'round' } | null;
  letter: { font: number; body: string }; from: string;
}
// 들어온 카드 내용을 검사하고 허용된 값만 남긴다
export function parseData(d: any): CardData | string {
  if (!d || typeof d !== 'object') return '내용이 없어요';
  if (!BGS.includes(d.bg)) return 'bg';
  if (!CAKES.includes(d.cake)) return 'cake';
  if (!CARDS.includes(d.postcard)) return 'postcard';
  let lettering: CardData['lettering'] = null;
  if (LETTERING_CAKES.includes(d.cake) && d.lettering && Array.isArray(d.lettering.lines)) {
    const lines = d.lettering.lines.map((l: unknown) => clean(l, LETTER_LINE_MAX)).filter(Boolean).slice(0, LETTER_LINES);
    if (lines.length) lettering = { lines, font: d.lettering.font === 'round' ? 'round' : 'thin' };
  }
  const font = Number.isInteger(d.letter?.font) && d.letter.font >= 0 && d.letter.font < 5 ? d.letter.font : 0;
  const body = str(d.letter?.body, BODY_MAX).replace(/\r/g, '');
  const from = clean(d.from, NAME_MAX); // 비워 둘 수 있음(엽서에 From 줄이 빠짐)
  return { bg: d.bg, cake: d.cake, postcard: d.postcard, lettering, letter: { font, body }, from };
}
export function parseNames(to: unknown): string[] | string {
  if (!Array.isArray(to)) return 'to';
  const names = to.map(n => clean(n, NAME_MAX)).filter(Boolean);
  // 한 명에게 보낼 때는 받는 사람을 비워 둘 수 있음(엽서에 To 줄이 빠짐)
  if (!names.length) return to.length <= 1 ? [''] : 'to';
  if (names.length > MAX_TO) return 'too many';
  return names;
}
export function parseLock(l: any): { on: boolean; pin: string | null; hint: string } | string {
  if (!l || !l.on) return { on: false, pin: null, hint: '' };
  const pin = l.pin == null ? null : String(l.pin);
  if (pin !== null && !/^\d{4}$/.test(pin)) return 'pin';
  const hint = clean(l.hint, HINT_MAX);
  if (/\d{3,}/.test(hint)) return 'hint has digits';
  return { on: true, pin, hint };
}
export const expired = () => Date.now() > EXPIRES_AT;
