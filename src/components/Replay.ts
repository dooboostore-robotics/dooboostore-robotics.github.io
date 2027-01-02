import { attribute, elementDefine, eventClickDelegate, eventShadow, intersectionObserverShadow, matchedElement, onConnectedAfter, onConnectedBodyShadow, onDisconnectedBefore, queryAllShadow, queryShadow, requestAnimationFrameReturnValue } from '@dooboostore/simple-web-component';
import { FILMS } from '@/data/films';
import { GlobalStyle } from '@/styles/GlobalStyle';
import { edgeFade, sideFade } from '@/styles/SceneStyle';

// 학습 · 트윈 페이지의 영상과, 영상 시각에 맞춰 바뀌는 숫자. 움직임은 srf-examples 에서 돌린 자취 그대로이고 (2026-12-24), 로봇은 그 로봇의 메시다.
//   kind="rooms"  시험 배치 (같은 미로) 500 개, 배우기 전 · 11 분 · 66 분      kind="one"  그 가운데 한 방 (150 번)을 세 정책으로      kind="twin"  로봇 8 대의 굽은 길 (가까이 보이는 것은 7 번째)
//   kind="scan"  진짜 방을 카메라를 들고 걸은 기록 (뷰어 페이지, 2026-12-23): 0.4 초부터 9.4 초 동안 128.5 초를 보인다
//   kind="srf-…"  라이브러리 소개 영상 (data/films.ts): 숫자 없이 색 이름표만
// 아래 두 배열은 영상과 한 벌이다: 0.1 초마다 도착한 로봇 수 · [짐작, 트윈] 이 어긋난 mm. 영상을 다시 만들면 같이 바꾼다.
// 이 파일은 템플릿 리터럴 없이 문자열 연결로 쓴다.
const ARRIVED = [0,0,0,0,0,0,0,1,1,2,2,2,2,2,2,2,3,4,4,4,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,5,2,0,0,0,1,4,7,17,29,49,84,111,158,186,208,241,276,296,309,323,334,352,364,377,388,390,394,399,405,407,413,416,418,418,421,421,423,424,424,425,425,425,424,391,82,0,0,0,4,17,50,114,195,272,342,390,429,454,467,471,476,479,481,481,481,481,482,482,482,482,483,483,483,483,483,483,483,483,484,484,484,484,484,484,484,484,484,484,484,484,484,484,484,484,484,484,484];
const OFF = [[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0],[0,0.1],[0,0],[0,0],[0,0],[0,0],[1,0.9],[1,1.1],[1,1.2],[1,1.5],[2,1.5],[3,1.7],[5,1.9],[6,2],[7,2.1],[9,2.2],[11,2.3],[12,2.5],[15,2.8],[17,3],[20,3.2],[23,3.5],[27,3.6],[31,3.8],[34,3.9],[38,4],[41,4.2],[44,4.2],[47,4.4],[50,4.5],[54,4.7],[58,4.8],[62,5.1],[67,5.3],[73,5.5],[78,5.6],[84,5.6],[89,5.8],[94,5.9],[99,6.1],[105,6.4],[111,6.6],[117,6.8],[125,7],[132,7.2],[140,7.5],[148,7.6],[156,7.8],[163,7.7],[169,7.9],[175,7.9],[176,7.2],[176,7.2]];
const STARTS = [0, 4.4, 8.8], DONE = [10, 10, 5.2]; // rooms: 단계가 시작하는 초 · one: 방마다 끝나는 초

const tt = (en: string, ko: string) => '<span lang="en">' + en + '</span><span lang="ko">' + ko + '</span>';
const STAGES = [tt('Before', '배우기 전'), tt('11 minutes', '11분'), tt('66 minutes', '66분')];
const ENDS = [tt('ran out of time', '시간 초과'), tt('ran out of time', '시간 초과'), tt('arrived', '도착')];
const LABEL: Record<string, string> = { rooms: '500 simulated robots, each in its own copy of one maze with a different start, goal and boxes. Copies turn green when the robot arrives.', one: 'The same room driven by three stages of training', scan: 'A real room appearing as a 3D map while a person walks through it with a camera', twin: 'A robot, the guessed simulator drifting away from it, and the calibrated twin staying on it' };

export default (w: Window) => {
  const tagName = 'srf-replay';
  if (w.customElements.get(tagName)) return tagName;

  @elementDefine(tagName, { window: w })
  class Replay extends w.HTMLElement {
    @attribute('kind') private kind?: string;
    @attribute('autoplay') private first?: string; // 페이지 맨 위의 영상에만: 스크립트가 오기 전에, 미리 만든 HTML 만으로 돈다
    @queryShadow('video') private video?: HTMLVideoElement;
    @queryAllShadow('b') private numbers?: HTMLElement[];
    @queryAllShadow('button') private buttons?: HTMLButtonElement[];
    private loop = 0;
    private get still() { return !!w.matchMedia?.('(prefers-reduced-motion: reduce)').matches; }

    @onConnectedBodyShadow
    render() {
      const kind = this.kind ?? 'rooms', lib = FILMS[kind], src = (lib ? '/assets/lib/' : kind === 'scan' ? '/assets/viz/' : '/assets/learn/') + kind;
      return '<style>' + GlobalStyle + STYLE + '</style><div class="' + (lib ? 'lib' : kind) + '"><video muted loop playsinline preload="metadata" poster="' + src + (w.matchMedia?.('(max-width: 740px)').matches ? '-m' : '') + '.jpg"' + (this.still ? ' controls' : this.first != null ? ' autoplay' : '') + ' aria-label="' + (lib?.alt ?? LABEL[kind]) + '">' +
        '<source media="(max-width: 740px)" src="' + src + '-m.mp4" type="video/mp4"><source src="' + src + '.mp4" type="video/mp4"></video>' +
        (lib ? !lib.keys.length ? '' : '<div class="keys">' + lib.keys.map(([c, en, ko]) => '<em><i style="background:' + c + '"></i>' + tt(en, ko) + '</em>').join('') + '</div>' : kind === 'one' ? '<div class="names">' + STAGES.map((s, i) => '<p>' + s + '<b class="' + (i === 2 ? 'a' : '') + '">' + ENDS[i] + '</b></p>').join('') + '</div>'
          : kind === 'twin' ? '<div class="now"><em><i></i>' + tt('Real', '진짜') + '</em><em class="b"><i></i>' + tt('Guessed', '짐작') + '<b></b></em><em class="a"><i></i>' + tt('Twin', '트윈') + '<b></b></em></div>'
          : kind === 'scan' ? '<div class="now"><b></b><span>' + tt('seconds walked', '초 걸었습니다') + '</span></div>'
          : '<div class="now"><b></b><span>' + tt('of 500 arrived', '대 도착 · 500대 가운데') + '</span></div><div class="bar">' + STAGES.map(s => '<button>' + s + '</button>').join('') + '</div>') + '</div>';
    }

    @onConnectedAfter
    ready() {
      this.show(99); // 영상이 돌기 전에는 포스터 (끝 장면) 의 숫자
      const video = this.video;
      if (!video) return;
      video.muted = true; // HTML 로 넣은 muted 는 iOS 자동 재생에 안 통한다
      // 미리 구운 HTML 은 화면 크기와 설정을 모른다
      if (w.matchMedia?.('(max-width: 740px)').matches) video.poster = video.poster.replace(/(-m)?\.jpg$/, '-m.jpg');
      if (this.still) video.autoplay = false, video.controls = true, video.pause();
      else if (video.paused === false) this.onPlaying(); // (HTML 을 구울 때는 paused 가 없다) 스크립트보다 먼저 돌기 시작한 영상은 'playing' 이 이미 지나갔다
    }

    // 화면에 들어오면 돌고, 나가면 멈춘다
    @intersectionObserverShadow('video', { threshold: 0.15 })
    onSeen(_: HTMLElement[], [entry]: IntersectionObserverEntry[]) {
      const video = this.video;
      if (!entry.isIntersecting) video?.pause();
      else if (!this.still) video?.play().catch(e => { if (e.name === 'NotAllowedError') video.controls = true; }); // 받는 중에 지나가면 나는 AbortError 는 막힌 것이 아니다
    }

    // 화면 하나 앞에서 미리 받아 둔다
    @intersectionObserverShadow('video', { rootMargin: '100% 0px' })
    onNear(_: HTMLElement[], [entry]: IntersectionObserverEntry[]) {
      if (entry.isIntersecting && !this.still && this.video) this.video.preload = 'auto';
    }

    // 도는 동안 매 프레임 숫자를 맞춘다. 'playing' 은 반복 · 버퍼링 뒤에도 오므로 앞의 것은 끝낸다
    @eventShadow('video', 'playing')
    @requestAnimationFrameReturnValue
    onPlaying() {
      const mine = ++this.loop;
      return () => {
        if (mine !== this.loop || !this.video || this.video.paused) return null;
        this.show(this.video.currentTime);
        return true;
      };
    }

    @eventShadow('video', 'seeked')
    onSeeked() { this.show(this.video?.currentTime ?? 0); }

    @eventClickDelegate('button')
    onStage(@matchedElement el: HTMLButtonElement) {
      if (!this.video) return;
      this.video.currentTime = STARTS[this.buttons?.indexOf(el) ?? 0] + 0.02;
      this.video.play().catch(() => {});
    }

    @onDisconnectedBefore
    stop() { this.video?.pause(); }

    private show(t: number) {
      const kind = this.kind ?? 'rooms', bs = this.numbers ?? [];
      const at = <T>(a: T[]) => a[Math.min(a.length - 1, Math.floor(t * 10))];
      if (FILMS[kind]) return;
      if (kind === 'one') bs.forEach((b, i) => { b.style.opacity = t >= DONE[i] ? '1' : '0'; });
      else if (kind === 'twin') at(OFF).forEach((mm, i) => { bs[i].textContent = (i ? mm.toFixed(1) : mm) + ' mm'; });
      else if (kind === 'scan') bs[0].textContent = String(Math.floor(128.5 * Math.min(1, Math.max(0, (t - 0.4) / 9.4))));
      else { bs[0].textContent = String(at(ARRIVED)); this.buttons?.forEach((b, i) => b.setAttribute('aria-pressed', String(t >= STARTS[i] && !(t >= STARTS[i + 1])))); }
    }
  }

  return tagName;
};

const STYLE = [
  ':host { display: block; color: #f5f5f7; } div { position: relative; } video { display: block; width: 100%; object-fit: cover; }',
  '.rooms video, .twin video, .scan video { height: var(--film-height, min(64vh, 50vw)); -webkit-mask-image: linear-gradient(#000 72%, transparent); mask-image: linear-gradient(#000 72%, transparent); }',
  '.now { display: flex; justify-content: center; align-items: center; gap: 10px; margin-top: -84px; font-size: 19px; color: #d2d2d7; font-variant-numeric: tabular-nums; } .now b { font-weight: 600; } .rooms .now, .scan .now { align-items: baseline; } .rooms .now b, .scan .now b { min-width: 3ch; text-align: right; font-size: 56px; line-height: 1; letter-spacing: -.02em; color: #fff; }',
  '.twin .now { gap: 40px; } em { display: inline-flex; align-items: center; gap: 10px; font-style: normal; white-space: nowrap; } i { width: 18px; height: 5px; border-radius: 3px; background: #f5f5f7; } .twin b { min-width: 4.2ch; font-size: 40px; line-height: 1; letter-spacing: -.02em; } em.b b { color: #ff8f78; } em.b i { background: #ff8f78; } em.a b { color: #6fd6c2; } em.a i { background: #6fd6c2; }',
  '.bar { display: flex; justify-content: center; gap: 4px; width: fit-content; margin: 18px auto 0; padding: 4px; border-radius: 24px; background: #1d1d1f; } button { height: 40px; padding: 0 18px; border: 0; border-radius: 20px; background: none; color: #f5f5f7; font: 500 15px "Pretendard", sans-serif; cursor: pointer; white-space: nowrap; } button[aria-pressed="true"] { background: #6fd6c2; color: #04201b; } button:focus-visible { outline: 2px solid #6fd6c2; outline-offset: 2px; }',
  '.lib video { aspect-ratio: 2; border-radius: var(--film-radius, 16px); } :host([wide]) .lib video { aspect-ratio: auto; height: min(72vh, 50vw); border-radius: 0; -webkit-mask-image: linear-gradient(#000 80%, transparent); mask-image: linear-gradient(#000 80%, transparent); } .keys { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px 28px; margin-top: 18px; font-size: 15px; }',
  // PC: 창이 넓어져도 영상은 1120px 까지, 창이 낮으면 제목과 함께 한 화면에 들어오는 만큼만. 페이지가 준 폭 · 여백보다 이 규칙이 먼저다.
  // --film-fade: 양옆이 바탕으로 사라지는 폭. 검은 바탕의 장면에 쓴다 (0 이면 --film-radius 의 둥근 네모)
  '@media (min-width: 821px) { :host { width: min(var(--film-max, min(1120px, 115vh)), 100vw - 80px, 100%) !important; margin-left: auto !important; margin-right: auto !important; } .lib video, .one video { ' + sideFade('var(--film-fade, 0%)') + ' } }',
  // soft: 네 변을 모두 바탕에 녹인다. 검은 바탕에 장면을 이어 놓는 페이지 (예제) 에서 쓴다. 양옆 폭은 --film-fade
  ':host([soft]) video { border-radius: 0 !important; ' + edgeFade('var(--film-fade, 0%)', '26%', '36%').replace(/;/g, ' !important;') + ' }',
  // 맨 위의 영상은 광고판처럼 화면 끝까지 채우고, 아래만 제목으로 녹아든다
  '@media (min-width: 821px) { :host([autoplay]) { width: 100vw !important; margin-left: calc(50% - 50vw) !important; } :host([autoplay]) video { height: min(78vh, 50vw) !important; aspect-ratio: auto !important; border-radius: 0 !important; mask: linear-gradient(#000 62%, #000c 76%, #0004 90%, transparent) !important; } }',
  '.names { display: grid; grid-template-columns: repeat(3, 1fr); padding: 0 5.5%; text-align: center; } p { margin: 0; font-size: 21px; font-weight: 600; color: #f5f5f7; } p b { display: block; font-weight: 600; color: #a1a1a6; transition: opacity .3s; } p b.a { color: #6fd6c2; }',
  '@media (max-width: 740px) { .lib video { aspect-ratio: 5 / 6; } :host([wide]) .lib video { height: min(60vh, 120vw); } .keys { gap: 6px 18px; } .rooms video, .twin video, .scan video { height: var(--film-height, min(56vh, 112vw)); } .now { margin-top: -64px; font-size: 16px; } .rooms .now b, .scan .now b { font-size: 44px; } .twin .now { gap: 14px; font-size: 14px; } em { gap: 5px; } i { width: 10px; } .twin b { font-size: 22px; } .names { position: absolute; inset: 0; display: block; padding: 0; } p { position: absolute; left: 0; right: 0; font-size: 17px; } p b { display: inline; margin-left: 10px; } p:nth-child(1) { bottom: 97.5%; } p:nth-child(2) { bottom: 65.2%; } p:nth-child(3) { bottom: 29.6%; } .one { max-width: 400px; margin: 0 auto; } }',
].join('\n');
