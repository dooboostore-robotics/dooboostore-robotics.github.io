// 사이트 전체가 쓰는 저장소 정보의 단일 출처.
// 홈 카드, 생태계 페이지, 페이지 메타(title/description/og), SSG 경로 목록, sitemap 이 모두 여기서 나온다.
import { FILMS } from './films';

export const SITE_URL = 'https://dooboostore-robotics.github.io';
export const SITE_IMAGE = '/assets/lib/robots.jpg'; // 링크를 나눌 때 뜨는 그림. 페이지의 것은 PageMeta.image
export const SITE_NAME = 'dooboostore-robotics';
export const ORG_URL = 'https://github.com/dooboostore-robotics';
export const SITE_REPO_URL = `${ORG_URL}/dooboostore-robotics.github.io`;
export const DEVELOP_SITE_URL = 'https://dooboostore-develop.github.io';

export type Repo = {
  id: string;          // GitHub 저장소 이름
  icon: string;        // Font Awesome class
  en: string;
  ko: string;
  // 지금 공개된 저장소만 링크한다. 저장소를 공개하면 여기를 true 로 바꾼다.
  public: boolean;
  shot?: string;       // 있으면 생태계 카드가 넓어지고 그림을 보여 준다
};

export type RepoGroup = { en: string; ko: string; repos: Repo[] };

export const REPO_GROUPS: RepoGroup[] = [
  {
    en: 'Framework', ko: '프레임워크',
    repos: [
      { id: 'srf', icon: 'fa-terminal', public: true,
        en: 'The <code>srf</code> command and the docs — the place to start.',
        ko: '<code>srf</code> 명령과 문서 — 여기서 시작합니다.' },
      { id: 'srf-engine', icon: 'fa-gears', public: true,
        en: 'The core library: nodes, topics, timers, services, actions, parameters, diagnostics (every node reports its own status; an aggregator groups them), the peer network, a key pair per App so that only listed Apps attach, encrypted (off by default), nodes with states you can turn on and off as in ROS 2 (<code>LifecycleNode</code>), QoS lifespan and deadline, topic name remapping, topics you can switch off and on while running, link compression for peer topics (lossless zstd, so a point cloud no longer swamps the network and never blocks other publishers), a folder per App for its files, seeded random numbers (same seed, same sequence), and the shared point cloud names (<code>points</code>, <code>map_surface</code>) with PointCloud2 read/write. C++20; needs only zlib, zstd and libsodium.',
        ko: '핵심 라이브러리: 노드·토픽·타이머·서비스·액션·파라미터·진단(노드마다 자기 상태를 내고 aggregator 가 묶음)·피어 네트워크, 적어 둔 App 만 암호화해 붙게 하는 App 마다의 열쇠(기본은 꺼짐), ROS 2 처럼 켜고 끄는 상태가 있는 노드(<code>LifecycleNode</code>), QoS 수명·마감, 토픽 이름 바꿔 받기, 실행 중에 켜고 끄는 토픽, 피어 토픽의 링크 압축(무손실 zstd — 포인트 클라우드가 네트워크를 메우지 않고, 다른 발행자를 막지도 않습니다), App 마다 파일 폴더 하나, 시드 난수(같은 시드면 같은 수열), 그리고 함께 쓰는 포인트 클라우드 이름(<code>points</code>, <code>map_surface</code>)과 PointCloud2 읽기·쓰기. C++20, 필요한 것은 zlib, zstd, libsodium 뿐.' },
      { id: 'srf-control', icon: 'fa-sliders', public: true,
        en: 'Controllers, in the way of ros2_control: a controller manager with its services, called by srf-engine between read and write, and the joint state broadcaster, joint trajectory, forward command and diff drive controllers.',
        ko: 'ros2_control 식 컨트롤러: srf-engine 이 read 와 write 사이에 부르는, 서비스가 있는 controller manager, 그리고 joint state broadcaster · joint trajectory · forward command · diff drive 컨트롤러.' },
      { id: 'srf-mux', icon: 'fa-code-merge', public: true,
        en: 'One command out of several: <code>twist_mux</code> for velocity commands and <code>joint_state_mux</code> for arm joint commands pass on only the highest-priority live input, and a lock blocks every input at or below its priority.',
        ko: '여럿 중 명령 하나: 속도 명령용 <code>twist_mux</code> 와 팔 관절 명령용 <code>joint_state_mux</code> 가 살아 있는 입력 중 우선순위가 가장 높은 것만 내보내고, 잠금은 자기 우선순위 이하의 입력을 막습니다.' },
      { id: 'srf-teleop', icon: 'fa-gamepad', public: true,
        en: 'Driving by hand: the keyboard and buttons of the viewers (web, Qt, terminal), one panel for wheels, legs and drones with the speeds you set, and <code>leader_follower</code> — a robot moved by hand drives another one. Commands go out 20 times a second; if the link blocks for a moment, old commands are dropped instead of sent in a burst. Topics and services only, no hardware driver.',
        ko: '손으로 몰기: 뷰어(웹·Qt·터미널)의 키보드와 버튼, 그리고 <code>leader_follower</code> — 손으로 움직인 로봇이 다른 로봇을 움직입니다. 바퀴·다리·드론이 패널 하나를 같이 쓰고, 빠르기만 정해 주면 됩니다. 조종 명령은 1초에 20번 나가고, 통신이 잠깐 막혔다 풀려도 밀린 옛 명령을 몰아 보내지 않습니다. 토픽과 서비스만 쓰고 하드웨어 드라이버는 없습니다.' },
      { id: 'srf-tf', icon: 'fa-diagram-project', public: true,
        en: 'Coordinate transforms (TF): the frame tree buffer, listener and broadcasters, robot_state_publisher (URDF → TF), tf_echo, and the TF axes / robot model display for the web viewer (frames at their real height in 3D).',
        ko: '좌표 변환(TF): 프레임 트리 버퍼·리스너·브로드캐스터, robot_state_publisher(URDF → TF), tf_echo, 웹 뷰어의 TF 축 · 로봇 모델 표시(3D 에서는 프레임을 실제 높이에).' },
      { id: 'srf-system-agent', icon: 'fa-server', public: true,
        en: 'The node on the robot\'s OS: CPU, memory, temperature and GPU on diagnostics, commands and terminals for the web and Qt viewers (only on a network with security on, for the Apps you listed).',
        ko: '로봇 OS 위의 노드: CPU·메모리·온도·GPU 를 diagnostics 로, 웹·Qt 뷰어용 명령 실행과 터미널(보안을 켠 네트워크에서, 적어 둔 App 에만).' },
      { id: 'srf-scheduler', icon: 'fa-calendar-days', public: true,
        en: 'Run robot tasks on a cron schedule ("sort the recycling every day at 9"). Jobs and run logs persist to files; a viewer panel to edit them.',
        ko: '로봇 작업을 cron 일정으로 실행합니다 ("매일 9시에 재활용 분류"). 작업과 실행 기록은 파일로 남고, 뷰어 패널에서 고칩니다.' },
    ],
  },
  {
    en: 'See & simulate', ko: '보기 · 시뮬레이션',
    repos: [
      { id: 'srf-viz', icon: 'fa-display', public: true,
        en: 'Viewers for srf robots — Qt (3D/2D), terminal (works over SSH) and web, with a diagnostics panel. The core draws the scene; each library brings its own panels and map layers as plugins (map, navigation, TF, odometry, laser scan …). Several robots in one viewer — a robot table, one floor map, an Apps panel with each App\'s topics and per-App display toggles. Point clouds as points, boxes or meshes, Gaussian splats (web and Qt), live graphs, a PIN login, and a topic details view. Drone teleop and the robot\'s x y z readout too.',
        ko: 'srf 로봇 뷰어 — Qt(3D/2D), 터미널(SSH 로도), 웹, 진단 패널. 코어는 장면만 그리고, 라이브러리마다 자기 패널과 지도 레이어를 플러그인으로 붙입니다(지도·주행·TF·오도메트리·레이저 스캔 …). 로봇 여러 대를 한 뷰어에 — 로봇 표, 바닥 지도 하나, App 마다 토픽과 표시 켜고 끄기가 있는 Apps 패널. 포인트 클라우드를 점·상자·메시로, 가우시안 스플랫(웹·Qt), 라이브 그래프, PIN 로그인, 토픽 상세 보기. 드론 teleop 과 로봇 x y z 표시도.' },
      { id: 'srf-simulator', icon: 'fa-cube', public: true,
        en: 'A lightweight simulator (MuJoCo physics) that runs the same robot stack as the real robot. Several robots in one world, each its own App. Seventeen robots come with it, one yaml file each: Spot, Unitree Go2, G1 and H1, Franka Panda, UR arms, SO-101, OpenArm, TurtleBot3, drones and more. Driver repos plug in their own simulated twins. Objects for an office and for recycling — desks, chairs, cans, bottles, cartons, bins, acrylic maze panels — each taking a seed, so none is alike. Same seed, same run. A classroom world, uneven walls, a phone IMU, a Raspberry Pi camera and a 3D lidar. Edit a robot\'s URDF and its body, looks and frames change with it. A window editor makes worlds and objects: joints, motion on a timeline, materials, shapes and layouts per seed, USD and URDF in and out. GOD mode lets you step in while it runs.',
        ko: '실제 로봇과 같은 로봇 스택을 그대로 돌리는 가벼운 시뮬레이터(MuJoCo 물리). 월드 하나에 로봇 여러 대, 로봇마다 App 하나. 로봇 열일곱 대가 yaml 파일 하나씩으로 들어 있습니다. Spot, Unitree Go2 · G1 · H1, Franka Panda, UR 팔, SO-101, OpenArm, TurtleBot3, 드론 등입니다. 드라이버 저장소는 자기 시뮬레이션 짝을 꽂습니다. 사무실과 재활용용 물건 — 책상 · 의자 · 캔 · 페트병 · 우유갑 · 수거함 · 아크릴 미로 판 — 은 시드를 받아 같은 것이 없습니다. 같은 시드면 같은 결과. 교실 월드, 고르지 않은 벽, 휴대폰 IMU, 라즈베리파이 카메라, 3D 라이다. 로봇의 URDF 를 고치면 몸·모습·좌표가 함께 바뀝니다. 창 편집기로 월드와 물건을 만듭니다. 관절, 타임라인 움직임, 재질, seed 마다 다른 모양과 배치, USD · URDF 가져오기와 내보내기까지. GOD 모드로 도는 중에 끼어들 수도 있습니다.' },
    ],
  },
  {
    en: 'Navigate & manipulate', ko: '주행 · 팔',
    repos: [
      { id: 'srf-nav', icon: 'fa-route', public: true,
        en: 'Navigation on srf: costmaps (also a voxel costmap, published as a cloud), planners (Navfn, Theta*, Smac 2D, Smac Hybrid) and controllers (Regulated Pure Pursuit, DWB, MPPI, Rotation Shim), a collision monitor as the last safety stage, an <code>explore</code> action that drives until the map is complete, behaviors and Nav2-style actions, goals with a height for drones; viewer panels and map layers (costmaps, plan, goal and waypoint tools, 3D goal).',
        ko: 'srf 위의 주행: costmap(복셀 costmap 도, 클라우드로 냄), 경로 계획(Navfn · Theta* · Smac 2D · Smac Hybrid)과 추종(Regulated Pure Pursuit · DWB · MPPI · Rotation Shim), 마지막 안전 단계인 collision monitor, 지도가 다 될 때까지 스스로 다니는 <code>explore</code> 액션, 행동, Nav2 형식 액션, 드론용 높이 있는 목표, 뷰어 패널과 지도 레이어(costmap·경로·목표·웨이포인트 도구, 3D 목표).' },
      { id: 'srf-drone-swarm', icon: 'fa-hurricane', public: true,
        en: 'Many drones, one plan: give each scene a set of points and it works out who flies where on paths that keep apart. Every drone holds the plan and flies it itself, so a radio dropout or a dead leader does not stop the show: it goes on for up to 10 s, then everyone stops together. You implement the flight controller; an LED module and a battery are optional. Tested with 48 drones.',
        ko: '드론 여럿, 계획 하나: 장면마다 점을 주면 누가 어디로 갈지, 서로 떨어진 길로 정합니다. 드론마다 계획을 갖고 스스로 날아서 무선이 끊기거나 리더가 죽어도 쇼가 멈추지 않습니다. 10초까지 이어 가고, 넘으면 다 같이 섭니다. 비행 컨트롤러만 구현하면 되고 LED 모듈과 배터리는 있으면 붙입니다. 48대로 시험했습니다.' },
      { id: 'srf-localization', icon: 'fa-location-crosshairs', public: true,
        en: 'Where the robot is: wheel odometry and an odometry + IMU EKF (2D for ground robots, or 3D with height for drones), ICP odometry from depth clouds and visual odometry with an optional IMU, with the odometry / trail display for the web viewer.',
        ko: '로봇이 어디 있는지: 바퀴 오도메트리와 오도메트리 + IMU EKF(지상 로봇은 2D, 드론은 높이까지 3D), 깊이 클라우드 ICP 오도메트리, IMU 를 곁들일 수 있는 시각 오도메트리, 웹 뷰어의 오도메트리 · 지나온 길 표시.' },
      { id: 'srf-cartographer', icon: 'fa-map-location-dot', public: true,
        en: 'SLAM: matches the lidar scan, a depth camera\'s point cloud, or both against a probability grid; map → odom correction, mapping and localization modes. A robot without a lidar maps with its camera alone, and the same node stacks the cloud into the 3D map. Algorithms are plugins you can swap while it runs, with visual loop closure, hole filling and map meshes. When it gets lost it can search wide again, on the GPU if there is one.',
        ko: 'SLAM: 라이다 스캔, 깊이 카메라 포인트 클라우드, 또는 둘 다를 확률 격자에 맞춥니다. map → odom 보정, 지도 작성·위치 추정 모드. 라이다가 없는 로봇은 카메라만으로 지도를 만들고, 같은 노드가 구름을 쌓아 3D 지도도 만듭니다. 알고리즘은 돌아가는 중에 바꿀 수 있는 플러그인이고, 시각 루프 클로저·구멍 메우기·지도 메시가 있습니다. 위치를 잃으면 넓게 다시 찾을 수 있고, GPU 가 있으면 GPU 로 찾습니다.' },
      { id: 'srf-map', icon: 'fa-map', public: true,
        en: 'Maps: map server, map saver and map catalog (list, load, save, delete, and pick up the last map and pose after a restart), nav2 map files plus the 3D surface (<code>surface.ply</code>) in the same folder, named markers and keepout / speed zones; the web viewer\'s map layer (2D, live 3D, loaded 3D, drawn as points, boxes, a mesh or Gaussian splats — <code>splats.ply</code> is saved beside the map) and markers panel.',
        ko: '지도: map server·map saver·map catalog(목록·불러오기·저장·지우기, 껐다 켜면 마지막 지도와 위치에서 이어 하기), nav2 지도 파일과 같은 폴더의 3D 표면(<code>surface.ply</code>), 이름 붙은 마커와 진입 금지·속도 제한 구역, 웹 뷰어의 지도 레이어(2D·지금 쌓는 3D·불러온 3D를 점·상자·메시·가우시안 스플랫으로, <code>splats.ply</code> 는 지도 옆에 저장)와 마커 패널.' },
      { id: 'srf-manipulation', icon: 'fa-hand', public: true,
        en: 'Tell the hand where to be. In the viewer you drag the fingertip, see the whole motion before the arm moves, scrub through it, then run it. Give a position and an angle and it finds the joint angles (IK), plans and drives the arm; named poses and joint goals work too. An arm servo follows a target that keeps moving, 100 times a second within speed limits. Four planners you can swap: straight line, joint space, and two that go around obstacles in the 3D map (RRTConnect, and TrajOpt with a smooth path on the GPU or CPU). Turn on obstacle avoidance with one setting. IK, planners and servo take an arm of any number of joints, one group per arm. In the viewer you choose roll and yaw too when the arm does not have 4 joints; the drawing of the reachable space is for 4-joint arms.',
        ko: '손끝이 갈 곳만 알려 주세요. 뷰어에서 손끝을 끌면 팔이 움직이기 전에 전체 동작이 미리 보이고, 앞뒤로 훑어본 뒤 실행합니다. 위치와 각도를 주면 관절 각도(IK)를 풀어 계획하고 팔을 움직입니다. 이름 붙인 자세나 관절값으로도 됩니다. 팔 서보는 계속 움직이는 목표를 속도 한계 안에서 1초에 100번 따라갑니다. 계획기는 넷이고 바꿔 끼웁니다: 직선, 관절 공간, 그리고 3D 지도의 장애물을 돌아가는 둘(RRTConnect, GPU 나 CPU 로 매끄러운 길을 내는 TrajOpt). 장애물 피하기는 설정으로 켭니다. IK·계획기·서보는 관절이 몇 개인 팔이든 되고, 팔마다 그룹 하나씩입니다. 4관절이 아닌 팔은 뷰어에서 roll과 yaw도 고릅니다. 닿는 공간 그림은 4관절 팔만 나옵니다.' },
    ],
  },
  {
    en: 'Perception', ko: '인식',
    repos: [
      { id: 'srf-point-cloud-reconstruction', icon: 'fa-cubes-stacked', public: true, shot: '/assets/tools/point-cloud-reconstruction-tsdf.jpg',
        en: '3D reconstruction from point clouds, in the spirit of nvblox: a TSDF map built from the camera\'s point cloud on the GPU through OpenCL (cuda → gpu → mps, else the cpu), Gaussian splatting learned from color, depth and poses while mapping (OpenCL, or the cpu) that follows loop closures, an ESDF node for the arm, a mesh topic with hole filling that is rebuilt after a loop closure, the objects on the floor published as 3D markers, and the robot\'s own body (arm and gripper included) filtered out with its URDF. SLAM does not need it: srf-cartographer takes the camera cloud directly and builds the 3D map itself. Add this when you want the objects and a surface mesh. A library only: point cloud and TF in, topics out — it draws nothing.',
        ko: '포인트 클라우드로 하는 3D 재구성, nvblox 처럼: 카메라 포인트 클라우드로 TSDF 지도를 OpenCL 로 GPU 에서 만들고(cuda → gpu → mps, 안 되면 cpu), 매핑하면서 컬러·깊이·자세로 배우는 가우시안 스플래팅(OpenCL, 안 되면 cpu, 루프 클로저를 따라감), 팔을 위한 ESDF 노드, 메시 토픽(구멍 메우기, 루프 클로저 뒤 다시 만들기), 바닥 위 물체를 3D 마커로 내며, 로봇 자기 몸(팔·집게까지)은 URDF 로 걸러 냅니다. SLAM 에는 필요 없습니다: srf-cartographer 가 카메라 구름을 바로 받아 3D 지도까지 만듭니다. 물체 마커와 표면이 필요할 때 붙입니다. 라이브러리만: 포인트 클라우드와 TF 를 받아 토픽을 냅니다 — 그리는 것은 없습니다.' },
    ],
  },
  {
    en: 'Sensors in, one out', ko: '센서 여럿을 하나로',
    repos: [
      { id: 'srf-imu', icon: 'fa-compass', public: true,
        en: 'Several IMUs (the robot\'s board, a phone …) into one <code>imu/data</code> in one frame, so the EKF and visual odometry read a single topic. It keeps publishing when an input stops, and with three or more inputs leaves out one with a wrong unit or sign.',
        ko: 'IMU 여럿(로봇 보드, 휴대폰 …)을 한 프레임의 <code>imu/data</code> 하나로 — EKF 와 시각 오도메트리가 토픽 하나만 읽습니다. 입력이 끊겨도 계속 내고, 셋 이상이면 단위나 부호가 틀린 하나는 뺍니다.' },
      { id: 'srf-lidar', icon: 'fa-circle-nodes', public: true,
        en: '<code>lidar_merge</code>: the scans of several 2D lidars (front, rear …) into one <code>LaserScan</code> around the robot, in one frame and at one time, the nearer value kept. When one lidar goes silent nothing is published, and diagnostics names it. Give maps and obstacles each lidar on its own.',
        ko: '<code>lidar_merge</code>: 2D 라이다 여럿(앞·뒤 …)의 스캔을 로봇 둘레의 <code>LaserScan</code> 하나로 — 한 프레임·한 시각에 맞추고, 같은 방향은 가까운 값을 씁니다. 라이다 하나가 끊기면 아무것도 내지 않고 어느 것인지 진단에 알립니다. 지도와 장애물에는 라이다를 따로 넣으세요.' },
      { id: 'srf-point-cloud', icon: 'fa-braille', public: true,
        en: '<code>point_cloud_merge</code>: the point clouds of several sensors into one cloud, in one frame and at one time, corrected for the robot\'s own motion, so reconstruction, ICP and SLAM read a single topic.',
        ko: '<code>point_cloud_merge</code>: 센서 여럿의 포인트 클라우드를 로봇이 움직인 만큼 바로잡아 한 프레임·한 시각의 구름 하나로 — 재구성·ICP·SLAM 이 토픽 하나만 읽습니다.' },
    ],
  },
  {
    en: 'Bridge', ko: '브리지',
    repos: [
      { id: 'ros2-bridge-srf', icon: 'fa-right-left', public: true,
        en: 'Exchange topics, services and actions with ROS 2 nodes — when you want ROS, not because you have to.',
        ko: 'ROS 2 노드와 토픽·서비스·액션을 주고받습니다 — ROS 가 필요할 때만, 꼭 써야 해서가 아니라.' },
    ],
  },
  {
    // 드라이버마다 노드 하나: 노드를 만들면 그 장치의 센서·제어가 매니저에 스스로 등록되고, 진단을 내고, viz 플러그인이 따라온다
    en: 'Hardware drivers — one node each: it registers its sensors and controls, reports diagnostics and brings its viewer panels', ko: '하드웨어 드라이버 — 장치마다 노드 하나: 센서·제어를 스스로 등록하고, 진단을 내고, 뷰어 패널을 함께 줍니다',
    repos: [
      { id: 'opencr-srf', icon: 'fa-microchip', public: true,
        en: 'Driver for the ROBOTIS OpenCR 1.0 board, with its firmware — DYNAMIXEL wheels, a 4-joint arm with gripper, IMU, buzzer and arm torque you can switch off and on. E-STOP lets go of every motor, E-PAUSE holds the pose. The wheels stop by themselves when commands stop for half a second. A simulated twin for the simulator.',
        ko: 'ROBOTIS OpenCR 1.0 보드 드라이버와 펌웨어 — DYNAMIXEL 바퀴, 집게 달린 4관절 팔, IMU, 부저, 켜고 끌 수 있는 팔 토크. E-STOP은 모든 모터의 힘을 풀고, E-PAUSE는 자세를 쥔 채 멈춥니다. 바퀴는 명령이 0.5초 끊기면 스스로 섭니다. 시뮬레이터용 짝도 함께.' },
      { id: 'openarm-srf', icon: 'fa-hands', public: true, shot: '/assets/tools/openarm-srf.jpg',
        en: 'Driver for the two arms of OpenArm, grippers included, over CAN and without ROS. A trajectory out of limits or too fast is refused, with the reason. The arms get their torque when you activate the node. One joint can go limp while the others hold. One E-STOP lets go of both arms, E-PAUSE holds them. Panels for the web, Qt and terminal viewers and a twin for the simulator come with it.',
        ko: 'OpenArm 두 팔과 집게를 CAN으로 움직이는 드라이버. ROS는 필요 없습니다. 한계를 넘거나 너무 빠른 궤적은 까닭을 말하고 거절합니다. 노드를 activate 하면 두 팔에 힘이 들어갑니다. 관절 하나만 힘을 뺄 수도 있습니다. E-STOP 하나로 두 팔의 힘을 풀고, E-PAUSE로 그 자세에 세웁니다. 웹·Qt·터미널 뷰어 화면과 시뮬레이터용 짝도 함께.' },
      { id: 'lds03-srf', icon: 'fa-satellite-dish', public: true,
        en: 'Driver for the ROBOTIS LDS-03 2D lidar — 360 beams at 10 Hz, reconnects on unplug, and can be switched off and on while running; leaves out the points that hit the robot itself, also when its legs or arms move; a simulated twin for the simulator.',
        ko: 'ROBOTIS LDS-03 2D 라이다 드라이버 — 10 Hz 로 360 빔, 뽑았다 꽂아도 다시 연결, 도는 중에 켜고 끄기, 다리나 팔이 움직여도 로봇 제 몸에 맞은 점은 빼기, 시뮬레이터용 짝도 함께.' },
      { id: 'iphone-srf', icon: 'fa-mobile-screen', public: true,
        en: 'An iPhone as a sensor: plug it in by USB, start a sensor app, and its gyroscope and accelerometer arrive as <code>imu/data</code> (GPS, camera, depth and point cloud if you turn them on). Comes back by itself after an unplug; a Viewer tab with live graphs; a simulated iPhone for the simulator. Several iPhones at once over Wi-Fi, side by side in the tab. IMU and GPS tested on a real iPhone.',
        ko: 'iPhone 을 센서로: USB 로 꽂고 센서 앱을 켜면 자이로·가속도가 <code>imu/data</code> 로 옵니다(켜면 GPS·카메라·깊이·포인트 클라우드도). 뽑았다 꽂으면 스스로 돌아오고, 라이브 그래프가 있는 Viewer 탭, 시뮬레이터용 가짜 iPhone 도 있습니다. Wi-Fi 로는 여러 대를 한꺼번에 붙여 나란히 봅니다. IMU 와 GPS 는 실제 iPhone 에서 시험.' },
      { id: 'android-srf', icon: 'fa-mobile', public: true,
        en: 'An Android phone as a sensor: start the SensorServer app, connect by USB or Wi-Fi, and its gyroscope, accelerometer and orientation arrive as <code>imu/data</code>. A Viewer tab with live graphs and a simulated phone for the simulator.',
        ko: 'Android 휴대폰을 센서로: SensorServer 앱을 켜고 USB 나 Wi-Fi 로 연결하면 자이로·가속도·방향이 <code>imu/data</code> 로 옵니다. 라이브 그래프가 있는 Viewer 탭, 시뮬레이터용 가짜 휴대폰도 있습니다.' },
      { id: 'browser-srf', icon: 'fa-tower-broadcast', public: true, shot: '/assets/tools/web-input.jpg',
        en: 'A phone or a PC as a sensor, with no app to install: open the web viewer in its browser and press Start input. Motion, compass, touches, buttons, camera, microphone, GPS and battery arrive as topics, and the robot can play sound and vibrate the phone. Several phones at once, each under its own name. When the page is hidden or the line is cut, every button goes back to 0. The browser decides what it offers: an iPhone gives no battery and no vibration.',
        ko: '휴대폰이나 PC를 앱 없이 센서로: 브라우저로 웹 뷰어를 열고 입력하기를 누르면 됩니다. 움직임·나침반·터치·단추·카메라·마이크·GPS·배터리가 토픽으로 오고, 로봇은 휴대폰에서 소리를 내고 진동을 울립니다. 여러 대를 저마다 이름을 붙여 한꺼번에 씁니다. 화면이 가려지거나 연결이 끊기면 눌린 단추는 모두 0으로 돌아갑니다. 무엇이 되는지는 브라우저마다 다릅니다. iPhone에서는 배터리와 진동이 안 됩니다.' },
      { id: 'picam-srf', icon: 'fa-video', public: true,
        en: 'Driver for Raspberry Pi camera modules through libcamera — JPEG pictures stamped with the moment the sensor took them, small enough for Wi-Fi, and a Viewer tab with the live picture. Can be switched off and on while running. No ROS 2 and no OpenCV.',
        ko: 'libcamera 로 읽는 Raspberry Pi 카메라 모듈 드라이버 — 센서가 찍은 시각이 붙은, Wi-Fi 로 보낼 만큼 작은 JPEG 사진, 라이브 화면이 있는 Viewer 탭. 도는 중에 켜고 끌 수 있습니다. ROS 2 와 OpenCV 는 필요 없습니다.' },
      { id: 'realsense-srf', icon: 'fa-camera', public: true,
        en: 'Driver for Intel RealSense D400 depth cameras — color and depth image topics, optional depth processing (own body, floor fit, gaps), and a Camera tab in the web viewer with color, depth and point cloud views. Per-App camera sets in the viewer, camera_info and factory calibration, a node you can switch off and on while running, and a simulated twin (with D435-like noise) for the simulator. Tested on the D435.',
        ko: 'Intel RealSense D400 깊이 카메라 드라이버 — 컬러·깊이 이미지 토픽, 선택 깊이 처리(자기 몸·바닥 맞추기·빈 곳 메우기), 웹 뷰어의 Camera 탭(컬러·깊이·포인트 클라우드). 뷰어에서 App 마다 카메라 한 벌, camera_info 와 공장 보정값, 도는 중에 켜고 끄는 노드, D435 같은 잡음을 넣은 시뮬레이터용 짝도 함께. D435 에서 시험.' },
    ],
  },
  {
    en: 'Robot learning data', ko: '로봇 학습 데이터',
    repos: [
      { id: 'data-studio', icon: 'fa-database', public: true, shot: '/assets/tools/data-studio-boxes.jpg',
        en: 'Build and curate robot learning data — detection labels with model drafts (YOLO, Grounding DINO, SAM or your own detector over HTTP) reviewed by a person and exported as train/val/test; imitation-learning episodes and supervised datasets next. Works with any robot that writes its session folder format — no srf needed.',
        ko: '로봇 학습 데이터를 만들고 다듬습니다 — 모델(YOLO · Grounding DINO · SAM · HTTP 로 붙인 자체 검출기)이 그린 검출 상자 초안을 사람이 고쳐 train/val/test 로 내보내고, 다음은 모방 학습 에피소드와 지도 학습 데이터. 세션 폴더 형식만 따르면 어떤 로봇이든 — srf 없이도.' },
    ],
  },
  {
    en: 'Learn in simulation', ko: '시뮬레이션에서 학습',
    repos: [
      { id: 'srf-twin', icon: 'fa-clone', public: true,
        en: 'Copy the real robot and its world into the simulator, so what is learned there works on the robot: the simulator is tuned to match the robot (friction, motors, arm masses), and a simulated robot follows the real one live.',
        ko: '진짜 로봇과 그 세상을 시뮬레이터로 복사해, 거기서 배운 것이 진짜에서도 통하게 합니다: 시뮬레이터를 로봇에 맞추고(마찰·모터·팔 무게), 시뮬레이션 로봇이 진짜 로봇을 실시간으로 따라 합니다.' },
      { id: 'srf-gym', icon: 'fa-dumbbell', public: true,
        en: 'Tools for learning in the simulator, as a Python package. One robot world copied many times on the GPU (mujoco-warp), with a CPU twin to check it; a step made of named terms (action, termination, reward, reset, observation); PPO training with RSL-RL, checkpoints and resume; export to ONNX with a sample file that checks the exported policy against the trained one; a training board that shows every run on one page while it learns, and the same charts as one self-contained report. An object detector to train on your own pictures comes with it. It knows no task, reward or robot — those live in the project that uses it (driving for the recycling robot is the first; picking is next).',
        ko: '시뮬레이터에서 학습하는 도구, 파이썬 패키지. 로봇 월드 하나를 GPU(mujoco-warp)에서 여러 개로 복사해 돌리고(맞는지 보는 CPU 짝도 있음), 한 걸음은 이름 붙은 항(행동·종료·보상·리셋·관측)으로 만들고, RSL-RL 로 PPO 학습·체크포인트·이어 하기, ONNX 로 내보내며 내보낸 정책이 학습한 것과 같은 답을 내는지 견본 파일로 확인하고, 모든 기록을 배우는 동안 한 화면에 그리는 학습 보드와, 같은 그래프를 담은 HTML 보고서 한 장을 냅니다. 내 그림으로 배우는 물체 검출기도 들어 있습니다. 과제·보상·로봇은 모릅니다 — 그것은 쓰는 프로젝트에 있고, 재활용 로봇의 주행이 첫 번째이고, 집기가 다음입니다.' },
    ],
  },
  {
    en: 'Examples', ko: '예제',
    repos: [
      { id: 'srf-examples', icon: 'fa-robot', public: true,
        en: 'Example robot apps: a TurtleBot3 + OpenMANIPULATOR-X recycling-sorting robot, a base TurtleBot3 workspace, physical-ai-ws — a leader robot moved by hand and a follower (simulated), and a twin of a hidden "real" robot to calibrate against, rl_recycling — the recycling mission where the learned driving policy (ONNX) is switched on and off, and compared on the same seed, multi-control-ws — several robots (two real TurtleBots, or four simulated ones running a fleet mission in an arena) from one viewer, web or Qt, multi-snake-formation-driving — robots in one line that closes up when one leaves to charge, rgbd-slam — a hand-held RealSense walked through a large office, points-map-surface — 2D + 3D maps built with a TurtleBot, a camera-only TurtleBot, an arm robot and a drone — and a test workspace: simulator holds a coworking-office world and a mobile manipulator.',
        ko: '예제 로봇 앱: TurtleBot3 + OpenMANIPULATOR-X 재활용 분류 로봇, 기본 TurtleBot3 워크스페이스, 손으로 움직이는 리더 로봇과 따라 하는 팔로워(시뮬레이션), 물리값을 숨긴 "진짜" 로봇의 트윈에 맞추는 physical-ai-ws, 배운 주행 정책(ONNX)을 켜고 꺼 같은 씨앗으로 견주는 재활용 미션 rl_recycling, 로봇 여러 대(실제 TurtleBot 두 대, 또는 경기장에서 관제 미션을 도는 시뮬레이션 네 대)를 웹이나 Qt 뷰어 하나로 다루는 multi-control-ws, 한 줄로 달리다가 한 대가 충전하러 빠지면 뒤가 당겨 오는 multi-snake-formation-driving, 손에 든 RealSense 로 큰 사무실을 걷는 rgbd-slam, TurtleBot·카메라만 단 TurtleBot·팔 로봇·드론으로 2D + 3D 지도를 만드는 points-map-surface, 그리고 시험 워크스페이스 — 코워킹 사무실 월드와 모바일 매니퓰레이터가 있는 simulator.' },
    ],
  },
];

export const ALL_REPOS = REPO_GROUPS.flatMap(g => g.repos);
export const findRepo = (id?: string | null) => ALL_REPOS.find(r => r.id === id);
export const repoUrl = (id: string) => `${ORG_URL}/${id}`;
// README 안 상대 링크·이미지를 바꿀 기준 (utils/markdown)
export const repoBase = (id: string) => ({ blob: `${ORG_URL}/${id}/blob/main`, raw: `https://raw.githubusercontent.com/${ORG_URL.replace('https://github.com/', '')}/${id}/main` });

export type PageMeta = { path: string; title: string; description: string; image?: string };

export const HOME_META: PageMeta = {
  path: '/',
  title: 'dooboostore-robotics — Same robot code, on the robot and in the simulator',
  description: 'Open-source robotics by dooboostore. srf is a simple, fast C++20 robot framework: the same code runs on a real robot (Raspberry Pi) and in a simulator — no ROS required, with a ROS 2 bridge when you want one.',
};

export const ENGINE_META: PageMeta = {
  path: '/srf-engine',
  title: 'srf-engine — topics, services, actions, parameters and timers, interactively',
  description: 'How the srf-engine core works: nodes in one Context talking through topics, services and actions, tuned by parameters and woken by timers; the worker pool and strands; the same code across processes. Try each one in the browser.',
};

export const START_META: PageMeta = {
  path: '/start',
  image: '/assets/lib/start.jpg',
  title: 'Quick start — a robot moving in the simulator in four steps',
  description: 'Clone srf-examples, build the recycling robot and run it in the simulator with the web viewer; then start a robot project of your own with srf-engine.',
};

export const TOOLS_META: PageMeta = {
  path: '/tools',
  title: 'Tools — the srf command and the ROS 2 bridge',
  description: 'Reach into srf robots from outside: the srf command for topics, services, parameters, the apps on the network and MCAP recording (srf::bag), and ros2-bridge-srf to run srf next to ROS 2.',
};

export const SIMULATOR_META: PageMeta = {
  path: '/simulator',
  image: '/assets/lib/srf-simulator.jpg',
  title: 'srf-simulator — a MuJoCo world for the real robot stack: several robots, plugins, 147 objects, an editor',
  description: 'srf-simulator runs the same robot stack as the real robot in a MuJoCo world: several robots at once (one App each), hardware as plugins, robots by maker, 147 ready-made objects and an editor to build worlds by mouse — furniture, cans, cartons, bins, acrylic walls.',
};

export const VIZ_META: PageMeta = {
  path: '/viz',
  image: '/assets/lib/srf-viz.jpg',
  title: 'srf-viz — three viewers for one robot or many: browser, desktop and terminal',
  description: 'srf-viz attaches to a robot or the simulator over the network and draws only what the robot publishes: a web viewer with 2D and 3D maps, costmaps, goals and diagnostics, a Qt desktop viewer, and a terminal viewer. Every panel is a plugin of the library that owns the data.',
};

export const DATA_STUDIO_META: PageMeta = {
  path: '/data-studio',
  image: '/assets/lib/data-studio.jpg',
  title: 'data-studio — a model drafts the boxes, you review them, the robot learns from them',
  description: 'data-studio is a local web app for robot learning data. It cuts recordings into imitation-learning episodes and labels pictures: Grounding DINO, YOLO, an HTTP detector or SAM2 draft the boxes, a person corrects them, and reviewed images are exported as a train / val / test dataset split by step. Any robot, any camera.',
};

export const LEARN_META: PageMeta = {
  path: '/learn',
  image: '/assets/lib/learn-pictures.jpg',
  title: 'Learn — 17 days of robot practice in 66 minutes, on a laptop',
  description: 'srf-gym trains robot policies in the simulator: 1,024 robots practise at once on one laptop GPU, are scored on layouts they have never seen, and what they learned comes out as one ONNX file for the C++ robot.',
};

export const TWIN_META: PageMeta = {
  path: '/twin',
  image: '/assets/lib/twin-meter.jpg',
  title: 'Twin — a simulator that drives like your robot',
  description: 'Real-to-sim and sim-to-real for robots: srf-twin records two motions of a robot, finds its weights, friction and motor habits, and makes a simulated copy that moves like it. twin-meter turns a room the robot drove through into a simulator world. Measured so far with a second simulator in the role of the real robot.',
};

export const MOTION_META: PageMeta = {
  path: '/motion',
  image: '/assets/lib/openarm.jpg',
  title: 'Motion — say where, it finds the way',
  description: 'Arm planning with MoveIt names and Nav2-style driving in plain C++: the arm looks around, builds a 3D map and goes around what is in the way; the robot maps a room while it drives through it. Planners, controllers and trained policies can be swapped while it runs. And 48 simulated drones flown by one person, with a spare leader when one dies.',
};

export const DEMO_META: PageMeta = {
  path: '/demo',
  title: 'Demo — drive a robot in your browser',
  description: 'Drive a simulated robot in the browser: the simulator on the left, what the robot knows on the right. Watch the lidar build the map, send goals, let it explore by itself.',
};

export const EXAMPLES_META: PageMeta = {
  path: '/examples',
  image: '/assets/lib/chameleon.jpg',
  title: 'Examples — complete robot projects with all their code',
  description: 'Open source robot projects built with srf: a robot that walks on four arms, a recycling robot, 48 drones flown by one person, robots driving in one line, SLAM with a hand-held camera or an iPhone, robot arms and a digital twin. Each says where it has run: on a real robot or in the simulator.',
};

export const ECOSYSTEM_META: PageMeta = {
  path: '/ecosystem',
  title: 'Ecosystem — dooboostore-robotics',
  description: 'The srf ecosystem: core engine, TF, localization, SLAM, maps, scheduler, system agent, viewers, MuJoCo simulator, navigation, arm planning, 3D reconstruction from point clouds, ROS 2 bridge, hardware drivers (OpenCR, LDS-03, RealSense), robot learning data tools and example robot apps.',
};

// 패키지 상세 — SSG 때 <head>에 그대로 박힌다 (README 첫 줄 설명은 en)
export const repoMeta = (id: string): PageMeta => {
  const en = (findRepo(id)?.en ?? `Documentation for ${id}.`).replace(/<[^>]+>/g, '');
  return {
    path: `/package/${id}`,
    title: `${id} — dooboostore-robotics`,
    description: en.length <= 220 ? en : en.match(/^.{60,220}[.!?](?=\s)/)?.[0] ?? en.slice(0, 200).replace(/\s+\S*$/, '…'), // 검색 결과는 이보다 길면 자른다
    image: FILMS[id] && `/assets/lib/${id}.jpg`,
  };
};

export const ROUTES = [HOME_META.path, START_META.path, ENGINE_META.path, TOOLS_META.path, SIMULATOR_META.path, VIZ_META.path, MOTION_META.path, DATA_STUDIO_META.path, LEARN_META.path, TWIN_META.path, DEMO_META.path, EXAMPLES_META.path, ECOSYSTEM_META.path, ...ALL_REPOS.map(r => `/package/${r.id}`)];
