// The person who shows the exercises: one body whose movement was prepared beforehand. figure.js puts it into the room.
// If anything here fails, figure.js shows its own drawn figure instead.
import * as T from './three.min.js';

// the name holds a hash of the content, so a phone can keep the file for good; a new file needs a new name
const FILE = 'figure/woman.431b14c482.bin';
const Attr = new T.SphereGeometry(1, 3, 2).attributes.position.constructor;   // three.min.js does not export it by name

export async function loadPerson() {
  const get = async cache => { const r = await fetch(FILE, { cache, priority: 'low' }); if (!r.ok) throw new Error(`${FILE}: ${r.status}`); return unpack(await r.arrayBuffer()) };
  try { return await get('force-cache') } catch (e) { return get('reload') }   // second try: the saved copy may be damaged
}

// The file: a length, a description (JSON), then lists of whole numbers. Most hold the step from the number before, low bytes first, then high bytes, because that packs well.
function unpack(buf) {
  const u8 = new Uint8Array(buf), n = new DataView(buf).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(u8.subarray(4, 4 + n)));
  let at = 4 + n; const take = k => u8.subarray(at, at += H[k]), nv = H.verts, nt = H.tris;
  const wide = a => { const m = a.length / 2, o = new Int32Array(m); for (let i = 0; i < m; i++) { const z = a[i] | a[m + i] << 8; o[i] = z & 1 ? -(z + 1) / 2 : z / 2 } return o };
  const sum = (a, from, len) => { for (let i = from + 1; i < from + len; i++) a[i] += a[i - 1] };
  const xyz = a => { const o = new Float32Array(nv * 3); for (let c = 0; c < 3; c++) { sum(a, c * nv, nv); for (let i = 0; i < nv; i++) o[i * 3 + c] = a[c * nv + i] / 8000 } return o };
  const four = (a, s) => { const o = new Float32Array(nv * 4); for (let c = 0; c < 4; c++) for (let i = 0; i < nv; i++) o[i * 4 + c] = a[c * nv + i] / s; return o };
  const D = { bones: H.bones, eye: H.eyes[0], marks: H.marks, pos: xyz(wide(take('pos'))), bone: four(take('wi'), 1), weight: four(take('ww'), 255), kind: Float32Array.from(take('kind')), index: [], low: {}, clips: {} };
  const t = wide(take('idx')); sum(t, 0, nt); for (let i = 0; i < nt; i++) { const b = t[i] + t[nt + i]; D.index.push(t[i], b, b + t[2 * nt + i]) }
  for (const k of H.fixes) D.low[k] = xyz(wide(take('x_' + k)));
  for (const k in H.clips) { const { frames, down } = H.clips[k], a = wide(take('c_' + k)); for (let c = 0; c < H.bones * 7; c++) sum(a, c * frames, frames); D.clips[k] = { frames, down, a } }
  if (at !== u8.length) throw new Error('figure file is incomplete');
  return D;
}

// Every point follows up to four bones (dual quaternions: a turn uQ and a shift uD per bone). The graphics chip does this, not the processor.
const bend = n => `attribute vec4 aBone,aWeight; uniform vec4 uQ[${n}],uD[${n}]; vec4 q0,q1;
void blend(){ q0=vec4(0.);q1=vec4(0.); vec4 a=uQ[int(aBone.x)];
 for(int i=0;i<4;i++){ int b=int(aBone[i]); float w=aWeight[i]; if(dot(uQ[b],a)<0.)w=-w; q0+=w*uQ[b]; q1+=w*uD[b]; } float l=length(q0); q0/=l;q1/=l; }
vec3 turn(vec3 v){ return v+2.*cross(q0.xyz,cross(q0.xyz,v)+q0.w*v); }
vec3 move(vec3 v){ return turn(v)+2.*(q0.w*q1.xyz-q1.w*q0.xyz+cross(q0.xyz,q1.xyz)); }
`;
// Colours by kind of point: 0 skin, 1 shirt, 2 shorts, 3 eye, 4 hair bun. Short hair, brows and lips go by their place on the head, seen from the eye.
const PAINT = `vec3 k_=diffuseColor.rgb, r_=vec3(abs(vRest.x),vRest.yz)-uEye;
if(vKind<.5){
 float edge_=mix(.052, mix(.012,-.055,smoothstep(-.085,-.120,r_.z)), smoothstep(-.030,-.062,r_.z));
 float ear_=smoothstep(.020,.016,length(vec2(r_.y+.012,(r_.z+.086)*.9))-.012)*step(.028,r_.x);
 k_=mix(k_,cHair,smoothstep(-.004,.004,r_.y-edge_)*(1.-ear_));
 k_=mix(k_,mix(k_,cHair,.62),smoothstep(1.,.55,length(vec2((r_.x-.003)/.022,(r_.y-.0215+.012*pow(abs(r_.x-.006)/.02,2.))/.0036)))*step(-.05,r_.z));
 k_=mix(k_,k_*vec3(.86,.62,.58),.7*smoothstep(1.,.7,length(vec2(abs(vRest.x)/.026,(r_.y+.071)/.0085)))*step(-.03,r_.z));
} else if(vKind<1.5) k_=cShirt; else if(vKind<2.5) k_=cShorts;
else if(vKind<3.5){ float i_=length(r_.xy-vec2(0.,.0012)); vec3 iris_=mix(vec3(.012),vec3(.10,.055,.03),smoothstep(.0024,.0032,i_));
 k_=mix(iris_,vec3(.46,.43,.40)*(1.-.55*smoothstep(-.001,.0065,r_.y)),smoothstep(.0060,.0072,i_)); }
else k_=cHair;
diffuseColor.rgb=k_;`;

export function buildPerson(D, dark) {
  const shaped = p => { const g = new T.BufferGeometry(); g.setAttribute('position', new Attr(p, 3)); g.setIndex(D.index); g.computeVertexNormals(); return g };
  const g = shaped(D.pos), N = g.attributes.normal.array, zero = new Attr(new Float32Array(N.length), 3);
  g.setAttribute('aBone', new Attr(D.bone, 4)); g.setAttribute('aWeight', new Attr(D.weight, 4)); g.setAttribute('aKind', new Attr(D.kind, 1));
  // the body is shaped a little differently at the lowest point (hips, knees): how far each point moves, and its shading
  const none = [zero, zero], low = {}; for (const k in D.low) { const L = D.low[k], n = shaped(D.pos.map((x, i) => x + L[i])).attributes.normal.array; low[k] = [new Attr(L, 3), new Attr(n.map((x, i) => x - N[i]), 3)] }
  const wear = ([p, n]) => { if (g.attributes.aLow !== p) { g.setAttribute('aLow', p); g.setAttribute('aLowN', n) } }; wear(none);
  const Q = new Float32Array(D.bones * 4), E = new Float32Array(D.bones * 4), u = { uQ: { value: Q }, uD: { value: E }, uLow: { value: 0 } }, col = c => ({ value: new T.Color(c) });
  const mat = new T.MeshStandardMaterial({ color: 0xc99f84, roughness: 0.78 });
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, u, { cShirt: col(dark ? 0x33a591 : 0x2b8f80), cShorts: col(dark ? 0x5d7288 : 0x2b3440), cHair: col(dark ? 0x3a2e28 : 0x2a211d), uEye: { value: new T.Vector3(...D.eye) } });
    s.vertexShader = bend(D.bones) + 'attribute vec3 aLow,aLowN; attribute float aKind; uniform float uLow; varying float vKind; varying vec3 vRest;\n' + s.vertexShader
      .replace('#include <beginnormal_vertex>', 'blend(); vRest=position; vKind=aKind; vec3 objectNormal=turn(normal+aLowN*uLow);').replace('#include <begin_vertex>', 'vec3 transformed=move(position+aLow*uLow);');
    s.fragmentShader = 'varying vec3 vRest; varying float vKind; uniform vec3 cShirt,cShorts,cHair,uEye;\n' + s.fragmentShader.replace('#include <color_fragment>', PAINT);
  };
  // the shadow is the same body pressed flat on the floor
  const flat = new T.MeshBasicMaterial({ color: dark ? 0x0b1415 : 0xd3dcd9 });
  flat.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = bend(D.bones) + s.vertexShader.replace('#include <begin_vertex>', 'blend(); vec3 transformed=move(position); transformed.xz+=vec2(-.30,-.22)*transformed.y; transformed.y=.003;') };
  const root = new T.Group(); root.rotation.y = Math.PI / 2;   // faces +x, like the drawn figure
  for (const m of [mat, flat]) { const o = new T.Mesh(g, m); o.frustumCulled = false; root.add(o) }
  const v = new Float32Array(7);
  return {
    root,
    // s: seconds since the exercise began. still: only the lowest position, for people who asked their phone for less motion
    pose(ex, s, still) {
      const C = D.clips[ex], last = C.frames - 1, f = still ? C.down : frameAt(C, ex, s), i = Math.floor(f), j = Math.min(last, i + 1), r = f - i;
      wear(low[ex] || none); u.uLow.value = low[ex] ? Math.max(0, Math.min(f / C.down, C.down < last ? (last - f) / (last - C.down) : 1)) : 0;
      for (let b = 0; b < D.bones; b++) {
        for (let c = 0; c < 7; c++) { const at = (b * 7 + c) * C.frames; v[c] = (C.a[at + i] * (1 - r) + C.a[at + j] * r) / (c < 4 ? 16000 : 8000) }
        const l = Math.hypot(v[0], v[1], v[2], v[3]), x = v[0] / l, y = v[1] / l, z = v[2] / l, w = v[3] / l, X = v[4], Y = v[5], Z = v[6], o = b * 4;
        Q[o] = x; Q[o + 1] = y; Q[o + 2] = z; Q[o + 3] = w;
        E[o] = (X * w + Y * z - Z * y) / 2; E[o + 1] = (-X * z + Y * w + Z * x) / 2; E[o + 2] = (X * y - Y * x + Z * w) / 2; E[o + 3] = -(X * x + Y * y + Z * z) / 2;
      }
    },
    // where the 'head' or the near 'foot' is now
    spot(name, out) {
      const [b, x, y, z] = D.marks[name], o = b * 4, q = [Q[o], Q[o + 1], Q[o + 2], Q[o + 3]], e = [E[o], E[o + 1], E[o + 2], E[o + 3]];
      const cx = q[1] * z - q[2] * y + q[3] * x, cy = q[2] * x - q[0] * z + q[3] * y, cz = q[0] * y - q[1] * x + q[3] * z;
      out.set(x + 2 * (q[1] * cz - q[2] * cy + q[3] * e[0] - e[3] * q[0] + q[1] * e[2] - q[2] * e[1]), y + 2 * (q[2] * cx - q[0] * cz + q[3] * e[1] - e[3] * q[1] + q[2] * e[0] - q[0] * e[2]), z + 2 * (q[0] * cy - q[1] * cx + q[3] * e[2] - e[3] * q[2] + q[0] * e[1] - q[1] * e[0]));
      return root.localToWorld(out);
    },
  };
}

// Where in the prepared movement we are after s seconds.
// Squat: down 1.7 s, hold 0.4 s, up 1.7 s, stand 1 s. Close to standing it is slower than the recorded people were, so standing straight can be seen.
const TOP = 0.36, SLOW = 0.804, near = c => c > SLOW ? TOP + (c - SLOW) / 1.4 : TOP * (0.405 * c / SLOW + 0.595 * (c / SLOW) ** 2);
function frameAt(C, ex, s) {
  const last = C.frames - 1, ease = x => (1 - Math.cos(Math.PI * x)) / 2;
  if (ex === 'plank') return last * ease(s / 2);
  if (ex === 'squat') { const c = s % 4.8; return c < 1.7 ? C.down * near(c) : c < 2.1 ? C.down : c < 3.8 ? last - (last - C.down) * near(3.8 - c) : last }
  const c = s % 4;   // lunge: down 1.4 s, hold 0.4 s, up 1.4 s, pause 0.8 s
  return last * (c < 1.4 ? ease(c / 1.4) : c < 1.8 ? 1 : c < 3.2 ? ease((3.2 - c) / 1.4) : 0);
}
