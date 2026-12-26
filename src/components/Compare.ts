import { elementDefine, eventShadow, onConnectedBodyShadow, queryShadow } from '@dooboostore/simple-web-component';
import { GlobalStyle } from '@/styles/GlobalStyle';

// 같은 방의 두 모습을 막대를 끌어 견준다. 그림은 tools/film (kind looks) 의 같은 자리에서 모습마다 한 장씩 뽑은 것
// 이 파일은 템플릿 리터럴 없이 문자열 연결로 쓴다.
const LOOKS: [string, string, string][] = [['map', '2D map', '2D 지도'], ['points', 'Points', '점'], ['boxes', 'Boxes', '박스'], ['voxels', 'Voxels', '복셀'], ['mesh', 'Mesh', '메시'], ['splats', 'Gaussian splats', '가우시안 스플랫']];
const src = (k: string) => '/assets/looks/' + k + '.webp';

export default (w: Window) => {
  const tagName = 'srf-compare';
  if (w.customElements.get(tagName)) return tagName;

  @elementDefine(tagName, { window: w })
  class Compare extends w.HTMLElement {
    @queryShadow('.box') private box?: HTMLElement;
    @queryShadow('img.l') private left?: HTMLImageElement;
    @queryShadow('img.r') private right?: HTMLImageElement;

    @onConnectedBodyShadow
    render() {
      const pair = this.getAttribute('pair')?.split(' ');  // pair="왼쪽그림 오른쪽그림": 고르는 칸 없이 두 장만 견준다
      if (pair) return '<style>' + GlobalStyle + STYLE + '</style><div class="box"><img class="r" src="' + pair[1] + '" alt="" loading="lazy" draggable="false"><img class="l" src="' + pair[0] + '" alt="" loading="lazy" draggable="false"><i></i><input type="range" min="0" max="100" step="0.1" value="50" aria-label="Compare · 비교"></div>';
      // option 안에는 태그를 못 넣어서 글을 두 벌 (en · ko) 그리고, 고르면 두 벌을 같이 맞춘다
      const pick = (side: string, on: string, i: 1 | 2) => '<select lang="' + (i === 1 ? 'en' : 'ko') + '" class="' + side + '" aria-label="' + (i === 1 ? side === 'l' ? 'Left picture' : 'Right picture' : side === 'l' ? '왼쪽 그림' : '오른쪽 그림') + '">' + LOOKS.map(l => '<option value="' + l[0] + '"' + (l[0] === on ? ' selected' : '') + '>' + l[i] + '</option>').join('') + '</select>';
      return '<style>' + GlobalStyle + STYLE + '</style><div class="box"><img class="r" src="' + src('splats') + '" alt="" draggable="false"><img class="l" src="' + src('points') + '" alt="" draggable="false"><i></i>' +
        '<input type="range" min="0" max="100" step="0.1" value="50" aria-label="Compare · 비교"></div>' +
        '<div class="picks"><span>' + pick('l', 'points', 1) + pick('l', 'points', 2) + '</span><span>' + pick('r', 'splats', 1) + pick('r', 'splats', 2) + '</span></div>';
    }

    @eventShadow('input', 'input')
    onSlide(e: Event) { this.box?.style.setProperty('--x', (e.target as HTMLInputElement).value + '%'); }

    @eventShadow('select', 'change')
    onPick(e: Event) {
      const s = e.target as HTMLSelectElement, img = s.className === 'l' ? this.left : this.right;
      if (img) img.src = src(s.value);
      this.shadowRoot?.querySelectorAll<HTMLSelectElement>('select.' + s.className).forEach(o => { o.value = s.value; });
    }
  }

  return tagName;
};

const STYLE = [
  ':host { display: block; } :host([pair]) .box { aspect-ratio: 2; } @media (max-width: 740px) { :host([pair]) .box { aspect-ratio: 4 / 3; } } .box { --x: 50%; position: relative; overflow: hidden; aspect-ratio: 3 / 2; border-radius: 16px; background: #000; } img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; user-select: none; -webkit-user-select: none; pointer-events: none; } img.l { clip-path: inset(0 calc(100% - var(--x)) 0 0); } ',
  'i { position: absolute; top: 0; bottom: 0; left: var(--x); width: 2px; margin-left: -1px; background: #fff; pointer-events: none; } i::after { content: "‹ ›"; position: absolute; top: 50%; left: 50%; display: grid; place-items: center; width: 44px; height: 44px; margin: -22px; border-radius: 50%; background: #fff; color: #111; font: 600 20px/1 sans-serif; }',
  'input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: ew-resize; touch-action: pan-y; } .box:has(input:focus-visible) i::after { outline: 3px solid #6fd6c2; outline-offset: 2px; }',
  '.picks { display: flex; justify-content: space-between; gap: 12px; margin-top: 14px; } select { height: 44px; padding: 0 14px; border: 1px solid var(--line); border-radius: 12px; background: var(--surface); color: var(--text-strong); font: 500 16px "Pretendard", sans-serif; cursor: pointer; } select:focus-visible { outline: 2px solid #6fd6c2; outline-offset: 2px; }',
].join('\n');
