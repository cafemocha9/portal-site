// コードだけで作る写実的な材質：石・れんが・漆喰・瓦・木・布・塗装金属・真ちゅう・鉄（WebGLRenderer / three r188 で動作確認。three 以外に依存しない）
import * as THREE from 'three';

export const pbrLevel = { value: 1 };   // 全材質に共通の強さ。0=単色で均一（比較用） 1=標準 1.5=凹凸を強調
let N = 512; export const setTextureSize = n => { N = n; noises.clear(); }; // 材質を作る前に呼ぶ（2の累乗）
const noises = new Map(), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const mix3 = (a, b, t) => a.map((x, i) => x + (b[i] - x) * t);
export const hash = (x, y = 0, s = 0) => { const v = Math.sin(x * 127.1 + y * 311.7 + s * 74.7) * 43758.5453; return v - Math.floor(v); };
const rng = s => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
// 継ぎ目のないノイズ（0..1）。bx, by=横と縦の細かさ（差をつけると木目やヘアラインになる）。ridged=傷やひび
export function noise(seed, bx = 6, by = bx, { octaves = 6, ridged = false } = {}) {
  const key = [N, seed, bx, by, octaves, ridged].join(); if (noises.has(key)) return noises.get(key);
  const r = rng(seed), out = new Float32Array(N * N), S = t => t * t * (3 - 2 * t); let amp = 1;
  for (let o = 0, fx = bx, fy = by; o < octaves && Math.max(fx, fy) <= N; o++, fx *= 2, fy *= 2, amp *= .5) { const g = Float32Array.from({ length: fx * fy }, r);
    for (let y = 0; y < N; y++) { const v = y / N * fy, y0 = v | 0, ty = S(v - y0), y1 = (y0 + 1) % fy;
      for (let x = 0; x < N; x++) { const h = x / N * fx, x0 = h | 0, tx = S(h - x0), x1 = (x0 + 1) % fx; let n = (g[y0 * fx + x0] * (1 - tx) + g[y0 * fx + x1] * tx) * (1 - ty) + (g[y1 * fx + x0] * (1 - tx) + g[y1 * fx + x1] * tx) * ty; if (ridged) n = 1 - Math.abs(n * 2 - 1); out[y * N + x] += n * amp; } } }
  let a = Infinity, b = -Infinity; for (const v of out) { if (v < a) a = v; if (v > b) b = v; } for (let i = 0; i < out.length; i++) out[i] = (out[i] - a) / (b - a); noises.set(key, out); return out;
}

/* ---------- 焼き込み：1つの関数から5枚分（色・法線・粗さ・金属度・くぼみの暗さ）を作る ----------
   f(u, v, i) は { h:高さ, c:[r,g,b] (sRGB 0..1), r:粗さ, m:金属度 } を返す。u,v は 0..1 で継ぎ目なくつながること
   size=模様1枚の実寸(m)。UV は 1=1m で用意する（metricUV / wrapUV） */
export function bake(f, { size = 1, bump = 2, cavity = 1.6 } = {}) {
  const H = new Float32Array(N * N), C = new Uint8Array(N * N * 4), O = new Uint8Array(N * N * 4), D = new Uint8Array(N * N * 4), at = (x, y) => H[((y + N) % N) * N + (x + N) % N];
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { const p = f(x / N, y / N, i), k = i * 4; H[i] = p.h; for (let j = 0; j < 3; j++) C[k + j] = clamp(p.c[j]) * 255; C[k + 3] = O[k + 3] = D[k + 3] = 255; O[k + 1] = clamp(p.r, .03) * 255; O[k + 2] = clamp(p.m || 0) * 255; }
  const s = bump * N / 128, w = Math.max(2, N / 102 | 0);
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) { const a = -(at(x + 1, y) - at(x - 1, y)) * s, b = -(at(x, y + 1) - at(x, y - 1)) * s, l = Math.hypot(a, b, 1), k = i * 4; D[k] = (a / l * .5 + .5) * 255; D[k + 1] = (b / l * .5 + .5) * 255; D[k + 2] = (1 / l * .5 + .5) * 255;
    const m = (at(x + w, y) + at(x - w, y) + at(x, y + w) + at(x, y - w) + at(x + 2 * w, y + w) + at(x - 2 * w, y - w)) / 6; O[k] = clamp(1 - Math.max(0, m - H[i]) * cavity) * 255; }
  const T = (d, srgb) => { const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.repeat.setScalar(1 / size); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
  const orm = T(O); return { map: T(C, true), roughnessMap: orm, metalnessMap: orm, aoMap: orm, normalMap: T(D) };
}

/* ---------- ムラ：模様の繰り返しとは別に、大・中・小のノイズで色と粗さを揺らす ----------
   local=true 動く物用（物体に固定）。false 動かない建物や地面用（ワールド座標。隣の壁とも模様がつながる）
   wet=水たまりの量 0..1（上向きの面だけ） grime=壁の裾の汚れ 0..1（y=0 を地面とみなす） */
export function uneven(mat, { local = false, scale = local ? 5 : 1, color = .7, rough = .35, wet = 0, grime = 0 } = {}) {
  const n = x => x.toFixed(3);
  mat.onBeforeCompile = s => { s.uniforms.uPbr = pbrLevel;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vUq; varying vec3 vUp;').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 w = vec4(transformed, 1.); vec3 n = objectNormal; vUq = transformed;
      #ifdef USE_INSTANCING
        w = instanceMatrix * w; n = mat3(instanceMatrix) * n;
      #endif
      w = modelMatrix * w; vUp = vec3(normalize(mat3(modelMatrix) * n).y, w.y, 0.); ${local ? '' : 'vUq = w.xyz;'} }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      uniform float uPbr; varying vec3 vUq; varying vec3 vUp; float gWet = 0., gUn = 0.;
      float uh(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
      float un(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(mix(uh(i), uh(i + vec3(1,0,0)), f.x), mix(uh(i + vec3(0,1,0)), uh(i + vec3(1,1,0)), f.x), f.y), mix(mix(uh(i + vec3(0,0,1)), uh(i + vec3(1,0,1)), f.x), mix(uh(i + vec3(0,1,1)), uh(i + vec3(1,1,1)), f.x), f.y), f.z); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
        #ifdef USE_MAP
          diffuseColor.rgb = mix(textureLod(map, vMapUv, 12.).rgb * diffuse, diffuseColor.rgb, clamp(uPbr * 4., 0., 1.)); // 0 のときは平均の1色
        #endif
        { vec3 q = vUq * vec3(.55, .28, .55) * ${n(scale)} + 20.; gUn = un(q) * .55 + un(q * 3.7 + 4.) * .3 + un(q * 13.) * .15 - .5; float k = min(uPbr, 1.5);
          diffuseColor.rgb *= 1. + gUn * ${n(color)} * k; diffuseColor.rgb *= mix(1., .45 + .55 * smoothstep(-.1, 1.5 + gUn * 1.6, vUp.y), ${n(grime)} * min(k, 1.));
          gWet = ${n(Math.min(1, wet * 2))} * smoothstep(${n(.18 - wet * .20)}, ${n(.27 - wet * .20)}, gUn) * step(.8, vUp.x) * min(k, 1.); diffuseColor.rgb *= 1. - gWet * .55; } // 濡れた所は暗く、なめらか`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        roughnessFactor = mix(.55, clamp(roughnessFactor + gUn * ${n(rough)}, .04, 1.), min(uPbr, 1.)); roughnessFactor = mix(roughnessFactor, .07, gWet);`)
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= min(uPbr, 1.);')
      .replace('#include <aomap_fragment>', THREE.ShaderChunk.aomap_fragment.replace('* aoMapIntensity', '* aoMapIntensity * min(uPbr, 1.) * (1. - gWet * .7)'))
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize(mix(nonPerturbedNormal, normal, uPbr * (1. - gWet * .93)));'); };
  mat.customProgramCacheKey = () => 'un' + [local, scale, color, rough, wet, grime]; return mat;
}
// 焼き込み＋ムラ＝完成した材質。独自の質感もこれで作る
export const material = (f, tex = {}, un = {}, std = {}) => uneven(new THREE.MeshStandardMaterial({ ...bake(f, tex), roughness: 1, metalness: 1, ...std }), un);

/* ---------- 材質の見本帳。色は sRGB の [r,g,b] 0..1 ---------- */
// 目地のある積み方。cols×rows（rows は偶数）、段ごとに半分ずらす
function masonry(cols, rows, gap, col, { rough = .85, jitter = .25, mortar = [.55, .52, .47], seed = 1 } = {}) { const a = noise(3 + seed, 6), b = noise(8 + seed, 24), asp = rows / cols;
  return (u, v, i) => { const wob = (a[i] - .5) * .05, y = v * rows + wob, row = Math.floor(y), x = u * cols + (row & 1) * .5 + wob * .5, cx = (Math.floor(x) % cols + cols) % cols, ry = (row + rows) % rows, fx = x - Math.floor(x), fy = y - row;
    const e = Math.min(Math.min(fx, 1 - fx) * asp, Math.min(fy, 1 - fy)), t = smooth(gap, gap * 2.5, e + (b[i] - .5) * gap * .8), n = hash(cx, ry, seed), k = 1 + (n - .5) * jitter * 2 + (a[i] - .5) * .45 + (b[i] - .5) * .25, q = col(n);
    return { h: t * (.62 + n * .12) + b[i] * .12 + a[i] * .08, c: [0, 1, 2].map(j => mortar[j] * (.75 + b[i] * .4) * (1 - t) + q[j] * k * t), r: rough + (b[i] - .5) * .25 + (1 - t) * .1 - n * .1 }; }; }
export const MAT = {
  /* 建物・地面（動かない物） */
  brick: ({ dark = [.55, .27, .20], light = [.66, .38, .28], seed = 1, ...u } = {}) => material(masonry(8, 26, .10, n => mix3(dark, light, n), { seed }), { size: 2, bump: 3.2 }, { grime: .7, ...u }),
  ashlar: ({ dark = [.50, .47, .41], light = [.62, .58, .50], seed = 7, ...u } = {}) => material(masonry(3, 6, .035, n => mix3(dark, light, n), { jitter: .2, seed, mortar: [.33, .31, .27] }), { size: 2.7, bump: 4 }, u),
  paving: ({ dark = [.46, .44, .41], light = [.60, .57, .52], seed = 4, wet = .8, ...u } = {}) => material(masonry(4, 8, .045, n => mix3(dark, light, n), { rough: .72, jitter: .16, seed, mortar: [.27, .26, .23] }), { size: 2.6, bump: 3 }, { wet, ...u }),
  plaster: ({ color = [.86, .81, .70], seed = 1, ...u } = {}) => { const a = noise(3 + seed, 6), b = noise(8 + seed, 24), c = noise(15 + seed, 3); return material((_, __, i) => { const st = smooth(.62, .9, c[i]), k = .9 + (b[i] - .5) * .16 + (a[i] - .5) * .16; return { h: b[i] * .35 + a[i] * .5, c: color.map((x, j) => x * k * (1 - st * [.18, .22, .28][j])), r: .82 + (a[i] - .5) * .25 }; }, { size: 3, bump: 1.5 }, { grime: .8, ...u }); },
  concrete: ({ color = [.60, .59, .56], seed = 2, ...u } = {}) => { const a = noise(3 + seed, 5), b = noise(8 + seed, 48); return material((_, __, i) => { const pit = smooth(.80, .90, b[i]), k = .88 + a[i] * .24 - pit * .3; return { h: a[i] * .3 + .4 - pit * .35 + b[i] * .08, c: color.map(x => x * k), r: .80 + (a[i] - .5) * .25 }; }, { size: 2.4, bump: 1.4 }, { grime: .4, ...u }); },
  roofTile: ({ color = [.50, .29, .22], seed = 9, ...u } = {}) => { const a = noise(3, 6); return material((p, v, i) => { const y = v * 10, r = Math.floor(y), x = p * 10 + (r & 1) * .5, n = hash(Math.floor(x) % 10, r, seed), k = (.75 + n * .4) * (.8 + a[i] * .35); return { h: Math.sin((x - Math.floor(x)) * Math.PI) * .5 + (1 - y + r) * .5, c: color.map(q => q * k), r: .85 }; }, { size: 2.6, bump: 3 }, u); },
  /* 小物・道具（動く物。local=true） */
  wood: ({ color = [.50, .33, .20], planks = 6, gloss = 0, seed = 1, size = 1, ...u } = {}) => { const g = noise(20 + seed, 48, 3), l = noise(30 + seed, 6, 2); return material((p, _, i) => { const x = p * planks, f = x - Math.floor(x), n = hash(Math.floor(x), seed), e = planks > 1 && Math.min(f, 1 - f) < .035 ? 0 : 1, t = g[i] * .7 + l[i] * .3, k = (.75 + n * .35) * (.62 + t * .7) * (e ? 1 : .3); return { h: e * .6 + t * .3, c: color.map(q => q * k), r: .74 - t * .18 - gloss * .4 }; }, { size, bump: 2.2 }, { local: true, ...u }); },
  cloth: ({ color = [.70, .22, .17], threads = 64, size = .35, ...u } = {}) => { const a = noise(3, 6), w = 2 * Math.PI * threads; return material((p, v, i) => { const x = Math.sin(p * w) * .5 + .5, y = Math.sin(v * w) * .5 + .5, over = (Math.floor(p * threads) + Math.floor(v * threads)) & 1, t = over ? x * .75 + .25 * y : y * .75 + .25 * x, k = .72 + t * .32 + (a[i] - .5) * .25; return { h: t * .5, c: color.map(q => q * k), r: .95 }; }, { size, bump: 1.4 }, { local: true, ...u }, { side: THREE.DoubleSide }); },
  // 塗装した金属。wear=剥げの多さ 0..1。塗膜は非金属、剥げた所だけ金属（中間の値を作らない）
  painted: ({ color = [.90, .84, .70], wear = .3, gloss = .7, seed = 1, size = .55, ...u } = {}) => { const a = noise(3 + seed, 6), b = noise(8 + seed, 24), c = noise(15 + seed, 3), sc = noise(31 + seed, 10, 10, { ridged: true }), w0 = wear > 0 ? .80 - wear * .32 : 2; return material((_, __, i) => { const w = a[i] * .55 + b[i] * .45, chip = smooth(w0, w0 + .015, w), edge = smooth(w0 - .05, w0, w) * (1 - chip), scr = wear > 0 ? smooth(.965, .99, sc[i]) * .7 * (1 - chip) : 0, k = .95 + (c[i] - .5) * .12;
    return { h: .6 - chip * .25 + edge * .04 + b[i] * .03 - scr * .08, c: mix3(mix3(color.map(x => x * k), [.42, .30, .22], edge * .8), [.56, .55, .53], Math.max(chip, scr * .6)), r: 1 - gloss + (a[i] - .5) * .28 + edge * .3 + chip * .1 + scr * .1, m: Math.max(chip, scr * .5) }; }, { size, bump: 2 }, { local: true, color: .25, rough: .25, ...u }); },
  // 磨いた金属。tarnish=くすみ 0..1
  metal: ({ color = [.91, .74, .43], tarnished = color.map((x, i) => x * [.5, .45, .44][i]), tarnish = .5, rough = .20, seed = 1, size = .3, ...u } = {}) => { const a = noise(3 + seed, 6), b = noise(8 + seed, 24), sc = noise(31 + seed, 10, 10, { ridged: true }); return material((_, __, i) => { const t = smooth(.80 - tarnish * .5, 1.05 - tarnish * .35, a[i]), s = smooth(.93, .99, sc[i]); return { h: b[i] * .12 + (1 - s) * .1, c: mix3(color, tarnished, t * .85), r: rough + t * .32 + (b[i] - .5) * .12 + s * .15, m: 1 }; }, { size, bump: 1.2 }, { local: true, color: .2, rough: .2, ...u }); },
  brushed: ({ color = [.60, .61, .62], rough = .32, size = .25, seed = 1, ...u } = {}) => { const g = noise(40 + seed, 128, 2, { octaves: 3 }), a = noise(3 + seed, 4); return material((_, __, i) => ({ h: g[i] * .25, c: color.map(x => x * (.9 + g[i] * .15)), r: rough + (g[i] - .5) * .28 + (a[i] - .5) * .15, m: 1 }), { size, bump: .8 }, { local: true, color: .1, rough: .15, ...u }); },
  castIron: ({ color = [.13, .15, .15], rust = .3, seed = 1, size = .6, ...u } = {}) => { const a = noise(3 + seed, 6), b = noise(8 + seed, 24); return material((_, __, i) => { const t = smooth(.85 - rust * .45, 1 - rust * .42, a[i] * .7 + b[i] * .3); return { h: b[i] * .5 + a[i] * .3 + t * .3, c: mix3(color.map(x => x * 1.8), [.36, .19, .11], t), r: .42 + t * .45 + (b[i] - .5) * .3, m: 1 - t }; }, { size, bump: 2 }, { local: true, color: .4, ...u }); },
};
export const COLORS = { brass: [.91, .74, .43], copper: [.95, .64, .54], gold: [1, .77, .34], steel: [.56, .57, .58], aluminium: [.91, .92, .92] }; // 金属の反射色（metal の color に使う）

/* ---------- 実寸のUV：1=1m。大きさの違う物でも、れんがや傷の寸法がそろう ---------- */
// 平らな面でできた形（箱・壁・押し出し）。面の向きごとに投影する。位置は先に焼き込んでおくと、隣の物と模様がつながる
export function metricUV(g) { g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, U = new Float32Array(p.count * 2), a = new THREE.Vector3(), b = a.clone(), c = a.clone();
  for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); c.fromBufferAttribute(p, i + 2).sub(a); b.cross(c).normalize(); const x = Math.abs(b.x), y = Math.abs(b.y), z = Math.abs(b.z), slope = Math.max(.4, Math.hypot(b.x, b.z));
    for (let j = i; j < i + 3; j++) { U[j * 2] = y <= .9 && x > z ? p.getZ(j) : p.getX(j); U[j * 2 + 1] = y > .9 ? p.getZ(j) : p.getY(j) / slope; } }
  g.setAttribute('uv', new THREE.BufferAttribute(U, 2)); return g; }
// 曲面（球・円柱・回転体・管）。もとのUV（0..1）を 横の周長×縦の長さ(m) に伸ばす
export function wrapUV(g, around, along) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * around, u.getY(i) * along); u.needsUpdate = true; return g; }

/* ---------- 映り込み：金属は「周りに映る物」がないと金属に見えない。置く場所から周囲を撮って映す ---------- */
export function captureEnvironment(renderer, scene, position, { hide = [], size = 256, far = 5000 } = {}) {
  const rt = new THREE.WebGLCubeRenderTarget(size, { type: THREE.HalfFloatType }), cam = new THREE.CubeCamera(.05, far, rt), seen = hide.map(o => o.visible), tm = renderer.toneMapping;
  cam.position.copy(position); hide.forEach(o => o.visible = false); renderer.toneMapping = THREE.NoToneMapping; cam.update(renderer, scene); renderer.toneMapping = tm; hide.forEach((o, i) => o.visible = seen[i]);
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromCubemap(rt.texture); pm.dispose(); rt.dispose(); return env.texture; }
export const applyEnvironment = (root, env, intensity = 1) => root.traverse(o => { if (o.material?.isMeshStandardMaterial) { o.material.envMap = env; o.material.envMapIntensity = intensity; } });
