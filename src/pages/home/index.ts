import { Router } from '@dooboostore/core-web';
import { attribute, elementDefine, innerHtml, matchedElement, onConnectedBefore, onConnectedBodyShadow, onInitialize, eventClickDelegate } from '@dooboostore/simple-web-component';
import { GlobalStyle } from '@/styles/GlobalStyle';
import { ALL_REPOS, HOME_META, ORG_URL, SITE_URL, repoUrl } from '@/data/repos';
import { t } from '@/utils/lang';

// 숫자는 srf README(Philosophy) 기준 — README 가 바뀌면 같이 고칠 것
const FACTS: Array<{ v: string; l: [string, string] }> = [
  { v: 'C++20', l: ['standard library + pthread only, in the core', '코어는 표준 라이브러리 + pthread 만'] },
  { v: '7', l: ['concepts: Node · Topic · Timer · Service · Action · Parameter · TF', '개념: 노드 · 토픽 · 타이머 · 서비스 · 액션 · 파라미터 · TF'] },
  { v: '1', l: ['codebase for the real robot and the simulator', '실제 로봇과 시뮬레이터에 코드 하나'] },
  { v: '0', l: ['ROS installs required — a ROS 2 bridge when you want one', 'ROS 설치 필요 없음 — 원하면 ROS 2 브리지'] },
];

const PHILOSOPHY: Array<{ icon: string; name: [string, string]; points: Array<[string, string]> }> = [
  { icon: 'fa-feather', name: ['Simple', '단순하게'], points: [
    ['Few concepts. More only when these are not enough.', '개념은 적게. 부족할 때만 늘립니다.'],
    ['Code instead of config files — the compiler checks it first.', '설정 파일 대신 코드 — 컴파일러가 먼저 검사합니다.'],
  ] },
  { icon: 'fa-bolt', name: ['Fast', '빠르게'], points: [
    ['No copies: one <code>shared_ptr&lt;const T&gt;</code> per publish, shared by every subscriber.', '복사 없음: 발행 한 번에 <code>shared_ptr&lt;const T&gt;</code> 하나를 모든 구독자가 공유.'],
    ['One shared worker pool — no thread per node.', '공유 작업 풀 하나 — 노드마다 스레드를 만들지 않습니다.'],
  ] },
  { icon: 'fa-hand', name: ['Approachable', '다가가기 쉽게'], points: [
    ['One CMake run builds the simulator and viewers — drive something without a robot.', 'CMake 한 번이면 시뮬레이터와 뷰어까지 — 로봇 없이도 바로 굴려 봅니다.'],
    ['One node = one class. Callbacks of a node never run at once, so no locks.', '노드 하나 = 클래스 하나. 한 노드의 콜백은 동시에 돌지 않아 락이 필요 없습니다.'],
  ] },
  { icon: 'fa-magnifying-glass', name: ['Transparent', '투명하게'], points: [
    ['Every performance claim ships with its benchmark — one command re-measures it.', '모든 성능 주장에 벤치마크가 같이 있고, 명령 하나로 다시 잽니다.'],
    ['No hidden threads, copies or config. It runs as the code reads.', '숨은 스레드·복사·설정 없음. 코드에 보이는 대로 돕니다.'],
  ] },
];

// srf README 의 "First node" 에서 노드 부분만
const FIRST_NODE = `class Talker : public srf::Node {
 public:
  explicit Talker(srf::Context& context) : Node(context, "talker") {
    rate_ = declare_parameter&lt;double&gt;("rate", 10.0, [](double hz) { return hz &gt; 0.0; });
    chatter_ = create_publisher&lt;srf::msgs::String&gt;("chatter");
    timer_ = create_timer(1.0 / rate_.value(), [this] {
      chatter_.publish(srf::msgs::String{"hello " + std::to_string(count_++)});  // no lock needed
    });
  }
  // ...
};`;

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

    @onConnectedBodyShadow
    render() {
      const publicCount = ALL_REPOS.filter(r => r.public).length;
      return `
      <style>
        ${GlobalStyle}
        :host { display: block; background: #080808; min-height: 100vh; color: #A0A0A0; font-family: 'Pretendard', sans-serif; overflow-x: hidden; word-break: keep-all; }
        b { color: #FFF; font-weight: 700; }
        code { background: rgba(34, 211, 238, 0.1); color: #67E8F9; padding: 1px 5px; border-radius: 4px; font-size: 0.9em; font-family: 'JetBrains Mono', monospace; }

        .hero { padding: 96px 40px 64px; max-width: 1200px; margin: 0 auto; word-break: keep-all;
          display: grid; grid-template-columns: 1.35fr 1fr; gap: 40px; align-items: center; }
        .eyebrow { display: inline-block; font-size: 12px; font-weight: 800; letter-spacing: 3px; text-transform: uppercase; color: #22D3EE;
          border: 1px solid rgba(34, 211, 238, 0.35); border-radius: 999px; padding: 8px 18px; margin-bottom: 32px; }
        .eyebrow p { margin: 0; }
        .hero h1 { font-size: 64px; font-weight: 850; letter-spacing: -3px; margin: 0 0 28px; color: #FFF; line-height: 1.05; }
        .highlight {
          background: linear-gradient(120deg, #22D3EE 0%, #A5F3FC 25%, #06B6D4 50%, #A5F3FC 75%, #22D3EE 100%);
          background-size: 200% auto; -webkit-background-clip: text; -webkit-text-fill-color: transparent;
          animation: aurora 8s linear infinite; filter: drop-shadow(0 0 12px rgba(34, 211, 238, 0.35)); display: inline-block;
        }
        @keyframes aurora { from { background-position: 0% center; } to { background-position: 200% center; } }
        .hero p { font-size: 19px; color: #888; max-width: 640px; margin: 0; line-height: 1.7; }
        .punchline { margin: 22px 0 0; font-size: 17px; font-weight: 800; color: #FFF; letter-spacing: -0.3px; }
        .cta-row { display: flex; gap: 14px; margin-top: 40px; flex-wrap: wrap; }
        .btn { padding: 16px 28px; border-radius: 14px; font-weight: 800; font-size: 15px; cursor: pointer; border: 1px solid #2A2A2A;
          background: #141414; color: #DDD; display: inline-flex; align-items: center; gap: 10px; transition: 0.2s; text-decoration: none; }
        .btn:hover { transform: translateY(-2px); border-color: #444; color: #FFF; }
        .btn.primary { background: #22D3EE; border-color: #22D3EE; color: #06232A; box-shadow: 0 10px 30px rgba(34, 211, 238, 0.22); }
        .btn.primary:hover { background: #67E8F9; }

        /* 주인공: 두부 로봇 — 라이다처럼 도는 스캔 고리 위에서 살짝 떠 있다 */
        .stage { position: relative; aspect-ratio: 1; max-width: 460px; width: 100%; justify-self: center; }
        .stage .ring { position: absolute; inset: 6%; border-radius: 50%; border: 1px dashed rgba(34, 211, 238, 0.25); }
        .stage .sweep { position: absolute; inset: 6%; border-radius: 50%;
          background: conic-gradient(from 0deg, rgba(34, 211, 238, 0.22), rgba(34, 211, 238, 0) 70deg, rgba(34, 211, 238, 0) 360deg);
          animation: sweep 4s linear infinite; }
        .stage img { position: absolute; inset: 0; width: 100%; height: 100%; animation: float 3.2s ease-in-out infinite; }
        @keyframes sweep { to { transform: rotate(360deg); } }
        @keyframes float { 0%, 100% { transform: translateY(0); } 50% { transform: translateY(-10px); } }
        @media (prefers-reduced-motion: reduce) { .stage .sweep, .stage img, .highlight { animation: none; } }

        .facts { max-width: 1200px; margin: 0 auto 30px; padding: 0 40px; display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; }
        .fact { padding: 20px 18px; border-radius: 16px; background: #0E0E0E; border: 1px solid #1A1A1A; }
        .fact .v { font-size: 30px; font-weight: 850; color: #FFF; letter-spacing: -1px; line-height: 1.1; }
        .fact .l { margin-top: 8px; font-size: 12.5px; color: #777; line-height: 1.45; }

        section { max-width: 1200px; margin: 0 auto; padding: 60px 40px 0; }
        .kicker { font-size: 12px; font-weight: 800; letter-spacing: 2.5px; text-transform: uppercase; color: #22D3EE; margin-bottom: 8px; }
        h2 { font-size: 40px; font-weight: 850; letter-spacing: -1.5px; color: #FFF; margin: 0 0 24px; line-height: 1.1; }

        /* 같은 코드, 두 곳 */
        .flow { display: grid; grid-template-columns: 1fr auto 1.4fr; gap: 18px; align-items: center; }
        .box { padding: 24px; border-radius: 20px; background: #0E0E0E; border: 1px solid #1F1F1F; }
        .box h3 { margin: 0 0 10px; color: #FFF; font-size: 18px; font-weight: 850; display: flex; gap: 10px; align-items: center; }
        .box h3 i { color: #22D3EE; }
        .box p { margin: 0; font-size: 14.5px; color: #888; line-height: 1.6; }
        .box.code-box { border-color: rgba(34, 211, 238, 0.35); background: linear-gradient(135deg, rgba(34, 211, 238, 0.08), rgba(34, 211, 238, 0.01)); }
        .arrow { color: #22D3EE; font-size: 24px; }
        .targets { display: grid; gap: 12px; }
        .targets .box { display: grid; grid-template-columns: 44px 1fr; gap: 14px; align-items: start; padding: 18px 20px; }
        .targets .box > i { font-size: 22px; color: #22D3EE; width: 44px; height: 44px; border-radius: 12px; background: #161616; display: flex; align-items: center; justify-content: center; }
        .targets .box h3 { margin: 0 0 4px; font-size: 16px; }
        .targets .box p { font-size: 13.5px; }

        .cards { display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; }
        .card { padding: 30px 26px; border-radius: 22px; background: #111; border: 1px solid #1A1A1A; transition: 0.25s; }
        .card:hover { border-color: #22D3EE; transform: translateY(-3px); }
        .card .icon { font-size: 22px; width: 50px; height: 50px; background: #1A1A1A; border-radius: 14px; display: flex; align-items: center; justify-content: center; color: #22D3EE; margin-bottom: 18px; }
        .card h3 { margin: 0 0 14px; color: #FFF; font-size: 22px; font-weight: 850; letter-spacing: -0.5px; }
        .card ul { margin: 0; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 10px; }
        .card li { font-size: 14px; color: #888; line-height: 1.55; }

        pre { margin: 0; background: #0D1117; border: 1px solid #30363d; padding: 24px; border-radius: 16px; overflow-x: auto;
          font-family: 'JetBrains Mono', monospace; font-size: 13.5px; line-height: 1.6; color: #C9D1D9; }
        pre code { background: none; color: inherit; padding: 0; border-radius: 0; font-size: inherit; }
        .code-note { margin-top: 14px; font-size: 14px; color: #777; }

        .open { margin: 70px auto 100px; max-width: 1120px; padding: 36px 40px; border-radius: 24px;
          background: linear-gradient(135deg, rgba(34, 211, 238, 0.10), rgba(34, 211, 238, 0.02)); border: 1px solid rgba(34, 211, 238, 0.25); }
        .open h2 { font-size: 30px; margin-bottom: 12px; }
        .open p { margin: 0; font-size: 16px; color: #999; line-height: 1.7; max-width: 760px; }

        @media (max-width: 1000px) {
          .hero { grid-template-columns: 1fr; }
          .stage { max-width: 320px; grid-row: 1; }
          .cards { grid-template-columns: repeat(2, 1fr); }
          .flow { grid-template-columns: 1fr; }
          .arrow { transform: rotate(90deg); justify-self: center; }
        }
        @media (max-width: 768px) {
          .hero { padding: 48px 20px 32px; }
          .hero h1 { font-size: 38px; letter-spacing: -1.5px; }
          .hero p { font-size: 16px; }
          .eyebrow { letter-spacing: 1.5px; font-size: 11px; padding: 7px 14px; margin-bottom: 24px; }
          .facts { grid-template-columns: repeat(2, 1fr); padding: 0 20px; }
          section { padding: 44px 20px 0; }
          h2 { font-size: 30px; }
          .cards { grid-template-columns: 1fr; }
          .open { margin: 50px 16px 70px; padding: 24px 20px; }
        }
      </style>

      <div class="hero">
        <div>
          <div class="eyebrow"><p lang="en">open-source robotics by dooboostore</p><p lang="ko">두부가게의 오픈소스 로보틱스</p></div>
          <h1>${t('Write it once.<br><span class="highlight">Robot or simulator.</span>', '한 번 쓰세요.<br><span class="highlight">로봇에서도, 시뮬레이터에서도.</span>')}</h1>
          <p lang="en">
            <b>srf</b> is a ROS 2–style robot framework in C++20. Nodes, topics, services, actions and TF —
            the same robot code drives a real robot on a Raspberry Pi and a simulated one on your laptop.
            <b>No ROS install needed</b>; a ROS 2 bridge is there when you want one.
          </p>
          <p lang="ko">
            <b>srf</b> 는 C++20 으로 쓴 ROS 2 스타일 로봇 프레임워크입니다. 노드·토픽·서비스·액션·TF —
            같은 로봇 코드가 라즈베리 파이 위의 실제 로봇도, 노트북 속 시뮬레이터 로봇도 움직입니다.
            <b>ROS 를 설치할 필요가 없고</b>, 원하면 ROS 2 브리지로 이어집니다.
          </p>
          <div class="punchline">${t('Simple. Fast. Approachable. Transparent.', '단순하게. 빠르게. 쉽게. 투명하게.')}</div>
          <div class="cta-row">
            <a class="btn primary" href="${repoUrl('srf')}" target="_blank" rel="noopener"><i class="fa-brands fa-github"></i> ${t('srf on GitHub', 'GitHub 에서 srf 보기')}</a>
            <div class="btn" data-path="/ecosystem"><i class="fa-solid fa-layer-group"></i> ${t('Ecosystem', '생태계')}</div>
          </div>
        </div>
        <div class="stage" aria-hidden="true">
          <div class="ring"></div><div class="sweep"></div>
          <img src="assets/mascot.svg" alt="">
        </div>
      </div>

      <div class="facts">
        ${FACTS.map(f => `<div class="fact"><div class="v">${f.v}</div><div class="l">${t(f.l[0], f.l[1])}</div></div>`).join('')}
      </div>

      <section>
        <div class="kicker">${t('Same code, two places', '같은 코드, 두 곳')}</div>
        <h2>${t('Swap the hardware, not the code.', '하드웨어만 바꾸고, 코드는 그대로.')}</h2>
        <div class="flow">
          <div class="box code-box">
            <h3><i class="fa-solid fa-diagram-project"></i>${t('Your robot nodes', '내 로봇 노드')}</h3>
            <p lang="en">Navigation, SLAM, control, a gripper task — written once against srf topics and TF.</p>
            <p lang="ko">내비게이션, SLAM, 제어, 집기 작업 — srf 토픽과 TF 에 맞춰 한 번만 씁니다.</p>
          </div>
          <div class="arrow"><i class="fa-solid fa-arrow-right"></i></div>
          <div class="targets">
            <div class="box"><i class="fa-solid fa-microchip"></i><div>
              <h3>${t('Real robot', '실제 로봇')}</h3>
              <p lang="en">Raspberry Pi + drivers for the OpenCR board, LDS-03 lidar and RealSense depth camera.</p>
              <p lang="ko">라즈베리 파이 + OpenCR 보드 · LDS-03 라이다 · RealSense 깊이 카메라 드라이버.</p>
            </div></div>
            <div class="box"><i class="fa-solid fa-cube"></i><div>
              <h3>${t('Simulator', '시뮬레이터')}</h3>
              <p lang="en">MuJoCo physics, ground truth next to what the robot estimates — same seed, same run.</p>
              <p lang="ko">MuJoCo 물리, 로봇이 추정한 값 옆에 진짜 값 — 같은 시드면 같은 결과.</p>
            </div></div>
            <div class="box"><i class="fa-solid fa-right-left"></i><div>
              <h3>${t('ROS 2, if you want', '원하면 ROS 2')}</h3>
              <p lang="en">A bridge exchanges topics, services and actions with ROS 2 nodes.</p>
              <p lang="ko">브리지가 ROS 2 노드와 토픽·서비스·액션을 주고받습니다.</p>
            </div></div>
          </div>
        </div>
      </section>

      <section>
        <div class="kicker">${t('Philosophy', '철학')}</div>
        <h2>${t('Four rules we keep.', '지키는 네 가지.')}</h2>
        <div class="cards">
          ${PHILOSOPHY.map(p => `<div class="card">
            <div class="icon"><i class="fa-solid ${p.icon}"></i></div>
            <h3>${t(p.name[0], p.name[1])}</h3>
            <ul>${p.points.map(([en, ko]) => `<li>${t(en, ko)}</li>`).join('')}</ul>
          </div>`).join('')}
        </div>
      </section>

      <section>
        <div class="kicker">${t('First node', '첫 노드')}</div>
        <h2>${t('One node = one class.', '노드 하나 = 클래스 하나.')}</h2>
        <pre><code>${FIRST_NODE}</code></pre>
        <div class="code-note">${t(`Full example and quick start in the <a style="color:#22D3EE" href="${repoUrl('srf')}" target="_blank" rel="noopener">srf README</a>.`, `전체 예제와 빠른 시작은 <a style="color:#22D3EE" href="${repoUrl('srf')}" target="_blank" rel="noopener">srf README</a> 에 있습니다.`)}</div>
      </section>

      <div class="open">
        <div class="kicker">${t('Opening up', '하나씩 공개 중')}</div>
        <h2>${t('One repository at a time.', '저장소 하나씩.')}</h2>
        <p lang="en"><b>${publicCount} of ${ALL_REPOS.length}</b> repositories are public today, starting with <b>srf</b> — the command and the docs.
          The engine, viewers, simulator, bridge, drivers and examples follow. Issues in Korean or English are both welcome.</p>
        <p lang="ko">지금은 <b>${ALL_REPOS.length}개 중 ${publicCount}개</b> 저장소가 공개되어 있습니다 — 명령과 문서가 담긴 <b>srf</b> 부터.
          엔진·뷰어·시뮬레이터·브리지·드라이버·예제가 뒤따릅니다. <b>이슈는 한국어로 남겨도 돼요.</b></p>
        <div class="cta-row">
          <div class="btn primary" data-path="/ecosystem"><i class="fa-solid fa-layer-group"></i> ${t('See the ecosystem', '생태계 보기')}</div>
          <a class="btn" href="${ORG_URL}" target="_blank" rel="noopener"><i class="fa-brands fa-github"></i> dooboostore-robotics</a>
        </div>
      </div>
      `;
    }

    @eventClickDelegate('[data-path]')
    onNavigate(@matchedElement el: HTMLElement) {
      const path = el.dataset.path;
      if (path) {
        window.scrollTo(0, 0);
        this.router?.go(path);
      }
    }
  }
  return tagName;
};
