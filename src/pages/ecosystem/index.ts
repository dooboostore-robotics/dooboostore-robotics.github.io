import { attribute, elementDefine, eventClickDelegate, innerHtml, matchedElement, onConnectedBefore, onConnectedBodyShadow, onInitialize } from '@dooboostore/simple-web-component';
import { Router } from '@dooboostore/core-web';
import { GlobalStyle } from '@/styles/GlobalStyle';
import { ECOSYSTEM_META, REPO_GROUPS, SITE_URL, type Repo } from '@/data/repos';
import { t } from '@/utils/lang';
import { LIBS, WORRIES_STYLE, worriesHtml } from '@/data/worries';

// 카드마다 사이트 안 패키지 페이지(/package/<id>, README)로 간다. 공개 전 저장소는 "곧 공개"
const card = (r: Repo) => `
  <div class="repo${r.public ? ' public' : ''}${r.shot ? ' wide' : ''}" data-path="/package/${r.id}">${r.shot ? `<img class="shot" src="${r.shot}" alt="${r.id} screenshot" loading="lazy"><div class="txt">` : ''}
    <div class="head"><i class="fa-solid ${r.icon}"></i><span class="name">${r.id}</span>
      ${r.public ? `<span class="badge on">${t('Public', '공개')}</span>` : `<span class="badge">${t('Coming soon', '곧 공개')}</span>`}</div>
    <p>${t(r.en, r.ko)}</p>
    <div class="go"><i class="fa-solid fa-book-open"></i> ${t('Read the docs', '문서 보기')} <i class="fa-solid fa-arrow-right"></i></div>
  ${r.shot ? '</div>' : ''}</div>`;

export default (w: Window) => {
  const tagName = 'app-ecosystem-page';
  if (w.customElements.get(tagName)) return tagName;

  @elementDefine(tagName, { window: w })
  class EcosystemPage extends w.HTMLElement {
    private router?: Router;

    @onInitialize
    onInit(router: Router) {
      this.router = router;
    }

    @eventClickDelegate('[data-path]')
    onNavigate(@matchedElement el: HTMLElement) {
      const path = el.dataset.path;
      if (path) {
        this.router?.go(path);
      }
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
      return { title: ECOSYSTEM_META.title, description: ECOSYSTEM_META.description, url: SITE_URL + ECOSYSTEM_META.path };
    }

    @onConnectedBodyShadow
    render() {
      return `
      <style>
        ${GlobalStyle}
        ${WORRIES_STYLE}
        :host { display: block; background: var(--bg); color: var(--text); font-family: 'Pretendard', sans-serif; }
        .wrap { max-width: 1200px; margin: 0 auto; padding: 80px 40px 100px; word-break: keep-all; }
        .kicker { font-size: 14px; font-weight: 600; color: var(--accent-text); margin-bottom: 8px; }
        h1 { font-size: clamp(34px, 4.45vw, 64px); font-weight: 600; letter-spacing: -0.03em; color: var(--text-strong); margin: 0 0 18px; line-height: 1.05; }
        .lead { font-size: 18px; color: var(--text); line-height: 1.7; max-width: 760px; margin: 0 0 40px; }
        .group { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 3fr); gap: 40px; padding: 56px 0 0; }
        h2 { font-size: 26px; font-weight: 700; letter-spacing: -0.02em; line-height: 1.25; color: var(--text-strong); margin: 0; padding-top: 22px; }
        .repo { cursor: pointer; display: grid; grid-template-columns: minmax(0, 250px) minmax(0, 1fr); gap: 8px 28px; padding: 24px 0; border-top: 1px solid var(--line); text-decoration: none; color: inherit; }
        .repo.public:hover .name { color: var(--accent-text); }
        .repo:focus-visible { outline: 2px solid var(--accent-text); outline-offset: 2px; }
        .head { display: flex; align-items: flex-start; gap: 10px; }
        .head > i { color: var(--muted); font-size: 15px; width: 20px; height: 24px; display: flex; align-items: center; justify-content: center; }
        .name { color: var(--text-strong); font-weight: 500; font-size: 16px; font-family: 'JetBrains Mono', monospace; }
        .badge { margin-left: auto; font-size: 12px; font-weight: 400; color: var(--muted); font-family: 'JetBrains Mono', monospace; }
        .badge.on { display: none; }
        .repo p { margin: 0; font-size: 15px; color: var(--muted); line-height: 1.65; }
        .repo.wide { grid-template-columns: 1fr; gap: 20px; }
        .repo.wide .txt { display: grid; grid-template-columns: minmax(0, 250px) minmax(0, 1fr); gap: 8px 28px; }
        .repo .shot { width: 100%; max-height: 460px; object-fit: cover; display: block; border-radius: 16px; }
        .repo code { background: var(--accent-soft); color: var(--accent-text); padding: 1px 5px; border-radius: 4px; font-size: 0.9em; }
        .go { display: none; }
        @media (max-width: 768px) { .wrap { padding: 48px 20px 70px; } h1 { font-size: 36px; letter-spacing: -0.02em; } .group { grid-template-columns: 1fr; gap: 12px; } h2 { padding: 0 0 8px; } .repo, .repo.wide .txt { grid-template-columns: 1fr; } }
      </style>
      <div class="wrap">
        <div class="kicker">${t('Ecosystem', '생태계')}</div>
        <h1>${t('Everything around srf.', 'srf 를 둘러싼 모든 것.')}</h1>
        <p class="lead" lang="en">A small core, and separate repositories for everything you attach to it — TF, localization and SLAM, maps, a scheduler, a system agent, viewers, the simulator, navigation and arm planning, 3D reconstruction from point clouds, the ROS 2 bridge, hardware drivers, a studio for robot learning data and example robots. Each driver is one node to create; swap it for a simulator stand-in and the rest of the robot doesn't change.</p>
        <p class="lead" lang="ko">작은 코어, 그리고 거기에 붙이는 것마다 따로인 저장소 — TF·위치 추정·SLAM, 지도, 스케줄러, 시스템 에이전트, 뷰어, 시뮬레이터, 주행·팔, 포인트 클라우드 3D 재구성, ROS 2 브리지, 하드웨어 드라이버, 로봇 학습 데이터 스튜디오, 예제 로봇. 드라이버는 만들 노드 하나이고, 시뮬레이터 대역으로 바꿔 끼워도 로봇의 나머지는 그대로입니다.</p>
        ${worriesHtml(LIBS)}
        ${REPO_GROUPS.map(g => `<section class="group"><h2>${t(g.en, g.ko)}</h2><div>${g.repos.map(card).join('')}</div></section>`).join('')}
      </div>
      `;
    }
  }
  return tagName;
};
