# 소개 사이트의 영상을 만드는 도구

**목적**: 소개 페이지의 영상 · 그림을 어느 컴퓨터에서나 다시 뽑고, 새 장면을 만든다. srf 가 바뀌면 다시 돌려 영상도 최신으로 맞춘다.
**원칙**: 화면을 사람이 녹화하지 않는다. 진짜 프로그램 (시뮬레이터 · 편집기 · 뷰어 · 데이터 스튜디오) 을 코드로 돌리고 한 장씩 받아 적는다. 그래서 끊기지 않고, 크기를 바꿔 PC (1920x960) 와 폰 (900x1080) 을 따로 뽑는다.

## 준비

- 이 저장소 옆에 `srf-examples` 를 `--recursive` 로 받는다. 만들 영상의 앱을 한 번 짓는다 (CMake · Qt6)
- `ffmpeg`, Python 3. 브라우저로 찍는 것 (`*.cjs`) 은 `pnpm install` 과 Playwright 의 Chromium
- C++ 도구는 지은 앱의 부품과 묶는다. 앱의 빌드 폴더가 소스보다 오래됐으면 다시 짓는다 (헤더와 어긋나 죽는다)

## 쓰는 법

1. **묶는다**: `build.py <film.cpp> <빌드 폴더> <타깃> <바꿀 파일> <나올 파일> [-I폴더] [--also 타깃]`

   | 도구 | 하는 일 | 앱 (빌드 폴더) | 타깃 | 바꿀 파일 | 더 줄 것 |
   |---|---|---|---|---|---|
   | `editor_film` | 월드 편집기의 창 | `libs/srf-simulator` | `srf_simulator_editor` | `src/main.cpp` | `-I<srf-simulator>/src` |
   | `drive_dump` · `fly_dump` | 주행 · 드론을 기록 | `examples/twin` | `simulator` | `simulator/main.cpp` | `-I<examples/twin> --also twin_engine` |
   | `bench_dump` · `bench_film` · `drive_film` | 팔을 기록 · 기록을 그린다 | `examples/manipulator` | `compare` | `tools/compare.cpp` | `-I<examples/manipulator>` |

2. **훑어본다**: `FILM_EVERY=12` (editor_film) 나 시각 하나로 몇 장만 뽑아 장면을 먼저 눈으로 본다
3. **뽑는다**: `video` 로 돌리면 raw RGB 가 stdout 으로 나온다. ffmpeg 에 물려 mp4 로, 포스터는 그 영상의 한 장으로
4. **넣는다**: `assets/lib/<이름>.mp4` · `-m.mp4` · `.jpg` · `-m.jpg` 넷을 두고 `src/data/films.ts` 에 이름을 적으면 `<srf-replay kind="<이름>">` 로 나온다

```bash
X=$(pwd)/../srf-examples; S=$X/libs/srf-simulator; OUT=/tmp/film; mkdir -p $OUT/art
cmake -S $S -B $OUT/build -DCMAKE_BUILD_TYPE=Release && cmake --build $OUT/build --target srf_simulator_editor -j
python3 tools/film/build.py tools/film/editor_film.cpp $OUT/build srf_simulator_editor src/main.cpp $OUT/editor_film -I$S/src

export HOME=$OUT CFFIXED_USER_HOME=$OUT FILM_ART=$OUT/art FILM_PICTURE=$OUT/my-picture.jpg   # 내 문서 · 설정에 아무것도 남지 않게 (뒤의 것은 맥)
FILM_SCENE=text $OUT/editor_film 1920 960 1.5 video | ffmpeg -f rawvideo -pix_fmt rgb24 -s 1920x960 -r 30 -i - -crf 26 -pix_fmt yuv420p -movflags +faststart $OUT/text.mp4   # 폰은 900 1080
```

편집기의 장면 (`FILM_SCENE`): 비움 = 방 꾸미기, `tune` = 기울이기 · 마찰, `touch` = 옮기고 돌리고 키우기, `paint` = 내 그림 · 재질 입히기 (`FILM_PICTURE`), `text` = 3D 와 YAML 이 함께 바뀜, `usd` = USD 를 끌어다 놓고 관절 움직이기 (`editor-usd`), `make` = 분류 라인의 디버터를 관절로 만들어 돌리기 (`editor-joints`), `god` = 도는 현장에 끼어들기 (`editor-god`, 폰은 배율 1.2), `paint` = `editor-paint` (`FILM_PICTURE` 는 정사각형), `seed` = 모양 · 배치를 더하고 seed 를 다시 뽑기 (`editor-seed`). `touch` · `text` 는 쓰지 않은 초안이다. 헤더와 부품이 어긋나면 엉뚱한 데서 죽으므로, 누가 고치는 중인 소스 말고 커밋을 따로 떠서 짓는다 (`git clone --shared`).
새 장면은 `editor_scenes.hpp` 에 함수 하나로 쓰고 `editor_film.cpp` 의 `scenes` 에 이름을 단다. 끌기 · 누르기 · 치기는 이미 있는 것을 쓴다: `glide` `click` `pull` `bring` `along` `turn` `grow` `type` `slide` `play`.

**찍을 때**: 사람의 이름 · 집 · 폴더 경로가 화면에 나오지 않게 한다. 예시는 현업에서 쓸 법한 것으로 고른다.

아래는 영상마다 만드는 법이다.

## 학습 · 트윈 · 뷰어 영상

`assets/learn/` · `assets/viz/` 의 영상을 다시 뽑는 코드. 움직임은 실제로 돌린 기록이고 로봇은 URDF 의 모델이다.
`srf-examples` 가 이 저장소 옆에 있어야 한다. 중간 파일은 `data/` 에 쌓이고 git 에는 안 올라간다.

```bash
R=$(pwd)/tools/film; X=$(pwd)/../srf-examples; ML=$X/examples/rl_recycling/ml; PH=$X/examples/physical-ai-ws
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
python3 $R/scan.py $X/examples/rgbd-slam/artifacts/maps/walk_1223_1402_v5   # → data/scan.*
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

메인 페이지의 로봇 72대 (`robots`) 는 `robots_film.cpp`: 위의 `build.py` 로 묶어 `robots_film $S/data 1920 960 video | ffmpeg …` (폰은 900 1080, 마지막 인자가 `0.5,6,11` 이면 그 초의 그림만). 넘어진 로봇이 있으면 1 로 끝난다. 사람형은 균형을 잡는 제어가 없으므로 팔은 옆으로 든다 (앞으로 들면 넘어진다).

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
A=$X/examples/rgbd-slam/artifacts
python3 $R/looks_real.py $A/maps/maze_1223_1245_v1 $A/work-splat/out/real1 $A/work-splat/out/real1/full.ply
node $R/run.cjs looks 1920 960 /tmp/looks.mp4     # 폰은 900 1080
node $R/run.cjs looks 1500 1000 - each            # → assets/looks/*.webp
```

시뮬레이터 편집기 영상 (`simulator-editor`): `editor_film.cpp` 가 srf_simulator_editor 의 진짜 창을 띄워 마우스 · 키를 넣고 한 장씩 찍는다. 편집기의 오브젝트 파일들 (main.cpp 빼고) 과 묶는다. 폰은 3D 화면만 담는다.

```bash
./editor_film 1920 960 1 video | ffmpeg -f rawvideo -pix_fmt rgb24 -s 1920x960 -r 30 -i - -crf 25 -pix_fmt yuv420p out.mp4   # 폰은 900 1080 1.5, 미리 보기는 FILM_EVERY=12
```

방 재기 영상 (`twin-meter`): `examples/twin` 의 twin-meter 를 시뮬레이터에 붙여 돌리며 1초마다 표면을 남기고 (`film/s_NNNN.ply`, 자취 body.log · surfaces.log — 원본에는 없는 기능이라 사본에 넣어 썼다), `measure_film.cpp` 가 그 표면과 원래 방을 시뮬레이터 렌더러로 그린다. 견주는 그림 두 장도 여기서 나온다.

```bash
./measure_film <기록 폴더> room.yaml <waffle_pi urdf> 1920 960 video        # 폰은 900 1080
./measure_film <기록 폴더> room.yaml <waffle_pi urdf> 1920 960 9.9 twin     # → assets/lib/measure-twin.jpg, real 이면 measure-real.jpg
```

에피소드 편집기 영상 (`data-studio-episodes`): `data-studio serve --recordings <폴더> --port 7899` 를 띄우고 (아직 자르지 않은 녹화 pick-can-1..4), `episodes.cjs` 가 브라우저로 찍는다. 한 번 찍으면 자른 자리가 저장되므로, 다시 찍을 때는 녹화를 새 폴더에 둔다.

```bash
node episodes.cjs 1920 960 1.3333333 | ffmpeg -f mjpeg -r 30 -i - -crf 26 -pix_fmt yuv420p out.mp4   # 폰은 900 1080 1.25
```

트윈 페이지의 앞뒤 영상: `calib_film.cpp` (`twin-body`, 로봇을 재는 단계) 와 `load_film.cpp` (`twin-load`, 저장한 월드와 잰 몸을 열어 달리기). examples/twin 의 simulator 와 같은 라이브러리로 묶고 `examples/twin` 을 include 경로에 넣는다. 경로는 모두 절대 경로로 준다.

```bash
./calib_film <examples/twin/configs/app.yaml> <…/worlds/room.yaml> <true.log> 1920 960 video                    # 폰은 900 1080
./load_film <examples/twin/artifacts/twin-meter/날짜_시각> <…/configs/app.yaml> <body.log> 1920 960 video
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

학습 보드 (`learn-board`): 보드를 켜고 (srf-examples `examples/<앱>/ml` 의 `./run-training-board.sh <과제> --port 8899`) `board_film.cjs` 가 진짜 화면을 누르고 굴리며 찍는다. 배우는 중이면 숫자가 찍을 때마다 다르므로 `films.ts` 의 설명을 같이 고친다.

```bash
node board_film.cjs http://127.0.0.1:8899 1920 960 1.5 learn-board.mp4            # 그림만: … 1.5 - 2,8,17 <폴더>
CRF=25 node board_film.cjs http://127.0.0.1:8899 900 1080 1.8 learn-board-m.mp4
```

학습 페이지의 시범 (`learn-demos`): recycling-ws 의 `vla_demos.cpp` 사본에 카메라를 하나 더 달아 (`film/NNNN.jpg`, 1280x960, 시뮬레이션 1/30 초마다 — 원본에는 없는 기능) `--episodes 34 --seed 21 --pick-only --dart 0` 으로 남기고, 성공한 열둘을 `demos_film.py` 로 합친다. 이미지 학습 (`learn-pictures`): `srf_recycling_ws_dataset --count 28 --seed 101` (202 · 303 · 404 도) 이 낸 그림과 정답을 `truth_film.py` 로 그린다.

```bash
python demos_film.py <data>/episodes 1920 960 000007,000001,000002,000003,000005,000009,000011,000012,000018,000019,000021,000029 | ffmpeg -f rawvideo -pix_fmt rgb24 -s 1920x960 -r 30 -i - -crf 28 -pix_fmt yuv420p out.mp4
python truth_film.py 1920 960 <data1> <data2> … | ffmpeg …                                                              # 폰은 둘 다 900 1080
```

움직임 페이지의 영상 (`motion-*`, 모두 3배속): 시뮬레이터는 제 속도로 돌려 기록하고 그릴 때 3배로 감는다 (빨리 돌리면 사진과 팔 자세의 때가 어긋나 지도에 없는 물건이 생긴다).

- 팔 (`motion-arm` · `motion-planners` · `motion-policies`): `bench_dump.cpp` 가 `examples/manipulator` 의 시험대를 돌려 기록하고 `bench_film.cpp` 가 그린다. 그 앱의 `compare` 와 같은 설정으로 묶는다. 물건은 `random.yaml` 의 seed 2, 정책 비교의 목표는 `--seed 2 --targets 8` 의 앞 넷
- 주행 (`motion-drive` · `motion-routes`): `examples/twin` 의 simulator 를 `--headless --world configs/worlds/room.yaml --port 9471` 로 띄우고 `drive_dump.cpp` 가 붙어 기록한다. 앱의 빌드 폴더가 오래됐으면 새 폴더에 짓는다 (헤더와 어긋나 죽는다)
- 드론 (`motion-fly`): `fly_dump.cpp` + `fly_world.yaml`. srf-nav 의 노드를 한 프로그램에서 돌리고, 벽에 닿으면 실패로 끝난다
- 그리기: `drive_film.cpp drive|planners|fly`. 점을 얹는 것은 `dots.hpp`

```bash
./bench_film look <기록> <manipulator.urdf> - 2 1920 960 video | ffmpeg -f rawvideo -pix_fmt rgb24 -s 1920x960 -r 30 -i - -crf 30 -pix_fmt yuv420p -movflags +faststart motion-arm.mp4   # 폰은 900 1080
./drive_film fly <기록> <drone.urdf> multi_control_description=<폴더> 1920 960 video | ffmpeg …
```

시뮬레이터 페이지의 로봇 사진 (`assets/simulator/robot-*.jpg` · `robots.jpg`): `robot_photos.py` 가 로봇마다 월드를 써서 `srf_simulator_world --picture` 로 두 번 찍어 자리를 맞추고, `robot_group.py` 가 단체 사진의 월드를 쓴다 (그 사진은 `tools/world.cpp` 의 그림 크기를 2560x1280 으로 바꾼 사본으로 찍었다). Microduck 의 모양 파일은 비상업용이라 사진을 싣지 않는다.

움직임 페이지의 드론 떼 (`swarm-*`): srf-examples 의 사본에서 `examples/swarm` 을 짓고 (포트는 다른 것과 겹치지 않게) 조장 둘 · `swarm_simulator --headless` · 웹 화면 (8195) 을 띄운 뒤 `swarm_film.cjs` 를 `examples/swarm` 에 두고 찍는다. 그 폴더의 `up.sh` 에 조장 1 을 켜는 함수 `l1` 과 `l1.pid` 가 있어야 한다. 배터리가 닳으니 한 편마다 새로 띄운다. 컴퓨터가 바쁘면 조장이 살아난 뒤 돌아오는 것이 늦어진다: 48/48 로 끝났는지, "Too close" 가 뜨지 않았는지 보고 쓴다.

```bash
ZOOM=-120 SEC=36 node swarm_film.cjs show 1920 960 show && python3 swarm_join.py show 3 swarm-show.mp4              # 폰은 900 1080, ZOOM=-60
PICTURE=<그림.png> node swarm_film.cjs command 1920 960 cmd && python3 swarm_join.py cmd 2 swarm-command.mp4
TILT=70 ZOOM=60 node swarm_film.cjs paths 1920 960 paths && python3 swarm_join.py paths 2 srf-drone-swarm.mp4 0 21           # 폰은 TILT=90 ZOOM=-60
ZOOM=-120 BACK=20 node swarm_film.cjs failover 1920 960 fail && python3 swarm_join.py fail 2 swarm-failover.mp4 0 25   # 폰은 ZOOM=-100
```

움직임 페이지의 한 줄 편대 (`snake-formation`): srf-examples `examples/multi-snake-formation-driving` 의 사본에서 `configs/worlds/lab.yaml` 의 로봇을 robot1 ~ robot4 로 바꾸고 (자리는 스크립트 머리), 통제실과 `run-simulator.sh --headless` 를 겹치지 않는 포트로 새로 띄운 뒤 찍는다. 앞의 준비 동작은 잘라 낸다: "west" 로 찍힌 장 번호 - 30 부터.

```bash
node formation_film.cjs http://127.0.0.1:8291/ out && ffmpeg -framerate 30 -start_number <west - 30> -i out/w/%05d.jpg -crf 25 -pix_fmt yuv420p -movflags +faststart snake-formation.mp4   # 폰은 out/m
```

움직임 페이지의 OpenArm 양팔 두 편. srf-examples `examples/openarm` 의 시뮬레이터 (`./run-simulator.sh --headless`) 와 웹 화면 (`./run-viz-web.sh`) 을 떠 있는 것과 겹치지 않는 포트로 띄우고, 찍기 전마다 새로 켜서 `./run-move.sh` 로 팔꿈치를 굽힌다 (joint4=1.5, joint1=왼 0.2 · 오른 -0.2). 둘 다 정말로 움직이며 적은 관절 값을 뷰어의 그리는 코드로 한 장씩 그린다.

- `openarm`: `openarm_film.mjs` 가 손끝을 끌고, 계획을 받아, 실행한다.
- `openarm-phone`: `openarm_phone_film.mjs` 가 폰 두 대의 IMU 를 SensorStream 규약으로 보내 노드 `iphone_imu_arm_teleop` 을 움직인다. 폰의 포트는 `configs/phones.yaml`.

```bash
# 폰은 600 720. 끝에 시각 (0.2,5,17) 을 주면 그 장면만. 다른 곳의 srf-examples 는 SRF_EXAMPLES=…
node tools/film/openarm_film.mjs http://127.0.0.1:8177/ 1280 640 /tmp/pc
node tools/film/openarm_phone_film.mjs http://127.0.0.1:8177/ 1280 640 /tmp/phone 5778,5779
ffmpeg -framerate 30 -i /tmp/pc/%04d.jpg -vf "scale=1920:960:flags=lanczos,fade=in:0:8,fade=out:st=<끝 - 0.5>:d=0.33" -preset slow -crf 25 -pix_fmt yuv420p -movflags +faststart openarm.mp4   # 폰은 900:1080
```

움직임 페이지의 걷기 (`chameleon`): 이것만 화면 녹화다. srf-examples `examples/chameleon` 의 시뮬레이터 창 (왼쪽) 과 웹 화면 (오른쪽) 을 같은 시각으로 나란히 둔 2532x832 녹화 (6분 21초) 에서 가장자리를 잘라 내고 16배로 감았다. 덧그린 것은 없다.

```bash
ffmpeg -i both.mp4 -filter_complex "[0]split[a][b];[a]crop=720:720:46:85,setpts=PTS/16,scale=960:960[l];[b]crop=720:720:1463:97,setpts=PTS/16,scale=960:960[r];[l][r]hstack,fps=30" -an -crf 32 -pix_fmt yuv420p -movflags +faststart chameleon.mp4
ffmpeg -i both.mp4 -filter_complex "[0]split[a][b];[a]crop=812:432:0:230,setpts=PTS/16,scale=900:480[l];[b]crop=810:540:1415:150,setpts=PTS/16,scale=900:600[r];[l][r]vstack,fps=30" -an -crf 33 -pix_fmt yuv420p -movflags +faststart chameleon-m.mp4
```

예제 페이지 (`examples` 예고편 · `chameleon-show` · `fleet` · `hand` · `default-maze` · `town-map`): srf-examples 의 시뮬레이터를 진짜로 돌리고, 그 창의 카메라만 움직여 찍는다. 로봇은 웹 뷰어의 버튼 · 키 · 지도로 움직인다. 그림에 덧그린 것은 없다.

- `director.cpp`: 시뮬레이터 창에 끼우는 dylib (`DYLD_INSERT_LIBRARIES`). 3D 화면만 1920x960 으로 두고, `시각:yaw:pitch:거리[:x:y:z]` 를 부드럽게 이으며 초당 30장까지 뜬다. 부저 소리는 끈다. 예제마다 그 빌드의 `flags.make` 에 있는 옵션으로 따로 컴파일한다 (`c++ <DEFINES INCLUDES FLAGS> -dynamiclib -undefined dynamic_lookup -F/opt/homebrew/lib -framework QtMultimedia`): `director` (chameleon) · `d-mc` (multi-control-ws) · `d-pa` (physical-ai-ws) · `d-pm` (points-map-surface) · `d-dw` (default-ws) `.dylib`
- `examples_film.mjs <촬영 폴더> <장면>`: 시뮬레이터와 웹 뷰어를 띄우고 연기시킨다. 촬영 폴더에는 위의 dylib 과, 예제 이름의 빌드 폴더, `ws/<예제>/{configs,artifacts,engine}` (복사본: 기록이 저장소에 쌓이지 않게), `worlds/{stage,arena}.yaml` 을 둔다. 마을의 3D 지도는 찍는 창에서만 글자판을 감춘다
- 무대: 그 예제의 월드에서 바닥을 `plastic_1.jpg` 에 [0.155, 0.168, 0.19], 배경을 0.315,0.34,0.385 로 바꿔 이음매를 없앤다. `hand` 는 두 로봇을 0.72 m 로 가까이 세웠다
- `examples_cut.py <촬영 폴더>`: 장면을 자르고, 빨리 감고, 잇는다 (배속은 그 안의 표). 예고편에는 있던 영상도 들어간다
