import { attribute, eventClickDelegate, innerHtml, matchedElement, onConnectedBefore, swcAppRouteGo, updateClass } from '@dooboostore/simple-web-component';
import { type PageMeta, SITE_IMAGE, SITE_URL } from '@/data/repos';
import { copyFrom } from '@/utils/copy';
import { linkPath } from '@/utils/link';

const META = (selector: string) => (_: any, helper: any) => helper.$w.document.querySelector(selector);

// 모든 페이지의 공통 부분: <head> 의 제목 · 설명 · 주소 (SSG 때 페이지별 HTML 에 박힌다), 그리고 화면 속 data-* 버튼의 동작
//   <a href="/viz" data-path="/viz">  그 페이지로 이동 (href 는 검색 로봇과 새 탭이 쓴다)
//   data-cp                 옆의 코드 복사 (utils/copy)
//   data-pick="a"           같은 data-group 의 data-pick · data-show 가운데 a 만 켠다
//   data-jump="id"          그 자리로 스크롤
export const basePage = (w: Window) => {
  abstract class BasePage extends w.HTMLElement {
    abstract get meta(): PageMeta;

    @onConnectedBefore
    @innerHtml(META('title'), { valueKey: 'title' })
    @attribute(META('meta[name="description"]'), 'content', { valueKey: 'description' })
    @attribute(META('meta[property="og:title"]'), 'content', { valueKey: 'title' })
    @attribute(META('meta[property="og:description"]'), 'content', { valueKey: 'description' })
    @attribute(META('meta[property="og:url"]'), 'content', { valueKey: 'url' })
    @attribute(META('meta[property="og:image"]'), 'content', { valueKey: 'image' })
    @attribute(META('meta[name="twitter:image"]'), 'content', { valueKey: 'image' })
    @attribute(META('meta[name="twitter:title"]'), 'content', { valueKey: 'title' })
    @attribute(META('meta[name="twitter:description"]'), 'content', { valueKey: 'description' })
    @attribute(META('link[rel="canonical"]'), 'href', { valueKey: 'url' })
    setPageMeta() {
      const { title, description, path, image = SITE_IMAGE } = this.meta;
      return { title, description, url: SITE_URL + path, image: SITE_URL + image };
    }

    @eventClickDelegate('[data-path]')
    @swcAppRouteGo
    onNavigate(e: MouseEvent) { return linkPath(e); }

    @eventClickDelegate('[data-cp]')
    onCopyCode(@matchedElement el: HTMLElement) { copyFrom(w, el); }

    @eventClickDelegate('[data-pick]')
    @updateClass('[data-pick], [data-show]')
    onPick(@matchedElement el: HTMLElement) {
      const { group, pick } = el.dataset;
      return { on: (x: HTMLElement) => x.dataset.group === group ? (x.dataset.show ?? x.dataset.pick) === pick : x.classList.contains('on') };
    }

    @eventClickDelegate('[data-jump]')
    onJump(@matchedElement el: HTMLElement) {
      this.shadowRoot?.getElementById(el.dataset.jump ?? '')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }
  return BasePage;
};
