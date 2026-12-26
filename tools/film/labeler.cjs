// data-studio 라벨러 영상: 진짜 화면을 스크립트 커서로 몰며 한 장씩 찍는다. 초안은 재활용 로봇의 검출기 (detect_server.py) 가 실제로 낸 것이다.
//   아직 라벨이 없는 세션 폴더 (recycling-floor, 단계 12 × 1 장) 로 data-studio serve --sessions … --classes … --detect-url … --port 7898 을 먼저 켠다.
//   node labeler.cjs <w> <h> <배율> > raw.mjpeg   (h > w 면 휴대폰 화면)      CHROME=<크롬 실행 파일>
//   화면에 보이는 임시 폴더 경로만 ~/robot 으로 바꿔 적는다.
const { chromium } = require('playwright');
const [w, h, scale] = process.argv.slice(2).map(Number), tall = h > w, every = Number(process.env.FILM_EVERY || 1);
const ease = u => u * u * (3 - 2 * u);
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME });
  const context = await browser.newContext({ viewport: { width: Math.round(w / scale), height: Math.round(h / scale) }, deviceScaleFactor: scale, locale: 'en-US' });
  await context.addInitScript(() => localStorage.setItem('labeler.onLoad.v1', ''));
  const page = await context.newPage();
  page.on('pageerror', e => console.error('page', e.message));
  page.on('dialog', d => d.accept());
  await page.goto('http://127.0.0.1:7898/labeler');
  await page.waitForTimeout(2500);
  await page.selectOption('#backendSel', 'http'), await page.waitForTimeout(500);
  await page.selectOption('#detectorModel', 'obb_v1'), await page.waitForTimeout(800);
  await page.uncheck('#showFaces');
  await page.evaluate(() => {
    const clean = () => {
      const from = /\/[^\s<]*\/scratchpad/g, root = document.querySelector('#root'), open = document.querySelector('dialog[open]') || document.body, c = document.getElementById('film-cursor');
      if (c && c.parentNode !== open) open.appendChild(c);
      if (from.test(root.value)) root.value = root.value.replace(from, '~/robot');
      for (const walk = document.createTreeWalker(document.body, 4); walk.nextNode();) if (walk.currentNode.data.includes('/scratchpad')) walk.currentNode.data = walk.currentNode.data.replace(from, '~/robot');
    };
    const real = document.querySelector('#root').value;
    window.filmReal = () => { document.querySelector('#root').value = real; };  // 페이지가 이 칸을 읽으므로 누르는 동안은 원래 값
    clean(), window.filmClean = clean;
    const c = document.createElement('div'); c.id = 'film-cursor';
    c.style.cssText = 'position:fixed;left:0;top:0;z-index:2147483647;pointer-events:none;width:0;height:0';
    c.innerHTML = '<i style="position:absolute;left:-13px;top:-13px;width:26px;height:26px;border-radius:50%;background:rgba(111,214,194,.45);display:none"></i><svg width="22" height="30" viewBox="0 0 13 20" style="position:absolute;left:0;top:0;overflow:visible"><path d="M0 0V16.5L3.9 12.9 6.5 18.7 9.1 17.5 6.5 11.9H11.7Z" fill="#000" stroke="#fff" stroke-width="1.2"/></svg>';
    document.body.appendChild(c);
  });
  let x = w / scale * .5, y = h / scale * .6, down = false, frames = 0;
  const frame = async () => {
    await page.evaluate(([x, y, down]) => { window.filmClean(); const c = document.getElementById('film-cursor'); c.style.transform = 'translate(' + x + 'px,' + y + 'px)'; c.firstChild.style.display = down ? 'block' : 'none'; }, [x, y, down]);
    await page.waitForTimeout(20);
    if (frames++ % every === 0) process.stdout.write(await page.screenshot({ type: 'jpeg', quality: 95 }));
  };
  const hold = async n => { while (n-- > 0) await frame(); };
  const go = async (tx, ty, n) => { const fx = x, fy = y; for (let i = 1; i <= n; ++i) { const u = ease(i / n); x = fx + (tx - fx) * u, y = fy + (ty - fy) * u; await page.mouse.move(x, y); await frame(); } };
  const press = async (selector, n) => { const b = await page.locator(selector).boundingBox(); await go(b.x + b.width * .5, b.y + b.height * .55, n); down = true; await hold(3); await page.evaluate(() => window.filmReal()); await page.mouse.down(); await page.mouse.up(); down = false; await page.waitForTimeout(60); };
  // 사진 (640 × 360) 의 점을 화면의 점으로
  const at = async (px, py) => { const b = await page.locator('#canvas').boundingBox(); return [b.x + px * b.width / 640, b.y + py * b.height / 360]; };
  const click = async (px, py, n) => { await go(...await at(px, py), n); down = true; await page.mouse.down(); await hold(2); await page.mouse.up(); down = false; await hold(4); };
  const next = async n => { await page.keyboard.press('Enter'); await page.waitForTimeout(350); await hold(n); };

  await hold(16);
  // 1) 모두 초안: 사진마다 답을 잠깐 잡아 두어 눈으로 따라갈 수 있게 한다
  await page.route('**/auto*', async route => { await new Promise(r => setTimeout(r, 450)); await route.continue(); });
  await press('#autoAllBtn', 18);
  for (let i = 0; i < 400 && (i < 20 || !await page.locator('#autoAllBtn').isEnabled()); ++i) await frame();
  await hold(14);
  // 2) 놓친 병 (마지막 사진): 네모를 그리고 종류를 고른다
  await go(...await at(352, 52), 18), down = true, await page.mouse.down(), await go(...await at(618, 318), 26), await page.mouse.up(), down = false, await hold(4);
  await page.keyboard.press('3'), await hold(20);
  await next(12);
  const first = await page.getByText('0001.png', { exact: true }).first().boundingBox();
  await go(first.x + 60, first.y + first.height / 2, 18), down = true, await hold(2), await page.mouse.down(), await page.mouse.up(), down = false, await page.waitForTimeout(500), await hold(12);
  await next(14), await next(12);
  // 3) 우유팩을 캔으로 본 것 (3 번)
  await click(425, 225, 14), await page.keyboard.press('5'), await hold(22);
  await next(9), await next(9), await next(9), await next(9), await next(12);
  // 4) 찌그러진 캔 (8 번)
  await click(225, 172, 14), await page.keyboard.press('2'), await hold(22);
  await next(10), await next(10), await next(10), await next(12);
  // 5) 내보내기
  await press('#exportBtn', 18), await page.waitForTimeout(800), await hold(14);
  await press('#exportGo', 14), await page.waitForTimeout(1500), await hold(60);
  console.error('frames ' + frames);
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
