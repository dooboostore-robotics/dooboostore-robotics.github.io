import { attribute, elementDefine, eventClickDelegate, innerHtml, matchedElement, onConnectedBefore, onConnectedBodyShadow, onInitialize } from '@dooboostore/simple-web-component';
import { Router } from '@dooboostore/core-web';
import { GlobalStyle } from '@/styles/GlobalStyle';
import { DEMO_META, SITE_URL } from '@/data/repos';
import { t } from '@/utils/lang';
import { copyFrom } from '@/utils/copy';
import { SHOWCASE_STYLE, showcaseHtml } from './showcase';

// 데모: srf-sim-demo (components/SimDemo.ts) 의 자세한 판. 이 파일은 템플릿 리터럴 없이 문자열 연결로 쓴다.
const li = (en: string, ko: string) => '<li><i class="fa-solid fa-check"></i>' + t(en, ko) + '</li>';

export default (w: Window) => {
  const tagName = 'app-demo-page';
  if (w.customElements.get(tagName)) return tagName;

  @elementDefine(tagName, { window: w })
  class DemoPage extends w.HTMLElement {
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
      return { title: DEMO_META.title, description: DEMO_META.description, url: SITE_URL + DEMO_META.path };
    }

    @eventClickDelegate('[data-path]')
    onNavigate(@matchedElement el: HTMLElement) {
      if (el.dataset.path) this.router?.go(el.dataset.path);
    }

    private all(sel: string) { return Array.from(this.shadowRoot?.querySelectorAll<HTMLElement>(sel) ?? []); }

    // 같은 그룹(data-group) 안에서 하나만 켜기: 버튼 data-pick → 대상 data-show
    @eventClickDelegate('[data-pick]')
    onPick(@matchedElement el: HTMLElement) {
      const group = el.dataset.group ?? '';
      const id = el.dataset.pick ?? '';
      this.all('[data-group="' + group + '"][data-pick]').forEach(b => b.classList.toggle('on', b === el));
      this.all('[data-group="' + group + '"][data-show]').forEach(x => x.classList.toggle('on', x.dataset.show === id));
    }

    @eventClickDelegate('[data-cp]')
    onCopyCode(@matchedElement el: HTMLElement) {
      copyFrom(w, el);
    }

    @onConnectedBodyShadow
    render() {
      return [
        '<style>', GlobalStyle, STYLE, SHOWCASE_STYLE, '</style>',
        '<div class="wrap">',
        '<div class="kicker">' + t('Demo', '데모') + '</div>',
        '<h1>' + t('Drive a robot in your browser. Or fly a drone.', '브라우저에서 로봇을 몰아 보세요. 드론도 날려 보세요.') + '</h1>',
        '<p class="lead">' + t('Left is the simulator: the world as it really is, with textures. Right is the viewer: only what the robot has measured, with its lidar and a depth camera, as a 2D map and a coloured 3D point map. Drive into the dark and watch the map fill in, or click a spot and let it plan a path there. The drone has no lidar, only the camera: it builds both maps from depth points.', '왼쪽은 시뮬레이터, 텍스처가 입혀진 진짜 세상입니다. 오른쪽은 뷰어, 로봇이 라이다와 깊이 카메라로 잰 것만 2D 지도와 색 있는 3D 점 지도로 보입니다. 어두운 곳으로 몰면 지도가 채워지고, 지도를 누르면 경로를 짜서 그곳으로 갑니다. 드론은 라이다 없이 카메라만으로 두 지도를 만듭니다.') + '</p>',
        '<srf-sim-demo mode="full" scene="room"></srf-sim-demo>',
        '<div class="two">',
        '<div><h2 class="st">' + t('What you are looking at', '보고 있는 것') + '</h2><ul>',
        li('<b>Laser scan</b> (red dots, TurtleBot): 360 rays, 10 times a second, up to 3.5 m', '<b>라이다</b>(빨간 점, TurtleBot): 광선 360개, 초당 10번, 3.5 m 까지'),
        li('<b>Map surface</b> (3D tab): the depth camera\'s points, coloured by what it saw, one per 5 cm (10 cm in town) voxel', '<b>Map surface</b>(3D 탭): 깊이 카메라 점을 본 색 그대로, 5 cm(마을은 10 cm) 칸에 하나씩'),
        li('<b>Map</b> (2D tab): rays clear the cells they cross and mark what they hit; the drone sees walls from points between 0.2 and 3 m high', '<b>지도</b>(2D 탭): 광선이 지나간 칸은 비우고 닿은 곳은 칠합니다. 드론은 높이 0.2~3 m 의 점에서 벽을 봅니다'),
        li('<b>Plan</b> (red line): A* on the map, walls grown by the robot radius (Costmap)', '<b>경로</b>(빨간 선): 지도 위 A*, 벽을 로봇 반지름만큼 키워서(Costmap)'),
        li('<b>Explore by itself</b>: it keeps going to the edge between known and unknown. The drone flies at its altitude: R / F or the ▲ ▼ buttons change it, and a house roof blocks the plan only when the drone is lower than the roof', '<b>스스로 탐색</b>: 아는 곳과 모르는 곳의 경계로 계속 갑니다. 드론은 고도를 유지하며 날고, R / F 나 ▲ ▼ 버튼으로 바꿉니다. 지붕은 드론이 지붕보다 낮을 때만 경로를 막습니다'),
        '</ul></div>',
        '<div><h2 class="st">' + t('Not the real thing', '진짜는 아닙니다') + '</h2>',
        '<p class="note">' + t('This page imitates srf in a few hundred lines of JavaScript, so it runs without installing anything. The real robot does the same with srf-cartographer, srf-nav and the web viewer, against the MuJoCo simulator or a TurtleBot3.', '이 페이지는 몇백 줄의 JavaScript 로 srf 를 흉내 내서, 아무것도 설치하지 않고 돌아갑니다. 진짜 로봇은 같은 일을 srf-cartographer, srf-nav, 웹 뷰어로 하고, MuJoCo 시뮬레이터나 TurtleBot3 위에서 돕니다.') + '</p>',
        '<div class="next"><span class="btn primary" data-path="/start"><i class="fa-solid fa-rocket"></i>' + t('Run the real one', '진짜로 돌려 보기') + '</span><span class="btn" data-path="/viz"><i class="fa-solid fa-display"></i>' + t('Viewers', '뷰어') + '</span></div>',
        '</div></div>',
        '<div class="sc">' + showcaseHtml() + '</div>',
        '</div>',
      ].join('');
    }
  }
  return tagName;
};

const STYLE = [
  ':host { display: block; background: var(--bg); color: var(--text); font-family: "Pretendard", sans-serif; word-break: keep-all; }',
  'b { color: var(--text-strong); }',
  '.wrap { max-width: 1560px; margin: 0 auto; padding: 72px 40px 100px; }',
  '.kicker { font-size: 14px; font-weight: 600; color: var(--accent-text); margin-bottom: 8px; }',
  'h1 { font-size: clamp(34px, 4.45vw, 64px); font-weight: 600; letter-spacing: -0.03em; color: var(--text-strong); margin: 0 0 16px; line-height: 1.1; }',
  '.lead { font-size: 17px; line-height: 1.7; max-width: 860px; margin: 0 0 28px; }',
  '.two { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-top: 44px; max-width: 1200px; }',
  '.st { font-size: 20px; font-weight: 700; color: var(--text-strong); margin: 0 0 12px; }',
  'ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }',
  'li { display: flex; gap: 10px; align-items: baseline; font-size: 15px; line-height: 1.6; }',
  'li i { color: var(--accent-text); }',
  '.note { font-size: 15px; line-height: 1.7; margin: 0 0 16px; }',
  '.next { display: flex; flex-wrap: wrap; gap: 10px; }',
  '.btn { padding: 12px 18px; border-radius: 8px; font-weight: 600; font-size: 14px; cursor: pointer; border: 1px solid var(--line); background: var(--surface); color: var(--text-strong); display: inline-flex; align-items: center; gap: 8px; box-shadow: var(--shadow); }',
  '.btn.primary { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); }',
  '@media (max-width: 860px) { .two { grid-template-columns: 1fr; gap: 28px; } }',
  '@media (max-width: 768px) { .wrap { padding: 48px 20px 70px; } h1 { font-size: 32px; letter-spacing: -0.02em; } }',
].join('\n');
