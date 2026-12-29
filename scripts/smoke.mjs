// 배포 전 클릭 스모크 테스트 — 빌드된 dist 를 GitHub Pages 처럼 서빙하고 실제 Chromium 으로 돌아다닌다.
// 페이지 에러나 console.error 가 하나라도 나면 실패 (exit 1).
//   pnpm run build && pnpm run load-html && pnpm run smoke
import { createServer } from 'node:http';
import { readdirSync, readFileSync, existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const DIST = path.resolve(process.cwd(), 'dist');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml', '.json': 'application/json', '.xml': 'application/xml', '.txt': 'text/plain', '.map': 'application/json' };

// GitHub Pages 규칙: /a/b → a/b(파일) → a/b.html → a/b/index.html → 404.html(404)
const resolveFile = (urlPath) => {
  const p = path.join(DIST, decodeURIComponent(urlPath));
  for (const c of [p, p + '.html', path.join(p, 'index.html')]) if (existsSync(c) && statSync(c).isFile()) return [c, 200];
  return [path.join(DIST, '404.html'), 404];
};
const server = createServer((req, res) => {
  const [file, status] = resolveFile(new URL(req.url, 'http://x').pathname);
  res.writeHead(status, { 'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream' });
  res.end(readFileSync(file));
});
await new Promise(r => server.listen(0, r));
const origin = `http://localhost:${server.address().port}`;

const routes = [...readFileSync(path.join(DIST, 'sitemap.xml'), 'utf8').matchAll(/<loc>https?:\/\/[^/]+([^<]*)<\/loc>/g)].map(m => m[1] || '/');

const browser = await chromium.launch().catch(() => chromium.launch({ channel: 'chrome' }));
const page = await browser.newPage();
page.setDefaultTimeout(8000);
const failures = [];
let where = '';
page.on('pageerror', e => failures.push(`${where} — page error: ${e.message}`));
page.on('console', m => {
  // 서드파티 리소스(폰트·CDN) 로드 실패는 우리 코드 문제가 아니라 제외
  if (m.type() === 'error' && !m.text().startsWith('Failed to load resource')) failures.push(`${where} — console.error: ${m.text().slice(0, 200)}`);
});
// 이 사이트의 파일(로고 · 그림 · 번들)이 404 면 실패 — 서브경로(/package/…)에서 상대 경로가 깨지는 것 같은
page.on('response', r => { if (r.url().startsWith(origin) && r.status() >= 400) failures.push(`${where} — ${r.status()} ${r.url().slice(origin.length)}`); });
const step = async (label, fn) => { where = label; try { await fn(); } catch (e) { failures.push(`${label} — ${e.message.split('\n')[0]}`); } };

// 0) 메인의 버튼은 있는 페이지로 가고, 그 페이지의 첫 영상은 메인에 없는 것이다 (눌렀는데 같은 영상이 또 나오지 않게)
const baked = r => readFileSync(resolveFile(r)[0], 'utf8'), films = r => [...baked(r).matchAll(/<srf-replay[^>]*kind="([^"]+)/g)].map(m => m[1]);
const home = films('/');
if (!home.length) failures.push('/ — no film found in the home page');
for (const r of new Set([...baked('/').matchAll(/data-path="([^"]+)/g)].map(m => m[1]))) {
  if (resolveFile(r)[1] !== 200) failures.push(`/ — button to a missing page ${r}`);
  else if (r !== '/' && home.includes(films(r)[0])) failures.push(`/ — ${r} opens with the film ${films(r)[0]} that home already shows`);
}

// 0) 사이트맵의 페이지마다 다른 페이지에서 가는 진짜 링크가 있다 (검색 로봇은 <a href> 만 따라간다)
const linked = new Set(routes.flatMap(r => [...baked(r).matchAll(/<a [^>]*href="(\/[^"#]*)"/g)].map(m => m[1])));
for (const r of routes) if (!linked.has(r)) failures.push(`${r} — no <a href> leads here`);

// 0) 구운 HTML 이 가리키는 그림 · 영상이 모두 있는지 — loading="lazy" 라 화면에 들어와야 부르는 것은 아래의 404 검사에 걸리지 않는다
for (const f of readdirSync(DIST, { recursive: true }).filter(f => f.endsWith('.html')))
  for (const u of new Set([...readFileSync(path.join(DIST, f), 'utf8').matchAll(/(?:src|poster|href)="(\/assets\/[^"?#]+)/g)].map(m => m[1])))
    if (!existsSync(path.join(DIST, decodeURIComponent(u)))) failures.push(`${f} — missing file ${u}`);

// 1) 사이트맵의 모든 페이지 직접 진입
for (const r of routes) await step(`visit ${r}`, async () => {
  await page.goto(origin + r); await page.waitForTimeout(1500);
  const blank = await page.evaluate(() => [...document.querySelectorAll('*')].filter(e => /^app-.*-page$/.test(e.localName) && !e.offsetHeight).map(e => e.localName)); // pageFactories 에 안 넣은 페이지는 빈 채로 뜬다
  if (blank.length) throw new Error(`empty page: ${blank}`);
  const plain = await page.locator('.cp pre:not(:has(span))').evaluateAll(l => l.filter(e => !e.closest('.readme-content')).map(e => e.textContent.trim().slice(0, 40))); // utils/highlight 의 hl 을 안 쓴 코드 블록
  if (plain.length) throw new Error(`code without colours: ${plain}`);
});

// 2) 언어 전환 + 헤더 이동 + 페이지 안 링크
await step('lang + nav', async () => {
  await page.goto(origin + '/'); await page.waitForTimeout(1500);
  await page.locator('app-header #lang-btn').click(); await page.locator('app-header .lang-opt[data-lang="ko"]').click();
  if (await page.locator('app-header .lang-current').innerText() !== 'KO') throw new Error('language button did not switch to KO');
  await page.evaluate(() => { window.sameDocument = true; }); // <a href> 여도 문서를 새로 부르지 않고 옮긴다 (SPA)
  await page.locator('app-header .links a[data-path="/ecosystem"]').click(); await page.waitForTimeout(1000);
  if (!(await page.locator('app-ecosystem-page .repo').count())) throw new Error('ecosystem cards missing after header nav');
  await page.locator('app-header .logo-container').click(); await page.waitForTimeout(1000);
  await page.locator('app-home-page .btn[data-path="/ecosystem"]').first().click(); await page.waitForTimeout(1000);
  if (!(await page.locator('app-ecosystem-page').count())) throw new Error('home CTA did not open the ecosystem');
  await page.locator('srf-next .btn').click(); await page.waitForTimeout(1000);
  if (!page.url().endsWith('/start')) throw new Error('next-step link did not open /start');
  if (!(await page.evaluate(() => window.sameDocument))) throw new Error('a link reloaded the whole page');
});

// 스크롤: 링크로 들어가면 맨 위 (router.go), 브라우저 뒤로 · 앞으로면 그 페이지에서 보던 자리 (router 의 scrollRestoration — README 가 늦게 와도)
await step('scroll restore', async () => {
  await page.goto(origin + '/ecosystem'); await page.waitForTimeout(1500);
  await page.evaluate(() => window.scrollTo(0, 700)); await page.waitForTimeout(400);
  const card = page.locator('app-ecosystem-page .repo[data-path="/package/srf-nav"]');
  await card.scrollIntoViewIfNeeded(); await page.waitForTimeout(200);
  const before = await page.evaluate(() => window.scrollY); // 클릭 직전 (Playwright 가 카드를 화면에 넣느라 스크롤할 수 있다)
  await card.click(); await page.waitForTimeout(2500);
  const onLink = await page.evaluate(() => window.scrollY);
  if (onLink > 5) throw new Error(`link should open at the top, scrollY=${onLink}`);
  // 언어를 KO 로 바꾼 뒤라 영어 README 는 숨겨져 있다 — 보이는 제목을 기다린다
  await page.locator('app-package-detail-page .readme-content h1:visible, app-package-detail-page .readme-content h2:visible').first().waitFor();
  await page.evaluate(() => window.scrollTo(0, 900)); await page.waitForTimeout(400);
  const readme = await page.evaluate(() => window.scrollY);
  await page.goBack(); await page.waitForTimeout(2500);
  const back = await page.evaluate(() => window.scrollY);
  if (Math.abs(back - before) > 10) throw new Error(`back should restore ${before}, got ${back}`);
  await page.goForward(); await page.waitForTimeout(3500);
  const forward = await page.evaluate(() => window.scrollY);
  if (Math.abs(forward - readme) > 10) throw new Error(`forward should restore ${readme}, got ${forward}`);
  console.log(`  scroll restore: before=${before} link=${onLink} back=${back} forward=${forward} (expected ${readme})`);
});

// 3) 구운 패키지 페이지에 직접 들어와도 README 의 mermaid 가 그림(svg)이 된다
await step('mermaid on a pre-rendered page', async () => {
  await page.goto(origin + '/package/ros2-bridge-srf'); await page.waitForTimeout(4000);
  const raw = await page.locator('app-package-detail-page pre.mermaid').count();
  const drawn = await page.locator('app-package-detail-page pre.mermaid svg').count();
  if (raw && drawn < raw) throw new Error(`mermaid not rendered: ${drawn}/${raw}`);
});

// 4) 생태계 카드 → 패키지 페이지 (README 가 그려져야 한다) → 돌아가기
await step('package page', async () => {
  await page.goto(origin + '/ecosystem'); await page.waitForTimeout(1500);
  await page.locator('app-ecosystem-page .repo[data-path="/package/srf-engine"]').click(); await page.waitForTimeout(2500);
  if (!(await page.locator('app-package-detail-page .readme-content h1, app-package-detail-page .readme-content h2').count())) throw new Error('README not rendered on /package/srf-engine');
  // 사이트 안에서 옮겨 와도 (구운 HTML 없이 받은 README) mermaid 가 그림이 된다
  await page.locator('app-package-detail-page #go-back').click(); await page.waitForTimeout(1000);
  await page.locator('app-ecosystem-page .repo[data-path="/package/ros2-bridge-srf"]').click(); await page.waitForTimeout(4000);
  const raw = await page.locator('app-package-detail-page pre.mermaid').count();
  const drawn = await page.locator('app-package-detail-page pre.mermaid svg').count();
  if (!raw || drawn < raw) throw new Error(`mermaid not rendered after navigation: ${drawn}/${raw}`);
  await page.locator('app-package-detail-page #go-back').click(); await page.waitForTimeout(1000);
  if (!(await page.locator('app-ecosystem-page .repo').count())) throw new Error('back button did not return to the ecosystem');
});

await browser.close();
server.close();

if (failures.length) {
  console.error(`✖ smoke: ${failures.length} problem(s)\n  ` + failures.join('\n  '));
  process.exit(1);
}
console.log(`✔ smoke: ${routes.length} pages + language + navigation, no errors`);
