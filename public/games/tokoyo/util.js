import * as T from 'three';
export const small = matchMedia('(pointer:coarse)').matches || innerWidth < 700;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
export const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
let seed = 20; export const R = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), rr = (a, b) => a + (b - a) * R();
export const gauss = () => (R() + R() + R() - 1.5) * 1.15;
/* 四方の向き：k=0北 1東 2南 3西。北側の間取りを回して家全体を作る */
export const rot = (k, x, z) => k === 0 ? [x, z] : k === 1 ? [-z, x] : k === 2 ? [-x, -z] : [z, -x];
export const unrot = (k, x, z) => rot((4 - k) % 4, x, z);
export const $ = i => document.getElementById(i);
