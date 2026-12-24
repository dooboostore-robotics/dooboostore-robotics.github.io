import { Router } from '@dooboostore/core-web';
import { attribute, elementDefine, innerHtml, matchedElement, onConnectedBefore, onConnectedBodyShadow, onInitialize, eventClickDelegate } from '@dooboostore/simple-web-component';
import { GlobalStyle } from '@/styles/GlobalStyle';
import { HOME_META, SITE_URL, repoUrl } from '@/data/repos';
import { t } from '@/utils/lang';

// 첫 화면: 한 화면에 메시지 하나. 로봇 한 장 → 장면 셋 (지도 · 주행 · 집기) → 글자만 있는 셋 → 여섯 단계 → 짜잔.
// 사진은 뷰어 · 시뮬레이터에서 UI 없이 찍은 장면 (assets/home/), 가장자리는 배경으로 녹인다 — 상자 · 테두리 · 창 스크린샷을 쓰지 않는다.
// 완성된 모습 기준으로 쓴 것 (srf-twin 은 아직 코드가 없다). 이 파일은 템플릿 리터럴 없이 문자열 연결로 쓴다.
type Lib = { id: string; name: [string, string]; text: [string, string]; img?: string; alt?: string };
const SCENES: Lib[] = [
  { id: 'srf-cartographer', name: ['“Do I have to draw the floor plan?”', '“도면을 직접 그려야 하나요?”'], text: ['<b>Just drive it around once.</b> The map draws itself.', '<b>한 바퀴만 돌리세요.</b> 지도는 알아서 그려집니다.'], img: 'room', alt: 'A room rebuilt as a coloured 3D point map by one TurtleBot' },
  { id: 'srf-nav', name: ['“Someone left a box in the way.”', '“길에 상자가 놓여 있어요.”'], text: ['<b>Point at the spot.</b> It finds another way by itself.', '<b>갈 곳만 찍으세요.</b> 돌아가는 길은 로봇이 찾습니다.'], img: 'costmap', alt: 'A drone following an orange path between obstacles in a 3D costmap' },
  { id: 'srf-manipulation', name: ['“Who sorts all this?”', '“이 분리수거, 누가 하지?”'], text: ['<b>Say it once.</b> It finds, picks up and drops into the right bin.', '<b>말 한마디면 됩니다.</b> 찾아서, 집어서, 맞는 통에.'], img: 'pick', alt: 'The robot arm lowering its gripper towards a can' },
];
const QUIET: Lib[] = [
  { id: 'srf-localization', name: ['“Where is my robot now?”', '“로봇이 지금 어디 있지?”'], text: ['<b>It tells you, on the map.</b> Wheels slip, it still knows.', '<b>지도 위에 바로 보입니다.</b> 바퀴가 미끄러져도 놓치지 않게.'] },
  { id: 'srf-tf', name: ['“The arm misses by a few centimetres.”', '“팔이 자꾸 헛손질해요.”'], text: ['<b>Stop doing the maths by hand.</b> Camera, arm and wheels share one set of coordinates.', '<b>좌표 계산은 그만 하세요.</b> 카메라·팔·바퀴의 위치를 알아서 맞춰 줍니다.'] },
  { id: 'srf-point-cloud-reconstruction', name: ['“It hits what the lidar can’t see.”', '“라이다가 못 보는 것에 부딪혀요.”'], text: ['<b>See in 3D with a depth camera.</b> Table tops and small things included.', '<b>깊이 카메라로 입체로 봅니다.</b> 책상 모서리도, 바닥의 작은 물건도.'] },
];
type Step = { name: [string, string]; text: [string, string]; path: string };
const STEPS: Step[] = [
  { name: ['“No robot yet.”', '“로봇이 아직 없는데요.”'], text: ['<b>Start in the simulator.</b> The code you write there is the code the real robot runs.', '<b>시뮬레이터에서 먼저 시작하세요.</b> 거기서 짠 코드가 그대로 실물에서 돕니다.'], path: '/simulator' },
  { name: ['“It failed just now. Why?”', '“방금 왜 실패했지?”'], text: ['<b>Record it and play it again.</b> No need to make the robot fail twice.', '<b>녹화해 두고 다시 틀어 보세요.</b> 로봇을 또 넘어뜨릴 필요가 없습니다.'], path: '/tools' },
  { name: ['“It doesn’t know a can.”', '“캔을 못 알아봐요.”'], text: ['<b>Just check the boxes.</b> A model draws them first, you fix them, the robot learns.', '<b>상자는 확인만 하세요.</b> 모델이 먼저 그리고, 고쳐 주면 로봇이 배웁니다.'], path: '/data-studio' },
  { name: ['“Works in sim, not for real.”', '“시뮬에선 됐는데 실물은 안 돼요.”'], text: ['<b>Copy your room into the simulator.</b> Practise in the same world it will work in.', '<b>내 방을 시뮬레이터에 옮기세요.</b> 일할 곳과 똑같은 곳에서 연습합니다.'], path: '/package/srf-twin' },
  { name: ['“Tuning by hand takes forever.”', '“손으로 튜닝하다 밤새요.”'], text: ['<b>Let thousands of worlds practise.</b> Driving and picking, learned at once.', '<b>수천 개의 월드에 연습시키세요.</b> 주행과 집기를 한꺼번에 배웁니다.'], path: '/package/srf-gym' },
  { name: ['“Now put it on the robot.”', '“이제 로봇에 넣어야지.”'], text: ['<b>Switch it on.</b> Compare it with yesterday’s robot and keep the better one.', '<b>켜기만 하세요.</b> 어제의 로봇과 견줘 보고 나은 쪽을 씁니다.'], path: '/package/srf-examples' },
];
const img = (name: string, alt: string, eager = false) => '<img src="/assets/home/' + name + '.jpg" alt="' + alt + '"' + (eager ? ' fetchpriority="high"' : ' loading="lazy"') + '>';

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
      const words = (l: Lib) => '<h2>' + t(l.name[0], l.name[1]) + '</h2><p>' + t(l.text[0], l.text[1]) + '</p><span class="more" data-path="/package/' + l.id + '">' + l.id + ' ›</span>';
      const scenes = SCENES.map((l, i) => '<section class="scene s' + i + '"><div class="words rv">' + words(l) + '</div><div class="pic">' + img(l.img!, l.alt!) + '</div></section>').join('');
      const quiet = QUIET.map(l => '<div class="rv">' + words(l) + '</div>').join('');
      const steps = STEPS.map(s => '<li class="rv" data-path="' + s.path + '"><h3>' + t(s.name[0], s.name[1]) + '</h3><p>' + t(s.text[0], s.text[1]) + '</p></li>').join('');

      return [
        '<style>', GlobalStyle, STYLE, '</style>',

        '<header class="hero">',
        '<h1>' + t('Still wiring your robot<br>together?', '로봇 하나 움직이려고<br>아직도 밤새세요?') + '</h1>',
        '<p class="lead">' + t('Maps, driving, arms: don’t build them again. <b>Just build what your robot is for.</b>', '지도, 주행, 팔. 다시 만들지 마세요. <b>하고 싶은 일만 만드세요.</b>') + '</p>',
        '<div class="cta"><span class="btn primary" data-path="/start">' + t('Run it today, no robot needed', '로봇 없이 오늘 돌려 보기') + '</span><a class="more" href="' + repoUrl('srf') + '" target="_blank" rel="noopener">GitHub ›</a></div>',
        '<div class="stage">' + img('robot', 'A TurtleBot3 with an arm reaching for a can on the floor', true) + '</div>',
        '</header>',

        '<section class="ask rv"><h2>' + t('Sound familiar?', '혹시, 이런 적 있으세요?') + '</h2></section>',
        scenes,
        '<section class="quiet">' + quiet + '</section>',

        '<section class="flow"><h2 class="rv">' + t('From first run<br>to a smarter robot.', '처음 켜는 날부터<br>똑똑해지는 날까지.') + '</h2>',
        '<ol>' + steps + '</ol></section>',

        '<div class="stage last">' + img('drone', 'A drone above a crossing, drawn from its own lidar and camera points') + '</div>',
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
  ':host { display: block; overflow-x: clip; background: var(--bg); color: #f5f5f7; font-family: "Pretendard", sans-serif; word-break: keep-all; }',
  'h1, h2, h3 { margin: 0; color: #f5f5f7; font-weight: 700; letter-spacing: -0.03em; line-height: 1.12; text-wrap: balance; }',
  'h1 { font-size: clamp(44px, 6.6vw, 104px); line-height: 1.06; }',
  'p { margin: 20px 0 0; font-size: clamp(18px, 1.7vw, 24px); line-height: 1.5; color: #a1a1a6; text-wrap: pretty; } p b { color: #f5f5f7; font-weight: 600; }',
  'img { display: block; width: 100%; height: 100%; object-fit: cover; }',
  '.more { display: inline-block; margin-top: 24px; color: #6fd6c2; font-size: 17px; text-decoration: none; cursor: pointer; } .more:hover { text-decoration: underline; text-underline-offset: 4px; }',
  '.cta { display: flex; justify-content: center; align-items: center; gap: 28px; flex-wrap: wrap; margin-top: 32px; } .cta .more { margin-top: 0; }',
  '.btn { display: inline-flex; align-items: center; height: 52px; padding: 0 28px; border-radius: 26px; border: 1px solid #424245; color: #f5f5f7; font-size: 17px; font-weight: 500; cursor: pointer; }',
  '.btn.primary { background: #6fd6c2; border-color: #6fd6c2; color: #04201b; } .btn:hover { filter: brightness(1.1); }',
  // 첫 화면: 글 아래로 로봇이 화면 끝까지. 위 · 아래 가장자리는 배경으로 녹는다
  '.hero { padding: 60px 20px 0; text-align: center; } .hero > *:not(.stage) { position: relative; z-index: 1; } .hero .lead { max-width: 640px; margin-inline: auto; }',
  '.stage { height: min(82vh, 56vw); margin: -24px -20px 0; -webkit-mask-image: linear-gradient(transparent, #000 26%, #000 62%, transparent); mask-image: linear-gradient(transparent, #000 26%, #000 62%, transparent); }',
  '.stage img { object-position: 40% 40%; }',
  '.ask { padding: 140px 20px 40px; text-align: center; } .ask h2 { font-size: clamp(40px, 6.4vw, 96px); }',
  // 장면: 사진이 주인공. 첫째는 전체 폭, 둘째는 오른쪽 끝으로, 셋째는 왼쪽 끝으로 흘러나간다
  '.scene { position: relative; } .scene h2 { font-size: clamp(34px, 4.4vw, 64px); }',
  '.s0 { padding-top: 120px; text-align: center; } .s0 .words { position: relative; z-index: 1; padding: 0 20px; }',
  '.s0 .pic { height: min(92vh, 58vw); margin-top: 16px; -webkit-mask-image: linear-gradient(transparent, #000 24%, #000 72%, transparent); mask-image: linear-gradient(transparent, #000 24%, #000 72%, transparent); }',
  // 뷰어의 검은 바탕을 페이지 바탕색으로 (밝은 쪽만 남긴다)
  '.s0 .pic, .s1 .pic, .stage.last { mix-blend-mode: lighten; }',
  '.s1, .s2 { display: grid; align-items: center; min-height: min(92vh, 860px); margin-top: 120px; }',
  '.s1 { grid-template-columns: minmax(0, 5fr) minmax(0, 7fr); } .s2 { grid-template-columns: minmax(0, 7fr) minmax(0, 5fr); }',
  '.s1 .words { padding-left: max(40px, calc((100vw - 1200px) / 2)); padding-right: 24px; } .s2 .words { padding-right: max(40px, calc((100vw - 1200px) / 2)); padding-left: 24px; }',
  '.s1 .pic, .s2 .pic { height: min(92vh, 860px); } .s2 .pic { order: -1; }',
  '.s1 .pic { -webkit-mask: linear-gradient(90deg, transparent, #000 34%), linear-gradient(transparent, #000 20%, #000 80%, transparent); -webkit-mask-composite: source-in; mask: linear-gradient(90deg, transparent, #000 34%), linear-gradient(transparent, #000 20%, #000 80%, transparent); mask-composite: intersect; }',
  '.s2 .pic { -webkit-mask: linear-gradient(270deg, transparent, #000 30%), linear-gradient(transparent, #000 20%, #000 80%, transparent); -webkit-mask-composite: source-in; mask: linear-gradient(270deg, transparent, #000 30%), linear-gradient(transparent, #000 20%, #000 80%, transparent); mask-composite: intersect; }',
  // 글자만: 쉬어 가는 곳
  '.quiet { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 56px; max-width: 1200px; margin: 160px auto 0; padding: 0 20px; } .quiet h2 { font-size: clamp(24px, 2.2vw, 32px); line-height: 1.25; } .quiet p { font-size: 18px; margin-top: 14px; } .quiet .more { font-size: 15px; margin-top: 16px; }',
  '.flow { max-width: 1200px; margin: 0 auto; padding: 220px 20px 0; } .flow > h2 { font-size: clamp(40px, 6.4vw, 96px); }',
  'ol { list-style: none; margin: 72px 0 0; padding: 0; }',
  'li { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 40px; align-items: baseline; padding: 36px 0; border-top: 1px solid #34383d; cursor: pointer; } li h3 { font-size: clamp(24px, 2.7vw, 38px); transition: color .2s; } li:hover h3 { color: #6fd6c2; } li p { margin: 0; font-size: clamp(17px, 1.4vw, 20px); }',
  '.stage.last { margin: 120px 0 0; }',
  '.end { position: relative; padding: 0 20px 180px; margin-top: -60px; text-align: center; } .end h2 { font-size: clamp(80px, 18vw, 220px); color: #6fd6c2; } .end p { max-width: 640px; margin-inline: auto; }',
  // 스크롤해 들어올 때 떠오른다 — 지원하지 않는 브라우저에서는 그냥 보인다
  '@supports (animation-timeline: view()) { .rv { animation: rise linear both; animation-timeline: view(); animation-range: entry 0% entry 60%; } }',
  '@keyframes rise { from { opacity: 0; transform: translateY(40px); } }',
  '@media (max-width: 820px) { .hero { padding-top: 56px; } .stage, .s0 .pic { height: 92vw; } .stage img { object-position: 38% 40%; } .ask { padding-top: 80px; } .s0 { padding-top: 64px; }',
  '  .s1, .s2 { display: block; min-height: 0; margin-top: 88px; text-align: center; } .s1 .words, .s2 .words { padding: 0 20px; } .s1 .pic, .s2 .pic { height: 96vw; margin-top: 8px; -webkit-mask: linear-gradient(transparent, #000 18%, #000 82%, transparent); mask: linear-gradient(transparent, #000 18%, #000 82%, transparent); }',
  '  .quiet { grid-template-columns: 1fr; margin-top: 96px; } .flow { padding-top: 130px; } ol { margin-top: 40px; } li { grid-template-columns: 1fr; gap: 10px; padding: 26px 0; } .end { padding-bottom: 110px; margin-top: 0; } }',
  '@media (prefers-reduced-motion: reduce) { .rv { animation: none; } }',
].join('\n');
