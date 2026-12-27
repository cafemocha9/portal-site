// Streets with a character of their own: certain places close together make one, and it helps the shops on it and the homes beside it. No drawing in it.
import { CAT, N } from './sim.js';

export const NEAR = 2; // squares from the middle of a street to its ends
export const THEMES = {
  yuke: { name: '湯けむり横丁', tint: [.95, .55, .25], need: [['銭湯か足湯', ['sento', 'ashiyu'], 1], ['食堂か寿司屋', ['ramen', 'sushi'], 1], ['喫茶店か駄菓子屋', ['cafe', 'dagashi'], 1]], s: '街じゅうのお風呂が10%早く満たされます。', m: { bath: 1.1 } },
  asa: { name: '朝市通り', tint: [.95, .8, .3], need: [['パン屋', ['bakery'], 1], ['商店', ['shop'], 1], ['畑', ['field'], 2]], s: '働く人のおなかが、少し減りにくくなります。', m: { lunch: 2 } },
  gaku: { name: '学生通り', tint: [.35, .65, 1], need: [['学校', ['school'], 1], ['本屋', ['books'], 1], ['公園か駄菓子屋', ['park', 'dagashi'], 1]], s: '街じゅうの楽しみが6%早く満たされます。', m: { fun: 1.06 } },
  kui: { name: '食い道楽通り', tint: [1, .35, .2], need: [['食堂', ['ramen'], 1], ['寿司屋', ['sushi'], 1], ['パン屋か商店', ['bakery', 'shop'], 1], ['喫茶店', ['cafe'], 1]], s: '起きている人のおなかが、減りにくくなります。', m: { eat: .8 } },
  hana: { name: '花の小径', tint: [1, .5, .75], need: [['花屋', ['flower'], 1], ['桜か花壇', ['sakura', 'bed'], 3], ['池か竹林', ['pond', 'bamboo'], 1]], s: '街じゅうの家の気分が、1上がります。', m: { home: 1 } },
  mon: { name: '門前町', tint: [1, .3, .25], need: [['神社', ['shrine'], 1], ['駄菓子屋かパン屋', ['dagashi', 'bakery'], 1], ['時計台か池', ['clock', 'pond'], 1]], s: '街じゅうの人が、10%よく眠れます。', m: { sleep: 1.1 } },
  yoi: { name: '宵の街', tint: [.75, .35, 1], need: [['映画館', ['cinema'], 1], ['ゲームセンター', ['arcade'], 1], ['食堂か寿司屋', ['ramen', 'sushi'], 1]], s: '起きている人の楽しみが、減りにくくなります。', m: { joy: .6 } },
  shigoto: { name: '仕事通り', tint: [.4, .9, .85], need: [['ビル', ['office'], 3], ['喫茶店', ['cafe'], 1], ['食堂か商店', ['ramen', 'shop'], 1]], s: '街の稼ぎが6%増えます。', m: { pay: 1.06 } } };
const area = (T, x, y, extra) => { const s = new Set(); for (let j = Math.max(0, y - NEAR); j <= Math.min(N - 1, y + NEAR); j++) for (let i = Math.max(0, x - NEAR); i <= Math.min(N - 1, x + NEAR); i++) { const c = T.cells[j * N + i]; if (c?.b) s.add(T.B.get(c.b)); else if (extra && i >= extra.x && j >= extra.y && i < extra.x + extra.s && j < extra.y + extra.s) s.add(extra); } return [...s]; };
// which of these places a street of this kind would use, or null; nothing is counted for two needs
const fit = (th, l, used) => { const o = []; for (const [, ts, n] of th.need) { const m = l.filter(b => ts.includes(b.t) && !used?.has(b) && !o.includes(b)); if (m.length < n) return null; o.push(...m); } return o; };
export const streetsOf = (T, extra = null) => { const roads = []; for (let i = 0; i < N * N; i++) if (T.cells[i]?.t === 'road') { const x = i % N, y = (i - x) / N, l = area(T, x, y, extra); if (l.length > 2) roads.push([x, y, l]); }
  const c = []; for (const k in THEMES) for (const [x, y, l] of roads) { const o = fit(THEMES[k], l); if (o) c.push([o.length, k, x, y, l]); } c.sort((a, b) => b[0] - a[0]); // the fullest streets first; the sort keeps the order otherwise, so a street stays where it is
  const used = new Set(), n = {}, out = []; for (const [, k, x, y, l] of c) { if ((n[k] || 0) >= 2) continue; const o = fit(THEMES[k], l, used); if (!o) continue; for (const b of o) used.add(b); n[k] = (n[k] || 0) + 1; out.push({ k, x, y, name: (n[k] > 1 ? '新・' : '') + THEMES[k].name, own: o, near: l }); } return out; };
export const survey = T => { // look again at the whole town, after something was built or removed
  if (T.surveyed === T.grid) return; T.surveyed = T.grid; T.streets = streetsOf(T); for (const b of T.B.values()) b.st = b.by = 0; for (const s of T.streets) { for (const b of s.own) b.st = s.k; for (const b of s.near) if (CAT[b.t].beds) b.by = s.k; }
  for (const s of T.streets) if (!T.known[s.k]) { T.known[s.k] = T.day; T.money += 500; T.events.push(['street', s]); }
};
export const wouldMake = (T, t, x, y) => { const e = { t, x, y, s: T.size(t) }; return streetsOf(T, e).find(s => s.own.includes(e) && !T.streets.some(q => q.k === s.k && q.own.length >= s.own.length - 1)) || null; }; // the street that building this here would bring about
export const lacking = (T, k) => { // the place that comes closest, and what it still needs
  let best = null; const th = THEMES[k]; for (let i = 0; i < N * N; i++) if (T.cells[i]?.t === 'road') { const x = i % N, y = (i - x) / N, l = area(T, x, y), miss = th.need.map(([s, ts, n]) => [s, Math.max(0, n - l.filter(b => ts.includes(b.t)).length), ts]).filter(m => m[1]), left = miss.reduce((a, m) => a + m[1], 0); if (!best || left < best.left) best = { left, miss, x, y }; } return best; };
