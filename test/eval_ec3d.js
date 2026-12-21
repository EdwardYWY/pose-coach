// Offline evaluation of site/coach.js on EC3D (OpenPose 2D detections, expert labels).
// Runs the exact same Session code as the web page, frame by frame, without video decoding.
// Usage: node test/eval_ec3d.js ec3d.json [fps] [stride]
// stride N keeps every N-th frame, to simulate a slow phone (30 fps / N).
import fs from 'node:fs';
import { Session, CFG } from '../site/coach.js';
if (process.env.CFG) Object.assign(CFG, JSON.parse(process.env.CFG));   // e.g. CFG='{"shallowTol":15}' for tuning on dev

const [file, fpsArg, strideArg] = process.argv.slice(2);
const STRIDE = +strideArg || 1, FPS = +fpsArg || 30, DT = 1000 / FPS;
const data = JSON.parse(fs.readFileSync(file, 'utf8'));
const ACT = { SQUAT: 'squat', Lunges: 'lunge', Plank: 'plank' };
const LABEL = { SQUAT: { 1: '正确', 2: '脚太宽', 3: '膝盖内扣', 4: '蹲不够深', 5: '上身前倾', 10: '未知' }, Lunges: { 1: '正确', 4: '蹲不够深', 6: '膝盖过脚尖' }, Plank: { 1: '正确', 7: '塌腰', 8: '弓背' } };

function run(seq, BASE, calibrate, skipMs = 0) {
  const s = new Session(ACT[seq.act], BASE);
  const views = {};
  let t = 0;
  if (calibrate) s.startCal(0);
  const t0 = performance.now();
  for (let i = 0; i < seq.lm.length; i++) {
    if (i % STRIDE) { t += DT; continue }
    const lm = seq.lm[i];
    const pose = lm.map(([x, y, v]) => ({ x, y, visibility: v }));
    const o = s.step(pose, seq.W, seq.H, t);
    if (skipMs && t < skipMs) { s.reps.length = 0; s.hold = 0; s.goodHold = 0; s.badSec = 0 }
    if (o.view) views[o.view] = (views[o.view] || 0) + 1;
    t += DT;
  }
  return { s, views, ms: performance.now() - t0 };
}
const mainView = v => Object.entries(v).sort((a, b) => b[1] - a[1])[0]?.[0] || 'none';

const rows = []; let totalFrames = 0, totalMs = 0;
const groups = {};
for (const q of data) (groups[`${q.act}|${q.sub}|${q.cam}`] ||= []).push(q);

for (const [g, seqs] of Object.entries(groups)) {
  const correct = seqs.find(q => q.label === 1);
  // personal baseline: calibrate on this person's correct sequence from the same camera (first 5 reps / first 10 s)
  const BASE = {};
  let calRun = null;
  if (correct) { calRun = run(correct, BASE, true); calRun.endMs = calRun.s.calEndMs }
  for (const q of seqs) {
    for (const mode of ['generic', 'personal']) {
      if (mode === 'personal' && !Object.keys(BASE).length) continue;
      const r = run(q, mode === 'personal' ? BASE : {}, false, mode === 'personal' && q === correct ? (calRun?.endMs || 0) : 0);
      totalFrames += q.lm.length; totalMs += r.ms;
      const s = r.s;
      const reps = s.reps.slice().reverse();
      rows.push({
        act: q.act, sub: q.sub, cam: q.cam, label: q.label, labelName: LABEL[q.act][q.label] ?? q.label, mode, view: mainView(r.views),
        gtReps: q.gtReps, counted: s.n,
        reps: reps.length,
        lean: reps.filter(x => x.ids.includes('lean')).length,
        valgus: reps.filter(x => x.ids.includes('valgus')).length,
        kneefwd: reps.filter(x => x.ids.includes('kneefwd')).length,
        shallow: reps.filter(x => x.ids.includes('shallow')).length,
        hold: +s.hold.toFixed(1), goodHold: +s.goodHold.toFixed(1), badSec: +s.badSec.toFixed(1),
        sagSec: 0, pikeSec: 0,
        meanT: reps.length && reps[0].t != null ? +(reps.reduce((a, x) => a + (x.t ?? 0), 0) / reps.length).toFixed(1) : null,
        meanV: reps.length && reps[0].v != null ? +(reps.reduce((a, x) => a + (x.v ?? 0), 0) / reps.length).toFixed(2) : null,
        meanK: reps.length ? +(reps.reduce((a, x) => a + x.k, 0) / reps.length).toFixed(0) : null,
      });
    }
  }
}
fs.writeFileSync('test/ec3d_results.json', JSON.stringify(rows, null, 1));
console.log(`frames ${totalFrames}, analysis time ${totalMs.toFixed(0)} ms => ${(totalFrames / (totalMs / 1000)).toFixed(0)} frames/s (${(totalFrames / FPS / (totalMs / 1000)).toFixed(0)}x real time at ${FPS} fps)`);
