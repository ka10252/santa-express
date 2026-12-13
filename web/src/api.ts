import type { CardData } from './data';

export interface LinkInfo { id: string; to: string; opened?: boolean }
export interface Created { cardId: string; editToken: string; links: LinkInfo[] }
export interface LockInput { on: boolean; pin?: string | null; hint?: string }
export interface Received { locked: false; to: string; data: CardData; lang: string; reply: boolean; parentFrom: string | null }
export interface LockedInfo { locked: true; hint: string; bg: string; from: string; lang: string; retryAfter: number }

async function req<T>(path: string, init?: RequestInit): Promise<{ status: number; body: T }> {
  const r = await fetch(path, { ...init, headers: { 'content-type': 'application/json', ...(init?.headers || {}) } });
  let body: any = null;
  try { body = await r.json(); } catch { /* 빈 응답 */ }
  return { status: r.status, body };
}

export const createCard = (b: { data: CardData; to: string[]; lock: LockInput; parent?: string | null; lang: string }) =>
  req<Created>('/api/cards', { method: 'POST', body: JSON.stringify(b) });
export const loadEdit = (token: string) =>
  req<{ cardId: string; data: CardData; lock: { on: boolean; hint: string }; parent: string | null; lang: string; links: LinkInfo[] }>(`/api/cards/edit/${token}`);
export const saveEdit = (token: string, b: { data: CardData; to: string[]; lock: LockInput }) =>
  req<Created>(`/api/cards/edit/${token}`, { method: 'PUT', body: JSON.stringify(b) });
export const openLink = (id: string, unlock?: string | null) =>
  req<Received | LockedInfo>(`/api/l/${id}`, { headers: unlock ? { 'x-unlock': unlock } : {} });
export const tryPin = (id: string, pin: string) =>
  req<{ ok: boolean; token?: string; card?: Received; remaining?: number; retryAfter?: number }>(`/api/l/${id}/unlock`, { method: 'POST', body: JSON.stringify({ pin }) });
export const interest = (feature: string, ref?: string) =>
  req('/api/interest', { method: 'POST', body: JSON.stringify({ feature, ref }) }).catch(() => null);

export const linkUrl = (id: string) => `${location.origin}/c/${id}`;
export const editUrl = (token: string) => `${location.origin}/e/${token}`;
