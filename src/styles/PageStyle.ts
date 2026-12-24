// 안쪽 페이지 공통 모양 (홈과 같은 기준): 가운데 제목 → 큰 이미지 → 큰 숫자. 페이지 STYLE 뒤에 붙인다.
export const PageStyle = [
  '.wrap > .kicker, .wrap > h1, .wrap > .lead { text-align: center; margin-left: auto; margin-right: auto; text-wrap: balance; }',
  '.wrap > h1 { letter-spacing: -0.015em; line-height: 1.17; margin-bottom: 14px; }',
  '.wrap > .lead { max-width: 780px; font-size: clamp(17px, 1.4vw, 20px); line-height: 1.55; color: var(--muted); margin-bottom: 44px; }',
  '.wrap section > h2:not(.st) { font-size: clamp(30px, 3.6vw, 52px); font-weight: 600; letter-spacing: -0.015em; line-height: 1.17; text-wrap: balance; }',
  '.chip, .tab { border-radius: 999px; }',
  // 이미지가 먼저, 고르는 버튼은 그 아래
  '.hero, .frame { display: flex; flex-direction: column; } .hero .chips, .frame .chips { order: 1; justify-content: center; margin: 18px 0 0; }',
  '.hero img, .frame img { border-radius: 24px; } .tabs { justify-content: center; }',
  '.stats { grid-template-columns: repeat(3, 1fr); gap: 40px; margin-top: 72px; } .stat { background: none; border: 0; border-top: 1px solid var(--line); border-radius: 0; padding: 20px 0 0; flex-direction: column-reverse; justify-content: flex-end; }',
  '.stat b { font-size: clamp(40px, 5vw, 72px); font-weight: 600; line-height: 1.1; } .stat span { font-size: 16px; font-weight: 600; }',
  '.wrap > .lead + section { padding-top: 0; } .wrap > .cta, .wrap > .lead + div:has(> .btn) { display: flex; justify-content: center; }',
  '.jump { justify-content: center; margin: 72px 0 0; }',
  '@media (max-width: 768px) { .wrap > .lead { margin-bottom: 28px; } .stats { grid-template-columns: 1fr; gap: 24px; margin-top: 48px; } .hero img, .frame img { border-radius: 14px; } }',
].join('\n');
