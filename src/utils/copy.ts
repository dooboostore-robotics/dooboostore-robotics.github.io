// 코드 블록 = 헤더(제목 · 복사 버튼) + pre. 페이지 HTML 문자열에서 withCopy 로 감싸고, 페이지가 [data-cp] 클릭을 copyFrom 에 넘긴다. 스타일은 GlobalStyle.
export const COPY_BTN = '<button type="button" class="cp-btn" data-cp aria-label="Copy" title="Copy"><i class="fa-regular fa-copy"></i><i class="fa-solid fa-check"></i></button>';
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const head = (title: string) => '<div class="cp-head"><b>' + esc(title) + '</b>' + COPY_BTN + '</div>';

/** cls: 'cp-dark' 는 어두운 코드 바탕용 헤더 */
export const withCopy = (pre: string, title: string, cls = '') => '<div class="cp' + (cls ? ' ' + cls : '') + '">' + head(title) + pre + '</div>';

export const copyFrom = (w: Window, el: HTMLElement, text?: string) => {
  const s = text ?? el.closest('.cp')?.querySelector('pre')?.textContent ?? '';
  void w.navigator.clipboard?.writeText(s.replace(/\n+$/, ''));
  el.classList.add('cp-done'); // 'done' 은 Start 페이지 박스 클래스와 겹친다
  w.setTimeout(() => el.classList.remove('cp-done'), 1400);
};

const LANG: Record<string, string> = { bash: 'terminal', sh: 'terminal', shell: 'terminal', console: 'terminal', zsh: 'terminal', cpp: 'C++', 'c++': 'C++', cmake: 'CMake', yaml: 'YAML', yml: 'YAML', json: 'JSON', python: 'Python', py: 'Python' };

// README 처럼 마크다운이 그린 light DOM: 이미 감싼 블록은 건너뛴다
export const addCopyButtons = (w: Window, root: ParentNode) => {
  if (!w.document.getElementById('cp-style')) {
    const st = w.document.createElement('style');
    st.id = 'cp-style';
    st.textContent = COPY_STYLE;
    w.document.head.append(st);
  }
  root.querySelectorAll('pre:not(.mermaid)').forEach(pre => {
    if (pre.parentElement?.classList.contains('cp')) return;
    const lang = /language-([\w+-]+)/.exec(pre.querySelector('code')?.className ?? '')?.[1]?.toLowerCase() ?? '';
    const wrap = w.document.createElement('div');
    wrap.className = 'cp';
    wrap.innerHTML = head(LANG[lang] ?? (lang || 'code'));
    pre.before(wrap);
    wrap.append(pre);
    const btn = wrap.querySelector('[data-cp]') as HTMLElement;
    btn.addEventListener('click', () => copyFrom(w, btn));
  });
};

export const COPY_STYLE = `
  .cp { min-width: 0; border: 1px solid var(--line); border-radius: 12px; overflow: hidden; background: var(--code-bg); }
  .cp > pre { margin: 0 !important; border: 0 !important; border-radius: 0 !important; box-shadow: none !important; }
  .cp-head { display: flex; align-items: center; gap: 8px; height: 36px; padding: 0 8px 0 16px; background: var(--surface-2); border-bottom: 1px solid var(--line); }
  .cp-head b { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; color: var(--muted); font-size: 12px; font-weight: 500; font-family: "JetBrains Mono", monospace; }
  .cp-btn { flex: none; margin-left: auto; width: 30px; height: 26px; display: inline-flex; align-items: center; justify-content: center; border-radius: 8px;
    border: 1px solid var(--line); background: transparent; color: var(--muted); font-size: 13px; cursor: pointer; transition: background-color .15s, color .15s; }
  .cp-btn:hover { background: var(--surface); color: var(--text-strong); }
  .cp-btn:focus-visible { outline: 2px solid var(--accent-text); outline-offset: 2px; }
  .cp-btn .fa-check, .cp-btn.cp-done .fa-copy { display: none; }
  .cp-btn.cp-done .fa-check { display: inline-flex; color: var(--accent-text); }
  .cp.cp-dark, .cp-dark > .cp { border-color: #262626; background: #0d1117; }
  .cp-dark .cp-head { background: #161b22; border-bottom-color: #222; }
  .cp-dark pre { scrollbar-color: #30363d #0d1117; }
  .cp-dark .cp-head b { color: #8b949e; }
  .cp-dark .cp-btn { border-color: #30363d; color: #c9d1d9; }
  .cp-dark .cp-btn:hover { background: #21262d; color: #fff; }
  .cp-dark .cp-btn.cp-done .fa-check { color: #6fd6c2; }
`;
