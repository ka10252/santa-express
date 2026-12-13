// 봉투 (그림): 배경·케이크와 같은 그림체의 버건디 봉투. 뒷면·앞 주머니·덮개 바깥·덮개 안쪽 4장을 겹쳐 쓴다 + 실링왁스(그림)
// 그림 원본: design-src/imagegen/out/env_v5/layers (art_v5/envelope_front + env_v5/envelope_open 에서 잘라 냄)
// 움직임: 왁스 누르기 → 뚜껑 열림 → 카드가 올라옴 → 봉투가 내려감
import { ComponentChildren } from 'preact';
import { IMG } from '../data';
import { T } from '../i18n';

export const EW = 320, EH = 214, FLAP = 152;

// 각 부품은 부모(.envwrap, 320x214)에 겹쳐 놓는다. refs 로 움직임을 준다
export function EnvelopeParts({ name, card, refs, onSticker, idle }: {
  name: string; card: ComponentChildren; onSticker: () => void; idle: boolean;
  refs: { back: any; hold: any; card: any; pocket: any; flap: any; sticker: any };
}) {
  return (
    <>
      <div class="envlayer" ref={refs.back} style="z-index:1;filter:drop-shadow(0 16px 22px rgba(20,8,4,.45))">
        <img class="envimg" src={IMG('env_back.webp')} alt="" draggable={false} />
      </div>
      <div class="envlayer" ref={refs.hold} style="z-index:3;clip-path:inset(-900px 0 0 0)">
        <div ref={refs.card} class="envcard">{card}</div>
      </div>
      <div class="envlayer" ref={refs.pocket} style="z-index:4">
        <img class="envimg" src={IMG('env_pocket.webp')} alt="" draggable={false} />
        {name.trim() && <svg viewBox={`0 0 ${EW} ${EH}`} width="100%" height="100%" style="position:absolute;inset:0"><text x={EW / 2} y="203" text-anchor="middle" fill="#F4E6CF" opacity=".92"><tspan style="font:400 21px 'Pinyon Script',cursive">To. </tspan><tspan style="font:700 16px 'NanumSquareNeo',sans-serif">{name.length > 8 ? name.slice(0, 8) + '…' : name}</tspan></text></svg>}
      </div>
      <div class="envlayer envflap" ref={refs.flap} style={`z-index:5;height:${FLAP}px`}>
        <div class="face out"><img class="envimg" src={IMG('env_flap_out.webp')} alt="" draggable={false} style="filter:drop-shadow(0 3px 3px rgba(30,6,6,.35))" /></div>
        <div class="face in"><img class="envimg" src={IMG('env_flap_in.webp')} alt="" draggable={false} /></div>
        <button type="button" class={idle ? 'seal idle' : 'seal'} ref={refs.sticker} aria-label={T().openEnvelope} onClick={onSticker}><img src={IMG('seal.webp')} alt="" draggable={false} /></button>
      </div>
    </>
  );
}
