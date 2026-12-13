import { ComponentChildren } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import { T } from '../i18n';

export const Chev = () => (
  <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#7E1F2C" stroke-width="1.9" stroke-linecap="square"><path d="M15 18l-6-6 6-6" /></svg>
);
export const Check = () => (
  <svg aria-hidden="true" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#7E1F2C" stroke-width="3" stroke-linecap="square"><path d="M4 12l5 5L20 6" /></svg>
);
export const KakaoIcon = () => (
  <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24"><path d="M12 3C6.5 3 2 6.6 2 11c0 2.8 1.8 5.3 4.6 6.7L5.6 21l3.9-2.6c.8.1 1.6.2 2.5.2 5.5 0 10-3.6 10-8S17.5 3 12 3z" fill="#191919" /></svg>
);
export const ShareIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5" /><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1" /></svg>
);
export const LinkIcon = () => (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#7E1F2C" stroke-width="1.8" stroke-linecap="round"><path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" /><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" /></svg>
);
export const DownIcon = () => (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#7E1F2C" stroke-width="1.8" stroke-linecap="round"><path d="M12 3v12" /><path d="M7 10l5 5 5-5" /><path d="M4 20h16" /></svg>
);
export const LockIcon = () => (
  <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#7E1F2C" stroke-width="1.8"><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></svg>
);
export const FlipIcon = () => (
  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#7E1F2C" stroke-width="1.7"><path d="M4 9a8 8 0 0 1 14-3l2 2" /><path d="M20 4v4h-4" /><path d="M20 15a8 8 0 0 1-14 3l-2-2" /><path d="M4 20v-4h4" /></svg>
);

export function BackBtn({ onClick }: { onClick: () => void }) {
  return <button type="button" class="iconbtn left" aria-label={T().back} onClick={onClick}><Chev /></button>;
}
export function Sheet({ children, tabbed, rise, label, fit, end }: { children: ComponentChildren; tabbed?: boolean; rise?: boolean; label?: string; fit?: boolean; end?: boolean }) {
  return <section class={`sheet${tabbed ? ' tabbed' : ''}${rise ? ' rise' : ''}${fit ? ' fit' : ''}${end ? ' end' : ''}`} aria-label={label}>{children}</section>;
}
export function Head({ title, sub }: { title: string; sub?: string }) {
  return <div><h2>{title}</h2>{sub && <p class="sub">{sub}</p>}</div>;
}

let toastSet: ((s: string) => void) | null = null;
export const toast = (s: string) => toastSet?.(s);
export function Toaster() {
  const [msg, setMsg] = useState('');
  useEffect(() => { toastSet = setMsg; return () => { toastSet = null; }; }, []);
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(''), 2200); return () => clearTimeout(t); }, [msg]);
  return msg ? <div class="toast" role="status">{msg}</div> : <div class="sr" role="status" />;
}

export function Modal({ title, children, onClose, closeLabel }: { title: string; children: ComponentChildren; onClose: () => void; closeLabel?: string }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    addEventListener('keydown', k); return () => removeEventListener('keydown', k);
  }, []);
  return (
    <div class="modal" role="dialog" aria-modal="true" aria-label={title} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
      <div class="panel"><h3>{title}</h3>{children}<div style="height:16px" /><button type="button" class="ghost" onClick={onClose}>{closeLabel || T().close}</button></div>
    </div>
  );
}
