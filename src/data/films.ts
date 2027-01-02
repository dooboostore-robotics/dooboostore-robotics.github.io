// 라이브러리 소개 영상 (assets/lib/<저장소>.mp4 · -m.mp4 · 포스터 .jpg). 만드는 법: tools/film/README.md
// 센서와 움직임은 시뮬레이션, 결과는 그 라이브러리의 노드가 낸 것 그대로다. keys = 영상 속 색
export interface Film { title: [string, string]; keys: Array<[string, string, string]>; note: [string, string]; alt: string }

export const FILMS: Record<string, Film> = {
  'srf-point-cloud': {
    title: ['Four cameras. One view.', '카메라 네 대가, 한 장면으로.'],
    keys: [['#6fd6c2', 'Front', '앞'], ['#ffb44d', 'Left', '왼쪽'], ['#ff7a5e', 'Rear', '뒤'], ['#7fb2ff', 'Right', '오른쪽']],
    note: ['Four depth cameras, each taking its picture up to 70 ms apart, on a robot turning at 1.2 rad/s. First joined as they come: things smear by 22 to 40 cm. Then with motion compensation: they line up.', '깊이 카메라 네 대입니다. 찍는 때가 최대 70 ms 다르고, 로봇은 1.2 rad/s로 돕니다. 처음에는 온 그대로 합쳐 22~40 cm씩 번지고, 다음에는 움직임을 보정해 겹칩니다.'],
    alt: 'Point clouds from four cameras overlap, swing into place around the robot, smear while it turns, then line up once motion is compensated',
  },
  // 데이터 페이지와 패키지 페이지 (tools/film/boxes_detect.py · boxes_film.py)
  'data-studio': {
    title: ['It draws the boxes. You check them.', '상자는 모델이. 확인은 사람이.'],
    keys: [['#6fd6c2', 'Can', '캔'], ['#7fb2ff', 'Bottle', '페트병'], ['#ffb44d', 'Carton', '종이팩'], ['#ff7a5e', 'Cardboard box', '골판지 상자'], ['#f5f5f7', 'Bin', '분리수거통']],
    note: ['Pictures the model was not trained on, chosen because two or more things are in view and the light is neither very dark nor very bright. The boxes are exactly what the detector of the recycling robot in srf-examples drew. data-studio can take its drafts from any detector like this over HTTP.', '학습에 쓰지 않은 사진 가운데 물건이 둘 이상 보이고 너무 어둡거나 밝지 않은 것입니다. 상자는 srf-examples 분리수거 로봇의 검출 모델이 그린 그대로입니다. data-studio는 이런 모델을 HTTP로 연결해 초안을 받습니다.'],
    alt: 'Boxes appear one by one around a can, a bottle, cartons, a cardboard box and a bin in one camera picture; the view pulls back and boxes spread over nearly two hundred pictures',
  },
  // 움직임 페이지의 팔: srf-examples examples/openarm (tools/film/openarm_film.mjs)
  openarm: {
    title: ['Drag the hand. See the way. Send it.', '손끝을 끌고, 길을 보고, 보냅니다.'],
    keys: [['#ffdc5a', 'The way of the hand', '손이 갈 길'], ['#6aa9ff', 'Where it will go', '팔이 갈 자리'], ['#ff6b6b', 'Out of reach: it stays', '닿지 않는 곳: 안 갑니다']],
    note: ['', ''],
    alt: 'A pointer drags the hand of each arm of a two-armed robot; a yellow line shows the planned way, a see-through blue arm runs along it, and after a press on Execute the arm goes there. A last drag too far down turns red and the arm stays',
  },
  // tools/film/openarm_phone_film.mjs
  'openarm-phone': {
    title: ['Turn your iPhone. The arm follows.', '아이폰을 돌리면, 팔이 따라옵니다.'],
    keys: [['#ffb347', 'Left phone, left arm', '왼손의 폰, 왼팔'], ['#4fc3f7', 'Right phone, right arm', '오른손의 폰, 오른팔'], ['#ff6b6b', 'It cannot go further', '더는 못 가는 곳']],
    note: ['', ''],
    alt: 'Two iPhones turn left and right of a two-armed robot; when a phone is raised, turned or rolled the hand of its arm goes the same way, and an arm that would touch its own body stops and turns red',
  },
  // 시작 페이지 (tools/film/start_track.py · start_film.cpp)
  start: {
    title: ['Finds a can. Picks it up. Bins it.', '캔을 찾아, 집어서, 통에 넣습니다.'],
    keys: [],
    note: ['The film is a recorded run of the recycling mission, 88 seconds shown in 16. Nobody steers. The log has no arm angles, so they are worked out from the recorded fingertip and wrist camera.', '영상은 분리수거 미션을 돌린 기록이고, 88초를 16초로 줄였습니다. 아무도 조종하지 않습니다. 팔 각도는 기록에 없어, 기록된 손끝과 손목 카메라의 자세에서 풀어냈습니다.'],
    alt: 'A small wheeled robot with an arm turns to a can lying on the carpet, picks it up, drives around two boxes and drops it into a bin',
  },
  // 메인 페이지 (tools/film/robots_film.cpp)
  robots: {
    title: ['Seventy-two robots. One world.', '로봇 72대가, 한 세상에.'],
    keys: [],
    note: ['', ''],
    alt: 'The camera starts at the face of a humanoid robot and pulls back over rows of humanoids, four-legged robots and arms that raise their arms in a wave while drones take off behind them',
  },
  'srf-simulator': {
    title: ['An office. A town. On your laptop.', '사무실도 마을도, 노트북 안에.'],
    keys: [],
    note: ['The coworking, recycling-facility and town worlds, with TurtleBot3 arm robots and two drones driven by simple speed commands.', '코워킹 사무실, 분리수거장, 마을 월드에서 팔 달린 TurtleBot3 로봇들과 드론 두 대가 정해 둔 속도 명령으로 움직입니다.'],
    alt: 'The camera starts just behind a small robot and rises to show an office, a recycling arena and a town with robots and drones moving in them',
  },
  // 시뮬레이터 페이지 (tools/film/editor_film.cpp)
  'simulator-editor': {
    title: ['Drag it in. Press Play.', '끌어다 놓고, 재생.'],
    keys: [],
    note: ['The editor\'s own window, recorded frame by frame. A script moves the mouse and presses W to drive, and the pointer is drawn in. The boxes fall by the simulator\'s physics.', '편집기 창을 한 장면씩 그대로 녹화했습니다. 마우스를 움직이고 W 키로 모는 것은 스크립트이고, 화살표는 그려 넣었습니다. 상자는 시뮬레이터의 물리로 무너집니다.'],
    alt: 'A desk, a chair, a bookshelf, stacked cardboard boxes and a robot are placed one by one in the editor; after Play the robot drives into the boxes and they collapse',
  },
  // tools/film/editor_film.cpp (FILM_SCENE=make)
  'editor-joints': {
    title: ['Make a machine. Watch it work.', '기계를 만들고, 바로 돌려 봅니다.'],
    keys: [],
    note: ['', ''],
    alt: 'In the editor the arm of a diverter becomes a joint, its range is dragged, it gets a motion by moving the time and dragging the arm, a speed curve is shaped, and on the running sorting line it pushes the brown boxes onto the side belt while the blue ones go straight on',
  },
  // tools/film/editor_film.cpp (FILM_SCENE=seed)
  'editor-seed': {
    title: ['Roll the seed. A new site.', '주사위 한 번에, 다른 현장.'],
    keys: [],
    note: ['', ''],
    alt: 'A pallet load gets two more shapes in the object window; back in the warehouse every roll of the seed changes the loads, the forklift and where everything stands',
  },
  // 움직임 페이지의 한 줄 편대: srf-examples examples/multi-snake-formation-driving (tools/film/formation_film.cjs)
  'snake-formation': {
    title: ['One leaves to charge. The line closes up.', '한 대가 충전하러 가면, 줄이 당겨 옵니다.'],
    keys: [['#54d18c', 'Leads', '맨 앞'], ['#8a97a8', 'Off to charge', '충전하러']],
    note: ['', ''],
    alt: 'Four numbered robots drive in one line along the walls of a room; number 2 leaves for a charger, the two behind it move up and become 2 and 3, and the charged robot joins again at the end as number 4',
  },
  // 예제 페이지: 예고편 (맨 위) 과, 시뮬레이터 안에서 카메라를 움직여 찍은 것들 (tools/film/README.md)
  examples: {
    title: ['Take a whole robot with you.', '로봇 하나를, 통째로 가져가세요.'],
    keys: [],
    note: ['', ''],
    alt: 'Short scenes from every example: a room appears from a camera, a robot stands up on four arms, grippers close on cans, robots drive in a line, a drone maps a crossing, and 48 drones write SRF in the dark',
  },
  'chameleon-show': {
    title: ['Four arms. Now they are legs.', '팔 네 개가, 다리가 됩니다.'],
    keys: [],
    note: ['', ''],
    alt: 'A robot stands up on four arms, waves with one of them, dances, walks up to a can, picks it up with a front leg and puts it in the basket on its back',
  },
  'default-maze': {
    title: ['Start your own robot here.', '내 로봇은, 여기서 시작하세요.'],
    keys: [],
    note: ['', ''],
    alt: 'A TurtleBot3 with an arm drives between the white walls of a maze to the places it was sent to',
  },
  fleet: {
    title: ['Many robots, one screen.', '로봇 여럿, 화면 하나.'],
    keys: [],
    note: ['', ''],
    alt: 'Four TurtleBots drive at the same time through one walled arena, each to its own place, without meeting in the narrow parts',
  },
  hand: {
    title: ['Move one. The other copies.', '한 대를 움직이면, 다른 한 대가 따라 합니다.'],
    keys: [],
    note: ['', ''],
    alt: 'Two robots with arms side by side: the right one is moved, the left one does the same at a table and picks up the red block',
  },
  'town-map': {
    title: ['2D and 3D maps at once.', '2D와 3D 지도를 함께.'],
    keys: [],
    note: ['', ''],
    alt: 'A drone turns above a crossing in a small simulated town; then the same crossing grows out of coloured points from its depth camera',
  },
  // 움직임 페이지의 걷기: srf-examples examples/chameleon 의 시뮬레이터 창과 웹 화면을 같은 시각으로 녹화한 것 (tools/film/README.md)
  chameleon: {
    title: ['Four arms. Now they are legs.', '팔 네 개가, 다리가 됩니다.'],
    keys: [],
    note: ['', ''],
    alt: 'Left the simulator, right the web viewer: a robot standing on four arms walks through a small maze while its map fills in, picks up a can with a front leg, puts it in the basket on its back and walks home',
  },
  // 드론 떼: srf-examples examples/swarm 의 관제 화면을 찍은 것 (tools/film/swarm_film.cjs)
  'swarm-show': {
    title: ['48 drones. One show.', '드론 48대가, 하나의 쇼로.'],
    keys: [],
    note: ['', ''],
    alt: '48 drones rise from a grid, write SRF in lights, then turn into a globe and a double helix before landing back in the grid',
  },
  'srf-drone-swarm': {
    title: ['They all move. The paths stay apart.', '모두 움직여도, 길은 겹치지 않게.'],
    keys: [['#ffb44d', 'Leader 1', '리더 1'], ['#7fb2ff', 'Leader 2', '리더 2']],
    note: ['One order, four shapes, 48 drones with wind and GPS error, twice as fast as real. “Nearest two” is the measured distance between the two closest drones; they touch at 0.32 m.', '명령 하나로 네 가지 모양을 차례로 납니다. 바람과 GPS 오차를 넣은 드론 48대이고, 두 배로 빠르게 돌렸습니다. Nearest two는 가장 가까운 두 드론을 잰 거리이고, 0.32 m에서 닿습니다.'],
    alt: '48 drones change from rows to a wavy ring, a sphere, two circles and back to rows while the distance between the nearest two is shown',
  },
  'swarm-command': {
    title: ['One operator is enough.', '한 사람이면 됩니다.'],
    keys: [],
    note: ['', ''],
    alt: 'The control screen: a drag selects 24 drones, a second drag lines them up elsewhere, then a logo dropped on the page is flown by all 48',
  },
  'swarm-failover': {
    title: ['One leader dies. The show goes on.', '리더가 죽어도, 쇼는 이어집니다.'],
    keys: [],
    note: ['', ''],
    alt: 'Leader 1 stops answering; its 24 drones keep flying the show, move to leader 2, and return once leader 1 is back',
  },
  // tools/film/editor_film.cpp (FILM_SCENE=god)
  'editor-god': {
    title: ['Step in while it runs.', '도는 현장에 끼어드세요.'],
    keys: [],
    note: ['', ''],
    alt: 'While a robot drives down a warehouse lane, boxes are dropped in front of it, a hand lifts it and sets it down in a stack of cartons, a hammer hits the stack and an earthquake shakes the floor',
  },
  // tools/film/editor_film.cpp (FILM_SCENE=paint)
  'editor-paint': {
    title: ['Your picture. Your material.', '내 그림을, 그대로 입힙니다.'],
    keys: [],
    note: ['', ''],
    alt: 'A sign picture is dropped into the file list and onto a board, then a tank is covered in concrete, rubber, plastic and brushed metal, and turned into shiny metal',
  },
  // tools/film/editor_film.cpp (FILM_SCENE=usd)
  'editor-usd': {
    title: ['Drop in a USD file. The drawers open.', 'USD 파일을 끌어다 놓으면, 서랍까지 열립니다.'],
    keys: [],
    note: ['', ''],
    alt: 'A USD file is dropped into the world and becomes a cabinet; opened in the object window, its two drawers slide out and its door swings open',
  },
  // tools/film/editor_film.cpp (FILM_SCENE=tune)
  'simulator-tune': {
    title: ['Tilt it. Change one number. Play again.', '기울이고, 숫자 하나 바꾸고, 다시 재생.'],
    keys: [],
    note: ['The editor\'s own window, recorded frame by frame; a script moves the mouse and types. Everything stays the same between the two runs except the friction of the crate: 0.6, then 0.05. The plank keeps its own friction of 0.05, because the larger of the two counts.', '편집기 창을 한 장면씩 그대로 녹화했고, 마우스와 글자는 스크립트가 넣었습니다. 두 번의 재생에서 다른 것은 나무 상자의 마찰뿐입니다. 0.6, 그다음 0.05. 닿는 둘 가운데 큰 마찰이 쓰여서 널빤지는 처음부터 0.05로 두었습니다.'],
    alt: 'In the editor a plank is tilted by its ring and a wooden crate is lifted, tilted and placed on it. With friction 0.6 the crate stays; after the number is changed to 0.05 it slides down and scatters a stack of cardboard boxes',
  },
  // 데이터 페이지 (tools/film/labeler.cjs)
  'data-studio-labeler': {
    title: ['Draft them all. Fix three. Export.', '모두 초안, 셋만 고치고, 내보내기.'],
    keys: [],
    note: ['The real page in a browser with twelve pictures. The boxes come from the detector of the recycling robot in srf-examples. A person fixes three of them and exports. A script moves the pointer and presses the keys.', '브라우저에 띄운 실제 화면이고, 사진은 열두 장입니다. 상자는 srf-examples 재활용 로봇의 검출기가 그린 것입니다. 그 가운데 셋을 고치고 내보냅니다. 화살표와 키는 스크립트가 움직입니다.'],
    alt: 'The labeler drafts boxes on twelve pictures one after another; then a missed bottle gets a box by hand, two wrong classes are changed with a number key, every dot turns green and the export window lists the training set',
  },
  // 데이터 페이지 (tools/film/episodes.cjs)
  'data-studio-episodes': {
    title: ['Scrub. Check. Next.', '훑고, 확인하고, 다음.'],
    keys: [],
    note: ['The real page in a browser, with four recordings of an arm robot that picks up a carton. A script moves the arm, the pointer and the keys. Waiting for a recording to open is left out.', '브라우저에 띄운 실제 화면입니다. 녹화 네 개는 팔 로봇이 상자를 집는 장면이고, 팔과 화살표와 키는 스크립트가 움직입니다. 녹화가 열리기를 기다리는 시간은 뺐습니다.'],
    alt: 'The editor with three camera pictures and a time line; the playhead moves through a recording, the arm grips a carton, the piece turns green as a success, and the next recording opens',
  },
  // 학습 페이지의 학습 보드 (tools/film/board_film.cjs). 카멜레온 걷기를 배우던 2027-01-03 의 화면: 다시 찍으면 숫자도 같이 바꾼다
  'learn-board': {
    title: ['Is it learning? Look at the board.', '잘 배우고 있나? 보드를 보세요.'], keys: [],
    note: ['The real board in a browser; a script presses the tabs and scrolls. It shows our four-armed robot learning, in the simulator, to walk over sills and stairs. It is not done yet: 44% got past both obstacles, and up the stairs none did.', '브라우저에 띄운 실제 보드이고, 탭을 누르고 굴리는 것은 스크립트입니다. 팔 넷으로 걷는 로봇이 시뮬레이터에서 턱과 계단 넘기를 배우는 중입니다. 아직 다 배우지 못했습니다. 장애물 둘을 모두 넘은 것은 44%이고, 계단 오르기는 아직 한 번도 못 했습니다.'],
    alt: 'The training board: a verdict and score cards, a heat map of situation by iteration, score curves with their intervals, how episodes end, automatic checks, and two runs side by side',
  },
  // 학습 페이지 (tools/film/demos_film.py)
  'learn-demos': {
    title: ['Show it. It copies.', '보여 주면, 따라 합니다.'], keys: [], note: ['', ''],
    alt: 'A small arm robot picks a can off the carpet while its wrist camera and five recorded arm values run beside it; then twelve such demonstrations play at once',
  },
  // 학습 페이지 (tools/film/truth_film.py)
  'learn-pictures': {
    title: ['Learned in a simulator. Works on real photos.', '시뮬레이터에서 배워, 진짜 사진에서 맞힙니다.'], keys: [['#6fd6c2', 'Can', '캔'], ['#7fb2ff', 'Bottle', '페트병'], ['#ffb44d', 'Carton', '종이팩'], ['#ff7a5e', 'Cardboard box', '골판지 상자'], ['#f5f5f7', 'Bin', '분리수거통']], note: ['', ''],
    alt: 'Labeled boxes appear on a wrist camera picture made by the simulator; the view pulls back to a wall of such pictures, each with its boxes',
  },
  // 트윈 페이지 (tools/film/measure_film.cpp)
  'twin-meter': {
    title: ['It drives around. The room appears.', '한 바퀴 돌면, 방이 생깁니다.'],
    keys: [],
    note: ['Three minutes of driving in about 9 seconds, then the measured room and the original side by side.', '3분 동안 돌아다닌 것을 9초쯤으로 줄였고, 이어서 잰 방과 원래 방을 견줍니다.'],
    alt: 'A robot drives through a dark room and the walls, floor and furniture appear where its camera looks; then a bar sweeps across to compare it with the original room',
  },
  // tools/film/calib_film.cpp · load_film.cpp
  'twin-body': {
    title: ['First, it gets to know your robot.', '먼저, 내 로봇을 잽니다.'], keys: [], note: ['', ''],
    alt: 'A robot looks at a sheet of paper on a box at three distances, drives forward and back, turns on the spot, is tilted in four directions and spins fast',
  },
  'twin-load': {
    title: ['Save it. Open it. Drive in it.', '저장하고, 불러와서, 달립니다.'], keys: [], note: ['', ''],
    alt: 'A robot drives through the measured copy of a room in the simulator; the camera follows it and then rises to show the whole room',
  },
  'srf-imu': {
    title: ['One drops out. The motion does not.', '하나가 끊겨도, 움직임은 이어집니다.'],
    keys: [['#6fd6c2', 'Phone', '폰'], ['#ffb44d', 'Board', '보드'], ['#ff7a5e', 'Second phone', '다른 폰'], ['#ffffff', 'Merged', '합친 값']],
    note: ['Three IMUs at 50, 20 and 100 Hz on one moving body; the lines are the turning speed about its vertical axis. The board stops from 4 to 7 s. The second phone sends the wrong unit from 10 to 13 s and is left out.', '움직이는 몸 하나에 붙은 IMU 셋(50, 20, 100 Hz)이고, 선은 위로 선 축을 도는 빠르기입니다. 4~7초에는 보드가 끊기고, 10~13초에는 다른 폰이 틀린 단위로 보내 빠집니다.'],
    alt: 'Three sensor traces and one merged trace: the merged one stays smooth while one sensor stops and another goes wrong',
  },
  'srf-mux': {
    title: ['Your hand comes first.', '사람 손이 먼저입니다.'],
    keys: [['#6fd6c2', 'Driving itself', '자율주행'], ['#ffb44d', 'By hand', '사람']],
    note: ['Both commands keep arriving; the higher priority drives. Half a second after the hand lets go, the robot goes back to its own goal.', '두 명령이 함께 들어오고, 우선순위가 높은 쪽이 몹니다. 손을 떼면 0.5초 뒤 원래 목표로 돌아갑니다.'],
    alt: 'A robot drives toward a goal, a person steers it aside for a moment, then it returns to the goal; the path color shows who was driving',
  },
  'srf-nav': {
    title: ['Blocked? It goes around.', '길이 막히면, 돌아갑니다.'],
    keys: [['#6fd6c2', 'Path now', '지금 가는 길'], ['#ff8f78', 'Path given up', '막혀서 버린 길']],
    note: ['Played 3× faster. Only the boxes are scripted: twice, one slides into the door the robot chose. The path, the cost map on the floor and the driving come from the srf-nav nodes.', '3배속입니다. 정해 둔 것은 상자뿐입니다. 로봇이 고른 문을 두 번 막습니다. 길과 바닥의 비용 지도, 운전은 srf-nav 노드가 한 것입니다.'],
    alt: 'A robot heads for a door, a box blocks it, and the robot takes the other door; it happens again at the second wall before it reaches the goal',
  },
  'srf-viz': {
    title: ['One robot. Three windows.', '로봇은 하나, 창은 셋.'],
    keys: [],
    note: ['Played 3× faster. Web, Qt and terminal viewers connected to the same robot and were recorded together; menus are cropped out.', '3배속입니다. 웹·Qt·터미널 뷰어를 같은 로봇에 붙여 함께 녹화했고, 메뉴는 잘라 냈습니다.'],
    alt: 'The same robot driving through a room, seen at once in the web viewer, the Qt viewer and the terminal viewer while the map fills in',
  },
  'srf-manipulation': {
    title: ['Pull the hand. The arm follows.', '손끝을 끌면, 팔이 따라옵니다.'],
    keys: [['#6fd6c2', 'Path of the hand', '손끝이 가는 길'], ['#ff7a5e', 'Straight line, hits the block', '상자에 부딪히는 곧은 길']],
    note: ['First the arm servo node follows a target that keeps moving. Then two planners go between the same two poses: the straight line hits the block, TrajOptPlanner goes over it.', '앞부분은 arm servo 노드가 계속 움직이는 목표를 따라가는 모습입니다. 뒷부분은 같은 두 자세 사이를 두 계획기가 가는 모습입니다. 곧은 길은 상자에 닿고, TrajOptPlanner 는 넘어갑니다.'],
    alt: 'A robot arm follows a white ball that is pulled through the air; then three blocks appear, the straight path hits the middle one, and a second path goes over it',
  },
  // 움직임 페이지 (tools/film/bench_film.cpp · drive_film.cpp)
  'motion-planners': {
    title: ['Blocked? It goes around.', '막히면, 돌아갑니다.'],
    keys: [['#ff5c3d', 'Without the map', '지도 없이'], ['#6ba8ff', 'RRTConnect', 'RRTConnect'], ['#4dd9ba', 'TrajOpt', 'TrajOpt']], note: ['', ''],
    alt: 'Three arms get the same target behind a box: the one without a map pushes into the box and stops, the other two lift over it',
  },
  'motion-arm': {
    title: ['One look around. Then it goes around.', '한 번 둘러보고, 피해 갑니다.'], keys: [], note: ['', ''],
    alt: 'An arm with a camera on its wrist looks around, dots of a 3D map fill in the table and four boxes, and the arm moves between them along a green path',
  },
  'motion-policies': {
    title: ['Swap its brain while it runs.', '도는 중에, 두뇌를 바꿉니다.'],
    keys: [['#ffb24d', 'MoveIt', 'MoveIt'], ['#ff5c3d', 'Policy: fast', '정책: 빠르게'], ['#4dd9ba', 'Policy: gentle', '정책: 부드럽게']], note: ['', ''],
    alt: 'An arm goes to the same four targets with MoveIt, then a fast policy, then a gentle one; a dartboard shows the fingertip landing closer to the centre each time',
  },
  'motion-drive': {
    title: ['Pick a spot. It drives there.', '갈 곳만 찍으면, 갑니다.'], keys: [], note: ['', ''],
    alt: 'A small robot drives from goal to goal along a green path while the dots of a 3D map of the room fill in around it',
  },
  'motion-routes': {
    title: ['Four ways to find a way.', '길 찾는 법도, 고르세요.'],
    keys: [['#ffb24d', 'Navfn', 'Navfn'], ['#6ba8ff', 'Theta*', 'Theta*'], ['#ff5c3d', 'Smac 2D', 'Smac 2D'], ['#4dd9ba', 'Smac Hybrid', 'Smac Hybrid']], note: ['', ''],
    alt: 'A room seen from above as a 2D cost map, walls glowing pink and red; four coloured paths between the same two spots are drawn one after another',
  },
  // tools/film/fly_dump.cpp
  'motion-fly': {
    title: ['Over it. Through it. Under it.', '넘고, 통과하고, 밑으로.'], keys: [], note: ['', ''],
    alt: 'A drone follows a green path over a low wall, through a window and under a raised wall',
  },
  'iphone-srf': {
    title: ['Your iPhone is a robot sensor.', '아이폰이 로봇의 센서가 됩니다.'],
    keys: [['#6fd6c2', 'Tilt', '앞뒤로 기울기'], ['#ffb44d', 'Roll', '옆으로 기울기'], ['#ff7a5e', 'Turn', '돌리기']],
    note: ['A real iPhone held in a hand and connected to a laptop by USB: 15 seconds of its motion as recorded, 50 times a second. The model on the screen turns with the recorded orientation and the lines are the turning speed about each axis.', '손에 든 진짜 아이폰을 USB 로 노트북에 이어 녹화한 15초입니다. 움직임은 1초에 50번 들어왔습니다. 화면 속 폰은 녹화된 자세대로 돌고, 선은 축마다의 도는 빠르기입니다.'],
    alt: 'A phone model turning in the air exactly as the recorded phone did, with three lines showing the turning speed about each axis',
  },
  'srf-point-cloud-reconstruction': {
    title: ['One place. Six ways to see it.', '같은 곳, 여섯 가지 모습.'],
    keys: [],
    note: ['A real maze on a floor, scanned in one walk with a hand-held depth camera. Everything comes from that one recording; only the maze is shown and its surroundings are cut off. The 2D map is by srf-cartographer. Boxes and voxels are the mesh surface drawn as 10 cm and 3 cm cubes. Points have no color of their own and take it from the mesh. Gaussian splats learn from the camera photos. Places the camera did not see are filled in for the mesh and the splats.', '바닥에 세운 진짜 미로를, 깊이 카메라를 손에 들고 한 번 걸으며 찍었습니다. 모두 그 녹화 하나에서 나왔고, 미로만 남기고 둘레는 잘라 냈습니다. 2D 지도는 srf-cartographer 가 그렸습니다. 박스와 복셀은 메시의 표면을 10 cm 와 3 cm 칸으로 그린 것입니다. 점에는 색이 없어 메시의 색을 입혔습니다. 가우시안 스플랫은 카메라 사진으로 학습합니다. 카메라가 못 본 자리는 메시와 스플랫에서 메워 넣었습니다.'],
    alt: 'A real maze seen from above; a bar sweeps across the picture and each time turns it into the next kind: 2D map, points, boxes, voxels, mesh and Gaussian splats',
  },
};
