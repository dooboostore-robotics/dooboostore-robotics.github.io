import { Router } from '@dooboostore/core-web';
import { attribute, elementDefine, eventClickDelegate, innerHtml, matchedElement, onConnectedBefore, onConnectedBodyShadow, onInitialize } from '@dooboostore/simple-web-component';
import { GlobalStyle } from '@/styles/GlobalStyle';
import { SceneStyle } from '@/styles/SceneStyle';
import { LEARN_META, SITE_URL, repoUrl } from '@/data/repos';
import { t } from '@/utils/lang';
import { copyFrom, withCopy } from '@/utils/copy';

// 학습 (srf-gym). 숫자는 srf-examples tests/rl_recycling/ml/rl_nav 의 run 20261224-055335 와 그 정책 셋을 시험 장면 500 개에서 다시 돌린 것 (2026-12-24).
// 17 일 = 610 번 × 1,024 대 × 24 걸음 × 0.1 초. 다시 배우면 assets/learn 의 영상 · components/Replay.ts 의 숫자 · 여기를 같이 바꾼다.
// 이 파일은 템플릿 리터럴 없이 문자열 연결로 쓴다.
const RUN = 'git clone --recursive -b physical-ai-ws https://github.com/dooboostore-robotics/srf-examples.git\ncd srf-examples/tests/rl_recycling/ml\n./run-training.sh rl_nav\n./run-evaluate.sh rl_nav <model.pt>\n./run-make-onnx.sh <model.pt> <folder>';
const ML = // main 에 합쳐지면 브랜치를 바꾼다
  '/tree/physical-ai-ws/tests/rl_recycling/ml';

export default (w: Window) => {
  const tagName = 'app-learn-page';
  if (w.customElements.get(tagName)) return tagName;

  @elementDefine(tagName, { window: w })
  class LearnPage extends w.HTMLElement {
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
      return { title: LEARN_META.title, description: LEARN_META.description, url: SITE_URL + LEARN_META.path };
    }

    @eventClickDelegate('[data-path]')
    onNavigate(@matchedElement el: HTMLElement) {
      if (el.dataset.path) this.router?.go(el.dataset.path);
    }

    @eventClickDelegate('[data-cp]')
    onCopy(@matchedElement el: HTMLElement) { copyFrom(w, el); }

    @onConnectedBodyShadow
    render() {
      return [
        '<style>', GlobalStyle, SceneStyle, '</style>',
        '<header class="hero"><srf-replay kind="rooms"></srf-replay>',
        '<h1>' + t('17 days of practice in 66 minutes.<sup>1</sup>', '17일치 연습을 66분 만에.<sup>1</sup>') + '</h1>',
        '<p>' + t('Tuning by hand all night? Let the robot practise instead.', '손으로 튜닝하느라 밤새우셨죠. 이제 로봇이 직접 연습합니다.') + '</p>',
        '<div class="cta"><a class="btn primary" href="' + repoUrl('srf-gym') + '" target="_blank" rel="noopener">' + t('Get srf-gym', 'srf-gym 받기') + '</a><span class="btn" data-path="/twin">' + t('See the twin', '트윈 보기') + '</span></div>',
        '<small>' + t('Above: recorded in the simulator, then rendered. 4 to 8× speed. One maze, 500 layouts of start, goal and boxes it never trained on.', '위 영상: 시뮬레이터에서 돌린 움직임을 그대로 그렸습니다. 4~8배속. 미로는 하나이고, 출발·목표·상자 자리가 다른, 배울 때 보지 못한 배치 500개.') + '</small></header>',

        '<section class="light"><h2>' + t('One laptop is enough.', '노트북 한 대면 됩니다.') + '</h2><p class="grey">' + t('Getting lost, bumping and trying again all happen on your own GPU. Nothing real gets broken.', '헤매고, 부딪히고, 다시 해 보는 일은 전부 노트북 안에서. 진짜 로봇은 부서지지 않습니다.') + '</p>',
        '<dl><div><dt>' + t('Robots practising at once', '한꺼번에 연습하는 로봇') + '</dt><dd>' + t('1,024', '1,024대') + '</dd></div>',
        '<div><dt>' + t('Steps practised', '연습한 걸음') + '</dt><dd>' + t('15 M', '1,500만') + '</dd></div>',
        '<div><dt>' + t('Arrived in new layouts<sup>2</sup>', '처음 보는 배치에서 도착<sup>2</sup>') + '</dt><dd>97%</dd></div></dl></section>',

        '<section class="black"><h2>' + t('Same room. Different robot.', '같은 방, 다른 로봇.') + '</h2><p class="grey">' + t('Boxes block the way. One hour later it goes around them.<sup>3</sup>', '상자가 길을 막고 있습니다. 한 시간 뒤엔 돌아서 갑니다.<sup>3</sup>') + '</p>',
        '<srf-replay kind="one"></srf-replay></section>',

        '<footer class="light"><h2>' + t('Train. Score. Take it out.', '가르치고, 채점하고, 꺼내세요.') + '</h2><p class="grey">' + t('What it learned comes out as one ONNX file that the C++ robot reads.', '배운 것은 ONNX 파일 하나로 나오고, C++ 로봇이 그대로 읽습니다.') + '</p>',
        '<div class="run">' + withCopy('<pre>' + RUN.replace(/</g, '&lt;').replace(/>/g, '&gt;') + '</pre>', 'terminal', 'cp-dark') + '</div>',
        '<div class="cta"><a class="btn primary" href="' + repoUrl('srf-examples') + ML + '" target="_blank" rel="noopener">' + t('Set it up', '준비 방법 보기') + '</a><span class="btn" data-path="/package/srf-gym">srf-gym</span></div></footer>',

        '<div class="foot"><ol>',
        '<li>' + t('1,024 simulated robots took 15 million steps of 0.1 s in all: 17 days of driving. Training took 66 minutes on a laptop with an RTX 5060 (8 GB), 24 December 2026.', '시뮬레이션 로봇 1,024대가 0.1초짜리 걸음을 모두 1,500만 번 걸었습니다. 이어 붙이면 17일입니다. RTX 5060(8GB) 노트북에서 학습에 66분 걸렸습니다. 2026년 12월 24일.') + '</li>',
        '<li>' + t('Of 500 test layouts of the same maze: 5 arrivals before training, 425 after 11 minutes, 484 after 66 minutes (11 bumped, 5 ran out of time). In a separate test of 1,500 runs, a simple path follower that ignores the boxes reached 86%. Measured in the simulator only, not on a real robot yet.', '같은 미로의 시험 배치 500개 가운데 도착은 배우기 전 5, 11분 뒤 425, 66분 뒤 484입니다(부딪힘 11, 시간 초과 5). 따로 잰 1,500판에서 상자를 모르고 길만 따라가는 방식은 86%였습니다. 시뮬레이터에서만 쟀고, 진짜 로봇에서는 아직 재지 않았습니다.') + '</li>',
        '<li>' + t('A layout picked to show the difference: one of the 500, 3× speed. Picking up objects is the next task and has not been trained yet.', '차이가 잘 보이는 배치 하나를 골랐습니다. 500개 가운데 하나이고 3배속입니다. 물건 집기는 다음 과제이고 아직 가르치지 않았습니다.') + '</li>',
        '</ol></div>',
      ].join('');
    }
  }

  return tagName;
};
