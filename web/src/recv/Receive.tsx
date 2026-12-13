// 받는 화면: (비밀번호) → 상자 열기 → 케이크 → 봉투 → 엽서 뒤집어 읽기 → 답장 / 이미지로 간직하기
// 비밀번호 뒤로는 엽서를 다 읽을 때까지 화면에 글자·버튼을 띄우지 않는다. 눌러야 할 것은 살짝 움직여 알려 준다
import { useEffect, useRef, useState } from 'preact/hooks';
import { CardData, IMG } from '../data';
import { lang, T } from '../i18n';
import { LockedInfo, openLink, Received, tryPin } from '../api';
import { seen, unlockFor } from '../store';
import { Cake, cakeRect, Geo, Scene } from '../ui/Scene';
import { EnvelopeParts, EH, EW } from '../ui/Envelope';
import { LetterBack } from '../ui/Postcard';
import { BackBtn, Sheet } from '../ui/kit';
import { SaveSheet } from '../ui/SaveSheet';

// 받는 화면 끝: 엽서 위 '처음부터 다시 보기' 자리 · 맨 아래 시트 높이(styles.css .sheet.end 와 같게) · 다시 보기가 뜨기까지
const END_TOP = 100, END_SHEET = 248, REPLAY_DELAY = 4000;
const SaveIcon = () => <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 4v11" /><path d="M7 10.5 12 15.5l5-5" /><path d="M5 19.5h14" /></svg>;
const ReplayIcon = () => <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7" /><path d="M4 4v4.5h4.5" /></svg>;
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const cl = (x: number) => Math.min(1, Math.max(0, x));
const seg = (t: number, [a, b]: number[]) => cl((t - a) / (b - a));
const eio = (x: number) => x < .5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2;
const eio3 = (p: number) => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
const eout = (x: number) => 1 - Math.pow(1 - x, 3);
const ein = (x: number) => x * x;
const ein3 = (x: number) => x * x * x;

// 상자 열기 (design-src/imagegen/out/giftbox 시안을 옮김)
const BT = { lift: [0, 750], away: [500, 1300], swap: [60, 140], rise: [600, 1450], sink: [1200, 1950], land: [1450, 2150], end: 2250 };
type BoxRefs = Record<'box' | 'lid' | 'body' | 'opBack' | 'opFront' | 'clip' | 'cake', HTMLElement | null>;
function boxFrame(r: BoxRefs, t: number) {
  const li = eio(seg(t, BT.lift)), aw = ein(seg(t, BT.away));
  r.lid!.style.transform = `translate(${-150 * aw}%,${-32 * li - 22 * aw}%) rotate(${-3 * li - 16 * aw}deg)`;
  const sw = seg(t, BT.swap);
  r.body!.style.opacity = String(1 - sw);
  const ri = eout(seg(t, BT.rise)), la = eio(seg(t, BT.land)), sk = eio(seg(t, BT.sink));
  const cy = 72 - 90 * ri + 18 * la;
  const squash = Math.sin(cl((t - BT.land[1] + 180) / 180) * Math.PI) * .03;
  r.cake!.style.opacity = t >= BT.rise[0] ? '1' : '0';
  r.cake!.style.transform = `translateY(${cy}%) scale(${1 + squash},${1 - squash})`;
  for (const e of [r.opBack!, r.opFront!]) {
    e.style.transform = `translate(.54%,${1.95 + 40 * sk}%) scale(.973)`;
    e.style.opacity = String(sw * (1 - cl((sk - .45) / .35)));
  }
  if (t > 0) r.box!.style.transform = 'none';
  const sx = 4.75 - 64.75 * cl((sk - .5) / .5);
  r.clip!.style.clipPath = `inset(-300% ${sx}% ${Math.max(-50, 2.4 - 40 * sk)}% ${sx}%)`;
}

// 봉투 열기 (design-src/imagegen/out/postcard 시안을 옮김)
const ET = { press: [0, 260], flap: [200, 1050], sealFade: [380, 760], rise: [780, 1780], out: [1600, 2500], center: [1600, 2700], end: 3000 };
const RISE = -240, CARD_S = 1.1;
const ENV_IMGS = ['env_back.webp', 'env_pocket.webp', 'env_flap_out.webp', 'env_flap_in.webp', 'seal.webp'];
const HOLD_CLIP = 'inset(-900px 0 0 0)'; // 봉투 아래로는 엽서가 안 보이게
type EnvRefs = Record<'back' | 'hold' | 'card' | 'pocket' | 'flap' | 'sticker', HTMLElement | null>;
function envFrame(r: EnvRefs, t: number) {
  if (t > 0) r.sticker!.classList.remove('idle');
  const pr = seg(t, ET.press);
  const ss = pr < .5 ? 1 - .1 * eio3(pr * 2) : .9 + .14 * eout((pr - .5) * 2);
  r.sticker!.style.transform = `scale(${pr >= 1 ? 1.04 : ss})`;
  r.sticker!.style.opacity = String(1 - ein3(seg(t, ET.sealFade)));
  const fa = 180 * eio3(seg(t, ET.flap));
  const op = ein3(seg(t, ET.out)), dy = 360 * op;
  r.flap!.style.transform = `translateY(${dy}px) rotateX(${fa}deg)`;
  r.flap!.style.zIndex = fa > 90 ? '2' : '5';
  r.flap!.style.opacity = String(1 - op);
  for (const e of [r.back!, r.pocket!]) { e.style.transform = `translateY(${dy}px)`; e.style.opacity = String(1 - op); }
  const rp = eout(seg(t, ET.rise)), cp = eio3(seg(t, ET.center));
  const y = RISE * rp + 46 * cp, sc = 1 + (CARD_S - 1) * cp, rot = -1.4 * Math.sin(Math.PI * seg(t, ET.rise));
  r.card!.style.transform = `translateY(${y}px) rotate(${rot}deg) scale(${sc})`;
  r.hold!.style.clipPath = t >= ET.out[0] ? 'none' : HOLD_CLIP;
  r.hold!.style.zIndex = t >= ET.center[1] ? '7' : '3';
}
function run(dur: number, f: (t: number) => void, done: () => void) {
  if (reduced()) { f(dur); done(); return () => {}; }
  let raf = 0; const t0 = performance.now();
  const step = (now: number) => { const t = Math.min(dur, now - t0); f(t); if (t < dur) raf = requestAnimationFrame(step); else done(); };
  raf = requestAnimationFrame(step);
  return () => cancelAnimationFrame(raf);
}

type Phase = 'locked' | 'box' | 'opening' | 'cake' | 'env' | 'envCenter' | 'envOpen' | 'card' | 'read' | 'end' | 'save';
type Load = { k: 'loading' } | { k: 'err'; code: 'expired' | 'notfound' | 'fail' } | { k: 'locked'; info: LockedInfo } | { k: 'ok'; r: Received };

// 카드 정보를 받는 동안: 서버가 페이지에 넣어 준 배경(card-bg) 위에 닫힌 상자를 먼저 그린다. 누를 수는 없고 살짝 흔들리며 기다림
function Waiting({ id }: { id: string }) {
  const meta = (n: string) => document.querySelector<HTMLMetaElement>(`meta[name="${n}"]`)?.content || '';
  const bg = meta('card-bg');
  if (!bg) return <div class="scene full" style="background:#2a1d17" aria-busy="true" />;
  const locked = meta('card-lock') === '1', again = seen.has(id);
  return (
    <div aria-busy="true">
      <Scene bg={bg} mode={locked ? 'stage' : 'full'}>
        {g => {
          if (again) return null;
          const c = cakeRect(g, false);
          return (
            <div class="spot" style={{ left: c.left, top: c.top, width: c.w, height: c.w }}>
              <div class="boxS"><div class="boxB waiting">
                <img class="body" src={IMG('box_lid.webp')} alt="" />
                <img class="lid" src={IMG('box_lid.webp')} alt="" />
              </div></div>
            </div>
          );
        }}
      </Scene>
    </div>
  );
}

export function Receive({ id }: { id: string }) {
  const [st, setSt] = useState<Load>({ k: 'loading' });
  // 받는 화면은 폰에서 주로 보니 아래 시트 버튼을 바닥에서 더 띄움 (styles.css 의 body.recv)
  useEffect(() => { document.body.classList.add('recv'); return () => document.body.classList.remove('recv'); }, []);
  const load = () => {
    setSt({ k: 'loading' });
    openLink(id, unlockFor.get(id)).then(({ status, body }) => {
      if (status === 410) return setSt({ k: 'err', code: 'expired' });
      if (status === 404) return setSt({ k: 'err', code: 'notfound' });
      if (status !== 200 || !body) return setSt({ k: 'err', code: 'fail' });
      if (!localStorage.getItem('lang') && (body.lang === 'ko' || body.lang === 'en')) lang.set(body.lang);
      setSt(body.locked ? { k: 'locked', info: body } : { k: 'ok', r: body });
    }).catch(() => setSt({ k: 'err', code: 'fail' }));
  };
  useEffect(load, [id]);
  const [replay, setReplay] = useState(0);
  const t = T();
  if (st.k === 'loading') return <Waiting id={id} />;
  if (st.k === 'err') return (
    <>
      <Scene bg="fire" />
      <Sheet rise>
        <h2>{st.code === 'expired' ? t.expired : st.code === 'notfound' ? t.notFound : t.loadFail}</h2>
        <div class="grow" />
        {st.code === 'fail' && <><button type="button" class="ghost" onClick={load}>{t.retry}</button><div style="height:10px" /></>}
        <a class="btn" href="/">{t.makeMine2}</a>
      </Sheet>
    </>
  );
  return <Play key={replay} id={id} replay={replay > 0} locked={st.k === 'locked' ? st.info : null} got={st.k === 'ok' ? st.r : null}
    onReplay={r => { setSt({ k: 'ok', r }); setReplay(n => n + 1); }} />;
}

// 만든 사람이 보내기 전에 받는 화면을 그대로 재생해 보는 용도. 읽음 기록 · 답장 · 저장은 하지 않는다
// pin 이 있으면 받는 사람처럼 비밀번호부터(이 기기에서만 맞춰 봄)
export function Preview({ r, pin, hint, onClose }: { r: Received; pin: string; hint: string; onClose: () => void }) {
  const [k, setK] = useState(0);
  const locked: LockedInfo | null = pin ? { locked: true, hint, bg: r.data.bg, from: r.data.from, lang: r.lang, retryAfter: 0 } : null;
  useEffect(() => { document.body.classList.add('recv'); return () => document.body.classList.remove('recv'); }, []);
  return <Play key={k} id="" replay locked={locked} got={r} onReplay={() => setK(n => n + 1)} preview={onClose} pin={pin} />;
}

function Play({ id, locked, got, replay, onReplay, preview, pin }: { id: string; locked: LockedInfo | null; got: Received | null; replay: boolean; onReplay: (r: Received) => void; preview?: () => void; pin?: string }) {
  const t = T();
  const [r, setR] = useState<Received | null>(got);
  const revisit = !!got && !replay && seen.has(id);
  const [phase, setPhase] = useState<Phase>(locked ? 'locked' : revisit ? 'end' : 'box');
  const [withCard, setWithCard] = useState(true);
  const bg = r?.data.bg || locked!.bg;
  const box = useRef<BoxRefs>({ box: null, lid: null, body: null, opBack: null, opFront: null, clip: null, cake: null });
  const env = useRef<EnvRefs>({ back: null, hold: null, card: null, pocket: null, flap: null, sticker: null });
  const pending = useRef(revisit);
  const envRefs = useRef(Object.fromEntries((['back', 'hold', 'card', 'pocket', 'flap', 'sticker'] as const).map(k => [k, (e: HTMLElement | null) => {
    env.current[k] = e;
    // 다시 연 사람: 엽서가 그려지면 바로 끝 자리로
    if (k === 'card' && e && pending.current) { pending.current = false; requestAnimationFrame(() => placeCardEnd(false)); }
  }])));
  const stage = useRef<HTMLDivElement>(null);
  const geo = useRef<Geo | null>(null);
  const endTimer = useRef(0);
  const [pvY, setPvY] = useState(0);
  const [endBox, setEndBox] = useState<{ top: number; bottom: number; right: number } | null>(null); // 끝 화면 엽서 자리
  const [showReplay, setShowReplay] = useState(false);
  // 끝 화면: 엽서를 읽을 시간을 준 뒤 '처음부터 다시 보기'를 띄운다
  useEffect(() => { if (phase !== 'end' || preview) return; const k = setTimeout(() => setShowReplay(true), REPLAY_DELAY); return () => clearTimeout(k); }, [phase]);
  const [more, setMore] = useState(false); // 편지가 길어 아래에 더 있음(한 번 내리면 끝) // 미리 보기 끝 버튼 줄의 세로 위치
  const at = (...ps: Phase[]) => ps.includes(phase);

  // 상자: 기다리는 동안 가끔 살짝 흔들림
  useEffect(() => {
    if (!at('locked', 'box') || reduced()) return;
    let raf = 0;
    const idle = (now: number) => {
      const k = (now % 3200) / 3200, w = k < .4 ? Math.sin(k / .4 * Math.PI) * 1.2 : 0;
      if (box.current.box) box.current.box.style.transform = `rotate(${w}deg)`;
      raf = requestAnimationFrame(idle);
    };
    raf = requestAnimationFrame(idle);
    return () => cancelAnimationFrame(raf);
  }, [phase]);
  // 봉투 그림은 상자가 보일 때부터 미리 받아 둔다
  useEffect(() => { for (const f of ENV_IMGS) new Image().src = IMG(f); }, []);
  // 케이크가 놓이고 1초 뒤 봉투가 아래에서 올라옴
  // 엽서 그림을 미리 풀어 두어(decode) 봉투가 움직일 때 엽서 층이 늦게 따라오지 않게
  useEffect(() => {
    if (phase !== 'cake' || !r) return;
    let off = false;
    const ready = Promise.all([`card_${r.data.postcard}.webp`, ...ENV_IMGS].map(f => { const im = new Image(); im.src = IMG(f); return im.decode().catch(() => {}); }));
    const k = setTimeout(() => ready.then(() => { if (!off) setPhase('env'); }), 1000);
    return () => { off = true; clearTimeout(k); };
  }, [phase]);

  function openBox() {
    if (phase !== 'box') return;
    setPhase('opening');
    run(BT.end, x => boxFrame(box.current, x), () => setPhase('cake'));
  }
  // 옆에서 기웃거리는 봉투를 누르면 가운데로
  function centerEnv() { if (phase === 'env') setPhase('envCenter'); }
  function openEnv() {
    if (phase !== 'envCenter') return;
    setPhase('envOpen');
    const e = env.current;
    setTimeout(() => {
      run(ET.end, x => envFrame(e, x), () => setPhase('card'));
    }, 80);
  }
  function flip() {
    if (phase === 'card') setPhase('read');
    else if (at('read', 'end')) document.querySelector('.flipcard')?.classList.toggle('flipped');
  }
  // 다 읽으면: 엽서가 작아져 위로 가고, 아래에 시트가 올라옴
  function placeCardEnd(anim = true) {
    const g = geo.current, c = env.current.card;
    if (!g || !c) return;
    const top = g.H * .46 - 30, base = top + 14 + 210;
    // 받는 화면: 위에 '처음부터 다시 보기'(END_TOP), 엽서 아래 '이미지로 저장'(44), 맨 아래 시트(END_SHEET)
    // 미리 보기: 시트 없이 엽서를 화면 가운데에 크게. 버튼은 엽서 아래 1/3 지점(엽서 중심 + 높이의 1/6)
    const room = preview ? g.H - 56 : g.H - END_TOP - 44 - END_SHEET;
    const s = preview ? Math.min(1.2, room / 420) : Math.min(CARD_S, room / 420), yc = preview ? g.H / 2 : END_TOP + 210 * s;
    if (preview) setPvY(yc + 70 * s);
    else setEndBox({ top: yc - 210 * s, bottom: yc + 210 * s, right: g.W / 2 + 140 * s });
    c.style.transition = anim ? 'transform .7s cubic-bezier(.3,.7,.3,1)' : '';
    c.style.transform = `translateY(${yc - base}px) scale(${s})`;
    const h = env.current.hold; if (h) { h.style.clipPath = 'none'; h.style.zIndex = '7'; }
    for (const k of ['back', 'pocket', 'flap'] as const) { const e = env.current[k]; if (e) e.style.opacity = '0'; }
  }
  const onEnd = useRef(() => {
    clearTimeout(endTimer.current);
    endTimer.current = window.setTimeout(() => { if (!preview) seen.set(id); placeCardEnd(); setPhase('end'); }, 900);
  });

  async function unlocked(card: Received, token?: string) {
    if (token) unlockFor.set(id, token);
    setR(card); setPhase('box');
  }

  const showEnv = at('cake', 'env', 'envCenter', 'envOpen', 'card', 'read', 'end', 'save');
  const flipped = at('read', 'end', 'save');
  return (
    <>
      <Scene bg={bg} mode={phase === 'locked' ? 'stage' : 'full'}>
        {g => {
          geo.current = g;
          const c = cakeRect(g, false);
          const envTop = g.H * .46 - 30;
          // 옆에서 기웃거림: 오른쪽 끝에 봉투 일부만 보이게 (케이크를 가리지 않음)
          const peekX = g.W / 2 + EW * .7 / 2 - 92, peekY = (g.floor - c.w * .55) - (envTop + EH / 2);
          const envTf = phase === 'env' ? `translate(${peekX}px,${peekY}px) rotate(-16deg) scale(.7)`
            : at('cake') ? `translate(${g.W}px,${peekY}px) rotate(-16deg) scale(.7)` : 'none';
          return (
            <>
              <div class="spot" style={{ left: c.left, top: c.top, width: c.w, height: c.w }}>
                <div class="boxS">
                  <button type="button" class="boxB" ref={e => { box.current.box = e; }} onClick={openBox} disabled={phase !== 'box'}
                    aria-label={t.openBox} style={revisit ? 'display:none' : ''}>
                    <img class="op opBack" ref={e => { box.current.opBack = e; }} src={IMG('box_open.webp')} alt="" />
                    <div class="cakeClip" ref={e => { box.current.clip = e; }}>
                      <div class="cakeIn" ref={e => { box.current.cake = e; }}>
                        {r && <Cake cake={r.data.cake} lettering={r.data.lettering} style={{ left: 0, top: 0, width: '100%', height: '100%' }} />}
                      </div>
                    </div>
                    <img class="op opFront" ref={e => { box.current.opFront = e; }} src={IMG('box_open.webp')} alt="" />
                    <img class="body" ref={e => { box.current.body = e; }} src={IMG('box_lid.webp')} alt="" />
                    <img class="lid" ref={e => { box.current.lid = e; }} src={IMG('box_lid.webp')} alt="" />
                  </button>
                </div>
                {revisit && r && <Cake cake={r.data.cake} lettering={r.data.lettering} style={{ left: 0, top: 0, width: '100%', height: '100%' }} />}
              </div>
              {phase === 'card' && (
                <div class="toptag cardhint" style={{ top: Math.max(14, envTop + 14 - 194 - 21 - 46) }}><span class="hinttext">{t.tapCard}</span></div>
              )}
              {r && showEnv && (
                <div class="envstage" ref={stage} style={{ top: envTop, transform: envTf, transition: phase === 'env' ? 'transform 1.6s cubic-bezier(.22,.8,.3,1)' : phase === 'envCenter' ? 'transform .8s cubic-bezier(.3,.75,.25,1)' : 'none' }}
                  role={phase === 'env' ? 'button' : undefined} aria-label={phase === 'env' ? t.envelope : undefined}
                  onClick={e => { if (phase === 'env') { e.stopPropagation(); centerEnv(); } else if (phase === 'envCenter' && !(e.target as HTMLElement).closest('.seal')) openEnv(); }}>
                  <div class={phase === 'env' ? 'envbody peek pre' : at('cake', 'envCenter') ? 'envbody pre' : 'envbody'}>
                  <EnvelopeParts name={r.to} refs={envRefs.current as any} idle={phase === 'envCenter'} onSticker={() => phase === 'env' ? centerEnv() : openEnv()}
                    card={
                      <div class={phase === 'card' ? 'bobwrap bob' : 'bobwrap'}>
                        <div class={`flipcard${flipped ? ' flipped' : ''}`} role="button" tabIndex={at('card', 'read', 'end') ? 0 : -1} aria-label={t.flip}
                          onClick={e => { const s = (e.target as HTMLElement).closest('.lscroll') as HTMLElement | null; if (s && s.scrollHeight > s.clientHeight + 2) return; flip(); }}
                          onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } }}>
                          <div class="side ft"><img src={IMG(`card_${r.data.postcard}.webp`)} alt="" /></div>
                          <div class="side bk">
                            <LetterBack w={280} font={r.data.letter.font} to={r.to} from={r.data.from} body={r.data.letter.body}
                              onEnd={phase === 'read' ? onEnd.current : undefined} onMore={setMore} />
                          </div>
                        </div>
                        {phase === 'read' && more && <div class="lmore onscene" aria-hidden="true">{t.scrollMore}</div>}
                      </div>
                    } />
                  </div>
                </div>
              )}
            </>
          );
        }}
      </Scene>
      {phase === 'locked' && locked && <PinSheet id={id} info={locked} onOk={unlocked} check={pin && got ? (p => p === pin ? got : null) : undefined} />}
      {preview && phase !== 'end' && <BackBtn onClick={preview} />}
      {phase === 'end' && r && !preview && endBox && <>
        {showReplay && <button type="button" class="endtext replay" style={{ top: endBox.top - 40 }} onClick={() => onReplay(r)}><ReplayIcon />{t.replay}</button>}
        <button type="button" class="endtext save" style={{ top: endBox.bottom + 8, right: `calc(100% - ${endBox.right}px)` }} onClick={() => setPhase('save')}><SaveIcon />{t.saveTitle}</button>
      </>}
      {phase === 'end' && r && preview && (
        <div class="pvbar" role="group" aria-label={t.previewNote} style={{ top: pvY }}>
          <button type="button" class="btn" onClick={() => onReplay(r)}>{t.replay}</button>
          <button type="button" class="ghost" onClick={preview}>{t.toShare}</button>
        </div>
      )}
      {phase === 'end' && r && !preview && (
        <Sheet rise end label={t.cardOf(r.data.from)}>
          <h2>{t.cardOf(r.data.from)}</h2>
          <p class="sub">{t.keep}</p>
          <div class="grow" />
          {/* 답장 케이크(보낸 사람에게) · 내 케이크 새로 만들기(첫 화면) */}
          <a class="btn" href={`/?reply=${id}`}>{t.replyCake}</a>
          <div style="height:10px" />
          <a class="ghost" href="/">{t.makeNew}</a>
        </Sheet>
      )}
      {phase === 'save' && r && (
        <>
          <BackBtn onClick={() => setPhase('end')} />
          <SaveSheet data={r.data as CardData} to={r.to} withCard={withCard} onToggle={setWithCard} />
        </>
      )}
      <p class="sr" aria-live="polite">{phase === 'box' ? t.openBox : phase === 'env' ? t.envelope : phase === 'envCenter' ? t.openEnvelope : phase === 'card' ? t.flip : ''}</p>
    </>
  );
}

function PinSheet({ id, info, onOk, check }: { id: string; info: LockedInfo; onOk: (c: Received, token?: string) => void; check?: (p: string) => Received | null }) {
  const t = T();
  const [pin, setPin] = useState('');
  const [msg, setMsg] = useState('');
  const [wait, setWait] = useState(Math.ceil(info.retryAfter / 1000));
  const [busy, setBusy] = useState(false);
  const inp = useRef<HTMLInputElement>(null);
  useEffect(() => { if (wait <= 0) return; const k = setTimeout(() => setWait(w => w - 1), 1000); return () => clearTimeout(k); }, [wait]);
  useEffect(() => { if (wait <= 0) { setMsg(''); } }, [wait <= 0]);
  async function submit(p = pin) {
    if (p.length !== 4 || busy || wait > 0) return;
    if (check) { const c = check(p); if (c) return onOk(c); setPin(''); setMsg(t.pinWrong); return; } // 미리 보기
    setBusy(true);
    try {
      const { body } = await tryPin(id, p);
      if (body?.ok && body.card) return onOk(body.card, body.token);
      setPin('');
      if (body?.retryAfter) { setWait(Math.ceil(body.retryAfter / 1000)); setMsg(''); }
      else setMsg(t.wrongPin(body?.remaining ?? 0));
    } catch { setMsg(t.loadFail); }
    finally { setBusy(false); }
  }
  const line = wait > 0 ? t.waitPin(wait) : msg;
  return (
    <Sheet rise label={t.pinTitle}>
      <h2>{t.pinTitle}</h2>
      <p class="sub">{info.hint ? t.hint(info.hint) : t.askSender(info.from)}</p>
      <div style="height:14px" />
      <label class={`pin${msg ? ' err' : ''}`} onClick={() => inp.current?.focus()}>
        {[0, 1, 2, 3].map(i => <span key={i} class={i === pin.length && wait <= 0 ? 'cur' : ''} aria-hidden="true">{pin[i] ? '•' : ''}</span>)}
        <input ref={inp} type="tel" inputMode="numeric" autoComplete="one-time-code" maxLength={4} value={pin} disabled={wait > 0} aria-label={t.pinTitle}
          onInput={e => { const v = (e.target as HTMLInputElement).value.replace(/\D/g, '').slice(0, 4); setPin(v); setMsg(''); if (v.length === 4) submit(v); }} />
      </label>
      <p class={line ? 'err' : 'note'} style="margin:8px 0 0;min-height:19px" role="status">{line || (info.hint ? t.askSender(info.from) : '')}</p>
      <div class="grow" />
      <button type="button" class="btn" disabled={pin.length !== 4 || busy || wait > 0} onClick={() => submit()}>{t.open}</button>
    </Sheet>
  );
}
