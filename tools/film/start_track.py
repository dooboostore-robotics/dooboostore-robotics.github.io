#!/usr/bin/env python3
# 분리수거 미션 기록 → 시작 영상의 프레임별 자세 (start_film 이 읽는다)
#   start_track.py 기록.jsonl.zst 로봇.urdf > start.txt
# 팔 각도는 기록에 없다: 손끝 위치 + 손목 카메라 방향으로 풀고, 풀이에 안 쓴 카메라 위치로 맞는지 본다 (다르면 멈춘다)
import json, math, subprocess, sys
import xml.etree.ElementTree as ET
from bisect import bisect_right

CAN, HELD, FREED = 2, 71.87, 126.5                    # 집을 물건의 id · 잡은 때 · 놓은 때 (기록의 초)
WARP = [(0, 41), (2.6, 62), (6.2, 72.4), (8.2, 82), (12, 120.4), (14.8, 127.6), (16, 129)]  # 영상 초 → 기록 초
# 영상 초 · 보는 점 x y z · 방위 · 올려본 각 · 거리
VIEW = [(0, .95, .9, .05, -1.95, .75, 2.5), (2.8, .84, 1.03, .10, -1.75, .42, 1.25), (6.6, .80, 1.06, .14, -1.70, .36, 1.12), (8.6, 1.0, 1.15, .16, -2.4, .55, 1.7),
        (11.4, 1.8, .8, .14, -3.75, .78, 1.85), (13, 2.04, .57, .17, -3.95, .86, 1.45), (16, 2.06, .56, .15, -4.1, .92, 1.32)]

robot, tip, can = [], [], []
for line in subprocess.run(['zstd', '-dc', sys.argv[1]], capture_output=True, text=True, check=True).stdout.splitlines():
    d = json.loads(line)
    if 'robot' in d: robot.append((d['t'], d['robot']['x'], d['robot']['y'], d['robot']['yaw']))
    elif 'tip' in d: tip.append((d['t'], d['tip']['x'], d['tip']['y'], d['tip']['z'], *d['tip']['camera']))
    elif 'truth' in d:
        i = next(i for i in d['truth']['items'] if i['id'] == CAN)
        can.append((d['t'], i['x'], i['y'], i['z'], i['yaw']))

for k in range(1, len(robot)):  # 각도가 ±pi 를 넘어도 이어지게
    r, p = robot[k], robot[k - 1][3]
    robot[k] = (*r[:3], p + math.remainder(r[3] - p, 2 * math.pi))

A, B, C, E0 = math.hypot(.024, .128), .124, .126, math.atan2(.128, .024)  # URDF 의 링크 길이
def arm(x, y, z, cx, cy, cz, dx, dy, dz):
    pitch = math.atan2(-dz, dx * math.cos(q1 := math.atan2(y, x + .080)) + dy * math.sin(q1)) - math.radians(30)  # 카메라는 손목에 30° 숙여 달렸다
    wx, wz = math.hypot(y, x + .080) - C * math.cos(pitch), z - .1775 + C * math.sin(pitch)
    g = math.acos(max(-1, min(1, (wx * wx + wz * wz - A * A - B * B) / (2 * A * B))))
    q2 = E0 - math.atan2(wz, wx) - math.atan2(B * math.sin(g), A + B * math.cos(g)); q3 = g - E0
    return q1, q2, q3, pitch - q2 - q3
arms = [(r[0], *arm(*r[1:])) for r in tip]

joints = {}
for j in ET.parse(sys.argv[2]).getroot().findall('joint'):
    o = j.find('origin'); num = lambda k: [float(v) for v in (o.get(k) if o is not None and o.get(k) else '0 0 0').split()]
    joints[j.find('child').get('link')] = (j.get('name'), j.find('parent').get('link'), num('xyz'), num('rpy'), j.find('axis') is not None and [float(v) for v in j.find('axis').get('xyz').split()])
def mul(a, b): return [[sum(a[i][k] * b[k][j] for k in range(4)) for j in range(4)] for i in range(4)]
def turn(ax, t):
    (x, y, z), c, s = ax, math.cos(t), math.sin(t); k = 1 - c
    return [[c + x * x * k, x * y * k - z * s, x * z * k + y * s, 0], [y * x * k + z * s, c + y * y * k, y * z * k - x * s, 0], [z * x * k - y * s, z * y * k + x * s, c + z * z * k, 0], [0, 0, 0, 1]]
def camera(q):
    chain, link, m = [], 'camera_link', turn((0, 0, 1), 0)
    while link in joints: chain.append(joints[link]); link = joints[link][1]
    for name, _, p, (r, pt, yw), ax in reversed(chain):
        m = mul(m, [[1, 0, 0, p[0]], [0, 1, 0, p[1]], [0, 0, 1, p[2]], [0, 0, 0, 1]])
        for a, v in (((0, 0, 1), yw), ((0, 1, 0), pt), ((1, 0, 0), r)): m = mul(m, turn(a, v))
        if name in q: m = mul(m, turn(ax, q[name]))
    return m[0][3], m[1][3], m[2][3]
off = sorted(math.dist(camera({'joint%d' % (i + 1): v for i, v in enumerate(a[1:])}), r[4:7]) for a, r in zip(arms[::5], tip[::5]) if WARP[0][1] < a[0] < WARP[-1][1])
print('카메라 위치 오차 mm: 중앙 %.2f · 최대 %.2f (%d 점)' % (off[len(off) // 2] * 1e3, off[-1] * 1e3, len(off)), file=sys.stderr)
assert off[-1] < .005

def at(rows, t):
    k = max(1, min(len(rows) - 1, bisect_right(rows, (t,)))); a, b = rows[k - 1], rows[k]
    u = max(0, min(1, (t - a[0]) / ((b[0] - a[0]) or 1))); return [p + (q - p) * u for p, q in zip(a[1:], b[1:])]
def smooth(rows, t):  # 단조 3차 (Hermite, 이웃 기울기) — 카메라와 시간이 꺾이지 않게
    k = max(1, min(len(rows) - 1, bisect_right(rows, (t,)))); p, a, b, n = rows[max(0, k - 2)], rows[k - 1], rows[k], rows[min(len(rows) - 1, k + 1)]
    h = b[0] - a[0]; u = max(0, min(1, (t - a[0]) / h)); out = []
    for i in range(1, len(a)):
        d = (b[i] - a[i]) / h; l = (a[i] - p[i]) / (a[0] - p[0]) if a is not p else d; r = (n[i] - b[i]) / (n[0] - b[0]) if n is not b else d
        ma = 0 if l * d <= 0 else 2 * l * d / (l + d); mb = 0 if r * d <= 0 else 2 * r * d / (r + d)
        out.append((2 * u**3 - 3 * u**2 + 1) * a[i] + (u**3 - 2 * u**2 + u) * h * ma + (3 * u**2 - 2 * u**3) * b[i] + (u**3 - u**2) * h * mb)
    return out

left = right = 0; before = at(robot, WARP[0][1])
for f in range(int(WARP[-1][0] * 30)):
    (t,), (x, y, yaw) = smooth(WARP, f / 30), at(robot, smooth(WARP, f / 30)[0])
    go = (x - before[0]) * math.cos(yaw) + (y - before[1]) * math.sin(yaw); spin = yaw - before[2]; before = (x, y, yaw)
    left += (go - spin * .144) / .033; right += (go + spin * .144) / .033
    grip = .019 - .003 * max(0, min(1, (t - HELD + .8) / .8)) if t < FREED else .019 - .003 * max(0, 1 - (t - FREED) / .4)
    print(*('%.5f' % v for v in (f / 30, t, x, y, yaw, *at(arms, t), grip, left, right, *at(can, t), HELD <= t < FREED, *smooth(VIEW, f / 30))))
