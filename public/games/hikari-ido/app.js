// 光の井戸 — the painting "光の井戸" as a place to walk in.
// World data is z-up metres (x, y, height); V() turns it into three.js axes.
import * as THREE from 'three';

const $ = id => document.getElementById(id), D = Math.PI / 180, TAU = Math.PI * 2;
const V = (x, y, z) => new THREE.Vector3(x, z, -y);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------------------------------------------------------------- size of the place
const R = 9, W0 = 10.1, W1 = 12.6, SI = 6.7, LV = 5.2, ZB = -3, BAY = 22.5, FOG = 0.0072;
const floorOf = l => ZB + l * LV + 0.17, landing = l => -135 + 112.5 * (l - 1);
const SUN = new THREE.Vector3(0.135, -1, -0.150).normalize();

// ---------------------------------------------------------------- loading
const b64 = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
const loader = new THREE.TextureLoader();
const tex = (url, f) => new Promise((ok, no) => loader.load(url, t => { t.colorSpace = THREE.NoColorSpace; t.flipY = false; f && f(t); ok(t); }, undefined, no));
let done = 0; const step = p => p.then(v => { done++; if (!window.__ready) $('go').textContent = `準備しています ${Math.round(done / 7 * 100)}%`; return v; });

const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
renderer.autoClear = false; renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.toneMapping = THREE.NoToneMapping;
document.body.prepend(renderer.domElement);
const canvas = renderer.domElement; canvas.setAttribute('aria-label', '光の井戸の3D空間');

const soft = t => { t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; }; // narrow strips: smaller copies would run together
const lin = t => { t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 4; };
const [data, light, light0, light1, lamp0, lamp1, detail] = await Promise.all([
  step(fetch('well-data.json').then(r => r.json())), step(fetch('light.json').then(r => r.json())),
  step(tex('light0.webp', lin)), step(tex('light1.webp', soft)), step(tex('lamp0.webp', lin)), step(tex('lamp1.webp', soft)),
  step(tex('detail.png', t => { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.anisotropy = 8; }))
]).catch(e => { $('go').textContent = '読み込めませんでした'; throw e; });

// mean light by height
const AN = light.amb.length, ambData = new Float32Array(AN * 4);
light.amb.forEach((c, i) => { const s = light.amb[Math.max(i, 2)]; ambData.set([s[0], s[1], s[2], 1], i * 4); });
const ambTex = new THREE.DataTexture(ambData, AN, 1, THREE.RGBAFormat, THREE.FloatType); ambTex.needsUpdate = true;
ambTex.minFilter = ambTex.magFilter = THREE.NearestFilter;

// ---------------------------------------------------------------- the sun, once, from above
const SM = 1536, SFAR = 90, SH = 6.3;
const sunRT = new THREE.WebGLRenderTarget(SM, SM, { depthTexture: new THREE.DepthTexture(SM, SM, THREE.FloatType) });
const sunCam = new THREE.OrthographicCamera(-SH, SH, SH, -SH, 0, SFAR);
sunCam.position.set(0, 49, 0).addScaledVector(SUN, -18); sunCam.up.set(0, 0, -1); sunCam.lookAt(new THREE.Vector3(0, 49, 0)); sunCam.updateMatrixWorld();
const sunVP = new THREE.Matrix4().multiplyMatrices(sunCam.projectionMatrix, sunCam.matrixWorldInverse.copy(sunCam.matrixWorld).invert());

const U = { // shared by every material
  uSunMap: { value: sunRT.depthTexture }, uSunVP: { value: sunVP }, uSun: { value: SUN }, uAmb: { value: ambTex }, uTime: { value: 0 },
  uFeet: { value: new THREE.Vector3(0, -99, 0) }, uUmb: { value: new THREE.Vector3(0, -99, 0) },
  uLit: { value: new Float32Array(10) }, uClip: { value: 0 }, uDetail: { value: detail }
};
const COMMON = /* glsl */`
precision highp float; precision highp sampler2D;
uniform sampler2D uSunMap, uAmb; uniform mat4 uSunVP; uniform vec3 uSun, uFeet, uUmb; uniform float uTime, uClip, uLit[10];
const vec3 SUNC = vec3(1., .86, .66) * 19.74;
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(.06711056, .00583715)))); }
vec3 ambient(float h){ float x = clamp((h + 3.) / 52. * ${AN}. - .5, 0., ${AN - 1}.); int i = int(x); return mix(texelFetch(uAmb, ivec2(i, 0), 0).rgb, texelFetch(uAmb, ivec2(min(i + 1, ${AN - 1}), 0), 0).rgb, fract(x)); }
float sunHard(vec3 p){ vec4 q = uSunVP * vec4(p, 1.); vec3 s = q.xyz * .5 + .5; if (any(lessThan(s.xy, vec2(0.))) || any(greaterThan(s.xy, vec2(1.)))) return 0.; return texture2D(uSunMap, s.xy).r > s.z - .0008 ? 1. : 0.; }
float figure(vec3 p){ float t = dot(uUmb - p, -uSun); if (t < .0) return 1.; vec3 h = p - uSun * t - uUmb; return mix(1., smoothstep(-.05, .06, length(h * vec3(1., .9, 1.)) - .19), step(t, 2.2)); }
float sunSoft(vec3 p, vec2 px){ // width of the edge grows with the distance to what casts it
  vec4 q = uSunVP * vec4(p, 1.); vec3 s = q.xyz * .5 + .5; if (any(lessThan(s.xy, vec2(-.02))) || any(greaterThan(s.xy, vec2(1.02)))) return 0.;
  float a = ign(px) * 6.2832, bl = 0., bn = 0.; const float K = 1. / ${(2 * SH).toFixed(1)};
  for (int i = 0; i < 6; i++){ float r = sqrt((float(i) + .5) / 6.) * .30 * K, t = a + float(i) * 2.4; float d = texture2D(uSunMap, s.xy + r * vec2(cos(t), sin(t))).r; if (d < s.z - .0008){ bl += d; bn += 1.; } }
  if (bn < .5) return 1.; float w = clamp((s.z - bl / bn) * ${SFAR}. * .0062, .012, .30) * K, o = 0.;
  for (int i = 0; i < 12; i++){ float r = sqrt((float(i) + .5) / 12.) * w, t = a + float(i) * 2.4; vec2 u = s.xy + r * vec2(cos(t), sin(t)); o += (texture2D(uSunMap, u).r > s.z - .0008 - r * .02) ? 1. : 0.; }
  return o / 12.; }
`;

// ---------------------------------------------------------------- walls, floors, stair
const wallMat = i => new THREE.ShaderMaterial({
  uniforms: { ...U, uLight: { value: [light0, light1][i] }, uLamp: { value: [lamp0, lamp1][i] }, uM: { value: new THREE.Vector2(light['M' + i], light['L' + i]) } },
  vertexShader: `attribute vec4 nk; attribute vec2 suv; varying vec3 vP, vN; centroid varying vec2 vU; varying vec2 vS; varying float vK;
  void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; vN = nk.xyz / 120.; vK = nk.w; vU = uv; vS = suv / 400.; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: COMMON + `uniform sampler2D uLight, uLamp, uDetail; uniform vec2 uM; varying vec3 vP, vN; centroid varying vec2 vU; varying vec2 vS; varying float vK;
  void main(){ if (uClip > .5 && vP.y < 0.) discard; vec3 n = normalize(vN);
    vec3 E = texture2D(uLight, vU).rgb; E *= E * E * uM.x;
    vec3 a = texture2D(uDetail, vS * .085).rgb, b = texture2D(uDetail, vS * .43 + .37).rgb, c = texture2D(uDetail, vS * 1.7).rgb;
    float m = .5 + (a.r - .5) * .62 + (b.r - .5) * .22 + (c.g - .5) * .14;
    vec3 conc = m < .5 ? mix(vec3(.27, .255, .235), vec3(.45, .42, .385), smoothstep(.24, .5, m)) : mix(vec3(.45, .42, .385), vec3(.58, .55, .50), smoothstep(.5, .78, m));
    vec3 al = vK < .5 ? conc : vK < 1.5 ? vec3(.62, .58, .52) * (.80 + .40 * m) : vec3(.30, .26, .22) * (.72 + .56 * m);
    float e = texture2D(uDetail, vS * 1.7 + vec2(0., .010)).g - c.g, e2 = texture2D(uDetail, vS * .43 + .37 + vec2(0., .008)).r - b.r; al *= 1. - clamp(e * .55 + e2 * 1.1, -.16, .16); // relief, lit from above
    al *= vec3(1.06, 1., .93); al = mix(al, al * vec3(.50, .56, .52), smoothstep(1.1, .05, vP.y + a.r * .5 - .2) * .8); // damp by the water
    float lv = clamp(floor((vP.y + 3.) / 5.2 + (n.y < -.5 ? -.04 : n.y > .5 ? .001 : 0.)), 0., 9.), L = texture2D(uLamp, vU).r;
    vec3 warm = vec3(1.85, .87, .27) * L * L * L * uM.y * uLit[int(lv)];
    float ndl = max(dot(n, -uSun), 0.), s = ndl > 0. ? sunSoft(vP + n * .012, gl_FragCoord.xy) * figure(vP) : 0.;
    vec3 f = vP - uFeet; float ao = 1. - .62 * exp(-dot(f.xz, f.xz) / .075) * smoothstep(.45, .0, abs(f.y));
    gl_FragColor = vec4(al * ((E + warm) * ao + SUNC * ndl * s), 1.); }`,
  side: THREE.DoubleSide
});
const scene = new THREE.Scene(), solid = new THREE.Group(); scene.add(solid);
data.mesh.forEach((m, i) => {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(b64(m.pos, Int16Array), 3)); g.setAttribute('nk', new THREE.BufferAttribute(b64(m.nor, Int8Array), 4));
  g.setAttribute('uv', new THREE.BufferAttribute(b64(m.uv, Uint16Array), 2, true)); g.setAttribute('suv', new THREE.BufferAttribute(b64(m.suv, Int16Array), 2)); g.setIndex(new THREE.BufferAttribute(b64(m.idx, Uint32Array), 1));
  const o = new THREE.Mesh(g, wallMat(i)); o.scale.setScalar(1 / 600); o.frustumCulled = false; solid.add(o);
});
{ // draw the sun's view and keep it
  const dm = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, colorWrite: false }); scene.overrideMaterial = dm;
  renderer.setRenderTarget(sunRT); renderer.clear(); renderer.render(scene, sunCam); scene.overrideMaterial = null; renderer.setRenderTarget(null);
}

// ---------------------------------------------------------------- simple lit things: rail, figure
const plain = (col, o = {}) => new THREE.ShaderMaterial({
  uniforms: { ...U, uC: { value: new THREE.Color(...col) }, uGlow: { value: o.glow || 0 }, uLantern: { value: lantern }, uLan: lanPow, ...(o.uni || {}) }, side: o.side ?? THREE.FrontSide,
  vertexShader: `${o.nk ? 'attribute vec4 nk;' : ''} varying vec3 vP, vN; ${o.pars || ''}
  void main(){ vec3 p = position ${o.nk ? '/ 8000.' : ''}, n = ${o.nk ? 'nk.xyz / 120.' : 'normal'}; ${o.vert || ''}
    #ifdef USE_INSTANCING
    mat4 M = modelMatrix * instanceMatrix;
    #else
    mat4 M = modelMatrix;
    #endif
    vec4 w = M * vec4(p, 1.); vP = w.xyz; vN = mat3(M) * n; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: COMMON + `uniform vec3 uC, uLantern; uniform float uGlow, uLan; varying vec3 vP, vN;
  void main(){ if (uClip > .5 && vP.y < 0.) discard; vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.), v = normalize(cameraPosition - vP); vec3 A = ambient(vP.y) * 1.7 * (.62 + .5 * n.y);
    float s = sunHard(vP - uSun * .08), d = dot(n, -uSun); vec3 q = uLantern - vP; float l2 = dot(q, q); vec3 warm = vec3(1.85, .87, .27) * uLan * max(dot(n, normalize(q)) * .7 + .3, 0.) / (1. + l2);
    vec3 c = uC * (A + warm + SUNC * s * max(d, 0.) * ${(o.sun ?? 1).toFixed(2)});
    c += (A + SUNC * s * .06 * ${(o.sun ?? 1).toFixed(2)}) * pow(1. - max(dot(n, v), 0.), 3.) * ${o.rim ?? 0.10};
    gl_FragColor = vec4(c + uC * uGlow, 1.); }`
});
const lantern = new THREE.Vector3(0, -99, 0), lanPow = { value: 0 };

// height along the path, by unwound angle
const T0 = data.seg[0][1], T9 = data.seg.at(-1)[2];
const pathH = t => { for (const [k, a, b, z0, z1] of data.seg) if (t <= b) return k === 'flat' ? z0 : z0 + (z1 - z0) * Math.max(0, (t - a) / (b - a)); return data.seg.at(-1)[4]; };
const stepH = t => { let lo = 0, hi = data.steps.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (t <= data.steps[m][1]) hi = m; else lo = m + 1; } return data.steps[lo][2]; };
const railH = t => { let s = 0; for (let i = -4; i <= 4; i++) s += pathH(clamp(t + i, T0, T9)); return s / 9; };
{
  const rm = plain([0.05, 0.045, 0.04], { rim: 0.5 }), r = SI + 0.07, at = (t, h) => V(r * Math.cos(t * D), r * Math.sin(t * D), railH(t) + h);
  for (const [h, w] of [[1.02, 0.026], [0.57, 0.012], [0.12, 0.010]]) {
    const pts = []; for (let t = T0 + 0.6; t <= T9 - 0.4; t += 2.2) pts.push(at(t, h));
    if (h > 1) { const a = T9 * D; for (const q of [SI + 0.6, SI + 1.6, R - 0.1]) pts.push(V(q * Math.cos(a - .006), q * Math.sin(a - .006), pathH(T9) + h)); }
    const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), pts.length * 2, w, 7), rm); m.frustumCulled = false; scene.add(m);
  }
  const ts = []; for (let t = T0 + 0.6; t < T9; t += 6.13) ts.push(t);
  const p = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.013, 0.013, 1.02, 6).translate(0, 0.51, 0), rm, ts.length), M = new THREE.Matrix4(); ts.forEach((t, i) => { const v = at(t, 0); p.setMatrixAt(i, M.makeTranslation(v.x, v.y, v.z)); }); p.frustumCulled = false; scene.add(p);
}
// the lamps of the painting, and one on every landing that lights as you pass
const doorLamp = []; {
  const g = new THREE.SphereGeometry(0.12, 16, 12), warm = new THREE.ShaderMaterial({ uniforms: { ...U }, vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'void main(){ gl_FragColor = vec4(vec3(1., .40, .11) * 3.2, 1.); }' });
  for (const [, x, y, z] of data.lamps) { const m = new THREE.Mesh(g, warm); m.position.set(x, y, z); scene.add(m); }
  for (let l = 1; l <= 8; l++) {
    const a = (data.doors[l - 1] + 0.5) * BAY * D, p = V((R + 2.4) * Math.cos(a), (R + 2.4) * Math.sin(a), floorOf(l) + 2.45);
    const mat = new THREE.ShaderMaterial({ uniforms: { k: { value: 0 } }, vertexShader: warm.vertexShader, fragmentShader: 'uniform float k; void main(){ gl_FragColor = vec4(mix(vec3(.16, .13, .10), vec3(1., .40, .11) * 4.2, k), 1.); }' });
    const m = new THREE.Mesh(g, mat); m.position.copy(p); scene.add(m); doorLamp.push({ l, p, mat, k: 0, on: false });
  }
}
// daylight above the opening
{ const m = new THREE.Mesh(new THREE.CircleGeometry(16, 48).rotateX(Math.PI / 2), new THREE.ShaderMaterial({ side: THREE.DoubleSide, vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: 'void main(){ gl_FragColor = vec4(2.9, 3.6, 4.6, 1.); }' })); m.position.y = 51; scene.add(m); }

// ---------------------------------------------------------------- water
const reflRT = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType, samples: 0 }), reflCam = new THREE.PerspectiveCamera(), reflM = { value: new THREE.Matrix4() };
const water = new THREE.Mesh(new THREE.CircleGeometry(W1, 64).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
  uniforms: { ...U, uRefl: { value: reflRT.texture }, uRM: reflM },
  vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix * vec4(position, 1.); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
  fragmentShader: COMMON + `uniform sampler2D uRefl, uDetail; uniform mat4 uRM; varying vec3 vP;
  vec2 g(vec2 p){ vec2 o = vec2(0.); for (int i = 0; i < 5; i++){ float f = float(i), a = f * 2.1 + .4, k = 1.3 + f * 1.45; vec2 d = vec2(cos(a), sin(a)); o += d * cos(dot(d, p) * k + uTime * (.5 + .23 * f) + f) * .5 / (1. + f * .5); } return o; }
  void main(){ vec2 r = g(vP.xz) * .030; vec3 f = vP - uFeet; vec3 n = normalize(vec3(-r.x, 1., -r.y)), v = normalize(cameraPosition - vP);
    float c = max(dot(n, v), 0.), F = .02 + .98 * pow(1. - c, 5.); vec4 q = uRM * vec4(vP.x + r.x * 5., 0., vP.z + r.y * 5., 1.); vec3 R = texture2D(uRefl, q.xy / q.w * .5 + .5).rgb;
    float s = sunSoft(vec3(vP.x, .01, vP.z), gl_FragCoord.xy); vec3 body = vec3(.0022, .0115, .0133) * (SUNC * s + ambient(1.5) * 2.);
    gl_FragColor = vec4(mix(body, R, clamp(F * 1.25, 0., 1.)), 1.); }`
})); scene.add(water);

// ---------------------------------------------------------------- dust in the shaft
{
  const n = 900, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const h = Math.random() * 46 + 1, a = Math.random() * TAU, r = 5.4 * Math.sqrt(Math.random()), k = 49 - h; p.set([Math.cos(a) * r + k * 0.135, h, Math.sin(a) * r - k * 0.150], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { ...U, uPx: { value: 1 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: COMMON + 'varying float vA; uniform float uPx; void main(){ vec3 p = position + vec3(sin(uTime * .11 + position.y * 3.), sin(uTime * .07 + position.x * 5.) * .8, cos(uTime * .09 + position.z * 4.)) * .45; vec4 v = viewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * v; float d = -v.z; vA = sunHard(p) * smoothstep(.4, 1.6, d) * smoothstep(16., 5., d) * uPx; gl_PointSize = clamp(uPx * 7. / d, 1., 5.); }',
    fragmentShader: 'varying float vA; void main(){ float r = length(gl_PointCoord - .5) * 2.; gl_FragColor = vec4(vec3(1., .88, .70) * vA * smoothstep(1., .1, r) * .55, 1.); }' })); m.frustumCulled = false; m.name = 'dust'; scene.add(m);
}

// ---------------------------------------------------------------- the figure
const J = Object.fromEntries(Object.entries(data.joints).map(([k, v]) => [k, new THREE.Vector3(...v)]));
const legU = { uLeg: { value: Array.from({ length: 6 }, () => new THREE.Vector3()) }, uSway: { value: 0 } }; // hip, knee, ankle of each leg, as the coat sees them
const part = (k, mat, pivot) => { const d = data.fig[k], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(b64(d.pos, Int16Array), 3)); g.setAttribute('nk', new THREE.BufferAttribute(b64(d.nor, Int8Array), 4)); g.setIndex(new THREE.BufferAttribute(b64(d.idx, Uint16Array), 1)); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; if (pivot) { const o = new THREE.Group(); o.position.copy(pivot); m.position.copy(pivot).negate(); o.add(m); return o; } return m; };
const COAT = [0.040, 0.047, 0.066], man = new THREE.Group(), torso = new THREE.Group(); man.add(torso);
const coatM = plain(COAT, { nk: 1, sun: 0.20, rim: 0.22 }), skinM = plain([0.070, 0.060, 0.058], { nk: 1, sun: 0.20, rim: 0.2 }) /* a figure of shade, as in the painting */, hairM = plain([0.020, 0.015, 0.012], { nk: 1, sun: 0.20, rim: 0.3 }), bootM = plain([0.030, 0.026, 0.024], { nk: 1, sun: 0.20, rim: 0.3 }), legM = plain([0.028, 0.030, 0.038], { sun: 0.20, rim: 0.2 });
const hemM = plain(COAT, { nk: 1, sun: 0.20, rim: 0.22, side: THREE.DoubleSide, uni: legU, pars: `uniform vec3 uLeg[6]; uniform float uSway;
  // how far forward, back and out the legs reach at this height; cloth falls straight below them and slopes up to the waist above
  void over(vec3 c, float r, vec3 p, float s, inout float F, inout float B, inout float S){
    float up = max(p.y - c.y, 0.), o = length(vec2(p.x - c.x, up)), e = o < r ? sqrt(r * r - o * o) : (r - o) * 1.7; F = max(F, c.z + e); B = min(B, c.z - e);
    o = length(vec2(p.z - c.z, up)); e = o < r ? sqrt(r * r - o * o) : (r - o) * 1.7; S = max(S, c.x * s + e); }`,
  vert: `float h = smoothstep(.98, .52, p.y); p.z += uSway * h * h;
    if (p.y < 1.) {
      vec3 q = p; float w = smoothstep(1., .90, p.y), F = -9., B = 9., S = -9., Z = -9., sx = p.x < 0. ? -1. : 1.;
      for (int l = 0; l < 2; l++) for (int i = 0; i < 9; i++) { float t = float(i) / 8.; vec3 H = uLeg[l * 3], K = uLeg[l * 3 + 1], A = uLeg[l * 3 + 2];
        over(mix(H, K, t), mix(.078, .056, t) + GAP, q, sx, F, B, S); over(mix(K, A, t), mix(.058, .068, t) + GAP, q, sx, F, B, S); }
      float side = smoothstep(.11, .18, abs(q.x));
      p.z += w * (smoothstep(-.05, .04, q.z) * max(F + .18 * (q.z - .19) - q.z, 0.) - smoothstep(.05, -.04, q.z) * max(q.z - B - .18 * (q.z + .16), 0.)); // layers of cloth keep their order
      p.x += w * sx * side * clamp(S - abs(q.x), 0., .12); }`.replaceAll('GAP', '.032') });
const RED = [0.46, 0.012, 0.016], redM = plain(RED, { nk: 1, sun: 0.40, rim: 0.10, side: THREE.DoubleSide });
torso.add(part('coat', hemM), part('skin', skinM), part('hair', hairM), part('scarf', redM));
const arm = s => { const p = J['upperarm01.' + s], g = part('arm' + s, coatM, p); for (const [k, m] of [['hand' + s, skinM]]) { const h = part(k, m); h.position.copy(p).negate(); g.add(h); } torso.add(g); return g; };
const armL = arm('L'), armR = arm('R'); // empty hands: the scarf is the one red thing
const limb = (r0, r1) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, 1, 14, 1).translate(0, 0.5, 0), legM); m.add(new THREE.Mesh(new THREE.SphereGeometry(r0, 12, 8), legM)); m.frustumCulled = false; man.add(m); return m; };
const LEG = ['L', 'R'].map((s, i) => { const foot = new THREE.Group(); foot.add(part('foot' + s, bootM)); man.add(foot); return { s, hip: J['upperleg01.' + s], a: J['upperleg01.' + s].distanceTo(J['lowerleg01.' + s]), b: J['lowerleg01.' + s].distanceTo(J['foot.' + s]), thigh: limb(0.078, 0.056), shin: limb(0.056, 0.050), shaft: limb(0.060, 0.066), foot, pos: new THREE.Vector3(), from: new THREE.Vector3(), to: new THREE.Vector3(), yaw: 0, fyaw: 0, tyaw: 0, roll: 0, on: false, idle: -1, fix: -1, ph: i * 0.5, cloth: legU.uLeg.value.slice(i * 3, i * 3 + 3) }; });
scene.add(man);
const segment = (m, a, b, len) => { m.position.copy(a); const d = b.clone().sub(a), l = d.length(); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.divideScalar(l)); m.scale.set(1, len ?? l, 1); m.children[0].scale.set(1, 1 / (len ?? l), 1); };

// ---------------------------------------------------------------- where one can stand
const me = { t: T0 + 13, r: 7.7, l: 0, gal: false, x: 0, y: 0, h: 0, yaw: 0, sp: 0, dist: 0 };
const angDiff = (a, b) => ((a - b + 540) % 360 + 360) % 360 - 180;
const doorC = l => landing(l) + BAY / 2, HALF = BAY * 0.3 - 1.9; // half width of a doorway, less the shoulders
function ground(t, r, gal, l) { return gal ? floorOf(l) : pathH(t); }
function place(t, r, gal, l) { me.t = t; me.r = r; me.gal = gal; me.l = l; me.x = r * Math.cos(t * D); me.y = r * Math.sin(t * D); }
function move(dx, dy) {
  const x = me.x + dx, y = me.y + dy, r0 = me.r, out = (dx * me.x + dy * me.y) / (r0 * (Math.hypot(dx, dy) || 1)); let r = Math.hypot(x, y), t = me.t + angDiff(Math.atan2(y, x) / D, me.t), { gal, l } = me;
  const near = gal ? l : [1, 2, 3, 4, 5, 6, 7, 8].find(q => t > landing(q) - 1 && t < landing(q) + BAY + 1), c = near ? doorC(near) : 0;
  const inDoor = r0 > 8.63 && r0 < W0 + 0.31;                        // already between the two sides
  if (inDoor && near) t = me.t + 0 * t + clamp(angDiff(t, me.t), -9, 9), t = gal ? t : clamp(t, c - HALF, c + HALF);
  if (near && Math.abs(out) > 0.42 && (gal ? out < 0 : out > 0)) { const o = angDiff(t, c); if (Math.abs(o) > HALF - 0.6 && Math.abs(o) < HALF + 4.5) t -= Math.sign(o) * 0.14; } // slip into a doorway that was nearly met
  if (!gal) {
    t = clamp(t, T0 + 3.2, T9 - 3.2); const open = near && Math.abs(t - c) < HALF + 0.01 && (inDoor || out > 0.42);
    r = clamp(r, SI + 0.34, open ? 99 : 8.62);
    if (open && r > W0 + 0.30) { gal = true; l = near; }
  } else {
    const off = angDiff(t, doorC(l)), open = Math.abs(off) < HALF + 0.01 && (inDoor || out < -0.42); r = clamp(r, open ? 0 : W0 + 0.32, W1 - 0.36);
    if (inDoor && r < W0 + 0.31) t += clamp(off, -HALF, HALF) - off;
    if (open && r < W0 + 0.29) { gal = false; t = doorC(l) + clamp(off, -HALF, HALF); }
  }
  place(t, r, gal, l);
}
// free air for the camera
function free(x, y, z) {
  const r = Math.hypot(x, y), a = Math.atan2(y, x) / D; if (z < 0.35 || z > 48) return false;
  if (r < R - 0.22) { if (r > SI - 0.2) for (let t = T0 + (((a - T0) % 360) + 360) % 360; t <= T9 + 2; t += 360) { const h = pathH(t); if (z > h - 0.75 && z < h + 0.34) return false; } if (r > R - 0.5) { const f = (z - ZB) % LV; if (f < 0.45 || f > LV - 0.4) return false; } return true; }
  const l = Math.floor((z - ZB) / LV), f = z - ZB - l * LV;
  if (r < W0 + 0.2) { const k = Math.floor((((a % 360) + 360) % 360) / BAY), q = Math.abs(angDiff(a, (k + 0.5) * BAY)) * D * R, door = l >= 1 && l <= 8 && data.doors[l - 1] === k; if (q > 0.86) return false; const top = LV * 0.52 + Math.sqrt(Math.max(0, 1.06 * 1.06 - q * q)) - 0.25; return f > (door ? 0.45 : 0.80) && f < top; }
  return r < W1 - 0.2 && f > 0.45 && f < LV - 0.45;
}

// ---------------------------------------------------------------- cameras
const cam = new THREE.PerspectiveCamera(66, 1, 0.12, 140); const look = { yaw: 0, pitch: -0.10, dist: 3.5, cur: 3.5, x: 0, y: 0, h: 0, idle: 9 };
let view = 'pic', W = 1, H = 1; // 'pic' is the painting's own viewpoint
const eye = new THREE.Vector3(), aim = new THREE.Vector3();
function cameraPic() { cam.position.copy(V(-5.6, -5.9, 13.2)); cam.lookAt(V(1.9, 2.2, 11.6)); const a = W / H, full = 110.8; cam.fov = a >= 0.8 ? full - 14 * smooth(0.8, 1.8, a) : mix(full, 114, smooth(0.8, 0.46, a)); cam.updateProjectionMatrix(); }
function cameraFollow(dt, snap) {
  const k = snap ? 1 : 1 - Math.exp(-dt * 9), kh = snap ? 1 : 1 - Math.exp(-dt * 5); look.x = mix(look.x, me.x, k); look.y = mix(look.y, me.y, k); look.h = mix(look.h, me.h, kh);
  const cp = Math.cos(look.pitch), dx = Math.cos(look.yaw) * cp, dy = Math.sin(look.yaw) * cp, dz = Math.sin(look.pitch), side = me.gal ? 0 : 0.35;
  const c = Math.cos(me.t * D), s = Math.sin(me.t * D), tx = look.x - c * side, ty = look.y - s * side, tz = look.h + 1.50; let d = 0.5;
  for (let i = 1; i <= 24; i++) { const q = 0.5 + (look.dist - 0.5) * i / 24; if (!free(tx - dx * q, ty - dy * q, tz - dz * q)) break; d = q; }
  look.cur = d < look.cur ? mix(look.cur, d, snap ? 1 : 1 - Math.exp(-dt * 16)) : mix(look.cur, d, snap ? 1 : 1 - Math.exp(-dt * 2.2)); if (look.cur > d + 0.25) look.cur = d + 0.25;
  eye.copy(V(tx - dx * look.cur, ty - dy * look.cur, tz - dz * look.cur)); aim.copy(V(tx + dx * 4, ty + dy * 4, tz + dz * 4)); cam.position.copy(eye); cam.lookAt(aim); cam.fov = W < H ? 74 : 60; cam.updateProjectionMatrix();
}

// ---------------------------------------------------------------- walking
// Feet are planted on the ground (on a stair: on one tread each) and the body travels over them.
// phase runs once per two steps; a foot is down for the first STAND of its own cycle, heel first, and leaves by the toe.
let phase = 0, sway = 0, swayV = 0, pace = 0;
const STAND = 0.61, ANK = 0.072, BALL = 0.125, HEEL = 0.045, tmp = new THREE.Vector3(), tmpM = new THREE.Matrix4();
const stepAt = t => { let lo = 0, hi = data.steps.length - 1; while (lo < hi) { const m = (lo + hi) >> 1; if (t <= data.steps[m][1]) hi = m; else lo = m + 1; } return lo; };
const onClimb = t => data.seg.find(q => q[0] === 'climb' && t > q[1] && t < q[2]);
// where a foot may stand near path angle t, for someone heading up (+1), down (-1) or across (0)
function tread(t, r, dir) {
  t = clamp(t, T0 + 1, T9 - 1); const k = 1 / (r * D), i = stepAt(t), [a, b, h] = data.steps[i], flat = b - a > 5;
  if (!flat) return [dir > 0 ? a + 0.07 * k : dir < 0 ? b - 0.07 * k : clamp(t, a + 0.06 * k, b - 0.06 * k), h];
  if (b < T9 - 1) t = Math.min(t, b - (dir > 0 ? 0.235 : dir < 0 ? 0.07 : 0.12) * k); return [t, h];
}
function footTarget(leg, ahead, out) { // foot position after the body has moved on by `ahead`, following the bend
  const side = leg.s === 'L' ? 1 : -1, rel = me.yaw - me.t * D, cr = Math.cos(rel), ct = Math.sin(rel); // heading: outward, along
  let r = me.r + cr * ahead, t = me.t + ct * ahead / (Math.max(r, 5) * D); r -= side * 0.082 * ct; t += side * 0.082 * cr / (r * D);
  // room for toe and heel before the rail or the wall; only a doorway leads from one side to the other
  const lo = 0.05 + Math.max(0, -cr) * 0.17 + Math.max(0, cr) * 0.06, hi = 0.05 + Math.max(0, cr) * 0.17 + Math.max(0, -cr) * 0.06;
  const l = me.gal ? me.l : [1, 2, 3, 4, 5, 6, 7, 8].find(q => me.t > landing(q) - 1 && me.t < landing(q) + BAY + 1), door = l >= 1 && l <= 8 && Math.abs(angDiff(me.t, doorC(l))) < HALF + 0.02;
  r = clamp(r, me.gal && !door ? W0 + lo : SI + 0.09 + lo, me.gal || door ? W1 - hi : R - 0.05 - hi);
  if (door && r > R - 0.15 && r < W0 + 0.15) { const o = angDiff(t, doorC(l)), w = BAY * 0.3 - 0.9; t += clamp(o, -w, w) - o; }
  let h; if (me.gal || r > R - 0.15) h = floorOf(l); else [t, h] = tread(t, r, Math.abs(ct) > 0.55 ? Math.sign(ct) : 0);
  return out.copy(V(r * Math.cos(t * D), r * Math.sin(t * D), h));
}
function animate(dt, speed) {
  const climb = !me.gal && onClimb(me.t), up = climb ? Math.sign(Math.sin(me.yaw - me.t * D)) * (Math.abs(Math.sin(me.yaw - me.t * D)) > 0.55 ? 1 : 0) : 0, moving = speed > 0.10; pace = mix(pace, moving ? speed : 0, 1 - Math.exp(-dt * 8));
  const treadLen = climb ? (90 / 44) * D * me.r : 0, L = climb && up ? treadLen * (speed > 1.12 ? 2 : 1) : clamp(0.41 + pace * 0.17, 0.42, 0.78); // length of one step
  if (moving) phase = (phase + speed * dt / (2 * L)) % 1; const brisk = clamp(pace / 1.3, 0, 1);
  const busyFoot = LEG.some(g => g.idle >= 0);
  for (const g of LEG) {
    const p = (phase + g.ph) % 1, f = [Math.cos(g.yaw), Math.sin(g.yaw)]; let roll = 0;
    if (moving && p >= STAND) { // in the air
      const q = (p - STAND) / (1 - STAND); if (!g.on) { g.on = true; g.idle = g.fix = -1; g.from.copy(g.pos); g.fyaw = g.yaw; g.froll = g.roll; }
      if (q < 0.55 || !g.set) { footTarget(g, (1 - q) * (1 - STAND) * 2 * L + STAND * L * (up > 0 ? 0.86 : 0.94) + (up > 0 ? 0.09 : 0), g.to); g.tyaw = me.yaw + (up ? 0.6 * Math.asin(clamp(L / me.r, 0, 0.3)) : 0); g.set = q >= 0.55; }
      else { footTarget(g, (1 - q) * (1 - STAND) * 2 * L + STAND * L * (up > 0 ? 0.86 : 0.94) + (up > 0 ? 0.09 : 0), tmp); if (tmp.distanceTo(g.to) > 0.12) { g.to.lerp(tmp, 1 - Math.exp(-dt * 16)); g.tyaw = me.yaw; } } // the way changed in mid-step
      const e = smooth(up > 0 ? 0.10 : 0, 1, q), rise = g.to.y - g.from.y; g.pos.lerpVectors(g.from, g.to, e);
      g.pos.y = rise > 0.02 ? mix(g.from.y, g.to.y, smooth(0, 0.58, q)) + Math.sin(Math.PI * q) * 0.055 : rise < -0.02 ? mix(g.from.y, g.to.y, smooth(0.36, 1, q)) + Math.sin(Math.PI * q) * 0.035 : mix(g.from.y, g.to.y, e) + Math.sin(Math.PI * Math.pow(q, 0.8)) * (0.030 + 0.025 * brisk);
      g.yaw = mix(g.fyaw, g.tyaw, e); roll = mix(g.froll, up > 0 ? 0.02 : up < 0 ? 0.30 : -0.30 * brisk, smooth(0, 0.82, q));
    } else if (moving) { // on the ground
      if (g.on) { g.on = false; g.set = false; g.pos.copy(g.to); g.yaw = g.tyaw; step1(); }
      const dx = g.pos.x - me.x, dy = -g.pos.z - me.y, cy = Math.cos(me.yaw), sy = Math.sin(me.yaw), fo = dx * cy + dy * sy, la = (dy * cy - dx * sy) * (g.s === 'L' ? 1 : -1), tw = Math.atan2(Math.sin(me.yaw - g.yaw), Math.cos(me.yaw - g.yaw));
      if (g.fix < 0 && p < STAND - 0.08 && (la < -0.03 || la > 0.19 || Math.abs(fo) > STAND * L + (up ? 0.30 : 0.12) || Math.abs(tw) > 0.75)) { g.fix = 0; g.from.copy(g.pos); g.fyaw = g.yaw; }
      if (g.fix >= 0) { g.fix += dt / 0.17; const q = Math.min(1, g.fix), e = smooth(0, 1, q); footTarget(g, L * (STAND - 2 * p) + (up > 0 ? 0.09 : 0), g.to); g.pos.lerpVectors(g.from, g.to, e); g.pos.y = mix(g.from.y, g.to.y, g.to.y > g.from.y ? smooth(0, 0.6, q) : smooth(0.35, 1, q)) + Math.sin(Math.PI * q) * 0.03; g.yaw = g.fyaw + Math.atan2(Math.sin(me.yaw - g.fyaw), Math.cos(me.yaw - g.fyaw)) * e; if (q >= 1) g.fix = -1; }
      const q = p / STAND; roll = mix(up > 0 ? 0.02 : up < 0 ? 0.30 : -0.30 * brisk, 0, smooth(0, 0.20, q)) + smooth(0.56, 1, q) * (up > 0 ? 0.42 : up < 0 ? 0.50 : 0.30 + 0.38 * brisk);
    } else { // standing: bring each foot home with a small step of its own
      g.fix = -1;
      if (g.on) { g.on = false; g.set = false; g.idle = 0; g.from.copy(g.pos); g.froll = g.roll; g.fyaw = g.yaw; footTarget(g, 0, g.to); }
      footTarget(g, g.s === 'L' ? 0.04 : -0.03, tmp); const turn = Math.abs(Math.atan2(Math.sin(me.yaw - g.yaw), Math.cos(me.yaw - g.yaw)));
      if (g.idle < 0 && !busyFoot && !LEG.some(o => o.idle >= 0) && (tmp.distanceTo(g.pos) > 0.05 || turn > 0.35)) { g.idle = 0; g.from.copy(g.pos); g.to.copy(tmp); g.froll = g.roll; g.fyaw = g.yaw; }
      if (g.idle >= 0) { g.idle += dt / 0.34; const q = Math.min(1, g.idle), e = smooth(0, 1, q); g.pos.lerpVectors(g.from, g.to, e); g.pos.y = mix(g.from.y, g.to.y, g.to.y > g.from.y ? smooth(0, 0.6, q) : smooth(0.35, 1, q)) + Math.sin(Math.PI * q) * 0.045; roll = g.froll * (1 - e); g.yaw = g.fyaw + Math.atan2(Math.sin(me.yaw - g.fyaw), Math.cos(me.yaw - g.fyaw)) * e; if (q >= 1) { g.idle = -1; g.yaw = me.yaw; } } else roll = g.roll * Math.exp(-dt * 12);
    }
    g.roll = roll; void f;
    if (g.pos.distanceTo(tmp.copy(V(me.x, me.y, me.h))) > 1.25) { footTarget(g, 0, g.pos); g.to.copy(g.pos); g.from.copy(g.pos); g.idle = -1; }
    // ankle: the foot turns about the ball when the heel is up, about the heel when the toe is up
    const c = Math.cos(roll), s = Math.sin(roll), o = roll > 0 ? BALL : -HEEL, fwd = o - o * c + ANK * s, lift = o * s + ANK * c; g.ank ??= new THREE.Vector3(); g.ank.copy(g.pos).add(tmp.set(Math.cos(g.yaw) * fwd, lift, -Math.sin(g.yaw) * fwd));
    { const sd = g.s === 'L' ? 1 : -1, cy = Math.cos(me.yaw), sy = Math.sin(me.yaw), dx = g.ank.x - me.x, dy = -g.ank.z - me.y, fo = dx * cy + dy * sy, la = (dy * cy - dx * sy) * sd, F = clamp(fo, -0.60, 0.56), S = clamp(la, -0.03, 0.21) * sd; g.ank.x = me.x + F * cy - S * sy; g.ank.z = -(me.y + F * sy + S * cy); }
  }
  // hips: as high as the planted legs allow, never higher than standing
  const reach = LEG[0].a + LEG[0].b - 0.006, fx = Math.cos(me.yaw), fy = Math.sin(me.yaw), base = me.gal || !climb ? me.h : pathH(me.t) + 0.062; let y = base - (moving ? 0.016 : 0.006);
  for (const g of LEG) { const air = moving && g.on; const sd = g.s === 'L' ? 0.098 : -0.098, hx = me.x - fy * sd + fx * 0.018, hy = me.y + fx * sd + fy * 0.018, dx = g.ank.x - hx, dz = -g.ank.z - hy, d2 = dx * dx + dz * dz, top = g.ank.y + Math.sqrt(Math.max(0.05, reach * reach - Math.min(d2, reach * reach * 0.8))) - g.hip.y; if (!air) y = Math.min(y, top); }
  y = Math.max(y, base - 0.16); man.userData.y = Math.abs((man.userData.y ?? y) - y) > 0.6 ? y : mix(man.userData.y, y, 1 - Math.exp(-dt * 16));
  const w = Math.cos(phase * TAU), k = clamp(pace / 0.9, 0, 1); man.position.copy(V(me.x, me.y, 0)); man.position.y = man.userData.y + (moving ? 0 : Math.sin(U.uTime.value * 1.5) * 0.002); man.rotation.y = me.yaw + Math.PI / 2; man.updateMatrixWorld();
  for (const g of LEG) {
    const ank = man.worldToLocal(tmp.copy(g.ank)).clone(), hip = g.hip, d = ank.clone().sub(hip); let l = d.length(); const mx = g.a + g.b - 0.002; if (l > mx) { ank.copy(hip).addScaledVector(d, mx / l); d.copy(ank).sub(hip); l = mx; }
    const u = d.clone().divideScalar(l), c = (g.a * g.a + l * l - g.b * g.b) / (2 * l), h = Math.sqrt(Math.max(0, g.a * g.a - c * c)), f = new THREE.Vector3(0, 0, 1).addScaledVector(u, -u.z).normalize(), knee = hip.clone().addScaledVector(u, c).addScaledVector(f, h);
    segment(g.thigh, hip, knee); segment(g.shin, knee, ank); segment(g.shaft, ank, ank.clone().lerp(knee, 0.62)); g.foot.position.copy(ank); g.foot.rotation.set(g.roll, clamp(Math.atan2(Math.sin(g.yaw - me.yaw), Math.cos(g.yaw - me.yaw)), -0.7, 0.7), 0, 'YXZ'); g.cloth[0].copy(hip); g.cloth[1].copy(knee); g.cloth[2].copy(ank); g.kneeBend = Math.PI - Math.acos(clamp((g.a * g.a + g.b * g.b - l * l) / (2 * g.a * g.b), -1, 1));
  }
  const ease = 1 - Math.exp(-dt * 14), sw = moving ? w * k : 0; // arms go against the legs
  armL.rotation.x = mix(armL.rotation.x, sw * 0.32, ease); armR.rotation.x = mix(armR.rotation.x, -sw * 0.32, ease); torso.rotation.y = mix(torso.rotation.y, -sw * 0.045, ease); torso.rotation.x = mix(torso.rotation.x, moving ? (up > 0 ? 0.075 : up < 0 ? -0.01 : 0.022) : 0, 1 - Math.exp(-dt * 5));
  swayV += (-(sway - speed * -0.020) * 30 - swayV * 5) * dt; sway += swayV * dt; legU.uSway.value = sway;
  torso.updateMatrix(); const back = tmpM.copy(torso.matrix).invert(); for (const g of LEG) for (const c of g.cloth) c.applyMatrix4(back); // the coat leans with the body, the legs do not
  U.uFeet.value.set(me.x, Math.min(LEG[0].pos.y, LEG[1].pos.y), -me.y); U.uUmb.value.set(0, 1.36, 0).applyMatrix4(man.matrixWorld);
}

// ---------------------------------------------------------------- sound, off until asked for
let ac = null, bus = null, sound = false;
function startSound() {
  if (!ac) { ac = new (window.AudioContext || window.webkitAudioContext)(); const n = ac.sampleRate * 3.6 | 0, b = ac.createBuffer(2, n, ac.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let y = 0; for (let i = 0; i < n; i++) { const e = Math.pow(1 - i / n, 3.2); y = y * 0.55 + (Math.random() * 2 - 1) * 0.45; d[i] = y * e; } }
    const cv = ac.createConvolver(); cv.buffer = b; bus = ac.createGain(); const dry = ac.createGain(), wet = ac.createGain(); dry.gain.value = 0.5; wet.gain.value = 0.55; const out = ac.createGain(); out.gain.value = 0.7; bus.out = out; bus.connect(dry).connect(out); bus.connect(cv).connect(wet).connect(out); out.connect(ac.destination); }
  ac.resume(); bus.out.gain.setTargetAtTime(0.7, ac.currentTime, 0.1);
}
function noise(f, q, g, len) { const s = ac.createBufferSource(), n = ac.sampleRate * len | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 5); s.buffer = b; const k = ac.createBiquadFilter(); k.type = 'bandpass'; k.frequency.value = f; k.Q.value = q; const a = ac.createGain(); a.gain.value = g; s.connect(k).connect(a).connect(bus); s.start(); }
function step1() { if (sound) noise(260 + Math.random() * 90, 1.1, 0.5, 0.09); }
let drip = 2; function drips(dt) { if (!sound) return; drip -= dt; if (drip > 0) return; drip = 1.5 + Math.random() * 5; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime, f = 900 + Math.random() * 700; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 1.8, t + 0.05); g.gain.setValueAtTime(0.05 * smooth(30, 0, me.h) + 0.008, t); g.gain.exponentialRampToValueAtTime(1e-4, t + 0.09); o.connect(g).connect(bus); o.start(t); o.stop(t + 0.1); }
function chime(l) { if (!sound) return; const t = ac.currentTime, f = [220, 247, 294, 330, 370, 440, 494, 587][l - 1]; for (const [m, a] of [[1, 0.09], [2.01, 0.03], [2.99, 0.012]]) { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * m; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + 0.03); g.gain.exponentialRampToValueAtTime(1e-4, t + 2.6); o.connect(g).connect(bus); o.start(t); o.stop(t + 2.7); } }

// ---------------------------------------------------------------- finishing: air, glow, tone
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); quad.frustumCulled = false; qs.add(quad);
const pass = (fs, uni) => new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: uni, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: fs });
const rt = (w, h, o = {}) => new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, depthBuffer: false, ...o });
const draw = (m, t) => { quad.material = m; renderer.setRenderTarget(t); renderer.render(qs, qc); };
const lumRT = rt(8, 8); const lumM = pass(`precision highp float; uniform sampler2D t, a; varying vec2 vU; void main(){ vec3 s = vec3(0.); for (int y = 0; y < 6; y++) for (int x = 0; x < 6; x++){ vec2 u = vU + (vec2(x, y) - 2.5) / 48.; vec4 f = texture2D(a, u); s += log(max(texture2D(t, u).rgb * f.a + f.rgb, 1e-3)); } gl_FragColor = vec4(s / 36., 1.); }`, { t: { value: null }, a: { value: null } });
let main, airA, airB, mips = [];
const inv = { value: new THREE.Matrix4() }, camP = { value: new THREE.Vector3() }, px = { value: new THREE.Vector2() };
const airM = pass(COMMON + `uniform sampler2D tDepth; uniform mat4 uInv; uniform vec3 uCam; varying vec2 vU;
  void main(){ float z = texture2D(tDepth, vU).r; vec4 q = uInv * vec4(vU * 2. - 1., z * 2. - 1., 1.); vec3 p = q.xyz / q.w, d = p - uCam; float L = min(length(d), 90.); d = normalize(d);
    vec3 am = vec3(0.); for (int i = 0; i < 4; i++) am += ambient(uCam.y + d.y * L * (float(i) + .5) / 4.); am *= .25 * .42;
    vec3 o = uCam - vec3(0., 49., 0.); vec3 a = o - uSun * dot(o, uSun), b = d - uSun * dot(d, uSun); float A = dot(b, b), B = dot(a, b), C = dot(a, a) - 5.75 * 5.75, dd = B * B - A * C, s = 0.; // where the ray is inside the shaft
    if (dd > 0. && A > 1e-5){ float k = sqrt(dd), t0 = max((-B - k) / A, 0.), t1 = min((-B + k) / A, L); if (d.y > 0.) t1 = min(t1, (49.2 - uCam.y) / d.y);
      if (t1 > t0){ const int N = 18; float st = (t1 - t0) / float(N), j = ign(gl_FragCoord.xy); for (int i = 0; i < N; i++){ vec3 w = uCam + d * (t0 + st * (float(i) + j)); s += sunHard(w); } s *= st; } }
    float c = dot(uSun, -d), g = .35, ph = (1. - g * g) / pow(1. + g * g - 2. * g * c, 1.5) / 12.566;
    gl_FragColor = vec4(${FOG} * (vec3(1., .86, .66) * 62. * .82 * ph * s + am * L), exp(-${FOG} * L)); }`, { ...U, tDepth: { value: null }, uInv: inv, uCam: camP });
const airBlur = pass(`precision highp float; uniform sampler2D t; uniform vec2 px; varying vec2 vU; void main(){ vec4 c = vec4(0.); for (int y = -1; y <= 2; y++) for (int x = -1; x <= 2; x++) c += texture2D(t, vU + (vec2(x, y) - .5) * px); gl_FragColor = c / 16.; }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
const brightM = pass(`precision highp float; uniform sampler2D t, a; varying vec2 vU; void main(){ vec4 f = texture2D(a, vU); vec3 c = texture2D(t, vU).rgb * f.a + f.rgb; gl_FragColor = vec4(min(max(c - 1., 0.), 24.), 1.); }`, { t: { value: null }, a: { value: null } });
const downM = pass(`precision highp float; uniform sampler2D t; uniform vec2 px; varying vec2 vU; void main(){ vec3 c = texture2D(t, vU).rgb * 4.; for (int i = 0; i < 4; i++) c += texture2D(t, vU + px * vec2(i < 2 ? -1. : 1., i % 2 == 0 ? -1. : 1.)).rgb; gl_FragColor = vec4(c / 8., 1.); }`, { t: { value: null }, px: { value: new THREE.Vector2() } });
const upM = pass(`precision highp float; uniform sampler2D t, u; uniform vec2 px; uniform float k; varying vec2 vU; void main(){ vec3 c = vec3(0.); for (int i = 0; i < 8; i++){ float a = float(i) * .7854; c += texture2D(u, vU + vec2(cos(a), sin(a)) * px * 1.4).rgb; } gl_FragColor = vec4(texture2D(t, vU).rgb + c / 8. * k, 1.); }`, { t: { value: null }, u: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } });
let adapt = 1, goal = 1, lumBusy = false, lumN = 0; const lumBuf = new Uint16Array(4 * 64);
const TONE = { ex: 1.08, sat: 1.05, con: 1.06, vig: 0.25, bloom: 0.10, key: 0.21 };
const finalM = pass(`precision highp float; uniform sampler2D t, a, b; uniform float uT, ex, sat, con, vig, bk; uniform vec2 res; varying vec2 vU;
  vec3 aces(vec3 x){ return clamp((x * (2.51 * x + .03)) / (x * (2.43 * x + .59) + .14), 0., 1.); }
  float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
  void main(){ vec4 f = texture2D(a, vU); vec3 c = texture2D(t, vU).rgb * f.a + f.rgb + texture2D(b, vU).rgb * bk; c = aces(c * ex * .8); float l = dot(c, vec3(.3, .6, .1)); c = clamp(l + (c - l) * sat, 0., 1.); c = pow(c, vec3(1. / 2.2)); c = clamp((c - .5) * con + .5, 0., 1.);
    vec2 r = vU - .5; c *= 1. - vig * pow(dot(r, r) * 2., 1.3); c += (h(gl_FragCoord.xy + fract(uT) * 61.) + h(gl_FragCoord.yx + 7. + fract(uT) * 43.) - 1.) * .022 * (.4 + .6 * (1. - l)); gl_FragColor = vec4(c, 1.); }`,
  { t: { value: null }, a: { value: null }, b: { value: null }, uT: U.uTime, res: px, ex: { value: 1 }, sat: { value: 1 }, con: { value: 1 }, vig: { value: 0 }, bk: { value: 0 } });
let scale = 1;
function resize() {
  W = innerWidth; H = innerHeight; const dpr = Math.min(devicePixelRatio || 1, 2) * scale, cap = Math.sqrt(Math.min(1, 1.9e6 / (W * H * dpr * dpr))), q = dpr * cap; renderer.setPixelRatio(q); renderer.setSize(W, H, false); const w = Math.max(2, Math.round(W * q)), h = Math.max(2, Math.round(H * q)); px.value.set(w, h);
  for (const t of [main, airA, airB, ...mips]) { t?.depthTexture?.dispose(); t?.dispose(); }
  main = rt(w, h, { depthBuffer: true, samples: 4, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }); const aw = w >> 1, ah = h >> 1; airA = rt(aw, ah); airB = rt(aw, ah); mips = []; for (let i = 1; i <= 6; i++) mips.push([rt(Math.max(2, w >> i), Math.max(2, h >> i)), rt(Math.max(2, w >> i), Math.max(2, h >> i))]); mips = mips.flat(); const rw = Math.min(768, w), rh = Math.round(rw * h / w); reflRT.setSize(rw, Math.min(rh, 1100)); cam.aspect = W / H; cam.updateProjectionMatrix(); scene.getObjectByName('dust').material.uniforms.uPx.value = q;
}
const frus = new THREE.Frustum(), pm = new THREE.Matrix4(), wBox = new THREE.Box3(new THREE.Vector3(-9, -0.1, -9), new THREE.Vector3(9, 0.05, 9));
function render() {
  cam.updateMatrixWorld(); pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); frus.setFromProjectionMatrix(pm);
  if (frus.intersectsBox(wBox)) { // mirror world for the water
    reflCam.projectionMatrix.copy(cam.projectionMatrix); reflCam.projectionMatrixInverse.copy(cam.projectionMatrixInverse); const f = new THREE.Matrix4().makeScale(1, -1, 1); reflCam.matrixAutoUpdate = false; reflCam.matrixWorldAutoUpdate = false; reflCam.matrixWorld.multiplyMatrices(f, cam.matrixWorld); reflCam.matrixWorldInverse.copy(reflCam.matrixWorld).invert(); reflM.value.multiplyMatrices(reflCam.projectionMatrix, reflCam.matrixWorldInverse);
    water.visible = false; U.uClip.value = 1; renderer.setRenderTarget(reflRT); renderer.clear(); renderer.render(scene, reflCam); U.uClip.value = 0; water.visible = true;
  }
  renderer.setRenderTarget(main); renderer.clear(); renderer.render(scene, cam);
  inv.value.copy(pm).invert(); camP.value.copy(cam.position); airM.uniforms.tDepth.value = main.depthTexture; draw(airM, airA); airBlur.uniforms.t.value = airA.texture; airBlur.uniforms.px.value.set(1 / airA.width, 1 / airA.height); draw(airBlur, airB);
  if (view === 'walk' && !lumBusy && ++lumN % 8 === 0) { // the eye gets used to light and dark
    lumBusy = true; lumM.uniforms.t.value = main.texture; lumM.uniforms.a.value = airB.texture; draw(lumM, lumRT);
    renderer.readRenderTargetPixelsAsync(lumRT, 0, 0, 8, 8, lumBuf).then(() => { let s = 0, w = 0; for (let i = 0; i < 64; i++) { const y = i >> 3, k = y > 0 && y < 7 ? 1.4 : 0.7; s += k * (0.3 * THREE.DataUtils.fromHalfFloat(lumBuf[i * 4]) + 0.6 * THREE.DataUtils.fromHalfFloat(lumBuf[i * 4 + 1]) + 0.1 * THREE.DataUtils.fromHalfFloat(lumBuf[i * 4 + 2])); w += k; } const L = Math.exp(s / w); goal = clamp(TONE.key / Math.pow(L, 0.72), 0.30, 2.6); }).catch(() => {}).finally(() => lumBusy = false);
  }
  const a = i => mips[i * 2], b = i => mips[i * 2 + 1], n = mips.length / 2; brightM.uniforms.t.value = main.texture; brightM.uniforms.a.value = airB.texture; draw(brightM, a(0));
  for (let i = 1; i < n; i++) { downM.uniforms.t.value = a(i - 1).texture; downM.uniforms.px.value.set(1 / a(i - 1).width, 1 / a(i - 1).height); draw(downM, a(i)); }
  for (let i = n - 2; i >= 0; i--) { const s = i === n - 2 ? a(i + 1) : b(i + 1); upM.uniforms.t.value = a(i).texture; upM.uniforms.u.value = s.texture; upM.uniforms.px.value.set(1 / s.width, 1 / s.height); upM.uniforms.k.value = 0.86; draw(upM, b(i)); }
  const u = finalM.uniforms; u.t.value = main.texture; u.a.value = airB.texture; u.b.value = b(0).texture; u.ex.value = TONE.ex * (view === 'pic' ? 1 : adapt); u.sat.value = TONE.sat; u.con.value = TONE.con; u.vig.value = TONE.vig; u.bk.value = TONE.bloom; draw(finalM, null);
}

// ---------------------------------------------------------------- hands on it
const keys = new Set(), joy = { id: -1, x0: 0, y0: 0, x: 0, y: 0 }, drag = { id: -1, x: 0, y: 0 }; let playing = false;
const KEY = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r', ShiftLeft: 'run', ShiftRight: 'run' };
addEventListener('keydown', e => { if (!playing) return; if (KEY[e.code]) { keys.add(KEY[e.code]); if (e.code.startsWith('Arrow')) e.preventDefault(); if (view === 'pic' && KEY[e.code] !== 'run') toView('walk'); } if (e.code === 'KeyV') toView(view === 'pic' ? 'walk' : 'pic'); });
addEventListener('keyup', e => keys.delete(KEY[e.code])); addEventListener('blur', () => { keys.clear(); joy.id = drag.id = -1; joy.x = joy.y = 0; $('stick').style.opacity = 0; });
canvas.addEventListener('pointerdown', e => {
  if (!playing) return; canvas.setPointerCapture(e.pointerId);
  if (view === 'pic') { toView('walk'); return; }
  if (e.pointerType !== 'mouse' && e.clientX < W * 0.5 && joy.id < 0) { Object.assign(joy, { id: e.pointerId, x0: e.clientX, y0: e.clientY, x: 0, y: 0 }); const s = $('stick'); s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.style.opacity = 1; s.firstChild.style.transform = ''; }
  else if (drag.id < 0) Object.assign(drag, { id: e.pointerId, x: e.clientX, y: e.clientY });
});
canvas.addEventListener('pointermove', e => {
  if (e.pointerId === joy.id) { let x = (e.clientX - joy.x0) / 50, y = (e.clientY - joy.y0) / 50; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } joy.x = x; joy.y = y; $('stick').firstChild.style.transform = `translate(${x * 40}px,${y * 40}px)`; }
  else if (e.pointerId === drag.id) { const k = 2.6 / Math.min(W, H, 700); look.yaw -= (e.clientX - drag.x) * k; look.pitch = clamp(look.pitch - (e.clientY - drag.y) * k * 0.8, -1.15, 0.95); drag.x = e.clientX; drag.y = e.clientY; look.idle = 0; }
});
const lift = e => { if (e.pointerId === joy.id) { joy.id = -1; joy.x = joy.y = 0; $('stick').style.opacity = 0; } if (e.pointerId === drag.id) drag.id = -1; }; canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift); canvas.addEventListener('contextmenu', e => e.preventDefault());

const wait = ms => new Promise(r => setTimeout(r, ms)); let busy = false;
async function toView(v, f) { if (busy || (v === view && !f)) return; busy = true; const veil = $('veil'); veil.style.opacity = 1; await wait(still ? 30 : 520); view = v; f && f(); if (v === 'walk') cameraFollow(0, true); $('pic').setAttribute('aria-pressed', v === 'pic'); veil.style.opacity = 0; busy = false; }
let hintT; const hint = (s, ms = 6000) => { const h = $('hint'); h.textContent = s; h.style.opacity = 1; clearTimeout(hintT); hintT = setTimeout(() => h.style.opacity = 0, ms); };
function stand(t, r, yaw, gal = false, l = 0) { place(t, r, gal, l); me.h = ground(t, r, gal, l); me.yaw = yaw; me.sp = 0; man.userData.y = me.h; look.yaw = yaw; look.pitch = -0.12; phase = 0; for (const g of LEG) { footTarget(g, g.s === 'L' ? 0.04 : -0.03, g.pos); g.to.copy(g.pos); g.from.copy(g.pos); g.yaw = g.tyaw = yaw; g.on = false; g.set = false; g.idle = g.fix = -1; g.roll = 0; } }
const begin = () => { stand(T0 + 12, 7.75, (T0 + 12 + 90) * D); look.pitch = 0.02; };
function start(saved) {
  playing = true; $('title').classList.add('hide'); $('top').classList.remove('hide');
  toView('walk', () => { if (saved) { stand(saved.t, saved.r, saved.yaw, saved.gal, saved.l); doorLamp.forEach((d, i) => { d.on = !!saved.on[i]; d.k = d.on ? 1 : 0; }); } else begin(); });
  hint(matchMedia('(pointer:coarse)').matches ? '左半分に触れて歩く　　右半分をなぞって見まわす' : 'WASDか矢印で歩く　　ドラッグで見まわす　　Shiftで早足', 8000);
}
$('go').onclick = () => start(); $('pic').onclick = () => toView(view === 'pic' ? 'walk' : 'pic'); $('snd').onclick = () => { sound = !sound; $('snd').setAttribute('aria-pressed', sound); if (sound) startSound(); else if (ac) bus.out.gain.setTargetAtTime(0, ac.currentTime, 0.1); };

const pacing = (fast, m) => { const c = !me.gal && onClimb(me.t) && Math.abs(Math.sin(me.dir - me.t * D)) > 0.4; return c ? (fast ? 1.30 : 0.78 * Math.max(m, 0.6)) : (fast ? 2.0 : 1.30 * Math.max(m, 0.5)); }; // stairs are slower
let topSeen = false;
function update(dt) {
  U.uTime.value += dt; look.idle += dt; let ix = (keys.has('r') ? 1 : 0) - (keys.has('l') ? 1 : 0) + joy.x, iy = (keys.has('f') ? 1 : 0) - (keys.has('b') ? 1 : 0) - joy.y, m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; m = 1; } if (m < 0.12 || view === 'pic' || busy) m = 0;
  const want = m ? pacing(keys.has('run') || (joy.id >= 0 && m > 0.93), m) : 0; me.sp = mix(me.sp, want, 1 - Math.exp(-dt * (m ? 6 : 10))); if (me.sp < 0.02) me.sp = 0;
  if (m) { const a = look.yaw + Math.atan2(-ix, iy); let d = ((a - me.dir + Math.PI * 3) % TAU + TAU) % TAU - Math.PI; me.dir = Number.isFinite(d) ? me.dir + d * (1 - Math.exp(-dt * 14)) : a; }
  const ox = me.x, oy = me.y, oh = me.h, ot = me.t; const go = me.sp * mix(0.35, 1, smooth(-0.3, 0.75, Math.cos(me.dir - me.yaw))); /* turning comes before striding */ if (me.sp) for (let i = 0; i < 2; i++) move(Math.cos(me.dir) * go * dt / 2, Math.sin(me.dir) * go * dt / 2);
  { const q = angDiff(me.t, ot) * D; look.yaw += q; me.dir += q; me.yaw += q; if (!me.gal && Math.abs(q) > 1e-6 && me.r < 8.6 && Math.abs(me.r - 7.7) > 0.05) place(me.t, me.r + (7.7 - me.r) * 0.35 * dt, false, me.l); } // the way ahead bends with the wall
  const vx = me.x - ox, vy = me.y - oy, v = dt > 0 ? Math.hypot(vx, vy) / dt : 0; me.h = mix(me.h, ground(me.t, me.r, me.gal, me.l), 1 - Math.exp(-dt * 14));
  if (v > 0.12) { const a = Math.atan2(vy, vx), d = ((a - me.yaw + Math.PI * 3) % TAU + TAU) % TAU - Math.PI; me.yaw += d * (1 - Math.exp(-dt * 9));
    if (look.idle > 0.9 && drag.id < 0) { const e = ((me.yaw - look.yaw + Math.PI * 3) % TAU + TAU) % TAU - Math.PI, w = Math.cos(e) > -0.35 ? 1 : 0; look.yaw += e * w * (1 - Math.exp(-dt * 1.7)); const g = (me.h - oh) / Math.max(v * dt, 1e-4); look.pitch = mix(look.pitch, clamp(-0.10 + g * 0.35, -0.3, 0.12), 1 - Math.exp(-dt * 0.8)); } }
  adapt = mix(adapt, goal, 1 - Math.exp(-dt * 1.4)); animate(dt, v); drips(dt);
  let nearL = null, nd = 1e9; for (const d of doorLamp) { const q = Math.hypot(d.p.x - me.x, -d.p.z - me.y), same = Math.abs(floorOf(d.l) - me.h) < 1.2; if (playing && same && q < 5.2 && !d.on) { d.on = true; chime(d.l); } d.k = mix(d.k, d.on ? 1 : 0, 1 - Math.exp(-dt * 1.6)); d.mat.uniforms.k.value = d.k; U.uLit.value[d.l] = d.k; if (same && q < nd) { nd = q; nearL = d; } }
  if (nearL) { lantern.copy(nearL.p); lanPow.value = nearL.k * 2.4; } else lanPow.value = 0;
  if (playing && !topSeen && me.t > T9 - 14) { topSeen = true; hint('いちばん上の灯りがともりました。「絵の視点」で、歩いてきた場所を見渡せます。', 9000); }
}
let last = 0, slow = 0, frames = 0, auto = true;
function loop(t) { requestAnimationFrame(loop); if (!auto || document.hidden) { last = t; return; } const dt = Math.min(0.05, (t - last) / 1000 || 0.016), raw = t - last; last = t; update(dt); view === 'pic' ? cameraPic() : cameraFollow(dt); render();
  if (++frames > 40 && raw < 400) { slow = slow * 0.95 + raw * 0.05; if (frames % 90 === 0 && slow > 27 && scale > 0.55) { scale *= 0.82; slow = 16; resize(); } } }

// ---------------------------------------------------------------- begin
me.dir = 0; resize(); addEventListener('resize', () => { resize(); });
stand(68, 7.75, (68 - 90) * D); look.yaw = me.yaw; animate(0.016, 0); cameraPic(); update(0.016); render();
window.__well = { stepOnly(dt) { update(dt); cameraFollow(dt); }, me, look, cam, TONE, doorLamp, stand, move, free, U, set auto(v) { auto = v; }, frame(dt = 0.033, n = 1) { for (let i = 0; i < n; i++) update(dt); view === 'pic' ? cameraPic() : view === 'walk' && cameraFollow(dt, n > 1); render(); }, view(v) { view = v; if (v === 'walk') cameraFollow(0, true); }, gait() { return LEG.map(g => [g.s, g.on ? 1 : 0, +g.roll.toFixed(2), +(g.kneeBend / D).toFixed(0)]); }, LEG, man, keys, T0, T9, landing, play() { playing = true; $('title').classList.add('hide'); $('top').classList.remove('hide'); $('veil').style.opacity = 0; }, resize, get exp() { return [adapt, goal]; }, async settle(n = 4) { for (let i = 0; i < n; i++) { lumN = 7; lumBusy = false; this.frame(0.033); await new Promise(r => setTimeout(r, 120)); adapt = goal; } this.frame(0.033); }, get info() { return renderer.info.render; } };
window.__ready = true; $('go').disabled = false; $('go').textContent = '歩きはじめる'; $('veil').style.opacity = 0; requestAnimationFrame(loop);
const hot = window.claude?.hot; hot?.snapshot?.(() => playing ? { t: me.t, r: me.r, yaw: me.yaw, gal: me.gal, l: me.l, on: doorLamp.map(d => d.on) } : null);
const resume = d => { if (d && Number.isFinite(d.t)) start(d); }; hot?.ready ? hot.ready(resume) : resume(hot?.data);
