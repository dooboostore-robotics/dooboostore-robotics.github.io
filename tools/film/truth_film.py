# 이미지 학습 영상 (learn-pictures): 시뮬레이터가 찍은 그림과, 함께 나오는 정답 (상자 · 종류 — 검출기가 배우는 것). 하나를 크게, 이어서 벽 가득.
#   python truth_film.py <w> <h> <data 폴더>… | ffmpeg …     data 폴더 = srf_recycling_ws_dataset --out 의 결과 (images/ · labels.jsonl)
import json, os, sys
from PIL import Image, ImageDraw, ImageFont

W, H, roots = int(sys.argv[1]), int(sys.argv[2]), sys.argv[3:]
tall, every = H > W, int(os.environ.get('FILM_EVERY', '1'))
COLORS = {'can': (111, 214, 194), 'pet': (127, 178, 255), 'paper': (255, 180, 77), 'obstacle': (255, 122, 94), 'bin': (245, 245, 247)}
NAMES = {'can': 'can', 'pet': 'bottle', 'paper': 'carton', 'obstacle': 'box', 'bin': 'bin'}
FONT = ImageFont.truetype('/System/Library/Fonts/Helvetica.ttc', 34)
ease = lambda u: (lambda v: v * v * (3 - 2 * v))(max(0.0, min(1.0, u)))

items = []
for root in roots:
    for line in open(root + '/labels.jsonl'):
        r = json.loads(line)
        seen = [o for o in r['objects'] if o.get('visible') and o.get('bbox') and (o.get('visible_ratio') or 0) > .3 and o['category'] in COLORS]
        light = r['scene']['light']
        if seen and .38 < light < 1.25: items.append((len({o['category'] for o in seen}), sum(o['pixels'] for o in seen), root + '/' + r['image'], seen))
items.sort(key=lambda i: (-i[0], -i[1]))
cols, rows = (5, 8) if tall else (8, 7)
need = cols * rows
print('pictures', len(items), 'cells', need, file=sys.stderr)
wall = [items[i % len(items)] for i in range(need)]
home = (cols // 2 - 1, rows // 2)
order = [(c, r) for r in range(rows) for c in range(cols)]
i = order.index(home); wall[i], wall[0] = wall[0], wall[i]


def draw(item, size, show, big=False):          # show: 0–1, 물건이 하나씩 칠해진다
    image = Image.open(item[2]).convert('RGB')
    w, h = image.size
    want = size[0] / size[1]
    if w / h > want: d = (w - h * want) / 2; box = (d, 0, w - d, h)
    else: d = (h - w / want) / 2; box = (0, d, w, h - d)
    out = image.resize(size, Image.LANCZOS, box=box)
    k = size[0] / (box[2] - box[0])
    layer = Image.new('RGBA', size, (0, 0, 0, 0)); pen = ImageDraw.Draw(layer)
    for n, o in enumerate(item[3]):
        a = ease(show * len(item[3]) - n)
        if a <= 0: continue
        pts = [((x - box[0]) * k, (y - box[1]) * k) for x, y in ((o['bbox'][0], o['bbox'][1]), (o['bbox'][2], o['bbox'][1]), (o['bbox'][2], o['bbox'][3]), (o['bbox'][0], o['bbox'][3]))]
        color = COLORS[o['category']]
        pen.polygon(pts, fill=color + (int(70 * a),))
        pen.line(pts + pts[:1], fill=color + (int(255 * a),), width=max(2, round(size[0] / 260)), joint='curve')
        if big and a > .5:
            x, y = max(12, min(p[0] for p in pts)), max(12, min(p[1] for p in pts) - 52)
            t = NAMES[o['category']]; tw = pen.textlength(t, font=FONT)
            x = min(x, size[0] - tw - 40)
            pen.rounded_rectangle((x, y, x + tw + 28, y + 46), 12, fill=color + (255,)); pen.text((x + 14, y + 5), t, font=FONT, fill=(4, 27, 23, 255))
    out.paste(layer, (0, 0), layer)
    return out


cell = (W / cols, H / rows)
hold, zoom, tail = 66, 70, 80
seen_at = {}
out = sys.stdout.buffer
for f in range(0, hold + zoom + tail, every):
    u = ease((f - hold) / zoom)
    s = (W / cell[0]) ** (1 - u)                # 확대 배율: 한 칸이 화면 가득 → 제 크기
    cw, ch = cell[0] * s, cell[1] * s
    x0, y0 = home[0] * cell[0] * u, home[1] * cell[1] * u
    page = Image.new('RGB', (W, H), (0, 0, 0))
    for n, (c, r) in enumerate(order):
        x, y = x0 + (c - home[0]) * cw, y0 + (r - home[1]) * ch
        if x >= W or y >= H or x + cw <= 0 or y + ch <= 0: continue
        first = seen_at.setdefault((c, r), f)
        show = (f - 14) / 34 if (c, r) == home else (f - first - 6 - (c * 7 + r * 5) % 18) / 16
        size = (max(1, round(x + cw) - round(x)), max(1, round(y + ch) - round(y)))
        page.paste(draw(wall[n], size, show, big=(c, r) == home and u < .25), (round(x), round(y)))
    out.write(page.tobytes())
print('frames', hold + zoom + tail, file=sys.stderr)
