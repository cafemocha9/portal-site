// 庭の樹・空・水・舞うもの（「うつろひ」の自然を、中庭の大きさに移したもの）
import * as T from 'three';
import { small, clamp, lerp, ss, R, V, rr, gauss } from './util.js';
export const TS = .56, TY = -.35;
export const court = new T.Group();
const S = [
 { // 春　久方の光のどけき
  L: [.128, .195, -.95], Lc: ['#ffc08c', 3.3], disk: ['#ffdcae', 4.6], dr: .030, moon: 0,
  top: ['#34478f', .42], mid: ['#a8719f', .50], hor: ['#ffb48c', .80], mt: ['#5d4c86', .36],
  amb: ['#b9a6ea', .52], gnd: ['#d9808e', .30], fill: ['#ffd0da', .62], fog: ['#e8a4a4', .55], fogK: .0045,
  body: ['#33385c', .3], star: 0, cloud: .62, sway: 1, fall: .55, wind: .55, fly: 0, lamp: .5, ray: .34, exp: .98, wave: 1 },
 { // 夏　沢の蛍
  L: [-.125, .225, -.965], Lc: ['#a9c8ff', 1.5], disk: ['#e4eeff', 1.5], dr: .023, moon: 1,
  top: ['#050d26', .8], mid: ['#0b2742', .75], hor: ['#1f5a63', .62], mt: ['#071a26', .55],
  amb: ['#5f8fb8', .36], gnd: ['#1d5a4c', .36], fill: ['#86b8c8', .40], fog: ['#1f5a63', .42], fogK: .004,
  body: ['#04141c', .6], star: 1.5, cloud: .12, sway: .7, fall: .35, wind: .22, fly: 1, lamp: 1.7, ray: .22, exp: 1.25, wave: .55 },
 { // 秋　からくれなゐ
  L: [.105, .058, -.99], Lc: ['#ff7a34', 3.9], disk: ['#ffa550', 7], dr: .043, moon: 0,
  top: ['#1b1440', .55], mid: ['#7c2444', .50], hor: ['#f0622c', .72], mt: ['#33122f', .42],
  amb: ['#a88bb4', .36], gnd: ['#c04a34', .28], fill: ['#ffb49a', .46], fog: ['#e0603c', .36], fogK: .004,
  body: ['#4a0a12', .42], star: .15, cloud: .72, sway: 1.1, fall: .75, wind: .75, fly: 0, lamp: 1.1, ray: .36, exp: 1.02, wave: .85 },
 { // 冬　有明の月
  L: [-.062, .172, -.98], Lc: ['#c4dcff', 1.5], disk: ['#eef3ff', .98], dr: .066, moon: 1,
  top: ['#0c1a42', .7], mid: ['#284a82', .55], hor: ['#a59fc4', .52], mt: ['#3c588c', .42],
  amb: ['#8fb0ea', .40], gnd: ['#7f9ccc', .22], fill: ['#c4d8fa', .34], fog: ['#93a6d0', .42], fogK: .005,
  body: ['#0e1c36', .5], star: .45, cloud: .3, sway: .35, fall: .5, wind: .2, fly: 0, lamp: 1.6, ray: .2, exp: 1.12, wave: .35 }];

S.push({ ...S[3], top: ['#16233f', .8], mid: ['#26364f', .8], hor: ['#475569', .8], mt: ['#0c1420', .5], fog: ['#1a2230', .3], body: ['#04070c', .5], amb: ['#7d90ae', .34], fill: ['#a9b8d0', .26], gnd: ['#39424f', .2], cloud: .5, star: .3, sway: .25, wave: .25 });
const COLS = ['Lc', 'disk', 'top', 'mid', 'hor', 'mt', 'amb', 'gnd', 'fill', 'fog', 'body'], NUMS = ['dr', 'moon', 'fogK', 'star', 'cloud', 'sway', 'fall', 'wind', 'fly', 'lamp', 'ray', 'exp', 'wave'];
export const MOON = V(-.42, .74, -.52).normalize();
const DC = [.34, .62, .36, .60, .8], DW = [.50, .95, .62, .95];
const mkPal = (s, d) => { const o = {}; for (const c of COLS) o[c] = new T.Color(s[c][0]).multiplyScalar(s[c][1] * d); for (const n of NUMS) o[n] = s[n]; return o; };
export const WIN = S.slice(0, 4).map((s, i) => ({ ...mkPal(s, DW[i]), L: V(...s.L).normalize() }));
const PAL = S.map((s, i) => { const o = mkPal(s, DC[i]); o.moon = 1; o.dr = .045; o.disk = new T.Color(['#ffd9c8', '#dfeaff', '#ff9a78', '#eaf1ff', '#c9d6e8'][i]).multiplyScalar(1.5); o.Lc = new T.Color(['#e9b8dc', '#a9c8ff', '#ff8c60', '#c4dcff', '#9fb4d4'][i]).multiplyScalar([1.5, 1.35, 1.7, 1.5, .8][i]); return o; });
for (const s of S) s.L = MOON;
export const U = { uTime: { value: 0 }, uCam: { value: V(0, 0, 0) }, uL: { value: MOON }, uA: { value: 4 }, uB: { value: 4 }, uT: { value: 1 }, uGust: { value: V(0, 0, 0) }, uShake: { value: new T.Vector4(0, 0, 0, -99) },
  uLP: { value: V(0, 0, 0) }, uLD: { value: V(0, 0, -1) }, uLC: { value: new T.Color(0, 0, 0) }, uRip: { value: Array.from({ length: 10 }, () => new T.Vector4(0, 0, -99, 0)) }, uNoise: { value: null }, uAtlas: { value: null }, uRes: { value: new T.Vector2(1, 1) }, uRefl: { value: null } };
for (const c of COLS) U['c_' + c] = { value: new T.Color() }; for (const n of NUMS) U['f_' + n] = { value: 0 };
export function palette(a, b, k) { a = PAL[a]; b = PAL[b]; k = ss(0, 1, k); for (const c of COLS) U['c_' + c].value.copy(a[c]).lerp(b[c], k); for (const n of NUMS) U['f_' + n].value = lerp(a[n], b[n], k); }
palette(4, 4, 1);
/* ───── 下ごしらえ：雑音と葉の図版 ───── */
{ const N = 256, d = new Uint8Array(N * N * 4);
  for (let c = 0; c < 4; c++) { const g = [4, 8, 16, 32, 64].map(p => ({ p, v: Float32Array.from({ length: p * p }, R) }));
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let s = 0, a = .5;
      for (const { p, v } of g) { const X = x / N * p, Y = y / N * p, i = X | 0, j = Y | 0; let u = X - i, w = Y - j; u = u * u * (3 - 2 * u); w = w * w * (3 - 2 * w); const i1 = (i + 1) % p, j1 = ((j + 1) % p) * p, j0 = j * p; s += a * lerp(lerp(v[j0 + i], v[j0 + i1], u), lerp(v[j1 + i], v[j1 + i1], u), w); a *= .5; }
      d[(y * N + x) * 4 + c] = clamp((s - .484) * 1.7 + .5) * 255; } }
  const t = new T.DataTexture(d, N, N); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; U.uNoise.value = t; }
{ const C = 256, c = document.createElement('canvas'); c.width = C * 4; c.height = C * 2; const g = c.getContext('2d');
  const at = (cx, cy, r, a, f) => { g.save(); g.translate(cx, cy); g.rotate(a); g.scale(r, r); f(); g.restore(); };
  const petal = () => { const q = g.createLinearGradient(0, 0, 0, -1); q.addColorStop(0, '#e2708f'); q.addColorStop(.35, '#f7c6d2'); q.addColorStop(1, '#fff6f7'); g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-.62, -.35, -.5, -.95, -.12, -1); g.lineTo(0, -.86); g.lineTo(.12, -1); g.bezierCurveTo(.5, -.95, .62, -.35, 0, 0); g.fill(); g.strokeStyle = 'rgba(190,80,115,.25)'; g.lineWidth = .025; g.stroke(); };
  const flower = () => { for (let i = 0; i < 5; i++) { g.save(); g.rotate(i * Math.PI * .4); petal(); g.restore(); } g.strokeStyle = '#d2577a'; g.lineWidth = .03; for (let i = 0; i < 9; i++) { const a = i * .698; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * .3, Math.sin(a) * .3); g.stroke(); g.fillStyle = '#ffd66e'; g.beginPath(); g.arc(Math.cos(a) * .32, Math.sin(a) * .32, .045, 0, 7); g.fill(); } };
  const leaf = () => { const q = g.createLinearGradient(-.4, 0, .4, 0); q.addColorStop(0, '#cfd6c8'); q.addColorStop(.49, '#ffffff'); q.addColorStop(.51, '#b9c2b2'); q.addColorStop(1, '#e8eee0'); g.fillStyle = q; g.beginPath(); g.moveTo(0, .1); g.bezierCurveTo(-.55, -.2, -.42, -.75, 0, -1); g.bezierCurveTo(.42, -.75, .55, -.2, 0, .1); g.fill(); };
  const maple = () => { g.fillStyle = '#fff'; g.beginPath(); const L = [[-2.35, .5], [-1.5, .82], [-.75, .98], [0, 1.08], [.75, .98], [1.5, .82], [2.35, .5]]; g.moveTo(0, .12);
    L.forEach(([a, r], i) => { const p = (an, ra) => [Math.sin(an) * ra, -Math.cos(an) * ra], w = .17; g.lineTo(...p(a - .33, i ? .33 : .16)); g.lineTo(...p(a - w, r * .62)); g.lineTo(...p(a, r)); g.lineTo(...p(a + w, r * .62)); }); g.lineTo(0, .12); g.fill();
    g.strokeStyle = 'rgba(110,30,20,.42)'; g.lineWidth = .025; for (const [a, r] of L) { g.beginPath(); g.moveTo(0, .1); g.lineTo(Math.sin(a) * r * .85, -Math.cos(a) * r * .85); g.stroke(); } g.strokeStyle = '#c9a59a'; g.lineWidth = .05; g.beginPath(); g.moveTo(0, .1); g.lineTo(.08, .5); g.stroke(); };
  const many = (k, n, r0, r1, spread, f) => { for (let i = 0; i < n; i++) { const a = i * 2.4 + R(), d = Math.sqrt(i / n) * spread, r = rr(r0, r1); g.filter = `brightness(${rr(.72, 1.04)})`; at(C * k + 128 + Math.cos(a) * d, 128 + Math.sin(a) * d, r, R() * 7, f); } g.filter = 'none'; };
  many(0, 11, 36, 46, 76, flower); many(1, 17, 40, 56, 62, leaf); many(2, 9, 40, 54, 66, maple);
  for (let i = 0; i < 90; i++) { const a = R() * 7, d = Math.sqrt(R()) * 70, r = rr(16, 36), x = C * 3 + 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d * .7, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, 'rgba(255,255,255,.85)'); q.addColorStop(.6, 'rgba(240,246,255,.5)'); q.addColorStop(1, 'rgba(230,240,255,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, 2 * r, 2 * r); }
  at(128, C + 210, 165, 0, petal); at(C + 128, C + 208, 165, 0, leaf); at(C * 2 + 128, C + 145, 104, 0, maple);
  { const q = g.createRadialGradient(C * 3 + 128, C + 128, 0, C * 3 + 128, C + 128, 100); q.addColorStop(0, '#fff'); q.addColorStop(.35, 'rgba(255,255,255,.8)'); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(C * 3, C, C, C); }
  const t = new T.CanvasTexture(c); t.premultiplyAlpha = true; t.flipY = false; t.anisotropy = 4; U.uAtlas.value = t; }

/* ───── 樹：光を求めて枝を伸ばす（space colonization） ───── */
const nodes = []; const crownC = V(.1, 5.4, 0);
const isle = (x, z) => { const r = Math.hypot(x, z), a = Math.atan2(z, x), RR = 2.75 + .35 * Math.sin(a * 2 + .7) + .2 * Math.sin(a * 5) + .1 * Math.sin(a * 9 + 2); const k = 1 - r / RR; return k > 0 ? .62 * (1 - (1 - k) ** 2.4) + .05 * Math.sin(x * 4.1) * Math.cos(z * 3.7) * Math.min(1, k * 4) - .03 : -.03 + k * .5; };
{ const lobes = [[.9, 7.5, -.2, 2.1, .72, 1.8], [-1.5, 6.75, .3, 2.0, .66, 1.7], [3.1, 6.45, -.5, 1.9, .62, 1.7], [-3.5, 5.6, .5, 1.9, .56, 1.7], [.6, 5.75, 2.5, 1.9, .52, 1.3], [-1., 6.1, -2.7, 2.2, .65, 1.4], [2.6, 5.7, -2.5, 1.8, .55, 1.3], [5.0, 5.35, .3, 1.7, .5, 1.5], [-5.5, 4.45, -.4, 1.7, .44, 1.4], [6.3, 4.4, .7, 1.4, .38, 1.2], [-3.2, 4.25, 2.0, 1.35, .38, 1.0], [3.2, 4.45, 1.9, 1.4, .38, 1.0], [-6.6, 3.7, .2, .9, .28, .8]];
  const at = []; const tot = lobes.reduce((s, l) => s + l[3] * l[4] * l[5], 0), NA = 3400;
  for (const l of lobes) for (let i = 0; i < NA * l[3] * l[4] * l[5] / tot; i++) { let p; do p = V(rr(-1, 1), rr(-1, 1), rr(-1, 1)); while (p.lengthSq() > 1); at.push({ p: V(l[0] + p.x * l[3], l[1] + p.y * l[4], l[2] + p.z * l[5]), d: 1e9, n: 0 }); }
  const add = (p, par) => { nodes.push({ p, par, k: 0, r: 0 }); const id = nodes.length - 1; for (const a of at) { const d = a.p.distanceToSquared(p); if (d < a.d) { a.d = d; a.n = id; } } return id; };
  let last = -1; const tr = new T.CatmullRomCurve3([V(.55, .3, .1), V(.34, .85, .0), V(-.34, 1.45, .12), V(-.52, 2.1, .1), V(.02, 2.75, -.1), V(.36, 3.4, -.05)]);
  for (let i = 0; i <= 18; i++) last = add(tr.getPoint(i / 18), last);
  const top = last; for (const [q0, ...pt] of [[12, V(-1.3, 2.35, .5), V(-2.1, 2.5, .8), V(-2.8, 3.4, .7), V(-4.1, 3.65, .1), V(-4.8, 4.15, -.4)], [15, V(.95, 2.75, -.2), V(1.75, 2.75, .1), V(2.4, 3.6, .2), V(3.7, 3.8, -.2), V(4.9, 4.3, .5)], [16, V(-.3, 3.2, .8), V(.3, 3.7, 1.5), V(.1, 4.6, 2.2)], [14, V(-.9, 2.8, -.8), V(-.6, 3.6, -1.6), V(-1.1, 4.8, -2.3)], [17, V(-.5, 3.9, .1), V(-1.5, 4.6, .3), V(-2.2, 5.3, .4)], [18, V(1.0, 4.1, -.4), V(1.7, 4.9, -.3), V(2.8, 5.4, -.5)]]) { let q = q0; const c = new T.CatmullRomCurve3([nodes[q0].p, ...pt]), m = Math.round(c.getLength() / .19); for (let i = 1; i <= m; i++) q = add(c.getPoint(i / m).add(V(rr(-.05, .05), rr(-.04, .04), rr(-.05, .05))), q); }
  const st = .17;
  for (let it = 0; it < 130 && at.length > 20; it++) { const pull = new Map(); for (const a of at) { let v = pull.get(a.n); if (!v) pull.set(a.n, v = V(0, 0, 0)); v.add(V().subVectors(a.p, nodes[a.n].p).normalize()); }
    const nu = []; for (const [i, v] of pull) { if (nodes[i].k > 3) continue; const par = nodes[i].par >= 0 ? V().subVectors(nodes[i].p, nodes[nodes[i].par].p).normalize() : V(0, 1, 0); v.normalize().addScaledVector(par, .35).add(V(rr(-.28, .28), rr(-.2, .24), rr(-.28, .28))).normalize(); nu.push([nodes[i].p.clone().addScaledVector(v, st), i]); nodes[i].k++; }
    for (const [p, i] of nu) add(p, i);
    for (let i = at.length; i--;) if (at[i].d < .075) at.splice(i, 1); }
  nodes.forEach(n => { n.ch = []; }); nodes.forEach((n, i) => { if (n.par >= 0) nodes[n.par].ch.push(i); });
  const e = 2.25; for (let i = nodes.length; i--;) { const n = nodes[i]; n.w = n.ch.length ? n.ch.reduce((s, c) => s + nodes[c].w, 0) : 1; n.r = .0118 * n.w ** (1 / e); n.r *= 1 + 1.05 * ss(.05, .22, n.r); n.main = n.ch.length ? n.ch.reduce((a, b) => nodes[a].w > nodes[b].w ? a : b) : -1; }
  for (let q = 0; q < 3; q++) { const np = nodes.map(n => n.par >= 0 && n.main >= 0 ? n.p.clone().multiplyScalar(.5).addScaledVector(nodes[n.par].p, .25).addScaledVector(nodes[n.main].p, .25) : n.p.clone()); nodes.forEach((n, i) => n.p = np[i]); }
}
const branch = { p: [], n: [], u: [], i: [] };
function tube(pts, rad) { // 平行移動枠でねじれなく管を張る
  const seg = rad[0] > .2 ? 14 : rad[0] > .06 ? 8 : rad[0] > .025 ? 5 : 3; let nx = null, len = 0; const base = branch.p.length / 3;
  pts.forEach((p, i) => { const d = V().subVectors(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]).normalize(); if (!nx) nx = Math.abs(d.y) < .9 ? V(0, 1, 0) : V(1, 0, 0); nx = nx.clone().addScaledVector(d, -nx.dot(d)).normalize(); const b = V().crossVectors(d, nx); if (i) len += p.distanceTo(pts[i - 1]);
    for (let k = 0; k <= seg; k++) { const a = k / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), flute = rad[i] > .12 ? 1 + .10 * Math.sin(a * 3 + len * 1.3) + .06 * Math.sin(a * 7 - len * 2) : 1, r = rad[i] * flute, v = nx.clone().multiplyScalar(c).addScaledVector(b, s); branch.p.push(p.x + v.x * r, p.y + v.y * r, p.z + v.z * r); branch.n.push(v.x, v.y, v.z); branch.u.push(k / seg, len, rad[i]); } });
  for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < seg; k++) { const a = base + i * (seg + 1) + k, b = a + seg + 1; branch.i.push(a, b, a + 1, a + 1, b, b + 1); } }
nodes.forEach((n, i) => { if (n.par >= 0 && nodes[n.par].main === i) return; const P = [], r = []; if (n.par >= 0) { P.push(nodes[n.par].p); r.push(Math.min(nodes[n.par].r, n.r * 1.25)); } for (let j = i; j >= 0; j = nodes[j].main) { P.push(nodes[j].p); r.push(nodes[j].main < 0 ? .004 : nodes[j].r * (nodes[j].p.y < 1.7 && nodes[j].r > .2 ? 1 + .75 * (1 - ss(.3, 1.7, nodes[j].p.y)) : 1)); } if (P.length > 1) tube(P, r); });
for (let k = 0; k < 9; k++) { const a = k * .7 + rr(-.2, .2), L = rr(1.5, 2.6), P = [], r = []; for (let i = 0; i <= 14; i++) { const t = i / 14, an = a + Math.sin(t * 4 + k) * .28 * t, d = .1 + L * t, x = .5 + Math.cos(an) * d, z = .1 + Math.sin(an) * d; P.push(V(x, Math.max(isle(x, z), -.25) + .28 * (1 - t) ** 5 + .02 + .05 * Math.sin(t * 9 + k) * (1 - t), z)); r.push(.27 * (1 - t) ** .8 + .02); } tube(P, r); }

/* ───── 葉：1枚の札に花や葉が一房。四つの光それぞれの自己影を先に解いておく ───── */
const NL = small ? 20000 : 34000, twigs = nodes.map((n, i) => i).filter(i => nodes[i].r < .034 && nodes[i].p.y > 3.2);
const lp = new Float32Array(NL * 3), lw = new Float32Array(NL * 3), ln = new Float32Array(NL * 3), lr = new Float32Array(NL * 4), lsd = new Float32Array(NL * 4), lao = new Float32Array(NL * 2);
const G = 56, gs = 15 / G, gO = V(-7.5, 0, -7.5), grid = new Float32Array(G * G * G), gi = (x, y, z) => { const i = (x - gO.x) / gs | 0, j = (y - gO.y) / gs | 0, k = (z - gO.z) / gs | 0; return i < 0 || j < 0 || k < 0 || i >= G || j >= G || k >= G ? -1 : (k * G + j) * G + i; };
for (let i = 0; i < NL; i++) { const n = nodes[twigs[R() * twigs.length | 0]], s = .135, p = V(n.p.x + gauss() * s, n.p.y + gauss() * s * .8 + .02, n.p.z + gauss() * s); p.toArray(lp, i * 3); let anc = n; for (let k = 0; k < 9 && anc.par >= 0; k++) anc = nodes[anc.par];
  const big = nodes[R() * nodes.length | 0], b = big.p.y > 1.2 && big.r < .3 ? big : n; lw[i * 3] = b.p.x; lw[i * 3 + 1] = b.p.y + b.r + .02; lw[i * 3 + 2] = b.p.z;
  const nn = V().subVectors(p, anc.p).normalize().multiplyScalar(.75).add(V().subVectors(p, crownC).multiplyScalar(.12)).add(V(0, .35, 0)).normalize(); nn.toArray(ln, i * 3); for (let k = 0; k < 4; k++) lr[i * 4 + k] = R(); const c = gi(p.x, p.y, p.z); if (c >= 0) grid[c] += 42000 / NL; }
const march = (x, y, z, d, n, k) => { let s = 0; for (let i = 1; i <= n; i++) { const c = gi(x + d.x * i * .3, y + d.y * i * .3, z + d.z * i * .3); if (c >= 0) s += grid[c]; } return Math.exp(-s * k); };
const UP = [V(0, 1, 0), V(.7, .5, .4).normalize(), V(-.7, .5, .3).normalize(), V(0, .4, -.9).normalize(), V(0, .1, 1)];
const shadeAt = (x, y, z, arr, o) => { for (let k = 0; k < 4; k++) arr[o + k] = march(x, y, z, S[k].L, 14, k === 3 ? .002 : .021); let a = 0; for (const u of UP) a += march(x, y, z, u, 6, .034); return a / UP.length; };
let dm = 0; for (let i = 0; i < NL; i++) { const x = lp[i * 3], y = lp[i * 3 + 1], z = lp[i * 3 + 2]; lao[i * 2] = shadeAt(x, y, z, lsd, i * 4); lao[i * 2 + 1] = Math.hypot(x - .2, y - 2.6, z); dm = Math.max(dm, lao[i * 2 + 1]); }
for (let i = 0; i < NL; i++) lao[i * 2 + 1] = lao[i * 2 + 1] / dm * .78 + R() * .22;

/* ───── 共通のGLSL ───── */
const DEF = `#define TS ${TS}\n#define TY (${TY})\n`;
const decl = DEF + Object.keys(U).map(k => { const v = U[k].value; if (Array.isArray(v)) return `uniform vec4 ${k}[10];`; if (v === null || v.isTexture) return `uniform sampler2D ${k};`; return `uniform ${typeof v === 'number' ? 'float' : v.isVector4 ? 'vec4' : v.isVector2 ? 'vec2' : 'vec3'} ${k};`; }).join('\n');
const COM = decl + `
float h1(float n){return fract(sin(n*127.1)*43758.5453);}
vec3 sway(vec3 p){ float h=max(p.y-1.2,0.),r=length(p.xz),a=f_sway*(h*.007+r*r*.0017); a*=1.+.8*length(uGust);
  vec3 q=p+a*vec3(sin(uTime*.9+p.x*.35+p.z*.2),.45*sin(uTime*1.25+p.x*.6+p.z*.3),cos(uTime*.75+p.z*.4));
  q+=uGust*h*(.02+r*.012); float t=uTime-uShake.w; vec3 e=p-uShake.xyz; q+=vec3(sin(t*19.),cos(t*23.),sin(t*17.+1.))*.11*exp(-t*2.6)*exp(-dot(e,e)*.45)*step(0.,t); return q;}
vec3 fogA(vec3 c,vec3 w){ return mix(c_fog,c,exp(-length(w-uCam)*.022)); }
vec3 lampL(vec3 w){ vec3 e=w-uLP;float d=length(e);float k=dot(e/max(d,.01),uLD);return uLC*(smoothstep(.80,.965,k)*1.0+.03)/(1.+d*d*.55); }
`;
const M = (vs, fs, o = {}) => new T.ShaderMaterial({ uniforms: U, vertexShader: COM + vs, fragmentShader: `#define FRAG\n` + COM + fs, side: T.DoubleSide, ...o });
const PROJ = `w=(modelMatrix*vec4(w,1.)).xyz;vW=w;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);`, CLIP = ``;
const mesh = (g, m, o = 0) => { const q = new T.Mesh(g, m); q.frustumCulled = false; q.renderOrder = o; q.scale.setScalar(TS); q.position.y = TY; court.add(q); return q; };
const attr = (g, n, a, k) => g.setAttribute(n, new T.BufferAttribute(a instanceof Float32Array ? a : new Float32Array(a), k));

/* 幹と枝 */
{ const g = new T.BufferGeometry(); attr(g, 'position', branch.p, 3); attr(g, 'normal', branch.n, 3); attr(g, 'aU', branch.u, 3); g.setIndex(branch.i);
  const n = branch.p.length / 3, sh = new Float32Array(n * 4), ao = new Float32Array(n); for (let i = 0; i < n; i++) ao[i] = shadeAt(branch.p[i * 3], branch.p[i * 3 + 1], branch.p[i * 3 + 2], sh, i * 4); attr(g, 'aS', sh, 4); attr(g, 'aO', ao, 1);
  mesh(g, M(`attribute vec3 aU;attribute vec4 aS;attribute float aO;varying vec3 vW,vN,vU,vP;varying vec4 vS;varying float vO;
  void main(){vec3 w=sway(position);vW=w;vP=position;vN=normal;vU=aU;vS=aS;vO=aO;${PROJ}}`,
  `varying vec3 vW,vN,vU,vP;varying vec4 vS;varying float vO;
  float bk(vec2 u){return texture2D(uNoise,u*vec2(2.,.55)).r*.7+texture2D(uNoise,u*vec2(6.,.9)+.3).g*.45+texture2D(uNoise,u*vec2(1.,3.)).b*.10;}
  void main(){${CLIP} vec3 n=normalize(vN),v=normalize(uCam-vW); float big=smoothstep(.04,.2,vU.z);
   float b=bk(vU.xy); vec3 dx=dFdx(vW),dy=dFdy(vW); float hx=dFdx(b),hy=dFdy(b); vec3 r1=cross(dy,n),r2=cross(n,dx); float det=dot(dx,r1); vec3 gr=sign(det)*(hx*r1+hy*r2); vec3 n0=n; n=normalize(abs(det)*n-gr*.045*big*smoothstep(.05,.5,abs(dot(n,v)))+1e-9*n);
   int a=int(min(uA,3.)+.5),bb=int(uB+.5); float sh=mix(vS[a],vS[bb],uT);
   vec3 alb=mix(vec3(.060,.040,.036),vec3(.20,.145,.125),smoothstep(.35,.95,b)); alb=mix(alb,vec3(.085,.115,.045),smoothstep(.5,.75,texture2D(uNoise,vP.xz*.5+vP.y*.13).a)*big*.75*smoothstep(3.5,.6,vP.y));
   float wi=(uA>2.5&&uA<3.5?1.-uT:0.)+(uB>2.5?uT:0.); float sn=smoothstep(.12,.50,vN.y+(texture2D(uNoise,vP.xz*.7+vP.y*.4).g-.5)*.9)*clamp(wi*1.4-.2,0.,1.); alb=mix(alb,vec3(.86,.90,.97),sn);
   float nl=dot(n,uL); vec3 c=alb*(c_Lc*sh*max(nl,0.)+c_amb*(.35+.65*vO)*(.6+.4*n.y)+c_gnd*(.5-.5*n.y)*.8+c_fill*max(dot(n,normalize(vec3(-.45,.45,.8))),0.)*(.35+.65*vO)+lampL(vW));
   c+=c_Lc*sh*pow(1.-abs(dot(n0,v)),3.5)*smoothstep(-.35,.5,dot(n0,uL))*.26; gl_FragColor=vec4(fogA(c,vW),1.);}`)); }

/* 花・葉・雪 */
const quad = () => { const g = new T.InstancedBufferGeometry(); attr(g, 'position', [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3); g.setIndex([0, 1, 2, 0, 2, 3]); return g; };
const inst = (g, n, a, k) => { const q = new T.InstancedBufferAttribute(a, k); g.setAttribute(n, q); return q; };
const TINT = `vec3 tint(int s,float a,float b,float h){
 if(s==0)return mix(mix(vec3(.93,.47,.60),vec3(1.,.80,.86),a),vec3(1.,.93,.93),b*b*.7);
 if(s==1)return mix(mix(vec3(.05,.17,.07),vec3(.16,.36,.10),a),vec3(.34,.50,.13),b*b*b);
 if(s==2)return mix(mix(vec3(.26,.008,.016),vec3(.66,.040,.022),a),vec3(.92,.27,.035),smoothstep(.45,1.,h*.62+b*.48));
 return vec3(.90,.94,1.);}

#ifdef FRAG
vec4 atl(vec2 uv,float s,float row,float bias){vec4 t=texture2D(uAtlas,(vec2(s,row)+clamp(uv*.5+.5,.01,.99))*vec2(.25,.5),bias);t.rgb/=max(t.a,.02);return t;}
#endif
`;
{ const g = quad(); inst(g, 'aP', lp, 3); inst(g, 'aW', lw, 3); inst(g, 'aN', ln, 3); inst(g, 'aR', lr, 4); inst(g, 'aS', lsd, 4); inst(g, 'aO', lao, 2); g.instanceCount = NL;
  const m = M(`attribute vec3 aP,aW,aN;attribute vec4 aR,aS;attribute vec2 aO;varying vec3 vW,vN,vC;varying vec2 vUv;varying vec4 vD;\n` + TINT + `
  void main(){ const float W=.42; float l=clamp((uT*(1.+W)-aO.y)/W,0.,1.); float s=l<.5?uA:uB; float q=l<.5?l*2.:0.,gw=l<.5?1.:(l-.5)*2.; gw=gw*gw*(3.-2.*gw); gw*=1.+.35*sin(gw*3.14159);
   if(s>3.5)gw=0.; int si=int(min(s,3.)+.5); bool wi=si==3; float den=si==0?1.:si==1?.92:si==2?.9:.85; if(aR.w>den)gw=0.;
   vec3 p=wi?aW:aP; vec3 w=sway(p); float sz=(wi?.45+1.0*aR.x*aR.x:1.)*(si==0?.185:si==1?.205:si==2?.20:.085)*(.7+.6*aR.x)*${small ? '.88' : '.74'};
   float q2=q*q; w+=vec3(5.5,-1.1,1.6)*q2*(.5+aR.y)+vec3(sin(q*7.+aR.x*6.),sin(q*5.+aR.y*6.),cos(q*6.+aR.z*6.))*q*.7; w.y=max(w.y,.02); sz*=gw*(1.-smoothstep(.55,1.,q));
   vec3 nn=normalize(aN+(aR.xyz-.5)*1.7); if(wi)nn=normalize(vec3(aR.x-.5,1.2,aR.y-.5));
   vec3 t=normalize(cross(nn,vec3(aR.y-.5,.6,aR.z-.5))),b=cross(nn,t); float f=sin(uTime*(1.6+aR.x*2.2)+aR.y*40.)*(.10+.25*length(uGust))*min(f_sway,1.)+q*9.*(aR.z-.5); vec3 t2=t*cos(f)+nn*sin(f);
   if(wi){vec3 V=normalize((uCam-vec3(0.,TY,0.))/TS-w);t2=normalize(cross(vec3(0.,1.,0.),V));b=cross(V,t2)*.72;}
   w+=(t2*position.x+b*position.y)*sz; vW=w; vN=normalize(mix(aN,nn,.35)); vUv=position.xy;
   float h=texture2D(uNoise,aP.xz*.055+aP.y*.03).r; h=smoothstep(.3,.75,h); vC=tint(si,mix(aR.z,h,.55),aR.y,h);
   int a=int(min(uA,3.)+.5),bb=int(uB+.5); vD=vec4(mix(aS[a],aS[bb],uT),aO.x,float(si),0.); ${PROJ} }`,
  `varying vec3 vW,vN,vC;varying vec2 vUv;varying vec4 vD;\n` + TINT + `
  void main(){ ${CLIP} vec4 t=atl(vUv,floor(vD.z+.5),0.,-.6); float lod=max(length(dFdx(vUv)),length(dFdy(vUv)))*128.; float a=t.a*(1.+max(log2(max(lod,1.)),0.)*.16); a=clamp((a-.45)/max(fwidth(a),.08)+.5,0.,1.); if(a<.35)discard;
   vec3 v=normalize(uCam-vW),n=normalize(vN); vec3 alb=vC*t.rgb; float nl=dot(n,uL),sh=vD.x,ao=vD.y; bool pet=vD.z<.5,sno=vD.z>2.5;
   float tr=pow(max(dot(-v,uL),0.),3.); vec3 back=mix(alb,alb*alb*1.4,.45);
   vec3 c=alb*(c_Lc*sh*max(nl*.6+.25,0.)*.62+c_amb*(.12+.88*ao)*(.72+.28*n.y)+c_gnd*(.25+.75*ao)*max(.35-.65*n.y,0.)+c_fill*(.10+.90*ao*ao)*max(dot(n,normalize(vec3(-.45,.55,.75)))*.7+.3,0.)+lampL(vW));
   c+=back*c_Lc*sh*(.12+.95*tr)*(sno?.5:pet?.60:.85); gl_FragColor=vec4(fogA(c,vW),a); }`, { alphaToCoverage: true });
  mesh(g, m, 1); }

/* 小島と草 */
{ const g = new T.BufferGeometry(), P = [], I = [], A = 110, B = 30; for (let j = 0; j <= B; j++) for (let i = 0; i <= A; i++) { const a = i / A * Math.PI * 2, r = 3.7 * (j / B) ** .8, x = Math.cos(a) * r, z = Math.sin(a) * r; P.push(x, isle(x, z), z); if (i < A && j < B) { const q = j * (A + 1) + i; I.push(q, q + A + 1, q + 1, q + 1, q + A + 1, q + A + 2); } } attr(g, 'position', P, 3); g.setIndex(I); g.computeVertexNormals();
  mesh(g, M(`varying vec3 vW,vN;void main(){vec3 w=position;vW=w;vN=normal;${PROJ}}`, `varying vec3 vW,vN;\n` + TINT + `
  vec3 grd(int s,float k,float n){ if(s==0)return mix(vec3(.10,.15,.05),tint(0,.6,.5,0.),step(.60,k)*.9); if(s==1)return mix(vec3(.025,.06,.025),vec3(.08,.16,.04),k); if(s==2)return mix(vec3(.12,.07,.03),tint(2,k,n,n),step(.42,k)); return vec3(.84,.89,.97)*(.86+.2*k);}
  void main(){${CLIP} vec3 n=normalize(vN); if(n.y<0.)n=-n; float k=texture2D(uNoise,vW.xz*2.3).a*.55+texture2D(uNoise,vW.zx*5.1).r*.45,m=texture2D(uNoise,vW.xz*.45).g; n=normalize(n+vec3(dFdx(k),0.,dFdy(k))*1.2);
   int a=int(min(uA,3.)+.5),b=int(uB+.5); vec3 alb=mix(grd(a,k,m),grd(b,k,m),smoothstep(m*.5,m*.5+.5,uT)); alb=mix(vec3(.045,.038,.040),alb,smoothstep(.04,.17,vW.y+.12*(m-.5)));
   float sh=.55+.45*smoothstep(1.6,3.2,length(vW.xz)); vec3 c=alb*(c_Lc*sh*max(n.y*uL.y*1.4+dot(n.xz,uL.xz),0.)*.75+(c_amb*.9+c_fill*.35)*(.45+.55*smoothstep(.2,1.8,length(vW.xz-vec2(.3,.1))))+lampL(vW)); gl_FragColor=vec4(fogA(c,vW),1.);}`));
  const N = small ? 900 : 1800, q = new T.InstancedBufferGeometry(); attr(q, 'position', [-1, 0, 0, 1, 0, 0, -.7, .5, 0, .7, .5, 0, 0, 1, 0], 3); q.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]); const p = new Float32Array(N * 3), r = new Float32Array(N * 4);
  for (let i = 0; i < N; i++) { let x, z, h; do { const a = R() * 6.283, d = Math.sqrt(R()) * 3.1; x = Math.cos(a) * d; z = Math.sin(a) * d; h = isle(x, z); } while (h < .03 || Math.hypot(x - .3, z - .1) < .55); p.set([x, h - .01, z], i * 3); for (let k = 0; k < 4; k++) r[i * 4 + k] = R(); }
  inst(q, 'aP', p, 3); inst(q, 'aR', r, 4); q.instanceCount = N;
  mesh(q, M(`attribute vec3 aP;attribute vec4 aR;varying vec3 vW;varying vec2 vH;void main(){float t=position.y,L=.13+.26*aR.x*aR.x,an=aR.y*6.283;vec3 d=vec3(cos(an),0.,sin(an));vec3 w=aP+vec3(0.,t*L,0.)+d*t*t*L*(.55+.3*sin(uTime*1.4+aP.x*2.+aP.z)*f_sway)+uGust*t*t*L*.6;w+=normalize(cross((uCam-vec3(0.,TY,0.))/TS-aP,vec3(0.,1.,0.)))*position.x*.008;vW=w;vH=vec2(t,aR.z);${PROJ}}`,
  `varying vec3 vW;varying vec2 vH;vec3 gc(float s){return s<.5?vec3(.24,.34,.10):s<1.5?vec3(.07,.18,.06):s<2.5?vec3(.42,.20,.07):vec3(.62,.68,.78);}
  void main(){${CLIP} vec3 v=normalize(uCam-vW);vec3 a=mix(gc(min(uA,3.)),gc(uB),uT)*(.35+.9*vH.x)*(.7+.6*vH.y);vec3 c=a*(c_amb+c_fill*.5+c_Lc*(.18+.6*pow(max(dot(-v,uL),0.),4.))+lampL(vW));gl_FragColor=vec4(fogA(c,vW),1.);}`)); }

export const SKYF = `
float ridge(float a,float s,float o){return texture2D(uNoise,vec2(a*s+o,o)).r*.68+texture2D(uNoise,vec2(a*s*3.1+o,o*1.7)).g*.24+texture2D(uNoise,vec2(a*s*11.+o,o*.7)).b*.08;}
vec3 sky(vec3 d){ float y=max(d.y,0.); float az=atan(d.x,-d.z)/6.28318; vec2 fl=normalize(d.xz+1e-5),lf=normalize(uL.xz); float tow=dot(fl,lf)*.5+.5; float md=max(dot(d,uL),0.);
 vec3 h=mix(c_hor*.55+c_mid*.32,c_hor,pow(tow,3.)); vec3 c=mix(h,c_mid,smoothstep(0.,.21,y)); c=mix(c,c_top,smoothstep(.10,.52,y));
 c+=c_disk*(.020*pow(md,12.)+.045*pow(md,130.)+.06*pow(md,900.))*(1.-.45*f_moon);
 float st=0.; if(f_star>.02){ vec3 p=d*95.; vec3 i=floor(p); vec3 r=fract(sin(vec3(dot(i,vec3(127.1,311.7,74.7)),dot(i,vec3(269.5,183.3,246.1)),dot(i,vec3(113.5,271.9,124.6))))*43758.5453); float q=length(fract(p)-.25-r*.5); st=smoothstep(.11,.0,q)*step(.80,r.x)*(.4+2.6*pow(r.y,5.))*(.75+.25*sin(uTime*(1.+r.z*3.)+r.x*50.));
  vec3 mw=normalize(vec3(.63,-.78,-.01)); float b=dot(d,mw),al=dot(d,normalize(vec3(.78,.63,.0))); float gal=exp(-b*b*34.),gn=texture2D(uNoise,vec2(al*.33,b*.55+.3),1.).r,gd=texture2D(uNoise,vec2(al*.8+.2,b*1.5)).g; gal*=smoothstep(.22,.8,gn)*(.35+.9*smoothstep(.3,.65,gd)); c+=f_star*smoothstep(.03,.2,y)*(vec3(.75,.88,1.)*st*(.55+gal*1.5)+gal*vec3(.15,.18,.27)*1.5); }
 vec3 mx=normalize(cross(vec3(0.,1.,0.),uL)),my=cross(uL,mx); vec2 u=vec2(dot(d,mx),dot(d,my))/f_dr; float r=length(u),e=step(0.,dot(d,uL))*(1.-smoothstep(.975,1.012,r)); vec2 sq=u*.13+.4; float mar=smoothstep(.38,.66,texture2D(uNoise,sq).a*.7+texture2D(uNoise,sq*2.7).r*.3); float sf=mix(1.,(1.-.42*mar)*(.72+.28*sqrt(max(1.-r*r,0.))),f_moon); c=mix(c,c_disk*sf,e);
 vec2 cu=d.xz/(y+.13); float n=texture2D(uNoise,cu*vec2(.035,.09)+vec2(uTime*.0009,.2),1.).r*.62+texture2D(uNoise,cu*vec2(.085,.21)+vec2(uTime*.0016,.5),1.5).g*.38; float cl=smoothstep(.62-.20*f_cloud,.86-.12*f_cloud,n)*smoothstep(.035,.14,y)*f_cloud*(1.-.5*smoothstep(.3,.7,y));
 vec3 cc=mix(c_mid*.62+c_top*.45,c_hor*1.0+c_disk*.045,pow(tow,4.)*exp(-y*2.2)); cc+=c_disk*.05*pow(md,30.); c=mix(c,cc,cl*.78);
 for(int i=0;i<4;i++){ float f=float(i); float hh=(.118-.026*f)*(ridge(az,1.4+f*1.2,.13+f*.31)*1.55-.28)+.010*(3.-f); float el=d.y/length(d.xz); float m=smoothstep(-.0012,.0012,hh-el); vec3 mc=mix(mix(c_hor,c_mid,.42)*.94,c_mt,.22+.24*f); mc=mix(mc,c_fog,exp(-max(el,0.)*(62.-6.*f))*.86); mc+=c_disk*.012*pow(md,26.); c=mix(c,mc,m*(.80+.05*f)); }
 return c;}`;

/* 空：中庭の夜空 */
{ const g = new T.BufferGeometry(); attr(g, 'position', [-1, -1, 0, 3, -1, 0, -1, 3, 0], 3);
  const q = mesh(g, M(`varying vec3 vD;void main(){vD=transpose(mat3(viewMatrix))*vec3(position.x/projectionMatrix[0][0],position.y/projectionMatrix[1][1],-1.);gl_Position=vec4(position.xy,1.,1.);}`, `varying vec3 vD;` + SKYF + `void main(){gl_FragColor=vec4(sky(normalize(vD)),1.);}`, { depthWrite: false }), 5); q.scale.setScalar(1); q.position.y = 0; }
/* 窓：四季の間の外に広がる、ありえない湖の景色。面に当たる視線の向きだけで空を解く */
export function portal(i, k, w, h) { const p = WIN[i], u = { uTime: U.uTime, uNoise: U.uNoise, uCam: U.uCam, uL: { value: p.L.clone().applyAxisAngle(V(0, 1, 0), -k * Math.PI / 2) }, uDim: { value: 1 } }; for (const c of COLS) u['c_' + c] = { value: p[c] }; for (const n of NUMS) u['f_' + n] = { value: p[n] };
  const dc = `uniform float uTime,uDim;uniform sampler2D uNoise;uniform vec3 uCam,uL;` + COLS.map(c => `uniform vec3 c_${c};`).join('') + NUMS.map(n => `uniform float f_${n};`).join('');
  const m = new T.ShaderMaterial({ uniforms: u, side: T.DoubleSide, vertexShader: `varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, fragmentShader: dc + `varying vec3 vW;` + SKYF + `void main(){vec3 d=normalize(vW-uCam);d.y+=.06;vec3 c;if(d.y<0.){vec3 e=d;e.y=-d.y;float s=1./(.02-d.y);vec2 q=d.xz*s*.4;e.y+=(texture2D(uNoise,q*vec2(.5,.9)+uTime*.006).r-.5)*.10*f_wave;e.x+=(texture2D(uNoise,q*1.3-uTime*.004).g-.5)*.05;e.y=abs(e.y);c=sky(normalize(e))*mix(.85,.35,smoothstep(0.,.4,-d.y));}else c=sky(d);gl_FragColor=vec4(c*uDim,1.);}` });
  return new T.Mesh(new T.PlaneGeometry(w, h), m); }
/* 水 */
const RIP = `vec3 rip(vec2 x){vec3 o=vec3(0.);for(int i=0;i<10;i++){vec4 R=uRip[i];float t=uTime-R.z;if(t<0.||t>9.)continue;vec2 e=x-R.xy;float r=length(e)+.001,f=.8*t,w=.10+.08*t,k=26./(1.+t*.35),q=(r-f)/w,a=R.w*exp(-q*q)*exp(-t*.5)/(1.+f*.6);o.xy+=e/r*cos((r-f)*k)*a;o.z+=sin((r-f)*k)*a;}return o;}`;
export function waterMat() { const m = M(`varying vec3 vW;void main(){vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`, `varying vec3 vW;uniform float uAct;` + RIP + `
 void main(){vec3 v=uCam-vW;float d=length(v);v/=d;vec2 p=vW.xz;vec2 g=((texture2D(uNoise,p*.11+uTime*vec2(.006,.009)).rg-.5)*.05+(texture2D(uNoise,p*.37+uTime*vec2(-.012,.015)).gb-.5)*.035)*(.3+f_wave);vec3 rp=rip(p);g+=rp.xy*.16;vec3 n=normalize(vec3(-g.x,1.,-g.y));
  vec2 uv=gl_FragCoord.xy/uRes;uv.y=1.-uv.y;vec2 u=clamp(uv+g*vec2(.55,.75),.003,.997);vec3 rf=texture2D(uRefl,u).rgb*.5+texture2D(uRefl,u+vec2(0.,.004)).rgb*.25+texture2D(uRefl,u-vec2(0.,.004)).rgb*.25;float F=.10+.90*pow(1.-max(dot(n,v),0.),3.2);
  vec3 c=mix(c_body*.6+lampL(vW)*.012,rf*.95,max(F,.34)*uAct)+(c_hor*.08+c_disk*.02)*max(rp.z,0.);gl_FragColor=vec4(fogA(c,vW),1.);}`); m.uniforms = { ...U, uAct: { value: 1 } }; return m; }
let ri = 0; export const ripple = (x, z, a) => U.uRip.value[ri++ % 10].set(x, z, U.uTime.value, a);
/* 宙を舞うもの：いる場所の箱の中だけを漂う */
export const air = { uMin: { value: V(-4.5, 0, -4.5) }, uBox: { value: V(9, 5, 9) }, uTy: { value: 4 }, uDen: { value: 0 }, uOff: { value: V(0, 0, 0) } };
export const airMesh = (() => { const N = small ? 700 : 1300, g = quad(), p = new Float32Array(N * 4).map(R), q = new Float32Array(N * 4).map(R); inst(g, 'aP', p, 4); inst(g, 'aQ', q, 4); g.instanceCount = N;
  const m = M(`uniform vec3 uMin,uBox,uOff;uniform float uTy,uDen;attribute vec4 aP,aQ;varying vec2 vUv;varying vec3 vW,vC,vS;
` + TINT + `void main(){float s=uTy;float on=step(aQ.x,uDen);vec3 w=mod(aP.xyz*uBox+uOff*(.6+.8*aP.w),uBox);vec3 ed=min(w,uBox-w);float fd=smoothstep(0.,.5,min(ed.x,ed.z))*smoothstep(0.,.12,w.y);w+=uMin;float t=uTime*(.7+aQ.y)+aQ.z*40.;w+=vec3(sin(t*1.1),.2*sin(t*2.1),cos(t*.9))*.14;
  float dc=length(w-uCam),bl=abs(1./max(dc,.3)-1./4.)*1.1;float sz=(s<.5?.024:s<2.5?.036:.013)*(.65+.7*aQ.y)*on*fd;if(s>2.5)sz*=1.+bl*.5;vec3 a=normalize(aQ.xyz-.5+.001),n1=normalize(cross(a,vec3(.3,1.,.2)));float r=t*(1.6+aQ.w*2.);vec3 e1=n1*cos(r)+cross(a,n1)*sin(r),e2=a;if(s>2.5){vec3 V=normalize(uCam-w);e1=normalize(cross(vec3(0.,1.,0.),V));e2=cross(V,e1);}
  w+=(e1*position.x+e2*position.y)*sz;vW=w;vUv=position.xy;vC=tint(int(s+.5),aQ.y,aQ.z,aP.w);vS=vec3(s,min(bl*2.,5.),smoothstep(.25,1.,dc)/(1.+bl*.8));gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  `varying vec2 vUv;varying vec3 vW,vC,vS;uniform vec3 uRoomC;
` + TINT + `void main(){vec4 t=atl(vUv,floor(vS.x+.5),1.,vS.y);float a=t.a*vS.z;if(a<.01)discard;gl_FragColor=vec4(vC*t.rgb*(uRoomC+lampL(vW)*.8),a);}`, { transparent: true, depthWrite: false });
  m.uniforms = { ...U, ...air, uRoomC: air.uRoomC = { value: new T.Color(.2, .2, .2) } }; const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 10; return o; })();
/* 畳に散り敷くもの */
export function litter(s, n, w, d) { const g = quad(), p = new Float32Array(n * 4); for (let i = 0; i < n; i++) p.set([rr(-w / 2, w / 2), R(), (1 - R() ** 1.6) * -d + d / 2, R()], i * 4); inst(g, 'aP', p, 4); g.instanceCount = n;
  const uC = { value: new T.Color(.2, .2, .2) }, m = M(`attribute vec4 aP;varying vec2 vUv;varying vec3 vW,vC;
` + TINT + `void main(){float a=aP.y*60.;vec2 q=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy*${s === 0 ? '.026' : '.045'}*(.6+.7*aP.w);vec4 w=modelMatrix*vec4(aP.x+q.x,.006+aP.w*.012+position.x*position.y*.006,aP.z+q.y,1.);vW=w.xyz;vUv=position.xy;vC=tint(${s},aP.y,aP.w,fract(aP.y*13.));gl_Position=projectionMatrix*viewMatrix*w;}`,
  `varying vec2 vUv;varying vec3 vW,vC;uniform vec3 uRoomC;
` + TINT + `void main(){vec4 t=atl(vUv,${s}.,1.,0.);if(t.a<.4)discard;gl_FragColor=vec4(vC*t.rgb*(uRoomC+lampL(vW)*.75),1.);}`); m.uniforms = { ...U, uRoomC: uC }; const o = new T.Mesh(g, m); o.frustumCulled = false; o.uC = uC; return o; }
/* 蛍 */
export const fly = { uOn: { value: 0 }, uFT: { value: V(0, 0, 0) }, uFK: { value: 0 }, uFMin: { value: V(0, 0, 0) } };
export const flyMesh = (() => { const N = 130, g = quad(), p = new Float32Array(N * 4).map(R), q = new Float32Array(N * 4).map(R); inst(g, 'aP', p, 4); inst(g, 'aQ', q, 4); g.instanceCount = N;
  const m = M(`uniform float uOn,uFK;uniform vec3 uFT,uFMin;attribute vec4 aP,aQ;varying vec2 vUv;varying vec3 vC;void main(){float t=uTime*(.5+.5*aQ.x)+aQ.y*50.;vec3 w=uFMin+aP.xyz*vec3(8.4,1.7,4.4)+vec3(sin(t)+.5*sin(t*2.3+aQ.z*9.),.45*sin(t*1.3+aQ.w*9.),cos(t*.8)+.5*cos(t*1.9))*.28;float sw=step(aP.w,.30);vec3 o=uFT+vec3(sin(t*3.1+aQ.x*9.),sin(t*2.7+aQ.w*7.)*.9,cos(t*3.3+aQ.z*8.))*(.10+.10*aQ.z);w=mix(w,o,sw*uFK);float bk=mix(pow(.5+.5*sin(uTime*(1.+aQ.z)+aQ.w*60.),2.5),1.,sw*uFK);float sz=(.05+.05*aQ.x)*uOn;vec3 V=normalize(uCam-w),e1=normalize(cross(vec3(0.,1.,0.),V)),e2=cross(V,e1);w+=(e1*position.x+e2*position.y)*sz;vUv=position.xy;vC=mix(vec3(.55,1.,.20),vec3(1.,.86,.25),aQ.y*.6)*(.12+.88*bk);gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
  `varying vec2 vUv;varying vec3 vC;void main(){float d=length(vUv);float a=exp(-d*d*26.)*1.9+exp(-d*d*5.)*.22*(1.-smoothstep(.8,1.,d));gl_FragColor=vec4(vC*a*1.3,0.);}`, { transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneFactor }); m.uniforms = { ...U, ...fly }; const o = new T.Mesh(g, m); o.frustumCulled = false; o.renderOrder = 12; return o; })();
export const branchMesh = court.children[0]; branchMesh.castShadow = true;
