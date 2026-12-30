// 아이폰 두 대로 OpenArm 두 팔을 움직이는 영상: node tools/film/openarm_phone_film.mjs <뷰어 주소> <폭> <높이> <나올 폴더> <왼폰 포트,오른폰 포트> [뽑을 시각 (초),…]
// srf-examples 의 examples/openarm 이 시뮬레이터로 떠 있어야 한다. 만드는 법: README.md
// 1) 폰 두 대의 IMU 를 SensorStream 규약으로 보내고 노드 iphone_imu_arm_teleop 을 켠다. 팔 · 목표 · 폰의 방향을 적는다. 2) 뷰어의 그리는 코드 (ArmScene.ts · ArmWays.ts) 로 그 기록을 한 장씩 그린다. 폰의 그림만 여기서 그린다
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { connect } from 'node:net';
import { chromium } from 'playwright';

const [, , url, W, H, out, ports, only] = process.argv, FPS = 30, DPR = 2;
const examples = process.env.SRF_EXAMPLES ?? new URL('../../../srf-examples/', import.meta.url).pathname;
const front = examples.replace(/\/?$/, '/') + 'examples/openarm/viz/web/front/';
const { build } = createRequire(front)('esbuild');
mkdirSync(out, { recursive: true });

// 폰의 움직임: 시각 (초) → [왼폰, 오른폰] 의 [왼쪽으로, 위로, 굴리기] (도). 사이는 부드럽게 잇는다. 음수 시각 = 앞을 가르치는 동안
const KEYS = [
  [0.6, [0, 0, 0], [0, 0, 0]],
  [1.9, [0, 0, 0], [0, 26, 0]],
  [3.2, [0, 26, 0], [0, 26, 0]],
  [4.8, [30, 0, 0], [-30, 0, 0]],
  [6.4, [0, -14, 0], [0, -14, 0]],
  [7.8, [0, 14, 0], [0, 14, 0]],
  [9.0, [0, 14, -40], [0, 14, 40]],
  [10.2, [0, 14, 0], [0, 14, 0]],
  [11.8, [0, 14, 0], [0, 56, 0]],
  [13.0, [0, 14, 0], [0, 56, 0]],
  [14.8, [0, 8, 0], [-14, 8, 0]],
];
const SECONDS = 16;
const smooth = (k) => k * k * (3 - 2 * k);
function held(t) {
  if (t <= KEYS[0][0]) return KEYS[0].slice(1);
  const i = KEYS.findIndex((key) => key[0] > t);
  if (i < 0) return KEYS.at(-1).slice(1);
  const [from, to] = [KEYS[i - 1], KEYS[i]], k = smooth((t - from[0]) / (to[0] - from[0]));
  return [1, 2].map((p) => from[p].map((v, j) => v + (to[p][j] - v) * k));
}
const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
const about = (axis, degrees) => { const h = degrees * Math.PI / 360, q = [0, 0, 0, Math.cos(h)]; q[axis] = Math.sin(h); return q; };
const quaternion = ([left, up, roll]) => mul(mul(about(2, left), about(0, up)), about(1, roll));  // 폰의 축: x 오른쪽, y 위쪽 끝, z 화면

// SensorStream 의 IMU 메시지 (iphone-srf/simulator/sensor_stream_messages.hpp 와 같은 꼴)
const vi = (v) => { v = BigInt(v); const o = []; while (v > 127n) o.push(Number(v & 127n) | 128), v >>= 7n; return Buffer.from([...o, Number(v)]); };
const bytes = (f, b) => Buffer.concat([vi(f << 3 | 2), vi(b.length), b]);
const reals = (xs) => Buffer.concat(xs.flatMap((x, i) => { if (!x) return []; const b = Buffer.alloc(4); b.writeFloatLE(x); return [vi((i + 1) << 3 | 5), b]; }));
let sent = 0;
function imu(q) {
  const m = bytes(1, Buffer.concat([vi(1 << 3), vi(BigInt(Date.now()) * 1000000n), bytes(4, reals(q)), bytes(2, reals([.001, .001, .001])), bytes(3, reals([.001, .001, .001]))])), head = Buffer.alloc(13);
  head.writeUInt32BE(++sent, 0); head.writeUInt8(1, 8); head.writeUInt32BE(m.length, 9);
  return Buffer.concat([head, m]);
}
const phones = await Promise.all(ports.split(',').map((port) => new Promise((ok, no) => { const s = connect(+port, '127.0.0.1', () => ok(s)); s.on('error', no); })));
let pose = () => [[0, 0, 0], [0, 0, 0]];
const sending = setInterval(() => pose().forEach((p, i) => phones[i].write(imu(quaternion(p)))), 20);

const { outputFiles: [{ text: code }] } = await build({ stdin: { contents: "export { ArmScene } from './ArmScene.ts'; export { ArmWays, NO_WAY } from './ArmWays.ts';", loader: 'ts', resolveDir: front }, bundle: true, format: 'esm', write: false, plugins: [{ name: 'viz', setup(b) { b.onResolve({ filter: /^srf-viz\// }, ({ path }) => ({ path: '/' + path.slice(8) + '.js', external: true })); } }] });
const browser = await chromium.launch({ channel: process.env.CHROME ?? 'chrome', args: ['--ignore-gpu-blocklist', '--enable-gpu'] }).catch(() => chromium.launch());
const page = await (await browser.newContext({ viewport: { width: +W, height: +H }, deviceScaleFactor: DPR, locale: 'en-US' })).newPage();
page.on('pageerror', (e) => console.log('page:', e.message));
await page.addInitScript(() => { window.film = {}; });
await page.route('**/film_scene.js', (route) => route.fulfill({ contentType: 'text/javascript', body: code }));
await page.route(/openarm\.js/, (route) => route.request().url().includes('film') ? route.continue() : route.fulfill({ contentType: 'text/javascript', body: "import { plugins as p } from '" + new URL(route.request().url()).pathname + "?film'; export const plugins = Object.fromEntries(Object.entries(p).map(([k, f]) => [k, (host, entry) => { window.film.host = host; return f(host, entry); }]));" }));
await page.goto(url);
await page.waitForFunction(() => film.host?.latest('robot_description') && film.host.latest('joint_states'), null, { timeout: 30000 });

// 켜고 앞을 가르친다: 가만히, 30° 들었다가, 내린다
await page.evaluate(() => { film.step = {}; film.host.onTopic('diagnostics', (m) => { const s = m.status.find((x) => x.name === 'iPhone arm teleop'); if (s) film.said = s.message, film.step = Object.fromEntries(s.values.map((v) => [v.key, v.value])); }); });
const answer = await page.evaluate(() => film.host.rpc('teleop/start'));
if (answer.error) throw new Error(answer.error);
const step = (name) => page.waitForFunction((n) => ['iphone_left', 'iphone_right'].every((p) => film.step[p + '/calibration'] === n), name, { timeout: 30000 });
await step('raise');
const began = Date.now();
pose = () => { const s = (Date.now() - began) / 1000, up = s < 1 ? 35 * smooth(s) : s < 1.5 ? 35 : s < 2.5 ? 35 * (1 - smooth(s - 1.5)) : 0; return [[0, up, 0], [0, up, 0]]; };
await step('done');
await page.waitForTimeout(1200);

await page.evaluate(() => {
  const host = film.host, t0 = performance.now(), now = () => (performance.now() - t0) / 1000, log = film.log = { joints: [], pose: { left: [], right: [] }, target: { left: [], right: [] }, no: [], phone: { left: [], right: [] } };
  host.onTopic('joint_states', (m) => log.joints.push([now(), m.names, m.positions]));
  host.onTopic('diagnostics', () => log.no.push([now(), { left: film.step['iphone_left/unreachable'], right: film.step['iphone_right/unreachable'] }]));
  for (const side of ['left', 'right']) {
    host.onTopic('iphone_' + side + '/target_pose', (m) => log.pose[side].push([now(), m.pose]));
    host.onTopic('iphone_' + side + '/target_joint_states', (m) => log.target[side].push([now(), m.names, m.positions]));
    host.onTopic('iphone_' + side + '/imu/data', (m) => log.phone[side].push([now(), m.orientation]));
  }
});
const t0 = Date.now();
pose = () => held((Date.now() - t0) / 1000);
await page.waitForTimeout(SECONDS * 1000 + 300);
const said = await page.evaluate(() => film.said);
await page.evaluate(() => film.host.rpc('teleop/stop'));
clearInterval(sending); phones.forEach((s) => s.destroy());
const log = await page.evaluate(() => film.log);
writeFileSync(out + '/log.json', JSON.stringify(log));
console.log('recorded', log.joints.length, 'states', log.pose.right.length, 'goals', log.phone.right.length, 'imu;', said, JSON.stringify([...new Set(log.no.map((n) => JSON.stringify(n[1])))]));

await page.evaluate(async () => {
  const { ArmScene, ArmWays, NO_WAY } = await import('/film_scene.js'), real = film.host, log = film.log, tall = innerHeight > innerWidth;
  const COLORS = { left: '#ffb347', right: '#4fc3f7' };
  const scene = new ArmScene(tall ? { yaw: -1.05, pitch: 1.05, distance: 1.12, tx: 0.14, ty: 0, tz: 0.36 } : { yaw: -1.05, pitch: 1.05, distance: 0.98, tx: 0.14, ty: 0, tz: 0.5 }), { canvas, context: g } = scene;
  Object.assign(canvas.style, { position: 'fixed', inset: 0, zIndex: 99999, background: '#000' });
  document.body.append(canvas);
  let state = new Map();
  const host = { latest: (n) => n === 'joint_states' ? { names: [...state.keys()], positions: [...state.values()] } : real.latest(n), urdfTransforms: (q) => real.urdfTransforms(q ?? state), urdfVisuals: (t) => real.urdfVisuals(t ?? real.urdfTransforms(state)) };
  const ways = new ArmWays(scene, host);
  /** 앞뒤의 기록과 그 사이 */
  const at = (list, t) => { let i = list.findIndex((x) => x[0] > t); if (i < 0) i = list.length - 1; i = Math.max(1, i); const [a, b] = [list[i - 1], list[i]]; return [a, b, Math.max(0, Math.min(1, (t - a[0]) / (b[0] - a[0] || 1)))]; };
  const mix = (a, b, k) => a + (b - a) * k;
  const joints = (list, t) => { const [a, b, k] = at(list, t); return new Map(a[1].map((n, i) => [n, mix(a[2][i], b[2][i], k)])); };
  const turn = (a, b, k) => { const s = a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w < 0 ? -1 : 1, q = ['x', 'y', 'z', 'w'].map((c) => mix(a[c], s * b[c], k)), n = Math.hypot(...q); return q.map((v) => v / n); };
  const spin = ([x, y, z, w], [a, b, c]) => { const u = 2 * (y * c - z * b), v = 2 * (z * a - x * c), r = 2 * (x * b - y * a); return [a + w * u + y * r - z * v, b + w * v + z * u - x * r, c + w * r + x * v - y * u]; };
  const linkAt = (links, side) => { const h = links.get('openarm_' + side + '_hand_tcp'); return [h[0][3], h[1][3], h[2][3]]; };

  /** 폰 하나: 둥근 판. 팔을 보는 카메라와 같은 쪽에서 본다 */
  const outline = (hw, hh, r) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([sx, sy], c) => Array.from({ length: 9 }, (_, i) => { const a = (c + i / 8) * Math.PI / 2; return [sx * (hw - r) + r * Math.cos(a), sy * (hh - r) + r * Math.sin(a)]; }));
  const body = outline(.5, 1.02, .16), glass = outline(.455, .975, .12), island = outline(.12, .035, .034).map(([x, y]) => [x, y + .87]), bump = outline(.2, .2, .08).map(([x, y]) => [x + .24, y + .74]);
  const phone = (q, cx, cy, size, color, lit) => {
    const { yaw, pitch } = scene.camera, c = Math.cos(yaw), s = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), D = 7;
    const see = (p) => { const [a, b, z] = spin(q, p), x = b, y = -a, rx = c * x + s * y, ry = c * y - s * x, d = D + ry * sp - z * cp; return [cx + rx * size * D / d, cy - (ry * cp + z * sp) * size * D / d]; };  // 폰의 앞 (y) = 로봇의 앞 (x)
    const face = (pts, z) => pts.map(([x, y]) => see([x, y, z]));
    const area = (p) => p.reduce((sum, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return sum + x * v - u * y; }, 0);
    const fill = (p, style) => { g.beginPath(); p.forEach(([x, y]) => g.lineTo(x, y)); g.closePath(); g.fillStyle = style; g.fill(); };
    const T = .055, top = face(body, T), bottom = face(body, -T), front = area(top) < 0;
    for (let i = 0; i < body.length; ++i) { const j = (i + 1) % body.length, quad = [bottom[i], bottom[j], top[j], top[i]]; if (area(quad) < 0) { const [a, b] = [body[i], body[j]], n = Math.atan2(b[1] - a[1], b[0] - a[0]), l = 120 + 50 * Math.sin(n + .8); fill(quad, 'rgb(' + [l, l + 4, l + 10].map(Math.round) + ')'); g.strokeStyle = g.fillStyle; g.lineWidth = .6; g.stroke(); } }
    if (front) {
      fill(top, '#0b0d10');
      const [ax, ay] = see([0, 1, T]), [bx, by] = see([0, -1, T]), light = g.createLinearGradient(ax, ay, bx, by);
      light.addColorStop(0, color); light.addColorStop(1, '#10151c');
      g.globalAlpha = lit; fill(face(glass, T), light); g.globalAlpha = 1;
      fill(face(island, T), '#000');
      g.lineCap = g.lineJoin = 'round'; g.strokeStyle = '#fff'; g.lineWidth = size * .07; g.beginPath(); for (const p of [[-.2, .22], [0, .44], [.2, .22]]) g.lineTo(...see([...p, T])); g.stroke(); g.beginPath(); for (const p of [[0, .42], [0, -.3]]) g.lineTo(...see([...p, T])); g.stroke(); g.lineCap = 'butt'; g.lineJoin = 'miter';
    } else {
      fill(bottom, '#8d929b'); fill(face(bump, -T), '#737881');
      for (const [x, y] of [[.16, .82], [.32, .74], [.16, .66]]) fill(face(Array.from({ length: 20 }, (_, i) => [x + .06 * Math.cos(i * Math.PI / 10), y + .06 * Math.sin(i * Math.PI / 10)]), -T), '#14171b');
    }
  };

  // 떠나는 순간에만 잠깐 (0.5 초 아래) 못 간다고 하는 것은 그리지 않는다: 빨강이 깜빡인다
  const stuck = (side, t) => { const is = ([, n]) => !!n[side] && n[side] !== '-', i = log.no.findLastIndex((n) => n[0] <= t); if (i < 0 || !is(log.no[i])) return false; let a = i, b = i; while (a > 0 && is(log.no[a - 1])) --a; while (b < log.no.length - 1 && is(log.no[b])) ++b; return log.no[b][0] - log.no[a][0] > .5; };
  film.at = (t) => {
    state = joints(log.joints, t);
    const camera = scene.camera; camera.yaw = -1.05 + .012 * (t - 8);
    scene.begin();
    const links = host.urdfTransforms();
    scene.parts(host.urdfVisuals());
    for (const side of ['left', 'right']) {
      const bad = stuck(side, t), color = bad ? 'rgb(' + NO_WAY + ')' : COLORS[side];
      if (bad && log.target[side].length > 1) ways.ghost(joints(log.target[side], t), links, NO_WAY);  // 갈 자세의 파란 그림은 뺀다: 무게로 처진 만큼 늘 겹쳐 보인다
      const [a, b, k] = at(log.pose[side], t), p = ['x', 'y', 'z'].map((c) => mix(a[1].position[c], b[1].position[c], k)), goal = scene.project(p), hand = scene.project(linkAt(links, side));
      if (goal && hand) { scene.line([hand, goal], color, 2.5); g.beginPath(); g.arc(goal.x, goal.y, 9, 0, 7); g.fillStyle = color; g.fill(); g.lineWidth = 2; g.strokeStyle = '#fff'; g.stroke(); }
      const [m, n, f] = at(log.phone[side], t), size = tall ? innerWidth * .15 : innerHeight * .17;
      phone(turn(m[1], n[1], f), innerWidth * (side === 'left' ? (tall ? .24 : .15) : (tall ? .76 : .85)), innerHeight * (tall ? .83 : .56), size, COLORS[side], .95);
    }
    const c = document.createElement('canvas'); c.width = canvas.width; c.height = canvas.height;
    const o = c.getContext('2d'), glow = o.createRadialGradient(c.width * .5, c.height * .46, 0, c.width * .5, c.height * .46, Math.min(c.width, c.height) * .85);  // 검은 팔이 검은 바탕에 묻히지 않게
    glow.addColorStop(0, '#39424d'); glow.addColorStop(.55, '#161a1f'); glow.addColorStop(1, '#000'); o.fillStyle = glow; o.fillRect(0, 0, c.width, c.height); o.drawImage(canvas, 0, 0);
    return c.toDataURL('image/jpeg', .95).split(',')[1];
  };
});
await page.evaluate(() => film.at(0));  // 처음 그릴 때 큰 메시 (.dae) 를 읽기 시작한다
await page.waitForTimeout(+(process.env.MESH_MS ?? 25000));
const times = only ? only.split(',').map(Number) : Array.from({ length: SECONDS * FPS }, (_, i) => i / FPS);
for (const [i, t] of times.entries()) writeFileSync(out + '/' + String(i).padStart(4, '0') + '.jpg', Buffer.from(await page.evaluate((t) => film.at(t), t), 'base64'));
console.log(times.length, 'frames');
await browser.close();
