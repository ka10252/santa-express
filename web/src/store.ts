// 이 기기에만 남기는 것: 만들던 내용(임시 저장), 보낸 카드, 연 카드
const get = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
const put = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* 저장 공간 없음 */ } };

export const draft = { load: <T,>() => get<T | null>('draft', null), save: (v: unknown) => put('draft', v), clear: () => localStorage.removeItem('draft') };
export const unlockFor = { get: (id: string) => localStorage.getItem(`unlock:${id}`), set: (id: string, t: string) => localStorage.setItem(`unlock:${id}`, t) };
export const seen = { has: (id: string) => !!localStorage.getItem(`seen:${id}`), set: (id: string) => localStorage.setItem(`seen:${id}`, '1') };
export interface SentRec { cardId: string; editToken: string; links: { id: string; to: string }[]; at: number; pin?: string }
export const sentCards = {
  all: () => get<SentRec[]>('sent', []),
  add: (r: SentRec) => put('sent', [r, ...sentCards.all().filter(x => x.cardId !== r.cardId)].slice(0, 50)),
};
