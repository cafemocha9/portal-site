// 植物の部品集：広葉樹・針葉樹・苔・水草（WebGLRenderer / three r188 で動作確認。three 以外に依存しない）
import * as THREE from 'three';

export const plantTime = { value: 0 }, plantWind = { value: 1 }, plantCurrent = { value: 1 }; // 時刻・風・水流の強さ
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), { clamp, lerp, smoothstep } = THREE.MathUtils;
const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const rdir = r => { const y = r() * 2 - 1, a = r() * 6.2832, s = Math.sqrt(1 - y * y); return V(s * Math.cos(a), y, s * Math.sin(a)); };

/* ================= 共通シェーダー：動き・葉の光 ================= */
const MOVE = /* glsl */`
  uniform float uPT, uPW, uPC;
  // 風：木の中の位置だけで決まる揺れ。幹・枝・葉・影が同じ式を使うので、葉が枝から離れない
  vec3 plantWindAt(vec3 p, vec3 o){
    float g = .5 + .5 * sin(uPT * .55 + o.x * .07 + o.z * .05), h = max(p.y, 0.), s = h * h * .0010 * g, r = length(p.xz);
    vec3 d = vec3(s * (.7 + .3 * sin(uPT * 1.1 + o.x)), 0., s * .4 * sin(uPT * .8 + o.z));
    d += r * .016 * (.35 + g) * vec3(sin(uPT * 1.3 + p.x * .9 + p.z * .6 + o.x), .8 * sin(uPT * 1.7 + p.z * .8 - p.x * .5 + o.z), cos(uPT * 1.1 + p.z * .7 + o.x));
    return d * uPW; }
  // 水流：根元は動かず、先ほど遅れてなびく
  vec3 plantCurrentAt(vec3 p, vec3 o){
    float h = max(p.y, 0.), k = h * h / (h + .22);
    return vec3(k * (.34 + .17 * sin(uPT * .9 - h * 3.4 + o.x * 1.3)), -k * .12, k * .24 * sin(uPT * .7 - h * 2.7 + o.z * 1.7 + o.x)) * uPC; }`;
const VERT = { wind: 'transformed += plantWindAt(transformed, pO);', leaf: 'transformed += plantWindAt(transformed, pO) + uv.y * .014 * uPW * vec3(sin(uPT * 5.1 + position.x * 9. + position.z * 7.), sin(uPT * 6.3 + position.y * 11.), cos(uPT * 4.7 + position.z * 9.));', current: 'transformed += plantCurrentAt(transformed, pO);' };
const SAFE = `outgoingLight = min(max(outgoingLight, 0.), vec3(1e4)); if(any(isnan(outgoingLight))) outgoingLight = vec3(0.);
  #if NUM_DIR_LIGHTS > 0
    outgoingLight = min(outgoingLight, directionalLights[0].color * .7); // 1画素だけ異常に光るのを防ぐ
  #endif
  #include <opaque_fragment>`;
function vert(s, move) { s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', SAFE); Object.assign(s.uniforms, { uPT: plantTime, uPW: plantWind, uPC: plantCurrent });
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + MOVE).replace('#include <begin_vertex>', `#include <begin_vertex>
    { vec3 pO = (modelMatrix * instanceMatrix * vec4(0., 0., 0., 1.)).xyz; ${VERT[move]} }`); }
const MIP = `{ vec2 mu = vMapUv * 512.; float ml = .5 * log2(max(dot(dFdx(mu), dFdx(mu)), dot(dFdy(mu), dFdy(mu)))); diffuseColor.a *= 1. + max(ml, 0.) * .16; } // 遠くで葉が痩せて消えるのを防ぐ\n`;
// trans=葉を透ける光の量
function foliage(mat, move, trans) {
  mat.onBeforeCompile = s => { vert(s, move);
    s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;') // 裏面で法線を反転させない
      .replace('#include <alphatest_fragment>', (mat.map ? MIP : '') + '#include <alphatest_fragment>')
      .replace('#include <lights_fragment_end>', `
        #if NUM_DIR_LIGHTS > 0
        { vec3 L = directionalLights[0].direction; float fwd = pow(max(dot(-normalize(vViewPosition), L), 0.), 4.), thin = max(dot(-normal, L), 0.) * .55 + .18;
          reflectedLight.directDiffuse += pow(max(diffuseColor.rgb, 0.), vec3(.9)) * vec3(1., 1.05, .45) * directLight.color * RECIPROCAL_PI * (thin + fwd * .75) * ${trans.toFixed(2)}; }
        #endif
        #include <lights_fragment_end>`).replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.directSpecular *= .05; reflectedLight.indirectSpecular *= .2; // 仮の法線では葉の照り返しが強く出すぎて白くなる'); };
  mat.customProgramCacheKey = () => `fol|${move}|${trans}|${!!mat.map}`; return mat; }
// 影も同じ動きにするための専用マテリアル
function depthOf(mat, move) { const d = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: mat.map, alphaTest: mat.alphaTest, side: THREE.DoubleSide }); d.onBeforeCompile = s => vert(s, move); d.customProgramCacheKey = () => 'pd' + move; return d; }

/* ================= テクスチャ ================= */
const cache = new Map(), memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
// 透明部分にも葉の色を入れておく（入れないと葉の縁が黒くにじむ）
function cutout(key, draw, N = 512) { return memo(key, () => {
  const c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d', { willReadFrequently: true }); x.lineCap = 'round'; draw(x, N);
  const s = x.getImageData(0, 0, N, N).data, d = new Uint8Array(N * N * 4); let R = 0, G = 0, B = 0, n = 0; for (let i = 0; i < s.length; i += 4) if (s[i + 3] > 200) { R += s[i]; G += s[i + 1]; B += s[i + 2]; n++; }
  for (let y = 0; y < N; y++) for (let X = 0; X < N; X++) { const i = (y * N + X) * 4, o = ((N - 1 - y) * N + X) * 4, a = s[i + 3]; d[o] = a > 40 ? s[i] : R / n; d[o + 1] = a > 40 ? s[i + 1] : G / n; d[o + 2] = a > 40 ? s[i + 2] : B / n; d[o + 3] = a; }
  const t = new THREE.DataTexture(d, N, N); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; }); }
const rgb = (c, k) => `rgb(${c.map(v => clamp(v * k, 0, 255) | 0)})`;
function leafShape(x, kind, L, col, r) { const k = .82 + r() * .3;
  if (kind === 'palm') { // もみじ：7つに裂けた葉
    for (const [a, l] of [[-2.2, .42], [-1.35, .7], [-.65, .92], [0, 1], [.65, .92], [1.35, .7], [2.2, .42]]) { x.save(); x.rotate(a); x.fillStyle = rgb(col, k * (.92 + r() * .12)); x.beginPath(); x.moveTo(0, L * .05); x.quadraticCurveTo(-L * .15, -L * l * .4, 0, -L * l); x.quadraticCurveTo(L * .15, -L * l * .4, 0, L * .05); x.fill(); x.strokeStyle = rgb(col, k * 1.22); x.lineWidth = 1; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -L * l * .85); x.stroke(); x.restore(); } return; }
  const W = L * (kind === 'round' ? .34 : .25); // 左右の面で明るさを変え、二つ折りの立体感を出す
  for (const s of [-1, 1]) { x.fillStyle = rgb(col, k * (s < 0 ? .86 : 1.1)); x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(s * W * 1.25, -L * .22, s * W * 1.05, -L * .66, 0, -L); x.fill(); }
  x.strokeStyle = rgb(col, k * 1.35); x.lineWidth = 1.3; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -L * .92); x.stroke(); x.lineWidth = .6; for (let i = 1; i < 6; i++) for (const s of [-1, 1]) { x.beginPath(); x.moveTo(0, -L * i * .14); x.lineTo(s * W * .62, -L * (i * .14 + .13)); x.stroke(); } }
const sprigTex = (kind, col, far) => cutout('sprig' + kind + col + far, (x, N) => { const r = rng(7), dens = (kind === 'palm' ? 5 : 7) + (far ? 3 : 0), size = (kind === 'palm' ? .098 : .088) * (far ? .72 : 1); x.strokeStyle = '#5b4a35';
  const twig = (len, w, depth) => { x.lineWidth = w; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(len * .06, -len * .5, 0, -len); x.stroke();
    if (depth) for (let i = 1; i < 5; i++) { x.save(); x.translate(len * .03, -len * i * .19); x.rotate((i % 2 ? 1 : -1) * (.8 + r() * .3)); twig(len * (.56 - i * .05), w * .6, 0); x.restore(); }
    for (let i = 0; i <= dens; i++) { const t = .2 + i / dens * .8; x.save(); x.translate(0, -len * t); x.rotate(i === dens ? 0 : (i % 2 ? 1 : -1) * (.85 + r() * .5)); leafShape(x, kind, N * size * (.8 + r() * .4), col, r); x.restore(); } };
  x.translate(N / 2, N - 4); twig(N * .8, 5, 1); });
// 針葉の小枝：左右対称にすると魚の骨に見えるので、互い違い・長さ・角度・曲がりをすべて不揃いにする
const needleTex = (kind, col) => cutout('needle' + kind + col, (x, N) => { const r = rng(5), sugi = kind === 'sugi', nl = N * (sugi ? .025 : .021);
  const twig = (px, py, a, len, w, depth) => { const n = Math.max(5, len / 7 | 0), bend = (r() - .5) * .7, P = []; for (let i = 0; i <= n; i++) { P.push([px, py, a]); a += bend / n + (r() - .5) * .05; px += Math.sin(a) * len / n; py -= Math.cos(a) * len / n; }
    if (depth) { let sd = r() < .5 ? -1 : 1; for (let t = .06 + r() * .05; t < .94; t += (depth > 1 ? .08 : .2) * (.6 + r() * .9)) { const p = P[t * n | 0]; sd = r() < .8 ? -sd : sd; twig(p[0], p[1], p[2] + sd * (sugi ? .42 + r() * .5 : .6 + r() * .55), len * (depth > 1 ? .52 : .36) * (1 - t * .62) * (.55 + r() * .75), w * .55, depth - 1); } }
    x.strokeStyle = '#3b3a20'; x.lineWidth = w; x.beginPath(); P.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke();
    const shade = .72 + r() * .4; for (let i = 0; i <= n * 2; i++) { const p = P[Math.min(n, i >> 1)]; for (const q of [-1, 1]) { const b = p[2] + q * (sugi ? .32 + r() * .5 : .55 + r() * .6), l = nl * (.65 + r() * .6); x.strokeStyle = rgb(col, shade * (.72 + r() * .6)); x.lineWidth = sugi ? 2.3 : 2; x.beginPath(); x.moveTo(p[0], p[1]); x.lineTo(p[0] + Math.sin(b) * l, p[1] - Math.cos(b) * l); x.stroke(); } } };
  twig(N / 2, N - 4, 0, N * .86, 3.6, 2); });
const whorlTex = col => cutout('whorl' + col, (x, N) => { const r = rng(3); x.translate(N / 2, N / 2); for (let i = 0; i < 13; i++) { x.save(); x.rotate(i / 13 * 6.283 + r() * .2); const f = (L, w, d) => { x.strokeStyle = rgb(col, .7 + r() * .6); x.lineWidth = w; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -L); x.stroke(); if (d) for (const s of [-1, 1]) { x.save(); x.translate(0, -L); x.rotate(s * .27); f(L * .72, w * .85, d - 1); x.restore(); } }; f(N * .19, 7, 2); x.restore(); } }, 256);
const padTex = memo.bind(null, 'pad', () => { const t = cutout('padT', (x, N) => { const g = x.createRadialGradient(N / 2, N / 2, 4, N / 2, N / 2, N / 2); g.addColorStop(0, '#b7c268'); g.addColorStop(.1, '#5f8a3c'); g.addColorStop(.8, '#3f6d2e'); g.addColorStop(.96, '#5b5a30'); g.addColorStop(1, '#6b3f2c'); x.fillStyle = g; x.beginPath(); x.moveTo(N / 2, N / 2); x.arc(N / 2, N / 2, N / 2 - 3, .16, 6.12); x.fill(); x.strokeStyle = '#9db35a88'; for (let i = 1; i < 20; i++) { const a = .16 + i / 20 * 5.96; x.lineWidth = 2.6; x.beginPath(); x.moveTo(N / 2, N / 2); x.lineTo(N / 2 + Math.cos(a) * N * .33, N / 2 + Math.sin(a) * N * .33); x.stroke(); x.lineWidth = 1.3; for (const s of [-.07, .07]) { x.beginPath(); x.moveTo(N / 2 + Math.cos(a) * N * .33, N / 2 + Math.sin(a) * N * .33); x.lineTo(N / 2 + Math.cos(a + s) * N * .46, N / 2 + Math.sin(a + s) * N * .46); x.stroke(); } } }, 256); return t; });

// 樹皮：縦に伸ばしたノイズから色と凹凸を作る。rough=割れ目の深さ stretch=縦長の度合い
function barkMaterial(kind, moss) { const C = { sugi: [[70, 48, 36], [142, 104, 80], 14, 1, 5], momi: [[78, 72, 64], [150, 140, 126], 7, 4, 2.6], keyaki: [[92, 82, 70], [150, 140, 124], 5, 6, 1.5], kusunoki: [[62, 54, 44], [138, 124, 104], 10, 3, 4.5], momiji: [[86, 82, 70], [140, 136, 118], 5, 3, 1.2] }[kind];
  const T = memo('bark' + kind, () => { const N = 256, r = rng(11), h = new Float32Array(N * N); let amp = 1, sum = 0;
    for (let o = 0; o < 5; o++) { const fx = Math.min(N, C[2] << o), fy = Math.min(N, C[3] << o), g = Float32Array.from({ length: fx * fy }, r), S = t => t * t * (3 - 2 * t); sum += amp;
      for (let y = 0; y < N; y++) { const v = y / N * fy, y0 = v | 0, ty = S(v - y0), y1 = (y0 + 1) % fy; for (let x = 0; x < N; x++) { const u = x / N * fx, x0 = u | 0, tx = S(u - x0), x1 = (x0 + 1) % fx, n = lerp(lerp(g[y0 * fx + x0], g[y0 * fx + x1], tx), lerp(g[y1 * fx + x0], g[y1 * fx + x1], tx), ty); h[y * N + x] += (o < 2 ? Math.abs(n * 2 - 1) : n) * amp; } } amp *= .55; }
    const d = new Uint8Array(N * N * 4), m = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) { const t = clamp(h[i] / sum * 1.5 - .15, 0, 1), x = i % N, y = i / N | 0, dx = (h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N]) * C[4], dy = (h[(y + 1) % N * N + x] - h[(y + N - 1) % N * N + x]) * C[4], l = Math.hypot(dx, dy, 1); for (let k = 0; k < 3; k++) d[i * 4 + k] = lerp(C[0][k] * .55, C[1][k], t); d[i * 4 + 3] = m[i * 4 + 3] = 255; m[i * 4] = (-dx / l * .5 + .5) * 255; m[i * 4 + 1] = (-dy / l * .5 + .5) * 255; m[i * 4 + 2] = (1 / l * .5 + .5) * 255; }
    return [d, m].map((a, i) => { const t = new THREE.DataTexture(a, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; if (!i) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; }); });
  const mat = new THREE.MeshStandardMaterial({ map: T[0], normalMap: T[1], roughness: .92 });
  mat.onBeforeCompile = s => { vert(s, 'wind'); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBp, vBn;').replace('#include <project_vertex>', '#include <project_vertex>\nvBp = position; vBn = objectNormal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vBp, vBn;').replace('#include <map_fragment>', `#include <map_fragment>
      { float n = sin(vBp.y * 5. + sin(vBp.x * 21.) * 1.3) * sin(vBp.x * 13. + vBp.z * 11.) * .5 + .5, k = smoothstep(.35, .8, n * .5 + exp(-vBp.y * .75) * .8 + max(vBn.y, 0.) * .5 + vBn.x * -.2) * ${moss.toFixed(2)} * step(vBp.y, 6.);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.07, .10, .022) * (.5 + diffuseColor.g * 5.), k); }`); };
  mat.customProgramCacheKey = () => 'bark' + moss; return mat; }

/* ================= 形づくりの道具 ================= */
const buf = () => ({ p: [], n: [], u: [], c: [], i: [] });
function geo(b, col = true) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(b.u, 2)); if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); g.setIndex(b.i); return g; }
// 点と太さの列から、ねじれない管を作る。flare=根張り
function tube(b, pts, rad, seg, flare = 0, uvs = 1) { let t = pts[1].clone().sub(pts[0]).normalize(), n = V().crossVectors(t, Math.abs(t.y) > .9 ? V(1, 0, 0) : UP).normalize(), o = b.p.length / 3, len = 0; const q = new THREE.Quaternion(), rep = Math.max(1, Math.round(rad[0] * 6.28 * uvs));
  pts.forEach((p, k) => { const t2 = (pts[k + 1] || p).clone().sub(pts[k ? k - 1 : 0]).normalize(); q.setFromUnitVectors(t, t2); n.applyQuaternion(q); t = t2; const bi = V().crossVectors(t, n); if (k) len += p.distanceTo(pts[k - 1]);
    for (let j = 0; j <= seg; j++) { const a = j / seg * 6.2832, d = n.clone().multiplyScalar(Math.cos(a)).addScaledVector(bi, Math.sin(a)), f = flare ? 1 + flare * Math.exp(-Math.max(p.y, 0) * 2.6) * (1 + .55 * Math.sin(a * 5 + 1) + .3 * Math.sin(a * 3)) : 1; b.p.push(p.x + d.x * rad[k] * f, p.y + d.y * rad[k] * f, p.z + d.z * rad[k] * f); b.n.push(d.x, d.y, d.z); b.u.push(j / seg * rep, len * uvs * .8); }
    if (k) for (let j = 0; j < seg; j++) { const A = o + (k - 1) * (seg + 1) + j, B = A + seg + 1; b.i.push(A, A + 1, B, A + 1, B + 1, B); } }); }
// 小枝1本ぶんの葉のカード。中央で折れ、先が垂れる。法線は葉の向きと樹冠の外向きの中間
function card(b, at, axis, face, L, W, { fold = .16, droop = .2, out, round = .6, ao = 1, rows = 2 }) { const a = axis, w = V().crossVectors(a, face).normalize(), f = V().crossVectors(w, a).normalize(), o = b.p.length / 3, nn = f.clone().multiplyScalar(f.y < 0 ? -1 : 1).lerp(out, round).normalize();
  for (let i = 0; i <= rows; i++) { const v = i / rows; for (let j = -1; j <= 1; j++) { const h = -Math.abs(j) * fold * L - v * v * droop * L; b.p.push(at.x + a.x * v * L + w.x * j * W + f.x * h, at.y + a.y * v * L + w.y * j * W + f.y * h - v * v * droop * L * .5, at.z + a.z * v * L + w.z * j * W + f.z * h); b.n.push(nn.x + w.x * j * .25, nn.y + w.y * j * .25, nn.z + w.z * j * .25); b.u.push(j / 2 + .5, v); const k = ao * (.86 + .14 * v); b.c.push(k, k, k); } }
  for (let i = 0; i < rows; i++) for (let j = 0; j < 2; j++) { const A = o + i * 3 + j, B = A + 3; b.i.push(A, A + 1, B, A + 1, B + 1, B); } }

/* ================= 広葉樹：光を取り合って枝が伸びる（space colonization） ================= */
export const BROADLEAF = {
  keyaki:    { trunk: 2.1, R: .25, leaf: 'ovate', col: [82, 114, 40], size: .46, crown: r => [...Array(11)].map((_, i) => { const a = i * 2.4 + r(), t = r(), d = .5 + t * 2.2; return [Math.cos(a) * d, 4.6 + t * 2.4 + r() * 1.2, Math.sin(a) * d, 1.35 + r() * .6, 1.2 + r() * .5]; }) }, // 扇を開いた形
  kusunoki:  { trunk: 1.7, R: .36, leaf: 'round', col: [64, 100, 38], size: .46, crown: r => [...Array(15)].map((_, i) => { const a = i * 2.4 + r(), d = Math.sqrt(r()) * 3.1; return [Math.cos(a) * d, 5.4 - d * .55 + r() * 1.3, Math.sin(a) * d, 1.3 + r() * .7, 1.05 + r() * .4]; }) }, // もくもくした丸い樹冠
  momiji:    { trunk: .8, R: .12, leaf: 'palm', col: [108, 128, 42], size: .36, crown: r => [...Array(13)].map((_, i) => { const a = i * 2.4 + r(), d = .3 + Math.sqrt(r()) * 2.1; return [Math.cos(a) * d, 1.7 + i / 13 * 2 + r() * .3, Math.sin(a) * d, .95 + r() * .5, .26 + r() * .14]; }) }, // 平たい葉の層が重なる
};
function broadleaf(kind, { seed, detail, color, quality }) { const S = BROADLEAF[kind], r = rng(seed * 97 + 13), blobs = S.crown(r), lo = detail < .5, step = lo ? .45 : .24, kill = lo ? .7 : .36, infl = 2.6 ** 2, thin = kind === 'momiji' ? .72 : 1, N = (lo ? 480 : 2500 * quality) * thin | 0, pts = [];
  while (pts.length < N) { const b = blobs[r() * blobs.length | 0], d = rdir(r).multiplyScalar(Math.cbrt(.3 + r() * .7)); pts.push(V(b[0] + d.x * b[3], b[1] + d.y * b[4], b[2] + d.z * b[3])); }
  const nodes = [{ p: V(0, -.25, 0), k: -1, d: UP.clone() }], w1 = r() * 6, w2 = r() * 6; for (let y = 0; y < S.trunk; y += step) nodes.push({ p: V(Math.sin(y * 1.1 + w1) * .09 * y, y, Math.cos(y * 1.3 + w2) * .09 * y), k: nodes.length - 1, d: UP.clone() });
  const nd = pts.map(() => 1e9), ni = pts.map(() => 0), alive = pts.map(() => true), visit = i => { const p = nodes[i].p; for (let j = 0; j < N; j++) if (alive[j]) { const d = p.distanceToSquared(pts[j]); if (d < nd[j]) { nd[j] = d; ni[j] = i; } if (d < kill * kill) alive[j] = false; } };
  nodes.forEach((_, i) => visit(i));
  for (let it = 0, grown = 1; it < 90 && grown && nodes.length < 5200; it++) { const acc = new Map(); let best = 1e9, bj = -1; for (let j = 0; j < N; j++) if (alive[j]) { if (nd[j] < best) { best = nd[j]; bj = j; } if (nd[j] < infl) { const a = acc.get(ni[j]) || acc.set(ni[j], V()).get(ni[j]); a.add(pts[j].clone().sub(nodes[ni[j]].p).normalize()); } }
    if (!acc.size && bj >= 0) acc.set(ni[bj], pts[bj].clone().sub(nodes[ni[bj]].p).normalize());
    grown = 0; for (const [i, a] of acc) { const n = nodes[i]; if ((n.c || 0) > 3) continue; const d = a.normalize().addScaledVector(n.d, .45).add(rdir(r).multiplyScalar(.22)); d.y += .06; d.normalize(); n.c = (n.c || 0) + 1; nodes.push({ p: n.p.clone().addScaledVector(d, step), k: i, d }); visit(nodes.length - 1); grown++; } }
  // 太さ：先にある枝先の数から決める（枝分かれするほど細くなる）
  const M = nodes.length, kids = nodes.map(() => []), cnt = new Float32Array(M); nodes.forEach((n, i) => n.k >= 0 && kids[n.k].push(i)); for (let i = M - 1; i >= 0; i--) { if (!kids[i].length) cnt[i] = 1; if (nodes[i].k >= 0) cnt[nodes[i].k] += cnt[i]; }
  const e = Math.log(S.R / .008) / Math.log(cnt[0]), R = i => .008 * cnt[i] ** e;
  for (let q = 0; q < 2; q++) nodes.forEach((n, i) => { if (n.k > 1 && kids[i].length) n.p.lerp(nodes[n.k].p.clone().add(nodes[kids[i][0]].p).multiplyScalar(.5), .4); });
  const B = buf(), F = buf(), stack = [0]; while (stack.length) { let i = stack.pop(); const P = [], Q = []; if (nodes[i].k >= 0) { P.push(nodes[nodes[i].k].p); Q.push(R(i) * 1.1); } for (;;) { P.push(nodes[i].p); Q.push(R(i)); const k = kids[i].sort((a, b) => cnt[b] - cnt[a]); if (!k.length) break; stack.push(...k.slice(1)); i = k[0]; }
    if (P.length > 1 && Q[0] > (lo ? .026 : 0)) tube(B, P, Q, Q[0] > .12 ? (lo ? 7 : 14) : Q[0] > .04 ? (lo ? 4 : 7) : Q[0] > .016 ? (lo ? 3 : 5) : 3, P[0].y < 0 ? .75 : 0, 1.6); }
  const ctr = V(), ext = V(); { const bb = new THREE.Box3().setFromPoints(pts); bb.getCenter(ctr); bb.getSize(ext).multiplyScalar(.5); }
  // 光を求めた点ひとつずつに、いちばん近い枝から葉の小枝を伸ばす（樹冠がすき間なく埋まる）
  const flat = kind === 'momiji', reach = pts.map((p, j) => { const a = p.clone().sub(nodes[ni[j]].p); return [nodes[ni[j]].p, a]; });
  for (const [at, a] of reach) { const out = at.clone().sub(ctr).divide(ext), dep = out.length(); out.y += .35; out.normalize(); a.addScaledVector(rdir(r), .12).addScaledVector(out, .1); if (flat) a.y *= .3; a.normalize(); const L = S.size * (lo ? 1.9 : quality ** -.4) * (.85 + r() * .5), f = UP.clone().multiplyScalar(flat ? 2 : .9).add(rdir(r).multiplyScalar(.7)).addScaledVector(out, .4).normalize(); card(F, at, a, f, L, L * .5, { out, round: flat ? .3 : .55, droop: flat ? .1 : .22, ao: (.13 + .87 * smoothstep(dep, .35, .98)) * (.7 + .3 * (out.y * .5 + .5)), rows: lo ? 1 : 2 }); }
  const put = i => { const n = nodes[i], out = n.p.clone().sub(ctr).divide(ext), dep = out.length(); out.y += .35; out.normalize(); const m = lo ? 2 : (kids[i].length ? 1 : 2); if (R(i) > (lo ? .05 : .022)) return;
    for (let k = 0; k < m; k++) { const a = n.d.clone().multiplyScalar(.6).addScaledVector(rdir(r), .85).addScaledVector(out, .35); if (flat) a.y *= .25; a.normalize(); const f = UP.clone().multiplyScalar(flat ? 2 : .9).add(rdir(r).multiplyScalar(.75)).addScaledVector(out, .4).normalize(), L = S.size * (lo ? 1.9 : 1) * (.8 + r() * .5);
      card(F, n.p, a, f, L, L * .46, { out, round: flat ? .3 : .55, droop: flat ? .1 : .2, ao: (.16 + .84 * smoothstep(dep, .3, .98)) * (.72 + .28 * (out.y * .5 + .5)), rows: lo ? 1 : 2 }); } }; for (let i = 6; i < M; i++) put(i);
  const mat = foliage(new THREE.MeshStandardMaterial({ map: sprigTex(S.leaf, color || S.col, lo), alphaTest: .42, alphaToCoverage: true, vertexColors: true, side: THREE.DoubleSide, roughness: S.leaf === 'round' ? .5 : .62, envMapIntensity: .75 }), 'leaf', .75);
  return { wood: geo(B, false), leaves: geo(F), leafMat: mat }; }

/* ================= 針葉樹：まっすぐな幹から輪状に枝が出る ================= */
export const CONIFER = {
  sugi: { h: 13, R: .27, bare: .2, col: [44, 82, 28], len: t => 2.15 * (1 - t) ** .75 * Math.min(1, .55 + t * 3) + .22, gap: .23, n: 5, rise: .35, sag: .5, tip: .32, size: .58 }, // 細長く、枝先が上を向く
  momi: { h: 12, R: .24, bare: .1, col: [34, 74, 38], len: t => 3.0 * (1 - t) ** .95 + .16, gap: .33, n: 6, rise: .12, sag: .42, tip: .16, size: .58 }, // 円すい形で、枝が水平の段になる
};
function conifer(kind, { seed, detail, color, quality }) { const S = CONIFER[kind], r = rng(seed * 71 + 5), lo = detail < .5, B = buf(), F = buf(), P = [], Q = [], w = r() * 6, tr = y => V(Math.sin(y * .3 + w) * .05 * Math.min(y, 3), y, Math.cos(y * .37 + w) * .05 * Math.min(y, 3)), rad = y => S.R * Math.max(.02, (1 - y / S.h) ** .85) + .008;
  for (let y = -.25; y <= S.h; y += lo ? 1.2 : .4) { P.push(tr(y)); Q.push(rad(y)); } P.push(tr(S.h)); Q.push(.008); tube(B, P, Q, lo ? 7 : 14, .6, 1.5);
  const k = lo ? 1 : Math.max(.5, quality), big = lo ? 1.8 : k ** -.35, rows = lo || k < .7 ? 1 : 2, sugi = kind === 'sugi', q = new THREE.Quaternion(), w2 = r() * 6;
  // 房の面をいろいろな向きに回す。水平にそろえると、横から見た時に線だけになる
  const spray = (p, ax, len, out, ao, roll) => { const f = UP.clone().addScaledVector(out, .35).normalize().applyQuaternion(q.setFromAxisAngle(ax, (r() + r() - 1) * roll)); card(F, p, ax, f, len, len * .5, { out, round: .68, fold: .2, droop: sugi ? .06 : .2, ao, rows }); };
  let ang = r() * 6; for (let y = S.h * S.bare; y < S.h - .1; y += S.gap * (lo ? 1.7 : 1) * lerp(1.1, .5, y / S.h)) { const t = (y / S.h - S.bare) / (1 - S.bare), nb = Math.max(3, S.n - (t > .85 ? 2 : 0)); ang += 1.1 + r() * .5;
    for (let b = 0; b < nb; b++) { if (r() < .08 * (1 - t)) continue; const a = ang + b / nb * 6.283 + (r() - .5) * .8, lobe = 1 + .16 * Math.sin(a * 2 + y * 1.1 + w2) + .1 * Math.sin(a * 3 - y * 2.3), L = S.len(t) * lobe * (.72 + r() * .42), rise = S.rise + t * .75 + (r() - .5) * .34, o = tr(y + (r() - .5) * S.gap), hd = V(Math.cos(a), 0, Math.sin(a)), curl = (r() - .5) * .5, sw = V(-hd.z, 0, hd.x);
      const at = s => o.clone().addScaledVector(hd, L * s).addScaledVector(sw, L * curl * s * s).add(V(0, L * (rise * s - S.sag * (1 - t) * s * s + S.tip * s ** 4), 0)), sn = lo ? 3 : 5, bp = [], br = []; for (let s = 0; s <= sn; s++) { bp.push(at(s / sn * .9)); br.push(Math.max(.004, rad(y) * .16 * (1 - s / sn * .88))); } if (!lo || L > 1.2) tube(B, bp, br, 3, 0, 2);
      const nc = Math.max(3, Math.round(L * (lo ? 3.6 : 11.5 * k))); let sg = r() < .5 ? -1 : 1; for (let c = 0; c <= nc; c++) { const s = clamp(.1 + (c + r() * .8) / (nc + .4) * .9, 0, 1), p = at(s), d = at(s + .06).sub(at(s - .06)).normalize(), side = V().crossVectors(d, UP).normalize(); sg = -sg; const wide = lerp(1.05, .3, s) * (.55 + r() * .8), ax = d.clone().multiplyScalar(.55 + s * .6).addScaledVector(side, sg * wide); ax.y += sugi ? .1 + r() * .5 : -.42 + r() * .5; ax.normalize();
        const out = hd.clone().multiplyScalar(.8).addScaledVector(side, sg * .25).add(V(0, .45, 0)).normalize(), len = S.size * big * lerp(1, .74, s) * (.7 + r() * .55) * lerp(1, .5, t); spray(p, ax, len, out, (.2 + .8 * smoothstep(s, .12, .92)) * (.7 + .3 * t) * (.85 + r() * .3), sugi ? 1.5 : 1.05); } } }
  // 幹のまわりの奥の葉：暗く、すき間から空が抜けすぎるのを防ぐ
  for (let y = S.h * (S.bare + .03); y < S.h * .97; y += (lo ? .5 : .2 / k)) { const t = (y / S.h - S.bare) / (1 - S.bare); for (let b = 0; b < 3; b++) { const a = r() * 6.283, hd = V(Math.cos(a), 0, Math.sin(a)), ax = hd.clone().add(V(0, (r() - .5) * .9, 0)).normalize(); spray(tr(y), ax, Math.min(1.15, S.len(t) * .62) * (.8 + r() * .4), hd, lerp(.2, .6, t), 2.6); } }
  // てっぺん
  for (let b = 0; b < 5; b++) { const a = b * 2.4, ax = V(Math.cos(a) * .3, 1, Math.sin(a) * .3).normalize(); spray(tr(S.h - .3), ax, .34 + r() * .16, V(Math.cos(a), .4, Math.sin(a)).normalize(), .95, 1); }
  const mat = foliage(new THREE.MeshStandardMaterial({ map: needleTex(kind, color || S.col), alphaTest: .4, alphaToCoverage: true, vertexColors: true, side: THREE.DoubleSide, roughness: .68, envMapIntensity: .75 }), 'leaf', .3);
  return { wood: geo(B, false), leaves: geo(F), leafMat: mat }; }

/* 植える。spots=[{x,y,z,s}]。focus から near(m) より遠い木は自動で軽い形にする */
export function plantTrees(kind, spots, { seed = 1, variants = 3, near = 22, focus = V(), shadow = true, moss = .6, color, tint = .16, quality = 1 } = {}) {
  const G = new THREE.Group(), make = CONIFER[kind] ? conifer : broadleaf, bark = barkMaterial(kind, moss), bd = depthOf({ map: null, alphaTest: 0 }, 'wind'), r = rng(seed * 31), o = new THREE.Object3D(), c = new THREE.Color(), sets = new Map();
  if (!(CONIFER[kind] || BROADLEAF[kind])) throw new Error(`plantTrees: ${kind} はありません`);
  spots.forEach((s, i) => { const lo = Math.hypot(s.x - focus.x, s.z - focus.z) > near, k = (lo ? 'L' : 'H') + (s.v ?? i) % variants; (sets.get(k) || sets.set(k, []).get(k)).push(s); });
  for (const [k, list] of sets) { const lo = k[0] === 'L', t = make(kind, { seed: seed + +k.slice(1) * 17, detail: lo ? .3 : 1, color, quality }), W = new THREE.InstancedMesh(t.wood, bark, list.length), F = new THREE.InstancedMesh(t.leaves, t.leafMat, list.length);
    list.forEach((s, i) => { o.position.set(s.x, s.y, s.z); o.rotation.set((r() - .5) * .05, s.rot ?? r() * 6.283, (r() - .5) * .05); const q = s.s || 1; o.scale.set(q * (.92 + r() * .16), q, q * (.92 + r() * .16)); o.updateMatrix(); W.setMatrixAt(i, o.matrix); F.setMatrixAt(i, o.matrix); F.setColorAt(i, c.setRGB(1 + (r() - .5) * tint * 2, 1 + (r() - .5) * tint, 1 + (r() - .5) * tint * 2)); });
    W.customDepthMaterial = bd; F.customDepthMaterial = depthOf(t.leafMat, 'leaf'); for (const m of [W, F]) { m.castShadow = shadow && !lo; m.receiveShadow = true; m.frustumCulled = false; G.add(m); } }
  return G; }

/* ================= 苔 ================= */
const MOSS_FN = /* glsl */`
  float mh(vec2 p){ vec3 a = fract(vec3(p.xyx) * .1031); a += dot(a, a.yzx + 33.33); return fract((a.x + a.y) * a.z); }
  float mn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mh(i), mh(i + vec2(1, 0)), f.x), mix(mh(i + vec2(0, 1)), mh(i + vec2(1, 1)), f.x), f.y); }`;
// 薄い層を重ねて毛足を作る。geometry はワールド座標に焼き込んだもの（mesh.matrixWorld を適用しておく）
export function createMoss(geometry, { shells = 14, thickness = .028, density = 210, cover = .5, minY = .05, dark = 0x10170a, light = 0x587226, seed = 0 } = {}) {
  const c3 = h => new THREE.Color(h).toArray().map(v => v.toFixed(4)).join(), mat = new THREE.MeshStandardMaterial({ roughness: .95, envMapIntensity: .8 });
  mat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vMb, vMn; varying float vMs;\n${MOSS_FN}`).replace('#include <begin_vertex>', `#include <begin_vertex>
      vMb = position; vMn = objectNormal; vMs = float(gl_InstanceID) / ${(shells - 1).toFixed(1)};
      { vec2 q = position.xz + position.y * .7; float puff = mn(q * 9.) * .6 + mn(q * 23.) * .4; // もこもこした盛り上がり
        float mk = smoothstep(.0, .5, normalize(objectNormal).y * .62 + (mn(position.xz * 2.3) * .6 + mn(position.xz * 6.1) * .4) * .5 - ${(1 - cover - .18).toFixed(2)}) + .04; // 縁ほど薄くする
        transformed += objectNormal * mk * ${thickness.toFixed(4)} * (puff * puff * 1.1 + vMs * (.55 + puff * .6)) - vec3(0., vMs * vMs * ${(thickness * .18).toFixed(4)}, 0.); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vMb, vMn; varying float vMs;\n${MOSS_FN}`).replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 an = abs(normalize(vMn)); vec2 q = an.y > max(an.x, an.z) * .8 ? vMb.xz : an.x > an.z ? vMb.zy : vMb.xy; q += ${seed.toFixed(1)};
        float big = mn(q * 2.3) * .6 + mn(q * 6.1) * .4, m = smoothstep(${(1 - cover).toFixed(2)} - .18, ${(1 - cover).toFixed(2)} + .22, normalize(vMn).y * .62 + big * .5) * smoothstep(${minY.toFixed(3)}, ${(minY + .1).toFixed(3)}, vMb.y + big * .06);
        float cl = mn(q * 26.) * .55 + mn(q * 61.) * .45, H = m * (.4 + .75 * cl);
        vec2 g = mat2(.83, .56, -.56, .83) * q * ${density.toFixed(1)} + (vec2(mn(q * 40.), mn(q * 40. + 8.)) - .5) * 2.4; g.x += .5 * mod(floor(g.y), 2.); vec2 i = floor(g), f = fract(g) - .5 - (vec2(mh(i), mh(i + 9.)) - .5) * .62 - (vec2(mh(i + 3.), mh(i + 5.)) - .5) * vMs * .7; float len = H * (.5 + .5 * mh(i + 17.)), k = vMs / max(len, .001), px = clamp(fwidth(g.x) + fwidth(g.y), 0., 2.);
        if(m < .06 + mh(i + 23.) * .4 || (vMs > 0. && (k > 1. + px * .15 || length(f) > .52 * (1. - k * .75) + .1 + px * .3))) discard;
        float tip = clamp(vMs / max(H, .05), 0., 1.); vec3 hue = mix(vec3(.5, .78, .62), vec3(1.2, 1.05, .6), smoothstep(.2, .85, mn(q * 3.1 + 4.) * .6 + mn(q * 11.) * .4)); // 場所ごとに深緑〜黄緑
        diffuseColor.rgb = mix(vec3(${c3(dark)}), vec3(${c3(light)}), pow(tip, 1.25)) * hue * (.75 + .5 * mh(i + 1.)); }`)
      .replace('#include <lights_fragment_end>', `
        #if NUM_DIR_LIGHTS > 0
          reflectedLight.directDiffuse += diffuseColor.rgb * directLight.color * RECIPROCAL_PI * .25 * vMs; // 毛先を抜ける光
        #endif
        #include <lights_fragment_end>`); };
  mat.customProgramCacheKey = () => ['moss', shells, thickness, density, cover, minY, dark, light, seed].join();
  const m = new THREE.InstancedMesh(geometry, mat, shells), I = new THREE.Matrix4(); for (let i = 0; i < shells; i++) m.setMatrixAt(i, I); m.receiveShadow = true; m.frustumCulled = false; return m; }
// 杉苔：星形に葉を広げた芽。spores=胞子のう（赤茶の細い柄）の割合
export function createMossShoots(geometry, { count = 2500, height = .034, minUp = .55, minY = .1, spores = .05, seed = 3, accept } = {}) {
  const r = rng(seed), b = buf(), sp = buf(), a = new THREE.Color(0x2c3a0e), t = new THREE.Color(0x93ad3f), c = new THREE.Color();
  for (let w = 0; w < 6; w++) for (let k = 0; k < 7; k++) { const an = k / 7 * 6.283 + w * .55, y = .12 + w * .15, L = .34 * (1 - w * .085), up = .18 + w * .16, d = V(Math.cos(an), up, Math.sin(an)).normalize(), s = V(-Math.sin(an), 0, Math.cos(an)), o = b.p.length / 3; for (const [v, x] of [[0, -1], [0, 1], [.5, -1.1], [.5, 1.1], [1, 0]]) { b.p.push(d.x * v * L + s.x * x * .032, y + d.y * v * L + v * v * .05, d.z * v * L + s.z * x * .032); b.n.push(d.x * .4, .9, d.z * .4); b.u.push(x, v); c.copy(a).lerp(t, clamp(w / 6 * .75 + v * .4, 0, 1)); b.c.push(c.r, c.g, c.b); } b.i.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, o + 2, o + 3, o + 4); }
  const p = geometry.attributes.position, n = geometry.attributes.normal, ix = geometry.index, T = (ix ? ix.count : p.count) / 3, A = V(), B = V(), C = V(), area = []; let sum = 0; for (let i = 0; i < T; i++) { const [x, y, z] = [0, 1, 2].map(k => ix ? ix.getX(i * 3 + k) : i * 3 + k); A.fromBufferAttribute(p, x); B.fromBufferAttribute(p, y).sub(A); C.fromBufferAttribute(p, z).sub(A); const g = B.cross(C), l = g.length(); sum += l * (g.y / l > minUp ? 1 : 0); area.push(sum); }
  tube(sp, [V(0, .5, 0), V(.03, 1.5, .02), V(.1, 2.3, .05), V(.17, 2.45, .08)], [.016, .013, .013, .012], 4); const s0 = sp.p.length / 3; tube(sp, [V(.16, 2.44, .08), V(.25, 2.47, .11), V(.38, 2.42, .16), V(.47, 2.36, .19)], [.02, .062, .055, .01], 6); for (let i = 0; i < sp.p.length / 3; i++) sp.c.push(...(i < s0 ? [.30, .085, .03] : [.34, .21, .06]));
  const mk = (g, m, N) => { const q = new THREE.InstancedMesh(g, m, N); q.castShadow = false; q.receiveShadow = true; q.frustumCulled = false; return q; }, sm = new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .7, envMapIntensity: .8 }); foliage(sm, 'wind', .5);
  const M = mk(geo(b), sm, count), K = mk(geo(sp), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55 }), Math.max(1, count * spores | 0)), o = new THREE.Object3D(), N = V(); let i = 0, j = 0;
  for (let q = 0; q < count * 12 && i < count && sum > 0; q++) { const u = r() * sum; let l = 0, h = T - 1; while (l < h) { const m = l + h >> 1; area[m] < u ? l = m + 1 : h = m; } const v = [0, 1, 2].map(k => ix ? ix.getX(l * 3 + k) : l * 3 + k); let s = r(), t2 = r(); if (s + t2 > 1) { s = 1 - s; t2 = 1 - t2; } const mix = (at, out) => { out.set(0, 0, 0); [1 - s - t2, s, t2].forEach((w, k) => out.addScaledVector(A.fromBufferAttribute(at, v[k]), w)); return out; }; mix(p, C); mix(n, N); if (C.y < minY || (accept && !accept(C, r))) continue;
    o.position.copy(C); o.quaternion.setFromUnitVectors(UP, N.normalize().lerp(UP, .65).normalize()); o.rotateY(r() * 6.283); const k = height * (.6 + r() * .8); o.scale.setScalar(k); o.updateMatrix(); M.setMatrixAt(i, o.matrix); M.setColorAt(i++, c.setRGB(.75 + r() * .6, .8 + r() * .4, .7 + r() * .4)); if (r() < spores && j < K.count) K.setMatrixAt(j++, o.matrix); }
  M.count = i; K.count = j; const G = new THREE.Group(); G.add(M, K); return G; }

/* ================= 水草 ================= */
// kind: sekishomo(リボン状) kingyomo(羽毛状) rotala(茎に小さな葉、先が赤い)。spots=[{x,y,z,h}] h=高さ(m)。wrap=水中の光を足す関数（water.js の wet など）
export function createWaterPlants(kind, spots, { seed = 2, wrap = m => m, shadow = true } = {}) {
  const r = rng(seed * 53), b = buf(), c = new THREE.Color(), blade = (at, d, face, L, W, c0, c1, n, bend = 0) => { const w = V().crossVectors(d, face).normalize(), f = V().crossVectors(w, d).normalize(), o = b.p.length / 3; for (let i = 0; i <= n; i++) { const v = i / n, q = W * (n > 4 ? Math.min(1, (1 - v) * 5) : Math.sin(Math.PI * (.12 + v * .86))); c.copy(c0).lerp(c1, v); for (const s of [-1, 1]) { b.p.push(at.x + d.x * v * L + w.x * s * q + f.x * bend * v * v * L, at.y + d.y * v * L + w.y * s * q + f.y * bend * v * v * L, at.z + d.z * v * L + w.z * s * q + f.z * bend * v * v * L); b.n.push(f.x * .6 + s * w.x * .3, f.y * .6 + .6, f.z * .6 + s * w.z * .3); b.u.push(s / 2 + .5, v); b.c.push(c.r, c.g, c.b); } if (i) { const A = o + i * 2 - 2; b.i.push(A, A + 1, A + 2, A + 1, A + 3, A + 2); } } };
  let map = null; const K = h => new THREE.Color(h);
  if (kind === 'sekishomo') for (let i = 0; i < 13; i++) { const a = i * 2.4, d = V(Math.cos(a) * .16, 1, Math.sin(a) * .16).normalize(); blade(V(Math.cos(a) * .035, 0, Math.sin(a) * .035), d, V(Math.cos(a + r()), 0, Math.sin(a + r())), .55 + r() * .5, .009 + r() * .005, K(0x3c5a1c), K(0x6f9432), 12, (r() - .3) * .25); }
  else if (kind === 'rotala') for (let s = 0; s < 6; s++) { const a = s * 2.4, x = Math.cos(a) * .07 * Math.sqrt(s), z = Math.sin(a) * .07 * Math.sqrt(s), H = .65 + r() * .4, n = 20; tubeC(b, [V(x, 0, z), V(x * 1.2, H * .5, z * 1.2), V(x * 1.35, H, z * 1.35)], [.004, .0035, .002], [.12, .09, .04]); for (let i = 1; i <= n; i++) { const t = i / n, q = a + i * 1.571; for (const k of [0, Math.PI]) { const d = V(Math.cos(q + k), .25 + t * .7, Math.sin(q + k)).normalize(); blade(V(x * (1 + .35 * t), H * t, z * (1 + .35 * t)), d, UP, lerp(.06, .042, t) * (t > .95 ? .6 : 1), .0085, K(0x4a6f22).lerp(K(0x9b3a22), smoothstep(t, .55, 1)), K(0x86a637).lerp(K(0xd06a4a), smoothstep(t, .5, 1)), 3, -.25); } } }
  else if (kind === 'kingyomo') { map = whorlTex([104, 150, 58]); for (let s = 0; s < 5; s++) { const a = s * 2.4, x = Math.cos(a) * .09 * Math.sqrt(s), z = Math.sin(a) * .09 * Math.sqrt(s), H = .7 + r() * .4, n = 26; for (let i = 1; i <= n; i++) { const t = i / n, R = lerp(.062, .034, t ** 3), o = b.p.length / 3, tw = i * .7, y = H * t, k = .5 + .6 * t; b.p.push(x, y, z); b.n.push(0, 1, 0); b.u.push(.5, .5); b.c.push(k, k, k); for (let j = 0; j <= 8; j++) { const an = j / 8 * 6.283 + tw; b.p.push(x + Math.cos(an) * R, y + R * .42, z + Math.sin(an) * R); b.n.push(Math.cos(an) * .5, .8, Math.sin(an) * .5); b.u.push(.5 + Math.cos(j / 8 * 6.283) * .5, .5 + Math.sin(j / 8 * 6.283) * .5); b.c.push(k * 1.1, k * 1.1, k); if (j) b.i.push(o, o + j, o + j + 1); } } } }
  else throw new Error(`createWaterPlants: ${kind} はありません`);
  const mat = new THREE.MeshStandardMaterial({ map, vertexColors: true, side: THREE.DoubleSide, roughness: .6, envMapIntensity: .6, ...(map ? { alphaTest: .3, alphaToCoverage: true } : {}) }); foliage(mat, 'current', .8); const depth = depthOf(mat, 'current'); wrap(mat);
  const m = new THREE.InstancedMesh(geo(b), mat, spots.length), o = new THREE.Object3D(); spots.forEach((s, i) => { o.position.set(s.x, s.y, s.z); o.rotation.set(0, (r() - .5) * 1.6, 0); const w = lerp(1, s.h, .45) * (.85 + r() * .35); o.scale.set(w, s.h, w); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.setColorAt(i, c.setRGB(.85 + r() * .35, .88 + r() * .26, .8 + r() * .4)); });
  m.customDepthMaterial = depth; m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; return m; }
function tubeC(b, p, rad, col) { const s = b.p.length / 3; tube(b, p, rad, 4); for (let i = s; i < b.p.length / 3; i++) b.c.push(...col); }
// 睡蓮：葉と花。spots=[{x,z,s,flower}]。y=水面の高さ
export function createLilies(spots, { y = 0, seed = 4, color = 0xf3d3dc, stem } = {}) { const r = rng(seed), G = new THREE.Group(), g = new THREE.CircleGeometry(1, 40).rotateX(-Math.PI / 2), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z), a = Math.atan2(z, x); p.setY(i, d * d * (.035 + .03 * Math.sin(a * 5 + 1)) + .012); } g.computeVertexNormals();
  const pads = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ map: padTex(), alphaTest: .5, alphaToCoverage: true, side: THREE.DoubleSide, roughness: .32 }), spots.length), o = new THREE.Object3D(), c = new THREE.Color(); spots.forEach((s, i) => { o.position.set(s.x, y + .002 + i * .0006, s.z); o.rotation.set(0, r() * 6.28, 0); o.scale.setScalar(s.s || .16); o.updateMatrix(); pads.setMatrixAt(i, o.matrix); pads.setColorAt(i, c.setRGB(.85 + r() * .4, .85 + r() * .25, .8 + r() * .3)); }); pads.castShadow = pads.receiveShadow = true; G.add(pads);
  const b = buf(), C0 = new THREE.Color(color), C1 = new THREE.Color(0xffffff); for (const [n, open, L, W, y0] of [[8, .28, 1, .2, .0], [8, .62, .92, .19, .06], [7, 1.02, .78, .16, .1], [5, 1.3, .6, .12, .12]]) for (let i = 0; i < n; i++) { const a = i / n * 6.283 + open * 3, h = V(Math.cos(a), 0, Math.sin(a)), s = V(-h.z, 0, h.x), k = b.p.length / 3; for (let j = 0; j <= 5; j++) { const v = j / 5, el = open + v * .35, w = W * Math.sin(Math.PI * (.1 + v * .88)), px = h.clone().multiplyScalar(v * L * Math.cos(el)).add(V(0, y0 + v * L * Math.sin(el), 0)); c.copy(C0).lerp(C1, smoothstep(v, 0, .7) * .7); for (const q of [-1, 0, 1]) { b.p.push(px.x + s.x * q * w, px.y + Math.abs(q) * w * .35, px.z + s.z * q * w); b.n.push(-h.x * Math.sin(el) + s.x * -q * .4, Math.cos(el) + .3, -h.z * Math.sin(el) + s.z * -q * .4); b.u.push(q, v); b.c.push(c.r, c.g, c.b); } if (j) for (const q of [0, 1]) { const A = k + (j - 1) * 3 + q, B = A + 3; b.i.push(A, A + 1, B, A + 1, B + 1, B); } } }
  for (let i = 0; i < 22; i++) { const a = i * 2.4, d = V(Math.cos(a) * .35, 1, Math.sin(a) * .35).multiplyScalar(.24); tubeC(b, [V(Math.cos(a) * .05, .1, Math.sin(a) * .05), d.clone().add(V(0, .1, 0))], [.012, .014], [.8, .45, .04]); }
  const fl = spots.filter(s => s.flower), fm = foliage(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide, roughness: .55 }), 'wind', .45), F = new THREE.InstancedMesh(geo(b), fm, Math.max(1, fl.length)); F.count = fl.length; fl.forEach((s, i) => { o.position.set(s.x + s.s * .5, y + .012, s.z + s.s * .4); o.rotation.set(0, r() * 6, 0); o.scale.setScalar(.085 + r() * .02); o.updateMatrix(); F.setMatrixAt(i, o.matrix); }); F.castShadow = F.receiveShadow = true; F.frustumCulled = pads.frustumCulled = false; G.add(F); return G; }
