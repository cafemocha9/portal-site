// Four of the same building, standing two by two, can be merged into one large one with a garden in front.
import { K } from './sim.js';
import { M } from './kit.js';
const Z = 1.6; // how much larger the house itself is drawn
const make = q => k => { const W = 5 * q.w, D = 5 * q.d, sea = q.on === 'water', y = sea ? 0 : .06; k.at(0, y, -.5 * q.d, 0, () => q.make(k), Z); if (sea) return;
  const g = k.ways?.[0] || { x: 0, z: D / 4 }, F = D / 2 - .15, lx = x => Math.max(-W / 2 + .4, Math.min(W / 2 - .4, x)); k.b(W - .2, .06, D - .2, 0, 0, 0, '#ffffff', { m: 47, v: .01 }); for (const s of [-1, 1]) k.b(.16, .14, D - .1, s * (W / 2 - .12), 0, 0, '#a8a294', { m: M.stone });
  for (const [a, b] of [[-W / 2, g.x - 1.2], [g.x + 1.2, W / 2]]) if (b - a > .3) { k.b(b - a, .14, .16, (a + b) / 2, 0, F, '#a8a294', { m: M.stone }); for (let x = a + .55; x < b - .3; x += .55) k.s(.32, x, .3, F - .42, '#4f7d3a', { m: M.ever, j: .14, sy: .85 }); } // hedge
  k.b(2.1, .05, Math.max(.4, F - g.z + .1), g.x, .06, (F + g.z) / 2, '#c2bba8', { m: M.stone, v: .01 });
  for (const s of [-1, 1]) { const x = lx(g.x + s * 1.35); k.c(.16, .13, .3, x, .05, F - .5, '#8f8c84', { n: 8, m: M.stone }); k.c(.05, .05, 1.1, x, .3, F - .5, '#5b4433', { n: 6 }); k.ln(.2, x, 1.35, F - .5, '#f6dfae'); }
  for (let i = 0; i < q.w * 4; i++) { const s = i % 2 ? 1 : -1, x = s * (W / 2 - .5), z = D / 2 - 1.2 - (i >> 1) * 1.1; if (z < -D / 2 + .5) break; k.s(.3, x, .28, z, '#5f8f3e', { m: M.leaf, j: .15 }); for (let j = 0; j < 4; j++) k.s(.08, x + Math.sin(j * 1.7) * .2, .5 + (j % 2) * .05, z + Math.cos(j * 1.7) * .2, ['#e8708a', '#fbf4ea', '#f0c23c'][(i >> 1) % 3], { m: M.petal }); } };
export const enlarge = q => { const id = q.id + '+', sum = v => v && v * 4, move = L => L?.map(([x, y, z, ...o]) => [x * Z, y * Z, z * Z - .5 * q.d, ...o]), room = q.h ? 0 : sum((q.n || 0) + (q.u?.length || 0)), who = q.h ? `${q.h * 4}人が暮らせます。` : q.inn ? `お客さん${q.inn * 4}人。` : `いちどに${room}人まで。`;
  K[id] = { ...q, id, base: q.id, name: '大きな' + q.name, about: `「${q.name}」が四つ合体した、庭つきの大きな建物。${who}`, cost: q.cost * 4, lv: 1, w: q.w * 2, d: q.d * 2, h: sum(q.h), inn: sum(q.inn), n: room, u: undefined, vis: sum(q.vis), ch: (q.ch || 1) * 5, cap: room, L: move(q.L), S: move(q.S), way: undefined, make: make(q) }; };
