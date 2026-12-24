import { attribute, elementDefine, eventClickDelegate, innerHtml, matchedElement, onConnectedBefore, onConnectedBodyShadow, onInitialize } from '@dooboostore/simple-web-component';
import { Router } from '@dooboostore/core-web';
import { GlobalStyle } from '@/styles/GlobalStyle';
import { PageStyle } from '@/styles/PageStyle';
import { TOOLS_META, SITE_URL, repoUrl } from '@/data/repos';
import { t } from '@/utils/lang';
import { COPY_BTN, copyFrom, withCopy } from '@/utils/copy';
import { OUT_AGRAPH, OUT_AINFO, OUT_ALIST, OUT_ARUN, OUT_BAG_INFO, OUT_ECHO, OUT_HZ, OUT_LIST, OUT_PARAM, OUT_RELAY, OUT_TINFO } from './captures';

// 도구 소개: 시뮬레이터 · 뷰어(web/Qt/터미널) · srf 명령 · 녹화(srf::bag).
// 그림과 터미널 출력은 recycling-ws 시뮬레이터에 붙어서 실제로 받은 것 (assets/tools/, ./captures.ts).
// 이 파일은 템플릿 리터럴 없이 문자열 연결로 쓴다.

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const li = (en: string, ko: string) => '<li>' + t(en, ko) + '</li>';
const cmd = (s: string) => withCopy('<pre class="cmd"><code>' + esc(s) + '</code></pre>', 'terminal');


// srf 명령 — 버튼을 누르면 실제 출력이 터미널에 찍힌다
const CLI: Array<{ id: string; label: string; cmd: string; out: string; note: [string, string] }> = [
  { id: 'list', label: 'topic list', cmd: 'srf topic list --robot 127.0.0.1:9000', out: OUT_LIST, note: ['Every topic the robot has, with its ROS type name.', '로봇에 있는 모든 토픽과 ROS 타입 이름.'] },
  { id: 'hz', label: 'topic hz', cmd: 'srf topic hz scan --robot 127.0.0.1:9000', out: OUT_HZ, note: ['The receive rate, printed every second.', '받는 빈도를 1 초마다.'] },
  { id: 'echo', label: 'topic echo', cmd: 'srf topic echo odom --once --robot 127.0.0.1:9000', out: OUT_ECHO, note: ['Prints messages as YAML, as they arrive. --once stops after one, --field twist.twist.linear.x prints one value. Echo rosout to watch the robot\'s log from a PC without SSH.', '오는 대로 YAML 로 출력합니다. --once 는 하나만, --field twist.twist.linear.x 는 그 값만. rosout 을 echo 하면 SSH 없이 PC 에서 로봇 로그를 봅니다.'] },
  { id: 'tinfo', label: 'topic info -v', cmd: 'srf topic info -v camera/depth/color/points --robot 127.0.0.1:9000', out: OUT_TINFO, note: ["Type, and every publisher and subscription over all linked apps, in the order of ros2 topic info -v: node, app, QoS (including lifespan and deadline). A subscription also shows what it received and dropped.", "타입, 이어진 모든 앱의 발행자·구독자를 ros2 topic info -v 순서로: 노드, 앱, QoS(lifespan·deadline 포함). 구독자는 받은 것과 버린 것도 보여 줍니다."] },
  { id: 'param', label: 'param', cmd: 'srf param list lds03 --robot 127.0.0.1:9000', out: OUT_PARAM.replace(/^.*\n/, ''), note: ['Read and change a running node\'s settings. Every topic a node publishes has its own switch, enable_<topic>: turn off what you do not need and it stops being sent.', '돌고 있는 노드의 설정을 보고 바꿉니다. 노드가 내는 토픽마다 enable_<토픽> 스위치가 있어, 필요 없는 것은 끄면 더 보내지 않습니다.'].map(esc) as [string, string] },
  { id: 'relay', label: 'topic relay', cmd: 'srf topic relay camera/depth/color/points points_copy --robot 127.0.0.1:9000', out: OUT_RELAY, note: ["Publishes a running topic again under another name, with the same type and QoS (like topic_tools relay). Ctrl+C prints the count. For big topics, remap the name instead; it costs nothing.", "돌고 있는 토픽을 같은 타입·QoS 로 다른 이름에 다시 냅니다(topic_tools relay 처럼). Ctrl+C 로 끝내면 개수를 찍습니다. 큰 토픽은 이름 바꾸기(remapping)가 비용이 없습니다."] },
  { id: 'alist', label: 'app list', cmd: 'srf app list --robot 127.0.0.1:9000', out: OUT_ALIST, note: ["The apps on the network and the ones behind them. Without --robot it listens for announcements and attaches to every app it finds. Pick one with name, name#id or '#id'.", "네트워크의 앱과 그 너머의 앱. --robot 이 없으면 알림을 듣고 찾은 앱 모두에 붙습니다. 앱은 이름, 이름#id, '#id' 로 고릅니다."] },
  { id: 'ainfo', label: 'app info', cmd: 'srf app info router --robot 127.0.0.1:9000', out: OUT_AINFO, note: ["One app in the order of ros2 node info, with the QoS of each topic, then what srf adds: links with round trip and rates, clock offsets, relay.", "앱 하나를 ros2 node info 순서로, 토픽마다 QoS 와 함께. srf 가 더하는 것: 연결의 왕복 지연·속도, 시계 차이, relay."] },
  { id: 'agraph', label: 'app graph', cmd: 'srf app graph --robot 127.0.0.1:9000', out: OUT_AGRAPH, note: ["Every app reachable from one address as a tree (server = parent), with round-trip time and rates per link, which app publishes each topic and who owns each service. Here a router and a recording played into it.", "주소 하나로 닿는 모든 앱을 트리(서버 = 부모)로: 연결마다 왕복 지연·속도, 토픽마다 내는 앱, 서비스마다 주인. 여기서는 라우터와 거기에 튼 녹화."] },
  { id: 'arun', label: 'app run router', cmd: 'srf app run router --port 9000 --relay-filter viz', out: OUT_ARUN, note: ["An app with no nodes that only joins the apps connecting to it. Robots and viewers connect to it instead of to each other. Without --relay-filter everything passes, so one robot's cmd_vel can drive the others.", "노드 없이 붙은 앱들만 이어 주는 앱. 로봇과 뷰어가 서로 말고 이쪽에 붙습니다. --relay-filter 가 없으면 모두 통과해 한 로봇의 cmd_vel 이 다른 로봇을 몰 수 있습니다."] },
  { id: 'bag', label: 'bag record + info', cmd: 'srf bag record scan odom tf -o run1.mcap --robot 127.0.0.1:9000\nsrf bag info run1.mcap', out: OUT_BAG_INFO, note: ['Six seconds of driving, recorded and summarized: count, rate, size and gaps per topic.', '6 초 주행을 녹화하고 요약: 토픽마다 개수·빈도·크기·끊김.'] },
];

const BAG: Array<{ id: string; icon: string; name: [string, string]; cmd: string; text: [string, string] }> = [
  { id: 'record', icon: 'fa-circle-dot', name: ['record', '녹화'], cmd: 'srf bag record -a -o run1.mcap --robot 192.168.0.10:9000', text: ['All topics (-a) or the ones you name, into a standard MCAP file. --compress shrinks it, --max-size 500M or --max-duration 10m splits it.', '모든 토픽(-a) 또는 고른 토픽을 표준 MCAP 파일로. --compress 는 압축하고, --max-size 500M 이나 --max-duration 10m 은 파일을 나눕니다.'] },
  { id: 'info', icon: 'fa-list', name: ['info', '요약'], cmd: 'srf bag info run1.mcap', text: ['Duration, message counts, rates, sizes and gaps per topic.', '길이, 토픽마다 메시지 수·빈도·크기·끊김.'] },
  { id: 'play', icon: 'fa-play', name: ['play', '재생'], cmd: 'srf bag play run1.mcap --robot 127.0.0.1:9000', text: ['Publishes the recording back to a robot or the simulator — replay a run to debug a node. --remap old:=new publishes topics under other names; QoS lifespan and deadline are kept.', '녹화를 로봇이나 시뮬레이터에 다시 발행합니다 — 한 번의 주행을 되풀이해 노드를 고칩니다. --remap old:=new 는 토픽을 다른 이름으로 내고, QoS 의 lifespan·deadline 은 녹화에 남습니다.'] },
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
      const cliBtns = CLI.map((c, i) => '<button class="chip mono' + (i === 0 ? ' on' : '') + '" data-group="cli" data-pick="' + c.id + '">srf ' + c.label + '</button>').join('');
      const cliNotes = CLI.map((c, i) => '<p class="note' + (i === 0 ? ' on' : '') + '" data-group="cli" data-show="' + c.id + '">' + t(c.note[0], c.note[1]) + '</p>').join('');
      const first = CLI[0];
      const bagSteps = BAG.map((b, i) => (i ? '<i class="fa-solid fa-chevron-right sep"></i>' : '') + '<button class="step' + (i === 0 ? ' on' : '') + '" data-group="bag" data-pick="' + b.id + '"><i class="fa-solid ' + b.icon + '"></i>' + t(b.name[0], b.name[1]) + '</button>').join('');
      const bagPanes = BAG.map((b, i) => '<div class="bpane' + (i === 0 ? ' on' : '') + '" data-group="bag" data-show="' + b.id + '"><p>' + t(b.text[0], b.text[1]) + '</p>' + cmd(b.cmd) + '</div>').join('');

      return [
        '<style>', GlobalStyle, STYLE, PageStyle, '</style>',
        '<div class="wrap">',
        '<div class="kicker">' + t('Tools', '도구') + '</div>',
        '<h1>' + t('Reach in from outside.', '바깥에서 들여다보기.') + '</h1>',
        '<p class="lead">' + t('Two things that work from outside the robot: the <b>srf command</b>, to watch, call and record a robot like <code>ros2 topic</code> and <code>ros2 bag</code>, and the <b>ROS 2 bridge</b>, to run srf next to ROS 2.', '로봇 바깥에서 쓰는 두 가지: <code>ros2 topic</code> · <code>ros2 bag</code> 처럼 로봇을 들여다보고 부르고 기록하는 <b>srf 명령</b>, 그리고 srf 를 ROS 2 옆에서 돌리는 <b>ROS 2 브리지</b>.') + '</p>',
        '<div class="jump">' + [['cli', 'fa-terminal', 'srf command', 'srf 명령'], ['bag', 'fa-record-vinyl', 'Recording', '녹화'], ['bridge', 'fa-right-left', 'ROS 2 bridge', 'ROS 2 브리지']]
          .map(([id, ic, en, ko]) => '<button class="chip big" data-jump="' + id + '"><i class="fa-solid ' + ic + '"></i>' + t(en, ko) + '</button>').join('') + '</div>',

        '<section id="cli"><div class="kicker">srf</div>',
        '<h2>' + t('The srf command.', 'srf 명령.') + '</h2>',
        '<p class="sub">' + t('One executable to watch, call and record a robot from outside — like <code>ros2 topic</code> and <code>ros2 bag</code>. Press a command. All output is real, captured from the simulator or a small App.', '밖에서 로봇을 보고, 부르고, 기록하는 실행 파일 하나 — <code>ros2 topic</code>·<code>ros2 bag</code> 같은. 명령을 눌러 보세요. 출력은 모두 시뮬레이터나 작은 App 에 붙여 실제로 찍힌 것입니다.') + '</p>',
        '<div class="chips">' + cliBtns + '</div>',
        '<div class="term-wrap cp-dark"><div class="term-bar"><b>srf</b>' + COPY_BTN.replace('data-cp', 'data-cp-term') + '</div><pre class="term" data-term><span class="pr">$ </span>' + esc(first.cmd) + '\n' + esc(first.out) + '\n<span class="pr">$ </span><span class="cur"></span></pre></div>',
        cliNotes,
        '<p class="small">' + t('<code>--robot</code> defaults to <code>$SRF_ROBOT</code>, else <code>127.0.0.1:9000</code>. <code>--token-file FILE</code> for robots that require authentication (no <code>--token</code>, so no one else can read it).', '<code>--robot</code> 기본값은 <code>$SRF_ROBOT</code>, 없으면 <code>127.0.0.1:9000</code>. 인증이 필요한 로봇은 <code>--token-file FILE</code>(다른 사용자가 읽을 수 없도록 <code>--token</code> 은 없습니다).') + '</p></section>',

        '<section id="bag"><div class="kicker">srf::bag</div>',
        '<h2>' + t('Record a run, replay it later.', '주행을 기록하고, 나중에 다시.') + '</h2>',
        '<div class="steps">' + bagSteps + '</div>' + bagPanes,
        '<ul class="facts">',
        li('Files are standard <b>MCAP</b> — the <code>mcap</code> CLI and Foxglove open them too.', '파일은 표준 <b>MCAP</b> — <code>mcap</code> CLI 와 Foxglove 로도 열립니다.'),
        li('To record inside the robot process (nothing is lost when WiFi drops), add the <code>srf::bag::Recorder</code> extension to your <code>srf_engine::App</code>.', '로봇 프로세스 안에서 기록하려면(WiFi 가 끊겨도 잃지 않게) <code>srf_engine::App</code> 에 <code>srf::bag::Recorder</code> 확장을 붙입니다.'),
        '</ul>',
        '<div class="links"><span data-path="/package/srf"><i class="fa-solid fa-book-open"></i>srf</span><span data-path="/package/srf-viz"><i class="fa-solid fa-display"></i>srf-viz</span><a href="' + repoUrl('srf') + '/blob/main/docs/bag.md" target="_blank" rel="noopener"><i class="fa-brands fa-github"></i>bag.md</a></div></section>',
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
  'h1 { font-size: clamp(34px, 4.45vw, 64px); font-weight: 600; letter-spacing: -0.03em; color: var(--text-strong); margin: 0 0 18px; line-height: 1.05; }',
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
