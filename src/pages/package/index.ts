import { attribute, elementDefine, eventClickDelegate, innerHtml, innerHtmlLight, onConnectedAfter, onConnectedBefore, onConnectedBodyShadow } from '@dooboostore/simple-web-component';
import { Inject } from '@dooboostore/simple-boot';
import { Router } from '@dooboostore/core-web';
import { createMarked, runMermaid } from '@/utils/markdown';
import { addCopyButtons } from '@/utils/copy';
import { RepositoryService } from '@/services/RepositoryService';
import { FILMS } from '@/data/films';
import { findRepo, repoBase, repoMeta, repoUrl, SITE_URL } from '@/data/repos';
import { GlobalStyle } from '@/styles/GlobalStyle';
import { t } from '@/utils/lang';

const NO_CHANGELOG = ['srf-cartographer', 'srf-gym', 'srf-map', 'srf-examples', 'srf-point-cloud-reconstruction', 'srf-scheduler', 'srf-tf']; // main 에 CHANGELOG.md 가 없는 저장소 (2026-12-25)

// 패키지(저장소) 상세: 한 줄 설명 + 저장소 링크 + 그 저장소 README (dooboostore-develop.github.io 의 package 페이지와 같은 구조)
export default (w: Window) => {
  const tagName = 'app-package-detail-page';
  if (w.customElements.get(tagName)) return tagName;

  @elementDefine(tagName, { window: w })
  class PackageDetailPage extends w.HTMLElement {
    @attribute('package-id')
    private packageId?: string;
    private router: Router;
    private repoService: RepositoryService;

    @onConnectedAfter
    onconstructor(router: Router, @Inject(RepositoryService.SYMBOL) repoService: RepositoryService) {
      this.router = router;
      this.repoService = repoService;
      this.loadPackage(this.packageId ?? '');
    }


    // SSG 때 서버에서 실행돼 패키지별 HTML의 <head>에 박힌다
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
      const meta = repoMeta(this.packageId ?? '');
      return { title: meta.title, description: meta.description, url: SITE_URL + meta.path };
    }

    private loadPackage(id: string) {
      this.renderHeader();
      this.renderSummary(id);
      this.renderExternalLinks(id);
      this.fetchReadme(id);
    }

    @innerHtml('.header-actions', { root: 'shadow' })
    renderHeader() {
      return `<div class="back-btn" id="go-back"><i class="fa-solid fa-arrow-left"></i> ${t('Back to Ecosystem', '생태계로 돌아가기')}</div>`;
    }

    @innerHtml('.summary', { root: 'shadow' })
    renderSummary(id: string) {
      const repo = findRepo(id);
      if (!repo) return '';
      const film = FILMS[id];
      return `
        <div class="pkg-name"><i class="fa-solid ${repo.icon}"></i> ${repo.id}</div>${film ? `
        <div class="film"><h2>${t(film.title[0], film.title[1])}</h2><srf-replay kind="${id}"></srf-replay><small>${t(film.note[0], film.note[1])}</small></div>` : ''}
        <div class="pkg-tagline">${t(repo.en, repo.ko)}</div>`;
    }

    @innerHtml('.external-links', { root: 'shadow' })
    renderExternalLinks(id: string) {
      const repo = findRepo(id);
      if (!repo?.public) return `<span class="soon"><i class="fa-solid fa-lock"></i> ${t('Coming soon — this repository is not public yet.', '곧 공개 — 아직 공개되지 않은 저장소입니다.')}</span>`;
      return `
        <a href="${repoUrl(id)}" target="_blank" rel="noopener" class="link-btn primary"><i class="fa-brands fa-github"></i> ${t('View Repository', '저장소 보기')}</a>
        <a href="${repoUrl(id)}/issues" target="_blank" rel="noopener" class="link-btn"><i class="fa-solid fa-circle-dot"></i> ${t('Issues', '이슈')}</a>
        ${NO_CHANGELOG.includes(id) ? '' : `<a href="${repoUrl(id)}/blob/main/CHANGELOG.md" target="_blank" rel="noopener" class="link-btn"><i class="fa-solid fa-clock-rotate-left"></i> ${t('Changelog', '변경 기록')}</a>`}`;
    }

    @innerHtmlLight({
      fallback: () => `<div class="loading-container"><i class="fa-solid fa-circle-notch fa-spin"></i> <span lang="en">Fetching latest documentation...</span><span lang="ko">최신 문서를 가져오는 중...</span></div>`
    })
    async fetchReadme(id: string) {
      const repo = findRepo(id);
      if (!repo) return `<div class="error-container"><i class="fa-solid fa-circle-exclamation"></i> <span lang="en">Unknown package: ${id}</span><span lang="ko">없는 패키지: ${id}</span></div>`;
      if (!repo.public) return '';
      try {
        const [en, ko] = await Promise.all([this.repoService.getReadme(id), this.repoService.getReadmeKo(id)]);
        // README 맨 위의 언어 전환 줄은 사이트 언어 버튼이 대신한다
        const strip = (s: string) => s.replace(/^\s*(English|\[English\]\(README\.md\))\s*·\s*(\[한국어\]\(README_KO\.md\)|한국어)\s*\n+/, '');
        const marked = createMarked(repoBase(id));
        // 이 값이 DOM 에 들어간 다음 차례에 mermaid 를 그린다 (SSR no-op). 프레임워크는 자기 렌더를 컴포넌트의 @mutationObserver 에 알리지 않아
        // README 삽입을 관찰자로 잡을 수 없다 — 브라우저에서 확인 (2026-12-14). 클라이언트는 페이지 요소를 새로 만들어 README 를 다시 받는다
        setTimeout(() => { void runMermaid(this); addCopyButtons(w, this); });
        // 한국어 README 가 없으면 한국어 화면에도 영어 README
        return `<div class="readme-content" lang="en">${marked.parse(strip(en))}</div><div class="readme-content" lang="ko">${marked.parse(strip(ko ?? en))}</div>`;
      } catch (e) {
        return `<div class="error-container"><i class="fa-solid fa-circle-exclamation"></i> <span lang="en">Failed to load documentation for ${id}</span><span lang="ko">${id} 문서를 불러오지 못했습니다</span></div>`;
      }
    }

    @eventClickDelegate('#go-back')
    onBack() {
      this.router.go('/ecosystem');
    }

    @onConnectedBodyShadow
    render() {
      return `
      <style>
        ${GlobalStyle}
        :host { display: block; background: var(--bg); min-height: 100vh; color: var(--text); font-family: 'Pretendard', sans-serif; }
        .container { max-width: 1000px; margin: 0 auto; padding: 60px 40px; word-break: keep-all; }
        .header-actions { display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; min-height: 40px; }
        .back-btn { display: inline-flex; align-items: center; color: var(--muted); font-weight: 700; cursor: pointer; transition: color .15s, border-color .15s, background-color .15s; gap: 8px; }
        .back-btn:hover { color: var(--accent-text); transform: translateX(-6px); }
        .summary { margin-bottom: 28px; }
        .pkg-name { font-size: 32px; font-weight: 700; letter-spacing: -0.02em; color: var(--text-strong); margin-bottom: 14px; font-family: 'JetBrains Mono', monospace; display: flex; align-items: center; gap: 12px; overflow-wrap: anywhere; }
        .pkg-name i { color: var(--accent-text); font-size: 0.8em; }
        .summary:has(.film) .pkg-name { justify-content: center; font-size: 22px; }
        .film { margin: 8px 0 40px; text-align: center; } .film h2 { margin: 0 0 28px; font-size: clamp(34px, 5.4vw, 60px); font-weight: 700; line-height: 1.12; letter-spacing: -0.03em; color: var(--text-strong); text-wrap: balance; } .film small { display: block; max-width: 640px; margin: 18px auto 0; font-size: 12px; line-height: 1.6; color: var(--muted); text-wrap: pretty; }
        .pkg-tagline { font-size: 17px; font-weight: 400; color: var(--text); line-height: 1.7; max-width: 80ch; }
        .pkg-tagline code { background: var(--accent-soft); color: var(--accent-text); padding: 2px 6px; border-radius: 4px; font-size: 0.85em; }
        .external-links { display: flex; gap: 12px; align-items: center; margin-bottom: 40px; padding: 20px; background: var(--surface); border-radius: 16px; border: 1px solid var(--line); box-shadow: var(--shadow); flex-wrap: wrap; }
        .link-btn { padding: 10px 20px; border-radius: 10px; font-weight: 700; cursor: pointer; border: 1px solid var(--line); font-size: 13px; display: flex; align-items: center; gap: 8px; transition: color .15s, border-color .15s, background-color .15s; text-decoration: none; color: var(--text); background: var(--surface); }
        .link-btn:hover { border-color: var(--accent); color: var(--accent-text); }
        .link-btn.primary { background: var(--accent); color: var(--accent-ink); border: none; }
        .soon { color: var(--muted); font-weight: 700; display: flex; align-items: center; gap: 8px; }
        @media (max-width: 768px) {
          .container { padding: 40px 20px 60px; }
          .pkg-name { font-size: 24px; } .pkg-tagline { font-size: 16px; }
          .external-links { flex-direction: column; align-items: stretch; }
          .link-btn { justify-content: center; }
        }
      </style>
      <div class="container">
        <div class="header-actions"></div>
        <div class="summary"></div>
        <div class="external-links"></div>
        <slot></slot>
      </div>
      `;
    }
  }
  return tagName;
};
