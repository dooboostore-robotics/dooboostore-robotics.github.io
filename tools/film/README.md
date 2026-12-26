# 학습 · 트윈 · 뷰어 영상 만들기

`assets/learn/` · `assets/viz/` 의 영상을 다시 뽑는 코드. 움직임은 실제로 돌린 기록이고 로봇은 URDF 의 모델이다.
`srf-examples` 가 이 저장소 옆에 있어야 한다. 중간 파일은 `data/` 에 쌓이고 git 에는 안 올라간다.

```bash
R=$(pwd)/tools/film; X=$(pwd)/../srf-examples; ML=$X/tests/rl_recycling/ml; PH=$X/examples/physical-ai-ws
mkdir -p $R/data

# 1. 로봇 모델 → data/hi.*, lo.*
python3 $R/model.py

# 2. 학습: 체크포인트 세 개를 시험 방 500개에서 돌린다 → data/tracks3.json   ($python 은 $ML/run-evaluate.sh 가 쓰는 것)
(cd $ML && PYTHONPATH=$ML "$python" $R/rooms.py $ML/rl_nav/runs/<run> $R/data/tracks3.json 0 100 610)

# 3. 트윈: 녹화를 짐작한 값 · 맞춘 값으로 다시 튼다 → data/curve_201..208.csv
BUILD_DIR=/tmp/phys-build $PH/build.sh twin && cd /tmp/phys-build
F=CMakeFiles/physical_ai_twin_score.dir
eval c++ $(grep -h '^CXX_' $F/flags.make | sed 's/^CXX_[A-Z]* = //' | tr '\n' ' ') -I$PH/twin -c $R/twin_dump.cpp -o dump.o
eval $(sed "s#$F/twin/score_main.cpp.o -o physical_ai_twin_score#dump.o -o dump#" $F/link.txt)
for s in 201 202 203 204 205 206 207 208; do
  ./dump --answers $PH/artifacts/truth/answers/$s --motion curve --recording $PH/artifacts/twin/runs/$s/curve.mcap \
    --found $PH/artifacts/twin/found/$s/found.yaml --phase 0.01 > $R/data/curve_$s.csv
done

# 4. 둘을 장면 데이터로 → data/rooms.json, twin.json
python3 $R/data.py

# 5. 영상 (NVIDIA 노트북). kind 는 rooms · one · twin, 폰용은 세로 크기로 -m.mp4
export __NV_PRIME_RENDER_OFFLOAD=1 __GLX_VENDOR_LIBRARY_NAME=nvidia VK_ICD_FILENAMES=/usr/share/vulkan/icd.d/nvidia_icd.json
node $R/run.cjs twin 1920 1080 - 5.8            # 그 시각의 그림만
node $R/run.cjs twin 1920 1080 /tmp/twin.mp4    # 영상 + 화면 숫자 (twin.cues.json, 초당 10개)
```

뷰어 영상 (진짜 방, `scan`): 저장한 지도 폴더 하나면 된다. 용량은 뽑은 뒤 `ffmpeg -crf 30` 으로 줄였다.

```bash
python3 $R/scan.py $X/tests/rgbd-slam/artifacts/maps/walk_1223_1402_v5   # → data/scan.*
node $R/run.cjs scan 1920 960 /tmp/scan.mp4
```

라이브러리 소개 영상 (`assets/lib/<저장소>.mp4`, 글은 `src/data/films.ts`): `*_dump.cpp` 가 진짜 노드를 시뮬레이션 입력으로 돌린다. srf 라이브러리들의 헤더와 빌드한 .a 로 묶는다.

```bash
./concat_dump $R/data/concat        # srf-point-cloud: 카메라 넷 → kind concat
./imu_dump > $R/data/imu.json       # srf-imu: IMU 셋 → kind imu
./mux_dump > $R/data/mux.json       # srf-mux: 자율주행 + 사람 → kind mux   (URDF 경고가 앞에 나오면 [[ 로 시작하는 줄만)
```

주행 영상 (`srf-nav`): `nav_dump.cpp` 가 srf-nav 의 노드들을 srf-simulator 방에서 돌려 `data/nav.json` · `nav.costs` 를 쓴다 → kind nav.

뷰어 셋 영상 (`srf-viz`): 같은 로봇에 붙은 세 뷰어를 함께 녹화하고 (파일 이름이 시각) 합친다. 쓰는 법은 각 파일 머리에 있다.

- 웹 `web_grab.cjs` → wb/ · Qt `qt_grab.cpp` (LD_PRELOAD) → qt/ · 터미널 `tui_grab.py` → tu/. 터미널은 웹이 로봇을 고른 뒤에 켠다 (먼저 붙으면 웹이 터미널 뷰어를 기준으로 잡는다)
- `CRF=31 node $R/viewers.cjs <녹화 폴더> 1920 960 out.mp4`, 폰은 900 1080

시작 페이지 영상 (`start`): `start_track.py` 가 미션 기록과 URDF 에서 프레임마다의 자세 (`data/start.txt`) 를 만들고 (팔은 손끝 · 손목 카메라에서 IK), `start_film.cpp` 가 시뮬레이터 렌더러로 그린다: `./start_film data/start.txt <recycling urdf> 1920 960 video | ffmpeg …` (폰은 900 1080). 묶는 것은 `sim_film.cpp` 와 같다.

시뮬레이터 영상은 `sim_film.cpp` (srf-simulator 의 robots · assets · render · core 와 MuJoCo, Qt6Gui, EGL 로 묶는다). 세 월드를 이어 붙인다: `(for n in coworking recycling town; do ./sim_film $n 1920 960 video; done) | ffmpeg -f rawvideo -pix_fmt rgb24 -s 1920x960 -r 30 -i - -crf 30 -pix_fmt yuv420p out.mp4`

데이터 페이지 영상 (`data-studio`): 분리수거 앱의 검출 모델을 학습에 안 쓴 시험 사진에 돌리고 (CPU 6 스레드로 7분), 그 상자를 그대로 그린다.

```bash
A=$X/examples/recycling-ws/artifacts
python3 $R/boxes_detect.py $A/models/detector/obb_40k $A/data-maker/engines/engine-simulator-detector/sim_obb40k/10_sim/rs_color $R/data/boxes.json
python3 $R/boxes_film.py $R/data/boxes.json 1920 960 video | ffmpeg -f rawvideo -pix_fmt bgr24 -s 1920x960 -r 30 -i - -crf 29 -pix_fmt yuv420p out.mp4   # 폰은 900 1080
```

다시 뽑으면 `src/components/Replay.ts` 의 `ARRIVED` · `OFF` 를 새 cues 값으로, 페이지 각주의 숫자도 같이 바꾼다.

팔 영상 (`srf-manipulation`): `arm_film.cpp` 가 ArmServoNode 와 계획기 둘을 돌려 나온 관절값을 시뮬레이터 렌더러로 그린다. srf-manipulation 과 `sim_film.cpp` 의 라이브러리로 묶는다. 쓰는 법은 파일 머리에 있다 (두 길이 정말 닿는지 · 안 닿는지 재서, 어긋나면 그리지 않고 끝난다).

아이폰 영상 (`iphone-srf`): 진짜 폰 녹화의 `imu/data` 15초만 `data/iphone.json` 에 줄마다 [초, 자세 xyzw, 각속도 xyz] 로 넣는다 → kind iphone. 녹화의 카메라 · 위치는 쓰지 않는다.

여섯 모습 비교 (`srf-point-cloud-reconstruction`): 진짜 미로의 저장된 지도에서 미로만 오려 낸다 (둘레 사무실은 파일에도 안 들어간다) → kind looks. 영상과, 페이지에서 끌어 보는 그림 여섯 장.

```bash
A=$X/tests/rgbd-slam/artifacts
python3 $R/looks_real.py $A/maps/maze_1223_1245_v1 $A/work-splat/out/real1 $A/work-splat/out/real1/full.ply
node $R/run.cjs looks 1920 960 /tmp/looks.mp4     # 폰은 900 1080
node $R/run.cjs looks 1500 1000 - each            # → assets/looks/*.webp
```

시뮬레이터 편집기 영상 (`simulator-editor`): `editor_film.cpp` 가 srf_simulator_editor 의 진짜 창을 띄워 마우스 · 키를 넣고 한 장씩 찍는다. 편집기의 오브젝트 파일들 (main.cpp 빼고) 과 묶는다. 폰은 3D 화면만 담는다.

```bash
./editor_film 1920 960 1 video | ffmpeg -f rawvideo -pix_fmt rgb24 -s 1920x960 -r 30 -i - -crf 25 -pix_fmt yuv420p out.mp4   # 폰은 900 1080 1.5, 미리 보기는 FILM_EVERY=12
```

방 재기 영상 (`twin-meter`): `tests/twin` 의 twin-meter 를 시뮬레이터에 붙여 돌리며 1초마다 표면을 남기고 (`film/s_NNNN.ply`, 자취 body.log · surfaces.log — 원본에는 없는 기능이라 사본에 넣어 썼다), `measure_film.cpp` 가 그 표면과 원래 방을 시뮬레이터 렌더러로 그린다. 견주는 그림 두 장도 여기서 나온다.

```bash
./measure_film <기록 폴더> room.yaml <waffle_pi urdf> 1920 960 video        # 폰은 900 1080
./measure_film <기록 폴더> room.yaml <waffle_pi urdf> 1920 960 9.9 twin     # → assets/lib/measure-twin.jpg, real 이면 measure-real.jpg
```

에피소드 편집기 영상 (`data-studio-episodes`): `data-studio serve --recordings <폴더> --port 7899` 를 띄우고 (아직 자르지 않은 녹화 pick-can-1..4), `episodes.cjs` 가 브라우저로 찍는다. 한 번 찍으면 자른 자리가 저장되므로, 다시 찍을 때는 녹화를 새 폴더에 둔다.

```bash
node episodes.cjs 1920 960 1.3333333 | ffmpeg -f mjpeg -r 30 -i - -crf 26 -pix_fmt yuv420p out.mp4   # 폰은 900 1080 1.25
```

트윈 페이지의 앞뒤 영상: `calib_film.cpp` (`twin-body`, 로봇을 재는 단계) 와 `load_film.cpp` (`twin-load`, 저장한 월드와 잰 몸을 열어 달리기). tests/twin 의 simulator 와 같은 라이브러리로 묶고 `tests/twin` 을 include 경로에 넣는다. 경로는 모두 절대 경로로 준다.

```bash
./calib_film <tests/twin/configs/app.yaml> <…/worlds/room.yaml> <true.log> 1920 960 video                    # 폰은 900 1080
./load_film <tests/twin/artifacts/twin-meter/날짜_시각> <…/configs/app.yaml> <body.log> 1920 960 video
```

편집기에서 기울이고 마찰을 바꾸는 영상 (`simulator-tune`): 위의 `editor_film.cpp` 그대로이고 장면만 다르다. `tune_world.yaml` 을 연다. 닿는 둘 가운데 큰 마찰이 쓰이므로 널빤지의 마찰을 처음부터 낮게 둔다.

```bash
FILM_SCENE=tune FILM_WORLD=$PWD/tune_world.yaml ./editor_film 1920 960 1.2 video | ffmpeg -f rawvideo -pix_fmt rgb24 -s 1920x960 -r 30 -i - -crf 26 -pix_fmt yuv420p out.mp4   # 폰은 900 1080 1.5
```

라벨러 영상 (`data-studio-labeler`): recycling-ws 의 검출기 (`tools/detect_server.py --port 8768`) 와 라벨러를 켜고 `labeler.cjs` 가 찍는다. 클래스는 검출기 폴더의 classes.json 과 같아야 한다 (다르면 상자가 버려진다). 한 번 찍으면 라벨이 저장되므로 세션을 새로 복사해 다시 찍는다. 라벨러에는 폰 배치가 없어, 폰은 같은 영상에서 사진 · 목록 · 상자 칸을 잘라 엮고 내보내기 창 앞에서 끝낸다.

```bash
data-studio serve --sessions lab --classes classes.json --detect-url http://127.0.0.1:8768 --port 7898
node labeler.cjs 1920 960 1.2 | ffmpeg -f mjpeg -r 30 -i - -crf 25 -pix_fmt yuv420p out.mp4
ffmpeg -i out.mp4 -filter_complex "[0]split=3[a][b][c];[a]crop=1030:578:451:336,scale=900:504[p];[b]crop=310:500:0:206,scale=356:576[l];[c]crop=300:317:1620:62,scale=544:576[r];[l][r]hstack[d];[p][d]vstack" -frames:v 478 -crf 26 -pix_fmt yuv420p out-m.mp4
```

학습 페이지의 시범 (`learn-demos`): recycling-ws 의 `vla_demos.cpp` 사본에 카메라를 하나 더 달아 (`film/NNNN.jpg`, 1280x960, 시뮬레이션 1/30 초마다 — 원본에는 없는 기능) `--episodes 34 --seed 21 --pick-only --dart 0` 으로 남기고, 성공한 열둘을 `demos_film.py` 로 합친다. 이미지 학습 (`learn-pictures`): `srf_recycling_ws_dataset --count 28 --seed 101` (202 · 303 · 404 도) 이 낸 그림과 정답을 `truth_film.py` 로 그린다.

```bash
python demos_film.py <data>/episodes 1920 960 000007,000001,000002,000003,000005,000009,000011,000012,000018,000019,000021,000029 | ffmpeg -f rawvideo -pix_fmt rgb24 -s 1920x960 -r 30 -i - -crf 28 -pix_fmt yuv420p out.mp4
python truth_film.py 1920 960 <data1> <data2> … | ffmpeg …                                                              # 폰은 둘 다 900 1080
```
