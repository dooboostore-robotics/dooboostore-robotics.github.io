// 크기는 애플 제품 페이지를 재서 맞췄다 (제목 56-64px · 굵기 600, 구역마다 바탕색이 바뀐다)
// 양옆이 빛이 번지듯 바탕으로 사라진다. f: 한쪽 폭. 처음과 끝이 완만한 곡선 (smoothstep) 이라 띠로 보이지 않는다
const EASE = [[0, '00'], [.15, '0f'], [.3, '38'], [.5, '80'], [.7, 'c7'], [.85, 'f0'], [1, 'ff']] as const;
const fade = (to: string, a: string, b = a) => 'linear-gradient(' + to + ', ' + EASE.map(([at, o]) => '#000000' + o + ' calc(' + a + ' * ' + at + ')').concat([...EASE].reverse().map(([at, o]) => '#000000' + o + ' calc(100% - ' + b + ' * ' + at + ')')).join(', ') + ')';
export const sideFade = (f: string) => 'mask: ' + fade('90deg', f) + ';';
/** 네 변이 모두 바탕으로 사라진다 (페더링). side: 양옆, top · bottom: 위아래 */
export const edgeFade = (side: string, top: string, bottom: string) => 'mask: ' + fade('90deg', side) + ', ' + fade('180deg', top, bottom) + '; mask-composite: intersect;';

export const SceneStyle = [
  ':host { display: block; overflow-x: clip; background: #000; color: #f5f5f7; font-family: "Pretendard", sans-serif; word-break: keep-all; text-align: center; }',
  'h1, h2 { margin: 0 auto; font-weight: 600; letter-spacing: -0.015em; line-height: 1.17; text-wrap: balance; } h1 { font-size: clamp(34px, 4.45vw, 64px); max-width: 1100px; } h2 { font-size: clamp(32px, 3.9vw, 56px); }',
  'p { margin: 12px 0 0; font-size: clamp(18px, 1.6vw, 23px); line-height: 1.45; color: inherit; text-wrap: balance; }',
  'small { display: block; margin-top: 28px; font-size: 12px; color: #86868b; }',
  '.cta { display: flex; justify-content: center; gap: 14px; flex-wrap: wrap; margin-top: 22px; }',
  '.btn { display: inline-flex; align-items: center; height: 44px; padding: 0 22px; border-radius: 22px; border: 1px solid #6fd6c2; color: #6fd6c2; font-size: 17px; text-decoration: none; cursor: pointer; } .btn.primary { background: #6fd6c2; color: #04201b; } .btn:hover { filter: brightness(1.08); }',
  '.hero { padding: 12px 20px 72px; }',
  '.light { display: block; background: #f5f5f7; color: #1d1d1f; padding: 110px 20px; } .light .btn { border-color: #0b7a69; color: #0b7a69; } .light .btn.primary { background: #0b7a69; color: #fff; }',
  '.black { padding: 120px 20px; }',
  'dl { display: grid; grid-template-columns: repeat(3, 1fr); gap: 48px; max-width: 1200px; margin: 120px auto 0; text-align: left; } dl > div { border-top: 1px solid #424245; padding-top: 22px; } dt { font-size: 17px; font-weight: 600; color: #86868b; } dd { margin: 4px 0 0; font-size: clamp(48px, 5.6vw, 80px); font-weight: 600; letter-spacing: -0.02em; line-height: 1.1; }',
  '.run { max-width: 820px; margin: 44px auto 32px; text-align: left; } pre { margin: 0; padding: 24px; font: 16px/1.9 "JetBrains Mono", monospace; color: #f5f5f7; white-space: pre-wrap; overflow-wrap: anywhere; }',
  '@media (max-width: 820px) { .hero { padding-bottom: 56px; } .light, .black { padding: 72px 20px; } dl { grid-template-columns: 1fr; gap: 32px; margin-top: 72px; } pre { padding: 16px; font-size: 13px; } }',
  // 학습 · 트윈: 넓은 장면
  '@media (min-width: 821px) { .black srf-replay, .scene srf-replay { --film-fade: 28%; --film-max: min(1360px, 128vh); } srf-replay:is([kind=swarm-command], [kind=swarm-failover]) { --film-fade: 18% !important; } srf-replay[kind=learn-board] { --film-fade: 5% !important; } srf-replay:is([kind=one], [kind=openarm-phone], [kind=chameleon]) { --film-fade: 0% !important; } }', // 버튼과 글자가 가장자리에 있는 화면은 조금 짧게
  '.hero srf-replay { margin: -12px -20px 24px; } .black srf-replay { margin: 64px auto 0; } .black .grey, .light .grey { max-width: 760px; margin-left: auto; margin-right: auto; color: #86868b; } .light .grey { color: #6e6e73; }',
  '.light dl { margin-top: 72px; } .light dl > div { border-color: #d2d2d7; } .light dt { color: #6e6e73; }',
].join('\n');
