// 군집 관제 화면을 찍는다: node grab.cjs <show|failover|command> <폭> <높이> <폴더> — 조장 · 시뮬레이터 · 웹이 떠 있어야 한다
const {chromium}=require('playwright'),fs=require('fs'),{execSync,spawn}=require('child_process');
const [,,what,W,H,dir]=process.argv,S=__dirname,sh=c=>execSync('. ./up.sh; '+c,{cwd:S,shell:'/bin/bash'});
fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir,{recursive:true});
const all=Array.from({length:48},(_,i)=>'drone'+String(i+1).padStart(2,'0'));
const order=o=>execSync('./build/swarm_order --config secrets/viz.yaml',{cwd:S,input:JSON.stringify({id:'f'+Date.now(),units:all,...o})});
(async()=>{const b=await chromium.launch({executablePath:process.env.CHROME,args:['--ignore-gpu-blocklist','--enable-gpu']});
const p=await(await b.newContext({viewport:{width:+W,height:+H},locale:'en-US'})).newPage();const wait=ms=>p.waitForTimeout(ms);p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto('http://localhost:8195/');await wait(4000);
await p.evaluate(()=>document.querySelector('.sw').parentElement.classList.add('film'));const mine=what!=='command';
await p.addStyleTag({content:'.film{position:fixed!important;inset:0!important;z-index:99999;width:auto!important;height:auto!important;display:block!important}'+(mine?'.sw-top{grid-row:1}.sw-mid{grid-column:1/-1;grid-row:2}.sw{grid-template:'+(what==='show'?'0':'96px')+' minmax(0,1fr) / 0 minmax(0,1fr) 0!important}.sw-left,.sw-right,.sw-time,.sw-over,.sw-map,.sw-tip,.sw .acts{display:none!important}'+(what==='show'?'.sw-top{visibility:hidden}':'.sw-tile{padding:14px 44px 10px 22px!important}.sw-tile small{font-size:17px!important}.sw-tile b{font-size:30px!important}.sw-tile:nth-child(n+'+(+W<+H?4:6)+'){display:none!important}'):'')});
// 화면의 그림 만들기로 점을 얻는다
const make=(list,tall)=>p.evaluate(async([list,tall])=>{const P=await import('/plugins/swarm/pictures.js');const out=[];for(const [kind,arg,color] of list){
 if(kind==='globe'){const pts=[],col=[],n=48,r=tall*.46;for(let i=0;i<n;i++){const z=1-2*(i+.5)/n,a=i*2.399963,s=Math.sqrt(1-z*z);pts.push([r*s*Math.cos(a),2+r*s*Math.sin(a),3+r+r*z]);col.push(z>.62||z<-.62?[.9,.95,1]:(Math.sin(a*1.0)+Math.cos(z*5)>.55?[.25,1,.55]:[.15,.5,1]))}out.push({points:pts,colors:col,hold:arg});continue}
 if(kind==='helix'){const pts=[],col=[];for(let i=0;i<48;i++){const j=i>>1,a=j*.42+(i%2)*Math.PI,r=tall*.3;pts.push([r*Math.cos(a),2+r*Math.sin(a),3+tall*j/23]);col.push(i%2?[.2,.6,1]:[1,.55,.12])}out.push({points:pts,colors:col,hold:arg});continue}
 if(kind==='grid'){const pts=all48();out.push({points:pts,hold:arg});continue}
 const c=kind==='text'?P.writing(arg,color):P.picture(arg),d=P.sample(c,48),ys=d.points.map(q=>q[1]),low=Math.min(...ys),k=Math.max(tall/(Math.max(...ys)-low),.8/d.size);out.push({points:d.points.map(q=>[q[0]*k,2,3+(q[1]-low)*k]),colors:d.colors,hold:2.2})}
 return out;function all48(){return Array.from({length:48},(_,i)=>[(i%8-3.5)*1.1,5+(Math.floor(i/8)-2.5)*1.1,1.2])}},[list,tall]);
const view=n=>p.evaluate(n=>[...document.querySelectorAll('.sw-over button')].find(b=>b.textContent.startsWith(n)).click(),n);
const c=await p.context().newCDPSession(p);let on=false;const marks=[];
c.on('Page.screencastFrame',f=>{if(on)fs.writeFileSync(dir+'/'+Math.round(f.metadata.timestamp*1000)+'.jpg',Buffer.from(f.data,'base64'));c.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{})});
await c.send('Page.startScreencast',{format:'jpeg',quality:92,maxWidth:+W,maxHeight:+H,everyNthFrame:1});
const mid=[W/2,H/2];const zoom=async n=>{await p.mouse.move(...mid);await p.mouse.wheel(0,n);await p.mouse.move(2,H-2)};
const tilt=async()=>{await p.keyboard.down('Alt');await p.mouse.move(...mid);await p.mouse.down();await p.mouse.move(mid[0]+(+(process.env.TURN||0)),mid[1]+(+(process.env.TILT||40)),{steps:5});await p.mouse.up();await p.keyboard.up('Alt')};
if(what==='show'||what==='failover'){
 const s=await make([['text','SRF','#6fd6c2'],['globe',2.4],['helix',2.4]],W<H?6.5:7.5);
 order({scenes:[s[0]],speed:3});await wait(9000);await view('Audience');await wait(900);await tilt();await zoom(+(process.env.ZOOM||0));await wait(300);
 if(what==='show'){order({scenes:[{points:(await make([['grid',1]],1))[0].points,hold:1}],speed:3});await wait(9000);on=true;await wait(1200);
  order({scenes:[s[0],s[1],s[2],{points:(await make([['grid',1]],1))[0].points,hold:3}],speed:3});await wait(+(process.env.SEC||30)*1000)}
 else{order({scenes:[s[0],s[1],s[2]],loop:true,speed:2});await wait(6000);on=true;await wait(3000);sh('kill -9 $(cat l1.pid)');marks.push(['kill',Date.now()]);await wait(9000);sh('l1');marks.push(['back',Date.now()]);await wait(+(process.env.BACK||13)*1000)}
}
if(what==='paths'){ // 라이브러리 페이지: 장면이 바뀌는 동안의 길과 가장 가까운 두 드론
 const N=48,ring=(f)=>Array.from({length:N},(_,i)=>f(i,i/N*2*Math.PI));
 const S=[ring((i,a)=>[(i%12-5.5)*.95,2,3.5+(i/12|0)*2]),ring((i,a)=>[5.2*Math.cos(a),3+4.8*Math.sin(a),5.2+1.6*Math.sin(3*a)]),ring((i,a)=>{const z=1-2*(i+.5)/N,q=i*2.399963,r=Math.sqrt(1-z*z);return [2.9*r*Math.cos(q),2+2.9*r*Math.sin(q),5+2.9*z]}),ring((i,a)=>{const j=i%24,b=j/24*2*Math.PI;return [i<24?-3.3+2.6*Math.cos(b):3.3+2.6*Math.cos(b),2+(i<24?-.6:.6)*Math.sin(b),5+2.6*Math.sin(b)]})];
 await p.addStyleTag({content:'.sw-tile:nth-child(3),.sw-tile:nth-child(n+5){display:none!important}.sw-tile:nth-child(4){display:block!important}'});order({scenes:[{points:S[0],hold:1}],speed:3});await wait(9000);await view('Audience');await wait(900);await tilt();await zoom(+(process.env.ZOOM||0));await wait(300);
 on=true;await wait(700);order({scenes:[1,2,3,0].map(k=>({points:S[k],hold:1.2})),speed:2.2});await wait(+(process.env.SEC2||24)*1000);
}
if(what==='command'){
 if(+W<+H)await p.addStyleTag({content:'.sw{grid-template-columns:0 minmax(0,1fr) 316px!important}.sw-left{display:none!important}.sw-top{grid-row:1}.sw-mid{grid-column:1/3;grid-row:2}.sw-right{grid-column:3;grid-row:2}.sw-tip,.sw-tile:nth-child(n+4),.sw-map{display:none!important}'});
 await p.addStyleTag({content:'.sw-time{display:none!important}#cur{position:fixed;z-index:999999;left:0;top:0;pointer-events:none;transition:transform .05s linear}'});
 await p.evaluate(()=>{document.body.insertAdjacentHTML('beforeend','<svg id="cur" width="34" height="34" viewBox="0 0 24 24"><path d="M4 2l15 11-7 1 4 7-3 1.500-4-7-5 5z" fill="#fff" stroke="#000" stroke-width="1.200"/></svg>');addEventListener('pointermove',e=>{document.getElementById('cur').style.transform='translate('+(e.clientX-5)+'px,'+(e.clientY-3)+'px)'},true)});
 order({scenes:[{points:(await make([['grid',1]],1))[0].points.map(q=>[q[0]*1.0+(q[0]<0?-1.2:1.2),q[1]-3,1.2]),hold:1}],speed:3});await wait(9000);
 await view('Slant');await wait(800);
 const f=await p.locator('.sw-field').boundingBox();let at=[f.x+f.width*.5,f.y+f.height*.85];
 const go=async(x,y,ms=500)=>{const n=Math.max(8,ms/16|0),a=at;for(let i=1;i<=n;i++){const k=i/n,e=k*k*(3-2*k);await p.mouse.move(a[0]+(x-a[0])*e,a[1]+(y-a[1])*e);await wait(12)}at=[x,y]};
 const F=(x,y)=>[f.x+f.width*x,f.y+f.height*y];
 await go(...at,100);on=true;await wait(500);
 await go(...F(.17,.42));await p.mouse.down();await go(...F(.5,.93),700);await p.mouse.up();await wait(400);
 await go(...F(.04,.88));await p.mouse.down({button:'right'});await go(...F(.40,.80),900);await wait(500);await p.mouse.up({button:'right'});await wait(4200);
 await go(...F(.1,.1),500);await p.keyboard.press('a');await wait(400);
 const tab=await p.locator('.sw-tabs button').nth(1).boundingBox();await go(tab.x+tab.width/2,tab.y+tab.height/2);await p.mouse.down();await p.mouse.up();await wait(700);
 await p.locator('.sw-page input[type=file][accept*=image]').first().setInputFiles(process.env.PICTURE);await wait(500);
 const fly=p.locator('.sw-page button',{hasText:'Fly it now'});await fly.scrollIntoViewIfNeeded();await wait(700);const q=await fly.boundingBox();await go(q.x+q.width/2,q.y+q.height/2,700);await wait(400);await p.mouse.down();await p.mouse.up();await wait(900);await view('Audience');await wait(+(process.env.HOLD||13000));
 await p.screenshot({path:'cmd.png'});
}
on=false;fs.writeFileSync(dir+'/marks.json',JSON.stringify(marks));console.log(what,fs.readdirSync(dir).length,'frames',JSON.stringify(marks));await b.close()})()
