import { onConnectedSwcApp, elementDefine, subscribeSwcAppRouteChange, replaceChildren, onConnectedBodyShadow, innerHtmlLight } from '@dooboostore/simple-web-component';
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
