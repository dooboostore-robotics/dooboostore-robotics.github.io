import { attribute, elementDefine, eventClickDelegate, innerHtml, matchedElement, onConnectedBefore, onConnectedBodyShadow, onInitialize } from '@dooboostore/simple-web-component';
import { Router } from '@dooboostore/core-web';
import { GlobalStyle } from '@/styles/GlobalStyle';
import { ECOSYSTEM_META, REPO_GROUPS, SITE_URL, type Repo } from '@/data/repos';
import { t } from '@/utils/lang';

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
        :host { display: block; background: var(--bg); color: var(--text); font-family: 'Pretendard', sans-serif; }
        .wrap { max-width: 1200px; margin: 0 auto; padding: 80px 40px 100px; word-break: keep-all; }
        .kicker { font-size: 12px; font-weight: 800; letter-spacing: 2.5px; text-transform: uppercase; color: var(--accent-text); margin-bottom: 8px; }
        h1 { font-size: 56px; font-weight: 850; letter-spacing: -2.5px; color: var(--text-strong); margin: 0 0 18px; line-height: 1.05; }
        .lead { font-size: 18px; color: var(--text); line-height: 1.7; max-width: 760px; margin: 0 0 40px; }
        h2 { font-size: 13px; font-weight: 800; letter-spacing: 2.5px; text-transform: uppercase; color: var(--muted); margin: 44px 0 14px; }
        .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
        .repo { cursor: pointer; display: flex; flex-direction: column; gap: 12px; padding: 24px; border-radius: 24px; background: var(--surface); border: 1px solid var(--line);
          box-shadow: var(--shadow); text-decoration: none; color: inherit; transition: 0.2s; }
        .repo.public { border-color: var(--accent); }
        .repo.public:hover { transform: translateY(-3px); box-shadow: 0 2px 4px rgba(16, 40, 36, 0.05), 0 14px 32px rgba(16, 40, 36, 0.10); }
        .head { display: flex; align-items: center; gap: 10px; }
        .head > i { color: var(--accent-text); font-size: 16px; width: 36px; height: 36px; border-radius: 12px; background: var(--accent-soft); display: flex; align-items: center; justify-content: center; }
        .name { color: var(--text-strong); font-weight: 850; font-size: 17px; font-family: 'JetBrains Mono', monospace; letter-spacing: -0.5px; }
        .badge { margin-left: auto; font-size: 11px; font-weight: 800; letter-spacing: 1px; text-transform: uppercase; padding: 4px 10px; border-radius: 999px; background: var(--surface-2); color: var(--muted); }
        .badge.on { background: var(--accent-soft); color: var(--accent-text); }
        .repo p { margin: 0; font-size: 14.5px; color: var(--text); line-height: 1.6; }
        .repo.wide { grid-column: 1 / -1; display: grid; grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr); gap: 24px; align-items: center; }
        .repo.wide .txt { display: flex; flex-direction: column; gap: 12px; min-width: 0; }
        .repo .shot { width: 100%; height: auto; display: block; border-radius: 16px; border: 1px solid var(--line); }
        @media (max-width: 760px) { .repo.wide { grid-template-columns: 1fr; } }
        .repo code { background: var(--accent-soft); color: var(--accent-text); padding: 1px 5px; border-radius: 4px; font-size: 0.9em; }
        .go { margin-top: auto; color: var(--accent-text); font-weight: 800; font-size: 12px; display: flex; align-items: center; gap: 8px; text-transform: uppercase; letter-spacing: 1px; }
        @media (max-width: 1000px) { .grid { grid-template-columns: repeat(2, 1fr); } }
        @media (max-width: 768px) { .wrap { padding: 48px 20px 70px; } h1 { font-size: 36px; letter-spacing: -1.5px; } .grid { grid-template-columns: 1fr; } }
      </style>
      <div class="wrap">
        <div class="kicker">${t('Ecosystem', '생태계')}</div>
        <h1>${t('Everything around srf.', 'srf 를 둘러싼 모든 것.')}</h1>
        <p class="lead" lang="en">A small core, and separate repositories for everything you attach to it — TF, localization and SLAM, maps, a scheduler, a system agent, viewers, the simulator, navigation and arm planning, 3D reconstruction from point clouds, the ROS 2 bridge, hardware drivers, a studio for robot learning data and example robots. Each driver is one node to create; swap it for a simulator stand-in and the rest of the robot doesn't change.</p>
        <p class="lead" lang="ko">작은 코어, 그리고 거기에 붙이는 것마다 따로인 저장소 — TF·위치 추정·SLAM, 지도, 스케줄러, 시스템 에이전트, 뷰어, 시뮬레이터, 주행·팔, 포인트 클라우드 3D 재구성, ROS 2 브리지, 하드웨어 드라이버, 로봇 학습 데이터 스튜디오, 예제 로봇. 드라이버는 만들 노드 하나이고, 시뮬레이터 대역으로 바꿔 끼워도 로봇의 나머지는 그대로입니다.</p>
        ${REPO_GROUPS.map(g => `<h2>${t(g.en, g.ko)}</h2><div class="grid">${g.repos.map(card).join('')}</div>`).join('')}
      </div>
      `;
    }
  }
  return tagName;
};
