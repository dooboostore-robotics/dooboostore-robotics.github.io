// 한 줄 편대주행 화면을 찍는다 (srf-examples multi-snake-formation-driving): node formation_film.cjs <주소> <폴더>
// 통제실 (run-viz-web.sh) 과 시뮬레이터가 막 켜져 있어야 한다. 로봇은 robot1 ~ robot4 (configs/worlds/lab.yaml, x = 1.95 - 0.75 (i-1), y = 6.4)
// 0.25 초마다 한 장, 30 fps 로 이으면 7.5 배속. 가로 1920x960 (w/) 과 세로 900x1080 (m/) 을 한 번에
const { chromium } = require('playwright'), fs = require('fs');
const [, , url, dir] = process.argv, STEP = 250;
const VIEWS = { w: { width: 1280, height: 640, scale: 142 }, m: { width: 600, height: 720, scale: 90 } };
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--use-angle=gl', '--ignore-gpu-blocklist'] }), pages = {};
  for (const [key, { width, height, scale }] of Object.entries(VIEWS)) {
    fs.rmSync(dir + '/' + key, { recursive: true, force: true }); fs.mkdirSync(dir + '/' + key, { recursive: true });
    const page = pages[key] = await (await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1.5, locale: 'en-US' })).newPage();
    await page.goto(url); await page.waitForSelector('snake-formation-map', { state: 'attached' }); await page.waitForTimeout(4000);
    await page.addStyleTag({ content: 'snake-formation-map { position: fixed !important; inset: 0 !important; z-index: 99999; } snake-formation-layers { display: none !important; }' });
    await page.evaluate((scale) => {
      const map = document.querySelector('snake-formation-map'), show = map.show.bind(map), label = map.drawLabel.bind(map);
      map.drawLabel = (c, pose, color, lines, ...more) => { if (/charg|back|return/i.test(lines[1])) label(c, pose, color, lines, ...more); };  // 줄 안의 이름표는 서로 가린다
      map.show = (status) => { window.status_ = status; show(status); };
      // 카메라는 로봇들의 가운데를 천천히 따라간다. 사이트가 양옆을 흐리므로 줄이 가운데 와야 한다
      let at = null;
      window.follow = () => {
        const seen = (window.status_?.robots ?? []).filter((robot) => robot.pose);
        const to = (axis, low, high, size) => { const all = seen.map((robot) => robot.pose[axis]), half = size / scale / 2; return Math.min(high - half, Math.max(low + half, all.length ? (Math.min(...all) + Math.max(...all)) / 2 : 0)); };
        const next = { x: to('x', -7, 9, innerWidth), y: to('y', -4.2, 8.6, innerHeight) };
        at = at ? { x: at.x + (next.x - at.x) * 0.05, y: at.y + (next.y - at.y) * 0.05 } : next;
        map.view = { ...at, scale }; map.redraw();
      };
      window.follow();
    }, scale);
  }
  const main = pages.w, status = () => main.evaluate(() => window.status_), wait = (ms) => main.waitForTimeout(ms);
  const call = async (method, params = {}) => { const reply = await main.evaluate(([m, p]) => document.querySelector('snake-formation-panel').call(m, p), [method, params]); console.log(method, JSON.stringify(reply)); };
  const until = async (what, test, max = 200) => { for (let i = 0; i < max * 4; i++) { if (test(await status())) { console.log(what, frame); return; } await wait(250); } throw new Error('never: ' + what); };
  let frame = 0, on = true;
  const app = Object.fromEntries((await status()).robots.map((robot) => [robot.name, robot.app])), who = (s, name) => s.robots.find((robot) => robot.name === name);
  for (let i = 1; i <= 4; i++) { await call('number', { app: app['robot' + i], number: i }); await call('initial_pose', { app: app['robot' + i], x: 1.95 - 0.75 * (i - 1), y: 6.4, yaw: 0 }); }
  await wait(5000); await call('start');
  const filming = (async () => {
    for (let next = Date.now(); on; next += STEP) {
      await Promise.all(Object.entries(pages).map(async ([key, page]) => { await page.evaluate(() => new Promise((done) => { window.follow(); requestAnimationFrame(() => requestAnimationFrame(done)); })); await page.screenshot({ path: dir + '/' + key + '/' + String(frame).padStart(5, '0') + '.jpg', type: 'jpeg', quality: 95 }); }));
      frame++;
      const late = next + STEP - Date.now(); if (late > 0) await wait(late); else next = Date.now() - STEP;
    }
  })();
  await until('west', (s) => who(s, 'robot1').pose.x < -1.2 && who(s, 'robot4').pose.x < 1.2);
  await call('charge', { app: app.robot2 });
  await until('charged', (s) => who(s, 'robot2').state === 'charged');
  await wait(7000);
  await call('take_number', { app: app.robot2 }); await wait(500); await call('come_back', { app: app.robot2 });
  await until('in line', (s) => who(s, 'robot2').state === 'formation');
  await wait(30000); on = false; await filming; console.log('frames', frame);
  await browser.close();
})().catch((error) => { console.error(error); process.exit(1); });
