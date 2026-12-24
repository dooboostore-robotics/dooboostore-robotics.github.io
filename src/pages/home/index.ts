import { Router } from '@dooboostore/core-web';
import { attribute, elementDefine, innerHtml, matchedElement, onConnectedBefore, onConnectedBodyShadow, onInitialize, eventClickDelegate } from '@dooboostore/simple-web-component';
import { GlobalStyle } from '@/styles/GlobalStyle';
import { ALL_REPOS, HOME_META, SITE_URL, repoUrl } from '@/data/repos';
import { t } from '@/utils/lang';
import { copyFrom, withCopy } from '@/utils/copy';

// 메인: 하나씩만. 지도가 자라는 영상 → 직접 몰아 보기 (srf-sim-demo) → 장면 하나 (주행) → 설치 네 줄.
// 고민 문구 목록은 data/worries.ts (시작 · Ecosystem 페이지). 영상 · 사진은 뷰어에서 UI 없이 찍은 것 (assets/home/). 흐리게 녹이지 않는다: 단색 바탕에 통째로 놓거나 모서리를 딱 끊는다.
// 이 파일은 템플릿 리터럴 없이 문자열 연결로 쓴다. RUN 은 시작 페이지의 명령과 같게 둔다.
const REPOS = ALL_REPOS.filter(r => r.public).length;
const RUN = 'git clone --recursive https://github.com/dooboostore-robotics/srf-examples.git\ncd srf-examples/examples/recycling-ws\n./build.sh\n./run-simulator-vizweb.sh';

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

    @eventClickDelegate('[data-cp]')
    onCopy(@matchedElement el: HTMLElement) { copyFrom(w, el); }

    @onConnectedBodyShadow
    render() {
      // 움직임을 줄이라는 설정이면 저절로 재생하지 않고 첫 장만 보인다
      const still = !!w.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      return [
        '<style>', GlobalStyle, STYLE, '</style>',

        '<header class="hero">',
        '<video src="/assets/home/map.mp4" poster="/assets/home/map.jpg" muted loop playsinline' + (still ? ' controls' : ' autoplay') + ' aria-label="A TurtleBot drives around a room and the 3D map fills in"></video>',
        '<h1>' + t('Still wiring your robot together?', '로봇 하나 움직이려고 아직도 밤새세요?') + '</h1>',
        '<p>' + t('Maps, driving and arms, already built. Runs on your laptop, without ROS.', '지도, 주행, 팔까지 다 만들어 둔 로봇 소프트웨어. ROS 없이, 노트북에서 바로.') + '</p>',
        '<div class="cta"><span class="btn primary" data-path="/start">' + t('Run it today', '오늘 돌려 보기') + '</span><a class="btn" href="' + repoUrl('srf') + '" target="_blank" rel="noopener">GitHub</a></div>',
        '<small>' + t('Above: a map one TurtleBot draws in the simulator, sped up.', '위 영상: 시뮬레이터 속 TurtleBot 한 대가 그리는 지도, 빨리 감기.') + '</small>',
        '</header>',

        '<section class="light"><h2>' + t('Now you drive.', '이제 직접 몰아 보세요.') + '</h2><p>' + t('Nothing to install. Click the map and the robot finds its way.', '설치할 것도 없습니다. 지도를 누르면 로봇이 길을 찾아갑니다.') + '</p>',
        '<srf-sim-demo mode="simple" scene="room"></srf-sim-demo>',
        '<div class="cta"><span class="btn primary" data-path="/demo">' + t('Full demo', '전체 데모') + '</span></div></section>',

        '<section class="black"><div class="split"><img src="/assets/home/costmap.jpg" alt="A drone following an orange path between obstacles in a 3D costmap" loading="lazy">',
        '<div><h2>' + t('A box in the way? It goes around.', '길에 상자가 있어도 알아서 돌아갑니다.') + '</h2><p>' + t('Just point at the spot. On the floor or in the air.', '갈 곳만 찍으세요. 바닥에서도, 공중에서도.') + '</p><div class="cta"><span class="btn primary" data-path="/package/srf-nav">' + t('Learn more', '더 알아보기') + '</span></div></div></div>',
        '<dl><div><dt>' + t('ROS to install', '설치할 ROS') + '</dt><dd>' + t('None', '0개') + '</dd></div>',
        '<div><dt>' + t('Simulator speed, up to', '시뮬레이터 속도, 최대') + '</dt><dd>' + t('200×', '200배') + '</dd></div>',
        '<div><dt>' + t('Open repositories, take what you need', '필요한 것만 골라 쓰는 공개 저장소') + '</dt><dd>' + t(String(REPOS), REPOS + '개') + '</dd></div></dl></section>',

        '<footer class="light"><h2>' + t('Four lines.', '네 줄이면 됩니다.') + '</h2><p>' + t('The first build takes a few minutes.', '첫 빌드는 몇 분 걸립니다.') + '</p>',
        '<div class="run">' + withCopy('<pre>' + RUN + '</pre>', 'terminal', 'cp-dark') + '</div>',
        '<div class="cta"><span class="btn primary" data-path="/start">' + t('Get started', '시작하기') + '</span><span class="btn" data-path="/ecosystem">' + t('All libraries', '전체 라이브러리') + '</span></div>',
        '</footer>',
      ].join('');
    }
  }

  return tagName;
};

// 크기는 애플 제품 페이지를 재서 맞췄다 (제목 56-64px · 굵기 600, 구역마다 바탕색이 바뀐다)
const STYLE = [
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
].join('\n');
