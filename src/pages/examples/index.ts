import { basePage } from '@/pages/BasePage';
import { elementDefine, onConnectedBodyShadow } from '@dooboostore/simple-web-component';
import { GlobalStyle } from '@/styles/GlobalStyle';
import { SceneStyle } from '@/styles/SceneStyle';
import { EXAMPLES_META, repoUrl } from '@/data/repos';
import { FILMS } from '@/data/films';
import { t } from '@/utils/lang';

// 예제: srf-examples 의 examples/ 를 한곳에 모은다. 새 예제는 CARDS 에 한 줄과 영상 하나 (data/films.ts, 만드는 법은 tools/film/README.md).
// 예제마다 상세 페이지는 두지 않는다: 자세한 말은 GitHub 의 README 에 있다 (사용자 2027-01-02).
// 어디서 돌려 봤는지는 README 의 말 그대로 적는다. 진짜 로봇에서 안 돌린 것에 REAL 을 붙이지 않는다.
type Pair = [string, string];
const REAL: Pair = ['Real robot and simulator', '진짜 로봇과 시뮬레이터'];
const SIM: Pair = ['Simulator only so far', '아직 시뮬레이터에서만'];

/** 영상, 폴더, 제목, 한 줄, 돌려 본 곳 */
const CARDS: Array<[string, string, Pair, Pair, Pair]> = [
  ['snake-formation', 'multi-snake-formation-driving', ['One leaves. The line closes up.', '한 대가 빠지면, 줄이 당겨 옵니다'], ['Robots drive in one line. Back from the charger, each joins at the end.', '로봇 여러 대가 한 줄로 달립니다. 충전하고 오면 맨 뒤에 붙습니다.'], REAL],
  ['fleet', 'multi-control-ws', ['Many robots, one screen', '로봇 여럿, 화면 하나'], ['Drive them, share a map and send each one somewhere, from one web page.', '웹 화면 하나에서 몰고, 지도를 나누고, 갈 곳으로 보냅니다.'], REAL],
  ['scan', 'rgbd-slam', ['Walk, and get a map', '들고 걸으면, 지도가 됩니다'], ['One depth camera in your hand. No wheels, no lidar.', '손에 든 깊이 카메라 하나로. 바퀴도 라이다도 없습니다.'], ['Real camera and simulator', '진짜 카메라와 시뮬레이터']],
  ['iphone-srf', 'iphone-slam', ['A map from an iPhone', '아이폰 하나로 지도까지'], ['Position, a 2D map and a 3D map in colour, shown in the browser.', '위치와 2D 지도, 색 있는 3D 지도를 브라우저에서 봅니다.'], ['Real iPhone', '진짜 아이폰']],
  ['openarm-phone', 'openarm', ['Two arms, by mouse or by phone', '두 팔을, 마우스로 휴대폰으로'], ['Drag the hands of OpenArm on the screen, or turn two iPhones.', 'OpenArm의 손끝을 화면에서 끌거나, 아이폰 두 대로 움직입니다.'], SIM],
  ['motion-arm', 'manipulator', ['Compare ways to move an arm', '팔 움직이는 법을 견줍니다'], ['Four planners and trained policies, swapped while the arm runs.', '계획기 넷과 배운 정책을, 도는 중에 바꿔 끼웁니다.'], SIM],
  ['hand', 'physical-ai-ws', ['Move one. The other copies.', '한 대를 움직이면, 다른 한 대가 따라 합니다'], ['Everything is recorded, to teach a robot later.', '모두 녹화해 두었다가, 로봇을 가르치는 데 씁니다.'], SIM],
  ['twin-meter', 'twin', ['Measure a robot and its room', '로봇과 방을 재서 옮깁니다'], ['What was measured becomes a world in the simulator.', '잰 것이 그대로 시뮬레이터 속 세상이 됩니다.'], SIM],
  ['rooms', 'rl_recycling', ['Learned driving, put to the test', '배운 주행을 시험합니다'], ['The recycling robot with a trained policy, next to the original controller.', '분리수거 로봇에 배운 정책을 꽂고, 원래 제어기와 견줍니다.'], SIM],
  ['town-map', 'points-map-surface', ['2D and 3D maps at once', '2D와 3D 지도를 함께'], ['Made from lidar and camera points, then driven on. Also by a drone.', '라이다와 카메라의 점으로 만들고, 그 위에서 주행합니다. 드론도 됩니다.'], SIM],
];

const code = (id: string) => repoUrl('srf-examples') + '/tree/main/examples/' + id;
const badge = (where: Pair) => '<span class="where' + (where === SIM ? '' : ' real') + '">' + t(...where) + '</span>';
const big = (kind: string, id: string, line: Pair, where: Pair, more = '') => '<section class="black">' + badge(where) + '<h2>' + t(...FILMS[kind].title) + '</h2><p class="grey">' + t(...line) + '</p>' +
  '<div class="cta"><a class="btn primary" href="' + code(id) + '" target="_blank" rel="noopener">' + t('Code and how to run it', '코드와 실행 방법') + '</a></div><srf-replay kind="' + kind + '" soft></srf-replay>' + more + '</section>';
const card = ([kind, id, title, line, where]: typeof CARDS[number]) => '<article><srf-replay kind="' + kind + '" soft></srf-replay>' + badge(where) + '<h3>' + t(...title) + '</h3><p>' + t(...line) + '</p>' +
  '<a href="' + code(id) + '" target="_blank" rel="noopener" aria-label="' + id + '">' + t('Code ›', '코드 ›') + '</a></article>';

const STYLE = [
  '.top { padding: 110px 20px 20px; } .black { padding: 90px 0; } .black > :not(srf-replay) { margin-left: 20px; margin-right: 20px; } .black srf-replay { margin: 20px auto 0; } .black > dl { width: min(1200px, 100% - 40px); margin: 64px auto 0; }',
  '.where { display: inline-block; margin-bottom: 14px; padding: 5px 12px; border-radius: 14px; background: #2c2c2e; color: #c7c7cc; font-size: 14px; font-weight: 600; } .where.real { background: #0f3b34; color: #8ce6d4; }',
  '.more { padding: 90px 20px 60px; } .grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 84px 36px; max-width: 1240px; margin: 64px auto 0; text-align: left; }',
  // 카드의 영상은 칸을 꽉 채운다 (PC 의 기본은 제 폭을 따로 가진다)
  'article srf-replay { width: 100% !important; margin: 0 0 18px !important; --film-fade: 26% !important; --film-height: auto; }',
  'article h3 { margin: 0; font-size: 26px; font-weight: 600; line-height: 1.25; } article p { margin: 8px 0 12px; font-size: 17px; color: #a1a1a6; text-wrap: pretty; } article a { color: #2997ff; text-decoration: none; font-size: 17px; } article a:hover { text-decoration: underline; }',
  '.fine { margin: 0 20px; padding-bottom: 90px; font-size: 14px; color: #86868b; }',
  '@media (max-width: 820px) { .top { padding-top: 40px; } .black { padding: 64px 0; } .more { padding: 64px 20px 30px; } .grid { grid-template-columns: 1fr; gap: 64px; } article srf-replay { width: auto !important; margin: 0 -20px 18px !important; --film-fade: 0% !important; } article h3 { font-size: 23px; } }',
].join('\n');

export default (w: Window) => {
  const tagName = 'app-examples-page';
  if (w.customElements.get(tagName)) return tagName;

  @elementDefine(tagName, { window: w })
  class ExamplesPage extends basePage(w) {
    get meta() { return EXAMPLES_META; }

    @onConnectedBodyShadow
    render() {
      return [
        '<style>', GlobalStyle, SceneStyle, STYLE, '</style>',
        '<srf-replay kind="examples" autoplay wide></srf-replay><header class="top"><h1>' + t('Take a whole robot with you.', '로봇 하나를, 통째로 가져가세요.') + '</h1>',
        '<p class="grey">' + t('Complete robot projects with all their code. Run one, then make it yours.', '코드까지 다 들어 있는 로봇 프로젝트입니다. 돌려 보고, 내 것으로 바꾸세요.') + '</p></header>',
        // 숫자는 examples/chameleon 의 README (2027-01-02). 실물은 없다: 그 말을 빼지 않는다
        big('chameleon-show', 'chameleon', ['It walks on four arms, maps the maze, picks up a can and carries it home on its back. It also dances. The real robot has not been built yet.', '팔 네 개로 걸어 지도를 만들고, 캔을 집어 등에 싣고 돌아옵니다. 춤도 춥니다. 실물은 아직 만들지 않았습니다.'], SIM,
          '<dl><div><dt>' + t('Can brought home', '캔을 가져온 횟수') + '</dt><dd>' + t('3 of 3', '3번 중 3번') + '</dd></div><div><dt>' + t('Walking, two feet at a time', '두 발씩 걷는 빠르기') + '</dt><dd>17 cm/s</dd></div><div><dt>' + t('Width in a narrow place, from 57 cm', '좁은 곳에서의 너비, 57 cm에서') + '</dt><dd>42 cm</dd></div></dl>'),
        big('start', 'recycling-ws', ['A robot that tidies a maze: cans, bottles and cartons, each into its own bin. Nobody steers.', '미로를 치우는 로봇입니다. 캔, 페트병, 종이팩을 저마다의 통에 넣습니다. 아무도 조종하지 않습니다.'], REAL),
        big('swarm-show', 'swarm', ['One person flies them all. When a leader dies, its drones move to the other one.', '한 사람이 모두 띄웁니다. 리더가 죽으면, 드론들이 다른 리더에게 옮겨 갑니다.'], SIM),
        '<section class="more"><h2>' + t('And more.', '더 있습니다.') + '</h2><div class="grid">' + CARDS.map(card).join('') + '</div></section>',
        big('default-maze', 'default-ws', ['A TurtleBot3 with an arm: mapping, driving, arm control and viewers are in. Change it into yours.', '팔 달린 TurtleBot3입니다. 지도, 주행, 팔 제어, 뷰어가 다 들어 있습니다. 내 로봇으로 바꿔 나가세요.'], REAL),
        '<p class="fine">' + t('The films are sped up. Except for the room scanned with a camera and the iPhone, they show the simulator.', '영상은 빨리 감은 것입니다. 카메라로 걸어 만든 방과 아이폰을 빼면, 모두 시뮬레이터 화면입니다.') + '</p>',
      ].join('');
    }
  }

  return tagName;
};
