// Start-up test: time from opening the page to "ready", on a slowed network and CPU, plus the cost of the 3D demo.
// Usage: node test/speed/load_speed.cjs [cpu slow-down=4] [Mbit/s=20] [site folder] [runs=3]
// Visits: first (nothing saved), return (all saved), deploy (the site was published again since the last visit).
// The server behaves like GitHub Pages: gzip for everything but pictures, 10 min cache, and etags made from the
// publish time, so after every publish the browser's own cache is useless even for files that did not change.
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path'),zlib=require('zlib');
const rate=+process.argv[2]||4,mbit=+process.argv[3]||20,root=path.resolve(process.argv[4]||path.join(__dirname,'../../site'));
const TYPES={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.wasm':'application/wasm','.png':'image/png','.webp':'image/webp'},memo={};
const get=f=>memo[f]||=(()=>{const d=fs.readFileSync(f),x=path.extname(f),gz=!/png|webp/.test(x);return {type:TYPES[x]||'application/octet-stream',gz,body:gz?zlib.gzipSync(d):d,size:d.length}})();
let sent=0,deploy=1;
const srv=http.createServer((q,r)=>{let e;try{e=get(path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html')))}catch(x){r.statusCode=404;return r.end()}
  const etag=`"${deploy}-${e.size}"`,h={'content-type':e.type,etag,'cache-control':'no-cache'};   // as if every visit is more than 10 minutes after the last
  if(e.gz)h['content-encoding']='gzip';
  if(q.headers['if-none-match']===etag){r.writeHead(304,h);return r.end()}
  h['content-length']=e.body.length;sent+=e.body.length;r.writeHead(200,h);r.end(e.body)}).listen(8129);
(async()=>{
for(let run=1;run<=(+process.argv[5]||3);run++){const dir=fs.mkdtempSync(path.join(require('os').tmpdir(),'pc-'));   // a real profile, so big files are cached like on a phone
 // outside addresses are blocked by name lookup: Playwright's route() would switch the browser cache off
 const ctx=await chromium.launchPersistentContext(dir,{args:['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE localhost']});
 for(const visit of ['first','return','deploy']){
  sent=0;if(visit==='deploy')deploy++;
  const p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
  const cdp=await ctx.newCDPSession(p);await cdp.send('Network.enable');await cdp.send('Emulation.setCPUThrottlingRate',{rate});
  await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:60,downloadThroughput:mbit*125000,uploadThroughput:mbit*125000});
  await p.addInitScript(()=>{window.__gl={ctx:0,buf:0,del:0,draw:0};const P=WebGL2RenderingContext.prototype,g=window.__gl;
    for(const [k,n] of [['createBuffer','buf'],['deleteBuffer','del'],['drawArrays','draw'],['drawElements','draw']]){const o=P[k];P[k]=function(...a){if(this.canvas?.closest?.('#demo'))g[n]++;return o.apply(this,a)}}
    const w=()=>{if(!window.__icons&&document.querySelectorAll('#ex img').length===3&&[...document.querySelectorAll('#ex img')].every(i=>i.complete))window.__icons=performance.now();if(!window.__ready&&window.__pc?.perf.tried&&document.getElementById('status').textContent==='')window.__ready=performance.now();if(!window.__icons||!window.__ready)setTimeout(w,20)};w()});
  await p.goto('http://localhost:8129/');await p.waitForFunction(()=>window.__ready&&window.__icons,null,{timeout:90000});
  const r=await p.evaluate(()=>({ready:window.__ready,icons:window.__icons,tried:window.__pc.perf.tried}));
  const d=visit!=='first'?null:await p.evaluate(async()=>{const g=window.__gl,f=()=>({...g}),a=f();let n=0;const t=performance.now();while(performance.now()-t<5000){await new Promise(requestAnimationFrame);n++}const z=f();return {leak:(z.buf-z.del)-(a.buf-a.del),draw:z.draw-a.draw}});
  console.log(`run ${run} ${visit} visit: icons ${(r.icons/1000).toFixed(1)}s, ready ${(r.ready/1000).toFixed(1)}s, ${(sent/1048576).toFixed(1)} MB sent${d?` | demo over 5 s: ${d.draw} draws, ${d.leak} buffers left behind`:''} | errors ${errs.length} ${errs[0]||''} | ${r.tried}`);
  await p.close()}
 await ctx.close();fs.rmSync(dir,{recursive:true,force:true})}
srv.close()})();
