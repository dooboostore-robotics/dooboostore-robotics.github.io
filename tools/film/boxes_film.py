# 데이터 페이지 영상 (boxes) 2/2: 사진 한 장에 상자가 하나씩 → 뒤로 빠지며 수백 장에 번진다. 상자는 boxes_detect.py 가 받은 그대로 (고치지 않는다)
#   python3 boxes_film.py data/boxes.json <w> <h> video | ffmpeg -f rawvideo -pix_fmt bgr24 -s <w>x<h> -r 30 -i - …      마지막 인자에 "2.5,6" 처럼 초를 주면 그 장면만
import json, math, random, sys
import cv2, numpy as np

rows, W, H, mode = json.load(open(sys.argv[1])), int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
FPS, LENGTH, HERO = 30, 11.0, '001154'
COLOR = {'can': (111, 214, 194), 'pet': (127, 178, 255), 'paper': (255, 180, 77), 'obstacle': (255, 122, 94), 'bin': (245, 245, 247)}  # data/films.ts 의 keys 와 같게
KIND = lambda b: b['class'].split('/')[0]
for r in rows: r['boxes'] = [b for b in r['boxes'] if KIND(b) in COLOR and b['class'] != 'obstacle/gripper']
hero = next(r for r in rows if r['path'].endswith(HERO + '.png'))
rest = [r for r in rows if r is not hero and len(r['boxes']) >= 2 and 55 < r['light'] < 175]  # 물건이 둘 넘게 보이고 너무 어둡거나 밝지 않은 것
random.Random(4).shuffle(rest)

tall = H > W
near, far = (W * .98, W / 5.6) if tall else (W * .66, W / 12.6)  # 사진 한 장의 화면 너비: 처음 · 끝
GAP = .05
half = (math.ceil(W / far / (1 + GAP) / 2 + .5), math.ceil(H / (far * 9 / 16) / (1 + GAP * 16 / 9) / 2 + .5))
cells = sorted(((x, y) for x in range(-half[0], half[0] + 1) for y in range(-half[1], half[1] + 1)), key=lambda c: math.hypot(c[0] * 16, c[1] * 9))
tiles = []
for cell, r in zip(cells, [hero] + rest):
    image = cv2.imread(r['path']); levels = [image]
    while levels[-1].shape[1] > 60: levels.append(cv2.resize(levels[-1], None, fx=.5, fy=.5, interpolation=cv2.INTER_AREA))
    tiles.append((cell, levels, sorted(r['boxes'], key=lambda b: b['corners'][0][0])))
print(len(cells), 'cells', len(tiles), 'images', sum(len(t[2]) for t in tiles), 'boxes', file=sys.stderr)

ease = lambda u: (lambda v: v * v * v * (v * (v * 6 - 15) + 10))(min(1, max(0, u)))
ramp = lambda t, a, b: min(1, max(0, (t - a) / (b - a)))

def outline(frame, points, color, u, width, fill):
    points = np.array(points, np.float64); edge = np.roll(points, -1, 0) - points; length = np.hypot(*edge.T); left = u * length.sum(); path = [points[0]]
    for p, e, l in zip(points, edge, length):
        if left <= 0: break
        path.append(p + e * min(1, left / max(l, 1e-6))); left -= l
    color = color[::-1]
    if fill > 0:
        x0, y0 = np.maximum(np.floor(points.min(0)).astype(int), 0); x1, y1 = np.ceil(points.max(0)).astype(int) + 1
        part = frame[y0:y1, x0:x1]
        if part.size:
            over = part.copy(); cv2.fillConvexPoly(over, np.round((points - (x0, y0)) * 16).astype(np.int32), color, cv2.LINE_AA, 4); cv2.addWeighted(over, fill, part, 1 - fill, 0, part)
    cv2.polylines(frame, [np.round(np.array(path) * 16).astype(np.int32)], False, color, max(1, round(width)), cv2.LINE_AA, 4)

def draw(t):
    frame = np.zeros((H, W, 3), np.uint8)
    zoom = near * (far / near) ** ease(ramp(t, 3.3, 8.2)) * (1 + .03 * ramp(t, 0, 3.3) * (1 - ease(ramp(t, 3.3, 5))))
    dim = 1 - .62 * ease(ramp(t, 7.6, 9.2))  # 끝에는 사진이 물러나고 상자만 남는다
    boxes = []
    for (cx, cy), levels, found in tiles:
        w, h = zoom, zoom * 9 / 16; x, y = W / 2 + cx * w * (1 + GAP) - w / 2, H / 2 + cy * (h + w * GAP) - h / 2
        if x >= W or y >= H or x + w <= 0 or y + h <= 0: continue
        first = cx == 0 and cy == 0
        light = dim * (1 if first else ease(ramp(t, 3.0, 4.6)))
        if light <= 0: continue
        level = levels[min(len(levels) - 1, max(0, int(math.log2(640 / w))))] if w < 640 else levels[0]
        x0, y0, x1, y1 = max(0, math.floor(x)), max(0, math.floor(y)), min(W, math.ceil(x + w)), min(H, math.ceil(y + h)); s = w / level.shape[1]
        part = cv2.warpAffine(level, np.float32([[s, 0, x - x0 + s / 2 - .5], [0, s, y - y0 + s / 2 - .5]]), (x1 - x0, y1 - y0), flags=cv2.INTER_CUBIC if s > 1 else cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
        frame[y0:y1, x0:x1] = (part * light).astype(np.uint8) if light < 1 else part
        for i, b in enumerate(found):
            start = .7 + i * .36 if first else 4.1 + math.hypot(cx, cy * 9 / 16) * .34 + i * .07
            u = ramp(t, start, start + (.42 if first else .3))
            if u > 0: boxes.append(([(x + a * w, y + c * h) for a, c in b['corners']], COLOR[KIND(b)], ease(u), max(1.6, min(5, w / 240)), .2 * ramp(t, start + .3, start + .6)))
    for b in boxes: outline(frame, *b)
    fade = ramp(t, 0, .4) * (1 - ramp(t, LENGTH - .5, LENGTH - .05))
    return frame if fade >= 1 else (frame * fade).astype(np.uint8)

for t in ([i / FPS for i in range(int(LENGTH * FPS))] if mode == 'video' else map(float, mode.split(','))): sys.stdout.buffer.write(draw(t).tobytes())
