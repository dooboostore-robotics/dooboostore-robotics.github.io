# 진짜 미로의 여섯 모습 → data/looks/   (사용: looks_real.py <지도 폴더: map.pgm · map.yaml> <surface.ply · keyframe_clouds.bin 폴더> <splats.ply>)
# 미로만 남긴다: 둘레 사무실 (사람 · 책상) 은 파일에도 안 들어간다. 축은 미로의 벽에 맞춰 돌리고 가운데를 0 으로 옮긴다
import json,os,re,struct,sys,ctypes,ctypes.util,numpy as np
from scipy.spatial import cKDTree
from scipy import ndimage
D=os.path.dirname(os.path.abspath(__file__))+'/data/looks/'; os.makedirs(D,exist_ok=True); M,G,P=sys.argv[1],sys.argv[2],sys.argv[3]
b=open(G+'/surface.ply','rb').read(); e=b.index(b'end_header\n')+11
n,m=[int(re.search(rb'element '+k+rb' (\d+)',b[:e])[1]) for k in (b'vertex',b'face')]
v=np.frombuffer(b,np.dtype([('p','<f4',3),('c','u1',3),('f','u1')]),n,e); f=np.frombuffer(b,np.dtype([('k','u1'),('i','<i4',3),('f','u1')]),m,e+16*n)
assert len(b)==e+16*n+14*m and (f['k']==3).all()
p,c=v['p'].astype(float),v['c'].astype(int)
# 미로의 네모: 파란 벽 (빨강보다 파랑이 큰 것) 을 바닥에 눕혀, 넓이가 가장 작은 네모
w=p[(c[:,2]-c[:,0]>22)&(p[:,2]>.12)&(p[:,2]<.4)][:,:2]; ij=np.floor((w-w.min(0))/.03).astype(int); n2=np.zeros(ij.max(0)+1,int); np.add.at(n2,tuple(ij.T),1); lab,_=ndimage.label(ndimage.binary_dilation(n2>=4,iterations=2)); big=np.bincount(lab[n2>=4])[1:].argmax()+1; w=w[(lab[tuple(ij.T)]==big)&(n2[tuple(ij.T)]>=4)]  # 이어진 벽 가운데 가장 큰 덩어리
# 벽이 줄로 모이는 각을 찾고, 가장 바깥의 짙은 줄을 둘레 벽으로 본다
def lines(a):
    q=w@np.array([[np.cos(a),-np.sin(a)],[np.sin(a),np.cos(a)]]); return [np.histogram(q[:,j],np.arange(q[:,j].min(),q[:,j].max()+.04,.02)) for j in (0,1)]
a=max(np.radians(np.arange(0,90,.25)),key=lambda a:sum((h.astype(float)**2).sum() for h,_ in lines(a)))
ends=lambda h,x:(lambda i:(x[i[0]],x[i[-1]+1]))(np.flatnonzero(h>.3*np.sort(h)[-4:].mean()))
E=[ends(*l) for l in lines(a)]
if E[0][1]-E[0][0]<E[1][1]-E[1][0]: a+=np.pi/2; E=[ends(*l) for l in lines(a)]
# 테두리는 벽의 새파란 기둥 (스플랫) 이 선 줄로 다시 맞춘다
b=open(P,'rb').read(); e=b.index(b'end_header\n')+11; names=re.findall(rb'property float (\S+)',b[:e]); ns=int(re.search(rb'element vertex (\d+)',b[:e])[1]); sp=np.frombuffer(b,'<f4',ns*len(names),e).reshape(ns,-1).copy(); I=lambda k:names.index(k)
C=.5+.28209479*sp[:,I(b'f_dc_0'):I(b'f_dc_0')+3]; k=(C[:,2]-C[:,0]>.42)&(sp[:,I(b'opacity')]>0)&(sp[:,2]>.08)&(sp[:,2]<.4); x=sp[k][:,:2]@np.array([[np.cos(a),-np.sin(a)],[np.sin(a),np.cos(a)]]); E0=np.array(E); x=x[(x>E0[:,0]-.1).all(1)&(x<E0[:,1]+.1).all(1)]
lo,hi=np.percentile(x,1.5,0),np.percentile(x,98.5,0); print('posts',len(x))
R=np.array([[np.cos(a),np.sin(a),0],[-np.sin(a),np.cos(a),0],[0,0,1]]); o=np.array([*(lo+hi)/2,0]); H=(hi-lo)/2+.05
print('maze m',(hi-lo).round(2),'angle',np.degrees(a).round(1))
to=lambda x:x@R.T-o; inside=lambda x:(np.abs(x[:,0])<H[0])&(np.abs(x[:,1])<H[1])&(x[:,2]>-.06)&(x[:,2]<.42)
q=to(p); k=inside(q); F=f['i'][k[f['i']].all(1)]; idx=np.cumsum(k)-1
fn=np.cross(q[F[:,1]]-q[F[:,0]],q[F[:,2]]-q[F[:,0]]); nn=np.zeros_like(q); [np.add.at(nn,F[:,j],fn) for j in range(3)]; nn/=np.maximum(np.linalg.norm(nn,axis=1,keepdims=True),1e-12)
S=lambda name,x,t:x.astype(t).tofile(D+name)
S('mesh.pos',q[k],'<f4');S('mesh.nor',nn[k],'<f4');S('mesh.rgb',v['c'][k],'u1');S('mesh.idx',idx[F],'<u4')
s=k&(v['f']==0) if len(np.unique(v['f']))>1 else k; S('surface.pos',q[s],'<f4');S('surface.rgb',v['c'][s],'u1'); print('verts',k.sum(),'faces',len(F),'measured',s.sum(),'flags',np.unique(v['f'],return_counts=True))
# 점: 장마다의 깊이 점 그대로, 색은 가장 가까운 면의 것 (점에는 색이 없다)
Z=ctypes.CDLL(ctypes.util.find_library('zstd')); Z.ZSTD_getFrameContentSize.restype=ctypes.c_ulonglong; Z.ZSTD_decompress.restype=ctypes.c_size_t
def unz(x):
    s=Z.ZSTD_getFrameContentSize(x,ctypes.c_size_t(len(x))); o=ctypes.create_string_buffer(s); assert Z.ZSTD_decompress(o,ctypes.c_size_t(s),x,ctypes.c_size_t(len(x)))==s; return o.raw
def points(x):
    _,unit,k=struct.unpack('<ffI',x[:12]); a=np.frombuffer(x,'u1',6*k,12).reshape(3,2,k).astype(np.int64); q=a[:,0]|a[:,1]<<8
    return (np.cumsum(np.where(q&1,~(q>>1),q>>1),1).astype(np.uint16).astype(np.int16)*unit).T
def rot(x,y,z,w): return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
kb=open(G+'/keyframe_clouds.bin','rb').read(); assert kb[:8]==b'SRFCLOUD'; N=struct.unpack('<I',kb[12:16])[0]; at=16; Q=[]; T=[]
for i in range(N):
    h=struct.unpack('<8dII',kb[at:at+72]); x=to(points(unz(kb[at+72:at+72+h[8]]))@rot(*h[4:8]).T+h[1:4]); at+=72+h[8]; x=x[inside(x)]; Q.append(x); T.append(np.full(len(x),float(i)))
Q=np.concatenate(Q);T=np.concatenate(T); r=np.random.default_rng(1).permutation(len(Q))[:1500000]; Q,T=Q[r],T[r]
d,j=cKDTree(q[k]).query(Q,workers=6); near=d<.06; S('points.pos',Q[near],'<f4');S('points.rgb',v['c'][k][j[near]],'u1');S('points.t',T[near],'<f4'); print('keyframes',N,'points',near.sum(),'dropped',(~near).sum())
# 2D 지도: 같은 네모를 1 cm 로 다시 떠낸다 (지도의 칸은 5 cm 그대로)
y=open(M+'/map.yaml').read(); res=float(re.search(r'resolution: (\S+)',y)[1]); ox,oy=[float(x) for x in re.search(r'origin: \[([^,]+), ([^,]+)',y).groups()]
g=open(M+'/map.pgm','rb').read(); h=re.match(rb'P5\s+(?:#.*\n)?(\d+)\s+(\d+)\s+(\d+)\s',g); W,Hh=int(h[1]),int(h[2]); im=np.frombuffer(g,'u1',W*Hh,h.end()).reshape(Hh,W)[::-1]
nx,ny=[int(round(2*x/.01)) for x in H]; X,Y=np.meshgrid((np.arange(nx)+.5)*.01-H[0],(np.arange(ny)+.5)*.01-H[1]); wp=(np.stack([X,Y,0*X],-1)+o)@R; i,j=np.floor((wp[...,0]-ox)/res).astype(int),np.floor((wp[...,1]-oy)/res).astype(int); val=im[np.clip(j,0,Hh-1),np.clip(i,0,W-1)]
S('map.bin',np.where(val<90,100,np.where(val>230,0,-1)),'i1'); json.dump(dict(w=nx,h=ny,r=.01,x=-H[0],y=-H[1],hx=H[0],hy=H[1]),open(D+'map.json','w')); print('map values',np.unique(im,return_counts=True))
# 스플랫: 미로 안의 것만, 자세와 축을 함께 돌린다
s,n=sp,ns; q=to(s[:,:3].astype(float)); big=np.exp(s[:,I(b'scale_0'):I(b'scale_0')+3]).max(1); k=inside(q)&(big<.4); qw,qx,qy,qz=s[:,I(b'rot_0'):I(b'rot_0')+4].T; cz,sz=np.cos(-a/2),np.sin(-a/2)
s[:,I(b'rot_0'):I(b'rot_0')+4]=np.stack([cz*qw-sz*qz,cz*qx-sz*qy,cz*qy+sz*qx,cz*qz+sz*qw],1); s[:,:3]=q; keep=[I(x) for x in (b'x',b'y',b'z',b'f_dc_0',b'f_dc_1',b'f_dc_2',b'opacity',b'scale_0',b'scale_1',b'scale_2',b'rot_0',b'rot_1',b'rot_2',b'rot_3')]
s=s[k][:,keep]; open(D+'splats.ply','wb').write(('ply\nformat binary_little_endian 1.0\nelement vertex %d\n'%len(s)+''.join('property float %s\n'%names[i].decode() for i in keep)+'end_header\n').encode()+s.astype('<f4').tobytes()); print('splats',n,'->',len(s),'props',len(names))
