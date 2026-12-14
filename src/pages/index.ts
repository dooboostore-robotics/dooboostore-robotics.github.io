import { onConnectedSwcApp, elementDefine, subscribeSwcAppRouteChange, replaceChildren, onConnectedBodyShadow, innerHtmlLight, eventScrollWindow, addEventListenerWindow } from '@dooboostore/simple-web-component';
import { type RouterEventType, Router } from '@dooboostore/core-web';
import HomePageFactory from './home';
import EcosystemPageFactory from './ecosystem';
import PackageDetailPageFactory from './package';
import { GlobalStyle } from '@/styles/GlobalStyle';
import { DEVELOP_SITE_URL } from '@/data/repos';

export const rootRouterFactory = (w: Window) => {
  const tagName = 'showcase-root-router';
  if (w.customElements.get(tagName)) return tagName;

  @elementDefine(tagName, { window: w })
  class RootRouter extends w.HTMLElement {
    private router: Router;

    @onConnectedSwcApp
    onconstructor(router: Router) {
      this.router = router;
      // 브라우저가 뒤로 · 앞으로에서 스크롤을 먼저 되돌리지 않게 (그때는 새 화면이 아직 짧다) — 아래에서 직접 한다
      try { if ('scrollRestoration' in window.history) window.history.scrollRestoration = 'manual'; } catch { /* SSR */ }
    }

    // 스크롤 위치: 링크로 들어가면 맨 위 (router.go 기본 scrollToTop), 브라우저 뒤로 · 앞으로면 그 페이지에서 보던 자리.
    // 페이지(경로)마다 마지막 스크롤을 기억해 두고, popstate 때 새 화면이 그만큼 길어지면 (README 처럼 늦게 오는 내용 포함, 3 초까지) 되돌린다
    private scrollByPath = new Map<string, number>();
    private restoring = false;

    @eventScrollWindow
    rememberScroll() {
      if (!this.restoring) this.scrollByPath.set(window.location.pathname, window.scrollY);
    }

    @addEventListenerWindow('popstate')
    restoreScroll() {
      const target = this.scrollByPath.get(window.location.pathname) ?? 0;
      this.restoring = true;
      const started = performance.now();
      const step = () => {
        const max = document.documentElement.scrollHeight - window.innerHeight;
        if (max >= target || performance.now() - started > 3000) {
          window.scrollTo(0, Math.max(0, Math.min(target, max)));
          this.restoring = false;
          return;
        }
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }

    @subscribeSwcAppRouteChange(['', '/'])
    @innerHtmlLight
    homePage() {
      return `<app-home-page/>`;
    }

    @subscribeSwcAppRouteChange(['/ecosystem'])
    @innerHtmlLight
    ecosystemPage() {
      return `<app-ecosystem-page/>`;
    }

    @subscribeSwcAppRouteChange(['/package/{id}'])
    @innerHtmlLight
    packagePage(router: RouterEventType) {
      return `<app-package-detail-page package-id="${router.pathData.id}" />`;
    }

    @subscribeSwcAppRouteChange(['/{tail:.*}'], { order: 999 })
    @innerHtmlLight
    handle404() {
      return `
        <div style="max-width: 1200px; margin: 0 auto; padding: 60px 40px; color: var(--muted);">
          <h2 style="font-size: 24px; margin: 0 0 10px 0; color: var(--text-strong);"><span lang="en">404 - Page Not Found</span><span lang="ko">404 - 페이지를 찾을 수 없습니다</span></h2>
          <p style="margin: 0;"><span lang="en">The page you're looking for doesn't exist.</span><span lang="ko">찾는 페이지가 존재하지 않습니다.</span></p>
        </div>`;
    }

    @replaceChildren({ root: 'light', filter: (host, newNode) => !host.contains(newNode) })
    renderContent(node: Node) {
      return node;
    }

    onHeaderNavigate(event: CustomEvent, data: any) {
      window.scrollTo(0, 0);
      if (data?.path) this.router.go(data.path);
    }

    @onConnectedBodyShadow
    render() {
      return `
        <style>
          ${GlobalStyle}
          :host { display: flex; flex-direction: column; min-height: 100vh; width: 100%; background: var(--bg); }
          app-header { display: block; position: sticky; top: -1px; z-index: 2000; }
          main { flex: 1; display: flex; flex-direction: column; width: 100%; overflow-y: auto; }
          footer { padding: 48px 0; background: var(--surface); border-top: 1px solid var(--line); color: var(--muted); }
          .footer-text { max-width: 1200px; margin: 0 auto; padding: 0 40px; font-size: 14px; font-weight: 500;
            display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; }
          .footer-text a { color: var(--accent-text); }
          @media (max-width: 768px) { .footer-text { padding: 0 20px; } }
        </style>
        <app-header on-emit-navigate="$host.onHeaderNavigate(event, $data)"></app-header>
        <main>
          <slot></slot>
        </main>
        <footer>
          <div class="footer-text">
            © ${new Date().getFullYear()} dooboostore.
            <span lang="en">Built and pre-rendered with <a href="${DEVELOP_SITE_URL}/package/simple-web-component" target="_blank" rel="noopener">@dooboostore/simple-web-component</a>.</span><span lang="ko"><a href="${DEVELOP_SITE_URL}/package/simple-web-component" target="_blank" rel="noopener">@dooboostore/simple-web-component</a>로 빌드·사전 렌더.</span>
          </div>
        </footer>
      `;
    }
  }

  return tagName;
};

export const pageFactories = [rootRouterFactory, HomePageFactory, EcosystemPageFactory, PackageDetailPageFactory];
