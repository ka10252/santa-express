import { render } from 'preact';
import { App } from './app';
import { lang } from './i18n';
import './styles.css';

document.documentElement.lang = lang.get();
// 키보드가 올라오면 보이는 높이에 맞춘다 (아래 시트가 키보드 위에 오도록)
const vv = window.visualViewport;
const fit = () => { if (vv) document.documentElement.style.setProperty('--vvh', vv.height + 'px'); if (window.scrollY) window.scrollTo(0, 0); };
vv?.addEventListener('resize', fit); fit();
// 휴대폰 뒤로 가기: 브라우저가 예전 스크롤 위치를 되살려 화면이 위로 밀리지 않게
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
addEventListener('popstate', () => requestAnimationFrame(() => { window.scrollTo(0, 0); const a = document.getElementById('app'); if (a) a.scrollTop = 0; }));
render(<App />, document.getElementById('app')!);
