import { onConnectedSwcApp, elementDefine, subscribeSwcAppRouteChange, replaceChildren, onConnectedBodyShadow, innerHtmlLight } from '@dooboostore/simple-web-component';
import { type RouterEventType, Router } from '@dooboostore/core-web';
import HomePageFactory from './home';
import EcosystemPageFactory from './ecosystem';
import PackageDetailPageFactory from './package';
import EnginePageFactory from './engine';
import ToolsPageFactory from './tools';
import StartPageFactory from './start';
import DemoPageFactory from './demo';
import ExamplesPageFactory from './examples';
import SimulatorPageFactory from './simulator';
import DataStudioPageFactory from './data-studio';
import VizPageFactory from './viz';
import LearnPageFactory from './learn';
import TwinPageFactory from './twin';
import MotionPageFactory from './motion';
import { GlobalStyle } from '@/styles/GlobalStyle';
import { DEVELOP_SITE_URL, ORG_URL } from '@/data/repos';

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

    @subscribeSwcAppRouteChange(['/srf-engine'])
    @innerHtmlLight
    enginePage() {
      return `<app-engine-page></app-engine-page><srf-next at="/srf-engine"></srf-next>`;
    }

    @subscribeSwcAppRouteChange(['/start'])
    @innerHtmlLight
    startPage() {
      return `<app-start-page></app-start-page><srf-next at="/start"></srf-next>`;
    }

    @subscribeSwcAppRouteChange(['/tools'])
    @innerHtmlLight
    toolsPage() {
      return `<app-tools-page></app-tools-page><srf-next at="/tools"></srf-next>`;
    }

    @subscribeSwcAppRouteChange(['/viz'])
    @innerHtmlLight
    vizPage() {
      return `<app-viz-page></app-viz-page><srf-next at="/viz"></srf-next>`;
    }

    @subscribeSwcAppRouteChange(['/data-studio'])
    @innerHtmlLight
    dataStudioPage() {
      return `<app-data-studio-page></app-data-studio-page><srf-next at="/data-studio"></srf-next>`;
    }

    @subscribeSwcAppRouteChange(['/simulator'])
    @innerHtmlLight
    simulatorPage() {
      return `<app-simulator-page></app-simulator-page><srf-next at="/simulator"></srf-next>`;
    }

    @subscribeSwcAppRouteChange(['/learn'])
    @innerHtmlLight
    learnPage() {
      return `<app-learn-page></app-learn-page><srf-next at="/learn"></srf-next>`;
    }

    @subscribeSwcAppRouteChange(['/twin'])
    @innerHtmlLight
    twinPage() {
      return `<app-twin-page></app-twin-page><srf-next at="/twin"></srf-next>`;
    }

    @subscribeSwcAppRouteChange(['/motion'])
    @innerHtmlLight
    motionPage() {
      return `<app-motion-page></app-motion-page><srf-next at="/motion"></srf-next>`;
    }

    @subscribeSwcAppRouteChange(['/examples'])
    @innerHtmlLight
    examplesPage() {
      return `<app-examples-page></app-examples-page><srf-next at="/examples"></srf-next>`;
    }

    @subscribeSwcAppRouteChange(['/demo'])
    @innerHtmlLight
    demoPage() {
      return `<app-demo-page></app-demo-page><srf-next at="/demo"></srf-next>`;
    }

    @subscribeSwcAppRouteChange(['/ecosystem'])
    @innerHtmlLight
    ecosystemPage() {
      return `<app-ecosystem-page></app-ecosystem-page><srf-next at="/ecosystem"></srf-next>`;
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
            display: flex; flex-wrap: wrap; align-items: center; gap: 8px 14px; word-break: keep-all; text-wrap: balance; }
          .footer-text a { color: var(--accent-text); }
          .hits { display: inline-flex; opacity: 0.9; }
          .gh { display: none; align-items: center; gap: 8px; padding: 8px 14px; border: 1px solid var(--line); border-radius: 10px; background: var(--bg); color: var(--text-strong); font-weight: 600; text-decoration: none; }
          .gh i { font-size: 18px; font-style: normal; }
          .hits img { display: block; height: 20px; }
          @media (max-width: 768px) { .footer-text { padding: 0 20px; } .gh { display: inline-flex; } }
        </style>
        <app-header on-emit-navigate="$host.onHeaderNavigate(event, $data)"></app-header>
        <main>
          <slot></slot>
        </main>
        <footer>
          <div class="footer-text">
            <a class="gh" href="${ORG_URL}" target="_blank" rel="noopener"><i class="fa-brands fa-github"></i>GitHub</a>
            © ${new Date().getFullYear()} dooboostore.
            <span lang="en">Built and pre-rendered with <a href="${DEVELOP_SITE_URL}/package/simple-web-component" target="_blank" rel="noopener">@dooboostore/simple-web-component</a>.</span><span lang="ko"><a href="${DEVELOP_SITE_URL}/package/simple-web-component" target="_blank" rel="noopener">@dooboostore/simple-web-component</a>로 만들었습니다.</span>
            <!-- 페이지 조회 수 (hits.sh 배지: 이미지가 불릴 때마다 1 증가 — 새로고침·이동·CI 스모크도 셈). 키는 이 사이트 전용 -->
            <a class="hits" href="https://hits.sh/dooboostore-robotics.github.io/" target="_blank" rel="noopener"><img alt="page views" height="20" src="https://hits.sh/dooboostore-robotics.github.io.svg?style=flat-square&amp;label=views&amp;color=2f9e8f&amp;labelColor=1a1a1a"></a>
          </div>
        </footer>
      `;
    }
  }

  return tagName;
};

export const pageFactories = [rootRouterFactory, HomePageFactory, EcosystemPageFactory, PackageDetailPageFactory, EnginePageFactory, ToolsPageFactory, StartPageFactory, DemoPageFactory, ExamplesPageFactory, SimulatorPageFactory, DataStudioPageFactory, VizPageFactory, LearnPageFactory, TwinPageFactory, MotionPageFactory];
