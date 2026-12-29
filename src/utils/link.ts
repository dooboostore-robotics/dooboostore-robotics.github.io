// data-path 링크를 눌렀을 때 갈 곳. 사이트 안에서 바로 옮기고, 새 탭 · 새 창으로 여는 누름은 브라우저에 맡긴다 (undefined)
export const linkPath = (e: MouseEvent): string | undefined => {
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return undefined;
  e.preventDefault();
  return (e.composedPath() as HTMLElement[]).find(el => el.dataset?.path)?.dataset.path;
};
