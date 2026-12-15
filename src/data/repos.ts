// 사이트 전체가 쓰는 저장소 정보의 단일 출처.
// 홈 카드, 생태계 페이지, 페이지 메타(title/description/og), SSG 경로 목록, sitemap 이 모두 여기서 나온다.

export const SITE_URL = 'https://dooboostore-robotics.github.io';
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
        en: 'The core library: nodes, topics, timers, services, actions, parameters, diagnostics (every node reports its own status; an aggregator groups them), the peer network and hardware control. C++20, standard library only.',
        ko: '핵심 라이브러리: 노드·토픽·타이머·서비스·액션·파라미터·진단(노드마다 자기 상태를 내고 aggregator 가 묶음)·피어 네트워크·하드웨어 제어. C++20, 표준 라이브러리만.' },
      { id: 'srf-tf', icon: 'fa-diagram-project', public: true,
        en: 'Coordinate transforms (TF): the frame tree buffer, listener and broadcasters, robot_state_publisher (URDF → TF), tf_echo, and the TF axes / robot model display for the web viewer.',
        ko: '좌표 변환(TF): 프레임 트리 버퍼·리스너·브로드캐스터, robot_state_publisher(URDF → TF), tf_echo, 웹 뷰어의 TF 축 · 로봇 모델 표시.' },
      { id: 'srf-system-agent', icon: 'fa-server', public: true,
        en: 'The node on the robot\'s OS: CPU, memory, temperature and GPU on diagnostics, commands and terminals for the web viewer.',
        ko: '로봇 OS 위의 노드: CPU·메모리·온도·GPU 를 diagnostics 로, 웹 뷰어용 명령 실행과 터미널.' },
      { id: 'srf-scheduler', icon: 'fa-calendar-days', public: true,
        en: 'Run robot tasks on a cron schedule ("sort the recycling every day at 9"). Jobs and run logs persist to files; a viewer panel to edit them.',
        ko: '로봇 작업을 cron 일정으로 실행합니다 ("매일 9시에 재활용 분류"). 작업과 실행 기록은 파일로 남고, 뷰어 패널에서 고칩니다.' },
    ],
  },
  {
    en: 'See & simulate', ko: '보기 · 시뮬레이션',
    repos: [
      { id: 'srf-viz', icon: 'fa-display', public: true,
        en: 'Viewers for srf robots — Qt (3D/2D), terminal (works over SSH) and web, with a diagnostics panel. The core draws the scene; each library brings its own panels and map layers as plugins (map, navigation, TF, odometry, laser scan …).',
        ko: 'srf 로봇 뷰어 — Qt(3D/2D), 터미널(SSH 로도), 웹, 진단 패널. 코어는 장면만 그리고, 라이브러리마다 자기 패널과 지도 레이어를 플러그인으로 붙입니다(지도·주행·TF·오도메트리·레이저 스캔 …).' },
      { id: 'srf-simulator', icon: 'fa-cube', public: true,
        en: 'A lightweight simulator (MuJoCo physics) that runs the same robot stack as the real robot. Same seed, same run.',
        ko: '실제 로봇과 같은 로봇 스택을 그대로 돌리는 가벼운 시뮬레이터(MuJoCo 물리). 같은 시드면 같은 결과.' },
    ],
  },
  {
    en: 'Navigate & manipulate', ko: '주행 · 팔',
    repos: [
      { id: 'srf-nav', icon: 'fa-route', public: true,
        en: 'Navigation on srf: costmaps, path planning and following, behaviors, map server and Nav2-style actions; viewer panels and map layers (costmaps, plan, goal and waypoint tools).',
        ko: 'srf 위의 주행: costmap, 경로 계획·추종, 행동, 지도 서버, Nav2 형식 액션, 뷰어 패널과 지도 레이어(costmap·경로·목표·웨이포인트 도구).' },
      { id: 'srf-localization', icon: 'fa-location-crosshairs', public: true,
        en: 'Where the robot is: wheel odometry and an odometry + IMU EKF, with the odometry / trail display for the web viewer.',
        ko: '로봇이 어디 있는지: 바퀴 오도메트리와 오도메트리 + IMU EKF, 웹 뷰어의 오도메트리 · 지나온 길 표시.' },
      { id: 'srf-cartographer', icon: 'fa-map-location-dot', public: true,
        en: '2D SLAM: scan matching against a probability grid, map → odom correction, mapping and localization modes.',
        ko: '2D SLAM: 확률 격자에 스캔 매칭, map → odom 보정, 지도 작성·위치 추정 모드.' },
      { id: 'srf-map', icon: 'fa-map', public: true,
        en: 'Map files (nav2 format) and named markers and keepout / speed zones on the map, with the map layer and markers panel for the web viewer.',
        ko: '지도 파일(nav2 형식)과 지도 위 이름 붙은 마커, 진입 금지·속도 제한 구역, 웹 뷰어의 지도 레이어와 마커 패널.' },
      { id: 'srf-manipulation', icon: 'fa-hand', public: true,
        en: 'Arm planning on srf: kinematics, IK, collision-aware motion planning and MoveIt-style move groups.',
        ko: 'srf 위의 팔 계획: 기구학, IK, 충돌을 피하는 동작 계획, MoveIt 형식 move group.' },
    ],
  },
  {
    en: 'Perception', ko: '인식',
    repos: [
      { id: 'srf-point-cloud-reconstruction', icon: 'fa-cubes-stacked', public: true, shot: '/assets/tools/point-cloud-reconstruction-tsdf.jpg',
        en: '3D reconstruction from point clouds, in the spirit of nvblox: a TSDF map built from the camera\'s point cloud on the GPU through OpenCL (cuda → gpu → mps, else the cpu), the objects on the floor published as 3D markers, and the robot\'s own body (arm and gripper included) filtered out with its URDF. A library only: point cloud and TF in, topics out — it draws nothing.',
        ko: '포인트 클라우드로 하는 3D 재구성, nvblox 처럼: 카메라 포인트 클라우드로 TSDF 지도를 OpenCL 로 GPU 에서 만들고(cuda → gpu → mps, 안 되면 cpu), 바닥 위 물체를 3D 마커로 내며, 로봇 자기 몸(팔·집게까지)은 URDF 로 걸러 냅니다. 라이브러리만: 포인트 클라우드와 TF 를 받아 토픽을 냅니다 — 그리는 것은 없습니다.' },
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
        en: 'Driver for the ROBOTIS OpenCR 1.0 board, with its firmware — DYNAMIXEL wheels, a 4-joint arm with gripper, IMU and buzzer.',
        ko: 'ROBOTIS OpenCR 1.0 보드 드라이버와 펌웨어 — DYNAMIXEL 바퀴, 집게 달린 4관절 팔, IMU, 부저.' },
      { id: 'lds03-srf', icon: 'fa-satellite-dish', public: true,
        en: 'Driver for the ROBOTIS LDS-03 2D lidar — 360 beams at 10 Hz, reconnects on unplug.',
        ko: 'ROBOTIS LDS-03 2D 라이다 드라이버 — 10 Hz 로 360 빔, 뽑았다 꽂아도 다시 연결.' },
      { id: 'realsense-srf', icon: 'fa-camera', public: true,
        en: 'Driver for Intel RealSense D400 depth cameras — color and depth image topics. Tested on the D435.',
        ko: 'Intel RealSense D400 깊이 카메라 드라이버 — 컬러·깊이 이미지 토픽. D435 에서 시험.' },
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
    en: 'Examples', ko: '예제',
    repos: [
      { id: 'srf-examples', icon: 'fa-robot', public: true,
        en: 'Example robot apps: a TurtleBot3 + OpenMANIPULATOR-X recycling-sorting robot, and a base TurtleBot3 workspace.',
        ko: '예제 로봇 앱: TurtleBot3 + OpenMANIPULATOR-X 재활용 분류 로봇, 기본 TurtleBot3 워크스페이스.' },
    ],
  },
];

export const ALL_REPOS = REPO_GROUPS.flatMap(g => g.repos);
export const findRepo = (id?: string | null) => ALL_REPOS.find(r => r.id === id);
export const repoUrl = (id: string) => `${ORG_URL}/${id}`;
// README 안 상대 링크·이미지를 바꿀 기준 (utils/markdown)
export const repoBase = (id: string) => ({ blob: `${ORG_URL}/${id}/blob/main`, raw: `https://raw.githubusercontent.com/${ORG_URL.replace('https://github.com/', '')}/${id}/main` });

export type PageMeta = { path: string; title: string; description: string };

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
  title: 'Quick start — a robot moving in the simulator in four steps',
  description: 'Clone srf-examples, build the recycling robot and run it in the simulator with the web viewer; then start a robot project of your own with srf-engine.',
};

export const TOOLS_META: PageMeta = {
  path: '/tools',
  title: 'Tools — simulator, viewers (web · Qt · terminal) and the srf command',
  description: 'Run, watch and record srf robots: a simulator that runs the same robot code, web / Qt / terminal viewers, and the srf command for topics, services, discovery and MCAP recording (srf::bag).',
};

export const ECOSYSTEM_META: PageMeta = {
  path: '/ecosystem',
  title: 'Ecosystem — dooboostore-robotics',
  description: 'The srf ecosystem: core engine, TF, localization, SLAM, maps, scheduler, system agent, viewers, MuJoCo simulator, navigation, arm planning, 3D reconstruction from point clouds, ROS 2 bridge, hardware drivers (OpenCR, LDS-03, RealSense), robot learning data tools and example robot apps.',
};

// 패키지 상세 — SSG 때 <head>에 그대로 박힌다 (README 첫 줄 설명은 en)
export const repoMeta = (id: string): PageMeta => {
  const r = findRepo(id);
  return {
    path: `/package/${id}`,
    title: `${id} — dooboostore-robotics`,
    description: (r?.en ?? `Documentation for ${id}.`).replace(/<[^>]+>/g, ''),
  };
};

export const ROUTES = [HOME_META.path, START_META.path, ENGINE_META.path, TOOLS_META.path, ECOSYSTEM_META.path, ...ALL_REPOS.map(r => `/package/${r.id}`)];
