import { useSignal } from './signal';
import { lang } from './i18n';
import { Maker } from './maker/Maker';
import { Receive } from './recv/Receive';
import { Toaster } from './ui/kit';
import { Bgm } from './ui/Bgm';

export function App() {
  useSignal(lang);
  const p = location.pathname;
  const c = p.match(/^\/c\/([A-Za-z0-9]{6,16})\/?$/);
  const e = p.match(/^\/e\/([A-Za-z0-9]{12,40})\/?$/);
  const reply = new URLSearchParams(location.search).get('reply');
  return (
    <>
      {c ? <Receive id={c[1]} /> : <Maker key={lang.get()} editToken={e?.[1]} replyLink={reply && /^[A-Za-z0-9]{6,16}$/.test(reply) ? reply : undefined} />}
      <Bgm />
      <Toaster />
    </>
  );
}
