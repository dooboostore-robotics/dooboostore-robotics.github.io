import { elementDefine, eventClickDelegate, onConnectedBodyShadow, swcAppRouteGo } from '@dooboostore/simple-web-component';
import { GlobalStyle } from '@/styles/GlobalStyle';
import { SceneStyle } from '@/styles/SceneStyle';
import { t } from '@/utils/lang';
import { linkPath } from '@/utils/link';

// 페이지 맨 아래에서 다음 메뉴로 잇는 한 줄과 버튼. 버튼은 "다음" 대신 거기서 할 일을 비유로 말한다.
// 차례는 AppHeader 의 메뉴와 같게 둔다: [지금 페이지, 다음 페이지, 잇는 말, 버튼]
const STEPS: Array<[string, string, [string, string], [string, string]]> = [
  ['/start', '/demo', ['Installing can wait. Drive one first.', '설치는 천천히. 먼저 몰아 보세요.'], ['Take the driver’s seat', '운전석에 앉아 보기']],
  ['/demo', '/examples', ['You drove one. Here are more, code and all.', '하나 몰아 봤으니, 이번엔 코드까지 통째로.'], ['Open the workshop door', '공방 문 열어 보기']],
  ['/examples', '/simulator', ['Most of them run without a robot.', '로봇이 없어도 대부분 돌아갑니다.'], ['Out to the practice field', '연습장으로 나가 보기']],
  ['/simulator', '/viz', ['The same room, as the robot sees it.', '같은 방이 로봇에게는 다르게 보입니다.'], ['See through its eyes', '로봇의 눈으로 보기']],
  ['/viz', '/motion', ['It sees the room. Now it has to move.', '방이 보이면, 이제 움직일 차례입니다.'], ['Send it somewhere', '심부름 보내 보기']],
  ['/motion', '/data-studio', ['It sees the can, but has no word for it.', '보이기는 하는데, 그게 캔인지는 모릅니다.'], ['Teach it its first word', '첫 단어 가르치기']],
  ['/data-studio', '/learn', ['Knowing the can is half of it. Now it has to get there.', '알아봤으면, 이제 거기까지 가야 합니다.'], ['Visit the training camp', '훈련소 들여다보기']],
  ['/learn', '/twin', ['Practice only helps if the simulator is like the real robot.', '연습한 곳이 진짜와 닮아야 통합니다.'], ['Meet the twin in the mirror', '거울 속 쌍둥이 만나기']],
  ['/twin', '/srf-engine', ['One engine runs all of this.', '이 모든 것을 엔진 하나가 돌립니다.'], ['Open the hood', '보닛 열어 보기']],
  ['/srf-engine', '/tools', ['No need to open it up every time.', '매번 뜯어볼 필요는 없습니다.'], ['Listen with a stethoscope', '청진기 대 보기']],
  ['/tools', '/ecosystem', ['Now for your own robot.', '이제 내 로봇을 만들 차례입니다.'], ['Browse the parts shop', '부품 가게 둘러보기']],
  ['/ecosystem', '/start', ['Got your parts?', '부품을 다 골랐다면.'], ['Turn the key', '시동 걸기']],
];
const STYLE = 'section { padding: 88px 20px 104px; border-top: 1px solid #2c2c2e; } p { margin: 0 0 20px; color: #a1a1a6; } .btn { font-family: inherit; height: 52px; padding: 0 28px; gap: 12px; border-radius: 26px; font-size: 19px; font-weight: 600; } .btn i { font-size: 15px; transition: transform .2s; } .btn:hover i { transform: translateX(4px); } a:focus-visible { outline: 3px solid #f5f5f7; outline-offset: 3px; } @media (max-width: 820px) { section { padding: 64px 20px 72px; } }';

export default (w: Window) => {
  const tagName = 'srf-next';
  if (w.customElements.get(tagName)) return tagName;

  @elementDefine(tagName, { window: w })
  class NextStep extends w.HTMLElement {
    @eventClickDelegate('[data-path]')
    @swcAppRouteGo
    onNavigate(e: MouseEvent) { return linkPath(e); }

    @onConnectedBodyShadow
    render() {
      const step = STEPS.find(([at]) => at === this.getAttribute('at'));
      if (!step) return '';
      const [, to, line, label] = step;
      return '<style>' + GlobalStyle + SceneStyle + STYLE + '</style><section><p>' + t(line[0], line[1]) + '</p>' +
        '<a class="btn primary" href="' + to + '" data-path="' + to + '">' + t(label[0], label[1]) + '<i class="fa-solid fa-arrow-right"></i></a></section>';
    }
  }

  return tagName;
};
