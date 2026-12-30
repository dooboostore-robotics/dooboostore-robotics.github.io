import os,struct,numpy as np,xml.etree.ElementTree as ET
H=os.path.dirname(os.path.abspath(__file__)); B=H+'/../../../srf-examples/examples/rl_recycling/engine/description/rl_recycling_description/'
r=ET.parse(B+'urdf/turtlebot3_manipulation.urdf').getroot()
Q={'joint1':0,'joint2':-1.05,'joint3':.35,'joint4':.70}
def T(e):
    M=np.eye(4)
    if e is None: return M
    x=[float(v) for v in (e.get('xyz') or '0 0 0').split()]; a,b,c=[float(v) for v in (e.get('rpy') or '0 0 0').split()]
    ca,sa,cb,sb,cc,sc=np.cos(a),np.sin(a),np.cos(b),np.sin(b),np.cos(c),np.sin(c)
    M[:3,:3]=[[cc*cb,cc*sb*sa-sc*ca,cc*sb*ca+sc*sa],[sc*cb,sc*sb*sa+cc*ca,sc*sb*ca-cc*sa],[-sb,cb*sa,cb*ca]]; M[:3,3]=x; return M
W={'base_footprint':np.eye(4)}; J=[j for j in r.findall('joint') if j.find('parent') is not None]
while J:
    for j in list(J):
        p=j.find('parent').get('link')
        if p in W:
            M=W[p]@T(j.find('origin')); n=j.get('name'); a=j.find('axis')
            if n in Q and Q[n]:
                k=[float(v) for v in a.get('xyz').split()]; c,s=np.cos(Q[n]),np.sin(Q[n]); R=np.eye(4); assert k==[0,1,0]; R[0,0]=c;R[0,2]=s;R[2,0]=-s;R[2,2]=c; M=M@R
            W[j.find('child').get('link')]=M; J.remove(j)
def stl(f):
    b=open(f,'rb').read(); n=struct.unpack('<I',b[80:84])[0]; assert len(b)==84+50*n,f
    return np.frombuffer(b[84:],np.dtype([('n','<3f4'),('v','<9f4'),('a','<u2')]))['v'].reshape(-1,3,3).astype(float)
def box(s):
    s=np.array(s)/2; out=[]
    for ax in range(3):
        for sg in (-1,1):
            u,v=[i for i in range(3) if i!=ax]; q=[]
            for a,b in ((-1,-1),(1,-1),(1,1),(-1,1)):
                p=np.zeros(3);p[ax]=sg;p[u]=a;p[v]=b;q.append(p*s)
            f=[[q[0],q[1],q[2]],[q[0],q[2],q[3]]]
            n=np.cross(q[1]-q[0],q[2]-q[0])
            if n[ax]*sg<0: f=[t[::-1] for t in f]
            out+=f
    return np.array(out)
def cl(t,c):
    k=np.round(t/c).astype(int); keep=(k[:,0]!=k[:,1]).any(1)&(k[:,1]!=k[:,2]).any(1)&(k[:,0]!=k[:,2]).any(1)
    t,k=t[keep],k[keep]; u,inv=np.unique(k.reshape(-1,3),axis=0,return_inverse=True); inv=inv.ravel(); m=np.stack([np.bincount(inv,t.reshape(-1,3)[:,i])/np.bincount(inv) for i in range(3)],1)
    f=inv.reshape(-1,3); s=np.sort(f,1); _,i=np.unique(s,axis=0,return_index=True); return m[f[i]]
for name,cell in (('hi',{'D435_body':.0008,'*':0}),('lo',{'*':.009})):
    P=[];C=[]
    for l in r.findall('link'):
        n=l.get('name')
        if n not in W or n=='end_effector_link': continue
        for v in l.findall('visual'):
            g=v.find('geometry')[0]; M=W[n]@T(v.find('origin'))
            if g.tag=='mesh':
                f=g.get('filename').replace('package://rl_recycling_description/',B); t=stl(f)*.001; k=f.split('/')[-1][:-4]
            else: t=box([float(x) for x in g.get('size').split()]); k=n
            c=cell.get(k,cell['*'])
            if c: t=cl(t,c)
            t=t@M[:3,:3].T+M[:3,3]
            part=1 if 'tire' in k else 2 if k.startswith(('link','gripper','project3_link5')) else 3 if k in('D435_body',) else 4 if 'project3_wrist' in k or 'bracket' in k else 5 if k=='base_scan' else 0
            P.append(t);C.append(np.full(len(t),part))
    P=np.concatenate(P).astype('<f4');C=np.concatenate(C).astype('u1');P.tofile(H+'/data/'+name+'.pos');C.tofile(H+'/data/'+name+'.part');print(name,len(P),P.reshape(-1,3).min(0),P.reshape(-1,3).max(0))
