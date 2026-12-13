// 만드는 화면: 첫 화면 → 꾸미기(배경·케이크·문구·엽서) → 편지 → 비밀번호 → 보내기 → 보낸 뒤
// 답장(/?reply=링크)과 수정(/e/토큰)도 같은 흐름을 쓴다
import { useEffect, useRef, useState } from 'preact/hooks';
import { BGS, CAKES, CARDS, CardData, hasLettering, IMG, LETTER_FONTS, LETTERING_FONTS, LetteringFont, LIMITS, letterSize, loadLetterFont } from '../data';
import { lang, nameOf, setLang, T } from '../i18n';
import { useSignal } from '../signal';
import { createCard, Created, editUrl, interest, linkUrl, loadEdit, openLink, saveEdit } from '../api';
import { draft, sentCards, unlockFor } from '../store';
import { copyText, shareLink } from '../kakao';
import { cakeRect, Scene, Table } from '../ui/Scene';
import { LetterBack } from '../ui/Postcard';
import { BackBtn, Check, DownIcon, FlipIcon, LinkIcon, ShareIcon, Modal, Sheet, toast } from '../ui/kit';
import { Preview } from '../recv/Receive';
import { SaveSheet } from '../ui/SaveSheet';
import { Start } from './Start';

type Step = 'start' | 'deco' | 'letter' | 'lock' | 'send' | 'save' | 'sent';
// 화면마다 주소. 이 주소로 새로 들어오면(새로고침 포함) 이어 하지 않고 첫 화면으로
const PATHS: Record<Step, string> = { start: '/', deco: '/designcake', letter: '/letter', lock: '/password', send: '/send', save: '/save', sent: '/sent' };
const STEP_PATH = new RegExp(`^(${Object.values(PATHS).filter(p => p !== '/').join('|')})/?$`);
interface State {
  step: Step; tab: number; maxTab: number;
  data: CardData; to: string[]; sel: number;
  lock: { on: boolean; pin: string; hint: string };
  reply: { link: string; to: string } | null;
  edit: string | null; // 수정 토큰
  lockWas?: boolean; // 수정: 저장된 엽서에 이미 비밀번호가 있음(번호를 비워 두면 그대로 유지)
}
const fresh = (): State => ({
  step: 'start', tab: 0, maxTab: 0,
  data: { bg: 'fire', cake: '', postcard: '', lettering: null, letter: { font: 0, body: '' }, from: '' },
  to: [''], sel: 0, lock: { on: false, pin: '', hint: '' }, reply: null, edit: null,
});

export function Maker({ editToken, replyLink }: { editToken?: string; replyLink?: string }) {
  useSignal(lang);
  const t = T();
  const [s, setS] = useState<State>(() => fresh());
  const [busy, setBusy] = useState(false);
  const [made, setMade] = useState<Created | null>(null);
  const madeRef = useRef(made); madeRef.current = made; // 뒤로 가기(popstate)에서 쓴다
  const [ask, setAsk] = useState(false); // '보내기 마치기' 확인 창
  const [sentIds, setSentIds] = useState<string[]>([]);
  const [ok, setOk] = useState<{ share?: boolean; copy?: boolean; save?: boolean }>({}); // 보내기 화면: 성공한 버튼은 '… 성공'으로
  const [front, setFront] = useState(false);
  const [withCard, setWithCard] = useState(true);
  const [credits, setCredits] = useState(false);
  const [pv, setPv] = useState(false); // 받는 화면 미리 보기
  const [editLet, setEditLet] = useState(false); // 케이크 탭에서 문구 넣는 중
  const [ready, setReady] = useState(!editToken && !replyLink);
  const up = (p: Partial<State>) => setS(o => ({ ...o, ...p }));
  const upData = (p: Partial<CardData>) => setS(o => ({ ...o, data: { ...o.data, ...p } }));

  // 수정 · 답장으로 들어온 경우 불러오기
  useEffect(() => {
    if (editToken) loadEdit(editToken).then(({ status, body }) => {
      if (status !== 200 || !body) { toast(t.notFound); history.replaceState(null, '', '/'); setReady(true); return; }
      setS({ ...fresh(), step: 'deco', tab: 0, maxTab: 3, data: body.data, to: body.links.map(l => l.to), lock: { on: body.lock.on, pin: '', hint: body.lock.hint || '' }, lockWas: body.lock.on, edit: editToken, reply: body.parent ? { link: body.parent, to: body.links[0]?.to || '' } : null });
      setReady(true);
    }).catch(() => { toast(t.loadFail); setReady(true); });
    if (replyLink) openLink(replyLink, unlockFor.get(replyLink)).then(({ status, body }) => {
      if (status === 200 && body && !body.locked) setS({ ...fresh(), step: 'deco', reply: { link: replyLink, to: body.data.from }, to: [body.data.from], data: { ...fresh().data, from: body.to } });
      setReady(true);
    }).catch(() => setReady(true));
  }, []);

  // 만들던 내용은 이 기기에 저장
  useEffect(() => { if (ready && !s.edit && ['deco', 'letter', 'lock'].includes(s.step)) draft.save(s); }, [s, ready]);
  // 뒤로 가기: 단계마다 기록을 남겨 휴대폰 뒤로 버튼도 같은 곳으로 간다
  const gen = useRef(0); // '케이크 더 만들기'로 새로 시작하면 1 늘림. 그 전 기록으로 뒤로 가면 첫 화면
  const go = (p: Partial<State>, replace = false) => {
    setS(o => { const n = { ...o, ...p }; (replace ? history.replaceState : history.pushState).call(history, { step: n.step, tab: n.tab, gen: gen.current }, "", PATHS[n.step]); return n; });
  };
  useEffect(() => { if (STEP_PATH.test(location.pathname)) history.replaceState(null, '', '/'); }, []);
  useEffect(() => {
    const pop = (e: PopStateEvent) => {
      const st = e.state as { step: Step; tab: number; gen?: number } | null;
      if (st && (st.gen ?? 0) !== gen.current) { history.replaceState(null, '', '/'); setS(o => ({ ...o, step: 'start' })); return; }
      setS(o => {
        if (o.step === 'sent') return { ...o, step: 'start' };
        // 보내기 화면에서 뒤로: 화면의 < 와 같이 만든 엽서를 '수정'으로 열어 비밀번호 단계로
        if (o.step === 'send' && st?.step !== 'save') {
          const m = madeRef.current;
          if (!m) return o;
          history.replaceState({ step: 'lock', tab: o.tab, gen: gen.current }, '', PATHS.lock);
          return { ...o, edit: m.editToken, lockWas: o.lock.on && (!!o.lock.pin || !!o.lockWas), step: 'lock' };
        }
        return st ? { ...o, step: st.step, tab: st.tab } : { ...o, step: o.edit || o.reply ? 'deco' : 'start', tab: 0 };
      });
    };
    addEventListener('popstate', pop); return () => removeEventListener('popstate', pop);
  }, []);
  const back = () => history.back();
  // 꾸미기에서 왼쪽 위 < : 탭 기록과 상관없이 첫 화면('케이크 만들기')으로
  const toStart = () => { setEditLet(false); go({ step: 'start', tab: 0 }); };

  if (!ready) return <div class="scene full" style="background:#2a1d17" aria-busy="true" />;

  const d = s.data;
  // 꾸미기 탭은 3개. 어느 탭이든 바로 갈 수 있다. 문구는 딸기 사각·리스를 고르면 케이크 탭 안에서 넣는다
  const tabs = ['bg', 'cake', 'card'];
  const tabNames = [t.tabs[0], t.tabs[1], t.tabs[3]];
  const tabKey = tabs[Math.min(s.tab, tabs.length - 1)];
  const names = s.reply?.to ? [s.reply.to] : s.to; // 답장 받을 사람(원래 보낸 사람)이 이름을 비워 뒀으면 직접 쓸 수 있게
  const pick = (k: string) => {
    if (k === 'cake' && !d.cake) upData({ cake: CAKES[0].id });
    if (k === 'card' && !d.postcard) upData({ postcard: CARDS[0].id });
  };
  const toTab = (i: number) => { setEditLet(false); pick(tabs[i]); go({ step: 'deco', tab: i, maxTab: Math.max(s.maxTab, i) }); };
  const nextTab = () => {
    if (s.tab < tabs.length - 1) return toTab(s.tab + 1);
    // 건너뛴 탭이 있어도 편지로 갈 수 있게 빈 것은 첫 번째 것으로 채운다
    upData({ cake: d.cake || CAKES[0].id, postcard: d.postcard || CARDS[0].id });
    go({ step: 'letter' });
  };
  const chooseCake = (id: string) => upData({ cake: id, lettering: hasLettering(id) && !d.lettering ? { lines: ['Merry', 'Christmas'], font: 'thin' } : d.lettering });

  // ---------- 첫 화면 ----------
  if (s.step === 'start') {
    return <Start onStart={() => { draft.clear(); const f = fresh(); setS(f); go({ ...f, step: 'deco', tab: 0 }); }} />;
  }

  const tag = s.edit ? t.editing : s.reply ? t.replyTo(s.reply.to) : '';
  const Tag = () => tag ? <div class="toptag"><span class="pill">{tag}</span></div> : null;

  // ---------- 꾸미기 ----------
  if (s.step === 'deco') {
    const letCake = tabKey === 'cake' && hasLettering(d.cake);
    return (
      <>
        <Scene bg={d.bg} mood>{g => {
          const r = cakeRect(g, !!d.postcard);
          return <>
            <Table g={g} cake={d.cake || null} lettering={hasLettering(d.cake) ? d.lettering : null} postcard={d.postcard || null} />
            {letCake && !editLet && <>
              <button type="button" class="cakehit" aria-label={t.letteringBtn} style={{ left: r.left + r.w * .1, top: r.top + r.w * .08, width: r.w * .8, height: r.w * .84 }} onClick={() => setEditLet(true)} />
              <button type="button" class="cakebubble" style={{ left: r.left + r.w / 2, top: r.top + r.w * .04 }} onClick={() => setEditLet(true)}>{t.letteringBubble}</button>
            </>}
          </>;
        }}</Scene>
        <BackBtn onClick={toStart} />
        <Tag />
        {letCake && editLet && <button type="button" class="textbtn glass" onClick={() => setEditLet(false)}>{t.done}</button>}
        <Sheet tabbed>
          <nav class="tabs" aria-label={t.steps}>
            {tabNames.map((n, i) => (
              <button type="button" key={n} aria-current={i === s.tab ? 'step' : undefined} onClick={() => toTab(i)}>{n}</button>
            ))}
          </nav>
          <div style="flex:1;min-height:0;display:flex;flex-direction:column;justify-content:center">
            {editLet && letCake ? <LetteringEdit value={d.lettering} onChange={v => upData({ lettering: v })} /> : <>
              {tabKey === 'bg' && <div class="strip">{BGS.map(b => <Tile key={b.id} on={d.bg === b.id} label={nameOf(b)} w={76} h={104} src={IMG(`bg_${b.id}_s.webp`)} onClick={() => upData({ bg: b.id })} />)}</div>}
              {tabKey === 'cake' && <div class="strip">{CAKES.map(c => <Tile key={c.id} on={d.cake === c.id} label={nameOf(c)} note={c.lettering ? t.letteringNote : undefined} w={76} h={76} fit="contain" pad={5} src={IMG(`cake_${c.id}.webp`)} onClick={() => chooseCake(c.id)} />)}</div>}
              {tabKey === 'card' && <div class="strip">{CARDS.map(c => <Tile key={c.id} on={d.postcard === c.id} label={nameOf(c)} w={70} h={104} src={IMG(`card_${c.id}_s.webp`)} onClick={() => upData({ postcard: c.id })} />)}</div>}
            </>}
          </div>
          {!(editLet && letCake) && <div style="padding:0 20px"><div class="navrow">
                <button type="button" class="ghost" onClick={() => s.tab > 0 ? toTab(s.tab - 1) : toStart()}>{t.prev}</button>
                <button type="button" class="btn" onClick={nextTab}>{t.cont}</button>
              </div></div>}
        </Sheet>
      </>
    );
  }

  // ---------- 편지 ----------
  if (s.step === 'letter') {
    return <LetterStep s={s} up={up} upData={upData} names={names} front={front} setFront={setFront} back={back} tag={tag}
      next={() => {
        const to = names.map(n => n.trim());
        // To · From 은 비워 둘 수 있다(엽서에서 그 줄이 빠짐). 내용만 꼭 필요
        if (!d.letter.body.trim()) return toast(t.fillCard);
        if (to.length > 1 && (to.some(n => !n) || new Set(to).size !== to.length)) return toast(t.namePh);
        setFront(false); go({ step: 'lock' });
      }} />;
  }

  // ---------- 비밀번호 ----------
  if (s.step === 'lock') {
    // on: 누른 버튼(건너뛰기 = 비밀번호 없이, 설정 완료 = 걸기)
    const submit = async (on: boolean) => {
      const L = { ...s.lock, on };
      setS(o => ({ ...o, lock: { ...o.lock, on } })); // 보내기 화면의 비밀번호 안내도 누른 버튼을 따른다
      if (L.on && L.pin.length !== 4 && !(s.edit && s.lockWas && !L.pin)) return toast(t.pinNeeded);
      if (L.on && /\d{3,}/.test(L.hint)) return toast(t.hintDigits);
      setBusy(true);
      const data: CardData = { ...d, lettering: hasLettering(d.cake) && d.lettering?.lines.some(l => l.trim()) ? d.lettering : null, from: d.from.trim() };
      const lock = { on: L.on, pin: L.on && L.pin ? L.pin : null, hint: L.on ? L.hint.trim() : '' };
      const to = names.map(n => n.trim());
      try {
        const res = s.edit ? await saveEdit(s.edit, { data, to, lock }) : await createCard({ data, to, lock, parent: s.reply?.link || null, lang: lang.get() });
        if (res.status >= 300 || !res.body) throw 0;
        const c = s.edit ? { ...res.body, editToken: s.edit } : res.body;
        setMade(c); setSentIds([]); setOk({});
        sentCards.add({ cardId: c.cardId, editToken: c.editToken, links: c.links, at: Date.now(), pin: L.on && L.pin ? L.pin : undefined });
        if (!s.edit) draft.clear();
        setS(o => ({ ...o, data, lockWas: L.on && (!!L.pin || !!o.lockWas) }));
        go({ step: 'send' }, true);
      } catch { toast(t.loadFail); }
      setBusy(false);
    };
    return <LockStep s={s} up={up} back={back} busy={busy} submit={submit} />;
  }

  // ---------- 보내기 · 저장 · 보낸 뒤 ----------
  const links = made?.links || [];
  const pin = s.lock.on && s.lock.pin ? s.lock.pin : '';
  const scene = <Scene bg={d.bg} mood>{g => <Table g={g} cake={d.cake} lettering={hasLettering(d.cake) ? d.lettering : null} postcard={d.postcard} />}</Scene>;
  const share = async (l: { id: string; to: string }) => {
    const r = await shareLink(linkUrl(l.id));
    if (r === 'copied') toast(t.copied); // 공유창이 없는 기기
    if (r !== 'failed') setSentIds(x => x.includes(l.id) ? x : [...x, l.id]);
    if (r === 'shared') setOk(o => ({ ...o, share: true })); else if (r === 'copied') setOk(o => ({ ...o, copy: true }));
  };
  const copyLink = async (l: { id: string }) => { if (await copyText(linkUrl(l.id))) { toast(t.copied); setOk(o => ({ ...o, copy: true })); setSentIds(x => x.includes(l.id) ? x : [...x, l.id]); } };

  if (s.step === 'save') return (
    <>{scene}<BackBtn onClick={back} /><SaveSheet data={d} to={links[0]?.to || names[0]} withCard={withCard} onToggle={setWithCard} onSaved={() => setOk(o => ({ ...o, save: true }))} /></>
  );

  if (s.step === 'send') {
    const many = links.length > 1;
    // 받는 사람이 볼 화면을 그대로 재생(첫 번째 받는 사람 이름으로)
    if (pv) return <Preview r={{ locked: false, to: links[0]?.to || '', data: d, lang: lang.get(), reply: !!s.reply, parentFrom: null }} pin={pin} hint={s.lock.on ? s.lock.hint.trim() : ''} onClose={() => setPv(false)} />;
    // < : 이미 만든 엽서를 '수정'으로 열어 비밀번호 단계부터 거꾸로 고칠 수 있게. 다시 보내면 같은 링크가 고쳐진다
    const reEdit = () => { if (made) { setS(o => ({ ...o, edit: made.editToken, lockWas: o.lock.on && (!!o.lock.pin || !!o.lockWas) })); go({ step: 'lock' }, true); } };
    // 맨 아래: 보내기를 마치고 '보냈어요' 화면으로
    const againBtn = <button type="button" class="againlink" onClick={() => setAsk(true)}>{t.finishSend}</button>;
    // 보내기 마치기 전에 한 번 묻는다: 나가면 이 링크 화면으로 돌아올 수 없다
    const askBox = ask && <Modal title={t.leaveTitle} onClose={() => setAsk(false)} closeLabel={t.stay}><p class="note" style="color:var(--ink);font-size:14px">{t.leaveBody}</p><div style="height:16px" /><button type="button" class="btn" onClick={() => { setAsk(false); go({ step: 'sent' }, true); }}>{t.leave}</button></Modal>;
    const pvBtn = <button type="button" class="pvlink" onClick={() => setPv(true)}><svg viewBox="0 0 16 16" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M4 2.5v11l9.5-5.5z" /></svg>{t.preview}</button>;
    return (
      <>
        {scene}
        <BackBtn onClick={reEdit} />
        <Sheet label={t.shareBtn} fit>
          {!many ? (
            <>
              <h2>{t.sendTo(links[0]?.to || '')}</h2>
              <p class="sub">{pin || (s.edit && s.lock.on) ? t.privLocked : t.privOpen}</p>
              {pvBtn}
              <div style="height:8px" />
              <div class="grow" />
              <button type="button" class="btn" onClick={() => links[0] && share(links[0])}>{ok.share ? <Check /> : <ShareIcon />}{ok.share ? t.shareOk : t.shareBtn}</button>
              <div style="height:10px" />
              <div class="row2">
                <button type="button" class="ghost" onClick={() => links[0] && copyLink(links[0])}>{ok.copy ? <Check /> : <LinkIcon />}{ok.copy ? t.copyOk : t.copyLink}</button>
                <button type="button" class="ghost" onClick={() => go({ step: 'save' })}>{ok.save ? <Check /> : <DownIcon />}{ok.save ? t.saveOk : t.saveImage}</button>
              </div>
              {againBtn}
            </>
          ) : (
            <>
              <h2>{t.sendMany(links.length)}</h2>
              <p class="sub">{t.perLink}</p>
              {pvBtn}
              <div style="flex:1;min-height:0;overflow-y:auto;margin:0 -4px;padding:0 4px">
                {links.map(l => {
                  const done = sentIds.includes(l.id);
                  return (
                    <div key={l.id} class="person">
                      <span class="pname">To. {l.to}</span>
                      {done && <span class="sentmark"><Check />{t.sent}</span>}
                      {!done && <button type="button" class="sq main" aria-label={`${l.to} · ${t.shareBtn}`} onClick={() => share(l)}><ShareIcon /></button>}
                      <button type="button" class="sq" aria-label={`${l.to} · ${t.copyLink}`} onClick={() => copyLink(l)}><LinkIcon /></button>
                    </div>
                  );
                })}
              </div>
              {againBtn}
            </>
          )}
        </Sheet>
        {askBox}
      </>
    );
  }

  // 보낸 뒤
  return <SentStep s={s} made={made} scene={scene} onCredits={() => setCredits(true)} credits={credits && <Modal title={t.credits} onClose={() => setCredits(false)}><p class="note" style="color:var(--ink);font-size:14px">{t.creditsBody}</p></Modal>} onNew={() => { draft.clear(); setMade(null); setSentIds([]); setOk({}); gen.current++; const f = fresh(); setS(f); go({ ...f, step: 'deco', tab: 0 }, true); }} />;
}

function Tile({ on, label, note, w, h, src, fit = 'cover', pad = 0, onClick }: { on: boolean; label: string; note?: string; w: number; h: number; src: string; fit?: string; pad?: number; onClick: () => void }) {
  // 그림만 보여 준다. 이름은 화면에 쓰지 않고 읽기 도우미에게만 알려 줌
  return (
    <button type="button" class="tile" aria-pressed={on} aria-label={note ? `${label} · ${note}` : label} onClick={onClick} style={{ width: w }}>
      <span class="im" style={{ width: w, height: h, padding: pad }}><img src={src} alt="" style={{ objectFit: fit }} loading="lazy" />
        {note && <span class="tbadge" aria-hidden="true"><svg viewBox="0 0 16 16" width="10" height="10" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M10.5 2.5l3 3L6 13H3v-3z" /></svg>{note}</span>}
      </span>
    </button>
  );
}

function LetteringEdit({ value, onChange }: { value: CardData['lettering']; onChange: (v: CardData['lettering']) => void }) {
  const t = T();
  const v = value || { lines: [], font: 'thin' as LetteringFont };
  const text = v.lines.join('\n');
  const longest = Math.max(0, ...v.lines.map(l => [...l].length));
  return (
    <div style="padding:4px 20px 0;display:flex;flex-direction:column;gap:14px">
      <label style="display:flex;align-items:flex-end;gap:12px;border-bottom:1.5px solid var(--burg)">
        <span class="sr">{t.letteringLabel}</span>
        <textarea rows={3} value={text} placeholder={t.letteringPh} aria-describedby="lethint"
          style="all:unset;flex:1;height:calc(3 * 1.3em + 16px);padding:8px 0;box-sizing:border-box;font:400 19px/1.3 var(--serif);color:var(--ink);white-space:pre;overflow-x:auto;overflow-y:hidden"
          onInput={e => {
            const raw = (e.target as HTMLTextAreaElement).value.split('\n').slice(0, LIMITS.lines).map(l => [...l].slice(0, LIMITS.line).join(''));
            const nv = raw.join('\n');
            if ((e.target as HTMLTextAreaElement).value !== nv) (e.target as HTMLTextAreaElement).value = nv;
            onChange({ lines: raw, font: v.font });
          }} />
        <span style="font:400 13px/1 var(--sans);color:var(--ink2);padding-bottom:10px">{longest}/{LIMITS.line}</span>
      </label>
      <span id="lethint" class="sr">{t.letteringHint}</span>
      <div role="radiogroup" aria-label={t.font} style="display:flex;gap:12px;padding:0 3px">
        {(Object.keys(LETTERING_FONTS) as LetteringFont[]).map(k => {
          const f = LETTERING_FONTS[k], on = v.font === k;
          return (
            <button type="button" key={k} role="radio" aria-checked={on} class="lfchip" onClick={() => onChange({ lines: v.lines, font: k })}>
              <span style={{ font: `400 ${k === 'thin' ? 22 : 15}px/1 ${f.f}`, color: 'var(--pipe)' }}>Merry Christmas</span>
              <span class="l">{nameOf(f)}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function useKeyboard() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const vv = window.visualViewport; if (!vv) return;
    const f = () => setOpen(vv.height < window.innerHeight * 0.75);
    vv.addEventListener('resize', f); return () => vv.removeEventListener('resize', f);
  }, []);
  return open;
}

function LetterStep({ s, up, upData, names, front, setFront, back, next, tag }: {
  s: State; up: (p: Partial<State>) => void; upData: (p: Partial<CardData>) => void; names: string[];
  front: boolean; setFront: (v: boolean) => void; back: () => void; next: () => void; tag: string;
}) {
  const t = T();
  const d = s.data;
  const [adding, setAdding] = useState(false);
  const [nm, setNm] = useState('');
  const kb = useKeyboard();
  // 쓰는 중(엽서 안 칸에 입력 중)엔 원래 글씨 크기. 다 쓰고 칸을 벗어나면(키보드 '완료' 포함) 받는 사람이 볼 모양으로 미리 보기
  const [writing, setWriting] = useState(() => !s.data.letter.body.trim());
  const view = !writing && !!s.data.letter.body.trim();
  const [pvMore, setPvMore] = useState(false); // 미리 보기에서 아래에 글이 더 있음
  const reWrite = () => { setWriting(true); requestAnimationFrame(() => (document.querySelector('.side.bk .lbody') as HTMLTextAreaElement | null)?.focus()); };
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(360), [H, setH] = useState(700);
  useEffect(() => {
    const el = box.current!; const f = () => { setW(el.clientWidth); setH(el.clientHeight); };
    f(); const ro = new ResizeObserver(f); ro.observe(el); return () => ro.disconnect();
  }, []);
  useEffect(() => { LETTER_FONTS.forEach((_, i) => loadLetterFont(i)); }, []);
  const sheetH = kb && !adding ? 44 : 264; // 받는 사람을 넣는 동안에도 시트 높이는 그대로
  const avail = H - sheetH - 62 - 12 - (kb ? 0 : 24); // 24 = 엽서 아래 안내 한 줄
  const cw = Math.max(160, Math.min(W - 88, avail / 1.5, kb ? W - 28 : 999));
  const many = names.length > 1;
  const sel = Math.min(s.sel, names.length - 1);
  const addName = () => {
    const n = nm.trim(); if (!n) return;
    if (names.includes(n)) { toast(t.namePh); return; }
    const to = (names.length === 1 && !names[0].trim()) ? [n] : [...names, n];
    up({ to: to.slice(0, LIMITS.names), sel: Math.min(to.length, LIMITS.names) - 1 }); setNm('');
  };
  return (
    <div ref={box} style="position:absolute;inset:0;overflow:hidden">
      <img class="backdropimg" src={IMG(`bg_${d.bg}.webp`)} alt="" />
      <div style="position:absolute;inset:0;background:rgba(244,236,223,.42)" />
      <BackBtn onClick={back} />
      <div class="topbar">{tag || t.writeLetter}</div>
      <button type="button" class="textbtn" style="font-weight:400" onClick={() => setFront(!front)}><FlipIcon />{front ? t.backSide : t.front}</button>
      {/* 앞면 버튼: 엽서가 돌아가며 앞면(그림) ↔ 뒷면(편지) */}
      <div style={{ position: 'absolute', left: (W - cw) / 2, top: kb ? 56 : 62, width: cw, height: cw * 1.5, perspective: '1400px' }}>
        <div class={`flipcard${front ? '' : ' flipped'}`}>
          <div class="side ft"><img src={IMG(`card_${d.postcard}.webp`)} alt={t.front} /></div>
          <div class="side bk" aria-hidden={front} onFocusIn={e => { if ((e.target as HTMLElement).matches('input,textarea')) setWriting(true); }}
            onFocusOut={e => { if ((e.target as HTMLElement).matches('input,textarea') && !(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node | null)) setWriting(false); }}>
            {view ? (
              <div role="button" tabIndex={0} aria-label={t.letterPreview} style="position:absolute;inset:0;cursor:text" onClick={reWrite}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); reWrite(); } }}>
                <LetterBack w={cw} font={d.letter.font} to={names[sel] || ''} from={d.from} body={d.letter.body} onMore={setPvMore} style={{ left: 0, top: 0 }} />
              </div>
            ) : (
              <LetterBack w={cw} font={d.letter.font} to={names[sel] || ''} from={d.from} body={d.letter.body} edit
                toLocked={many || !!s.reply?.to} onTo={v => up({ to: [v] })} onFrom={v => upData({ from: v })}
                onBody={v => upData({ letter: { ...d.letter, body: v } })} style={{ left: 0, top: 0 }} />
            )}
          </div>
        </div>
      </div>
      {!kb && !front && <p class={view && pvMore ? 'lnote lmore' : 'lnote'} style={{ top: 62 + cw * 1.5 + 7 }}>{view ? (pvMore ? t.scrollMore : t.letterPreview) : writing && d.letter.body.trim() ? t.writeHint : t.skipNames}</p>}
      {kb && !adding ? (
        <div class="kbbar"><span class="note" style="color:var(--ink)">{t.count(d.letter.body.length, LIMITS.body)}</span>
          <button type="button" class="link" style="text-decoration:none;font-size:15px" onMouseDown={e => e.preventDefault()} onClick={() => (document.activeElement as HTMLElement)?.blur()}>{t.writeDone}</button></div>
      ) : adding ? (
        <section class="sheet" style="gap:10px">
          <div class="label">{t.recipient}<span>{t.count(names.filter(n => n.trim()).length, LIMITS.names)}</span></div>
          <div class="nmrow">
            {names.filter(n => n.trim()).map((n, i) => (
              <span key={n} class="nmchip">{n}
                <button type="button" class="nmx" aria-label={t.removeName(n)}
                  onClick={() => { const to = names.filter(x => x !== n); up({ to: to.length ? to : [''], sel: 0 }); }}>×</button></span>
            ))}
          </div>
          {names.length < LIMITS.names || !names[names.length - 1].trim() ? (
            <form style="display:flex;align-items:center;gap:10px;border-bottom:1.5px solid var(--burg)" onSubmit={e => { e.preventDefault(); addName(); }}>
              <input class="field" style="border:0;flex:1" value={nm} maxLength={LIMITS.name} placeholder={t.namePh} aria-label={t.namePh} autoFocus onInput={e => setNm((e.target as HTMLInputElement).value)} />
              <span class="note" style="color:var(--ink)">{t.count([...nm].length, LIMITS.name)}</span>
              <button type="submit" class="link" style="text-decoration:none;font-size:15px;min-height:42px">{t.add}</button>
            </form>
          ) : null}
          <div class="grow" />
          <button type="button" class="btn" onClick={() => { addName(); setAdding(false); }}>{t.done}</button>
        </section>
      ) : (
        <Sheet>
          <div class="label">{t.recipient}<span>{s.reply ? t.replyOne : many ? t.manyNote(names.length) : ''}</span></div>
          <div class="nmrow">
            {names.map((n, i) => (
              <button type="button" key={i} class={n.trim() ? 'nm' : 'nm empty'} aria-pressed={i === sel} onClick={() => up({ sel: i })}>{n.trim() || t.namePh}</button>
            ))}
            {!s.reply && !s.edit && names.length < LIMITS.names && (
              <button type="button" class="nm add" onClick={() => setAdding(true)}><svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M8 3v10M3 8h10" /></svg>{many ? t.add : t.addMany}</button>
            )}
          </div>
          <div style="height:10px" />
          <div class="label">{t.font}<span>{t.count(d.letter.body.length, LIMITS.body)}</span></div>
          <div role="radiogroup" aria-label={t.font} class="fchips">
            {LETTER_FONTS.map((f, i) => (
              <button type="button" key={f.fam} role="radio" aria-checked={d.letter.font === i} aria-label={nameOf(f)} class="fchip" onClick={() => upData({ letter: { ...d.letter, font: i } })}>
                <span class="fsample" aria-hidden="true" style={{ fontFamily: `'${f.fam}',var(--serif)`, fontSize: Math.round(letterSize(i, 290) * 1.1), ...f.extra }}>고마워요<br />Thank you</span>
              </button>
            ))}
          </div>
          <div class="grow" />
          <button type="button" class="btn" onClick={next}>{t.nextLock}</button>
        </Sheet>
      )}
    </div>
  );
}

// 비밀번호(B안): 다른 화면처럼 케이크 장면 위 시트 한 장. 스위치를 켜면 바로 아래에서 번호 · 힌트를 넣는다
// 비밀번호(B안): 케이크 장면 위 시트 한 장. 숫자 4칸 + 힌트, 아래 '건너뛰기'(비밀번호 없이) · '설정 완료'(걸기)
function LockStep({ s, up, back, busy, submit }: { s: State; up: (p: Partial<State>) => void; back: () => void; busy: boolean; submit: (on: boolean) => void }) {
  const t = T();
  const L = s.lock, d = s.data;
  const set = (p: Partial<State['lock']>) => up({ lock: { ...L, ...p } });
  const many = (s.reply ? 1 : s.to.length) > 1;
  const hintBad = /\d{3,}/.test(L.hint);
  const keepOld = !!s.edit && !!s.lockWas && L.on && !L.pin; // 수정할 때 원래 비밀번호를 그대로 두는 경우
  return (
    <>
      <Scene bg={d.bg} mood>{g => <Table g={g} cake={d.cake} lettering={hasLettering(d.cake) ? d.lettering : null} postcard={d.postcard} />}</Scene>
      <BackBtn onClick={back} />
      <section class="sheet rise lockb" aria-label={t.beforeSend}>
        <div>
          <h2>{t.beforeSend}</h2>
          <p class="sub">{t.lockOpenNote}</p>
        </div>
        <label class="pin" aria-label={t.lockDigits}>
          {[0, 1, 2, 3].map(i => <span key={i} class={i === L.pin.length ? 'cur' : ''} aria-hidden="true">{L.pin[i] || (keepOld ? '•' : '')}</span>)}
          <input type="tel" inputMode="numeric" maxLength={4} value={L.pin} aria-label={t.lockDigits} autoComplete="off"
            onInput={e => set({ pin: (e.target as HTMLInputElement).value.replace(/\D/g, '').slice(0, 4) })} />
        </label>
        <label class="hintrow">
          <span style="font:700 14px/42px var(--sans);color:var(--ink)">{t.hintLabel}</span>
          <input value={L.hint} maxLength={LIMITS.hint} placeholder={t.hintPh} onInput={e => set({ hint: (e.target as HTMLInputElement).value })} />
          <span class="note" style="color:var(--ink)">{t.count([...L.hint].length, LIMITS.hint)}</span>
        </label>
        {(hintBad || many) && <p class={hintBad ? 'err lockhelp' : 'note lockhelp'}>{hintBad ? t.hintDigits : t.lockManyNote}</p>}
        <div class="grow" />
        <div class="navrow eq">
          <button type="button" class="ghost" disabled={busy} onClick={() => submit(false)}>{t.lockSkip}</button>
          <button type="button" class="btn" disabled={busy} onClick={() => submit(true)}>{busy ? t.saving : t.lockSet}</button>
        </div>
      </section>
    </>
  );
}


function SentStep({ s, made, scene, onNew, onCredits, credits }: { s: State; made: Created | null; scene: any; onNew: () => void; onCredits: () => void; credits: any }) {
  const t = T();
  const [want, setWant] = useState(() => !!localStorage.getItem('doodleWant'));
  return (
    <>
      {scene}
      <Sheet rise fit label={t.thanks}>
        <h2>{t.thanks}</h2>
        <p class="sub">{t.sentKeep}</p>
        <div style="height:16px" />
        <button type="button" class="btn" onClick={onNew}>{t.newCake}</button>
        <div class="grow" />
        <button type="button" class="doodle" disabled={want} onClick={() => { interest('doodle', made?.cardId); localStorage.setItem('doodleWant', '1'); setWant(true); }}>
          <img class="dthumb" src={IMG(`cake_${s.data.cake}.webp`)} alt="" />
          <span class="dtxt"><b>{t.doodleTitle}</b><span>{t.doodleSub}</span></span>
          <span class={want ? 'dgo done' : 'dgo'}>{want ? t.doodleThanks : `${t.doodleBtn} ›`}</span>
        </button>
        <button type="button" class="link" style="position:absolute;right:20px;bottom:calc(8px + env(safe-area-inset-bottom));font-weight:400;font-size:12px;color:var(--ink2)" onClick={onCredits}>{t.credits}</button>
      </Sheet>
      {credits}
    </>
  );
}
