import { t } from '@/utils/lang';

// “이럴 땐 이걸” — 고민 한 줄과 답 한 줄. LIBS 는 Ecosystem 위, ROAD 는 시작 페이지 끝에 놓인다. 누르면 [data-path] 로 간다.
// 완성된 모습 기준으로 쓴 것. 템플릿 리터럴 없이 문자열 연결로 쓴다.
type Worry = { path: string; name: [string, string]; text: [string, string] };
export const LIBS: Worry[] = [
  { path: '/package/srf-cartographer', name: ['“Do I have to draw the floor plan?”', '“도면을 직접 그려야 하나요?”'], text: ['<b>Just drive it around once.</b> The map draws itself.', '<b>한 바퀴만 돌리세요.</b> 지도는 알아서 그려집니다.'] },
  { path: '/package/srf-nav', name: ['“Someone left a box in the way.”', '“길에 상자가 놓여 있어요.”'], text: ['<b>Point at the spot.</b> It finds another way by itself.', '<b>갈 곳만 찍으세요.</b> 돌아가는 길은 로봇이 찾습니다.'] },
  { path: '/package/srf-manipulation', name: ['“Who sorts all this?”', '“이 분리수거, 누가 하지?”'], text: ['<b>Say it once.</b> It finds, picks up and drops into the right bin.', '<b>말 한마디면 됩니다.</b> 찾아서, 집어서, 맞는 통에.'] },
  { path: '/package/srf-localization', name: ['“Where is my robot now?”', '“로봇이 지금 어디 있지?”'], text: ['<b>It tells you, on the map.</b> Wheels slip, it still knows.', '<b>지도 위에 바로 보입니다.</b> 바퀴가 미끄러져도 놓치지 않게.'] },
  { path: '/package/srf-tf', name: ['“The arm misses by a few centimetres.”', '“팔이 자꾸 헛손질해요.”'], text: ['<b>Stop doing the maths by hand.</b> Camera, arm and wheels share one set of coordinates.', '<b>좌표 계산은 그만 하세요.</b> 카메라·팔·바퀴의 위치를 알아서 맞춰 줍니다.'] },
  { path: '/package/srf-point-cloud-reconstruction', name: ['“It hits what the lidar can’t see.”', '“라이다가 못 보는 것에 부딪혀요.”'], text: ['<b>See in 3D with a depth camera.</b> Table tops and small things included.', '<b>깊이 카메라로 입체로 봅니다.</b> 책상 모서리도, 바닥의 작은 물건도.'] },
];
export const ROAD: Worry[] = [
  { name: ['“No robot yet.”', '“로봇이 아직 없는데요.”'], text: ['<b>Start in the simulator.</b> The code you write there is the code the real robot runs.', '<b>시뮬레이터에서 먼저 시작하세요.</b> 거기서 짠 코드가 그대로 실물에서 돕니다.'], path: '/simulator' },
  { name: ['“It failed just now. Why?”', '“방금 왜 실패했지?”'], text: ['<b>Record it and play it again.</b> No need to make the robot fail twice.', '<b>녹화해 두고 다시 틀어 보세요.</b> 로봇을 또 넘어뜨릴 필요가 없습니다.'], path: '/tools' },
  { name: ['“It doesn’t know a can.”', '“캔을 못 알아봐요.”'], text: ['<b>Just check the boxes.</b> A model draws them first, you fix them, the robot learns.', '<b>상자는 확인만 하세요.</b> 모델이 먼저 그리고, 고쳐 주면 로봇이 배웁니다.'], path: '/data-studio' },
  { name: ['“Works in sim, not for real.”', '“시뮬에선 됐는데 실물은 안 돼요.”'], text: ['<b>Match the simulator to your robot.</b> Two recorded moves, and it drives like the real one.', '<b>시뮬레이터를 내 로봇에 맞추세요.</b> 두 번 움직인 녹화면, 내 로봇처럼 달립니다.'], path: '/twin' },
  { name: ['“Tuning by hand takes forever.”', '“손으로 튜닝하다 밤새요.”'], text: ['<b>Let 1,024 robots practise at once.</b> It learns to drive around boxes by itself.', '<b>1,024대에게 한꺼번에 연습시키세요.</b> 상자를 피해 가는 법을 스스로 배웁니다.'], path: '/learn' },
  { name: ['“Now put it on the robot.”', '“이제 로봇에 넣어야지.”'], text: ['<b>Switch it on, or off.</b> Run the same mission both ways and keep the better one.', '<b>켜고 끄기만 하세요.</b> 같은 미션을 두 번 돌려 보고 나은 쪽을 씁니다.'], path: '/package/srf-examples' },
];

export const worriesHtml = (list: Worry[]) => '<ul class="worries">' + list.map(l => '<li><a href="' + l.path + '" data-path="' + l.path + '"><h3>' + t(l.name[0], l.name[1]) + '</h3><p>' + t(l.text[0], l.text[1]) + '</p></a></li>').join('') + '</ul>';

export const WORRIES_STYLE = [
  '.worries { list-style: none; margin: 0; padding: 0; }',
  '.worries a { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 8px 40px; align-items: baseline; padding: 26px 0; border-top: 1px solid var(--line); cursor: pointer; text-decoration: none; }',
  '.worries h3 { margin: 0; font-size: clamp(21px, 2.1vw, 28px); font-weight: 700; letter-spacing: -0.02em; line-height: 1.25; color: var(--text-strong); transition: color .2s; } .worries li:hover h3 { color: var(--accent-text); }',
  '.worries p { margin: 0; font-size: 16px; line-height: 1.6; color: var(--muted); } .worries p b { color: var(--text-strong); font-weight: 600; }',
  '@media (max-width: 768px) { .worries a { grid-template-columns: 1fr; padding: 22px 0; } }',
].join('\n');
