import { t } from '@/utils/lang';

// 흐름 그림 조각 (n 상자 · a 화살표 · flow 한 줄 · col 세로 묶음) 은 시뮬레이터 페이지도 쓴다.
// 메시지 하나가 다른 로봇까지 가는 길. 내용 · 숫자는 srf-engine main 의 docs/peer-network.md · clock-sync.md 기준.
type L = [string, string];
export const n = (title: string | L, sub: L = ['', ''], cls = '') =>
  '<div class="fn ' + cls + '"><b>' + (typeof title === 'string' ? title : t(title[0], title[1])) + '</b>' + (sub[0] ? '<span>' + t(sub[0], sub[1]) + '</span>' : '') + '</div>';
export const a = (label: L = ['', ''], cls = '') => '<div class="ar ' + cls + '">' + (label[0] ? '<span>' + t(label[0], label[1]) + '</span>' : '') + '</div>';
export const flow = (...x: string[]) => '<div class="flow">' + x.join('') + '</div>';
export const col = (...x: string[]) => '<div class="fcol">' + x.join('') + '</div>';
export const grid = (...x: string[]) => '<div class="fcol fgrid">' + x.join('') + '</div>';
const part = (h: L, p: L, art: string, note: L) =>
  '<div class="np"><h3>' + t(h[0], h[1]) + '</h3><p>' + t(p[0], p[1]) + '</p><div class="na">' + art + '</div><small>' + t(note[0], note[1]) + '</small></div>';

const seq = (rows: Array<[string, string, L]>) => '<div class="seq"><b>' + t('laptop', '노트북') + '</b><i></i><b>' + t('robot', '로봇') + '</b>' +
  rows.map(([dir, name, what]) => '<div class="sm ' + dir + '"><code>' + name + '</code><span>' + t(what[0], what[1]) + '</span></div>').join('') + '</div>';

const bar = (name: L, ms: number, shown: string, hz: string, cls = '') =>
  '<div class="br ' + cls + '"><span>' + t(name[0], name[1]) + '</span><div><i style="width:' + (ms / 789 * 100).toFixed(1) + '%"></i></div><b>' + shown + ' ms</b><em>' + hz + ' Hz</em></div>';
const size = (name: L, pct: number) => '<div class="sz"><b>' + pct + '%</b><div><i style="width:' + pct + '%"></i></div><span>' + t(name[0], name[1]) + '</span></div>';

export const netHtml = () => '<section id="network"><div class="kicker">' + t('Inside the network', '네트워크 안쪽') + '</div>' +
  '<h2>' + t('How one message reaches another robot.', '메시지 하나가 다른 로봇까지 가는 길.') + '</h2>' +

  part(['If nobody listens, nothing leaves', '듣는 쪽이 없으면 보내지 않습니다'],
    ['A camera nobody watches costs no network traffic. When someone does, the message is encoded once and shared by everyone.', '아무도 안 보는 카메라는 네트워크를 쓰지 않습니다. 보는 쪽이 생기면 한 번만 인코딩해 모두가 나눠 씁니다.'],
    flow(n('publish()', ['a node on the robot', '로봇의 노드']), a(),
      col(n(['Same process', '같은 프로세스'], ['handed over by pointer, no copy', '포인터로 전달, 복사 없음'], 'on'),
        n(['Another App listens', '다른 App 이 구독 중'], ['encode once → compress', '한 번 인코딩 → 압축'], 'on'),
        n(['Nobody listens', '구독자 없음'], ['not even encoded', '인코딩도 안 함'], 'dim')), a(),
      col(n(['laptop', '노트북'], ['same frame', '같은 프레임']), n(['robot 2', '로봇 2'], ['same frame', '같은 프레임']))),
    ['Latched topics (map, robot model) are remembered and sent the moment someone subscribes.', '지도·로봇 모델 같은 latched 토픽은 기억해 두었다가, 누가 구독하는 순간 보냅니다.']) +

  part(['The robot\'s Wi-Fi carries it once', '로봇의 Wi-Fi 는 한 번만 씁니다'],
    ['Connect one PC to the robot and the rest to that PC. It passes frames on as they came, and drops a copy that arrives by a second road.', 'PC 한 대만 로봇에 붙이고 나머지는 그 PC 에 붙이세요. 받은 프레임을 그대로 넘기고, 다른 길로 또 온 사본은 버립니다.'],
    flow(n(['robot', '로봇'], ['origin 7f3a · seq 7', 'origin 7f3a · seq 7'], 'on'), a(['Wi-Fi, once', 'Wi-Fi, 한 번']), n('PC', ['relay = true', 'relay = true'], 'on'), a(['wired', '유선']),
      col(n(['viewer', '뷰어']), n(['recorder', '녹화']), n(['AI server', 'AI 서버']))),
    ['Services and actions take the same road, up to 8 hops, to the nearest owner. <code>relay</code> is off until you turn it on.', '서비스와 액션도 같은 길로 가장 가까운 주인까지, 최대 8 홉을 갑니다. <code>relay</code> 는 켜야 동작합니다.']) +

  part(['One hub, robots kept apart', '허브 하나, 로봇끼리는 따로'],
    ['With several robots on one hub, one robot\'s <code>cmd_vel</code> must not drive another. Name who may talk to everyone; the rest stay separate.', '로봇 여럿이 허브 하나에 붙으면, 한 로봇의 <code>cmd_vel</code> 이 다른 로봇을 몰면 안 됩니다. 모두와 말할 App 만 적으면 나머지는 갈라집니다.'],
    flow(col(n(['robot 1', '로봇 1']), n(['robot 2', '로봇 2'])), a(['robot ↔ robot blocked', '로봇 ↔ 로봇 막음'], 'two'), n('router', ['relay_filter = {"viz"}', 'relay_filter = {"viz"}'], 'on'), a(['passes', '통과'], 'two'), n('viz', ['sees and drives all of them', '모두 보고 모두 조종'])),
    ['One line runs it: <code>srf app run router --relay-filter viz</code>. It picks routes; it is not a security feature.', '한 줄이면 됩니다: <code>srf app run router --relay-filter viz</code>. 길을 고르는 기능이지 보안 기능은 아닙니다.']) +

  part(['Point clouds at 10 Hz on a slow link', '느린 회선에서도 점구름 10 Hz'],
    ['Clouds and raw images shrink to about half and come back bit for bit. On by default.', '점구름과 원본 영상을 절반쯤으로 줄였다가 비트 하나 틀리지 않게 되돌립니다. 기본으로 켜져 있습니다.'],
    '<div class="brs">' + bar(['no compression', '압축 없음'], 789, '789', '6.7') + bar(['zlib, before', '예전 zlib'], 258, '258', '7.2') + bar(['now', '지금'], 118, '96–118', '10', 'on') + '</div>' +
    '<div class="szs">' + size(['point cloud', '점구름'], 52) + size(['depth image', '깊이 영상'], 41) + size(['colour image', '컬러 영상'], 54) + '</div>',
    ['Top: median time from publish to callback for a 3.7 MB cloud over a 200 Mbit/s link. Bottom: size after compression. Real D435 data tiled to 640 × 360, one busy PC. On a link faster than about 700 Mbit/s it costs some 20 ms per cloud instead; <code>compression_level = 0</code> turns it off.', '위: 3.7 MB 점구름이 200 Mbit/s 회선에서 발행부터 콜백까지 걸린 시간의 중앙값. 아래: 압축 뒤 크기. 실제 D435 데이터를 640 × 360 으로 이어 붙여, 바쁜 PC 한 대에서 쟀습니다. 약 700 Mbit/s 보다 빠른 회선에서는 오히려 점구름마다 20 ms 쯤 더 걸리며, <code>compression_level = 0</code> 으로 끕니다.']) +

  part(['On Wi-Fi, commands go before pictures', 'Wi-Fi 에서는 명령을 영상보다 먼저'],
    ['Turn on <code>fragment_threshold</code> and large frames are cut into pieces and wait in a queue of their own. Everything small goes first, then one piece, then the small ones again.', '<code>fragment_threshold</code> 를 켜면 큰 프레임은 조각나서 따로 줄을 섭니다. 작은 것을 모두 보낸 뒤 한 조각만 보내고, 다시 작은 것부터 봅니다.'],
    '<div class="qs"><div><b>' + t('small', '작은 것') + '</b><p><i class="c">cmd_vel</i><i class="c">odom</i><i class="c">tf</i></p></div><div><b>' + t('large', '큰 것') + '</b><p>' + '<i>64 KiB</i>'.repeat(5) + '</p></div>' +
    '<div class="ql"><b>' + t('on the wire', '회선 위') + '</b><p><i class="c">cmd_vel</i><i class="c">odom</i><i class="c">tf</i><i>64 KiB</i><i class="c">cmd_vel</i><i>64 KiB</i><i class="c">cmd_vel</i><i>64 KiB</i></p></div></div>',
    ['With a camera at 10 fps on a 100 Mbit/s link, the slowest 1% of command round trips went from 87 to 30 ms, while the median rose from 0.15 to 19 ms. So it is off by default; turn it on for a robot on Wi-Fi. Old velocity commands never pile up, only the latest waits.', '100 Mbit/s 회선에 카메라 10 fps 를 함께 보낼 때, 명령 왕복의 가장 느린 1% 는 87 → 30 ms 로 줄고 중앙값은 0.15 → 19 ms 로 늘었습니다. 그래서 기본은 꺼져 있고, Wi-Fi 로 쓰는 로봇에서 켭니다. 속도 명령은 쌓이지 않고 마지막 것만 기다립니다.']) +

  part(['The token never leaves the robot', '토큰은 회선에 나오지 않습니다'],
    ['Each side sends a fresh random number and proves it knows the token. An App in the middle cannot change or forge a command.', '양쪽이 새 난수를 보내고, 토큰을 안다는 것만 증명합니다. 가운데 낀 App 은 명령을 바꾸거나 지어낼 수 없습니다.'],
    seq([['both', '__hello', ['version, a fresh random number', '버전, 새 난수']], ['r', '__auth', ['proof made from the token', '토큰으로 만든 증명']], ['l', '__auth', ['its proof back, only if yours was right', '맞았을 때만 자기 증명을 돌려줌']],
      ['both', '__subscribe', ['what I want, what I offer', '받고 싶은 것, 줄 수 있는 것']], ['l', 'map · robot_description', ['the latest values, at once', '마지막 값을 바로']]]),
    ['Tokens are optional. Not covered: nothing is encrypted, and camera images and point clouds carry no tag, so on a shared network run it over WireGuard, Tailscale or SSH.', '토큰은 선택입니다. 막지 못하는 것: 내용은 암호화하지 않고, 카메라 영상과 점구름에는 위조 방지 표시가 없습니다. 공용 망에서는 WireGuard·Tailscale·SSH 위에서 쓰세요.']) +

  part(['It knows when two clocks disagree', '시계가 어긋나면 알려 줍니다'],
    ['Every 2 seconds each link measures how far apart the two clocks are, so a late command is late on any PC.', '연결마다 2 초에 한 번 두 시계의 차이를 잽니다. 그래서 늦은 명령은 어느 PC 에서나 늦은 명령입니다.'],
    flow(n(['laptop', '노트북'], ['sends t0 · gets it back t3', '보냄 t0 · 돌려받음 t3']), a(['ping / pong', 'ping / pong'], 'two'), n(['robot', '로봇'], ['arrives t1 · answers t2', '도착 t1 · 답함 t2']), a(), n(['+1.23 s (±4 ms)', '+1.23 s (±4 ms)'], ['shown in every viewer', '모든 뷰어에 표시'], 'on')),
    ['Median error on one PC with a shifted clock and an emulated link: 0.5 ms on an idle 3–8 ms link, about 100 ms when the link is overloaded, and the viewer shows that uncertainty. SRF only tells you; chrony sets the clock.', '시계를 일부러 옮기고 회선을 흉내 낸 PC 한 대에서 잰 오차의 중앙값: 한가한 3~8 ms 회선에서 0.5 ms, 회선이 넘치면 100 ms 쯤이고 그 불확실도도 함께 보여 줍니다. SRF 는 알려 주기만 하고, 시계는 chrony 가 맞춥니다.']) +
  '</section>';

export const FLOW_STYLE = [
  '.na { margin-top: 24px; padding: 32px; border-radius: 24px; background: var(--surface); }',
  '.fn { overflow-wrap: anywhere; } .flow { display: flex; align-items: center; } .fcol { flex: 1.3; display: flex; flex-direction: column; gap: 12px; min-width: 0; } .fn { flex: 1; min-width: 0; display: flex; flex-direction: column; justify-content: center; gap: 4px; padding: 16px 12px; border-radius: 14px; border: 1px solid var(--line); text-align: center; } .fcol .fn { flex: none; }',
  '.fn b { font-size: 16px; font-weight: 600; color: var(--text-strong); } .fn > span { font-size: 13px; line-height: 1.4; color: var(--muted); overflow-wrap: anywhere; } .fn.on { background: var(--accent-soft); border-color: var(--accent); } .fn.on > span { color: var(--accent-text); } .fn.dim { border-style: dashed; opacity: .6; }',
  '.ar { position: relative; flex: 0 0 112px; height: 48px; } .ar::before { content: ""; position: absolute; left: 10px; right: 10px; top: 50%; border-top: 2px solid var(--accent-text); } .ar::after, .ar.two > span::before { content: ""; position: absolute; right: 10px; top: 50%; width: 8px; height: 8px; border: solid var(--accent-text); border-width: 2px 2px 0 0; transform: translateY(-3px) rotate(45deg); } .ar.two > span::before { right: auto; left: 10px; top: 24px; transform: translateY(-3px) rotate(225deg); } .ar > span { position: absolute; inset: 0; font-size: 12px; line-height: 1.3; text-align: center; color: var(--muted); } .ar > span > span { position: absolute; left: 0; right: 0; bottom: 30px; }',
  '.fgrid { flex: 2.6; display: grid; grid-template-columns: 1fr 1fr; }',
  '@media (max-width: 768px) { .fgrid { grid-template-columns: 1fr; } .na { padding: 20px 16px; border-radius: 18px; } .flow { flex-direction: column; align-items: stretch; } .ar { flex: 0 0 48px; height: 48px; } .ar::before { left: 50%; right: auto; top: 6px; bottom: 6px; border-top: 0; border-left: 2px solid var(--accent-text); } .ar::after { left: 50%; right: auto; top: auto; bottom: 7px; transform: translateX(-3px) rotate(135deg); } .ar.two > span::before { left: 50%; top: 7px; transform: translateX(-3px) rotate(-45deg); } .ar > span > span { left: calc(50% + 14px); right: 0; bottom: auto; top: 16px; text-align: left; } }',
].join('\n');

export const NET_STYLE = FLOW_STYLE + [
  '.np { padding: 56px 0 0; } .np h3 { margin: 0 0 8px; font-size: 28px; font-weight: 600; letter-spacing: -.02em; line-height: 1.2; color: var(--text-strong); } .np p { margin: 0; max-width: 720px; font-size: 17px; line-height: 1.6; }',
  '.np > small { display: block; max-width: 860px; margin-top: 14px; font-size: 13px; line-height: 1.6; color: var(--muted); }',
  '.brs, .qs { display: grid; gap: 14px; } .br { display: grid; grid-template-columns: 120px 1fr 90px 64px; align-items: center; gap: 14px; font-size: 14px; font-variant-numeric: tabular-nums; } .br b { text-align: right; font-weight: 600; } .br em { font-style: normal; color: var(--muted); text-align: right; } .br i, .sz i { display: block; height: 14px; border-radius: 4px; background: var(--line); } .br.on i { background: var(--accent-text); } .br.on b, .br.on em { color: var(--accent-text); }',
  '.szs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 32px; margin-top: 36px; padding-top: 28px; border-top: 1px solid var(--line); } .sz b { font-size: 32px; font-weight: 600; letter-spacing: -.02em; } .sz div { margin: 8px 0; border-radius: 4px; background: var(--surface-2); } .sz i { background: var(--accent-text); } .sz span { font-size: 14px; color: var(--muted); }',
  '.qs > div { display: grid; grid-template-columns: 96px 1fr; align-items: center; gap: 12px; } .qs b { font-size: 14px; font-weight: 600; } .qs p { display: flex; flex-wrap: wrap; gap: 6px; max-width: none; } .qs i { padding: 8px 14px; border-radius: 8px; background: var(--surface-2); font: 500 12px/1.4 "JetBrains Mono", monospace; color: var(--muted); } .qs i.c { padding: 8px 10px; background: var(--accent-soft); color: var(--accent-text); } .ql { padding-top: 14px; border-top: 1px solid var(--line); }',
  '.seq { display: grid; grid-template-columns: 1fr 1fr; max-width: 640px; margin: 0 auto; } .seq > b { font-size: 16px; font-weight: 600; } .seq > b:nth-of-type(2) { text-align: right; } .seq > i { display: none; } .sm { grid-column: 1 / -1; position: relative; padding: 16px 12px 10px; border: solid var(--line); border-width: 0 2px; text-align: center; } .sm code { background: none; padding: 0; font-size: 13px; } .sm > span { display: block; font-size: 13px; color: var(--muted); }',
  '.sm::before { content: ""; position: absolute; left: 6px; right: 6px; bottom: 0; border-top: 2px solid var(--accent-text); } .sm.r::after, .sm.both::after, .sm.l > code::after, .sm.both > code::after { content: ""; position: absolute; bottom: -4px; width: 8px; height: 8px; border: solid var(--accent-text); border-width: 2px 2px 0 0; } .sm.r::after, .sm.both::after { right: 6px; transform: rotate(45deg); } .sm.l > code::after, .sm.both > code::after { left: 6px; transform: rotate(225deg); }',
  '@media (max-width: 768px) { .np { padding-top: 48px; } .np h3 { font-size: 24px; } .np p { font-size: 16px; } .br { grid-template-columns: 1fr auto auto; gap: 4px 12px; } .br > div { grid-column: 1 / -1; grid-row: 2; } .szs { gap: 14px; } .sz b { font-size: 24px; } .sz span { font-size: 12px; } .qs > div { grid-template-columns: 1fr; gap: 8px; } }',
].join('\n');
