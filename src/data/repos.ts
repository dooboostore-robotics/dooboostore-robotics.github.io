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
};

export type RepoGroup = { en: string; ko: string; repos: Repo[] };

export const REPO_GROUPS: RepoGroup[] = [
  {
    en: 'Framework', ko: '프레임워크',
    repos: [
      { id: 'srf', icon: 'fa-terminal', public: true,
        en: 'The <code>srf</code> command and the docs — the place to start.',
        ko: '<code>srf</code> 명령과 문서 — 여기서 시작합니다.' },
      { id: 'srf-engine', icon: 'fa-gears', public: false,
        en: 'The core library: nodes, topics, timers, services, actions, parameters and TF. C++20, standard library only.',
        ko: '핵심 라이브러리: 노드·토픽·타이머·서비스·액션·파라미터·TF. C++20, 표준 라이브러리만.' },
    ],
  },
  {
    en: 'See & simulate', ko: '보기 · 시뮬레이션',
    repos: [
      { id: 'srf-viz', icon: 'fa-display', public: false,
        en: 'Viewers for srf robots — Qt (3D/2D), terminal (works over SSH) and web.',
        ko: 'srf 로봇 뷰어 — Qt(3D/2D), 터미널(SSH 로도), 웹.' },
      { id: 'srf-simulator', icon: 'fa-cube', public: false,
        en: 'A lightweight simulator (MuJoCo physics) that runs the same robot stack as the real robot. Same seed, same run.',
        ko: '실제 로봇과 같은 로봇 스택을 그대로 돌리는 가벼운 시뮬레이터(MuJoCo 물리). 같은 시드면 같은 결과.' },
    ],
  },
  {
    en: 'Bridge', ko: '브리지',
    repos: [
      { id: 'ros2-bridge-srf', icon: 'fa-right-left', public: false,
        en: 'Exchange topics, services and actions with ROS 2 nodes — when you want ROS, not because you have to.',
        ko: 'ROS 2 노드와 토픽·서비스·액션을 주고받습니다 — ROS 가 필요할 때만, 꼭 써야 해서가 아니라.' },
    ],
  },
  {
    en: 'Hardware drivers', ko: '하드웨어 드라이버',
    repos: [
      { id: 'opencr-srf', icon: 'fa-microchip', public: false,
        en: 'Driver for the ROBOTIS OpenCR 1.0 board, with its firmware — DYNAMIXEL wheels, a 4-joint arm with gripper, IMU and buzzer.',
        ko: 'ROBOTIS OpenCR 1.0 보드 드라이버와 펌웨어 — DYNAMIXEL 바퀴, 집게 달린 4관절 팔, IMU, 부저.' },
      { id: 'lds03-srf', icon: 'fa-satellite-dish', public: false,
        en: 'Driver for the ROBOTIS LDS-03 2D lidar — 360 beams at 10 Hz, reconnects on unplug.',
        ko: 'ROBOTIS LDS-03 2D 라이다 드라이버 — 10 Hz 로 360 빔, 뽑았다 꽂아도 다시 연결.' },
      { id: 'realsense-srf', icon: 'fa-camera', public: false,
        en: 'Driver for Intel RealSense D400 depth cameras — color and depth image topics. Tested on the D435.',
        ko: 'Intel RealSense D400 깊이 카메라 드라이버 — 컬러·깊이 이미지 토픽. D435 에서 시험.' },
    ],
  },
  {
    en: 'Examples', ko: '예제',
    repos: [
      { id: 'srf-examples', icon: 'fa-robot', public: false,
        en: 'Example robot apps: a TurtleBot3 + OpenMANIPULATOR-X recycling-sorting robot, and a base TurtleBot3 workspace.',
        ko: '예제 로봇 앱: TurtleBot3 + OpenMANIPULATOR-X 재활용 분류 로봇, 기본 TurtleBot3 워크스페이스.' },
    ],
  },
];

export const ALL_REPOS = REPO_GROUPS.flatMap(g => g.repos);
export const repoUrl = (id: string) => `${ORG_URL}/${id}`;

export type PageMeta = { path: string; title: string; description: string };

export const HOME_META: PageMeta = {
  path: '/',
  title: 'dooboostore-robotics — Same robot code, on the robot and in the simulator',
  description: 'Open-source robotics by dooboostore. srf is a simple, fast C++20 robot framework: the same code runs on a real robot (Raspberry Pi) and in a simulator — no ROS required, with a ROS 2 bridge when you want one.',
};

export const ECOSYSTEM_META: PageMeta = {
  path: '/ecosystem',
  title: 'Ecosystem — dooboostore-robotics',
  description: 'The srf ecosystem: core engine, viewers, MuJoCo simulator, ROS 2 bridge, hardware drivers (OpenCR, LDS-03, RealSense) and example robot apps.',
};

export const ROUTES = [HOME_META.path, ECOSYSTEM_META.path];
