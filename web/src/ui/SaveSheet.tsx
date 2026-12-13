// 이미지로 저장 시트: 케이크+엽서 / 케이크만 / 편지 세 장 중 저장할 것을 체크한다
import { useEffect, useState } from 'preact/hooks';
import { CardData } from '../data';
import { T } from '../i18n';
import { letterImage, saveBlobs, tableImage } from '../save';
import { Modal, Sheet, toast } from './kit';

type K = 'withC' | 'noC' | 'letter';
const KEYS: K[] = ['withC', 'noC', 'letter'];
const FILE: Record<K, string> = { withC: 'cake-card.jpg', noC: 'cake.jpg', letter: 'letter.jpg' };
const make = (k: K, data: CardData, to: string) => k === 'letter' ? letterImage(data, to) : tableImage(data, k === 'withC');

export function SaveSheet({ data, to, withCard, onToggle, onSaved }: { data: CardData; to: string; withCard: boolean; onToggle?: (v: boolean) => void; onSaved?: () => void }) {
  const t = T();
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState<{ k: K; u: string }[] | null>(null);
  useEffect(() => () => { shown?.forEach(s => URL.revokeObjectURL(s.u)); }, [shown]);
  const [sel, setSel] = useState<Record<K, boolean>>({ withC: withCard, noC: !withCard, letter: true });
  // 실제로 저장될 세 장을 미리 만들어 작은 그림에 쓰고, 누르면 화면 위쪽에 크게 보여 준다
  const [img, setImg] = useState<Partial<Record<K, string>>>({});
  const [big, setBig] = useState<K | null>(withCard ? 'withC' : 'noC');
  useEffect(() => {
    let off = false; const us: string[] = [];
    KEYS.forEach(k => make(k, data, to).then(b => { if (off) return; const u = URL.createObjectURL(b); us.push(u); setImg(o => ({ ...o, [k]: u })); }).catch(() => {}));
    return () => { off = true; us.forEach(u => URL.revokeObjectURL(u)); };
  }, []);
  const n = KEYS.filter(k => sel[k]).length;
  const ready = KEYS.every(k => img[k]); // 세 장을 다 만들기 전에는 저장하지 않는다
  const label: Record<K, string> = { withC: t.withC, noC: t.noC, letter: t.letter };
  function check(k: K) {
    setSel(o => ({ ...o, [k]: !o[k] }));
    if (k !== 'letter') onToggle?.(k === 'withC' ? !sel.withC : sel.withC);
  }
  async function save() {
    const ks = KEYS.filter(k => sel[k]);
    if (!ks.length) return;
    setBusy(true);
    try {
      const bs = await Promise.all(ks.map(k => make(k, data, to)));
      const r = await saveBlobs(bs.map((blob, i) => ({ blob, name: FILE[ks[i]] })));
      if (r === 'show') setShown(bs.map((b, i) => ({ k: ks[i], u: URL.createObjectURL(b) })));
      if (r === 'shared') onSaved?.();
    } catch { toast(t.errSave); }
    setBusy(false);
  }
  return (
    <>
      <Sheet label={t.saveTitle} fit>
        <h2>{t.saveTitle}</h2>
        <p class="sub">{t.savePick(n)}</p>
        <div style="height:10px" />
        <div class="saverow">
          {KEYS.map(k => (
            <div class={'savetile' + (sel[k] ? ' on' : '')} key={k}>
              <button type="button" class="savethumb" aria-pressed={big === k} aria-label={label[k]} onClick={() => setBig(b => b === k ? null : k)}>
                <span class="im">{img[k] ? <img src={img[k]} alt="" style={`width:${k === 'letter' ? 64 : 54}px;height:96px`} /> : <span class="ph" style={`width:${k === 'letter' ? 64 : 54}px`} role="status" aria-label={t.making}><i /></span>}</span>
                <span class="l">{label[k]}</span>
              </button>
              <button type="button" role="checkbox" aria-checked={sel[k]} aria-label={label[k]} class="ck" onClick={() => check(k)}>
                <span>{sel[k] && <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2.5 6.2 5 8.5l4.5-5" /></svg>}</span>
              </button>
            </div>
          ))}
        </div>
        <div class="grow" />
        <button type="button" class="btn" disabled={busy || !n || !ready} onClick={save}>{busy ? t.saving : !ready ? t.making : t.saveBtn}</button>
      </Sheet>
      {big && (
        <button type="button" class="savebig" aria-label={t.close} onClick={() => setBig(null)}>
          {img[big] ? <img src={img[big]} alt={label[big]} /> : <span class="bigwait" role="status" aria-label={t.making} />}
        </button>
      )}
      {shown && (
        <Modal title={t.longPress} onClose={() => setShown(null)}>
          <div style="display:flex;gap:10px;align-items:flex-start">
            {shown.map(s => <a href={s.u} download={FILE[s.k]} style={`flex:${s.k === 'letter' ? 10 : 9}`}><img src={s.u} alt={label[s.k]} style="width:100%;display:block;border-radius:5px" /></a>)}
          </div>
        </Modal>
      )}
    </>
  );
}
