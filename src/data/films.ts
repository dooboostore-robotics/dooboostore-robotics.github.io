// 라이브러리 소개 영상 (assets/lib/<저장소>.mp4 · -m.mp4 · 포스터 .jpg). 만드는 법: tools/film/README.md
// 센서와 움직임은 시뮬레이션, 결과는 그 라이브러리의 노드가 낸 것 그대로다. keys = 영상 속 색
export interface Film { title: [string, string]; keys: Array<[string, string, string]>; note: [string, string]; alt: string }

export const FILMS: Record<string, Film> = {
  'srf-point-cloud': {
    title: ['Four cameras. One view.', '카메라 네 대가, 한 장면으로.'],
    keys: [['#6fd6c2', 'Front', '앞'], ['#ffb44d', 'Left', '왼쪽'], ['#ff7a5e', 'Rear', '뒤'], ['#7fb2ff', 'Right', '오른쪽']],
    note: ['Four simulated depth cameras, each taking its picture up to 70 ms apart, on a robot turning at 1.2 rad/s. First joined as they come: things smear by 22 to 40 cm. Then with motion compensation: they line up.', '시뮬레이터의 깊이 카메라 네 대입니다. 찍는 때가 최대 70 ms 다르고, 로봇은 1.2 rad/s로 돕니다. 처음에는 온 그대로 합쳐 22~40 cm씩 번지고, 다음에는 움직임을 보정해 겹칩니다.'],
    alt: 'Point clouds from four cameras overlap, swing into place around the robot, smear while it turns, then line up once motion is compensated',
  },
  // 데이터 페이지와 패키지 페이지 (tools/film/boxes_detect.py · boxes_film.py)
  'data-studio': {
    title: ['It draws the boxes. You check them.', '상자는 모델이. 확인은 사람이.'],
    keys: [['#6fd6c2', 'Can', '캔'], ['#7fb2ff', 'Bottle', '페트병'], ['#ffb44d', 'Carton', '종이팩'], ['#ff7a5e', 'Cardboard box', '골판지 상자'], ['#f5f5f7', 'Bin', '분리수거통']],
    note: ['Simulator pictures the model was not trained on, chosen because two or more things are in view and the light is neither very dark nor very bright. The boxes are exactly what the detector of the recycling robot in srf-examples drew, mistakes included. data-studio can take its drafts from any detector like this over HTTP.', '학습에 쓰지 않은 시뮬레이터 사진 가운데 물건이 둘 이상 보이고 너무 어둡거나 밝지 않은 것입니다. 상자는 srf-examples 분리수거 로봇의 검출 모델이 그린 그대로라 틀린 것도 있습니다. data-studio는 이런 모델을 HTTP로 연결해 초안을 받습니다.'],
    alt: 'Boxes appear one by one around a can, a bottle, cartons, a cardboard box and a bin in one camera picture; the view pulls back and boxes spread over nearly two hundred pictures',
  },
  // 시작 페이지 (tools/film/start_track.py · start_film.cpp)
  start: {
    title: ['Finds a can. Picks it up. Bins it.', '캔을 찾아, 집어서, 통에 넣습니다.'],
    keys: [],
    note: ['The film is a recorded run of the recycling mission in the simulator, 88 seconds shown in 16. Nobody steers. The log has no arm angles, so they are worked out from the recorded fingertip and wrist camera.', '영상은 시뮬레이터에서 분리수거 미션을 돌린 기록이고, 88초를 16초로 줄였습니다. 아무도 조종하지 않습니다. 팔 각도는 기록에 없어, 기록된 손끝과 손목 카메라의 자세에서 풀어냈습니다.'],
    alt: 'A small wheeled robot with an arm turns to a can lying on the carpet, picks it up, drives around two boxes and drops it into a bin',
  },
  'srf-simulator': {
    title: ['An office. A town. On your laptop.', '사무실도 마을도, 노트북 안에.'],
    keys: [],
    note: ['Drawn by the simulator itself: CoworkingWorld, RecyclingFacilityWorld and TownWorld, with TurtleBot3 arm robots and two drones driven by simple speed commands.', '시뮬레이터가 그린 그대로입니다. 코워킹 사무실, 분리수거장, 마을 월드에서 팔 달린 TurtleBot3 로봇들과 드론 두 대가 정해 둔 속도 명령으로 움직입니다.'],
    alt: 'The camera starts just behind a small robot and rises to show an office, a recycling arena and a town with robots and drones moving in them',
  },
  'srf-imu': {
    title: ['One drops out. The motion does not.', '하나가 끊겨도, 움직임은 이어집니다.'],
    keys: [['#6fd6c2', 'Phone', '폰'], ['#ffb44d', 'Board', '보드'], ['#ff7a5e', 'Second phone', '다른 폰'], ['#ffffff', 'Merged', '합친 값']],
    note: ['Three simulated IMUs at 50, 20 and 100 Hz on one moving body; the lines are the turning speed about its vertical axis. The board stops from 4 to 7 s. The second phone sends the wrong unit from 10 to 13 s and is left out.', '움직이는 몸 하나에 붙은 시뮬레이션 IMU 셋(50, 20, 100 Hz)이고, 선은 위로 선 축을 도는 빠르기입니다. 4~7초에는 보드가 끊기고, 10~13초에는 다른 폰이 틀린 단위로 보내 빠집니다.'],
    alt: 'Three sensor traces and one merged trace: the merged one stays smooth while one sensor stops and another goes wrong',
  },
  'srf-mux': {
    title: ['Your hand comes first.', '사람 손이 먼저입니다.'],
    keys: [['#6fd6c2', 'Driving itself', '자율주행'], ['#ffb44d', 'By hand', '사람']],
    note: ['A simulated robot. Both commands keep arriving; the higher priority drives. Half a second after the hand lets go, the robot goes back to its own goal.', '시뮬레이터 속 로봇입니다. 두 명령이 함께 들어오고, 우선순위가 높은 쪽이 몹니다. 손을 떼면 0.5초 뒤 원래 목표로 돌아갑니다.'],
    alt: 'A robot drives toward a goal, a person steers it aside for a moment, then it returns to the goal; the path color shows who was driving',
  },
  'srf-nav': {
    title: ['Blocked? It goes around.', '길이 막히면, 돌아갑니다.'],
    keys: [['#6fd6c2', 'Path now', '지금 가는 길'], ['#ff8f78', 'Path given up', '막혀서 버린 길']],
    note: ['A simulated robot, played 3× faster. Only the boxes are scripted: twice, one slides into the door the robot chose. The path, the cost map on the floor and the driving come from the srf-nav nodes.', '시뮬레이터 속 로봇, 3배속입니다. 정해 둔 것은 상자뿐입니다. 로봇이 고른 문을 두 번 막습니다. 길과 바닥의 비용 지도, 운전은 srf-nav 노드가 한 것입니다.'],
    alt: 'A robot heads for a door, a box blocks it, and the robot takes the other door; it happens again at the second wall before it reaches the goal',
  },
  'srf-viz': {
    title: ['One robot. Three windows.', '로봇은 하나, 창은 셋.'],
    keys: [],
    note: ['A simulated robot, played 3× faster. Web, Qt and terminal viewers connected to the same robot and were recorded together; menus are cropped out.', '시뮬레이터 속 로봇, 3배속입니다. 웹·Qt·터미널 뷰어를 같은 로봇에 붙여 함께 녹화했고, 메뉴는 잘라 냈습니다.'],
    alt: 'The same robot driving through a room, seen at once in the web viewer, the Qt viewer and the terminal viewer while the map fills in',
  },
};
