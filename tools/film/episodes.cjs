// data-studio 에피소드 편집기 영상: 진짜 화면을 스크립트 커서로 몰며 한 장씩 찍는다.
//   data-studio serve --recordings <폴더> --srf <srf> --port 7899   를 먼저 켠다. 녹화 옆의 *.studio (자른 자리) 가 없는 채로
//   node episodes.cjs <w> <h> <배율> > raw.mjpeg   (h > w 면 휴대폰 화면)      CHROME=<크롬 실행 파일>
const { chromium } = require('playwright');
const [w, h, scale] = process.argv.slice(2).map(Number), tall = h > w;
const ease = u => u * u * (3 - 2 * u);
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME });
  const context = await browser.newContext({ viewport: { width: Math.round(w / scale), height: Math.round(h / scale) }, deviceScaleFactor: scale, locale: 'en-US', hasTouch: false });
  const page = await context.newPage();
  page.on('pageerror', e => console.error('page', e.message));
  await page.goto('http://127.0.0.1:7899/editor' + (tall ? '?name=pick-can-1.mcap&t=5' : ''));
  await page.locator('button', { hasText: 'pick-can-1' }).waitFor();
  await page.waitForTimeout(9000);  // 사진을 다 풀 때까지
  await page.evaluate(() => {
    const c = document.createElement('div'); c.id = 'film-cursor';
    c.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;width:0;height:0';
    c.innerHTML = '<i style="position:absolute;left:-13px;top:-13px;width:26px;height:26px;border-radius:50%;background:rgba(111,214,194,.45);display:none"></i><svg width="22" height="30" viewBox="0 0 13 20" style="position:absolute;left:0;top:0;overflow:visible"><path d="M0 0V16.5L3.9 12.9 6.5 18.7 9.1 17.5 6.5 11.9H11.7Z" fill="#000" stroke="#fff" stroke-width="1.2"/></svg>';
    document.body.appendChild(c);
  });
  let x = w / scale * .55, y = h / scale * .45, down = false, frames = 0;
  const frame = async () => {
    await page.evaluate(([x, y, down]) => { const c = document.getElementById('film-cursor'); c.style.transform = 'translate(' + x + 'px,' + y + 'px)'; c.firstChild.style.display = down ? 'block' : 'none'; }, [x, y, down]);
    await page.waitForTimeout(25);
    process.stdout.write(await page.screenshot({ type: 'jpeg', quality: 95 })); ++frames;
  };
  const hold = async n => { while (n-- > 0) await frame(); };
  const go = async (tx, ty, n) => { const fx = x, fy = y; for (let i = 1; i <= n; ++i) { const u = ease(i / n); x = fx + (tx - fx) * u, y = fy + (ty - fy) * u; await page.mouse.move(x, y); await frame(); } };
  const box = async name => { const b = await page.locator('button', { hasText: name }).first().boundingBox(); if (!b) throw new Error('not on screen: ' + name); return b; };
  const press = async (name, n) => { const b = await box(name); await go(b.x + b.width * .5, b.y + b.height * .55, n); down = true; await page.mouse.down(); await hold(3); await page.mouse.up(); down = false; await hold(3); };
  // 시간 막대: 바늘을 처음 (0 초) 에서 끝까지 끈다
  const bar = async () => { const play = await page.locator('#play').boundingBox(); for (const c of await page.locator('canvas').all()) { const b = await c.boundingBox(); if (b && b.y > play.y) return b; } throw new Error('no time bar'); };
  const scrub = async (from, to, n) => { const b = await bar(); const at = u => b.x + b.width * u; await go(at(from), b.y + 10, 12); down = true; await page.mouse.down(); await go(at(to), b.y + 10, n); await page.mouse.up(); down = false; };

  const success = async () => { await page.keyboard.press('Enter'); await hold(14); };
  if (tall) await page.evaluate(() => { for (const e of [document.scrollingElement, ...document.querySelectorAll('*')]) if (e.scrollHeight > e.clientHeight + 40 && getComputedStyle(e).overflowY !== 'visible' || e === document.scrollingElement) e.scrollTop = 1e5; }), await page.waitForTimeout(500);  // 책상 카메라 · 성공 / 실패 · 시간 막대가 보이게
  await hold(8);
  await scrub(tall ? .19 : .02, .73, 120), await hold(8);
  await success();
  for (const name of ['pick-can-2', 'pick-can-3', 'pick-can-4']) {
    if (tall) break;
    await press(name, 12); await page.waitForTimeout(4000); await hold(2);
    await scrub(.12, .72, 44), await hold(3), await success();
  }
  if (!tall) { const b = await box('Export'); await go(b.x + b.width / 2, b.y + b.height / 2, 16); }
  await hold(24);
  console.error('frames ' + frames);
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
