// 코드 블록의 색. 페이지는 hl(글, 언어) 을 pre 안에 넣는다 (이스케이프도 여기서 한다). 색은 GlobalStyle 의 github-dark
import hljs from 'highlight.js/lib/core';
import type { HLJSApi, Language } from 'highlight.js';
import bash from 'highlight.js/lib/languages/bash';
import cpp from 'highlight.js/lib/languages/cpp';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import python from 'highlight.js/lib/languages/python';
import yaml from 'highlight.js/lib/languages/yaml';

const URL = { scope: 'string', match: /https?:\/\/[^\s)]+/ };
const FLAG = { match: [/[ \t]/, /--?[A-Za-z][\w-]*/], scope: { 2: 'attr' } };

// 원래 문법은 cd · echo 같은 내장 명령만 칠해 git · cmake · ./run.sh 가 흰 글씨로 남는다: 줄 · 연결 기호 다음의 첫 낱말을 명령으로 본다
const shell = (h: HLJSApi): Language => {
  const base = bash(h);
  return { ...base, keywords: { ...(base.keywords as object), built_in: [] }, contains: [
    { match: [/\\\n[ \t]*/, /(?:--?[A-Za-z][\w-]*)?/], scope: { 2: 'attr' } },  // 이어지는 줄의 첫 낱말은 명령이 아니다
    { match: [/(?:^|&&|\|\|?|;)[ \t]*(?:\$ )?/, /(?:[A-Za-z_]\w*=(?:"[^"\n]*"|[^\s"]*)(?:[ \t]|\\\n)+)*/, /(?!(?:if|then|elif|else|fi|for|while|until|do|done|case|esac|in|function)\b|\w+=|\w+\s*\()[\w.~\/][\w.~\/+-]*/], scope: { 2: 'variable', 3: 'title' } },
    { match: [/^[ \t]*/, /[A-Za-z_]\w*(?==)/], scope: { 2: 'variable' } },
    URL, FLAG, ...base.contains,
  ] };
};
// 출력 · 폴더 나무: "$ 명령", 뒤에 붙은 # 설명, 이름:, 폴더/, 따옴표, 수
const output = (h: HLJSApi): Language => ({ name: 'Plain text', aliases: ['text', 'txt'], contains: [
  { begin: /^\$ /, end: /$/, subLanguage: 'bash' },
  { match: [/(?:^|[ \t])/, /#[ \t].*$/], scope: { 2: 'comment' } },
  { scope: 'string', match: /"[^"\n]*"/ }, URL, FLAG,
  { scope: 'title', match: /[\w.<>가-힣-]+\/(?:[\w.<>-]+\/)*(?=\s|$)/ },
  { match: [/^[ \t]*/, /[\w][\w .\/-]*:(?=\s)/], scope: { 2: 'attr' } },
  { scope: 'number', match: /\b\d+(?:\.\d+)?\b/ },
] });

// markdown.ts 는 highlight.js 전체를 읽으며 기본 문법을 다시 등록하므로, 읽은 뒤에 이것을 한 번 더 부른다
export const registerLanguages = () => {
  for (const [name, language] of Object.entries({ bash: shell, cpp, javascript, json, python, yaml, plaintext: output })) hljs.registerLanguage(name, language);
};
registerLanguages();

export const hl = (s: string, language = 'bash') => hljs.highlight(s, { language }).value;
