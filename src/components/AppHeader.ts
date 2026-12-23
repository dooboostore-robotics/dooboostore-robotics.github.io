import { elementDefine, eventWindow, emitCustomEvent, innerHtml, onConnectedBody, onConnectedBodyShadow, onConnectedSwcApp, onInitialize, SwcAppInterface, subscribeSwcAppMessageBehaviorConnectedDone, swcAppMessage, subscribeSwcAppRouteChange, updateClass, eventClick, eventClickDelegate } from "@dooboostore/simple-web-component";
import type { SwcAppMessage } from "@dooboostore/simple-web-component";
import type { RouterEventType } from "@dooboostore/core-web";
import { LANG_CHANGED, type Lang } from "@/utils/lang";
import {GlobalStyle} from "@/styles/GlobalStyle";
import { ORG_URL, ALL_REPOS, repoUrl } from "@/data/repos";

export default (w: Window) => {
    const tagName = 'app-header';
    const existing = w.customElements.get(tagName);
    if (existing) return tagName;

    @elementDefine(tagName, { window: w })
    class AppHeader extends w.HTMLElement {
        @onConnectedBody
        render() {
            return `
            <style>
                ${GlobalStyle}
                
                app-header {
                    display: block !important; 
                    width: 100% !important;
                    background: var(--header-bg) !important; 
                    backdrop-filter: blur(12px) !important; 
                    border-bottom: 1px solid var(--line) !important; 
                    z-index: 10000 !important;
                    box-sizing: border-box !important;
                }
                app-header * {
                    box-sizing: border-box;
                }
                app-header .nav { max-width: 1360px; margin: 0 auto; height: 80px; display: flex; align-items: center; justify-content: space-between; gap: 24px; padding: 0 32px; box-sizing: border-box; }
                app-header .actions { display: flex; align-items: center; }
                app-header .logo-container { flex: none; display: flex; align-items: center; gap: 12px; cursor: pointer; text-decoration: none; }
                app-header .logo-img { height: 40px; width: auto;  }
                app-header .logo-text { font-size: 20px; font-weight: 700; color: var(--text-strong); letter-spacing: -0.02em; display: flex; align-items: center; }
                app-header .brand-name { color: var(--text-strong); transition: 0.3s; }
                app-header .brand-name .dim { color: var(--accent-text); font-weight: 700; }

                app-header .links { display: flex; gap: 24px; font-weight: 600; color: var(--muted); align-self: stretch; }
                app-header .links span { cursor: pointer; transition: color .15s, border-color .15s, background-color .15s; display: flex; align-items: center; position: relative; }
                app-header .links span:hover { color: var(--text-strong); }
                app-header .links span.active { color: var(--text-strong); }
                app-header .links .lbl { font-weight: inherit; color: inherit; }
                app-header .links span:hover i, app-header .links span.active i { color: var(--accent-text); opacity: 1; }
                app-header .links span.active::after { content: ''; position: absolute; left: -6px; right: -6px; bottom: 0; height: 3px; border-radius: 3px 3px 0 0; background: var(--accent-text); }
                app-header .links i { font-size: 16px; color: var(--muted); opacity: 0.8; margin-right: 8px; font-style: normal; }
                app-header .cta { 
                    padding: 0; width: 44px; height: 44px; border-radius: 12px; 
                    background: var(--surface); border: 1px solid var(--line);
                    color: var(--text); cursor: pointer; transition: color .15s, border-color .15s, background-color .15s; display: flex; align-items: center; justify-content: center;
                }
                app-header .cta:hover { background: var(--accent-soft); color: var(--accent-text); }
                app-header .cta span { display: none; }
                app-header .cta i { margin-right: 0; font-size: 24px; font-style: normal; }
                app-header .dev { position: relative; margin-right: 12px; }
                app-header .dev.open .cta { background: var(--accent-soft); color: var(--accent-text); }
                app-header .dev-menu {
                    display: none;
                    position: absolute; top: calc(100% + 8px); right: 0; min-width: 250px;
                    background: var(--surface); box-shadow: var(--shadow);
                    border: 1px solid var(--line); border-radius: 12px; padding: 6px;
                    z-index: 10001; max-height: calc(100vh - 100px); max-height: calc(100dvh - 100px); overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch;
                }
                app-header .dev.open .dev-menu { display: block; }
                app-header .dev-opt { display: flex; align-items: center; gap: 12px; padding: 7px 12px; border-radius: 8px; text-decoration: none; color: var(--text); font-size: 14px; font-weight: 700; }
                app-header .dev-opt:hover { background: var(--surface-2); color: var(--text-strong); }
                app-header .dev-opt i { width: 20px; font-size: 18px; color: var(--accent-text); }
                app-header .dev-opt small { margin-left: auto; font-size: 12px; font-weight: 500; color: var(--muted); font-family: 'JetBrains Mono', monospace; }
                app-header .lang { position: relative; }
                app-header .lang-current {
                    display: flex; align-items: center; justify-content: center; gap: 6px; height: 44px;
                    font-size: 13px; font-weight: 700; color: var(--text);
                    padding: 10px 12px; border-radius: 12px; cursor: pointer;
                    background: var(--surface); border: 1px solid var(--line);
                    transition: color .15s, border-color .15s, background-color .15s;
                }
                app-header .lang-current:hover { color: var(--text-strong); }
                app-header .lang-menu {
                    display: none;
                    position: absolute; top: calc(100% + 8px); right: 0; min-width: 140px;
                    background: var(--surface); box-shadow: var(--shadow);
                    border: 1px solid var(--line); border-radius: 12px; padding: 6px;
                    z-index: 10001;
                }
                app-header .lang.open .lang-menu { display: block; }
                app-header .lang-opt { display: block; font-size: 14px; font-weight: 600; color: var(--muted); padding: 10px 12px; border-radius: 8px; cursor: pointer; }
                app-header .lang-opt:hover { color: var(--text-strong); background: var(--surface-2); }
                app-header .lang-opt.active { color: var(--text-strong); }

                @media (max-width: 1180px) {
                    app-header .links { gap: 28px; }
                    app-header .links span { font-size: 0; }
                    app-header .links i { font-size: 22px; margin-right: 0; }
                }
                /* 좁은 화면: 한 줄. 로고(아이콘) · 메뉴(가로 스크롤) · GitHub · 언어 */
                @media (max-width: 768px) {
                    app-header .nav { height: 64px; padding: 0 12px; gap: 6px; justify-content: flex-start; }
                    app-header .logo-container { flex: none; }
                    app-header .logo-img { height: 36px; }
                    app-header .logo-text { display: none; }
                    app-header .links { flex: 1 1 0; min-width: 0; gap: 2px; padding: 0 0 0 6px; justify-content: flex-start; overflow-x: auto; overflow-y: hidden; scrollbar-width: none; overscroll-behavior-x: contain; -webkit-overflow-scrolling: touch;
                        -webkit-mask-image: linear-gradient(90deg, transparent 0, #000 10px, #000 calc(100% - 6px), transparent 100%); mask-image: linear-gradient(90deg, transparent 0, #000 10px, #000 calc(100% - 6px), transparent 100%); }
                    app-header .links::-webkit-scrollbar { display: none; }
                    app-header .links span { flex: none; padding: 0 11px; font-size: 14px; white-space: nowrap; }
                    app-header .links i { font-size: 15px; margin-right: 6px; }
                    app-header .links span.active::after { left: 6px; right: 6px; }
                    app-header .links span:last-child { padding-right: 6px; } /* + .nav gap 6px = 버튼 오른쪽 여백 12px */
                    app-header .actions { flex: none; }
                    app-header .dev { display: none; } /* GitHub 은 하단 저작권 줄에 있다 */
                    app-header .cta, app-header .lang-current { width: 40px; min-width: 40px; height: 40px; }
                    app-header .lang { margin-right: 0; }
                    app-header .lang-current { padding: 0; } /* 40px 칸에 좌우 padding 이 있으면 글자가 오른쪽으로 밀린다 */
                }
                @media (max-width: 380px) {
                    app-header .nav { padding: 0 10px; gap: 4px; }
                    app-header .logo-img { height: 32px; }
                    app-header .links span { padding: 0 9px; font-size: 13px; }
                    app-header .dev { margin-right: 6px; }
                    app-header .cta, app-header .lang-current { width: auto; min-width: 38px; height: 38px; }
                    app-header .cta i { font-size: 20px; margin-right: 0; }
                    app-header .lang-current { padding: 8px 9px; }
                }
            </style>
            <div class="nav">
                <div class="logo-container" id="home" data-path="/">
                    <img src="/assets/dooboostore-robotics.svg" class="logo-img" alt="dooboostore-robotics logo">
                    <div class="logo-text">
                        <span lang="en" class="brand-name">dooboostore<b class="dim">·robotics</b></span><span lang="ko" class="brand-name">두부가게<b class="dim">·로보틱스</b></span>
                    </div>
                </div>
                <div class="links">
                    <span data-path="/start"><i class="fa-solid fa-rocket"></i><b lang="en" class="lbl">Start</b><b lang="ko" class="lbl">시작</b></span>
                    <span data-path="/demo"><i class="fa-solid fa-gamepad"></i><b lang="en" class="lbl">Demo</b><b lang="ko" class="lbl">데모</b></span>
                    <span data-path="/simulator"><i class="fa-solid fa-cube"></i><b lang="en" class="lbl">Simulator</b><b lang="ko" class="lbl">시뮬레이터</b></span>
                    <span data-path="/viz"><i class="fa-solid fa-display"></i><b lang="en" class="lbl">Viz</b><b lang="ko" class="lbl">뷰어</b></span>
                    <span data-path="/data-studio"><i class="fa-solid fa-database"></i><b lang="en" class="lbl">Data</b><b lang="ko" class="lbl">데이터</b></span>
                    <span data-path="/srf-engine"><i class="fa-solid fa-gears"></i><b lang="en" class="lbl">Engine</b><b lang="ko" class="lbl">엔진</b></span>
                    <span data-path="/tools"><i class="fa-solid fa-screwdriver-wrench"></i><b lang="en" class="lbl">Tools</b><b lang="ko" class="lbl">도구</b></span>
                    <span data-path="/ecosystem"><i class="fa-solid fa-layer-group"></i>Ecosystem</span>
                </div>
                <div class="actions">
                    <div class="dev">
                        <div class="cta" id="github-btn" title="GitHub">
                            <i class="fa-brands fa-github"></i><span>GitHub</span>
                        </div>
                        <div class="dev-menu">
                            <a class="dev-opt" href="${ORG_URL}" target="_blank" rel="noopener"><i class="fa-brands fa-github"></i>GitHub<small>dooboostore-robotics</small></a>
                            ${ALL_REPOS.filter(r => r.public).map(r => `<a class="dev-opt" href="${repoUrl(r.id)}" target="_blank" rel="noopener"><i class="fa-solid ${r.icon}"></i>${r.id}</a>`).join('')}
                        </div>
                    </div>
                    <div class="lang" id="lang-menu">
                        <button class="lang-current" id="lang-btn">EN</button>
                        <div class="lang-menu">
                            <span class="lang-opt" data-lang="en">EN · English</span>
                            <span class="lang-opt" data-lang="ko">KO · 한국어</span>
                        </div>
                    </div>
                </div>
            </div>
            `;
        }

        // 현재 경로에 해당하는 메뉴 강조 (하위 경로 포함)
        // trigger 'connectedDone': 첫 로드 때 메뉴 렌더(@onConnectedBody) 이후에 현재 경로를 재생
        @subscribeSwcAppRouteChange({ trigger: 'connectedDone' })
        @updateClass('.links span')
        highlightNav(route: RouterEventType) {
            this.centerActiveNav();
            return { active: (el: HTMLElement) => !!el.dataset.path && (route.path === el.dataset.path || route.path.startsWith(el.dataset.path + '/')) };
        }

        // 좁은 화면에서 메뉴가 가로 스크롤이면, 지금 메뉴가 보이게 가운데로 (스크롤 영역 안에서만 움직인다). 언어를 바꾸면 라벨 폭이 달라져 다시 맞춘다
        centerActiveNav() {
            const go = () => {
                const links = this.querySelector('.links') as HTMLElement | null, on = this.querySelector('.links span.active') as HTMLElement | null;
                if (links && on && links.scrollWidth > links.clientWidth) links.scrollTo({ left: links.scrollLeft + on.getBoundingClientRect().left - links.getBoundingClientRect().left - (links.clientWidth - on.offsetWidth) / 2 });
            };
            setTimeout(go, 80);
            (document as any).fonts?.ready?.then(go); // 글꼴이 늦게 로드되면 글자 폭이 바뀐다
        }

        @subscribeSwcAppMessageBehaviorConnectedDone(LANG_CHANGED)
        onLangNav() { this.centerActiveNav(); }

        // GitHub 펼침 — 열 때 언어 메뉴는 닫는다
        @eventClick('#github-btn')
        onDevMenuToggle() {
            this.querySelector('.lang')?.classList.remove('open');
            this.querySelector('.dev')?.classList.toggle('open');
        }

        @eventClickDelegate('.dev-opt')
        onDevOptClick() { this.querySelector('.dev')?.classList.remove('open'); }

        // 헤더 밖을 누르면 펼친 메뉴를 닫는다 (리스너는 엘리먼트가 떠나면 자동 해제)
        @eventWindow('click')
        onOutsideClick(e: Event) {
            if (e.composedPath().includes(this)) return;
            this.querySelectorAll('.dev.open, .lang.open').forEach(el => el.classList.remove('open'));
        }

        // 현재 언어 표시 — 마지막 언어를 메뉴 렌더(@onConnectedBody) 뒤에 받는다.
        // 프리렌더 페이지는 부팅 때 헤더가 다시 붙는데, 기본 trigger 는 렌더 전에 재생해 .lang-current 가 없어
        // 버려졌고 버튼이 템플릿 기본값 EN 으로 남았다 (선택한 언어는 유지되는데 버튼만 틀림)
        @subscribeSwcAppMessageBehaviorConnectedDone(LANG_CHANGED)
        @innerHtml('.lang-current')
        renderLang(@swcAppMessage msg: SwcAppMessage<Lang>) {
            return (msg?.data ?? 'en').toUpperCase();
        }

        // 펼침 메뉴 안 현재 언어 강조
        @subscribeSwcAppMessageBehaviorConnectedDone(LANG_CHANGED)
        @updateClass('.lang-opt')
        highlightLang(@swcAppMessage msg: SwcAppMessage<Lang>) {
            return { active: (el: HTMLElement) => el.dataset.lang === (msg?.data ?? 'en') };
        }

        // 펼침 열기/닫기
        @eventClick('#lang-btn')
        onLangMenuToggle() {
            this.querySelector('.dev')?.classList.remove('open');
            this.querySelector('.lang')?.classList.toggle('open');
        }

        // 언어 전환 — 단일 기록 경로: body.changeLang(상태+저장+발행), 고르면 메뉴 닫음
        @eventClickDelegate('.lang-opt')
        onLangClick(e: any) {
            const lang = e.target.closest('[data-lang]')?.dataset?.lang;
            if (lang === 'ko' || lang === 'en') {
                (this.ownerDocument.querySelector('#app') as any)?.changeLang?.(lang);
            }
            this.querySelector('.lang')?.classList.remove('open');
        }

        @emitCustomEvent('navigate', { attributeName: 'on-emit-navigate' })
        @eventClickDelegate('.links span, .logo-container')
        onNavClick(e: any) {
            const target = e.target.closest('[data-path]');
            const path = target?.dataset?.path || '/';
            return { path };
        }
    }
    return tagName;
};
