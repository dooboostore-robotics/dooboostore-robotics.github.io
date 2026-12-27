# asm.py <폴더> <배속> <out.mp4> [시작 끝 (초)]: 찍힌 때 (파일 이름 ms) 대로 30 fps 로
import os,subprocess,sys
d,k,out=sys.argv[1],float(sys.argv[2]),sys.argv[3]; f=sorted(int(x[:-4]) for x in os.listdir(d) if x.endswith('.jpg'))
a,b=(float(sys.argv[4]),float(sys.argv[5])) if len(sys.argv)>5 else (0,(f[-1]-f[0])/1000)
t=f[0]+a*1000; i=0; L=[]
while t<=f[0]+b*1000:
    while i+1<len(f) and f[i+1]<=t: i+=1
    L.append(f"file '{os.path.abspath(d)}/{f[i]}.jpg'\nduration {1/30:.6f}\n"); t+=1000/30*k
open(d+'/list.txt','w').write(''.join(L))
subprocess.run(['ffmpeg','-nostdin','-v','error','-y','-f','concat','-safe','0','-i',d+'/list.txt','-r','30','-c:v','libx264','-crf',os.environ.get('CRF','22'),'-preset','slow','-pix_fmt','yuv420p','-movflags','+faststart',out],check=True)
print(out,len(L)/30,'s',os.path.getsize(out)//1024,'KB',len(f)/((f[-1]-f[0])/1000),'fps in')
