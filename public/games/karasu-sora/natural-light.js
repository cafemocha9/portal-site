// 昼・屋外・自然光のための three.js 部品集（WebGLRenderer / three r188 で動作確認）
import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { Water } from 'three/addons/objects/Water.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';

export const rng = (s = 1) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const lum = c => .2126 * c[0] + .7152 * c[1] + .0722 * c[2];

/* ---------- 1. 光：空から環境光・霧の色・太陽の強さ・露出をまとめて決める ---------- */
// elevation=太陽高度(度) azimuth=方位(度) sunRatio=直射/天空光の照度比 haze=霞の倍率
export const PRESETS = {
  noon:     { elevation: 55, azimuth: 140, sunRatio: 5.0, rayleigh: 1.0, haze: 1.0, clouds: .35, fogDensity: .0010, ev: 0 },
  morning:  { elevation: 22, azimuth: 110, sunRatio: 3.5, rayleigh: 1.2, haze: 1.6, clouds: .35, fogDensity: .0022, ev: 0 },
  golden:   { elevation: 8,  azimuth: 250, sunRatio: 2.4, rayleigh: 1.8, haze: 2.0, clouds: .40, fogDensity: .0014, ev: 0 },
  overcast: { elevation: 45, azimuth: 140, sunRatio: .15, rayleigh: .6,  haze: 4.0, clouds: .95, fogDensity: .0022, ev: 0 },
};
export function createDaylight(renderer, scene, preset = 'noon', { groundColor = 0x6b6a4c, shadowRadius = 40, shadowSize = 2048 } = {}) {
  const P = typeof preset === 'string' ? PRESETS[preset] : { ...PRESETS.noon, ...preset };
  const dir = new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(90 - P.elevation), THREE.MathUtils.degToRad(P.azimuth));

  const sky = new Sky(); sky.scale.setScalar(1000); sky.frustumCulled = false;
  const u = sky.material.uniforms;
  u.sunPosition.value.copy(dir); u.rayleigh.value = P.rayleigh; u.mieCoefficient.value = .005 * P.haze;
  u.cloudCoverage.value = P.clouds; u.cloudDensity.value = P.clouds > .8 ? .9 : .45;

  // 太陽円盤は消して測る（残すと環境マップに斑点が出て、直射光が二重になる）
  u.showSunDisc.value = 0;
  const env = new THREE.Scene(); env.add(sky);
  const oldTM = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping;
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), px = new Uint16Array(64);
  const cam = new THREE.PerspectiveCamera(12, 1, .1, 5000);
  const look = v => { cam.up.set(0, Math.abs(v.y) > .9 ? 0 : 1, Math.abs(v.y) > .9 ? 1 : 0); cam.lookAt(v); renderer.setRenderTarget(rt); renderer.render(env, cam); renderer.readRenderTargetPixels(rt, 0, 0, 4, 4, px);
    const o = [0, 0, 0]; for (let i = 0; i < 64; i++) if (i % 4 < 3) o[i % 4] += THREE.DataUtils.fromHalfFloat(px[i]) / 16; return o; };
  const mean = vs => vs.map(look).reduce((a, c) => a.map((x, i) => x + c[i] / vs.length), [0, 0, 0]);
  const dome = [...Array(24)].map((_, i) => { const r = Math.sqrt((i + .5) / 24), a = i * 2.39996; return new THREE.Vector3(r * Math.cos(a), Math.sqrt(1 - r * r), r * Math.sin(a)); });
  const away = [60, 100, 140, 180, 220, 260, 300].map(d => new THREE.Vector3().setFromSphericalCoords(1, THREE.MathUtils.degToRad(88), THREE.MathUtils.degToRad(P.azimuth + d)));
  const skyAvg = mean(dome), horizon = mean(away), L = lum(skyAvg);
  renderer.setRenderTarget(null); rt.dispose();

  // 太陽：天空光との「比」で決める。sunRatio = 水平面での直射照度 / 天空照度
  const sinE = Math.max(.08, Math.sin(THREE.MathUtils.degToRad(P.elevation)));
  const warm = THREE.MathUtils.smoothstep(P.elevation, 0, 40);
  const sunColor = new THREE.Color().setRGB(1, THREE.MathUtils.lerp(.55, .95, warm), THREE.MathUtils.lerp(.24, .87, warm));
  const intensity = P.sunRatio * Math.PI * L / Math.max(.25, sinE);
  const sun = new THREE.DirectionalLight(sunColor, intensity);
  sun.castShadow = P.sunRatio > .3; sun.shadow.mapSize.set(shadowSize, shadowSize);
  Object.assign(sun.shadow.camera, { left: -shadowRadius, right: shadowRadius, top: shadowRadius, bottom: -shadowRadius, near: 1, far: 400 });
  sun.shadow.bias = -.0002; sun.shadow.normalBias = shadowRadius * 2 / shadowSize * 1.5; sun.shadow.radius = 2;

  // 地面の照り返し：下半球に「照らされた地面」を置いてから環境マップにする
  const total = intensity * sinE / Math.PI + L;
  const ground = new THREE.Mesh(new THREE.CircleGeometry(900, 48).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: new THREE.Color(groundColor).multiplyScalar(total) }));
  ground.position.y = -8; env.add(ground);
  const pm = new THREE.PMREMGenerator(renderer); const envRT = pm.fromScene(env, 0, .1, 5000); pm.dispose();
  ground.geometry.dispose(); ground.material.dispose();
  renderer.toneMapping = oldTM;

  scene.environment = envRT.texture; u.showSunDisc.value = P.sunRatio > .3 ? 1 : 0;
  const fogColor = new THREE.Color().setRGB(...horizon);
  scene.fog = new THREE.FogExp2(fogColor, P.fogDensity);
  installAerialFog(dir, sunColor.clone().multiplyScalar(L * P.sunRatio * .16));
  scene.add(sky, sun, sun.target);
  // 露出：日なたに置いた 18% グレーが中間調に乗る値
  renderer.toneMappingExposure = 2 ** P.ev / total * 1.5;

  const right = new THREE.Vector3(), up = new THREE.Vector3(), m = new THREE.Matrix4().lookAt(dir, new THREE.Vector3(), new THREE.Vector3(0, 1, 0)), c = new THREE.Vector3(), f = new THREE.Vector3();
  m.extractBasis(right, up, new THREE.Vector3());
  return { sky, sun, dir, sunColor, fogColor, skyLuminance: L, envRT,
    // 毎フレーム：空はカメラに、影の範囲は視線の先に追従。テクセル単位に丸めて影のちらつきを防ぐ
    update(camera, t = 0) {
      sky.position.copy(camera.position); u.time.value = t;
      camera.getWorldDirection(f); f.y = 0; f.normalize(); c.copy(camera.position).addScaledVector(f, shadowRadius * .7);
      const s = shadowRadius * 2 / shadowSize, x = c.dot(right), y = c.dot(up);
      c.addScaledVector(right, Math.round(x / s) * s - x).addScaledVector(up, Math.round(y / s) * s - y);
      sun.target.position.copy(c); sun.position.copy(c).addScaledVector(dir, 200);
    },
    dispose() { scene.remove(sky, sun, sun.target); sky.dispose(); sun.dispose(); envRT.dispose(); } };
}

// 空気遠近：太陽の方向ほど霧が明るく暖かい。シェーダー生成前に呼ぶ（全マテリアル共通の定数になる）
const FOG0 = { pv: THREE.ShaderChunk.fog_pars_vertex, v: THREE.ShaderChunk.fog_vertex, pf: THREE.ShaderChunk.fog_pars_fragment };
function installAerialFog(d, glow) {
  const g = a => a.map(x => x.toFixed(5)).join(',');
  THREE.ShaderChunk.fog_pars_vertex = FOG0.pv + '\n#ifdef USE_FOG\nvarying vec3 vFogView;\n#endif';
  THREE.ShaderChunk.fog_vertex = FOG0.v + '\n#ifdef USE_FOG\nvFogView = mvPosition.xyz;\n#endif';
  THREE.ShaderChunk.fog_pars_fragment = FOG0.pf + '\n#ifdef USE_FOG\nvarying vec3 vFogView;\n#endif';
  THREE.ShaderChunk.fog_fragment = `#ifdef USE_FOG
    #ifdef FOG_EXP2
      float fogFactor = 1.0 - exp( - fogDensity * vFogDepth );
    #else
      float fogFactor = smoothstep( fogNear, fogFar, vFogDepth );
    #endif
    vec3 fogDir = normalize( ( vec4( vFogView, 0.0 ) * viewMatrix ).xyz );
    float fogSun = pow( max( dot( fogDir, vec3(${g(d.toArray())}) ), 0.0 ), 6.0 );
    gl_FragColor.rgb = mix( gl_FragColor.rgb, fogColor + vec3(${g(glow.toArray())}) * fogSun, fogFactor );
  #endif`;
}

/* ---------- 2. 材質：色・法線・粗さを「同じ高さ情報」から作る ---------- */
// 継ぎ目のない多重ノイズ（0..1）
export function heightField(N = 512, { seed = 1, base = 4, octaves = 6, gain = .5, ridged = false } = {}) {
  const r = rng(seed), out = new Float32Array(N * N); let amp = 1;
  for (let o = 0, f = base; o < octaves && f <= N; o++, f *= 2, amp *= gain) {
    const g = Float32Array.from({ length: f * f }, r), S = t => t * t * (3 - 2 * t);
    for (let y = 0; y < N; y++) { const v = y / N * f, y0 = v | 0, ty = S(v - y0), y1 = (y0 + 1) % f;
      for (let x = 0; x < N; x++) { const h = x / N * f, x0 = h | 0, tx = S(h - x0), x1 = (x0 + 1) % f;
        let n = (g[y0 * f + x0] * (1 - tx) + g[y0 * f + x1] * tx) * (1 - ty) + (g[y1 * f + x0] * (1 - tx) + g[y1 * f + x1] * tx) * ty;
        if (ridged) n = 1 - Math.abs(n * 2 - 1); out[y * N + x] += n * amp; } } }
  let a = Infinity, b = -Infinity; for (const v of out) { if (v < a) a = v; if (v > b) b = v; }
  return out.map(v => (v - a) / (b - a));
}
const mkTex = (N, fill, srgb, aniso) => { const d = new Uint8Array(N * N * 4); for (let i = 0; i < N * N; i++) { const c = fill(i); d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255; }
  const t = new THREE.DataTexture(d, N, N); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t; };
export function normalTexture(h, N, strength = 3, aniso = 8) {
  return mkTex(N, i => { const x = i % N, y = i / N | 0, dx = h[y * N + (x + 1) % N] - h[y * N + (x + N - 1) % N], dy = h[(y + 1) % N * N + x] - h[(y + N - 1) % N * N + x];
    const a = -dx * strength * N / 128, b = -dy * strength * N / 128, l = Math.hypot(a, b, 1); return [(a / l * .5 + .5) * 255, (b / l * .5 + .5) * 255, (1 / l * .5 + .5) * 255]; }, false, aniso);
}
// dark/light=高さの低い所/高い所の色  rough=[低い所, 高い所]
export function surface({ dark, light, rough = [.95, .75], bump = 3, N = 512, tile = 1, ...noise }) {
  const h = heightField(N, noise), n2 = heightField(N, { seed: (noise.seed || 1) + 99, base: 3, octaves: 3 });
  const A = new THREE.Color(dark).convertLinearToSRGB(), B = new THREE.Color(light).convertLinearToSRGB();
  const map = mkTex(N, i => { const t = h[i], v = 255 * (.88 + .24 * n2[i]); return ['r', 'g', 'b'].map(k => Math.min(255, (A[k] + (B[k] - A[k]) * t) * v)); }, true, 8);
  const roughnessMap = mkTex(N, i => { const r = (rough[0] + (rough[1] - rough[0]) * h[i]) * 255; return [0, r, 0]; }, false, 4);
  const normalMap = normalTexture(h, N, bump);
  for (const t of [map, roughnessMap, normalMap]) t.repeat.setScalar(tile);
  return new THREE.MeshStandardMaterial({ map, roughnessMap, normalMap, roughness: 1, metalness: 0 });
}
// 繰り返し模様を消す：同じ模様を別の倍率でも読んで混ぜ、大きなムラをワールド座標で足す
export function breakTiling(mat, { amount = .35, scale = .035 } = {}) {
  mat.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWp;').replace('#include <project_vertex>', `#include <project_vertex>
      vec4 wpB = vec4( transformed, 1.0 );
      #ifdef USE_INSTANCING
        wpB = instanceMatrix * wpB;
      #endif
      vWp = ( modelMatrix * wpB ).xyz;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vWp;
      float bh(vec2 p){ return fract( sin( dot( p, vec2(127.1,311.7) ) ) * 43758.5453 ); }
      float bn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix( mix(bh(i),bh(i+vec2(1,0)),f.x), mix(bh(i+vec2(0,1)),bh(i+vec2(1,1)),f.x), f.y ); }`)
      .replace('#include <map_fragment>', `#include <map_fragment>
      #ifdef USE_MAP
        // 37度回した別倍率を混ぜ、遠くほど低い倍率に切り替える（格子状の繰り返しが消える）
        vec2 uvR = mat2( .8, .6, -.6, .8 ) * vMapUv;
        vec3 mid = texture2D( map, uvR * 0.173 ).rgb, wide = texture2D( map, uvR.yx * 0.021 ).rgb;
        float dist = smoothstep( 8.0, 70.0, distance( vWp, cameraPosition ) );
        diffuseColor.rgb = mix( mix( diffuseColor.rgb, mid * diffuse, .45 ), mix( mid, wide, .65 ) * diffuse, dist );
      #endif
      float macro = bn( vWp.xz * ${scale.toFixed(4)} ) * .6 + bn( vWp.xz * ${(scale * 4.3).toFixed(4)} + 7.0 ) * .4;
      diffuseColor.rgb *= 1.0 + ( macro - 0.5 ) * 2.0 * ${amount.toFixed(3)};`);
  };
  // 法線マップも遠くで弱める（遠景の格子とちらつきの原因）
  const pre = mat.onBeforeCompile; mat.onBeforeCompile = x => { pre(x); x.fragmentShader = x.fragmentShader.replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = normalize( mix( normal, nonPerturbedNormal, smoothstep( 10.0, 60.0, distance( vWp, cameraPosition ) ) ) );'); };
  mat.customProgramCacheKey = () => `breakTiling${amount}/${scale}`;
  return mat;
}

/* ---------- 3. 植物：法線を上/外向きにそろえ、葉に光を透かし、風で揺らす ---------- */
export const wind = { time: { value: 0 }, strength: { value: 1 } };
function foliage(mat, sway, trans) {
  mat.onBeforeCompile = s => {
    s.uniforms.wT = wind.time; s.uniforms.wS = wind.strength;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float wT, wS;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 wB = ( modelMatrix * instanceMatrix * vec4( 0., 0., 0., 1. ) ).xyz;
      float gust = .5 + .5 * sin( wT * .7 + wB.x * .08 + wB.z * .05 );
      ${sway}`);
    // 逆光で光が葉を抜ける成分。法線の裏から来る直射光を少し足す
    s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
      #if NUM_DIR_LIGHTS > 0
        float bl = pow( max( dot( -normalize( vViewPosition ), directionalLights[0].direction ), 0.0 ), 3.0 );
        reflectedLight.directDiffuse += diffuseColor.rgb * vec3(1.05,1.1,.55) * directLight.color * RECIPROCAL_PI * bl * ${trans.toFixed(2)};
      #endif`).replace('#include <aomap_fragment>', '#include <aomap_fragment>\nreflectedLight.directSpecular *= .05; reflectedLight.indirectSpecular *= .2; // 仮の法線では葉の照り返しが強く出て白くなる');
  };
  mat.customProgramCacheKey = () => 'fol' + sway.length + trans;
  // 裏面でも法線を反転させない（反転すると草や葉の半分が黒くなる）
  const prev = mat.onBeforeCompile; mat.onBeforeCompile = (s, r) => { prev(s, r); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal = normalize( vNormal );\nvec3 nonPerturbedNormal = normal;'); };
  return mat;
}
// place(rand) は {x,y,z} または null を返す。1株=3本の細い葉
export function createGrass({ count = 20000, height = .32, place, seed = 5, base = 0x26331a, tip = 0x7f8c45 }) {
  const r = rng(seed), P = [], C = [], I = [], a = new THREE.Color(base), b = new THREE.Color(tip), c = new THREE.Color();
  for (let k = 0; k < 3; k++) { const an = k * 2.1, dx = Math.cos(an), dz = Math.sin(an), o = P.length / 3, H = .75 + .25 * k / 2;
    for (let j = 0; j < 4; j++) { const t = j / 3, w = .022 * (1 - t * .92), bend = t * t * .35; c.copy(a).lerp(b, t);
      for (const s of [-1, 1]) { P.push(dz * w * s + dx * (bend + .03), t * H, -dx * w * s + dz * (bend + .03)); C.push(c.r, c.g, c.b); }
      if (j < 3) I.push(o + j * 2, o + j * 2 + 1, o + j * 2 + 2, o + j * 2 + 1, o + j * 2 + 3, o + j * 2 + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I);
  const mat = foliage(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide, envMapIntensity: .8 }), 'transformed.x += ( sin( wT * 2.3 + wB.x * 1.7 + wB.z ) * .06 + gust * .12 ) * position.y * position.y * wS;', .5);
  const m = new THREE.InstancedMesh(g, mat, count), o = new THREE.Object3D(); let n = 0;
  for (let i = 0; i < count * 3 && n < count; i++) { const p = place(r); if (!p) continue; const s = height * (.55 + r() * .9);
    o.position.set(p.x, p.y - .01, p.z); o.rotation.set(0, r() * 6.28, 0); o.scale.set(s * (.9 + r() * .6), s, s * (.9 + r() * .6)); o.updateMatrix(); m.setMatrixAt(n, o.matrix);
    const dry = r() < .12; m.setColorAt(n++, c.setRGB((dry ? 1.7 : 1) * (.8 + r() * .4), (dry ? 1.25 : 1) * (.85 + r() * .3), .8 + r() * .4)); }
  m.count = n; m.receiveShadow = true; m.frustumCulled = false; return m;
}
function leafTexture(seed) {
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), r = rng(seed);
  x.clearRect(0, 0, N, N);
  for (let i = 0; i < 120; i++) { const a = r() * 6.28, d = Math.sqrt(r()) * 104, v = .6 + r() * .4;
    x.save(); x.translate(128 + Math.cos(a) * d, 128 + Math.sin(a) * d); x.rotate(r() * 6.28); x.fillStyle = `rgb(${96 * v | 0},${132 * v | 0},${42 * v | 0})`;
    x.beginPath(); x.moveTo(-12, 0); x.quadraticCurveTo(0, -8, 12, 0); x.quadraticCurveTo(0, 8, -12, 0); x.fill(); x.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
// spots=[{x,y,z,s}] 幹と枝＋葉カード。葉の法線は樹冠の中心から外向き＝丸い陰影になる
export function createTrees(spots, { seed = 9, leaves = 900, leafSize = 1, shadow = true, bark } = {}) {
  const r = rng(seed), G = new THREE.Group(), o = new THREE.Object3D(), c = new THREE.Color();
  bark ||= surface({ dark: 0x2a211a, light: 0x7d6c5a, bump: 5, base: 8, ridged: true, N: 256, seed: 4 });
  // 葉の塊を不規則に散らす。大きさと高さをばらつかせ、隙間から空と枝が見えるようにする
  const blobs = [[.1, 5.4, 0, 1.15]]; for (let i = 0; i < 11; i++) { const a = i * 2.4 + r() * .8, y = 2.7 + r() * 2.5, w = (1.1 + r() * 1.1) * Math.sqrt(Math.max(.1, 1 - ((y - 3.6) / 2.7) ** 2)); blobs.push([Math.cos(a) * w, y, Math.sin(a) * w, .65 + r() * .55]); }
  const tube = (a, b, r0, r1) => { const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r1, r0, d.length(), 9, 4, true); g.translate(0, d.length() / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())); g.translate(a.x, a.y, a.z); return g; };
  const V = (...a) => new THREE.Vector3(...a), parts = [tube(V(0, -.3, 0), V(.08, 2.4, .04), .26, .16), tube(V(.08, 2.35, .04), V(0, 5, 0), .16, .04), ...blobs.slice(1).map(b => tube(V(.06, Math.min(b[1] - .5, 1.7 + r() * 2), .03), V(b[0], b[1], b[2]), .09, .025))];
  for (const g of parts) { const m = new THREE.InstancedMesh(g, bark, spots.length); m.castShadow = shadow; m.receiveShadow = true; m.frustumCulled = false; G.add(m); }
  const P = [], Nn = [], U = [], C = [], I = [], q = new THREE.Quaternion(), v = V(), nn = V();
  for (let i = 0; i < leaves; i++) { const b = blobs[r() * blobs.length | 0], d = V(r() - .5, r() - .5, r() - .5).normalize(), rad = b[3] * Math.cbrt(.25 + .75 * r()), ctr = d.clone().multiplyScalar(rad).add(V(b[0], b[1], b[2])), sz = (.27 + r() * .17) * leafSize, k = P.length / 3;
    q.setFromEuler(new THREE.Euler(r() * 6.28, r() * 6.28, r() * 6.28));
    const inner = .45 + .55 * Math.min(1, rad / b[3]) * (.6 + .4 * (d.y * .5 + .5)); // 樹冠の内側・下側を暗く（焼き込みAO）
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.set(sx * sz, sy * sz, 0).applyQuaternion(q).add(ctr); P.push(v.x, v.y, v.z); nn.copy(v).sub(V(0, 3.6, 0)).normalize().lerp(d, .5).normalize(); Nn.push(nn.x, nn.y, nn.z); U.push((sx + 1) / 2, (sy + 1) / 2); C.push(inner, inner, inner); }
    I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  const g = new THREE.BufferGeometry(); for (const [n, a, s] of [['position', P, 3], ['normal', Nn, 3], ['uv', U, 2], ['color', C, 3]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, s)); g.setIndex(I);
  const mat = foliage(new THREE.MeshStandardMaterial({ map: leafTexture(seed), alphaTest: .45, vertexColors: true, side: THREE.DoubleSide, roughness: .7, envMapIntensity: .8 }), 'transformed.xz += vec2( sin( wT * 1.6 + position.y * 2. + position.x * 3. + wB.x ), cos( wT * 1.3 + position.z * 3. + wB.z ) ) * .035 * wS + vec2( gust * .06 * max( position.y - 2., 0. ), 0. ) * wS;', .45);
  const L = new THREE.InstancedMesh(g, mat, spots.length); L.castShadow = shadow; L.receiveShadow = true; L.frustumCulled = false; G.add(L);
  spots.forEach((p, i) => { o.position.set(p.x, p.y, p.z); o.rotation.set((r() - .5) * .08, r() * 6.28, (r() - .5) * .08); const s = p.s || 1; o.scale.set(s * (.9 + r() * .25), s, s * (.9 + r() * .25)); o.updateMatrix(); G.children.forEach(m => m.setMatrixAt(i, o.matrix)); L.setColorAt(i, c.setRGB(.8 + r() * .45, .85 + r() * .25, .75 + r() * .3)); });
  return G;
}

/* ---------- 4. 岩・接地影・水 ---------- */
export function rockGeometry(seed = 1, detail = 4) {
  const g = new THREE.IcosahedronGeometry(1, detail), p = g.attributes.position, r = rng(seed), v = new THREE.Vector3();
  const pl = [...Array(11)].map(() => [new THREE.Vector3(r() - .5, (r() - .4) * .9, r() - .5).normalize(), .6 + r() * .3]);
  const f = [...Array(5)].map((_, i) => [new THREE.Vector3(r() - .5, r() - .5, r() - .5).normalize().multiplyScalar(3 + i * 3), r() * 6, .035 / (1 + i * .5)]);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const n = v.clone(); for (const [d, k] of pl) { const e = v.dot(d) - k; if (e > 0) v.addScaledVector(d, -e * .92); } for (const [d, ph, a] of f) v.addScaledVector(n, Math.sin(n.dot(d) + ph) * a); p.setXYZ(i, v.x, v.y * .72, v.z); }
  // 頂点を共有していないジオメトリなので、位置が同じ頂点の法線を平均して滑らかにする
  // UVは面の向きごとに平面投影する（球のUVのままだと極に模様が放射状に集まる）
  const U = g.attributes.uv, A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) { A.fromBufferAttribute(p, i); B.fromBufferAttribute(p, i + 1).sub(A); D.fromBufferAttribute(p, i + 2).sub(A); B.cross(D); const x = Math.abs(B.x), y = Math.abs(B.y), z = Math.abs(B.z);
    for (let j = i; j < i + 3; j++) { const X = p.getX(j), Y = p.getY(j), Z = p.getZ(j); y >= x && y >= z ? U.setXY(j, X * .4, Z * .4) : x >= z ? U.setXY(j, Z * .4 + .3, Y * .4) : U.setXY(j, X * .4 + .6, Y * .4); } }
  g.computeVertexNormals(); const N = g.attributes.normal, M = new Map(), key = i => `${p.getX(i).toFixed(4)},${p.getY(i).toFixed(4)},${p.getZ(i).toFixed(4)}`;
  for (let i = 0; i < p.count; i++) { const k = key(i), a = M.get(k) || new THREE.Vector3(); a.add(v.fromBufferAttribute(N, i)); M.set(k, a); }
  for (let i = 0; i < p.count; i++) { const a = M.get(key(i)).clone().normalize(); N.setXYZ(i, a.x, a.y, a.z); }
  return g;
}
// 物の根元に敷く柔らかい暗がり（リアルタイムAOの代わり）。normal=地面の法線
let _blob; export function contactShadow(radius = 1, opacity = .55, normal = new THREE.Vector3(0, 1, 0)) {
  if (!_blob) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 8, 64, 64, 64); g.addColorStop(0, '#000'); g.addColorStop(.45, '#0009'); g.addColorStop(.75, '#0002'); g.addColorStop(1, '#0000'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); _blob = new THREE.CanvasTexture(c); }
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ map: _blob, color: 0, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: false }));
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), normal.clone().normalize()); m.scale.setScalar(radius); m.renderOrder = 1; return m;
}
export function createWater(geometry, day, { color = 0x1d3a35, distortion = 1.2, ripple = 2, res = 512, hide = [] } = {}) {
  const w = new Water(geometry, { textureWidth: res, textureHeight: res, waterNormals: normalTexture(heightField(256, { seed: 21, base: 6, octaves: 5 }), 256, 2.2), sunDirection: day.dir.clone(), sunColor: day.sunColor.clone().multiplyScalar(day.skyLuminance), waterColor: new THREE.Color(color).multiplyScalar(day.skyLuminance), distortionScale: distortion, fog: true });
  // hide の物は反射に描かない（草など、映っても見えない重い物を外すと描画量が大きく減る）
  const reflect = w.onBeforeRender; w.onBeforeRender = (...a) => { const v = hide.map(o => o.visible); hide.forEach(o => o.visible = false); reflect.apply(w, a); hide.forEach((o, i) => o.visible = v[i]); };
  w.rotation.x = -Math.PI / 2; w.material.uniforms.size.value = ripple; return w; // 毎フレーム uniforms.time.value を進める
}

/* ---------- 5. カメラ仕上げ：弱くかける ---------- */
export function createComposer(renderer, scene, camera, { bloom = .12, grain = .018, vignette = .16, saturation = 1.22, contrast = 1.22, samples = 4 } = {}) {
  const s = renderer.getDrawingBufferSize(new THREE.Vector2());
  const comp = new EffectComposer(renderer, new THREE.WebGLRenderTarget(s.x, s.y, { type: THREE.HalfFloatType, samples }));
  comp.addPass(new RenderPass(scene, camera));
  // しきい値は露出を掛ける前の値。空や雲を光らせると画面全体が白くもやるので、太陽と水面のきらめきだけが超える高さにする
  const bl = new UnrealBloomPass(new THREE.Vector2(s.x / 2, s.y / 2), bloom, .5, 5 / renderer.toneMappingExposure); comp.addPass(bl);
  comp.addPass(new OutputPass());
  const fin = new ShaderPass({ uniforms: { tDiffuse: { value: null }, t: { value: 0 }, g: { value: grain }, v: { value: vignette }, sat: { value: saturation }, con: { value: contrast } },
    vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float t,g,v,sat,con; varying vec2 vUv;
      float h(vec2 p){ vec3 a=fract(vec3(p.xyx)*.1031); a+=dot(a,a.yzx+33.33); return fract((a.x+a.y)*a.z); }
      void main(){ vec3 c=texture2D(tDiffuse,vUv).rgb; float l=dot(c,vec3(.2126,.7152,.0722)); c=max(mix(vec3(l),c,sat),0.); c=clamp(mix(c,c*c*(3.-2.*c),(con-1.)*2.),0.,1.); // AgXは眠い絵になるので、最後に中間調のコントラストと彩度を戻す
       
        vec2 q=vUv-.5; c*=1.-v*smoothstep(.15,.75,dot(q,q)*1.6); c+=(h(gl_FragCoord.xy+fract(t)*91.)-.5)*g*(1.-l*.6); gl_FragColor=vec4(c,1.); }` });
  comp.addPass(fin); comp.finish = fin.uniforms; return comp;
}

/* ---------- 6. 解像度：くっきり見せるため 1倍より下げない ---------- */
export const sharpRatio = (max = 2) => Math.min(devicePixelRatio, max);
// 毎フレーム tick(ms) を呼ぶ。30fps を下回ったら、まず lighten（遠景を減らす等の関数）を順に実行し、
// それでも足りない時だけ解像度を min 倍まで少しずつ下げる
export function adaptiveQuality(renderer, composer, { lighten = [], min = 1 } = {}) {
  let n = 0, t0 = 0, pr = renderer.getPixelRatio(); const todo = [...lighten];
  return ms => { if (++n === 40) t0 = ms; if (n < 100) return; const slow = (ms - t0) / 60 > 33; n = 20; if (!slow) return;
    if (todo.length) return void todo.shift()(); if (pr <= min) return;
    pr = Math.max(min, pr * .85); renderer.setPixelRatio(pr); composer.setPixelRatio(pr); }; }
