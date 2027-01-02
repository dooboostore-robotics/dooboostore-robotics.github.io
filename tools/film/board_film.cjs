// 학습 보드 (srf-gym) 의 실제 화면을 어두운 바탕으로 찍는다. 탭을 누르고 굴리는 것은 이 스크립트가 하고, 화면에 덧그리는 것은 없다
// 보드를 먼저 켠다: srf-examples examples/<앱>/ml 의 ./run-training-board.sh <과제>
// node board_film.cjs <http://주소> W H 배율 out.mp4          영상
// node board_film.cjs <http://주소> W H 배율 - 2,8,17 <폴더>   그 초의 그림만
const fs = require('fs'), path = require('path'), cp = require('child_process'), NM = path.join(__dirname, '../../node_modules/.pnpm/');
const { chromium } = require(path.join(NM, fs.readdirSync(NM).find(d => d.startsWith('playwright@')), 'node_modules/playwright'));
const [, , url, w, h, scale, out, ts, dir] = process.argv, W = +w, H = +h, FPS = 30;
const ease = x => x * x * x * (x * (6 * x - 15) + 10);
// [누를 탭, 켤 run (몇 번째), 머무는 초, [굴려 갈 카드의 제목, 굴리는 초, 머무는 초]]
const SHOTS = [
  ['Overview', 0, 1.6, ['by situation', 1.5, 2.2]],
  ['Skill', 0, 1.8, ['where it works', 1.2, 1.9]],
  ['Learning', 0, 1.2, ['How an episode ends', 1.2, 1.6]],
  ['Health', 0, 2.6],
  ['Compare', 1, 1.6, ['over training', 1.2, 1.9]],
];
(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  try {
    const p = await (await b.newContext({ viewport: { width: W / scale, height: H / scale }, deviceScaleFactor: +scale, colorScheme: 'dark', locale: 'en-US' })).newPage();
    await p.goto(url + '/?lang=en&tab=overview'); await p.waitForTimeout(3000);
    const ff = ts ? null : cp.spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-r', String(FPS), '-i', '-', '-an', '-c:v', 'libx264', '-preset', 'slow', '-crf', process.env.CRF || '24', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    const want = ts ? new Set(ts.split(',').map(t => Math.round(+t * FPS))) : null;
    let n = 0, last;
    const shoot = async fresh => {
      if (want ? want.has(n) : fresh || !last) last = await p.screenshot({ type: 'jpeg', quality: 95 });
      if (want?.has(n)) fs.writeFileSync(path.join(dir, 'b-' + W + '-' + (n / FPS).toFixed(1) + '.jpg'), last);
      if (ff && !ff.stdin.write(last)) await new Promise(r => ff.stdin.once('drain', r));
      n++;
    };
    const hold = async s => { for (let k = 0; k < Math.round(s * FPS); k++) await shoot(k === 0); };
    const go = async (to, s) => { const from = await p.evaluate(() => scrollY), N = Math.round(s * FPS); for (let k = 1; k <= N; k++) { await p.evaluate(y => scrollTo(0, y), from + (to - from) * ease(k / N)); await shoot(true); } };
    for (const [tab, run, stay, roll] of SHOTS) {
      if (run) await p.locator('run-list input[type=checkbox]').nth(run).check({ force: true });
      if (n) await p.getByRole('tab', { name: tab, exact: true }).click();
      await p.evaluate(() => document.activeElement?.blur()); await p.mouse.move(0, 0);
      await p.waitForTimeout(700);
      // 폰 배치는 run 목록이 위에 있다: 첫 화면만 맨 위에서 시작하고, 다음부터는 탭이 맨 위에 붙은 자리에서
      if (n) await p.evaluate(() => scrollTo(0, innerWidth <= 900 ? document.querySelector('run-view').getBoundingClientRect().top + scrollY : 0));
      await hold(stay);
      if (!roll) continue;
      const y = await p.evaluate(words => { const card = [...document.querySelectorAll('chart-card')].find(c => c.textContent.includes(words)), bar = document.querySelector('run-view > .bar'); return card.getBoundingClientRect().top + scrollY - bar.offsetHeight - 8; }, roll[0]);
      await go(y, roll[1]); await hold(roll[2] / 2);
      // 폰에서 넘치는 표는 손으로 밀듯이 끝까지 민다
      const wide = await p.evaluateHandle(words => [...document.querySelectorAll('chart-card')].find(c => c.textContent.includes(words)).querySelector('.scroll'), roll[0]);
      const over = await wide.evaluate(e => e ? e.scrollWidth - e.clientWidth : 0);
      if (over > 8) for (let k = 1; k <= 1.2 * FPS; k++) { await wide.evaluate((e, x) => { e.scrollLeft = x; }, over * ease(k / (1.2 * FPS))); await shoot(true); }
      await hold(roll[2] / 2);
    }
    if (ff) { ff.stdin.end(); await new Promise(r => ff.on('close', r)); console.log(out, n / FPS + ' s', fs.statSync(out).size); } else console.log(n / FPS + ' s');
  } finally { await b.close(); }
})();
