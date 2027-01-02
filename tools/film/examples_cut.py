# 예제 페이지의 영상: 찍은 그림 (<밀리초>.jpg) 을 장면으로 자르고 이어 붙인다. python3 examples_cut.py <촬영 폴더> [영상 …] → <촬영 폴더>/cut/out/<이름>{,-m}.{mp4,jpg}
import glob,os,subprocess,sys
from concurrent.futures import ThreadPoolExecutor as Pool
S=os.path.abspath(sys.argv[1])+'/';C=S+'cut/';A=os.path.dirname(os.path.abspath(__file__))+'/../../assets/'
os.makedirs(C+'out',exist_ok=True)
def ff(*a): subprocess.run(['ffmpeg','-v','error','-y',*map(str,a)],check=True)
# 이름: (폴더, 시작 s, 끝 s, 배속, 휴대폰 가운데 x)
SHOTS={
 'stand':('dance/f',5.3,10.2,1.6,960),'wave':('dance/f',11.1,18.5,2,960),'disco':('dance/f',24.5,40.0,2,960),
 'walk':('pick/f',5.0,34.0,10,900),'take':('pick/f',38.5,52.4,4,760),'stow':('pick/f',56.0,72.5,4.2,900),
 'fleet':('fleet/f',10.5,56.0,4,960),'hand':('hand/f',1.5,31.0,2.8,None),'default':('default/f',6.5,45.0,3.6,940),
 'town1':('town/f',8.0,23.0,3,960),'town2':('town/web',1.0,44.0,5.5,960),
 # 예고편에만
 't-stand':('dance/f',5.5,8.5,1.5,960),'t-take':('pick/f',44.0,51.0,3.2,760),'t-hand':('hand/f',18.5,24.0,3.6,None),'t-fleet':('fleet/f',27.0,32.5,4.5,960),'t-default':('default/f',9.5,14.0,4,940),
 't-town1':('town/f',13.0,16.5,3.4,960),'t-town2':('town/web',8.0,28.0,15,960),'t-disco':('dance/f',29.0,33.0,2.1,960)}
def shot(name):
    d,a,b,speed,cx=SHOTS[name];files=sorted(glob.glob(S+d+'/[0-9]*.jpg'));t=[int(os.path.basename(f)[:-4])/1000 for f in files];zero=t[0] if t[0]>1e6 else 0
    use=[(f,x-zero) for f,x in zip(files,t) if a<=x-zero<=b]
    with open(C+name+'.txt','w') as o:
        for (f,x),(_,y) in zip(use,use[1:]): o.write(f"file '{f}'\nduration {(y-x)/speed:.5f}\n")
    pre='scale=1920:-2,crop=1920:960:0:117,' if 'web' in d else ''
    phone=f'crop=800:960:{cx-400}:0,scale=900:1080' if cx else 'split[a][b];[a]crop=800:480:1120:130,scale=900:540[l];[b]crop=800:480:240:150,scale=900:540[f];[l][f]vstack'
    ff('-f','concat','-safe','0','-i',C+name+'.txt','-filter_complex',f'[0]fps=30,{pre}setsar=1,format=yuv420p,split[p][q];[q]{phone}[m]','-map','[p]','-crf','12','-preset','veryfast',C+name+'.mp4','-map','[m]','-crf','12','-preset','veryfast',C+name+'-m.mp4')
def old(name,src,a,b,speed=1):
    for m in ('','-m'): ff('-ss',a,'-to',b,'-i',A+src+m+'.mp4','-an','-vf',f'setpts=(PTS-STARTPTS)/{speed},fps=30,setsar=1,format=yuv420p,scale={"1920:960" if not m else "900:1080"}','-crf','12','-preset','veryfast',C+name+m+'.mp4')
OLD=[('o-scan','viz/scan',0.3,8.2,2.7),('o-start','lib/start',4.4,7.0,1.5),('o-openarm','lib/openarm',9.8,12.2,1.7),('o-snake','lib/snake-formation',3.4,5.4,1.7),('o-phone','lib/openarm-phone',7.6,9.2,1.5),('o-arm','lib/motion-arm',5.6,7.3,1.7),('o-rooms','learn/rooms',4.6,8.0,3.2),('o-swarm','lib/swarm-show',1.0,5.0,1.1)]
FILMS={'chameleon-show':(['stand','wave','disco','walk','take','stow'],31,'stow',-0.3),'fleet':(['fleet'],32,'fleet',4.5),'hand':(['hand'],31,'hand',-1),'default-maze':(['default'],31,'default',1.5),'town-map':(['town1','town2'],40,'town2',-0.4),
 'examples':(['o-scan','t-stand','o-start','t-take','o-openarm','t-hand','o-snake','t-fleet','t-default','o-phone','o-arm','t-town1','t-town2','o-rooms','t-disco','o-swarm'],32,'t-stand',-0.4)}
def length(f): return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f]))
def film(x):
    name,m=x;parts,crf,still,at=FILMS[name];ins=[y for p in parts for y in ('-i',C+p+m+'.mp4')];T=sum(length(C+p+m+'.mp4') for p in parts);n=len(parts);end=0.5 if name=='examples' else 0.25
    ff(*ins,'-filter_complex',''.join(f'[{i}:v]' for i in range(n))+f'concat=n={n}:v=1[c];[c]fade=in:d={end},fade=out:st={T-end:.3f}:d={end}[v]','-map','[v]','-an','-crf',crf+(1 if m else 0),'-preset','slow','-pix_fmt','yuv420p','-movflags','+faststart',C+'out/'+name+m+'.mp4')
    L=length(C+still+m+'.mp4');ff('-ss',at if at>=0 else L+at,'-i',C+still+m+'.mp4','-frames:v',1,'-update',1,'-q:v',4,C+'out/'+name+m+'.jpg');return f'{name+m} {T:.1f}s {os.path.getsize(C+"out/"+name+m+".mp4")/1e6:.1f}MB'
only=sys.argv[2:]
with Pool(2) as p:
    need={q for n,f in FILMS.items() if not only or n in only for q in f[0]+[f[2]]}
    list(p.map(shot,[s for s in SHOTS if s in need]));list(p.map(lambda o:old(*o),[o for o in OLD if o[0] in need]))
    print('\n'.join(p.map(film,[(n,m) for n in FILMS if not only or n in only for m in ('','-m')])))
