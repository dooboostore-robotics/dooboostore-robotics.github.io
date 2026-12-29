import { basePage } from '@/pages/BasePage';
import { elementDefine, onConnectedAfter, onConnectedBodyShadow, queryShadow } from '@dooboostore/simple-web-component';
import { GlobalStyle } from '@/styles/GlobalStyle';
import { SceneStyle } from '@/styles/SceneStyle';
import { ALL_REPOS, HOME_META, repoUrl } from '@/data/repos';
import { FILMS } from '@/data/films';
import { t } from '@/utils/lang';
import { withCopy } from '@/utils/copy';
import { hl } from '@/utils/highlight';

// 메인: 지도가 자라는 영상 → 페이지마다 가장 센 장면 하나: 큰 장면 여섯 (드론 떼 · 시뮬레이터 · 트윈 · 학습 · 움직임 · 뷰어) → 타일 둘 → ROS 없이 → 설치 네 줄.
// 눌러서 들어간 페이지의 첫 화면과 같은 영상 · 그림을 쓰지 않는다 (scripts/smoke.mjs 가 본다). 네모로 붙여 놓은 느낌이 나지 않게, 바탕이 검은 영상은 그대로 띄우고, 아닌 것은 휴대폰에서는 화면 끝까지, PC 에서는 가운데에 두고 양옆이 바탕으로 사라지게 한다. 데모는 데모 페이지에만 있다.
// 이 파일은 템플릿 리터럴 없이 문자열 연결로 쓴다. RUN 은 시작 페이지의 명령과 같게 둔다.
const REPOS = ALL_REPOS.filter(r => r.public).length;
const RUN = 'git clone --recursive https://github.com/dooboostore-robotics/srf-examples.git\ncd srf-examples/examples/recycling-ws\n./build.sh\n./run-simulator-vizweb.sh';

type Pair = [string, string];
// 영상 · 제목 · 한 문장 · 버튼 · 갈 곳
const SCENES: Array<[string, Pair, Pair, Pair, string]> = [
  ['swarm-show', FILMS['swarm-show'].title, ['Give it words, a photo or a drawing. One person flies them all.', '글자든 사진이든 그림이든. 한 사람이 모두 날립니다.'], ['Drone swarm', '드론 떼 보기'], '/package/srf-drone-swarm'],
  ['robots', FILMS.robots.title, ['Humanoids, four-legged robots, arms and drones, all moving together. The robots come with it.', '사람형, 네발, 팔, 드론이 다 같이 움직입니다. 로봇은 모두 들어 있습니다.'], ['Simulator', '시뮬레이터 보기'], '/simulator'],
  ['twin-meter', FILMS['twin-meter'].title, ['Your real room and your real robot, measured and brought into the simulator. So that what works in there works out here.', '진짜 방과 진짜 로봇을 재서 시뮬레이터로 옮깁니다. 시뮬레이터에서 된 것이 실물에서도 되도록.'], ['Twin', '트윈 보기'], '/twin'],
  ['one', ['One hour of practice. It goes around.', '한 시간 연습하면, 돌아서 갑니다.'], ['Say what good looks like. A thousand robots practise at once on one laptop.', '무엇이 잘한 것인지만 정하세요. 로봇 천 대가 노트북 한 대에서 한꺼번에 연습합니다.'], ['Learning', '학습 보기'], '/learn'],
  ['motion-arm', FILMS['motion-arm'].title, ['Arm or wheels, just say where. If something is in the way, it goes around.', '팔이든 바퀴든 갈 곳만 정하세요. 막히면 돌아갑니다.'], ['Motion', '움직임 보기'], '/motion'],
  ['srf-point-cloud-reconstruction', FILMS['srf-point-cloud-reconstruction'].title, ['A real maze, walked once with a camera in the hand. Points, boxes or a surface: look at it your way.', '카메라를 들고 한 번 걸은 진짜 미로입니다. 점으로도, 상자로도, 면으로도 보세요.'], ['Viewer', '뷰어 보기'], '/viz'],
];
// 영상 · 제목 · 한 문장 · 버튼 · 갈 곳
const TILES: Array<[string, Pair, Pair, Pair, string]> = [
  ['data-studio-labeler', FILMS['data-studio-labeler'].title, ['Fix only what is wrong. Training data comes out.', '틀린 것만 고치면 학습 데이터가 나옵니다.'], ['Data', '데이터 보기'], '/data-studio'],
  ['iphone-srf', FILMS['iphone-srf'].title, ['A real iPhone, on one cable.', '진짜 아이폰을 선 하나로 이었습니다.'], ['All libraries', '전체 라이브러리'], '/ecosystem'],
];

const BACK: Record<string, string> = { 'data-studio-labeler': '#0b1016' }; // 타일 바탕 = 그림 맨 윗줄의 색

export default (w: Window) => {
  const tagName = 'app-home-page';
  if (w.customElements.get(tagName)) return tagName;

  @elementDefine(tagName, { window: w })
  class HomePage extends basePage(w) {
    get meta() { return HOME_META; }
    @queryShadow('.hero video') private film?: HTMLVideoElement;

    @onConnectedAfter
    ready() {  // 미리 구운 HTML 은 움직임을 줄이라는 설정을 모른다
      if (this.film && w.matchMedia?.('(prefers-reduced-motion: reduce)').matches) this.film.autoplay = false, this.film.controls = true, this.film.pause();
    }

    @onConnectedBodyShadow
    render() {
      // 움직임을 줄이라는 설정이면 저절로 재생하지 않고 첫 장만 보인다
      const still = !!w.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      return [
        '<style>', GlobalStyle, SceneStyle, STYLE, '</style>',

        '<header class="hero">',
        '<video src="/assets/home/map.mp4" poster="/assets/home/map.jpg" muted loop playsinline' + (still ? ' controls' : ' autoplay') + ' aria-label="A TurtleBot drives around a room and the 3D map fills in"></video>',
        '<h1>' + t('Still wiring your robot together?', '로봇 하나 움직이려고 아직도 밤새세요?') + '</h1>',
        '<p>' + t('Maps, driving and arms, already built. Runs on your laptop, without ROS.', '지도, 주행, 팔까지 다 만들어 둔 로봇 소프트웨어. ROS 없이, 노트북에서 바로.') + '</p>',
        '<div class="cta"><a class="btn primary" href="/start" data-path="/start">' + t('Run it today', '오늘 돌려 보기') + '</a><a class="btn" href="' + repoUrl('srf') + '" target="_blank" rel="noopener">GitHub</a></div>',
        '</header>',

        SCENES.map(([kind, title, line, go, path]) => '<section class="scene"><h2>' + t(title[0], title[1]) + '</h2><p>' + t(line[0], line[1]) + '</p><div class="cta"><a class="btn primary" href="' + path + '" data-path="' + path + '">' + t(go[0], go[1]) + '</a></div><srf-replay kind="' + kind + '"></srf-replay></section>').join(''),

        '<div class="tiles">' + TILES.map(([kind, title, line, go, path]) => '<section style="background:' + (BACK[kind] ?? '#000') + '"><h3>' + t(title[0], title[1]) + '</h3><p>' + t(line[0], line[1]) + '</p><div class="cta"><a class="btn" href="' + path + '" data-path="' + path + '">' + t(go[0], go[1]) + '</a></div>' + '<srf-replay kind="' + kind + '"></srf-replay>' + '</section>').join('') + '</div>',

        '<section class="light"><h2>' + t('Without ROS. And with it.', 'ROS 없이도, ROS와 함께도.') + '</h2><p>' + t('It runs on its own, and talks to the ROS 2 you already have.', '혼자서도 돌고, 쓰던 ROS 2와도 이야기합니다.') + '</p>',
        '<dl><div><dt>' + t('ROS to install', '설치할 ROS') + '</dt><dd>' + t('None', '0개') + '</dd></div>',
        '<div><dt>' + t('Simulator speed, up to', '시뮬레이터 속도, 최대') + '</dt><dd>' + t('200×', '200배') + '</dd></div>',
        '<div><dt>' + t('Open repositories, take what you need', '필요한 것만 골라 쓰는 공개 저장소') + '</dt><dd>' + t(String(REPOS), REPOS + '개') + '</dd></div></dl>',
        '<div class="cta end"><a class="btn primary" href="/srf-engine" data-path="/srf-engine">' + t('Engine', '엔진 보기') + '</a><a class="btn" href="/tools" data-path="/tools">' + t('ROS 2 bridge', 'ROS 2 브리지') + '</a></div></section>',

        '<footer class="black"><h2>' + t('Four lines.', '네 줄이면 됩니다.') + '</h2><p>' + t('The first build takes a few minutes.', '첫 빌드는 몇 분 걸립니다.') + '</p>',
        '<div class="run">' + withCopy('<pre>' + hl(RUN) + '</pre>', 'terminal', 'cp-dark') + '</div>',
        '<div class="cta"><a class="btn primary" href="/start" data-path="/start">' + t('Get started', '시작하기') + '</a><a class="btn" href="/ecosystem" data-path="/ecosystem">' + t('All libraries', '전체 라이브러리') + '</a></div>',
        '</footer>',
      ].join('');
    }
  }

  return tagName;
};

const STYLE = [
  ':host { --film-radius: 0; } .hero { padding: 12px 20px 40px; } .hero video { display: block; height: min(60vh, 70vw); max-width: 100%; margin: 0 auto 20px; }',
  '.scene { padding-top: 130px; } .scene > :not(srf-replay) { margin-left: 20px; margin-right: 20px; } .scene p, .tiles p { color: #a1a1a6; } .scene srf-replay { margin-top: 48px; } .scene srf-replay[kind=one] { margin-top: 24px; }',
  '.tiles { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 130px; padding: 14px; background: #f5f5f7; } .tiles section { display: flex; flex-direction: column; min-width: 0; overflow: hidden; border-radius: 28px; padding-top: 56px; } .tiles section > :not(srf-replay) { margin-left: 20px; margin-right: 20px; } .tiles h3 { margin: 0; font-size: clamp(26px, 2.8vw, 40px); font-weight: 600; letter-spacing: -.015em; line-height: 1.2; text-wrap: balance; } .tiles p { font-size: 19px; } .tiles srf-replay { margin-top: 36px; } .tiles srf-replay[kind=iphone-srf] { padding-bottom: 28px; }',
  '.end { margin-top: 72px; }',
  '@media (max-width: 820px) { .hero { padding-bottom: 24px; } .scene { padding-top: 88px; } .scene srf-replay { margin-top: 32px; } .scene srf-replay[kind=one] { margin-top: 64px; } .tiles { grid-template-columns: 1fr; margin-top: 88px; padding: 10px; gap: 10px; } .tiles section { padding-top: 40px; } .end { margin-top: 48px; } }',
].join('\n');
