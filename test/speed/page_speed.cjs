const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path');
// Whole-page speed test: load the page, analyse a video, report detections per second, model chosen and reps.
// Usage: node test/speed/page_speed.cjs '[1,4,6]' <video.webm>   (numbers = CPU slow-down factors)
const root=require('path').join(__dirname,'../../site'),VIDEO=process.argv[3];
const srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html'));fs.readFile(f,(e,d)=>{if(e){r.statusCode=404;return r.end()}r.setHeader('content-type',/\.m?js$/.test(f)?'text/javascript':f.endsWith('.html')?'text/html':f.endsWith('.wasm')?'application/wasm':'application/octet-stream');r.end(d)})}).listen(8128);
(async()=>{const b=await chromium.launch();
for(const rate of JSON.parse(process.argv[2]||'[1,4,6]')){
 const ctx=await b.newContext();
 for(const visit of ['first visit','second visit']){
 const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message));
 const cdp=await ctx.newCDPSession(p);await cdp.send('Emulation.setCPUThrottlingRate',{rate});
 const t0=Date.now();await p.goto('http://localhost:8128/');
 await p.waitForFunction(()=>document.getElementById('status').textContent===''&&window.__pc.perf.delegate,null,{timeout:300000});const load=Date.now()-t0;
 const tried=await p.evaluate(()=>window.__pc.perf.tried);
 await p.setInputFiles('#file',VIDEO);const t1=Date.now();
 await p.waitForFunction(()=>/checked/.test(document.getElementById('status').textContent),null,{timeout:600000});
 const r=await p.evaluate(()=>({n:window.__pc.S.n,frames:window.__pc.perf.frames,model:window.__pc.perf.model,del:window.__pc.perf.delegate,ms:[...window.__pc.perf.ms].sort((a,b)=>a-b)[window.__pc.perf.ms.length>>1]}));
 const sec=(Date.now()-t1)/1000;
 console.log(`CPU x${rate} ${visit}: ready ${(load/1000).toFixed(1)}s | uses ${r.model}/${r.del} ${r.ms?.toFixed(0)}ms | ${(r.frames/sec).toFixed(1)} detections/s | reps ${r.n}/3 | errors ${errs.length} | tested: ${JSON.stringify(tried)}`);
 await p.close()}
 await ctx.close()}
await b.close();srv.close()})();
