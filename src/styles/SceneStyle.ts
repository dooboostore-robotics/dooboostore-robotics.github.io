// 크기는 애플 제품 페이지를 재서 맞췄다 (제목 56-64px · 굵기 600, 구역마다 바탕색이 바뀐다)
export const SceneStyle = [
  ':host { display: block; overflow-x: clip; background: #000; color: #f5f5f7; font-family: "Pretendard", sans-serif; word-break: keep-all; text-align: center; }',
  'h1, h2 { margin: 0 auto; font-weight: 600; letter-spacing: -0.015em; line-height: 1.17; text-wrap: balance; } h1 { font-size: clamp(34px, 4.45vw, 64px); max-width: 1100px; } h2 { font-size: clamp(32px, 3.9vw, 56px); }',
  'p { margin: 12px 0 0; font-size: clamp(18px, 1.6vw, 23px); line-height: 1.45; color: inherit; text-wrap: balance; }',
  'small { display: block; margin-top: 28px; font-size: 12px; color: #86868b; }',
  '.cta { display: flex; justify-content: center; gap: 14px; flex-wrap: wrap; margin-top: 22px; }',
  '.btn { display: inline-flex; align-items: center; height: 44px; padding: 0 22px; border-radius: 22px; border: 1px solid #6fd6c2; color: #6fd6c2; font-size: 17px; text-decoration: none; cursor: pointer; } .btn.primary { background: #6fd6c2; color: #04201b; } .btn:hover { filter: brightness(1.08); }',
  '.hero { padding: 12px 20px 72px; } .hero video { display: block; height: min(60vh, 70vw); max-width: 100%; margin: 0 auto 20px; }',
  '.light { display: block; background: #f5f5f7; color: #1d1d1f; padding: 110px 20px; } .light .btn { border-color: #0b7a69; color: #0b7a69; } .light .btn.primary { background: #0b7a69; color: #fff; }',
  'srf-sim-demo { display: block; max-width: 1240px; margin: 48px auto 0; text-align: left; } srf-sim-demo + .cta { margin-top: 36px; }',
  '.black { padding: 120px 20px; } .split { display: grid; grid-template-columns: 7fr 5fr; gap: 64px; align-items: center; max-width: 1200px; margin: 0 auto; text-align: left; } .split img { display: block; width: 100%; border-radius: 28px; } .split .cta { justify-content: flex-start; }',
  'dl { display: grid; grid-template-columns: repeat(3, 1fr); gap: 48px; max-width: 1200px; margin: 120px auto 0; text-align: left; } dl > div { border-top: 1px solid #424245; padding-top: 22px; } dt { font-size: 17px; font-weight: 600; color: #86868b; } dd { margin: 4px 0 0; font-size: clamp(48px, 5.6vw, 80px); font-weight: 600; letter-spacing: -0.02em; line-height: 1.1; }',
  '.run { max-width: 820px; margin: 44px auto 32px; text-align: left; } pre { margin: 0; padding: 24px; font: 16px/1.9 "JetBrains Mono", monospace; color: #f5f5f7; white-space: pre-wrap; overflow-wrap: anywhere; }',
  '@media (max-width: 820px) { .hero { padding-bottom: 56px; } .light, .black { padding: 72px 20px; } .split { grid-template-columns: 1fr; gap: 32px; text-align: center; } .split .cta { justify-content: center; } dl { grid-template-columns: 1fr; gap: 32px; margin-top: 72px; } pre { padding: 16px; font-size: 13px; } }',
  // 학습 · 트윈: 넓은 장면, 맨 아래 각주 (숫자는 크게, 어떻게 쟀는지는 여기)
  '.hero srf-replay { margin: -12px -20px 24px; } .black srf-replay { max-width: 1200px; margin: 64px auto 0; } .black .grey, .light .grey { max-width: 760px; margin-left: auto; margin-right: auto; color: #86868b; } .light .grey { color: #6e6e73; }',
  '.light dl { margin-top: 72px; } .light dl > div { border-color: #d2d2d7; } .light dt { color: #6e6e73; } sup { font-size: .5em; font-weight: 400; vertical-align: super; line-height: 0; } p sup, dt sup { font-size: .65em; }',
  '.foot { background: #000; border-top: 1px solid #424245; padding: 36px 20px 56px; text-align: left; } .foot ol { max-width: 1000px; margin: 0 auto; padding-left: 20px; font-size: 13px; line-height: 1.7; color: #a1a1a6; } .foot li { margin-bottom: 8px; }',
].join('\n');
