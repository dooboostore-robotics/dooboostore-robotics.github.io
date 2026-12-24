import { Router } from '@dooboostore/core-web';
import { attribute, elementDefine, innerHtml, matchedElement, onConnectedBefore, onConnectedBodyShadow, onInitialize, eventClickDelegate } from '@dooboostore/simple-web-component';
import { GlobalStyle } from '@/styles/GlobalStyle';
import { HOME_META, SITE_URL, repoUrl } from '@/data/repos';
import { t } from '@/utils/lang';

// 첫 화면: 한 문장 → 연결되는 여섯 단계 (단계마다 다음으로 넘기는 것) → 짜잔. 완성된 모습 기준으로 쓴 것 (srf-twin 은 아직 코드가 없다)
// 이 파일은 템플릿 리터럴 없이 문자열 연결로 쓴다.
type Step = { name: [string, string]; text: [string, string]; img: string; pass: string };
const STEPS: Step[] = [
  { name: ['“No robot yet.”', '“로봇이 아직 없는데요.”'], text: ['<b>Start in the simulator.</b> The code you write there is the code the real robot runs.', '<b>시뮬레이터에서 먼저 시작하세요.</b> 거기서 짠 코드가 그대로 실물에서 돕니다.'], img: 'sim-arm', pass: 'camera · scan · joint_states' },
  { name: ['“It failed just now. Why?”', '“방금 왜 실패했지?”'], text: ['<b>Record it and play it again.</b> No need to make the robot fail twice.', '<b>녹화해 두고 다시 틀어 보세요.</b> 로봇을 또 넘어뜨릴 필요가 없습니다.'], img: 'web-3d', pass: 'run.mcap' },
  { name: ['“It doesn’t know a can.”', '“캔을 못 알아봐요.”'], text: ['<b>Just check the boxes.</b> A model draws them first, you fix them, the robot learns.', '<b>상자는 확인만 하세요.</b> 모델이 먼저 그리고, 고쳐 주면 로봇이 배웁니다.'], img: 'data-studio-boxes', pass: 'detector · surface.ply' },
  { name: ['“Works in sim, not for real.”', '“시뮬에선 됐는데 실물은 안 돼요.”'], text: ['<b>Copy your room into the simulator.</b> Practise in the same world it will work in.', '<b>내 방을 시뮬레이터에 옮기세요.</b> 일할 곳과 똑같은 곳에서 연습합니다.'], img: 'slam-camera-room', pass: 'twin world' },
  { name: ['“Tuning by hand takes forever.”', '“손으로 튜닝하다 밤새요.”'], text: ['<b>Let thousands of worlds practise.</b> Driving and picking, learned at once.', '<b>수천 개의 월드에 연습시키세요.</b> 주행과 집기를 한꺼번에 배웁니다.'], img: 'sim-multi', pass: 'drive.onnx · pick.onnx' },
  { name: ['“Now put it on the robot.”', '“이제 로봇에 넣어야지.”'], text: ['<b>Switch it on.</b> Compare it with yesterday’s robot and keep the better one.', '<b>켜기만 하세요.</b> 어제의 로봇과 견줘 보고 나은 쪽을 씁니다.'], img: 'nav3d-fly-street', pass: '' },
];
// 큰 라이브러리: 받는 것 → 내는 것이 다음 것의 입력이 된다
type Lib = { id: string; name: [string, string]; text: [string, string]; img: string; io: string };
const LIBS: Lib[] = [
  { id: 'srf-cartographer', name: ['“Do I have to draw the floor plan?”', '“도면을 직접 그려야 하나요?”'], text: ['<b>Just drive it around once.</b> The map draws itself.', '<b>한 바퀴만 돌리세요.</b> 지도는 알아서 그려집니다.'], img: 'map3d-turtlebot-2d', io: 'srf-cartographer' },
  { id: 'srf-localization', name: ['“Where is my robot now?”', '“로봇이 지금 어디 있지?”'], text: ['<b>It tells you, on the map.</b> Wheels slip, it still knows.', '<b>지도 위에 바로 보입니다.</b> 바퀴가 미끄러져도 놓치지 않게.'], img: 'qt', io: 'srf-localization' },
  { id: 'srf-nav', name: ['“Someone left a box in the way.”', '“길에 상자가 놓여 있어요.”'], text: ['<b>Point at the spot.</b> It finds another way by itself.', '<b>갈 곳만 찍으세요.</b> 돌아가는 길은 로봇이 찾습니다.'], img: 'nav3d-plan', io: 'srf-nav' },
  { id: 'srf-manipulation', name: ['“Who sorts all this?”', '“이 분리수거, 누가 하지?”'], text: ['<b>Say it once.</b> It finds, picks up and drops into the right bin.', '<b>말 한마디면 됩니다.</b> 찾아서, 집어서, 맞는 통에.'], img: 'sim', io: 'srf-manipulation' },
  { id: 'srf-tf', name: ['“The arm misses by a few centimetres.”', '“팔이 자꾸 헛손질해요.”'], text: ['<b>Stop doing the maths by hand.</b> Camera, arm and wheels share one set of coordinates.', '<b>좌표 계산은 그만 하세요.</b> 카메라·팔·바퀴의 위치를 알아서 맞춰 줍니다.'], img: 'home-3d', io: 'srf-tf' },
  { id: 'srf-point-cloud-reconstruction', name: ['“It hits what the lidar can’t see.”', '“라이다가 못 보는 것에 부딪혀요.”'], text: ['<b>See in 3D with a depth camera.</b> Table tops and small things included.', '<b>깊이 카메라로 입체로 봅니다.</b> 책상 모서리도, 바닥의 작은 물건도.'], img: 'point-cloud-reconstruction-tsdf', io: 'srf-point-cloud-reconstruction' },
];
const img = (name: string, alt: string) => '<img src="/assets/tools/' + name + '.jpg" alt="' + alt + '" loading="lazy">';

export default (w: Window) => {
  const tagName = 'app-home-page';
  if (w.customElements.get(tagName)) return tagName;

  @elementDefine(tagName, { window: w })
  class HomePage extends w.HTMLElement {
    private router?: Router;

    @onInitialize
    onInit(router: Router) {
      this.router = router;
    }

    @onConnectedBefore
    @innerHtml((c, helper) => helper.$w.document.querySelector('title'), { valueKey: 'title' })
    @attribute((c, helper) => helper.$w.document.querySelector('meta[name="description"]'), 'content', { valueKey: 'description' })
    @attribute((c, helper) => helper.$w.document.querySelector('meta[property="og:title"]'), 'content', { valueKey: 'title' })
    @attribute((c, helper) => helper.$w.document.querySelector('meta[property="og:description"]'), 'content', { valueKey: 'description' })
    @attribute((c, helper) => helper.$w.document.querySelector('meta[property="og:url"]'), 'content', { valueKey: 'url' })
    @attribute((c, helper) => helper.$w.document.querySelector('meta[name="twitter:title"]'), 'content', { valueKey: 'title' })
    @attribute((c, helper) => helper.$w.document.querySelector('meta[name="twitter:description"]'), 'content', { valueKey: 'description' })
    @attribute((c, helper) => helper.$w.document.querySelector('link[rel="canonical"]'), 'href', { valueKey: 'url' })
    setPageMeta() {
      return { title: HOME_META.title, description: HOME_META.description, url: SITE_URL + HOME_META.path };
    }

    @eventClickDelegate('[data-path]')
    onNavigate(@matchedElement el: HTMLElement) {
      if (el.dataset.path) this.router?.go(el.dataset.path);
    }

    @onConnectedBodyShadow
    render() {
      const steps = STEPS.map((s, i) =>
        '<div class="step rv"><h2>' + t(s.name[0], s.name[1]) + '</h2><p>' + t(s.text[0], s.text[1]) + '</p><div class="shot">' + img(s.img, s.name[0].replace(/[“”]/g, '')) + '</div></div>' +
        (s.pass ? '<div class="link"><code>' + s.pass + '</code></div>' : '')).join('');

      const libs = LIBS.map(l => '<div class="lib rv" data-path="/package/' + l.id + '"><h3>' + t(l.name[0], l.name[1]) + '</h3>' + img(l.img, l.id) + '<div class="cap"><p>' + t(l.text[0], l.text[1]) + '</p><code>' + l.io + ' ›</code></div></div>').join('');

      return [
        '<style>', GlobalStyle, STYLE, '</style>',

        '<header class="hero">',
        '<h1>' + t('Still wiring your robot<br>together?', '로봇 하나 움직이려고<br>아직도 밤새세요?') + '</h1>',
        '<p class="lead">' + t('Maps, driving, arms: don’t build them again. <b>Just build what your robot is for.</b>', '지도, 주행, 팔. 다시 만들지 마세요. <b>하고 싶은 일만 만드세요.</b>') + '</p>',
        '<div class="cta"><span class="btn primary" data-path="/start">' + t('Run it today, no robot needed', '로봇 없이 오늘 돌려 보기') + '</span><a class="more" href="' + repoUrl('srf') + '" target="_blank" rel="noopener">GitHub ›</a></div>',
        '<div class="shot big">' + img('map3d-turtlebot', 'srf web viewer') + '</div>',
        '</header>',

        '<section class="libs"><h2>' + t('Sound familiar?', '혹시, 이런 적 있으세요?') + '</h2>',
        '<p>' + t('Then here is what you use.', '그럴 땐, 이걸 쓰세요.') + '</p>',
        '<div class="grid">' + libs + '</div>',
        '<div class="cta"><span class="btn" data-path="/ecosystem">' + t('All libraries', '전체 라이브러리') + '</span></div></section>',

        '<section class="flow"><h2 class="rv">' + t('From first run<br>to a smarter robot.', '처음 켜는 날부터<br>똑똑해지는 날까지.') + '</h2>' + steps + '</section>',

        '<footer class="end rv">',
        '<h2>' + t('Ta-da.', '짜잔.') + '</h2>',
        '<p>' + t('No ROS to install, nothing to glue together. <b>Tonight you watch your robot move.</b>', 'ROS 설치도, 이어 붙이기도 없습니다. <b>오늘 저녁엔 로봇이 움직이는 걸 보세요.</b>') + '</p>',
        '<div class="cta"><span class="btn primary" data-path="/start">' + t('Run it now', '지금 돌려 보기') + '</span><span class="btn" data-path="/ecosystem">' + t('All libraries', '전체 라이브러리') + '</span></div>',
        '</footer>',
      ].join('');
    }
  }

  return tagName;
};

const STYLE = [
  ':host { display: block; background: var(--bg); color: #f5f5f7; font-family: "Pretendard", sans-serif; word-break: keep-all; text-align: center; }',
  'h1, h2 { margin: 0; color: #f5f5f7; font-weight: 700; letter-spacing: -0.03em; line-height: 1.08; text-wrap: balance; }',
  'h1 { font-size: clamp(52px, 10vw, 128px); }',
  'h2 { font-size: clamp(40px, 6.4vw, 84px); }',
  '.step h2 { font-size: clamp(30px, 4.6vw, 60px); } .flow > h2 { margin-bottom: 120px; }',
  'p { margin: 20px auto 0; max-width: 640px; font-size: clamp(18px, 2.2vw, 26px); line-height: 1.5; color: #a1a1a6; } p b { color: #f5f5f7; }',
  '.hero { padding: 96px 20px 0; }',
  '.cta { display: flex; justify-content: center; align-items: center; gap: 24px; flex-wrap: wrap; margin-top: 36px; }',
  '.btn { display: inline-flex; align-items: center; height: 52px; padding: 0 28px; border-radius: 26px; border: 1px solid #424245; color: #f5f5f7; font-size: 17px; font-weight: 500; cursor: pointer; }',
  '.btn.primary { background: #6fd6c2; border-color: #6fd6c2; color: #04201b; } .btn:hover { filter: brightness(1.1); }',
  '.more { color: #6fd6c2; font-size: 17px; text-decoration: none; }',
  '.shot { margin: 40px auto 0; max-width: 980px; aspect-ratio: 16 / 10; border-radius: 24px; overflow: hidden; background: var(--surface); }',
  '.shot img { display: block; width: 100%; height: 100%; object-fit: cover; }',
  '.shot.big { max-width: 1200px; margin-top: 72px; }',
  '.libs { padding: 160px 20px 0; }',
  '.grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; max-width: 1200px; margin: 56px auto 0; }',
  '.lib { display: flex; flex-direction: column; background: var(--surface); border-radius: 24px; overflow: hidden; cursor: pointer; }',
  '.lib img { display: block; width: 100%; aspect-ratio: 16 / 10; object-fit: cover; }',
  '.cap { padding: 24px 24px 32px; } h3 { margin: 0; padding: 36px 24px 24px; flex: 1; text-wrap: balance; line-height: 1.25; font-size: clamp(24px, 2.8vw, 36px); font-weight: 700; letter-spacing: -0.03em; color: #f5f5f7; }',
  '.cap p { margin-top: 0; font-size: 18px; } .cap p b { display: block; margin-bottom: 4px; font-size: 22px; color: #6fd6c2; }',
  '.cap code { display: inline-block; margin-top: 18px; font-family: "JetBrains Mono", monospace; font-size: 14px; color: #6fd6c2; background: none; }',
  '@media (max-width: 760px) { .grid { grid-template-columns: 1fr; } .libs { padding-top: 96px; } }',
  '.flow { padding: 160px 20px 80px; }',
  '.link { display: flex; flex-direction: column; align-items: center; gap: 16px; padding: 24px 0; }',
  '.link::before, .link::after { content: ""; width: 2px; height: 72px; background: #6fd6c2; }',
  '.link code { font-family: "JetBrains Mono", monospace; font-size: clamp(14px, 1.8vw, 18px); color: #6fd6c2; background: none; border: 1px solid #1f4a42; border-radius: 999px; padding: 10px 20px; }',
  '.end { padding: 80px 20px 180px; } .end h2 { font-size: clamp(80px, 18vw, 220px); color: #6fd6c2; }',
  // 스크롤해 들어올 때 떠오른다 — 지원하지 않는 브라우저에서는 그냥 보인다
  '@supports (animation-timeline: view()) { .rv { animation: rise linear both; animation-timeline: view(); animation-range: entry 0% entry 35%; } }',
  '@keyframes rise { from { opacity: 0; transform: translateY(48px); } }',
  '@media (max-width: 640px) { .hero { padding-top: 56px; } .shot { aspect-ratio: 4 / 3; border-radius: 16px; } .shot.big { margin-top: 48px; } .flow { padding-top: 96px; } .link::before, .link::after { height: 40px; } }',
  '@media (prefers-reduced-motion: reduce) { .rv { animation: none; } }',
].join('\n');
