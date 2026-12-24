import { Router } from '@dooboostore/core-web';
import { attribute, elementDefine, eventClickDelegate, innerHtml, matchedElement, onConnectedBefore, onConnectedBodyShadow, onInitialize } from '@dooboostore/simple-web-component';
import { GlobalStyle } from '@/styles/GlobalStyle';
import { SceneStyle } from '@/styles/SceneStyle';
import { TWIN_META, SITE_URL, repoUrl } from '@/data/repos';
import { t } from '@/utils/lang';
import { copyFrom, withCopy } from '@/utils/copy';

// 트윈 (srf-twin). 숫자는 srf-examples examples/physical-ai-ws 의 README "잰 값" (2026-12-23), 영상은 그 녹화 8 개를 다시 튼 자취로 그린 것 (assets/learn/twin.mp4).
// 이 파일은 템플릿 리터럴 없이 문자열 연결로 쓴다.
// main 에 합쳐지면 -b 와 링크의 브랜치를 뺀다
const RUN = 'git clone --recursive -b physical-ai-ws https://github.com/dooboostore-robotics/srf-examples.git\ncd srf-examples/examples/physical-ai-ws\n./run-twin.sh --demo approach';

export default (w: Window) => {
  const tagName = 'app-twin-page';
  if (w.customElements.get(tagName)) return tagName;

  @elementDefine(tagName, { window: w })
  class TwinPage extends w.HTMLElement {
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
      return { title: TWIN_META.title, description: TWIN_META.description, url: SITE_URL + TWIN_META.path };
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
        '<header class="hero"><srf-replay kind="twin"></srf-replay>',
        '<h1>' + t('A simulator that drives like your robot.', '내 로봇처럼 움직이는 시뮬레이터.') + '</h1>',
        '<p>' + t('It worked in simulation and failed on the robot? The simulator was guessing. Now it measures.', '시뮬에선 됐는데 실물은 안 됐죠. 시뮬레이터가 짐작했기 때문입니다. 이제는 재서 맞춥니다.') + '</p>',
        '<div class="cta"><a class="btn primary" href="' + repoUrl('srf-twin') + '" target="_blank" rel="noopener">' + t('Get srf-twin', 'srf-twin 받기') + '</a><span class="btn" data-path="/learn">' + t('See the learning', '학습 보기') + '</span></div>',
        '<small>' + t('Above: the same commands, replayed at 3.6× speed. So far a second simulator with hidden physics plays the real robot.<sup>1</sup>', '위 영상: 같은 명령을 다시 튼 자취, 3.6배속. 진짜 역할은 아직 물리값을 숨긴 두 번째 시뮬레이터가 맡고 있습니다.<sup>1</sup>') + '</small></header>',

        '<section class="light"><h2>' + t('Two moves. That is all it asks.', '두 번만 움직여 주세요.') + '</h2><p class="grey">' + t('Record one arm motion and one drive. It works out the friction and the habits of the motors, and says which values it could not tell.', '팔 한 번, 바퀴 한 번. 그 녹화에서 마찰과 모터의 버릇을 찾아내고, 가리지 못한 값은 모른다고 말합니다.') + '</p>',
        '<dl><div><dt>' + t('Off at the end of a curve, guessed<sup>2</sup>', '굽은 길 끝에서 어긋남, 짐작했을 때<sup>2</sup>') + '</dt><dd>81 mm</dd></div>',
        '<div><dt>' + t('The same curve, twin<sup>2</sup>', '같은 길, 트윈<sup>2</sup>') + '</dt><dd>8.9 mm</dd></div>',
        '<div><dt>' + t('Robots that got closer', '더 가까워진 로봇') + '</dt><dd>' + t('8 of 8', '8대 중 8대') + '</dd></div></dl></section>',

        '<footer class="black"><h2>' + t('Put them side by side.', '나란히 세워 보세요.') + '</h2><p class="grey">' + t('Drive the robot in the left window. The twin follows on the right and shows how far off it is.', '왼쪽 창의 로봇을 몰면 오른쪽 트윈이 따라 하고, 얼마나 다른지 숫자로 보여 줍니다.') + '</p>',
        '<div class="run">' + withCopy('<pre>' + RUN + '</pre>', 'terminal', 'cp-dark') + '</div>',
        '<div class="cta"><a class="btn primary" href="' + repoUrl('srf-examples') + '/tree/physical-ai-ws/examples/physical-ai-ws" target="_blank" rel="noopener">' + t('Set it up', '준비 방법 보기') + '</a><span class="btn" data-path="/package/srf-twin">srf-twin</span></div></footer>',

        '<div class="foot"><ol>',
        '<li>' + t('Not measured on a real robot yet. Eight simulated robots with hidden physical values play the real one, and only topics and recordings pass between the two. Turning a scanned room into a simulator world is still being worked on.', '진짜 로봇에서는 아직 재지 않았습니다. 물리값을 숨긴 시뮬레이션 로봇 8대가 진짜 역할을 하고, 둘 사이에는 토픽과 녹화만 오갑니다. 스캔한 방을 시뮬레이터 월드로 옮기는 기능은 아직 다듬는 중입니다.') + '</li>',
        '<li>' + t('Median of the 8 robots, on a drive that was not used for calibration, 23 December 2026. The worst twin was 26 mm off. Calibration takes 3 to 13 minutes. When the robot has effects the model does not know, calibration does not help on this curve (623 mm before, 669 mm after). The film was replayed on 24 December with newer code, so it differs a little (median 83 mm and 9.7 mm). The robot in the close-up is the seventh of the eight.', '맞추기에 쓰지 않은 길에서 잰 8대의 가운뎃값입니다. 2026년 12월 23일. 가장 많이 어긋난 트윈은 26mm였습니다. 맞추는 데 3~13분 걸립니다. 모델이 모르는 효과가 로봇에 있으면 이 길에서는 나아지지 않습니다(전 623mm, 후 669mm). 맨 위 영상은 12월 24일에 새 코드로 다시 튼 것이라 조금 다릅니다(가운뎃값 83mm, 9.7mm). 가까이 보이는 로봇은 8대 중 7번째입니다.') + '</li>',
        '</ol></div>',
      ].join('');
    }
  }

  return tagName;
};
