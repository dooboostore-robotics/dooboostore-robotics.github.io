# dooboostore-robotics.github.io

Homepage of [dooboostore-robotics](https://github.com/dooboostore-robotics) — https://dooboostore-robotics.github.io

Built the same way as its sibling [dooboostore-develop.github.io](https://github.com/dooboostore-develop/dooboostore-develop.github.io):
[@dooboostore/simple-web-component](https://dooboostore-develop.github.io/package/simple-web-component) + webpack, pre-rendered in Node with `@dooboostore/dom-parser`, deployed to GitHub Pages by GitHub Actions on every push to `main`.

```bash
pnpm install
pnpm run dev                                   # http://localhost:3002
pnpm run build && pnpm run load-html && pnpm run smoke
```

| To change | File |
|---|---|
| Repositories (and which ones are public) | `src/data/repos.ts` |
| Home / Ecosystem | `src/pages/home`, `src/pages/ecosystem` |
| Package page (`/package/<repo>`: summary, links and the repository's README, baked in at build time) | `src/pages/package`, `src/services/RepositoryService.ts`, `src/utils/markdown.ts` |
| Header | `src/components/AppHeader.ts` |
| Logo · mascot · avatar | `assets/dooboostore-robotics.svg` (+ `.png`), `assets/mascot.svg`, `assets/avatar.png` (GitHub org avatar, og image) |
| Theme colors | CSS variables in `:root` of `src/index.html` |

When a repository goes public, set `public: true` for it in `src/data/repos.ts` — its card then links to GitHub.

Re-export the PNG logo after editing the SVG: `rsvg-convert -w 1024 -h 1024 assets/dooboostore-robotics.svg -o assets/dooboostore-robotics.png`
