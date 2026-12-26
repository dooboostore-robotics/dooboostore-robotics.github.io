# 모방 학습 시범 영상 (learn-demos): 재활용 로봇의 "시뮬레이터 선생" 이 물건을 집는 시범. 하나를 크게 (바깥 · 손목 카메라 · 기록된 팔 값), 이어서 열두 개를 한꺼번에.
#   python demos_film.py <data/episodes> <w> <h> <회차,회차,…(12)> | ffmpeg -f rawvideo -pix_fmt rgb24 …
#   회차 폴더: rgb/NNNN.jpg (손목, 10 Hz) · steps.jsonl · film/NNNN.jpg (바깥, 30 Hz — 시범 생성기 사본에 카메라를 하나 더 단 것)
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

root, W, H, names = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4].split(',')
tall, every = H > W, int(os.environ.get('FILM_EVERY', '1'))
FONT = lambda n: ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc', n)
COLORS = [(111, 214, 194), (255, 180, 77), (255, 122, 94), (127, 178, 255), (245, 245, 247)]
LABELS = ['joint 1', 'joint 2', 'joint 3', 'joint 4', 'gripper']
ease = lambda u: (lambda v: v * v * (3 - 2 * v))(max(0.0, min(1.0, u)))
count = {n: len(os.listdir(f'{root}/{n}/film')) for n in names}
cache = {}


def outside(name, k, size):
    k = max(0, min(count[name] - 1, k))
    image = Image.open(f'{root}/{name}/film/{k:04d}.jpg')
    w, h = image.size
    want = size[0] / size[1]
    if w / h > want: d = (w - h * want) / 2; box = (d, 0, w - d, h)
    else: d = (h - w / want) / 2; box = (0, d, w, h - d)
    return image.resize(size, Image.LANCZOS, box=box)


main = names[0]
steps = [json.loads(line) for line in open(f'{root}/{main}/steps.jsonl')]
series = [[s['action']['joints'][j] for s in steps] for j in range(4)] + [[s['action']['gripper'] for s in steps]]


def side(k, w, h):  # 손목 카메라 + 선생이 낸 팔 값
    out = Image.new('RGB', (w, h), (0, 0, 0))
    i = min(len(steps) - 1, k // 3)
    ph = w * 9 // 16
    if tall:
        ph = h
        cam = Image.open(f'{root}/{main}/{steps[i]["rgb"]}')
        cw = w // 2
        d = (cam.width - cam.height * cw / ph) / 2
        out.paste(cam.resize((cw, ph), Image.LANCZOS, box=(d, 0, cam.width - d, cam.height)), (0, 0))
        x0, y0, gw, gh = cw + 28, 60, w - cw - 56, h - 90
    else:
        cam = Image.open(f'{root}/{main}/{steps[i]["rgb"]}')
        out.paste(cam.resize((w, ph), Image.LANCZOS), (0, 0))
        x0, y0, gw, gh = 44, ph + 60, w - 88, h - ph - 100
    d = ImageDraw.Draw(out)
    row = gh / 5
    for j, values in enumerate(series):
        lo, hi = min(values), max(values)
        y = y0 + row * j
        at = lambda n: (x0 + gw * n / (len(values) - 1), y + row * .84 - (row * .52) * ((values[n] - lo) / ((hi - lo) or 1)))
        d.text((x0, y - 4), LABELS[j], font=FONT(20 if tall else 22), fill=(161, 161, 166))
        d.line([at(n) for n in range(len(values))], fill=(58, 58, 62), width=3)
        if i > 0: d.line([at(n) for n in range(i + 1)], fill=COLORS[j], width=5, joint='curve')
        px, py = at(i)
        d.ellipse((px - 7, py - 7, px + 7, py + 7), fill=COLORS[j])
    return out


big = (900, 660) if tall else (1280, 960)       # 하나를 크게 볼 때의 자리
cols, rows, home = (3, 4, (1, 1)) if tall else (4, 3, (1, 1))
cell = (W / cols, H / rows)
order = [(c, r) for r in range(rows) for c in range(cols)]
order.remove(home); order.insert(0, home)
first = count[main]                             # 앞: 하나를 끝까지
second = max(count[n] for n in names)           # 뒤: 열두 개를 처음부터
move = 26
out = sys.stdout.buffer
total = first + move + second + 24
for f in range(0, total, every):
    page = Image.new('RGB', (W, H), (0, 0, 0))
    u = ease((f - first) / move)
    # 처음 것이 놓이는 네모: 큰 자리 → 자기 칸
    w = big[0] + (cell[0] - big[0]) * u; h = big[1] + (cell[1] - big[1]) * u
    x = home[0] * cell[0] * u; y = home[1] * cell[1] * u
    if u < 1:
        k = f if f < first else first - 1
        if u > 0:
            for n, (c, r) in zip(names[1:], order[1:]):
                cx, cy = x + (c - home[0]) * w, y + (r - home[1]) * h
                if cx < W and cy < H and cx + w > 0 and cy + h > 0: page.paste(outside(n, 0, (round(w) + 1, round(h) + 1)), (round(cx), round(cy)))
        page.paste(outside(main, k, (round(w) + 1, round(h) + 1)), (round(x), round(y)))
        if tall: page.paste(side(k, W, H - big[1]), (0, round(big[1] + (H - big[1]) * u)))
        else: page.paste(side(k, W - big[0], H), (round(big[0] + (W - big[0]) * u), 0))
    else:
        k = f - first - move
        for n, (c, r) in zip(names, order):
            page.paste(outside(n, k, (round(cell[0]) - 2, round(cell[1]) - 2)), (round(c * cell[0]) + 1, round(r * cell[1]) + 1))
    out.write(page.tobytes())
print('frames', total, file=sys.stderr)
