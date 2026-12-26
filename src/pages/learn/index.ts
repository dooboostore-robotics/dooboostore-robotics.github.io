import { basePage } from '@/pages/BasePage';
import { elementDefine, onConnectedBodyShadow } from '@dooboostore/simple-web-component';
import { GlobalStyle } from '@/styles/GlobalStyle';
import { SceneStyle } from '@/styles/SceneStyle';
import { FILMS } from '@/data/films';
import { LEARN_META, repoUrl } from '@/data/repos';
import { t } from '@/utils/lang';
import { withCopy } from '@/utils/copy';

// 학습 (srf-gym). 숫자는 srf-examples tests/rl_recycling/ml/rl_nav 의 run 20261224-055335 와 그 정책 셋을 시험 장면 500 개에서 다시 돌린 것 (2026-12-24).
// 17 일 = 610 번 × 1,024 대 × 24 걸음 × 0.1 초. 다시 배우면 assets/learn 의 영상 · components/Replay.ts 의 숫자 · 여기를 같이 바꾼다.
// 이 파일은 템플릿 리터럴 없이 문자열 연결로 쓴다.
const RUN = 'git clone --recursive https://github.com/dooboostore-robotics/srf-examples.git\ncd srf-examples/tests/rl_recycling/ml\n./run-training.sh rl_nav\n./run-evaluate.sh rl_nav <model.pt>\n./run-make-onnx.sh <model.pt> <folder>';
const ML = '/tree/main/tests/rl_recycling/ml';
const VLA = '/tree/main/examples/recycling-ws/ml/vla';
const DEMOS = '# recycling-ws\n./ml/vla/setting-venv.sh\nVERSION=v11 VLA_EPISODES=1000 ./ml/vla/make-data.sh\nVERSION=v11 STEPS=20000 BATCH=16 ./ml/vla/train-smolvla.sh\n./run-vla-server.sh smolvla-v11/020000';
const DETECT = '/tree/main/tests/rl_recycling/ml/object-detect';
type Text = [string, string];

// 이미지 학습: ml/object-detect/README.md (runs/v1, 2026-12-24) · srf_gym/supervised.py
const PICTURES: Array<[Text, Text]> = [
  [['Pictures', '그림'], ['44,490 for learning and testing, made by the simulator in 2 hours. Floors, walls, light and clutter change each time, and the answers come for free.', '배우고 시험하는 데 쓸 44,490장을 시뮬레이터가 2시간 만에 만들었습니다. 바닥, 벽, 빛, 잡동사니가 매번 바뀌고, 정답은 저절로 따라옵니다.']],
  [['What it answers', '답하는 것'], ['From one wrist picture: what it is, where it is, which way it lies, and how far that angle can be trusted.', '손목 사진 한 장에서 무엇인지, 어디 있는지, 어느 쪽으로 누웠는지, 그 각도를 얼마나 믿어도 되는지.']],
  [['Training', '학습'], ['1 hour 40 minutes and 3.5 GB of GPU memory, from nothing: no pretrained weights.', '1시간 40분, GPU 메모리 3.5 GB. 미리 배운 모델 없이 처음부터 가르쳤습니다.']],
  [['Still weak at', '아직 약한 것'], ['Things already held in the gripper, bins cut off by the edge of the picture, and telling a crushed bottle from a whole one.', '이미 집게에 물린 물건, 사진 끝에서 잘린 수거함, 찌그러진 페트병과 멀쩡한 페트병 가려내기.']],
];
// srf-gym 의 층 (docs/architecture_KO.md) 과 과제가 정하는 것. 코드는 rl_nav (env_cfg · env · reward) 와 README 의 뼈대에서 줄인 것
type Card = [Text, Text, string];
const FOUR: Card[] = [
  [['Environment', '환경'], ['Where it practises, for how long, and what ends a try.', '어디서, 얼마 동안 연습하고, 무엇이 한 판을 끝내는지.'],
    'class RlNavEnvCfg(BaseEnvCfg):\n    episode_length_s = 30.0\n    scene = SceneCfg(num_envs=1024)\n\nTerminationTerm("contact", lambda e: e.hit)'],
  [['Observation', '관측'], ['What it sees: the lidar, its own speed, the next 1.5 m of the path.', '무엇을 보는지. 라이다, 자기 속도, 앞으로 갈 길 1.5 m.'],
    'ObservationTerm("path", 10, "m",\n    lambda e: e.ahead.flatten(1))\nObservationTerm("lidar", 36, "m",\n    lambda e: e.bins)'],
  [['Action', '행동'], ['What it may do: ten times a second, a forward speed and a turning speed.', '무엇을 할 수 있는지. 1초에 열 번, 앞으로 갈 속도와 도는 속도.'],
    'ActionTerm("linear_velocity",\n    "m/s", -0.05, 0.26)\nActionTerm("angular_velocity",\n    "rad/s", -1.0, 1.0)'],
  [['Reward', '보상'], ['What was good and what was not. One short function each, and a weight.', '무엇이 잘한 것인지. 짧은 함수 하나에 점수 하나.'],
    'def arrive(env):\n    return env.arrived & ~env.hit\n\narrive = 20.0\ncontact = -20.0'],
];
const FOUR_PICTURES: Card[] = [
  [['Network', '신경망'], ['The model that looks at the picture.', '그림을 보는 모델.'], 'def make_net(self): ...'],
  [['Pictures', '그림'], ['Which pictures and answers it gets this round.', '이번 바퀴에 볼 그림과 정답.'], 'def batches(self, epoch): ...'],
  [['Error', '오차'], ['How wrong the answer was.', '답이 얼마나 틀렸는지.'], 'def loss(self, net, batch): ...'],
  [['Grade', '채점'], ['One number, higher is better. The best one is kept.', '숫자 하나, 클수록 좋은 것. 가장 좋았던 것을 남깁니다.'], 'def evaluate(self, net, epoch): ...'],
];
const LAYERS: Array<[Text, Text[], Text]> = [
  [['Your task', '내 과제'], [['Environment · observation · action · reward', '환경 · 관측 · 행동 · 보상'], ['Network · pictures · error · grade', '신경망 · 그림 · 오차 · 채점']], ['You write this', '여기만 정합니다']],
  [['Learning', '학습'], [['Learns from points<br><small>Trainer (PPO) · BaseEnv</small>', '점수로 배우기<br><small>Trainer (PPO) · BaseEnv</small>'], ['Learns from answers<br><small>SupervisedTrainer</small>', '정답으로 배우기<br><small>SupervisedTrainer</small>']], ['srf-gym', 'srf-gym']],
  [['World', '월드'], [['1,024 copies on the GPU<br><small>MuJoCo Warp</small>', 'GPU에서 1,024벌<br><small>MuJoCo Warp</small>'], ['Not needed', '필요 없음']], ['srf-gym', 'srf-gym']],
  [['Results', '결과'], [['Grades, report, ONNX folder for the robot<br><small>BaseEvaluation · PolicyFolder</small>', '채점, 보고서, 로봇용 ONNX 폴더<br><small>BaseEvaluation · PolicyFolder</small>'], ['Checkpoints, log, ONNX<br><small>export_onnx</small>', '체크포인트, 기록, ONNX<br><small>export_onnx</small>']], ['srf-gym', 'srf-gym']],
];
const EASY: Array<[Text, Text]> = [
  [['Change one number', '숫자 하나 바꾸기'], ['Write it after the command: <code>env.rewards.near=-2.0</code>. A misspelled name stops right away instead of training for an hour with the wrong settings.', '명령 뒤에 적으면 됩니다. <code>env.rewards.near=-2.0</code>. 이름을 틀리면 바로 멈춥니다. 잘못된 설정으로 한 시간을 버리지 않습니다.']],
  [['Stop and go on', '멈췄다 이어서'], ['It goes on from the last checkpoint. All settings of the run are saved beside it.', '마지막 체크포인트에서 이어 배웁니다. 그때 쓴 설정이 모두 옆에 남습니다.']],
  [['Compare', '견주기'], ['A simple rule takes the same test first. So you see whether learning was worth it.', '단순한 규칙이 같은 시험을 먼저 봅니다. 배운 보람이 있는지 바로 보입니다.']],
  [['Take it to the robot', '로봇으로'], ['Out comes one folder for C++: the ONNX file, a list of what goes in and out, and twelve sample answers to test with. If the ONNX answers differently from the original, the run stops.', 'C++에서 읽을 폴더 하나로 나옵니다. ONNX 파일, 들어가고 나오는 값의 목록, 시험해 볼 견본 답 열둘. ONNX의 답이 원본과 다르면 멈춥니다.']],
];
// srf_gym/report.py 가 쓰는 차례 그대로
const REPORT: Array<[Text, Text]> = [
  [['The result, on top', '맨 위에 결과'], ['How many arrived, bumped or ran out of time, next to the simple rule it is compared with.', '도착, 부딪힘, 시간 초과가 얼마인지. 견줄 단순한 규칙과 나란히.']],
  [['Learning curves', '학습 곡선'], ['One small chart per point rule. You see which rule it learned from, and which one it ignored.', '점수 규칙마다 작은 그래프 하나. 무엇을 배웠고 무엇을 무시했는지 보입니다.']],
  [['Warning signs', '이상 신호'], ['Is it always at full throttle? Has it stopped trying new things? These charts show it while there is still time to stop.', '늘 끝까지만 밟는지, 새 시도를 멈췄는지. 더 돌리기 전에 멈출 수 있게 보여 줍니다.']],
  [['Every setting', '모든 설정'], ['All values it was trained with, so the run can be repeated.', '그때 쓴 값 전부. 똑같이 다시 해 볼 수 있습니다.']],
];
const STAGES: Array<[Text, number]> = [[['Before', '배우기 전'], 5], [['After 11 minutes', '11분 뒤'], 425], [['After 66 minutes', '66분 뒤'], 484]];
const GYM_CODE = './run-training.sh rl_nav --num_envs 1024 env.rewards.near=-2.0\n./run-training.sh object-detect epochs=30\n./run-training-report.sh rl_nav';

// 강화학습: rl_nav/env_cfg.py (보상 · 흔들기) · agent.py 의 값
const SCORE: Array<[Text, string]> = [
  [['Reaching the goal', '목표에 도착'], '+20'], [['Each metre along the way', '길 따라 1 m 갈 때마다'], '+10'], [['Bumping into something', '어딘가에 부딪힘'], '−20'],
  [['Each second within 5 cm of a wall or box', '벽·상자에 5 cm 안으로 1초'], '−1'], [['Each second 1 m off the path', '길에서 1 m 벗어나 1초'], '−1'], [['Jerky commands', '덜컥거리는 명령'], '−0.05'],
];
const SHAKE: Array<[Text, Text]> = [
  [['Grip of the wheels', '바퀴의 마찰'], ['0.7 to 1.3×', '0.7~1.3배']],
  [['How well wheels follow', '바퀴가 말을 듣는 정도'], ['0.8 to 1.2×', '0.8~1.2배']],
  [['Body weight', '몸무게'], ['0.9 to 1.1×', '0.9~1.1배']],
  [['Load in the hand', '손에 든 짐'], ['20 to 300 g, in half of the tries', '20~300 g, 절반의 판에서']],
  [['Lidar', '라이다'], ['1 cm of noise, 0.6% of the dots missing', '잡음 1 cm, 점의 0.6%는 빠짐']],
  [['Where it thinks it is', '스스로 아는 위치'], ['Off by about 2 cm and 1°', '2 cm, 1°쯤 틀림']],
  [['Commands', '명령'], ['Arrive late, as they do over Wi-Fi', '무선에서처럼 늦게 도착']],
];
const SHOW: Array<[Text, Text]> = [
  [['1. Show', '1. 보여 주기'], ['Ten times a second: the wrist picture, the depth, the joints and the grip, together with what the arm was told to do.', '1초에 열 번, 손목 사진과 깊이, 관절, 쥐는 힘을 남깁니다. 그때 팔에 내린 명령도 함께.']],
  [['2. Sort', '2. 고르기'], ['Only the tries that worked are kept. Recordings from a robot are cut and judged in data-studio, then exported as LeRobot v3.0.', '성공한 것만 남깁니다. 로봇에서 녹화한 것은 data-studio에서 자르고 판단해 LeRobot v3.0으로 내보냅니다.']],
  [['3. Copy', '3. 따라 하기'], ['SmolVLA, a small model that already knows pictures and words, is trained further on them. It reads “pick up the can”, looks, and answers with the next 5 seconds of movement. After 0.2 seconds it looks again.', '사진과 말을 이미 아는 작은 모델 SmolVLA를 이 시범으로 더 가르칩니다. “캔을 집어”를 읽고, 보고, 앞으로 5초의 움직임을 답합니다. 0.2초 뒤에는 다시 봅니다.']],
  [['Getting back on track', '틀어져도 돌아오기'], ['In half of the demonstrations the arm is pushed off on purpose while the right answer is recorded. So it also learns how to come back.', '시범의 절반은 팔을 일부러 흔들고, 기록에는 옳은 답을 남깁니다. 그래서 틀어졌을 때 돌아오는 법도 배웁니다.']],
  [['Hard spots on purpose', '어려운 자리도'], ['Three in ten objects lie right next to a wall, a box or a bin, and the camera is mounted slightly differently each time.', '열에 셋은 벽이나 상자, 수거함 바로 옆에 놓고, 카메라도 매번 조금씩 다르게 답니다.']],
];
const VERSUS: Text[][] = [
  [['Learns from', '무엇으로 배우나'], ['Points for good and bad', '잘하면 +, 못하면 − 점수'], ['Examples of the job done well', '잘된 시범'], ['Pictures with the answers', '정답이 적힌 그림']],
  [['You prepare', '준비할 것'], ['A simulator and a score table', '시뮬레이터와 점수표'], ['Recordings', '녹화'], ['Labeled pictures, from the simulator or data-studio', '라벨이 달린 그림. 시뮬레이터나 data-studio에서']],
  [['Good for', '잘 맞는 일'], ['Driving, balancing: easy to score', '주행, 균형: 점수 매기기 쉬운 일'], ['Handling things: easier to show than to score', '물건 다루기: 말보다 보여 주기 쉬운 일'], ['Finding and naming things', '찾고 알아보기']],
  [['In srf today', '지금 srf에서'], ['Driving around boxes', '상자 피해 달리기'], ['Picking up cans, bottles and cartons', '캔·병·종이팩 집기'], ['Finding those on the floor', '바닥에서 그것들 찾기']],
];
const rows = (list: Text[][]) => list.map(([k, ...cells]) => '<tr><th>' + t(k[0], k[1]) + '</th>' + cells.filter(c => c[0]).map((c, _, all) => '<td' + (all.length < cells.length ? ' colspan="' + cells.length + '"' : '') + '>' + t(c[0], c[1]) + '</td>').join('') + '</tr>').join('');
const cards = (list: Card[]) => '<div class="four">' + list.map(([k, v, code]) => '<div><h3>' + t(k[0], k[1]) + '</h3><p>' + t(v[0], v[1]) + '</p><pre>' + code.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</pre></div>').join('') + '</div>';
const facts = (rows: Array<[Text, Text]>) => '<div class="facts">' + rows.map(([k, v]) => '<div><b>' + t(k[0], k[1]) + '</b><p>' + t(v[0], v[1]) + '</p></div>').join('') + '</div>';
const STYLE = [
  '.facts { max-width: 1000px; margin: 72px auto 0; text-align: left; } .facts > div { display: grid; grid-template-columns: 260px 1fr; gap: 28px; padding: 22px 0; border-top: 1px solid #424245; } .light .facts > div { border-color: #d2d2d7; } .facts b { font-size: 19px; font-weight: 600; } .facts p { margin: 0; font-size: 19px; line-height: 1.5; color: #a1a1a6; text-wrap: pretty; } .light .facts p { color: #515154; }',
  '.bars.grow > div { display: grid; grid-template-columns: 180px 1fr 70px; gap: 20px; background: none !important; color: #f5f5f7 !important; padding: 0; height: 56px; } .bars.grow i { display: block; height: 28px; border-radius: 14px; background: #1c1c1e; overflow: hidden; } .bars.grow u { display: block; margin: 0; height: 100%; border-radius: 14px; background: #6fd6c2; } .bars.grow b { text-align: right; }',
  '.layers { max-width: 1100px; margin: 72px auto 0; text-align: left; } .layers > div { display: grid; grid-template-columns: 220px repeat(2, 1fr); gap: 12px; margin-top: 12px; } .layers b, .layers p { margin: 0; padding: 24px; border-radius: 18px; background: #fff; font-size: 19px; line-height: 1.4; } .layers b { background: none; padding-left: 0; font-weight: 600; } .layers p:last-child:nth-child(2) { grid-column: 2 / -1; } .layers em { display: block; font-style: normal; font-weight: 400; font-size: 14px; color: #6e6e73; margin-top: 2px; } .layers small { display: inline; margin: 0; font-size: 14px; color: #6e6e73; } .layers > div:nth-child(2) p { background: #0b7a69; color: #fff; font-weight: 600; padding: 34px 24px; } .layers > div:nth-child(2) em { color: #0b7a69; font-weight: 600; }',
  '.layers .names p { background: none; padding: 0 24px; font-size: 21px; font-weight: 600; }',
  '.four { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; max-width: 1100px; margin: 72px auto 0; text-align: left; } .four > div { background: #1c1c1e; border-radius: 24px; padding: 32px; min-width: 0; display: flex; flex-direction: column; } .four h3 { margin: 0; font-size: 28px; font-weight: 600; } .four p { font-size: 17px; color: #a1a1a6; margin: 8px 0 22px; } .four pre { margin-top: auto; padding: 18px 20px; border-radius: 14px; background: #000; font-size: 14px; line-height: 1.7; } .again { margin-top: 110px; } .facts code { font: 16px "JetBrains Mono", monospace; color: #6fd6c2; overflow-wrap: anywhere; }',
  '.bars { max-width: 1000px; margin: 72px auto 0; text-align: left; } .bars > div { display: flex; justify-content: space-between; align-items: center; height: 72px; padding: 0 24px; border-radius: 16px; margin-top: 12px; background: #2c2c2e; color: #f5f5f7; font-size: 19px; box-sizing: border-box; } .bars > div:first-child { background: #6fd6c2; color: #04201b; } .bars b { font-size: 32px; font-weight: 600; }',
  'table { width: 100%; max-width: 1100px; margin: 72px auto 0; border-collapse: collapse; text-align: left; table-layout: fixed; } th, td { padding: 20px 20px 20px 0; border-top: 1px solid #d2d2d7; font-size: 19px; line-height: 1.45; vertical-align: top; } thead th { border: 0; font-size: 24px; font-weight: 600; } tbody th { font-weight: 600; color: #6e6e73; } h2 + small, .black th, .black td { border-color: #424245; } .black td { color: #a1a1a6; } .black tbody th { color: #f5f5f7; } .plain { max-width: 760px; margin: 36px auto 0; font-size: 14px; line-height: 1.6; color: #86868b; }',
  '@media (max-width: 820px) { .bars.grow > div { grid-template-columns: 92px 1fr 48px; gap: 12px; } .layers, .four { margin-top: 44px; } .layers > div { grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 20px; } .layers b { grid-column: 1 / -1; padding: 0; } .layers p, .layers > div:nth-child(2) p { font-size: 15px; padding: 16px; } .layers p:last-child:nth-child(2) { grid-column: 1 / -1; } .four { grid-template-columns: 1fr; } .four > div { padding: 24px 20px; } .four pre { font-size: 12.5px; padding: 14px; } .again { margin-top: 72px; } .facts, .bars, table { margin-top: 44px; } .facts > div { grid-template-columns: 1fr; gap: 6px; } .facts b, .facts p { font-size: 17px; } .bars > div { font-size: 15px; padding: 0 16px; height: 60px; } .bars b { font-size: 24px; } th, td { font-size: 15px; padding: 14px 10px 14px 0; } thead th { font-size: 17px; } }',
].join('\n');

export default (w: Window) => {
  const tagName = 'app-learn-page';
  if (w.customElements.get(tagName)) return tagName;

  @elementDefine(tagName, { window: w })
  class LearnPage extends basePage(w) {
    get meta() { return LEARN_META; }

    @onConnectedBodyShadow
    render() {
      return [
        '<style>', GlobalStyle, SceneStyle, STYLE, '</style>',
        '<header class="hero"><srf-replay kind="rooms"></srf-replay>',
        '<h1>' + t('17 days of practice in 66 minutes.<sup>1</sup>', '17일치 연습을 66분 만에.<sup>1</sup>') + '</h1>',
        '<p>' + t('Tuning by hand all night? Let the robot practise instead.', '손으로 튜닝하느라 밤새우셨죠. 이제 로봇이 직접 연습합니다.') + '</p>',
        '<div class="cta"><a class="btn primary" href="' + repoUrl('srf-gym') + '" target="_blank" rel="noopener">' + t('Get srf-gym', 'srf-gym 받기') + '</a><span class="btn" data-path="/twin">' + t('See the twin', '트윈 보기') + '</span></div>',
        '<small>' + t('Above: recorded in the simulator, then rendered. 4 to 8× speed. One maze, 500 layouts of start, goal and boxes it never trained on.', '위 영상: 시뮬레이터에서 돌린 움직임을 그대로 그렸습니다. 4~8배속. 미로는 하나이고, 출발·목표·상자 자리가 다른, 배울 때 보지 못한 배치 500개.') + '</small></header>',

        '<section class="light"><h2>' + t('One laptop is enough.', '노트북 한 대면 됩니다.') + '</h2><p class="grey">' + t('Getting lost, bumping and trying again all happen on your own GPU. Nothing real gets broken.', '헤매고, 부딪히고, 다시 해 보는 일은 전부 노트북 안에서. 진짜 로봇은 부서지지 않습니다.') + '</p>',
        '<dl><div><dt>' + t('Robots practising at once', '한꺼번에 연습하는 로봇') + '</dt><dd>' + t('1,024', '1,024대') + '</dd></div>',
        '<div><dt>' + t('Steps practised', '연습한 걸음') + '</dt><dd>' + t('15 M', '1,500만') + '</dd></div>',
        '<div><dt>' + t('Arrived in new layouts<sup>2</sup>', '처음 보는 배치에서 도착<sup>2</sup>') + '</dt><dd>97%</dd></div></dl></section>',

        '<section class="black"><h2>' + t('Same room. Different robot.', '같은 방, 다른 로봇.') + '</h2><p class="grey">' + t('Boxes block the way. One hour later it goes around them.<sup>3</sup>', '상자가 길을 막고 있습니다. 한 시간 뒤엔 돌아서 갑니다.<sup>3</sup>') + '</p>',
        '<srf-replay kind="one"></srf-replay></section>',

        '<section class="light" id="gym"><h2>' + t('You decide what good looks like. The gym does the rest.', '무엇이 잘한 것인지만 정하세요. 나머지는 gym이.') + '</h2><p class="grey">' + t('srf-gym comes in layers, and only the top one is yours. Change it and the rest stays the same.', 'srf-gym은 층으로 되어 있고, 내가 쓰는 것은 맨 위층뿐입니다. 과제를 바꿔도 아래층은 그대로입니다.') + '</p>',
        '<div class="layers"><div class="names"><b></b><p>' + t('Reinforcement learning', '강화학습') + '</p><p>' + t('Image learning', '이미지 학습') + '</p></div>' + LAYERS.map(([k, cells, who]) => '<div><b>' + t(k[0], k[1]) + '<em>' + t(who[0], who[1]) + '</em></b>' + cells.map(c => '<p>' + t(c[0], c[1]) + '</p>').join('') + '</div>').join('') + '</div></section>',

        '<section class="black" id="points"><h2>' + t('Four things, and it learns.', '넷만 정하면, 배웁니다.') + '</h2><p class="grey">' + t('This is reinforcement learning. Here is a robot learning to drive, in its own code.', '강화학습입니다. 달리기를 배우는 로봇을 실제 코드로 보면 이렇습니다.') + '</p>' + cards(FOUR) + '</section>',

        '<section class="light"><h2>' + t('It learns from points.', '점수로 배웁니다.') + '</h2><p class="grey">' + t('Nobody tells it how to drive. It only hears what was good and what was not. These are all the points of the driving task.', '운전법을 알려 주는 사람은 없습니다. 잘했는지 못했는지만 듣습니다. 달리기 과제의 점수는 이게 전부입니다.') + '</p>',
        '<dl>' + SCORE.map(([k, v]) => '<div><dt>' + t(k[0], k[1]) + '</dt><dd>' + v + '</dd></div>').join('') + '</dl></section>',

        '<section class="black"><h2>' + t('No two tries are the same.', '똑같은 판은 없습니다.') + '</h2><p class="grey">' + t('The real robot is never quite the one in the simulator. So the simulator keeps changing it, and what is learned has to work for all of them.', '진짜 로봇은 시뮬레이터 속 로봇과 조금씩 다릅니다. 그래서 판마다 로봇을 바꿔 가며, 어떤 로봇이어도 통하는 운전을 배우게 합니다.') + '</p>' + facts(SHAKE) + '</section>',

        '<section class="black"><h2>' + t('Does it beat a simple rule?', '단순한 규칙보다 나을까요?') + '</h2><p class="grey">' + t('Same 1,500 runs for both: how many reached the goal in time.', '둘 다 같은 1,500판을 달렸습니다. 제시간에 도착한 비율입니다.') + '</p>',
        '<div class="bars"><div style="width:96.8%"><span>' + t('Learned', '배운 로봇') + '</span><b>97%</b></div><div style="width:86.1%"><span>' + t('Only follows the path', '길만 따라가는 로봇') + '</span><b>86%</b></div></div>',
        '<p class="plain">' + t('Both bumped into something in 0.7% of the runs. The difference is getting stuck: 2.5% against 13.1% ran out of time. In another test, commands arriving up to 0.2 seconds late changed nothing: 96.5 to 96.7% arrived. All in the simulator.', '부딪힌 비율은 둘 다 0.7%로 같습니다. 차이는 막혀서 못 가는 데서 났습니다. 시간 초과가 2.5% 대 13.1%입니다. 따로 한 시험에서는 명령이 0.2초까지 늦어도 도착률이 96.5~96.7%로 그대로였습니다. 모두 시뮬레이터에서 잰 값입니다.') + '</p></section>',

        '<section class="black" id="pictures"><h2>' + t(FILMS['learn-pictures'].title[0], FILMS['learn-pictures'].title[1]) + '</h2><p class="grey">' + t('Learning from pictures. The simulator takes the picture and already knows the answer, so nobody has to draw boxes.', '이미지 학습입니다. 시뮬레이터는 사진을 찍으면서 정답도 압니다. 사람이 상자를 그릴 일이 없습니다.') + '</p>',
        '<srf-replay kind="learn-pictures"></srf-replay>',
        '<dl><div><dt>' + t('Real photos it learned from', '배울 때 쓴 진짜 사진') + '</dt><dd>' + t('0', '0장') + '</dd></div><div><dt>' + t('Found in 64 real photos', '진짜 사진 64장에서 찾은 물건') + '</dt><dd>' + t('72 of 80', '72/80') + '</dd></div><div><dt>' + t('False finds', '잘못 찾은 것') + '</dt><dd>' + t('0', '0개') + '</dd></div></dl>' + facts(PICTURES) + '<h2 class="again">' + t('Four things here too.', '여기서도 넷만.') + '</h2>' + cards(FOUR_PICTURES),
        '<p class="plain">' + t('Cans, bottles and cartons only; the kind had to be right. The right answers for these photos were marked by an AI, Claude, not by a person, and 64 photos are few, so take the numbers as a first sign. The film shows pictures made by the simulator with their answers, not what the detector found.', '캔, 페트병, 종이팩만 셌고, 종류까지 맞아야 찾은 것으로 쳤습니다. 사진의 정답은 사람이 아니라 AI인 Claude가 눈으로 보고 달았고, 64장은 적은 수라 첫 신호쯤으로 봐 주세요. 영상은 시뮬레이터가 만든 그림과 정답이고, 검출기가 찾은 결과가 아닙니다.') + '</p>',
        '<div class="cta"><a class="btn primary" href="' + repoUrl('srf-examples') + DETECT + '" target="_blank" rel="noopener">' + t('See the detector', '검출기 보기') + '</a></div></section>',

        '<section class="black" id="imitation"><h2>' + t(FILMS['learn-demos'].title[0], FILMS['learn-demos'].title[1]) + '</h2><p class="grey">' + t('This is imitation learning. Picking up a can is hard to put into points, but easy to show.', '모방 학습입니다. 캔 집기는 점수로 매기기는 어려워도, 보여 주기는 쉽습니다.') + '</p>',
        '<srf-replay kind="learn-demos"></srf-replay>' + facts(SHOW),
        '<p class="plain">' + t('In the film a script that knows where everything is does the showing; these are twelve of its successful picks in the simulator. The model itself has not yet picked up an object on the real robot, so it is switched off unless you turn it on.', '영상에서 시범을 보이는 것은 물건의 자리를 아는 스크립트이고, 시뮬레이터에서 성공한 집기 가운데 열두 개입니다. 배운 모델은 아직 진짜 로봇에서 집기에 성공하지 못해, 기본으로 꺼져 있습니다.') + '</p>',
        '<div class="run">' + withCopy('<pre>' + DEMOS + '</pre>', 'terminal', 'cp-dark') + '</div>',
        '<div class="cta"><a class="btn primary" href="' + repoUrl('srf-examples') + VLA + '" target="_blank" rel="noopener">' + t('Make demonstrations', '시범 만들어 보기') + '</a><span class="btn" data-path="/data-studio">' + t('Sort recordings in data-studio', 'data-studio에서 녹화 고르기') + '</span></div></section>',

        '<section class="black" id="report"><h2>' + t('Is it learning? Read the report.', '잘 배우고 있나? 보고서를 보세요.') + '</h2><p class="grey">' + t('While it learns to drive, it takes the same test of 500 layouts again and again, and the report is written anew each time. It is one file you open in a browser.', '달리기를 배우는 동안 같은 시험 500판을 거듭 치르고, 그때마다 보고서가 새로 나옵니다. 브라우저로 여는 파일 하나입니다.') + '</p>',
        '<div class="bars grow">' + STAGES.map(([k, n]) => '<div><span>' + t(k[0], k[1]) + '</span><i><u style="width:' + n / 5 + '%"></u></i><b>' + n + '</b></div>').join('') + '</div><p class="plain">' + t('Arrivals out of 500, in the simulator.', '500판 가운데 도착한 수, 시뮬레이터.') + '</p>' + facts(REPORT),
        '<h2 class="again">' + t('Made to be used every day.', '매일 쓰기 편하게.') + '</h2>',
        '<div class="run">' + withCopy('<pre>' + GYM_CODE.replace(/</g, '&lt;').replace(/>/g, '&gt;') + '</pre>', 'tests/rl_recycling/ml', 'cp-dark') + '</div>' + facts(EASY) + '<p class="plain">' + t('For pictures the same commands work, and stopping, going on and the ONNX check are shared too. What goes into that report is up to the task.', '이미지 학습도 명령이 같고, 이어 배우기와 ONNX 확인도 함께 씁니다. 그쪽 보고서에 무엇을 담을지는 과제가 정합니다.') + '</p></section>',

        '<section class="light"><h2>' + t('Three ways to learn.', '배우는 길은 셋.') + '</h2>',
        '<table><thead><tr><th></th><th>' + t('Reinforcement', '강화학습') + '</th><th>' + t('Imitation', '모방 학습') + '</th><th>' + t('From pictures', '이미지 학습') + '</th></tr></thead><tbody>' + rows(VERSUS) + '</tbody></table></section>',

        '<footer class="black"><h2>' + t('Train. Score. Take it out.', '가르치고, 채점하고, 꺼내세요.') + '</h2><p class="grey">' + t('What it learned comes out as one ONNX file that the C++ robot reads.', '배운 것은 ONNX 파일 하나로 나오고, C++ 로봇이 그대로 읽습니다.') + '</p>',
        '<div class="run">' + withCopy('<pre>' + RUN.replace(/</g, '&lt;').replace(/>/g, '&gt;') + '</pre>', 'terminal', 'cp-dark') + '</div>',
        '<div class="cta"><a class="btn primary" href="' + repoUrl('srf-examples') + ML + '" target="_blank" rel="noopener">' + t('Set it up', '준비 방법 보기') + '</a><span class="btn" data-path="/package/srf-gym">srf-gym</span></div></footer>',

        '<div class="foot"><ol>',
        '<li>' + t('1,024 simulated robots took 15 million steps of 0.1 s in all: 17 days of driving. Training took 66 minutes on a laptop with an RTX 5060 (8 GB), 24 December 2026.', '시뮬레이션 로봇 1,024대가 0.1초짜리 걸음을 모두 1,500만 번 걸었습니다. 이어 붙이면 17일입니다. RTX 5060(8GB) 노트북에서 학습에 66분 걸렸습니다. 2026년 12월 24일.') + '</li>',
        '<li>' + t('Of 500 test layouts of the same maze: 5 arrivals before training, 425 after 11 minutes, 484 after 66 minutes (11 bumped, 5 ran out of time). In a separate test of 1,500 runs, a simple path follower that ignores the boxes reached 86%. Measured in the simulator only, not on a real robot yet.', '같은 미로의 시험 배치 500개 가운데 도착은 배우기 전 5, 11분 뒤 425, 66분 뒤 484입니다(부딪힘 11, 시간 초과 5). 따로 잰 1,500판에서 상자를 모르고 길만 따라가는 방식은 86%였습니다. 시뮬레이터에서만 쟀고, 진짜 로봇에서는 아직 재지 않았습니다.') + '</li>',
        '<li>' + t('A layout picked to show the difference: one of the 500, 3× speed. Picking up objects is the next task and has not been trained yet.', '차이가 잘 보이는 배치 하나를 골랐습니다. 500개 가운데 하나이고 3배속입니다. 물건 집기는 다음 과제이고 아직 가르치지 않았습니다.') + '</li>',
        '</ol></div>',
      ].join('');
    }
  }

  return tagName;
};
