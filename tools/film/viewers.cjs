// 같은 순간의 웹 · Qt · 터미널 화면을 한 장면으로 (3 배속). 셋은 파일 이름의 시각으로 맞춘다
// node viewers.cjs <녹화 폴더 (wb · qt · tu)> W H out.mp4        영상
// node viewers.cjs <녹화 폴더> W H - 2,8,17                       그 시각의 그림만 → <폴더>/v-W-T.jpg
const fs=require('fs'),path=require('path'),cp=require('child_process'),NM=path.join(__dirname,'../../node_modules/.pnpm/');
const {chromium}=require(path.join(NM,fs.readdirSync(NM).find(d=>d.startsWith('playwright@')),'node_modules/playwright'));
const [,,D,w,h,out,ts]=process.argv,W=+w,H=+h,tall=H>W,SPD=3,L={};for(const d of['wb','qt','tu'])L[d]=fs.readdirSync(D+'/'+d).map(f=>[parseInt(f),f]).sort((a,b)=>a[0]-b[0]);
const T0=L.wb[0][0],END=Math.min(...Object.values(L).map(l=>l[l.length-1][0]-T0))/1000/SPD-.1;
const at=(d,t)=>{const l=L[d],q=T0+t*SPD*1000;let a=0,b=l.length-1;while(b-a>1){const m=(a+b)>>1;l[m][0]<=q?a=m:b=m}return D+'/'+d+'/'+l[a][1]};
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*x*(x*(6*x-15)+10)},mix=(a,b,u)=>a+(b-a)*u,G=tall?14:16;
// 판 자리 [x, y, 너비, 높이]: 웹 전체 → 셋이 나란히
const web=t=>{const u=ss(3.2,4.8,t),e=tall?[0,0,W,H*.56]:[0,0,W*.6,H];return[0,0,mix(W,e[2],u),mix(H,e[3],u)]};
const box=(k,t)=>{const u=ss(3.2+.25*k,4.8+.25*k,t);return tall?[k*(W+G)/2,mix(H+40,H*.56+G,u),(W-G)/2,H*.44-G]:[mix(W+40,W*.6+G,u),k*(H+G)/2,W*.4-G,(H-G)/2]};
(async()=>{const b=await chromium.launch({channel:'chrome'});try{const p=await b.newPage({viewport:{width:W,height:H}});
await p.setContent(`<style>body{margin:0;background:#000;overflow:hidden}.p{position:absolute;overflow:hidden;background:#080b10}.p img{position:absolute}pre{position:absolute;margin:0;color:#c9d1d9;filter:brightness(.62);font:15px/17px "DejaVu Sans Mono",monospace;transform-origin:0 0}pre i{font-style:normal;display:inline-block;width:1ch;overflow:hidden;vertical-align:top}pre i.w{width:2ch}</style><div class=p id=wb><img></div><div class=p id=qt><img></div><div class=p id=tu><pre></pre></div>`);
const uri=f=>'data:image/jpeg;base64,'+fs.readFileSync(f).toString('base64');
const frame=async t=>{t=Math.min(t,END);const rows=fs.readFileSync(at('tu',t),'utf8').split('\n').slice(8,57).join('\n');
await p.evaluate(async([wb,qt,rows,B,U])=>{const put=(id,[x,y,w,h])=>Object.assign(document.getElementById(id).style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'});put('wb',B[0]);put('qt',B[1]);put('tu',B[2]);
 // 잘라 쓰는 곳 [x, y, 너비, 높이] 이 판을 꽉 채우게
 const cover=(e,[cx,cy,cw,ch],nw,[,,w,h])=>{const s=Math.max(w/cw,h/ch);if(nw)e.style.width=nw*s+'px';e.style.left=-(cx*s-(w-cw*s)/2)+'px';e.style.top=-(cy*s-(h-ch*s)/2)+'px';return s};
 for(const [id,src,c,nw,k] of [['wb',wb,[40,440-275*U,1210,605+340*U],1300,0],['qt',qt,[430,215,860,610],1732,1]]){const i=document.querySelector('#'+id+' img');i.src=src;await i.decode();cover(i,c,nw,B[k])}
 const e=document.querySelector('pre');e.innerHTML=rows;const cw=e.dataset.c||(()=>{const s=document.createElement('span');s.textContent='0'.repeat(100);e.append(s);const v=s.getBoundingClientRect().width/100;s.remove();return e.dataset.c=v})(),lh=17,[,,w,h]=B[2],s=Math.min(w/(88*cw),h/(49*lh));e.style.transform='scale('+s+')';e.style.left=(w/2-79*cw*s)+'px';e.style.top=(h-49*lh*s)/2+'px';
},[uri(at('wb',t)),uri(at('qt',t)),rows,[web(t),box(0,t),box(1,t)],ss(3.2,4.8,t)]);return p.screenshot({type:'jpeg',quality:95})};
if(ts){for(const t of ts.split(','))fs.writeFileSync(D+'/v-'+W+'-'+t+'.jpg',await frame(+t));console.log('END',END);return}
const n=Math.round(END*30),ff=cp.spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-c:v','mjpeg','-r','30','-i','-','-an','-c:v','libx264','-preset','slow','-crf',process.env.CRF||'27','-pix_fmt','yuv420p','-movflags','+faststart',out],{stdio:['pipe','inherit','inherit']});
for(let k=0;k<n;k++)if(!ff.stdin.write(await frame(k/30)))await new Promise(r=>ff.stdin.once('drain',r));
ff.stdin.end();await new Promise(r=>ff.on('close',r));console.log(out,n,fs.statSync(out).size)}finally{await b.close()}})()