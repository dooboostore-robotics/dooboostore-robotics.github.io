# 로봇마다 한 장: 넓게 한 번 찍어 자리를 재고, 꽉 차게 다시 찍는다. shoot.py [이름 …]
import subprocess,sys,math
import numpy as np
T=sys.argv.pop(1)  # srf_simulator_world 가 있는 폴더
H=dict(turtlebot3_waffle_pi=.1,turtlebot3_manipulation=.2,ur5e=.4,ur3e=.3,spot=.35,spot_arm=.45,atlas=.95,go2=.2,g1=.66,h1=.88,microduck=.16,panda=.4,so101=.15,openarm=.6,crazyflie=.4,skydio_x2=1.0,drone=.3)
SIDE=dict(ur5e=-.3,ur3e=-.3)
DARK=('turtlebot3_waffle_pi','turtlebot3_manipulation','h1','openarm')
UR=', objects: {upper_arm_link: {joint: {position: -1.95}}, forearm_link: {joint: {position: 1.9}}, wrist_1_link: {joint: {position: -1.5}}, wrist_2_link: {joint: {position: -1.57}}}'
WALL='\n  wall: {body_type: static, shape: box, size: [60, 0.2, 30], pose: {x: -4.4, y: 9, yaw: 0.454}, color: [WCOL], roughness: 1}'
TILES='\n'.join(f'  f{i}_{j}: {{body_type: static, shape: box, size: [2, 2, 0.02], pose: {{x: {i*2}, y: {j*2}, z: -0.018}}, color: [COL], roughness: 1}}' for i in range(-14,8) for j in range(-3,30))+WALL
def shot(n,eye,at,fov,robot=True,out='t.png'):
    k=n in DARK
    open('w.yaml','w').write(f"lighting: {{key: {1.5 if k else .68}, fill: {1.0 if k else .3}, sky: {[.8,.82,.86] if k else [.46,.47,.5]}, ground: {[.4]*3 if k else [.22]*3}, background: [0.09, 0.095, 0.105]}}\nobjects:\n"+TILES.replace('WCOL','.36,.375,.4' if k else '.66,.69,.74').replace('COL','.115,.12,.13' if k else '.24,.25,.27')+(f"\nrobots:\n  r: {{extends: package://srf_simulator/robots/{n}.yaml, pose: {{x: 0, y: 0, yaw: {SIDE.get(n,-.6)}}}{UR if n[:2]=='ur' else ''}}}\n" if robot else '\n'))
    r=subprocess.run([T+'/srf_simulator_world','w.yaml','--seconds','2','--picture',out,'--view',','.join(f'{v:.4f}' for v in (*eye,*at)),'--fov',f'{fov:.3f}'],capture_output=True,text=True)
    assert r.returncode==0,r.stderr[-300:]
    return np.frombuffer(subprocess.run(['ffmpeg','-nostdin','-v','error','-i',out,'-f','rawvideo','-pix_fmt','rgb24','-'],capture_output=True).stdout,np.uint8).reshape(720,1280,3).astype(int)
def box(a,b):
    ys,xs=np.where(np.abs(a-b).sum(2)>20); return *np.percentile(xs,[.05,99.95]),*np.percentile(ys,[.05,99.95])
for n in sys.argv[1:] or H:
    h=H[n]; at=np.array([0,0,h]); eye=at+(1.3 if n in ('crazyflie','skydio_x2','drone') else max(1.3,4.5*h))*np.array([.42,-.86,.28]); f=62.
    for turn in range(3):
        x0,x1,y0,y1=box(shot(n,eye,at,f),shot(n,eye,at,f,False))
        if turn==2: break
        F=(at-eye)/np.linalg.norm(at-eye); R=np.cross(F,[0,0,1]); R/=np.linalg.norm(R); U=np.cross(R,F)
        k=np.linalg.norm(at-eye)*math.tan(math.radians(f)/2)/640
        at=at+R*((x0+x1)/2-640)*k-U*((y0+y1)/2-360)*k
        f=2*math.degrees(math.atan(math.tan(math.radians(f)/2)*max((x1-x0)/960,(y1-y0)/720)/.8))
    subprocess.run(['cp','t.png',n+'.png']); shot(n,eye,at,f,out=n+'.png'); print(n,'fov %.0f'%f,int(x0),int(x1),int(y0),int(y1))
