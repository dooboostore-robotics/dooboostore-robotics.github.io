import { Router } from '@dooboostore/core-web';
import { attribute, elementDefine, innerHtml, matchedElement, onConnectedBefore, onConnectedBodyShadow, onInitialize, eventClickDelegate } from '@dooboostore/simple-web-component';
import { GlobalStyle } from '@/styles/GlobalStyle';
import { ALL_REPOS, HOME_META, ORG_URL, SITE_URL, repoUrl } from '@/data/repos';
import { t } from '@/utils/lang';
import { TUI_DIAG } from '@/pages/tools/captures';
import hljs from 'highlight.js/lib/core';
import cpp from 'highlight.js/lib/languages/cpp';

hljs.registerLanguage('cpp', cpp);

// 첫 화면: 무엇을 하는지(그림) → 얼마나 빠른지(숫자) → 실제로 뭘 하는지(데모) → 무엇을 골라 쓰는지 → 코드 → 시작.
// 이 파일은 템플릿 리터럴 없이 문자열 연결로 쓴다.
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const CLONE = 'git clone --recursive https://github.com/dooboostore-robotics/srf-examples.git\ncd srf-examples/recycling-ws && ./build.sh\n./run-simulator-vizweb.sh        # → http://localhost:8080/';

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
  { id: 'web', icon: 'fa-globe', name: ['Web viewer', '웹 뷰어'], img: '/assets/tools/web-2d.jpg', cap: ['What the robot believes: its map, zones and markers, lidar, plan. Click to send a goal, W/A/S/D to drive.', '로봇이 믿는 세상: 지도, 구역·마커, 라이다, 경로. 눌러서 목표를 보내고 W/A/S/D 로 몹니다.'] },
  { id: '3d', icon: 'fa-cubes', name: ['3D', '3D'], img: '/assets/tools/web-3d.jpg', cap: ['The same robot in 3D with its URDF mesh and TF — in any browser, nothing to install.', '같은 로봇을 URDF 메시·TF 와 함께 3D 로 — 브라우저만 있으면 됩니다.'] },
  { id: 'diag', icon: 'fa-heart-pulse', name: ['Diagnostics', '진단'], img: '/assets/tools/web-diagnostics.jpg', cap: ['Every node, what it publishes, subscribes and serves, and whether it is healthy.', '노드마다 무엇을 발행·구독·제공하는지, 건강한지.'] },
  { id: 'data', icon: 'fa-database', name: ['Datasets', '데이터셋'], img: '/assets/tools/data-studio.jpg', cap: ['data-studio: a model drafts the boxes, a person reviews them, and the robot\'s detector trains on the result — 4,561 simulator images here.', 'data-studio: 모델이 상자를 그리고, 사람이 검토하고, 그 결과로 로봇의 검출기를 학습합니다 — 시뮬레이터 이미지 4,561 장.'] },
  { id: 'tui', icon: 'fa-terminal', name: ['TUI', 'TUI'], html: TUI_DIAG, cap: ['No screen on the robot? The terminal viewer shows the same, over SSH.', '로봇에 화면이 없어도 터미널 뷰어가 SSH 로 같은 것을 보여 줍니다.'] },
];

const CAPS: Array<{ icon: string; name: [string, string]; text: [string, string]; path: string }> = [
  { icon: 'fa-gears', name: ['Engine', '엔진'], text: ['Nodes, topics, services, actions, parameters, timers — C++20, standard library only.', '노드·토픽·서비스·액션·파라미터·타이머 — C++20, 표준 라이브러리만.'], path: '/srf-engine' },
  { icon: 'fa-network-wired', name: ['Robot to robot', '로봇과 로봇'], text: ['One address and topics cross machines and whole fleets — relayed, exactly once.', '주소 하나면 토픽이 머신과 로봇 무리를 건넙니다 — 전달되고, 딱 한 번.'], path: '/srf-engine' },
  { icon: 'fa-route', name: ['Navigation', '내비게이션'], text: ['Nav2-style planners, controllers, costmaps, behavior tree navigator.', 'Nav2 식 플래너·컨트롤러·costmap·행동 트리 내비게이터.'], path: '/package/srf-nav' },
  { icon: 'fa-map', name: ['SLAM & maps', 'SLAM · 지도'], text: ['Build a map from lidar, localize in it, mark zones and named spots.', '라이다로 지도를 만들고, 그 안에서 위치를 잡고, 구역·이름 붙은 지점을 표시.'], path: '/package/srf-cartographer' },
  { icon: 'fa-hand-back-fist', name: ['Arm', '팔'], text: ['MoveIt-style move_group, kinematics, trajectories, servo.', 'MoveIt 식 move_group, 기구학, 궤적, 서보.'], path: '/package/srf-manipulation' },
  { icon: 'fa-microchip', name: ['Hardware', '하드웨어'], text: ['ros2_control-style controllers; drivers for OpenCR, LDS-03, RealSense.', 'ros2_control 식 컨트롤러; OpenCR·LDS-03·RealSense 드라이버.'], path: '/srf-engine' },
  { icon: 'fa-cube', name: ['Simulator', '시뮬레이터'], text: ['MuJoCo worlds, a TurtleBot with an arm and a simulated RealSense — up to 100× real time.', 'MuJoCo 월드, 팔 달린 TurtleBot, 시뮬레이션 RealSense — 실시간의 100 배까지.'], path: '/package/srf-simulator' },
  { icon: 'fa-display', name: ['Viewers', '뷰어'], text: ['Web, Qt and terminal — panels come from the libraries that own the data.', '웹·Qt·터미널 — 패널은 데이터를 가진 라이브러리가 붙입니다.'], path: '/tools' },
  { icon: 'fa-record-vinyl', name: ['srf command & bag', 'srf 명령 · bag'], text: ['topic list / hz / echo, service call, MCAP record and replay.', 'topic list / hz / echo, service call, MCAP 녹화와 재생.'], path: '/tools' },
  { icon: 'fa-database', name: ['Datasets', '데이터셋'], text: ['data-studio: model-drafted boxes, reviewed by a person, exported for training.', 'data-studio: 모델이 그린 상자를 사람이 검토해 학습용으로 내보냅니다.'], path: '/tools' },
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
        '<div class="clone"><div class="clone-head"><span></span><span></span><span></span><b>' + t('no robot needed', '로봇 없어도 됩니다') + '</b><button class="copy" data-copy aria-label="copy"><i class="fa-regular fa-copy"></i><i class="fa-solid fa-check"></i></button></div><pre>' + esc(CLONE) + '</pre></div>',
        '</div>',
        '<div class="visual" aria-hidden="true">',
        '<div class="win back"><div class="bar3"><span></span><span></span><span></span><b>srf recycling sim (truth)</b></div><img src="/assets/tools/sim.jpg" alt=""></div>',
        '<div class="win front"><div class="bar3"><span></span><span></span><span></span><b>localhost:8080</b></div><img src="/assets/tools/web-2d.jpg" alt=""></div>',
        '<div class="chip c1"><i class="fa-solid fa-circle"></i>robot connected</div>',
        '<div class="chip c2"><i class="fa-solid fa-wave-square"></i>scan 10.00 Hz</div>',
        '<div class="chip c3"><i class="fa-solid fa-bolt"></i>55 µs ' + t('round trip', '왕복') + '</div>',
        '<img class="mascot" src="/assets/mascot.svg" alt="">',
        '</div></div></header>',

        // ── 2. numbers
        '<section class="dark"><div class="in">',
        '<div class="kicker">' + t('Measured, not claimed', '주장 말고 측정') + '</div>',
        '<h2>' + t('Faster than ROS 2 — on the same machine, in the same container.', 'ROS 2 보다 빠릅니다 — 같은 머신, 같은 컨테이너에서.') + '</h2>',
        '<div class="benches">' + bench + '</div>',
        '<p class="fine">' + t('Lower is better. The full table — including the row where srf loses — and a one-line re-run: ', '낮을수록 좋습니다. 지는 칸까지 포함한 전체 표와 한 줄 재측정: ') + '<a href="' + repoUrl('srf-engine') + '/blob/main/docs/benchmarks.md" target="_blank" rel="noopener">benchmarks.md</a></p>',
        '</div></section>',

        // ── 3. demo
        '<section><div class="in">',
        '<div class="kicker">' + t('A real robot, today', '오늘 돌아가는 진짜 로봇') + '</div>',
        '<h2>' + t('Say "sort the recycling". It does.', '"분리수거해" 한마디면 움직입니다.') + '</h2>',
        '<p class="sub">' + t('srf-examples ships a complete robot: it maps the room, finds cans and bottles with a camera, picks them up with its arm and drops each in the right bin. Run all of it in the simulator — these are its screens.', 'srf-examples 에는 완성된 로봇이 들어 있습니다: 방 지도를 만들고, 카메라로 캔과 병을 찾고, 팔로 집어 맞는 수거함에 넣습니다. 전부 시뮬레이터에서 돌아갑니다 — 아래가 그 화면입니다.') + '</p>',
        '<div class="steps">' + [['fa-comment', 'You say it', '말하면'], ['fa-map-location-dot', 'It plans the route', '길을 계획하고'], ['fa-eye', 'It finds the object', '물건을 찾고'], ['fa-hand-back-fist', 'It picks it up', '집어서'], ['fa-recycle', 'Into the right bin', '맞는 통에']].map(([ic, en, ko], i) => (i ? '<i class="fa-solid fa-chevron-right sep"></i>' : '') + '<span class="step"><i class="fa-solid ' + ic + '"></i>' + t(en, ko) + '</span>').join('') + '</div>',
        '<div class="gallery"><div class="tabs">' + tabs + '</div><div class="frame">' + panes + '</div></div>',
        '<div class="cta-row center"><span class="btn primary" data-path="/start"><i class="fa-solid fa-play"></i>' + t('Run this yourself', '직접 돌려 보기') + '</span><span class="btn" data-path="/tools"><i class="fa-solid fa-screwdriver-wrench"></i>' + t('Viewers & tools', '뷰어와 도구') + '</span></div>',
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
        '<pre class="code"><code class="hljs language-cpp">' + FIRST_NODE + '</code></pre></div>',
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
  'b { color: var(--text-strong); font-weight: 750; }',
  'code { font-family: "JetBrains Mono", monospace; }',
  'a { color: var(--accent-text); }',
  '.in { max-width: 1200px; margin: 0 auto; padding: 0 40px; }',
  '.kicker { font-size: 12px; font-weight: 800; letter-spacing: 2.5px; text-transform: uppercase; color: var(--accent-text); margin-bottom: 10px; }',
  'h2 { font-size: 42px; font-weight: 850; letter-spacing: -1.6px; color: var(--text-strong); margin: 0 0 18px; line-height: 1.12; }',
  '.sub { font-size: 17px; line-height: 1.7; max-width: 780px; margin: 0 0 26px; }',
  'section { padding: 96px 0; }',
  '.btn { padding: 14px 24px; border-radius: 999px; font-weight: 800; font-size: 15px; cursor: pointer; border: 1px solid var(--line); background: var(--surface); color: var(--text-strong); display: inline-flex; align-items: center; gap: 10px; transition: transform .2s, box-shadow .2s; text-decoration: none; box-shadow: var(--shadow); font-family: inherit; }',
  '.btn:hover { transform: translateY(-2px); }',
  '.btn.primary { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); box-shadow: 0 10px 30px -10px var(--accent); }',
  '.btn.ghost { background: transparent; box-shadow: none; }',
  '.cta-row { display: flex; gap: 12px; flex-wrap: wrap; margin-top: 30px; }',
  '.cta-row.center { justify-content: center; margin-top: 36px; }',

  // hero
  '.hero { position: relative; padding: 72px 0 96px; overflow: hidden;',
  '  background: radial-gradient(900px 500px at 85% 20%, var(--accent-soft), transparent 70%), radial-gradient(600px 400px at 10% 90%, var(--accent-2-soft), transparent 70%); }',
  '.hero::before { content: ""; position: absolute; inset: 0; background-image: linear-gradient(var(--line) 1px, transparent 1px), linear-gradient(90deg, var(--line) 1px, transparent 1px); background-size: 48px 48px; opacity: .35; mask-image: linear-gradient(to bottom, #000, transparent 85%); -webkit-mask-image: linear-gradient(to bottom, #000, transparent 85%); pointer-events: none; }',
  '.hero-in { position: relative; max-width: 1200px; margin: 0 auto; padding: 0 40px; display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr); gap: 48px; align-items: center; }',
  '.eyebrow { display: inline-flex; align-items: center; gap: 10px; font-size: 13px; font-weight: 800; color: var(--accent-text); background: var(--surface); border: 1px solid var(--line); border-radius: 999px; padding: 8px 16px; box-shadow: var(--shadow); margin-bottom: 26px; }',
  '.dot { width: 8px; height: 8px; border-radius: 50%; background: #3fb98f; box-shadow: 0 0 0 4px rgba(63, 185, 143, .2); animation: pulse 2s infinite; }',
  '@keyframes pulse { 50% { box-shadow: 0 0 0 8px rgba(63, 185, 143, 0); } }',
  'h1 { font-size: 66px; font-weight: 850; letter-spacing: -3px; line-height: 1.06; color: var(--text-strong); margin: 0 0 24px; }',
  '.hl { background: linear-gradient(100deg, var(--accent-text), #3fb98f); -webkit-background-clip: text; background-clip: text; color: transparent; }',
  '.lead { font-size: 18.5px; line-height: 1.7; margin: 0; max-width: 560px; }',
  '.clone { margin-top: 28px; max-width: 560px; border-radius: 16px; background: #0d1117; overflow: hidden; box-shadow: 0 20px 40px -20px rgba(0,0,0,.35); }',
  '.clone-head { display: flex; align-items: center; gap: 7px; padding: 9px 12px; background: #161b22; }',
  '.clone-head span { width: 10px; height: 10px; border-radius: 50%; background: #30363d; }',
  '.clone-head b { white-space: nowrap; margin-left: 6px; color: #8b949e; font-size: 12px; font-weight: 600; }',
  '.copy { margin-left: auto; background: none; border: 1px solid #30363d; color: #c9d1d9; border-radius: 8px; width: 30px; height: 26px; cursor: pointer; }',
  '.copy .fa-check, .copy.done .fa-copy { display: none; }',
  '.copy.done .fa-check { display: inline-flex; color: #6fd6c2; }',
  '.clone pre { margin: 0; padding: 14px 16px; color: #c9d1d9; font-family: "JetBrains Mono", monospace; font-size: 12.5px; line-height: 1.7; white-space: pre-wrap; overflow-wrap: anywhere; }',
  '.visual { position: relative; aspect-ratio: 1.05; perspective: 1400px; }',
  '.win { position: absolute; border-radius: 14px; overflow: hidden; background: #0d1117; box-shadow: 0 30px 60px -25px rgba(10, 30, 25, .55); border: 1px solid rgba(255,255,255,.08); }',
  '.win img { display: block; width: 100%; height: auto; }',
  '.bar3 { display: flex; align-items: center; gap: 6px; padding: 8px 10px; background: #161b22; }',
  '.bar3 span { width: 9px; height: 9px; border-radius: 50%; background: #30363d; }',
  '.bar3 span:nth-child(1) { background: #ff5f57; } .bar3 span:nth-child(2) { background: #febc2e; } .bar3 span:nth-child(3) { background: #28c840; }',
  '.bar3 b { margin-left: 8px; color: #8b949e; font-size: 11px; font-weight: 600; font-family: "JetBrains Mono", monospace; }',
  '.win.back { width: 72%; left: 0; top: 4%; transform: rotateY(12deg) rotateX(4deg); animation: drift 7s ease-in-out infinite; }',
  '.win.front { width: 76%; right: 0; bottom: 6%; transform: rotateY(-8deg) rotateX(3deg); animation: drift 7s ease-in-out -3.5s infinite; }',
  '@keyframes drift { 50% { translate: 0 -10px; } }',
  '.chip { position: absolute; display: inline-flex; align-items: center; gap: 8px; padding: 9px 14px; border-radius: 999px; background: var(--surface); border: 1px solid var(--line); box-shadow: var(--shadow); font-size: 13px; font-weight: 800; color: var(--text-strong); font-family: "JetBrains Mono", monospace; white-space: nowrap; }',
  '.chip i { color: var(--accent-text); font-size: 12px; }',
  '.chip .fa-circle { color: #3fb98f; font-size: 8px; }',
  '.chip.c1 { top: 0; right: 6%; animation: drift 5s ease-in-out infinite; }',
  '.chip.c2 { left: -2%; bottom: 30%; animation: drift 6s ease-in-out -2s infinite; }',
  '.chip.c3 { right: -2%; bottom: 0; animation: drift 5.5s ease-in-out -1s infinite; }',
  '.mascot { position: absolute; width: 22%; left: 6%; bottom: -2%; filter: drop-shadow(0 14px 18px rgba(0,0,0,.18)); animation: drift 3.6s ease-in-out infinite; }',

  // dark numbers
  '.dark { background: #0f1a18; color: #b7c6c2; }',
  '.dark h2 { color: #fff; max-width: 860px; }',
  '.dark .kicker { color: #6fd6c2; }',
  '.benches { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin-top: 28px; }',
  '.bench { display: grid; grid-template-columns: minmax(0, 1fr) auto; grid-template-areas: "n x" "b x"; gap: 10px 18px; padding: 22px 24px; border-radius: 20px; background: #15231f; border: 1px solid #22332e; }',
  '.bn { grid-area: n; color: #e6efec; font-weight: 750; font-size: 15px; }',
  '.bars { grid-area: b; display: grid; gap: 7px; }',
  '.bar { position: relative; height: 26px; }',
  '.bar::before { content: ""; position: absolute; inset: 0 auto 0 0; width: var(--w); border-radius: 7px; animation: grow 1.4s cubic-bezier(.2,.8,.2,1) both; }',
  '.bar.srf::before { background: linear-gradient(90deg, #3fb98f, #6fd6c2); }',
  '.bar.ros::before { background: #2b3b37; }',
  '.bar span { position: relative; padding-left: 10px; line-height: 26px; font-size: 12.5px; font-weight: 700; font-family: "JetBrains Mono", monospace; color: #0f1a18; white-space: nowrap; }',
  '.bar.srf span { color: #e6efec; padding-left: calc(var(--w) + 10px); }',
  '.bar.ros span { color: #b7c6c2; }',
  '@keyframes grow { from { width: 0; } }',
  '.bx { grid-area: x; align-self: center; text-align: center; font-size: 34px; font-weight: 850; color: #6fd6c2; letter-spacing: -1px; line-height: 1; }',
  '.bx small { display: block; font-size: 12px; font-weight: 700; color: #7d918c; letter-spacing: 0; margin-top: 4px; }',
  '.fine { font-size: 13.5px; margin: 22px 0 0; }',
  '.dark .fine a { color: #6fd6c2; }',
  '.fine.dim { color: var(--muted); }',

  // demo
  '.steps { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 26px; }',
  '.step { display: inline-flex; align-items: center; gap: 8px; padding: 10px 16px; border-radius: 999px; background: var(--surface); border: 1px solid var(--line); font-weight: 800; font-size: 14px; color: var(--text-strong); box-shadow: var(--shadow); }',
  '.step i { color: var(--accent-text); }',
  '.sep { color: var(--muted); font-size: 11px; }',
  '.gallery { border-radius: 24px; background: var(--surface); border: 1px solid var(--line); box-shadow: var(--shadow); padding: 14px; }',
  '.tabs { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 12px; scrollbar-width: none; }',
  '.tab { flex: none; display: inline-flex; align-items: center; gap: 8px; padding: 10px 16px; border-radius: 12px; border: 0; background: transparent; color: var(--muted); font-weight: 800; font-size: 14px; cursor: pointer; font-family: inherit; }',
  '.tab.on { background: var(--accent-soft); color: var(--accent-text); }',
  '.frame { position: relative; }',
  '.pane { display: none; margin: 0; }',
  '.pane.on { display: block; animation: fade .35s ease; }',
  '@keyframes fade { from { opacity: 0; transform: translateY(6px); } }',
  '.pane img { width: 100%; height: auto; display: block; border-radius: 14px; }',
  '.pane figcaption { margin-top: 12px; font-size: 14.5px; color: var(--text); padding: 0 4px; }',
  '.tui { margin: 0; background: #0d1117; color: #c9d1d9; border-radius: 14px; padding: 14px; font-family: "JetBrains Mono", monospace; font-size: 11px; line-height: 1.3; overflow-x: auto; }',

  // caps
  '.tint { background: linear-gradient(180deg, var(--surface-2), var(--bg)); }',
  '.caps { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; }',
  '@media (max-width: 960px) { .caps { grid-template-columns: repeat(2, minmax(0, 1fr)); } }',
  '@media (max-width: 600px) { .caps { grid-template-columns: 1fr; } }',
  '.cap { position: relative; text-align: left; display: flex; flex-direction: column; gap: 8px; padding: 22px 22px 24px; border-radius: 20px; background: var(--surface); border: 1px solid var(--line); box-shadow: var(--shadow); cursor: pointer; font-family: inherit; color: var(--text); transition: transform .2s, border-color .2s; }',
  '.cap:hover { transform: translateY(-3px); border-color: var(--accent); }',
  '.cap > i { display: flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: 12px; background: var(--accent-soft); color: var(--accent-text); font-size: 17px; margin-bottom: 4px; }',
  '.cap b { font-size: 17px; }',
  '.cap span { font-size: 14px; line-height: 1.6; }',
  '.cap em { position: absolute; top: 24px; right: 22px; color: var(--muted); font-size: 13px; transition: transform .2s, color .2s; }',
  '.cap:hover em { transform: translateX(3px); color: var(--accent-text); }',

  // code + compare
  '.two { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 48px; align-items: start; }',
  '.two h2 { font-size: 34px; }',
  '.code { margin: 0; border-radius: 18px; background: #0d1117; padding: 20px; overflow-x: auto; box-shadow: 0 24px 50px -28px rgba(0,0,0,.5); }',
  '.code code { font-size: 12.5px; line-height: 1.7; background: none; }',
  '.cmp { border-radius: 18px; overflow-x: auto; border: 1px solid var(--line); background: var(--surface); box-shadow: var(--shadow); }',
  'table { width: 100%; border-collapse: collapse; }',
  'th, td { padding: 13px 16px; text-align: left; font-size: 14px; border-bottom: 1px solid var(--line); vertical-align: top; }',
  'tr:last-child td { border-bottom: 0; }',
  'th { font-size: 12px; letter-spacing: 1.5px; text-transform: uppercase; color: var(--muted); }',
  'td:first-child { font-weight: 800; color: var(--text-strong); white-space: nowrap; }',
  '.us { background: var(--accent-soft); color: var(--accent-text); font-weight: 700; }',

  // final
  '.final { padding: 40px 0 110px; }',
  '.final .in > * { min-width: 0; }',
  '.final .in { display: grid; grid-template-columns: 180px minmax(0, 1fr); gap: 36px; align-items: center; padding: 44px 48px; border-radius: 32px; background: linear-gradient(120deg, var(--accent-soft), var(--accent-2-soft)); border: 1px solid var(--line); max-width: 1120px; }',
  '.final img { width: 100%; animation: drift 3.6s ease-in-out infinite; }',
  '.final h2 { margin-bottom: 10px; }',
  '.final p { margin: 0; font-size: 17px; line-height: 1.7; }',
  '.final .cta-row { margin-top: 22px; }',

  // responsive
  '@media (max-width: 1080px) { .hero-in { grid-template-columns: 1fr; } .visual { max-width: 620px; width: 100%; margin: 10px auto 0; } .two { grid-template-columns: 1fr; } }',
  '@media (max-width: 860px) { .benches { grid-template-columns: 1fr; } h2 { font-size: 32px; letter-spacing: -1px; } section { padding: 72px 0; } }',
  '@media (max-width: 640px) {',
  '  .in, .hero-in { padding: 0 20px; } .hero { padding: 44px 0 64px; }',
  '  h1 { font-size: 40px; letter-spacing: -1.6px; } .lead { font-size: 16.5px; }',
  '  .btn { padding: 12px 18px; font-size: 14px; } .chip { font-size: 11px; padding: 7px 10px; }',
  '  .bench { padding: 18px; gap: 8px 12px; } .bx { font-size: 26px; }',
  '  .steps .sep { display: none; } .step { font-size: 13px; padding: 8px 12px; }',
  '  .tui { font-size: 7px; } .code code { font-size: 11px; } td, th { padding: 10px 12px; font-size: 13px; } td:first-child { white-space: normal; }',
  '  .final .in { grid-template-columns: 1fr; text-align: center; padding: 32px 22px; margin: 0 20px; } .final img { width: 120px; margin: 0 auto; } .final .cta-row { justify-content: center; }',
  '}',
  '@media (prefers-reduced-motion: reduce) { *, *::before { animation: none !important; } }',
].join('\n');
