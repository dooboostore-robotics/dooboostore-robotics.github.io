import { t } from '@/utils/lang';
import { withCopy } from '@/utils/copy';
import { hl } from '@/utils/highlight';

// 3D 지도 · 카메라 SLAM · 3D 내비게이션 · 여러 대 조종: 데모 페이지 아래에 붙는 소개 (예전에는 /tools 에 있었다).
// 그림과 터미널 출력은 recycling-ws · multi-control-ws 시뮬레이터에 붙어서 실제로 받은 것 (assets/tools/).
// 이 파일은 템플릿 리터럴 없이 문자열 연결로 쓴다.

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const li = (en: string, ko: string) => '<li>' + t(en, ko) + '</li>';
const cmd = (s: string) => withCopy('<pre class="cmd"><code>' + hl(s) + '</code></pre>', 'terminal');

type Shot = { id: string; label: [string, string]; img?: string | [string, string]; html?: string; alt: string };

const NAV3D: Shot[] = [
  { id: 'm3-fly', label: ['Drone flying: world + viewer', '드론 비행: 실제 + 뷰어'], img: '/assets/tools/nav3d-fly-roof.jpg', alt: 'left: the simulator, a drone flying over a house roof; right: the web viewer 3D tab with the map the drone built and its path at 2.1 m' },
  { id: 'm3-fly2', label: ['Drone over the street', '거리 위의 드론'], img: '/assets/tools/nav3d-fly-street.jpg', alt: 'left: the simulator, the drone over the street next to the house; right: the web viewer 3D tab following it, path in red' },
  { id: 'm3-nav', label: ['Drone: 3D costmap + path', '드론: 3D costmap + 경로'], img: '/assets/tools/nav3d-costmap.jpg', alt: 'web viewer 3D tab: the drone and its planned path over the voxel costmap; obstacles are an opaque magenta shell, inflation a haze that fades with cost' },
  { id: 'm3-plan', label: ['Drone: path around a house', '드론: 집을 돌아가는 경로'], img: '/assets/tools/nav3d-plan.jpg', alt: 'web viewer 2D tab: the drone\'s global costmap with inflation and the planned path around a house to the clicked goal' },
];
const PCSLAM: Shot[] = [
  { id: 'pc-room', label: ['Real room / 3D map', '실제 방 / 3D 지도'], img: '/assets/tools/slam-camera-room.jpg', alt: 'top: the simulator room with a striped mat, a target, a divider wall and a checkered floor; bottom: the colored 3D map of the same room that a TurtleBot without a lidar built from its depth camera alone' },
  { id: 'pc-drive', label: ['Driving on it', '그 지도로 주행'], img: '/assets/tools/slam-camera-drive.jpg', alt: 'web viewer 2D tab: the 2D map built from the depth camera alone, with the planned path the robot follows to the goal' },
];
const MULTI: Shot[] = [
  { id: 'mc-fleet', label: ['Fleet · mission', '관제 · 미션'], img: '/assets/tools/multi-fleet.jpg', alt: 'the web viewer with four simulated TurtleBots running a mission in an arena: the 2D map with goals G1 to G4 and each robot\'s path, the robot table at the bottom left, and the Fleet panel on the right with each robot\'s next stop and each order\'s planned and expected times' },
  { id: 'mc-fleet-qt', label: ['Fleet in Qt', 'Qt 관제'], img: '/assets/tools/multi-fleet-qt.jpg', alt: 'the Qt viewer during the same kind of mission: four robots on the 2D map with their paths, and the Fleet panel on the right with buttons to plan, start, go home and stop, each robot\'s next stop and each order\'s planned and real times' },
  { id: 'mc-targets', label: ['Pick targets', '대상 선택'], img: '/assets/tools/web-targets.jpg', alt: 'the header target picker open over the 2D map: four TurtleBots ticked as targets, one starred as the reference, the viewer itself left unticked, and buttons to select or clear all' },
  { id: 'mc-2d', label: ['Teleop all targets', '대상 모두 주행'], img: '/assets/tools/multi-map2d.jpg', alt: 'the 2D map tab with four TurtleBots on the arena map and the Teleop panel on the right, which drives every target and has a button that stops all connected robots' },
  { id: 'mc-3d', label: ['3D map', '3D 맵'], img: '/assets/tools/multi-map3d.jpg', alt: 'the 3D map tab: the arena as a colored point cloud with the TurtleBots and their names, and the Fleet panel on the right' },
  { id: 'mc-copy', label: ['Copy a map between robots', '로봇 사이 지도 복사'], img: '/assets/tools/multi-copy.jpg', alt: 'the dialog that copies a map from one robot to another: source robot, the map with its origin and id, the name to save it under, and the buttons Copy and use, Copy only and Cancel' },
  { id: 'mc-appstab', label: ['Apps tab', 'Apps 탭'], img: '/assets/tools/web-apps.jpg', alt: 'the Apps tab: a card for each of the four robots and the viewer, with per-link round-trip time, rates, queue and drops, a target checkbox and a reference button' },
  { id: 'mc-apps', label: ['Two real robots', '실제 로봇 두 대'], img: '/assets/tools/multi-apps.jpg', alt: 'the Apps tab with the viewer and two real TurtleBots, each with its latency and traffic' },
];
const MAP3D: Shot[] = [
  { id: 'm3-tb', label: ['TurtleBot 3D', 'TurtleBot 3D'], img: '/assets/tools/map3d-turtlebot.jpg', alt: 'web viewer 3D tab: the colored 3D map (map_surface) a TurtleBot built from its lidar and depth camera, walls, a target mat and the robot' },
  { id: 'm3-tb2', label: ['Same run, 2D', '같은 주행, 2D'], img: '/assets/tools/map3d-turtlebot-2d.jpg', alt: 'web viewer 2D tab: the 2D map from the same run' },
  { id: 'm3-drone', label: ['Drone 3D', '드론 3D'], img: '/assets/tools/map3d-drone.jpg', alt: 'web viewer 3D tab: a house and the street built from a drone with a 3D lidar and a camera, flying at 2.4 m' },
  { id: 'm3-simdrone', label: ['Drone in the simulator', '시뮬레이터의 드론'], img: '/assets/tools/sim-drone.jpg', alt: 'simulator truth view: the drone over a small town, its camera color and depth images and the drone teleop buttons' },
  { id: 'm3-simarm', label: ['Arm robot', '팔 로봇'], img: '/assets/tools/sim-arm.jpg', alt: 'simulator truth view: the TurtleBot3 with an arm in a room, and the color and depth images of its wrist camera' },
];
export const showcaseHtml = (): string => {
  return [
        (() => {
          const gallery = (group: string, list: Shot[]) => '<div class="chips">' + list.map((s, k) => '<button class="chip' + (k === 0 ? ' on' : '') + '" data-group="' + group + '" data-pick="' + s.id + '">' + t(s.label[0], s.label[1]) + '</button>').join('') + '</div>' +
            list.map((s, k) => '<div class="shot' + (k === 0 ? ' on' : '') + '" data-group="' + group + '" data-show="' + s.id + '">' + (Array.isArray(s.img) ? '<img lang="en" src="' + s.img[0] + '" alt="' + esc(s.alt) + '" loading="lazy"><img lang="ko" src="' + s.img[1] + '" alt="' + esc(s.alt) + '" loading="lazy">' : '<img src="' + s.img + '" alt="' + esc(s.alt) + '" loading="lazy">') + '</div>').join('');
          return '<section id="maps3d"><div class="kicker">srf-cartographer · srf-map</div>' +
            '<h2>' + t('Maps in 3D, from a lidar, a camera or both.', '라이다로, 카메라로, 또는 둘로 만드는 3D 지도.') + '</h2>' +
            '<div class="vgrid"><div class="frame">' + gallery('map3d', MAP3D) + '</div><div><ul>' +
            li('<b>SLAM takes what the robot has.</b> srf-cartographer matches the lidar scan, the depth camera\'s <code>points</code>, or both. A robot without a lidar maps with its camera alone.', '<b>SLAM 은 로봇에 있는 것으로.</b> srf-cartographer 가 라이다 스캔, 깊이 카메라의 <code>points</code>, 또는 둘 다를 지도에 맞춥니다. 라이다가 없는 로봇은 카메라만으로 지도를 만듭니다.') +
            li('<b>The 3D map comes with the 2D one.</b> The same srf-cartographer that does SLAM stacks the points it receives into <code>map_surface</code>, with the robot\'s own body removed. Saving a map writes <code>surface.ply</code> next to <code>map.yaml</code>; loading brings both back.', '<b>3D 지도는 2D 지도와 함께.</b> SLAM 을 하는 srf-cartographer 가 받은 점을 직접 쌓아 <code>map_surface</code> 를 만듭니다. 로봇 자기 몸은 빼고요. 지도를 저장하면 <code>map.yaml</code> 옆에 <code>surface.ply</code> 가 생기고, 불러오면 둘 다 돌아옵니다.') +
            li('<b>Ground robots and drones.</b> The same nodes map a room from a TurtleBot and a town from a drone.', '<b>바닥 로봇도, 드론도.</b> 같은 노드가 TurtleBot 으로 방을, 드론으로 마을을 지도로 만듭니다.') +
            li('<b>Checked against the truth.</b> <code>sim.sh</code> drives each robot, saves and reloads the map and navigates on it. In the TurtleBot run here the map said 0.314 m and 72.5°; the simulator said 0.323 m and 72.1°.', '<b>정답과 맞춰 봅니다.</b> <code>sim.sh</code> 가 로봇마다 몰고, 지도를 저장했다 다시 불러오고, 그 위에서 주행합니다. 여기 TurtleBot 주행에서 지도는 0.314 m · 72.5°, 시뮬레이터 정답은 0.323 m · 72.1° 였습니다.') +
            '</ul>' + cmd('cd srf-examples/examples/points-map-surface\n./run-simulator-vizweb.sh              # TurtleBot\n./run-simulator-vizweb.sh --robot drone-lidar\nSIM_ROBOT=drone ./sim.sh               # auto check') +
            '<div class="links"><a href="/package/srf-cartographer" data-path="/package/srf-cartographer"><i class="fa-solid fa-book-open"></i>srf-cartographer</a><a href="/package/srf-map" data-path="/package/srf-map"><i class="fa-solid fa-book-open"></i>srf-map</a></div></div></div></section>' +

            '<section id="pcslam"><div class="kicker">srf-cartographer · scan · points</div>' +
            '<h2>' + t('No lidar: one depth camera is enough.', '라이다 없이: 깊이 카메라 하나면 됩니다.') + '</h2>' +
            '<p class="sub">' + t('SLAM matches a 2D lidar <code>scan</code>, a <code>point cloud</code> from a depth camera or a 3D lidar, or both. The pictures are a TurtleBot with its lidar taken off: one RealSense built the maps and drove.', 'SLAM 은 2D 라이다의 <code>scan</code>, 깊이 카메라나 3D 라이다의 <code>point cloud</code>, 또는 둘 다에 맞춥니다. 그림은 라이다를 뗀 TurtleBot 입니다: RealSense 하나로 지도를 만들고 그 위를 달립니다.') + '</p>' +
            '<div class="vgrid"><div class="frame">' + gallery('pcslam', PCSLAM) + '</div><div><ul>' +
            li('<b>About the same as a lidar.</b> In a separate test the recycling robot mapped its room from each sensor, reloaded the map and reached 4 of 4 goals both ways. The point cloud kept the pose within 4.2 cm on average and ended 1.3 cm off; the lidar 3.4 cm and 0.9 cm.', '<b>라이다와 거의 같습니다.</b> 따로 한 시험에서 재활용 로봇이 센서마다 방을 지도로 만들고, 다시 불러와 둘 다 목표 4/4 도착. point cloud 는 자세 오차 평균 4.2 cm · 끝 1.3 cm, 라이다는 3.4 cm · 0.9 cm.') +
            li('<b>3D from the same sensor.</b> srf-cartographer stacks the point cloud that localizes the robot into the 3D map too, with no extra node. A 2D lidar sees one line at its own height.', '<b>3D 는 같은 센서로.</b> srf-cartographer 가 위치를 잡는 그 point cloud 를 3D 지도로도 쌓습니다. 노드가 더 필요 없습니다. 2D 라이다는 자기 높이의 한 줄만 봅니다.') +
            li('<b>Measured against the truth.</b> <code>slam_trial</code> drives the simulator, records the pose next to the true one and lays the map over the real room.', '<b>정답과 맞춰 잽니다.</b> <code>slam_trial</code> 이 시뮬레이터를 몰며 자세를 진실값 옆에 적고, 지도를 실제 방에 겹쳐 봅니다.') +
            '</ul>' + cmd('cd srf-examples/examples/points-map-surface\n./run-simulator-vizweb.sh --robot turtlebot-camera') +
            '<div class="links"><a href="/package/srf-cartographer" data-path="/package/srf-cartographer"><i class="fa-solid fa-book-open"></i>srf-cartographer</a><a href="/package/srf-examples" data-path="/package/srf-examples"><i class="fa-solid fa-robot"></i>srf-examples</a></div></div></div></section>' +

            '<section id="nav3d"><div class="kicker">srf-nav · srf-localization</div>' +
            '<h2>' + t('Navigation in 3D: plan and fly at height.', '3D 내비게이션: 높이까지 계획하고 날아갑니다.') + '</h2>' +
            '<p class="sub">' + t('Localization, costmaps and paths work in 3D space, so the stack that drives a TurtleBot on the floor flies a drone over a house. In the flight pictures the left half is the simulator and the right half is the web viewer at the same moment.', '위치 추정, costmap, 경로가 3D 공간에서 돕니다. 그래서 바닥의 TurtleBot 을 모는 스택이 집 위로 드론을 날립니다. 비행 사진의 왼쪽은 시뮬레이터, 오른쪽은 같은 순간의 웹 뷰어입니다.') + '</p>' +
            '<div class="vgrid"><div class="frame">' + gallery('nav3d', NAV3D) + '</div><div><ul>' +
            li('<b>A costmap with height.</b> For a drone the costmap gets a voxel layer: obstacles from the 3D map in 20 cm layers up to 10 m, inflated like nav2. The viewer draws obstacles as a solid shell and the inflation as a haze that fades as the cost drops.', '<b>높이가 있는 costmap.</b> 드론의 costmap 에는 복셀 층이 붙습니다: 3D 지도의 장애물을 20 cm 층으로 10 m 까지 쌓고, nav2 처럼 부풀립니다. 뷰어는 장애물을 속이 찬 껍질로, inflation 을 비용이 낮을수록 옅어지는 안개로 그립니다.') +
            li('<b>Goals with a height.</b> The planner keeps the current altitude for a 2D goal, or climbs and descends to a 3D goal.', '<b>높이 있는 목표.</b> 플래너는 2D 목표면 지금 고도를 지키고, 3D 목표면 오르내려 갑니다.') +
            li('<b>Localization in 3D.</b> The cartographer fixes x, y and heading against the map; the EKF adds height and vertical speed. In the drone run here it held its altitude within 8 cm while flying, and reached a goal 0.5 m lower within 6 cm.', '<b>3D 위치 추정.</b> cartographer 가 지도에 맞춰 x · y · 방향을 바로잡고, EKF 가 높이와 위아래 속도를 더합니다. 여기 드론 주행에서 나는 동안 고도를 8 cm 안으로 지켰고, 0.5 m 낮은 목표에 6 cm 안으로 도착했습니다.') +
            li('<b>The viewer speaks 3D.</b> Voxel costmaps and paths drawn at their height, a 3D goal tool (drag a goal, Shift-drag its height), drone teleop and the robot\'s x y z.', '<b>뷰어도 3D 로.</b> 복셀 costmap 과 경로를 그 높이에 그리고, 3D 목표 도구(목표를 끌어 놓고 Shift+끌기로 높이), 드론 teleop, 로봇 x y z 표시가 있습니다.') +
            '</ul>' + cmd('cd srf-examples/examples/points-map-surface\n./run-simulator-vizweb.sh --robot drone-lidar\n# viewer: Navigation tab → 이동, click a goal') +
            '<div class="links"><a href="/package/srf-nav" data-path="/package/srf-nav"><i class="fa-solid fa-book-open"></i>srf-nav</a><a href="/package/srf-localization" data-path="/package/srf-localization"><i class="fa-solid fa-book-open"></i>srf-localization</a><a href="/package/srf-viz" data-path="/package/srf-viz"><i class="fa-solid fa-display"></i>srf-viz</a></div></div></div></section>';
        })(),

        '<section id="multi"><div class="kicker">multi-control-ws · srf-engine · srf-viz</div>',
        '<h2>' + t('One PC, several robots — real or simulated.', 'PC 하나로, 실제든 시뮬레이션이든 로봇 여러 대를.') + '</h2>',
        '<p class="sub">' + t('Every robot connects to one web viewer. The 2D and 3D map tabs draw several robots at once, with a table to switch each robot\'s overlays on and off. Pick targets and a ★ reference in the header: teleop, stop, SLAM and map load go to every target, goals and the initial pose to the reference. The viewer drove two real TurtleBots at the same time.', '로봇 여러 대가 웹 뷰어 하나에 붙습니다. 2D · 3D 맵 탭이 여러 로봇을 한꺼번에 그리고, 로봇별 표에서 로봇마다 겹쳐 그릴 것을 켜고 끕니다. 헤더에서 대상과 ★ 기준을 고르면 주행·정지·SLAM·지도 불러오기는 모든 대상에게, 목표와 2D Pose 는 기준 로봇에게 갑니다. 이 뷰어로 실제 TurtleBot 두 대를 동시에 조종했습니다.') + '</p>',
        '<div class="vgrid"><div class="frame"><div class="chips">' + MULTI.map((s, k) => '<button class="chip' + (k === 0 ? ' on' : '') + '" data-group="multi" data-pick="' + s.id + '">' + t(s.label[0], s.label[1]) + '</button>').join('') + '</div>' + MULTI.map((s, k) => '<div class="shot' + (k === 0 ? ' on' : '') + '" data-group="multi" data-show="' + s.id + '"><img src="' + s.img + '" alt="' + esc(s.alt) + '" loading="lazy"></div>').join('') + '</div><div><ul>',
        li('<b>Robots wait, the viewer finds them.</b> Each robot listens on one port and announces itself over UDP; the viewer discovers it and connects, or the robot connects out to the PC (<code>SRF_VIZ_SERVER</code>) and reconnects every second after a reboot.', '<b>로봇은 기다리고, 뷰어가 찾아 붙습니다.</b> 로봇은 포트 하나를 열고 UDP 로 자기를 알립니다. 뷰어가 찾아 붙거나, 로봇이 PC 로 먼저 붙고(<code>SRF_VIZ_SERVER</code>) 껐다 켜도 1초마다 다시 붙습니다.'),
        li('<b>Several robots on one map.</b> The 2D and 3D map tabs have a robot table: one row per robot, with an all-on check and checks for TF, scan, points, model, plan, local plan and trail, so you layer what you want to see. The checks are remembered after a reload. The floor map picker draws all ticked robots on one map. Robots that share a map are grouped, and a robot on another map is flagged. Diagnostics and the device panels follow the ★ reference, and the Teleop panel sits on the right so you drive while you watch.', '<b>로봇 여러 대를 한 지도에.</b> 2D · 3D 맵 탭의 로봇 표는 로봇마다 한 줄로, 전체 켜기 체크와 TF · Scan · Points · 모델 · Plan · Local · Trail 체크가 있어서 보고 싶은 것만 겹쳐 그립니다. 체크 상태는 새로고침해도 유지됩니다. 바닥 지도 선택은 체크한 로봇들을 지도 하나 위에 그립니다. 같은 지도를 쓰는 로봇은 한 그룹으로 묶이고, 다른 지도를 쓰는 로봇은 따로 표시됩니다. 진단과 장치 패널은 ★ 기준 로봇을 따라가고, Teleop 패널은 오른쪽에 있어서 화면을 보면서 조종합니다.'),
        li('<b>Copy a map to another robot.</b> A saved map carries an origin and an id. One robot copies a map from another (copy only, or copy and load), the copy keeps the origin, and saving an edited map gives it a new id. Two robots on the same map localize in the same frame, so they line up on the floor map.', '<b>다른 로봇에게 지도 복사.</b> 저장한 지도에는 origin 과 id 가 붙습니다. 한 로봇이 다른 로봇의 지도를 복사해 오고(복사만, 또는 복사하고 불러오기), 복사본은 origin 을 그대로 가지며, 지도를 고쳐 저장하면 id 가 새로 바뀝니다. 같은 지도를 쓰는 두 로봇은 같은 좌표에서 위치를 잡아서 바닥 지도 위에 정확히 겹칩니다.'),
        li('<b>A fleet, not just a pad.</b> The viewer\'s central node hands a shared map to each robot as it connects (its start point comes with it, so no SLAM is needed), then runs a mission: a lane graph with shared stretches that only one robot may use at a time, goals G1–G4, and a dispatcher that gives each order to a robot. Policy <code>keep</code> leaves the first assignment; <code>reassign</code> gives a late order to whoever finishes it soonest, with a handover time. The Fleet panel shows the plan before you start, then each order\'s expected and actual arrival, and every run is saved with its plan and result. The panel is in the web and Qt viewers: start a mission in one, watch or stop it in the other.', '<b>패드만이 아니라 관제까지.</b> 뷰어의 중앙 노드가 로봇이 붙을 때 공유 지도를 넣어 주고(출발 자리도 함께라 SLAM 이 필요 없습니다), 미션을 돌립니다: 한 번에 한 대만 쓰는 공용 구간이 있는 차선 그래프, 목적지 G1~G4, 로봇에게 주문을 나눠 주는 배차. 정책 <code>keep</code> 은 처음 배정 그대로, <code>reassign</code> 은 늦게 들어온 주문을 가장 빨리 끝낼 로봇에게(인계 시간을 더해서) 줍니다. Fleet 패널은 시작 전에 계획을 보여 주고, 시작하면 주문마다 도착 예상과 실제를 보여 주며, 한 번 돌 때마다 계획과 결과를 저장합니다. 패널은 웹과 Qt 뷰어에 있어서, 한쪽에서 시작한 미션을 다른 쪽에서 보고 멈출 수 있습니다.'),
        li('<b>One map, everyone lines up.</b> Load the same map on every robot and they share one frame, right on top of each other in the viewer.', '<b>지도 하나면 모두 맞습니다.</b> 로봇마다 같은 지도를 불러오면 좌표가 하나가 되어, 뷰어에서 그대로 겹칩니다.'),
        li('<b>The robot\'s name is its app name.</b> The hostname by default, so topics keep their plain names and the viewer tells robots apart by app. A <code>cmd_vel_teleop</code> from the pad does not reach a robot you did not pick.', '<b>로봇 이름이 곧 앱 이름.</b> 기본은 호스트명이라 토픽 이름은 그대로고, 뷰어가 앱으로 로봇을 가립니다. 패드의 <code>cmd_vel_teleop</code> 은 고르지 않은 로봇에게 가지 않습니다.'),
        li('<b>A command to one app.</b> <code>publish(topic, value, qos, to)</code> delivers to the app picked by name or id. The frame carries the target id, the receiver drops it unless it is its own, and it is never relayed on.', '<b>앱 하나에게만 보내기.</b> <code>publish(topic, value, qos, to)</code> 는 이름이나 id 로 고른 앱에게만 전달합니다. 프레임에 받을 id 가 실려, 자기 것이 아니면 버리고 다시 넘기지도 않습니다.'),
        li('<b>The hub does not relay.</b> With <code>relay = false</code> the viewer passes topics neither between robots nor their subscriptions, so one robot\'s command never feeds another.', '<b>허브는 중계하지 않습니다.</b> <code>relay = false</code> 면 뷰어가 로봇 사이로 토픽도 구독도 넘기지 않아서, 한 로봇의 명령이 다른 로봇으로 새지 않습니다.'),
        li('<b>Same topic, two robots.</b> The gateway keys frames by app, so two robots\' <code>diagnostics</code> or <code>tf</code> never overwrite each other; Diagnostics groups them by robot, and one stop button halts every connected robot.', '<b>같은 토픽, 로봇 둘.</b> 게이트웨이가 프레임을 앱별로 구분해서 두 로봇의 <code>diagnostics</code> · <code>tf</code> 가 서로 덮어쓰지 않습니다. Diagnostics 는 로봇별로 묶이고, 정지 버튼 하나가 붙은 모든 로봇을 세웁니다.'),
        '</ul>' + cmd('cd srf-examples/examples/multi-control-ws\n./run-viz-web.sh            # real robots connect here\n./run-simulators.sh        # or two simulated ones\n./run-mission.sh           # four simulated robots in the arena: Fleet → plan, start\n# the same Fleet panel in Qt: the four robots and the web viewer, which runs the fleet\nSERVERS="127.0.0.1:9000 127.0.0.1:9001 127.0.0.1:9002 127.0.0.1:9003 127.0.0.1:9100" ./run-viz-qt.sh') +
        '<div class="links"><a href="/package/srf-engine" data-path="/package/srf-engine"><i class="fa-solid fa-book-open"></i>srf-engine</a><a href="/package/srf-viz" data-path="/package/srf-viz"><i class="fa-solid fa-display"></i>srf-viz</a><a href="/package/srf-examples" data-path="/package/srf-examples"><i class="fa-solid fa-robot"></i>srf-examples</a></div></div></div></section>',
  ].join('');
};

// 데모 페이지 shadow DOM 안에서 쓰는 스타일 (.sc 아래로 한정해서 데모 페이지 본문 ul · li 와 겹치지 않게)
export const SHOWCASE_STYLE = [
  '.sc section { padding-top: 140px; }',
  '.sc .kicker { font-size: 14px; font-weight: 600; color: var(--accent-text); margin-bottom: 8px; }',
  '.sc h2 { font-size: clamp(32px, 4.2vw, 56px); font-weight: 700; letter-spacing: -0.02em; color: var(--text-strong); margin: 0 0 16px; line-height: 1.15; }',
  '.sc .sub { font-size: 16px; line-height: 1.7; max-width: 840px; margin: 0 0 18px; }',
  '.sc code { background: var(--accent-soft); color: var(--accent-text); padding: 1px 5px; border-radius: 4px; font-size: 0.9em; font-family: "JetBrains Mono", monospace; }',
  '.sc ul { display: flex; flex-direction: column; gap: 10px; margin: 0 0 16px; padding-left: 20px; list-style: disc; font-size: 15px; line-height: 1.6; }',
  '.sc li { display: list-item; font-size: 15px; }',
  '.sc .chips { display: flex; gap: 8px; flex-wrap: wrap; margin-bottom: 12px; }',
  '.sc .chip { display: inline-flex; align-items: center; gap: 8px; padding: 7px 14px; border-radius: 8px; border: 1px solid var(--line); background: var(--surface); color: var(--text); font-weight: 700; font-size: 13px; font-family: inherit; cursor: pointer; }',
  '.sc .chip.on { background: var(--accent-soft); border-color: var(--accent); color: var(--accent-text); }',
  '.sc .shot { display: none; } .sc .shot.on { display: block; }',
  '.sc .shot img[lang="en"] { display: var(--show-en, block); } .sc .shot img[lang="ko"] { display: var(--show-ko, block); }',
  '.sc .vgrid { display: grid; gap: 32px; } .sc .vgrid > * { min-width: 0; } .sc .vgrid ul { display: grid; grid-template-columns: 1fr 1fr; gap: 14px 40px; }',
  '.sc .frame img { width: 100%; max-width: 1120px; height: auto; display: block; margin: 0 auto; border-radius: 16px; }',
  '.sc pre { margin: 0; overflow-x: auto; font-family: "JetBrains Mono", monospace; }',
  '.sc .cmd { background: var(--code-bg); padding: 12px 14px; font-size: 12.5px; line-height: 1.6; color: var(--code-text); }',
  '.sc .cmd code { background: none; padding: 0; color: inherit; }',
  '.sc .links { display: flex; gap: 16px; flex-wrap: wrap; margin-top: 14px; font-weight: 600; font-size: 14px; }',
  '.sc .links a { color: var(--accent-text); cursor: pointer; text-decoration: none; display: inline-flex; align-items: center; gap: 8px; }',
  '@media (max-width: 1000px) { .sc .vgrid ul { grid-template-columns: 1fr; } .sc section { padding-top: 88px; } }',
].join('\n');
