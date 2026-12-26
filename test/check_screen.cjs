// The exercise screen, in a real browser with two pretend cameras that film the drawn figure.
//  1. nothing to scroll and no button outside the window, on the start screen and during an exercise
//  2. changing the camera: count stays, old camera is off, only the front camera is mirrored, body lines lie on the person
//  3. one camera, a refused or a broken one, and "Stop" in the middle: a clear message, and never two cameras on
//  4. full screen: works where it can; elsewhere no button, and on an iPhone a tip
// Usage: node test/check_screen.cjs   (about half a minute; exit code 1 if anything fails)
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'../site'),T={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.wasm':'application/wasm','.webp':'image/webp'};
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));
  fs.readFile(f,(e,d)=>{if(e){r.statusCode=404;return r.end()}r.setHeader('content-type',T[path.extname(f)]||'application/octet-stream');r.end(d)})}).listen(0,async()=>{
  const url=`http://localhost:${srv.address().port}/`,b=await chromium.launch({args:['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost']});let bad=0;
  const ok=(name,pass,more='')=>{if(!pass)bad++;console.log(`${pass?'ok  ':'FAIL'} ${name}${more?` (${more})`:''}`)};
  const f=await b.newPage();await f.goto(url+'blank');const still=await f.evaluate(async()=>(await import('/figure.js')).stills('squat',[0],[.2,.1,1],300,400,false)[0]);await f.close();
  async function open(o={}){
    const c=await b.newContext({viewport:{width:390,height:844},userAgent:o.ua}),p=await c.newPage();p.errs=[];p.on('pageerror',e=>p.errs.push(e.message));
    await p.addInitScript(({still,noFull})=>{
      localStorage.setItem('posecoach_engine_v1',JSON.stringify({model:'lite',delegate:'CPU',tried:['test']}));
      if(noFull)Object.defineProperty(Document.prototype,'fullscreenEnabled',{get:()=>false});
      const w=window.__cam={list:['user','environment'],fail:null,wait:0,opened:[]},m=navigator.mediaDevices,pic=new Image();pic.src=still;
      m.enumerateDevices=async()=>w.list.map(d=>({kind:'videoinput',deviceId:d}));
      m.getUserMedia=async({video:v})=>{
        const want=v.deviceId?.exact||v.facingMode?.exact||v.facingMode;if(w.wait)await new Promise(r=>setTimeout(r,w.wait));
        if(w.fail===want||w.fail==='all')throw new DOMException('no',w.error||'NotAllowedError');
        if(w.opened.some(x=>x.readyState==='live'))throw new DOMException('busy','NotReadableError');   // like most phones: one at a time
        await pic.decode();const k=document.createElement('canvas');k.width=640;k.height=480;const x=k.getContext('2d');   // the person stands on the left
        const go=()=>{x.fillStyle='#fff';x.fillRect(0,0,640,480);x.drawImage(pic,0,40,300,400);setTimeout(go,60)};go();
        const s=k.captureStream(20),t=s.getVideoTracks()[0];t.getSettings=()=>({facingMode:want,deviceId:want});w.opened.push(t);return s}},{still,noFull:o.noFull});
    await p.goto(url);await p.waitForFunction(()=>window.__pc?.perf.tried&&document.getElementById('status').textContent==='',null,{timeout:60000});return p}
  const live=p=>p.evaluate(()=>__cam.opened.filter(x=>x.readyState==='live').length);
  // middle of the body lines, from left (0) to right (1)
  const lines=async p=>{const n=await p.evaluate(()=>__pc.perf.frames);await p.waitForFunction(n=>__pc.perf.frames>n+4,n);return p.evaluate(()=>{const c=document.getElementById('cv'),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0,s=0;for(let i=0;i<d.length;i+=4)if(d[i]<90&&d[i+1]>190&&d[i+2]<190){n++;s+=i/4%c.width}return n?s/n/c.width:-1})};
  const cue=p=>p.evaluate(()=>document.getElementById('cue').textContent);
  const start=async p=>{await p.click('#cam');await p.waitForFunction(()=>__pc.perf.frames>3,null,{timeout:20000});await p.evaluate(()=>{__pc.S.n=3;document.getElementById('n').textContent=3})};
  const outside=p=>p.evaluate(()=>{const r=[...document.querySelectorAll('button,#cue,#count,#demo,#safe')].filter(e=>e.checkVisibility()).filter(e=>{const b=e.getBoundingClientRect();return b.left<-1||b.top<-1||b.right>innerWidth+1||b.bottom>innerHeight+1}).map(e=>e.id||e.textContent),L=document.getElementById('live'),d=document.documentElement;
    if(d.scrollHeight>innerHeight||d.scrollWidth>innerWidth||L.scrollHeight>L.clientHeight)r.push('scrolls');return r});
  // parts of the exercise screen that lie on each other, or text that runs out of its box
  const mess=p=>p.evaluate(()=>{const e=['count','view','cue','act'].map(x=>document.getElementById(x)),o=[];document.getElementById('live').scrollTo(0,9999);const r=e.map(x=>x.getBoundingClientRect());
    for(let i=0;i<4;i++){if(e[i].scrollWidth>e[i].clientWidth+1||e[i].scrollHeight>e[i].clientHeight+1)o.push(e[i].id+' runs over');for(let j=0;j<i;j++)if(Math.min(r[i].right,r[j].right)-Math.max(r[i].left,r[j].left)>1&&Math.min(r[i].bottom,r[j].bottom)-Math.max(r[i].top,r[j].top)>1)o.push(e[j].id+' on '+e[i].id)}
    const L=document.getElementById('live');if(L.scrollWidth>L.clientWidth)o.push('too wide');L.scrollTo(0,0);if(r[3].height>innerHeight/2||e[3].getBoundingClientRect().bottom>innerHeight+1)o.push('Stop out of sight');return o});
  async function screens(){
    const p=await open(),wrong=[],tight=[];const look=async n=>{for(const [w,h] of [[360,640],[390,844],[640,360],[844,390],[1280,800]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(120);const o=await outside(p);if(o.length)wrong.push(`${n} ${w}x${h}: ${o}`)}};
    await look('start');await start(p);await p.click('#moreLive');await p.click('#closePanel');await p.evaluate(()=>{window.requestAnimationFrame=()=>0;   // hold the picture still with the longest texts
      document.getElementById('count').className='hold';document.getElementById('n').textContent='12:45';document.getElementById('cue').textContent='Hips dropping. Pull your belly in and squeeze your bottom.'});await look('exercise');
    ok('everything fits without scrolling',!wrong.length,wrong.join('; '));
    // 195x422 is a phone with the page zoomed to 200%: here it may scroll, but nothing may cover something else
    for(const [w,h] of [[195,422],[320,480],[360,640],[390,844],[640,360],[844,390],[1280,800]]){await p.setViewportSize({width:w,height:h});await p.waitForTimeout(80);const o=await mess(p);if(o.length)tight.push(`${w}x${h}: ${o}`)}
    ok('with the longest texts nothing covers anything else, also at 200% zoom',!tight.length,tight.join('; '));ok('no errors on the page',!p.errs.length,p.errs[0]);await p.context().close()}
  async function change(){
    const p=await open();await start(p);const a=await lines(p);await p.click('#flip');await p.waitForFunction(()=>__cam.opened.length===2);const c=await lines(p);
    ok('only the front camera is mirrored, body lines on the person',a>.6&&a<.9&&c>.1&&c<.4,`front ${a.toFixed(2)}, back ${c.toFixed(2)}`);
    ok('the count stays and the old camera is off',await live(p)===1&&await p.evaluate(()=>__pc.S.n===3&&document.getElementById('n').textContent==='3'&&__cam.opened[0].readyState==='ended'));
    await p.click('#stop');ok('Stop switches the camera off',await live(p)===0);await p.context().close()}
  async function trouble(){
    const p=await open();await start(p);
    for(const error of ['NotAllowedError','NotReadableError']){await p.evaluate(e=>{__cam.fail='environment';__cam.error=e},error);await p.click('#flip');await p.waitForFunction(()=>/did not open/.test(document.getElementById('cue').textContent));const x=await lines(p);
      ok(`${error}: the working camera goes on, count kept`,await live(p)===1&&x>.6&&await p.evaluate(()=>__pc.S.n===3))}
    await p.evaluate(()=>{__cam.list=['user']});const n=await p.evaluate(()=>__cam.opened.length);await p.click('#flip');await p.waitForFunction(()=>/only one camera/.test(document.getElementById('cue').textContent));
    ok('one camera: a message, and the camera is not touched',await live(p)===1&&await p.evaluate(()=>__cam.opened.length)===n);
    await p.evaluate(()=>{__cam.list=['user','environment'];__cam.fail=null;__cam.wait=400});await p.click('#flip');await p.waitForTimeout(100);await p.click('#stop');await p.waitForTimeout(900);
    ok('Stop while changing: no camera stays on',await live(p)===0&&await p.isVisible('#cam'));
    await p.evaluate(()=>{__cam.wait=0});await p.click('#cam');await p.waitForSelector('#flip');await p.evaluate(()=>{__cam.fail='all'});await p.click('#flip');await p.waitForSelector('#cam');
    ok('no camera at all any more: back to the start with a message',await live(p)===0&&/camera did not open/.test(await p.textContent('#status')));ok('no errors on the page',!p.errs.length,p.errs[0]);await p.context().close()}
  async function full(){
    const p=await open();await start(p);await p.click('#full');await p.waitForFunction(()=>document.fullscreenElement);const l=await p.textContent('#full');await p.click('#stop');await p.waitForFunction(()=>!document.fullscreenElement);
    ok('full screen: in with the button, out with Stop',l==='Leave full screen');await p.context().close();
    for(const [name,ua,tip] of [['iPhone','Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1',true],['another browser',undefined,false]]){
      const q=await open({ua,noFull:true});await start(q);const btn=await q.isVisible('#full');await q.click('#moreLive');ok(`${name} without full screen: no button${tip?', but a tip':''}`,!btn&&await q.isVisible('#noFull')===tip);await q.context().close()}}
  for(const t of (process.argv[2]?[eval(process.argv[2])]:[screens,change,trouble,full]))try{await t()}catch(e){ok(t.name,false,e.message.split('\n')[0])}
  await b.close();srv.close();console.log(bad?`${bad} failed`:'all passed');process.exit(bad?1:0)});
