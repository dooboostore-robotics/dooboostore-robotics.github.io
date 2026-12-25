// 웹 뷰어 3D 화면을 계속 떠서 저장하면서, 다른 창의 2D 지도를 눌러 로봇에 목표를 준다
// node web_grab.cjs <playwright> <http://주소/> <폴더> <초> <x,y;x,y…> → <폴더>/<유닉스 ms>.jpg
const {chromium}=require(process.argv[2]),fs=require('fs');const [,,,url,dir,sec,goals]=process.argv;
(async()=>{const b=await chromium.launch({channel:'chrome',args:['--use-angle=vulkan','--enable-features=Vulkan','--ignore-gpu-blocklist']});
const mk=async(w,h)=>{const p=await(await b.newContext({viewport:{width:w,height:h}})).newPage();await p.goto(url);await p.waitForTimeout(4000);return p};
const fit=p=>p.getByText('Fit',{exact:true}).first().click();
const g=await mk(1440,900);await g.locator('.view-tab',{hasText:'2D'}).first().click();await g.waitForTimeout(800);await fit(g);await g.locator('button',{hasText:'Navigation'}).first().click();await g.waitForTimeout(1500);
const p=await mk(1300,1300);for(const s of ['◧','◨'])await p.locator('button',{hasText:s}).first().click();
await p.locator('.view-tab',{hasText:'3D'}).first().click();await p.waitForTimeout(3000);
const off=await p.evaluate(()=>{const o=[];for(const c of document.querySelectorAll('input[type=checkbox]'))if(c.offsetParent!==null)o.push([c.title,c.getAttribute('aria-label'),c.id,c.className,JSON.stringify(c.dataset),c.checked].join('|'));return o});if(process.env.V)console.log(off.join('\n'));
for(const s of ['TF','마커'])await p.locator('input[title^="모든 App 의 '+s+'"]').click();await fit(p);await p.mouse.move(650,560);for(let k=0;k<+(process.env.ZOOM||0);k++){await p.mouse.wheel(0,100);await p.waitForTimeout(80)}if(process.env.PAN){const [a,b]=process.env.PAN.split(',').map(Number);await p.mouse.down({button:'right'});await p.mouse.move(650+a,560+b,{steps:12});await p.mouse.up({button:'right'})}await p.mouse.move(650,1290);await p.waitForTimeout(1200);await p.screenshot({path:dir+'/../w3.png'});await g.screenshot({path:dir+'/../g0.png'});
const c=await p.context().newCDPSession(p);c.on('Page.screencastFrame',f=>{fs.writeFileSync(dir+'/'+Math.round(f.metadata.timestamp*1000)+'.jpg',Buffer.from(f.data,'base64'));c.send('Page.screencastFrameAck',{sessionId:f.sessionId}).catch(()=>{})});await c.send('Page.startScreencast',{format:'jpeg',quality:92});
if(process.env.NUDGE){await g.mouse.move(700,700);await g.keyboard.down('w');await g.waitForTimeout(+process.env.NUDGE);await g.keyboard.up('w');await g.waitForTimeout(500)}
const end=Date.now()+sec*1000,gs=goals?goals.split(';').map(s=>s.split(',').map(Number)):[];let i=0;
for(const [x,y] of gs){const mv=g.getByRole('button',{name:'이동',exact:true}).first();if(!/active/.test(await mv.getAttribute('class')||''))await mv.click();console.log(i,x,y);await g.mouse.click(x,y);await g.waitForTimeout(1500);await g.screenshot({path:dir+'/../g'+(++i)+'.png'});await g.waitForTimeout(Math.max(0,(sec*1000/gs.length)-1700))}
await p.waitForTimeout(Math.max(0,end-Date.now()));await b.close()})()