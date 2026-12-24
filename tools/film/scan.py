# 손에 든 카메라로 걸으며 만든 3D 지도 → data/scan.*  (사용: scan.py <지도 폴더: surface.ply + keyframe_clouds.bin>)
# 면의 점마다 "처음 본 시각" 을 붙인다: 그 자리를 처음 담은 keyframe 의 시각. 채운 면은 가장 가까운 본 자리의 것
import ctypes,ctypes.util,json,os,re,struct,sys,numpy as np
from scipy.spatial import cKDTree
M=sys.argv[1]+'/'; D=os.path.dirname(os.path.abspath(__file__))+'/data/'
b=open(M+'surface.ply','rb').read(); e=b.index(b'end_header\n')+11
n,m=[int(re.search(rb'element '+k+rb' (\d+)',b[:e])[1]) for k in (b'vertex',b'face')]
v=np.frombuffer(b,np.dtype([('p','<f4',3),('c','u1',3),('f','u1')]),n,e); f=np.frombuffer(b,np.dtype([('k','u1'),('i','<i4',3),('f','u1')]),m,e+16*n)
assert len(b)==e+16*n+14*m and (f['k']==3).all()
Z=ctypes.CDLL(ctypes.util.find_library('zstd')); Z.ZSTD_getFrameContentSize.restype=ctypes.c_ulonglong; Z.ZSTD_decompress.restype=ctypes.c_size_t
def unz(x):
    s=Z.ZSTD_getFrameContentSize(x,ctypes.c_size_t(len(x))); o=ctypes.create_string_buffer(s)
    assert Z.ZSTD_decompress(o,ctypes.c_size_t(s),x,ctypes.c_size_t(len(x)))==s; return o.raw
def points(x):
    _,unit,k=struct.unpack('<ffI',x[:12]); a=np.frombuffer(x,'u1',6*k,12).reshape(3,2,k).astype(np.int64); q=a[:,0]|a[:,1]<<8
    return (np.cumsum(np.where(q&1,~(q>>1),q>>1),1).astype(np.uint16).astype(np.int16)*unit).T
def rot(x,y,z,w): return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
k=open(M+'keyframe_clouds.bin','rb').read(); assert k[:8]==b'SRFCLOUD'; N=struct.unpack('<I',k[12:16])[0]; at=16; pose=[]; P=[]; S=[]; total=0
for i in range(N):
    h=struct.unpack('<8dII',k[at:at+72]); R=rot(*h[4:8]); q=points(unz(k[at+72:at+72+h[8]])); at+=72+h[8]; total+=len(q)
    q=q@R.T+h[1:4]; u,j=np.unique(np.floor(q/.04).astype(np.int32),axis=0,return_index=True); P.append(q[j].astype('f4')); S.append(np.full(len(j),h[0])); pose.append([h[0],*h[1:4],*R[:,0],*R[:,1],*R[:,2]])
P=np.concatenate(P); S=np.concatenate(S); t0=S.min(); o=np.argsort(S,kind='stable'); P,S=P[o],S[o]-t0
_,j=np.unique(np.floor(P/.04).astype(np.int32),axis=0,return_index=True)
d,i=cKDTree(P[j]).query(v['p'],workers=8); T=S[j][i]
v['p'].astype('<f4').tofile(D+'scan.pos'); v['c'].tofile(D+'scan.col'); T.astype('<f4').tofile(D+'scan.t'); f['i'].astype('<u4').tofile(D+'scan.idx')
pose=sorted(pose); json.dump(dict(pose=[[round(p[0]-t0,2)]+[round(x,4) for x in p[1:]] for p in pose],points=total),open(D+'scan.json','w'))
print('keyframes',N,'seconds',round(pose[-1][0]-t0,1),'points',total,'verts',n,'near<5cm',(d<.05).mean().round(3),'z',np.percentile([p[3] for p in pose],[0,50,100]).round(2), 'walk m',round(sum(np.hypot(b[1]-a[1],b[2]-a[2]) for a,b in zip(pose,pose[1:])),1))
