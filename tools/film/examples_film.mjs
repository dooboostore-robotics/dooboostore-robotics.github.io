// 예제 페이지의 장면: 시뮬레이터 (director.cpp 를 끼운 창) 와 웹 뷰어를 띄우고 연기시킨다 → <촬영 폴더>/<장면>/{f,web}/<밀리초>.jpg
//   node examples_film.mjs <촬영 폴더> <dance|pick|fleet|hand|town|default>   (촬영 폴더에 있어야 하는 것은 README)
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import net from 'node:net'; import path from 'node:path'; import { createRequire } from 'node:module';
const { chromium } = createRequire(new URL('../../package.json',import.meta.url))('playwright');
const S=path.resolve(process.argv[2]), B=S, X=path.resolve(process.env.SRF_EXAMPLES??'../srf-examples','examples/chameleon'), W=S+'/worlds', SCENES=[];
const start=async({run,port,wait,film,dir,open},world,n,more=[])=>{
 run(X+'/build/chameleon_simulator',['--config',X+'/configs/app.yaml','--world',W+'/'+world,'--artifacts',dir+'/art','--port',String(9530+n),...more],film); await port(9530+n);
 run(X+'/build/chameleon_viz_web',['--config',X+'/configs/app.yaml','--server','127.0.0.1:'+(9530+n),'--port',String(8530+n)]); await port(8530+n);
 const p=await open('http://127.0.0.1:'+(8530+n)+'/'); await p.getByText('Legs',{exact:true}).first().click().catch(()=>{}); await wait(800);
 const legs=(m,a)=>p.evaluate(([m,a])=>document.querySelector('chameleon-legs')?.[m](a),[m,a]), phase=()=>p.evaluate(()=>document.querySelector('chameleon-legs .picks')?.textContent);
 const until=async(re,max)=>{for(let i=0;i<max*2;i++){await wait(500);if(re.test(await phase()))return true}return false};
 return {p,legs,phase,until}};
SCENES.push( {name:'dance',film:{FILM_CAM:'0:2.5:0.1:0.9',FILM_Z:'0.14',FILM_BACK:'0.315,0.34,0.385'},async play(k){const {cam,mark,wait}=k; const {legs}=await start(k,'stage.yaml',1,['--limp']);
 cam('0:2.35:0.07:0.72;5:2.8:0.14:1.0'); mark('stand',await legs('ask','stand')); await wait(5500);
 cam('0:2.9:0.1:1.0;8:2.45:0.1:1.1'); mark('wave',await legs('pose','wave')); await wait(9000);
 cam('0:2.5:0.1:1.1;9:3.5:0.2:1.15;17:4.6:0.42:1.25'); for(let i=0;i<8;i++){const r=await legs('pose','disco');mark('disco',r);if(!r)break;await wait(600)} await wait(17000);
}});
SCENES.push( {name:'pick',film:{FILM_CAM:'0:3.6:0.12:0.95',FILM_Z:'0.1',FILM_BACK:'0.315,0.34,0.385'},async play(k){const {cam,mark,wait}=k; const {legs,until,phase}=await start(k,'stage.yaml',2);
 cam('0:3.9:0.1:1.5:0.55:-0.05:0.1;20:3.75:0.14:1.05:0.55:-0.06:0.1;45:3.5:0.16:0.95:0.62:-0.06:0.07'); mark('pick',await legs('ask','pick')); await until(/takes it/i,60); mark('takes');
 cam('0:3.5:0.16:0.95:0.62:-0.06:0.07;14:3.3:0.2:0.9:0.58:-0.05:0.09'); await until(/holds/i,30); mark('holds',await phase());
 cam('0:3.3:0.2:0.9:0.58:-0.05:0.09;9:3.1:0.38:0.95:0.42:-0.02:0.15;18:2.9:0.5:0.9:0.36:0.0:0.16'); mark('stow',await legs('ask','stow')); await wait(3000); await until(/^(?!.*puts it on).*/i,20); mark(await phase()); await wait(3000);
}});
SCENES.push( {name:'fleet',director:'d-mc',film:{FILM_CAM:'0:0.5:0.8:5.5:1.98:1.5:0',FILM_BACK:'0.03,0.033,0.037'},async play(k){const {run,port,wait,mark,cam,film,dir,open}=k;
 run(B+'/multi-control-ws/multi_control_viz_web',['--config',B+'/ws/multi-control-ws/artifacts/viz/configs/app.yaml','--artifacts',B+'/ws/multi-control-ws/artifacts','--port','8561','--peer-port','9561']); await port(9561);
 run(B+'/multi-control-ws/multi_control_simulator',['--config',B+'/ws/multi-control-ws/configs/app.yaml','--security','off','--robots','pak:turtlebot@0.26;2.44;0,pa23:turtlebot@3.878;2.59;3.14159,sikpi:turtlebot@0.26;0.471;0,turtle11:turtlebot@3.878;0.621;3.14159','--world',B+'/ws/multi-control-ws/configs/worlds/arena.yaml','--port','9571','--artifacts',B+'/ws/multi-control-ws/artifacts'],{...film,SRF_VIZ_SERVER:'127.0.0.1:9561'}); await port(9571);
 const p=await open('http://127.0.0.1:8561/'); await p.getByText('Fleet',{exact:true}).first().click().catch(()=>mark('no tab')); await wait(6000); await p.screenshot({path:dir+'/web.png'});
 const go=()=>p.evaluate(()=>{const b=document.querySelector('multi-control-ws-fleet .start');if(!b||b.disabled)return 'wait: '+(document.querySelector('multi-control-ws-fleet .message')?.textContent??'no panel');b.click();return 'go'});
 for(let i=0;i<20;i++){const r=await go();mark(r);if(r==='go')break;await wait(1500)}
 cam('0:0.3:0.95:5.2:1.98:1.5:0;18:1.0:0.6:4.0:1.98:1.45:0;34:1.9:0.35:2.4:2.0:1.45:0.05;50:2.9:0.7:4.4:1.98:1.5:0'); await wait(6000); mark(await p.evaluate(()=>document.querySelector('multi-control-ws-fleet')?.textContent.slice(-300).replace(/\s+/g,' '))); await wait(44000); await p.screenshot({path:dir+'/web2.png'}); }});
SCENES.push( {name:'hand',director:'d-pa',film:{FILM_CAM:'0:3.72:0.24:2.05:0.0:0.5:0.14',FILM_BACK:'0.315,0.34,0.385'},async play(k){const {run,port,wait,mark,cam,film,dir}=k;
 run(B+'/physical-ai-ws/physical_ai_simulator',['--hand','approach','--world',B+'/ws/physical-ai-ws/configs/worlds/studio.yaml','--artifacts',B+'/ws/physical-ai-ws/artifacts','--port','9581'],film); await port(9581); mark('up');
 cam('0:3.72:0.24:2.05:0.0:0.5:0.14;22:3.5:0.28:1.9:0.08:0.52:0.15;40:3.2:0.32:1.8:0.1:0.46:0.15'); await wait(42000); }});
SCENES.push( {name:'town',director:'d-pm',film:{FILM_CAM:'0:0.9:0.35:3.2',FILM_Z:'0.95',FILM_BACK:'0.42,0.55,0.70'},async play(k){const {run,port,wait,mark,cam,film,dir,open}=k;
 run(B+'/points-map-surface/points_map_surface_simulator',['--config',B+'/ws/points-map-surface/configs/app.yaml','--robots','drone1:drone','--world',B+'/ws/points-map-surface/configs/worlds/town.yaml','--altitude','1.0','--points-min-height','0.2','--points-max-height','3.0','--port','9591','--maps',dir+'/maps','--artifacts',B+'/ws/points-map-surface/artifacts'],film); await port(9591);
 run(B+'/points-map-surface/points_map_surface_viz_web',['--config',B+'/ws/points-map-surface/configs/app.yaml','--server','127.0.0.1:9591','--port','8591']); await port(8591);
 const p=await open('http://127.0.0.1:8591/',1920,1100); for(const s of ['◧','◨']) await p.locator('button',{hasText:s}).first().click();
 await p.locator('.view-tab',{hasText:'3D'}).first().click(); await wait(1500); mark(await p.evaluate(()=>{const t=[...document.querySelectorAll('input[type=checkbox]')].filter(c=>/TF/.test(c.title));if(t[0]?.checked)t[0].click();return t.map(c=>c.title).join(',')})); await p.locator('button',{hasText:/^(Live 3D|)$/}).count(); for(const s of ['Axes','Grid']) await p.locator('button',{hasText:s}).first().click({timeout:1500}).catch(()=>{});
 const box=await p.locator('canvas').evaluateAll(a=>a.filter(c=>c.offsetParent).map(c=>{const r=c.getBoundingClientRect();return [r.x,r.y,r.width,r.height]})); mark(JSON.stringify(box));
 const [x,y,w,h]=box.sort((a,b)=>b[2]*b[3]-a[2]*a[3])[0]; await p.mouse.move(x+w/2,y+h/2); for(let i=0;i<6;i++){await p.mouse.wheel(0,100);await wait(60)}
 await p.evaluate(()=>{for(const t of document.querySelectorAll('input[type=checkbox]'))if(/: TF|TF$/.test(t.title)&&t.checked)t.click();
  for(const f of ['fillText','strokeText','strokeRect'])CanvasRenderingContext2D.prototype[f]=()=>{}; const st=document.createElement('style');st.textContent='[data-off],[data-off] *{visibility:hidden!important}';document.head.append(st);
  const main=[...document.querySelectorAll('canvas')].filter(c=>c.offsetParent).sort((a,b)=>b.width*b.height-a.width*a.height)[0],r=main.getBoundingClientRect();
  setInterval(()=>{for(const e of document.querySelectorAll('body *')){if(e===main||e.contains(main)||e.dataset.off!==undefined)continue;const q=e.getBoundingClientRect();if(q.width&&q.top>=r.top-1)e.dataset.off=''}},200)}); const c=await p.context().newCDPSession(p); c.on('Page.screencastFrame',f=>{fs.writeFileSync(dir+'/web/'+Math.round(f.metadata.timestamp*1000)+'.jpg',Buffer.from(f.data,'base64'));c.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{})}); await c.send('Page.startScreencast',{format:'jpeg',quality:92});
 const key=async(k,ms)=>{await p.keyboard.down(k);await wait(ms);await p.keyboard.up(k)};
 cam('0:2.5:0.28:2.0;14:3.4:0.32:2.3;30:4.3:0.36:2.3;46:5.4:0.5:3.2'); let on=true; await p.mouse.move(x+w*0.75,y+h*0.5); await p.mouse.down(); const orbit=(async()=>{for(let i=0;on;i++){await p.mouse.move(x+w*0.75-i*0.5,y+h*0.5);await wait(40)}})();
 mark('turn'); await key('a',14000); mark('go'); await key('w',5000); mark('turn'); await key('a',9000); await key('w',6000); mark('turn'); await key('a',10000); on=false; await orbit; await p.mouse.up(); await p.screenshot({path:dir+'/web2.png'}); await c.send('Page.stopScreencast'); }});
SCENES.push( {name:'default',director:'d-dw',film:{FILM_CAM:'0:0.9:0.5:2.0',FILM_Z:'0.08',FILM_BACK:'0.315,0.34,0.385'},async play(k){const {run,port,wait,mark,cam,film,dir,open}=k;
 run(B+'/default-ws/srf_default_ws_simulator',['--config',B+'/ws/default-ws/configs/app.yaml','--world',B+'/ws/default-ws/configs/worlds/maze.yaml','--port','9601','--slam'],{...film},dir); await port(9601);
 run(B+'/default-ws/viz/web/srf_default_ws_viz_web',['--config',B+'/ws/default-ws/configs/app.yaml','--server','127.0.0.1:9601','--port','8601'],{},dir); await port(8601);
 const p=await open('http://127.0.0.1:8601/'); await p.getByText('SLAM',{exact:true}).first().click({timeout:2000}).catch(()=>mark('no tab')); await wait(800); await p.screenshot({path:dir+'/web.png'}); await p.getByText('follow (F)').first().click().catch(()=>{}); await p.getByText('Navigation',{exact:true}).first().click(); await wait(800);
 mark((await p.evaluate(()=>[...document.querySelectorAll('button')].filter(b=>b.offsetParent).map(b=>b.textContent.trim()).join(' | '))).slice(-700));
 const goal=async(x,y)=>{const m=p.getByRole('button',{name:'Go',exact:true}).first();if(!/active/.test(await m.getAttribute('class',{timeout:2000})||''))await m.click({timeout:2000});await p.mouse.click(x,y);mark('goal',x,y)};
 await goal(660,640).catch(e=>mark('goal failed',e.message.slice(0,80)));
 cam('0:1.6:0.4:1.4;16:2.3:0.5:1.7;30:3.0:0.6:1.9;44:3.6:0.85:2.8'); await wait(14000); await p.screenshot({path:dir+'/web1.png'}); await goal(620,430).catch(()=>{}); await wait(18000); await goal(700,440).catch(()=>{}); await wait(13000); await p.screenshot({path:dir+'/web2.png'}); }});
const scene=SCENES.find(s=>s.name===process.argv[3]), dir=S+'/'+scene.name; fs.rmSync(dir,{recursive:true,force:true}); fs.mkdirSync(dir+'/f',{recursive:true}); fs.mkdirSync(dir+'/web',{recursive:true});
const wait=ms=>new Promise(r=>setTimeout(r,ms)), kids=[]; const log=fs.openSync(dir+'/log','w');
const run=(cmd,args,env={},cwd)=>{const k=spawn(cmd,args,{env:{...process.env,...env},stdio:['ignore',log,log],cwd}); k.on('exit',c=>console.log('exit',cmd.split('/').pop(),c)); kids.push(k); return k};
const port=async p=>{for(let i=0;i<150;i++){if(kids.some(k=>k.exitCode!==null))throw Error('a program ended');if(await new Promise(r=>{const s=net.connect(p,'127.0.0.1',()=>{s.destroy();r(true)}).on('error',()=>r(false))}))return;await wait(200)}throw Error('port '+p)};
process.on('uncaughtException',e=>console.log('late',e.message));process.on('unhandledRejection',e=>console.log('late',e?.message));
const t0=Date.now(), mark=(...a)=>{const line=((Date.now()-t0)/1000).toFixed(1)+' '+a.join(' ');console.log(line);fs.appendFileSync(dir+'/marks',line+' '+(fs.readdirSync(dir+'/f').filter(f=>f.endsWith('.jpg')).sort().pop()||'')+'\n')};
const film={DYLD_INSERT_LIBRARIES:S+'/'+(scene.director||'director')+'.dylib',FILM_DIR:dir+'/f',FILM_WAIT:'1',...scene.film};
const cam=text=>{fs.writeFileSync(dir+'/f/.cam',text);fs.renameSync(dir+'/f/.cam',dir+'/f/cam')};
let b; try { await scene.play({run,port,wait,mark,cam,film,dir,open:async(url,w=1440,h=900)=>{b??=await chromium.launch({channel:'chrome',args:['--ignore-gpu-blocklist','--enable-gpu']});const p=await(await b.newContext({viewport:{width:w,height:h},locale:'en-US'})).newPage();await p.goto(url);await wait(3000);return p}}); } catch(e){console.log('ERR',e.stack)}
await b?.close(); fs.writeFileSync(dir+'/f/stop',''); await wait(1500); for(const k of kids) k.kill('SIGTERM'); await wait(1500); for(const k of kids) if(k.exitCode===null) k.kill('SIGKILL');
console.log('frames',fs.readdirSync(dir+'/f').filter(f=>f.endsWith('.jpg')).length); process.exit(0);
