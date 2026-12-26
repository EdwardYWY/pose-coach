// Security and privacy checks on the real page, in a real browser with a pretend camera.
// Usage: node test/security/check_page.cjs [site folder] [one check, e.g. camera]   (about a minute; exit code 1 if anything fails)
//  1. nothing is ever sent to another address, not even attempted usage statistics
//  2. text pasted into "Use the text above", or saved data that was tampered with, cannot run code
//  3. "Stop" really switches the camera off, also after a double tap on "Start"
//  4. tapping "Start" too early does not stop it from loading
//  5. the content security policy does not get in the way of counting, saving records or checking a video
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path'),os=require('os');
const root=path.resolve(process.argv[2]||path.join(__dirname,'../../site'));
const T={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.wasm':'application/wasm','.png':'image/png','.webp':'image/webp'};
let slow=0;   // ms between pieces of the big files
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));
  fs.readFile(f,(e,d)=>{if(e){r.statusCode=404;return r.end()}r.setHeader('content-type',T[path.extname(f)]||'application/octet-stream');if(!slow||d.length<1e6)return r.end(d);
    let i=0;const n=Math.ceil(d.length/20),go=()=>{r.write(d.subarray(i,i+=n));i<d.length?setTimeout(go,slow):r.end()};r.setHeader('content-length',d.length);go()})}).listen(0,async()=>{
  const url=`http://localhost:${srv.address().port}/`;let bad=0;
  const ok=(name,pass,more='')=>{if(!pass)bad++;console.log(`${pass?'ok  ':'FAIL'} ${name}${more?` (${more})`:''}`)};
  const b=await chromium.launch({args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost']});
  const EVIL='<img src=x onerror="window.__hacked=1">';
  async function open(init){
    const c=await b.newContext({permissions:['camera'],acceptDownloads:true}),out=[],errs=[];
    c.on('request',r=>{const u=new URL(r.url());if(/^https?:$/.test(u.protocol)&&u.origin+'/'!==url)out.push(u.host)});
    if(init)await c.addInitScript(init,EVIL);
    const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));
    await p.addInitScript(()=>{window.__tracks=[];const g=navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);navigator.mediaDevices.getUserMedia=async o=>{const s=await g(o);window.__tracks.push(...s.getTracks());return s};
      window.__blocked=[];addEventListener('securitypolicyviolation',e=>window.__blocked.push(e.effectiveDirective+' '+e.blockedURI))});
    await p.goto(url);return {c,p,out,errs};
  }
  const ready=p=>p.waitForFunction(()=>window.__pc?.perf.tried&&document.getElementById('status').textContent==='',null,{timeout:90000});
  const live=p=>p.evaluate(()=>window.__tracks.filter(x=>x.readyState==='live').length);

  async function camera(){
    const {c,p,out,errs}=await open();await ready(p);
    await p.evaluate(()=>{const b=document.getElementById('cam');b.click();b.click()});   // double tap
    await p.waitForFunction(()=>window.__pc.perf.frames>20,null,{timeout:30000});
    ok('double tap opens the camera once',await live(p)===1,`${await live(p)} open`);
    await p.click('#stop');await p.waitForTimeout(500);
    ok('camera is off after Stop',await live(p)===0,`${await live(p)} still on`);
    await p.click('#more');const [d]=await Promise.all([p.waitForEvent('download',{timeout:5000}),p.click('#dl')]);
    ok('records can be saved as a file',!!d.suggestedFilename());
    ok('no request to any other address',!out.length,[...new Set(out)].join(', '));
    console.log('     blocked by the policy:',(await p.evaluate(()=>window.__blocked)).join(', ')||'nothing');
    ok('no errors on the page',!errs.length,errs[0]);await c.close();
  }
  async function importBox(){
    const {c,p,errs}=await open();
    await p.waitForFunction(()=>window.__pc);await p.click('#more');await p.click('#guideBox > summary');await p.click('#guide details > summary');
    const put=async o=>{await p.fill('#bjson',typeof o==='string'?o:JSON.stringify(o));await p.click('#bimp');await p.waitForTimeout(300)};
    const good={squat_side:{k:{m:80,s:3},t:{m:30,s:2},s:{m:25,s:2},v:null,n:5,date:'12/1/2026'},plank:{d:{m:-20,s:2},n:200,date:'12/1/2026'}};
    await put(good);
    ok('saved good form can be moved to a new phone',await p.evaluate(g=>JSON.stringify(window.__pc.BASE)===JSON.stringify(g),good)||await p.evaluate(()=>window.__pc.BASE.squat_side?.k.m===80&&window.__pc.BASE.plank?.d.m===-20));
    for(const [n,o] of [['date',{squat_side:{...good.squat_side,date:EVIL}}],['count',{squat_side:{...good.squat_side,n:EVIL}}]]){
      await p.evaluate(()=>{const d=document.querySelector('#guide details');if(d)d.open=true});await put(o);
      ok(`pasted text cannot run code (${n})`,!await p.evaluate(()=>window.__hacked)&&!await p.$('#guide img'));
    }
    await p.reload();await p.waitForFunction(()=>window.__pc);await p.waitForTimeout(300);
    ok('and not after opening the page again',!await p.evaluate(()=>window.__hacked)&&!await p.$('#guide img'));
    ok('no errors on the page',!errs.length,errs[0]);await c.close();
  }
  async function tampered(){
    const {c,p,errs}=await open(evil=>{
      localStorage.setItem('posecoach_baseline_v1',JSON.stringify({squat_side:{k:{m:80,s:3},n:evil,date:evil},lunge:evil,plank:{d:{m:evil,s:1},n:1,date:evil}}));
      localStorage.setItem('posecoach_hist_v1',JSON.stringify([{d:evil,ex:evil,n:evil,warn:evil,good:1,all:1,hold:false}]));
      localStorage.setItem('posecoach_engine_v1',JSON.stringify({model:'../../x',delegate:evil,tried:[evil]}));
      localStorage.setItem('posecoach_lang','constructor')});
    await ready(p);
    ok('tampered saved data cannot run code',!await p.evaluate(()=>window.__hacked)&&!await p.$('#hist img, #guide img'));
    ok('page still starts with tampered data',(await p.evaluate(()=>window.__pc.perf.delegate)).length===3&&!errs.length,errs[0]);await c.close();
  }
    async function impatient(){
    slow=60;const {c,p,errs}=await open();
    await p.waitForFunction(()=>window.__pc&&/MB/.test(document.getElementById('status').textContent));await p.click('#cam');
    await ready(p).catch(()=>{});slow=0;
    ok('tapping Start while it is still loading does no harm',await p.evaluate(()=>!!window.__pc.perf.tried)&&!errs.length,await p.evaluate(()=>document.getElementById('status').textContent));await c.close();
  }
  async function video(){   // films the 3D figure doing 3 squats and gives that video to the page
    const f=await b.newPage();await f.goto(url+'blank');
    const v=await f.evaluate(async()=>{const F=await import('/figure.js'),N=30,W=360,H=480;
      const pics=await Promise.all(F.stills('squat',[...Array(N)].map((_,i)=>i/(N-1)),[0.2,0.1,1],W,H,false).map(async s=>{const i=new Image();i.src=s;await i.decode();return i}));
      const c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d'),r=new MediaRecorder(c.captureStream(30),{mimeType:'video/webm'}),out=[];r.ondataavailable=e=>out.push(e.data);
      const T=2600,all=3*T+1200,t0=performance.now();r.start();
      await new Promise(ok=>{const go=()=>{const t=performance.now()-t0;if(t>all)return ok();const u=t<600||t>all-600?0:(1-Math.cos(2*Math.PI*((t-600)%T)/T))/2;x.drawImage(pics[Math.round(u*(N-1))],0,0,W,H);requestAnimationFrame(go)};go()});
      await new Promise(ok=>{r.onstop=ok;r.stop()});const a=new Uint8Array(await new Blob(out).arrayBuffer());let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s)});
    await f.close();const {c,p,errs}=await open();await ready(p);
    await p.setInputFiles('#file',{name:'squat.webm',mimeType:'video/webm',buffer:Buffer.from(v,'base64')});
    await p.waitForFunction(()=>/checked/.test(document.getElementById('status').textContent),null,{timeout:40000});
    const S=await p.evaluate(()=>({n:window.__pc.S.n,k:window.__pc.S.reps.map(r=>Math.round(r.k)),m:window.__pc.perf.model+'/'+window.__pc.perf.delegate}));
    ok('a video with 3 squats is counted as 3',S.n===3&&!errs.length,`${S.n} counted, knee ${S.k.join(', ')} degrees, ${S.m}`);await c.close();
  }
  for(const f of (process.argv[3]?[eval(process.argv[3])]:[camera,importBox,tampered,impatient,video]))try{await f()}catch(e){ok(f.name,false,e.message.split('\n')[0])}
  await b.close();srv.close();console.log(bad?`${bad} failed`:'all passed');process.exit(bad?1:0)});
