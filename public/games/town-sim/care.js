// The keeper's own work: favours people ask, buildings made better, and a notebook of things done. No drawing in it.
import { CAT, TABS, OPEN, FIND, N } from './sim.js';

export const RANKS = [[0, '見習い'], [30, '駆け出しの世話係'], [80, 'なじみの世話係'], [160, '頼れる世話係'], [260, '街の顔'], [380, '名世話係'], [540, '湯けむりの主']];
export const TOP = 3, FINE = 2; // the best a building can be; the rank that allows it
// sim.js and this file use each other, so its tables are read only when they are needed
const lots = () => TABS.flatMap(t => t.slice(1)).filter(t => !['road', 'lamp', 'car'].includes(t)), rooms = () => lots().filter(t => !OPEN.has(t) && t !== 'shrine');
const HOMES = ['house', 'nagaya', 'apart'], WORKS = ['office', 'lab'];

export const newCare = () => ({ pt: 0, done: {}, ask: null, next: 0, favours: 0, ups: 0, pets: 0, good: 0, great: 0, calm: 0, aims: {}, clear: 0 });
export const rankOf = T => { let i = 0; while (RANKS[i + 1] && T.care.pt >= RANKS[i + 1][0]) i++; return i; };

// ---- making a building better
export const lvOf = b => b.lv || 1;
export const canUp = t => !OPEN.has(t) && !['road', 'lamp', 'car', 'erase'].includes(t);
export const pace = b => 1 + .3 * (lvOf(b) - 1) + (b.st ? .25 : 0) + .08 * Math.min(3, (b.gen || 1) - 1); // people are done sooner, so a seat serves more of them
export const upCost = b => CAT[b.t].cost * (lvOf(b) === 1 ? 2 : 5);
export const upWhat = t => HOMES.includes(t) ? '暮らす人の気分がよくなります。' : t === 'office' ? '働く人の稼ぎが増えます。' : t === 'lab' ? '調べものが早く進みます。' : t === 'school' ? '通う子どもの楽しみが増えます。' : '早く満たされて、席が空きやすくなります。';
export const upBad = (T, b) => lvOf(b) >= TOP ? 'これ以上は改装できません' : lvOf(b) === TOP - 1 && rankOf(T) < FINE ? `段位「${RANKS[FINE][1]}」から` : T.money < upCost(b) ? '予算が足りません' : '';
export const upgrade = (T, b) => {
  if (!canUp(b.t) || upBad(T, b)) return false;
  const c = upCost(b); T.money -= c; b.paid = (b.paid || 0) + c; b.lv = lvOf(b) + 1; T.care.ups++; T.care.pt++; T.greens(); return true;
};

// ---- things done, once each
const list = T => [...T.B.values()], count = (T, t) => list(T).filter(b => b.t === t).length, lamps = T => T.cells.filter(c => c?.lamp).length;
const pairs = T => { let n = 0; for (const p of T.P) for (const k in p.fam || {}) if (p.fam[k] >= 5 && +k > p.id && T.P.some(q => q.id === +k)) n++; return n; };
const told = T => Object.values(T.tales || {}).filter(x => x.ch >= 4).length;
export const DEEDS = [
  ['街', [
    ['pop1', 'にぎやかな通り', '人口を30人にする', 30, T => T.maxPop, 10],
    ['pop2', '湯のまち', '人口を80人にする', 80, T => T.maxPop, 20],
    ['pop3', '百五十の暮らし', '人口を150人にする', 150, T => T.maxPop, 30],
    ['kinds', 'なんでもある街', '建物と緑を全種類そろえる', () => lots().length, T => lots().filter(t => count(T, t)).length, 20],
    ['green', '木かげの街', '緑を30か所に置く', 30, T => list(T).filter(b => OPEN.has(b.t) && b.t !== 'ashiyu' && b.t !== 'clock').length, 10],
    ['way1', '名のある通り', '名前のある通りを作る', 1, T => Object.keys(T.known).length, 10],
    ['way2', '通りの名人', '名前のある通りを6種類作る', 6, T => Object.keys(T.known).length, 30],
    ['lamps', '夜道のあかり', '街灯を30本立てる', 30, lamps, 10],
    ['cars', '小さな渋滞', '車を10台置く', 10, T => T.cars.length, 10],
    ['money', '大きな貯金箱', '予算を20,000万までためる', 20000, T => T.money, 10],
    ['days', 'ひと月の世話', '30日目をむかえる', 30, T => T.day, 20]]],
  ['暮らし', [
    ['good', 'いい一日', '人口30人以上で、満足度80以上の時間を合計24時間にする', 24, T => T.care.good, 20],
    ['great', '極楽', '人口80人以上で、満足度80以上の時間を合計120時間にする', 120, T => T.care.great, 40],
    ['calm', 'だれも去らない', '人口10人以上で、10日のあいだ、だれもいなくならない', 240, T => T.care.calm, 20],
    ['up1', '手を入れる', '改装を5回する', 5, T => T.care.ups, 10],
    ['up2', '改装名人', '改装を40回する', 40, T => T.care.ups, 20],
    ['fest', '催しの季節', '催しを5回ひらく', 5, T => T.life.fests, 10],
    ['fine', '一流の街', '最高の建物を10軒にする', 10, T => list(T).filter(b => lvOf(b) >= TOP).length, 30]]],
  ['ひとと動物', [
    ['met1', '顔なじみ', '10人に声をかける', 10, T => T.P.filter(p => p.met).length, 10],
    ['met2', '街じゅう知り合い', '40人に声をかける', 40, T => T.P.filter(p => p.met).length, 20],
    ['tale1', '聞き上手', '話をひとつ、最後まで聞く', 1, told, 10],
    ['tale2', '語り部', '話を7つ、最後まで聞く', 7, told, 30],
    ['pairs', '湯の縁', '仲のいい二人を20組にする', 20, pairs, 20],
    ['fond', '動物の友だち', '3匹に、とてもなつかれる', 3, T => Object.values(T.fond || {}).filter(n => n > 9).length, 20],
    ['book', '街の年表', '住人の節目を20回見守る', 20, T => ['grow', 'pair', 'child', 'elder', 'leave'].reduce((a, k) => a + (T.folk.n[k] || 0), 0), 20],
    ['heir', '三代目', '店を3回、つぎの人に継いでもらう', 3, T => T.folk.n.heir || 0, 20],
    ['rooms', 'おじゃまします', '歩いて、すべての種類の建物に入る', () => rooms().length, T => rooms().filter(t => T.been?.[t]).length, 20]]],
  ['頼みごとと謎', [
    ['fav1', '頼まれごと', '頼みごとを3つかなえる', 3, T => T.care.favours, 10],
    ['fav2', '街の便利屋', '頼みごとを15かなえる', 15, T => T.care.favours, 30],
    ['fav3', '頼みの綱', '頼みごとを40かなえる', 40, T => T.care.favours, 50],
    ['seam', 'ほころび直し', '世界のほころびを10か所かたづける', 10, T => T.life.fixed, 20],
    ['find1', '疑う人たち', '街の人が、世界の秘密に3つ気づく', 3, T => T.found.length, 10],
    ['find2', '箱の中の箱', '街の人が、すべての秘密に気づく', () => FIND.length, T => T.found.length, 20],
    ['box', '箱の世話係', '箱の中の街を、いちばん大きな段階にする', 3, T => T.box.lv, 30],
    ['test', '仮説をためす', '研究所で、3種類の実験をする', 3, T => Object.keys(T.tests.done).length, 20],
    ['dial', '世界の作り手', '世界の設定を変える', 1, T => T.world.n, 10],
    ['ended', '外からの目', '街を、外側から見る', 1, T => T.ended ? 1 : 0, 20]]]];
const ALL = DEEDS.flatMap(g => g[1]);
export const goalOf = d => typeof d[3] === 'function' ? d[3]() : d[3];
export const prize = pt => pt * 30; // a deed worth 10 also brings 300

// ---- what it takes to finish the game. Each stays done once done, so nothing already earned is lost
export const AIMS = [
  ['secret', '世界の秘密を、すべて見つける', () => FIND.length, T => T.found.length],
  ['pop', '人口を100人にする', () => 100, T => T.maxPop],
  ['great', '人口80人以上で、満足度80以上の時間を合計24時間にする', () => 24, T => T.care.great],
  ['fine', '★★の建物を10軒にする', () => 10, T => list(T).filter(b => lvOf(b) >= TOP).length],
  ['rank', `段位を「${RANKS[5][1]}」にする`, () => RANKS[5][0], T => T.care.pt]];
export const aimsOf = T => AIMS.map(([id, s, w, v]) => ({ id, s, w: w(), v: Math.min(w(), v(T)), ok: T.care.aims[id] || 0 }));
export const allDone = T => AIMS.every(a => T.care.aims[a[0]]);

// ---- one favour at a time, a new one each morning
const NEED = { food: ['おなか', 'おなかをすかせた人が多い気がします。食べる場所を見てもらえませんか。', 'おなかすいたって、みんな言ってるよ。'], bath: ['お風呂', 'もっとみんながお風呂に入れるといいのですが。', 'おふろ、もっと入りたいな。'], fun: ['楽しみ', 'みんなが楽しめるものを、増やしてもらえませんか。', 'もっとあそびたいな。'] };
const avg = (T, k) => T.P.length ? T.P.reduce((a, p) => a + p[k], 0) / T.P.length : 0, levels = (T, t) => list(T).reduce((a, b) => a + (b.t === t ? lvOf(b) - 1 : 0), 0);
export const askNow = T => { // how far the favour has come -> [now, wanted]
  const a = T.care.ask; if (!a) return [0, 1];
  return [a.k === 'build' ? count(T, a.t) - a.base : a.k === 'lamp' ? lamps(T) - a.base : a.k === 'up' ? levels(T, a.t) - a.base : a.k === 'pet' ? T.care.pets - a.base : a.k === 'visit' ? a.ok ? 1 : 0 : Math.floor(avg(T, a.t)), a.n];
};
const room = (T, t) => { for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let ok = true; for (let j = 0; j < T.size(t); j++) for (let i = 0; i < T.size(t); i++) if (!T.open(x + i, y + j) || T.at(x + i, y + j)) ok = false; if (ok) return true; } return false; };
const invent = T => {
  const p = T.pick(T.P), kid = p.kind === 1, o = [], add = (k, t, n, base, does, s, pay) => o.push({ k, t, n, base, does, s, pay });
  const free = lots().filter(t => !HOMES.includes(t) && !WORKS.includes(t) && T.unlocked(t) && room(T, t));
  if (free.length) { free.sort((a, b) => count(T, a) - count(T, b)); const t = free[Math.floor(T.rnd() * Math.min(5, free.length))], n = CAT[t].cost < 50 ? 3 : 1, nm = CAT[t].name; add('build', t, n, count(T, t), `${nm}を${n > 1 ? n + 'か所に' : 'ひとつ'}増やす`, kid ? `${nm}が、もっとあったらいいな。` : `近くに${nm}が増えると、うれしいのですが。`, CAT[t].cost * n + 100); }
  if (T.cells.filter(c => c?.t === 'road' && !c.lamp).length >= 12) add('lamp', 'lamp', 4, lamps(T), '街灯を4本立てる', kid ? 'よる、くらくて、ちょっとこわいの。' : '夜道が少し暗いので、街灯を増やしてもらえませんか。', 200);
  const old = list(T).filter(b => canUp(b.t) && lvOf(b) === 1 && T.money + (T.income || 0) * 24 > upCost(b)); if (old.length) { const t = T.pick(old).t, nm = CAT[t].name; add('up', t, 1, levels(T, t), `${nm}を1回、改装する`, kid ? `${nm}、もっとすてきにして。` : `${nm}が、少し古くなってきました。改装をお願いできませんか。`, CAT[t].cost * 2 + 100); }
  const q = T.pick(T.P.filter(x => x !== p)); if (q) add('visit', 0, 1, 0, `${q.name}さんに会って、何か聞く`, kid ? `${q.name}さんに、会ってきてほしいの。` : `${q.name}さんの様子を、見てきてもらえませんか。`, 200), o.at(-1).to = q.id;
  add('pet', 0, 3, T.care.pets, '動物と3回ふれあう', kid ? 'どうぶつと、あそんであげて。' : '動物たちが、かまってほしそうにしています。', 200);
  for (const k in NEED) { const v = avg(T, k); if (v < 66) add('need', k, Math.ceil(v) + 5, 0, `みんなの「${NEED[k][0]}」を、平均${Math.ceil(v) + 5}にする`, NEED[k][kid ? 2 : 1], 400); }
  const fresh = o.filter(a => a.k !== T.care.last), a = T.pick(fresh.length ? fresh : o); a.name = p.name; a.pay = Math.round(Math.max(a.pay, (T.income || 0) * 4) / 10) * 10; a.until = T.t + 72; return a;
};
const tomorrow = T => T.day * 24 + 7;
export const pass = T => { const c = T.care; if (!c.ask) return; c.last = c.ask.k; c.ask = null; c.next = tomorrow(T); };
export const visited = (T, p) => { const a = T.care.ask; if (a?.k === 'visit' && a.to === p.id) a.ok = true; };

// ---- called by the town every few seconds; h is the hours gone by
export const tend = (T, h) => {
  const c = T.care, n = T.P.length, was = rankOf(T);
  if (n >= 30 && T.sat >= 80) c.good += h; if (n >= 80 && T.sat >= 80) c.great += h; c.calm = n >= 10 ? c.calm + h : 0;
  if (c.ask) {
    const a = c.ask, [v, w] = askNow(T);
    if (v >= w) { T.money += a.pay; c.pt += 5; c.favours++; pass(T); T.events.push(['favour', a]); }
    else if (T.t > a.until || a.k === 'visit' && !T.P.some(p => p.id === a.to)) pass(T);
  } else if (n >= 6 && T.t >= c.next && T.hour >= 7 && T.hour < 21) { c.ask = invent(T); T.events.push(['ask', c.ask]); }
  const got = ALL.filter(d => !c.done[d[0]] && d[4](T) >= goalOf(d));
  if (got.length) { let m = 0; for (const d of got) { c.done[d[0]] = T.day; c.pt += d[5]; m += prize(d[5]); } T.money += m; T.events.push(['deed', got.map(d => d[1]), m]); }
  const hit = AIMS.filter(a => !c.aims[a[0]] && a[3](T) >= a[2]()); if (hit.length) { for (const a of hit) c.aims[a[0]] = T.day; if (!c.clear) T.events.push(['aim', hit.map(a => a[1])]); }
  const r = rankOf(T); if (r > was) T.events.push(['rank', r]);
};
