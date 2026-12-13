// 아주 작은 상태 저장소: set 하면 구독한 화면이 다시 그려진다
import { useEffect, useState } from 'preact/hooks';
export function signal<T>(v: T) {
  const subs = new Set<(v: T) => void>();
  return {
    get: () => v,
    set(n: T) { v = n; subs.forEach(f => f(v)); },
    sub(f: (v: T) => void) { subs.add(f); return () => { subs.delete(f); }; },
  };
}
export function useSignal<T>(s: ReturnType<typeof signal<T>>) {
  const [, force] = useState(0);
  useEffect(() => s.sub(() => force(x => x + 1)), [s]);
  return s.get();
}
