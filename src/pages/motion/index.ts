import { basePage } from '@/pages/BasePage';
import { elementDefine, eventClickDelegate, matchedElement, onConnectedBodyShadow } from '@dooboostore/simple-web-component';
import { GlobalStyle } from '@/styles/GlobalStyle';
import { SceneStyle, sideFade } from '@/styles/SceneStyle';
import { MOTION_META, repoUrl } from '@/data/repos';
import { FILMS } from '@/data/films';
import { t } from '@/utils/lang';
import { withCopy } from '@/utils/copy';
import { hl } from '@/utils/highlight';

// 움직임: 팔 (MoveIt, srf-manipulation) 과 주행 (Navigation, srf-nav) 을 한 페이지에. 영상마다 한 줄, 숫자는 하나 (사용자 2026-12-27).
// 숫자는 srf-examples examples/manipulator · examples/swarm 의 README (2026-12-27). 영상은 tools/film/bench_film.cpp · drive_film.cpp, 3 배속.
// 이 파일은 템플릿 리터럴 없이 문자열 연결로 쓴다.
const RUN = 'git clone --recursive https://github.com/dooboostore-robotics/srf-examples.git\ncd srf-examples/examples/manipulator\n./run-simulator.sh\n# in another terminal\n./run-viz-web.sh';

type Pair = [string, string];
const film = (kind: string, line: Pair, more = '', kick = '') => '<section class="black">' + (kick && '<div class="kick">' + kick + '</div>') + '<h2>' + t(...FILMS[kind].title) + '</h2><p class="grey">' + t(...line) + '</p>' + more + '<srf-replay kind="' + kind + '"></srf-replay></section>';
const big = (n: string, unit: Pair, what: Pair) => '<div class="change"><b>' + n + '</b><em>' + t(...unit) + '</em><span>' + t(...what) + '</span></div>';
const change = (from: string, to: string, what: Pair) => '<div class="change"><s>' + from + '</s><i class="fa-solid fa-arrow-right"></i><b>' + to + '</b><em>mm</em><span>' + t(...what) + '</span></div>';
const STYLE = [
  ':host { --film-radius: 0; } .black srf-replay { margin: 40px auto 0; } .black { padding: 110px 0; } .black > :not(srf-replay) { margin-left: 20px; margin-right: 20px; } .black > dl { width: min(1200px, 100% - 40px); margin: 72px auto 0; }',
  '.part { padding: 150px 20px 0; } .part h2 { font-size: clamp(52px, 8vw, 120px); } .part p { color: #6fd6c2; font-weight: 600; } .part + .black { padding-top: 56px; }',
  '.change { display: flex; align-items: baseline; justify-content: center; flex-wrap: wrap; gap: 4px 18px; margin: 36px auto 0; font-variant-numeric: tabular-nums; } .change s { font-size: clamp(30px, 4vw, 56px); font-weight: 600; color: #86868b; text-decoration: none; } .change i { font-size: 24px; color: #86868b; } .change b { font-size: clamp(64px, 9vw, 128px); font-weight: 600; letter-spacing: -.03em; line-height: 1; color: #6fd6c2; } .light .change b { color: #0b7a69; } .change em { font-style: normal; font-size: 24px; font-weight: 600; margin-left: -8px; } .change span { flex-basis: 100%; font-size: 17px; color: #86868b; } .light .change span { color: #6e6e73; }',
  '.black srf-replay[kind="srf-nav"] { filter: contrast(1.12); }',  // 이 영상만 바탕이 짙은 회색이라 네모로 뜬다: 검게 누른다
  '.kick { margin-bottom: 12px; font-size: clamp(22px, 2vw, 28px); font-weight: 600; color: #6fd6c2; } .air { display: block; width: 100%; height: min(82vh, 60vw); object-fit: cover; object-position: 50% 92%; -webkit-mask-image: linear-gradient(transparent, #000 20%); mask-image: linear-gradient(transparent, #000 20%); }',
  '@media (min-width: 821px) { .air { width: min(1360px, 100% - 80px, 128vh); height: auto; aspect-ratio: 2; margin: 0 auto; ' + sideFade('28%') + ' } }',
  '@media (max-width: 820px) { .black { padding: 72px 0; } .part { padding-top: 96px; } .part + .black { padding-top: 32px; } .air { height: 110vw; } }',
].join('\n');

export default (w: Window) => {
  const tagName = 'app-motion-page';
  if (w.customElements.get(tagName)) return tagName;

  @elementDefine(tagName, { window: w })
  class MotionPage extends basePage(w) {
    get meta() { return MOTION_META; }

    @eventClickDelegate('[data-jump]')
    onJump(@matchedElement el: HTMLElement) { this.shadowRoot?.getElementById(el.dataset.jump!)?.scrollIntoView({ behavior: 'smooth' }); }

    @onConnectedBodyShadow
    render() {
      return [
        '<style>', GlobalStyle, SceneStyle, STYLE, '</style>',
        '<header class="hero"><srf-replay kind="motion-planners" autoplay></srf-replay>',
        '<h1>' + t('Say where. It finds the way.', '어디로 갈지만. 길은 알아서.') + '</h1>',
        '<p>' + t('Arm or wheels: if something is in the way, it goes around.', '팔이든 바퀴든, 막히면 돌아갑니다.') + '</p>',
        '<div class="cta"><button class="btn primary" data-jump="arm">' + t('Arm · MoveIt', '팔 · MoveIt') + '</button><button class="btn primary" data-jump="drive">' + t('Driving · Navigation', '주행 · Navigation') + '</button><button class="btn primary" data-jump="walk">' + t('Walking', '걷기') + '</button><button class="btn primary" data-jump="swarm">' + t('Swarm', '드론 떼') + '</button></div></header>',

        '<section class="part" id="arm"><p>MoveIt</p><h2>' + t('Arm', '팔') + '</h2></section>',
        film('motion-arm', ['It turns what the camera sees into a 3D map, and plans inside it.', '카메라로 본 것을 3D 지도로 만들고, 그 안에서 길을 찾습니다.']),
        film('openarm', ['It shows the way first. The arm goes when you press Execute.', '갈 길을 먼저 보여 줍니다. Execute를 누르면 갑니다.']),
        film('openarm-phone', ['A phone in each hand, over Wi-Fi. The arms stop before they touch the body.', '양손에 한 대씩, Wi-Fi로. 몸에 닿기 전에 팔이 섭니다.']),
        film('motion-policies', ['A trained policy takes over while the arm keeps running.', '팔을 멈추지 않고, 배운 정책으로 바꿔 끼웁니다.'], change('6.8', '2.7', ['how far the fingertip ends from the target', '손끝이 목표에서 벗어난 거리'])),
        '<section class="light"><h2>' + t('It learns its own body by moving.', '움직여 보고, 제 몸을 알아냅니다.') + '</h2><p class="grey">' + t('Weight, friction, motor delay: all worked out from one recording.', '무게, 마찰, 모터의 늦음까지. 녹화 하나에서 찾아냅니다.') + '</p>' + change('1.12', '0.11', ['between the arm and its twin, best of three arms', '팔과 트윈의 손끝 차이. 세 팔 가운데 가장 잘 된 것']),
        '<div class="cta" style="margin-top: 44px"><a class="btn primary" href="' + repoUrl('srf-examples') + '/tree/main/examples/manipulator" target="_blank" rel="noopener">' + t('All the numbers', '잰 값 모두 보기') + '</a><a class="btn" href="/package/srf-manipulation" data-path="/package/srf-manipulation">srf-manipulation</a></div></section>',

        '<section class="part" id="drive"><p>Navigation</p><h2>' + t('Driving', '주행') + '</h2></section>',
        film('motion-drive', ['No map to start with. It builds one on the way.', '처음엔 지도도 없습니다. 가면서 그립니다.']),
        film('srf-nav', ['The door it chose just closed. It takes the other one.', '고른 문이 막히면, 다른 문으로 갑니다.']),
        film('snake-formation', ['Back from the charger, it joins at the end. One screen on a PC gives out the numbers and the places.', '충전을 마치면 맨 뒤에 붙습니다. 번호와 자리는 PC 화면 하나가 정합니다.'], '<div class="cta"><a class="btn" href="' + repoUrl('srf-examples') + '/tree/main/examples/multi-snake-formation-driving" target="_blank" rel="noopener">' + t('Run it yourself', '직접 돌려 보기') + '</a></div>'),
        film('motion-routes', ['On wheels: the shortest, the smoothest or the easiest to turn. Switch while it runs.', '바퀴로 갈 때. 짧게, 부드럽게, 돌기 쉽게. 도는 중에 바꿉니다.'], '', '2D'),
        '<section class="black" style="padding-top: 0"><p class="grey">' + t('The arm works the same way: pick a planner in the MoveIt panel and the next goal uses it.', '팔도 똑같습니다. MoveIt 패널에서 플래너를 고르면 다음 목표부터 그것을 씁니다.') + '</p><div class="cta"><a class="btn" href="' + repoUrl('srf-engine') + '/blob/main/docs/plugins.md" target="_blank" rel="noopener">' + t('Add your own algorithm', '내 알고리즘 넣기') + '</a></div></section>',
        film('motion-fly', ['In the air, height is part of the way.', '공중에서는, 높이도 길입니다.'], '', '3D'),
        '<img class="air" src="/assets/motion/costmap.jpg" loading="lazy" alt="A drone following an orange path between obstacles in a 3D cost map">',

        // 걷기: srf-examples examples/chameleon 의 README (2027-01-02). 시뮬레이터에서만 돌렸고 실물은 없다: 그 말을 빼지 않는다
        '<section class="part" id="walk"><p>Legs</p><h2>' + t('Walking', '걷기') + '</h2></section>',
        '<section class="black"><h2>' + t('Four arms. Now they are legs.', '팔 네 개가, 다리가 됩니다.') + '</h2><p class="grey">' + t('It walks up to a can, picks it up with a front leg, drops it in the basket on its back and carries it home. In the simulator so far: the real robot has not been built yet.', '캔까지 걸어가 앞다리로 집고, 등의 바구니에 싣고, 처음 자리로 돌아옵니다. 아직 시뮬레이터에서만입니다. 실물은 만들지 않았습니다.') + '</p>',
        '<dl><div><dt>' + t('Can brought home', '캔을 가져온 횟수') + '</dt><dd>' + t('3 of 3', '3번 중 3번') + '</dd></div>',
        '<div><dt>' + t('Walking, two feet at a time', '두 발씩 걷는 빠르기') + '</dt><dd>17 cm/s</dd></div>',
        '<div><dt>' + t('Width in a narrow place, from 57 cm', '좁은 곳에서의 너비, 57 cm에서') + '</dt><dd>42 cm</dd></div></dl></section>',
        '<section class="light"><h2>' + t('Steady or fast. You choose.', '안정하게, 아니면 빠르게.') + '</h2><p class="grey">' + t('One foot at a time, it always stands on three. Two at a time, it crosses them and goes faster. In a narrow place it pulls its legs in by itself. No training: rules and inverse kinematics.', '한 발씩 걸으면 늘 세 발로 섭니다. 두 발씩 엇갈려 걸으면 더 빠릅니다. 좁은 곳에서는 스스로 다리를 모읍니다. 학습이 아니라 규칙과 역기구학입니다.') + '</p>',
        '</section>',
        '<section class="black"><h2>' + t('It does not trip over its own legs.', '제 다리를 장애물로 보지 않습니다.') + '</h2><p class="grey">' + t('The legs keep crossing the lidar. It works out where they are and leaves those points out: red is used, yellow is its own body.', '걷는 내내 다리가 라이다를 가립니다. 다리가 어디 있는지 계산해서 그 점을 뺍니다. 빨강은 쓰는 점, 노랑은 제 몸입니다.') + '</p></section>',

        '<section class="part" id="swarm"><p>Swarm</p><h2>' + t('Swarm', '드론 떼') + '</h2></section>',
        film('swarm-show', ['Give it words, a photo or a drawing. It works out who flies where.', '글자든 사진이든 그림이든. 누가 어디로 갈지는 알아서 정합니다.']),
        film('swarm-command', ['Drag to select, drag to line up. Drop in a logo and it goes up.', '끌어서 고르고, 끌어서 줄 세우고, 로고를 넣으면 그대로 뜹니다.']),
        film('swarm-failover', ['Every drone holds the plan, so it keeps flying while it moves to the other leader.', '드론마다 계획을 갖고 있어, 다른 리더에게 옮겨 가는 동안에도 계속 납니다.'], big('10', ['s', '초'], ['how long they carry on with no leader at all. After that, they stop together', '리더 없이도 이어 가는 시간. 넘으면 다 같이 섭니다'])),
        '<section class="black" style="padding-top: 0"><div class="cta"><a class="btn primary" href="' + repoUrl('srf-examples') + '/tree/main/examples/swarm" target="_blank" rel="noopener">' + t('Run it yourself', '직접 돌려 보기') + '</a><a class="btn" href="/package/srf-drone-swarm" data-path="/package/srf-drone-swarm">srf-drone-swarm</a></div></section>',

        '<footer class="light"><h2>' + t('Try the arm yourself.', '팔을 직접 움직여 보세요.') + '</h2><p class="grey">' + t('Press “look around”, then send it somewhere.', '“둘러보기”를 누르고, 갈 곳을 보내면 됩니다.') + '</p>',
        '<div class="run">' + withCopy('<pre>' + hl(RUN) + '</pre>', 'terminal', 'cp-dark') + '</div>',
        '<div class="cta"><a class="btn primary" href="/demo" data-path="/demo">' + t('Drive one in the browser', '브라우저에서 몰아 보기') + '</a><a class="btn" href="/package/srf-nav" data-path="/package/srf-nav">srf-nav</a></div></footer>',
      ].join('');
    }
  }

  return tagName;
};
