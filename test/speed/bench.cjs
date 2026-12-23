// Speed of pose detection per model / delegate, with Chrome CPU throttling to imitate a slow phone.
// Usage: node test/speed/bench.cjs <frames dir with 0001.jpg...> <models dir> '[["full",542,1,"CPU"],["lite",542,4,"CPU"]]'
// Models dir: node test/pack_models.mjs --unpack <models dir>
// Each entry: model, input width, CPU slow-down factor, delegate. Frames: ffmpeg -i video -vf fps=24 dir/%04d.jpg
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const [frames, models, cfgArg] = process.argv.slice(2);
const site = path.join(__dirname, '../../site');
const map = u => u.startsWith('/models/') ? path.join(models, u.slice(8)) : u.startsWith('/frames/a/') ? path.join(frames, u.slice(10)) : u === '/bench.html' ? path.join(__dirname, 'bench.html') : path.join(site, u);
const type = f => /\.m?js$/.test(f) ? 'text/javascript' : f.endsWith('.html') ? 'text/html' : f.endsWith('.wasm') ? 'application/wasm' : f.endsWith('.jpg') ? 'image/jpeg' : 'application/octet-stream';
const srv = http.createServer((q, r) => { const f = map(decodeURIComponent(q.url.split('?')[0])); fs.readFile(f, (e, d) => { if (e) { r.statusCode = 404; return r.end() } r.setHeader('content-type', type(f)); r.end(d) }) }).listen(8129);
(async () => {
  const b = await chromium.launch(); const out = [];
  for (const [m, w, rate, d = 'CPU'] of JSON.parse(cfgArg)) {
    const p = await b.newPage(); const cdp = await p.context().newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate });
    await p.goto(`http://localhost:8129/bench.html?m=pose_landmarker_${m}.task&w=${w}&d=${d}`);
    await p.waitForFunction('window.result', null, { timeout: 900000 }); const r = await p.evaluate('window.result'); Object.assign(r, { rate, d }); out.push(r);
    console.log(JSON.stringify({ ...r, knee: undefined, gap: undefined })); await p.close();
  }
  fs.writeFileSync('bench_result.json', JSON.stringify(out)); await b.close(); srv.close();
})();
