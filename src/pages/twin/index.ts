import { basePage } from '@/pages/BasePage';
import { elementDefine, onConnectedBodyShadow } from '@dooboostore/simple-web-component';
import { GlobalStyle } from '@/styles/GlobalStyle';
import { SceneStyle } from '@/styles/SceneStyle';
import { TWIN_META, repoUrl } from '@/data/repos';
import { t } from '@/utils/lang';
import { withCopy } from '@/utils/copy';

// 트윈 (srf-twin). 숫자는 srf-examples examples/physical-ai-ws 의 README "잰 값" (2026-12-23), 영상은 그 녹화 8 개를 다시 튼 자취로 그린 것 (assets/learn/twin.mp4).
// 이 파일은 템플릿 리터럴 없이 문자열 연결로 쓴다.
// 방 재기 숫자는 tests/twin 의 twin-meter 를 시뮬레이터에 붙여 돌린 기록 하나 (2026-12-26, tools/film/measure_film.cpp)
const ROOM_RUN = 'git clone --recursive https://github.com/dooboostore-robotics/srf-examples.git\ncd srf-examples/tests/twin\n# measure\n./run-simulator-twin-meter.sh\n# drive in it\n./run-simulator.sh --measured last';
const RUN = 'git clone --recursive https://github.com/dooboostore-robotics/srf-examples.git\ncd srf-examples/examples/physical-ai-ws\n./run-twin.sh --demo approach';

export default (w: Window) => {
  const tagName = 'app-twin-page';
  if (w.customElements.get(tagName)) return tagName;

  @elementDefine(tagName, { window: w })
  class TwinPage extends basePage(w) {
    get meta() { return TWIN_META; }

    @onConnectedBodyShadow
    render() {
      return [
        '<style>', GlobalStyle, SceneStyle, '</style>',
        '<header class="hero"><srf-replay kind="twin"></srf-replay>',
        '<h1>' + t('A simulator that drives like your robot.', '내 로봇처럼 움직이는 시뮬레이터.') + '</h1>',
        '<p>' + t('It worked in simulation and failed on the robot? The simulator was guessing. Now it measures.', '시뮬에선 됐는데 실물은 안 됐죠. 시뮬레이터가 짐작했기 때문입니다. 이제는 재서 맞춥니다.') + '</p>',
        '<div class="cta"><a class="btn primary" href="' + repoUrl('srf-twin') + '" target="_blank" rel="noopener">' + t('Get srf-twin', 'srf-twin 받기') + '</a><span class="btn" data-path="/learn">' + t('See the learning', '학습 보기') + '</span></div>',
        '<small>' + t('Above: the same commands, replayed at 3.6× speed. So far a second simulator with hidden physics plays the real robot.<sup>1</sup>', '위 영상: 같은 명령을 다시 튼 자취, 3.6배속. 진짜 역할은 아직 물리값을 숨긴 두 번째 시뮬레이터가 맡고 있습니다.<sup>1</sup>') + '</small></header>',

        '<section class="black"><h2>' + t('It drives around.<br>The room appears.', '한 바퀴 돌면,<br>방이 생깁니다.') + '</h2><p class="grey">' + t('Drive the robot through a room once. Walls, floor and furniture become a simulator world you can drive in.<sup>2</sup>', '로봇으로 방을 한 번 돌아다니세요. 벽과 바닥과 가구가 시뮬레이터 월드가 되고, 그 안에서 다시 몰 수 있습니다.<sup>2</sup>') + '</p>',
        '<srf-replay kind="twin-meter"></srf-replay>',
        '<dl><div><dt>' + t('Steps, and the window guides you', '화면이 안내하는 단계') + '</dt><dd>16</dd></div>',
        '<div><dt>' + t('Driving in the film<sup>2</sup>', '영상 속 주행<sup>2</sup>') + '</dt><dd>' + t('3 min', '3분') + '</dd></div>',
        '<div><dt>' + t('Typical error in where it was<sup>2</sup>', '로봇 자리의 평균 오차<sup>2</sup>') + '</dt><dd>9 cm</dd></div></dl></section>',

        '<section class="light"><h2>' + t('Left, the original. Right, the copy.', '왼쪽이 원래 방, 오른쪽이 잰 방.') + '</h2><p class="grey">' + t('Drag the bar. The holes are where the camera never looked.', '막대를 끌어 보세요. 구멍 난 곳은 카메라가 보지 못한 자리입니다.') + '</p>',
        '<srf-compare pair="/assets/lib/measure-real.jpg /assets/lib/measure-twin.jpg" style="max-width: 1200px; margin: 56px auto 0"></srf-compare></section>',

        '<section class="black"><h2>' + t('Measure a room yourself.', '방 하나를 직접 재 보세요.') + '</h2><p class="grey">' + t('No robot needed. A simulated one stands in, and two windows open.', '로봇이 없어도 됩니다. 시뮬레이터가 로봇 역할을 하고, 창 두 개가 열립니다.') + '</p>',
        '<div class="run">' + withCopy('<pre>' + ROOM_RUN + '</pre>', 'terminal', 'cp-dark') + '</div>',
        '<div class="cta"><a class="btn primary" href="' + repoUrl('srf-examples') + '/tree/main/tests/twin" target="_blank" rel="noopener">' + t('Read the steps', '단계 읽어 보기') + '</a></div></section>',

        '<section class="light"><h2>' + t('Two moves. That is all it asks.', '두 번만 움직여 주세요.') + '</h2><p class="grey">' + t('Record one arm motion and one drive. It works out the friction and the habits of the motors, and says which values it could not tell. The numbers below are from simulation and are being measured again.', '팔 한 번, 바퀴 한 번. 그 녹화에서 마찰과 모터의 버릇을 찾아내고, 가리지 못한 값은 모른다고 말합니다. 아래 숫자는 시뮬레이션에서 잰 값이고, 지금 다시 재고 있습니다.') + '</p>',
        '<dl><div><dt>' + t('Off at the end of a curve, guessed<sup>3</sup>', '굽은 길 끝에서 어긋남, 짐작했을 때<sup>3</sup>') + '</dt><dd>81 mm</dd></div>',
        '<div><dt>' + t('The same curve, twin<sup>3</sup>', '같은 길, 트윈<sup>3</sup>') + '</dt><dd>8.9 mm</dd></div>',
        '<div><dt>' + t('Robots that got closer', '더 가까워진 로봇') + '</dt><dd>' + t('8 of 8', '8대 중 8대') + '</dd></div></dl></section>',

        '<footer class="black"><h2>' + t('Put them side by side.', '나란히 세워 보세요.') + '</h2><p class="grey">' + t('Drive the robot in the left window. The twin follows on the right and shows how far off it is.', '왼쪽 창의 로봇을 몰면 오른쪽 트윈이 따라 하고, 얼마나 다른지 숫자로 보여 줍니다.') + '</p>',
        '<div class="run">' + withCopy('<pre>' + RUN + '</pre>', 'terminal', 'cp-dark') + '</div>',
        '<div class="cta"><a class="btn primary" href="' + repoUrl('srf-examples') + '/tree/main/examples/physical-ai-ws" target="_blank" rel="noopener">' + t('Set it up', '준비 방법 보기') + '</a><span class="btn" data-path="/package/srf-twin">srf-twin</span></div></footer>',

        '<div class="foot"><ol>',
        '<li>' + t('Not measured on a real robot yet. Eight simulated robots with hidden physical values play the real one, and only topics and recordings pass between the two.', '진짜 로봇에서는 아직 재지 않았습니다. 물리값을 숨긴 시뮬레이션 로봇 8대가 진짜 역할을 하고, 둘 사이에는 토픽과 녹화만 오갑니다.') + '</li>',
        '<li>' + t('Tried only with a simulator in the role of the robot, not with a real one. One run on 26 December 2026: 186 seconds of simulated time, shown about 20× faster. A script did the steps and drove the route in place of a person, using the robot\'s true position. The error is the root mean square distance between where the robot thought it was and where it was, after laying one path over the other; the largest was 18 cm. The 16 steps measure the camera, the wheels and the height of the lidar; the last one is the drive through the room. A measured world has holes where the camera did not look, and far walls can appear twice.', '시뮬레이터가 로봇 역할을 하게 해서만 돌려 봤고, 진짜 로봇에서는 아직입니다. 2026년 12월 26일에 한 번 돌린 기록으로, 시뮬레이션 시간 186초를 약 20배속으로 보여 줍니다. 단계를 따라 하고 길을 모는 일은 사람 대신 스크립트가 했고, 로봇의 진짜 자리를 보고 몰았습니다. 오차는 두 자취를 겹쳐 놓고, 로봇이 생각한 자리와 진짜 자리의 거리를 제곱평균으로 낸 값이고 가장 클 때 18cm였습니다. 안내하는 16단계에서 카메라, 바퀴, 라이다 높이를 재고, 마지막 단계에서 방을 돕니다. 카메라가 보지 못한 곳에는 구멍이 남고, 먼 벽은 두 겹으로 보일 수 있습니다.') + '</li>',
        '<li>' + t('Being measured again: these recordings were made with a robot that did not have the wrist camera yet. Median of the 8 robots, on a drive that was not used for calibration, 23 December 2026. The worst twin was 26 mm off. Calibration takes 3 to 13 minutes. When the robot has effects the model does not know, calibration does not help on this curve (623 mm before, 669 mm after). The film was replayed on 24 December with newer code, so it differs a little (median 83 mm and 9.7 mm). The robot in the close-up is the seventh of the eight.', '다시 재는 중입니다. 이 녹화는 손목 카메라가 아직 없던 로봇으로 만든 것입니다. 맞추기에 쓰지 않은 길에서 잰 8대의 가운뎃값입니다. 2026년 12월 23일. 가장 많이 어긋난 트윈은 26mm였습니다. 맞추는 데 3~13분 걸립니다. 모델이 모르는 효과가 로봇에 있으면 이 길에서는 나아지지 않습니다(전 623mm, 후 669mm). 맨 위 영상은 12월 24일에 새 코드로 다시 튼 것이라 조금 다릅니다(가운뎃값 83mm, 9.7mm). 가까이 보이는 로봇은 8대 중 7번째입니다.') + '</li>',
        '</ol></div>',
      ].join('');
    }
  }

  return tagName;
};
