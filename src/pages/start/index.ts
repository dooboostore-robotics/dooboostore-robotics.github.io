import { attribute, elementDefine, eventClickDelegate, innerHtml, matchedElement, onConnectedBefore, onConnectedBodyShadow, onInitialize } from '@dooboostore/simple-web-component';
import { Router } from '@dooboostore/core-web';
import hljs from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import { GlobalStyle } from '@/styles/GlobalStyle';
import { START_META, SITE_URL, repoUrl } from '@/data/repos';
import { t } from '@/utils/lang';
import { ROAD, WORRIES_STYLE, worriesHtml } from '@/data/worries';
import { copyFrom, withCopy } from '@/utils/copy';

// 퀵스타트: 명령은 srf-examples README 의 Getting started / Start your own robot project 와 같게 둔다 — 그쪽이 바뀌면 같이.
// 이 파일은 템플릿 리터럴 없이 문자열 연결로 쓴다.
hljs.registerLanguage('bash', bash);
const hl = (s: string) => hljs.highlight(s, { language: 'bash' }).value;
const li = (en: string, ko: string) => '<li><i class="fa-solid fa-check"></i>' + t(en, ko) + '</li>';
const file = (head: string, body: string) => withCopy('<pre><code class="hljs language-bash">' + hl(body) + '</code></pre>', head, 'cp-dark file');

const PREREQ_MAC = 'xcode-select --install\nbrew install cmake pkgconf qt jpeg-turbo';
const PREREQ_UBUNTU = 'sudo apt update && sudo apt install -y build-essential cmake pkg-config git zlib1g-dev libjpeg-dev qt6-base-dev';

type Step = { title: [string, string]; note: [string, string]; head: string; code: string; see?: [string, string] };
const STEPS: Step[] = [
  {
    title: ['Get the source', '소스 받기'],
    note: ['<code>--recursive</code> also fetches every srf library under <code>libs/</code> (git submodules). Already cloned without it? <code>git submodule update --init</code>.', '<code>--recursive</code> 가 <code>libs/</code> 아래 srf 라이브러리(git 서브모듈)까지 받아 옵니다. 이미 그냥 받았다면 <code>git submodule update --init</code>.'],
    head: 'terminal', code: 'git clone --recursive https://github.com/dooboostore-robotics/srf-examples.git\ncd srf-examples',
  },
  {
    title: ['Build', '빌드'],
    note: ['Builds the robot engine, the <code>srf</code> command, the simulator and the web viewer. The first build also compiles MuJoCo and takes several minutes.', '로봇 엔진, <code>srf</code> 명령, 시뮬레이터, 웹 뷰어를 빌드합니다. 첫 빌드는 MuJoCo 까지 컴파일해서 몇 분 걸립니다.'],
    head: 'terminal', code: 'cd examples/recycling-ws\n./build.sh\n./run-tests.sh      # each suite prints: all tests passed (N ran)',
  },
  {
    title: ['Run it in the simulator', '시뮬레이터에서 돌리기'],
    note: ['The simulator window opens, and the web viewer shows what the robot sees: map, lidar, cameras, its pose. Ctrl-C stops both. No display (SSH, a container)? Prefix it with <code>QT_QPA_PLATFORM=offscreen</code> and open the viewer from another machine.', '시뮬레이터 창이 뜨고, 웹 뷰어에 로봇이 보는 것이 나옵니다: 지도, 라이다, 카메라, 자기 위치. Ctrl-C 로 둘 다 멈춥니다. 화면이 없으면(SSH, 컨테이너) 앞에 <code>QT_QPA_PLATFORM=offscreen</code> 을 붙이고 다른 머신에서 뷰어를 엽니다.'],
    head: 'terminal', code: './run-simulator-vizweb.sh\n# [run-simulator-vizweb] http://localhost:8080/  (simulator 127.0.0.1:9000)',
  },
  {
    title: ['Give it a job', '일 시키기'],
    note: ['Open <code>http://localhost:8080/</code>. In the <b>분리수거</b> (Recycling) panel send <code>분리수거해</code> ("sort the recycling") and watch the mission: it searches the arena, picks up cans and bottles and drops them in the right bin. Drive it yourself with W/A/S/D, or click the map to send a goal.', '<code>http://localhost:8080/</code> 을 엽니다. <b>분리수거</b> 패널에서 <code>분리수거해</code> 를 보내면 미션이 시작됩니다: 경기장을 찾아다니며 캔과 병을 집어 맞는 수거함에 넣습니다. W/A/S/D 로 직접 몰거나 지도를 눌러 목표를 보낼 수도 있습니다.'],
    head: 'second terminal', code: 'cd srf-examples/examples/recycling-ws\n../../libs/srf/build/srf topic list --robot 127.0.0.1:9000     # every topic the robot has\n../../libs/srf/build/srf topic hz scan --robot 127.0.0.1:9000  # scan: 10.00 Hz …',
    see: ['The binary path is Linux; on macOS the build folder is <code>build-mac</code>.', '경로는 Linux 기준입니다. macOS 는 빌드 폴더가 <code>build-mac</code> 입니다.'],
  },
];

const OWN = 'mkdir my-robot && cd my-robot && git init\n' +
  'git submodule add https://github.com/dooboostore-robotics/srf-engine.git libs/srf-engine\n' +
  'git submodule add https://github.com/dooboostore-robotics/srf.git libs/srf\n' +
  'git submodule add https://github.com/dooboostore-robotics/srf-nav.git libs/srf-nav\n' +
  'git submodule add https://github.com/dooboostore-robotics/lds03-srf.git libs/lds03-srf\n' +
  'git submodule add https://github.com/dooboostore-robotics/srf-viz.git libs/srf-viz\n' +
  'cp ../srf-examples/templates/my-robot/CMakeLists.txt ../srf-examples/templates/my-robot/main.cpp .\n' +
  'cmake -S . -B build -DCMAKE_BUILD_TYPE=Release && cmake --build build -j 4\n' +
  './build/my_robot            # my_robot: listening on port 9000 — Ctrl-C to stop';
const OWN_VIEW = './build/libs/srf/srf topic list\n./build/libs/srf-viz/web/srf_viz_web --robot 127.0.0.1:9000 --port 8080   # → http://localhost:8080/';

export default (w: Window) => {
  const tagName = 'app-start-page';
  if (w.customElements.get(tagName)) return tagName;

  @elementDefine(tagName, { window: w })
  class StartPage extends w.HTMLElement {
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
      return { title: START_META.title, description: START_META.description, url: SITE_URL + START_META.path };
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
      return [
        '<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/github-dark.min.css">',
        '<style>', GlobalStyle, STYLE, '</style>',
        '<div class="wrap">',
        '<div class="kicker">' + t('Quick start', '퀵 스타트') + '</div>',
        '<h1>' + t('A robot moving on your screen, in four steps.', '화면 속 로봇이 움직이기까지, 네 단계.') + '</h1>',
        '<p class="lead">' + t('No robot needed. Build the recycling robot from srf-examples and run it in the simulator — the same code that runs on the real TurtleBot3. Then make a robot of your own.', '로봇이 없어도 됩니다. srf-examples 의 재활용 로봇을 빌드해서 시뮬레이터에서 돌려 보세요 — 실제 TurtleBot3 에서 도는 것과 같은 코드입니다. 그다음 내 로봇을 만듭니다.') + '</p>',

        '<div class="hero-shots"><img src="/assets/tools/sim.jpg" alt="the recycling-ws simulator" loading="lazy"><img src="/assets/tools/start-web.jpg" alt="the web viewer attached to the simulator" loading="lazy"></div>',
        '<p class="cap">' + t('What you will see: the simulator (left) and the web viewer (right).', '보게 될 화면: 시뮬레이터(왼쪽)와 웹 뷰어(오른쪽).') + '</p>',

        '<section><h2 class="st">' + t('0. Before you start', '0. 시작 전에') + '</h2>',
        '<p class="note">' + t('CMake 3.25+, a C++20 compiler, git, pkg-config, zlib, libjpeg and Qt 6 (the simulator window). MuJoCo and the srf libraries come with the repo. Tested on macOS (Apple Clang 21), Ubuntu 24.04 (GCC 13) and 26.04 (GCC 15).', 'CMake 3.25+, C++20 컴파일러, git, pkg-config, zlib, libjpeg, Qt 6(시뮬레이터 창). MuJoCo 와 srf 라이브러리는 저장소에 들어 있습니다. macOS(Apple Clang 21), Ubuntu 24.04(GCC 13)·26.04(GCC 15)에서 확인했습니다.') + '</p>',
        '<div class="two">' + file('macOS', PREREQ_MAC) + file('Ubuntu 24.04 / 26.04', PREREQ_UBUNTU) + '</div>',
        '<p class="small">' + t('No toolchain, or want the Linux build on a Mac? Build and run inside the container: ', '툴체인이 없거나 Mac 에서 Linux 빌드를 원하면 컨테이너 안에서: ') + '<a href="' + repoUrl('srf-examples') + '/blob/main/docker/README.md" target="_blank" rel="noopener">docker/README.md</a></p></section>',

        STEPS.map((s, i) => '<div class="step"><div class="no">' + (i + 1) + '</div><div><h2>' + t(s.title[0], s.title[1]) + '</h2><p>' + t(s.note[0], s.note[1]) + '</p>' + file(s.head, s.code) + (s.see ? '<p class="small">' + t(s.see[0], s.see[1]) + '</p>' : '') + '</div></div>').join(''),

        '<div class="done"><h3>' + t('It runs. Now look inside.', '돌아갑니다. 이제 안을 들여다볼 차례.') + '</h3><div class="next">',
        '<span class="btn primary" data-path="/srf-engine"><i class="fa-solid fa-gears"></i>' + t('How the engine works', '엔진이 도는 방식') + '</span>',
        '<span class="btn" data-path="/viz"><i class="fa-solid fa-display"></i>' + t('Viewers', '뷰어') + '</span>',
        '<span class="btn" data-path="/tools"><i class="fa-solid fa-screwdriver-wrench"></i>' + t('srf command, recording', 'srf 명령 · 녹화') + '</span>',
        '<span class="btn" data-path="/package/srf-examples"><i class="fa-solid fa-robot"></i>' + t('srf-examples README', 'srf-examples README') + '</span>',
        '</div></div>',

        '<section><div class="starter"><div>',
        '<div class="badge">' + t('Next', '다음') + '</div>',
        '<h2>' + t('Your own robot, one file.', '내 로봇, 파일 하나.') + '</h2>',
        '<p>' + t('A driver node, a library node and a node you write, in one program the viewers and the <code>srf</code> command attach to. It needs no Qt — a stand-in lidar draws a ring 1.5 m away, and you drive with W/A/S/D in the web viewer.', '드라이버 노드, 라이브러리 노드, 내가 쓴 노드를 한 프로그램에 — 뷰어와 <code>srf</code> 명령이 붙습니다. Qt 도 필요 없습니다. 가짜 라이다가 1.5 m 거리에 둥근 벽을 그리고, 웹 뷰어에서 W/A/S/D 로 몹니다.') + '</p>',
        '<ul>',
        li('Pick only the libraries you need — engine, nav, a lidar driver, the viewer', '필요한 라이브러리만 — 엔진, nav, 라이다 드라이버, 뷰어'),
        li('Swap the stand-in for <code>lds03_srf::Lds03Device</code> and add <code>OpenCrNode</code> for real hardware', '실제 하드웨어는 가짜를 <code>lds03_srf::Lds03Device</code> 로 바꾸고 <code>OpenCrNode</code> 를 더하면 됩니다'),
        li('No submodules? Each library also comes with CMake FetchContent', '서브모듈이 싫으면 라이브러리마다 CMake FetchContent 로도 받습니다'),
        '</ul>',
        '<a class="btn" href="' + repoUrl('srf-examples') + '/tree/main/templates/my-robot" target="_blank" rel="noopener"><i class="fa-brands fa-github"></i>templates/my-robot</a>',
        '</div><div>' + file('terminal', OWN) + file('second terminal', OWN_VIEW) + '</div></div></section>',
        '<section class="road"><h2>' + t('From first run to a smarter robot.', '처음 켜는 날부터 똑똑해지는 날까지.') + '</h2>' + worriesHtml(ROAD) + '</section>',
        '</div>',
      ].join('');
    }
  }
  return tagName;
};

const STYLE = [
  ':host { display: block; background: var(--bg); color: var(--text); font-family: "Pretendard", sans-serif; word-break: keep-all; }',
  '* { box-sizing: border-box; }',
  'b { color: var(--text-strong); }',
  'code { background: var(--accent-soft); color: var(--accent-text); padding: 1px 5px; border-radius: 4px; font-size: 0.9em; font-family: "JetBrains Mono", monospace; }',
  'a { color: var(--accent-text); }',
  '.wrap { max-width: 1100px; margin: 0 auto; padding: 80px 40px 100px; }',
  '.kicker { font-size: 14px; font-weight: 600; color: var(--accent-text); margin-bottom: 8px; }',
  'h1 { font-size: clamp(34px, 4.45vw, 64px); font-weight: 600; letter-spacing: -0.03em; color: var(--text-strong); margin: 0 0 18px; line-height: 1.08; }',
  '.lead { font-size: 18px; line-height: 1.7; max-width: 820px; margin: 0; }',
  '.hero-shots { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 32px; }',
  '.hero-shots img { width: 100%; height: 100%; object-fit: cover; aspect-ratio: 16 / 10; border-radius: 16px; border: 1px solid var(--line); box-shadow: var(--shadow); display: block; }',
  '.cap { font-size: 13px; color: var(--muted); margin: 10px 0 0; }',
  'section { padding-top: 56px; }',
  '.st { font-size: 22px; font-weight: 700; color: var(--text-strong); margin: 0 0 8px; }',
  '.note { font-size: 15px; line-height: 1.7; margin: 0 0 14px; }',
  '.small { font-size: 13px; color: var(--muted); margin: 10px 0 0; }',
  '.two { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; }',
  '.two > *, .step > *, .starter > * { min-width: 0; }',
  '.step { display: grid; grid-template-columns: 44px 1fr; gap: 18px; padding: 28px 0; border-top: 1px solid var(--line); }',
  '.small + .step { margin-top: 40px; }',
  '.no { width: 36px; height: 36px; border-radius: 50%; background: var(--accent); color: var(--accent-ink); font-weight: 700; display: flex; align-items: center; justify-content: center; }',
  '.step h2 { margin: 4px 0 8px; font-size: 22px; font-weight: 700; color: var(--text-strong); }',
  '.step p { margin: 0 0 14px; font-size: 15px; line-height: 1.7; }',
  '.step p.small { margin: 10px 0 0; font-size: 13px; }',
  '.file { margin-bottom: 12px; }',
  'pre { margin: 0; padding: 14px 16px; white-space: pre-wrap; overflow-wrap: anywhere; }',
  'pre code { background: transparent; color: #c9d1d9; padding: 0; font-size: 12.5px; line-height: 1.65; }',
  '.done { margin-top: 12px; padding: 26px 28px; border-radius: 20px; background: var(--accent-soft); border: 1px solid var(--accent); }',
  '.done h3 { margin: 0 0 14px; color: var(--text-strong); font-size: 20px; font-weight: 700; }',
  '.next { display: flex; flex-wrap: wrap; gap: 10px; }',
  '.btn { padding: 12px 18px; border-radius: 8px; font-weight: 600; font-size: 14px; cursor: pointer; border: 1px solid var(--line); background: var(--surface); color: var(--text-strong); display: inline-flex; align-items: center; gap: 8px; text-decoration: none; box-shadow: var(--shadow); }',
  '.btn.primary { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); }',
  WORRIES_STYLE,
  '.road { padding-top: 110px; } .road h2 { margin: 0 0 36px; color: var(--text-strong); font-size: clamp(30px, 4vw, 48px); font-weight: 700; letter-spacing: -0.03em; line-height: 1.15; }',
  '.starter { display: grid; grid-template-columns: 1fr 1.2fr; gap: 28px; align-items: start; padding: 30px; border-radius: 24px; background: var(--surface); border: 1px solid var(--line); box-shadow: var(--shadow); }',
  '.badge { display: inline-block; padding: 4px 10px; border-radius: 8px; background: var(--accent); color: var(--accent-ink); font-size: 12px; font-weight: 600; margin-bottom: 12px; }',
  '.starter h2 { margin: 0 0 10px; color: var(--text-strong); font-size: 28px; font-weight: 700; letter-spacing: -0.02em; }',
  '.starter p { margin: 0 0 14px; font-size: 15px; line-height: 1.7; }',
  '.starter ul { list-style: none; margin: 0 0 18px; padding: 0; display: grid; gap: 8px; }',
  '.starter li { display: flex; gap: 10px; align-items: baseline; font-size: 14.5px; line-height: 1.55; }',
  '.starter li i { color: var(--accent-text); }',
  '@media (max-width: 860px) { .two, .starter, .hero-shots { grid-template-columns: 1fr; } }',
  '@media (max-width: 768px) { .wrap { padding: 48px 20px 70px; } h1 { font-size: 34px; letter-spacing: -0.02em; } .step { grid-template-columns: 1fr; gap: 10px; } .starter { padding: 22px 18px; } }',
].join('\n');
