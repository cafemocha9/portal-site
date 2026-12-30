// 昼の室内光と反射のための three.js 部品集（WebGLRenderer / three r188 で動作確認）
// 直射日光・空・室内の間接光・反射を、同じ太陽と同じ単位でそろえる。
import * as THREE from 'three';
import { LightProbeGridWebGL } from 'three/addons/lighting/LightProbeGridWebGL.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

const RAD = Math.PI / 180;

// 晴天時の 天空光/直射光 の比（10〜90度）。海面高度の近似式による目安
export function clearSky(elevation) {
  const e = THREE.MathUtils.clamp(elevation, 10, 90), z = (90 - e) * RAD, cz = Math.cos(z);
  const am = 1 / (cz + 0.50572 * Math.pow(96.07995 - (90 - e), -1.6364));
  const direct = 1361 * Math.pow(0.7, Math.pow(am, 0.678));
  const diffuse = Math.max(0, 1098 * cz * Math.exp(-0.057 / cz) - direct * cz);
  return { direct, diffuse, ratio: diffuse / direct };
}

// 太陽と空。窓から見える空がそのまま室内の間接光の光源になる
export function createSunAndSky(scene, { elevation = 35, azimuth = 0, intensity = 4, sunColor = 0xfff0dc, skyColor = 0xa9c8f0, groundColor = 0x8a8474, groundAlbedo = .25, center = new THREE.Vector3(), radius = 12, shadowSize = 2048 } = {}) {
  const e = elevation * RAD, a = azimuth * RAD;
  const dir = new THREE.Vector3(Math.cos(e) * Math.sin(a), Math.sin(e), Math.cos(e) * Math.cos(a));
  const sun = new THREE.DirectionalLight(sunColor, intensity);
  sun.position.copy(center).addScaledVector(dir, radius * 3); sun.target.position.copy(center);
  sun.castShadow = true; sun.shadow.mapSize.set(shadowSize, shadowSize);
  Object.assign(sun.shadow.camera, { left: -radius, right: radius, top: radius, bottom: -radius, near: .1, far: radius * 6 });
  sun.shadow.normalBias = .02; sun.shadow.bias = -.0002; sun.shadow.radius = 2;
  scene.add(sun, sun.target);
  const eSky = intensity * clearSky(elevation).ratio;                     // 上向き面が空から受ける照度
  const sky = new THREE.Color(skyColor); const lum = c => c.r * .2126 + c.g * .7152 + c.b * .0722;
  sky.multiplyScalar(eSky / Math.PI / lum(sky));                          // 一様な空の輝度 = 照度/π
  const eGround = intensity * Math.sin(e) + eSky, ground = new THREE.Color(groundColor);
  ground.multiplyScalar(groundAlbedo * eGround / Math.PI / lum(ground));  // 日なたの地面の照り返し
  const dome = new THREE.Mesh(new THREE.SphereGeometry(80, 32, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, uniforms: { sky: { value: sky }, ground: { value: ground } },
    vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: `varying vec3 d; uniform vec3 sky, ground; void main(){ float y = normalize(d).y;
      vec3 c = mix(sky * mix(1.35, .8, smoothstep(0., .8, y)), ground, smoothstep(.02, -.02, y));
      gl_FragColor = vec4(c, 1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` }));
  dome.position.copy(center); scene.add(dome);
  return { sun, dome, dir, eSky };
}

// 室内の間接光。box=空気のある範囲(壁の内側), zone=一番狭い場所の幅(m), hide=動く物
export function bakeInterior(renderer, scene, { box, zone = 1.6, bounces = 3, cubemapSize = 16, far = 100, hide = [], max = 2048 }) {
  const s = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
  let step = zone / 2, n;
  do { n = ['x', 'y', 'z'].map(k => Math.max(2, Math.ceil(s[k] / step))); step *= 1.1; } while (n[0] * n[1] * n[2] > max);
  const grid = new LightProbeGridWebGL(s.x, s.y, s.z, ...n); grid.position.copy(c); scene.add(grid);
  const rebake = () => {
    const was = hide.map(o => o.visible); hide.forEach(o => { o.visible = false; });
    const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.needsUpdate = true;
    scene.updateMatrixWorld(true); grid.bake(renderer, scene, { cubemapSize, near: .05, far, bounces });
    hide.forEach((o, i) => { o.visible = was[i]; }); renderer.shadowMap.autoUpdate = auto; renderer.shadowMap.needsUpdate = true;
  };
  rebake();
  return { grid, rebake, probes: n };
}

// その部屋自身を写した反射用の環境マップ。position は部屋の中央・目線の高さ
export function captureRoom(renderer, scene, position, { hide = [], size = 256 } = {}) {
  const was = hide.map(o => o.visible); hide.forEach(o => { o.visible = false; });
  const g = new THREE.PMREMGenerator(renderer), rt = g.fromScene(scene, 0, .05, 100, { size, position });
  hide.forEach((o, i) => { o.visible = was[i]; }); g.dispose();
  return rt; // rt.texture を使う。不要になったら rt.dispose()
}

// 環境マップを「反射だけ」に使う。拡散光はプローブが担当するので二重に足さない
export function reflectOnly(material, texture, intensity = 1) {
  material.envMap = texture; material.envMapIntensity = intensity;
  const key = 'irradiance += getIBLIrradiance( geometryNormal );';
  const chunk = THREE.ShaderChunk.lights_fragment_maps;
  if (!chunk.includes(key)) throw new Error('three の版が違います: lights_fragment_maps を確認');
  const prev = material.onBeforeCompile;
  material.onBeforeCompile = (s, r) => { prev?.call(material, s, r); s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_maps>', chunk.replace(key, '')); };
  const oldKey = material.customProgramCacheKey.bind(material); material.customProgramCacheKey = () => oldKey() + '|reflectOnly';
  material.needsUpdate = true; return material;
}

// 磨いた床の映り込み。床の少し上に重ね、光として足す（1面だけ使う）
export function createPolish(width, depth, { y = .003, strength = .7, blur = .012, res = 768 } = {}) {
  const shader = { name: 'Polish', uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, strength: { value: strength }, blur: { value: blur } },
    vertexShader: 'uniform mat4 textureMatrix; varying vec4 u; varying vec3 w; void main(){ u = textureMatrix * vec4(position,1.); w = (modelMatrix * vec4(position,1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: `uniform sampler2D tDiffuse; uniform float strength, blur; varying vec4 u; varying vec3 w;
      void main(){ vec2 p = u.xy / u.w; float c = clamp(normalize(cameraPosition - w).y, 0., 1.); vec3 s = vec3(0.);
        for (int i = 0; i < 16; i++) { float a = float(i) * 2.39996, r = sqrt((float(i) + .5) / 16.) * blur; s += texture2D(tDiffuse, p + vec2(cos(a), sin(a)) * r).rgb; }
        float f = .04 + .96 * pow(1. - c, 5.);
        gl_FragColor = vec4(s / 16. * f * strength, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` };
  const m = new Reflector(new THREE.PlaneGeometry(width, depth), { textureWidth: res, textureHeight: res, shader });
  Object.assign(m.material, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  m.rotation.x = -Math.PI / 2; m.position.y = y; return m;
}

// 画面の明るさを測って露出を決める。key=中間の明るさ、range=許す露出の範囲
const _rt = new THREE.WebGLRenderTarget(64, 36, { type: THREE.FloatType });
export function meterExposure(renderer, scene, camera, { key = .17, range = [.4, 12] } = {}) {
  const tm = renderer.toneMapping, old = renderer.getRenderTarget(); renderer.toneMapping = THREE.NoToneMapping;
  renderer.setRenderTarget(_rt); renderer.render(scene, camera);
  const d = new Float32Array(64 * 36 * 4); renderer.readRenderTargetPixels(_rt, 0, 0, 64, 36, d);
  renderer.setRenderTarget(old); renderer.toneMapping = tm;
  const l = []; for (let i = 0; i < d.length; i += 4) l.push(Math.log(Math.max(1e-4, d[i] * .2126 + d[i + 1] * .7152 + d[i + 2] * .0722)));
  l.sort((a, b) => a - b); const mid = l.slice(l.length * .1 | 0, l.length * .9 | 0); // 窓の外と真っ暗な隅を除く
  return THREE.MathUtils.clamp(key / Math.exp(mid.reduce((a, b) => a + b, 0) / mid.length), ...range);
}
