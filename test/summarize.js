import fs from 'node:fs';
const SPLIT = process.argv[2] || 'all'; const DEV = ['Hugues', 'Sena'];
const R = JSON.parse(fs.readFileSync('test/ec3d_results.json', 'utf8')).filter(x => SPLIT === 'all' || (SPLIT === 'dev') === DEV.includes(x.sub));
console.log('subjects:', SPLIT);
const pct = (a, b) => b ? Math.round(100 * a / b) + '%' : '—';
const sum = (xs, f) => xs.reduce((a, x) => a + f(x), 0);
const out = [];
const P = s => out.push(s);

P('## 1. 数次数（generic 模式，所有机位）');
for (const act of ['SQUAT', 'Lunges']) for (const cam of ['6_1', '6_2', '6_3', '6_4']) {
  const xs = R.filter(x => x.act === act && x.cam === cam && x.mode === 'generic' && x.gtReps > 0);
  const exact = xs.filter(x => x.counted === x.gtReps).length, err = sum(xs, x => Math.abs(x.counted - x.gtReps)), gt = sum(xs, x => x.gtReps);
  P(`${act} ${cam} (${[...new Set(xs.map(x => x.view))]}): 完全数对 ${exact}/${xs.length} 段, 实际 ${gt} 次, 数出 ${sum(xs, x => x.counted)} 次, 误差合计 ${err}`);
}
const table = (title, act, cams, field, labels) => {
  P(`\n## ${title}`);
  for (const mode of ['generic', 'personal']) {
    const cells = labels.map(l => { const xs = R.filter(x => x.act === act && cams.includes(x.cam) && x.mode === mode && x.label === l); return `${xs[0]?.labelName ?? l}: ${pct(sum(xs, x => x[field]), sum(xs, x => x.reps))} (${sum(xs, x => x[field])}/${sum(xs, x => x.reps)})` });
    P(`${mode.padEnd(8)} ${cells.join(' | ')}`);
  }
};
table('2. 深蹲 上身前倾提醒（侧面机位 6_1,6_2）：被提醒的次数比例', 'SQUAT', ['6_1', '6_2'], 'lean', [1, 2, 3, 4, 5]);
table('3. 深蹲 膝盖内扣提醒（正面机位 6_3,6_4）', 'SQUAT', ['6_3', '6_4'], 'valgus', [1, 2, 3, 4, 5]);
table('2b. 深蹲 膝盖比标准更往前（侧面机位，只在有个人标准时）', 'SQUAT', ['6_1', '6_2'], 'kneefwd', [1, 2, 3, 4, 5]);
table('4. 深蹲 "比标准浅"（侧面机位）', 'SQUAT', ['6_1', '6_2'], 'shallow', [1, 2, 3, 4, 5]);
table('5. 弓步 上身前倾提醒（应接近 0：数据里没有前倾这一类）', 'Lunges', ['6_1', '6_2'], 'lean', [1, 4, 6]);
table('6. 弓步 "比标准浅"', 'Lunges', ['6_1', '6_2'], 'shallow', [1, 4, 6]);
P('\n## 7. 平板支撑 被提醒时间占比（侧面机位 6_1,6_2,6_4）');
for (const mode of ['generic', 'personal']) {
  P(mode.padEnd(8) + ' ' + [1, 7, 8].map(l => { const xs = R.filter(x => x.act === 'Plank' && ['6_1', '6_2', '6_4'].includes(x.cam) && x.mode === mode && x.label === l); return `${xs[0]?.labelName}: ${pct(sum(xs, x => x.badSec), sum(xs, x => x.hold))}` }).join(' | '));
}
P('\n## 平均特征值（侧面，generic）');
for (const act of ['SQUAT', 'Lunges']) for (const l of [...new Set(R.filter(x => x.act === act).map(x => x.label))].sort((a, b) => a - b)) {
  const xs = R.filter(x => x.act === act && ['6_1', '6_2'].includes(x.cam) && x.mode === 'generic' && x.label === l && x.reps);
  P(`${act} ${xs[0]?.labelName}: 最低膝角 ${(sum(xs, x => x.meanK) / xs.length).toFixed(0)}°, 最大前倾 ${(sum(xs, x => x.meanT ?? 0) / xs.length).toFixed(1)}°`);
}
for (const l of [1, 2, 3, 4, 5]) { const xs = R.filter(x => x.act === 'SQUAT' && ['6_3', '6_4'].includes(x.cam) && x.mode === 'generic' && x.label === l && x.meanV != null); P(`SQUAT 正面 ${xs[0]?.labelName}: 最小膝距比 ${(sum(xs, x => x.meanV) / xs.length).toFixed(2)}`) }
console.log(out.join('\n'));
