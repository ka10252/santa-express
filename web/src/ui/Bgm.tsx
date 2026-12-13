// 배경음악: Pixabay "Jingle Bells"(lNPLUSMUSIC, Pixabay Content License · 출처 표기 필요 없음)
// 휴대폰은 사용자가 화면을 한 번 누르기 전에는 소리를 낼 수 없어서, 첫 터치에 작게 시작해 천천히 키운다.
// 오른쪽 위 버튼으로 켜고 끄며, 고른 값은 이 기기에 기억한다. 다른 앱으로 가면 멈추고 돌아오면 이어서.
import { useEffect, useRef, useState } from 'preact/hooks';
import { T } from '../i18n';

// 아이폰은 코드로 소리 크기를 못 바꿔서, 파일 자체를 작게 만들어 둔다(design-src/audio 참고). 다른 기기는 천천히 키우기만
const SRC = '/audio/bgm.mp3', VOL = 1, KEY = 'bgm';

export function Bgm() {
  const t = T();
  const [on, setOn] = useState(() => localStorage.getItem(KEY) !== 'off');
  const [ok, setOk] = useState(true); // 음악 파일을 못 받으면 버튼도 숨김
  const a = useRef<HTMLAudioElement | null>(null);
  const fade = useRef(0);

  const get = () => {
    if (!a.current) {
      const el = new Audio(SRC); el.loop = true; el.preload = 'auto'; el.volume = 0;
      el.addEventListener('error', () => setOk(false));
      a.current = el;
    }
    return a.current;
  };
  // 첫 프레임 시각이 t0 보다 앞설 수 있어 0 아래로 내려가지 않게 막는다
  const play = (): Promise<boolean> => {
    const el = get();
    cancelAnimationFrame(fade.current);
    return el.play().then(() => {
      const v0 = el.volume, t0 = performance.now();
      const step = (now: number) => { const k = Math.min(1, Math.max(0, (now - t0) / 1500)); el.volume = v0 + (VOL - v0) * k; if (k < 1) fade.current = requestAnimationFrame(step); };
      fade.current = requestAnimationFrame(step);
      return true;
    }).catch(() => false); // 아직 터치 전: 다음 터치에 다시
  };
  const stop = () => { cancelAnimationFrame(fade.current); a.current?.pause(); };

  // 첫 터치에 시작 (켜 둔 경우)
  useEffect(() => {
    if (!on) return;
    const off = () => { removeEventListener('pointerup', go, true); removeEventListener('keydown', go, true); };
    const go = () => { play().then(ok => { if (ok) off(); }); };
    addEventListener('pointerup', go, true); addEventListener('keydown', go, true);
    return off;
  }, [on]);
  // 화면을 떠나면 멈추고, 돌아오면 이어서
  useEffect(() => {
    const vis = () => { if (document.hidden) a.current?.pause(); else if (on && a.current && a.current.currentTime > 0) play(); };
    document.addEventListener('visibilitychange', vis);
    return () => document.removeEventListener('visibilitychange', vis);
  }, [on]);

  if (!ok) return null;
  const toggle = () => {
    const n = !on; setOn(n); localStorage.setItem(KEY, n ? 'on' : 'off');
    if (n) play(); else stop();
  };
  return (
    <button type="button" class="soundbtn" aria-pressed={on} aria-label={on ? t.bgmOff : t.bgmOn} onClick={toggle}>
      <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M4 9.5h3.2L12 5.5v13l-4.8-4H4z" />
        {on ? <><path d="M15.5 9a4.2 4.2 0 0 1 0 6" /><path d="M18.2 6.5a7.8 7.8 0 0 1 0 11" /></> : <path d="m16 9.5 5 5m0-5-5 5" />}
      </svg>
    </button>
  );
}
