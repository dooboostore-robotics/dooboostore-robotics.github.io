import { Router } from '@dooboostore/core-web';
import { attribute, elementDefine, innerHtml, matchedElement, onConnectedBefore, onConnectedBodyShadow, onInitialize, eventClickDelegate } from '@dooboostore/simple-web-component';
import { GlobalStyle } from '@/styles/GlobalStyle';
import { ALL_REPOS, HOME_META, ORG_URL, SITE_URL, repoUrl } from '@/data/repos';
import { t } from '@/utils/lang';
import { copyFrom, withCopy } from '@/utils/copy';
import { TUI_HOME } from '@/pages/tools/captures';
import hljs from 'highlight.js/lib/core';
import cpp from 'highlight.js/lib/languages/cpp';
import bash from 'highlight.js/lib/languages/bash';

hljs.registerLanguage('cpp', cpp);
hljs.registerLanguage('bash', bash);

// 첫 화면: 무엇을 하는지(그림) → 얼마나 빠른지(숫자) → 실제로 뭘 하는지(데모) → 무엇을 골라 쓰는지 → 코드 → 시작.
// 이 파일은 템플릿 리터럴 없이 문자열 연결로 쓴다.
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const CLONE = 'git clone --recursive https://github.com/dooboostore-robotics/srf-examples.git\ncd srf-examples/examples/recycling-ws && ./build.sh\n./run-simulator-vizweb.sh        # → http://localhost:8080/';

// 숫자는 srf-engine docs/benchmarks.md (SRF vs ROS 2 Lyrical, 같은 머신·같은 컨테이너) — 표가 바뀌면 같이 고칠 것
const BENCH: Array<{ name: [string, string]; srf: string; ros: string; x: string; ratio: number }> = [
  { name: ['Round trip between processes (64 B)', '프로세스 간 왕복 (64 B)'], srf: '55 µs', ros: '226 µs', x: '4.1×', ratio: 55 / 226 },
  { name: ['Publish → deliver, same process', '같은 프로세스 발행 → 전달'], srf: '130 ns', ros: '1,664 ns', x: '12.8×', ratio: 130 / 1664 },
  { name: ['Service call round trip', '서비스 호출 왕복'], srf: '70 µs', ros: '153 µs', x: '2.2×', ratio: 70 / 153 },
  { name: ['Timer jitter at 100 Hz', '100 Hz 타이머 흔들림'], srf: '135 µs', ros: '839 µs', x: '6.2×', ratio: 135 / 839 },
];

type Shot = { id: string; icon: string; name: [string, string]; cap: [string, string]; img?: string; html?: string };
const SHOTS: Shot[] = [
  { id: 'sim', icon: 'fa-cube', name: ['Simulator', '시뮬레이터'], img: '/assets/tools/sim.jpg', cap: ['MuJoCo physics, the TurtleBot3 with its arm, a simulated RealSense — the real robot stack runs against it.', 'MuJoCo 물리, 팔 달린 TurtleBot3, 시뮬레이션 RealSense — 실제 로봇 스택이 그대로 붙어 돕니다.'] },
  { id: 'web', icon: 'fa-globe', name: ['Web viewer', '웹 뷰어'], img: '/assets/tools/start-web.jpg', cap: ['What the robot believes: its map, zones and markers, lidar, plan. Click to send a goal, W/A/S/D to drive.', '로봇이 믿는 세상: 지도, 구역·마커, 라이다, 경로. 눌러서 목표를 보내고 W/A/S/D 로 몹니다.'] },
  { id: '3d', icon: 'fa-cubes', name: ['3D', '3D'], img: '/assets/tools/home-3d.jpg', cap: ['The robots in 3D over the map they see, with URDF meshes and TF — in any browser, nothing to install.', '로봇이 보는 지도 위에 URDF 메시·TF 와 함께 3D 로 — 브라우저만 있으면 됩니다.'] },
  { id: 'diag', icon: 'fa-heart-pulse', name: ['Diagnostics', '진단'], img: '/assets/tools/home-diag.jpg', cap: ['Every node, what it publishes, subscribes and serves, and whether it is healthy.', '노드마다 무엇을 발행·구독·제공하는지, 건강한지.'] },
  { id: 'data', icon: 'fa-database', name: ['Datasets', '데이터셋'], img: '/assets/tools/data-studio.jpg', cap: ['data-studio: a model drafts the boxes, a person reviews them, and the robot\'s detector trains on the result — 4,561 simulator images here.', 'data-studio: 모델이 상자를 그리고, 사람이 검토하고, 그 결과로 로봇의 검출기를 학습합니다 — 시뮬레이터 이미지 4,561 장.'] },
  { id: 'tui', icon: 'fa-terminal', name: ['TUI', 'TUI'], html: TUI_HOME, cap: ['No screen on the robot? The terminal viewer shows the same, over SSH.', '로봇에 화면이 없어도 터미널 뷰어가 SSH 로 같은 것을 보여 줍니다.'] },
];

const CAPS: Array<{ icon: string; name: [string, string]; text: [string, string]; path: string }> = [
  { icon: 'fa-gears', name: ['Engine', '엔진'], text: ['Nodes, topics, services, actions, parameters, timers — C++20, standard library only.', '노드·토픽·서비스·액션·파라미터·타이머 — C++20, 표준 라이브러리만.'], path: '/srf-engine' },
  { icon: 'fa-network-wired', name: ['Robot to robot', '로봇과 로봇'], text: ['One address and topics cross machines and whole fleets — relayed, exactly once.', '주소 하나면 토픽이 머신과 로봇 무리를 건넙니다 — 전달되고, 딱 한 번.'], path: '/srf-engine' },
  { icon: 'fa-route', name: ['Navigation', '내비게이션'], text: ['Nav2-style planners, controllers, costmaps, behavior tree navigator — in 3D too, with voxel costmaps and goals with a height for drones.', 'Nav2 식 플래너·컨트롤러·costmap·행동 트리 내비게이터 — 3D 로도: 드론을 위한 복셀 costmap 과 높이 있는 목표.'], path: '/package/srf-nav' },
  { icon: 'fa-map', name: ['SLAM & maps', 'SLAM · 지도'], text: ['Map in 2D and 3D from a lidar, a depth camera or both, localize in it, mark zones and named spots.', '라이다·깊이 카메라·둘 다로 2D 와 3D 지도를 만들고, 그 안에서 위치를 잡고, 구역·이름 붙은 지점을 표시.'], path: '/package/srf-cartographer' },
  { icon: 'fa-hand-back-fist', name: ['Arm', '팔'], text: ['MoveIt-style move_group, kinematics, trajectories, servo.', 'MoveIt 식 move_group, 기구학, 궤적, 서보.'], path: '/package/srf-manipulation' },
  { icon: 'fa-microchip', name: ['Hardware', '하드웨어'], text: ['ros2_control-style controllers; drivers for OpenCR, LDS-03, RealSense, Raspberry Pi cameras and iPhone / Android sensors.', 'ros2_control 식 컨트롤러; OpenCR·LDS-03·RealSense·Raspberry Pi 카메라·iPhone/Android 센서 드라이버.'], path: '/srf-engine' },
  { icon: 'fa-cube', name: ['Simulator', '시뮬레이터'], text: ['MuJoCo worlds with several robots at once — TurtleBots, arms, drones, a simulated RealSense — up to 100× real time.', 'MuJoCo 월드에 로봇 여러 대를 한꺼번에 — TurtleBot, 팔, 드론, 시뮬레이션 RealSense — 실시간의 100 배까지.'], path: '/simulator' },
  { icon: 'fa-display', name: ['Viewers', '뷰어'], text: ['Web, Qt and terminal — panels come from the libraries that own the data.', '웹·Qt·터미널 — 패널은 데이터를 가진 라이브러리가 붙입니다.'], path: '/viz' },
  { icon: 'fa-record-vinyl', name: ['srf command & bag', 'srf 명령 · bag'], text: ['topic list / hz / echo, service call, MCAP record and replay.', 'topic list / hz / echo, service call, MCAP 녹화와 재생.'], path: '/tools' },
  { icon: 'fa-database', name: ['Datasets', '데이터셋'], text: ['data-studio: model-drafted boxes, reviewed by a person, exported for training.', 'data-studio: 모델이 그린 상자를 사람이 검토해 학습용으로 내보냅니다.'], path: '/data-studio' },
  { icon: 'fa-server', name: ['System agent', '시스템 에이전트'], text: ['CPU, memory, GPU and temperatures of the robot\'s computer; shell and a web terminal.', '로봇 컴퓨터의 CPU·메모리·GPU·온도, 셸과 웹 터미널.'], path: '/package/srf-system-agent' },
  { icon: 'fa-right-left', name: ['ROS 2 bridge', 'ROS 2 브리지'], text: ['rviz2, nav2 and the ros2 CLI when you want them. Never required.', '원하면 rviz2·nav2·ros2 CLI 와. 필수는 아닙니다.'], path: '/tools' },
];

const COMPARE: Array<[string, string, string, string]> = [
  ['Install', '설치', 'CMake + a C++20 compiler', 'ROS distro + colcon + DDS'],
  ['Talk across machines', '머신 간 통신', 'one address, TCP', 'DDS domain, multicast, QoS XML'],
  ['Threads', '스레드', 'one pool, a queue per node — no locks in a node', 'executors + callback groups'],
  ['Same process', '같은 프로세스', 'one shared_ptr, no copy', 'intra-process option'],
  ['Simulator', '시뮬레이터', 'built in, same robot code', 'Gazebo, separate setup'],
];

const FIRST_NODE = hljs.highlight([
  'class TalkerNode : public srf_engine::Node {',
  ' public:',
  '  explicit TalkerNode(srf_engine::Context& context) : Node(context, "talker") {',
  '    rate_ = declare_parameter<double>("rate", 10.0, [](double hz) { return hz > 0.0; });',
  '    chatter_ = create_publisher<srf_engine::msgs::String>("chatter");',
  '    timer_ = create_timer(1.0 / rate_.value(), [this] {',
  '      chatter_.publish(srf_engine::msgs::String{"hello " + std::to_string(count_++)});  // no lock needed',
  '    });',
  '  }',
  '  // ...',
  '};'].join('\n'), { language: 'cpp' }).value;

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

    @eventClickDelegate('[data-shot]')
    onShot(@matchedElement el: HTMLElement) {
      const id = el.dataset.shot;
      this.shadowRoot?.querySelectorAll('[data-shot], [data-pane]').forEach(x => {
        const e = x as HTMLElement;
        e.classList.toggle('on', (e.dataset.shot ?? e.dataset.pane) === id);
      });
    }

    @eventClickDelegate('[data-copy]')
    onCopy(@matchedElement el: HTMLElement) {
      void w.navigator.clipboard?.writeText(CLONE.split('\n').map(l => l.replace(/\s+#.*$/, '')).join('\n'));
      el.classList.add('done');
      w.setTimeout(() => el.classList.remove('done'), 1400);
    }

    @eventClickDelegate('[data-cp]')
    onCopyCode(@matchedElement el: HTMLElement) {
      copyFrom(w, el);
    }

    @onConnectedBodyShadow
    render() {
      const publicCount = ALL_REPOS.filter(r => r.public).length;
      const bench = BENCH.map(b =>
        '<div class="bench"><div class="bn">' + t(b.name[0], b.name[1]) + '</div>' +
        '<div class="bars"><div class="bar srf" style="--w:' + Math.max(b.ratio * 100, 3).toFixed(1) + '%"><span>srf ' + b.srf + '</span></div>' +
        '<div class="bar ros" style="--w:100%"><span>ROS 2 ' + b.ros + '</span></div></div>' +
        '<div class="bx">' + b.x + '<small>' + t('faster', '빠름') + '</small></div></div>').join('');
      const tabs = SHOTS.map((s, i) => '<button class="tab' + (i === 1 ? ' on' : '') + '" data-shot="' + s.id + '"><i class="fa-solid ' + s.icon + '"></i>' + t(s.name[0], s.name[1]) + '</button>').join('');
      const panes = SHOTS.map((s, i) => '<figure class="pane' + (i === 1 ? ' on' : '') + '" data-pane="' + s.id + '">' +
        (s.img ? '<img src="' + s.img + '" alt="' + esc(s.cap[0]) + '" loading="lazy">' : '<pre class="tui">' + s.html + '</pre>') +
        '<figcaption>' + t(s.cap[0], s.cap[1]) + '</figcaption></figure>').join('');
      const caps = CAPS.map(c => '<button class="cap" data-path="' + c.path + '"><i class="fa-solid ' + c.icon + '"></i><b>' + t(c.name[0], c.name[1]) + '</b><span>' + t(c.text[0], c.text[1]) + '</span><em class="fa-solid fa-arrow-right"></em></button>').join('');
      const cmp = COMPARE.map(r => '<tr><td>' + t(r[0], r[1]) + '</td><td class="us">' + esc(r[2]) + '</td><td>' + esc(r[3]) + '</td></tr>').join('');

      return [
        '<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/github-dark.min.css">',
        '<style>', GlobalStyle, STYLE, '</style>',

        // ── 1. hero
        '<header class="hero"><div class="hero-in"><div class="hcopy">',
        '<div class="eyebrow"><span class="dot"></span>' + t('Open-source robot framework · C++20', '오픈소스 로봇 프레임워크 · C++20') + '</div>',
        '<h1>' + t('Write it once.<br><span class="hl">On the robot</span> and<br><span class="hl">in the simulator.</span>', '한 번 쓰세요.<br><span class="hl">로봇에서도,</span><br><span class="hl">시뮬레이터에서도.</span>') + '</h1>',
        '<p class="lead">' + t('<b>srf</b> is a ROS 2-style robot framework you can read in an afternoon. Nodes, topics, services, actions and TF — the same code drives a TurtleBot3 on a Raspberry Pi and its twin in the simulator. <b>No ROS install.</b>', '<b>srf</b> 는 오후 한나절이면 다 읽히는 ROS 2 스타일 로봇 프레임워크입니다. 노드·토픽·서비스·액션·TF — 같은 코드가 라즈베리 파이 위 TurtleBot3 도, 시뮬레이터 속 쌍둥이도 움직입니다. <b>ROS 설치는 필요 없습니다.</b>') + '</p>',
        '<div class="cta-row"><span class="btn primary" data-path="/start"><i class="fa-solid fa-rocket"></i>' + t('Run it in 4 steps', '4단계로 돌려 보기') + '</span>',
        '<span class="btn" data-path="/srf-engine"><i class="fa-solid fa-gears"></i>' + t('Tour the engine', '엔진 둘러보기') + '</span>',
        '<a class="btn ghost" href="' + repoUrl('srf') + '" target="_blank" rel="noopener"><i class="fa-brands fa-github"></i>GitHub</a></div>',
        '<div class="clone"><div class="clone-head"><span></span><span></span><span></span><b>' + t('no robot needed', '로봇 없어도 됩니다') + '</b><button class="copy" data-copy aria-label="copy"><i class="fa-regular fa-copy"></i><i class="fa-solid fa-check"></i></button></div><pre><code class="hljs language-bash">' + hljs.highlight(CLONE, { language: 'bash' }).value + '</code></pre></div>',
        '</div>',
        '<div class="visual" aria-hidden="true">',
        '<div class="win back"><div class="bar3"><span></span><span></span><span></span><b>srf recycling sim (truth)</b></div><img src="/assets/tools/sim.jpg" alt=""></div>',
        '<div class="win front"><div class="bar3"><span></span><span></span><span></span><b>localhost:8080</b></div><img src="/assets/tools/start-web.jpg" alt=""></div>',
        '<div class="chip c1"><i class="fa-solid fa-circle"></i>robot connected</div>',
        '<div class="chip c2"><i class="fa-solid fa-wave-square"></i>scan 10.00 Hz</div>',
        '<div class="chip c3"><i class="fa-solid fa-bolt"></i>55 µs ' + t('round trip', '왕복') + '</div>',
        '<img class="mascot" src="/assets/mascot.svg" alt="">',
        '</div></div></header>',

        // ── 2b. live demo (components/SimDemo.ts)
        '<section><div class="in">',
        '<div class="kicker">' + t('Try it here', '여기서 바로') + '</div>',
        '<h2>' + t('Fly it yourself. The map fills in as it goes.', '직접 날려 보세요. 가는 곳마다 지도가 채워집니다.') + '</h2>',
        '<p class="sub">' + t('Left is a town as it really is, right is the 3D map the drone builds from its depth camera alone. It explores by itself until you take over: W/A/S/D, the pad, or click the map for a goal. Switch to the TurtleBot in a room if you like.', '왼쪽은 마을의 진짜 모습, 오른쪽은 드론이 깊이 카메라 하나로 만드는 3D 지도입니다. 손대기 전까지는 스스로 탐색합니다. W/A/S/D, 패드, 또는 지도를 눌러 목표를 주세요. 방 안의 TurtleBot 으로 바꿔 볼 수도 있습니다.') + '</p>',
        '<srf-sim-demo mode="simple" scene="town"></srf-sim-demo>',
        '<div class="cta-row center"><span class="btn" data-path="/demo"><i class="fa-solid fa-gamepad"></i>' + t('Full demo', '자세한 데모') + '</span></div>',
        '</div></section>',

        // ── 2. numbers
        '<section class="dark"><div class="in">',
        '<div class="kicker">' + t('Measured, not claimed', '주장 말고 측정') + '</div>',
        '<h2>' + t('Faster than ROS 2 — on the same machine, in the same container.', 'ROS 2 보다 빠릅니다 — 같은 머신, 같은 컨테이너에서.') + '</h2>',
        '<div class="benches">' + bench + '</div>',
        '<p class="fine">' + t('Lower is better. The full table — including the row where srf loses — and a one-line re-run: ', '낮을수록 좋습니다. 지는 칸까지 포함한 전체 표와 한 줄 재측정: ') + '<a href="' + repoUrl('srf-engine') + '/blob/main/docs/benchmarks.md" target="_blank" rel="noopener">benchmarks.md</a></p>',
        '</div></section>',

        // ── 3. demo
        '<section class="tint"><div class="in">',
        '<div class="kicker">' + t('A real robot, today', '오늘 돌아가는 진짜 로봇') + '</div>',
        '<h2>' + t('Say "sort the recycling". It does.', '"분리수거해" 한마디면 움직입니다.') + '</h2>',
        '<p class="sub">' + t('srf-examples ships a complete robot: it maps the room, finds cans and bottles with a camera, picks them up with its arm and drops each in the right bin. Run all of it in the simulator — these are its screens.', 'srf-examples 에는 완성된 로봇이 들어 있습니다: 방 지도를 만들고, 카메라로 캔과 병을 찾고, 팔로 집어 맞는 수거함에 넣습니다. 전부 시뮬레이터에서 돌아갑니다 — 아래가 그 화면입니다.') + '</p>',
        '<div class="steps">' + [['fa-comment', 'You say it', '말하면'], ['fa-map-location-dot', 'It plans the route', '길을 계획하고'], ['fa-eye', 'It finds the object', '물건을 찾고'], ['fa-hand-back-fist', 'It picks it up', '집어서'], ['fa-recycle', 'Into the right bin', '맞는 통에']].map(([ic, en, ko], i) => (i ? '<i class="fa-solid fa-chevron-right sep"></i>' : '') + '<span class="step"><i class="fa-solid ' + ic + '"></i>' + t(en, ko) + '</span>').join('') + '</div>',
        '<div class="gallery"><div class="tabs">' + tabs + '</div><div class="frame">' + panes + '</div></div>',
        '<div class="cta-row center"><span class="btn primary" data-path="/start"><i class="fa-solid fa-play"></i>' + t('Run this yourself', '직접 돌려 보기') + '</span><span class="btn" data-path="/viz"><i class="fa-solid fa-display"></i>' + t('Viewers', '뷰어') + '</span></div>',
        '</div></section>',

        // ── 3b. 3D navigation
        '<section class="tint"><div class="in">',
        '<div class="kicker">srf-nav · srf-cartographer · srf-localization</div>',
        '<h2>' + t('It flies too: maps, localization and paths in 3D.', '날기도 합니다: 3D 로 하는 지도, 위치, 경로.') + '</h2>',
        '<p class="sub">' + t('The navigation stack that drives the TurtleBot also flies a drone. SLAM builds a 3D map, the costmap gets height layers, and the planner holds altitude or climbs to a goal with a height. Left is the simulator, right is what the robot knows. No lidar needed: with one depth camera\'s point cloud the robot reached the same goals about as precisely as with a lidar.', 'TurtleBot 을 모는 내비게이션 스택이 드론도 날립니다. SLAM 이 3D 지도를 만들고, costmap 에 높이 층이 생기고, 플래너는 고도를 지키거나 높이 있는 목표로 올라갑니다. 왼쪽은 시뮬레이터, 오른쪽은 로봇이 아는 세상입니다. 라이다도 꼭 필요하지 않습니다: 깊이 카메라 하나의 point cloud 로 라이다와 거의 같은 정확도로 같은 목표에 갔습니다.') + '</p>',
        '<div class="gallery"><div class="frame"><figure class="pane on"><img src="/assets/tools/nav3d-fly-roof.jpg" alt="' + esc(t('A drone flying over a house roof: the simulator on the left, the web viewer 3D map and path on the right', '집 지붕 위를 나는 드론: 왼쪽 시뮬레이터, 오른쪽 웹 뷰어의 3D 지도와 경로')) + '" loading="lazy">',
        '<figcaption>' + t('Flying over a house roof at 2.1 m. Right: the map the drone built with its lidar and camera, and its path (red).', '고도 2.1 m 로 집 지붕 위를 지나는 중. 오른쪽: 드론이 라이다와 카메라로 만든 지도와 경로(빨강).') + '</figcaption></figure></div></div>',
        '<div class="cta-row center"><span class="btn" data-path="/demo"><i class="fa-solid fa-cubes-stacked"></i>' + t('3D maps and navigation', '3D 지도와 내비게이션') + '</span></div>',
        '</div></section>',

        // ── 4. capabilities
        '<section class="tint"><div class="in">',
        '<div class="kicker">' + t('Pick what you need', '필요한 것만 골라서') + '</div>',
        '<h2>' + t(publicCount + ' libraries. Each one small, each one optional.', publicCount + '개 라이브러리. 하나하나 작고, 전부 선택.') + '</h2>',
        '<div class="caps">' + caps + '</div>',
        '<div class="cta-row center"><span class="btn" data-path="/ecosystem"><i class="fa-solid fa-layer-group"></i>' + t('All libraries', '전체 라이브러리') + '</span></div>',
        '</div></section>',

        // ── 5. code + compare
        '<section><div class="in two">',
        '<div><div class="kicker">' + t('First node', '첫 노드') + '</div>',
        '<h2>' + t('One node = one class.', '노드 하나 = 클래스 하나.') + '</h2>',
        '<p class="sub">' + t('A node\'s callbacks never run at once, so there are no locks. Parameters are validated where they are declared. Code instead of config files — the compiler checks it first.', '한 노드의 콜백은 동시에 돌지 않아 락이 없습니다. 파라미터는 선언한 자리에서 검사합니다. 설정 파일 대신 코드 — 컴파일러가 먼저 봅니다.') + '</p>',
        withCopy('<pre class="code"><code class="hljs language-cpp">' + FIRST_NODE + '</code></pre>', 'C++', 'cp-dark') + '</div>',
        '<div><div class="kicker">' + t('Coming from ROS 2', 'ROS 2 에서 왔다면') + '</div>',
        '<h2>' + t('Same ideas, fewer parts.', '같은 생각, 더 적은 부품.') + '</h2>',
        '<div class="cmp"><table><thead><tr><th></th><th class="us">srf</th><th>ROS 2</th></tr></thead><tbody>' + cmp + '</tbody></table></div>',
        '<p class="fine dim">' + t('Topic, service, action and parameter names and message types follow ROS 2, so moving code across is mostly mechanical.', '토픽·서비스·액션·파라미터 이름과 메시지 타입이 ROS 2 를 따라서, 코드 옮기기는 대부분 기계적입니다.') + '</p></div>',
        '</div></section>',

        // ── 6. final CTA
        '<section class="final"><div class="in">',
        '<img src="/assets/mascot.svg" alt="">',
        '<div><h2>' + t('No robot? Start anyway.', '로봇이 없어도, 지금 시작하세요.') + '</h2>',
        '<p>' + t('Four steps to a robot moving on your screen. Every repository is open source — and issues in Korean are welcome.', '네 단계면 화면 속 로봇이 움직입니다. 모든 저장소가 오픈소스이고, 이슈는 한국어로 남겨도 됩니다.') + '</p>',
        '<div class="cta-row"><span class="btn primary" data-path="/start"><i class="fa-solid fa-rocket"></i>' + t('Quick start', '퀵 스타트') + '</span>',
        '<a class="btn" href="' + ORG_URL + '" target="_blank" rel="noopener"><i class="fa-brands fa-github"></i>dooboostore-robotics</a></div></div>',
        '</div></section>',
      ].join('');
    }
  }

  return tagName;
};

const STYLE = [
  ':host { display: block; background: var(--bg); color: var(--text); font-family: "Pretendard", sans-serif; overflow-x: hidden; word-break: keep-all; }',
  'b { color: var(--text-strong); font-weight: 600; }',
  'code { font-family: "JetBrains Mono", monospace; }',
  'a { color: var(--accent-text); }',
  '.in { max-width: 1200px; margin: 0 auto; padding: 0 40px; }',
  '.kicker { font-size: 14px; font-weight: 600; color: var(--accent-text); margin-bottom: 12px; }',
  'h2 { font-size: 40px; font-weight: 700; letter-spacing: -0.02em; color: var(--text-strong); margin: 0 0 16px; line-height: 1.15; text-wrap: balance; }',
  '.sub { font-size: 17px; line-height: 1.7; max-width: 780px; margin: 0 0 24px; }',
  'section { padding: 96px 0; }',
  '.btn { height: 46px; padding: 0 20px; border-radius: 10px; font-weight: 600; font-size: 15px; cursor: pointer; border: 1px solid var(--line); background: var(--surface); color: var(--text-strong); display: inline-flex; align-items: center; gap: 8px; transition: background-color .15s cubic-bezier(.22,1,.36,1), border-color .15s cubic-bezier(.22,1,.36,1), transform .15s cubic-bezier(.22,1,.36,1); text-decoration: none; font-family: inherit; }',
  '.btn:hover { background: var(--surface-2); } .btn:active { transform: scale(.98); } .btn:focus-visible { outline: 2px solid var(--accent-text); outline-offset: 2px; }',
  '.btn.primary { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); } .btn.primary:hover { background: #5fcab5; border-color: #5fcab5; }',
  '.btn.ghost { background: transparent; border-color: transparent; padding: 0 8px; color: var(--text); } .btn.ghost:hover { color: var(--text-strong); background: transparent; }',
  '.cta-row { display: flex; gap: 12px; flex-wrap: wrap; align-items: center; margin-top: 32px; }',
  '.cta-row.center { justify-content: center; margin-top: 40px; }',

  // hero
  '.hero { position: relative; padding: 80px 0 96px; overflow: hidden; border-bottom: 1px solid var(--line); }',
  '.hero-in { position: relative; max-width: 1200px; margin: 0 auto; padding: 0 40px; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); gap: 48px; align-items: center; }',
  '.eyebrow { display: inline-flex; align-items: center; gap: 8px; font-size: 14px; font-weight: 500; color: var(--muted); margin-bottom: 24px; }',
  '.dot { width: 8px; height: 8px; border-radius: 50%; background: #3fb98f; }',
  'h1 { font-size: 64px; font-weight: 700; letter-spacing: -0.03em; line-height: 1.08; color: var(--text-strong); margin: 0 0 24px; text-wrap: balance; }',
  '.hl { color: var(--accent-text); }',
  '.lead { font-size: 18px; line-height: 1.7; margin: 0; max-width: 560px; }',
  '.clone { margin-top: 32px; max-width: 560px; border-radius: 12px; background: #0d1117; overflow: hidden; }',
  '.clone-head { display: flex; align-items: center; gap: 8px; padding: 8px 12px; background: #161b22; }',
  '.clone-head > span { flex: none; width: 10px; height: 10px; border-radius: 50%; background: #30363d; }',
  '.clone-head b { white-space: nowrap; margin-left: 4px; color: #8b949e; font-size: 12px; font-weight: 500; }',
  '.copy { margin-left: auto; background: none; border: 1px solid #30363d; color: #c9d1d9; border-radius: 8px; width: 30px; height: 26px; cursor: pointer; }',
  '.copy .fa-check, .copy.done .fa-copy { display: none; }',
  '.copy.done .fa-check { display: inline-flex; color: #6fd6c2; }',
  '.clone pre code { background: none; color: inherit; padding: 0; }',
  '.clone pre { margin: 0; padding: 14px 16px; color: #c9d1d9; font-family: "JetBrains Mono", monospace; font-size: 12.5px; line-height: 1.7; white-space: pre-wrap; overflow-wrap: anywhere; }',
  '.visual { position: relative; aspect-ratio: 1.05; }',
  '.win { position: absolute; border-radius: 12px; overflow: hidden; background: #0d1117; box-shadow: 0 8px 24px rgba(16, 40, 36, .12); border: 1px solid rgba(255,255,255,.08); }',
  '.win img { display: block; width: 100%; height: auto; }',
  '.bar3 { display: flex; align-items: center; gap: 6px; padding: 8px 10px; background: #161b22; }',
  '.bar3 span { width: 9px; height: 9px; border-radius: 50%; background: #30363d; }',
  '.bar3 span:nth-child(1) { background: #ff5f57; } .bar3 span:nth-child(2) { background: #febc2e; } .bar3 span:nth-child(3) { background: #28c840; }',
  '.bar3 b { margin-left: 8px; color: #8b949e; font-size: 11px; font-weight: 600; font-family: "JetBrains Mono", monospace; }',
  '.win.back { width: 72%; left: 0; top: 4%; }',
  '.win.front { width: 76%; right: 0; bottom: 6%; }',
  '.chip { position: absolute; display: inline-flex; align-items: center; gap: 8px; padding: 9px 14px; border-radius: 8px; background: var(--surface); border: 1px solid var(--line); box-shadow: 0 1px 2px rgba(16, 40, 36, .05); font-size: 12px; font-weight: 500; color: var(--text-strong); font-family: "JetBrains Mono", monospace; white-space: nowrap; }',
  '.chip i { color: var(--accent-text); font-size: 12px; }',
  '.chip .fa-circle { color: #3fb98f; font-size: 8px; }',
  '.chip.c1 { top: 0; right: 6%; }',
  '.chip.c2 { left: -2%; bottom: 30%; }',
  '.chip.c3 { right: -2%; bottom: 0; }',
  '.mascot { position: absolute; width: 22%; left: 6%; bottom: -2%; filter: drop-shadow(0 8px 12px rgba(0,0,0,.12)); }',

  // dark numbers
  '.dark { background: #0f1a18; color: #b7c6c2; }',
  '.dark h2 { color: #fff; max-width: 860px; }',
  '.dark .kicker { color: #6fd6c2; }',
  '.benches { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin-top: 28px; }',
  '.bench { display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: "n x" "b x"; gap: 12px 20px; padding: 24px; border-radius: 16px; background: #15231f; border: 1px solid #22332e; }',
  '.bn { grid-area: n; color: #e6efec; font-weight: 600; font-size: 15px; }',
  '.bars { grid-area: b; display: grid; gap: 8px; }',
  '.bar { position: relative; height: 26px; }',
  '.bar::before { content: ""; position: absolute; inset: 0 auto 0 0; width: var(--w); border-radius: 6px; animation: grow 1.2s cubic-bezier(.22,1,.36,1) both; }',
  '.bar.srf::before { background: #6fd6c2; }',
  '.bar.ros::before { background: #2b3b37; }',
  '.bar span { position: relative; padding-left: 10px; line-height: 26px; font-size: 12px; font-weight: 500; font-family: "JetBrains Mono", monospace; font-variant-numeric: tabular-nums; color: #0f1a18; white-space: nowrap; }',
  '.bar.srf span { color: #e6efec; padding-left: calc(var(--w) + 10px); }',
  '.bar.ros span { color: #b7c6c2; }',
  '@keyframes grow { from { width: 0; } }',
  '.bx { grid-area: x; align-self: center; text-align: right; font-size: 32px; font-weight: 600; color: #6fd6c2; font-variant-numeric: tabular-nums; line-height: 1; }',
  '.bx small { display: block; font-size: 12px; font-weight: 400; color: #8a9c98; margin-top: 8px; }',
  '.fine { font-size: 14px; margin: 24px 0 0; }',
  '.dark .fine a { color: #6fd6c2; }',
  '.fine.dim { color: var(--muted); }',

  // demo
  '.steps { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 24px; }',
  '.step { display: inline-flex; align-items: center; gap: 8px; height: 36px; padding: 0 12px; border-radius: 8px; background: var(--surface); border: 1px solid var(--line); font-weight: 500; font-size: 14px; color: var(--text-strong); }',
  '.step i { color: var(--muted); font-size: 13px; }',
  '.sep { color: var(--muted); font-size: 11px; }',
  '.gallery { border-radius: 16px; background: var(--surface); border: 1px solid var(--line); box-shadow: var(--shadow); padding: 12px; }',
  '.tabs { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 12px; scrollbar-width: none; }',
  '.tab { flex: none; display: inline-flex; align-items: center; gap: 8px; height: 36px; padding: 0 12px; border-radius: 8px; border: 0; background: transparent; color: var(--muted); font-weight: 500; font-size: 14px; cursor: pointer; font-family: inherit; transition: background-color .15s, color .15s; }',
  '.tab:hover { color: var(--text-strong); } .tab:focus-visible { outline: 2px solid var(--accent-text); outline-offset: 2px; }',
  '.tab.on { background: var(--surface-2); color: var(--text-strong); box-shadow: inset 0 0 0 1px var(--line); }',
  '.frame { position: relative; }',
  '.pane { display: none; margin: 0; }',
  '.pane.on { display: block; animation: fade .3s cubic-bezier(.22,1,.36,1); }',
  '@keyframes fade { from { opacity: 0; transform: translateY(6px); } }',
  '.pane img { width: 100%; height: auto; display: block; border-radius: 8px; }',
  '.pane figcaption { margin-top: 12px; font-size: 14px; color: var(--muted); padding: 0 4px; }',
  '.tui i { font-style: normal; display: inline-block; width: 1ch; overflow: hidden; vertical-align: top; } .tui i.w { width: 2ch; }',
  '.tui { margin: 0; background: #0d1117; color: #c9d1d9; border-radius: 8px; padding: 14px; font-family: "JetBrains Mono", monospace; font-size: 11px; line-height: 1.3; overflow-x: auto; }',

  // caps
  '.tint { background: var(--surface); border-top: 1px solid var(--line); border-bottom: 1px solid var(--line); }',
  '.caps { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0 32px; }',
  '@media (max-width: 960px) { .caps { grid-template-columns: repeat(2, minmax(0, 1fr)); } }',
  '@media (max-width: 600px) { .caps { grid-template-columns: 1fr; } }',
  '.cap { position: relative; text-align: left; display: grid; grid-template-columns: 20px minmax(0, 1fr); column-gap: 12px; row-gap: 4px; align-content: start; padding: 20px 40px 20px 4px; border: 0; border-bottom: 1px solid var(--line); background: transparent; cursor: pointer; font-family: inherit; color: var(--text); transition: background-color .15s; }',
  '.cap:focus-visible { outline: 2px solid var(--accent-text); outline-offset: -2px; }',
  '.cap:hover { background: var(--surface-2); }',
  '.cap > i { grid-row: span 2; justify-content: flex-start; height: 24px; color: var(--muted); font-size: 15px; }',
  '.cap b { font-size: 16px; line-height: 24px; font-weight: 600; }',
  '.cap span { font-size: 14px; line-height: 1.6; color: var(--muted); }',
  '.cap em { position: absolute; top: 24px; right: 16px; color: var(--muted); font-size: 12px; transition: transform .15s, color .15s; }',
  '.cap:hover em { transform: translateX(3px); color: var(--accent-text); }',

  // code + compare
  '.two { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 48px; align-items: start; }',
  '.two h2 { font-size: 32px; }',
  '.code { margin: 0; border-radius: 12px; background: #0d1117; padding: 20px; overflow-x: auto; }',
  '.code code { font-size: 12.5px; line-height: 1.7; background: none; }',
  '.cmp { border-radius: 12px; overflow-x: auto; border: 1px solid var(--line); background: var(--surface); }',
  'table { width: 100%; border-collapse: collapse; }',
  'th, td { padding: 12px 16px; text-align: left; font-size: 14px; border-bottom: 1px solid var(--line); vertical-align: top; }',
  'tr:last-child td { border-bottom: 0; }',
  'th { font-size: 13px; font-weight: 600; color: var(--muted); }',
  'td:first-child { font-weight: 600; color: var(--text-strong); white-space: nowrap; }',
  '.us { background: var(--accent-soft); color: var(--accent-text); font-weight: 500; }',

  // final
  '.final { padding: 48px 0 112px; }',
  '.final .in > * { min-width: 0; }',
  '.final .in { display: grid; grid-template-columns: 180px minmax(0, 1fr); gap: 40px; align-items: center; padding: 40px 48px; border-radius: 20px; background: var(--surface); border: 1px solid var(--line); max-width: 1120px; }',
  '.final img { width: 100%; }',
  '.final h2 { margin-bottom: 10px; }',
  '.final p { margin: 0; font-size: 17px; line-height: 1.7; }',
  '.final .cta-row { margin-top: 24px; }',

  // responsive
  '@media (max-width: 1080px) { .hero-in { grid-template-columns: 1fr; } .visual { max-width: 620px; width: 100%; margin: 10px auto 0; } .two { grid-template-columns: 1fr; } }',
  '@media (max-width: 860px) { .benches { grid-template-columns: 1fr; } h2 { font-size: 30px; } section { padding: 72px 0; } }',
  '@media (max-width: 640px) {',
  '  .in, .hero-in { padding: 0 20px; } .hero { padding: 44px 0 64px; }',
  '  h1 { font-size: 40px; letter-spacing: -0.02em; } .lead { font-size: 16px; }',
  '  .btn { height: 44px; padding: 0 16px; font-size: 14px; } .chip { font-size: 11px; padding: 4px 8px; }',
  '  .bench { padding: 18px; gap: 8px 12px; } .bx { font-size: 26px; }',
  '  .steps .sep { display: none; } .step { font-size: 13px; height: 32px; padding: 0 10px; }',
  '  .tui { font-size: 7px; } .code code { font-size: 11px; } td, th { padding: 10px 12px; font-size: 13px; } td:first-child { white-space: normal; }',
  '  .final .in { grid-template-columns: 1fr; text-align: center; padding: 32px 20px; margin: 0 20px; } .final img { width: 120px; margin: 0 auto; } .final .cta-row { justify-content: center; }',
  '}',
  '@media (prefers-reduced-motion: reduce) { *, *::before { animation: none !important; } }',
].join('\n');
