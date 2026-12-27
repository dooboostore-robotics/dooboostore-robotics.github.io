import { basePage } from '@/pages/BasePage';
import { elementDefine, onConnectedBodyShadow } from '@dooboostore/simple-web-component';
import hljs from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import json from 'highlight.js/lib/languages/json';
import { FILMS } from '@/data/films';
import { GlobalStyle } from '@/styles/GlobalStyle';
import { PageStyle } from '@/styles/PageStyle';
import { DATA_STUDIO_META, repoUrl } from '@/data/repos';
import { t } from '@/utils/lang';
import { withCopy } from '@/utils/copy';

// data-studio 소개 페이지. 내용은 libs/data-studio (README · docs/ · CHANGELOG) 에서 가져온 것.
// 이 파일은 템플릿 리터럴 없이 문자열 연결로 쓴다.

hljs.registerLanguage('bash', bash);
hljs.registerLanguage('json', json);

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const li = (en: string, ko: string) => '<li>' + t(en, ko) + '</li>';
const code = (s: string, title: string, lang = 'bash') => withCopy('<pre class="cmd"><code class="hljs language-' + lang + '">' + hljs.highlight(s, { language: lang }).value + '</code></pre>', title);

const SHOTS = [
  { id: 'boxes', label: ['Boxes on a simulator image', '시뮬레이터 그림 위의 상자'], img: '/assets/tools/data-studio-boxes.jpg', alt: 'oriented boxes drawn on a camera image' },
  { id: 'label', label: ['The labeler', '라벨러'], img: '/assets/tools/data-studio.jpg', alt: 'data-studio labeler on a simulator dataset: oriented boxes with front, back and top faces for a can, a crushed can and a cardboard box' },
];

const DRAFTERS: Array<[string, [string, string]]> = [
  ['Grounding DINO', ['Boxes from a text prompt — no training needed. grounding-dino-tiny, downloaded on first use.', '글(프롬프트)에서 상자를 만듭니다 — 학습이 필요 없습니다. grounding-dino-tiny, 처음 쓸 때 받습니다.']],
  ['YOLO', ['Boxes from ultralytics weights. A model trained on your classes is used as is; COCO names go through aliases.', 'ultralytics 가중치로 상자를 만듭니다. 내 클래스로 학습한 모델은 그대로 쓰고, COCO 이름은 별칭을 거칩니다.']],
  ['HTTP (--detect-url)', ['Boxes from any model behind an HTTP endpoint. The loop: label a little, train, serve, let it draft the rest.', 'HTTP 로 붙은 아무 모델의 상자. 조금 라벨링하고, 학습하고, 서빙하고, 나머지는 모델이 초안을 그리게 하는 순환.']],
  ['SAM2 / SAM', ['Refines a selected box into a mask (R): a tighter box, an outline and an orientation.', '고른 상자를 마스크로 다듬습니다(R): 더 꼭 맞는 상자, 윤곽, 방향.']],
];

// 라벨러의 기능 넷 (assets/tools/labeler-*.jpg: 실제 화면)
const LABELER: Array<[string, [string, string], [string, string]]> = [
  ['filter', ['Left out, not lost', '빼도, 사라지지 않습니다'], ['Boxes on your exclude list stay in grey. Right-click one to use it after all. Near-duplicates and boxes around boxes go the same way.', '제외 목록에 걸린 상자는 회색으로 남습니다. 우클릭하면 다시 씁니다. 거의 같은 상자, 다른 상자를 감싼 상자도 이렇게 걸러집니다.']],
  ['axis', ['Which way it lies', '누운 방향까지'], ['Press <code>L</code> for a thing lying down and turn the pink line along it. A gripper needs that angle. SAM can fill it in from the outline.', '누운 물건은 <code>L</code>을 누르고 분홍 선을 몸에 맞춥니다. 집게에게 필요한 각도입니다. SAM을 쓰면 윤곽에서 채워 줍니다.']],
  ['truth', ['Exact labels from the simulator', '시뮬레이터가 주는 정답'], ['The simulator knows where everything is, so its pictures arrive already labeled: the outline, and which side is front, back or top.', '시뮬레이터는 물건이 어디 있는지 압니다. 그래서 윤곽과 앞 · 뒤 · 위까지 적힌 채로 들어옵니다.']],
  ['export', ['A training set in one click', '한 번에 학습 데이터로'], ['Only pictures you checked go in. It splits them into train, val and test and counts the boxes of each class.', '사람이 확인한 사진만 들어갑니다. 학습, 검증, 시험으로 나누고 종류마다 상자를 셉니다.']],
];

const SESSION_CODE = [
  '<session>/',
  '├── session.json      optional   steps, settings',
  '├── frames.jsonl      optional   robot state per capture (kept, not read)',
  '├── labels.jsonl      written    boxes per image',
  '├── 01_forward/',
  '│   ├── rs_color/0001.jpg',
  '│   └── rs_depth/…               kept, not labeled',
  '└── 02_turn/…',
].join('\n');

const CLASSES_CODE = '{"classes": ["cup/mug", "cup/paper", "bottle/plastic"],\n "aliases": {"paper cup": "cup/paper", "cup": "cup/mug", "bottle": "bottle/plastic"}}';
const LABEL_CODE = '{"image": "01_forward/rs_color/0001.jpg", "width": 640, "height": 360, "source": "labeler",\n "objects": [{"category": "cup", "variant": "cup/mug", "bbox": [120, 210, 178, 290],\n              "visible": true, "visible_ratio": 1.0, "lying": true, "axis_deg": 30.0,\n              "polygon": [[121, 212], [176, 214], [170, 288]]}]}';

export default (w: Window) => {
  const tagName = 'app-data-studio-page';
  if (w.customElements.get(tagName)) return tagName;

  @elementDefine(tagName, { window: w })
  class DataStudioPage extends basePage(w) {
    get meta() { return DATA_STUDIO_META; }

    @onConnectedBodyShadow
    render() {
      const jump: Array<[string, string, string, string]> = [
        ['episodes', 'fa-film', 'Episodes', '에피소드'], ['flow', 'fa-vector-square', 'Labeling', '라벨링'], ['drafters', 'fa-wand-magic-sparkles', 'Drafters', '초안 모델'], ['session', 'fa-folder-tree', 'Sessions', '세션'],
        ['classes', 'fa-tags', 'Classes', '클래스'], ['export', 'fa-file-export', 'Export', '내보내기'], ['run', 'fa-terminal', 'Run it', '돌려 보기'], ['next', 'fa-road', 'Next', '앞으로'],
      ];
      const stats: Array<[string, string, string]> = [
        ['4', 'drafters', '가지 초안 모델'], ['8 : 1 : 1', 'train : val : test, by step', '학습 : 검증 : 시험, 스텝 단위'], ['MIT', 'license', '라이선스'],
      ];
      return [
        '<link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/highlight.js/11.9.0/styles/github-dark.min.css">',
        '<style>', GlobalStyle, STYLE, PageStyle, '</style>',
        '<srf-replay kind="data-studio" autoplay wide></srf-replay><div class="wrap">',
        '<h1>' + t(FILMS['data-studio'].title[0], FILMS['data-studio'].title[1]) + '</h1>',
        '<p class="lead">' + t('Fix the few that are wrong, and a training set comes out.', '틀린 것만 고치면 학습 데이터가 나옵니다.') + '</p>',
        '<p class="filmnote">' + t(FILMS['data-studio'].note[0], FILMS['data-studio'].note[1]) + '</p>',

        '<div class="hero"><div class="chips">' + SHOTS.map((s, k) => '<button class="chip' + (k === 0 ? ' on' : '') + '" data-pick="' + s.id + '">' + t(s.label[0], s.label[1]) + '</button>').join('') + '</div>' +
        SHOTS.map((s, k) => '<div class="shot' + (k === 0 ? ' on' : '') + '" data-show="' + s.id + '"><img src="' + s.img + '" alt="' + esc(s.alt) + '" loading="lazy"></div>').join('') + '</div>',
        '<div class="stats">' + stats.map(([n, en, ko]) => '<div class="stat"><b>' + n + '</b><span>' + t(en, ko) + '</span></div>').join('') + '</div>',
        '<div class="jump">' + jump.map(([id, ic, en, ko]) => '<button class="chip big" data-jump="' + id + '"><i class="fa-solid ' + ic + '"></i>' + t(en, ko) + '</button>').join('') + '</div>',

        '<section id="episodes"><div class="kicker">' + t('Imitation learning', '모방 학습') + '</div>',
        '<h2>' + t(FILMS['data-studio-episodes'].title[0], FILMS['data-studio-episodes'].title[1]) + '</h2>',
        '<p class="sub">' + t('Show the robot a job by hand and record it. Open the recording like a video, keep the good tries, and a training set for imitation learning comes out.', '사람이 로봇을 움직여 시범을 보이고 녹화합니다. 그 녹화를 동영상처럼 열어 잘된 것만 남기면, 모방 학습 데이터가 나옵니다.') + '</p>',
        '<srf-replay kind="data-studio-episodes"></srf-replay><p class="sub small">' + t(FILMS['data-studio-episodes'].note[0], FILMS['data-studio-episodes'].note[1]) + '</p>',
        '<div class="cols"><ul>',
        li('<b>It cuts first.</b> When the gripper closes and opens again, that part becomes a piece. Move its ends, split it or drop it.', '<b>먼저 잘라 둡니다.</b> 그리퍼가 닫혔다 다시 열리는 곳을 한 토막으로 잡습니다. 끝을 옮기거나, 나누거나, 버리면 됩니다.'),
        li('<b>One key per try</b>: <code>Enter</code> for success, <code>N</code> for failure. Only pieces you judged are exported.', '<b>한 번에 키 하나</b>: 성공은 <code>Enter</code>, 실패는 <code>N</code>. 사람이 판단한 토막만 내보냅니다.'),
        li('Cameras, joints, gripper and wheels lie on one time line. <code>T</code> trims the time the robot stands still.', '카메라, 관절, 그리퍼, 바퀴가 시간 막대 하나에 있습니다. <code>T</code>는 가만히 서 있는 시간을 잘라 냅니다.'),
        '</ul><ul>',
        li('<b>The recording is never changed.</b> Cuts are saved next to it, and <code>Ctrl+Z</code> takes them back.', '<b>녹화 원본은 바뀌지 않습니다.</b> 자른 자리는 옆에 따로 저장되고 <code>Ctrl+Z</code>로 되돌립니다.'),
        li('<b>Export is LeRobot v3.0</b>, split into train, val and test. It needs the <code>srf</code> command and LeRobot 0.7.', '<b>LeRobot v3.0 형식으로 내보냅니다.</b> 학습, 검증, 시험으로 나눕니다. <code>srf</code> 명령과 LeRobot 0.7이 필요합니다.'),
        li('Not there yet: depth pictures in the dataset, robots other than the TurtleBot3 arm robot, and a 3D view.', '아직 없는 것: 데이터셋 속 깊이 영상, TurtleBot3 팔 로봇이 아닌 로봇, 3D 화면.'),
        '</ul></div></section>',

        '<section id="flow"><div class="kicker">' + t('Labeling', '라벨링') + '</div>',
        '<h2>' + t(FILMS['data-studio-labeler'].title[0], FILMS['data-studio-labeler'].title[1]) + '</h2>',
        '<p class="sub">' + t('The model draws first. Pictures it got right take one key: Enter. You only touch the ones it got wrong.', '먼저 모델이 그립니다. 맞은 사진은 Enter 한 번이면 끝. 손이 가는 것은 틀린 사진뿐입니다.') + '</p>',
        '<srf-replay kind="data-studio-labeler"></srf-replay><p class="sub small">' + t(FILMS['data-studio-labeler'].note[0], FILMS['data-studio-labeler'].note[1]) + '</p>',
        '<div class="wgrid">' + LABELER.map(([img, [en, ko], [ten, tko]]) => '<div class="wcard"><img src="/assets/tools/labeler-' + img + '.jpg" alt="' + esc(en) + '" width="1120" height="630" loading="lazy"><h3>' + t(en, ko) + '</h3><p>' + t(ten, tko) + '</p></div>').join('') + '</div>',
        '<h3 class="sh">' + t('A run of pictures from one drive', '이어서 찍은 사진이라면') + '</h3>',
        '<div class="cols"><ul>',
        li('Pick the session, camera, step and view (all / unlabeled / unreviewed / reviewed). Set <i>new image</i> to <b>Copy previous (else auto)</b>.', '세션 · 카메라 · 스텝 · 보기(전체 / 라벨 없음 / 검토 전 / 검토 끝)를 고르고, <i>새 이미지</i> 를 <b>이전 복사 (없으면 자동)</b> 로 둡니다.'),
        li('First image: <b>Auto label (A)</b>, fix boxes and classes, <b>Enter</b> — saved as reviewed, on to the next unreviewed image.', '첫 이미지: <b>자동 라벨 (A)</b> → 상자와 클래스를 고치고 → <b>Enter</b>. 검토 끝으로 저장하고 다음 검토 전 이미지로 갑니다.'),
        li('Next image: the previous boxes are already copied. Drag the ones that moved, or nudge with <code>Shift+arrow</code>, then <b>Enter</b>.', '다음 이미지: 이전 상자가 이미 복사돼 있습니다. 움직인 것만 끌거나 <code>Shift+화살표</code> 로 밀고 <b>Enter</b>.'),
        '</ul><ul>',
        li('<b>Review all</b> marks the unreviewed images of the current view as reviewed with their boxes as they are. <b>Auto all (Shift+A)</b> drafts the rest and skips reviewed and hand-edited images.', '<b>모두 검토</b> 는 지금 보기의 검토 전 이미지를 상자 그대로 검토 끝으로 표시합니다. <b>모두 자동 (Shift+A)</b> 은 나머지 초안을 그리고, 검토했거나 손으로 고친 이미지는 건너뜁니다.'),
        li('Drafts, copies and edits are saved at once without changing the review state. List dots: green reviewed, orange draft, grey no labels.', '초안 · 복사 · 수정은 검토 상태를 바꾸지 않고 바로 저장됩니다. 목록의 점: 초록 검토 끝, 주황 초안, 회색 라벨 없음.'),
        li('Keys for everything: <code>1</code>–<code>9</code> class, <code>Tab</code> next box, <code>Ctrl+Z</code> undo, <code>R</code> SAM, wheel zoom, <code>F</code> original size.', '키로 다 됩니다: <code>1</code>–<code>9</code> 클래스, <code>Tab</code> 다음 상자, <code>Ctrl+Z</code> 되돌리기, <code>R</code> SAM, 휠 확대, <code>F</code> 원래 크기.'),
        '</ul></div>',
        '</section>',

        '<section id="drafters"><div class="kicker">drafters/</div>',
        '<h2>' + t('Let a model draw the first boxes.', '첫 상자는 모델이 그리게.') + '</h2>',
        '<p class="sub">' + t('Models load on first use, in the order CUDA → MPS → CPU. Without any extra installed, the labeler still runs: hand labeling, copying the previous image\'s boxes, the HTTP drafter and export.', '모델은 처음 쓸 때 불러오며 장치는 CUDA → MPS → CPU 순서입니다. 아무것도 더 설치하지 않아도 라벨러는 돕니다: 손 라벨링, 이전 이미지 상자 복사, HTTP 초안, 내보내기.') + '</p>',
        '<div class="rows">' + DRAFTERS.map(([k, [en, ko]]) => '<div class="row"><code>' + esc(k) + '</code><p>' + t(en, ko) + '</p></div>').join('') + '</div>',
        '<div class="cols"><ul class="gap">',
        li('<b>Cleanup</b> after drafting: include / exclude lists, a big box that encloses a smaller one is dropped, near-duplicates keep the best score. Filtered-out boxes show as grey dashed lines — right-click one to use it anyway.', '<b>정리</b>: 포함 · 제외 목록, 작은 상자를 감싼 큰 상자 제거, 거의 같은 상자는 점수가 높은 것만 남김. 걸러진 상자는 회색 점선으로 보이고, 우클릭하면 그래도 씁니다.'),
        '</ul><ul class="gap">',
        li('<b>Static boxes</b>: something always in the same place — a gripper under a wrist camera. <code>--static-box obstacle/gripper:0.28,0.46,1,1@/rs_color/</code> drops drafts that sit inside it and adds one fixed box.', '<b>고정 상자</b>: 늘 같은 자리에 있는 것 — 손목 카메라 아래의 그리퍼. <code>--static-box obstacle/gripper:0.28,0.46,1,1@/rs_color/</code> 는 그 안의 초안을 지우고 고정 상자 하나를 더합니다.'),
        '</ul></div></section>',

        '<section id="session"><div class="kicker">docs/session-format.md</div>',
        '<h2>' + t('Any robot can feed it.', '어떤 로봇이든 먹일 수 있습니다.') + '</h2>',
        '<p class="sub">' + t('A session is one folder of images from one run — the only contract between a collector (the program that drives the robot and saves images) and data-studio. A plain folder of photos is a valid session.', '세션은 한 번의 수집에서 나온 이미지 폴더 하나입니다. 수집기(로봇을 움직이고 이미지를 저장하는 프로그램)와 data-studio 사이의 유일한 약속이고, 사진이 든 평범한 폴더도 세션입니다.') + '</p>',
        '<div class="cols"><div>' + code(SESSION_CODE, 'session', 'bash') + '</div><div><ul>',
        li('Images are <code>.jpg</code> / <code>.png</code>, at <code>&lt;step&gt;/&lt;camera&gt;/</code>, <code>&lt;step&gt;/</code> or directly in the folder. An image\'s key is its path inside the session.', '이미지는 <code>.jpg</code> / <code>.png</code> 이고 <code>&lt;스텝&gt;/&lt;카메라&gt;/</code>, <code>&lt;스텝&gt;/</code>, 또는 폴더 바로 아래에 둡니다. 이미지의 키는 세션 안 경로입니다.'),
        li('Reference collectors live in srf-examples <code>recycling-ws/data-maker</code>: one moves the real robot and saves its wrist camera, the other saves simulator images with free ground truth.', '참고 수집기는 srf-examples <code>recycling-ws/data-maker</code> 에 있습니다: 하나는 실제 로봇을 움직이며 손목 카메라를 저장하고, 다른 하나는 시뮬레이터 이미지와 공짜 정답을 저장합니다.'),
        li('<code>labels.jsonl</code> is written by data-studio (the old copy stays as <code>.bak</code>). A simulator may write it itself with <code>"source": "auto"</code>; the labeler then shows those images as drafts.', '<code>labels.jsonl</code> 은 data-studio 가 씁니다(이전 것은 <code>.bak</code> 으로 남음). 시뮬레이터가 <code>"source": "auto"</code> 로 직접 써 두면 라벨러가 그 이미지를 초안으로 보여 줍니다.'),
        '</ul></div></div>',
        '<h3 class="sh">' + t('One line of <code>labels.jsonl</code>', '<code>labels.jsonl</code> 의 한 줄') + '</h3>' + code(LABEL_CODE, 'labels.jsonl', 'json'),
        '<p class="sub small">' + t('Import and restore: with <code>--import-from</code>, <b>Import</b> copies an original session into <code>--sessions</code> without overwriting, and <b>Restore original</b> puts the original labels back. Originals are never opened for editing — re-running a collector cannot destroy reviewed labels.', '가져오기와 복원: <code>--import-from</code> 이 있으면 <b>Import</b> 가 원본 세션을 덮어쓰지 않고 <code>--sessions</code> 로 복사하고, <b>Restore original</b> 이 원본 라벨을 되돌립니다. 원본은 편집용으로 열지 않으므로, 수집기를 다시 돌려도 검토한 라벨이 사라지지 않습니다.') + '</p></section>',

        '<section id="classes"><div class="kicker">--classes</div>',
        '<h2>' + t('Your classes, nothing built in.', '내 클래스, 내장된 것은 없습니다.') + '</h2>',
        '<div class="cols"><div>' + code(CLASSES_CODE, 'classes.json', 'json') + '</div><div><ul>',
        li('The class file is text (one per line), a JSON list, or <code>{classes, aliases}</code>. A <code>category/name</code> form is common; the category is stored next to the class.', '클래스 파일은 글(한 줄에 하나), JSON 목록, 또는 <code>{classes, aliases}</code> 입니다. <code>category/name</code> 형태가 흔하고, 카테고리는 클래스 옆에 저장됩니다.'),
        li('Drafters speak their own words (a Grounding DINO phrase, a COCO name). A word becomes a class when it is the class name, contains an alias, has the same words, or names a category. <b>Anything else is dropped, not guessed.</b>', '초안 모델은 자기 말(Grounding DINO 구절, COCO 이름)을 합니다. 클래스 이름이거나, 별칭을 포함하거나, 단어가 같거나, 카테고리 이름이면 클래스가 됩니다. <b>나머지는 추측하지 않고 버립니다.</b>'),
        '</ul></div></div></section>',

        '<section id="export"><div class="kicker">data-studio export</div>',
        '<h2>' + t('Split by step, so val does not leak.', '스텝 단위로 나눠서, 검증이 새지 않게.') + '</h2>',
        '<div class="cols"><ul>',
        li('<b>Export dataset</b> writes <code>&lt;datasets&gt;/&lt;name&gt;/{train,val,test}/labels.jsonl</code> — boxes per class, and your <code>--train-command</code> filled in, ready to copy. Reviewed images only by default; an existing name is never overwritten.', '<b>데이터셋 내보내기</b> 는 <code>&lt;datasets&gt;/&lt;이름&gt;/{train,val,test}/labels.jsonl</code> 을 씁니다 — 클래스별 상자와, 채워 둔 <code>--train-command</code> 가 복사할 수 있게 나옵니다. 기본은 검토한 이미지만, 이미 있는 이름은 덮어쓰지 않습니다.'),
        li('Images inside one step are nearly identical, so a per-image split would leak train into val and test. Steps are counted in name order per session: index % 10 == 8 → val, == 9 → test, the rest train.', '한 스텝 안의 이미지는 거의 같아서, 이미지 단위로 나누면 학습이 검증 · 시험으로 샙니다. 스텝을 세션마다 이름 순서로 세어 index % 10 == 8 → 검증, == 9 → 시험, 나머지는 학습입니다.'),
        '</ul><ul>',
        li('Heavily occluded objects (<code>visible_ratio</code> under 0.3) are marked in the labeler, so your training script can leave them out. Labels whose image is gone are dropped.', '많이 가려진 물체(<code>visible_ratio</code> 0.3 미만)는 라벨러에 표시되어, 학습할 때 뺄 수 있습니다. 이미지가 사라진 라벨은 버립니다.'),
        li('From a terminal: <code>data-studio export --session sessions/run_1 sessions/run_2 --out datasets/v1</code> (<code>--all</code> includes drafts).', '터미널에서: <code>data-studio export --session sessions/run_1 sessions/run_2 --out datasets/v1</code> (<code>--all</code> 은 초안 포함).'),
        '</ul></div></section>',

        '<section id="run"><div class="kicker">run.sh</div>',
        '<h2>' + t('One command.', '명령 하나.') + '</h2>',
        '<div class="cols"><div>' + code('git clone https://github.com/dooboostore-robotics/data-studio.git && cd data-studio\n./run.sh --sessions examples --classes examples/classes.json\n# → http://127.0.0.1:7860/\n\n# or with pip\npip install "data-studio[yolo,groundingdino] @ git+https://github.com/dooboostore-robotics/data-studio.git"\ndata-studio serve --sessions ./sessions --classes ./classes.json --recordings ./recordings', 'terminal') + '</div><div><ul>',
        li('<code>run.sh</code> makes <code>.venv</code> on the first run (with uv if present, else <code>python -m venv</code>), installs the YOLO and Grounding DINO drafters with torch picked for your machine — CUDA when <code>nvidia-smi</code> works, else CPU — and starts the labeler. <code>./stop.sh</code> stops it.', '<code>run.sh</code> 는 처음에 <code>.venv</code> 를 만들고(uv 가 있으면 uv, 없으면 <code>python -m venv</code>), YOLO 와 Grounding DINO 초안 모델을 이 컴퓨터에 맞는 torch 와 함께 설치한 뒤(<code>nvidia-smi</code> 가 되면 CUDA, 아니면 CPU) 라벨러를 띄웁니다. 끄는 것은 <code>./stop.sh</code>.'),
        li('It listens on <code>127.0.0.1</code>. <code>--host 0.0.0.0</code> opens it to the network: other devices type a 6-digit PIN. It is plain HTTP, so only on a network you trust.', '<code>127.0.0.1</code> 에서만 듣습니다. <code>--host 0.0.0.0</code> 은 네트워크에 열고, 다른 기기는 PIN 6자리를 넣습니다. 암호화하지 않는 HTTP라 믿는 망에서만 쓰세요.'),
        li('Python 3.10 or newer. Extras: <code>yolo</code>, <code>groundingdino</code>, <code>sam</code>, <code>sam2</code>.', '파이썬 3.10 이상. 선택 설치: <code>yolo</code>, <code>groundingdino</code>, <code>sam</code>, <code>sam2</code>.'),
        '</ul></div></div></section>',

        '<section id="next"><div class="kicker">' + t('Roadmap', '앞으로') + '</div>',
        '<h2>' + t('Boxes and demonstrations today. More next.', '상자와 시연까지 왔습니다. 다음은.') + '</h2>',
        '<div class="cols"><ul>',
        li('Box labels straight from a recording; depth pictures and 3D views in the editor.', '녹화에서 바로 상자 라벨 만들기, 편집기의 깊이 영상과 3D 화면.'),
        '</ul><ul>',
        li('Other supervised-learning datasets built from the same sessions.', '같은 세션으로 만드는 다른 지도 학습 데이터셋.'),
        '</ul></div>',
        '<p class="sub small">' + t('Version 0.0.1, not released yet: the labeler moved here from the recycling robot app in srf-examples and became a stand-alone tool.', '버전 0.0.1, 아직 릴리스 전입니다. 라벨러는 srf-examples 의 재활용 로봇 앱에서 이리로 옮겨와 독립 도구가 되었습니다.') + '</p>',
        '<div class="cta"><a class="btn primary" href="' + repoUrl('data-studio') + '" target="_blank" rel="noopener"><i class="fa-brands fa-github"></i>data-studio</a>' +
        '<span class="btn" data-path="/package/data-studio"><i class="fa-solid fa-book-open"></i>README</span>' +
        '<span class="btn" data-path="/simulator"><i class="fa-solid fa-cube"></i>' + t('Data from the simulator', '시뮬레이터로 데이터 만들기') + '</span>' +
        '<span class="btn" data-path="/tools"><i class="fa-solid fa-screwdriver-wrench"></i>' + t('All tools', '도구 전체') + '</span></div></section>',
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
  '.wrap { max-width: 1200px; margin: 0 auto; padding: 80px 40px 100px; }',
  '.kicker { font-size: 14px; font-weight: 600; color: var(--accent-text); margin-bottom: 8px; }',
  '.filmnote { max-width: 640px; margin: -26px auto 48px; font-size: 12px; line-height: 1.6; color: var(--muted); text-align: center; text-wrap: balance; } @media (max-width: 768px) { .filmnote { margin-top: -8px; } }',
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
  '.stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin-top: 18px; }',
  '.stat { background: var(--surface); border: 1px solid var(--line); border-radius: 14px; padding: 16px 18px; display: flex; flex-direction: column; gap: 4px; }',
  '.stat b { font-size: 26px; letter-spacing: -0.02em; }',
  '.stat span { font-size: 13px; color: var(--muted); }',
  '.cols { display: grid; grid-template-columns: 1fr 1fr; gap: 32px; align-items: start; }',
  '.cols > * { min-width: 0; }',
  'ul { margin: 0 0 16px; padding-left: 20px; display: flex; flex-direction: column; gap: 10px; font-size: 15px; line-height: 1.65; }',
  'ul.gap { margin-top: 18px; }',
  '.rows { display: flex; flex-direction: column; border: 1px solid var(--line); border-radius: 14px; overflow: hidden; background: var(--surface); }',
  '.row { display: grid; grid-template-columns: 300px 1fr; gap: 20px; padding: 14px 18px; border-top: 1px solid var(--line); align-items: baseline; }',
  '.row:first-child { border-top: 0; }',
  '.row p { margin: 0; font-size: 14.5px; line-height: 1.65; }',
  '.urdf { margin-top: 10px !important; padding-top: 10px; border-top: 1px dashed var(--line); font-size: 13px; color: var(--muted); display: flex; flex-wrap: wrap; align-items: center; gap: 4px 10px; } .urdf i { color: var(--accent-text); font-size: 15px; width: 18px; text-align: center; } .urdf b { color: var(--accent-text); letter-spacing: .04em; margin-right: 2px; } .mono { font-family: "JetBrains Mono", monospace; font-size: 12px; }',
  '.objgrid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 28px; }',
  '.wgrid { margin: 36px 0 12px; } .wcard h3 { margin: 16px 18px 0; } .wcard p code { display: inline; margin: 0; }',
  '.rcards, .wgrid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 16px; }',
  '.rcard, .wcard, .ocard { background: var(--surface); border: 1px solid var(--line); border-radius: 14px; overflow: hidden; }',
  '.rcard img, .wcard img, .ocard img { width: 100%; height: auto; display: block; background: #eef1ef; }',
  '.rcard .rb, .wcard { padding: 0; } .rcard .rb { padding: 12px 16px 14px; } .wcard code, .wcard p { margin: 10px 16px 0; display: block; } .wcard p { margin-bottom: 14px; font-size: 14px; color: var(--muted); } .wcard code { width: fit-content; }',
  '.rcard .rb p { margin: 8px 0 0; font-size: 14px; }',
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
  '@media (max-width: 960px) { .rcards, .wgrid, .ogrid { grid-template-columns: 1fr; } .cols, .objgrid { grid-template-columns: 1fr; } .stats { grid-template-columns: repeat(2, 1fr); } .row { grid-template-columns: 1fr; gap: 6px; } }',
  '@media (max-width: 768px) { .wrap { padding: 48px 20px 70px; } h1 { font-size: 36px; } h2 { font-size: 28px; } section { padding-top: 56px; } }',
].join('\n');
