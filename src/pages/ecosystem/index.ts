import { attribute, elementDefine, innerHtml, onConnectedBefore, onConnectedBodyShadow } from '@dooboostore/simple-web-component';
import { GlobalStyle } from '@/styles/GlobalStyle';
import { ECOSYSTEM_META, REPO_GROUPS, SITE_URL, repoUrl, type Repo } from '@/data/repos';
import { t } from '@/utils/lang';

// 공개된 저장소만 링크, 나머지는 이름 + "곧 공개"
const card = (r: Repo) => {
  const body = `
    <div class="head"><i class="fa-solid ${r.icon}"></i><span class="name">${r.id}</span>
      ${r.public ? `<span class="badge on">${t('Public', '공개')}</span>` : `<span class="badge">${t('Coming soon', '곧 공개')}</span>`}</div>
    <p>${t(r.en, r.ko)}</p>
    ${r.public ? `<div class="go"><i class="fa-brands fa-github"></i> ${t('Open on GitHub', 'GitHub 에서 열기')} <i class="fa-solid fa-arrow-right"></i></div>` : ''}`;
  return r.public
    ? `<a class="repo public" href="${repoUrl(r.id)}" target="_blank" rel="noopener">${body}</a>`
    : `<div class="repo">${body}</div>`;
};

export default (w: Window) => {
  const tagName = 'app-ecosystem-page';
  if (w.customElements.get(tagName)) return tagName;

  @elementDefine(tagName, { window: w })
  class EcosystemPage extends w.HTMLElement {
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
        :host { display: block; background: #080808; color: #A0A0A0; font-family: 'Pretendard', sans-serif; }
        .wrap { max-width: 1200px; margin: 0 auto; padding: 80px 40px 100px; word-break: keep-all; }
        .kicker { font-size: 12px; font-weight: 800; letter-spacing: 2.5px; text-transform: uppercase; color: #22D3EE; margin-bottom: 8px; }
        h1 { font-size: 56px; font-weight: 850; letter-spacing: -2.5px; color: #FFF; margin: 0 0 18px; line-height: 1.05; }
        .lead { font-size: 18px; color: #888; line-height: 1.7; max-width: 760px; margin: 0 0 40px; }
        h2 { font-size: 13px; font-weight: 800; letter-spacing: 2.5px; text-transform: uppercase; color: #777; margin: 44px 0 14px; }
        .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; }
        .repo { display: flex; flex-direction: column; gap: 12px; padding: 24px; border-radius: 20px; background: #0E0E0E; border: 1px solid #1A1A1A; text-decoration: none; color: inherit; transition: 0.2s; }
        .repo.public { border-color: rgba(34, 211, 238, 0.35); }
        .repo.public:hover { border-color: #22D3EE; transform: translateY(-3px); }
        .head { display: flex; align-items: center; gap: 10px; }
        .head > i { color: #22D3EE; font-size: 18px; width: 22px; }
        .name { color: #FFF; font-weight: 850; font-size: 18px; font-family: 'JetBrains Mono', monospace; letter-spacing: -0.5px; }
        .badge { margin-left: auto; font-size: 11px; font-weight: 800; letter-spacing: 1px; text-transform: uppercase; padding: 4px 10px; border-radius: 999px; background: #1A1A1A; color: #777; }
        .badge.on { background: rgba(34, 211, 238, 0.15); color: #67E8F9; }
        .repo p { margin: 0; font-size: 14.5px; color: #888; line-height: 1.6; }
        .repo code { background: rgba(34, 211, 238, 0.1); color: #67E8F9; padding: 1px 5px; border-radius: 4px; font-size: 0.9em; }
        .go { margin-top: auto; color: #22D3EE; font-weight: 800; font-size: 12px; display: flex; align-items: center; gap: 8px; text-transform: uppercase; letter-spacing: 1px; }
        @media (max-width: 1000px) { .grid { grid-template-columns: repeat(2, 1fr); } }
        @media (max-width: 768px) { .wrap { padding: 48px 20px 70px; } h1 { font-size: 36px; letter-spacing: -1.5px; } .grid { grid-template-columns: 1fr; } }
      </style>
      <div class="wrap">
        <div class="kicker">${t('Ecosystem', '생태계')}</div>
        <h1>${t('Everything around srf.', 'srf 를 둘러싼 모든 것.')}</h1>
        <p class="lead" lang="en">A small core, and separate repositories for everything you attach to it — viewers, the simulator, the ROS 2 bridge, hardware drivers and example robots. Each driver is one node to create; swap it for a simulator stand-in and the rest of the robot doesn't change.</p>
        <p class="lead" lang="ko">작은 코어, 그리고 거기에 붙이는 것마다 따로인 저장소 — 뷰어, 시뮬레이터, ROS 2 브리지, 하드웨어 드라이버, 예제 로봇. 드라이버는 만들 노드 하나이고, 시뮬레이터 대역으로 바꿔 끼워도 로봇의 나머지는 그대로입니다.</p>
        ${REPO_GROUPS.map(g => `<h2>${t(g.en, g.ko)}</h2><div class="grid">${g.repos.map(card).join('')}</div>`).join('')}
      </div>
      `;
    }
  }
  return tagName;
};
