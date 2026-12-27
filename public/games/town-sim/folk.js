// The lives of the people: growing up, sharing a home, taking over a shop, setting off. A few things happen each day, however large the town. No drawing in it.
import { CAT } from './sim.js';
import { yearsOf } from './world.js';

export const newFolk = () => ({ day: 0, plan: [], book: [], letters: 0, n: {} });
const DAY = 24, AGE = { 1: 4 * DAY, 0: 12 * DAY, 2: 8 * DAY }, CHANCE = { grow: .7, pair: .7, child: .6, elder: .4, leave: .4 }; // how long each age lasts at least, and how likely each thing is on any one day
const SHOPS = new Set(['ramen', 'sushi', 'shop', 'bakery', 'dagashi', 'cafe', 'flower', 'books', 'cinema', 'arcade']);
export const note = (T, k, s) => { const b = T.folk.book; b.push([T.day, k, s]); if (b.length > 150) b.shift(); T.folk.n[k] = (T.folk.n[k] || 0) + 1; }; // the chronicle of the town
const past = (T, p, k, w = '') => { (p.past ||= []).push([T.day, k, w]); if (p.past.length > 8) p.past.shift(); };
const since = p => p.since ?? p.born, old = (T, kind) => T.P.filter(p => p.kind === kind && !p.leave && T.t - since(p) >= AGE[kind]).sort((a, b) => since(a) - since(b));
const busy = (T, p) => T.care.ask?.to === p.id || Object.values(T.tales || {}).some(x => x.who === p.id && x.ch < 4); // the keeper is in the middle of something with them
const say = (T, k, p, s, more = {}) => { note(T, k, s); T.events.push(['life', { k, id: p.id, s, ...more }]); };
export const mateOf = (T, p) => p.mate ? T.P.find(q => q.id === p.mate) : null;

// p goes to live in a given home: a free bed if there is one, or by changing places with somebody who has no family there
const moveIn = (T, p, home) => {
  if (p.home === home) return true; const f = T.beds().find(([b]) => b.id === home); if (f) { p.home = home; p.bed = f[1]; return true; }
  const r = T.P.find(r => r.home === home && r !== p && r.mate !== p.id && !r.leave && !(r.mate && mateOf(T, r)?.home === home) && !(r.kin || []).some(k => T.P.some(q => q.id === k && q.home === home)) && !T.P.some(q => q.kin?.includes(r.id) && q.home === home)); if (!r || !p.home) return false;
  [r.home, r.bed, p.home, p.bed] = [p.home, p.bed, r.home, r.bed]; return true;
};
const DO = {
  grow: T => { const p = old(T, 1)[0]; if (!p) return false; p.kind = 0; p.since = T.t; p.job = 0; past(T, p, 'grow'); T.jobs(); const j = T.B.get(p.job); T.tell('grow', p.name); say(T, 'grow', p, `${p.name}さんが、大人になりました。${j ? `${CAT[j.t].name}で働き始めます。` : ''}`); return true; },
  pair: T => { let best = null, bv = 8; for (const p of T.P) if (p.kind !== 1 && !p.leave && !mateOf(T, p) && p.home) for (const k in p.fam || {}) if (p.fam[k] >= bv && +k > p.id) { const q = T.P.find(q => q.id === +k); if (q && q.kind !== 1 && !q.leave && q.home && !mateOf(T, q) && !(q.kin || []).includes(p.id) && !(p.kin || []).includes(q.id)) { bv = p.fam[k]; best = [p, q]; } }
    if (!best) return false; const [p, q] = best; if (!moveIn(T, p, q.home) && !moveIn(T, q, p.home)) return false; p.mate = q.id; q.mate = p.id; past(T, p, 'pair', q.name); past(T, q, 'pair', p.name); T.tell('pair', p.name); T.greens(); say(T, 'pair', p, `${p.name}さんと${q.name}さんが、いっしょに暮らし始めました。`); return true; },
  child: T => { if (!T.beds().length) return false; const a = T.P.find(p => { const q = mateOf(T, p); return p.kind === 0 && q?.kind === 0 && q.home === p.home && !p.leave && !q.leave && T.P.filter(c => c.kin?.includes(p.id)).length < 2; }); if (!a) return false; const b = mateOf(T, a), c = T.arrive(false, 1); if (!c) return false;
    c.kin = [a.id, b.id]; moveIn(T, c, a.home); for (const q of [a, b]) { past(T, q, 'child', c.name); (c.fam ||= {})[q.id] = 8; (q.fam ||= {})[c.id] = 8; } past(T, c, 'kin', a.name); say(T, 'child', c, `${a.name}さんと${b.name}さんの家に、${c.name}さんが生まれました。`); return true; },
  elder: T => { const l = old(T, 0), p = T.rnd() < .7 && l.find(p => SHOPS.has(T.B.get(p.job)?.t)) || l[0]; if (!p) return false; const b = T.B.get(p.job); p.kind = 2; p.since = T.t; p.job = 0; past(T, p, 'elder', b ? CAT[b.t].name : ''); let s = `${p.name}さんが、仕事を引退しました。`;
    if (b && SHOPS.has(b.t)) { const w = q => (p.fam?.[q.id] || 0) + (q.kin?.includes(p.id) ? 30 : 0) + (q.job ? 0 : 5), q = T.P.filter(q => q.kind === 0 && !q.leave && q.job !== b.id).sort((x, y) => w(y) - w(x))[0]; if (q) { q.job = b.id; b.gen = (b.gen || 1) + 1; past(T, q, 'heir', CAT[b.t].name); past(T, p, 'hand', q.name); T.tell('heir', q.name); T.folk.n.heir = (T.folk.n.heir || 0) + 1; s = `${p.name}さんの${CAT[b.t].name}を、${q.name}さんが継ぎました。${b.gen}代目です。`; } }
    T.jobs(); say(T, 'elder', p, s); return true; },
  leave: T => { if (T.P.length < 20 || T.P.some(p => p.leave)) return false; const p = old(T, 2).find(p => !busy(T, p)); if (!p) return false; p.leave = T.day * DAY + 7; T.events.push(['life', { k: 'soon', id: p.id, s: `${p.name}さんが、明日の朝、旅に出ます。` }]); return true; } };

// somebody who set off has reached the end of the world, and steps over
export const setOff = (T, p) => {
  const friends = Object.values(p.fam || {}).filter(v => v >= 5).length, seen = T.day - (p.metD || -9) < 2, pay = Math.round((200 + friends * 20) * (seen ? 2 : 1) / 10) * 10; T.folk.last = p.name; T.gone(p, true); T.money += pay; T.folk.letters++; T.tell('leave', p.name);
  const l = [`この街で、${Math.max(1, Math.round((T.t - p.born) / DAY))}日くらしました。`, p.past?.some(x => x[1] === 'hand') ? '店は、いい人に任せられました。' : friends > 4 ? '友だちが、たくさんできました。' : '湯が、いつも温かかった。', seen ? '出る前に会いに来てくれて、ありがとう。' : '世話係さんにも、よろしく。', 'この先に何があるのか、見てきます。'];
  say(T, 'leave', p, `${p.name}さんが、世界の外へ旅立ちました。`, { letter: l.join(''), pay }); DO.child(T); // the empty bed may go to a child of the town
};
export const tendFolk = T => {
  const F = T.folk, y = yearsOf(T); for (const p of [...T.P]) if (p.leave && (p.out || T.t > p.leave + 14)) setOff(T, p); if (!y) for (const p of T.P) if (p.leave && !p.out && T.t < p.leave) p.leave = 0;
  if (F.day !== T.day && T.hour >= 6) { F.day = T.day; F.plan = []; for (const k in CHANCE) if (T.rnd() < CHANCE[k] * (k === 'pair' ? 1 : y)) F.plan.push([8 + T.rnd() * 11, k]); F.plan.sort((a, b) => a[0] - b[0]); }
  if (F.day === T.day && F.plan.length && T.hour >= F.plan[0][0]) DO[F.plan.shift()[1]](T);
};
