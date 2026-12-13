// 첫 화면 (시안 B 확정): 어두운 밤 장면 + 가운데 케이크 하나 + 눈. 흰 시트 없이 글과 버튼을 장면 위에 얹음
import { IMG } from '../data';
import { lang, setLang, T } from '../i18n';
import { Cake, Scene } from '../ui/Scene';

const LET = { lines: ['Merry', 'Christmas'], font: 'thin' as const };

export function Start({ onStart }: { onStart: () => void }) {
  const t = T();
  const L = lang.get();
  return (
    <div class={`sv sv-b${L === 'en' ? ' en' : ''}`}>
      <Scene bg="fire" mode="full">
        {g => {
          const w = Math.min(.64 * g.W, g.floor * .6), lift = Math.round(g.H * .088); // 케이크를 테이블 위에서 조금 뒤(위)쪽으로
          return (
            <>
              <div class="spotlight" />
              <Cake cake="berry" lettering={LET} style={{ left: (g.W - w) / 2, top: g.floor - w - lift, width: w, height: w }} />
            </>
          );
        }}
      </Scene>
      <Snow />
      <div class="langseg" role="group" aria-label="Language">
        <button type="button" aria-pressed={L === 'ko'} onClick={() => setLang('ko')} lang="ko">한국어</button>
        <button type="button" aria-pressed={L === 'en'} onClick={() => setLang('en')} lang="en">English</button>
      </div>
      <div class="sv-top">
        <h1><img src={IMG('logo.webp')} alt={L === 'ko' ? '산타 익스프레스' : 'Santa Express'} /></h1>
        <p>{t.tagline}</p>
      </div>
      <div class="sv-bottom">
        <button type="button" class="btn" onClick={onStart}>{t.start}</button>
      </div>
    </div>
  );
}

function Snow() {
  const flakes = Array.from({ length: 28 }, (_, i) => ({ l: (i * 37) % 100, d: 6 + (i * 13) % 7, delay: -((i * 7) % 12), s: 3 + (i % 4) * 1.3 }));
  return <div class="snow" aria-hidden="true">{flakes.map((f, i) => <span key={i} style={{ left: f.l + '%', width: f.s, height: f.s, animationDuration: f.d + 's', animationDelay: f.delay + 's' }} />)}</div>;
}
