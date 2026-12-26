// Exercise analysis shared by the page and the offline test harness.
// Input: MediaPipe-style landmarks (33 points, x/y normalised, optional visibility).
// No DOM access here. Text comes from i18n.js; records keep language-neutral ids.
import { t } from './i18n.js';

const D = 180 / Math.PI;
export const ang = (a, b, c) => { const x1 = a.x - b.x, y1 = a.y - b.y, x2 = c.x - b.x, y2 = c.y - b.y, d = Math.hypot(x1, y1) * Math.hypot(x2, y2) || 1; return Math.acos(Math.max(-1, Math.min(1, (x1 * x2 + y1 * y2) / d))) * D };
export const fromVert = (lo, hi) => Math.atan2(Math.abs(hi.x - lo.x), Math.abs(hi.y - lo.y)) * D;
const cross = (a, b, p) => (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
const mid = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, v: Math.min(a.v, b.v) });
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const IDX = { sh: [11, 12], el: [13, 14], wr: [15, 16], hip: [23, 24], kn: [25, 26], an: [27, 28] };

export function body(lm, W, H) {
  const p = i => ({ x: lm[i].x * W, y: lm[i].y * H, v: lm[i].visibility ?? 1 });
  const L = {}, R = {};
  for (const k in IDX) { L[k] = p(IDX[k][0]); R[k] = p(IDX[k][1]) }
  const vis = s => ['sh', 'hip', 'kn', 'an'].reduce((t, k) => t + s[k].v, 0);
  const S = vis(L) >= vis(R) ? L : R;
  const shM = mid(L.sh, R.sh), hipM = mid(L.hip, R.hip);
  const ratio = dist(L.sh, R.sh) / (dist(shM, hipM) || 1);
  return { L, R, S, shM, hipM, view: ratio > 0.55 ? 'front' : ratio < 0.42 ? 'side' : 'angled' };
}

export const PLANK = { tol: 15, cap: 25, holdMs: 350, stableMs: 500, stableRange: 12 };
export const TOL = 15, CAL_N = 5, CAL_SEC = 10;
// rep thresholds on k: [back to start, rep started, must reach]. Front view k is a hip-height scale, not an angle.
export const CFG = { side: [155, 138, 125], front: [165, 155, 150], MIN_MS: 600,
  // shallow reps: went down at least `margin` past the start threshold but not to counting depth
  shallowMargin: 5, shallowTol: 12 };
// Filters work on time, not frame counts, so slow phones (few frames per second) behave like fast ones.
// At 30 fps these windows hold 5 and 7 frames, the values the thresholds were tuned with.
export const WIN = { k: 140, d: 210, ema: 33.3 };
export let VIEW_MS = 400;
export const setViewMs = v => { VIEW_MS = v };
const medianIn = (buf, now, win, x) => { buf.push([now, x]); while (buf.length > 1 && now - buf[0][0] > win) buf.shift(); const v = buf.map(e => e[1]).sort((a, b) => a - b); return v[v.length >> 1] };

export const EX = {
  squat: {
    name: 'ex_squat', need: ['hip', 'kn', 'an', 'sh'],
    key: b => b.view === 'front' ? 'squat_front' : 'squat_side',
    feats(b, st) {
      if (b.view === 'front') {
        const h0 = mid(b.L.an, b.R.an).y - b.hipM.y;
        // standing hip height: median of the last 5 frames, so one glitchy frame cannot inflate it
        (st.hb ||= []).push(h0); if (st.hb.length > 5) st.hb.shift(); const hm = [...st.hb].sort((x, y) => x - y)[st.hb.length >> 1];
        // it may grow at most 2% per frame: a fixed camera cannot make someone 80% taller at once (detector glitch)
        st.hmax = st.hmax ? Math.max(Math.min(hm, st.hmax * 1.02), st.hmax * 0.9985) : hm; const h = h0;
        const ad = Math.abs(b.L.an.x - b.R.an.x);
        return { k: 180 * Math.min(1, h / st.hmax), v: ad > 0 ? Math.abs(b.L.kn.x - b.R.kn.x) / ad : null }
      }
      return { k: ang(b.S.hip, b.S.kn, b.S.an), t: fromVert(b.S.hip, b.S.sh), s: fromVert(b.S.an, b.S.kn) }
    },
    live(f, base) {
      if (f.t != null) { const lim = base?.t ? base.t.m + Math.max(TOL, 2 * base.t.s) : 50; if (f.t > lim) return ['lean', 'lean_squat'] }
      // knees travelling forward: only against the person's own reference (not a universal error)
      if (f.s != null && base?.s) { if (f.s > base.s.m + Math.max(TOL, 2 * base.s.s)) return ['kneefwd', 'kneefwd'] }
      if (f.v != null) { const lim = base?.v ? base.v.m - Math.max(0.15, 2 * base.v.s) : 0.75; if (f.v < lim) return ['valgus', 'valgus'] }
      return null
    }
  },
  lunge: {
    name: 'ex_lunge', need: ['hip', 'kn', 'an', 'sh'],
    key: () => 'lunge',
    feats(b) { return { k: Math.min(ang(b.L.hip, b.L.kn, b.L.an), ang(b.R.hip, b.R.kn, b.R.an)), t: fromVert(b.hipM, b.shM) } },
    live(f, base) { const lim = base?.t ? base.t.m + Math.max(TOL, 2 * base.t.s) : 28; return f.t > lim ? ['lean', 'lean_lunge'] : null }
  },
  plank: {
    name: 'ex_plank', hold: true, need: ['sh', 'el', 'hip'],
    key: () => 'plank',
    feats(b) {
      const end = ang(b.S.hip, b.S.kn, b.S.an) < 135 ? b.S.kn : b.S.an;
      const dev = 180 - ang(b.S.sh, b.S.hip, end);
      const sag = Math.sign(cross(b.S.sh, end, b.S.hip)) === Math.sign(cross(b.S.sh, end, b.S.el));
      return { d: sag ? dev : -dev, flat: fromVert(b.S.sh, end) > 45 }
    },
    // A universal "straight line" does not work: in EC3D the correct plank of different people
    // ranged from -19 to -48 degrees on this measure. So posture alerts need the personal reference.
    live(f, base) {
      if (!base?.d) return null;
      const m = base.d.m, tol = Math.max(PLANK.tol, Math.min(PLANK.cap, 2 * base.d.s));
      if (f.d > m + tol) return ['sag', 'sag']; if (f.d < m - tol) return ['pike', 'pike']; return null
    }
  }
};

export const robust = a => { const s = [...a].sort((x, y) => x - y), q = p => s[Math.floor(p * (s.length - 1))]; return { m: q(0.5), s: (q(0.75) - q(0.25)) / 1.35 } };
export const stat = a => { const m = a.reduce((s, x) => s + x, 0) / a.length; return { m, s: Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / Math.max(1, a.length - 1)) } };

// One exercise session. step() returns what the page should show/say; the page owns UI and voice.
export class Session {
  constructor(exKey, BASE, today = '') {
    this.exKey = exKey; this.E = EX[exKey]; this.BASE = BASE; this.today = today;
    this.n = 0; this.phase = 'rest'; this.rep = null; this.reps = []; this.k = null; this.st = {};
    this.hold = 0; this.goodHold = 0; this.badSec = 0; this.lastT = 0; this.nextSay = 10;
    this.fault = null; this.faultT = 0; this.missT = 0; this.viewT = 0; this.lastSeen = 0; this.cal = null; this.live = null;
  }
  startCal(now) { this.cal = { reps: [], frames: [], start: now } }
  cancelCal() { this.cal = null }
  // Another camera, so another view: the count and the time held stay. A half finished rep and everything measured in the old picture go.
  moved(now) {
    this.phase = 'rest'; this.rep = null; this.k = null; this.kT = null; this.st = {}; this.vs = null; this.kb = []; this.db = []; this.dh = [];
    this.fault = null; this.live = null; this.missT = 0; this.viewT = 0; this.lastT = 0; this.lastSeen = now; this.cal = null;
  }

  // pose: 33 landmarks or null. Returns {cue,cls,say,meter,changed}
  step(pose, W, H, now) {
    const E = this.E, o = { cue: null, cls: '', say: null, meter: null, changed: false };
    if (!pose) { if (now - this.lastSeen > 1200) { o.cue = t('noPerson'); o.cls = 'bad'; o.say = [t('noPersonSay'), 'none', 6000] } this.live = null; return o }
    this.lastSeen = now;
    const b = body(pose, W, H);
    // The front/side guess can flicker at angled cameras. Switch only after the new view held for VIEW_MS,
    // and never in the middle of a rep (one squat measured two ways was counted twice).
    const vs = this.vs ||= { v: b.view, c: b.view, t: now };
    if (b.view !== vs.c) { vs.c = b.view; vs.t = now }
    if (vs.c !== vs.v && now - vs.t > VIEW_MS && this.phase !== 'move') { vs.v = vs.c; this.kb = []; this.k = null }
    b.view = vs.v;
    if (E.need.some(k => b.S[k].v < 0.5)) { this.missT = this.missT || now; if (now - this.missT > 1000) { o.cue = t('far'); o.cls = 'bad'; o.say = [o.cue, 'miss', 7000] } this.live = null; return o }
    this.missT = 0;
    if (this.exKey !== 'squat' && b.view === 'front') { this.viewT = this.viewT || now; if (now - this.viewT > 1500) { o.cue = t('turnSide'); o.cls = 'bad'; o.say = [t('turnSideSay'), 'view', 8000] } this.live = null; return o }
    this.viewT = 0;
    const key = E.key(b), base = this.BASE[key], f = E.feats(b, this.st);
    o.meter = { f, view: b.view, base: !!base };
    o.view = b.view;
    if (E.hold) {
      f.d = medianIn(this.db ||= [], now, WIN.d, f.d);
      // "holding" = body line steady for PLANK.stableMs; getting down / up is ignored
      (this.dh ||= []).push([now, f.d]); while (this.dh.length && now - this.dh[0][0] > PLANK.stableMs) this.dh.shift();
      const ds = this.dh.map(x => x[1]);
      const gap = this.dh.length > 1 ? (now - this.dh[0][0]) / (this.dh.length - 1) : 1e9; // ms between frames
      f.stable = this.dh.length >= (gap < 120 ? 4 : 2) && now - this.dh[0][0] > PLANK.stableMs * 0.8 - (gap < 120 ? 0 : gap) && Math.max(...ds) - Math.min(...ds) < PLANK.stableRange;
      return this.plank(f, now, key, base, o);
    }

    // median of the last 5 frames removes single-frame detection spikes, then light smoothing
    const med = medianIn(this.kb ||= [], now, WIN.k, f.k);
    const a = this.kT != null ? 1 - Math.pow(0.5, Math.max(1, now - this.kT) / WIN.ema) : 1; this.kT = now;
    this.k = this.k == null ? med : this.k * (1 - a) + med * a; const k = this.k;
    this.live = null;
    if (this.phase === 'move' && !this.cal) {
      const r = E.live(f, base);
      if (r) {
        if (!this.fault || this.fault[0] !== r[0]) { this.fault = r; this.faultT = now }
        else if (now - this.faultT > 350) { this.live = r; this.rep.f.add(r[1]); this.rep.ids.add(r[0]); o.cue = t(r[1]); o.cls = 'bad'; o.say = [t(r[1]), r[0], 5000] }
      } else this.fault = null
    } else this.fault = null;

    const [REST, MOVE, DEEP] = f.v !== undefined && this.exKey === 'squat' && key === 'squat_front' ? CFG.front : CFG.side, MIN_MS = CFG.MIN_MS;
    if (this.phase === 'rest' && k < MOVE) { this.phase = 'move'; this.rep = { k, t: f.t, s: f.s, v: f.v, f: new Set(), ids: new Set(), key, t0: now } }
    else if (this.phase === 'move') {
      const r = this.rep;
      if (k < r.k) r.k = k;
      if (f.t != null) r.t = Math.max(r.t ?? 0, f.t);
      if (f.s != null) r.s = Math.max(r.s ?? 0, f.s);
      if (f.v != null) r.v = Math.min(r.v ?? 9, f.v);
      if (k > REST) {
        // a real rep lasts at least MIN_MS and goes clearly below the start threshold
        if (now - r.t0 >= MIN_MS && r.k < DEEP) this.finishRep(r, base, o, now);
        // went down clearly but not deep enough: still a rep, with a "go deeper" warning.
        // Calibration accepts it too, so a person whose approved squat is shallow can still record a standard.
        else if (now - r.t0 >= MIN_MS && r.k < MOVE - CFG.shallowMargin) { r.short = true; this.finishRep(r, base, o, now) }
        else { this.phase = 'rest'; this.rep = null }
      }
    } else if (!this.live && this.n === 0 && !this.cal) o.cue = base ? t('goBase') : t('goGeneric');
    return o;
  }

  finishRep(r, base, o, now = 0) {
    this.phase = 'rest'; this.rep = null; o.changed = true;
    if (this.cal) {
      this.cal.reps.push(r);
      if (this.cal.reps.length >= CAL_N) {
        const R = this.cal.reps, st = a => a.length ? stat(a) : null;
        this.BASE[r.key] = { k: st(R.map(x => x.k)), t: st(R.filter(x => x.t != null).map(x => x.t)), s: st(R.filter(x => x.s != null).map(x => x.s)), v: st(R.filter(x => x.v != null).map(x => x.v)), n: R.length, date: this.today };
        this.cal = null; this.calEndMs = now; o.calDone = r.key; o.cue = t('calDone'); o.cls = 'good'; o.say = [t('calDoneSay'), null];
      } else { o.cue = t('calProg', this.cal.reps.length, CAL_N); o.cls = 'cal'; o.say = [String(this.cal.reps.length), null] }
      return;
    }
    const info = [], side = r.key !== 'squat_front';
    // depth: compared with the personal standard when there is one (side view), otherwise "did not reach counting depth"
    const pk = side && base?.k ? r.k - base.k.m : null;
    const tooShallow = pk != null ? pk > Math.max(CFG.shallowTol, 2 * base.k.s) : !!r.short;
    if (tooShallow) { r.f.add('deeper'); r.ids.add('shallow') }
    else if (pk != null && pk < -20) info.push('deep');
    this.n++;
    const alerts = [...r.f];
    const rec = { i: this.n, k: r.k, t: r.t, s: r.s, v: r.v, alerts, ids: [...r.ids], info, coach: null, base: !!base, view: r.key === 'squat_front' ? 'front' : 'side' };
    this.reps.unshift(rec); o.rep = rec;
    if (alerts.length) { o.cue = t('repBad', this.n, t(alerts[0])); o.cls = 'bad'; o.say = [t('repBadSay', this.n, t(alerts[0])), null] }
    else { o.cue = t('repOk', this.n, info.length ? t(info[0]) : ''); o.cls = 'good'; o.say = [this.n % 5 === 0 ? t('say5', this.n) : t('sayN', this.n), null] }
  }

  plank(f, now, key, base, o) {
    const dt = this.lastT ? Math.min(0.2, (now - this.lastT) / 1000) : 0; this.lastT = now;
    this.live = null;
    if (!f.flat || !f.stable) { this.fault = null; if (!this.cal) o.cue = f.flat ? t('plankSteady') : t('plankDown'); return o }
    if (this.cal) {
      this.cal.frames.push(f.d); const sec = (now - this.cal.start) / 1000;
      o.cue = t('calHold', Math.max(0, Math.ceil(CAL_SEC - sec))); o.cls = 'cal';
      if (sec >= CAL_SEC) { this.BASE[key] = { d: robust(this.cal.frames), n: this.cal.frames.length, date: this.today }; this.cal = null; this.calEndMs = now; o.calDone = key; o.cue = t('calPlankDone'); o.cls = 'good'; o.say = [t('calPlankDoneSay'), null] }
      return o
    }
    this.hold += dt;
    const r = EX.plank.live(f, base);
    if (r) { if (!this.fault || this.fault[0] !== r[0]) { this.fault = r; this.faultT = now } } else this.fault = null;
    if (!base) { this.goodHold += dt; o.cue = t('plankNoBase'); o.cls = ''; if (this.goodHold >= this.nextSay) { o.say = [t('secs', this.nextSay), null]; this.nextSay += 10; o.changed = true } return o }
    if (this.fault && now - this.faultT > PLANK.holdMs) { this.live = this.fault; o.cue = t(this.fault[1]); o.cls = 'bad'; o.say = [o.cue, this.fault[0], 5000]; this.badSec += dt; this.lastBad = this.fault[1] }
    else { this.goodHold += dt; o.cue = t('plankGood'); o.cls = 'good' }
    if (this.goodHold >= this.nextSay) { o.say = [t('secs', this.nextSay), null]; this.nextSay += 10; o.changed = true }
    return o
  }
}
