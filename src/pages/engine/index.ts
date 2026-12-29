import { basePage } from '@/pages/BasePage';
import { elementDefine, eventClickDelegate, matchedElement, onConnectedBodyShadow, onDisconnected } from '@dooboostore/simple-web-component';
import { GlobalStyle } from '@/styles/GlobalStyle';
import { PageStyle } from '@/styles/PageStyle';
import { ENGINE_META, repoUrl } from '@/data/repos';
import { t } from '@/utils/lang';
import { withCopy } from '@/utils/copy';
import { hl } from '@/utils/highlight';
import { NET_STYLE, netHtml, pluginHtml, securityHtml } from './net';

// srf-engine 소개: 큰 그림(누르면 아래 놀이터의 그 개념으로) + 개념별로 직접 눌러 보는 놀이터 + 실행 모델 · 여러 프로세스 · ROS 2 대응.
// 내용은 srf-engine docs/README.md (Engine Guide) 기준 — 문서가 바뀌면 같이 고칠 것.
// 이 파일은 템플릿 리터럴 없이 문자열 연결로 쓴다.

type P = [number, number];
const code = (lines: string[]) => hl(lines.join('\n'), 'cpp');
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// SVG 조각 — 라벨은 코드 이름이라 언어와 무관
const box = (id: string, x: number, y: number, w: number, h: number, title: string, sub = '', cls = '') =>
  '<g class="nd ' + cls + '" data-node="' + id + '" transform="translate(' + x + ' ' + y + ')">' +
  '<rect width="' + w + '" height="' + h + '" rx="14"/>' +
  '<text class="t" x="' + w / 2 + '" y="' + (sub ? h / 2 - 3 : h / 2 + 5) + '">' + esc(title) + '</text>' +
  (sub ? '<text class="s" data-sub="' + id + '" x="' + w / 2 + '" y="' + (h / 2 + 15) + '">' + esc(sub) + '</text>' : '') +
  '</g>';
const ln = (a: P, b: P, cls = '', id = '') =>
  '<line class="ln ' + cls + '"' + (id ? ' data-line="' + id + '"' : '') + ' x1="' + a[0] + '" y1="' + a[1] + '" x2="' + b[0] + '" y2="' + b[1] + '"/>';
const lbl = (x: number, y: number, s: string, cls = '') => '<text class="lb ' + cls + '" x="' + x + '" y="' + y + '">' + esc(s) + '</text>';

// 놀이터 좌표 (각 무대 viewBox 0 0 640 320)
const TP = { pub: [140, 155] as P, chIn: [250, 155] as P, chOut: [390, 155] as P, slam: [500, 58] as P, viewer: [500, 158] as P, late: [500, 273] as P };
const SP = { caller: [140, 150] as P, reg: [250, 150] as P, regOut: [390, 140] as P, handler: [480, 72] as P, regDown: [320, 190] as P, peer: [320, 240] as P, peerOut: [380, 265] as P, remote: [480, 252] as P };
const AP = { c1: [150, 112] as P, s1: [470, 112] as P, c2: [150, 152] as P, s2: [470, 152] as P, c3: [150, 192] as P, s3: [470, 192] as P };
const PP = { viewer: [150, 70] as P, talker: [250, 140] as P, tOut: [390, 175] as P, events: [470, 228] as P };
const MP = { timer: [160, 155] as P, strandIn: [250, 155] as P, strandOut: [390, 155] as P, cb: [480, 155] as P };

const QOS: Record<string, { depth: number; latch: boolean; name: string }> = {
  DEFAULT: { depth: 10, latch: false, name: 'QOS_DEFAULT' },
  SENSOR_DATA: { depth: 5, latch: false, name: 'QOS_SENSOR_DATA' },
  COMMAND: { depth: 1, latch: false, name: 'QOS_COMMAND' },
  LATCHED: { depth: 1, latch: true, name: 'QOS_LATCHED' },
};

const STAGES: Record<string, string> = {
  topic:
    ln(TP.pub, TP.chIn) + ln(TP.chOut, TP.slam) + ln(TP.chOut, TP.viewer) + ln(TP.chOut, TP.late, 'off', 'late') +
    box('t-lidar', 20, 125, 120, 60, 'lidar', 'publish(scan)') +
    box('t-chan', 250, 120, 140, 70, 'scan', 'QOS_DEFAULT', 'chan') +
    box('t-slam', 500, 30, 120, 56, 'slam', 'waiting') +
    box('t-viewer', 500, 130, 120, 56, 'viewer', 'waiting') +
    box('t-late', 500, 245, 120, 56, 'map_saver', 'not subscribed', 'off') +
    Array.from({ length: 10 }, (_, i) => '<rect class="q" data-q="' + i + '" x="' + (500 + i * 12) + '" y="192" width="9" height="9" rx="2"/>').join('') +
    '<text class="lb" data-sub="t-drop" x="560" y="225">queue 0 · dropped 0</text>' +
    lbl(195, 145, 'shared_ptr<const T>'),
  service:
    ln(SP.caller, SP.reg) + ln(SP.regOut, SP.handler, '', 'local') + ln(SP.regDown, SP.peer, 'off', 'r1') + ln(SP.peerOut, SP.remote, 'off', 'r2') +
    box('s-caller', 20, 120, 120, 60, 'viewer', 'call_service') +
    box('s-reg', 250, 120, 140, 70, 'enable', 'ServiceRegistry', 'chan') +
    box('s-handler', 480, 40, 140, 64, 'collision_monitor', 'enabled_ = false') +
    box('s-peer', 260, 240, 120, 50, 'PeerNetwork', 'TCP', 'off') +
    box('s-remote', 480, 220, 140, 64, 'collision_monitor', 'other process', 'off') +
    lbl(195, 140, 'SetBoolRequest'),
  action:
    ln(AP.c1, AP.s1) + ln(AP.c2, AP.s2) + ln(AP.c3, AP.s3) +
    box('a-client', 20, 120, 130, 64, 'viewer', 'ActionClient') +
    box('a-server', 470, 120, 150, 64, 'navigate', 'ActionServer') +
    lbl(310, 104, 'navigate/send_goal  (service)') + lbl(310, 144, 'navigate/cancel_goal  (service)') + lbl(310, 184, 'navigate/_action/event  (topic, KEEP_ALL)') +
    '<rect class="bar-bg" x="470" y="198" width="150" height="10" rx="5"/><rect class="bar" data-bar x="470" y="198" width="0" height="10" rx="5"/>' +
    '<text class="lb" data-sub="a-queue" x="545" y="232">queue 0</text>',
  param:
    ln(PP.viewer, PP.talker) + ln(PP.tOut, PP.events) +
    box('p-viewer', 20, 40, 130, 60, 'viewer', 'set_parameters') +
    box('p-talker', 250, 120, 140, 70, 'talker', 'rate = 10.0') +
    box('p-events', 470, 200, 150, 56, 'parameter_events', 'topic', 'chan') +
    lbl(205, 95, 'talker/set_parameters') + lbl(470, 120, 'validator: hz > 0') + lbl(470, 140, 'scan_topic: read-only'),
  timer:
    ln(MP.timer, MP.strandIn) + ln(MP.strandOut, MP.cb) +
    box('m-timer', 20, 120, 140, 70, 'TimerManager', 'period 1.0 s') +
    box('m-strand', 250, 125, 140, 60, 'talker queue', 'Strand') +
    box('m-cb', 480, 120, 140, 70, 'tick()', 'calls 0 · missed 0'),
};

type Tab = { id: string; icon: string; name: [string, string]; lead: [string, string]; points: Array<[string, string]>; controls: string; code: string; ros: string };

const btn = (act: string, en: string, ko: string, cls = '') => '<button class="b ' + cls + '" data-act="' + act + '">' + t(en, ko) + '</button>';

const TABS: Tab[] = [
  {
    id: 'topic', icon: 'fa-tower-broadcast', name: ['Topic', '토픽'],
    lead: ['A named channel. Publishers send, every subscriber gets the same <code>shared_ptr&lt;const T&gt;</code> — no copies, however many subscribers.',
      '이름 붙은 통로. 발행자가 보내면 모든 구독자가 같은 <code>shared_ptr&lt;const T&gt;</code> 를 받습니다 — 구독자가 몇이든 복사 없음.'],
    points: [
      ['Each subscription has a queue of <b>depth</b> messages. When it overflows, <b>the oldest is dropped</b> (<code>dropped()</code>). Try a slow viewer with <code>QOS_COMMAND</code>.', '구독마다 <b>depth</b> 만큼의 큐가 있고, 넘치면 <b>가장 오래된 것부터 버립니다</b>(<code>dropped()</code>). 느린 viewer 를 켜고 <code>QOS_COMMAND</code> 로 바꿔 보세요.'],
      ['<b>Latched</b> (<code>QOS_LATCHED</code>): the channel remembers the last message and hands it to a late subscriber — the subscriber must be latched too. Maps and robot models use it.', '<b>Latch</b>(<code>QOS_LATCHED</code>): 통로가 마지막 메시지를 기억했다가 늦게 온 구독자에게 줍니다 — 구독 쪽도 latch 여야 합니다. 지도·로봇 모델이 이걸 씁니다.'],
      ['A topic\'s type is fixed by the first use; a different type throws.', '토픽의 타입은 처음 쓴 타입으로 고정되고, 다른 타입이면 예외입니다.'],
    ],
    controls:
      '<div class="row">' + btn('topic-pub', 'Publish', '발행', 'primary') + btn('topic-auto', 'Auto publish', '자동 발행') + btn('topic-slow', 'Slow viewer', '느린 viewer') + btn('topic-late', 'map_saver subscribes', 'map_saver 구독') + '</div>' +
      '<div class="row chips">' + Object.keys(QOS).map(k => '<button class="chip' + (k === 'DEFAULT' ? ' on' : '') + '" data-act="qos-' + k + '">' + QOS[k].name + '</button>').join('') + '</div>',
    code: code([
      'scan_pub_ = create_publisher<srf_engine::msgs::LaserScan>("scan", srf_engine::QOS_SENSOR_DATA);',
      'scan_pub_.publish(scan);                       // one shared_ptr<const T> for everyone',
      '',
      'subscribe<srf_engine::msgs::LaserScan>("scan", [this](const srf_engine::msgs::LaserScan& scan) {',
      '  on_scan(scan);                               // runs on this node\'s queue, one at a time',
      '}, srf_engine::QOS_SENSOR_DATA);',
    ]),
    ros: 'rclcpp::Publisher / create_subscription · rclcpp::QoS',
  },
  {
    id: 'service', icon: 'fa-right-left', name: ['Service', '서비스'],
    lead: ['A synchronous request → response. One server per name. The handler runs <b>on the caller\'s thread</b>, so a service may call another service without deadlock.',
      '동기 요청 → 응답. 이름 하나에 서버 하나. 핸들러는 <b>부른 쪽 스레드</b>에서 돌아서, 서비스 안에서 다른 서비스를 불러도 교착되지 않습니다.'],
    points: [
      ['No local server? The call goes to a peer process over the PeerNetwork (matched by request_id, 5 s timeout by default). Node code is the same.', '이 프로세스에 서버가 없으면 PeerNetwork 로 다른 프로세스에 갑니다(request_id 로 짝짓기, 기본 5 초 제한). 노드 코드는 같습니다.'],
      ['Nowhere at all: <code>ServiceNotFoundError</code>. Wrong request/response types: <code>ServiceTypeError</code>.', '어디에도 없으면 <code>ServiceNotFoundError</code>, 요청·응답 타입이 다르면 <code>ServiceTypeError</code>.'],
      ['Long work belongs in an action, not a service.', '오래 걸리는 일은 서비스가 아니라 액션으로.'],
      ['Listen to <code>&lt;service&gt;/_service_event</code> to see who called it, when, and what came back. Nothing is sent while nobody listens. A service that handles a secret can be declared to show only the caller and the time.', '<code>&lt;서비스&gt;/_service_event</code>를 들으면 누가 언제 불렀고 무엇이 돌아왔는지 보입니다. 듣는 쪽이 없으면 아무것도 보내지 않습니다. 비밀을 다루는 서비스는 부른 쪽과 시각만 보이게 선언할 수 있습니다.'],
    ],
    controls: '<div class="row">' + btn('svc-true', 'Call enable(true)', 'enable(true) 호출', 'primary') + btn('svc-false', 'Call enable(false)', 'enable(false) 호출') + btn('svc-missing', 'Call a missing service', '없는 서비스 호출') + btn('svc-remote', 'Server in another process', '서버를 다른 프로세스로') + '</div>',
    code: code([
      'create_service<srf_engine::msgs::SetBoolRequest, srf_engine::msgs::SetBoolResponse>(',
      '    "enable", [this](const srf_engine::msgs::SetBoolRequest& request) {',
      '      enabled_ = request.data;                 // runs on the caller\'s thread',
      '      return srf_engine::msgs::SetBoolResponse{true, "ok"};',
      '    });',
      '',
      'auto response = call_service<srf_engine::msgs::SetBoolRequest,',
      '                             srf_engine::msgs::SetBoolResponse>("enable", {true});',
    ]),
    ros: 'create_service / create_client (async in rclcpp, synchronous here)',
  },
  {
    id: 'action', icon: 'fa-flag-checkered', name: ['Action', '액션'],
    lead: ['A long task: <b>Goal → Feedback → Result</b>, and it can be canceled. Built from two services and one topic, so it works across processes too.',
      '오래 걸리는 일: <b>Goal → Feedback → Result</b>, 취소할 수 있습니다. 서비스 두 개와 토픽 하나로 만들어져 프로세스를 넘어서도 똑같이 됩니다.'],
    points: [
      ['A server runs <b>one goal at a time</b>. A new goal waits at the back of the queue — no preemption.', '서버는 <b>한 번에 goal 하나</b>. 새 goal 은 큐 뒤에서 기다립니다 — 끼어들기 없음.'],
      ['Cancel is <b>cooperative</b>: it only sets a flag; <code>execute</code> checks <code>is_cancel_requested()</code> and returns. A goal canceled before it starts never runs.', '취소는 <b>협조적</b>: 깃발만 세우고 <code>execute</code> 가 <code>is_cancel_requested()</code> 를 보고 끝냅니다. 시작 전에 취소한 goal 은 아예 돌지 않습니다.'],
      ['The GoalCallback can reject a goal; an exception in <code>execute</code> ends it as Aborted.', 'GoalCallback 이 goal 을 거절할 수 있고, <code>execute</code> 에서 예외가 나면 Aborted 로 끝납니다.'],
    ],
    controls:
      '<div class="row">' + btn('act-send', 'Send goal', 'goal 보내기', 'primary') + btn('act-cancel', 'Cancel', '취소') + btn('act-empty', 'Send an empty goal', '빈 goal 보내기') + btn('act-throw', 'Throw in execute', 'execute 에서 예외') + '</div>' +
      '<div class="row chips states">' + ['Accepted', 'Rejected', 'Succeeded', 'Canceled', 'Aborted'].map(s => '<span class="chip" data-state="' + s + '">' + s + '</span>').join('') + '</div>',
    code: code([
      'srf_engine::ActionServer<Goal, Feedback, Result> server(context, "navigate",',
      '    [](srf_engine::ServerGoalHandle<Goal, Feedback>& handle) {',
      '      for (int i = 0; i < 10; ++i) {',
      '        if (handle.is_cancel_requested()) return Result{"stopped"};',
      '        handle.publish_feedback(Feedback{std::to_string(i)});',
      '      }',
      '      return Result{"done"};',
      '    },',
      '    [](const Goal& goal) { return !goal.data.empty(); });   // false = reject',
      '',
      'auto handle = client.send_goal(Goal{"go"}, [](const Feedback& f) { /* progress */ });',
      'srf_engine::ActionResult outcome = handle->result(5.0);',
    ]),
    ros: 'rclcpp_action::Server / Client (same goal · feedback · result · cancel)',
  },
  {
    id: 'param', icon: 'fa-sliders', name: ['Parameter', '파라미터'],
    lead: ['A declared setting with a default, a validator and a change callback. Every node gets the ROS 2 parameter services, so a viewer or another process can change it while the robot runs.',
      '기본값·검사기·변경 콜백이 있는 설정값. 모든 노드에 ROS 2 와 같은 파라미터 서비스가 붙어서, 로봇이 도는 중에 뷰어나 다른 프로세스가 바꿀 수 있습니다.'],
    points: [
      ['<code>set</code> order: declared? → read-only? → same type? → validator → store → <code>on_change</code> → <code>parameter_events</code>.', '<code>set</code> 순서: 선언됐나 → 읽기 전용인가 → 같은 타입인가 → 검사기 → 저장 → <code>on_change</code> → <code>parameter_events</code>.'],
      ['A set value takes effect or is refused with a reason. Tuning values (rates, limits, gains) apply live; wiring fixed at startup (topic and frame names, plugins, file paths) is declared <code>read_only</code>, as in ROS 2.', '바꾼 값은 바로 적용되거나, 이유와 함께 거절됩니다. 주기·한계·게인 같은 조정값은 즉시 반영되고, 켤 때 정하는 연결(토픽·프레임 이름, 플러그인, 파일 경로)은 ROS 2 처럼 <code>read_only</code> 로 선언합니다.'],
      ['Built-in nodes follow it: mux timeouts and priorities, <code>controller_manager</code> <code>update_rate</code> and the diagnostics period change at runtime; their topic and joint wiring is read-only.', '내장 노드도 그렇게 합니다: mux 의 timeout·priority, <code>controller_manager</code> 의 <code>update_rate</code>, 진단 주기는 도는 중에 바뀌고, 토픽·조인트 연결은 읽기 전용입니다.'],
      ['Initial values: code default, then the node constructor, then <code>Context::Options::parameters</code> (highest).', '초기값: 코드 기본값 → 노드 생성자 → <code>Context::Options::parameters</code>(가장 우선).'],
      ['<code>on_change</code> runs on the thread that called <code>set</code> — outside the node\'s queue.', '<code>on_change</code> 는 <code>set</code> 을 부른 스레드에서 돕니다 — 노드 큐 밖.'],
    ],
    controls: '<div class="row">' + btn('par-5', 'rate = 5', 'rate = 5', 'primary') + btn('par-20', 'rate = 20', 'rate = 20') + btn('par-0', 'rate = 0', 'rate = 0') + btn('par-neg', 'rate = -3', 'rate = -3') + btn('par-ro', 'scan_topic = "lidar"', 'scan_topic = "lidar"') + '</div>',
    code: code([
      'rate_ = declare_parameter<double>("rate", 10.0,',
      '    [](double hz) { return hz > 0.0; },                          // validator',
      '    [this](double hz) { logger().info("rate=%.1f", hz); });     // on_change',
      'rate_.value();                                                  // always current',
      '',
      'auto topic = declare_parameter<std::string>("scan_topic", "scan",',
      '    msgs::rcl_interfaces::ParameterDescriptor{.description = "input scan", .read_only = true});',
      '',
      '// from anywhere, also another process:',
      'call_service<SetParametersRequest, SetParametersResponse>("talker/set_parameters", request);',
    ]),
    ros: 'declare_parameter · set_parameters · parameter_events',
  },
  {
    id: 'timer', icon: 'fa-stopwatch', name: ['Timer', '타이머'],
    lead: ['A periodic callback on the node\'s queue. One scheduler thread for all timers; with simulated time, timers fire exactly when the simulator advances the clock.',
      '노드 큐에서 도는 주기 콜백. 모든 타이머에 스케줄러 스레드 하나, 시뮬레이션 시간이면 시뮬레이터가 시계를 넘길 때 정확히 울립니다.'],
    points: [
      ['<b>A timer never overlaps itself.</b> If the callback runs longer than the period, the next ticks are skipped and counted in <code>missed()</code> — the phase is kept.', '<b>타이머는 자기 자신과 겹치지 않습니다.</b> 콜백이 주기보다 길면 다음 틱은 건너뛰고 <code>missed()</code> 에 셉니다 — 위상은 유지.'],
      ['Subscription and timer callbacks of one node never run at once, so the node needs no locks.', '한 노드의 구독·타이머 콜백은 동시에 돌지 않아서 락이 필요 없습니다.'],
    ],
    controls:
      '<div class="row">' + btn('tim-run', 'Start', '시작', 'primary') + btn('tim-long', 'Callback slower than the period', '주기보다 느린 콜백') + '</div>' +
      '<div class="row chips">' + ['0.5', '1.0', '2.0'].map(p => '<button class="chip' + (p === '1.0' ? ' on' : '') + '" data-act="period-' + p + '">' + p + ' s</button>').join('') + '</div>',
    code: code([
      'timer_ = create_timer(0.1, [this] { tick(); });   // every 0.1 s, on the node\'s queue',
      'timer_.calls(); timer_.missed(); timer_.period();',
      '',
      'auto clock = std::make_shared<srf_engine::SimulatedTimeSource>();',
      'options.time_source = clock;                      // like ROS use_sim_time',
      'clock->advance(0.01);                             // due timers run right here',
    ]),
    ros: 'create_wall_timer · use_sim_time',
  },
];

// 큰 그림 — 상자를 누르면 그 개념의 놀이터로 (data-goto)
const OVERVIEW =
  '<svg class="overview" viewBox="0 0 960 330" role="img" aria-label="srf-engine overview">' +
  '<rect class="ctx" x="20" y="100" width="920" height="215" rx="22"/>' + lbl(48, 128, 'Context  — one per process, shared by its nodes', 'ctx-l') +
  box('o-app', 20, 16, 200, 60, 'App', 'creates Context · owns nodes') +
  '<g data-goto="peer">' + box('o-peer', 700, 16, 240, 60, 'PeerNetwork (optional)', 'TCP to other srf processes', 'dash link') + '</g>' +
  ln([120, 76], [120, 100]) + ln([820, 76], [820, 100], 'dash') +
  box('o-n1', 48, 148, 170, 44, 'lidar : Node') + box('o-n2', 48, 204, 170, 44, 'slam : Node') + box('o-n3', 48, 260, 170, 44, 'viewer : Node') +
  '<path class="ln brace" d="M232 160 C 262 160, 262 226, 292 226 C 262 226, 262 292, 232 292"/>' +
  [['topic', 'TopicRegistry', 'name → channel', 310, 150], ['service', 'ServiceRegistry', 'name → handler', 520, 150], ['action', 'Actions', '2 services + 1 topic', 730, 150],
   ['executor', 'Executor', 'worker pool + strands', 310, 236], ['param', 'ParameterManager', 'per-node parameters', 520, 236], ['timer', 'TimerManager', 'real / simulated time', 730, 236]]
    .map(([k, a, b, x, y]) => '<g data-goto="' + k + '">' + box('o-' + k, x as number, y as number, 190, 62, a as string, b as string, 'link') + '</g>').join('') +
  '</svg>';

const EXECUTOR =
  '<svg viewBox="0 0 760 250" role="img" aria-label="executor and strands">' +
  ['lidar', 'slam', 'viewer'].map((n, i) => {
    const y = 30 + i * 72;
    return box('e-' + n, 20, y, 120, 48, n + ' queue', 'Strand') +
      Array.from({ length: 3 - i % 2 }, (_, k) => '<rect class="q full" x="' + (150 + k * 14) + '" y="' + (y + 19) + '" width="10" height="10" rx="2"/>').join('') +
      ln([196, y + 24], [300, 125]);
  }).join('') +
  box('e-exec', 300, 95, 170, 60, 'Executor queue', 'one task per strand') +
  [0, 1, 2].map(i => box('e-w' + i, 590, 40 + i * 62, 150, 44, 'worker ' + (i + 1)) + ln([470, 125], [590, 62 + i * 62])).join('') +
  '</svg>';


const HWP: Record<string, P> = {
  lds: [160, 65], sensorIn: [225, 69], sensorOut: [385, 69], scanIn: [450, 69], scanOut: [560, 69], slam: [620, 69],
  imuIn: [225, 135], imuOut: [385, 135], imuT: [450, 135],
  board: [160, 275], ctlIn: [225, 275], ctlOut: [385, 275],
  jsb: [440, 217], dd: [440, 261], jtc: [440, 305], fwd: [440, 349],
  jsbOut: [570, 217], ddOut: [570, 261], jtcOut: [570, 305], fwdOut: [570, 349],
  js: [610, 217], ddR: [610, 261], traj: [610, 305], arm: [610, 349],
};
const HW_SVG =
  '<svg data-stage="hw" viewBox="0 0 760 380" role="img" aria-label="hardware, sensor and control layers">' +
  '<rect class="ctx" x="210" y="14" width="190" height="160" rx="18"/>' + lbl(222, 34, 'devices() · sensors', 'ctx-l') +
  '<rect class="ctx" x="210" y="190" width="190" height="180" rx="18"/>' + lbl(222, 210, 'devices() · controls', 'ctx-l') +
  ln(HWP.lds, HWP.sensorIn) + ln(HWP.sensorOut, HWP.scanIn) + ln(HWP.scanOut, HWP.slam) + ln(HWP.board, HWP.ctlIn) + ln(HWP.board, HWP.imuIn) + ln(HWP.imuOut, HWP.imuT) +
  (['jsb', 'dd', 'jtc', 'fwd'] as const).map(k => ln(HWP.ctlOut, HWP[k]) + ln(HWP[k + 'Out'], [610, HWP[k][1]])).join('') +
  box('hw-lds', 20, 40, 140, 50, 'LDS-03', 'Hardware') +
  box('hw-sensor', 225, 44, 160, 50, 'Lds03Sensor', 'Sensor · read()') +
  box('hw-scan', 450, 44, 110, 50, 'scan', 'topic', 'chan') +
  box('hw-slam', 620, 44, 120, 50, 'slam · nav') +
  box('hw-imu', 225, 110, 160, 50, 'OpenCrImuSensor', 'Sensor · read()') +
  box('hw-imut', 450, 116, 110, 38, 'imu', 'topic', 'chan') +
  box('hw-board', 20, 250, 140, 50, 'OpenCR', 'Hardware') +
  lbl(90, 322, 'one board, two roles') +
  box('hw-control', 225, 250, 160, 50, 'OpenCrControl', 'Control') +
  lbl(305, 328, 'state: wheel/position') + lbl(305, 346, 'command: wheel/velocity') +
  box('hw-jsb', 440, 200, 130, 34, 'JSB') + box('hw-dd', 440, 244, 130, 34, 'DiffDrive') +
  box('hw-jtc', 440, 288, 130, 34, 'JTC') + box('hw-fwd', 440, 332, 130, 34, 'Forward', '', 'off') +
  box('hw-js', 610, 200, 140, 34, 'joint_states', '', 'chan') + box('hw-ddr', 610, 244, 140, 34, 'cmd_vel / odom', '', 'chan') +
  box('hw-traj', 610, 288, 140, 34, 'trajectory', '', 'chan') + box('hw-arm', 610, 332, 140, 34, 'arm_command', '', 'chan') +
  '</svg>';
const HW_CODE = code([
  '// lds03_srf::Lds03Node — a driver node registers its sensor',
  'device_.start();                                     // Hardware: serial link + reader thread',
  'sensor_ = std::make_unique<Lds03Sensor>(context, device_, "scan", "base_scan");',
  'context.devices().add(*sensor_, name(), 0.1);       // read() every 0.1 s → publishes scan',
  '',
  '// opencr_srf::OpenCrNode — the board is a Control (wheels) and a Sensor (IMU)',
  'context.devices().add(*control_, name() + "/control", 0.02, 0.02);  // read / write periods',
  'context.devices().add(*imu_, name() + "/imu", 0.02);',
  '',
  '// controllers run between read and write',
  'auto cm = std::make_unique<srf_control::ControllerManagerNode>(context, "controller_manager", params, control);',
  'context.devices().set_control_hook([&](double t, double p) { cm->update(t, p); }, 0.01);',
  'context.devices().start();',
]);
const HW_CARDS: Card[] = [
  { title: ['Hardware — the device link', 'Hardware — 장치와의 연결'], body: ['<code>start</code> · <code>stop</code> (its reader thread), <code>connect</code> · <code>disconnect</code>, <code>is_connected</code>. One per serial port, USB device or camera. Knows nothing about topics.', '<code>start</code> · <code>stop</code>(읽기 스레드), <code>connect</code> · <code>disconnect</code>, <code>is_connected</code>. 시리얼 포트·USB 장치·카메라마다 하나. 토픽은 모릅니다.'] },
  { title: ['Sensor — read, then publish', 'Sensor — 읽고 발행'], body: ['<code>read(time, period)</code> pulls from a Hardware and publishes. <code>context.devices()</code> runs each at its own period — on simulated time, at the same simulated instant at any speed.', '<code>read(time, period)</code> 가 Hardware 에서 꺼내 발행합니다. <code>context.devices()</code> 가 센서마다 제 주기로 — 시뮬레이션 시간이면 배속과 상관없이 같은 시각에 — 돌립니다.'] },
  { title: ['Control — named values', 'Control — 이름 붙은 값'], body: ['<b>State</b> (<code>joint/position</code>) and <b>command</b> (<code>joint/velocity</code>) interfaces. <code>read()</code> device → state, <code>write()</code> command → device, in a loop of their own in <code>context.devices()</code>: a slow camera does not hold up the arm.', '<b>state</b>(<code>joint/position</code>)와 <b>command</b>(<code>joint/velocity</code>) interface. <code>read()</code> 장치 → state, <code>write()</code> command → 장치. <code>context.devices()</code> 안에서 센서와 따로 돌아, 느린 카메라가 팔을 늦추지 않습니다.'] },
  { title: ['Controllers — between read and write', '컨트롤러 — read 와 write 사이'], body: ['In <code>ControllerManagerNode</code> (the srf-control repo): JointStateBroadcaster → <code>joint_states</code>, DiffDrive <code>cmd_vel</code> → wheels + <code>odom</code>, JointTrajectory, ForwardCommand. ros2_control type names.', '<code>ControllerManagerNode</code>(srf-control 저장소) 안에: JointStateBroadcaster → <code>joint_states</code>, DiffDrive <code>cmd_vel</code> → 바퀴 + <code>odom</code>, JointTrajectory, ForwardCommand. ros2_control 과 같은 타입 이름.'] },
  { title: ['Claims', '점유'], body: ['Two active controllers cannot command the same interface. Switch with stop + start in one <code>switch_controller</code> request.', '활성 컨트롤러 둘이 같은 interface 에 명령할 수 없습니다. <code>switch_controller</code> 한 요청에 stop + start 를 함께.'] },
  { title: ['One device, two roles', '장치 하나, 역할 둘'], body: ['A Hardware is not a Sensor or a Control; they hold a reference to it. So there is no hardware manager: the driver node owns the device. The OpenCR board is one serial link that drives the wheels and carries an IMU, so <code>OpenCrNode</code> registers <code>OpenCrControl</code> (wheels) and <code>OpenCrImuSensor</code> (Sensor → <code>imu</code>) on the same device.', '하드웨어 매니저는 따로 없고, 장치는 드라이버 노드가 갖습니다. Hardware 는 Sensor 도 Control 도 아니고, 둘이 Hardware 를 참조합니다. OpenCR 보드는 시리얼 연결 하나로 바퀴도 돌리고 IMU 도 실어서, <code>OpenCrNode</code> 가 같은 장치에 <code>OpenCrControl</code>(바퀴)과 <code>OpenCrImuSensor</code>(Sensor → <code>imu</code>)를 함께 등록합니다.'] },
  { title: ['Drivers you can switch off and on', '켜고 끄는 드라이버'], body: ['The drivers of the LDS-03, RealSense, Pi camera, iPhone, Android and OpenArm are <code>LifecycleNode</code>s, with the states of ROS 2. A sensor is active once its first data comes, inactive while it is unplugged, and active again when it is back. Switch it off with <code>lds03/change_state</code> and it stays off until you switch it on.', 'LDS-03 · RealSense · Pi 카메라 · iPhone · Android · OpenArm 드라이버는 ROS 2 와 같은 상태를 가진 <code>LifecycleNode</code> 입니다. 센서는 첫 데이터가 오면 active, 뽑히면 inactive, 돌아오면 다시 active. <code>lds03/change_state</code> 로 끄면, 다시 켤 때까지 꺼져 있습니다.'] },
  { title: ['E-STOP and E-PAUSE', 'E-STOP 과 E-PAUSE'], body: ['Every Hardware can take <code>e_stop(level)</code>. <b>E-STOP</b> (0) takes the torque away: the arm falls. <b>E-PAUSE</b> (1) keeps it: the robot stands where it is. The lock sits below every node, so no command reaches a motor until the reset. For OpenCR and OpenArm; <code>EStopNode</code> offers it to the viewers.', 'Hardware 는 <code>e_stop(level)</code> 을 받습니다. <b>E-STOP</b>(0)은 토크를 풉니다: 팔이 떨어집니다. <b>E-PAUSE</b>(1)는 토크를 쥔 채 그 자리에 섭니다. 잠금이 모든 노드보다 아래에 있어, 풀 때까지 어떤 명령도 모터에 닿지 않습니다. OpenCR 과 OpenArm 에서 되고, <code>EStopNode</code> 가 뷰어에 내줍니다.'] },
  { title: ['Driver nodes register themselves', '드라이버 노드가 알아서 등록'], body: ['<code>Lds03Node</code>, <code>OpenCrNode</code>, <code>RealSenseNode</code> add their Sensor / Control when created and remove them when destroyed. Swap them for the simulator; the rest stays.', '<code>Lds03Node</code>, <code>OpenCrNode</code>, <code>RealSenseNode</code> 가 생성될 때 Sensor / Control 을 등록하고 소멸할 때 뺍니다. 시뮬레이터로 바꿔도 나머지는 그대로.'] },
];

// ── 참조: QoS 프로필 · 파라미터 설명자 · 메시지 타입 (srf-engine include/srf_engine/qos.hpp · parameter.hpp · msgs.hpp)
const QOS_ROWS: Array<[string, string, string, [string, string], string]> = [
  ['QOS_DEFAULT', '10', 'Volatile', ['Most topics', '대부분의 토픽'], 'rmw_qos_profile_default'],
  ['QOS_SENSOR_DATA', '5', 'Volatile', ['scan, images, point clouds: a slow reader skips to the newest', 'scan · 영상 · 점구름: 느린 쪽은 최신으로 건너뜀'], 'rmw_qos_profile_sensor_data'],
  ['QOS_COMMAND', '1', 'Volatile', ['arm commands: only the latest counts', '팔 명령: 마지막 것만 의미 있음'], 'srf only'],
  ['QOS_CMD_VEL', '1', 'Volatile', ['cmd_vel, cmd_vel_teleop: only the latest, and dropped once older than 0.3 s (lifespan)', 'cmd_vel · cmd_vel_teleop: 마지막 것만, 0.3 초 넘게 늦으면 버림 (lifespan)'], 'srf only'],
  ['QOS_LATCHED', '1', 'TransientLocal', ['map, robot_description: a late subscriber still gets the last one', 'map · robot_description: 늦게 온 구독자도 마지막 것을 받음'], 'KEEP_LAST 1 + TRANSIENT_LOCAL'],
  ['QOS_TF', '100', 'Volatile', ['tf', 'tf'], 'tf2_ros DynamicBroadcasterQoS'],
  ['QOS_TF_STATIC', '100', 'TransientLocal', ['tf_static: one record per topic shared by every static broadcaster', 'tf_static: 정적 발행자 여럿이 토픽 하나의 기록을 나눠 씀'], 'StaticListenerQoS'],
  ['QOS_PARAMETER_EVENTS', '1000', 'Volatile', ['parameter_events', 'parameter_events'], 'rmw_qos_profile_parameter_events'],
  ['QOS_KEEP_ALL', 'all', 'Volatile', ['Never drop: the queue grows without bound', '절대 버리지 않음: 큐가 끝없이 자람 (메모리 주의)'], 'KEEP_ALL'],
];
const PARAM_ROWS: Array<[string, [string, string]]> = [
  ['default', ['Fixes the type: <code>bool</code>, <code>int64</code>, <code>double</code>, <code>string</code> or an array of one of them. Setting another type is refused.', '타입을 정합니다: <code>bool</code>, <code>int64</code>, <code>double</code>, <code>string</code> 이나 그 배열. 다른 타입으로 set 하면 거절.']],
  ['validator', ['<code>bool(const T&amp;)</code>. Returns false → the set is refused with a reason and the old value stays. Also checks the default and the initial value.', '<code>bool(const T&amp;)</code>. false 면 이유와 함께 거절되고 이전 값이 남습니다. 기본값과 초기값도 검사합니다.']],
  ['on_change', ['Runs after the value is stored, on the thread that called <code>set</code> (outside the node queue). Apply the new rate, limit or gain here.', '값이 저장된 뒤, <code>set</code> 을 부른 스레드에서(노드 큐 밖) 돕니다. 새 주기·한계·게인을 여기서 반영.']],
  ['read_only', ['<code>ParameterDescriptor{.read_only = true}</code>. After declare, neither code nor <code>set_parameters</code> can change it. For what is wired at startup: topic, frame and joint names, plugins, file paths.', '<code>ParameterDescriptor{.read_only = true}</code>. 선언 뒤에는 코드로도 <code>set_parameters</code> 로도 못 바꿉니다. 켤 때 연결이 정해지는 값용: 토픽·프레임·조인트 이름, 플러그인, 파일 경로.']],
  ['description', ['Shown by <code>describe_parameters</code>, together with read_only and the type.', '<code>describe_parameters</code> 가 read_only · 타입과 함께 보여 줍니다.']],
];
const RO_ROWS: Array<[string, string, string]> = [
  ['controller_manager', 'hardware.plugin · hardware.name · controller_plugins · &lt;c&gt;.type · &lt;c&gt;.auto_activate', 'update_rate'],
  ['diff_drive_controller', '&lt;c&gt;.left_wheel · &lt;c&gt;.right_wheel · &lt;c&gt;.cmd_vel_topic', 'wheel_separation · wheel_radius · command_timeout · odom_publish_rate'],
  ['joint_trajectory_controller', '&lt;c&gt;.joints · &lt;c&gt;.action_name · &lt;c&gt;.command_topic', 'goal_time_tolerance'],
  ['twist_mux', 'topics · locks · &lt;input&gt;.topic · &lt;lock&gt;.topic', '&lt;input&gt;.timeout · &lt;input&gt;.priority'],
];
const MSG_GROUPS: Array<[string, string]> = [
  ['std_msgs', 'Header · String · Bool · Empty · ColorRGBA'],
  ['geometry_msgs', 'Vector3 · Point · Point32 · PointStamped · Quaternion · Pose · Pose2D · PoseStamped · PoseWithCovariance(Stamped) · Twist · TwistStamped · TwistWithCovariance · Transform · TransformStamped'],
  ['sensor_msgs', 'LaserScan · Image · PointCloud2 · PointField · JointState · Imu · CameraInfo · RegionOfInterest · NavSatFix · NavSatStatus'],
  ['nav_msgs', 'Odometry · Path · OccupancyGrid · MapMetaData'],
  ['tf2_msgs', 'TFMessage'],
  ['diagnostic_msgs', 'DiagnosticArray · DiagnosticStatus · KeyValue'],
  ['rcl_interfaces', 'Log · Parameter · ParameterValue · ParameterDescriptor · Get/Set/List/DescribeParameters'],
  ['std_srvs', 'SetBool · Trigger'],
  ['control_msgs · trajectory_msgs', 'JointTrajectory · JointTrajectoryPoint · FollowJointTrajectory (goal · feedback · result) · JointTrajectoryControllerState'],
  ['srf_msgs', 'Mesh · MapMarkers (MapMarker · MapZone)'],
];
const MSG_CODE = code([
  'struct BatteryState { double voltage = 0; double percent = 0; };   // a message is a plain struct',
  'SRF_MESSAGE_NAME(BatteryState, "my_robot/BatteryState")            // global scope, once',
  '',
  '// in one process that is all. To cross the network and go into bags, register a codec:',
  'srf_engine::net::register_topic_type<BatteryState>(',
  '    64,                                                             // kind 64-255, same on every peer',
  '    [](srf_engine::net::RpcWriter& w, const BatteryState& m) { w.f64(m.voltage); w.f64(m.percent); },',
  '    [](srf_engine::net::RpcReader& r, BatteryState& m) { m.voltage = r.f64(); m.percent = r.f64(); return true; });',
]);

// ── 참조: App 설정 파일 (srf-engine include/srf_engine/app_config.hpp · docs/README.md "App settings")
// 파일마다 상자 하나 — 상자 제목이 파일 경로
const yml = (lines: string[]) => hl(lines.join('\n'), 'yaml');
const CFG_FILES: Array<[string, string]> = [
  ['artifacts/pak/configs/app.yaml', yml([
    '# a list of settings files (relative paths start at this file)',
    'configs:',
    '  realsense: realsense.yaml',
    '# where package://<name>/... in the URDF points',
    'packages:',
    '  srf_recycling_ws_description: ../../../engine/description/srf_recycling_ws_description',
  ])],
  ['artifacts/pak/configs/realsense.yaml', yml([
    '# only what differs on this robot',
    'extends: ../../../configs/realsense.yaml',
    'serial: "0123456789"',
  ])],
  ['configs/realsense.yaml', yml([
    '# shared by every robot',
    'width: 424',
    'height: 240',
    'fps: 30',
    'rate: 10',
  ])],
];
const CFG_CODE = code([
  '#include "srf_engine/app_config.hpp"',
  '',
  '// config_path comes from your command line, e.g. --config artifacts/pak/configs/app.yaml',
  'srf_engine::Context::Options options;',
  'srf_engine::AppConfig app;                    // empty: no settings',
  'if (!config_path.empty()) {',
  '  app = srf_engine::AppConfig::load(config_path);',
  '  options.packages = app.packages();          // before the Context: package:// meshes',
  '}',
  'srf_engine::Context context(options);',
  '',
  'std::string serial;                           // default in code',
  'int width = 640;',
  'if (const auto realsense = app.config("realsense")) {   // std::optional<Json>',
  '  if (realsense->contains("serial")) serial = (*realsense)["serial"].as_string();',
  '  if (realsense->contains("width")) width = static_cast<int>((*realsense)["width"].as_int(width));',
  '}',
  '// hand serial and width to the node you create',
]);
const CFG_FACTS: Array<[string, string]> = [
  ['Settings are not parameters and nothing is injected into nodes: your App takes the values out and passes them on. A good order: command line and environment, then the file, then the default in code.', '설정은 파라미터가 아니고 노드에 자동으로 들어가지 않습니다. App 이 값을 꺼내 넘깁니다. 권하는 우선순위: 명령줄·환경 변수 → 파일 → 코드 기본값.'],
  ['<code>config(name)</code> is <code>std::nullopt</code> when the name is not listed, and throws when the file is listed but cannot be read. It re-reads the file on every call.', '<code>config(name)</code> 은 목록에 없으면 <code>std::nullopt</code>, 목록에 있는데 파일을 못 읽으면 예외입니다. 부를 때마다 파일을 다시 읽습니다.'],
  ['<code>extends</code> works in every file read by <code>srf_engine::yaml::load</code> (an srf extension, not standard YAML): one path or a list, applied in order. Maps merge key by key; values and lists are replaced; a cycle is an error.', '<code>extends</code> 는 <code>srf_engine::yaml::load</code> 로 읽는 모든 파일에서 됩니다 (표준 YAML 이 아닌 srf 확장). 경로 하나 또는 목록 (차례로 적용). 맵은 키마다 합치고, 값·목록은 바꾸고, 돌고 돌면 오류입니다.'],
  ['The engine does not look for <code>app.yaml</code> by itself: your App is given the path and loads it. <code>packages()</code> goes into <code>Context::Options</code> before the Context is created, so URDF <code>package://</code> meshes can be found.', '엔진은 <code>app.yaml</code> 을 스스로 찾지 않습니다. App 이 경로를 받아 읽습니다. <code>packages()</code> 는 Context 를 만들기 전에 <code>Context::Options</code> 에 넣어야 URDF 의 <code>package://</code> 메시를 찾습니다.'],
];

// ── 참조: QoS 시간 (lifespan · deadline) · 이름 바꾸기 (srf-engine qos.hpp · context.hpp · docs/README.md "Lifespan and deadline" · "Remapping names")
const QT_CODE = code([
  'srf_engine::QoS qos = srf_engine::QOS_COMMAND;',
  'qos.lifespan = 0.3;   // publisher: a command older than 0.3 s is not worth executing',
  'qos.deadline = 0.1;   // publisher: I publish at least every 0.1 s',
  'auto pub = create_publisher<Twist>("cmd_vel", qos);',
  'pub.on_deadline_missed([this](const srf_engine::DeadlineMissed& m) { logger().warn("late: %llu", (unsigned long long)m.total_count); });',
  '',
  'srf_engine::QoS wanted = srf_engine::QOS_COMMAND;',
  'wanted.deadline = 0.2;   // subscriber: tell me when nothing comes for 0.2 s',
  'auto sub = subscribe<Twist>("cmd_vel", on_cmd, wanted);',
  'sub.on_deadline_missed([this](const srf_engine::DeadlineMissed&) { stop(); });   // runs on the node\'s queue',
]);
const QT_FACTS: Array<[string, string]> = [
  ['<b>lifespan</b> (set by the publisher): a message older than this is dropped instead of being given to a callback. Waiting in the subscriber\'s queue counts, and so does the network. A latched value that is too old is not given to a late subscriber.', '<b>lifespan</b> (발행 쪽 값): 이보다 오래된 메시지는 콜백에 주지 않고 버립니다. 구독 큐에서 기다린 시간도, 네트워크에서 걸린 시간도 셉니다. 너무 오래된 latched 값은 늦게 온 구독자에게도 주지 않습니다.'],
  ['<b>deadline</b>: nothing is dropped. A gap longer than this is counted and reported through <code>on_deadline_missed</code>, once per missed interval. Counting starts with the first message, so an App that is still starting raises nothing.', '<b>deadline</b>: 버리지 않습니다. 이 간격보다 길게 안 오면 세고, 어긴 간격마다 한 번씩 <code>on_deadline_missed</code> 로 알립니다. 첫 메시지부터 세기 때문에 아직 켜지는 중인 App 은 알리지 않습니다.'],
  ['<b>Matching</b>, as in ROS 2: a subscription with a deadline only accepts a publisher that promises one at least as short. If only the subscriber sets a deadline, it receives nothing — the log says which publisher and what to change.', '<b>맞추기</b> (ROS 2 와 같음): deadline 을 건 구독은 그만큼 짧게 약속한 발행자의 것만 받습니다. 구독자만 deadline 을 걸면 아무것도 못 받습니다 — 어느 발행자를 어떻게 바꿀지 로그가 알려 줍니다.'],
  ['<b>Across PCs</b>: each frame carries its publish time, and the receiver corrects it with the measured clock offset, so lifespan works even when two clocks are seconds apart. A message is dropped only when it is certainly too old. SRF measures the offsets (NTP\'s four times on every link, shown in every viewer) but never sets a clock — chrony does.', '<b>PC 사이</b>: 프레임마다 보낸 시각이 들어 있고, 받는 쪽이 측정한 시계 차이로 고칩니다. 그래서 두 PC 의 시계가 몇 초 어긋나도 lifespan 이 맞습니다. 확실히 늦은 것만 버립니다. 시계 차이는 SRF 가 재서 (링크마다 NTP 의 네 시각, 모든 뷰어에 표시) 알려 주기만 하고, 시계는 chrony 가 맞춥니다.'],
  ['<b>QOS_CMD_VEL</b> is this for velocity commands: the latest only, lifespan 0.3 s, so a command held up by a blocked Wi-Fi is not executed when it recovers. A late stop is dropped too, so the receiver needs its own timeout (<code>timeout</code> of the twist_mux input, <code>command_timeout</code> of the diff_drive_controller).', '<b>QOS_CMD_VEL</b> 은 속도 명령용입니다: 최신 것만, lifespan 0.3 초. 막혔던 Wi-Fi 가 풀릴 때 옛 명령으로 움직이지 않습니다. 늦은 "멈춰" 도 버려지므로 받는 쪽에 자기 시간 제한이 필요합니다 (twist_mux 입력의 <code>timeout</code>, diff_drive_controller 의 <code>command_timeout</code>).'],
  ['Look: <code>subscription.stats()</code> (received, dropped, expired, missed, age of the last message), <code>qos/&lt;topic&gt;</code> in the node\'s diagnostics, and the topic list of every viewer. Both limits are off by default, and the deadline follows the Context\'s clock, so a simulation at 0.1× speed raises no false alarm.', '볼 곳: <code>subscription.stats()</code> (받음 · 버림 · 늦음 · 어김 · 마지막 메시지의 나이), 노드 diagnostics 의 <code>qos/&lt;토픽&gt;</code>, 모든 뷰어의 토픽 목록. 둘 다 기본은 꺼져 있고, deadline 은 Context 의 시계를 따라서 0.1 배속 시뮬레이션에서도 헛경보가 없습니다.'],
];
const RM_CODE = code([
  'srf_engine::Context::Options options;',
  'options.remappings = {',
  '    {"cmd_vel", "cmd_vel_nav", "controller_server"},   // only this node — written before the general rule',
  '    {"cmd_vel", "cmd_vel_teleop"},                     // every other node',
  '    {"scan", "scan_front"},',
  '};',
  'srf_engine::App app(create_nodes, options);',
]);
const RM_FACTS: Array<[string, string]> = [
  ['The node keeps using its own names; the App passes the rules. It covers topics, services and actions made through the <code>Node</code>, including <code>tf</code>, <code>diagnostics</code>, <code>parameter_events</code> and <code>&lt;node&gt;/set_parameters</code>. Viewers, recordings and remote peers all see the new name, and no message is copied.', '노드는 자기 이름을 그대로 쓰고, 규칙은 App 이 넘깁니다. <code>Node</code> 로 만든 토픽·서비스·액션이 모두 해당합니다 (<code>tf</code>, <code>diagnostics</code>, <code>parameter_events</code>, <code>&lt;node&gt;/set_parameters</code> 포함). 뷰어·녹화·원격 피어는 바뀐 이름을 보고, 메시지는 복사하지 않습니다.'],
  ['<b>First match, once.</b> Rules are read in the order written and the first match is used, as in rcl; the result is not remapped again, so <code>{a, b}, {b, a}</code> swaps two topics. Order decides, not specificity: write a node\'s rule before the general one.', '<b>처음 맞는 것 하나, 한 번만.</b> 적은 차례로 보아 처음 맞는 규칙을 쓰고 (rcl 과 같음) 바뀐 이름은 다시 바꾸지 않습니다. 그래서 <code>{a, b}, {b, a}</code> 는 두 토픽을 맞바꿉니다. 정하는 건 구체성이 아니라 순서입니다: 노드 규칙을 전체 규칙보다 앞에 적습니다.'],
  ['Names are compared whole (no namespaces or wildcards). A rule no node used is logged as a warning, which catches typos; <code>context.unused_remappings()</code> lists them.', '이름은 통째로 비교합니다 (네임스페이스·와일드카드 없음). 어느 노드도 안 쓴 규칙은 경고로 남아서 오타를 잡아 줍니다. <code>context.unused_remappings()</code> 가 목록을 줍니다.'],
  ['Not covered: code that goes around the node, such as <code>context.topics()</code> or a Sensor publishing through <code>context().topics()</code>. Pass <code>node.resolve_name(name)</code> there.', '해당하지 않는 것: 노드를 거치지 않는 코드 (<code>context.topics()</code>, Sensor 가 <code>context().topics()</code> 로 내는 토픽). 거기에는 <code>node.resolve_name(name)</code> 을 넘깁니다.'],
];
const RM_ROWS: Array<[string, [string, string]]> = [
  ['*_topic parameter', ['One topic of one node, when the node offers it.', '노드가 제공하면, 그 노드의 토픽 하나.']],
  ['Context::Options::remappings', ['Any name of any node in this App.', '이 App 안 모든 노드의 모든 이름.']],
  ['network.receive_remap', ['Topics arriving from other processes, before nodes see them (works on the name on the wire).', '다른 프로세스에서 들어오는 토픽, 노드가 보기 전에 (전선 위의 이름 기준).']],
  ['srf bag play --remap', ['Topics read from a recording, as they are published.', '녹화에서 읽어 발행하는 토픽.']],
  ['srf topic relay', ['A running topic published a second time under another name; it costs a copy of the traffic.', '돌고 있는 토픽을 다른 이름으로 한 번 더 발행 — 트래픽 복사 비용이 듭니다.']],
];

const card = (title: [string, string], body: [string, string]) => '<li><b class="ct">' + t(title[0], title[1]) + '</b>' + t(body[0], body[1]) + '</li>';
type Card = { title: [string, string]; body: [string, string] };
const show = (o: { id: string; kicker: [string, string]; h2: [string, string]; sub: [string, string]; svg: string; buttons: string[][]; cards: Card[]; code: string; ros: string; more: [string, string] }) =>
  '<section id="' + o.id + '" class="showcase"><div class="kicker">' + t(o.kicker[0], o.kicker[1]) + '</div>' +
  '<h2>' + t(o.h2[0], o.h2[1]) + '</h2><p class="sub">' + t(o.sub[0], o.sub[1]) + '</p>' +
  '<div class="card show-stage">' + o.svg + '</div>' +
  '<div class="show-bar"><div class="controls">' + o.buttons.map(r => '<div class="row">' + r.join('') + '</div>').join('') + '</div>' +
  '<div class="log" data-log="' + o.id + '" aria-live="polite"><div class="ll hint">' + t('Press a button — what happens shows up here.', '버튼을 눌러 보세요 — 일어난 일이 여기에 찍힙니다.') + '</div></div></div>' +
  '<ul class="cards">' + o.cards.map(c => card(c.title, c.body)).join('') + '</ul>' +
  '<div class="show-code">' + withCopy('<pre><code class="hljs language-cpp">' + o.code + '</code></pre>', 'C++') + '<div><div class="ros"><b>ROS 2</b> ' + esc(o.ros) + '</div>' +
  '<a class="more" href="' + o.more[1] + '" target="_blank" rel="noopener"><i class="fa-brands fa-github"></i>' + o.more[0] + '</a></div></div></section>';

// ── PeerNetwork: 로봇 셋 + 노트북
const PN: Record<string, P> = { r1: [105, 167], r2: [380, 51], r3: [380, 279], lap: [655, 167], str: [655, 284] };
const PN_EDGES: Record<string, [P, P]> = {
  'r1|r2': [[180, 158], [305, 62]], 'r1|r3': [[180, 176], [305, 268]], 'r2|lap': [[455, 62], [580, 158]], 'r3|lap': [[455, 268], [580, 176]],
};
const PEER =
  '<svg data-stage="peer" viewBox="0 0 760 330" role="img" aria-label="three robots and a laptop connected by PeerNetwork">' +
  ln(...PN_EDGES['r1|r2']) + ln(...PN_EDGES['r1|r3']) + ln(...PN_EDGES['r2|lap']) + ln(...PN_EDGES['r3|lap'], 'off', 'pn-loop') +
  ln([580, 284], [455, 284], 'dash off', 'pn-str') +
  lbl(242, 100, 'TCP') + lbl(518, 100, 'TCP') + lbl(518, 238, 'loop link') +
  box('pn-r1', 30, 140, 150, 54, 'robot1', 'Raspberry Pi') + box('pn-r2', 305, 24, 150, 54, 'robot2', 'Jetson') +
  box('pn-r3', 305, 252, 150, 54, 'robot3', 'Raspberry Pi') + box('pn-lap', 580, 140, 150, 54, 'laptop', 'viewer · srf CLI') +
  box('pn-str', 580, 262, 150, 44, 'stranger', 'not on the list', 'dash') +
  '<text class="lb cnt" data-cnt="r1" x="105" y="214">—</text><text class="lb cnt" data-cnt="r2" x="380" y="98">—</text>' +
  '<text class="lb cnt" data-cnt="r3" x="380" y="326">—</text><text class="lb cnt" data-cnt="lap" x="655" y="214">—</text>' +
  '<text class="lb ctx-l" data-cnt="dup" x="20" y="28">duplicates dropped: 0</text>' +
  '</svg>';
const PEER_CODE = code([
  'srf_engine::net::PeerNetworkOptions network;',
  'network.name = "robot1";',
  'network.host = "0.0.0.0";                    // listen on 9000 …',
  'network.port = 9000;',
  'network.add_server("192.168.0.12", 9000, "mC4v…8Xs=");  // … and connect to robot2, with its public key',
  'network.security = true;                     // off by default. Then only listed Apps attach, encrypted',
  'network.secret_key = net::read_secret_key_file("secrets/robot1.key");  // srf key new',
  'network.add_client("laptop", "mC4v…8Xs=");  // who may attach, by public key',
  'network.relay.enabled = true;                // off by default: set it on the App in the middle …',
  'network.relay.filter.apps = {"laptop"};      // … and pass on only what the laptop sends or gets',
  'srf_engine::App app(create_nodes, network);  // topics, services, actions now cross machines',
  '',
  '// every app also says who it is, nothing to write:',
  '//   srf/apps        topic, every 2 s: name, id, links (rtt, rates)',
  '//   srf/apps/<id>   service: the full card + topics, services',
  'auto card = call_service<msgs::Empty, msgs::String>("srf/apps/" + id, {});',
]);
const PEER_CARDS: Card[] = [
  { title: ['One address, no middleware', '주소 하나, 미들웨어 없음'], body: ['Set <code>host</code> to listen, <code>add_server</code> to connect. No DDS, no domain IDs, no XML. Once connected both sides are equal peers.', '<code>host</code> 로 듣고 <code>add_server</code> 로 붙습니다. DDS·도메인 ID·XML 없음. 붙고 나면 양쪽은 똑같은 피어입니다.'] },
  { title: ['Find each other', '서로 찾기'], body: ['Listening apps announce themselves on UDP 9099 every second. <code>srf app list</code> lists them; <code>--server auto</code> attaches to the only one.', '듣고 있는 앱은 1 초마다 UDP 9099 로 자신을 알립니다. <code>srf app list</code> 가 목록을 보여 주고, <code>--server auto</code> 는 하나뿐이면 붙습니다.'] },
  { title: ['Services, actions, parameters too', '서비스·액션·파라미터도'], body: ['They cross relays too. Services are advertised with their distance; a call goes once, to the nearest owner, and the reply comes back the same way.', '이것들도 중계를 건넙니다. 서비스는 거리와 함께 알려지고, 호출은 가장 가까운 주인에게 한 번만 가며, 응답은 온 길로 돌아옵니다.'] },
  { title: ['A spare server', '예비 서버'], body: ['Server gone, frozen or slow? The app moves to the next one on its list, and back once the first has stayed up. With <code>security</code> on at both ends, the server can hand out the list itself: <code>fallback: {servers: [leader2], when: {leave: {silent: 3}, return: 10}}</code>. Change it while running with <code>srf app server</code>.', '서버가 죽거나 얼거나 느려지면, 앱이 목록의 다음 서버로 옮깁니다. 처음 서버가 한동안 살아 있으면 돌아옵니다. 양쪽이 <code>security</code> 를 켰으면 서버가 목록을 직접 나눠 줄 수도 있습니다: <code>fallback: {servers: [leader2], when: {leave: {silent: 3}, return: 10}}</code>. 켜진 채로 <code>srf app server</code> 로 바꿉니다.'] },
  { title: ['Pick the sender', '보낸 앱 고르기'], body: ['Two detectors on one topic? <code>subscribe(…, net::app_named("object_detector"))</code> takes only that app\'s messages, and <code>call(…, net::app_id(id))</code> reaches one owner. A guard against mistakes, not authentication.', '한 토픽에 검출기가 둘? <code>subscribe(…, net::app_named("object_detector"))</code> 는 그 앱의 메시지만 받고, <code>call(…, net::app_id(id))</code> 는 주인 하나에게만 갑니다. 실수 방지용이지 인증이 아닙니다.'] },
  { title: ['Every app introduces itself', '앱마다 자기소개'], body: ['Each App publishes <code>srf/apps</code> every 2 s: its name, id and links with round-trip time and rates, so anyone can see who is alive. For the rest, call <code>srf/apps/&lt;id&gt;</code>: the full card with queue, drops, the topics it publishes and subscribes, and its services, as JSON. The id tells apart two apps with the same name.', '앱마다 2 초마다 <code>srf/apps</code> 를 냅니다: 이름, id, 연결마다 왕복 지연과 속도. 그래서 누가 살아 있는지 누구나 봅니다. 자세한 건 <code>srf/apps/&lt;id&gt;</code> 를 부르면 큐, 버림, 내는·받는 토픽, 서비스까지 담긴 전체 카드가 JSON 으로 옵니다. 이름이 같은 앱 둘은 id 로 가립니다.'] },
  { title: ['See the whole graph', '전체 그래프 보기'], body: ['From any one app, <code>srf app graph</code> lists every app, every link with round-trip time, rates, queue and drops, who publishes each topic and who owns each service. The web viewer\'s Apps tab shows the same, live.', '아무 앱 하나에 붙어 <code>srf app graph</code> 를 치면 모든 앱, 연결마다 왕복 지연·속도·큐·버림, 토픽마다 내는 앱, 서비스마다 주인이 나옵니다. 웹 뷰어의 Apps 탭은 같은 것을 실시간으로 보여 줍니다.'] },
  { title: ['Fast', '빠름'], body: ['Inter-process round trip (64 B), same machine: <b>54 µs</b> vs ROS 2 245 µs. Lossless 1 KiB throughput: 0.97 M msg/s.', '프로세스 간 왕복(64 B), 같은 머신: <b>54 µs</b>, ROS 2 는 245 µs. 손실 없는 1 KiB 처리량: 0.97 M msg/s.'] },
];

// ── Mux: 여러 명령 중 하나
const MX: Record<string, P> = { nav: [150, 55], script: [150, 135], teleop: [150, 215], estop: [150, 295], muxIn: [300, 175], muxOut: [440, 175], out: [480, 175], outR: [600, 175], sm: [630, 175] };
const MUX_SVG =
  '<svg data-stage="mux" viewBox="0 0 760 330" role="img" aria-label="twist mux choosing one of several velocity commands">' +
  ln([150, 55], [300, 165]) + ln([150, 135], [300, 172]) + ln([150, 215], [300, 180]) + ln([150, 295], [300, 188], 'dash') +
  ln(MX.muxOut, MX.out) + ln(MX.outR, MX.sm) +
  box('mx-nav', 20, 32, 130, 46, 'navigation', 'priority 10') + box('mx-script', 20, 112, 130, 46, 'script', 'priority 50') +
  box('mx-teleop', 20, 192, 130, 46, 'teleop', 'priority 100') + box('mx-estop', 20, 272, 130, 46, 'e_stop (lock)', 'priority 255', 'dash') +
  box('mx-mux', 300, 135, 140, 80, 'TwistMuxNode', 'active: —') +
  box('mx-out', 480, 150, 120, 50, 'cmd_vel_mux', 'topic', 'chan') + box('mx-sm', 630, 150, 115, 50, 'smoother', '→ cmd_vel') +
  lbl(380, 250, 'live = a message within its timeout (2 s here)') +
  '</svg>';
const MUX_CODE = code([
  'nodes.push_back(std::make_unique<srf_mux::TwistMuxNode>(context, "twist_mux",',
  '    std::map<std::string, srf_engine::ParamValue>{',
  '        {"cmd_vel_out", std::string("cmd_vel_mux")},',
  '        {"topics", std::vector<std::string>{"navigation", "teleop", "script"}},',
  '        {"script.topic", std::string("cmd_vel_script")},',
  '        {"script.priority", 50},',
  '        {"locks", std::vector<std::string>{"estop"}},',
  '        {"estop.topic", std::string("e_stop")},       // std_msgs/Bool: true blocks',
  '        {"estop.priority", 255}}));                   // everything at or below 255',
]);
const MUX_CARDS: Card[] = [
  { title: ['Highest live input wins', '살아 있는 것 중 가장 높은 것'], body: ['Each input has a topic, a <code>timeout</code> and a <code>priority</code>. Among inputs heard within their timeout, the highest priority is forwarded as is.', '입력마다 토픽·<code>timeout</code>·<code>priority</code> 가 있습니다. timeout 안에 들어온 입력 중 우선순위가 가장 높은 것을 그대로 내보냅니다.'] },
  { title: ['A human cuts in', '사람이 끼어들기'], body: ['Navigation drives; the moment teleop sends, teleop wins. When the joystick goes quiet for its timeout, navigation takes over again — no mode switch.', '내비게이션이 몰다가 teleop 이 보내는 순간 teleop 이 이깁니다. 조이스틱이 timeout 동안 조용하면 다시 내비게이션 — 모드 전환이 없습니다.'] },
  { title: ['Locks for emergencies', '비상용 잠금'], body: ['A <code>lock</code> (<code>std_msgs/Bool</code>) blocks every input at or below its priority while true — or when its heartbeat stops.', '<code>lock</code>(<code>std_msgs/Bool</code>)이 true 인 동안 — 또는 심장 박동이 끊기면 — 그 우선순위 이하 입력을 모두 막습니다.'] },
  { title: ['One pattern, any message', '어떤 메시지에도 같은 틀'], body: ['<code>MuxNode&lt;T&gt;</code> is generic: <code>TwistMuxNode</code> for wheels, <code>JointStateMuxNode</code> for the arm (mission · MoveIt · servo · teleop → <code>arm_joint_command</code>).', '<code>MuxNode&lt;T&gt;</code> 는 범용입니다: 바퀴는 <code>TwistMuxNode</code>, 팔은 <code>JointStateMuxNode</code>(mission · MoveIt · servo · teleop → <code>arm_joint_command</code>).'] },
];

// ── Diagnostics: 노드·드라이버 → diagnostics → aggregator
const DG: Record<string, P> = {
  nav: [160, 53], slam: [160, 118], ocr: [160, 183], lds: [160, 248],
  tIn: [210, 150], tOut: [330, 150], aIn: [360, 150], aOut: [540, 150], agg: [580, 83], top: [580, 223],
};
const DG_SVG =
  '<svg data-stage="diag" viewBox="0 0 760 310" role="img" aria-label="nodes and drivers report on diagnostics, the aggregator publishes one view and the worst level">' +
  (['nav', 'slam', 'ocr', 'lds'] as const).map(k => ln(DG[k], DG.tIn)).join('') +
  ln(DG.tOut, DG.aIn) + ln(DG.aOut, DG.agg) + ln(DG.aOut, DG.top) +
  box('dg-nav', 20, 30, 140, 46, 'node/navigator', 'Node') + box('dg-slam', 20, 95, 140, 46, 'node/slam', 'Node') +
  box('dg-ocr', 20, 160, 140, 46, 'OpenCR', 'driver · ok') + box('dg-lds', 20, 225, 140, 46, 'LDS-03', 'driver · ok') +
  box('dg-topic', 210, 125, 120, 50, 'diagnostics', 'topic', 'chan') +
  box('dg-agg', 360, 115, 180, 70, 'diagnostic_aggregator', 'period 1 s') +
  box('dg-all', 580, 60, 165, 46, 'diagnostics_agg', '/Nodes /Wheels /Lidar', 'chan') +
  box('dg-top', 580, 200, 165, 46, 'toplevel_state', 'OK', 'chan') +
  lbl(360, 230, 'STALE = no update for 15 s') + lbl(360, 248, 'nodes report every 5 s') +
  '</svg>';
const DG_CODE = code([
  '// nothing to write per node: every Node reports itself every 5 s',
  '//   node/slam  "publisher 3 · subscriber 2 · service 5"',
  '//   publisher/map → OccupancyGrid, param/resolution → 0.05, …',
  '',
  '// drivers add their own: LDS-03 "ok" · "scan is stale" · "not connected"',
  '',
  'using srf_engine::nodes::DiagnosticAggregatorNode;',
  'nodes.push_back(std::make_unique<DiagnosticAggregatorNode>(context,',
  '    "diagnostic_aggregator", std::map<std::string, srf_engine::ParamValue>{',
  '        {"analyzers", std::vector<std::string>{',
  '            "Nodes=node/", "Wheels=OpenCR", "Lidar=LDS"}},',
  '        {"stale_timeout", 15.0}}));',
  '// → diagnostics_agg, diagnostics_toplevel_state (worst level)',
]);
const DG_CARDS: Card[] = [
  { title: ['Every node reports itself', '노드마다 스스로 보고'], body: ['The Node base class publishes <code>node/&lt;name&gt;</code> on <code>diagnostics</code>: the topics it publishes and subscribes, its services, clients, actions and current parameter values. <code>node_diagnostics_period</code> (5 s, 0 = off).', 'Node 기본 클래스가 <code>diagnostics</code> 에 <code>node/&lt;이름&gt;</code> 을 냅니다: 내고 받는 토픽, 서비스, 클라이언트, 액션, 지금 파라미터 값. <code>node_diagnostics_period</code>(5 초, 0 이면 끔).'] },
  { title: ['Drivers say how the device is', '드라이버는 장치 상태를'], body: ['<code>Lds03Node</code> and <code>OpenCrNode</code> publish OK, WARN (data stale) or ERROR (not connected) under their device name, on the same topic.', '<code>Lds03Node</code>, <code>OpenCrNode</code> 는 같은 토픽에 장치 이름으로 OK, WARN(데이터 끊김), ERROR(연결 안 됨)를 냅니다.'] },
  { title: ['One view, one level', '한 장으로, 한 단계로'], body: ['<code>DiagnosticAggregatorNode</code> groups statuses by name prefix (<code>analyzers</code>) into <code>diagnostics_agg</code>, and puts the worst level in <code>diagnostics_toplevel_state</code> for a watchdog.', '<code>DiagnosticAggregatorNode</code> 가 이름 접두어(<code>analyzers</code>)로 묶어 <code>diagnostics_agg</code> 로 내고, 가장 나쁜 단계를 <code>diagnostics_toplevel_state</code> 에 담아 감시 쪽에 줍니다.'] },
  { title: ['Silence is a state', '조용해지면 그것도 상태'], body: ['A status not heard for <code>stale_timeout</code> becomes STALE and stays in the list, so a crashed node does not just vanish. STALE ranks worse than ERROR.', '<code>stale_timeout</code> 동안 소식이 없으면 STALE 이 되어 목록에 남습니다. 죽은 노드가 그냥 사라지지 않습니다. STALE 은 ERROR 보다 나쁘게 칩니다.'] },
];

const ROS: Array<[string, string, string, string]> = [
  ['Node', 'srf_engine::Node', 'rclcpp::Node', 'One class per node. Callbacks of one node never overlap.'],
  ['Topic', 'create_publisher · subscribe', 'create_publisher · create_subscription', 'In-process: one shared_ptr, no copies, no serialization.'],
  ['QoS', 'QOS_DEFAULT · SENSOR_DATA · COMMAND · LATCHED …', 'rclcpp::QoS', 'depth + latch; no reliability knob (queues in-process, TCP across).'],
  ['Service', 'create_service · call_service', 'create_service · create_client', 'Synchronous; the handler runs on the caller\'s thread.'],
  ['Action', 'ActionServer · ActionClient', 'rclcpp_action', 'Same goal / feedback / result / cancel shape.'],
  ['Parameter', 'declare_parameter', 'declare_parameter', 'Same 5 parameter services and parameter_events.'],
  ['Executor', 'one worker pool + a Strand per node', 'executors + callback groups', 'No thread per node; Reentrant group when you need parallelism.'],
  ['Transport', 'PeerNetwork (TCP)', 'DDS', 'Only subscribed topics cross the wire; a ROS 2 bridge exists when you need ROS.'],
];

export default (w: Window) => {
  const tagName = 'app-engine-page';
  if (w.customElements.get(tagName)) return tagName;

  @elementDefine(tagName, { window: w })
  class EnginePage extends basePage(w) {
    get meta() { return ENGINE_META; }

    private loops: number[] = [];
    private topic = { qos: 'DEFAULT', seq: 0, last: 0, queue: [] as number[], dropped: 0, slow: false, late: false, auto: 0, drain: 0 };
    private svc = { remote: false, busy: false };
    private act = { seq: 0, cur: null as null | { id: number; progress: number; cancel: boolean; fail: boolean }, queue: [] as Array<{ id: number; progress: number; cancel: boolean; fail: boolean }>, loop: 0 };
    private par = { rate: 10, busy: false };
    private tim = { period: 1.0, run: 0, slow: false, calls: 0, missed: 0, busyUntil: 0 };
    private hw = { manual: false, unplugged: false };

    @onDisconnected
    stopAll() {
      this.loops.forEach(id => w.clearInterval(id));
      this.loops = [];
    }

    // ── 도우미 ──
    private q<T = any>(sel: string): T | null {
      return (this.shadowRoot?.querySelector(sel) as any) ?? null;
    }
    private every(ms: number, fn: () => void) {
      const id = w.setInterval(fn, ms) as unknown as number;
      this.loops.push(id);
      return id;
    }
    private stop(id: number) {
      w.clearInterval(id);
      this.loops = this.loops.filter(x => x !== id);
    }
    private log(tab: string, en: string, ko: string, cls = '') {
      const el = this.q<HTMLElement>('[data-log="' + tab + '"]');
      if (!el) return;
      const d = w.document.createElement('div');
      d.className = 'll ' + cls;
      d.innerHTML = t(en, ko);
      el.prepend(d);
      while (el.children.length > 30) el.lastElementChild?.remove();
    }
    private sub(id: string, text: string) {
      const el = this.q('[data-sub="' + id + '"]');
      if (el) el.textContent = text;
    }
    private node(id: string) {
      return this.q<SVGGElement>('[data-node="' + id + '"]');
    }
    private flash(id: string, cls = 'hit') {
      const g = this.node(id);
      if (!g) return;
      g.classList.remove(cls);
      void (g as any).getBBox?.();
      g.classList.add(cls);
      w.setTimeout(() => g.classList.remove(cls), 650);
    }
    private fly(stage: string, a: P, b: P, cls = 'msg', ms = 420): Promise<void> {
      const svg = this.q<SVGSVGElement>('svg[data-stage="' + stage + '"]');
      if (!svg) return Promise.resolve();
      const c = w.document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      c.setAttribute('r', '7');
      c.setAttribute('class', 'dot ' + cls);
      c.setAttribute('cx', String(a[0]));
      c.setAttribute('cy', String(a[1]));
      svg.appendChild(c);
      const t0 = w.performance.now();
      return new Promise(resolve => {
        const step = (now: number) => {
          const k = Math.min(1, (now - t0) / ms);
          const e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
          c.setAttribute('cx', String(a[0] + (b[0] - a[0]) * e));
          c.setAttribute('cy', String(a[1] + (b[1] - a[1]) * e));
          if (k < 1) w.requestAnimationFrame(step);
          else { c.remove(); resolve(); }
        };
        w.requestAnimationFrame(step);
      });
    }
    private toggle(act: string, on: boolean) {
      this.q('[data-act="' + act + '"]')?.classList.toggle('on', on);
    }

    // ── 탭 · 큰 그림 ──
    private select(id: string) {
      this.shadowRoot?.querySelectorAll('[data-tab]').forEach(el => el.classList.toggle('on', (el as HTMLElement).dataset.tab === id));
      this.shadowRoot?.querySelectorAll('[data-stage], [data-pane]').forEach(el => {
        const e = el as HTMLElement;
        e.classList.toggle('on', (e.dataset.stage ?? e.dataset.pane) === id);
      });
    }

    @eventClickDelegate('[data-tab]')
    onTab(@matchedElement el: HTMLElement) {
      this.select(el.dataset.tab ?? 'topic');
    }

    @eventClickDelegate('[data-goto]')
    onGoto(@matchedElement el: HTMLElement) {
      const id = el.dataset.goto ?? '';
      if (id === 'executor' || id === 'peer') {
        this.q('#' + id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
      this.select(id);
      this.q('#playground')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }

    @eventClickDelegate('[data-act]')
    onAct(@matchedElement el: HTMLElement) {
      const a = el.dataset.act ?? '';
      if (a === 'topic-pub') this.topicPublish();
      else if (a === 'topic-auto') this.topicAuto();
      else if (a === 'topic-slow') this.topicSlow();
      else if (a === 'topic-late') this.topicLate();
      else if (a.startsWith('qos-')) this.topicQos(a.slice(4));
      else if (a === 'svc-true') this.svcCall(true);
      else if (a === 'svc-false') this.svcCall(false);
      else if (a === 'svc-missing') this.svcCall(null);
      else if (a === 'svc-remote') this.svcRemote();
      else if (a === 'act-send') this.actSend(false);
      else if (a === 'act-empty') this.actSend(true);
      else if (a === 'act-cancel') this.actCancel();
      else if (a === 'act-throw') this.actThrow();
      else if (a === 'par-ro') this.parRo();
      else if (a.startsWith('par-')) this.parSet({ '5': 5, '20': 20, '0': 0, 'neg': -3 }[a.slice(4)] ?? 10);
      else if (a === 'tim-run') this.timRun();
      else if (a === 'tim-long') { this.tim.slow = !this.tim.slow; this.toggle('tim-long', this.tim.slow); }
      else if (a.startsWith('period-')) this.timPeriod(Number(a.slice(7)));
      else if (a.startsWith('hw-')) this.hwAct(a);
      else if (a.startsWith('pn-')) void this.pnAct(a);
      else if (a.startsWith('mx-')) this.mxAct(a);
      else if (a.startsWith('dg-')) this.dgAct(a);
    }

// ── PeerNetwork ──
    private pn = { loop: false, sub: true, dup: 0, got: {} as Record<string, number> };
    private pnEdges(): string[] {
      return ['r1|r2', 'r1|r3', 'r2|lap'].concat(this.pn.loop ? ['r3|lap'] : []);
    }
    private pnNeighbors(n: string): string[] {
      return this.pnEdges().map(e => e.split('|')).filter(e => e.includes(n)).map(e => (e[0] === n ? e[1] : e[0]));
    }
    private pnFly(a: string, b: string, cls = 'msg') {
      const e = PN_EDGES[a + '|' + b], r = PN_EDGES[b + '|' + a];
      return e ? this.fly('peer', e[0], e[1], cls, 520) : r ? this.fly('peer', r[1], r[0], cls, 520) : Promise.resolve();
    }
    private pnCount() {
      ['r1', 'r2', 'r3', 'lap'].forEach(n => {
        const el = this.q('[data-cnt="' + n + '"]');
        if (el) el.textContent = this.pn.got[n] ? 'got ' + this.pn.got[n] : '—';
      });
      const d = this.q('[data-cnt="dup"]');
      if (d) d.textContent = 'duplicates dropped: ' + this.pn.dup;
    }
    private async pnFlood(src: string, topic: string) {
      const P2 = this.pn;
      const seen = new Set([src]);
      let skipped = false;
      const send = async (from: string, to: string): Promise<void> => {
        if (to === 'lap' && !P2.sub) { skipped = true; return; }
        await this.pnFly(from, to);
        if (seen.has(to)) { P2.dup++; this.flash('pn-' + to, 'err'); this.pnCount(); return; }
        seen.add(to);
        P2.got[to] = (P2.got[to] ?? 0) + 1;
        this.flash('pn-' + to);
        this.pnCount();
        await Promise.all(this.pnNeighbors(to).filter(n => n !== from).map(n => send(to, n)));
      };
      this.flash('pn-' + src);
      await Promise.all(this.pnNeighbors(src).map(n => send(src, n)));
      const names: Record<string, string> = { r1: 'robot1', r2: 'robot2', r3: 'robot3', lap: 'laptop' };
      const reached = Array.from(seen).filter(n => n !== src).map(n => names[n]).join(', ');
      this.log('peer', names[src] + ' → ' + topic + ': reached ' + reached + (P2.loop ? ' — copies from the loop dropped by (origin, seq)' : ' — relayed hop by hop') + (skipped ? '; laptop not subscribed → nothing sent to it' : ''),
        names[src] + ' → ' + topic + ': ' + reached + ' 에 도착' + (P2.loop ? ' — 고리로 온 사본은 (origin, seq) 로 버림' : ' — 한 홉씩 전달') + (skipped ? '; 노트북은 구독 안 함 → 보내지도 않음' : ''), 'ok');
    }
    private async pnAct(a: string) {
      const P2 = this.pn;
      if (a === 'pn-pub') await this.pnFlood('r1', 'scan');
      else if (a === 'pn-cmd') await this.pnFlood('lap', 'cmd_vel');
      else if (a === 'pn-svc') {
        await this.pnFly('lap', 'r2'); this.flash('pn-r2');
        await this.pnFly('r2', 'r1'); this.flash('pn-r1');
        await this.pnFly('r1', 'r2', 'res'); this.flash('pn-r2');
        await this.pnFly('r2', 'lap', 'res'); this.flash('pn-lap');
        this.log('peer', 'laptop → robot1 via robot2: call_service map_saver/save → ok (robot2 relays the call, the reply comes back the same way)', '노트북 → robot2 거쳐 robot1: call_service map_saver/save → ok (robot2 가 호출을 중계하고, 응답은 온 길로 돌아옴)', 'ok');
      } else if (a === 'pn-apps') {
        await Promise.all(['r1', 'r2', 'r3'].map(s => this.pnFlood(s, 'srf/apps')));
        this.log('peer', 'srf/apps heartbeats (every 2 s): app, id, links with rtt and rates — laptop now knows 3 apps and that they are alive', 'srf/apps 심장 박동(2 초마다): 앱 이름, id, 연결마다 왕복 지연·속도 — 노트북이 앱 셋과 살아 있음을 앎');
        await this.pnFly('lap', 'r2'); this.flash('pn-r2');
        await this.pnFly('r2', 'r1'); this.flash('pn-r1');
        await this.pnFly('r1', 'r2', 'res'); this.flash('pn-r2');
        await this.pnFly('r2', 'lap', 'res'); this.flash('pn-lap');
        this.log('peer', 'call srf/apps/6f8a51… → robot1\'s full card: links, queue, drops, the topics it publishes and subscribes, its services', 'call srf/apps/6f8a51… → robot1 의 전체 카드: 연결, 큐, 버림, 내는·받는 토픽, 서비스', 'ok');
      } else if (a === 'pn-loop') {
        P2.loop = !P2.loop;
        this.q('[data-line="pn-loop"]')?.classList.toggle('off', !P2.loop);
        this.toggle('pn-loop', P2.loop);
        this.log('peer', P2.loop ? 'loop link robot3 — laptop: now there are two paths to every peer' : 'loop link removed', P2.loop ? '고리 연결 robot3 — 노트북: 이제 모든 피어로 가는 길이 둘' : '고리 연결 끊음');
      } else if (a === 'pn-sub') {
        P2.sub = !P2.sub;
        this.node('pn-lap')?.classList.toggle('off', !P2.sub);
        this.toggle('pn-sub', !P2.sub);
        this.log('peer', P2.sub ? 'laptop subscribes again' : 'laptop unsubscribed: robots stop sending it scan — not even serialized for it', P2.sub ? '노트북이 다시 구독' : '노트북 구독 끊음: 로봇들이 scan 을 보내지 않음 — 직렬화조차 안 함');
      } else if (a === 'pn-disc') {
        await Promise.all([this.fly('peer', PN.r1, PN.lap, 'fb', 700), this.fly('peer', PN.r2, PN.lap, 'fb', 700), this.fly('peer', PN.r3, PN.lap, 'fb', 700)]);
        this.flash('pn-lap');
        this.log('peer', 'srf app list (UDP 9099, 1.5 s): robot1 :9000 · robot2 :9000 · robot3 :9000', 'srf app list (UDP 9099, 1.5 초): robot1 :9000 · robot2 :9000 · robot3 :9000', 'ok');
      } else if (a === 'pn-bad') {
        this.q('[data-line="pn-str"]')?.classList.remove('off');
        await this.fly('peer', [580, 284], [455, 284], 'err', 520);
        this.flash('pn-r3', 'err');
        this.q('[data-line="pn-str"]')?.classList.add('off');
        this.log('peer', 'With security on: stranger → robot3: name and key are not in clients → closed. The reason is only in the log of robot3.', '보안을 켰을 때: stranger → robot3: 이름과 열쇠가 clients 에 없음 → 연결 끊음. 까닭은 robot3 의 로그에만 남습니다.', 'warn');
      }
    }

    // ── Mux ──
    private dg = { unplugged: false, silent: false, busy: false };
    private async dgAct(a: string) {
      const D = this.dg;
      if (a === 'dg-unplug') {
        D.unplugged = !D.unplugged;
        this.toggle('dg-unplug', D.unplugged);
        this.node('dg-lds')?.classList.toggle('bad', D.unplugged);
        this.sub('dg-lds', D.unplugged ? 'driver · ERROR' : 'driver · ok');
        this.log('diag', D.unplugged ? 'LDS-03 unplugged: its next status is ERROR "not connected"' : 'LDS-03 plugged back: status ok', D.unplugged ? 'LDS-03 뽑힘: 다음 보고는 ERROR "not connected"' : 'LDS-03 다시 꽂음: 상태 ok', D.unplugged ? 'warn' : 'ok');
        return;
      }
      if (a === 'dg-silent') {
        D.silent = !D.silent;
        this.toggle('dg-silent', D.silent);
        this.node('dg-slam')?.classList.toggle('off', D.silent);
        this.log('diag', D.silent ? 'node/slam stopped reporting (crashed, or its process is gone)' : 'node/slam reports again', D.silent ? 'node/slam 이 보고를 멈춤 (죽었거나 프로세스가 사라짐)' : 'node/slam 이 다시 보고', D.silent ? 'warn' : 'ok');
        return;
      }
      if (D.busy) return;
      D.busy = true;
      const f = (p: P, q: P, cls = 'msg') => this.fly('diag', p, q, cls, 380);
      const src = ([['nav', 'dg-nav'], ['slam', 'dg-slam'], ['ocr', 'dg-ocr'], ['lds', 'dg-lds']] as const).filter(([k]) => !(k === 'slam' && D.silent));
      await Promise.all(src.map(([k, id]) => { this.flash(id); return f(DG[k], DG.tIn, k === 'lds' && D.unplugged ? 'err' : 'msg'); }));
      this.flash('dg-topic');
      await f(DG.tOut, DG.aIn);
      this.flash('dg-agg');
      const level = D.silent ? 'STALE' : D.unplugged ? 'ERROR' : 'OK';
      await Promise.all([f(DG.aOut, DG.agg).then(() => this.flash('dg-all')), f(DG.aOut, DG.top, level === 'OK' ? 'res' : 'err').then(() => this.flash('dg-top', level === 'OK' ? 'hit' : 'err'))]);
      this.sub('dg-top', level);
      this.node('dg-top')?.classList.toggle('bad', level !== 'OK');
      const groups = '/Nodes ' + (D.silent ? 'Stale' : 'OK') + ' · /Wheels OK · /Lidar ' + (D.unplugged ? 'Error' : 'OK');
      this.log('diag', 'diagnostics_agg: ' + groups + (D.silent ? ' (node/slam silent past stale_timeout → STALE, kept in the list)' : ''), 'diagnostics_agg: ' + groups + (D.silent ? ' (node/slam 이 stale_timeout 넘게 조용 → STALE, 목록에 남음)' : ''));
      this.log('diag', 'diagnostics_toplevel_state: ' + level + (level === 'STALE' ? ' (STALE ranks worse than ERROR)' : ''), 'diagnostics_toplevel_state: ' + level + (level === 'STALE' ? ' (STALE 은 ERROR 보다 나쁨)' : ''), level === 'OK' ? 'ok' : 'warn');
      D.busy = false;
    }
    private mx = { last: { nav: -1e9, script: -1e9, teleop: -1e9 } as Record<string, number>, estop: false, navLoop: 0 };
    private mxWinner(): string | null {
      const now = w.performance.now();
      const pr: Record<string, number> = { nav: 10, script: 50, teleop: 100 };
      if (this.mx.estop) return null;
      const live = Object.keys(pr).filter(k => now - this.mx.last[k] < 2000);
      return live.sort((a1, b1) => pr[b1] - pr[a1])[0] ?? null;
    }
    private async mxSend(src: string) {
      this.mx.last[src] = w.performance.now();
      await this.fly('mux', MX[src], MX.muxIn, 'msg', 380);
      const win = this.mxWinner();
      this.sub('mx-mux', 'active: ' + (this.mx.estop ? 'locked' : win ?? '—'));
      ['nav', 'script', 'teleop'].forEach(k => this.node('mx-' + k)?.classList.toggle('busy', k === win));
      if (win !== src) {
        this.flash('mx-mux', 'err');
        this.log('mux', src + ': dropped — ' + (this.mx.estop ? 'e_stop lock engaged' : win + ' has higher priority and is live'), src + ': 버림 — ' + (this.mx.estop ? 'e_stop 잠금 중' : win + ' 이 더 높고 살아 있음'), 'warn');
        return;
      }
      this.flash('mx-mux');
      await this.fly('mux', MX.muxOut, MX.out, 'msg', 260); this.flash('mx-out');
      await this.fly('mux', MX.outR, MX.sm, 'msg', 260); this.flash('mx-sm');
    }
    private mxAct(a: string) {
      const M = this.mx;
      if (a === 'mx-nav') {
        if (M.navLoop) { w.clearInterval(M.navLoop); this.loops = this.loops.filter(x => x !== M.navLoop); M.navLoop = 0; this.toggle('mx-nav', false); this.log('mux', 'navigation stopped sending — it goes stale after 2 s', '내비게이션이 보내기를 멈춤 — 2 초 뒤 죽은 입력'); return; }
        M.navLoop = w.setInterval(() => void this.mxSend('nav'), 700) as unknown as number;
        this.loops.push(M.navLoop);
        this.toggle('mx-nav', true);
        this.log('mux', 'navigation publishes cmd_vel_nav every 0.7 s', '내비게이션이 0.7 초마다 cmd_vel_nav 발행');
        void this.mxSend('nav');
      } else if (a === 'mx-script') {
        void this.mxSend('script');
        this.log('mux', 'script: one cmd_vel_script (priority 50)', '스크립트: cmd_vel_script 하나 (우선순위 50)');
      } else if (a === 'mx-teleop') {
        let n = 0;
        const id = w.setInterval(() => { void this.mxSend('teleop'); if (++n >= 4) { w.clearInterval(id); this.loops = this.loops.filter(x => x !== id); } }, 400) as unknown as number;
        this.loops.push(id);
        this.log('mux', 'teleop: W pressed for 1.6 s — teleop (100) wins while it is live, then navigation takes over again', 'teleop: 1.6 초 동안 W — 살아 있는 동안 teleop(100)이 이기고, 끝나면 다시 내비게이션', 'ok');
      } else if (a === 'mx-estop') {
        M.estop = !M.estop;
        this.node('mx-estop')?.classList.toggle('err', M.estop);
        this.toggle('mx-estop', M.estop);
        this.sub('mx-mux', 'active: ' + (M.estop ? 'locked' : this.mxWinner() ?? '—'));
        this.log('mux', M.estop ? 'e_stop = true: every input at or below 255 is blocked' : 'e_stop = false: inputs flow again', M.estop ? 'e_stop = true: 255 이하 입력 모두 막힘' : 'e_stop = false: 입력이 다시 흐름', M.estop ? 'warn' : 'ok');
      }
    }

    // ── Hardware · Sensor · Control ──
    private async hwAct(a: string) {
      const H = this.hw;
      const f = (a1: P, b1: P, cls = 'msg') => this.fly('hw', a1, b1, cls, 360);
      if (a === 'hw-tick') {
        const sensor = (async () => {
          if (H.unplugged) {
            this.flash('hw-sensor', 'err');
            this.log('hardware', 'Lds03Sensor.read() → false: not connected. Diagnostics LDS-03: ERROR "not connected"', 'Lds03Sensor.read() → false: 연결 안 됨. 진단 LDS-03: ERROR "not connected"', 'warn');
            return;
          }
          await f(HWP.lds, HWP.sensorIn); this.flash('hw-sensor');
          await f(HWP.sensorOut, HWP.scanIn); this.flash('hw-scan');
          await f(HWP.scanOut, HWP.slam); this.flash('hw-slam');
          this.log('hardware', 'devices(): Lds03Sensor.read() → publish scan', 'devices(): Lds03Sensor.read() → scan 발행');
        })();
        const imu = (async () => {
          await f(HWP.board, HWP.imuIn); this.flash('hw-imu');
          await f(HWP.imuOut, HWP.imuT); this.flash('hw-imut');
        })();
        const control = (async () => {
          await f(HWP.board, HWP.ctlIn); this.flash('hw-control');
          await Promise.all([
            f(HWP.ctlOut, HWP.jsb).then(() => { this.flash('hw-jsb'); return f(HWP.jsbOut, HWP.js); }).then(() => this.flash('hw-js')),
            f(HWP.ctlOut, HWP.dd).then(() => { this.flash('hw-dd'); return f(HWP.ddOut, HWP.ddR); }).then(() => this.flash('hw-ddr')),
          ]);
          this.log('hardware', 'devices(): read() wheel/position → hook: JSB → joint_states, DiffDrive → odom', 'devices(): read() wheel/position → 훅: JSB → joint_states, DiffDrive → odom');
        })();
        await Promise.all([sensor, imu, control]);
      } else if (a === 'hw-two') {
        this.flash('hw-board');
        await Promise.all([
          f(HWP.board, HWP.ctlIn).then(() => this.flash('hw-control')),
          f(HWP.board, HWP.imuIn).then(() => { this.flash('hw-imu'); return f(HWP.imuOut, HWP.imuT); }).then(() => this.flash('hw-imut')),
        ]);
        this.log('hardware', 'OpenCR is one serial link (Hardware). OpenCrControl reads wheel positions and writes wheel speeds; OpenCrImuSensor reads the IMU and publishes imu. context.devices() runs both. Same device, two roles, each on its own period.', 'OpenCR 은 시리얼 연결 하나(Hardware). OpenCrControl 은 바퀴 위치를 읽고 바퀴 속도를 쓰고, OpenCrImuSensor 는 IMU 를 읽어 imu 를 발행. 둘 다 context.devices() 가 돌림. 장치 하나, 역할 둘, 주기도 각자.', 'ok');
      } else if (a === 'hw-drive') {
        await f(HWP.ddR, HWP.ddOut); this.flash('hw-dd');
        await f(HWP.dd, HWP.ctlOut, 'res'); this.flash('hw-control');
        await f(HWP.ctlIn, HWP.board, 'res'); this.flash('hw-board');
        this.log('hardware', 'cmd_vel → DiffDrive.update() sets wheel/velocity commands → write() sends them to the board', 'cmd_vel → DiffDrive.update() 가 wheel/velocity 명령을 쓰고 → write() 가 보드로 보냄', 'ok');
      } else if (a === 'hw-arm') {
        const [src, ctl, from, id] = H.manual ? [HWP.arm, HWP.fwd, HWP.fwdOut, 'hw-fwd'] : [HWP.traj, HWP.jtc, HWP.jtcOut, 'hw-jtc'];
        await f(src, from); this.flash(id);
        await f(ctl, HWP.ctlOut, 'res'); this.flash('hw-control');
        this.log('hardware', (H.manual ? 'arm_joint_command → Forward' : 'follow_joint_trajectory → JTC (interpolated)') + ' → joint/position commands', (H.manual ? 'arm_joint_command → Forward' : 'follow_joint_trajectory → JTC (보간)') + ' → joint/position 명령', 'ok');
      } else if (a === 'hw-switch') {
        H.manual = !H.manual;
        this.node('hw-jtc')?.classList.toggle('off', H.manual);
        this.node('hw-fwd')?.classList.toggle('off', !H.manual);
        this.toggle('hw-switch', H.manual);
        this.log('hardware', 'switch_controller start [' + (H.manual ? 'forward' : 'jtc') + '] stop [' + (H.manual ? 'jtc' : 'forward') + '] → switched', 'switch_controller start [' + (H.manual ? 'forward' : 'jtc') + '] stop [' + (H.manual ? 'jtc' : 'forward') + '] → switched', 'ok');
      } else if (a === 'hw-both') {
        const other = H.manual ? 'hw-jtc' : 'hw-fwd';
        this.flash(other, 'err');
        this.log('hardware', 'switch_controller start [' + (H.manual ? 'jtc' : 'forward') + '] → failed: joint1/position is claimed by an active controller', 'switch_controller start [' + (H.manual ? 'jtc' : 'forward') + '] → 실패: joint1/position 을 활성 컨트롤러가 쓰고 있음', 'warn');
      } else if (a === 'hw-unplug') {
        H.unplugged = !H.unplugged;
        this.node('hw-lds')?.classList.toggle('off', H.unplugged);
        this.toggle('hw-unplug', H.unplugged);
        this.log('hardware', H.unplugged ? 'LDS-03 unplugged: is_connected() = false' : 'LDS-03 reconnected: the reader loop opens the port again', H.unplugged ? 'LDS-03 뽑힘: is_connected() = false' : 'LDS-03 다시 연결: 읽기 루프가 포트를 다시 엶', H.unplugged ? 'warn' : 'ok');
      }
    }

    // ── Topic ──
    private renderQueue() {
      const T = this.topic, depth = QOS[T.qos].depth;
      this.shadowRoot?.querySelectorAll('[data-q]').forEach(el => {
        const i = Number((el as HTMLElement).dataset.q);
        el.setAttribute('class', 'q' + (i >= depth ? ' none' : i < T.queue.length ? ' full' : ''));
      });
      this.sub('t-drop', 'queue ' + T.queue.length + '/' + depth + ' · dropped ' + T.dropped);
    }
    private async topicPublish() {
      const T = this.topic;
      const n = ++T.seq;
      T.last = n;
      this.sub('t-lidar', 'publish #' + n);
      await this.fly('topic', TP.pub, TP.chIn);
      this.flash('t-chan');
      const targets: Array<[string, P]> = [['t-slam', TP.slam], ['t-viewer', TP.viewer]];
      if (T.late) targets.push(['t-late', TP.late]);
      await Promise.all(targets.map(async ([id, p]) => {
        await this.fly('topic', TP.chOut, p);
        this.topicDeliver(id, n);
      }));
    }
    private topicDeliver(id: string, n: number) {
      const T = this.topic;
      if (id === 't-viewer' && T.slow) {
        T.queue.push(n);
        if (T.queue.length > QOS[T.qos].depth) {
          const old = T.queue.shift();
          T.dropped++;
          this.flash('t-viewer', 'err');
          this.log('topic', 'viewer queue full (depth ' + QOS[T.qos].depth + ') → dropped #' + old + ', the oldest', 'viewer 큐가 가득(depth ' + QOS[T.qos].depth + ') → 가장 오래된 #' + old + ' 를 버림', 'warn');
        }
        this.renderQueue();
        return;
      }
      this.flash(id);
      this.sub(id, 'got #' + n);
    }
    private topicAuto() {
      const T = this.topic;
      if (T.auto) { this.stop(T.auto); T.auto = 0; }
      else T.auto = this.every(450, () => this.topicPublish());
      this.toggle('topic-auto', !!T.auto);
    }
    private topicSlow() {
      const T = this.topic;
      T.slow = !T.slow;
      this.toggle('topic-slow', T.slow);
      if (T.slow) {
        T.drain = this.every(1300, () => {
          const n = T.queue.shift();
          if (n === undefined) return;
          this.flash('t-viewer');
          this.sub('t-viewer', 'got #' + n);
          this.renderQueue();
        });
        this.log('topic', 'viewer now handles one message every 1.3 s — publish faster than that', '이제 viewer 는 1.3 초에 하나씩만 처리 — 그보다 빨리 발행해 보세요');
      } else {
        this.stop(T.drain);
        T.queue = [];
        this.renderQueue();
      }
    }
    private async topicLate() {
      const T = this.topic;
      T.late = !T.late;
      this.toggle('topic-late', T.late);
      this.node('t-late')?.classList.toggle('off', !T.late);
      this.q('[data-line="late"]')?.classList.toggle('off', !T.late);
      if (!T.late) { this.sub('t-late', 'not subscribed'); return; }
      this.sub('t-late', 'subscribed');
      if (QOS[T.qos].latch && T.last) {
        await this.fly('topic', TP.chOut, TP.late, 'res');
        this.flash('t-late');
        this.sub('t-late', 'got #' + T.last + ' (history)');
        this.log('topic', 'latched: the channel handed #' + T.last + ' to the late subscriber at once', 'latch: 통로가 기억해 둔 #' + T.last + ' 를 늦게 온 구독자에게 바로 줌', 'ok');
      } else {
        this.log('topic', 'not latched: map_saver gets nothing until the next publish', 'latch 아님: 다음 발행 전까지 map_saver 는 아무것도 못 받음');
      }
    }
    private topicQos(k: string) {
      const T = this.topic;
      if (!QOS[k]) return;
      T.qos = k;
      T.queue = [];
      T.dropped = 0;
      this.shadowRoot?.querySelectorAll('[data-act^="qos-"]').forEach(el => el.classList.toggle('on', (el as HTMLElement).dataset.act === 'qos-' + k));
      this.sub('t-chan', QOS[k].name);
      this.renderQueue();
      this.log('topic', QOS[k].name + ': depth ' + QOS[k].depth + (QOS[k].latch ? ', latched' : ''), QOS[k].name + ': depth ' + QOS[k].depth + (QOS[k].latch ? ', latch' : ''));
    }

    // ── Service ──
    private svcRemote() {
      const S = this.svc;
      if (S.busy) return;
      S.remote = !S.remote;
      this.toggle('svc-remote', S.remote);
      this.node('s-handler')?.classList.toggle('off', S.remote);
      this.q('[data-line="local"]')?.classList.toggle('off', S.remote);
      ['s-peer', 's-remote'].forEach(id => this.node(id)?.classList.toggle('off', !S.remote));
      ['r1', 'r2'].forEach(id => this.q('[data-line="' + id + '"]')?.classList.toggle('off', !S.remote));
    }
    private async svcCall(value: boolean | null) {
      const S = this.svc;
      if (S.busy) return;
      S.busy = true;
      const name = value === null ? 'enabel' : 'enable';
      this.log('service', 'call_service("' + name + '", ' + (value === null ? 'true' : value) + ')', 'call_service("' + name + '", ' + (value === null ? 'true' : value) + ')');
      await this.fly('service', SP.caller, SP.reg);
      if (value === null) {
        this.flash('s-reg', 'err');
        this.log('service', 'ServiceNotFoundError: no server for "enabel" here or on any peer', 'ServiceNotFoundError: 이 프로세스에도 피어에도 "enabel" 서버가 없음', 'warn');
        S.busy = false;
        return;
      }
      const handler = S.remote ? 's-remote' : 's-handler';
      if (S.remote) {
        await this.fly('service', SP.regDown, SP.peer);
        this.flash('s-peer');
        await this.fly('service', SP.peerOut, SP.remote);
      } else {
        await this.fly('service', SP.regOut, SP.handler);
      }
      this.flash(handler);
      this.sub(handler, 'enabled_ = ' + value);
      if (S.remote) {
        this.log('service', 'no local server → sent to the peer, response matched by request_id', '이 프로세스에 서버가 없음 → 피어로 보내고 request_id 로 응답을 짝지음');
        await this.fly('service', SP.remote, SP.peerOut, 'res');
        await this.fly('service', SP.peer, SP.regDown, 'res');
      } else {
        this.log('service', 'handler ran on the caller\'s thread — not queued', '핸들러는 부른 쪽 스레드에서 실행 — 큐를 거치지 않음');
        await this.fly('service', SP.handler, SP.regOut, 'res');
      }
      await this.fly('service', SP.reg, SP.caller, 'res');
      this.flash('s-caller');
      this.log('service', '← SetBoolResponse{true, "ok"}', '← SetBoolResponse{true, "ok"}', 'ok');
      S.busy = false;
    }

    // ── Action ──
    private actState(s: string, id: number) {
      this.shadowRoot?.querySelectorAll('[data-state]').forEach(el => el.classList.toggle('on', (el as HTMLElement).dataset.state === s));
      this.sub('a-server', 'goal ' + id + ' · ' + s);
    }
    private actBar(p: number) {
      this.q('[data-bar]')?.setAttribute('width', String(1.5 * p));
    }
    private actQueue() {
      this.sub('a-queue', 'queue ' + this.act.queue.length);
    }
    private async actSend(empty: boolean) {
      const A = this.act;
      const g = { id: ++A.seq, progress: 0, cancel: false, fail: false };
      this.log('action', 'send_goal(goal ' + g.id + (empty ? ', empty' : '') + ')', 'send_goal(goal ' + g.id + (empty ? ', 빈 값' : '') + ')');
      await this.fly('action', AP.c1, AP.s1);
      if (empty) {
        this.flash('a-server', 'err');
        this.actState('Rejected', g.id);
        this.log('action', 'GoalCallback returned false → Rejected, done at once', 'GoalCallback 이 false → Rejected, 바로 끝', 'warn');
        await this.fly('action', AP.s1, AP.c1, 'err');
        return;
      }
      await this.fly('action', AP.s1, AP.c1, 'res', 300);
      if (A.cur) {
        A.queue.push(g);
        this.actQueue();
        this.log('action', 'accepted, queued behind goal ' + A.cur.id + ' — one goal at a time', '수락, goal ' + A.cur.id + ' 뒤에서 대기 — 한 번에 하나');
        return;
      }
      this.actStart(g);
    }
    private actStart(g: { id: number; progress: number; cancel: boolean; fail: boolean }) {
      const A = this.act;
      A.cur = g;
      this.actState('Accepted', g.id);
      this.actBar(0);
      A.loop = this.every(420, () => this.actStep());
    }
    private actStep() {
      const A = this.act, g = A.cur;
      if (!g) return;
      if (g.cancel) { this.actFinish('Canceled'); return; }
      if (g.fail) { this.actFinish('Aborted'); return; }
      g.progress += 10;
      this.actBar(g.progress);
      this.fly('action', AP.s3, AP.c3, 'fb', 320);
      if (g.progress >= 100) this.actFinish('Succeeded');
    }
    private async actFinish(status: string) {
      const A = this.act, g = A.cur;
      if (!g) return;
      this.stop(A.loop);
      A.cur = null;
      await this.fly('action', AP.s3, AP.c3, status === 'Succeeded' ? 'res' : 'err');
      this.actState(status, g.id);
      this.flash('a-client', status === 'Succeeded' ? 'hit' : 'err');
      const why: Record<string, [string, string]> = {
        Succeeded: ['execute returned a value', 'execute 가 값을 돌려줌'],
        Canceled: ['execute saw is_cancel_requested() and returned', 'execute 가 is_cancel_requested() 를 보고 끝냄'],
        Aborted: ['execute threw', 'execute 에서 예외'],
      };
      this.log('action', 'result: ' + status + ' — ' + why[status][0], '결과: ' + status + ' — ' + why[status][1], status === 'Succeeded' ? 'ok' : 'warn');
      const next = A.queue.shift();
      this.actQueue();
      if (next) w.setTimeout(() => this.actStart(next), 500);
      else w.setTimeout(() => { if (!this.act.cur) this.actBar(0); }, 900);
    }
    private async actCancel() {
      const A = this.act;
      const queued = A.queue[A.queue.length - 1];
      if (!A.cur && !queued) {
        this.log('action', 'cancel_goal → false (nothing running)', 'cancel_goal → false (도는 goal 없음)');
        return;
      }
      await this.fly('action', AP.c2, AP.s2, 'err');
      if (queued) {
        A.queue.pop();
        this.actQueue();
        this.log('action', 'goal ' + queued.id + ' was still waiting → Canceled without running', 'goal ' + queued.id + ' 은 아직 대기 중 → 돌지 않고 Canceled', 'warn');
        return;
      }
      if (A.cur) {
        A.cur.cancel = true;
        this.log('action', 'cancel flag set on goal ' + A.cur.id + ' — execute decides when to stop', 'goal ' + A.cur.id + ' 에 취소 깃발 — 언제 멈출지는 execute 가 정함');
      }
    }
    private actThrow() {
      if (this.act.cur) this.act.cur.fail = true;
      else this.log('action', 'send a goal first', '먼저 goal 을 보내세요');
    }

    // ── Parameter ──
    private async parSet(v: number) {
      const P = this.par;
      if (P.busy) return;
      P.busy = true;
      this.log('param', 'set_parameters(talker, rate = ' + v + ')', 'set_parameters(talker, rate = ' + v + ')');
      await this.fly('param', PP.viewer, PP.talker);
      if (!(v > 0)) {
        this.flash('p-talker', 'err');
        await this.fly('param', PP.talker, PP.viewer, 'err');
        this.log('param', 'rejected: the validator hz > 0 said no — value stays ' + P.rate.toFixed(1), '거절: 검사기 hz > 0 이 거부 — 값은 ' + P.rate.toFixed(1) + ' 그대로', 'warn');
        P.busy = false;
        return;
      }
      const old = P.rate;
      P.rate = v;
      this.flash('p-talker');
      this.sub('p-talker', 'rate = ' + v.toFixed(1));
      this.log('param', 'on_change(' + v + ') ran on the caller\'s thread', 'on_change(' + v + ') 가 부른 쪽 스레드에서 실행');
      await Promise.all([this.fly('param', PP.talker, PP.viewer, 'res'), this.fly('param', PP.tOut, PP.events)]);
      this.flash('p-events');
      this.log('param', 'parameter_events: {talker, rate, ' + old + ' → ' + v + '}', 'parameter_events: {talker, rate, ' + old + ' → ' + v + '}', 'ok');
      P.busy = false;
    }

    private async parRo() {
      const P = this.par;
      if (P.busy) return;
      P.busy = true;
      this.log('param', 'set_parameters(talker, scan_topic = "lidar")', 'set_parameters(talker, scan_topic = "lidar")');
      await this.fly('param', PP.viewer, PP.talker);
      this.flash('p-talker', 'err');
      await this.fly('param', PP.talker, PP.viewer, 'err');
      this.log('param', 'rejected: scan_topic is read-only (wired at startup) — describe_parameters reports read_only', '거절: scan_topic 은 읽기 전용(켤 때 연결됨) — describe_parameters 가 read_only 로 알려 줌', 'warn');
      P.busy = false;
    }

    // ── Timer ──
    private timTick() {
      const M = this.tim;
      const now = w.performance.now();
      this.flash('m-timer');
      if (now < M.busyUntil) {
        M.missed++;
        this.sub('m-cb', 'calls ' + M.calls + ' · missed ' + M.missed);
        this.log('timer', 'tick skipped — tick() is still running (missed ' + M.missed + ')', '틱 건너뜀 — tick() 이 아직 도는 중 (missed ' + M.missed + ')', 'warn');
        return;
      }
      const run = M.slow ? M.period * 2300 : 250;
      M.busyUntil = now + run + 700;
      this.fly('timer', MP.timer, MP.strandIn, 'msg', 320).then(() => {
        this.flash('m-strand');
        return this.fly('timer', MP.strandOut, MP.cb, 'msg', 320);
      }).then(() => {
        M.calls++;
        this.sub('m-cb', 'calls ' + M.calls + ' · missed ' + M.missed);
        const g = this.node('m-cb');
        g?.classList.add('busy');
        w.setTimeout(() => g?.classList.remove('busy'), run);
      });
    }
    private timRun() {
      const M = this.tim;
      if (M.run) { this.stop(M.run); M.run = 0; }
      else { M.run = this.every(M.period * 1000, () => this.timTick()); this.timTick(); }
      this.toggle('tim-run', !!M.run);
    }
    private timPeriod(p: number) {
      const M = this.tim;
      M.period = p;
      this.sub('m-timer', 'period ' + p.toFixed(1) + ' s');
      this.shadowRoot?.querySelectorAll('[data-act^="period-"]').forEach(el => el.classList.toggle('on', (el as HTMLElement).dataset.act === 'period-' + p.toFixed(1)));
      if (M.run) { this.stop(M.run); M.run = this.every(p * 1000, () => this.timTick()); }
      this.log('timer', 'period is fixed at creation — this makes a new timer of ' + p.toFixed(1) + ' s', '주기는 만들 때 정해짐 — ' + p.toFixed(1) + ' s 짜리 타이머를 새로 만든 셈');
    }

    @onConnectedBodyShadow
    render() {
      const tabs = TABS.map((x, i) => '<button class="tab' + (i === 0 ? ' on' : '') + '" data-tab="' + x.id + '"><i class="fa-solid ' + x.icon + '"></i>' + t(x.name[0], x.name[1]) + '</button>').join('');
      const stages = TABS.map((x, i) => '<svg class="stage' + (i === 0 ? ' on' : '') + '" data-stage="' + x.id + '" viewBox="0 0 640 320" role="img" aria-label="' + x.name[0] + '">' + STAGES[x.id] + '</svg>').join('');
      const panes = TABS.map((x, i) =>
        '<div class="pane' + (i === 0 ? ' on' : '') + '" data-pane="' + x.id + '">' +
        '<p class="lead2">' + t(x.lead[0], x.lead[1]) + '</p>' +
        '<div class="controls">' + x.controls + '</div>' +
        '<div class="log" data-log="' + x.id + '" aria-live="polite"><div class="ll hint">' + t('Press a button — what happens shows up here.', '버튼을 눌러 보세요 — 일어난 일이 여기에 찍힙니다.') + '</div></div>' +
        '<ul>' + x.points.map(([en, ko]) => '<li>' + t(en, ko) + '</li>').join('') + '</ul>' +
        withCopy('<pre><code class="hljs language-cpp">' + x.code + '</code></pre>', 'C++') +
        '<div class="ros"><b>ROS 2</b> ' + esc(x.ros) + '</div>' +
        '</div>').join('');
      return [
        '<style>', GlobalStyle, STYLE, NET_STYLE, PageStyle, '</style>',
        '<div class="wrap">',
        '<div class="kicker">srf-engine</div>',
        '<h1>' + t('The core: nodes that talk.', '코어: 서로 말하는 노드들.') + '</h1>',
        '<p class="lead">' + t('A small C++20 library under every srf robot. The same code runs in one process, across machines, or in the simulator.', '모든 srf 로봇의 바탕이 되는 작은 C++20 라이브러리. 같은 코드가 한 프로세스에서도, 여러 머신에서도, 시뮬레이터에서도 돕니다.') + '</p>',
        '<div class="cta-row"><div class="btn primary" data-path="/package/srf-engine"><i class="fa-solid fa-book-open"></i>' + t('Read the README', 'README 읽기') + '</div>',
        '<a class="btn" href="' + repoUrl('srf-engine') + '/blob/main/docs/README.md" target="_blank" rel="noopener"><i class="fa-brands fa-github"></i>' + t('Engine guide', '엔진 가이드') + '</a></div>',

        '<section><div class="kicker">' + t('The big picture', '큰 그림') + '</div>',
        '<h2>' + t('One Context, many nodes.', 'Context 하나, 노드 여럿.') + '</h2>',
        '<p class="sub" lang="en">An <b>App</b> creates the <b>Context</b> and the nodes. The Context holds what nodes share: the registries for topics and services, timers, parameters, time and the worker pool. <b>Click a box</b> to try it below.</p>',
        '<p class="sub" lang="ko"><b>App</b> 이 <b>Context</b> 와 노드를 만듭니다. Context 는 노드들이 함께 쓰는 것을 가집니다: 토픽·서비스 등록부, 타이머, 파라미터, 시간, 작업 풀. <b>상자를 누르면</b> 아래에서 직접 해 볼 수 있습니다.</p>',
        '<div class="card">' + OVERVIEW + '</div></section>',

        '<section id="playground"><div class="kicker">' + t('Playground', '놀이터') + '</div>',
        '<h2>' + t('Press the buttons.', '버튼을 눌러 보세요.') + '</h2>',
        '<div class="tabs" role="tablist">' + tabs + '</div>',
        '<div class="play"><div class="card stage-card">' + stages + '</div><div class="panes">' + panes + '</div></div></section>',

        show({ id: 'peer', kicker: ['PeerNetwork · robot to robot', 'PeerNetwork · 로봇과 로봇'], h2: ['Robots talk to robots. Write one address.', '로봇끼리 말합니다. 주소 하나만 적으세요.'],
          sub: ['The feature srf is built around: the same topics, services, actions and parameters cross processes, machines and whole fleets over plain TCP — no DDS, no config. Press the buttons.', 'srf 가 중심에 둔 기능: 같은 토픽·서비스·액션·파라미터가 평범한 TCP 로 프로세스·머신·로봇 무리 전체를 건넙니다 — DDS 도 설정도 없이. 버튼을 눌러 보세요.'],
          svg: PEER, buttons: [[btn('pn-pub', 'robot1 publishes scan', 'robot1 이 scan 발행', 'primary'), btn('pn-cmd', 'laptop sends cmd_vel', '노트북이 cmd_vel 보냄'), btn('pn-svc', 'laptop calls robot1', '노트북이 robot1 호출'), btn('pn-apps', 'Who is there? (srf/apps)', '누가 있나? (srf/apps)')],
            [btn('pn-loop', 'Add the loop link', '고리 연결 켜기'), btn('pn-sub', 'laptop unsubscribes', '노트북 구독 끊기'), btn('pn-disc', 'Discover', '찾기'), btn('pn-bad', 'A stranger tries', '모르는 App 이 시도')]],
          cards: PEER_CARDS, code: PEER_CODE, ros: 'DDS: vendor, domain ID, QoS XML, multicast; every participant to every other (N²). srf: one TCP link per pair, relayed, once-only.',
          more: ['docs/peer-network.md', repoUrl('srf-engine') + '/blob/main/docs/peer-network.md'] }),
        netHtml(),
        securityHtml(),
        pluginHtml(),

        show({ id: 'hardware', kicker: ['Hardware · Sensor · Control', 'Hardware · Sensor · Control'], h2: ['From a serial port to a topic.', '시리얼 포트에서 토픽까지.'],
          sub: ['Three small layers sit between a device and the nodes. One cycle, drive, move the arm, switch controllers, unplug the lidar.', '장치와 노드 사이에 작은 층 셋이 있습니다. 한 주기, 주행, 팔 움직이기, 컨트롤러 바꾸기, 라이다 뽑기.'],
          svg: HW_SVG, buttons: [[btn('hw-tick', 'One cycle', '한 주기', 'primary'), btn('hw-drive', 'cmd_vel', 'cmd_vel'), btn('hw-arm', 'Move the arm', '팔 움직이기'), btn('hw-two', 'One board, two roles', '보드 하나, 역할 둘')],
            [btn('hw-switch', 'Switch JTC ⇄ Forward', 'JTC ⇄ Forward 바꾸기'), btn('hw-both', 'Start both', '둘 다 켜기'), btn('hw-unplug', 'Unplug the lidar', '라이다 뽑기')]],
          cards: HW_CARDS, code: HW_CODE, ros: 'hardware_interface + controller_manager + ros2_controllers — same controller type names, 5 services (list · list types · load · configure · switch), no URDF <ros2_control> tag',
          more: ['srf-control docs/control.md', repoUrl('srf-control') + '/blob/main/docs/control.md'] }),

        show({ id: 'mux', kicker: ['Command mux', '명령 mux'], h2: ['Many drivers, one wheel.', '모는 쪽은 여럿, 바퀴는 하나.'],
          sub: ['Navigation, a script and a person all want to drive. A mux forwards only the highest-priority input that is still alive — and a lock stops them all.', '내비게이션, 스크립트, 사람이 모두 몰고 싶어 합니다. mux 는 아직 살아 있는 입력 중 우선순위가 가장 높은 것만 내보내고, 잠금은 모두를 멈춥니다.'],
          svg: MUX_SVG, buttons: [[btn('mx-nav', 'Navigation drives', '내비게이션 주행', 'primary'), btn('mx-script', 'Script sends', '스크립트가 보냄'), btn('mx-teleop', 'Teleop cuts in', 'teleop 끼어들기')],
            [btn('mx-estop', 'E-stop', '비상 정지')]],
          cards: MUX_CARDS, code: MUX_CODE, ros: 'twist_mux — same inputs / priorities / locks model; the next stage (velocity_smoother) ramps to zero when every input goes stale',
          more: ['srf-mux docs/twist_mux.md', repoUrl('srf-mux') + '/blob/main/docs/twist_mux.md'] }),

        show({ id: 'diag', kicker: ['Diagnostics', '진단'], h2: ['Is the robot healthy? One topic says.', '로봇이 멀쩡한가? 토픽 하나가 답합니다.'],
          sub: ['Every node and driver reports on diagnostics; the aggregator turns it into one view and one level. Run a round, unplug the lidar, let a node go silent.', '모든 노드와 드라이버가 diagnostics 에 보고하고, aggregator 가 그것을 한 장과 한 단계로 만듭니다. 한 번 돌리고, 라이다를 뽑고, 노드 하나를 조용하게 만들어 보세요.'],
          svg: DG_SVG, buttons: [[btn('dg-round', 'Report round', '보고 한 번', 'primary'), btn('dg-unplug', 'Unplug the lidar', '라이다 뽑기'), btn('dg-silent', 'slam goes silent', 'slam 이 조용해짐')]],
          cards: DG_CARDS, code: DG_CODE, ros: 'diagnostic_msgs + diagnostic_aggregator — same DiagnosticArray / DiagnosticStatus, levels OK · WARN · ERROR · STALE, diagnostics_agg and diagnostics_toplevel_state',
          more: ['docs/nodes/diagnostic_aggregator.md', repoUrl('srf-engine') + '/blob/main/docs/nodes/diagnostic_aggregator.md'] }),

        '<section id="reference"><div class="kicker">' + t('Reference', '참조') + '</div>',
        '<h2>' + t('QoS, remapping, parameters, app settings and message types.', 'QoS, 이름 바꾸기, 파라미터, App 설정, 메시지 타입.') + '</h2>',
        
        '<h3>QoS</h3>',
        '<p class="sub">' + t('A QoS is four fields: <code>depth</code> and <code>durability</code> here, and <code>lifespan</code> and <code>deadline</code> just below. For a subscriber, depth is its queue: when full, the oldest message is dropped (KEEP_LAST). For a TransientLocal publisher, it is how many recent messages are kept for late subscribers. There is no reliability setting: inside a process delivery is a queue, across processes it is TCP. On a slow link the send queue also drops its oldest message when it passes depth. The profiles keep the ROS 2 depths:', 'QoS 는 네 값입니다: 여기의 <code>depth</code> 와 <code>durability</code>, 그리고 바로 아래의 <code>lifespan</code> 과 <code>deadline</code>. 구독 쪽 depth 는 큐 크기라서, 차면 가장 오래된 메시지를 버립니다(KEEP_LAST). TransientLocal 발행 쪽 depth 는 늦게 온 구독자를 위해 기억할 최근 메시지 수입니다. reliability 설정은 없습니다: 프로세스 안은 큐, 프로세스 사이는 TCP 입니다. 느린 연결에서는 보내는 큐도 depth 를 넘으면 가장 오래된 메시지를 버립니다. 프로필은 ROS 2 의 depth 를 그대로 씁니다:') + '</p>',
        '<div class="card table"><table><thead><tr><th>' + t('Profile', '프로필') + '</th><th>depth</th><th>durability</th><th>' + t('For', '쓰는 곳') + '</th><th>ROS 2</th></tr></thead><tbody>',
        QOS_ROWS.map(r => '<tr><td><code>' + r[0] + '</code></td><td>' + r[1] + '</td><td>' + r[2] + '</td><td>' + t(r[3][0], r[3][1]) + '</td><td>' + esc(r[4]) + '</td></tr>').join(''),
        '</tbody></table></div>',
        '<ul class="facts">',
        '<li>' + t('Your own: <code>srf_engine::QoS{20, srf_engine::Durability::TransientLocal}</code>.', '직접 만들기: <code>srf_engine::QoS{20, srf_engine::Durability::TransientLocal}</code>.') + '</li>',
        '<li>' + t('Latching needs both sides: a TransientLocal publisher remembers, and only a TransientLocal subscriber is handed the remembered messages when it joins.', 'latch 는 양쪽 다 필요합니다: TransientLocal 발행자가 기억하고, TransientLocal 구독자만 붙을 때 그 기억을 받습니다.') + '</li>',
        '<li>' + t('Each subscription counts what it dropped (<code>dropped()</code>), so a slow callback shows up as a number, not a mystery.', '구독마다 버린 수를 셉니다(<code>dropped()</code>). 느린 콜백이 수수께끼가 아니라 숫자로 보입니다.') + '</li>',
        '</ul>',
        
        '<h3 id="qos-time">' + t('QoS time: lifespan and deadline', 'QoS 시간: lifespan 과 deadline') + '</h3>',
        '<p class="sub">' + t('Two QoS fields in seconds, with the ROS 2 meaning: drop what is too old, and tell me when messages stop coming.', 'QoS 의 초 단위 값 둘 (뜻은 ROS 2 와 같음): 너무 늦은 것은 버리고, 메시지가 끊기면 알려 달라.') + '</p>',
        withCopy('<pre><code class="hljs language-cpp">' + QT_CODE + '</code></pre>', 'C++'),
        '<ul class="facts">' + QT_FACTS.map(f => '<li>' + t(f[0], f[1]) + '</li>').join('') + '</ul>',

        '<h3 id="remapping">' + t('Remapping names', '이름 바꾸기 (remapping)') + '</h3>',
        '<p class="sub">' + t('Rename the topics, services and actions of nodes without touching their code — ROS 2\'s <code>from:=to</code>.', '노드의 코드를 건드리지 않고 토픽·서비스·액션 이름을 바꿉니다 — ROS 2 의 <code>from:=to</code>.') + '</p>',
        withCopy('<pre><code class="hljs language-cpp">' + RM_CODE + '</code></pre>', 'C++'),
        '<ul class="facts">' + RM_FACTS.map(f => '<li>' + t(f[0], f[1]) + '</li>').join('') + '</ul>',
        '<p class="sub">' + t('Which renaming to use:', '어느 이름 바꾸기를 쓸지:') + '</p>',
        '<div class="card table"><table><tbody>' + RM_ROWS.map(r => '<tr><td><code>' + r[0] + '</code></td><td>' + t(r[1][0], r[1][1]) + '</td></tr>').join('') + '</tbody></table></div>',

        '<h3>' + t('Parameters', '파라미터') + '</h3>',
        '<p class="sub">' + t('<code>declare_parameter&lt;T&gt;(name, default, [descriptor], validator, on_change)</code>. Every node answers <code>&lt;node&gt;/get_parameters</code>, <code>set_parameters</code>, <code>set_parameters_atomically</code>, <code>list_parameters</code> and <code>describe_parameters</code>, and each change goes out on <code>parameter_events</code>.', '<code>declare_parameter&lt;T&gt;(이름, 기본값, [설명자], 검사기, on_change)</code>. 모든 노드가 <code>&lt;node&gt;/get_parameters</code>, <code>set_parameters</code>, <code>set_parameters_atomically</code>, <code>list_parameters</code>, <code>describe_parameters</code> 에 답하고, 바뀔 때마다 <code>parameter_events</code> 로 알립니다.') + '</p>',
        '<div class="card table"><table><tbody>',
        PARAM_ROWS.map(r => '<tr><td><code>' + r[0] + '</code></td><td>' + t(r[1][0], r[1][1]) + '</td></tr>').join(''),
        '</tbody></table></div>',
        '<p class="sub">' + t('Built-in nodes split their parameters the same way:', '내장 노드도 같은 기준으로 나눕니다:') + '</p>',
        '<div class="card table"><table><thead><tr><th>' + t('Node', '노드') + '</th><th>' + t('Read-only (wiring)', '읽기 전용 (연결)') + '</th><th>' + t('Changes while running', '도는 중에 바뀜') + '</th></tr></thead><tbody>',
        RO_ROWS.map(r => '<tr><td><code>' + r[0] + '</code></td><td>' + r[1] + '</td><td>' + r[2] + '</td></tr>').join(''),
        '</tbody></table></div>',
        
        '<h3 id="topic-switch">' + t('A switch for every topic', '토픽마다 있는 스위치') + '</h3>',
        '<p class="sub">' + t('Every topic a node publishes can be turned off while it runs. Nothing goes to subscribers, other Apps or recordings until you turn it back on. If the last speed command was not zero, one zero goes out first, so the robot stops.', '노드가 내는 토픽은 전부 돌아가는 중에 끌 수 있습니다. 끄면 다시 켤 때까지 구독자·다른 App·녹화 어디에도 가지 않습니다. 마지막 속도 명령이 0이 아니었다면 0을 한 번 보내고 꺼지므로 로봇은 섭니다.') + '</p>',
        withCopy('<pre><code>' + hl('srf param list controller_server            # enable_cmd_vel, enable_local_plan, enable_rosout …\nsrf param set lds03 enable_scan false       # nothing leaves this node on scan any more') + '</code></pre>', 'terminal'),
        '<p class="sub" style="margin-top:14px">' + t('The name is <code>enable_&lt;topic&gt;</code>; <code>tf</code> is <code>publish_tf</code>, as in ROS 2. To start with it off, give <code>enable_scan: false</code> in the settings file. The viewers show it as a switch.', '이름은 <code>enable_&lt;토픽&gt;</code> 이고 <code>tf</code> 만 ROS 2 처럼 <code>publish_tf</code> 입니다. 처음부터 꺼 두려면 설정 파일에 <code>enable_scan: false</code> 를 적습니다. 뷰어에는 스위치로 보입니다.') + '</p>',

        '<h3 id="app-config">' + t('App settings files', 'App 설정 파일') + '</h3>',
        '<p class="sub">' + t('What differs from robot to robot, such as a camera serial or a resolution, goes in YAML files next to the App instead of the source: <code>srf_engine::AppConfig</code> reads <code>configs/app.yaml</code>.', '카메라 시리얼·해상도처럼 로봇마다 다른 값은 소스가 아니라 App 옆의 YAML 파일에 둡니다. <code>srf_engine::AppConfig</code> 가 <code>configs/app.yaml</code> 을 읽습니다.') + '</p>',
        CFG_FILES.map(f => '<div style="margin-top:12px">' + withCopy('<pre><code class="hljs language-yaml">' + f[1] + '</code></pre>', f[0]) + '</div>').join(''),
        '<div style="margin-top:12px">' + withCopy('<pre><code class="hljs language-cpp">' + CFG_CODE + '</code></pre>', 'C++') + '</div>',
        '<ul class="facts">' + CFG_FACTS.map(f => '<li>' + t(f[0], f[1]) + '</li>').join('') + '</ul>',

        '<h3>' + t('Message types', '메시지 타입') + '</h3>',
        '<p class="sub">' + t('Messages are plain C++ structs in <code>srf_engine::msgs</code> with the ROS 2 field names, so code ports field for field. Each has a type name like <code>sensor_msgs/LaserScan</code>, used by the network, bags, the viewer and <code>srf topic</code>. A topic keeps the type it was first used with.', '메시지는 <code>srf_engine::msgs</code> 의 평범한 C++ 구조체이고 필드 이름이 ROS 2 와 같아서, 코드를 필드 그대로 옮깁니다. 타입마다 <code>sensor_msgs/LaserScan</code> 같은 이름이 있어서 네트워크·bag·뷰어·<code>srf topic</code> 이 그 이름으로 구분합니다. 토픽은 처음 쓴 타입을 계속 씁니다.') + '</p>',
        '<div class="card table"><table><tbody>',
        MSG_GROUPS.map(r => '<tr><td><code>' + r[0] + '</code></td><td>' + r[1] + '</td></tr>').join(''),
        '</tbody></table></div>',
        '<p class="sub">' + t('Your own type:', '직접 만든 타입:') + '</p>',
        withCopy('<pre><code class="hljs language-cpp">' + MSG_CODE + '</code></pre>', 'C++'),
        '</section>',

        '<section id="executor"><div class="kicker">' + t('Execution model', '실행 모델') + '</div>',
        '<h2>' + t('One worker pool, one queue per node.', '작업 풀 하나, 노드마다 큐 하나.') + '</h2>',
        '<div class="two"><div class="card">' + EXECUTOR + '</div><ul class="facts">',
        '<li>' + t('No thread per node: callbacks share one worker pool (<code>executor_threads</code>). Timers, sensors, actions and each network link have their own few.', '노드마다 스레드를 만들지 않습니다: 콜백은 작업 풀 하나를 나눠 씁니다(<code>executor_threads</code>). 타이머, 센서, 액션, 네트워크 연결은 따로 몇 개를 씁니다.') + '</li>',
        '<li>' + t('Each node has a <b>Strand</b>: a queue, not a thread. Its work goes to the pool one item at a time — so one node\'s callbacks never overlap and need no locks.', '노드마다 <b>Strand</b> 가 있습니다: 스레드가 아니라 큐. 일을 풀에 하나씩만 넣어서, 한 노드의 콜백은 겹치지 않고 락이 필요 없습니다.') + '</li>',
        '<li>' + t('Different nodes run in parallel on the same pool; waiting work holds no thread.', '다른 노드끼리는 같은 풀에서 동시에 돌고, 기다리는 일은 스레드를 잡지 않습니다.') + '</li>',
        '<li>' + t('<code>executor_threads = 0</code>: everything runs inline on the calling thread — deterministic, for simulation and tests.', '<code>executor_threads = 0</code>: 모두 부른 스레드에서 바로 — 결정적이라 시뮬레이션·테스트용.') + '</li>',
        '<li>' + t('Outside the queue: service handlers (caller\'s thread), action <code>execute</code> (its own worker), parameter <code>on_change</code>, <code>Reentrant</code> callbacks.', '큐 밖에서 도는 것: 서비스 핸들러(부른 쪽 스레드), 액션 <code>execute</code>(전용 워커), 파라미터 <code>on_change</code>, <code>Reentrant</code> 콜백.') + '</li>',
        '</ul></div></section>',

        '<section><div class="kicker">' + t('Coming from ROS 2', 'ROS 2 에서 왔다면') + '</div>',
        '<h2>' + t('Same ideas, fewer parts.', '같은 생각, 더 적은 부품.') + '</h2>',
        '<div class="card table"><table><thead><tr><th></th><th>srf-engine</th><th>ROS 2</th><th>' + t('Note', '메모') + '</th></tr></thead><tbody>',
        ROS.map(r => '<tr><td><b>' + r[0] + '</b></td><td><code>' + esc(r[1]) + '</code></td><td>' + esc(r[2]) + '</td><td>' + esc(r[3]) + '</td></tr>').join(''),
        '</tbody></table></div></section>',
        '</div>',
      ].join('');
    }
  }
  return tagName;
};

const STYLE = [
  ':host { display: block; background: var(--bg); color: var(--text); font-family: "Pretendard", sans-serif; word-break: keep-all; }',
  'b { color: var(--text-strong); }',
  'code { overflow-wrap: anywhere; background: var(--accent-soft); color: var(--accent-text); padding: 1px 5px; border-radius: 4px; font-size: 0.9em; font-family: "JetBrains Mono", monospace; }',
  '.wrap { max-width: 1200px; margin: 0 auto; padding: 80px 40px 100px; }',
  '.kicker { font-size: 14px; font-weight: 600; color: var(--accent-text); margin-bottom: 8px; }',
  'h1 { font-size: clamp(34px, 4.45vw, 64px); font-weight: 600; letter-spacing: -0.03em; color: var(--text-strong); margin: 0 0 18px; line-height: 1.05; }',
  'h2 { font-size: 36px; font-weight: 700; letter-spacing: -0.02em; color: var(--text-strong); margin: 0 0 16px; line-height: 1.15; }',
  '.lead { font-size: 18px; line-height: 1.7; max-width: 820px; margin: 0; }',
  '.sub { font-size: 16px; line-height: 1.7; max-width: 820px; margin: 0 0 20px; }',
  'section { padding-top: 64px; }',
  '.cta-row { display: flex; gap: 12px; margin-top: 28px; flex-wrap: wrap; }',
  '.btn { padding: 13px 22px; border-radius: 8px; font-weight: 600; font-size: 14px; cursor: pointer; border: 1px solid var(--line); background: var(--surface); color: var(--text-strong); display: inline-flex; align-items: center; gap: 10px; text-decoration: none; box-shadow: var(--shadow); }',
  '.btn.primary { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); }',
  '.card { background: var(--surface); border: 1px solid var(--line); border-radius: 24px; box-shadow: var(--shadow); padding: 18px; }',
  'svg { width: 100%; height: auto; display: block; font-family: "JetBrains Mono", monospace; }',
  '.nd rect { fill: var(--surface); stroke: var(--line); stroke-width: 1.5; transition: fill .2s, stroke .2s; }',
  '.nd .t { font-size: 14px; font-weight: 700; fill: var(--text-strong); text-anchor: middle; }',
  '.nd .s { font-size: 11px; fill: var(--muted); text-anchor: middle; }',
  '.nd.chan rect { fill: var(--accent-soft); stroke: var(--accent); }',
  '.nd.bad rect, .nd.chan.err rect, .nd.chan.bad rect { fill: var(--accent-2); stroke: #d9826e; }',
  '.nd.dash rect { stroke-dasharray: 6 5; }',
  '.nd.off { opacity: .35; }',
  '.nd.hit rect { fill: var(--accent); stroke: var(--accent-text); }',
  '.nd.err rect { fill: var(--accent-2); stroke: #d9826e; }',
  '.nd.busy rect { fill: var(--accent-2-soft); stroke: #d9826e; }',
  '[data-goto] { cursor: pointer; }',
  '[data-goto]:hover .nd rect, [data-goto]:focus .nd rect { fill: var(--accent-soft); stroke: var(--accent-text); }',
  '.ln { stroke: var(--line); stroke-width: 2.5; fill: none; }',
  '.ln.off { opacity: .3; stroke-dasharray: 5 5; }',
  '.ln.dash { stroke-dasharray: 7 6; }',
  '.ln.brace { stroke: var(--accent); }',
  '.lb { font-size: 11px; fill: var(--muted); text-anchor: middle; }',
  '.ctx { fill: var(--surface-2); stroke: var(--line); stroke-width: 1.5; }',
  '.ctx-l { text-anchor: start; font-weight: 700; fill: var(--accent-text); font-size: 12px; }',
  '.q { fill: var(--surface-2); stroke: var(--line); }',
  '.q.full { fill: var(--accent-text); stroke: var(--accent-text); }',
  '.q.none { opacity: 0; }',
  '.bar-bg { fill: var(--surface-2); }',
  '.bar { fill: var(--accent-text); transition: width .3s; }',
  '.dot { stroke: #fff; stroke-width: 2; }',
  '.dot.msg { fill: var(--accent-text); }',
  '.dot.res { fill: #3b82f6; }',
  '.dot.fb { fill: #8b5cf6; r: 5; }',
  '.dot.err { fill: #e0664f; }',
  '.tabs { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 16px; }',
  '.tab { display: inline-flex; align-items: center; gap: 8px; padding: 10px 18px; border-radius: 8px; border: 1px solid var(--line); background: var(--surface); color: var(--text); font-weight: 600; font-size: 14px; cursor: pointer; font-family: inherit; }',
  '.tab i { color: var(--accent-text); }',
  '.tab.on { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); }',
  '.tab.on i { color: var(--accent-ink); }',
  '.play { display: grid; grid-template-columns: 1.2fr 1fr; gap: 18px; align-items: start; }',
  '.play > *, .two > * { min-width: 0; }',
  '.stage-card { position: sticky; top: 96px; }',
  '.stage, .pane { display: none; }',
  '.stage.on, .pane.on { display: block; }',
  '.lead2 { margin: 0 0 14px; font-size: 16px; line-height: 1.65; }',
  '.controls { display: flex; flex-direction: column; gap: 8px; margin-bottom: 12px; }',
  '.row { display: flex; flex-wrap: wrap; gap: 8px; }',
  '.b { padding: 9px 14px; border-radius: 12px; border: 1px solid var(--line); background: var(--surface); color: var(--text-strong); font-weight: 700; font-size: 13px; cursor: pointer; font-family: inherit; }',
  '.b:hover { border-color: var(--accent-text); }',
  '.b.primary { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); }',
  '.b.on { background: var(--accent-2-soft); border-color: #d9826e; }',
  '.chip { padding: 5px 10px; border-radius: 8px; border: 1px solid var(--line); background: var(--surface-2); font-size: 12px; font-weight: 700; color: var(--muted); font-family: "JetBrains Mono", monospace; cursor: pointer; }',
  '.chip.on { background: var(--accent-soft); border-color: var(--accent); color: var(--accent-text); }',
  '.states .chip { cursor: default; }',
  '.log { height: 132px; overflow-y: auto; background: var(--code-bg); border: 1px solid var(--line); border-radius: 14px; padding: 10px 12px; font-family: "JetBrains Mono", monospace; font-size: 12.5px; line-height: 1.55; }',
  '.ll { padding: 2px 0; color: var(--code-text); }',
  '.ll.ok { color: var(--accent-text); }',
  '.ll.warn { color: #c0533d; }',
  '.ll.hint { color: var(--muted); }',
  '.showcase .sub { margin-bottom: 18px; }',
  '.show-stage { overflow-x: auto; padding: 14px; }',
  '.show-stage svg { min-width: 560px; max-height: 420px; margin: 0 auto; }',
  '.show-bar { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 16px; margin-top: 16px; align-items: stretch; }',
  '.show-bar .controls { margin: 0; justify-content: center; }',
  '.show-bar .log { height: auto; min-height: 104px; max-height: 150px; }',
  '.cards { list-style: none; padding: 0; margin: 18px 0 0; display: grid; grid-template-columns: repeat(auto-fill, minmax(250px, 1fr)); gap: 12px; }',
  '.cards li { background: var(--surface); border: 1px solid var(--line); border-radius: 16px; padding: 16px 18px; font-size: 14px; line-height: 1.65; }',
  '.cards code { overflow-wrap: anywhere; }',
  '.cards .ct { display: block; font-size: 15px; margin-bottom: 6px; color: var(--text-strong); }',
  '.show-code { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr); gap: 16px; margin-top: 16px; align-items: start; }',
  '.show-code pre { margin: 0; }',
  '.cnt { font-size: 12px; fill: var(--accent-text); font-weight: 700; }',
  '@media (max-width: 900px) { .show-bar, .show-code { grid-template-columns: 1fr; } }',
  '.more { display: inline-flex; gap: 8px; align-items: center; margin-top: 12px; font-weight: 600; font-size: 14px; color: var(--accent-text); text-decoration: none; }',
  '.pane ul, .facts { margin: 14px 0; padding-left: 20px; display: flex; flex-direction: column; gap: 8px; font-size: 14.5px; line-height: 1.6; }',
  'pre { margin: 0; background: var(--code-bg); border: 1px solid var(--line); padding: 16px 18px; border-radius: 16px; overflow-x: auto; font-family: "JetBrains Mono", monospace; font-size: 12.5px; line-height: 1.55; color: var(--code-text); }',
  'pre code, pre code.hljs { background: transparent; color: inherit; padding: 0; font-size: inherit; }',
  '.ros { margin-top: 10px; font-size: 13px; color: var(--muted); }',
  '.ros b { color: var(--accent-text); margin-right: 6px; }',
  '.two { display: grid; grid-template-columns: 1.2fr 1fr; gap: 24px; align-items: center; }',
  '.table { overflow-x: auto; padding: 6px; }',
  '#reference h3 { margin: 40px 0 8px; font-size: 20px; }',
  '#reference .table { margin-bottom: 16px; }',
  '#reference .table td:first-child { white-space: nowrap; }',
  'table { border-collapse: collapse; width: 100%; font-size: 14px; }',
  'th, td { text-align: left; padding: 10px 12px; border-bottom: 1px solid var(--line); vertical-align: top; }',
  'th { color: var(--muted); font-size: 12px; }',
  'tr:last-child td { border-bottom: none; }',
  '@media (max-width: 1000px) { .play, .two { grid-template-columns: 1fr; } .stage-card { position: static; } }',
  '@media (max-width: 768px) { .wrap { padding: 48px 20px 70px; } h1 { font-size: 36px; letter-spacing: -0.02em; } h2 { font-size: 28px; } }',
  '@media (prefers-reduced-motion: reduce) { .bar, .nd rect { transition: none; } }',
].join('\n');
