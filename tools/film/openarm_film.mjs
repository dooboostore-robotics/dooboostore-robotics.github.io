// OpenArm 양팔의 손끝을 끄는 영상: node tools/film/openarm_film.mjs <뷰어 주소> <폭> <높이> <나올 폴더> [뽑을 시각 (초),…]
// srf-examples 의 tests/openarm 이 가짜 팔 (rig.launch.py) 로 떠 있어야 한다. 만드는 법: README.md
// 1) 뷰어에서 정말로 끌고, 그동안의 joint_states 와 목표를 적는다. 2) 뷰어의 그리는 코드 (arm_view.ts) 로 그 기록을 한 장씩 그린다: 화면이 느려도 끊기지 않는다
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';

const [, , url, W, H, out, only] = process.argv, tall = +H > +W, FPS = 30, DPR = 3;
const front = new URL('../../../srf-examples/tests/openarm/viz/web/front/', import.meta.url).pathname;
const { build } = createRequire(front)('esbuild');
mkdirSync(out, { recursive: true });

// 그리는 코드에서 바꾸는 것: 그릴 때와 카메라를 우리가 정하고, 도움말과 알림 글자는 뺀다
const swap = (text, pairs) => pairs.reduce((all, [from, to]) => { if (!all.includes(from)) throw new Error('arm_view.ts changed: ' + from); return all.replace(from, () => to); }, text);
const view = swap(readFileSync(front + 'arm_view.ts', 'utf8'), [
  ['  function draw() {\n    requestAnimationFrame(draw);', '  function draw() {'],
  ['  requestAnimationFrame(draw);\n', '  window.film.draw = draw;\n  window.film.project = (side) => { const pose = handleOf(sides.find((s) => s.side === side)); return { ball: project(place(pose)), arrows: [0, 1, 2].map((i) => arrow(pose, i)[1]), reached: sides.find((s) => s.side === side).goal?.reached }; };\n'],
  ['const camera = {', 'const camera = window.film.camera = {'],
  ["context.fillText(tr('openarm.how_to_drag'), 12, height - 12);", ''],
  ['if (performance.now() < noteUntil)', 'if (false)'],
]);
const { outputFiles: [{ text: code }] } = await build({ stdin: { contents: view, loader: 'ts', resolveDir: front }, bundle: true, format: 'esm', write: false, plugins: [{ name: 'viz', setup(b) { b.onResolve({ filter: /^srf-viz\// }, ({ path }) => ({ path: '/' + path.slice(8) + '.js', external: true })); } }] });

const browser = await chromium.launch({ args: ['--ignore-gpu-blocklist', '--enable-gpu'] }).catch(() => chromium.launch({ channel: 'chrome', args: ['--ignore-gpu-blocklist', '--enable-gpu'] }));
const page = await (await browser.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: DPR, locale: 'en-US' })).newPage();
page.on('pageerror', (e) => console.log('page:', e.message));
await page.addInitScript(() => { window.film = {}; });
await page.route('**/film_view.js', (route) => route.fulfill({ contentType: 'text/javascript', body: code }));
await page.route(/openarm\.js/, (route) => route.request().url().includes('film') ? route.continue() : route.fulfill({ contentType: 'text/javascript', body: "import { plugins as p } from '" + new URL(route.request().url()).pathname + "?film'; export const plugins = { ...p, openarm: (host, entry) => { window.film.host = host; return p.openarm(host, entry); } };" }));
await page.goto(url);
await page.waitForFunction(() => film.host?.latest('robot_description') && film.host.latest('joint_states'), null, { timeout: 30000 });
await page.waitForTimeout(+(process.env.MESH_MS ?? 25000));  // 큰 메시 (.dae) 를 다 읽을 때까지

const start = () => page.evaluate(async (tall) => {
  const { armView } = await import('/film_view.js'), real = film.host, arms = document.querySelector('openarm-arms');
  const panel = document.createElement('div');
  Object.assign(panel.style, { position: 'fixed', inset: 0, zIndex: 99999, background: '#000' });
  document.body.append(panel);
  const joints = () => { const s = real.latest('joint_states'); return new Map(s.names.map((n, i) => [n, s.positions[i]])); };
  let state = null, goals = null;  // null = 지금 (1), 아니면 기록 (2)
  const host = {
    addView: () => ({ panel }),
    latest: (name) => name === 'joint_states' && state ? { names: [...state.keys()], positions: [...state.values()] } : real.latest(name),
    urdfTransforms: (q) => real.urdfTransforms(q ?? state ?? joints()),
    urdfVisuals: (t) => real.urdfVisuals(t ?? real.urdfTransforms(state ?? joints())),
  };
  armView(host, { go: (g) => (goals ? true : arms.go(g)), goal: (n) => (goals ? goals[n] : arms.goal(n)) });
  const canvas = panel.querySelector('canvas');
  canvas.setPointerCapture = () => {};
  const send = (type, x, y) => canvas.dispatchEvent(new PointerEvent(type, { pointerId: 1, button: 0, clientX: x, clientY: y, bubbles: true }));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  // 카메라: 천천히 돈다. 끄는 거리가 카메라를 따르므로 두 번 모두 시각으로만 정한다
  const look = (t) => Object.assign(film.camera, tall ? { yaw: 0.98 + 0.018 * t, pitch: 1.2, distance: 1.06, tx: 0.12, ty: 0.05, tz: 0.4 } : { yaw: 0.98 + 0.018 * t, pitch: 1.2, distance: 0.92, tx: 0.12, ty: 0.05, tz: 0.42 });

  film.record = async () => {
    look(0); film.draw();
    const t0 = performance.now(), now = () => (performance.now() - t0) / 1000, events = [], states = [], drops = [];
    const names = [...joints().keys()];
    const off = real.onTopic('joint_states', () => { const j = joints(); states.push([now(), names.map((n) => j.get(n)), Object.fromEntries(names.map((n) => [n, arms.goal(n)]).filter(([, v]) => v !== undefined))]); });
    let at = tall ? [innerWidth * .5, innerHeight * .92] : [innerWidth * .5, innerHeight * .9];
    const put = (type, x, y) => { const t = now(); look(t); send(type, x, y); events.push([t, type, x, y]); at = [x, y]; };
    const glide = async (x, y, ms) => { const from = at, s = now(); for (;;) { const k = Math.min(1, (now() - s) * 1000 / ms), e = k * k * (3 - 2 * k); put('pointermove', from[0] + (x - from[0]) * e, from[1] + (y - from[1]) * e); if (k === 1) return; await sleep(12); } };
    const u = Math.min(innerWidth, innerHeight) / 640 * 0.98 / (tall ? 1.06 : 0.92);
    // 손잡이를 잡아 (dx, dy) 씩 끌고 놓는다. grip: 'ball' 또는 화살표 0 · 1 · 2
    const pull = async (side, grip, ways) => {
      look(now());
      const h = film.project(side), p = grip === 'ball' ? h.ball : h.arrows[grip];
      await glide(p.x, p.y, 650); await sleep(120);
      const q = film.project(side), r = grip === 'ball' ? q.ball : q.arrows[grip];
      put('pointermove', r.x, r.y); put('pointerdown', r.x, r.y); await sleep(150);
      for (const [dx, dy, ms] of ways) await glide(at[0] + dx * u, at[1] + dy * u, ms);
      await sleep(250); drops.push([now(), side, film.project(side).reached]); put('pointerup', ...at);
    };
    await sleep(500);
    for (const step of film.steps) typeof step === 'number' ? await sleep(step) : await pull(...step);
    off?.();
    return { names, events, states, drops, seconds: now() };
  };

  film.play = (log) => { state = new Map(); goals = {}; let e = 0, cursor = null, held = false;
    film.at = async (t) => {
      let i = log.states.findIndex((s) => s[0] > t); if (i < 0) i = log.states.length - 1; i = Math.max(1, i);
      const [a, b] = [log.states[i - 1], log.states[i]], k = Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0] || 1)));
      while (e < log.events.length && log.events[e][0] <= t) {
        const [when, type, x, y] = log.events[e++], before = log.states.findLast((s) => s[0] <= when) ?? log.states[0];
        state = new Map(log.names.map((n, j) => [n, before[1][j]])); goals = before[2]; look(when); send(type, x, y);
        cursor = [x, y]; if (type === 'pointerdown') held = true; if (type === 'pointerup') held = false;
      }
      state = new Map(log.names.map((n, j) => [n, a[1][j] + (b[1][j] - a[1][j]) * k])); goals = b[2]; look(t); film.draw();
      const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height;
      const g = c.getContext('2d'); const glow = g.createRadialGradient(c.width * .5, c.height * .46, 0, c.width * .5, c.height * .46, Math.min(c.width, c.height) * .85);  // 검은 팔이 검은 바탕에 묻히지 않게
      glow.addColorStop(0, '#39424d'); glow.addColorStop(.55, '#161a1f'); glow.addColorStop(1, '#000'); g.fillStyle = glow; g.fillRect(0, 0, c.width, c.height); g.drawImage(canvas, 0, 0);
      if (cursor) { const s = devicePixelRatio * (held ? 1.15 : 1.35); g.setTransform(s, 0, 0, s, cursor[0] * devicePixelRatio, cursor[1] * devicePixelRatio); g.beginPath(); g.moveTo(0, 0); g.lineTo(15, 11); g.lineTo(8, 12); g.lineTo(12, 19); g.lineTo(9, 20.5); g.lineTo(5, 13.5); g.lineTo(0, 18); g.closePath(); g.fillStyle = '#fff'; g.strokeStyle = '#000'; g.lineWidth = 1.2; g.fill(); g.stroke(); }
      return c.toDataURL('image/jpeg', 0.95).split(',')[1];
    }; };
}, tall);

// 누구의 무엇을 어디로 (화면의 px, 높이 640 기준) 몇 ms 에. 숫자 = 기다리기. 마지막은 닿지 않는 곳: 빨갛게 보이고, 놓아도 안 간다
const steps = [
  ['right', 'ball', [[-90, -90, 1200]]], 300, ['left', 'ball', [[100, -120, 1200]]], 2600,
  ['right', 'ball', [[110, -60, 1000]]], 300, ['left', 'ball', [[-60, 120, 1000]]], 2400,
  ['left', 'ball', [[120, 160, 1100]]], 1300,
];
const HOME = { openarm_left_joint1: 0.2, openarm_left_joint4: 1.5, openarm_right_joint1: -0.2, openarm_right_joint4: 1.5 };  // 팔꿈치를 굽힌 자세, 나머지는 0
await start();
await page.evaluate((s) => { film.steps = s; }, steps);
await page.evaluate(async () => { const arms = document.querySelector('openarm-arms'); if (!arms.classList.contains('driving')) arms.querySelector('.move').click(); for (let i = 0; i < 50 && !arms.classList.contains('driving'); ++i) await new Promise((r) => setTimeout(r, 100)); if (!arms.classList.contains('driving')) throw new Error('commands are off'); });
// 처음 자세로
await page.evaluate(async (home) => { const arms = document.querySelector('openarm-arms'), s = film.host.latest('joint_states'); arms.go(new Map(s.names.filter((n) => /_joint\d/.test(n)).map((n) => [n, home[n] ?? 0]))); for (let i = 0; i < 300; ++i) { await new Promise((r) => setTimeout(r, 100)); if (i > 5 && s.names.every((n) => arms.goal(n) === undefined)) return; } throw new Error('the arms did not come home'); }, HOME);
await page.waitForTimeout(500);
const log = await page.evaluate(() => film.record());
writeFileSync(out + '/log.json', JSON.stringify(log));
console.log('recorded', log.seconds.toFixed(1), 's', log.states.length, 'states', log.events.length, 'events', JSON.stringify(log.drops));
await page.evaluate((l) => film.play(l), log);
const times = only ? only.split(',').map(Number) : Array.from({ length: Math.floor(log.seconds * FPS) }, (_, i) => i / FPS);
for (const [i, t] of times.entries()) writeFileSync(out + '/' + String(i).padStart(4, '0') + '.jpg', Buffer.from(await page.evaluate((t) => film.at(t), t), 'base64'));
console.log(times.length, 'frames');
await browser.close();
