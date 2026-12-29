import { Marked } from 'marked';
import { markedHighlight } from 'marked-highlight';
import hljs from 'highlight.js';
import { registerLanguages } from '@/utils/highlight';
import { ValidUtils } from '@dooboostore/core-web';

registerLanguages();

// mermaid 원문은 `>`를 살려야 함 (-->, --- 등). & 와 < 만 이스케이프.
const escapeHtml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

// README 안의 상대 링크(docs/…, CONTRIBUTING.md)·이미지는 사이트 기준으로는 깨진다 → 그 저장소의 GitHub 주소로 바꾼다
export type RepoBase = { blob: string; raw: string };
const isRelative = (href: string) => !!href && !/^([a-z][a-z0-9+.-]*:|#|\/\/)/i.test(href);
const join = (base: string, href: string) => `${base}/${href.replace(/^\.?\//, '')}`;

// 공용 marked 팩토리 — 패키지 상세 페이지가 쓴다.
// ```mermaid 블록만 <pre class="mermaid">로 가로채고, 나머지는 marked-highlight로 폴백(false 반환).
export const createMarked = (base?: RepoBase) => {
  const marked = new Marked(
    markedHighlight({
      langPrefix: 'hljs language-',
      highlight(code, lang, langString) {
        // mermaid는 하이라이트 금지: token.text를 그대로 둬야 뒤의 renderer가 원문을 받음
        if (((langString || lang) ?? '').trim() === 'mermaid') return code;
        const language = hljs.getLanguage(lang) ? lang : 'plaintext';
        return hljs.highlight(code, { language }).value;
      }
    })
  );
  marked.use({
    walkTokens(token: any) {
      if (!base) return;
      // README 가 HTML 로 직접 쓴 그림과 링크 (<img src="docs/…" width=…>)
      if (token.type === 'html') token.text = token.text.replace(/\b(src|href)="([^"]+)"/g, (all: string, attr: string, href: string) => isRelative(href) ? `${attr}="${join(attr === 'src' ? base.raw : base.blob, href)}"` : all);
      if (!isRelative(token.href)) return;
      if (token.type === 'link') token.href = join(base.blob, token.href);
      if (token.type === 'image') token.href = join(base.raw, token.href);
    },
    renderer: {
      code(code: string, lang: string) {
        if ((lang ?? '').trim() === 'mermaid') {
          return `<pre class="mermaid">${escapeHtml(code)}</pre>`;
        }
        return false;
      }
    }
  });
  return marked;
};

// scope 안 pre.mermaid를 SVG로 렌더. 브라우저에서만 동작(SSR no-op),
// dynamic import라 README에 mermaid 없을 땐 번들에 안 탐.
export const runMermaid = async (scope: ParentNode): Promise<void> => {
  if (!ValidUtils.isBrowser()) return;
  const targets = [...scope.querySelectorAll('pre.mermaid')].filter(el => !el.querySelector('svg') && (el.textContent ?? '').trim());
  if (!targets.length) return;
  const { default: mermaid } = await import('mermaid');
  mermaid.initialize({
    startOnLoad: false,
    theme: 'base',
    themeVariables: {
      darkMode: true,
      textColor: '#c9cfd4',
      primaryColor: '#213a36',
      primaryTextColor: '#f2f4f5',
      primaryBorderColor: '#6FD6C2',
      lineColor: '#7fdecb',
      secondaryColor: '#2d3238',
      tertiaryColor: '#24282d',
      mainBkg: '#213a36',
      nodeBorder: '#6FD6C2',
      clusterBkg: 'rgba(111, 214, 194, 0.08)',
      clusterBorder: '#383e45',
      titleColor: '#f2f4f5',
      edgeLabelBackground: '#24282d',
    },
  });
  // mermaid.run() 은 document 에서 id 로 노드를 다시 찾아서 shadow DOM 안의 pre 를 못 찾는다.
  // render() 로 SVG 문자열만 받아 직접 넣으면 light/shadow 둘 다 된다.
  for (const el of targets) {
    if (!el.isConnected) continue; // import 를 기다리는 사이 페이지를 떠났으면 건너뜀
    try {
      const { svg, bindFunctions } = await mermaid.render(`mermaid-${++mermaidSeq}`, el.textContent ?? '');
      el.innerHTML = svg;
      bindFunctions?.(el);
      el.setAttribute('data-processed', 'true');
    } catch (e) {
      console.warn('[mermaid] render failed — leaving the source text', e);
    }
  }
};
let mermaidSeq = 0;
