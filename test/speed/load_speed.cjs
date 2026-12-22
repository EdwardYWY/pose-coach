// Start-up test: time from opening the page to "ready", on a slowed network and CPU, plus the cost of the 3D demo.
// Usage: node test/speed/load_speed.cjs [cpu slow-down=4] [Mbit/s=20] [site folder] [runs=3]
// The server sends the same kind of headers as GitHub Pages (gzip for text and wasm, etag, 10 min cache).
const {chromium}=require('playwright');const http=require('http'),fs=require('fs'),path=require('path'),zlib=require('zlib'),crypto=require('crypto');
const rate=+process.argv[2]||4,mbit=+process.argv[3]||20,root=path.resolve(process.argv[4]||path.join(__dirname,'../../site'));
const TYPES={'.js':'text/javascript','.mjs':'text/javascript','.html':'text/html','.wasm':'application/wasm','.png':'image/png'},memo={};
const get=f=>memo[f]||=(()=>{const d=fs.readFileSync(f),x=path.extname(f),gz=/js|html|wasm/.test(x);return {type:TYPES[x]||'application/octet-stream',gz,body:gz?zlib.gzipSync(d):d,etag:'"'+crypto.createHash('md5').update(d).digest('hex')+'"'}})();
let sent=0;
const srv=http.createServer((q,r)=>{let e;try{e=get(path.join(root,decodeURIComponent(q.url.split('?')[0]).replace(/\/$/,'/index.html')))}catch(x){r.statusCode=404;return r.end()}
  const h={'content-type':e.type,etag:e.etag,'cache-control':'max-age=600'};if(e.gz)h['content-encoding']='gzip';
  if(q.headers['if-none-match']===e.etag){r.writeHead(304,h);return r.end()}
  h['content-length']=e.body.length;sent+=e.body.length;r.writeHead(200,h);r.end(e.body)}).listen(8129);
(async()=>{
for(let run=1;run<=(+process.argv[5]||3);run++){const dir=fs.mkdtempSync(path.join(require('os').tmpdir(),'pc-'));   // a real profile, so big files are cached like on a phone
 const ctx=await chromium.launchPersistentContext(dir);
 await ctx.route(/fonts\.(googleapis|gstatic)/,x=>x.abort());   // web fonts are not part of this test
 for(const visit of ['first','return']){
  sent=0;const p=await ctx.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));
  const cdp=await ctx.newCDPSession(p);await cdp.send('Network.enable');await cdp.send('Emulation.setCPUThrottlingRate',{rate});
  await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:60,downloadThroughput:mbit*125000,uploadThroughput:mbit*125000});
  await p.addInitScript(()=>{window.__gl={ctx:0,buf:0,del:0,draw:0};const P=WebGL2RenderingContext.prototype,g=window.__gl;
    for(const [k,n] of [['createBuffer','buf'],['deleteBuffer','del'],['drawArrays','draw'],['drawElements','draw']]){const o=P[k];P[k]=function(...a){if(this.canvas?.closest?.('#demo'))g[n]++;return o.apply(this,a)}}
    const w=()=>{if(!window.__icons&&document.querySelectorAll('#ex img').length===3&&[...document.querySelectorAll('#ex img')].every(i=>i.complete))window.__icons=performance.now();if(!window.__ready&&window.__pc?.perf.tried&&document.getElementById('status').textContent==='')window.__ready=performance.now();if(!window.__icons||!window.__ready)setTimeout(w,20)};w()});
  await p.goto('http://localhost:8129/');await p.waitForFunction(()=>window.__ready&&window.__icons,null,{timeout:90000});
  const r=await p.evaluate(()=>({ready:window.__ready,icons:window.__icons,tried:window.__pc.perf.tried}));
  const d=await p.evaluate(async()=>{const g=window.__gl,f=()=>({...g}),a=f();let n=0;const t=performance.now();while(performance.now()-t<5000){await new Promise(requestAnimationFrame);n++}const z=f();return {leak:(z.buf-z.del)-(a.buf-a.del),draw:z.draw-a.draw}});
  console.log(`run ${run} ${visit} visit: icons ${(r.icons/1000).toFixed(1)}s, ready ${(r.ready/1000).toFixed(1)}s, ${(sent/1048576).toFixed(1)} MB sent | demo over 5 s: ${d.draw} draws, ${d.leak} buffers left behind | errors ${errs.length} ${errs[0]||''} | ${r.tried}`);
  await p.close()}
 await ctx.close();fs.rmSync(dir,{recursive:true,force:true})}
srv.close()})();
