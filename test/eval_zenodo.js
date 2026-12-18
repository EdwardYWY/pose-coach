// Evaluate site/coach.js on Zenodo record 18859797 (22 subjects, MediaPipe keypoints, CC-BY 4.0):
// standard squats, shallow squats, "good morning" squats (excessive forward trunk lean). One CSV = one rep.
// Usage: node test/eval_zenodo.js <folder with 00_Standard 01_Err_Shallow 02_Err_GoodMorning>
import fs from 'node:fs';
import path from 'node:path';
import { Session } from '../site/coach.js';
const root = process.argv[2];
const CLS = { '00_Standard': 'standard', '01_Err_Shallow': 'shallow', '02_Err_GoodMorning': 'goodmorning' };
const reps = [];
for (const [dir, cls] of Object.entries(CLS)) for (const f of fs.readdirSync(path.join(root, dir)).sort()) {
  const rows = fs.readFileSync(path.join(root, dir, f), 'utf8').trim().split('\n').slice(1).map(l => l.split(',').map(Number));
  const lm = rows.map(r => Array.from({ length: 33 }, (_, i) => ({ x: r[1 + i * 4], y: r[2 + i * 4], visibility: r[4 + i * 4] })));
  reps.push({ sub: f.split('_')[0], cls, file: f, lm });
}
// image aspect ratio is not given: pick the W/H that keeps thigh and shin lengths most constant within each subject
function aspectFor(lms) {
  let best = 1, bestCv = 1e9;
  for (let a = 0.3; a <= 3.5; a += 0.01) {
    let cv = 0;
    for (const [p, q] of [[23, 25], [25, 27], [24, 26], [26, 28]]) {
      const L = lms.map(lm => Math.hypot((lm[p].x - lm[q].x) * a, lm[p].y - lm[q].y));
      const m = L.reduce((s, x) => s + x, 0) / L.length; cv += Math.sqrt(L.reduce((s, x) => s + (x - m) ** 2, 0) / L.length) / m;
    }
    if (cv < bestCv) { bestCv = cv; best = a }
  }
  return best;
}
const subs = [...new Set(reps.map(r => r.sub))];
// Body proportions in the standing frame (height ≈ 4.4–5 shoulder widths) fit 16:9 landscape, not portrait.
// (Fitting bone lengths does not work here: in front views the thigh foreshortens as it points at the camera.)
const aspect = {}; for (const s of subs) aspect[s] = 16 / 9;
// a rep file starts and ends standing; add 0.5 s of the first/last frame so the state machine sees the start/end
const pad = lm => [...Array(15).fill(lm[0]), ...lm, ...Array(15).fill(lm[lm.length - 1])];
function runRep(r, BASE, sess) {
  const s = sess || new Session('squat', BASE); let t = sess ? sess.t : 0; const n0 = s.n, views = {};
  for (const lm of pad(r.lm)) { const o = s.step(lm, aspect[r.sub] * 1000, 1000, t); if (o.view) views[o.view] = (views[o.view] || 0) + 1; t += 33.3 }
  s.t = t; return { s, counted: s.n - n0, rep: s.n > n0 ? s.reps[0] : null, view: Object.entries(views).sort((a, b) => b[1] - a[1])[0]?.[0] };
}
const out = [];
for (const sub of subs) {
  const mine = reps.filter(r => r.sub === sub), std = mine.filter(r => r.cls === 'standard');
  // personal reference from this person's first 5 standard reps (as the coach would confirm)
  const BASE = {}; const cal = new Session('squat', BASE); cal.t = 0; cal.startCal(0);
  for (const r of std.slice(0, 5)) runRep(r, BASE, cal);
  for (const r of mine) for (const mode of ['generic', 'personal']) {
    if (mode === 'personal' && (!Object.keys(BASE).length || std.slice(0, 5).includes(r))) continue;
    const x = runRep(r, mode === 'personal' ? BASE : {});
    out.push({ sub, cls: r.cls, mode, view: x.view, counted: x.counted, ids: x.rep?.ids || [], info: x.rep?.info || [], k: x.rep?.k, t: x.rep?.t, aspect: aspect[sub] });
  }
}
const pct = (a, b) => b ? `${Math.round(100 * a / b)}% (${a}/${b})` : '—';
console.log('subjects', subs.length, 'reps', reps.length, 'views', JSON.stringify(out.reduce((m, x) => (m[x.view] = (m[x.view] || 0) + 1, m), {})));
console.log('aspect W/H per subject', JSON.stringify(aspect));
for (const mode of ['generic', 'personal']) {
  console.log(`\n[${mode}]`);
  for (const cls of ['standard', 'shallow', 'goodmorning']) {
    const xs = out.filter(x => x.mode === mode && x.cls === cls);
    if (!xs.length) continue;
    console.log(`${cls.padEnd(12)} 数到 ${pct(xs.filter(x => x.counted === 1).length, xs.length)} | 前倾提醒 ${pct(xs.filter(x => x.ids.includes('lean')).length, xs.length)} | 膝盖往前提醒 ${pct(xs.filter(x => x.ids.includes('kneefwd')).length, xs.length)} | 比标准浅 ${pct(xs.filter(x => x.info.includes('shallow')).length, xs.length)} | 平均最低膝角 ${(xs.filter(x => x.k).reduce((a, x) => a + x.k, 0) / xs.filter(x => x.k).length).toFixed(0)}° 平均最大前倾 ${(xs.filter(x => x.t).reduce((a, x) => a + x.t, 0) / xs.filter(x => x.t).length).toFixed(0)}°`);
  }
}
