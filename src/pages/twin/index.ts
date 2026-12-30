import { basePage } from '@/pages/BasePage';
import { elementDefine, onConnectedBodyShadow } from '@dooboostore/simple-web-component';
import { GlobalStyle } from '@/styles/GlobalStyle';
import { SceneStyle } from '@/styles/SceneStyle';
import { TWIN_META, repoUrl } from '@/data/repos';
import { t } from '@/utils/lang';
import { withCopy } from '@/utils/copy';
import { hl } from '@/utils/highlight';

// 트윈 (srf-twin). 숫자는 srf-examples examples/physical-ai-ws 의 README "잰 값" (2026-12-23), 영상은 그 녹화 8 개를 다시 튼 자취로 그린 것 (assets/learn/twin.mp4).
// 이 파일은 템플릿 리터럴 없이 문자열 연결로 쓴다.
// 방 재기 숫자는 examples/twin 의 twin-meter 를 시뮬레이터에 붙여 돌린 기록 하나 (2026-12-26, tools/film/measure_film.cpp)
const ROOM_RUN = 'git clone --recursive https://github.com/dooboostore-robotics/srf-examples.git\ncd srf-examples/examples/twin\n# measure\n./run-simulator-twin-meter.sh\n# drive in it\n./run-simulator.sh --measured last';
const RUN = 'git clone --recursive https://github.com/dooboostore-robotics/srf-examples.git\ncd srf-examples/examples/physical-ai-ws\n./run-twin.sh --demo approach';

const TRAIN = 'NAME = "my_robot"\nCALIBRATION = "fit.json"\nSIGMAS = 2.0';
const LOOP: Array<[string, [string, string], [string, string]]> = [
  ['fa-robot', ['Real robot', '진짜 로봇'], ['Drive it, record it', '움직이고 녹화합니다']],
  ['fa-ruler-combined', ['Measure', '재기'], ['Body, motion, room', '몸, 움직임, 공간']],
  ['fa-cube', ['Twin', '트윈'], ['A simulator set to those values', '그 값으로 맞춘 시뮬레이터']],
  ['fa-graduation-cap', ['Try and train', '시험하고 가르치기'], ['As often as you like, nothing breaks', '몇 번이든, 부서질 일 없이']],
  ['fa-rotate-left', ['Back to the robot', '다시 로봇으로'], ['The same C++ code', '같은 C++ 코드 그대로']],
];
// [하는 일, 알아내는 것, 잰 값, 정답 (mm)]. 잰 값 = 위 기록의 guide.yaml, 정답 = 로봇 역할을 한 시뮬레이터의 설정
type Both = [string, string];
const FOUND: Array<[Both, Both, string, string]> = [
  [['Show it a sheet of A4 on a box', 'A4 종이를 붙인 상자를 보여 주면'], ['Height of the camera', '카메라 높이'], '102', '103'],
  [['Let it drive forward and back', '앞뒤로 달리게 하면'], ['Size of the wheels (radius)', '바퀴 크기(반지름)'], '33.1', '33.0'],
  [['Let it turn left and right', '좌우로 돌게 하면'], ['Distance between the wheels', '바퀴 사이 거리'], '293', '288'],
  [['Tilt it four ways', '네 방향으로 기울이면'], ['Height of the lidar', '라이다 높이'], '127', '132'],
];
const STYLE = '.kick { margin-bottom: 14px; font-size: 17px; font-weight: 600; color: #6fd6c2; } .light .kick { color: #0b7a69; } .loop { display: grid; grid-template-columns: repeat(5, 1fr); gap: 20px; max-width: 1200px; margin: 72px auto 0; padding: 0; list-style: none; } .loop li { position: relative; display: flex; flex-direction: column; align-items: center; gap: 6px; } .loop i { font-size: 38px; height: 56px; color: #0b7a69; } .loop b { font-size: 21px; font-weight: 600; } .loop li > span { font-size: 15px; line-height: 1.45; color: #6e6e73; } .loop li + li::before { content: "→"; position: absolute; left: -22px; top: 2px; width: 24px; font-size: 24px; color: #86868b; } @media (max-width: 820px) { .loop { grid-template-columns: 1fr; gap: 26px; max-width: 320px; margin-top: 48px; } .loop li { display: grid; grid-template-columns: 56px 1fr; column-gap: 14px; text-align: left; } .loop i { grid-row: 1 / 3; height: auto; font-size: 30px; text-align: center; } .loop li + li::before { content: "↓"; left: 20px; top: -28px; width: auto; font-size: 18px; } } table { width: 100%; max-width: 1000px; margin: 56px auto 0; border-collapse: collapse; text-align: left; font-size: 17px; } th, td { padding: 16px 12px 16px 0; border-top: 1px solid #424245; vertical-align: baseline; } th { border: 0; font-size: 14px; font-weight: 600; color: #86868b; } td:nth-child(n+3) { white-space: nowrap; } td b { font-size: 24px; font-weight: 600; } .light td { border-color: #d2d2d7; } .light td:first-child { white-space: nowrap; padding-right: 32px; } td code { font: 500 15px "JetBrains Mono", monospace; } .light srf-replay { display: block; max-width: 1200px; margin: 64px auto 0; } @media (max-width: 740px) { table { font-size: 15px; } td b { font-size: 18px; } th, td { padding: 12px 8px 12px 0; } .light tr { display: block; border-top: 1px solid #d2d2d7; padding: 12px 0; } .light td { display: block; border: 0; padding: 2px 0; } }';

export default (w: Window) => {
  const tagName = 'app-twin-page';
  if (w.customElements.get(tagName)) return tagName;

  @elementDefine(tagName, { window: w })
  class TwinPage extends basePage(w) {
    get meta() { return TWIN_META; }

    @onConnectedBodyShadow
    render() {
      return [
        '<style>', GlobalStyle, SceneStyle, STYLE, '</style>',
        '<header class="hero"><srf-replay kind="twin" autoplay></srf-replay>',
        '<h1>' + t('A simulator that drives like your robot.', '내 로봇처럼 움직이는 시뮬레이터.') + '</h1>',
        '<p>' + t('It worked in simulation and failed on the robot? The simulator was guessing. Now it measures the real thing.', '시뮬에선 됐는데 실물은 안 됐죠. 시뮬레이터가 짐작했기 때문입니다. 이제는 진짜를 재서 맞춥니다.') + '</p>',
        '<div class="cta"><a class="btn primary" href="' + repoUrl('srf-twin') + '" target="_blank" rel="noopener">' + t('Get srf-twin', 'srf-twin 받기') + '</a><a class="btn" href="/learn" data-path="/learn">' + t('See the learning', '학습 보기') + '</a></div>',
        '<small>' + t('Above: the same commands, replayed at 3.6× speed. A second simulator with hidden physics plays the real robot.', '위 영상: 같은 명령을 다시 튼 자취, 3.6배속. 진짜 역할은 물리값을 숨긴 두 번째 시뮬레이터가 맡았습니다.') + '</small></header>',

        // 이 페이지의 뼈대 = 트윈의 목적: real-to-sim (몸 · 움직임 · 방을 재서 시뮬로) → sim-to-real (거기서 시험하고 가르쳐 실물로)
        '<section class="light"><h2>' + t('Real to sim.<br>Then sim to real.', 'Real-to-Sim.<br>그리고 Sim-to-Real.') + '</h2><p class="grey">' + t('A robot that works in simulation often fails in the real world. The gap between the two is one of the hardest problems in robotics. It starts to close when the simulator is measured from the real robot.', '시뮬레이션에서 되던 로봇이 현장에서는 자주 실패합니다. 이 간극이 로봇 현업의 큰 숙제입니다. 진짜 로봇을 재서 시뮬레이터를 맞추는 데서 간극이 줄기 시작합니다.') + '</p>',
        '<ol class="loop">' + LOOP.map(([ic, h, d]) => '<li><i class="fa-solid ' + ic + '"></i><b>' + t(h[0], h[1]) + '</b><span>' + t(d[0], d[1]) + '</span></li>').join('') + '</ol></section>',

        '<section class="black">' + '<div class="kick">' + t('Real to sim · Body', 'Real-to-Sim · 몸') + '</div>' + '<h2>' + t('First, it gets to know your robot.', '먼저, 내 로봇을 잽니다.') + '</h2><p class="grey">' + t('A camera may sit a little lower than the drawing says, wheels a little wider. Small gaps like these add up, so it measures them, one guided step at a time.', '카메라가 도면보다 조금 낮거나, 바퀴 사이가 조금 넓을 수 있습니다. 이런 작은 차이가 쌓여 시뮬과 실물이 갈라집니다. 그래서 화면이 안내하는 대로 하나씩 잽니다.') + '</p>',
        '<srf-replay kind="twin-body"></srf-replay>',
        '<table><thead><tr><th>' + t('You do', '이렇게 하면') + '</th><th>' + t('It finds', '이것을 알아냅니다') + '</th><th>' + t('Measured', '잰 값') + '</th><th>' + t('True', '정답') + '</th></tr></thead><tbody>' +
        FOUND.map(([a, b, m, r]) => '<tr><td>' + t(a[0], a[1]) + '</td><td>' + t(b[0], b[1]) + '</td><td><b>' + m + '</b> mm</td><td>' + r + ' mm</td></tr>').join('') + '</tbody></table></section>',

        '<section class="light">' + '<div class="kick">' + t('Real to sim · Motion', 'Real-to-Sim · 움직임') + '</div>' + '<h2>' + t('Then, how it moves.', '다음은, 움직임의 버릇.') + '</h2><p class="grey">' + t('Two robots with the same parts still drive differently. Record one arm motion and one drive. It works out the friction and the habits of the motors, and says which values it could not tell.', '부품이 같아도 로봇마다 다르게 움직입니다. 팔 한 번, 바퀴 한 번만 움직여 녹화하세요. 마찰과 모터의 버릇을 찾아내고, 가리지 못한 값은 모른다고 말합니다.') + '</p>',
        '<dl><div><dt>' + t('Off at the end of a curve, before', '굽은 길 끝에서 어긋남, 맞추기 전') + '</dt><dd>81 mm</dd></div>',
        '<div><dt>' + t('The same curve, after', '같은 길, 맞춘 뒤') + '</dt><dd>8.9 mm</dd></div>',
        '<div><dt>' + t('Robots that got closer', '더 가까워진 로봇') + '</dt><dd>' + t('8 of 8', '8대 중 8대') + '</dd></div></dl></section>',

        '<section class="black">' + '<div class="kick">' + t('Real to sim · World', 'Real-to-Sim · 공간') + '</div>' + '<h2>' + t('And the room it works in.', '로봇이 일하는 방까지.') + '</h2><p class="grey">' + t('Drive through the room once. Walls, floor and furniture turn into a simulator world.', '방을 한 번 돌아다니면 벽과 바닥과 가구가 시뮬레이터 월드가 됩니다.') + '</p>',
        '<srf-replay kind="twin-meter"></srf-replay>',
        '<p class="grey" style="margin-top: 96px">' + t('Left, the original. Right, what it measured. Drag the bar.', '왼쪽이 원래 방, 오른쪽이 잰 방입니다. 막대를 끌어 보세요.') + '</p>',
        '<srf-compare pair="/assets/lib/measure-real.jpg /assets/lib/measure-twin.jpg" style="max-width: 1200px; margin: 32px auto 0"></srf-compare></section>',

        '<section class="light">' + '<div class="kick">' + t('Sim to real · Try it first', 'Sim-to-Real · 먼저 해 보기') + '</div>' + '<h2>' + t('Save it. Open it. Drive in it.', '저장하고, 불러와서, 달립니다.') + '</h2><p class="grey">' + t('The measured room and the measured robot are saved as files. One command opens both in the simulator. Try things there first, as often as you like, before the real robot moves.', '잰 방과 잰 로봇이 파일로 남습니다. 명령 하나로 둘 다 시뮬레이터에서 열립니다. 실물을 움직이기 전에, 거기서 몇 번이든 먼저 해 보세요.') + '</p>',
        '<srf-replay kind="twin-load"></srf-replay>',
        '<table><tbody><tr><td><code>world/world.yaml</code></td><td>' + t('The room: what cameras see, and what the robot bumps into', '방: 카메라에 보이는 모습과 로봇이 부딪히는 벽') + '</td></tr><tr><td><code>robot.urdf</code></td><td>' + t('The robot: where wheels, camera and lidar really sit', '로봇: 바퀴, 카메라, 라이다의 실제 자리') + '</td></tr><tr><td><code>guide.yaml</code></td><td>' + t('Every measured value, with how sure it is', '잰 값 전부와, 얼마나 확실한지') + '</td></tr></tbody></table>',
        '<div class="run">' + withCopy('<pre>' + hl(ROOM_RUN) + '</pre>', 'terminal', 'cp-dark') + '</div>',
        '<div class="cta"><a class="btn primary" href="' + repoUrl('srf-examples') + '/tree/main/examples/twin" target="_blank" rel="noopener">' + t('Read the steps', '단계 읽어 보기') + '</a></div></section>',

        '<section class="black">' + '<div class="kick">' + t('Sim to real · Teach it', 'Sim-to-Real · 가르치기') + '</div>' + '<h2>' + t('Train around what was measured.', '잰 값을 중심으로 가르칩니다.') + '</h2><p class="grey">' + t('Guess the ranges, and the robot learns for a robot that does not exist. Give training the measured values, and it practises on robots close to yours: each value, plus or minus twice its uncertainty.', '범위를 짐작으로 정하면 세상에 없는 로봇으로 배우게 됩니다. 잰 값을 넘기면 내 로봇과 닮은 로봇들로 연습합니다. 잰 값마다 불확실한 정도의 두 배까지 흔들면서요.') + '</p>',
        '<div class="run">' + withCopy('<pre>' + hl(TRAIN, 'python') + '</pre>', 'robot_cfg.py', 'cp-dark') + '</div>',
        '<div class="cta"><a class="btn primary" href="/learn" data-path="/learn">' + t('See the learning', '학습 보기') + '</a></div></section>',

        '<footer class="light"><h2>' + t('See the gap for yourself.', '얼마나 닮았는지, 눈으로.') + '</h2><p class="grey">' + t('Drive the robot in the left window. The twin follows on the right and shows how far off it is, before and after calibration.', '왼쪽 창의 로봇을 몰면 오른쪽 트윈이 따라 합니다. 맞추기 전과 후에 얼마나 다른지 숫자로 보여 줍니다.') + '</p>',
        '<div class="run">' + withCopy('<pre>' + hl(RUN) + '</pre>', 'terminal', 'cp-dark') + '</div>',
        '<div class="cta"><a class="btn primary" href="' + repoUrl('srf-examples') + '/tree/main/examples/physical-ai-ws" target="_blank" rel="noopener">' + t('Set it up', '준비 방법 보기') + '</a><a class="btn" href="/package/srf-twin" data-path="/package/srf-twin">srf-twin</a></div></footer>',
      ].join('');
    }
  }

  return tagName;
};
