import { attribute, elementDefine, eventClickDelegate, innerHtml, matchedElement, onConnectedBefore, onConnectedBodyShadow, onInitialize } from '@dooboostore/simple-web-component';
import { Router } from '@dooboostore/core-web';
import { GlobalStyle } from '@/styles/GlobalStyle';
import { PageStyle } from '@/styles/PageStyle';
import { VIZ_META, SITE_URL, repoUrl } from '@/data/repos';
import { t } from '@/utils/lang';
import { copyFrom, withCopy } from '@/utils/copy';
import { TUI_APPS, TUI_DIAG, TUI_MAIN } from '../tools/captures';

// srf-viz 소개 페이지: 웹 · Qt · 터미널 뷰어. 그림과 터미널 출력은 simulator 에 붙어서 실제로 받은 것 (assets/tools/, ../tools/captures.ts).
// 이 파일은 템플릿 리터럴 없이 문자열 연결로 쓴다.

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const li = (en: string, ko: string) => '<li>' + t(en, ko) + '</li>';
const cmd = (s: string) => withCopy('<pre class="cmd"><code>' + esc(s) + '</code></pre>', 'terminal');

type Shot = { id: string; label: [string, string]; img?: string | [string, string]; html?: string; alt: string };

const VIEWERS: Array<{ id: string; icon: string; name: [string, string]; shots: Shot[]; points: Array<[string, string]>; run: string; repo: string }> = [
  {
    id: 'web', icon: 'fa-globe', name: ['Web', '웹'],
    shots: [
      { id: 'web-3d', label: ['3D', '3D'], img: '/assets/tools/web-3d.jpg', alt: 'web viewer, 3D view: the arena as a colored point cloud with the robots and their names' },
      { id: 'web-2d', label: ['2D map', '2D 지도'], img: '/assets/tools/web-2d.jpg', alt: 'web viewer, 2D map: four simulated TurtleBots with their planned paths in an arena, goals G1 to G4 and the Fleet panel' },
      { id: 'web-targets', label: ['Targets', '대상 선택'], img: '/assets/tools/web-targets.jpg', alt: 'web viewer, the header target picker: tick the robots that receive commands and star the reference one' },
      { id: 'web-diag', label: ['Diagnostics', '진단'], img: '/assets/tools/web-diagnostics.jpg', alt: 'web viewer, diagnostics panel listing every node of the reference robot as OK' },
      { id: 'web-apps', label: ['Apps', '앱'], img: '/assets/tools/web-apps.jpg', alt: 'web viewer, Apps tab with a card per app, per-link round-trip time, rates, queue and drops, and target and reference buttons' },
    ],
    points: [
      ['Any browser, nothing to install — a small C++ gateway serves the page on <code>:8080</code> and relays topics, commands and RPCs over WebSocket.', '브라우저만 있으면 됩니다 — 작은 C++ 게이트웨이가 <code>:8080</code> 에서 페이지를 내주고 토픽·명령·RPC 를 WebSocket 으로 중계합니다.'],
      ['Every panel and every map layer is a plugin of the library that owns the data: map from srf-map, costmaps and goals from srf-nav, the robot model from srf-tf, the scan from the lidar driver.', '패널과 지도 레이어는 모두 그 데이터를 가진 라이브러리의 플러그인입니다: 지도는 srf-map, costmap·목표는 srf-nav, 로봇 모델은 srf-tf, 스캔은 라이다 드라이버.'],
      ['Click the map to send a goal or set the 2D pose; drive with W/A/S/D. The diagnostics panel shows every node with what it publishes, subscribes and serves.', '지도를 눌러 목표를 보내거나 2D Pose 를 잡고, W/A/S/D 로 몹니다. 진단 패널은 노드마다 무엇을 발행·구독·제공하는지 보여 줍니다.'],
      ['Several robots at once: the header picker chooses the targets and one ★ reference. Teleop, stop, SLAM and map load go to every target; goals and the initial pose go to the reference. Tabs can be closed and reopened from +.', '로봇 여러 대를 한꺼번에: 헤더의 선택기에서 대상과 ★ 기준 한 대를 고릅니다. 주행·정지·SLAM·지도 불러오기는 모든 대상에게, 목표와 2D Pose 는 기준 로봇에게 갑니다. 탭은 닫았다가 + 에서 다시 엽니다.'],
      ['The Apps tab shows a card per app, robots and viewers alike: when it was last heard, and round-trip time, rates, queue and drops per link with a one-minute trend. With <code>--peer-port 9100</code> other apps can reach the robot through the gateway.', 'Apps 탭은 로봇이든 뷰어든 앱마다 카드 하나: 마지막으로 들린 때, 연결마다 왕복 지연·속도·큐·버림과 1 분 추이. <code>--peer-port 9100</code> 을 주면 다른 앱이 게이트웨이를 거쳐 로봇에 닿습니다.'],
    ],
    run: './build/web/srf_viz_web --robot 127.0.0.1:9000 --port 8080   # → http://localhost:8080/',
    repo: 'srf-viz',
  },
  {
    id: 'qt', icon: 'fa-desktop', name: ['Qt desktop', 'Qt 데스크톱'],
    shots: [
      { id: 'qt', label: ['3D', '3D'], img: '/assets/tools/qt.jpg', alt: 'Qt viewer, 3D tab: the arena map with costmaps, the point cloud and the reference robot, SLAM / Map panel on the right' },
      { id: 'qt-map', label: ['Map', '지도'], img: '/assets/tools/qt-map.jpg', alt: 'Qt viewer, Map tab: the arena from above with its costmap, goal markers and the robot' },
    ],
    points: [
      ['A desktop viewer (Qt 6): TF, URDF meshes, maps and costmaps, scans, paths and logs in 3D or on the map.', '데스크톱 뷰어(Qt 6): TF, URDF 메시, 지도와 costmap, 스캔, 경로, 로그를 3D 나 지도 위에.'],
      ['Panels are plugins too — teleop and diagnostics here; slam, navigation and manipulator come from their libraries.', '패널도 플러그인 — teleop·진단은 여기, slam·navigation·manipulator 는 각 라이브러리에서 옵니다.'],
      ['The same target picker as the web viewer, and tabs you can close and reopen.', '웹 뷰어와 같은 대상 선택기, 닫았다 다시 여는 탭.'],
      ['W/A/S/D drives, F follows the robot, drag rotates, the wheel zooms.', 'W/A/S/D 로 몰고, F 로 로봇을 따라가고, 끌면 회전, 휠로 확대.'],
    ],
    run: './build/qt/srf_viz_app --server 127.0.0.1:9000',
    repo: 'srf-viz',
  },
  {
    id: 'tui', icon: 'fa-terminal', name: ['Terminal', '터미널'],
    shots: [
      { id: 'tui-main', label: ['Main', '메인'], html: TUI_MAIN, alt: 'terminal viewer, main screen: app and topic list, a 2D map drawn in braille characters, and the menu' },
      { id: 'tui-diag', label: ['Diagnostics', '진단'], html: TUI_DIAG, alt: 'terminal viewer, diagnostics screen with the status of every node' },
      { id: 'tui-apps', label: ['Apps', '앱'], html: TUI_APPS, alt: 'terminal viewer, Apps screen with each app\'s links and traffic' },
    ],
    points: [
      ['Works over SSH on the robot itself — no display, no browser.', '로봇에 SSH 로 들어가서도 됩니다 — 화면도 브라우저도 없이.'],
      ['One screen: apps and topics on the left, the 2D map drawn in the terminal in the middle, the menu and the target list on the right.', '한 화면에: 왼쪽에 앱과 토픽, 가운데에 터미널로 그린 2D 지도, 오른쪽에 메뉴와 대상 목록.'],
      ['Every feature is a plugin: map, teleop, topics, log, diagnostics and Apps; libraries add navigation, SLAM, TF, markers and devices.', '기능은 모두 플러그인: 지도, 주행, 토픽, 로그, 진단, Apps. 내비게이션·SLAM·TF·마커·장치 화면은 각 라이브러리가 더합니다.'],
      ['Built with FTXUI; one letter opens a screen (g map, h diagnostics, a Apps), ? shows the keys, q quits.', 'FTXUI 로 그립니다. 글자 하나로 화면을 엽니다 (g 지도, h 진단, a Apps). ? 는 도움말, q 는 종료.'],
    ],
    run: './build/tui/srf_viz_tui --robot 127.0.0.1:9000',
    repo: 'srf-viz',
  },
];

export default (w: Window) => {
  const tagName = 'app-viz-page';
  if (w.customElements.get(tagName)) return tagName;

  @elementDefine(tagName, { window: w })
  class VizPage extends w.HTMLElement {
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
      return { title: VIZ_META.title, description: VIZ_META.description, url: SITE_URL + VIZ_META.path };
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

    @eventClickDelegate('[data-path]')
    onNavigate(@matchedElement el: HTMLElement) {
      if (el.dataset.path) this.router?.go(el.dataset.path);
    }

    @eventClickDelegate('[data-cp]')
    onCopyCode(@matchedElement el: HTMLElement) {
      copyFrom(w, el);
    }

    @onConnectedBodyShadow
    render() {
      const viewerTabs = VIEWERS.map((v, i) => '<button class="tab' + (i === 0 ? ' on' : '') + '" data-group="viewer" data-pick="' + v.id + '"><i class="fa-solid ' + v.icon + '"></i>' + t(v.name[0], v.name[1]) + '</button>').join('');
      const viewerPanes = VIEWERS.map((v, i) => {
        const g = 'shot-' + v.id;
        const chips = v.shots.length > 1 ? '<div class="chips">' + v.shots.map((s, k) => '<button class="chip' + (k === 0 ? ' on' : '') + '" data-group="' + g + '" data-pick="' + s.id + '">' + t(s.label[0], s.label[1]) + '</button>').join('') + '</div>' : '';
        const shots = v.shots.map((s, k) => '<div class="shot' + (k === 0 ? ' on' : '') + '" data-group="' + g + '" data-show="' + s.id + '">' +
          (s.img ? '<img src="' + s.img + '" alt="' + esc(s.alt) + '" loading="lazy">' : '<pre class="tui" aria-label="' + esc(s.alt) + '">' + s.html + '</pre>') + '</div>').join('');
        return '<div class="vpane' + (i === 0 ? ' on' : '') + '" data-group="viewer" data-show="' + v.id + '">' +
          '<div class="vgrid"><div class="frame">' + chips + shots + '</div>' +
          '<div><ul>' + v.points.map(([en, ko]) => li(en, ko)).join('') + '</ul>' + cmd(v.run) + '</div></div></div>';
      }).join('');
      return [
        '<style>', GlobalStyle, STYLE, PageStyle, '</style>',
        '<srf-replay kind="scan"></srf-replay><div class="wrap">',
        '<h1>' + t('Walk for two minutes. See the whole room.', '2분 걸었더니, 방이 통째로.') + '</h1>',
        '<p class="lead">' + t('Drawing floor plans by hand? Just carry a camera and walk. The 3D map fills in as you go.', '도면 그리느라 고생하셨죠. 카메라를 들고 걷기만 하세요. 3D 지도가 따라 채워집니다.') + '</p>',
        '<p class="note">' + t('A real room, not a simulator: 128 s and 45 m on foot with a RealSense camera and a phone strapped to it, 23 December 2026. Played 14× faster. The surface was built from the recording afterwards, and gaps the camera missed (60% of the triangles) were filled from their surroundings.', '시뮬레이터가 아니라 진짜 방입니다. 휴대폰을 묶은 RealSense 카메라를 들고 128초 동안 45m를 걸었습니다(2026년 12월 23일). 14배속. 면은 녹화를 나중에 돌려 만들었고, 카메라가 못 본 틈(삼각형의 60%)은 주변을 보고 메웠습니다.') + '</p>',
        '<section id="viewers"><h2>' + t('Three viewers, one robot or many.', '뷰어 셋, 로봇은 몇 대든.') + '</h2><div class="tabs">' + viewerTabs + '</div>' + viewerPanes + '</section>',
        '<div class="cta"><a class="btn primary" href="' + repoUrl('srf-viz') + '" target="_blank" rel="noopener"><i class="fa-brands fa-github"></i>srf-viz</a>' +
        '<span class="btn" data-path="/package/srf-viz"><i class="fa-solid fa-book-open"></i>README</span>' +
        '<span class="btn" data-path="/demo"><i class="fa-solid fa-gamepad"></i>' + t('3D maps, SLAM and several robots', '3D 지도 · SLAM · 여러 대 조종') + '</span>' +
        '<span class="btn" data-path="/simulator"><i class="fa-solid fa-cube"></i>' + t('The simulator', '시뮬레이터') + '</span></div>',
        '</div>',
      ].join('');
    }
  }
  return tagName;
};

const STYLE = [
  ':host { display: block; background: var(--bg); color: var(--text); font-family: "Pretendard", sans-serif; word-break: keep-all; }',
  'b { color: var(--text-strong); }',
  'code { background: var(--accent-soft); color: var(--accent-text); padding: 1px 5px; border-radius: 4px; font-size: 0.9em; font-family: "JetBrains Mono", monospace; word-break: break-word; }',
  '.wrap { max-width: 1200px; margin: 0 auto; padding: 24px 40px 100px; } .note { max-width: 760px; margin: -20px auto 0; font-size: 12px; line-height: 1.6; color: var(--muted); text-align: center; text-wrap: balance; } #viewers h2 { text-align: center; }',
  '.kicker { font-size: 14px; font-weight: 600; color: var(--accent-text); margin-bottom: 8px; }',
  'h1 { font-size: clamp(34px, 4.45vw, 64px); font-weight: 600; letter-spacing: -0.03em; color: var(--text-strong); margin: 0 0 18px; line-height: 1.05; }',
  'h2 { font-size: 36px; font-weight: 700; letter-spacing: -0.02em; color: var(--text-strong); margin: 0 0 16px; line-height: 1.15; }',
  'h3 { font-size: 17px; font-weight: 700; color: var(--text-strong); margin: 0 0 6px; display: flex; align-items: center; gap: 8px; }',
  'h3 i { color: var(--accent-text); }',
  'h3 small { margin-left: auto; font-size: 12px; font-weight: 600; color: var(--muted); }',
  '.lead { font-size: 18px; line-height: 1.7; max-width: 880px; margin: 0; }',
  '.sub { font-size: 16px; line-height: 1.7; max-width: 880px; margin: 0 0 20px; }',
  '.sub.small { font-size: 14px; margin-top: 16px; }',
  'section { padding-top: 80px; }',
  '.jump { display: flex; gap: 10px; flex-wrap: wrap; margin: 28px 0 36px; }',
  '.chips { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }',
  '.chip { display: inline-flex; align-items: center; gap: 8px; padding: 7px 14px; border-radius: 8px; border: 1px solid var(--line); background: var(--surface); color: var(--text); font-weight: 700; font-size: 13px; font-family: inherit; cursor: pointer; }',
  '.chip.big { padding: 11px 18px; font-size: 14px; box-shadow: var(--shadow); }',
  '.chip i { color: var(--accent-text); }',
  '.chip.mono { font-family: "JetBrains Mono", monospace; font-size: 12px; font-weight: 500; padding: 4px 9px; cursor: default; }',
  '.chip.on { background: var(--accent-soft); border-color: var(--accent); color: var(--accent-text); }',
  '.shot { display: none; } .shot.on { display: block; }',
  '.shot img { width: 100%; height: auto; display: block; border-radius: 12px; }',
  '.stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-top: 18px; }',
  '.stat { background: var(--surface); border: 1px solid var(--line); border-radius: 14px; padding: 16px 18px; display: flex; flex-direction: column; gap: 4px; }',
  '.stat b { font-size: 26px; letter-spacing: -0.02em; }',
  '.stat span { font-size: 13px; color: var(--muted); }',
  '.cols { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; align-items: start; }',
  '.cols > * { min-width: 0; }',
  'ul { margin: 0 0 16px; padding-left: 20px; display: flex; flex-direction: column; gap: 10px; font-size: 15px; line-height: 1.65; }',
  'ul.gap { margin-top: 18px; }',
  '.rows { display: flex; flex-direction: column; border: 1px solid var(--line); border-radius: 14px; overflow: hidden; background: var(--surface); }',
  '.row { display: grid; grid-template-columns: 300px 1fr; gap: 20px; padding: 14px 18px; border-top: 1px solid var(--line); align-items: baseline; }',
  '.row:first-child { border-top: 0; }',
  '.row p { margin: 0; font-size: 14.5px; line-height: 1.65; }',
  '.urdf { margin-top: 10px !important; padding-top: 10px; border-top: 1px dashed var(--line); font-size: 13px; color: var(--muted); display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; } .urdf i { color: var(--accent-text); font-size: 15px; width: 18px; text-align: center; } .urdf b { color: var(--accent-text); letter-spacing: .04em; margin-right: 2px; } .mono { font-family: "JetBrains Mono", monospace; font-size: 12px; }',
  '.objgrid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 28px; }',
  '.wgrid .wcard:first-child { grid-column: 1 / -1; }',
  '.rcards, .wgrid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; }',
  '.rcard, .wcard, .ocard { background: var(--surface); border: 1px solid var(--line); border-radius: 14px; overflow: hidden; }',
  '.rcard img, .wcard img, .ocard img { width: 100%; display: block; background: #eef1ef; }',
  '.rcard .rb, .wcard { padding: 0; } .rcard .rb { padding: 12px 16px 14px; } .wcard code, .wcard p { margin: 10px 16px 0; display: block; } .wcard p { margin-bottom: 14px; font-size: 14px; color: var(--muted); } .wcard code { width: fit-content; }',
  '.rcard .rb p { margin: 8px 0 0; font-size: 14px; }',
  '.ogrid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; margin-bottom: 8px; }',
  '.ocard code { display: block; margin: 8px 12px 10px; font-size: 12px; width: fit-content; }',
  '.obj { background: var(--surface); border: 1px solid var(--line); border-radius: 14px; padding: 16px 18px; }',
  '.obj p { margin: 0 0 10px; font-size: 13.5px; color: var(--muted); }',
  '.obj .chips { margin: 0; gap: 6px; }',
  '.obj:last-child:nth-child(odd) { grid-column: 1 / -1; }',
  '.sh { margin: 26px 0 10px; }',
  'pre { margin: 0; overflow-x: auto; font-family: "JetBrains Mono", monospace; }',
  '.cmd { background: var(--code-bg); padding: 12px 14px; font-size: 12.5px; line-height: 1.6; color: var(--code-text); }',
  '.cmd code, .cmd code.hljs { background: none; padding: 0; color: inherit; font-size: inherit; }',
  '.links { display: flex; gap: 16px; flex-wrap: wrap; margin-top: 8px; font-weight: 600; font-size: 14px; }',
  '.links > span { color: var(--accent-text); cursor: pointer; display: inline-flex; align-items: center; gap: 8px; }',
  '.cta { display: flex; flex-wrap: wrap; gap: 10px; margin-top: 44px; }',
  '.btn { padding: 12px 18px; border-radius: 8px; font-weight: 600; font-size: 14px; cursor: pointer; border: 1px solid var(--line); background: var(--surface); color: var(--text-strong); display: inline-flex; align-items: center; gap: 8px; text-decoration: none; }',
  '.btn.primary { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); }',
  '@media (max-width: 960px) { .rcards, .wgrid, .ogrid { grid-template-columns: 1fr; } .cols, .objgrid { grid-template-columns: 1fr; } .stats { grid-template-columns: repeat(2, 1fr); } .row { grid-template-columns: 1fr; gap: 6px; } }',
  '@media (max-width: 768px) { .wrap { padding: 48px 20px 70px; } h1 { font-size: 36px; } h2 { font-size: 28px; } section { padding-top: 56px; } }',
  '.chips { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }',
  '.chip { display: inline-flex; align-items: center; gap: 8px; padding: 7px 14px; border-radius: 8px; border: 1px solid var(--line); background: var(--surface); color: var(--text); font-weight: 700; font-size: 13px; font-family: inherit; cursor: pointer; }',
  '.chip.on { background: var(--accent-soft); border-color: var(--accent); color: var(--accent-text); }',
  '.tabs { display: flex; gap: 8px; flex-wrap: wrap; margin: 28px 0 16px; }',
  '.tab { display: inline-flex; align-items: center; gap: 8px; padding: 10px 18px; border-radius: 8px; border: 1px solid var(--line); background: var(--surface); color: var(--text); font-weight: 600; font-size: 14px; font-family: inherit; cursor: pointer; }',
  '.tab i { color: var(--accent-text); } .tab.on { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); } .tab.on i { color: var(--accent-ink); }',
  '.vpane, .shot { display: none; } .vpane.on, .shot.on { display: block; }',
  '.vgrid { display: grid; gap: 32px; } .vgrid > * { min-width: 0; } .vgrid ul { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 40px; }',
  '.frame img { width: 100%; height: auto; display: block; border-radius: 12px; }',
  '.tui i { font-style: normal; display: inline-block; width: 1ch; overflow: hidden; vertical-align: top; } .tui i.w { width: 2ch; }',
  '.tui { background: #0d1117; color: #c9d1d9; border-radius: 12px; padding: 12px; font-size: 9px; line-height: 1.3; overflow-x: auto; }',
  '@media (max-width: 1000px) { .vgrid ul { grid-template-columns: 1fr; } .tui { font-size: 7px; } }',
].join('\n');
