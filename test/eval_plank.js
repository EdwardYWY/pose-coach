// Plank evaluation per hold. EC3D plank sequences are short holds (~2 s) separated by rests,
// so: calibrate on the first 3 holds of the person's correct sequence (as a coach would confirm a hold),
// then for every other hold, check whether an alert was raised during it.
// Usage: node test/eval_plank.js ec3d.json [dev|test|all] ['{"tol":15}'] [stride]  (stride N = keep every N-th frame, a slow phone)
import fs from 'node:fs';
import { Session, PLANK } from '../site/coach.js';
const [file, split = 'all', cfg, strideArg] = process.argv.slice(2);
const STRIDE = +strideArg || 1;
if (cfg && cfg !== '-') Object.assign(PLANK, JSON.parse(cfg));
const DEV = ['Hugues', 'Sena'];
const data = JSON.parse(fs.readFileSync(file, 'utf8')).filter(x => x.act === 'Plank' && ['6_1', '6_2'].includes(x.cam) && (split === 'all' || (split === 'dev') === DEV.includes(x.sub)));
const P = lm => lm.map(([x, y, v]) => ({ x, y, visibility: v }));
const res = { 1: [0, 0], 7: [0, 0], 8: [0, 0] };
for (const sub of new Set(data.map(x => x.sub))) for (const cam of ['6_1', '6_2']) {
  const seqs = data.filter(x => x.sub === sub && x.cam === cam), c = seqs.find(x => x.label === 1);
  const calHolds = [...new Set(c.repOf.filter(Boolean))].slice(0, 3);
  const B = {}, s0 = new Session('plank', B); s0.startCal(0); let t = 0;
  c.lm.forEach((lm, i) => { if (calHolds.includes(c.repOf[i])) { if (i % STRIDE === 0) s0.step(P(lm), c.W, c.H, t); t += 33.3 } });
  if (s0.cal) { // fewer than 10 s of steady hold: finish with what was collected
    const { robust } = { robust: a => { const s = [...a].sort((x, y) => x - y), q = p => s[Math.floor(p * (s.length - 1))]; return { m: q(.5), s: (q(.75) - q(.25)) / 1.35 } } };
    if (s0.cal.frames.length) B.plank = { d: robust(s0.cal.frames), n: s0.cal.frames.length };
  }
  if (!B.plank) continue;
  for (const q of seqs) {
    const s = new Session('plank', B); let t = 0; const hit = {};
    q.lm.forEach((lm, i) => { if (i % STRIDE === 0) s.step(P(lm), q.W, q.H, t); t += 33.3; const h = q.repOf[i]; if (h) hit[h] = hit[h] || !!s.live });
    for (const [h, a] of Object.entries(hit)) { if (q === c && calHolds.includes(+h)) continue; res[q.label][0] += a; res[q.label][1]++ }
  }
}
const pct = l => `${Math.round(100 * res[l][0] / res[l][1])}% (${res[l][0]}/${res[l][1]})`;
console.log(`${split} ${JSON.stringify(PLANK)}  正确撑住被提醒 ${pct(1)} | 塌腰被提醒 ${pct(7)} | 弓背被提醒 ${pct(8)}`);
