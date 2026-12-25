# 터미널 뷰어의 화면을 0.1 초마다 HTML 로 저장한다: KEYS=[,] SEC=60 python3 tui_grab.py <폴더>/ srf_viz_tui --robot ... → <폴더>/<유닉스 ms>.html
import os, pty, select, time, sys, fcntl, termios, struct, html, signal, unicodedata, re, codecs
# minimal VT screen for FTXUI output: cursor moves, erase, SGR
cols, rows = 150, 60
def blank(): return [[(' ', None) for _ in range(cols)] for _ in range(rows)]
scr = blank(); cx = cy = 0; st = {'fg':None,'bg':None,'bold':False,'rev':False}; buf = ''
BASE = ['#1d1f21','#e0664f','#5fd7a7','#d7d75f','#5f9fd7','#c58ad7','#5fd7d7','#d0d0d0','#6c7a78','#ff8f7a','#8af0c4','#f0f08a','#8ac2f0','#e0b0f0','#8af0f0','#ffffff']
def x256(n):
    if n < 16: return BASE[n]
    if n >= 232: v = 8+(n-232)*10; return '#%02x%02x%02x' % (v,v,v)
    n -= 16; L = [0,95,135,175,215,255]; return '#%02x%02x%02x' % (L[n//36], L[n//6%6], L[n%6])
def sgr(ps):
    i = 0
    while i < len(ps):
        n = ps[i]
        if n == 0: st.update(fg=None,bg=None,bold=False,rev=False)
        elif n == 1: st['bold'] = True
        elif n == 22: st['bold'] = False
        elif n == 7: st['rev'] = True
        elif n == 27: st['rev'] = False
        elif 30 <= n <= 37: st['fg'] = BASE[n-30]
        elif 90 <= n <= 97: st['fg'] = BASE[n-82]
        elif 40 <= n <= 47: st['bg'] = BASE[n-40]
        elif 100 <= n <= 107: st['bg'] = BASE[n-92]
        elif n == 39: st['fg'] = None
        elif n == 49: st['bg'] = None
        elif n in (38, 48) and i+1 < len(ps):
            k = 'fg' if n == 38 else 'bg'
            if ps[i+1] == 5: st[k] = x256(ps[i+2]); i += 2
            else: st[k] = '#%02x%02x%02x' % tuple(ps[i+2:i+5]); i += 4
        i += 1
TOK = re.compile(r'\x1b\[([0-9;?<>=]*)[ -/]*([@-~])|\x1b[\]P_][^\x07\x1b]*(?:\x07|\x1b\\)|\x1b[()][0-9A-Za-z]|\x1b[^\[\]P_()]|[^\x1b]')
def feed(s):
    global buf, cx, cy, scr
    buf += s; pos = 0
    while pos < len(buf):
        m = TOK.match(buf, pos)
        if not m: break
        pos = m.end(); t = m.group(0)
        if m.group(2):
            f = m.group(2); raw = m.group(1)
            if raw[:1] in ('?','<','>','='): continue
            ps = [int(v) if v else 0 for v in raw.split(';')] if raw else []
            n = ps[0] if ps and ps[0] else 1
            if f == 'm': sgr(ps or [0])
            elif f in 'Hf': cy = min(rows-1, (ps[0] or 1)-1 if ps else 0); cx = min(cols-1, (ps[1] or 1)-1 if len(ps) > 1 else 0)
            elif f == 'A': cy = max(0, cy-n)
            elif f == 'B': cy = min(rows-1, cy+n)
            elif f == 'C': cx = min(cols-1, cx+n)
            elif f == 'D': cx = max(0, cx-n)
            elif f == 'G': cx = min(cols-1, n-1)
            elif f == 'J' and ps[:1] == [2]: scr = blank()
            elif f == 'K':
                for x in range(cx, cols): scr[cy][x] = (' ', None)
        elif t == '\r': cx = 0
        elif t == '\n':
            if cy == rows-1: scr.pop(0); scr.append([(' ', None) for _ in range(cols)])
            else: cy += 1
        elif t[0] != '\x1b' and t >= ' ':
            w = 2 if unicodedata.east_asian_width(t) in 'WF' else 1
            if unicodedata.combining(t) or cx >= cols: continue
            if scr[cy][cx][0] == '' and cx: scr[cy][cx-1] = (' ', scr[cy][cx-1][1])
            if w == 1 and cx+1 < cols and scr[cy][cx+1][0] == '': scr[cy][cx+1] = (' ', scr[cy][cx+1][1])
            scr[cy][cx] = (t, (st['fg'],st['bg'],st['bold'],st['rev']))
            if w == 2 and cx+1 < cols: scr[cy][cx+1] = ('', scr[cy][cx][1])
            cx += w
    buf = buf[pos:]
def dump():
    out = []
    for line in scr:
        row = ''; cur = 0; open_ = False
        for ch, s in line:
            if ch == '': continue
            if s != cur:
                if open_: row += '</span>'; open_ = False
                cur = s
                if s:
                    fg, bg, bold, rev = s
                    if rev: fg, bg = (bg or '#0d1117'), (fg or '#c9d1d9')
                    css = (['color:'+fg] if fg else []) + (['background:'+bg] if bg else []) + (['font-weight:700'] if bold else [])
                    if css: row += '<span style="' + ';'.join(css) + '">'; open_ = True
            o = ord(ch[0])
            if unicodedata.east_asian_width(ch[0]) in 'WF': row += '<i class=w>' + html.escape(ch) + '</i>'
            elif o > 127 and not 0x2500 <= o <= 0x257f: row += '<i>' + html.escape(ch) + '</i>'
            else: row += html.escape(ch)
        if open_: row += '</span>'
        out.append(row.rstrip())
    return '\n'.join(out).rstrip()
# usage: tui.py OUTPREFIX BIN [args] ; steps come from env STEPS="name:keys|name:keys"
prefix, argv = sys.argv[1], sys.argv[2:]
KEYS = {'ENTER':'\r','ESC':'\x1b','UP':'\x1b[A','DOWN':'\x1b[B','RIGHT':'\x1b[C','LEFT':'\x1b[D'}
pid, fd = pty.fork()
if pid == 0:
    os.environ.update(TERM='xterm-256color', COLORTERM='truecolor', COLUMNS=str(cols), LINES=str(rows)); os.execv(argv[0], argv)
fcntl.ioctl(fd, termios.TIOCSWINSZ, struct.pack('HHHH', rows, cols, 0, 0)); os.kill(pid, signal.SIGWINCH)
dec = codecs.getincrementaldecoder('utf-8')('replace')
def pump(sec):
    end = time.time()+sec
    while time.time() < end:
        r,_,_ = select.select([fd],[],[],0.05)
        if r:
            try: feed(dec.decode(os.read(fd, 65536)))
            except OSError: return
try:
    pump(4)
    for k in filter(None, os.environ.get('KEYS','').split(',')): os.write(fd, KEYS.get(k, k).encode()); pump(.7)
    end = time.time()+float(os.environ.get('SEC','5'))
    while time.time() < end:
        pump(.1); open(prefix+str(int(time.time()*1000))+'.html','w').write(dump())
finally:
    os.kill(pid, 9); os.waitpid(pid, 0)
# self-check of the parser
scr = blank(); cx = cy = 0; buf = ''; feed('\x1b[2;3H\x1b[31;1mhi\x1b[0m')
assert scr[1][2][0] == 'h' and scr[1][2][1][0] == BASE[1] and scr[1][3][0] == 'i'
