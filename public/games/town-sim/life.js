// How the keeper looks after a town without building: standing rules, days out, and the seams that open in the world. No drawing in it.
import { CAT, OPEN } from './sim.js';
import { rankOf, RANKS } from './care.js';
import { THEMES } from './street.js';
import { boxMods } from './box.js';
import { worldMods } from './world.js';

// ---- rules: each costs a little per person per hour for as long as it stands
export const RULES = {
  bath: { name: '朝から湯をわかす', cost: .22, pop: 0, about: 'お風呂が35%早く満たされます。', m: { bath: 1.35 } },
  lunch: { name: '職場にまかない', cost: .3, pop: 14, about: '働いている間も、おなかが満たされます。', m: { lunch: 9 } },
  early: { name: '仕事は15時まで', cost: .3, pop: 20, about: '夕方の時間が2時間のびます。', m: { end: 15 } },
  hello: { name: 'あいさつ運動', cost: .08, pop: 12, about: '人と人が、倍の早さで親しくなります。', m: { bond: 2 } },
  quiet: { name: '夜は静かに', cost: .15, pop: 30, about: 'よく眠れて、早く起きられます。', m: { sleep: 1.4 } },
  fold: { name: '空間を少し折る', cost: .3, find: 'grid', about: '同じ道のりを、1.4倍の早さで歩けます。', m: { walk: 1.4 } },
  frame: { name: '楽しい時間にコマを足す', cost: .3, find: 'frame', about: '楽しみが30%早く満たされます。', m: { fun: 1.3 } } };
export const slots = T => { const r = rankOf(T); return (r >= 4 ? 3 : r >= 2 ? 2 : 1) + (T.box.lv >= 3 ? 1 : 0); };
export const nextSlot = T => { const r = rankOf(T); return r >= 4 ? '' : `段位「${RANKS[r >= 2 ? 4 : 2][1]}」で、もうひとつ選べます。`; };
export const ruleBad = (T, k) => { const r = RULES[k]; return T.life.rules.includes(k) ? '' : r.find && !T.found.includes(r.find) ? '世界の秘密が、もっと分かると選べます' : T.maxPop < (r.pop || 0) ? `人口${r.pop}人から` : T.life.rules.length >= slots(T) ? 'ほかのきまりをやめると選べます' : ''; };
export const setRule = (T, k) => { const l = T.life.rules, i = l.indexOf(k); if (i >= 0) l.splice(i, 1); else if (ruleBad(T, k)) return false; else l.push(k); T.mods = modsOf(T); return true; };
export const upkeep = T => T.life.rules.reduce((a, k) => a + RULES[k].cost, 0) * T.P.length;

// ---- days out: paid once, over in a few hours, then the town rests before the next
export const FESTS = {
  soup: { name: '炊き出し', cost: 3, len: 4, pop: 8, about: '4時間、起きている人のおなかが満たされます。', m: { eat: 14 } },
  yuzu: { name: 'ゆず湯の日', cost: 4, len: 6, pop: 12, about: '6時間、お風呂が早く満たされ、香りだけでも少しさっぱりします。', m: { bath: 1.7, wet: 8 } },
  fair: { name: '縁日', cost: 6, len: 6, pop: 16, at: 16, about: '16時から22時まで、街じゅうに提灯がともり、みんなが楽しみます。', m: { joy: 11, bond: 2 } },
  fire: { name: '花火大会', cost: 9, len: 2, pop: 30, at: 19, about: '19時から21時まで、空に花火が上がります。', m: { joy: 30 } },
  rest: { name: '街の休日', cost: 7, len: 17, pop: 24, at: 5, about: '朝5時から22時まで、仕事を休みます。そのあいだ、街の稼ぎは減ります。', m: { off: 1, joy: 2 } } };
export const REST = 10; // hours between one and the next
export const festCost = (T, k) => Math.round(Math.max(60, FESTS[k].cost * T.P.length) / 10) * 10;
export const festOn = T => T.life.ev && T.t >= T.life.ev.from ? T.life.ev.k : null;
export const festBad = (T, k) => { const e = T.life.ev; return e ? e.k === k ? '' : 'ほかの催しがあります' : T.maxPop < FESTS[k].pop ? `人口${FESTS[k].pop}人から` : T.t < T.life.cool ? `次の催しまで、あと${Math.ceil(T.life.cool - T.t)}時間` : T.money < festCost(T, k) ? '予算が足りません' : ''; };
export const hold = (T, k) => { if (T.life.ev || festBad(T, k)) return false; const f = FESTS[k]; T.money -= festCost(T, k); let from = T.t; if (f.at !== undefined) { from = Math.floor(T.t / 24) * 24 + f.at; if (T.t > from + f.len - 1.5 || T.t > from && k === 'rest') from += 24; } const to = from + f.len; T.life.ev = { k, from: Math.max(from, T.t), to, on: 0 };// begun late, it still closes on time
  return true; };

// ---- everything in force right now, folded into one set of numbers for the town to use
const PLUS = new Set(['lunch', 'eat', 'wet', 'joy', 'off', 'home']);
export const modsOf = T => { const o = { bath: 1, fun: 1, sleep: 1, walk: 1, bond: 1, end: 17, lunch: 0, eat: 0, wet: 0, joy: 0, off: 0, home: 0, pay: 1 }, on = festOn(T); for (const m of [...T.life.rules.map(k => RULES[k]?.m), on && FESTS[on].m, ...[...new Set(T.streets.map(s => s.k))].map(k => THEMES[k].m), ...boxMods(T), ...worldMods(T)]) if (m) for (const k in m) if (k === 'end') o.end = m.end; else if (PLUS.has(k)) o[k] += m[k]; else o[k] *= m[k]; return o; };

// ---- seams: now and then a building forgets how to be drawn. Mend it for the people near it, or let the laboratory look
export const SEAMS = ['輪郭が、ときどき透けています。', '影だけが、少し遅れて動いています。', '中の時計が、同じ1秒をくり返しています。', '裏側が、まだ作られていないようです。', '近づくと、数字の並ぶ音がします。'];
const near = (T, b, r) => { const [x, z] = T.center(b); return T.P.filter(p => Math.hypot(p.x - x, p.z - z) < r); };
export const seamPay = T => Math.round((80 + (T.income || 0) * 2) / 10) * 10;
export const canStudy = T => { const g = T.goal(); return !!g && g !== 'pop' && T.prog < T.need(g) && [...T.B.values()].some(b => b.t === 'lab'); };
const close = T => { T.life.gl = null; T.life.glNext = T.t + 9 + T.rnd() * 8; T.life.fixed++; };
export const mend = T => { const g = T.life.gl, b = g && T.B.get(g.b); if (!b) return 0; const l = near(T, b, 24), pay = seamPay(T); for (const p of l) { p.sat = Math.min(100, p.sat + 6); p.fun = Math.min(100, p.fun + 12); } T.money += pay; close(T); return [l.length, pay]; };
export const study = T => { const g = T.life.gl, b = g && T.B.get(g.b); if (!b || !canStudy(T)) return false; T.prog += T.need(T.goal()) * .15; for (const p of near(T, b, 24)) p.awe = Math.min(100, p.awe + 10); close(T); return true; };

export const newLife = () => ({ rules: [], ev: null, cool: 0, fests: 0, gl: null, glNext: 30, fixed: 0 });
export const tendLife = T => { // called by the town every few seconds
  const L = T.life, e = L.ev;
  if (e && !e.on && T.t >= e.from) { e.on = 1; T.events.push(['fest', e.k]); T.tell('fest', FESTS[e.k].name); }
  if (e && T.t >= e.to) { L.ev = null; L.cool = T.t + REST; L.fests++; T.events.push(['festEnd', e.k]); }
  if (L.gl) { if (!T.B.has(L.gl.b) || T.t > L.gl.until) { L.gl = null; L.glNext = T.t + 9 + T.rnd() * 8; } }
  else if (T.t > L.glNext && T.P.length >= 8) { const l = [...T.B.values()].filter(b => !OPEN.has(b.t) && CAT[b.t]); if (l.length) { L.gl = { b: T.pick(l).id, s: Math.floor(T.rnd() * SEAMS.length), until: T.t + 14 }; T.events.push(['seam', L.gl]); } }
  if (T.money < 0 && L.rules.length) { L.rules.length = 0; T.events.push(['broke']); }
  T.mods = modsOf(T);
};

// ---- what the number at the top of the screen is made of
export const PARTS = [['rest', 'ねむり', 20], ['food', 'おなか', 22], ['bath', 'お風呂', 20], ['fun', '楽しみ', 18], ['work', '仕事と学校', 20], ['home', '家のまわり', 14], ['tie', '人のつながり', 6]];
const TIP = { rest: '「夜は静かに」のきまりで、よく眠れます。', food: '食べる場所を家の近くに増やすか、「炊き出し」や「職場にまかない」が効きます。', bath: '銭湯や足湯を家の近くに増やすか、「朝から湯をわかす」「ゆず湯の日」が効きます。', fun: '遊ぶ場所を家の近くに増やすか、「縁日」や「花火大会」が効きます。', work: '仕事のない人や、職場が遠い人がいます。家の近くに働ける場所を増やすと上がります。', home: '家のまわりに緑と街灯を置くか、家を改装するか、名前のある通りを近くに作ると上がります。', tie: '同じ湯や店で過ごすと、親しくなります。「あいさつ運動」や「縁日」が効きます。' };
export const mood = T => { const n = T.P.length || 1, s = {}; let gripe = 0; for (const p of T.P) { const f = T.feel(p); for (const k in f) s[k] = (s[k] || 0) + f[k] / n; if (f.gripe < 0) gripe++; }
  const l = PARTS.map(([k, name, max]) => ({ k, name, max, v: Math.max(0, s[k] || 0) })), low = [...l].sort((a, b) => (b.max - b.v) - (a.max - a.v))[0]; return { l, tip: T.P.length ? `いちばん伸ばせるのは「${low.name}」です。${TIP[low.k]}` : '', gripe, lose: s.gripe || 0 }; };
