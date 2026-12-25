// Makes the model files in site/models/ from Google's original .task files, and lists them in site/early.js.
//   node test/pack_models.mjs <pose_landmarker_full.task> <pose_landmarker_lite.task>
//   node test/pack_models.mjs --unpack <folder>     puts .task files back together (for test/speed/bench.cjs)
//   node test/pack_models.mjs --check               are the files, names and sizes on the site in order? (runs before every publish)
// Nothing is lost or rounded; it only makes the download smaller:
//  * Both .task files hold their own copy of the same 3 MB "find the person" network. Here it is stored once.
//    (The two copies differ only in a description text; the copy from "full" is used.)
//  * The numbers are 16 bit. First all first bytes, then all second bytes: gzip packs that 5% smaller.
//  * The name holds a hash of the content, so a phone can keep a file for good and never sees an old one.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { createHash } from 'node:crypto'; import { fileURLToPath } from 'node:url';
const site = path.join(path.dirname(fileURLToPath(import.meta.url)), '../site'), pkg = path.join(site, '../pkg/package'), dir = path.join(site, 'models'), early = path.join(site, 'early.js');
const hash = b => createHash('sha256').update(b).digest('hex').slice(0, 10);
const split = b => { const n = b.length, h = (n + 1) >> 1, o = Buffer.alloc(n); for (let i = 0; i < n; i++)o[i & 1 ? h + (i >> 1) : i >> 1] = b[i]; return o };
const LIST = /\/\*files\*\/(.*)\/\*end\*\//s, list = () => JSON.parse(fs.readFileSync(early, 'utf8').match(LIST)[1]);

// .task is a zip without compression. The person network comes first, so its data always starts at byte AT.
// Google puts empty bytes before an entry so that its data starts at a multiple of 4.
const DET = 'pose_detector.tflite', LM = 'pose_landmarks_detector.tflite', AT = 2 + 30 + DET.length, gap = (at, name) => -(at + 30 + name.length) & 3;
function read(d) {
  const out = {}; let p = 0;
  for (;;) { while (!d[p]) p++; if (d.readUInt32LE(p) !== 0x04034b50) break; const n = d.readUInt32LE(p + 18), l = d.readUInt16LE(p + 26), s = p + 30 + l + d.readUInt16LE(p + 28); out[d.toString('latin1', p + 30, p + 30 + l)] = d.subarray(s, s + n); p = s + n }
  return { d, out, time: d.readUInt32LE(2 + 10) };
}
function zip(files, time) {
  const parts = [], dirs = []; let at = 0;
  for (const [name, b] of files) {
    const h = Buffer.alloc(30), c = Buffer.alloc(46), n = Buffer.from(name), g = gap(at, name); at += g;
    h.writeUInt32LE(0x04034b50, 0); h.writeUInt16LE(20, 4); h.writeUInt32LE(time, 10); h.writeUInt32LE(zlib.crc32(b), 14); h.writeUInt32LE(b.length, 18); h.writeUInt32LE(b.length, 22); h.writeUInt16LE(n.length, 26);
    c.writeUInt32LE(0x02014b50, 0); c.writeUInt16LE(0x0314, 4); h.copy(c, 6, 4, 30); c.writeUInt32LE(0x01800000, 38); c.writeUInt32LE(at, 42);
    parts.push(Buffer.alloc(g), h, n, b); dirs.push(c, n); at += 30 + n.length + b.length;
  }
  const cd = Buffer.concat(dirs), e = Buffer.alloc(22); e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(files.length, 8); e.writeUInt16LE(files.length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(at, 16);
  return Buffer.concat([...parts, cd, e]);
}
async function unpack(model) {
  globalThis.window = globalThis; await import(new URL('../site/early.js', import.meta.url)); const E = globalThis.__early, f = k => new Uint8Array(fs.readFileSync(path.join(site, E.files[k][0])));
  return Buffer.from(E.join(f('person'), f(model)));   // the same code the phone runs
}

const [a, b] = process.argv.slice(2);
if (a === '--check') {
  const F = list(), bad = [];
  for (const [k, [f, size]] of Object.entries(F)) { const d = fs.readFileSync(path.join(site, f.split('?')[0])); if (d.length !== size) bad.push(`${k}: size is ${d.length}, listed ${size}`); if (!f.includes(hash(d))) bad.push(`${k}: content does not match the hash in ${f}`) }
  for (const f of ['vision_bundle.mjs', 'wasm/vision_wasm_internal.js', 'wasm/vision_wasm_internal.wasm']) if (!fs.readFileSync(path.join(site, f)).equals(fs.readFileSync(path.join(pkg, f)))) bad.push(`${f} differs from Google's package in pkg/`);
  for (const m of ['full', 'lite']) if (Object.keys(read(await unpack(m)).out).join() !== [DET, LM].join()) bad.push(`${m}: the pieces do not make a whole model`);
  console.log(bad.join('\n') || 'files, names and sizes are in order'); process.exit(bad.length ? 1 : 0);
} else if (a === '--unpack') {
  fs.mkdirSync(b, { recursive: true }); for (const m of ['full', 'lite']) fs.writeFileSync(path.join(b, `pose_landmarker_${m}.task`), await unpack(m));
} else {
  const full = read(fs.readFileSync(a)), lite = read(fs.readFileSync(b)), person = full.out[DET], F = {}, put = (k, raw) => { const s = split(raw), n = `models/${k}.${hash(s)}.bin`; fs.writeFileSync(path.join(site, n), s); F[k] = [n, s.length] };
  if (!zip([[DET, person], [LM, full.out[LM]]], full.time).equals(full.d)) throw new Error('the full model does not come back byte for byte');
  fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
  put('person', person);
  for (const [k, m] of [['full', full], ['lite', lite]]) { const z = zip([[DET, person], [LM, m.out[LM]]], m.time); put(k, Buffer.concat([z.subarray(0, AT), z.subarray(AT + person.length)])) }
  const w = fs.readFileSync(path.join(site, 'wasm/vision_wasm_internal.wasm')); F.engine = [`wasm/vision_wasm_internal.wasm?${hash(w)}`, w.length];
  fs.writeFileSync(early, fs.readFileSync(early, 'utf8').replace(LIST, () => `/*files*/${JSON.stringify(F)}/*end*/`));
  const gz = f => zlib.gzipSync(fs.readFileSync(f)).length, mb = n => (n / 1e6).toFixed(2) + ' MB';
  console.log(`before: full ${mb(gz(a))}, lite ${mb(gz(b))}`); for (const k of ['person', 'full', 'lite']) console.log(`${F[k][0]} ${mb(gz(path.join(site, F[k][0])))}`);
}
