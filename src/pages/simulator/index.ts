import { basePage } from '@/pages/BasePage';
import { elementDefine, onConnectedBodyShadow } from '@dooboostore/simple-web-component';
import { GlobalStyle } from '@/styles/GlobalStyle';
import { PageStyle } from '@/styles/PageStyle';
import { FILMS } from '@/data/films';
import { SIMULATOR_META, repoUrl } from '@/data/repos';
import hljs from 'highlight.js/lib/core';
import cpp from 'highlight.js/lib/languages/cpp';
import bash from 'highlight.js/lib/languages/bash';
import yaml from 'highlight.js/lib/languages/yaml';
import { t } from '@/utils/lang';
import { withCopy } from '@/utils/copy';
import { FLOW_STYLE, a, col, flow, grid, n } from '@/pages/engine/net';

// srf-simulator 소개 페이지. 숫자와 이름은 libs/srf-simulator (include/, README, data/) 에서 센 것.
// 이 파일은 템플릿 리터럴 없이 문자열 연결로 쓴다.

hljs.registerLanguage('cpp', cpp);
hljs.registerLanguage('bash', bash);
hljs.registerLanguage('yaml', yaml);

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const li = (en: string, ko: string) => '<li>' + t(en, ko) + '</li>';
const code = (s: string, title: string) => { const lang = title === 'C++' ? 'cpp' : title.endsWith('.yaml') ? 'yaml' : 'bash'; return withCopy('<pre class="cmd"><code class="hljs language-' + lang + '">' + hljs.highlight(s, { language: lang }).value + '</code></pre>', title); };

type Shot = { id: string; label: [string, string]; img: string; alt: string };
const SHOTS: Shot[] = [
  { id: 'office', label: ['Coworking office', '코워킹 사무실'], img: '/assets/simulator/hero-coworking.jpg', alt: 'the 22 by 14 metre coworking office world seen from above: curved desk, columns, plants, steps, glass wall, with three TurtleBot3 on the floor' },
  { id: 'town', label: ['Town', '마을'], img: '/assets/simulator/hero-town.jpg', alt: 'the town world: a crossroads, houses, tower blocks, a hot-air balloon and a hedge fence' },
  { id: 'recycle', label: ['Recycling arena (viewer)', '재활용 경기장 (뷰어 화면)'], img: '/assets/tools/sim.jpg', alt: 'recycling-ws simulator: an acrylic arena, recycling bins, a can and a bottle, the TurtleBot3 with its arm, the simulated RealSense color and depth images and the Manipulator tab' },
  { id: 'multi', label: ['Four robots, one world', '한 월드에 로봇 넷'], img: '/assets/tools/sim-multi.jpg', alt: 'four TurtleBot3 in one acrylic maze, each with its lidar rays, and the camera panel of the robot picked in the top bar' },
  { id: 'arm', label: ['Arm robot', '팔 로봇'], img: '/assets/tools/sim-arm.jpg', alt: 'the TurtleBot3 with an arm in a room, the gripper camera color and depth images and the joint sliders' },
  { id: 'drone', label: ['Drone', '드론'], img: '/assets/tools/sim-drone.jpg', alt: 'the drone over a small town, its camera color and depth images and the drone teleop buttons' },
];

// 물건 = srf-simulator data/objects/<이름>.yaml. 그림은 assets/simulator/obj-<이름>.jpg (이름이 바뀐 셋은 IMG)
const OBJECTS: Array<{ icon: string; name: [string, string]; note: [string, string]; items: string[] }> = [
  { icon: 'fa-couch', name: ['Office furniture', '사무실 가구'], note: ['Things that sit on the floor and can be pushed.', '바닥에 놓이고 밀 수 있는 것들.'],
    items: ['desk', 'arc_desk', 'table', 'bench', 'chair', 'office_chair', 'cabinet', 'bookshelf', 'pedestal', 'reception_counter', 'monitor', 'laptop', 'desk_lamp', 'planter', 'potted_plant', 'olive_tree', 'litter', 'step_platform', 'stool', 'rug'] },
  { icon: 'fa-building', name: ['Building', '건물'], note: ['Walls, glass, doors and the floor itself.', '벽 · 유리 · 문 · 바닥.'],
    items: ['wall_segment', 'pillar', 'white_column', 'mural_wall', 'partition', 'glass_partition', 'window_wall', 'door', 'parquet_floor', 'floor_damage', 'floor_outlet', 'exit_sign', 'brick_wall', 'poster_partition', 'slat_partition', 'carpet_floor', 'floor_tape', 'wavy_floor'] },
  { icon: 'fa-lightbulb', name: ['Ceiling', '천장'], note: ['Drawn from below, hidden when the truth view looks down.', '아래에서 보이고, 진실 화면이 위에서 내려다볼 땐 숨습니다.'],
    items: ['acoustic_ceiling', 'ceiling_grid', 'ceiling_light', 'pendant_light', 'ceiling_diffuser', 'ceiling_speaker', 'smoke_detector', 'sprinkler'] },
  { icon: 'fa-recycle', name: ['Recycling and maze', '재활용 · 미로'], note: ['Measured from the real objects, textured with our own photos.', '실제 물건을 재고, 직접 찍은 사진을 입혔습니다.'],
    items: ['coca_cola_can', 'pokemon_soda_bottle', 'emong_carton_choco', 'cardboard_box', 'recycling_bin', 'acrylic_wall', 'maze_pillar_connector'] },
  { icon: 'fa-cubes', name: ['Obstacles', '장애물'], note: ['Plain things to go around.', '돌아가야 하는 평범한 것들.'],
    items: ['puck', 'box', 'barrel', 'crate', 'gabion', 'striped_pillar', 'ramp', 'grass_hill'] },
  { icon: 'fa-city', name: ['Town', '마을'], note: ['Outdoor things for the town world: houses, towers, street furniture and a balloon.', '마을 월드용 바깥 물건: 집 · 빌딩 · 거리 시설 · 열기구.'],
    items: ['town_ground', 'gable_house', 'tower_block', 'shop_block', 'water_tank', 'street_lamp', 'hedge', 'hot_air_balloon'] },
  { icon: 'fa-industry', name: ['Recycling plant', '재활용 선별장'], note: ['A line, machines, and people and a forklift that move.', '선별 라인과 기계, 그리고 움직이는 사람과 지게차.'],
    items: ['conveyor', 'hopper', 'baler', 'bale', 'jumbo_bag', 'mesh_cage', 'sorting_basket', 'wheelie_bin', 'workbench', 'worker', 'forklift', 'pallet', 'box_stack', 'roller_shutter', 'steel_column', 'bollard', 'fire_extinguisher', 'sign'] },
];

// srf-simulator data/robots/<이름>.yaml. 그림은 assets/simulator/robot-<이름>.jpg. Microduck 은 모양 파일이 비상업용이라 그림을 싣지 않는다
const ROBOTS: Array<[string, string, [string, string]]> = [
  ['spot', 'Spot', ["Boston Dynamics' four legs, 50 kg.", 'Boston Dynamics 의 네 다리 로봇, 50 kg.']],
  ['spot_arm', 'Spot + arm', ['The same Spot with its arm on top.', '같은 Spot 에 팔을 얹은 것.']],
  ['atlas', 'Atlas look-alike', ['1.9 m, 90 kg, 56 joints with fingers. We built it from the public spec sheet.', '1.9 m, 90 kg, 손가락까지 관절 56개. 공개된 제원표를 보고 우리가 만든 닮은꼴입니다.']],
  ['g1', 'Unitree G1', ['A humanoid the size of a child.', '아이만 한 휴머노이드.']],
  ['h1', 'Unitree H1', ['A full-size humanoid.', '어른만 한 휴머노이드.']],
  ['go2', 'Unitree Go2', ['Four legs, small enough to carry.', '들고 다닐 만한 네 다리 로봇.']],
  ['panda', 'Franka Panda', ['Seven joints and a hand.', '관절 일곱에 손까지.']],
  ['ur5e', 'UR5e', ['Six joints, arm only.', '관절 여섯, 팔만.']],
  ['ur3e', 'UR3e', ['The smaller one for a bench.', '작업대에 놓는 작은 팔.']],
  ['openarm', 'OpenArm', ['Two arms with hands on a stand.', '받침대에 선 두 팔과 두 손.']],
  ['so101', 'SO-101', ['The desk arm of LeRobot.', 'LeRobot 의 책상용 팔.']],
  ['turtlebot3_waffle_pi', 'TurtleBot3 Waffle Pi', ['Two wheels, lidar and IMU.', '바퀴 둘, 라이다, IMU.']],
  ['turtlebot3_manipulation', 'TurtleBot3 + arm', ['With an OpenMANIPULATOR-X. It knows when it holds something.', 'OpenMANIPULATOR-X 를 얹었습니다. 물건을 쥐었는지 압니다.']],
  ['drone', 'Drone', ['With a camera or a 3D lidar.', '카메라나 3D 라이다를 답니다.']],
  ['skydio_x2', 'Skydio X2', ['A foldable outdoor drone.', '바깥에서 쓰는 드론.']],
  ['crazyflie', 'Crazyflie 2', ['It fits in a palm.', '손바닥만 한 드론.']],
];

const BODIES: Array<[[string, string], [string, string]]> = [
  [['It stands on its legs', '다리로 섭니다'], ['Every joint holds the body up. Push it and it braces, push hard and it falls. Walking is yours to add: send the joint commands from your app.', '관절 하나하나가 힘을 내서 몸을 받칩니다. 밀면 버티고, 세게 밀면 넘어집니다. 걷는 법은 들어 있지 않습니다. 내 앱에서 관절 명령을 보내 만드세요.']],
  [['Tires give under load', '타이어가 눌립니다'], ['Write how soft and how thick the rubber is. The loaded side sinks, weight shifts to the outer wheel in a turn, and a squashed wheel rolls a shorter way. For robots on two wheels.', '고무가 얼마나 무르고 두꺼운지 적으세요. 짐이 실린 쪽이 내려앉고, 돌 때는 바깥 바퀴로 무게가 옮겨 가고, 눌린 바퀴는 덜 굴러갑니다. 두 바퀴 로봇에서 됩니다.']],
];

// multi-control-ws 시뮬레이터가 --robots 로 고르는 종류 (examples/multi-control-ws/simulator/robots/)
const KINDS: Array<[string, [string, string]]> = [
  ['turtlebot', ['TurtleBot3: 2D lidar + camera', 'TurtleBot3: 2D 라이다 + 카메라']],
  ['turtlebot-camera', ['TurtleBot3 without the lidar: camera only', 'TurtleBot3 에서 라이다를 뺀 것: 카메라만']],
  ['turtlebot-manipulator', ['TurtleBot3 + arm: 2D lidar + a camera on the gripper that follows the arm', 'TurtleBot3 + 팔: 2D 라이다 + 팔을 따라 움직이는 그리퍼 카메라']],
  ['drone', ['Drone: camera only', '드론: 카메라만']],
  ['drone-lidar', ['Drone: 3D lidar + camera', '드론: 3D 라이다 + 카메라']],
];

// data/textures — 134 장. 이름은 파일 이름 (색 · _normal · _rough 맵이 따로 있는 것은 하나로 센다)
const TEXTURES: Array<{ icon: string; name: [string, string]; note: [string, string]; items: string[] }> = [
  { icon: 'fa-layer-group', name: ['Material families', '재질 묶음'], note: ['ambientCG, CC0. Variants of one family are picked per object by seed.', 'ambientCG, CC0. 한 묶음의 변형은 물건마다 시드로 고릅니다.'],
    items: ['fabric_1–4', 'leather_1–3', 'wood_1–4', 'plaster_1–4', 'concrete_1–3', 'metal_1–4', 'plastic_1–4', 'carpet_1–4', 'floor_1–4'] },
  { icon: 'fa-swatchbook', name: ['Single materials', '낱개 재질'], note: ['ambientCG, CC0.', 'ambientCG, CC0.'],
    items: ['parquet', 'plaster_wall', 'plaster_ceiling', 'chipboard', 'mesh_fabric', 'gravel', 'plastic', 'brushed_metal', 'rubber', 'carpet', 'wood', 'leaves', 'fabric_light', 'leather', 'paper', 'terracotta', 'soil'] },
  { icon: 'fa-camera', name: ['Our own photos', '직접 찍은 사진'], note: ['Cropped from photos of the real things, so the simulator\'s camera images look like the real camera\'s.', '실제 물건 사진을 잘라 만들어서, 시뮬레이터 카메라 영상이 실제 카메라 영상과 닮습니다.'],
    items: ['carpet_floor', 'acrylic_wall', 'coca_cola_250ml_wrap', 'coca_cola_250ml_lid', 'coca_cola_250ml_bottom', 'pokemon_soda_220ml_wrap', 'pokemon_soda_220ml_bare_wrap', 'choco_emong_190ml_front', 'choco_emong_190ml_side', 'choco_emong_190ml_top', 'matcha_emong_190ml_front', 'matcha_emong_190ml_side', 'matcha_emong_190ml_top', 'emong_190ml_bottom', 'cardboard_big', 'cardboard_side', 'cardboard_plain'] },
  { icon: 'fa-wand-magic-sparkles', name: ['Generated', '코드로 만든 것'], note: ['Made by a script, no third-party content.', '스크립트로 만들었고, 남의 그림이 없습니다.'],
    items: ['screen_1', 'screen_2', 'screen_3', 'exit_sign', 'keyboard', 'contact_shadow', 'contact_edge', 'brick', 'brick_english', 'brick_flemish', 'roof_tile', 'window_facade', 'town_ground', 'grass', 'tile_floor', 'rug', 'poster', 'hazard', 'stripes_red', 'balloon_1–3'] },
  { icon: 'fa-industry', name: ['Recycling plant', '재활용 선별장'], note: ['Drawn in code: signs, labels, bales, and cans, bottles and cartons of no real brand.', '코드로 그렸습니다: 표지, 이름표, 압축 더미, 그리고 상표 없는 캔·병·팩.'],
    items: ['sign_* (12)', 'label_* (6)', 'plain_can_1–3', 'plain_bottle_1–3', 'plain_carton_1–3', 'bale_can', 'bale_pet', 'bale_cardboard', 'walkway', 'woven', 'bag_print', 'wire_mesh', 'wall_panel'] },
  { icon: 'fa-qrcode', name: ['AprilTag', 'AprilTag'], note: ['tag36h11 markers, used as they are.', 'tag36h11 마커, 그대로 씁니다.'],
    items: ['apriltag_36h11_30', 'apriltag_36h11_31', 'apriltag_36h11_32'] },
];

const IMG: Record<string, string> = { emong_carton_choco: 'emong_carton', maze_pillar_connector: 'maze_pillar', box: 'obstacle' };

// 월드 = srf-simulator data/worlds/<이름>.yaml
const WORLDS: Array<{ img: string; code: string; en: string; ko: string }> = [
  { img: 'coworking', code: 'coworking', en: 'A 22 × 14 m coworking office rebuilt from photos — curved desk, columns, plants, steps. Another seed, other shapes of the same things.', ko: '사진을 보고 다시 지은 22 × 14 m 코워킹 사무실 — 곡선 책상 · 기둥 · 화분 · 계단. 시드가 다르면 같은 자리에 다른 모양의 물건.' },
  { img: 'office', code: 'office', en: 'A 30 × 18 m office with rooms, desks, shelves and columns, built from the library\'s objects.', ko: '방 · 책상 · 서가 · 기둥이 있는 30 × 18 m 사무실, 라이브러리 물건으로 지었습니다.' },
  { img: 'maze', code: 'maze', en: 'A 4.48 × 6.37 m room with inner walls and pucks — the track the rl_maze navigation tests use.', ko: '4.48 × 6.37 m 방에 안쪽 벽이 있고 퍽이 놓여 있습니다 — rl_maze 주행 시험 트랙.' },
  { img: 'room', code: 'room', en: 'An empty square room with low walls: the smallest world, for a first test.', ko: '낮은 벽으로 둘러싼 빈 사각 방: 처음 시험해 볼 가장 작은 월드.' },
  { img: 'town', code: 'town', en: 'A 12 × 12 m town: a crossroads with crossings, gable-roof houses, three towers, a shop, street lamps, a hedge fence and a hot-air balloon floating over the junction. Physics on.', ko: '12 × 12 m 마을: 건널목 있는 네거리, 박공지붕 집, 빌딩 셋, 상가, 가로등, 생울타리, 네거리 위에 떠 있는 열기구. 물리 켬.' },
  { img: 'brick_room', code: 'brick-room', en: 'A 5 × 4 m brick room with partitions, a shelf, crates, a grass hill and a ramp, three floors and a rug. The floor undulates ±2 cm on screen only.', ko: '5 × 4 m 벽돌 방: 칸막이 · 책장 · 상자 · 풀 언덕 · 경사로, 마루 · 타일 · 러그 세 가지 바닥. 바닥은 화면에서만 ±2 cm 물결칩니다.' },
  { img: 'arena', code: 'arena', en: 'The lesson arena: a 4.8 × 4.4 m acrylic maze with a one-way loop and parking bays on a carpet floor; start and goal points use the map\'s own coordinates.', ko: '레슨 경기장: 카펫 바닥 위 4.8 × 4.4 m 아크릴 미로 (일방통행 순환로 · 주차 칸), 출발 · 목적지가 지도 좌표 그대로.' },
  { img: 'classroom', code: 'classroom', en: 'An 11 × 17 m classroom with the corridor outside: three groups of desks, lockers, a whiteboard and windows. The walls are uneven by ±5 mm, as real ones are.', ko: '11 × 17 m 교실과 문밖 복도. 책상 세 묶음, 사물함, 화이트보드, 창이 있습니다. 벽은 진짜처럼 ±5 mm 울퉁불퉁합니다.' },
  { img: 'recycling-facility', code: 'recycling-facility', en: 'The arena of the recycling robot in srf-examples, with its bins and things to sort.', ko: 'srf-examples 분리수거 로봇의 경기장. 통과 분류할 물건이 있습니다.' },
  { img: 'cabinet', code: 'cabinet', en: 'Drawers and doors that open. There is a can in one of the drawers.', ko: '열리는 서랍과 문. 서랍 하나에는 캔이 들어 있습니다.' },
];

// srf-simulator data/worlds/recycling-plant.yaml 에서 옮긴 줄
const WORLD_YAML = 'objects:\n  forklift:\n    extends: package://srf_simulator/objects/forklift.yaml\n    path:\n      speed: 1.2          # m/s\n      stop_distance: 1.6  # waits for a robot in front\n      points:\n        - {x: 17.5, y: 9.25, wait: 4}\n        - {x: 3, y: 9.25, wait: 4, reverse: true}\n  sorter_1:\n    extends: package://srf_simulator/objects/worker.yaml\n    pose: {x: 10, y: 11.1, yaw: 1.57}\n    generator: {task: sort}';
const WORLD_RUN = './build/srf_simulator_world \\\n  data/worlds/recycling-plant.yaml \\\n  --seconds 6 --picture plant.png';

const PLUGIN_CODE = [
  '// sim_plugin.hpp — what the core simulator knows about hardware',
  'class ISimPlugin {',
  ' public:',
  '  virtual SimPluginInfo info() const = 0;          // id "realsense_srf.d435", name, requirements',
  '  virtual void initialize(SimHost& host, RobotSlot& robot) = 0;',
  '  virtual void shutdown() {}',
  '};',
  '',
  '// SimHost: the only API a plugin gets',
  'host.world()   host.runner()   host.robots()   host.find_robot("waffle1")',
  'host.find<OtherPlugin>()                          // a camera panel finds the camera plugin',
  'robot.mount<CameraMount>()                        // where on the body things attach',
].join('\n');

// srf-examples examples/multi-control-ws 의 README · configs/ 와 같게 둔다
const CONFIG_RUN = 'ROBOTS="robot1:turtlebot,robot2:turtlebot@1.5;0" \\\n  ./run-simulators.sh --world room \\\n    --config configs/simulator.yaml\n\n# name:kind@x;y;yaw   one App per robot: 9000, 9001';
const CONFIG_YAML = 'robot1:\n  iphone: {}\n  phone_rpy: [90, 0, 90]   # how it is mounted, degrees\n  picam: {}\nrobot2:\n  android: {}';

const WORLD_CODE = [
  'World world(WorldConfig::load("my-world.yaml", with_simulator_package({})));',
  'auto* robot = static_cast<MyRobot*>(world.add(std::make_unique<MyRobot>()));',
  '',
  'srf_simulator::Simulator simulator(app.context(), world, *robot);',
  'simulator.start();                  // the App\'s clock now follows simulated time',
  '',
  '// several robots: one App each, one world, one physics, one clock',
  'srf_simulator::Simulator sim(world);',
  'sim.add_robot(waffle1, app1);',
  'sim.add_robot(waffle2, app2);',
  'MyCameraPlugin camera;            // the app owns it',
  'sim.add_plugin(camera);',
].join('\n');

// 편집기로 바꿀 수 있는 것. srf-simulator src/editor (fields · inspector · stage · windows) 에서 옮긴 것
const EDIT: Array<[[string, string], [string, string]]> = [
  [['Move, turn, tilt', '옮기고, 돌리고, 기울이기'], ['Drag the arrows for x, y and z, and the rings for roll, pitch and yaw. Fixed things such as walls turn only left and right. Snap holds to 5 cm and 15°.', '화살표를 끌면 x · y · z로 움직이고, 고리를 끌면 roll · pitch · yaw로 돕니다. 벽처럼 고정된 것은 좌우로만 돕니다. 눈금 맞춤은 5 cm, 15° 단위입니다.']],
  [['Size and look', '크기와 겉모습'], ['Shape, size in metres, color and texture. The white square scales the whole thing.', '모양, 미터 단위 크기, 색, 텍스처. 흰 네모를 끌면 통째로 커지고 작아집니다.']],
  [['Weight and friction', '무게와 마찰'], ['Fixed or movable, weight or density, and friction for sliding, spinning, rolling and gripping. Also bounce, contact stiffness and gravity.', '고정인지 움직이는지, 무게 또는 밀도, 그리고 미끄럼 · 비틀림 · 구름 · 집기 마찰. 튕김, 접촉의 단단함, 중력도 바꿉니다.']],
  [['Joints and motion', '관절과 움직임'], ['Turn, turn freely, slide or fixed, around any axis. Keys are recorded as you drag, and each stretch between keys has its own speed curve. In the file it reads like CSS keyframes.', '돌기, 끝없이 돌기, 밀리기, 고정. 축은 어느 방향이든 됩니다. 끄는 대로 키가 찍히고, 키와 키 사이마다 속도 곡선을 정합니다. 파일에는 CSS 키프레임처럼 적힙니다.']],
  [['Collision shapes', '충돌 모양'], ['See what actually touches, drag its faces, or have it made to fit the mesh.', '실제로 부딪히는 모양을 겹쳐 봅니다. 면을 끌어 고치거나, 메시에 맞춰 자동으로 만듭니다.']],
  [['Shapes, layouts, seed', '모양 · 배치 · seed'], ['Every shape and layout is a tab, and only what differs is written. An object without a seed follows the world\'s. With no seed anywhere, you get the original.', '모양과 배치는 탭 하나씩이고, 다른 점만 적힙니다. 물건에 seed가 없으면 월드의 seed를 따르고, 월드에도 없으면 원본이 나옵니다.']],
  [['One or all', '하나만, 또는 전부'], ['A change in the world touches that one thing. “Edit the original” opens the object file, and every copy follows.', '월드에서 바꾸면 그 물건 하나만 바뀝니다. “원본 고치기”로 물건 파일을 열면 같은 물건이 모두 바뀝니다.']],
  [['Try, undo, try again', '해 보고, 되돌리고, 다시'], ['Drag things around while the physics runs. Stop brings every thing back to its place in the file, and Undo covers every edit.', '물리가 도는 동안 물건을 끌어 볼 수 있습니다. 멈추면 파일에 적힌 자리로 돌아오고, 고친 것은 모두 실행 취소됩니다.']],
];

export default (w: Window) => {
  const tagName = 'app-simulator-page';
  if (w.customElements.get(tagName)) return tagName;

  @elementDefine(tagName, { window: w })
  class SimulatorPage extends basePage(w) {
    get meta() { return SIMULATOR_META; }

    @onConnectedBodyShadow
    render() {
      const jump: Array<[string, string, string, string]> = [
        ['editor', 'fa-arrow-pointer', 'Editor', '편집기'], ['physics', 'fa-atom', 'MuJoCo', 'MuJoCo'], ['apps', 'fa-robot', 'One robot, one App', '로봇마다 App'], ['config', 'fa-file-lines', 'YAML · URDF', 'YAML · URDF'], ['plugins', 'fa-plug', 'Plugins', '플러그인'],
        ['robots', 'fa-gear', 'Robots', '로봇'], ['worlds', 'fa-earth-asia', 'Worlds', '월드'], ['objects', 'fa-couch', 'Objects', '물건'], ['textures', 'fa-swatchbook', 'Textures', '텍스처'], ['views', 'fa-eye', 'Truth view', '진실 화면'], ['yours', 'fa-code', 'Your own', '내 것'],
      ];
      const stats: Array<[string, string, string]> = [
        ['150', 'objects', '가지 물건'], ['134', 'textures', '장의 텍스처'], ['13', 'worlds', '개의 월드'],
      ];
      return [
        '<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/github-dark.min.css">',
        '<style>', GlobalStyle, STYLE, FLOW_STYLE, PageStyle, '</style>',
        '<srf-replay kind="srf-simulator" autoplay wide></srf-replay><div class="wrap">',
        '<h1>' + t('A world to run the real robot in.', '진짜 로봇 코드를 돌리는 작은 세상.') + '</h1>',
        '<p class="lead">' + t('The code you run here is the code the real robot runs. Same topics, same nodes, same viewers.', '여기서 돌린 코드가 그대로 실물에서 돕니다. 토픽도, 노드도, 뷰어도 같습니다.') + '</p>',
        '<p class="filmnote">' + t(FILMS['srf-simulator'].note[0], FILMS['srf-simulator'].note[1]) + '</p>',

        '<div class="hero"><div class="chips">' + SHOTS.map((s, k) => '<button class="chip' + (k === 0 ? ' on' : '') + '" data-pick="' + s.id + '">' + t(s.label[0], s.label[1]) + '</button>').join('') + '</div>' +
        SHOTS.map((s, k) => '<div class="shot' + (k === 0 ? ' on' : '') + '" data-show="' + s.id + '"><img src="' + s.img + '" alt="' + esc(s.alt) + '" loading="lazy"></div>').join('') + '</div>',
        '<div class="stats">' + stats.map(([n, en, ko]) => '<div class="stat"><b>' + n + '</b><span>' + t(en, ko) + '</span></div>').join('') + '</div>',
        '<div class="jump">' + jump.map(([id, ic, en, ko]) => '<button class="chip big" data-jump="' + id + '"><i class="fa-solid ' + ic + '"></i>' + t(en, ko) + '</button>').join('') + '</div>',

        '<section id="editor"><div class="kicker">srf_simulator_editor</div>',
        '<h2>' + t(FILMS['simulator-editor'].title[0], FILMS['simulator-editor'].title[1]) + '</h2>',
        '<p class="sub">' + t('Build a world with the mouse. Then switch on the physics and drive a robot through it, in the same window.', '마우스로 월드를 꾸밉니다. 그 창에서 바로 물리를 켜고 로봇을 몰아 봅니다.') + '</p>',
        '<srf-replay kind="simulator-editor"></srf-replay>',
        '<div class="cols" style="margin-top:32px"><ul>',
        li('<b>Drag from the shelf</b>: 150 objects, 5 robots and 13 worlds, each with a picture. Arrows move, rings turn, the square resizes.', '<b>목록에서 끌어다 놓기</b>: 물건 150개, 로봇 5대, 월드 13개가 그림과 함께 있습니다. 화살표로 옮기고, 고리로 돌리고, 네모로 크기를 바꿉니다.'),
        li('<b>▶ Play</b> starts the physics, <code>W A S D</code> drives the robot, from 0.25× to 10×. Stop puts everything back where it was.', '<b>▶ 재생</b>을 누르면 물리가 켜지고 <code>W A S D</code>로 로봇을 몹니다. 0.25배속부터 10배속까지. 멈추면 모두 제자리로 돌아갑니다.'),
        '</ul><div>' + code('./build/srf_simulator_editor                  # empty floor\n./build/srf_simulator_editor my-world.yaml', 'terminal') +
        '<ul class="gap">' + li('<b>What you save</b> is the same YAML file you would write by hand. The YAML tab shows it.', '<b>저장하면</b> 손으로 쓰는 것과 같은 YAML 파일이 됩니다. YAML 탭에서 바로 볼 수 있습니다.') + li('<b>Korean or English</b>: switch in the Language menu while it runs.', '<b>한국어와 영어</b>: 켜 둔 채로 언어 메뉴에서 바꿉니다.') + '</ul></div></div>',

        '<h2 class="again">' + t(FILMS['editor-joints'].title[0], FILMS['editor-joints'].title[1]) + '</h2>',
        '<p class="sub">' + t('Move the time, drag the arm, and that moment is recorded. This diverter sends the brown boxes to the side belt.', '시간을 옮기고 팔을 끌면, 그 순간이 기록됩니다. 이 디버터는 갈색 상자를 옆 벨트로 보냅니다.') + '</p>',
        '<srf-replay kind="editor-joints"></srf-replay>',
        '<h2 class="again">' + t(FILMS['editor-seed'].title[0], FILMS['editor-seed'].title[1]) + '</h2>',
        '<p class="sub">' + t('Give one object several shapes and one world several layouts. A single number picks them all, and the same number brings the same site back.', '물건 하나에 모양을 여럿, 월드 하나에 배치를 여럿 둡니다. 숫자 하나가 모두 고르고, 같은 숫자면 같은 현장이 다시 나옵니다.') + '</p>',
        '<srf-replay kind="editor-seed"></srf-replay>',
        '<h2 class="again">' + t(FILMS['editor-god'].title[0], FILMS['editor-god'].title[1]) + '</h2>',
        '<p class="sub">' + t('GOD mode: drop things, pick the robot up, hit, blow, shake. See what your robot does when the day goes wrong.', 'GOD 모드입니다. 떨어뜨리고, 로봇을 집어 들고, 치고, 바람을 일으키고, 땅을 흔듭니다. 일이 틀어졌을 때 로봇이 어떻게 하는지 보세요.') + '</p>',
        '<srf-replay kind="editor-god"></srf-replay>',
        '<h2 class="again">' + t(FILMS['editor-usd'].title[0], FILMS['editor-usd'].title[1]) + '</h2>',
        '<p class="sub">' + t('Shape, material, weight and joints come along. URDF works the same way, and both can be exported again.', '모양, 재질, 무게, 관절이 함께 들어옵니다. URDF도 똑같이 되고, 둘 다 다시 내보낼 수 있습니다.') + '</p>',
        '<srf-replay kind="editor-usd"></srf-replay>',
        '<h2 class="again">' + t(FILMS['editor-paint'].title[0], FILMS['editor-paint'].title[1]) + '</h2>',
        '<p class="sub">' + t('Drop an image onto a shape and it is on. Roughness and metal are one number each.', '그림을 모양 위에 놓으면 입혀집니다. 거칠기와 금속 느낌은 숫자 하나씩입니다.') + '</p>',
        '<srf-replay kind="editor-paint"></srf-replay>',

        '<h2 class="again">' + t(FILMS['simulator-tune'].title[0], FILMS['simulator-tune'].title[1]) + '</h2>',
        '<p class="sub">' + t('Same crate, same slope. At friction 0.6 it stays put. At 0.05 it slides down and takes the boxes with it.', '같은 상자, 같은 비탈입니다. 마찰이 0.6이면 버티고, 0.05면 미끄러져 상자 더미를 무너뜨립니다.') + '</p>',
        '<srf-replay kind="simulator-tune"></srf-replay>',
        '<div class="rows edit">' + EDIT.map(([k, [en, ko]]) => '<div class="row"><b>' + t(k[0], k[1]) + '</b><p>' + t(en, ko) + '</p></div>').join('') + '</div></section>',

        '<section id="physics"><div class="kicker">MuJoCo</div>',
        '<h2>' + t('Real contacts, not a drawing.', '그림이 아니라 진짜 접촉.') + '</h2>',
        '<div class="cols"><ul>',
        li('<b>MuJoCo 3.3</b> steps the world: contacts, friction, joints and motors. It is downloaded and built for you on the first configure.', '<b>MuJoCo 3.3</b> 이 월드를 계산합니다: 접촉 · 마찰 · 관절 · 모터. 처음 configure 할 때 받아서 빌드해 줍니다.'),
        li('Objects are MuJoCo bodies, so a robot can push furniture. In the 3D scene window you can drag an object with Ctrl.', '물건은 MuJoCo 몸이라서 로봇이 가구를 밀 수 있습니다. 3D 장면 창에서는 Ctrl을 누르고 물건을 끌어 옮깁니다.'),
        li('<b>Robots are built from their URDF</b> and driven by motors, as on the real one. The world handles robot ↔ environment contacts; the arm planner avoids the arm\'s self-collision.', '<b>로봇은 URDF 로 몸을 만들고</b> 실제처럼 모터로 굴립니다. 월드는 로봇 ↔ 환경 접촉을 맡고, 팔의 자기 충돌은 팔 계획이 피합니다.'),
        li('Collision geoms are grouped, so the lidar never sees its own body and passes over low things such as a bin\'s front lip.', '충돌 형상을 그룹으로 나눠서, 라이다가 자기 몸은 보지 않고 수거함 입구 턱처럼 낮은 것은 지나칩니다.'),
        '</ul><ul>',
        li('<b>Sensors with the faults of the real ones</b> (noise on by default): lidar 360 beams at 10 Hz, 0.12–3.5 m, σ 0.01 m and 1% dropout; IMU at 100 Hz with bias and random walk; 4096-tick wheel encoders with slip (in worlds without physics).', '<b>실제 센서의 결점까지</b>(잡음은 기본 켜짐): 라이다 360 빔 10 Hz 0.12~3.5 m, σ 0.01 m 에 1% 누락, 100 Hz IMU(편향 · 랜덤 워크), 미끄러짐이 있는 4096 틱 엔코더(물리를 끈 월드에서).'),
        li('<b>Simulated time</b>: the step is fixed (100 Hz by default), the pace is yours — real time, 3×, 10×, 100×, up to 200× — or paused. The App\'s timers and actions follow the simulated clock, so nothing in your code changes with the pace. How fast it really runs depends on your machine.', '<b>시뮬레이션 시간</b>: 계산 주기는 고정(기본 100 Hz), 속도는 마음대로 — 실시간, 3×, 10×, 100×, 최대 200× — 멈춤도. App 의 타이머와 액션이 시뮬레이션 시계를 따라가서 속도를 바꿔도 코드는 그대로입니다. 실제로 얼마나 빨리 도는지는 컴퓨터에 달렸습니다.'),
        li('<b>Same seed, same run.</b> Seeded random everywhere (<code>srf_engine::Random</code>): noise, object wear, the layout of the pucks.', '<b>같은 시드면 같은 결과.</b> 잡음 · 물건의 닳음 · 퍽 배치까지 시드 난수(<code>srf_engine::Random</code>)입니다.'),
        '</ul></div></section>',

        '<section id="apps"><div class="kicker">srf-engine · App</div>',
        '<h2>' + t('One robot, one App.', '로봇 하나에 App 하나.') + '</h2>',
        '<p class="sub">' + t('A world, one physics, one simulated clock — and any number of robots. Each robot is bound to its own srf App, with its own topics, its own files and its own port, so the viewer sees them exactly as it sees real ones. Robots bump into each other and show up in each other\'s lidar and camera.', '월드 하나, 물리 하나, 시뮬레이션 시계 하나 — 로봇은 몇 대든. 로봇마다 자기 srf App 에 묶여서 토픽 · 파일 · 포트가 따로고, 뷰어는 실제 로봇처럼 봅니다. 로봇끼리 부딪히고 서로의 라이다 · 카메라에 보입니다.') + '</p>',
        '<div class="cols"><ul>',
        li('<b>Truth view picks a robot</b> from the top bar: follow (F), lidar dots (L) and keyboard driving (W/A/S/D, U/O · I/K for a drone) go to that one. The camera panels on the right are per robot.', '<b>진실 화면은 위쪽 메뉴에서 로봇을 고릅니다</b>: 따라가기(F) · 라이다 점(L) · 키보드 조종(W/A/S/D, 드론은 U/O · I/K)이 그 로봇으로 갑니다. 오른쪽 카메라 패널은 로봇마다입니다.'),
        li('<b>Mixed fleets</b>: a TurtleBot, an arm robot and a drone in one room (<code>--robots "t1:turtlebot,t2:turtlebot-manipulator@1.5;0;3.14,d1:drone@0;1.5"</code>).', '<b>섞어도 됩니다</b>: 한 방에 TurtleBot · 팔 로봇 · 드론(<code>--robots "t1:turtlebot,t2:turtlebot-manipulator@1.5;0;3.14,d1:drone@0;1.5"</code>).'),
        '</ul><ul>',
        li('<b>A fleet mission runs on it</b>: four TurtleBots in an acrylic arena, a shared map pushed to each as it connects, and a dispatcher giving orders — the same screens you would use on four real robots.', '<b>관제 미션도 그대로 돕니다</b>: 아크릴 경기장의 TurtleBot 네 대, 붙을 때 공유 지도를 넣어 주고 배차가 주문을 나눠 줍니다 — 실제 로봇 넷에 쓸 화면 그대로.'),
        li('Each App keeps its files in its own folder, <code>&lt;artifacts&gt;/&lt;App name&gt;/</code> — its maps among them.', 'App 마다 자기 폴더 <code>&lt;artifacts&gt;/&lt;App 이름&gt;/</code> 에 파일을 둡니다 — 지도도 거기 있습니다.'),
        '</ul></div>',
        '<div class="links"><span data-path="/demo"><i class="fa-solid fa-robot"></i>' + t('Several robots, one viewer', '여러 대 조종') + '</span></div></section>',

        '<section id="config"><div class="kicker">YAML · URDF</div>',
        '<h2>' + t('Write it down. It appears.', '글로 적으면, 생깁니다.') + '</h2>',
        '<p class="sub">' + t('Which robots, what they carry, what shape they are: a file and one line decide.', '어떤 로봇을, 무엇을 달아, 어떤 모양으로. 파일과 한 줄로 정합니다.') + '</p>',
        '<div class="cols cfg"><div>' + code(CONFIG_RUN, 'terminal') + '</div><div>' + code(CONFIG_YAML, 'configs/simulator_devices.yaml') + '</div></div>',
        '<div class="na">' + flow(n('devices.yaml', ['robot → device → its settings', '로봇 → 장치 → 그 설정'], 'on'), a(),
          col(n('robot1', ['iPhone + Raspberry Pi camera', '아이폰 + 라즈베리파이 카메라']), n('robot2', ['Android phone', '안드로이드 폰'])), a(['as the real one speaks', '진짜와 같은 규약으로']),
          n(['The real driver', '진짜 드라이버'], ['iphone-srf · android-srf · picam-srf', 'iphone-srf · android-srf · picam-srf'], 'on'), a(),
          col(n('imu/data'), n('camera/image_raw/<wbr>compressed'))) + '</div>',
        '<p class="sub small">' + t('The pretend phone speaks the app\'s own protocol, so the driver node that runs is the one you use with a real phone. <code>{}</code> means default settings; a robot not in the file gets nothing extra. From <a href="' + repoUrl('srf-examples') + '/tree/main/examples/multi-control-ws" target="_blank" rel="noopener">multi-control-ws</a>.', '가짜 폰이 앱과 같은 규약으로 보내므로, 받는 드라이버 노드는 진짜 폰에 쓰는 바로 그것입니다. <code>{}</code> 는 기본 설정이고, 파일에 없는 로봇에는 아무것도 더 달지 않습니다. <a href="' + repoUrl('srf-examples') + '/tree/main/examples/multi-control-ws" target="_blank" rel="noopener">multi-control-ws</a> 의 기능입니다.') + '</p>',
        '<h3 class="sh">' + t('A whole world is a file too', '월드 하나도 파일 하나로') + '</h3>',
        '<div class="shot on"><img loading="lazy" src="/assets/simulator/world-recycling-plant.jpg" alt="the 24 by 14 metre recycling plant world: a sorting line with workers, a forklift in the lane, bales, bins and a robot sorting cell"></div>',
        '<p class="sub small">' + t('A 24 × 14 m recycling plant from one YAML file. The belt carries things by friction. Workers walk and a forklift drives along the paths you write, and stop when a robot is in front of them.', '24 × 14 m 재활용 선별장이 YAML 파일 하나입니다. 벨트는 물건을 마찰로 나릅니다. 작업자와 지게차는 적어 준 길을 오가고, 앞에 로봇이 있으면 멈춥니다.') + '</p>',
        '<div class="cols cfg"><div>' + code(WORLD_YAML, 'my-world.yaml') + '</div><div>' + code(WORLD_RUN, 'terminal') + '<ul class="gap">' +
        li('147 object files to take over with <code>extends</code>: write only what differs, such as weight, friction or size.', '<code>extends</code>로 물려받을 물건 파일이 147개 있습니다. 무게, 마찰, 크기처럼 다른 것만 적습니다.') +
        li('No window needed: this command runs the world and saves a picture.', '창이 없어도 됩니다. 이 명령이 월드를 돌리고 그림을 저장합니다.') + '</ul></div></div>',
        '<p class="sub small">' + t('<a href="' + repoUrl('srf-simulator') + '/blob/main/docs/config.md" target="_blank" rel="noopener">Every field of the files</a>', '<a href="' + repoUrl('srf-simulator') + '/blob/main/docs/config_KO.md" target="_blank" rel="noopener">파일에 적을 수 있는 것 모두</a>') + '</p>',
        '<h3 class="sh">' + t('One URDF, used everywhere', 'URDF 하나로 전부') + '</h3>',
        '<div class="na">' + flow(n('my_robot.urdf', ['the kind of file ROS uses', 'ROS 가 쓰는 그 형식'], 'on'), a(),
          grid(n(['Body', '몸'], ['collision shapes, weights, joints and limits, in MuJoCo', '충돌 형상 · 무게 · 관절 · 한계, MuJoCo 에서']), n(['Sensors', '센서'], ['the lidar and cameras sit where the URDF puts them', '라이다와 카메라가 URDF 의 그 자리에']),
          n(['Looks', '모습'], ['its meshes, on screen and in camera images', '메시, 화면과 카메라 영상에']), n(['Frames', '좌표'], ['tf for navigation and the viewers', '주행과 뷰어가 쓰는 tf']))) + '</div>',
        '<p class="sub small">' + t('Copy the URDF of the robot you start from and move the camera or add a bracket. Then write <code>urdf: ./my_robot.urdf</code> in your robot’s <code>.yaml</code>. Wheel size, motors, sensors and joint names are in that file too.', '시작할 로봇의 URDF 를 복사해 카메라를 옮기거나 브래킷을 더하세요. 그리고 내 로봇의 <code>.yaml</code>에 <code>urdf: ./my_robot.urdf</code> 라고 적습니다. 바퀴 크기, 모터, 센서, 관절 이름도 그 파일에 있습니다.') + '</p></section>',

        '<section id="plugins"><div class="kicker">ISimPlugin</div>',
        '<h2>' + t('Hardware is a plugin.', '하드웨어는 플러그인입니다.') + '</h2>',
        '<p class="sub">' + t('The core simulator knows one interface and nothing about what is attached. Each hardware repo ships its own simulated twin in its <code>sim/</code> folder — the same pattern as srf-viz\'s viewer plugins and srf-engine\'s extensions. Swap the real driver for the twin and the rest of the stack does not notice.', '코어 시뮬레이터는 인터페이스 하나만 알고, 무엇이 붙는지는 모릅니다. 하드웨어 저장소마다 자기 <code>sim/</code> 폴더에 시뮬레이션 짝을 들고 있습니다 — srf-viz 의 뷰어 플러그인, srf-engine 의 확장과 같은 방식입니다. 진짜 드라이버를 짝으로 바꿔도 나머지 스택은 모릅니다.') + '</p>',
        '<div class="cols"><div>' + code(PLUGIN_CODE, 'C++') + '</div><div><ul>',
        li('<b>opencr-srf/sim</b> — the OpenCR board.', '<b>opencr-srf/sim</b> — OpenCR 보드.'),
        li('<b>lds03-srf/sim</b> — the LDS-03 lidar, ray cast against the world.', '<b>lds03-srf/sim</b> — LDS-03 라이다, 월드에 광선을 쏩니다.'),
        li('<b>realsense-srf/sim</b> — a D435: color and depth images rendered from the same scene the truth view draws, plus the point cloud.', '<b>realsense-srf/sim</b> — D435: 진실 화면과 같은 장면에서 그린 컬러 · 깊이 영상, 그리고 포인트 클라우드.'),
        li('<b>Mounts</b> say where things attach on a body: <code>CameraMount</code>, <code>LidarMount</code>, <code>DriveMount</code>, <code>ArmMount</code>.', '<b>장착 자리</b>가 몸의 어디에 붙는지 정합니다: <code>CameraMount</code> · <code>LidarMount</code> · <code>DriveMount</code> · <code>ArmMount</code>.'),
        li('A plugin finds other plugins (<code>host.find&lt;T&gt;()</code>), so a camera panel can find the camera. A <code>SimPluginRegistry</code> lets an app pick plugins by name from a config or the command line.', '플러그인은 다른 플러그인을 찾습니다(<code>host.find&lt;T&gt;()</code>) — 카메라 패널이 카메라를 찾는 식. <code>SimPluginRegistry</code> 로 앱이 설정이나 명령줄의 이름으로 골라 붙일 수도 있습니다.'),
        '</ul></div></div></section>',

        '<section id="robots"><div class="kicker">data/robots</div>',
        '<h2>' + t('A robot is one file.', '로봇은 파일 하나입니다.') + '</h2>',
        '<p class="sub">' + t('The URDF decides the shape. <code>&lt;name&gt;.yaml</code> points at that URDF and adds what it does not say: wheels, motors, sensors, arm, weights, friction. Seventeen come with it. Copy one and change it into yours.', '모양은 URDF 가 정합니다. <code>&lt;이름&gt;.yaml</code>은 그 URDF 를 가리키고, 거기 없는 바퀴, 모터, 센서, 팔, 무게, 마찰을 적습니다. 열일곱 대가 들어 있고, 하나를 복사해 내 로봇으로 고치면 됩니다.') + '</p>',
        '<picture><source media="(max-width: 740px)" srcset="/assets/simulator/robots-m.jpg"><img class="team" loading="lazy" src="/assets/simulator/robots.jpg" alt="Ten of the robots that come with the simulator standing together: humanoids, four-legged robots, arms and a TurtleBot3 with an arm"></picture>',
        '<div class="rcards">' + ROBOTS.map(([file, name, [en, ko]]) => '<div class="rcard"><img loading="lazy" src="/assets/simulator/robot-' + file + '.jpg" alt="' + esc(name) + '"><div class="rb"><b>' + esc(name) + '</b><p>' + t(en, ko) + '</p><code>' + file + '.yaml</code></div></div>').join('') + '</div>',
        '<p class="sub small">' + t('Microduck is in the box too; its meshes are for non-commercial use only. Our Atlas is not made or endorsed by Boston Dynamics. Many motor values are estimates: measure your own robot before you trust them.', 'Microduck 도 들어 있습니다. 다만 모양 파일은 비상업용입니다. Atlas 닮은꼴은 Boston Dynamics 가 만들거나 보증한 것이 아닙니다. 모터 값에는 추정치가 많으니, 믿고 쓰기 전에 내 로봇을 재 보세요.') + '</p>',
        '<div class="rows edit">' + BODIES.map(([[ne, nk], [en, ko]]) => '<div class="row"><b>' + t(ne, nk) + '</b><p>' + t(en, ko) + '</p></div>').join('') + '</div>',
        '<h3 class="sh">' + t('Kinds you can pick in multi-control-ws', 'multi-control-ws 에서 고르는 종류') + '</h3><div class="rows">' + KINDS.map(([k, [en, ko]]) => '<div class="row"><code>' + k + '</code><p>' + t(en, ko) + '</p></div>').join('') + '</div>' +
        '<p class="sub small">' + t('Helpers for your own: <code>RobotBuilder</code> builds a body from bodies, geoms, hinges, slides and motors; <code>ArmCollision</code> checks self-collision from a URDF + SRDF; <code>export_urdf()</code> writes a built body back as URDF text.', '직접 만들 때 쓰는 도구: <code>RobotBuilder</code> 는 몸 · 형상 · 힌지 · 슬라이드 · 모터로 로봇을 만들고, <code>ArmCollision</code> 은 URDF + SRDF 로 자기 충돌을 검사하고, <code>export_urdf()</code> 는 만든 몸을 URDF 글로 내보냅니다.') + '</p></section>',

        '<section id="worlds"><div class="kicker">' + t('Worlds', '월드') + '</div>',
        '<h2>' + t('Thirteen worlds to start from.', '바로 쓰는 월드 열세 개.') + '</h2>',
        '<p class="sub">' + t('Each one is a file: <code>package://srf_simulator/worlds/&lt;name&gt;.yaml</code>. To change one, write a file that <code>extends</code> it and put down only what differs. <code>seed</code> changes the shapes of the things, not their places. Not pictured: recycling-plant (above), blue-maze and blue-maze-2.', '월드마다 파일 하나입니다. <code>package://srf_simulator/worlds/&lt;이름&gt;.yaml</code>. 고치고 싶으면 <code>extends</code>로 물려받는 파일에 다른 것만 적습니다. <code>seed</code>는 물건의 자리가 아니라 모양을 바꿉니다. 여기 그림에 없는 것은 recycling-plant(위에 있습니다), blue-maze, blue-maze-2입니다.') + '</p>',
        '<div class="wgrid">' + WORLDS.map(w => '<div class="wcard"><img loading="lazy" src="/assets/simulator/world-' + w.img + '.jpg" alt="' + w.img + '"><code>' + w.code + '</code><p>' + t(w.en, w.ko) + '</p></div>').join('') + '</div></section>',

        '<section id="objects"><div class="kicker">data/objects</div>',
        '<h2>' + t('147 things to put in a room.', '방에 놓을 물건 147가지.') + '</h2>',
        '<p class="sub">' + t('Each is a YAML file: parts that collide in MuJoCo, curved meshes, weight, friction, and surfaces from CC0 material photos and our own. Many hold several shapes, and the <b>seed</b> of the world picks one, so four chairs in a room need not be four of the same chair.', '물건마다 YAML 파일 하나입니다. MuJoCo에서 부딪히는 부품, 곡면 메시, 무게, 마찰, 그리고 CC0 재질 사진과 직접 찍은 사진으로 된 표면이 적혀 있습니다. 모양이 여럿인 것이 많고 월드의 <b>시드</b>가 그중 하나를 고릅니다. 그래서 한 방의 의자 넷이 꼭 같은 의자는 아닙니다.') + '</p>',
        OBJECTS.map(g => '<h3 class="sh"><i class="fa-solid ' + g.icon + '"></i> ' + t(g.name[0], g.name[1]) + ' <small>' + g.items.length + '</small></h3><p class="sub small">' + t(g.note[0], g.note[1]) + '</p><div class="ogrid">' + g.items.map(k => '<div class="ocard"><img loading="lazy" src="/assets/simulator/obj-' + (IMG[k] || k) + '.jpg" alt="' + k + '"><code>' + k + '</code></div>').join('') + '</div>').join(''),
        '<p class="sub small">' + t('Each picture shows several of the same thing next to each other. One name per kind is listed; crushed, soft and other-size versions are separate files.', '그림마다 같은 물건 여러 개를 나란히 놓았습니다. 종류마다 이름 하나만 적었고, 찌그러진 것, 물렁한 것, 크기가 다른 것은 파일이 따로 있습니다.') + '</p>',
        '<div class="cols"><ul>',
        li('<b>Doors and drawers open.</b> A joint can have a spring that closes it, a limit and friction. What lies in a drawer moves with it.', '<b>문과 서랍이 열립니다.</b> 관절에 저절로 닫히는 스프링, 한계, 마찰을 줄 수 있습니다. 서랍에 든 것은 서랍을 따라 움직입니다.'),
        li('<b>A can gives way.</b> The <code>_soft</code> can, bottle and carton dent when the gripper squeezes and stay dented past a point. The values are estimates.', '<b>캔이 눌립니다.</b> <code>_soft</code>가 붙은 캔, 병, 우유팩은 집게가 쥐면 눌리고, 어느 선을 넘으면 눌린 채로 남습니다. 값은 추정치입니다.'),
        '</ul><ul>',
        li('<b>Things that walk.</b> Workers and a forklift follow the path you write and stop in front of a robot.', '<b>걸어 다니는 것.</b> 작업자와 지게차는 적어 준 길을 따라가다 로봇 앞에서 멈춥니다.'),
        li('<b>Closed surfaces</b>: a test checks that every built-in object is closed top and bottom (can dome and lid, bottle foot and cap, carton bottom and top), so the depth camera never sees through it.', '<b>닫힌 표면</b>: 내장 물건이 위아래로 닫혀 있는지(캔의 윗면 · 뚜껑, 병 바닥 · 마개, 우유갑 바닥 · 윗면) 테스트가 확인해서, 깊이 카메라가 속을 들여다보지 못합니다.'),
        '</ul></div></section>',

        '<section id="textures"><div class="kicker">data/textures</div>',
        '<h2>' + t('134 textures, three kinds of source.', '텍스처 134 장, 출처는 셋.') + '</h2>',
        '<p class="sub">' + t('Real materials from ambientCG (CC0) with colour, normal and roughness maps at 512 px; photos we took of the real packaging and floor, so training images from the simulator look like the real camera\'s; and a few generated by a script. The packaging and its trademarks belong to their owners and are used only as simulator textures.', 'ambientCG(CC0)의 실제 재질 — 색 · 노멀 · 거칠기 맵, 512 px — 과, 실제 포장과 바닥을 직접 찍은 사진(시뮬레이터에서 뽑은 학습 영상이 실제 카메라 영상과 닮도록), 그리고 스크립트로 만든 몇 장입니다. 포장과 상표는 각 주인의 것이고 시뮬레이터 텍스처로만 씁니다.') + '</p>',
        '<div class="objgrid">' + TEXTURES.map(g => '<div class="obj"><h3><i class="fa-solid ' + g.icon + '"></i>' + t(g.name[0], g.name[1]) + ' <small>' + g.items.length + '</small></h3><p>' + t(g.note[0], g.note[1]) + '</p><div class="chips">' + g.items.map(i => '<span class="chip mono">' + i + '</span>').join('') + '</div></div>').join('') + '</div>',
        '<h3 class="sh">' + t('Same object, different seed', '같은 물건, 다른 시드') + '</h3>',
        '<p class="sub small">' + t('An object file can list other shapes under <code>one_of</code>: another wood or fabric, other colours, other small props, other scuffs and dents. The seed picks one. The same seed always gives the same room, so a test can be repeated.', '물건 파일은 <code>one_of</code>에 다른 모양을 적어 둘 수 있습니다. 다른 나무와 천, 다른 색, 다른 소품, 다른 긁힘과 찌그러짐입니다. 시드가 그중 하나를 고릅니다. 같은 시드는 늘 같은 방이라 시험을 되풀이할 수 있습니다.') + '</p>',
        '<h3 class="sh">' + t('The seed changes the build, not just the paint', '시드는 색이 아니라 구조를 바꿉니다') + '</h3>',
        '<p class="sub small">' + t('Seeds 1 to 4, left to right: chair legs, seats, backs and armrests; office-chair bases and backs; table tops and legs; bench slats and frames; desk bases; shelf count, back panel and books.', '시드 1 ~ 4, 왼쪽부터: 의자 다리 · 앉판 · 등받이 · 팔걸이, 사무용 의자의 받침과 등받이, 탁자의 상판과 다리, 벤치의 살과 틀, 책상의 받침, 책장의 칸 수 · 뒤판 · 책.') + '</p>',
        '<div class="frame"><img src="/assets/simulator/structure-variants.jpg" alt="The same kinds with seeds 1 to 4: chairs, office chairs, tables, benches, desks and bookshelves, each with a different structure" loading="lazy" style="width:100%;max-width:720px;display:block;margin:0 auto 24px"></div>',
        '<div class="frame"><img src="/assets/simulator/texture-variants.jpg" alt="Texture variants picked by seed" loading="lazy" style="width:100%;max-width:720px;display:block;margin:0 auto"></div>',
        '</section>',

        '<section id="views"><div class="kicker">' + t('truth view', '진실 화면') + '</div>',
        '<h2>' + t('What happened, next to what the robot believes.', '실제로 일어난 일을, 로봇이 믿는 것 옆에.') + '</h2>',
        '<div class="cols"><ul>',
        li('<b>The truth view</b> draws the world as it really is, with textures, shadows and the lidar rays — on the GPU (the <b>GPU</b> button in the top bar).', '<b>진실 화면</b>은 월드를 실제 그대로 그립니다 — 질감 · 그림자 · 라이다 광선, GPU 로 그립니다(위쪽 메뉴의 <b>GPU</b> 버튼).'),
        li('<b>The camera images are rendered from the same scene</b> by a shared renderer, so what the simulated RealSense sees is what you see.', '<b>카메라 영상도 같은 장면에서</b> 공유 렌더러로 그려서, 시뮬레이션 RealSense 가 보는 것이 곧 화면에 보이는 것입니다.'),
        '</ul><ul>',
        li('The viewers — web, Qt, terminal — show only what the robot publishes: its map, its scan, its pose, its plan. Put them side by side and you see where the robot is wrong.', '뷰어(웹 · Qt · 터미널)는 로봇이 발행하는 것만 보여 줍니다: 지도 · 스캔 · 위치 · 경로. 나란히 놓으면 로봇이 어디서 틀리는지 보입니다.'),
        li('Orbit, zoom, pan, follow a robot, hide the ceiling (T), move or rotate any object, pause and change speed while it runs.', '돌리기 · 확대 · 이동, 로봇 따라가기, 천장 숨기기(T), 물건 옮기기 · 돌리기, 도는 중에 멈추기와 속도 바꾸기.'),
        '</ul></div></section>',

        '<section id="yours"><div class="kicker">C++20</div>',
        '<h2>' + t('Your own world, your own robot.', '내 월드, 내 로봇.') + '</h2>',
        '<p class="sub">' + t('A world is a file. A robot is one file, or a class of your own with a <code>tick</code> that moves it and reads its sensors. Bind it to an App and the simulator does the rest. Link only the core for a run without a screen, add the Qt window when you want to look.', '월드는 파일 하나입니다. 로봇도 파일 하나이거나, 움직이고 센서를 읽는 <code>tick</code>을 가진 내 클래스입니다. App에 묶으면 나머지는 시뮬레이터가 합니다. 화면 없이 돌릴 땐 코어만, 보고 싶을 땐 Qt 창을 더 링크합니다.') + '</p>',
        '<div class="cols"><div>' + code(WORLD_CODE, 'C++') + '</div><div>',
        code('git clone https://github.com/dooboostore-robotics/srf-simulator.git && cd srf-simulator\ncmake -S . -B build -DCMAKE_BUILD_TYPE=Release\ncmake --build build -j 4\n./build/srf_simulator --duration 20', 'terminal'),
        '<ul class="gap">',
        li('Needs CMake 3.25, a C++20 compiler, git, zlib, zstd, libsodium and libjpeg; Qt 6.4 for the window. MuJoCo and srf-engine are fetched for you.', 'CMake 3.25, C++20 컴파일러, git, zlib, zstd, libsodium, libjpeg 이 필요하고, 창에는 Qt 6.4 가 필요합니다. MuJoCo 와 srf-engine 은 받아 옵니다.'),
        li('Tested on macOS and on Ubuntu 24.04 and 26.04.', 'macOS 와 Ubuntu 24.04 · 26.04 에서 시험했습니다.'),
        '</ul></div></div></section>',

        '<section id="limits"><h2>' + t('What it is not.', '아닌 것.') + '</h2>',
        '<p class="sub">' + t('It is a small simulator made to run robot software, not to replace Gazebo or Isaac. Rigid bodies only: nothing flows or tears at runtime (a crushed can is a different object, not a deformation). Its camera is a renderer for the robot\'s sensors, not a photoreal one. If you need contact-rich manipulation of soft things, or ray-traced images for training a vision model, use those.', '로봇 소프트웨어를 돌리려고 만든 작은 시뮬레이터이고, Gazebo 나 Isaac 을 대신하려는 것이 아닙니다. 강체만 다룹니다: 돌아가는 도중에 흐르거나 찢어지는 것은 없습니다(찌그러진 캔은 변형이 아니라 다른 물건입니다). 카메라는 로봇 센서용 렌더러이지 사실적인 사진이 아닙니다. 부드러운 것을 접촉이 많게 다루거나, 비전 모델 학습용 레이트레이싱 영상이 필요하면 그쪽을 쓰세요.') + '</p>',
        '<div class="cta"><a class="btn primary" href="' + repoUrl('srf-simulator') + '" target="_blank" rel="noopener"><i class="fa-brands fa-github"></i>srf-simulator</a>' +
        '<span class="btn" data-path="/package/srf-simulator"><i class="fa-solid fa-book-open"></i>README</span>' +
        '<span class="btn" data-path="/start"><i class="fa-solid fa-rocket"></i>' + t('Run it', '돌려 보기') + '</span>' +
        '<span class="btn" data-path="/demo"><i class="fa-solid fa-gamepad"></i>' + t('Try it in the browser', '브라우저에서 해 보기') + '</span></div></section>',
        '</div>',
      ].join('');
    }
  }
  return tagName;
};

const STYLE = [
  ':host { display: block; background: var(--bg); color: var(--text); font-family: "Pretendard", sans-serif; word-break: keep-all; }',
  'b { color: var(--text-strong); }',
  'code { background: var(--accent-soft); color: var(--accent-text); padding: 1px 5px; border-radius: 4px; font-size: 0.9em; font-family: "JetBrains Mono", monospace; word-break: break-word; }',
  '.wrap { max-width: 1200px; margin: 0 auto; padding: 24px 40px 100px; } .filmnote { max-width: 640px; margin: -26px auto 48px; font-size: 12px; line-height: 1.6; color: var(--muted); text-align: center; text-wrap: balance; } @media (max-width: 768px) { .filmnote { margin-top: -8px; } }',
  '.kicker { font-size: 14px; font-weight: 600; color: var(--accent-text); margin-bottom: 8px; }',
  'h1 { font-size: clamp(34px, 4.45vw, 64px); font-weight: 600; letter-spacing: -0.03em; color: var(--text-strong); margin: 0 0 18px; line-height: 1.05; }',
  'h2 { font-size: 36px; font-weight: 700; letter-spacing: -0.02em; color: var(--text-strong); margin: 0 0 16px; line-height: 1.15; }',
  'h3 { font-size: 17px; font-weight: 700; color: var(--text-strong); margin: 0 0 6px; display: flex; align-items: center; gap: 8px; }',
  'h3 i { color: var(--accent-text); }',
  'h3 small { margin-left: auto; font-size: 12px; font-weight: 600; color: var(--muted); }',
  '.lead { font-size: 18px; line-height: 1.7; max-width: 880px; margin: 0; }',
  '.sub { font-size: 16px; line-height: 1.7; max-width: 880px; margin: 0 0 20px; }',
  '.sub.small { font-size: 14px; margin-top: 16px; }',
  'section { padding-top: 80px; }',
  '.jump { display: flex; gap: 10px; flex-wrap: wrap; margin: 28px 0 36px; }',
  '.chips { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }',
  '.chip { display: inline-flex; align-items: center; gap: 8px; padding: 7px 14px; border-radius: 8px; border: 1px solid var(--line); background: var(--surface); color: var(--text); font-weight: 700; font-size: 13px; font-family: inherit; cursor: pointer; }',
  '.chip.big { padding: 11px 18px; font-size: 14px; box-shadow: var(--shadow); }',
  '.chip i { color: var(--accent-text); }',
  '.chip.mono { font-family: "JetBrains Mono", monospace; font-size: 12px; font-weight: 500; padding: 4px 9px; cursor: default; }',
  '.chip.on { background: var(--accent-soft); border-color: var(--accent); color: var(--accent-text); }',
  '.shot { display: none; } .shot.on { display: block; }',
  '.shot img { width: 100%; height: auto; display: block; border-radius: 12px; }',
  '.stats { display: grid; grid-template-columns: repeat(6, 1fr); gap: 14px; margin-top: 18px; }',
  '.stat { background: var(--surface); border: 1px solid var(--line); border-radius: 14px; padding: 16px 18px; display: flex; flex-direction: column; gap: 4px; }',
  '.stat b { font-size: 26px; letter-spacing: -0.02em; }',
  '.stat span { font-size: 13px; color: var(--muted); }',
  '.cols { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; align-items: start; }',
  '.cols > * { min-width: 0; }',
  'ul { margin: 0 0 16px; padding-left: 20px; display: flex; flex-direction: column; gap: 10px; font-size: 15px; line-height: 1.65; }',
  'ul.gap { margin-top: 18px; }',
  '.rows { display: flex; flex-direction: column; border: 1px solid var(--line); border-radius: 14px; overflow: hidden; background: var(--surface); }',
  '.row { display: grid; grid-template-columns: 500px 1fr; gap: 20px; padding: 14px 18px; border-top: 1px solid var(--line); align-items: baseline; }',
  '.row:first-child { border-top: 0; } .again { margin-top: 72px; } .rows.edit { margin-top: 28px; } @media (min-width: 961px) { .rows.edit .row { grid-template-columns: 220px 1fr; } }',
  '.row > code { justify-self: start; }',
  '.row p { margin: 0; font-size: 14.5px; line-height: 1.65; }',
  '.urdf { margin-top: 10px !important; padding-top: 10px; border-top: 1px dashed var(--line); font-size: 13px; color: var(--muted); display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; } .urdf i { color: var(--accent-text); font-size: 15px; width: 18px; text-align: center; } .urdf b { color: var(--accent-text); letter-spacing: .04em; margin-right: 2px; } .mono { font-family: "JetBrains Mono", monospace; font-size: 12px; }',
  '.objgrid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 28px; }',
  '.wgrid .wcard:first-child { grid-column: 1 / -1; }',
  '.rcards, .wgrid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; }',
  '.rcard, .wcard, .ocard { background: var(--surface); border: 1px solid var(--line); border-radius: 14px; overflow: hidden; }',
  '.rcard img, .wcard img, .ocard img { width: 100%; display: block; background: #eef1ef; }',
  '.rcard .rb, .wcard { padding: 0; } .rcard .rb { padding: 12px 16px 14px; } .wcard code, .wcard p { margin: 10px 16px 0; display: block; } .wcard p { margin-bottom: 14px; font-size: 14px; color: var(--muted); } .wcard code { width: fit-content; }',
  '.rcards { grid-template-columns: repeat(4, 1fr); } .rcard .rb b { font-size: 16px; color: var(--text-strong); } .rcard .rb p { margin: 4px 0 10px; font-size: 14px; } .rcard .rb code { font-size: 11.5px; overflow-wrap: anywhere; }',
  '.team { display: block; width: 100%; border-radius: 18px; margin: 28px 0 16px; }',
  '.ogrid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; margin-bottom: 8px; }',
  '.ocard code { display: block; margin: 8px 12px 10px; font-size: 12px; width: fit-content; }',
  '.obj { background: var(--surface); border: 1px solid var(--line); border-radius: 14px; padding: 16px 18px; }',
  '.obj p { margin: 0 0 10px; font-size: 13.5px; color: var(--muted); }',
  '.obj .chips { margin: 0; gap: 6px; }',
  '.obj:last-child:nth-child(odd) { grid-column: 1 / -1; }',
  '.sh { margin: 26px 0 10px; }',
  'pre { margin: 0; overflow-x: auto; font-family: "JetBrains Mono", monospace; }',
  '.cmd { background: var(--code-bg); padding: 12px 14px; font-size: 12.5px; line-height: 1.6; color: var(--code-text); }',
  '.cmd code, .cmd code.hljs { background: none; padding: 0; color: inherit; font-size: inherit; }',
  '.links { display: flex; gap: 16px; flex-wrap: wrap; margin-top: 8px; font-weight: 600; font-size: 14px; }',
  '.links > span { color: var(--accent-text); cursor: pointer; display: inline-flex; align-items: center; gap: 8px; }',
  '.cta { display: flex; flex-wrap: wrap; gap: 10px; }',
  '.btn { padding: 12px 18px; border-radius: 8px; font-weight: 600; font-size: 14px; cursor: pointer; border: 1px solid var(--line); background: var(--surface); color: var(--text-strong); display: inline-flex; align-items: center; gap: 8px; text-decoration: none; }',
  '.btn.primary { background: var(--accent); border-color: var(--accent); color: var(--accent-ink); }',
  '@media (max-width: 960px) { .rcards { grid-template-columns: repeat(2, 1fr); gap: 10px; } .wgrid, .ogrid { grid-template-columns: 1fr; } .cols, .objgrid { grid-template-columns: 1fr; } .stats { grid-template-columns: repeat(2, 1fr); } .row { grid-template-columns: 1fr; gap: 6px; } }',
  '@media (max-width: 768px) { .wrap { padding: 48px 20px 70px; } h1 { font-size: 36px; } h2 { font-size: 28px; } section { padding-top: 56px; } }',
].join('\n');
