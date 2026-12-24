# 데이터 페이지 영상 (boxes) 1/2: 분리수거 앱의 검출 모델 (yolo-obb, ONNX) 을 학습에 안 쓴 시험 사진에 돌려 상자를 받는다
#   python3 boxes_detect.py <모델 폴더> <시험 사진 폴더> data/boxes.json [사진 수]
import glob, json, math, sys
import cv2, numpy as np, onnxruntime as ort

model, folder, out, count = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]) if len(sys.argv) > 4 else 10**9
meta = json.load(open(model + '/classes.json'))
classes, W, H = meta['classes'], meta['width'], meta['height']
options = ort.SessionOptions(); options.intra_op_num_threads = 6
session = ort.InferenceSession(model + '/detector.onnx', options, providers=['CPUExecutionProvider'])
name = session.get_inputs()[0].name

def detect(image, threshold=.5):
    h, w = image.shape[:2]; scale = min(W / w, H / h); nw, nh = round(w * scale), round(h * scale); left, top = (W - nw) // 2, (H - nh) // 2
    canvas = np.full((H, W, 3), 114, np.uint8); canvas[top:top + nh, left:left + nw] = cv2.resize(image, (nw, nh))
    rows = session.run(None, {name: canvas[:, :, ::-1].astype(np.float32).transpose(2, 0, 1)[None] / 255})[0][0].T
    best, kind = rows[:, 4:-1].max(1), rows[:, 4:-1].argmax(1); found = []
    for i in np.argsort(-best):
        if best[i] < threshold: break
        cx, cy, bw, bh, r = (float(v) for v in (*rows[i, :4], rows[i, -1]))
        rect = ((cx, cy), (bw, bh), math.degrees(r))
        def same(o):  # 겹친 회전 상자는 점수가 높은 것만
            area = cv2.rotatedRectangleIntersection(rect, o['rect'])[1]
            both = 0 if area is None else cv2.contourArea(cv2.convexHull(area))
            return both / (bw * bh + o['rect'][1][0] * o['rect'][1][1] - both + 1e-6) > .45
        if any(same(o) for o in found): continue
        found.append({'class': classes[kind[i]], 'score': round(float(best[i]), 3), 'rect': rect,
                      'corners': [[round((x - left) / scale / w, 5), round((y - top) / scale / h, 5)] for x, y in cv2.boxPoints(rect)]})
    for o in found: del o['rect']
    return found

result = []
for path in sorted(glob.glob(folder + '/*.png'))[:count]:
    image = cv2.imread(path)
    result.append({'path': path, 'light': round(float(image.mean()), 1), 'boxes': detect(image)})
json.dump(result, open(out, 'w'))
print(len(result), 'images', sum(len(r['boxes']) for r in result), 'boxes')
