// Is the example good? In a real browser, with the page as it is published:
//  1. films "what the phone sees" of the example and gives the film to the coach: every rep must count, without a reminder
//  2. when the person's file cannot be loaded, the drawn figure must appear
// Usage: node test/check_figure.cjs   (about a minute; exit code 1 if anything fails)
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'../site'),T={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.wasm':'application/wasm','.webp':'image/webp'};
let missing=false;
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));
  fs.readFile(f,(e,d)=>{if(e||(missing&&/figure\//.test(q.url))){r.statusCode=404;return r.end()}r.setHeader('content-type',T[path.extname(f)]||'application/octet-stream');r.end(d)})}).listen(0,async()=>{
  const url=`http://localhost:${srv.address().port}/`,b=await chromium.launch({args:['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost']});let bad=0;
  const ok=(name,pass,more='')=>{if(!pass)bad++;console.log(`${pass?'ok  ':'FAIL'} ${name}${more?` (${more})`:''}`)};
  // the small "Phone's view" picture, made large: same place in the corner as in figure.js
  const film=(p,ex,sec)=>p.evaluate(async([ex,sec])=>{
    const F=await import('/figure.js'),{loadPerson}=await import('/person.js'),land=ex==='plank',W=900,H=land?1200:1000,box=document.createElement('div');box.style.cssText=`width:${W}px;height:${H}px`;document.body.replaceChildren(box);
    const body=loadPerson(),d=F.createDemo(box,true,body);await body;d.set(ex);d.start();await new Promise(r=>setTimeout(r,300));d.set(ex);
    const h=Math.round(H*(land?.24:.4)),w=Math.round(land?h*16/9:h*9/16),c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),src=box.querySelector('canvas');
    const k=src.width/W,out=[];let t0=0,r;   // record only once something is drawn
    await new Promise(done=>{const go=()=>{x.drawImage(src,(W-w-10)*k,(H-h-10)*k,w*k,h*k,0,0,w,h);if(!t0&&x.getImageData(0,0,w,h).data.some((v,i)=>i%4===0&&v>150)){t0=performance.now();r=new MediaRecorder(c.captureStream(30),{mimeType:'video/webm',videoBitsPerSecond:3e6});r.ondataavailable=e=>out.push(e.data);r.start()}!t0||performance.now()-t0<sec*1000?requestAnimationFrame(go):done()};requestAnimationFrame(go)});
    await new Promise(done=>{r.onstop=done;r.stop()});d.stop();const a=new Uint8Array(await new Blob(out).arrayBuffer());let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s)},[ex,sec]);
  try{
    const p=await b.newPage();await p.goto(url);await p.waitForFunction(()=>window.__pc?.perf.tried&&document.getElementById('status').textContent==='',null,{timeout:90000});
    // the page judges a film once before its first picture is ready, and says "nobody" for a moment: leave that one out
    await p.evaluate(()=>{window.__said=new Set();const c=document.getElementById('cue');new MutationObserver(()=>{if(c.className==='bad'&&__pc.perf.frames-__first>1)__said.add(c.textContent)}).observe(c,{attributes:true,childList:true,characterData:true,subtree:true})});
    for(const [ex,sec,reps] of [['squat',9.3,2],['lunge',7.8,2],['plank',6,0]]){
      const f=await b.newPage();await f.goto(url+'blank');const v=await film(f,ex,sec);await f.close();
      await p.click(`#ex button[data-k=${ex}]`);await p.evaluate(()=>{__said.clear();window.__first=__pc.perf.frames;document.getElementById('status').textContent=''});
      await p.setInputFiles('#file',{name:ex+'.webm',mimeType:'video/webm',buffer:Buffer.from(v,'base64')});
      await p.waitForFunction(()=>/checked/.test(document.getElementById('status').textContent),null,{timeout:40000});
      const r=await p.evaluate(()=>({n:__pc.S.n,hold:__pc.S.goodHold,knee:__pc.S.reps.map(x=>Math.round(x.k)),lean:__pc.S.reps.map(x=>Math.round(x.t)),said:[...__said]}));
      await p.click('#stop');
      ok(`${ex}: the coach accepts the example`,(reps?r.n===reps:r.hold>4)&&!r.said.length,reps?`${r.n} of ${reps} counted, knee ${r.knee.join(', ')}, lean ${r.lean.join(', ')} degrees${r.said.length?', said: '+r.said:''}`:`held ${r.hold.toFixed(1)} of ${sec} s${r.said.length?', said: '+r.said:''}`);
    }
    await p.close();missing=true;
    const q=await b.newPage(),note=[];q.on('console',m=>note.push(m.text()));await q.goto(url);await q.waitForFunction(()=>document.querySelector('#demo canvas'));await q.waitForTimeout(1500);
    const pale=await q.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>{const s=document.querySelector('#demo canvas'),c=document.createElement('canvas');c.width=s.width;c.height=s.height;const x=c.getContext('2d');
      const go=()=>{x.drawImage(s,0,0);const d=x.getImageData(0,0,c.width,c.height).data;let n=0;for(let i=0;i<d.length;i+=4)if(d[i]>150&&d[i+1]>150&&d[i+2]>150)n++;n||performance.now()>2e4?done(n):requestAnimationFrame(go)};go()}))));
    ok('without the file, the drawn figure appears',pale>200&&note.some(x=>/drawn figure instead/.test(x)),`${pale} pale points`);
  }catch(e){ok('finished',false,e.message.split('\n')[0])}
  await b.close();srv.close();console.log(bad?`${bad} failed`:'all passed');process.exit(bad?1:0)});
