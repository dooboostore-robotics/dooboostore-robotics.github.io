import { GlobalStyle } from '@/styles/GlobalStyle';

// 브라우저 안에서 srf 를 흉내 낸 작은 시뮬레이션 (진짜 srf 엔진은 돌지 않는다). examples/points-map-surface 를 본떴다.
// 왼쪽: 진실 — three.js 로 그린 월드 (방: TurtleBot, 마을: 드론). 오른쪽: srf-viz 웹 화면을 본뜬 뷰어 —
// 로봇이 라이다 · 깊이 카메라로 잰 것만 보인다 (2D 맵 · 색 있는 3D 점 지도 · 경로).
// 속성: mode="simple" (메인: 패널 없이 자율 탐색) | "full" (데모 페이지), scene="room" | "town".
type RGB = [number, number, number];
type Mat = (u: number, v: number) => RGB;
type Box = { x: number; y: number; w: number; d: number; h: number; side: Mat; top: Mat };
type Cyl = { x: number; y: number; r: number; h: number; mat: Mat };
type Ball = { x: number; y: number; z: number; r: number; mat: Mat };
type Roof = { x: number; y: number; w: number; d: number; base: number; rise: number; mat: Mat; wall: Mat }; // ridge along x
type World = { W: number; H: number; res: number; infl: number; voxel: number; ppm: number; floor: (x: number, y: number) => RGB; boxes: Box[]; cyls: Cyl[]; balls: Ball[]; roofs: Roof[]; start: [number, number, number]; sky: string; flies: boolean };

const tt = (en: string, ko: string) => '<span lang="en">' + en + '</span><span lang="ko">' + ko + '</span>';
const fract = (x: number) => x - Math.floor(x);
const hash = (a: number, b: number) => fract(Math.sin(a * 127.1 + b * 311.7) * 43758.5453);
const shade = (c: RGB, k: number): RGB => [c[0] * k, c[1] * k, c[2] * k];

// ── materials: (u, v) in metres on the surface → colour. The truth textures and the robot's point colours both come from here.
const M: Record<string, Mat> = {
  wood: (u, v) => { const row = Math.floor(v / 0.2), off = hash(row, 1) * 1.2, col = Math.floor((u + off) / 1.2), fu = fract((u + off) / 1.2), fv = fract(v / 0.2); if (fv < 0.05 || fu < 0.012) return [176, 128, 70]; const n = hash(row, col); return shade([238, 196, 128], 0.9 + n * 0.12 + 0.05 * Math.sin((u + off) * 30 + n * 20)); },
  tile: (u, v) => { const fu = fract(u / 0.4), fv = fract(v / 0.4); if (fu < 0.04 || fv < 0.04) return [196, 204, 214]; return (Math.floor(u / 0.4) + Math.floor(v / 0.4)) & 1 ? [92, 150, 222] : [242, 246, 250]; },
  brick: (u, v) => { const row = Math.floor(v / 0.085), off = row & 1 ? 0.125 : 0, fu = fract((u + off) / 0.25), fv = fract(v / 0.085); if (fu < 0.05 || fv < 0.14) return [214, 204, 190]; return shade([172, 72, 52], 0.82 + hash(row, Math.floor((u + off) / 0.25)) * 0.3); },
  plaster: (u, v) => {
    if (v < 0.1) return [36, 64, 148];
    const pu = fract(u / 2.2) * 2.2;
    if (pu > 0.8 && pu < 1.4 && v > 0.22 && v < 0.5) { if (pu < 0.84 || pu > 1.36 || v < 0.26 || v > 0.46) return [240, 190, 40]; return (Math.floor(pu / 0.06) + Math.floor(v / 0.05)) & 1 ? [220, 40, 40] : [250, 250, 250]; }
    return [246, 238, 218];
  },
  crate: (u, v) => { const fu = fract(u / 0.4), fv = fract(v / 0.4); if (fu < 0.08 || fu > 0.92 || fv < 0.08 || fv > 0.92) return [140, 92, 48]; return shade([196, 142, 84], 0.92 + 0.07 * Math.sin(u * 40)); },
  books: (u, v) => { if (fract(v / 0.3) < 0.1) return [120, 80, 45]; const pal: RGB[] = [[200, 60, 60], [60, 120, 200], [240, 190, 50], [70, 160, 90], [150, 80, 170], [240, 240, 235], [230, 120, 40]]; return pal[Math.floor(hash(Math.floor(u / 0.045), Math.floor(v / 0.3)) * pal.length)]; },
  fabric: (u, v) => shade([70, 110, 170], 0.9 + hash(Math.floor(u / 0.03), Math.floor(v / 0.03)) * 0.15),
  pole: (u, v) => fract((v + u * 0.6) / 0.2) < 0.5 ? [220, 40, 40] : [248, 248, 248],
  concrete: (u, v) => shade([176, 178, 182], 0.95 + hash(Math.floor(u / 0.1), Math.floor(v / 0.1)) * 0.08),
  grass: (u, v) => shade([84, 170, 70], 0.82 + hash(Math.floor(u / 0.08), Math.floor(v / 0.08)) * 0.32),
  asphalt: (u, v) => shade([96, 98, 104], 0.88 + hash(Math.floor(u / 0.06), Math.floor(v / 0.06)) * 0.2),
  slab: (u, v) => { const fu = fract(u / 0.3), fv = fract(v / 0.3); return fu < 0.05 || fv < 0.05 ? [160, 160, 160] : [206, 206, 200]; },
  roof: (u, v) => { const row = Math.floor(v / 0.15), off = row & 1 ? 0.1 : 0, fu = fract((u + off) / 0.2), fv = fract(v / 0.15); if (fu < 0.06 || fv < 0.1) return [150, 45, 30]; return shade([226, 92, 60], 0.86 + hash(row, Math.floor((u + off) / 0.2)) * 0.22); },
  facade: (u, v) => { const fu = fract(u / 0.6), fv = fract(v / 0.7); if (fu > 0.18 && fu < 0.82 && fv > 0.25 && fv < 0.85) return hash(Math.floor(u / 0.6), Math.floor(v / 0.7)) > 0.6 ? [250, 214, 90] : [66, 120, 196]; return [214, 218, 222]; },
  housewall: (u, v) => { const fu = fract(u / 1.2); if (v > 0.35 && v < 0.8 && fu > 0.35 && fu < 0.65) return fu < 0.38 || fu > 0.62 || v < 0.38 || v > 0.77 ? [250, 250, 250] : [80, 130, 190]; return [248, 226, 196]; },
  trunk: (u, v) => shade([110, 78, 50], 0.9 + hash(Math.floor(u / 0.05), Math.floor(v / 0.05)) * 0.15),
  leaves: (u, v) => shade([60, 140, 60], 0.75 + hash(Math.floor(u / 0.1), Math.floor(v / 0.1)) * 0.4),
  roofTop: () => [120, 124, 130],
};

const wallBox = (x1: number, y1: number, x2: number, y2: number, side: Mat, h = 0.6, t = 0.1): Box => x1 === x2
  ? { x: x1 - t / 2, y: Math.min(y1, y2), w: t, d: Math.abs(y2 - y1), h, side, top: M.concrete }
  : { x: Math.min(x1, x2), y: y1 - t / 2, w: Math.abs(x2 - x1), d: t, h, side, top: M.concrete };

const makeRoom = (): World => {
  const W = 8, H = 6;
  return {
    W, H, res: 0.05, infl: 5, voxel: 0.05, ppm: 64, start: [1.6, 3.0, 0], sky: '#dfe5ea', flies: false,
    floor: (x, y) => {
      const r = Math.hypot(x - 5.2, y - 2.4);
      if (r < 0.7) return r < 0.15 ? [220, 40, 40] : r < 0.32 ? [248, 248, 240] : r < 0.48 ? [220, 40, 40] : r < 0.6 ? [248, 248, 240] : [40, 70, 190];
      if (x > 0.25 && x < 1.05 && y > 0.2 && y < 0.75) return fract((x + y) / 0.25) < 0.5 ? [245, 200, 20] : [40, 40, 40];
      return x > 3 && y < 3.8 ? M.tile(x, y) : M.wood(x, y);
    },
    boxes: [
      wallBox(-0.05, 0, W + 0.05, 0, M.brick), wallBox(-0.05, H, W + 0.05, H, M.brick), wallBox(0, 0, 0, H, M.brick), wallBox(W, 0, W, H, M.brick),
      wallBox(3, 0, 3, 2.1, M.plaster, 0.6, 0.08), wallBox(3, 3.1, 3, H, M.plaster, 0.6, 0.08), wallBox(5.4, 3.8, W, 3.8, M.plaster, 0.6, 0.08), wallBox(3, 3.8, 4.3, 3.8, M.plaster, 0.6, 0.08),
      { x: 0.9, y: 4.3, w: 0.8, d: 0.8, h: 0.5, side: M.crate, top: M.crate },
      { x: 1.2, y: 0.9, w: 0.5, d: 1.1, h: 0.9, side: M.books, top: M.wood },
      { x: 4.3, y: 1.2, w: 0.6, d: 0.6, h: 0.4, side: M.crate, top: M.crate },
      { x: 6.4, y: 1.5, w: 0.9, d: 0.5, h: 0.45, side: M.fabric, top: M.fabric },
      { x: 6.6, y: 4.6, w: 0.7, d: 0.7, h: 0.55, side: M.crate, top: M.crate },
    ],
    cyls: [{ x: 4.7, y: 4.9, r: 0.07, h: 1.1, mat: M.pole }, { x: 7.5, y: 0.5, r: 0.17, h: 0.32, mat: M.concrete }],
    balls: [{ x: 7.5, y: 0.5, z: 0.56, r: 0.27, mat: M.leaves }],
    roofs: [],
  };
};

const makeTown = (): World => {
  const W = 14, H = 14;
  const house = (x: number, y: number, w: number, d: number): [Box, Roof] => [{ x, y, w, d, h: 1.1, side: M.housewall, top: M.housewall }, { x: x - 0.1, y: y - 0.1, w: w + 0.2, d: d + 0.2, base: 1.1, rise: 0.8, mat: M.roof, wall: M.housewall }];
  const hs = [house(0.8, 0.8, 3, 2.2), house(9.8, 1.0, 3, 2.4), house(1.0, 10.4, 3, 2.2)];
  const trees: Array<[number, number]> = [[3.0, 8.9], [4.9, 12.8], [12.6, 8.9], [8.9, 12.6], [5.2, 1.3], [12.9, 4.6], [0.9, 4.8]];
  return {
    W, H, res: 0.1, infl: 3, voxel: 0.1, ppm: 40, start: [7.0, 7.0, 2.4], sky: '#cfe3f3', flies: true,
    floor: (x, y) => {
      const inH = y > 6.2 && y < 7.8, inV = x > 6.2 && x < 7.8;
      if (inH || inV) {
        if (inH && !inV) { if (Math.abs(y - 7) < 0.04 && fract(x / 0.8) < 0.5) return [250, 210, 40]; if (Math.abs(y - 6.3) < 0.03 || Math.abs(y - 7.7) < 0.03) return [240, 240, 240]; if (((x > 5.5 && x < 6.1) || (x > 7.9 && x < 8.5)) && fract(y / 0.3) < 0.5) return [240, 240, 240]; }
        if (inV && !inH) { if (Math.abs(x - 7) < 0.04 && fract(y / 0.8) < 0.5) return [250, 210, 40]; if (Math.abs(x - 6.3) < 0.03 || Math.abs(x - 7.7) < 0.03) return [240, 240, 240]; if (((y > 5.5 && y < 6.1) || (y > 7.9 && y < 8.5)) && fract(x / 0.3) < 0.5) return [240, 240, 240]; }
        return M.asphalt(x, y);
      }
      if ((y > 5.9 && y < 8.1) || (x > 5.9 && x < 8.1)) return M.slab(x, y);
      return M.grass(x, y);
    },
    boxes: [
      ...hs.map((h) => h[0]),
      { x: 4.0, y: 3.0, w: 1.6, d: 1.6, h: 3.5, side: M.facade, top: M.roofTop },
      { x: 8.6, y: 3.8, w: 1.8, d: 1.8, h: 6, side: M.facade, top: M.roofTop },
      { x: 9.4, y: 9.4, w: 2.4, d: 2.4, h: 5, side: M.facade, top: M.roofTop },
    ],
    cyls: trees.map(([x, y]) => ({ x, y, r: 0.08, h: 0.9, mat: M.trunk })),
    balls: trees.map(([x, y]) => ({ x, y, z: 1.25, r: 0.48, mat: M.leaves })),
    roofs: hs.map((h) => h[1]),
  };
};

// ── ray cast against the world (exact: ground, boxes, cylinders, balls, gable roofs) → distance and surface colour
function cast(wd: World, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, maxT: number): { t: number; c: RGB } | null {
  let bt = maxT, bc: RGB | null = null;
  if (dz < -1e-6) { const t = -oz / dz; if (t > 0 && t < bt) { const x = ox + dx * t, y = oy + dy * t; if (x >= 0 && y >= 0 && x <= wd.W && y <= wd.H) { bt = t; bc = wd.floor(x, y); } } }
  for (const b of wd.boxes) {
    let t0 = -Infinity, t1 = Infinity, ax = -1;
    const lo = [b.x, b.y, 0], hi = [b.x + b.w, b.y + b.d, b.h], o = [ox, oy, oz], d = [dx, dy, dz];
    let miss = false;
    for (let a = 0; a < 3; a++) {
      if (Math.abs(d[a]) < 1e-9) { if (o[a] < lo[a] || o[a] > hi[a]) { miss = true; break; } continue; }
      let ta = (lo[a] - o[a]) / d[a], tb = (hi[a] - o[a]) / d[a];
      if (ta > tb) { const s = ta; ta = tb; tb = s; }
      if (ta > t0) { t0 = ta; ax = a; }
      if (tb < t1) t1 = tb;
    }
    if (miss || t0 > t1 || t0 <= 1e-4 || t0 >= bt) continue;
    const x = ox + dx * t0, y = oy + dy * t0, z = oz + dz * t0;
    bt = t0; bc = ax === 2 ? b.top(x - b.x, y - b.y) : ax === 0 ? b.side(y - b.y, z) : b.side(x - b.x, z);
  }
  for (const c of wd.cyls) {
    const px = ox - c.x, py = oy - c.y, A = dx * dx + dy * dy, B = 2 * (px * dx + py * dy), C = px * px + py * py - c.r * c.r, D = B * B - 4 * A * C;
    if (A > 1e-9 && D >= 0) { const t = (-B - Math.sqrt(D)) / (2 * A), z = oz + dz * t; if (t > 1e-4 && t < bt && z >= 0 && z <= c.h) { bt = t; bc = c.mat(Math.atan2(py + dy * t, px + dx * t) * c.r, z); } }
    if (dz < -1e-6) { const t = (c.h - oz) / dz; if (t > 1e-4 && t < bt && Math.hypot(px + dx * t, py + dy * t) < c.r) { bt = t; bc = c.mat(px + dx * t, py + dy * t); } }
  }
  for (const s of wd.balls) {
    const px = ox - s.x, py = oy - s.y, pz = oz - s.z, B = px * dx + py * dy + pz * dz, C = px * px + py * py + pz * pz - s.r * s.r, D = B * B - C;
    if (D >= 0) { const t = -B - Math.sqrt(D); if (t > 1e-4 && t < bt) { bt = t; bc = s.mat(Math.atan2(py + dy * t, px + dx * t) * s.r, oz + dz * t); } }
  }
  for (const r of wd.roofs) {
    const k = r.rise / (r.d / 2), y0 = r.y, y1 = r.y + r.d, cy = y0 + r.d / 2, x0 = r.x, x1 = r.x + r.w;
    const den1 = dz - k * dy, den2 = dz + k * dy;
    if (Math.abs(den1) > 1e-9) { const t = (r.base + k * (oy - y0) - oz) / den1, x = ox + dx * t, y = oy + dy * t; if (t > 1e-4 && t < bt && x >= x0 && x <= x1 && y >= y0 && y <= cy) { bt = t; bc = r.mat(x - x0, (y - y0) * 1.3); } }
    if (Math.abs(den2) > 1e-9) { const t = (r.base + k * (y1 - oy) - oz) / den2, x = ox + dx * t, y = oy + dy * t; if (t > 1e-4 && t < bt && x >= x0 && x <= x1 && y >= cy && y <= y1) { bt = t; bc = r.mat(x - x0, (y1 - y) * 1.3); } }
    if (Math.abs(dx) > 1e-9) for (const xg of [x0, x1]) {
      const t = (xg - ox) / dx, y = oy + dy * t, z = oz + dz * t;
      if (t > 1e-4 && t < bt && y >= y0 && y <= y1 && z >= r.base && z <= r.base + k * (r.d / 2 - Math.abs(y - cy))) { bt = t; bc = r.wall(y - y0, z); }
    }
  }
  return bc ? { t: bt, c: bc } : null;
}

// does a sphere of radius rad at (x, y, z) touch anything solid?
function collides(wd: World, x: number, y: number, z: number, rad: number): boolean {
  if (x < rad || y < rad || x > wd.W - rad || y > wd.H - rad) return true;
  for (const b of wd.boxes) { const ddx = Math.max(b.x - x, 0, x - b.x - b.w), ddy = Math.max(b.y - y, 0, y - b.y - b.d), ddz = Math.max(-z, 0, z - b.h); if (ddx * ddx + ddy * ddy + ddz * ddz < rad * rad) return true; }
  for (const c of wd.cyls) if (Math.hypot(x - c.x, y - c.y) < c.r + rad && z < c.h + rad) return true;
  for (const s of wd.balls) if (Math.hypot(x - s.x, y - s.y, z - s.z) < s.r + rad) return true;
  for (const r of wd.roofs) if (x > r.x - rad && x < r.x + r.w + rad && y > r.y - rad && y < r.y + r.d + rad && z < r.base + r.rise * Math.max(0, 1 - Math.abs(y - r.y - r.d / 2) / (r.d / 2)) + rad) return true;
  return false;
}

// A* on the 2D grid. occ(n): cell n is an obstacle (grown by infl cells); unknown cells are passable, a little dearer.
function plan(wd: World, lo: Float32Array, occ: (n: number) => boolean, sx: number, sy: number, gx: number, gy: number): Array<[number, number]> | null {
  const GW = Math.round(wd.W / wd.res), GH = Math.round(wd.H / wd.res), R = wd.res, I = wd.infl;
  const blocked = new Uint8Array(GW * GH);
  for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) if (occ(j * GW + i))
    for (let dj = -I; dj <= I; dj++) for (let di = -I; di <= I; di++) { const a = i + di, b = j + dj; if (a >= 0 && b >= 0 && a < GW && b < GH && di * di + dj * dj <= I * I) blocked[b * GW + a] = 1; }
  const cell = (x: number, y: number) => Math.min(GH - 1, Math.max(0, Math.floor(y / R))) * GW + Math.min(GW - 1, Math.max(0, Math.floor(x / R)));
  const s = cell(sx, sy), g = cell(gx, gy);
  if (blocked[g]) return null;
  // the robot may stand inside the grown obstacles (it brushed one): clear around it so it can still leave
  const si = s % GW, sj = (s - si) / GW;
  for (let dj = -I; dj <= I; dj++) for (let di = -I; di <= I; di++) { const a = si + di, b = sj + dj; if (a >= 0 && b >= 0 && a < GW && b < GH && !occ(b * GW + a)) blocked[b * GW + a] = 0; }
  const gs = new Float32Array(GW * GH).fill(Infinity), from = new Int32Array(GW * GH).fill(-1), done = new Uint8Array(GW * GH);
  const heap: Array<[number, number]> = [];
  const push = (f: number, n: number) => { heap.push([f, n]); let k = heap.length - 1; while (k > 0) { const p = (k - 1) >> 1; if (heap[p][0] <= heap[k][0]) break; [heap[p], heap[k]] = [heap[k], heap[p]]; k = p; } };
  const pop = () => { const top = heap[0], last = heap.pop()!; if (heap.length) { heap[0] = last; let k = 0; for (;;) { const l = 2 * k + 1, r = l + 1; let m = k; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (r < heap.length && heap[r][0] < heap[m][0]) m = r; if (m === k) break; [heap[m], heap[k]] = [heap[k], heap[m]]; k = m; } } return top[1]; };
  const hx = (n: number) => Math.hypot(n % GW - g % GW, Math.floor(n / GW) - Math.floor(g / GW));
  gs[s] = 0; push(hx(s), s);
  while (heap.length) {
    const n = pop();
    if (done[n]) continue;
    done[n] = 1;
    if (n === g) break;
    const ni = n % GW, nj = (n - ni) / GW;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue;
      const a = ni + di, b = nj + dj;
      if (a < 0 || b < 0 || a >= GW || b >= GH) continue;
      const m = b * GW + a;
      if (blocked[m] || done[m]) continue;
      const c = gs[n] + (di && dj ? 1.414 : 1) + (Math.abs(lo[m]) < 0.1 ? 0.4 : 0);
      if (c < gs[m]) { gs[m] = c; from[m] = n; push(c + hx(m), m); }
    }
  }
  if (!done[g]) return null;
  const path: Array<[number, number]> = [];
  for (let n = g; n !== -1; n = from[n]) path.push([(n % GW + 0.5) * R, (Math.floor(n / GW) + 0.5) * R]);
  return path.reverse();
}

let threeLoad: Promise<[any, any]> | null = null;
const loadThree = () => threeLoad ??= Promise.all([import('three'), import('three/examples/jsm/controls/OrbitControls.js')]);
const MAXP = 160000, RAD = 0.17, RANGE = 3.5, RAYS = 360;

export default (w: Window) => {
  const tagName = 'srf-sim-demo';
  if (w.customElements.get(tagName)) return tagName;

  class SimDemo extends w.HTMLElement {
    private stopAll: Array<() => void> = [];

    connectedCallback() {
      if (!this.shadowRoot) this.attachShadow({ mode: 'open' });
      this.start();
    }

    disconnectedCallback() { this.stop(); }

    private stop() { this.stopAll.forEach((f) => f()); this.stopAll = []; }

    private start() {
      this.stop();
      const full = this.getAttribute('mode') === 'full';
      const wd = this.getAttribute('scene') === 'town' ? makeTown() : makeRoom();
      const flies = wd.flies, LWIN = flies ? 2.5 : 1.5;
      const root = this.shadowRoot!;
      const disp = (k: string, sw: string, en: string, ko: string, on = true) => '<label><input type="checkbox" data-show="' + k + '"' + (on ? ' checked' : '') + '><i class="sw" style="background:' + sw + '"></i>' + tt(en, ko) + '</label>';
      const topic = (n: string, type: string, hz: string) => '<div class="tp"><b>' + n + '</b><span>' + type + '</span><em data-hz="' + n + '">' + hz + '</em></div>';
      const pad = '<div class="padwrap"><div class="holdhint">' + tt('Hold to move', '누르는 동안 움직여요') + '</div><div class="pad">' + (flies ? '<button data-k="rise" class="alt">' + tt('▲ up', '▲ 상승') + '</button>' : '') + '<button data-k="up" aria-label="forward">↑</button>' + (flies ? '<button data-k="sink" class="alt">' + tt('▼ down', '▼ 하강') + '</button>' : '') + '<button data-k="left" aria-label="left">←</button><button data-k="stop" class="stop">STOP</button><button data-k="right" aria-label="right">→</button><button data-k="down" aria-label="back">↓</button></div></div>';
      const robotName = flies ? 'drone1' : 'tb1';
      root.innerHTML = '<style>' + GlobalStyle + STYLE + '</style>' +
        '<div class="scenes"><button data-scene="room"' + (flies ? '' : ' class="on"') + '><i class="fa-solid fa-robot"></i>' + (full ? tt('TurtleBot · room — lidar + depth camera', 'TurtleBot · 방 — 라이다 + 깊이 카메라') : tt('TurtleBot · room', 'TurtleBot · 방')) + '</button><button data-scene="town"' + (flies ? ' class="on"' : '') + '><i class="fa-solid fa-helicopter"></i>' + (full ? tt('Drone · town — depth camera only', '드론 · 마을 — 깊이 카메라만') : tt('Drone · town', '드론 · 마을')) + '</button></div>' +
        '<div class="demo ' + (full ? 'full' : 'simple') + '" tabindex="0">' +
        '<div class="truth"><div class="tbar"><i class="fa-solid fa-cube"></i>' + tt('Simulator — the truth', '시뮬레이터 — 진실') + '<span class="tip">' + tt('drag to orbit · wheel zoom', '드래그 회전 · 휠 확대') + '</span></div><div class="stage"><div class="loading">' + tt('loading 3D…', '3D 불러오는 중…') + '</div></div></div>' +
        '<div class="vz">' +
        '<div class="vtop"><b class="brand">srf web</b><span class="ok">websocket</span><span class="ok">' + robotName + '</span>' +
        '<span class="sp"></span><button class="vbtn" data-act="fit">Fit</button><label class="vchk"><input type="checkbox" data-act="follow">follow robot</label><span class="xy"></span></div>' +
        '<div class="vbody">' +
        (full ? '<div class="vleft"><div class="ph">DISPLAYS</div><div class="dl">' +
          disp('grid', '#3a4250', 'Grid', 'Grid') + disp('map', '#a4acb6', 'Map', 'Map') + disp('surface', 'linear-gradient(90deg,#e9c58a,#5c96de,#d8473c)', 'Map surface (3D)', 'Map surface (3D 점 지도)') + (flies ? '' : disp('scan', '#ff4d4d', 'Laser scan', 'Laser scan')) + disp('trail', '#ffffff', 'Robot trail', 'Robot trail (지나온 길)') + disp('plan', '#ff5a4f', 'Plan', 'Plan') + disp('cost', 'linear-gradient(90deg,#0000ff,#ff0000,#00ffff,#ff00ff)', 'Global costmap', 'Global costmap', false) + disp('lcost', 'linear-gradient(90deg,#0000ff,#ff0000,#00ffff,#ff00ff)', 'Local costmap', 'Local costmap', false) + disp('robot', '#6fe3a1', 'Robot model', 'Robot model') +
          '</div><div class="ph">TOPICS</div><div class="tl">' +
          (flies ? '' : topic('scan', 'LaserScan', '10.0')) + topic('camera/depth/points', 'PointCloud2', '4.0') + topic('map', 'OccupancyGrid', '2.0') + topic('map_surface', 'PointCloud2', '1.0') + topic('global_costmap/costmap', 'OccupancyGrid', '1.0') + topic('local_costmap/costmap', 'OccupancyGrid', '5.0') + topic('odom', 'Odometry', '30.0') + topic('cmd_vel', 'Twist', '-') + topic('plan', 'Path', '-') +
          '</div></div>' : '') +
        '<div class="vcenter"><div class="vtabs"><span data-view="2d">' + tt('2D map', '2D 맵') + '</span><span data-view="3d" class="on">' + tt('3D map', '3D 맵') + '</span></div><div class="vmap"><canvas class="viz"></canvas><div class="v3"></div>' + (full ? '' : pad) + '<div class="toast"></div></div><div class="vfoot"><span class="touch">' + tt('tap = goal · two fingers = camera · pad = drive', '탭 = 목표 · 두 손가락 = 카메라 · 패드 = 조종') + '</span><span class="mouse">' + (flies ? 'drag · wheel · click goal · WASD teleop · R/F up/down' : 'drag · wheel · click goal · WASD teleop') + '</span></div></div>' +
        (full ? '<div class="vright"><div class="rtabs"><span data-tab="teleop" class="on">' + (flies ? 'Teleop (drone)' : 'Teleop') + '</span><span data-tab="nav">Navigation</span><span data-tab="slam">SLAM / Map</span></div>' +
          '<div class="pnl" data-pnl="teleop"><div class="ph">TELEOP</div><label class="vchk"><input type="checkbox" checked disabled>' + robotName + '</label><div class="dim">' + tt('→ sends to ' + robotName, '→ ' + robotName + ' 에게 보낸다') + '</div>' +
          '<div class="sl"><span>speed</span><input type="range" min="0.1" max="' + (flies ? '1.2' : '0.5') + '" step="0.02" value="' + (flies ? '0.7' : '0.36') + '" data-sp="v"><em data-spv="v">' + (flies ? '0.70' : '0.36') + ' m/s</em></div>' +
          '<div class="sl"><span></span><input type="range" min="0.6" max="2.4" step="0.1" value="1.6" data-sp="w"><em data-spv="w">1.60 rad/s</em></div>' + pad +
          (flies ? '<div class="kv"><span>altitude</span><b data-v="alt">-</b></div>' : '') +
          '<button class="estop" data-k="stop">' + tt('Stop all (every robot)', '전체 정지 (붙은 모든 로봇)') + '</button></div>' +
          '<div class="pnl" data-pnl="nav" hidden><div class="ph">NAVIGATION</div><div class="kv"><span>goal</span><b data-v="goal">-</b><span>status</span><b data-v="nav">idle</b><span>plan</span><b data-v="plen">-</b></div>' +
          '<div class="dim">' + tt('Click the map to send a goal' + (flies ? ' at the current altitude.' : '.'), '지도를 누르면 목표를 보낸다' + (flies ? ' (지금 고도로).' : '.')) + '</div><div class="row"><button class="vbtn" data-act="auto">' + tt('Explore by itself', '스스로 탐색') + '</button><button class="vbtn" data-act="cancel">' + tt('Cancel goal', '목표 취소') + '</button><button class="vbtn" data-act="multi">' + tt('Multi-point', '여러 지점') + '</button></div></div>' +
          '<div class="pnl" data-pnl="slam" hidden><div class="ph">SLAM / MAP</div><div class="kv"><span>SLAM</span><b class="g">mapping</b><span>input</span><b>' + (flies ? 'points' : 'scan + points') + '</b><span>2D map</span><b data-v="known">-</b><span>3D points</span><b data-v="pts">-</b><span>voxel</span><b>' + wd.voxel * 100 + ' cm</b></div>' +
          '<div class="row"><button class="vbtn red" data-act="reset">' + tt('Clear the map', '지도 지우기') + '</button></div></div>' +
          '</div>' : '') +
        '</div></div></div>';

      const $ = <T extends Element>(q: string) => root.querySelector(q) as T;
      const $$ = <T extends Element>(q: string) => Array.from(root.querySelectorAll(q)) as T[];
      $$<HTMLElement>('[data-scene]').forEach((b) => b.addEventListener('click', () => { if (b.dataset.scene !== this.getAttribute('scene')) { this.setAttribute('scene', b.dataset.scene!); this.start(); } }));
      root.querySelectorAll('.truth, .vz').forEach((el) => el.addEventListener('contextmenu', (e) => { if ((e.target as HTMLElement).closest('.pad, .estop, canvas, .v3, .stage, .vbtn')) e.preventDefault(); }));
      const viz = $<HTMLCanvasElement>('canvas.viz');
      const vc = viz.getContext && viz.getContext('2d');
      if (!vc || typeof w.requestAnimationFrame !== 'function') return; // pre-render: markup only

      const GW = Math.round(wd.W / wd.res), GH = Math.round(wd.H / wd.res), R = wd.res;
      const show: Record<string, boolean> = { grid: true, map: true, surface: true, scan: true, trail: true, plan: true, cost: false, lcost: false, robot: true };
      const robot = { x: wd.start[0], y: wd.start[1], z: wd.start[2], th: 0, v: 0, w: 0 };
      let altGoal = robot.z;
      const speed = { v: flies ? 0.7 : 0.36, w: 1.6 };
      const lo = new Float32Array(GW * GH), hmax = new Float32Array(GW * GH);
      const occ = (n: number) => lo[n] > 0.6 && (!flies || hmax[n] > robot.z - 0.45);
      // 3D point map (voxels), kept in three.js coordinates: (x - W/2, z, -(y - H/2))
      const pPos = new Float32Array(MAXP * 3), pCol = new Float32Array(MAXP * 3), vox = new Map<number, number>();
      let pCount = 0, pDirty = true;
      let scan: number[] = [], scanAt = { x: robot.x, y: robot.y, th: 0 }, trail: Array<[number, number, number]> = [], path: Array<[number, number]> | null = null, goal: [number, number] | null = null;
      let auto = !full, multi = false, queue: Array<[number, number]> = [], follow = false, idle = 0, scanT = 0, camT = 0, planT = 0, stuckT = 0, lastD = 0, last = 0, backT = 0, navState = 'idle', view3 = true, visible = true, raf = 0;
      const keys = new Set<string>(), tried: Array<[number, number]> = [];
      // costmaps in RViz's "costmap" palette (as nav2 publishes them): free = clear, inflation decays blue -> red, inscribed = cyan, lethal = magenta.
      // Global covers the whole map, local only a rolling window around the robot; both use the same costs, the window is outlined on the 2D map.
      const cc = new Uint8Array(GW * GH), RGB: Array<[number, number, number]> = [];
      for (let c = 0; c < 256; c++) { const v = Math.min(98, c * 100 / 254); RGB.push(c >= 254 ? [255, 0, 255] : c >= 253 ? [0, 255, 255] : [Math.round(255 * v / 100), 0, Math.round(255 * (100 - v) / 100)]); }
      const fillCost = (d: Uint8ClampedArray, flip: boolean) => {
        if (!show.cost && !show.lcost) return;
        const I = wd.infl, hw = Math.round(LWIN / R), ci = Math.floor(robot.x / R), cj = Math.floor(robot.y / R);
        const ia = show.cost ? 0 : Math.max(0, ci - hw), ib = show.cost ? GW - 1 : Math.min(GW - 1, ci + hw), ja = show.cost ? 0 : Math.max(0, cj - hw), jb = show.cost ? GH - 1 : Math.min(GH - 1, cj + hw);
        cc.fill(0);
        for (let j = ja; j <= jb; j++) for (let i = ia; i <= ib; i++) if (occ(j * GW + i))
          for (let dj = -I; dj <= I; dj++) for (let di = -I; di <= I; di++) {
            const a = i + di, b = j + dj, q = di * di + dj * dj; if (a < ia || b < ja || a > ib || b > jb || q > I * I) continue;
            const dist = Math.sqrt(q) * R, c = q === 0 ? 254 : dist <= RAD ? 253 : Math.round(252 * Math.exp(-3 * (dist - RAD)));
            if (c > cc[b * GW + a]) cc[b * GW + a] = c;
          }
        for (let j = ja; j <= jb; j++) for (let i = ia; i <= ib; i++) { const c = cc[j * GW + i]; if (!c) continue; const o = ((flip ? GH - 1 - j : j) * GW + i) * 4, k = RGB[c]; d[o] = k[0]; d[o + 1] = k[1]; d[o + 2] = k[2]; d[o + 3] = 170; }
      };
      const mapImg = w.document.createElement('canvas'); mapImg.width = GW; mapImg.height = GH;
      const mc = mapImg.getContext('2d')!, img = mc.createImageData(GW, GH);
      const box = $<HTMLElement>('.demo');
      const view = { s: 60, cx: wd.W / 2, cy: wd.H / 2 };
      let truth: null | ((dt: number) => void) = null, viz3: null | (() => void) = null, goal3: null | ((cx: number, cy: number) => [number, number] | null) = null;

      const toast = (html: string) => { const t = $<HTMLElement>('.toast'); t.innerHTML = html; t.classList.add('on'); w.clearTimeout((t as any)._t); (t as any)._t = w.setTimeout(() => t.classList.remove('on'), 1800); };
      const setGoal = (g: [number, number] | null, byUser = false) => {
        goal = g; path = g ? plan(wd, lo, occ, robot.x, robot.y, g[0], g[1]) : null; stuckT = 0; lastD = Infinity;
        navState = g ? 'active' : 'idle';
        if (g && !path) { tried.push(g); goal = null; navState = 'no path'; if (byUser) toast(tt('No path: that spot is blocked', '경로 없음: 막힌 곳입니다')); }
      };
      const syncMulti = () => $$<HTMLElement>('[data-act="multi"]').forEach((b) => b.classList.toggle('on', multi));
      const syncAuto = () => $$<HTMLElement>('[data-act="auto"]').forEach((b) => b.classList.toggle('on', auto));
      const manual = () => { auto = false; queue.length = 0; setGoal(null); idle = 0; syncAuto(); };
      const cellOf = (x: number, y: number) => { const i = Math.floor(x / R), j = Math.floor(y / R); return i >= 0 && j >= 0 && i < GW && j < GH ? j * GW + i : -1; };

      const addPoint = (x: number, y: number, z: number, c: RGB) => {
        const v = wd.voxel, ix = Math.floor(x / v) + 512, iy = Math.floor(y / v) + 512, iz = Math.floor(z / v) + 512, key = ix + 2048 * (iy + 2048 * iz);
        if (vox.has(key) || pCount >= MAXP) return;
        vox.set(key, pCount);
        pPos.set([(ix - 512 + 0.5) * v - wd.W / 2, (iz - 512 + 0.5) * v, -((iy - 512 + 0.5) * v - wd.H / 2)], pCount * 3);
        pCol.set([c[0] / 255, c[1] / 255, c[2] / 255], pCount * 3);
        pCount++; pDirty = true;
      };
      // 2D lidar (TurtleBot): 360 rays at the lidar height, carve free cells, mark the hit
      const doScan = () => {
        scan = []; scanAt = { x: robot.x, y: robot.y, th: robot.th };
        for (let k = 0; k < RAYS; k++) {
          const a = robot.th + (k / RAYS) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
          const h = cast(wd, robot.x, robot.y, 0.18, ca, sa, 0, RANGE), d = h ? h.t + (Math.random() - 0.5) * 0.02 : RANGE;
          scan.push(d);
          for (let s = 0; s < d - R; s += R * 0.7) { const n = cellOf(robot.x + ca * s, robot.y + sa * s); if (n >= 0) lo[n] = Math.max(-4, lo[n] - 0.35); }
          if (h) { const n = cellOf(robot.x + ca * d, robot.y + sa * d); if (n >= 0) { lo[n] = Math.min(4, lo[n] + 0.9); hmax[n] = Math.max(hmax[n], 0.3); } }
        }
      };
      // depth camera: a grid of rays in the camera's view → coloured 3D points (the drone's 2D map comes from these too)
      const doCamera = () => {
        const nx = flies ? 48 : 40, ny = flies ? 32 : 26, hf = (flies ? 80 : 70) * Math.PI / 180, vf = (flies ? 60 : 50) * Math.PI / 180, tilt = flies ? -0.62 : -0.22, maxT = flies ? 7 : 4;
        const cz = flies ? robot.z - 0.05 : 0.22, cx = robot.x + Math.cos(robot.th) * 0.1, cy = robot.y + Math.sin(robot.th) * 0.1;
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
          const yaw = robot.th + ((i + Math.random()) / nx - 0.5) * hf, pitch = tilt + ((j + Math.random()) / ny - 0.5) * vf;
          const dx = Math.cos(pitch) * Math.cos(yaw), dy = Math.cos(pitch) * Math.sin(yaw), dz = Math.sin(pitch);
          const h = cast(wd, cx, cy, cz, dx, dy, dz, maxT);
          if (!h) continue;
          const x = cx + dx * h.t, y = cy + dy * h.t, z = cz + dz * h.t;
          addPoint(x, y, z, h.c);
          if (flies) {
            const n = cellOf(x, y); if (n < 0) continue;
            if (z < 0.12) lo[n] = Math.max(-4, lo[n] - 0.8);
            else if (z > 0.2) { lo[n] = Math.min(4, lo[n] + 0.9); hmax[n] = Math.max(hmax[n], z); }
          }
        }
      };
      const frontier = (): [number, number] | null => {
        let best: [number, number] | null = null, bestC = Infinity;
        const st = flies ? 1 : 2;
        for (let j = 1; j < GH - 1; j += st) for (let i = 1; i < GW - 1; i += st) {
          const n = j * GW + i;
          if (lo[n] > -0.5) continue;
          if (Math.abs(lo[n + 1]) > 0.05 && Math.abs(lo[n - 1]) > 0.05 && Math.abs(lo[n + GW]) > 0.05 && Math.abs(lo[n - GW]) > 0.05) continue;
          const x = (i + 0.5) * R, y = (j + 0.5) * R, d = Math.hypot(x - robot.x, y - robot.y);
          if (d < (flies ? 1.2 : 0.7) || tried.some(([a, b]) => Math.hypot(a - x, b - y) < 0.5)) continue;
          const c = d + Math.random() * 1.5;
          if (c < bestC) { bestC = c; best = [x, y]; }
        }
        return best;
      };

      const step = (dt: number) => {
        let v = 0, wz = 0;
        const held = ['up', 'down', 'left', 'right'].some((k) => keys.has(k));
        if (keys.has('rise')) altGoal = Math.min(4.5, altGoal + 0.8 * dt);
        if (keys.has('sink')) altGoal = Math.max(0.6, altGoal - 0.8 * dt);
        if (held) {
          if (keys.has('up')) v += speed.v; if (keys.has('down')) v -= speed.v * 0.7;
          if (keys.has('left')) wz += speed.w; if (keys.has('right')) wz -= speed.w;
        } else if (goal && path) {
          let tx = goal[0], ty = goal[1];
          for (const p of path) if (Math.hypot(p[0] - robot.x, p[1] - robot.y) > (flies ? 0.5 : 0.25)) { tx = p[0]; ty = p[1]; break; }
          const want = Math.atan2(ty - robot.y, tx - robot.x), err = Math.atan2(Math.sin(want - robot.th), Math.cos(want - robot.th));
          wz = Math.max(-2, Math.min(2, 3 * err));
          const vmax = flies ? 0.8 : 0.36;
          v = Math.abs(err) > 0.7 ? 0 : vmax * (1 - Math.abs(err) / 0.7 * 0.6);
          if (backT > 0) { backT -= dt; v = -0.15; wz = 0; } // bumped something: back off a little, then go on
          const d = Math.hypot(goal[0] - robot.x, goal[1] - robot.y);
          if (d < (flies ? 0.25 : 0.15)) { const nx = queue.shift(); setGoal(nx ?? null); if (!nx) navState = 'reached'; }
          else {
            stuckT = d < lastD - 0.05 ? 0 : stuckT + dt;
            if (d < lastD - 0.05) lastD = d;
            if (stuckT > 4) { tried.push(goal); const nx = queue.shift(); setGoal(nx ?? null); if (!nx) navState = 'aborted'; }
          }
        }
        robot.v += (v - robot.v) * Math.min(1, dt * (flies ? 3 : 8)); robot.w += (wz - robot.w) * Math.min(1, dt * 10);
        robot.th += robot.w * dt;
        const rad = flies ? 0.22 : RAD, bz = flies ? robot.z : 0.1;
        const nx = robot.x + Math.cos(robot.th) * robot.v * dt, ny = robot.y + Math.sin(robot.th) * robot.v * dt;
        if (!collides(wd, nx, ny, bz, rad) || collides(wd, robot.x, robot.y, bz, rad)) { robot.x = nx; robot.y = ny; } else { robot.v = 0; if (goal && !held && backT <= 0) backT = 0.5; }
        if (flies) { const nz = robot.z + Math.max(-0.6, Math.min(0.6, (altGoal - robot.z) * 2)) * dt; if (!collides(wd, robot.x, robot.y, nz, rad)) robot.z = nz; }
        const t0 = trail[trail.length - 1];
        if (!t0 || Math.hypot(t0[0] - robot.x, t0[1] - robot.y, t0[2] - robot.z) > 0.05) { trail.push([robot.x, robot.y, robot.z]); if (trail.length > 2000) trail.shift(); }
        if (!flies && (scanT += dt) >= 0.1) { scanT = 0; doScan(); }
        if ((camT += dt) >= 0.25) { camT = 0; doCamera(); }
        if (goal && (planT += dt) >= 0.6) { planT = 0; path = plan(wd, lo, occ, robot.x, robot.y, goal[0], goal[1]); if (!path) { tried.push(goal); goal = null; navState = 'no path'; } }
        idle = held || goal ? 0 : idle + dt;
        if (auto && !goal && idle > 0.8) {
          const f = frontier();
          if (f) setGoal(f);
          else if (idle > 2) { // nothing left to explore: keep going to random known spots
            tried.length = 0;
            const n = Math.floor(Math.random() * lo.length);
            if (lo[n] < -0.5 && !occ(n)) setGoal([(n % GW + 0.5) * R, (Math.floor(n / GW) + 0.5) * R]);
          }
        }
      };

      // ── viz 2D map: pan · zoom · follow
      const fitView = () => { view.s = Math.min(viz.width / wd.W, viz.height / wd.H) * 0.94; view.cx = wd.W / 2; view.cy = wd.H / 2; };
      const X = (x: number) => viz.width / 2 + (x - view.cx) * view.s, Y = (y: number) => viz.height / 2 - (y - view.cy) * view.s;
      const size = (c: HTMLCanvasElement) => { const dpr = w.devicePixelRatio || 1, cw = Math.round(c.clientWidth * dpr), ch = Math.round(c.clientHeight * dpr); if (cw && (c.width !== cw || c.height !== ch)) { c.width = cw; c.height = ch; return true; } return false; };
      const robotShape = (g: CanvasRenderingContext2D, x: number, y: number, s: number) => {
        g.save(); g.translate(x, y); g.rotate(-robot.th);
        g.fillStyle = 'rgba(111,227,161,0.25)'; g.strokeStyle = '#6fe3a1'; g.lineWidth = Math.max(1, s * 0.02);
        g.beginPath(); g.arc(0, 0, (flies ? 0.22 : RAD) * s, 0, Math.PI * 2); g.fill(); g.stroke();
        const r = (flies ? 0.22 : RAD) * s;
        g.beginPath(); g.moveTo(r * 0.95, 0); g.lineTo(-r * 0.3, r * 0.5); g.lineTo(-r * 0.3, -r * 0.5); g.closePath(); g.fillStyle = '#6fe3a1'; g.fill();
        g.restore();
      };
      const drawViz = () => {
        if (size(viz)) fitView();
        if (follow) { view.cx = robot.x; view.cy = robot.y; }
        const s = view.s;
        vc.fillStyle = '#0d1015'; vc.fillRect(0, 0, viz.width, viz.height);
        if (show.grid) {
          vc.strokeStyle = '#1b212a'; vc.lineWidth = 1;
          for (let x = -10; x <= wd.W + 10; x++) { vc.beginPath(); vc.moveTo(X(x), 0); vc.lineTo(X(x), viz.height); vc.stroke(); }
          for (let y = -10; y <= wd.H + 10; y++) { vc.beginPath(); vc.moveTo(0, Y(y)); vc.lineTo(viz.width, Y(y)); vc.stroke(); }
        }
        if (show.map || show.cost || show.lcost) {
          const d = img.data;
          for (let j = 0; j < GH; j++) for (let i = 0; i < GW; i++) {
            const n = j * GW + i, v = lo[n], o = ((GH - 1 - j) * GW + i) * 4;
            if (show.map && v > 0.6) { if (occ(n) || !flies) { d[o] = 32; d[o + 1] = 35; d[o + 2] = 41; } else { d[o] = 110; d[o + 1] = 118; d[o + 2] = 128; } d[o + 3] = 255; }
            else if (show.map && v < -0.5) { d[o] = 164; d[o + 1] = 172; d[o + 2] = 182; d[o + 3] = 255; }
            else d[o + 3] = 0;
          }
          fillCost(d, true);
          mc.putImageData(img, 0, 0);
          vc.imageSmoothingEnabled = false; vc.drawImage(mapImg, X(0), Y(wd.H), wd.W * s, wd.H * s);
          if (show.lcost) { const hw = LWIN; vc.strokeStyle = 'rgba(47,184,166,0.8)'; vc.lineWidth = 1; vc.setLineDash([5, 4]); vc.strokeRect(X(robot.x - hw), Y(robot.y + hw), 2 * hw * s, 2 * hw * s); vc.setLineDash([]); }
        }
        const line = (pts: Array<[number, number] | [number, number, number]>) => { vc.beginPath(); pts.forEach((p, k) => k ? vc.lineTo(X(p[0]), Y(p[1])) : vc.moveTo(X(p[0]), Y(p[1]))); vc.stroke(); };
        if (show.trail && trail.length > 1) { vc.strokeStyle = 'rgba(255,255,255,0.75)'; vc.lineWidth = Math.max(1, s * 0.015); line(trail); }
        if (show.plan && path && path.length > 1) { vc.strokeStyle = '#ff5a4f'; vc.lineWidth = Math.max(1.5, s * 0.025); line(path); }
        if (goal) { vc.strokeStyle = '#ff5a4f'; vc.lineWidth = 2; vc.beginPath(); vc.arc(X(goal[0]), Y(goal[1]), s * 0.1, 0, Math.PI * 2); vc.stroke(); }
        if (goal && queue.length) { vc.strokeStyle = 'rgba(255,90,79,0.5)'; vc.lineWidth = 1.5; vc.setLineDash([6, 4]); line([goal, ...queue]); vc.setLineDash([]); vc.fillStyle = '#ff5a4f'; vc.font = '600 12px sans-serif'; vc.textAlign = 'center'; queue.forEach((q, k) => { vc.beginPath(); vc.arc(X(q[0]), Y(q[1]), s * 0.08, 0, Math.PI * 2); vc.stroke(); vc.fillText(String(k + 2), X(q[0]), Y(q[1]) - s * 0.12); }); }
        if (show.scan && !flies) { vc.fillStyle = '#ff4d4d'; const p = Math.max(2, s * 0.03); for (let k = 0; k < scan.length; k++) { if (scan[k] >= RANGE - 0.01) continue; const a = scanAt.th + (k / RAYS) * Math.PI * 2; vc.fillRect(X(scanAt.x + Math.cos(a) * scan[k]) - p / 2, Y(scanAt.y + Math.sin(a) * scan[k]) - p / 2, p, p); } }
        if (show.robot) robotShape(vc, X(robot.x), Y(robot.y), s);
      };

      const status = () => {
        let known = 0; for (let n = 0; n < lo.length; n++) if (Math.abs(lo[n]) > 0.5) known++;
        $<HTMLElement>('.xy').textContent = robot.x.toFixed(2) + ', ' + robot.y.toFixed(2) + (flies ? ', ' + robot.z.toFixed(2) : '');
        if (!full) return;
        const set = (k: string, v: string) => { const e = root.querySelector('[data-v="' + k + '"]'); if (e && e.textContent !== v) e.textContent = v; };
        set('goal', goal ? goal[0].toFixed(2) + ', ' + goal[1].toFixed(2) + (flies ? ', ' + altGoal.toFixed(1) : '') : '-');
        set('nav', auto && goal ? 'exploring' : navState);
        set('plen', path ? (path.length * R).toFixed(1) + ' m' : '-');
        set('known', Math.round(known / lo.length * 100) + '% known');
        set('pts', pCount.toLocaleString('en-US'));
        set('alt', robot.z.toFixed(2) + ' m → ' + altGoal.toFixed(2) + ' m');
        const hz = (k: string, v: string) => { const e = root.querySelector('[data-hz="' + k + '"]'); if (e && e.textContent !== v) e.textContent = v; };
        hz('cmd_vel', keys.size || goal ? '20.0' : '-');
        hz('plan', goal ? '1.7' : '-');
      };

      const loop = (t: number) => {
        const dt = Math.min(0.05, last ? (t - last) / 1000 : 0.016); last = t;
        if (visible) { step(dt); if (view3 && viz3) viz3(); else drawViz(); if (truth) truth(dt); status(); }
        raf = w.requestAnimationFrame(loop);
      };
      if (!flies) doScan();
      doCamera(); syncAuto();
      raf = w.requestAnimationFrame(loop);
      this.stopAll.push(() => w.cancelAnimationFrame(raf));

      // ── input
      const KEY: Record<string, string> = { w: 'up', arrowup: 'up', s: 'down', arrowdown: 'down', a: 'left', arrowleft: 'left', d: 'right', arrowright: 'right', r: 'rise', pageup: 'rise', f: 'sink', pagedown: 'sink' };
      const drive = (k: string) => k !== 'rise' && k !== 'sink';
      box.addEventListener('keydown', (e) => { const k = KEY[e.key.toLowerCase()]; if (k && (flies || drive(k))) { e.preventDefault(); if (drive(k) && !keys.size) manual(); keys.add(k); } else if (e.key === ' ') { e.preventDefault(); keys.clear(); manual(); } });
      box.addEventListener('keyup', (e) => { const k = KEY[e.key.toLowerCase()]; if (k) keys.delete(k); });
      box.addEventListener('focusout', (e) => { if (!box.contains(e.relatedTarget as Node)) keys.clear(); });
      $$<HTMLButtonElement>('[data-k]').forEach((b) => {
        const k = b.dataset.k!;
        let downAt = 0;
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); box.focus(); downAt = performance.now(); if (drive(k)) manual(); if (k !== 'stop') keys.add(k); else { keys.clear(); altGoal = robot.z; } });
        b.addEventListener('contextmenu', (e) => e.preventDefault()); // a long press must not open the phone's copy / select menu
        const up = () => { const rest = 350 - (performance.now() - downAt); if (rest > 0 && k !== 'stop') w.setTimeout(() => keys.delete(k), rest); else keys.delete(k); }; // a quick tap still moves a little
        b.addEventListener('pointerup', up); b.addEventListener('pointerleave', up); b.addEventListener('pointercancel', up);
      });
      const sendGoal = (x: number, y: number) => { box.focus(); if (x > 0 && y > 0 && x < wd.W && y < wd.H) { auto = false; syncAuto(); keys.clear(); tried.length = 0; if (multi && goal) { queue.push([x, y]); toast(tt('Waypoint ' + (queue.length + 1) + ' added', (queue.length + 1) + '번째 지점 추가')); } else { queue.length = 0; setGoal([x, y], true); } } };
      let drag: null | { x: number; y: number; cx: number; cy: number; moved: boolean } = null;
      viz.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, cx: view.cx, cy: view.cy, moved: false }; viz.setPointerCapture(e.pointerId); });
      viz.addEventListener('pointermove', (e) => {
        if (!drag) return;
        const dpr = w.devicePixelRatio || 1, dx = (e.clientX - drag.x) * dpr, dy = (e.clientY - drag.y) * dpr;
        if (Math.hypot(dx, dy) > 5) { drag.moved = true; follow = false; $<HTMLInputElement>('[data-act="follow"]').checked = false; }
        if (drag.moved) { view.cx = drag.cx - dx / view.s; view.cy = drag.cy + dy / view.s; }
      });
      viz.addEventListener('pointerup', (e) => {
        if (drag && !drag.moved) { const r = viz.getBoundingClientRect(), dpr = w.devicePixelRatio || 1; sendGoal(view.cx + ((e.clientX - r.left) * dpr - viz.width / 2) / view.s, view.cy - ((e.clientY - r.top) * dpr - viz.height / 2) / view.s); }
        drag = null;
      });
      viz.addEventListener('wheel', (e) => {
        e.preventDefault();
        const r = viz.getBoundingClientRect(), dpr = w.devicePixelRatio || 1, px = (e.clientX - r.left) * dpr, py = (e.clientY - r.top) * dpr;
        const wx = view.cx + (px - viz.width / 2) / view.s, wy = view.cy - (py - viz.height / 2) / view.s;
        view.s = Math.max(15, Math.min(400, view.s * Math.exp(-e.deltaY * 0.0015)));
        if (!follow) { view.cx = wx - (px - viz.width / 2) / view.s; view.cy = wy + (py - viz.height / 2) / view.s; }
      }, { passive: false });
      const v3 = $<HTMLElement>('.v3');
      let down3: null | { x: number; y: number } = null;
      v3.addEventListener('pointerdown', (e) => { down3 = { x: e.clientX, y: e.clientY }; });
      v3.addEventListener('pointerup', (e) => { if (down3 && Math.hypot(e.clientX - down3.x, e.clientY - down3.y) < 5 && goal3) { const g = goal3(e.clientX, e.clientY); if (g) sendGoal(g[0], g[1]); } down3 = null; });
      const setView = (is3: boolean) => { view3 = is3; viz.style.visibility = is3 ? 'hidden' : 'visible'; v3.style.visibility = is3 ? 'visible' : 'hidden'; $$<HTMLElement>('[data-view]').forEach((t) => t.classList.toggle('on', (t.dataset.view === '3d') === is3)); };
      setView(true);
      $$<HTMLElement>('[data-view]').forEach((t) => t.addEventListener('click', () => setView(t.dataset.view === '3d')));
      $('[data-act="fit"]').addEventListener('click', () => { follow = false; $<HTMLInputElement>('[data-act="follow"]').checked = false; fitView(); fit3?.(); });
      $<HTMLInputElement>('[data-act="follow"]').addEventListener('change', (e) => { follow = (e.target as HTMLInputElement).checked; });
      $$<HTMLInputElement>('[data-show]').forEach((c) => c.addEventListener('change', () => { show[c.dataset.show!] = c.checked; }));
      const toggleAuto = () => { auto = !auto; tried.length = 0; if (auto) { multi = false; syncMulti(); } queue.length = 0; if (!auto) setGoal(null); syncAuto(); };
      const cancelGoal = () => { auto = false; syncAuto(); queue.length = 0; setGoal(null); navState = 'canceled'; };
      const toggleMulti = () => { multi = !multi; if (multi) { auto = false; syncAuto(); } syncMulti(); toast(multi ? tt('Click several spots, the robot visits them in order', '여러 지점을 차례로 찍으면 순서대로 갑니다') : tt('Single goal', '단일 목표')); };
      $$<HTMLElement>('[data-act="auto"]').forEach((b) => b.addEventListener('click', toggleAuto));
      $$<HTMLElement>('[data-act="cancel"]').forEach((b) => b.addEventListener('click', cancelGoal));
      $$<HTMLElement>('[data-act="multi"]').forEach((b) => b.addEventListener('click', toggleMulti));
      root.querySelector('[data-act="reset"]')?.addEventListener('click', () => { lo.fill(0); hmax.fill(0); vox.clear(); pCount = 0; pDirty = true; trail = []; tried.length = 0; queue.length = 0; setGoal(null); if (!flies) doScan(); });
      $$<HTMLInputElement>('[data-sp]').forEach((r) => r.addEventListener('input', () => { const k = r.dataset.sp as 'v' | 'w'; speed[k] = +r.value; $<HTMLElement>('[data-spv="' + k + '"]').textContent = (+r.value).toFixed(2) + (k === 'v' ? ' m/s' : ' rad/s'); }));
      $$<HTMLElement>('[data-tab]').forEach((t) => t.addEventListener('click', () => {
        $$<HTMLElement>('[data-tab]').forEach((o) => o.classList.toggle('on', o === t));
        $$<HTMLElement>('[data-pnl]').forEach((p) => { p.hidden = p.dataset.pnl !== t.dataset.tab; });
      }));
      if (!full) {
        const acts = w.document.createElement('div'); acts.className = 'acts';
        const mk = (act: string, icon: string, en: string, ko: string, fn: () => void) => { const b = w.document.createElement('button'); b.className = 'vbtn'; b.dataset.act = act; b.innerHTML = '<i class="fa-solid ' + icon + '"></i>' + tt(en, ko); b.addEventListener('click', fn); acts.appendChild(b); };
        mk('auto', 'fa-compass', 'Explore by itself', '스스로 탐색', toggleAuto); mk('multi', 'fa-route', 'Multi-point', '여러 지점', toggleMulti); mk('cancel', 'fa-ban', 'Cancel goal', '목표 취소', cancelGoal);
        $('.vmap').appendChild(acts); syncAuto();
        const h = w.document.createElement('div'); h.className = 'goalhint'; h.innerHTML = '<i class="fa-solid fa-location-crosshairs"></i>' + tt('Click the map to send a goal', '지도를 눌러 목표를 찍어보세요'); $('.vmap').appendChild(h);
      }

      // ── three.js: the truth world (textured) and the viz 3D map, loaded on first view
      let fit3: null | (() => void) = null;
      const stage = $<HTMLElement>('.stage');
      let threeStarted = false;
      const startThree = () => {
        threeStarted = true;
        loadThree().then(([T, OC]) => {
          if (!this.isConnected || root.querySelector('.stage') !== stage) return;
          let rt: any, rv: any;
          try { rt = new T.WebGLRenderer({ antialias: true }); rv = new T.WebGLRenderer({ antialias: true }); } catch { stage.querySelector('.loading')!.innerHTML = tt('This demo needs WebGL', '이 데모는 WebGL 이 필요합니다'); return; }
          const P = (x: number, y: number, z = 0) => new T.Vector3(x - wd.W / 2, z, -(y - wd.H / 2));
          const paint = (fn: Mat, uLen: number, vLen: number, ppm: number) => {
            const cw = Math.max(2, Math.min(1024, Math.round(uLen * ppm))), ch = Math.max(2, Math.min(1024, Math.round(vLen * ppm)));
            const cv = w.document.createElement('canvas'); cv.width = cw; cv.height = ch;
            const g = cv.getContext('2d')!, im = g.createImageData(cw, ch);
            for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) { const c = fn((i + 0.5) / cw * uLen, (1 - (j + 0.5) / ch) * vLen), o = (j * cw + i) * 4; im.data[o] = c[0]; im.data[o + 1] = c[1]; im.data[o + 2] = c[2]; im.data[o + 3] = 255; }
            g.putImageData(im, 0, 0);
            const tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 4; return tx;
          };
          const mat = (tx: any) => new T.MeshStandardMaterial({ map: tx, roughness: 0.85 });
          const disposers: Array<() => void> = [];

          // truth
          rt.setPixelRatio(Math.min(2, w.devicePixelRatio || 1)); rt.shadowMap.enabled = true; rt.shadowMap.type = T.PCFSoftShadowMap; rt.outputColorSpace = T.SRGBColorSpace;
          const scene = new T.Scene(); scene.background = new T.Color(wd.sky);
          const cam = new T.PerspectiveCamera(42, 1, 0.05, 200);
          const coarse = !!(w.matchMedia && w.matchMedia('(pointer: coarse)').matches); // touch: one finger scrolls the page, two fingers move the camera
          const touchOnly = (c: any, el: HTMLElement) => { if (coarse) { el.style.touchAction = 'pan-y'; c.touches = { ONE: -1, TWO: T.TOUCH.DOLLY_ROTATE }; } };
          const oc = new OC.OrbitControls(cam, rt.domElement); touchOnly(oc, rt.domElement); oc.enableDamping = true; oc.maxPolarAngle = 1.45; oc.minDistance = 1.2; oc.maxDistance = 30;
          if (flies) { cam.position.copy(P(robot.x - 3.2, robot.y - 4.2, 5.2)); oc.target.copy(P(robot.x, robot.y, 1.2)); } else { cam.position.set(-1.2, 7.2, 6.4); oc.target.set(0, 0, 0.3); }
          scene.add(new T.HemisphereLight('#ffffff', '#8a7f70', 1.5));
          const sun = new T.DirectionalLight('#fff4e0', 2.3); sun.position.set(-wd.W * 0.5, wd.W * 1.1, wd.H * 0.7); sun.castShadow = true;
          const half = Math.max(wd.W, wd.H) * 0.75; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, far: 60 }); sun.shadow.bias = -0.0004;
          scene.add(sun);
          const floor = new T.Mesh(new T.PlaneGeometry(wd.W, wd.H), mat(paint(wd.floor, wd.W, wd.H, wd.ppm)));
          floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
          if (flies) { const out = new T.Mesh(new T.PlaneGeometry(80, 80), new T.MeshStandardMaterial({ color: '#7fae6a', roughness: 1 })); out.rotation.x = -Math.PI / 2; out.position.y = -0.01; out.receiveShadow = true; scene.add(out); }
          const bp = flies ? 24 : 48;
          for (const b of wd.boxes) {
            const side = (fnU: number) => mat(paint(b.side, fnU, b.h, bp));
            const mats = [side(b.d), side(b.d), mat(paint(b.top, b.w, b.d, bp)), new T.MeshStandardMaterial({ color: '#555' }), side(b.w), side(b.w)];
            const m = new T.Mesh(new T.BoxGeometry(b.w, b.h, b.d), mats);
            m.position.copy(P(b.x + b.w / 2, b.y + b.d / 2, b.h / 2)); m.castShadow = m.receiveShadow = true; scene.add(m);
          }
          for (const c of wd.cyls) { const m = new T.Mesh(new T.CylinderGeometry(c.r, c.r, c.h, 24), mat(paint(c.mat, 2 * Math.PI * c.r, c.h, 96))); m.position.copy(P(c.x, c.y, c.h / 2)); m.castShadow = m.receiveShadow = true; scene.add(m); }
          for (const s of wd.balls) { const m = new T.Mesh(new T.IcosahedronGeometry(s.r, 2), mat(paint(s.mat, 2 * Math.PI * s.r, 2 * s.r, 48))); m.position.copy(P(s.x, s.y, s.z)); m.castShadow = true; scene.add(m); }
          for (const r of wd.roofs) {
            const x0 = r.x, x1 = r.x + r.w, y0 = r.y, y1 = r.y + r.d, cy = (y0 + y1) / 2, top = r.base + r.rise, L = Math.hypot(r.d / 2, r.rise);
            const g = new T.BufferGeometry();
            const v = [P(x0, y0, r.base), P(x1, y0, r.base), P(x1, cy, top), P(x0, cy, top), P(x1, y1, r.base), P(x0, y1, r.base)];
            g.setAttribute('position', new T.Float32BufferAttribute([...v[0].toArray(), ...v[1].toArray(), ...v[2].toArray(), ...v[0].toArray(), ...v[2].toArray(), ...v[3].toArray(), ...v[4].toArray(), ...v[5].toArray(), ...v[3].toArray(), ...v[4].toArray(), ...v[3].toArray(), ...v[2].toArray()], 3));
            g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1, 1, 0, 0, 0, 0, 1, 1, 0, 0, 1, 1, 1], 2));
            g.computeVertexNormals();
            const roof = new T.Mesh(g, new T.MeshStandardMaterial({ map: paint(r.mat, r.w, L * 1.3, 40), roughness: 0.7, side: T.DoubleSide })); roof.castShadow = roof.receiveShadow = true; scene.add(roof);
            const gg = new T.BufferGeometry();
            gg.setAttribute('position', new T.Float32BufferAttribute([...P(x0, y0, r.base).toArray(), ...P(x0, cy, top).toArray(), ...P(x0, y1, r.base).toArray(), ...P(x1, y0, r.base).toArray(), ...P(x1, y1, r.base).toArray(), ...P(x1, cy, top).toArray()], 3));
            gg.computeVertexNormals();
            const gm = new T.Mesh(gg, new T.MeshStandardMaterial({ color: new T.Color(...r.wall(0.1, 1.5).map((c) => c / 255)), side: T.DoubleSide })); gm.castShadow = true; scene.add(gm);
          }
          const robotMesh = () => {
            const g = new T.Group();
            if (flies) {
              const dark = new T.MeshStandardMaterial({ color: '#23262b', roughness: 0.5 });
              const body = new T.Mesh(new T.BoxGeometry(0.16, 0.06, 0.12), dark); g.add(body);
              const rotors: any[] = [];
              for (const [ax, az] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
                const arm = new T.Mesh(new T.BoxGeometry(0.2, 0.02, 0.02), dark); arm.position.set(ax * 0.08, 0, az * 0.08); arm.rotation.y = ax * az > 0 ? -Math.PI / 4 : Math.PI / 4; g.add(arm);
                const rot = new T.Mesh(new T.CylinderGeometry(0.075, 0.075, 0.008, 24), new T.MeshStandardMaterial({ color: '#f5f5f5', transparent: true, opacity: 0.85 })); rot.position.set(ax * 0.14, 0.035, az * 0.14); g.add(rot); rotors.push(rot);
              }
              const camM = new T.Mesh(new T.BoxGeometry(0.04, 0.035, 0.06), new T.MeshStandardMaterial({ color: '#2f9e8f' })); camM.position.set(0.1, -0.02, 0); g.add(camM);
              g.traverse((o: any) => { o.castShadow = true; });
              (g as any).rotors = rotors;
            } else {
              const dark = new T.MeshStandardMaterial({ color: '#2b2f36', roughness: 0.6 }), plate = new T.MeshStandardMaterial({ color: '#3a4049', roughness: 0.5 });
              const base = new T.Mesh(new T.CylinderGeometry(RAD, RAD, 0.1, 40), dark); base.position.y = 0.07; g.add(base);
              const topP = new T.Mesh(new T.CylinderGeometry(RAD * 0.92, RAD * 0.92, 0.012, 40), plate); topP.position.y = 0.16; g.add(topP);
              const lidar = new T.Mesh(new T.CylinderGeometry(0.05, 0.05, 0.04, 24), new T.MeshStandardMaterial({ color: '#111317', roughness: 0.3, metalness: 0.4 })); lidar.position.set(-0.03, 0.19, 0); g.add(lidar);
              const camM = new T.Mesh(new T.BoxGeometry(0.03, 0.03, 0.1), new T.MeshStandardMaterial({ color: '#2f9e8f' })); camM.position.set(RAD * 0.8, 0.2, 0); g.add(camM);
              for (const z of [-1, 1]) { const wh = new T.Mesh(new T.CylinderGeometry(0.035, 0.035, 0.02, 20), new T.MeshStandardMaterial({ color: '#15171b' })); wh.rotation.x = Math.PI / 2; wh.position.set(0, 0.035, z * (RAD + 0.005)); g.add(wh); }
              g.traverse((o: any) => { o.castShadow = true; });
            }
            return g;
          };
          const bot = robotMesh(); scene.add(bot);
          const rayGeo = new T.BufferGeometry(), rayPos = new Float32Array(RAYS * 6);
          rayGeo.setAttribute('position', new T.BufferAttribute(rayPos, 3));
          const rays = new T.LineSegments(rayGeo, new T.LineBasicMaterial({ color: '#ff3b30', transparent: true, opacity: 0.13 }));
          rays.visible = !flies; scene.add(rays);
          // the camera's view: a faint frustum
          const fr = new T.LineSegments(new T.BufferGeometry(), new T.LineBasicMaterial({ color: '#2f9e8f', transparent: true, opacity: 0.6 })); scene.add(fr);
          stage.innerHTML = ''; stage.appendChild(rt.domElement);

          // viz 3D
          rv.setPixelRatio(Math.min(2, w.devicePixelRatio || 1)); rv.outputColorSpace = T.SRGBColorSpace;
          const vs = new T.Scene(); vs.background = new T.Color('#0d1015');
          const vcam = new T.PerspectiveCamera(45, 1, 0.05, 200);
          const voc = new OC.OrbitControls(vcam, rv.domElement); touchOnly(voc, rv.domElement); voc.enableDamping = true; voc.maxPolarAngle = 1.5;
          fit3 = () => { const k = Math.max(wd.W, wd.H); vcam.position.set(-k * 0.1, k * 0.75, k * 0.85); voc.target.set(0, 0, 0); };
          fit3();
          const vgrid = new T.GridHelper(Math.max(wd.W, wd.H) + 4, Math.max(wd.W, wd.H) + 4, '#2a313b', '#1b212a'); vgrid.position.y = -0.005; vs.add(vgrid);
          const pg = new T.BufferGeometry();
          const pa = new T.BufferAttribute(pPos, 3), ca = new T.BufferAttribute(pCol, 3); pa.setUsage(T.DynamicDrawUsage); ca.setUsage(T.DynamicDrawUsage);
          pg.setAttribute('position', pa); pg.setAttribute('color', ca); pg.boundingSphere = new T.Sphere(new T.Vector3(), 100);
          const points = new T.Points(pg, new T.PointsMaterial({ size: wd.voxel * 0.95, vertexColors: true, sizeAttenuation: true }));
          vs.add(points);
          const marker = new T.Group();
          const ring = new T.Mesh(new T.CylinderGeometry(flies ? 0.22 : RAD, flies ? 0.22 : RAD, 0.03, 32), new T.MeshBasicMaterial({ color: '#6fe3a1', transparent: true, opacity: 0.45 })); marker.add(ring);
          const arrow = new T.Mesh(new T.ConeGeometry(0.06, 0.18, 12), new T.MeshBasicMaterial({ color: '#6fe3a1' })); arrow.rotation.z = -Math.PI / 2; arrow.position.set(0.14, 0.03, 0); marker.add(arrow);
          vs.add(marker);
          const lineOf = (color: string, n: number) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 3), 3)); const l = new T.Line(g, new T.LineBasicMaterial({ color })); l.frustumCulled = false; vs.add(l); return l; };
          const trailL = lineOf('#ffffff', 2000), planL = lineOf('#ff5a4f', 4000);
          const setLine = (l: any, pts: Array<any>, z: (p: any) => number) => { const a = l.geometry.attributes.position; const n = Math.min(pts.length, a.count); for (let i = 0; i < n; i++) { const v = P(pts[i][0], pts[i][1], z(pts[i])); a.setXYZ(i, v.x, v.y, v.z); } a.needsUpdate = true; l.geometry.setDrawRange(0, n); };
          const scanG = new T.BufferGeometry(), scanP = new Float32Array(RAYS * 3); scanG.setAttribute('position', new T.BufferAttribute(scanP, 3));
          const scanPts = new T.Points(scanG, new T.PointsMaterial({ color: '#ff4d4d', size: 0.05 })); scanPts.frustumCulled = false; vs.add(scanPts);
          const goalM = new T.Mesh(new T.TorusGeometry(0.12, 0.015, 8, 32), new T.MeshBasicMaterial({ color: '#ff5a4f' })); goalM.rotation.x = Math.PI / 2; vs.add(goalM);
          const wpM: any[] = [];
          const cbuf = new Uint8ClampedArray(GW * GH * 4), ctex = new T.DataTexture(cbuf, GW, GH, T.RGBAFormat); ctex.magFilter = ctex.minFilter = T.NearestFilter;
          const costM = new T.Mesh(new T.PlaneGeometry(wd.W, wd.H), new T.MeshBasicMaterial({ map: ctex, transparent: true, depthWrite: false })); costM.rotation.x = -Math.PI / 2; vs.add(costM);
          let costT = 0;
          v3.appendChild(rv.domElement);
          const ray = new T.Raycaster();
          goal3 = (cx, cy) => { const r = rv.domElement.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1), vcam); const hit = new T.Vector3(); if (!ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), flies ? -robot.z : 0), hit)) return null; return [hit.x + wd.W / 2, -hit.z + wd.H / 2]; };

          const resize = () => {
            for (const [r, c, el] of [[rt, cam, stage], [rv, vcam, v3]] as Array<[any, any, HTMLElement]>) { const cw = el.clientWidth, ch = el.clientHeight; if (!cw || !ch) continue; r.setSize(cw, ch, false); c.aspect = cw / ch; c.updateProjectionMatrix(); }
          };
          const ro = new (w as any).ResizeObserver(resize); ro.observe(stage); ro.observe(v3); resize();
          let prev = P(robot.x, robot.y, robot.z), spin = 0;
          truth = (dt) => {
            const p = P(robot.x, robot.y, robot.z);
            if (flies) { const d = p.clone().sub(prev); cam.position.add(d); oc.target.add(d); }
            prev = p;
            bot.position.copy(p); bot.rotation.y = robot.th;
            if (flies) { spin += dt * 40; bot.rotation.z = -robot.v * 0.12; for (const r of (bot as any).rotors) r.rotation.y = spin; }
            if (!flies && rays.visible) {
              const o = P(scanAt.x, scanAt.y, 0.19);
              for (let k = 0; k < scan.length; k++) { const a = scanAt.th + (k / RAYS) * Math.PI * 2, e = P(scanAt.x + Math.cos(a) * scan[k], scanAt.y + Math.sin(a) * scan[k], 0.19); rayPos.set([o.x, o.y, o.z, e.x, e.y, e.z], k * 6); }
              rayGeo.attributes.position.needsUpdate = true;
            }
            // frustum: four corner rays of the depth camera, 1 m long
            const hf = (flies ? 80 : 70) * Math.PI / 360, vf = (flies ? 60 : 50) * Math.PI / 360, tilt = flies ? -0.62 : -0.22, cz = flies ? robot.z - 0.05 : 0.22, L = flies ? 1.2 : 0.7;
            const o = P(robot.x + Math.cos(robot.th) * 0.1, robot.y + Math.sin(robot.th) * 0.1, cz), fp: number[] = [];
            for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const yaw = robot.th + a * hf, pitch = tilt + b * vf; const e = P(robot.x + Math.cos(pitch) * Math.cos(yaw) * L, robot.y + Math.cos(pitch) * Math.sin(yaw) * L, cz + Math.sin(pitch) * L); fp.push(o.x, o.y, o.z, e.x, e.y, e.z); }
            fr.geometry.setAttribute('position', new T.Float32BufferAttribute(fp, 3));
            oc.update(); rt.render(scene, cam);
          };
          viz3 = () => {
            if (pDirty) { pa.needsUpdate = true; ca.needsUpdate = true; pg.setDrawRange(0, pCount); pDirty = false; }
            points.visible = show.surface; vgrid.visible = show.grid;
            const p = P(robot.x, robot.y, robot.z);
            marker.position.copy(p); marker.rotation.y = robot.th; marker.visible = show.robot;
            if (follow) { const d = p.clone().sub(voc.target); vcam.position.add(d); voc.target.copy(p); }
            trailL.visible = show.trail; if (show.trail) setLine(trailL, trail, (q) => q[2] + 0.02);
            planL.visible = show.plan && !!path; if (path && show.plan) setLine(planL, path, () => robot.z + 0.03);
            costM.visible = show.cost || show.lcost;
            if (costM.visible) { costM.position.y = flies ? robot.z - 0.05 : 0.03; const now = performance.now(); if (now - costT > 250) { costT = now; cbuf.fill(0); fillCost(cbuf, false); ctex.needsUpdate = true; } } else costT = 0;
            goalM.visible = !!goal; if (goal) goalM.position.copy(P(goal[0], goal[1], flies ? altGoal : 0.02));
            while (wpM.length < queue.length) { const m = goalM.clone(); m.material = goalM.material.clone(); m.material.transparent = true; m.material.opacity = 0.55; vs.add(m); wpM.push(m); }
            wpM.forEach((m, k) => { m.visible = k < queue.length; if (m.visible) m.position.copy(P(queue[k][0], queue[k][1], flies ? altGoal : 0.02)); });
            scanPts.visible = show.scan && !flies;
            if (scanPts.visible) { for (let k = 0; k < RAYS; k++) { const d = scan[k] ?? RANGE, a = scanAt.th + (k / RAYS) * Math.PI * 2, e = d >= RANGE - 0.01 ? P(-100, -100, -100) : P(scanAt.x + Math.cos(a) * d, scanAt.y + Math.sin(a) * d, 0.19); scanP.set([e.x, e.y, e.z], k * 3); } scanG.attributes.position.needsUpdate = true; }
            voc.update(); rv.render(vs, vcam);
          };
          disposers.push(() => { ro.disconnect(); oc.dispose(); voc.dispose(); rt.dispose(); rv.dispose(); scene.traverse((o: any) => { o.geometry?.dispose(); const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : []; ms.forEach((m: any) => { m.map?.dispose(); m.dispose(); }); }); });
          this.stopAll.push(() => disposers.forEach((f) => f()));
        }).catch(() => { const l = stage.querySelector('.loading'); if (l) l.innerHTML = tt('Could not load 3D', '3D 를 불러오지 못했습니다'); });
      };
      if ('IntersectionObserver' in w) {
        const io = new (w as any).IntersectionObserver((es: IntersectionObserverEntry[]) => { visible = es[0].isIntersecting; last = 0; if (visible && !threeStarted) startThree(); });
        io.observe(this);
        this.stopAll.push(() => io.disconnect());
      } else startThree();
    }
  }

  w.customElements.define(tagName, SimDemo);
  return tagName;
};

// 뷰어 쪽 색은 srf-viz 웹 화면을 따른다 (사이트 테마와 무관하게 어둡게)
const STYLE = [
  ':host { display: block; }',
  '* { box-sizing: border-box; }',
  '.scenes { display: flex; flex-wrap: wrap; gap: 8px; margin-bottom: 12px; }',
  '.scenes button { display: inline-flex; align-items: center; gap: 8px; padding: 8px 14px; border-radius: 8px; border: 1px solid var(--line); background: var(--surface); color: var(--text); font: inherit; font-size: 14px; font-weight: 600; cursor: pointer; transition: background-color .15s, border-color .15s, color .15s; }',
  '.scenes button.on { background: var(--accent-soft); border-color: var(--accent); color: var(--accent-text); }',
  '.demo { display: grid; gap: 12px; outline: none; }',
  '.demo.full { grid-template-columns: minmax(0, 2fr) minmax(0, 3.2fr); height: 660px; }',
  '.demo.simple { grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr); height: min(640px, 76vh); }',
  '.truth, .vz { min-width: 0; min-height: 0; border-radius: 14px; overflow: hidden; display: flex; flex-direction: column; box-shadow: var(--shadow); }',
  '.truth { border: 1px solid var(--line); background: #dfe5ea; }',
  '.tbar { display: flex; align-items: center; gap: 8px; height: 40px; padding: 0 14px; font-size: 13px; font-weight: 600; color: #2b3138; background: #f4f6f8; border-bottom: 1px solid rgba(0,0,0,0.08); }',
  '.tbar i { color: #2f9e8f; }',
  '.tip { margin-left: auto; font-weight: 500; font-size: 12px; color: #6b7480; }',
  '.stage { position: relative; flex: 1; min-height: 0; }',
  '.stage canvas { position: absolute; inset: 0; width: 100%; height: 100%; display: block; }',
  '.loading { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; color: #6b7480; font-size: 13px; }',
  '.vz { background: #0b0e13; border: 1px solid #1d232c; color: #c9d1d9; font-family: "Pretendard", sans-serif; font-size: 13px; }',
  '.vtop { display: flex; align-items: center; gap: 14px; height: 40px; padding: 0 12px; border-bottom: 1px solid #1d232c; white-space: nowrap; overflow: hidden; }',
  '.brand { color: #3ecf8e; font-weight: 700; }',
  '.ok { display: inline-flex; align-items: center; gap: 6px; color: #9aa4af; }',
  '.ok::before { content: ""; width: 7px; height: 7px; border-radius: 50%; background: #3ecf8e; }',
  '.sp { flex: 1; }',
  '.xy { font-family: "JetBrains Mono", monospace; font-size: 12px; color: #9aa4af; min-width: 76px; text-align: right; font-variant-numeric: tabular-nums; }',
  '.vbtn { font: inherit; font-size: 12px; color: #c9d1d9; background: #161b22; border: 1px solid #2a313b; border-radius: 6px; padding: 4px 10px; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; transition: background-color .15s, border-color .15s, color .15s; }',
  '.vbtn:hover { border-color: #3a434f; color: #fff; }',
  '.vbtn.on { background: #12352a; border-color: #3ecf8e; color: #7ee2b4; }',
  '.vbtn.red { background: #4a1d1d; border-color: #7a2c2c; color: #ffb4b4; }',
  '.vchk { display: inline-flex; align-items: center; gap: 6px; color: #9aa4af; cursor: pointer; }',
  'input[type=checkbox] { accent-color: #3ecf8e; margin: 0; }',
  '.vbody { flex: 1; min-height: 0; display: grid; grid-template-columns: minmax(0, 1fr); }',
  '.full .vbody { grid-template-columns: 172px minmax(0, 1fr) 214px; }',
  '.vleft, .vright { min-height: 0; overflow: auto; background: #0e1218; padding: 10px; }',
  '.vleft { border-right: 1px solid #1d232c; }',
  '.vright { border-left: 1px solid #1d232c; }',
  '.ph { font-size: 11px; font-weight: 700; letter-spacing: 0.06em; color: #8b949e; margin: 4px 0 8px; }',
  '.dl { display: grid; gap: 6px; margin-bottom: 14px; }',
  '.dl label { display: flex; align-items: center; gap: 8px; cursor: pointer; color: #c9d1d9; font-size: 12.5px; }',
  '.sw { width: 12px; height: 4px; border-radius: 2px; flex: none; }',
  '.tl { display: grid; gap: 6px; }',
  '.tp { display: grid; grid-template-columns: minmax(0, 1fr) auto; font-size: 11.5px; line-height: 1.3; }',
  '.tp b { color: #c9d1d9; font-weight: 500; font-family: "JetBrains Mono", monospace; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
  '.tp span { grid-column: 1; color: #6e7781; font-size: 10.5px; }',
  '.tp em { grid-row: 1 / 3; grid-column: 2; align-self: center; font-style: normal; color: #8b949e; font-family: "JetBrains Mono", monospace; font-variant-numeric: tabular-nums; padding-left: 6px; }',
  '.vcenter { min-width: 0; min-height: 0; display: flex; flex-direction: column; }',
  '.vtabs { display: flex; gap: 4px; padding: 6px 8px; border-bottom: 1px solid #1d232c; }',
  '.vtabs span { padding: 3px 10px; border-radius: 6px; font-size: 12px; color: #9aa4af; cursor: pointer; border: 1px solid transparent; }',
  '.vtabs span.on { background: #12352a; color: #7ee2b4; border-color: #2c6e52; }',
  '.vmap { position: relative; flex: 1; min-height: 0; }',
  '.vmap canvas.viz, .v3 { position: absolute; inset: 0; width: 100%; height: 100%; }',
  '.vmap canvas.viz { display: block; cursor: crosshair; touch-action: none; }',
  '@media (pointer: coarse) { .vmap canvas.viz { touch-action: pan-y pinch-zoom; } .pad button { height: 40px; } .vfoot .mouse { display: none; } } @media (pointer: fine) { .vfoot .touch { display: none; } }',
  '.v3 canvas { display: block; width: 100%; height: 100%; touch-action: none; }',
  '.vfoot { padding: 6px 10px; font-size: 11.5px; color: #6e7781; border-top: 1px solid #1d232c; white-space: nowrap; overflow: hidden; }',
  '.toast { position: absolute; left: 50%; top: 12px; transform: translate(-50%, -4px); opacity: 0; padding: 6px 12px; border-radius: 8px; background: #3a1717; border: 1px solid #7a2c2c; color: #ffc9c9; font-size: 12.5px; pointer-events: none; transition: opacity .2s, transform .2s; z-index: 2; }',
  '.toast.on { opacity: 1; transform: translate(-50%, 0); }',
  '.rtabs { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 10px; }',
  '.rtabs span { padding: 3px 8px; border-radius: 6px; font-size: 12px; color: #9aa4af; cursor: pointer; border: 1px solid transparent; }',
  '.rtabs span.on { background: #12352a; color: #7ee2b4; border-color: #2c6e52; }',
  '.pnl { display: grid; gap: 10px; align-content: start; }',
  '.pnl[hidden] { display: none; }',
  '.dim { color: #8b949e; font-size: 12px; }',
  '.sl { display: grid; grid-template-columns: 40px 1fr auto; align-items: center; gap: 6px; font-size: 11.5px; color: #8b949e; }',
  '.sl input { width: 100%; accent-color: #3b82f6; }',
  '.sl em { font-style: normal; font-family: "JetBrains Mono", monospace; min-width: 62px; text-align: right; }',
  '.truth, .vz { -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent; }',
  '.pad button, .estop, .vbtn, .vtabs span, .rtabs span, canvas, .v3, .stage, .holdhint { -webkit-user-select: none; user-select: none; -webkit-touch-callout: none; }',
  '.holdhint { font-size: 11.5px; color: #8b949e; text-align: center; margin-bottom: 4px; pointer-events: none; }',
  '.pad { display: grid; grid-template-columns: repeat(3, 1fr); gap: 4px; }',
  '.pad button { font: inherit; font-size: 13px; height: 30px; border-radius: 6px; border: 1px solid #2a313b; background: #161b22; color: #c9d1d9; cursor: pointer; touch-action: none; transition: background-color .15s; }',
  '.pad button:active { background: #12352a; }',
  '.pad [data-k="up"] { grid-column: 2; grid-row: 1; } .pad [data-k="rise"] { grid-column: 1; grid-row: 1; } .pad [data-k="sink"] { grid-column: 3; grid-row: 1; } .pad .alt { font-size: 11px; color: #9ecbff; }',
  '.pad [data-k="left"] { grid-column: 1; grid-row: 2; } .pad .stop { grid-column: 2; grid-row: 2; background: #8f2323; border-color: #a83232; color: #fff; font-size: 11px; font-weight: 700; } .pad [data-k="right"] { grid-column: 3; grid-row: 2; } .pad [data-k="down"] { grid-column: 2; grid-row: 3; }',
  '.estop { font: inherit; font-size: 12px; font-weight: 600; padding: 7px; border-radius: 6px; border: 1px solid #a83232; background: #8f2323; color: #fff; cursor: pointer; }',
  '.kv { display: grid; grid-template-columns: auto 1fr; gap: 6px 12px; font-size: 12px; }',
  '.kv span { color: #8b949e; }',
  '.kv b { color: #c9d1d9; font-weight: 500; font-family: "JetBrains Mono", monospace; font-size: 11.5px; }',
  '.kv b.g { color: #3ecf8e; }',
  '.row { display: flex; flex-wrap: wrap; gap: 6px; }',
  '.simple .vmap .padwrap { position: absolute; right: 10px; bottom: 10px; width: 132px; z-index: 1; }',
  '.simple .vmap .holdhint { background: rgba(13,16,21,0.7); border-radius: 4px; padding: 1px 4px; }',
  '.simple .vmap .goalhint { position: absolute; left: 10px; top: 10px; z-index: 1; display: inline-flex; align-items: center; gap: 6px; padding: 3px 8px; border-radius: 6px; background: rgba(13,16,21,0.7); color: #c9d1d9; font-size: 11.5px; pointer-events: none; }',
  '.simple .vmap .acts { position: absolute; left: 10px; bottom: 10px; z-index: 1; display: flex; flex-wrap: wrap; gap: 6px; max-width: calc(100% - 156px); }',
  '@media (max-width: 1100px) { .full .vbody { grid-template-columns: minmax(0, 1fr) 204px; } .vleft { display: none; } }',
  '@media (max-width: 860px) { .demo.full, .demo.simple { grid-template-columns: 1fr; height: auto; } .truth { height: 300px; } .vz { height: 460px; } .demo.full .vz { height: auto; } .full .vbody { grid-template-columns: 1fr; grid-template-rows: 380px auto; } .vright { border-left: 0; border-top: 1px solid #1d232c; } .tip, .vchk, .xy { display: none; } }',
].join('\n');
