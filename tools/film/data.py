import json,math,os
R=os.path.dirname(os.path.abspath(__file__))+'/data/'; d=json.load(open(R+'tracks3.json'))
for n in ('0','100','610'):  # 끝난 판의 마지막 방향은 다음 판 것이라 바로 앞 것을 쓴다
    for t,s in zip(d[n]['track'],d[n]['seconds']):
        k=round(s*10)
        if 0<k<len(t): t[k][2]=t[k-1][2]
    print(n,{e:d[n]['end'].count(e) for e in ('arrive','contact','time_out')})
o=dict(walls=d['walls'],box=d['box'],boxes=[[b for b in q if b[0]<3] for q in d['boxes']],goal=[g[:2] for g in d['goal']],runs=[dict(track=d[n]['track'],end=[e[0] for e in d[n]['end']],sec=d[n]['seconds']) for n in ('0','100','610')])
json.dump(o,open(R+'rooms.json','w'))
tw=[]
for s in range(201,209):
    t={'real':[],'before':[],'after':[]}
    for l in open(R+f'curve_{s}.csv'):
        a=l.strip().split(',')
        if len(a)==5 and a[0] in t: t[a[0]].append([float(v) for v in a[1:]])
    o={}
    for k,p in t.items():
        _,x,y,h=p[0]; o[k]=[[round((b-x)*math.cos(h)+(c-y)*math.sin(h),4),round(-(b-x)*math.sin(h)+(c-y)*math.cos(h),4),round(q-h,4)] for _,b,c,q in p]
    print(s,len(o['real']),max(p[0] for p in o['real']),min(p[1] for p in o['real']),max(p[1] for p in o['real']))
    tw.append(o)
json.dump(tw,open(R+'twin.json','w'))
