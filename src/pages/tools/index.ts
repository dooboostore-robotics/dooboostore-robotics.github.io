import { attribute, elementDefine, eventClickDelegate, innerHtml, matchedElement, onConnectedBefore, onConnectedBodyShadow, onInitialize } from '@dooboostore/simple-web-component';
import { Router } from '@dooboostore/core-web';
import { GlobalStyle } from '@/styles/GlobalStyle';
import { TOOLS_META, SITE_URL, repoUrl } from '@/data/repos';
import { t } from '@/utils/lang';
import { COPY_BTN, copyFrom, withCopy } from '@/utils/copy';
import { OUT_BAG_INFO, OUT_DISCOVER, OUT_ECHO, OUT_GRAPH, OUT_HZ, OUT_LIST, TUI_DIAG, TUI_TOPICS } from './captures';

// 도구 소개: 시뮬레이터 · 뷰어(web/Qt/터미널) · srf 명령 · 녹화(srf::bag).
// 그림과 터미널 출력은 recycling-ws 시뮬레이터에 붙어서 실제로 받은 것 (assets/tools/, ./captures.ts).
// 이 파일은 템플릿 리터럴 없이 문자열 연결로 쓴다.

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const li = (en: string, ko: string) => '<li>' + t(en, ko) + '</li>';
const cmd = (s: string) => withCopy('<pre class="cmd"><code>' + esc(s) + '</code></pre>', 'terminal');

type Shot = { id: string; label: [string, string]; img?: string | [string, string]; html?: string; alt: string };

const NAV3D: Shot[] = [
  { id: 'm3-fly', label: ['Drone flying: world + viewer', '드론 비행: 실제 + 뷰어'], img: '/assets/tools/nav3d-fly-roof.jpg', alt: 'left: the simulator, a drone flying over a house roof; right: the web viewer 3D tab with the map the drone built and its path at 2.1 m' },
  { id: 'm3-fly2', label: ['Drone over the street', '거리 위의 드론'], img: '/assets/tools/nav3d-fly-street.jpg', alt: 'left: the simulator, the drone over the street next to the house; right: the web viewer 3D tab following it, path in red' },
  { id: 'm3-nav', label: ['Drone: 3D costmap + path', '드론: 3D costmap + 경로'], img: '/assets/tools/nav3d-costmap.jpg', alt: 'web viewer 3D tab: the drone and its planned path over the voxel costmap; obstacles are an opaque magenta shell, inflation a haze that fades with cost' },
  { id: 'm3-plan', label: ['Drone: path around a house', '드론: 집을 돌아가는 경로'], img: '/assets/tools/nav3d-plan.jpg', alt: 'web viewer 2D tab: the drone\'s global costmap with inflation and the planned path around a house to the clicked goal' },
];
const PCSLAM: Shot[] = [
  { id: 'pc-room', label: ['Real room / 3D map', '실제 방 / 3D 지도'], img: '/assets/tools/slam-camera-room.jpg', alt: 'top: the simulator room with a striped mat, a target, a divider wall and a checkered floor; bottom: the colored 3D map of the same room that a TurtleBot without a lidar built from its depth camera alone' },
  { id: 'pc-drive', label: ['Driving on it', '그 지도로 주행'], img: '/assets/tools/slam-camera-drive.jpg', alt: 'web viewer 2D tab: the 2D map built from the depth camera alone, with the planned path the robot follows to the goal' },
];
const MULTI: Shot[] = [
  { id: 'mc-2d', label: ['2D map, one floor map', '2D 맵 · 바닥 지도 하나'], img: '/assets/tools/multi-map2d.jpg', alt: 'the 2D map tab with three robots on the room map they share: the robot table at the bottom left with an all-on check and a column of checks per overlay, the floor map picker at the bottom right set to the map tb1 and tb2 share, drone1 marked as on a different map, and the Teleop panel on the right' },
  { id: 'mc-3d', label: ['3D map', '3D 맵'], img: '/assets/tools/multi-map3d.jpg', alt: 'the 3D map tab: the room as a colored point cloud with a TurtleBot, a second TurtleBot and a drone, each with its name; the robot table and the floor map picker at the bottom' },
  { id: 'mc-copy', label: ['Copy a map between robots', '로봇 사이 지도 복사'], img: '/assets/tools/multi-copy.jpg', alt: 'the dialog that copies a map from tb1 to tb2: source robot, the map with its origin and id, the name to save it under, and the buttons Copy and use, Copy only and Cancel' },
  { id: 'mc-robots', label: ['Robots tab', '로봇 목록'], img: '/assets/tools/multi-robots.jpg', alt: 'the Robots tab: three connected robots with id and latency, a rename button for each, find robots, and the buttons that open the 2D or 3D map for several robots' },
  { id: 'mc-apps', label: ['Two real robots', '실제 로봇 두 대'], img: '/assets/tools/multi-apps.jpg', alt: 'the Apps tab with the viewer and two real TurtleBots, each with its latency and traffic' },
];
const MAP3D: Shot[] = [
  { id: 'm3-tb', label: ['TurtleBot 3D', 'TurtleBot 3D'], img: '/assets/tools/map3d-turtlebot.jpg', alt: 'web viewer 3D tab: the colored 3D map (map_surface) a TurtleBot built from its lidar and depth camera, walls, a target mat and the robot' },
  { id: 'm3-tb2', label: ['Same run, 2D', '같은 주행, 2D'], img: '/assets/tools/map3d-turtlebot-2d.jpg', alt: 'web viewer 2D tab: the 2D map from the same run' },
  { id: 'm3-drone', label: ['Drone 3D', '드론 3D'], img: '/assets/tools/map3d-drone.jpg', alt: 'web viewer 3D tab: a house and the street built from a drone with a 3D lidar and a camera, flying at 2.4 m' },
  { id: 'm3-simdrone', label: ['Drone in the simulator', '시뮬레이터의 드론'], img: '/assets/tools/sim-drone.jpg', alt: 'simulator truth view: the drone over a small town, its camera color and depth images and the drone teleop buttons' },
  { id: 'm3-simarm', label: ['Arm robot', '팔 로봇'], img: '/assets/tools/sim-arm.jpg', alt: 'simulator truth view: the TurtleBot3 with an arm in a room, the gripper camera color and depth images and the joint sliders' },
];
const VIEWERS: Array<{ id: string; icon: string; name: [string, string]; shots: Shot[]; points: Array<[string, string]>; run: string; repo: string }> = [
  {
    id: 'web', icon: 'fa-globe', name: ['Web', '웹'],
    shots: [
      { id: 'web-2d', label: ['2D map', '2D 지도'], img: '/assets/tools/web-2d.jpg', alt: 'web viewer, 2D map with markers, zones and the robot' },
      { id: 'web-3d', label: ['3D', '3D'], img: '/assets/tools/web-3d.jpg', alt: 'web viewer, 3D view with map points and the robot mesh' },
      { id: 'web-diag', label: ['Diagnostics', '진단'], img: '/assets/tools/web-diagnostics.jpg', alt: 'web viewer, diagnostics panel listing every node' },
      { id: 'web-apps', label: ['Apps', '앱'], img: '/assets/tools/web-apps.jpg', alt: 'web viewer, Apps tab with a card per app, per-link round-trip time and rates, and the selected app\'s topics' },
    ],
    points: [
      ['Any browser, nothing to install — a small C++ gateway serves the page on <code>:8080</code> and relays topics, commands and RPCs over WebSocket.', '브라우저만 있으면 됩니다 — 작은 C++ 게이트웨이가 <code>:8080</code> 에서 페이지를 내주고 토픽·명령·RPC 를 WebSocket 으로 중계합니다.'],
      ['Every panel and every map layer is a plugin of the library that owns the data: map from srf-map, costmaps and goals from srf-nav, the robot model from srf-tf, the scan from the lidar driver.', '패널과 지도 레이어는 모두 그 데이터를 가진 라이브러리의 플러그인입니다: 지도는 srf-map, costmap·목표는 srf-nav, 로봇 모델은 srf-tf, 스캔은 라이다 드라이버.'],
      ['Click the map to send a goal or set the 2D pose; drive with W/A/S/D. The diagnostics panel shows every node with what it publishes, subscribes and serves.', '지도를 눌러 목표를 보내거나 2D Pose 를 잡고, W/A/S/D 로 몹니다. 진단 패널은 노드마다 무엇을 발행·구독·제공하는지 보여 줍니다.'],
      ['The Apps tab shows a card per connected app: when it was last heard, and round-trip time, rates, queue and drops per link with a one-minute trend. Click a card for its topics and services. With <code>--peer-port 9100</code> other apps can reach the robot through the gateway.', 'Apps 탭은 붙은 앱마다 카드 하나: 마지막으로 들린 때, 연결마다 왕복 지연·속도·큐·버림과 1 분 추이. 카드를 누르면 그 앱의 토픽·서비스가 나옵니다. <code>--peer-port 9100</code> 을 주면 다른 앱이 게이트웨이를 거쳐 로봇에 닿습니다.'],
    ],
    run: './build/web/srf_viz_web --robot 127.0.0.1:9000 --port 8080   # → http://localhost:8080/',
    repo: 'srf-viz',
  },
  {
    id: 'qt', icon: 'fa-desktop', name: ['Qt desktop', 'Qt 데스크톱'],
    shots: [{ id: 'qt', label: ['3D', '3D'], img: '/assets/tools/qt.jpg', alt: 'Qt viewer, 3D scene with the map, costmaps and the robot' }],
    points: [
      ['A desktop viewer (Qt 6): TF, URDF meshes, maps and costmaps, scans, paths and logs in 3D or on the map.', '데스크톱 뷰어(Qt 6): TF, URDF 메시, 지도와 costmap, 스캔, 경로, 로그를 3D 나 지도 위에.'],
      ['Panels are plugins too — teleop and diagnostics here; slam, navigation and manipulator come from their libraries.', '패널도 플러그인 — teleop·진단은 여기, slam·navigation·manipulator 는 각 라이브러리에서 옵니다.'],
      ['W/A/S/D drives, F follows the robot, drag rotates, the wheel zooms.', 'W/A/S/D 로 몰고, F 로 로봇을 따라가고, 끌면 회전, 휠로 확대.'],
    ],
    run: './build/qt/srf_viz_app --server 127.0.0.1:9000',
    repo: 'srf-viz',
  },
  {
    id: 'tui', icon: 'fa-terminal', name: ['Terminal', '터미널'],
    shots: [
      { id: 'tui-topics', label: ['Topics', '토픽'], html: TUI_TOPICS, alt: 'terminal viewer, topics tab' },
      { id: 'tui-diag', label: ['Diagnostics', '진단'], html: TUI_DIAG, alt: 'terminal viewer, diagnostics tab' },
    ],
    points: [
      ['Works over SSH on the robot itself — no display, no browser.', '로봇에 SSH 로 들어가서도 됩니다 — 화면도 브라우저도 없이.'],
      ['Tabs are plugins: topics (rate, size, content), teleop, log (rosout, filter by level) and diagnostics.', '탭은 플러그인: 토픽(빈도·크기·내용), 주행, 로그(rosout, 수준별 거르기), 진단.'],
      ['Built with FTXUI; keys 1–9 switch tabs, q quits.', 'FTXUI 로 그립니다. 1–9 로 탭 전환, q 로 종료.'],
    ],
    run: './build/tui/srf_viz_tui --robot 127.0.0.1:9000',
    repo: 'srf-viz',
  },
];

// srf 명령 — 버튼을 누르면 실제 출력이 터미널에 찍힌다
const CLI: Array<{ id: string; label: string; cmd: string; out: string; note: [string, string] }> = [
  { id: 'list', label: 'topic list', cmd: 'srf topic list --robot 127.0.0.1:9000', out: OUT_LIST, note: ['Every topic the robot has, with its ROS type name.', '로봇에 있는 모든 토픽과 ROS 타입 이름.'] },
  { id: 'hz', label: 'topic hz', cmd: 'srf topic hz scan --robot 127.0.0.1:9000', out: OUT_HZ, note: ['The receive rate, printed every second.', '받는 빈도를 1 초마다.'] },
  { id: 'echo', label: 'topic echo', cmd: 'srf topic echo odom --robot 127.0.0.1:9000', out: OUT_ECHO, note: ['Prints messages as they arrive. Echo rosout to watch the robot\'s log from a PC without SSH.', '오는 대로 출력합니다. rosout 을 echo 하면 SSH 없이 PC 에서 로봇 로그를 봅니다.'] },
  { id: 'discover', label: 'discover', cmd: 'srf discover --seconds 3', out: OUT_DISCOVER, note: ['srf apps on the same network (UDP announce). --robot auto attaches to the only one found.', '같은 네트워크의 srf 앱(UDP 알림). 하나뿐이면 --robot auto 로 붙습니다.'] },
  { id: 'graph', label: 'graph', cmd: 'srf graph --robot 127.0.0.1:9000', out: OUT_GRAPH, note: ['Every app reachable from one address: who connects to whom, round-trip time and rates per link, which app publishes each topic. Here the simulator and the web viewer watching it.', '주소 하나로 닿는 모든 앱: 누가 누구에 붙었는지, 연결마다 왕복 지연·속도, 토픽마다 내는 앱. 여기서는 시뮬레이터와 그것을 보는 웹 뷰어.'] },
  { id: 'bag', label: 'bag record + info', cmd: 'srf bag record scan odom tf -o run1.mcap --robot 127.0.0.1:9000\nsrf bag info run1.mcap', out: OUT_BAG_INFO, note: ['Six seconds of driving, recorded and summarized: count, rate, size and gaps per topic.', '6 초 주행을 녹화하고 요약: 토픽마다 개수·빈도·크기·끊김.'] },
];

const BAG: Array<{ id: string; icon: string; name: [string, string]; cmd: string; text: [string, string] }> = [
  { id: 'record', icon: 'fa-circle-dot', name: ['record', '녹화'], cmd: 'srf bag record -a -o run1.mcap --robot 192.168.0.10:9000', text: ['All topics (-a) or the ones you name, into a standard MCAP file.', '모든 토픽(-a) 또는 고른 토픽을 표준 MCAP 파일로.'] },
  { id: 'info', icon: 'fa-list', name: ['info', '요약'], cmd: 'srf bag info run1.mcap', text: ['Duration, message counts, rates, sizes and gaps per topic.', '길이, 토픽마다 메시지 수·빈도·크기·끊김.'] },
  { id: 'play', icon: 'fa-play', name: ['play', '재생'], cmd: 'srf bag play run1.mcap --robot 127.0.0.1:9000', text: ['Publishes the recording back to a robot or the simulator — replay a run to debug a node.', '녹화를 로봇이나 시뮬레이터에 다시 발행합니다 — 한 번의 주행을 되풀이해 노드를 고칩니다.'] },
  { id: 'export', icon: 'fa-file-export', name: ['export', '내보내기'], cmd: 'srf bag export run1.mcap --format csv -o out/', text: ['To jsonl, csv or foxglove JSON — for notebooks and spreadsheets.', 'jsonl, csv, foxglove JSON 으로 — 노트북·스프레드시트용.'] },
  { id: 'report', icon: 'fa-chart-line', name: ['report', '리포트'], cmd: 'srf bag report run1.mcap -o report.html', text: ['One HTML summary of the run to share.', '공유할 HTML 요약 하나.'] },
];

export default (w: Window) => {
  const tagName = 'app-tools-page';
  if (w.customElements.get(tagName)) return tagName;

  @elementDefine(tagName, { window: w })
  class ToolsPage extends w.HTMLElement {
    private router?: Router;
    private typing = 0;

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
      return { title: TOOLS_META.title, description: TOOLS_META.description, url: SITE_URL + TOOLS_META.path };
    }

    private all(sel: string): HTMLElement[] {
      return Array.from(this.shadowRoot?.querySelectorAll(sel) ?? []) as HTMLElement[];
    }
    private one(sel: string): HTMLElement | null {
      return (this.shadowRoot?.querySelector(sel) as HTMLElement) ?? null;
    }

    // 같은 그룹(data-group) 안에서 하나만 켜기: 버튼 data-pick → 대상 data-show
    @eventClickDelegate('[data-pick]')
    onPick(@matchedElement el: HTMLElement) {
      const group = el.dataset.group ?? '';
      const id = el.dataset.pick ?? '';
      this.all('[data-group="' + group + '"][data-pick]').forEach(b => b.classList.toggle('on', b === el));
      this.all('[data-group="' + group + '"][data-show]').forEach(x => x.classList.toggle('on', x.dataset.show === id));
      if (group === 'cli') this.typeOut(id);
    }

    @eventClickDelegate('[data-jump]')
    onJump(@matchedElement el: HTMLElement) {
      this.one('#' + el.dataset.jump)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    @eventClickDelegate('[data-path]')
    onNavigate(@matchedElement el: HTMLElement) {
      if (el.dataset.path) this.router?.go(el.dataset.path);
    }

    // 명령을 한 글자씩 치고, 출력을 붙인다
    private typeOut(id: string) {
      const c = CLI.find(x => x.id === id);
      const term = this.one('[data-term]');
      if (!c || !term) return;
      w.clearInterval(this.typing);
      const lines = c.cmd.split('\n');
      let li2 = 0, ch = 0, done = '';
      const render = (cur: string, out: string) => {
        term.innerHTML = done + '<span class="pr">$ </span>' + esc(cur) + '<span class="cur"></span>' + out;
      };
      this.typing = w.setInterval(() => {
        const line = lines[li2];
        ch++;
        if (ch <= line.length) { render(line.slice(0, ch), ''); return; }
        done += '<span class="pr">$ </span>' + esc(line) + '\n';
        li2++;
        ch = 0;
        if (li2 < lines.length) return;
        w.clearInterval(this.typing);
        const out = esc(c.out) + '\n';
        term.innerHTML = done + out + '<span class="pr">$ </span><span class="cur"></span>';
      }, 22) as unknown as number;
    }

    // 터미널은 출력 말고 지금 고른 명령만 복사
    @eventClickDelegate('[data-cp-term]')
    onCopyTerm(@matchedElement el: HTMLElement) {
      const id = this.one('[data-group="cli"][data-pick].on')?.dataset.pick;
      copyFrom(w, el, (CLI.find(c => c.id === id) ?? CLI[0]).cmd);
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
      const cliBtns = CLI.map((c, i) => '<button class="chip mono' + (i === 0 ? ' on' : '') + '" data-group="cli" data-pick="' + c.id + '">srf ' + c.label + '</button>').join('');
      const cliNotes = CLI.map((c, i) => '<p class="note' + (i === 0 ? ' on' : '') + '" data-group="cli" data-show="' + c.id + '">' + t(c.note[0], c.note[1]) + '</p>').join('');
      const first = CLI[0];
      const bagSteps = BAG.map((b, i) => (i ? '<i class="fa-solid fa-chevron-right sep"></i>' : '') + '<button class="step' + (i === 0 ? ' on' : '') + '" data-group="bag" data-pick="' + b.id + '"><i class="fa-solid ' + b.icon + '"></i>' + t(b.name[0], b.name[1]) + '</button>').join('');
      const bagPanes = BAG.map((b, i) => '<div class="bpane' + (i === 0 ? ' on' : '') + '" data-group="bag" data-show="' + b.id + '"><p>' + t(b.text[0], b.text[1]) + '</p>' + cmd(b.cmd) + '</div>').join('');

      return [
        '<style>', GlobalStyle, STYLE, '</style>',
        '<div class="wrap">',
        '<div class="kicker">' + t('Tools', '도구') + '</div>',
        '<h1>' + t('Run it. Watch it. Record it.', '돌리고, 보고, 기록하고.') + '</h1>',
        '<p class="lead" lang="en">Everything around a running robot: a <b>simulator</b> that runs the same robot code, <b>viewers</b> for the browser, the desktop and the terminal, and the <b>srf command</b> to inspect, call and record a robot from outside. All of it attaches over the network — robot code does not change. Plus <b>data-studio</b> to build training datasets, and a <b>bridge</b> when you need ROS 2.</p>',
        '<p class="lead" lang="ko">돌고 있는 로봇 주변의 모든 것: 같은 로봇 코드를 그대로 돌리는 <b>시뮬레이터</b>, 브라우저·데스크톱·터미널용 <b>뷰어</b>, 밖에서 로봇을 들여다보고 부르고 기록하는 <b>srf 명령</b>. 모두 네트워크로 붙어서 로봇 코드는 바뀌지 않습니다. 학습 데이터셋을 만드는 <b>data-studio</b>, ROS 2 가 필요하면 <b>브리지</b>도.</p>',
        '<div class="jump">' + [['sim', 'fa-cube', 'Simulator', '시뮬레이터'], ['viewers', 'fa-display', 'Viewers', '뷰어'], ['cli', 'fa-terminal', 'srf command', 'srf 명령'], ['bag', 'fa-record-vinyl', 'Recording', '녹화'], ['maps3d', 'fa-cubes-stacked', '3D maps', '3D 지도'], ['multi', 'fa-robot', 'Several robots', '여러 대 조종'], ['pcslam', 'fa-camera', 'Camera SLAM', '카메라 SLAM'], ['nav3d', 'fa-helicopter', '3D navigation', '3D 내비게이션'], ['data', 'fa-database', 'Datasets', '데이터셋'], ['bridge', 'fa-right-left', 'ROS 2 bridge', 'ROS 2 브리지']]
          .map(([id, ic, en, ko]) => '<button class="chip big" data-jump="' + id + '"><i class="fa-solid ' + ic + '"></i>' + t(en, ko) + '</button>').join('') + '</div>',

        '<section id="sim"><div class="kicker">srf-simulator</div>',
        '<h2>' + t('A robot without the robot.', '로봇 없이 로봇을.') + '</h2>',
        '<div class="vgrid"><div class="frame"><img src="/assets/tools/sim.jpg" alt="recycling-ws simulator: arena, bins, cans and bottles, the TurtleBot3 with its arm, the simulated RealSense images and arm sliders" loading="lazy"></div><div><ul>',
        li('Runs <b>the same robot stack</b> as the real robot — only the drivers are swapped for simulated ones.', '실제 로봇과 <b>같은 로봇 스택</b>을 돌립니다 — 드라이버만 시뮬레이션용으로 바뀝니다.'),
        li('MuJoCo physics, a lidar, an IMU and a simulated RealSense with color and depth images, the arm and the gripper.', 'MuJoCo 물리, 라이다, IMU, 컬러·깊이 영상을 내는 RealSense, 팔과 집게.'),
        li('Robots: the TurtleBot3, the TurtleBot3 with an arm and a gripper camera, and a drone with a camera or a 3D lidar.', '로봇: TurtleBot3, 팔과 그리퍼 카메라를 단 TurtleBot3, 카메라나 3D 라이다를 단 드론.'),
        li('Simulated time from 1× up to 100× — timers and actions follow the clock, so a long mission finishes in minutes. Same seed, same run.', '1× 에서 100× 까지 시뮬레이션 시간 — 타이머와 액션이 시계를 따라가서 긴 미션도 몇 분이면 끝납니다. 같은 시드면 같은 결과.'),
        li('The truth view shows what really happened; the viewers show what the robot believes. Put them side by side.', '진실 화면은 실제로 일어난 일을, 뷰어는 로봇이 믿는 것을 보여 줍니다. 나란히 놓고 비교합니다.'),
        '</ul>' + cmd('cd srf-examples/recycling-ws\n./run-simulator-vizweb.sh          # simulator + web viewer → http://localhost:8080/') +
        '<div class="links"><span data-path="/package/srf-simulator"><i class="fa-solid fa-book-open"></i>srf-simulator</span><span data-path="/package/srf-examples"><i class="fa-solid fa-robot"></i>srf-examples</span></div></div></div></section>',

        (() => {
          const gallery = (group: string, list: Shot[]) => '<div class="chips">' + list.map((s, k) => '<button class="chip' + (k === 0 ? ' on' : '') + '" data-group="' + group + '" data-pick="' + s.id + '">' + t(s.label[0], s.label[1]) + '</button>').join('') + '</div>' +
            list.map((s, k) => '<div class="shot' + (k === 0 ? ' on' : '') + '" data-group="' + group + '" data-show="' + s.id + '">' + (Array.isArray(s.img) ? '<img lang="en" src="' + s.img[0] + '" alt="' + esc(s.alt) + '" loading="lazy"><img lang="ko" src="' + s.img[1] + '" alt="' + esc(s.alt) + '" loading="lazy">' : '<img src="' + s.img + '" alt="' + esc(s.alt) + '" loading="lazy">') + '</div>').join('');
          return '<section id="maps3d"><div class="kicker">srf-cartographer · srf-map</div>' +
            '<h2>' + t('Maps in 3D, from a lidar, a camera or both.', '라이다로, 카메라로, 또는 둘로 만드는 3D 지도.') + '</h2>' +
            '<div class="vgrid"><div class="frame">' + gallery('map3d', MAP3D) + '</div><div><ul>' +
            li('<b>SLAM takes what the robot has.</b> srf-cartographer matches the lidar scan, the depth camera\'s <code>points</code>, or both. A robot without a lidar maps with its camera alone.', '<b>SLAM 은 로봇에 있는 것으로.</b> srf-cartographer 가 라이다 스캔, 깊이 카메라의 <code>points</code>, 또는 둘 다를 지도에 맞춥니다. 라이다가 없는 로봇은 카메라만으로 지도를 만듭니다.') +
            li('<b>The 3D map comes with the 2D one.</b> The same srf-cartographer that does SLAM stacks the points it receives into <code>map_surface</code>, with the robot\'s own body removed. Saving a map writes <code>surface.ply</code> next to <code>map.yaml</code>; loading brings both back.', '<b>3D 지도는 2D 지도와 함께.</b> SLAM 을 하는 srf-cartographer 가 받은 점을 직접 쌓아 <code>map_surface</code> 를 만듭니다. 로봇 자기 몸은 빼고요. 지도를 저장하면 <code>map.yaml</code> 옆에 <code>surface.ply</code> 가 생기고, 불러오면 둘 다 돌아옵니다.') +
            li('<b>Ground robots and drones.</b> The same nodes map a room from a TurtleBot and a town from a drone.', '<b>바닥 로봇도, 드론도.</b> 같은 노드가 TurtleBot 으로 방을, 드론으로 마을을 지도로 만듭니다.') +
            li('<b>Checked against the truth.</b> <code>sim.sh</code> drives each robot, saves and reloads the map and navigates on it. In the TurtleBot run here the map said 0.314 m and 72.5°; the simulator said 0.323 m and 72.1°.', '<b>정답과 맞춰 봅니다.</b> <code>sim.sh</code> 가 로봇마다 몰고, 지도를 저장했다 다시 불러오고, 그 위에서 주행합니다. 여기 TurtleBot 주행에서 지도는 0.314 m · 72.5°, 시뮬레이터 정답은 0.323 m · 72.1° 였습니다.') +
            '</ul>' + cmd('cd srf-examples/tests/points-map-surface\n./run-simulator-vizweb.sh              # TurtleBot\n./run-simulator-vizweb.sh --robot drone-lidar\nSIM_ROBOT=drone ./sim.sh               # auto check') +
            '<div class="links"><span data-path="/package/srf-cartographer"><i class="fa-solid fa-book-open"></i>srf-cartographer</span><span data-path="/package/srf-map"><i class="fa-solid fa-book-open"></i>srf-map</span></div></div></div></section>' +

            '<section id="pcslam"><div class="kicker">srf-cartographer · scan · points</div>' +
            '<h2>' + t('No lidar: one depth camera is enough.', '라이다 없이: 깊이 카메라 하나면 됩니다.') + '</h2>' +
            '<p class="sub">' + t('SLAM matches a 2D lidar <code>scan</code>, a <code>point cloud</code> from a depth camera or a 3D lidar, or both. The pictures are a TurtleBot with its lidar taken off: one RealSense built the maps and drove.', 'SLAM 은 2D 라이다의 <code>scan</code>, 깊이 카메라나 3D 라이다의 <code>point cloud</code>, 또는 둘 다에 맞춥니다. 그림은 라이다를 뗀 TurtleBot 입니다: RealSense 하나로 지도를 만들고 그 위를 달립니다.') + '</p>' +
            '<div class="vgrid"><div class="frame">' + gallery('pcslam', PCSLAM) + '</div><div><ul>' +
            li('<b>About the same as a lidar.</b> In a separate test the recycling robot mapped its room from each sensor, reloaded the map and reached 4 of 4 goals both ways. The point cloud kept the pose within 4.2 cm on average and ended 1.3 cm off; the lidar 3.4 cm and 0.9 cm.', '<b>라이다와 거의 같습니다.</b> 따로 한 시험에서 재활용 로봇이 센서마다 방을 지도로 만들고, 다시 불러와 둘 다 목표 4/4 도착. point cloud 는 자세 오차 평균 4.2 cm · 끝 1.3 cm, 라이다는 3.4 cm · 0.9 cm.') +
            li('<b>3D from the same sensor.</b> srf-cartographer stacks the point cloud that localizes the robot into the 3D map too, with no extra node. A 2D lidar sees one line at its own height.', '<b>3D 는 같은 센서로.</b> srf-cartographer 가 위치를 잡는 그 point cloud 를 3D 지도로도 쌓습니다. 노드가 더 필요 없습니다. 2D 라이다는 자기 높이의 한 줄만 봅니다.') +
            li('<b>Where it is weaker.</b> A camera sees a narrow cone, so one pass maps less of the floor (82 % against 94 %) and fewer wall cells. A visual odometry step keeps the heading steady while turning.', '<b>약한 곳.</b> 카메라는 보는 폭이 좁아 한 번 돌아서는 바닥을 덜 채웁니다(82 % 대 94 %), 벽 칸도 덜 찍힙니다. 도는 동안에는 영상 주행거리계가 방향을 붙잡습니다.') +
            li('<b>Measured against the truth.</b> <code>slam_trial</code> drives the simulator, records the pose next to the true one and lays the map over the real room.', '<b>정답과 맞춰 잽니다.</b> <code>slam_trial</code> 이 시뮬레이터를 몰며 자세를 진실값 옆에 적고, 지도를 실제 방에 겹쳐 봅니다.') +
            '</ul>' + cmd('cd srf-examples/tests/points-map-surface\n./run-simulator-vizweb.sh --robot turtlebot-camera') +
            '<div class="links"><span data-path="/package/srf-cartographer"><i class="fa-solid fa-book-open"></i>srf-cartographer</span><span data-path="/package/srf-examples"><i class="fa-solid fa-robot"></i>srf-examples</span></div></div></div></section>' +

            '<section id="nav3d"><div class="kicker">srf-nav · srf-localization</div>' +
            '<h2>' + t('Navigation in 3D: plan and fly at height.', '3D 내비게이션: 높이까지 계획하고 날아갑니다.') + '</h2>' +
            '<p class="sub">' + t('Localization, costmaps and paths work in 3D space, so the stack that drives a TurtleBot on the floor flies a drone over a house. In the flight pictures the left half is the simulator and the right half is the web viewer at the same moment.', '위치 추정, costmap, 경로가 3D 공간에서 돕니다. 그래서 바닥의 TurtleBot 을 모는 스택이 집 위로 드론을 날립니다. 비행 사진의 왼쪽은 시뮬레이터, 오른쪽은 같은 순간의 웹 뷰어입니다.') + '</p>' +
            '<div class="vgrid"><div class="frame">' + gallery('nav3d', NAV3D) + '</div><div><ul>' +
            li('<b>A costmap with height.</b> For a drone the costmap gets a voxel layer: obstacles from the 3D map in 20 cm layers up to 10 m, inflated like nav2. The viewer draws obstacles as a solid shell and the inflation as a haze that fades as the cost drops.', '<b>높이가 있는 costmap.</b> 드론의 costmap 에는 복셀 층이 붙습니다: 3D 지도의 장애물을 20 cm 층으로 10 m 까지 쌓고, nav2 처럼 부풀립니다. 뷰어는 장애물을 속이 찬 껍질로, inflation 을 비용이 낮을수록 옅어지는 안개로 그립니다.') +
            li('<b>Goals with a height.</b> The planner keeps the current altitude for a 2D goal, or climbs and descends to a 3D goal.', '<b>높이 있는 목표.</b> 플래너는 2D 목표면 지금 고도를 지키고, 3D 목표면 오르내려 갑니다.') +
            li('<b>Localization in 3D.</b> The cartographer fixes x, y and heading against the map; the EKF adds height and vertical speed. In the drone run here it held its altitude within 8 cm while flying, and reached a goal 0.5 m lower within 6 cm.', '<b>3D 위치 추정.</b> cartographer 가 지도에 맞춰 x · y · 방향을 바로잡고, EKF 가 높이와 위아래 속도를 더합니다. 여기 드론 주행에서 나는 동안 고도를 8 cm 안으로 지켰고, 0.5 m 낮은 목표에 6 cm 안으로 도착했습니다.') +
            li('<b>The viewer speaks 3D.</b> Voxel costmaps and paths drawn at their height, a 3D goal tool (drag a goal, Shift-drag its height), drone teleop and the robot\'s x y z.', '<b>뷰어도 3D 로.</b> 복셀 costmap 과 경로를 그 높이에 그리고, 3D 목표 도구(목표를 끌어 놓고 Shift+끌기로 높이), 드론 teleop, 로봇 x y z 표시가 있습니다.') +
            '</ul>' + cmd('cd srf-examples/tests/points-map-surface\n./run-simulator-vizweb.sh --robot drone-lidar\n# viewer: Navigation tab → 이동, click a goal') +
            '<div class="links"><span data-path="/package/srf-nav"><i class="fa-solid fa-book-open"></i>srf-nav</span><span data-path="/package/srf-localization"><i class="fa-solid fa-book-open"></i>srf-localization</span><span data-path="/package/srf-viz"><i class="fa-solid fa-display"></i>srf-viz</span></div></div></div></section>';
        })(),

        '<section id="viewers"><div class="kicker">srf-viz</div>',
        '<h2>' + t('Three viewers, one robot.', '뷰어 셋, 로봇 하나.') + '</h2>',
        '<p class="sub">' + t('They attach to a robot or the simulator over the network and draw only what the robot publishes.', '네트워크로 로봇이나 시뮬레이터에 붙어서, 로봇이 발행하는 것만 그립니다.') + '</p>',
        '<div class="tabs">' + viewerTabs + '</div>' + viewerPanes + '</section>',

        '<section id="multi"><div class="kicker">multi-control-ws · srf-engine · srf-viz</div>',
        '<h2>' + t('One PC, several real robots.', 'PC 하나로, 실제 로봇 여러 대를.') + '</h2>',
        '<p class="sub">' + t('Every robot connects to one web viewer. The 2D and 3D map tabs draw several robots at once, with a table to switch each robot\'s overlays on and off. Tick one or more robots and the commands go only to them. The viewer drove two real TurtleBots at the same time; the map screens use simulated robots in one room (two TurtleBots and a drone), so they are easy to read.', '로봇 여러 대가 웹 뷰어 하나에 붙습니다. 2D · 3D 맵 탭이 여러 로봇을 한꺼번에 그리고, 로봇별 표에서 로봇마다 겹쳐 그릴 것을 켜고 끕니다. 하나 이상을 골라 누르면 명령은 그 로봇에게만 갑니다. 이 뷰어로 실제 TurtleBot 두 대를 동시에 조종했고, 지도 화면은 보기 좋게 같은 방의 시뮬레이터 로봇(터틀봇 둘과 드론)으로 찍었습니다.') + '</p>',
        '<div class="vgrid"><div class="frame"><div class="chips">' + MULTI.map((s, k) => '<button class="chip' + (k === 0 ? ' on' : '') + '" data-group="multi" data-pick="' + s.id + '">' + t(s.label[0], s.label[1]) + '</button>').join('') + '</div>' + MULTI.map((s, k) => '<div class="shot' + (k === 0 ? ' on' : '') + '" data-group="multi" data-show="' + s.id + '"><img src="' + s.img + '" alt="' + esc(s.alt) + '" loading="lazy"></div>').join('') + '</div><div><ul>',
        li('<b>Robots wait, the viewer finds them.</b> Each robot listens on one port and announces itself over UDP; the viewer discovers it and connects, or the robot connects out to the PC (<code>SRF_VIZ_SERVER</code>) and reconnects every second after a reboot.', '<b>로봇은 기다리고, 뷰어가 찾아 붙습니다.</b> 로봇은 포트 하나를 열고 UDP 로 자기를 알립니다. 뷰어가 찾아 붙거나, 로봇이 PC 로 먼저 붙고(<code>SRF_VIZ_SERVER</code>) 껐다 켜도 1초마다 다시 붙습니다.'),
        li('<b>Several robots on one map.</b> The 2D and 3D map tabs have a robot table: one row per robot, with an all-on check and checks for TF, scan, points, model, plan, local plan and trail, so you layer what you want to see. The checks are remembered after a reload. The floor map picker draws all ticked robots on one map. Robots that share a map are grouped, and a robot on another map is flagged. SLAM, navigation, diagnostics and the device panels follow the robot you pick, and the Teleop panel sits on the right so you drive while you watch.', '<b>로봇 여러 대를 한 지도에.</b> 2D · 3D 맵 탭의 로봇 표는 로봇마다 한 줄로, 전체 켜기 체크와 TF · Scan · Points · 모델 · Plan · Local · Trail 체크가 있어서 보고 싶은 것만 겹쳐 그립니다. 체크 상태는 새로고침해도 유지됩니다. 바닥 지도 선택은 체크한 로봇들을 지도 하나 위에 그립니다. 같은 지도를 쓰는 로봇은 한 그룹으로 묶이고, 다른 지도를 쓰는 로봇은 따로 표시됩니다. SLAM · 내비게이션 · 진단과 장치 패널은 고른 로봇을 따라가고, Teleop 패널은 오른쪽에 있어서 화면을 보면서 조종합니다.'),
        li('<b>Copy a map to another robot.</b> A saved map carries an origin and an id. One robot copies a map from another (copy only, or copy and load), the copy keeps the origin, and saving an edited map gives it a new id. Two robots on the same map localize in the same frame, so they line up on the floor map.', '<b>다른 로봇에게 지도 복사.</b> 저장한 지도에는 origin 과 id 가 붙습니다. 한 로봇이 다른 로봇의 지도를 복사해 오고(복사만, 또는 복사하고 불러오기), 복사본은 origin 을 그대로 가지며, 지도를 고쳐 저장하면 id 가 새로 바뀝니다. 같은 지도를 쓰는 두 로봇은 같은 좌표에서 위치를 잡아서 바닥 지도 위에 정확히 겹칩니다.'),
        li('<b>One limit.</b> A robot that is still mapping starts its map at its own start point, so robots that map separately do not line up. They match once they load the same map.', '<b>한 가지 한계.</b> 아직 지도를 만드는 중인 로봇은 자기 출발점을 지도 원점으로 잡습니다. 따로 지도를 만드는 로봇끼리는 겹침이 어긋나고, 같은 지도를 불러오면 맞습니다.'),
        li('<b>The robot\'s name is its app name.</b> The hostname by default, so topics keep their plain names and the viewer tells robots apart by app. A <code>/cmd_vel</code> from the pad does not reach a robot you did not pick.', '<b>로봇 이름이 곧 앱 이름.</b> 기본은 호스트명이라 토픽 이름은 그대로고, 뷰어가 앱으로 로봇을 가립니다. 패드의 <code>/cmd_vel</code> 은 고르지 않은 로봇에게 가지 않습니다.'),
        li('<b>A command to one app.</b> <code>publish(topic, value, qos, to)</code> delivers to the app picked by name or id. The frame carries the target id, the receiver drops it unless it is its own, and it is never relayed on.', '<b>앱 하나에게만 보내기.</b> <code>publish(topic, value, qos, to)</code> 는 이름이나 id 로 고른 앱에게만 전달합니다. 프레임에 받을 id 가 실려, 자기 것이 아니면 버리고 다시 넘기지도 않습니다.'),
        li('<b>The hub does not relay.</b> With <code>relay = false</code> the viewer passes topics neither between robots nor their subscriptions, so one robot\'s command never feeds another.', '<b>허브는 중계하지 않습니다.</b> <code>relay = false</code> 면 뷰어가 로봇 사이로 토픽도 구독도 넘기지 않아서, 한 로봇의 명령이 다른 로봇으로 새지 않습니다.'),
        li('<b>Same topic, two robots.</b> The gateway keys frames by app, so two robots\' <code>diagnostics</code> or <code>tf</code> never overwrite each other; Diagnostics groups them by robot, and one stop button halts every connected robot.', '<b>같은 토픽, 로봇 둘.</b> 게이트웨이가 프레임을 앱별로 구분해서 두 로봇의 <code>diagnostics</code> · <code>tf</code> 가 서로 덮어쓰지 않습니다. Diagnostics 는 로봇별로 묶이고, 정지 버튼 하나가 붙은 모든 로봇을 세웁니다.'),
        '</ul>' + cmd('cd srf-examples/multi-control-ws\n./run-viz-web.sh            # real robots connect here\n./run-simulators.sh        # or two simulated ones') +
        '<div class="links"><span data-path="/package/srf-engine"><i class="fa-solid fa-book-open"></i>srf-engine</span><span data-path="/package/srf-viz"><i class="fa-solid fa-display"></i>srf-viz</span><span data-path="/package/srf-examples"><i class="fa-solid fa-robot"></i>srf-examples</span></div></div></div></section>',

        '<section id="cli"><div class="kicker">srf</div>',
        '<h2>' + t('The srf command.', 'srf 명령.') + '</h2>',
        '<p class="sub">' + t('One executable to watch, call and record a robot from outside — like <code>ros2 topic</code> and <code>ros2 bag</code>. Press a command; the output is what it printed against the recycling simulator.', '밖에서 로봇을 보고, 부르고, 기록하는 실행 파일 하나 — <code>ros2 topic</code>·<code>ros2 bag</code> 같은. 명령을 눌러 보세요. 출력은 재활용 시뮬레이터에 대고 실제로 찍힌 것입니다.') + '</p>',
        '<div class="chips">' + cliBtns + '</div>',
        '<div class="term-wrap cp-dark"><div class="term-bar"><b>srf</b>' + COPY_BTN.replace('data-cp', 'data-cp-term') + '</div><pre class="term" data-term><span class="pr">$ </span>' + esc(first.cmd) + '\n' + esc(first.out) + '\n<span class="pr">$ </span><span class="cur"></span></pre></div>',
        cliNotes,
        '<p class="small">' + t('<code>--robot</code> defaults to <code>$SRF_ROBOT</code>, else <code>127.0.0.1:9000</code>. <code>--token</code> for robots that require authentication.', '<code>--robot</code> 기본값은 <code>$SRF_ROBOT</code>, 없으면 <code>127.0.0.1:9000</code>. 인증이 필요한 로봇은 <code>--token</code>.') + '</p></section>',

        '<section id="bag"><div class="kicker">srf::bag</div>',
        '<h2>' + t('Record a run, replay it later.', '주행을 기록하고, 나중에 다시.') + '</h2>',
        '<div class="steps">' + bagSteps + '</div>' + bagPanes,
        '<ul class="facts">',
        li('Files are standard <b>MCAP</b> — the <code>mcap</code> CLI and Foxglove open them too.', '파일은 표준 <b>MCAP</b> — <code>mcap</code> CLI 와 Foxglove 로도 열립니다.'),
        li('To record inside the robot process (nothing is lost when WiFi drops), add the <code>srf::bag::Recorder</code> extension to your <code>srf_engine::App</code>.', '로봇 프로세스 안에서 기록하려면(WiFi 가 끊겨도 잃지 않게) <code>srf_engine::App</code> 에 <code>srf::bag::Recorder</code> 확장을 붙입니다.'),
        '</ul>',
        '<div class="links"><span data-path="/package/srf"><i class="fa-solid fa-book-open"></i>srf</span><span data-path="/package/srf-viz"><i class="fa-solid fa-display"></i>srf-viz</span><a href="' + repoUrl('srf') + '/blob/main/docs/bag.md" target="_blank" rel="noopener"><i class="fa-brands fa-github"></i>bag.md</a></div></section>',
        '<section id="data"><div class="kicker">data-studio</div>',
        '<h2>' + t('Make the dataset your robot learns from.', '로봇이 배울 데이터셋을 만듭니다.') + '</h2>',
        '<p class="sub">' + t('A model drafts the boxes, a person corrects them and marks each image reviewed, and only reviewed images are exported as train / val / test. A small local web app — this is the recycling robot\'s simulator dataset, 4,561 images.', '모델이 상자 초안을 그리고, 사람이 고쳐서 이미지마다 검토 표시를 하고, 검토한 이미지만 train / val / test 로 내보냅니다. 작은 로컬 웹 앱 — 화면은 재활용 로봇의 시뮬레이터 데이터셋(이미지 4,561 장)입니다.') + '</p>',
        '<div class="vgrid"><div class="frame"><img src="/assets/tools/data-studio.jpg" alt="data-studio labeler: an image from the simulator with oriented boxes for a can, a crushed can and a cardboard box, with front/back/top faces" loading="lazy"></div><div><ul>',
        li('<b>Drafters</b>: Grounding DINO (a text prompt), YOLO, your own detector over HTTP, and SAM / SAM2 to refine a box into a mask.', '<b>초안 모델</b>: Grounding DINO(텍스트 프롬프트), YOLO, HTTP 로 붙인 자체 검출기, 상자를 마스크로 다듬는 SAM / SAM2.'),
        li('<b>Oriented boxes</b> with faces (front · back · top …) and direction — what a gripper needs to grab an object.', '면(front · back · top …)과 방향이 있는 <b>회전 상자</b> — 집게가 물건을 잡는 데 필요한 것.'),
        li('<b>Originals stay untouched</b>: Import copies a session, labels are saved only in the copy, and Restore brings back the original.', '<b>원본은 그대로</b>: Import 가 세션을 복사하고, 라벨은 복사본에만 저장되며, Restore 로 원본을 되돌립니다.'),
        li('<b>Split by step</b>, so near-identical frames never leak from train into val/test. Then one click runs your training command.', '<b>단계별로 나눠서</b> 거의 같은 프레임이 train 에서 val/test 로 새지 않습니다. 그다음 학습 명령을 버튼 하나로.'),
        li('<b>Any robot</b>: input is a plain session folder (step / camera / images); srf is not required.', '<b>어떤 로봇이든</b>: 입력은 평범한 세션 폴더(단계 / 카메라 / 이미지) — srf 가 없어도 됩니다.'),
        '</ul>' + cmd('git clone https://github.com/dooboostore-robotics/data-studio.git && cd data-studio\n./run.sh --root examples --classes examples/classes.json   # → http://127.0.0.1:7860/') +
        '<div class="links"><span data-path="/package/data-studio"><i class="fa-solid fa-database"></i>data-studio</span></div></div></div></section>',
        '<section id="bridge"><div class="kicker">ros2-bridge-srf</div>',
        '<h2>' + t('Talk to ROS 2 when you need it.', '필요할 땐 ROS 2 와도.') + '</h2>',
        '<p class="sub">' + t('The engine knows nothing about ROS. The bridge links rclcpp only where you use it, and connects srf topics, services and actions to rviz2, nav2, rosbag2 and the <code>ros2</code> CLI.', '엔진은 ROS 를 모릅니다. 브리지가 쓰는 곳에서만 rclcpp 를 링크해서 srf 의 토픽·서비스·액션을 rviz2, nav2, rosbag2, <code>ros2</code> CLI 에 잇습니다.') + '</p>',
        '<div class="flow"><span class="fbox">' + t('srf robot', 'srf 로봇') + '<small>' + t('no ROS installed', 'ROS 설치 없음') + '</small></span><span class="farr">PeerNetwork<i class="fa-solid fa-arrow-right-long"></i></span><span class="fbox hl">srf_ros2_bridge_node<small>App + Ros2Bridge</small></span><span class="farr">DDS<i class="fa-solid fa-arrow-right-long"></i></span><span class="fbox">rviz2 · nav2 · ros2 CLI<small>rosbag2</small></span></div>',
        '<div class="modes">',
        '<div class="mode"><h3>' + t('① Standalone, on the PC', '① PC 에서 따로') + '</h3><p>' + t('The robot stays ROS-free; the bridge attaches over the network like any viewer. One extra hop (~0.1 ms on loopback).', '로봇은 ROS 없이 두고, 브리지가 뷰어처럼 네트워크로 붙습니다. 홉 하나 더(루프백 ~0.1 ms).') + '</p>' + cmd('./build/srf_ros2_bridge_node --robot 127.0.0.1:9000 &\nros2 topic list\nros2 topic echo /scan --qos-reliability best_effort') + '</div>',
        '<div class="mode"><h3>' + t('② Inside the app', '② 앱 안에서') + '</h3><p>' + t('An <code>srf_engine::Extension</code> in the same process — no serialization or TCP, one copy for the conversion.', '같은 프로세스 안의 <code>srf_engine::Extension</code> — 직렬화도 TCP 도 없이 변환에 복사 한 번.') + '</p>' + cmd('srf_engine::App app(create_nodes,\n    srf_engine::extensions(std::make_unique<Ros2Bridge>()));') + '</div>',
        '</div><ul class="facts">',
        li('Default topics on the ROS side: <code>/scan</code>, <code>/odom</code>, <code>/imu</code>, <code>/joint_states</code>, <code>/map</code>, <code>/tf</code>, <code>/tf_static</code>, <code>/cmd_vel</code>.', 'ROS 쪽 기본 토픽: <code>/scan</code>, <code>/odom</code>, <code>/imu</code>, <code>/joint_states</code>, <code>/map</code>, <code>/tf</code>, <code>/tf_static</code>, <code>/cmd_vel</code>.'),
        li('rviz2\'s <b>2D Goal Pose</b> drives srf navigation (NavigateToPose action bridge, when <code>nav2_msgs</code> is installed).', 'rviz2 의 <b>2D Goal Pose</b> 로 srf 내비게이션을 몹니다(<code>nav2_msgs</code> 가 있으면 NavigateToPose 액션 브리지).'),
        li('Built and tested with ROS 2 Lyrical on Ubuntu 26.04; on macOS use the <code>ros:lyrical</code> Docker image.', 'Ubuntu 26.04 + ROS 2 Lyrical 에서 빌드·테스트. macOS 는 <code>ros:lyrical</code> Docker 이미지로.'),
        '</ul><div class="links"><span data-path="/package/ros2-bridge-srf"><i class="fa-solid fa-right-left"></i>ros2-bridge-srf</span></div></section>',
        '</div>',
      ].join('');
    }
  }
  return tagName;
};

const STYLE = [
  ':host { display: block; background: var(--bg); color: var(--text); font-family: "Pretendard", sans-serif; word-break: keep-all; }',
  'b { color: var(--text-strong); }',
  'code { background: var(--accent-soft); color: var(--accent-text); padding: 1px 5px; border-radius: 4px; font-size: 0.9em; font-family: "JetBrains Mono", monospace; }',
  '.wrap { max-width: 1200px; margin: 0 auto; padding: 80px 40px 100px; }',
  '.kicker { font-size: 14px; font-weight: 600; color: var(--accent-text); margin-bottom: 8px; }',
  'h1 { font-size: 56px; font-weight: 700; letter-spacing: -0.03em; color: var(--text-strong); margin: 0 0 18px; line-height: 1.05; }',
  'h2 { font-size: 36px; font-weight: 700; letter-spacing: -0.02em; color: var(--text-strong); margin: 0 0 16px; line-height: 1.15; }',
  '.lead { font-size: 18px; line-height: 1.7; max-width: 840px; margin: 0; }',
  '.sub { font-size: 16px; line-height: 1.7; max-width: 840px; margin: 0 0 18px; }',
  'section { padding-top: 72px; }',
  '.jump { display: flex; gap: 10px; flex-wrap: wrap; margin-top: 28px; }',
  '.chips { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }',
  '.chip { display: inline-flex; align-items: center; gap: 8px; padding: 7px 14px; border-radius: 8px; border: 1px solid var(--line); background: var(--surface); color: var(--text); font-weight: 700; font-size: 13px; cursor: pointer; font-family: inherit; }',
  '.chip.big { padding: 11px 18px; font-size: 14px; box-shadow: var(--shadow); }',
  '.chip i { color: var(--accent-text); }',
  '.chip.mono { font-family: "JetBrains Mono", monospace; font-size: 12.5px; }',
  '.chip.on { background: var(--accent-soft); border-color: var(--accent); color: var(--accent-text); }',
  '.tabs { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 16px; }',
  '.tab { display: inline-flex; align-items: center; gap: 8px; padding: 10px 18px; border-radius: 8px; border: 1px solid var(--line); background: var(--surface); color: var(--text); font-weight: 600; font-size: 14px; cursor: pointer; font-family: inherit; }',
  '.tab i { color: var(--accent-text); }',
  '.tab.on { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); }',
  '.tab.on i { color: var(--accent-ink); }',
  '.vpane, .shot, .note, .bpane { display: none; }',
  '.vpane.on, .shot.on, .note.on, .bpane.on { display: block; }',
  '.shot img[lang="en"] { display: var(--show-en, block); }',
  '.shot img[lang="ko"] { display: var(--show-ko, block); }',
  '.vgrid { display: grid; grid-template-columns: 1.5fr 1fr; gap: 24px; align-items: start; }',
  '.vgrid > * { min-width: 0; }',
  '.frame { background: var(--surface); border: 1px solid var(--line); border-radius: 20px; box-shadow: var(--shadow); padding: 12px; }',
  '.frame img { width: 100%; height: auto; display: block; border-radius: 12px; }',
  'ul { margin: 0 0 16px; padding-left: 20px; display: flex; flex-direction: column; gap: 10px; font-size: 15px; line-height: 1.6; }',
  'pre { margin: 0; overflow-x: auto; font-family: "JetBrains Mono", monospace; }',
  '.cmd { background: var(--code-bg); border: 1px solid var(--line); border-radius: 14px; padding: 12px 14px; font-size: 12.5px; line-height: 1.6; color: var(--code-text); }',
  '.cmd code { background: none; padding: 0; color: inherit; }',
  '.tui { background: #0d1117; color: #c9d1d9; border-radius: 12px; padding: 12px; font-size: 10.5px; line-height: 1.3; }',
  '.links { display: flex; gap: 16px; flex-wrap: wrap; margin-top: 14px; font-weight: 600; font-size: 14px; }',
  '.links span, .links a { color: var(--accent-text); cursor: pointer; text-decoration: none; display: inline-flex; align-items: center; gap: 8px; }',
  '.term-wrap { background: #0d1117; border-radius: 16px; overflow: hidden; box-shadow: var(--shadow); }',
  '.term-bar { display: flex; align-items: center; gap: 8px; height: 36px; padding: 0 8px 0 16px; background: #161b22; }',
  '.term-bar span { width: 11px; height: 11px; border-radius: 50%; background: #30363d; }',
  '.term-bar b { color: #8b949e; font-size: 12px; font-family: "JetBrains Mono", monospace; }',
  '.term { color: #c9d1d9; padding: 16px 18px; font-size: 12.5px; line-height: 1.55; min-height: 300px; white-space: pre; }',
  '.term .pr { color: #6fd6c2; }',
  '.term .dim { color: #8b949e; }',
  '.cur { display: inline-block; width: 8px; height: 15px; background: #6fd6c2; vertical-align: -2px; animation: blink 1s steps(1) infinite; }',
  '@keyframes blink { 50% { opacity: 0; } }',
  '.note { margin: 12px 0 0; font-size: 15px; }',
  '.small { font-size: 13px; color: var(--muted); }',
  '.steps { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 14px; }',
  '.step { display: inline-flex; align-items: center; gap: 8px; padding: 12px 18px; border-radius: 14px; border: 1px solid var(--line); background: var(--surface); color: var(--text-strong); font-weight: 600; font-size: 14px; cursor: pointer; font-family: inherit; box-shadow: var(--shadow); }',
  '.step i { color: var(--accent-text); }',
  '.step.on { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); }',
  '.step.on i { color: var(--accent-ink); }',
  '.sep { color: var(--muted); font-size: 12px; }',
  '.bpane p { margin: 0 0 10px; font-size: 15px; }',
  '.facts { margin-top: 18px; }',
  '.flow { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin: 6px 0 18px; }',
  '.fbox { display: inline-flex; flex-direction: column; padding: 12px 16px; border-radius: 14px; border: 1px solid var(--line); background: var(--surface); font-weight: 600; color: var(--text-strong); font-size: 14px; box-shadow: var(--shadow); }',
  '.fbox small { display: block; font-weight: 600; color: var(--muted); font-size: 12px; margin-top: 2px; }',
  '.fbox.hl { background: var(--accent-soft); border-color: var(--accent); }',
  '.farr { display: inline-flex; flex-direction: column; align-items: center; font-size: 11px; color: var(--muted); font-family: "JetBrains Mono", monospace; }',
  '.farr i { color: var(--accent-text); font-size: 18px; }',
  '.modes { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 14px; }',
  '.mode { background: var(--surface); border: 1px solid var(--line); border-radius: 18px; padding: 18px; box-shadow: var(--shadow); min-width: 0; }',
  '.mode h3 { margin: 0 0 6px; font-size: 17px; color: var(--text-strong); }',
  '.mode p { margin: 0 0 12px; font-size: 14.5px; line-height: 1.6; }',
  '@media (max-width: 640px) { .farr { flex-direction: row; gap: 6px; } .farr i { transform: rotate(90deg); } .flow { flex-direction: column; align-items: stretch; } .modes { grid-template-columns: 1fr; } }',
  '@media (max-width: 1000px) { .vgrid { grid-template-columns: 1fr; } }',
  '@media (max-width: 768px) { .wrap { padding: 48px 20px 70px; } h1 { font-size: 36px; letter-spacing: -0.02em; } h2 { font-size: 28px; } .tui { font-size: 7px; } }',
  '@media (prefers-reduced-motion: reduce) { .cur { animation: none; } }',
].join('\n');
