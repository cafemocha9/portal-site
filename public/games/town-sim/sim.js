// The town itself: a self-contained simulation with no drawing in it. One hour is ten seconds.
import { thought, bond } from './talk.js';
import { newCare, tend, lvOf, pace } from './care.js';
import { newLife, tendLife, modsOf, upkeep, slots } from './life.js';
import { newFolk, tendFolk } from './folk.js';
import { survey } from './street.js';
import { newBox, tendBox } from './box.js';
import { newWorld } from './world.js';
import { newTests } from './proof.js';
export const C = 5, N = 22, HOUR = 10, TAU = Math.PI * 2;
export const CAT = {
  road: { name: '道', cost: 5, pop: 0, about: '人は歩道、車は車道を通ります。なぞると続けて敷けます。' },
  house: { name: '家', cost: 120, pop: 0, beds: 3, about: '3人が暮らせます。' },
  apart: { name: 'アパート', cost: 420, pop: 12, beds: 9, about: '9人が暮らせます。' },
  office: { name: 'ビル', cost: 480, pop: 0, about: '12人が働けます。' },
  ramen: { name: '食堂', cost: 180, pop: 0, about: 'おなかがよく満たされます。席は6つ。' },
  shop: { name: '商店', cost: 150, pop: 8, about: '手早く食べ物が買えます。' },
  cafe: { name: '喫茶店', cost: 160, pop: 8, about: 'くつろげて、少しおなかも満たされます。' },
  sento: { name: '銭湯', cost: 700, pop: 14, size: 2, about: 'お風呂と、ひと休み。土地を2×2使います。' },
  park: { name: '公園', cost: 100, pop: 0, about: '遊べます。近くの家は緑で気分がよくなります。' },
  grove: { name: '木立', cost: 30, pop: 0, about: '近くの家の気分がよくなります。' },
  lamp: { name: '街灯', cost: 15, pop: 0, about: '道の上に立てます。夜道が明るくなります。' },
  car: { name: '車', cost: 90, pop: 0, about: '道に置くと、近くの住人が遠出に使います。' },
  lab: { name: '研究所', cost: 600, pop: 16, size: 2, about: '気づいた人たちが、この世界を調べます。土地を2×2使います。' },
  bakery: { name: 'パン屋', cost: 170, pop: 10, about: '焼きたてのパンが買えます。朝から人が来ます。' },
  books: { name: '本屋', cost: 160, pop: 10, about: '本を選んだり読んだり、静かに楽しめます。' },
  flower: { name: '花屋', cost: 140, pop: 12, about: '花を選んで楽しめます。近くの家の気分もよくなります。' },
  shrine: { name: '神社', cost: 220, pop: 14, about: 'お参りができます。お年寄りに人気で、緑にも数えます。' },
  school: { name: '学校', cost: 560, pop: 18, size: 2, about: '子どもが朝から8人通えます。土地を2×2使います。' },
  cinema: { name: '映画館', cost: 340, pop: 24, about: 'たっぷり楽しめます。席は6つ。' },
  sakura: { name: '桜', cost: 45, pop: 0, about: '木立より少し高く、近くの家の気分がよくなります。通り抜けられます。' },
  bed: { name: '花壇', cost: 25, pop: 0, about: '安く置けて、近くの家の気分が少しよくなります。' },
  pond: { name: '池', cost: 90, pop: 0, about: '鯉と赤い橋のある池です。3人が休めます。' },
  bamboo: { name: '竹林', cost: 35, pop: 0, about: '近くの家の気分がよくなります。' },
  field: { name: '畑', cost: 60, pop: 0, about: '2人が畑仕事を楽しめて、少しおなかも満たされます。' },
  nagaya: { name: '長屋', cost: 230, pop: 10, beds: 5, about: '5人がひとつ屋根の下で暮らせます。' },
  sushi: { name: '寿司屋', cost: 260, pop: 16, about: 'おなかがよく満たされて、少し楽しめます。席は6つ。' },
  dagashi: { name: '駄菓子屋', cost: 120, pop: 12, about: '楽しめて、少しおなかも満たされます。子どもに人気です。' },
  ashiyu: { name: '足湯', cost: 160, pop: 8, about: '1×1の土地に置けるお湯です。6人が、軽くお風呂を済ませられます。' },
  arcade: { name: 'ゲームセンター', cost: 320, pop: 28, about: 'たっぷり楽しめます。夜もにぎやかです。' },
  clock: { name: '時計台', cost: 240, pop: 20, about: '待ち合わせの場所です。6人がひと休みでき、近くの家の気分もよくなります。' },
  erase: { name: '消す', cost: 0, pop: 0, about: '建物や道を片づけます。半額が戻ります。' } };
export const TABS = [['道', 'road', 'lamp', 'car'], ['家と仕事', 'house', 'nagaya', 'apart', 'office', 'lab'], ['店', 'ramen', 'sushi', 'shop', 'bakery', 'dagashi', 'cafe', 'flower', 'books'], ['集まる', 'sento', 'ashiyu', 'school', 'shrine', 'clock', 'arcade', 'cinema'], ['緑', 'park', 'grove', 'sakura', 'bed', 'pond', 'bamboo', 'field']];
export const OPEN = new Set(['park', 'grove', 'sakura', 'bed', 'pond', 'bamboo', 'field', 'ashiyu', 'clock']); // lots without walls
const TIE = .8; // what one good friend adds, up to 6 in all
const PASS = new Set(['grove', 'sakura']), GREEN = { park: 3, grove: 1.5, sakura: 2, bed: 1, pond: 2.5, bamboo: 1.6, field: 1, flower: 1, shrine: 1.5, ashiyu: 1, clock: 1.5 }; // walked through; what each does for the homes near it
const PLAY = { dagashi: 1.15, arcade: 1.12, clock: 1.1, park: 1, cafe: 1.05, books: 1, flower: .95, pond: 1, field: .95, shrine: .9, cinema: 1.15 }, GAIN = { dagashi: 44, arcade: 48, clock: 34, park: 40, cafe: 44, books: 40, flower: 46, pond: 40, field: 34, shrine: 40, cinema: 46 }, LAST = { cinema: 2, dagashi: .8, arcade: 1.6, clock: .9, flower: .9, shrine: 1 };
export const STEPS = [[0, 10], [20, 14], [45, 18], [90, 22]]; // people -> open land
export const FIND = [
  { id: 'pop', name: 'いきなり建つ', q: '工事を見た人がいない' }, { id: 'grid', name: '四つの方角', q: '道を行く人の向きを測る' }, { id: 'sky', name: '雨の降らない空', q: '空と緑を、毎日書きとめる' },
  { id: 'edge', name: '世界のへり', q: 'まっすぐ歩き続けてみる' }, { id: 'mem', name: 'いちばん古い思い出', q: '覚えていることを、聞いて回る' }, { id: 'dice', name: 'めぐるさいころ', q: 'さいころを振り続ける' },
  { id: 'name', name: '名前の名簿', q: '街じゅうの名前を集める' }, { id: 'frame', name: '世界のコマ', q: '時計の針を、細かく測る' },
  { id: 'seen', name: '見られていない時間', q: 'だれも見ていない場所を調べる' }, { id: 'nest', name: '箱の中の街', q: '自分たちでも街を作ってみる' }];
const NEEDH = { grid: 8, sky: 10, edge: 6, mem: 14, dice: 10, name: 18, frame: 22, seen: 24, nest: 32 };
export const NAMES = 'ハル ソラ ミオ ユイ レン アオイ ナギ サチ タケ ヨシ フミ キク トモ リク ヒナ カイ ツムギ イト マサ ケン スズ ノリ シオ アキ ナツ フユ ミチ ハナ ウタ ジュン セイ コト モモ ゲン ツル トキ サク ヒロ エマ ナオ ユウ リン カズ テツ メイ チカ ヤエ タマ ロク シン'.split(' ');
export const DIR = [[0, 1], [1, 0], [0, -1], [-1, 0]]; // quarter turns: front of an unturned house looks to +z
const clamp = (x, a = 0, b = 100) => Math.min(b, Math.max(a, x)), ang = (dx, dz) => Math.atan2(dx, dz);
export const mid = c => (c - N / 2 + .5) * C, cellOf = v => Math.floor(v / C + N / 2);
// a town saved when the world was smaller sits in the middle of this one; places in metres are measured from the middle, so only the squares move
const grow = o => { const n = Math.sqrt(o.cells.length), d = (N - n) / 2; if (!d) return o; const c = Array(N * N).fill(null); o.cells.forEach((v, i) => { c[(Math.floor(i / n) + d) * N + i % n + d] = v; }); o.cells = c; for (const b of o.B) { b.x += d; b.y += d; } for (const p of o.P) if (p.act?.kind === 'edge') { p.act.x += d; p.act.y += d; } return o; };
export class Town {
  constructor(slots, seed = 20261224) {
    this.S = slots; this.seed = seed >>> 0; this.t = 8.2; this.money = 1500; this.lim = 10; this.cells = Array(N * N).fill(null); this.B = new Map(); this.P = []; this.cars = []; this.id = 1; this.sat = 60; this.events = []; this.hist = new Float64Array(36); this.witness = 0; this.found = []; this.prog = 0; this.roll = []; this.dice = 77; this.upd = [0, 0, 0, 0]; this.k = 0; this.bornT = 2; this.maxPop = 0; this.hours = 0; this.ended = 0; this.grid = 0; this.news = []; this.tales = {}; this.care = newCare(); this.life = newLife(); this.folk = newFolk(); this.box = newBox(); this.world = newWorld(); this.tests = newTests(); this.known = {}; this.streets = []; this.surveyed = -1; this.mods = modsOf(this); this.ways = new Map(); this.wayK = -1;
  }
  tell(k, w) { this.news.push([k, w, this.t]); if (this.news.length > 10) this.news.shift(); }
  rnd() { this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0; return this.seed / 4294967296; }
  pick(a) { return a[Math.floor(this.rnd() * a.length)]; }
  get hour() { return this.t % 24; }
  get day() { return Math.floor(this.t / 24) + 1; }
  open(x, y) { const m = (N - this.lim) / 2; return x >= m && y >= m && x < N - m && y < N - m; }
  at(x, y) { return x < 0 || y < 0 || x >= N || y >= N ? undefined : this.cells[y * N + x]; }
  size(t) { return CAT[t].size || 1; }
  center(b) { const s = this.size(b.t); return [(b.x + s / 2 - N / 2) * C, (b.y + s / 2 - N / 2) * C]; }
  slotPos(b, i) { const s = this.S[b.t][i], a = b.r * Math.PI / 2, [X, Z] = this.center(b), x = s[1], z = -s[2], c = Math.cos(a), n = Math.sin(a); return { x: X + x * c + z * n, z: Z - x * n + z * c, y: s[3], a: s[4] + a, pose: s[5] }; }
  doorPos(b) { return this.slotPos(b, this.S[b.t].findIndex(s => s[0] === 'door')); }
  unlocked(t) { return t === 'lab' ? this.found.includes('pop') && this.maxPop >= CAT.lab.pop : this.maxPop >= CAT[t].pop; }
  can(t, x, y, r = 0) {
    if (t === 'erase') { const c = this.at(x, y); return this.open(x, y) && (c || this.cars.some(q => !q.drv && cellOf(q.x) === x && cellOf(q.z) === y)) ? '' : 'ここには何もありません'; }
    if (this.money < CAT[t].cost) return '予算が足りません'; const s = this.size(t);
    if (t === 'lamp') { const c = this.at(x, y); return !this.open(x, y) || !c || c.t !== 'road' ? '街灯は道の上に立てます' : c.lamp ? 'もう街灯があります' : ''; }
    if (t === 'car') { const c = this.at(x, y); return !this.open(x, y) || !c || c.t !== 'road' ? '車は道の上に置きます' : this.cars.some(q => Math.hypot(q.x - mid(x), q.z - mid(y)) < 2.6) ? 'もう車があります' : ''; }
    for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) { if (!this.open(x + i, y + j)) return 'まだ使えない土地です'; if (this.at(x + i, y + j)) return 'もう何かがあります'; } return '';
  }
  face(t, x, y) { const s = this.size(t); let best = 0, bs = -1; for (let r = 0; r < 4; r++) { let sc = 0; for (const [cx, cy] of this.front(x, y, s, r)) { const c = this.at(cx, cy); if (c && c.t === 'road') sc += 2; else if (!c && this.open(cx, cy)) sc += .1; } if (sc > bs) { bs = sc; best = r; } } return best; }
  front(x, y, s, r) { const o = []; for (let i = 0; i < s; i++) o.push(r === 0 ? [x + i, y + s] : r === 1 ? [x + s, y + i] : r === 2 ? [x + i, y - 1] : [x - 1, y + i]); return o; }
  build(t, x, y, r = 0, free = false) {
    if (t === 'erase') return this.erase(x, y); if (!free) this.money -= CAT[t].cost; this.grid++;
    if (t === 'road') this.cells[y * N + x] = { t: 'road', lamp: false, born: this.t }; else if (t === 'lamp') this.at(x, y).lamp = true;
    else if (t === 'car') { const c = { id: this.id++, x: mid(x), z: mid(y), a: 0, own: 0, drv: 0, v: 0, tint: Math.floor(this.rnd() * 6), wait: 0 }; const h = this.at(x + 1, y)?.t === 'road' || this.at(x - 1, y)?.t === 'road'; if (h) { c.a = Math.PI / 2; c.z -= 1.45; } else { c.a = 0; c.x += 1.45; } this.cars.push(c); this.deal(); }
    else { const b = { id: this.id++, t, x, y, r, born: this.t, occ: this.S[t].map(() => 0), tint: Math.floor(this.rnd() * 6) }, s = this.size(t); this.B.set(b.id, b); for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) this.cells[(y + j) * N + x + i] = { t, b: b.id }; this.jobs(); }
    if (!free && !['road', 'lamp', 'car', 'grove', 'bed', 'bamboo'].includes(t)) this.tell('build', t); if (!free) this.seen(x, y, t, true); this.reroute(); return true;
  }
  erase(x, y) {
    const i = this.cars.findIndex(q => !q.drv && cellOf(q.x) === x && cellOf(q.z) === y), c = this.at(x, y); let t = 'road'; this.grid++;
    if (i >= 0) { const q = this.cars[i]; this.cars.splice(i, 1); this.P.forEach(p => { if (p.car === q.id) p.car = 0; }); this.money += CAT.car.cost / 2; this.deal(); return true; }
    if (!c) return false; if (c.t === 'road') { this.money += 2; this.cells[y * N + x] = null; }
    else { const b = this.B.get(c.b), s = this.size(b.t); t = b.t; this.money += (CAT[b.t].cost + (b.paid || 0)) / 2; for (let j = 0; j < s; j++) for (let k = 0; k < s; k++) this.cells[(b.y + j) * N + b.x + k] = null; this.B.delete(b.id); const [dx, dz] = this.center(b);
      for (const p of this.P) { if (p.act && p.act.b === b.id) { if (p.mode === 'in') { p.x = dx; p.z = dz; p.y = 0; } p.act = null; p.mode = 'idle'; p.path = null; p.wait = 1; } if (p.job === b.id) p.job = 0; if (p.home === b.id) { p.home = 0; p.bed = -1; } }
      this.houseAll(); this.jobs(); }
    if (t !== 'road' && t !== 'grove') this.tell('erase', t); this.seen(x, y, t, false); this.reroute(); return true;
  }
  reroute() { for (const p of this.P) if (p.mode === 'walk' && p.act) this.route(p); }
  seen(x, y, t, up) { // someone near sees a thing appear out of nothing
    if (t === 'lamp' || t === 'car') return; const X = mid(x), Z = mid(y); let n = 0;
    for (const p of this.P) if (!(p.mode === 'in' && p.act.kind === 'sleep') && Math.hypot(p.x - X, p.z - Z) < 16 && n < 4) { p.awe = clamp(p.awe + (t === 'road' ? 5 : 16)); p.gasp = 2.2; p.look = [X, Z]; if (p.saw === undefined || t !== 'road') p.saw = [up ? CAT[t].name : CAT[t].name, up, this.t]; if (t !== 'road') { n++; this.witness++; } }
    if (n) this.events.push(['gasp', X, Z]); if (this.witness >= 14 && !this.found.includes('pop') && this.P.length >= 12 && this.hours > 12) this.find('pop');
  }
  find(id) { if (this.found.includes(id)) return; this.found.push(id); this.prog = 0; this.events.push(['find', id]); for (const p of this.P) p.awe = clamp(p.awe + 6); }
  // ---- homes, work, cars
  beds() { const o = []; for (const b of this.B.values()) if (CAT[b.t].beds) this.S[b.t].forEach((s, i) => { if (s[0] === 'bed' && !this.P.some(p => p.home === b.id && p.bed === i)) o.push([b, i]); }); return o; }
  houseAll() { for (const p of this.P) if (!p.home) { const f = this.beds()[0]; if (f) { p.home = f[0].id; p.bed = f[1]; } } }
  jobs() {
    const open = []; for (const b of this.B.values()) { if (b.t === 'sento') continue; let n = this.S[b.t].filter(s => s[0] === 'desk' || s[0] === 'job').length - this.P.filter(p => p.job === b.id).length; while (n-- > 0) open.push(b); }
    open.sort((a, b) => (b.t === 'lab') - (a.t === 'lab')); const want = this.P.filter(p => !p.job && p.kind === 0);
    const labs = open.filter(b => b.t === 'lab'); if (labs.length) { const c = this.P.filter(p => p.kind === 0 && this.B.get(p.job)?.t !== 'lab').sort((a, b) => b.awe - a.awe); while (labs.length && c.length) { const p = c.shift(), b = labs.shift(); p.job = b.id; p.worked = -1; } }
    const rest = open.filter(b => b.t !== 'lab'); for (const p of want.filter(p => !p.job)) { if (!rest.length) break; const h = this.B.get(p.home) || { x: N / 2, y: N / 2 }; let k = 0, bd = 1e9; rest.forEach((b, i) => { const d = Math.abs(b.x - h.x) + Math.abs(b.y - h.y); if (d < bd) { bd = d; k = i; } }); p.job = rest[k].id; rest.splice(k, 1); }
  }
  deal() { for (const c of this.cars) if (!c.own) { let b = null, bd = 1e9; for (const p of this.P) if (!p.car && p.kind !== 1 && p.home) { const h = this.B.get(p.home), d = Math.hypot(mid(h.x) - c.x, mid(h.y) - c.z) - (p.job ? 8 : 0); if (d < bd) { bd = d; b = p; } } if (b) { c.own = b.id; b.car = c.id; } } }
  arrive(first = false, born = 0) { // born: a child of the town, who comes from nowhere else
    const f = this.beds(); if (!f.length) return null; const [b, i] = f[Math.floor(this.rnd() * f.length)], q = this.rnd(), d = this.doorPos(b), used = new Set(this.P.map(p => p.name)), free = NAMES.filter(n => !used.has(n) && n !== this.folk.last);
    const p = { id: this.id++, name: free.length ? this.pick(free) : this.pick(NAMES) + (this.id % 90 + 10), kind: born ? 1 : this.P.length < 4 ? 0 : q < .18 ? 1 : q < .32 ? 2 : 0, hair: Math.floor(this.rnd() * 3), hc: Math.floor(this.rnd() * 5), cc: Math.floor(this.rnd() * 10), hat: this.rnd() < .10, spec: this.rnd() < .16, side: this.rnd() < .5 ? 1 : -1, off: this.rnd() * .5 - .25, x: d.x, z: d.z, y: 0, a: d.a, rest: 60 + this.rnd() * 30, food: 45 + this.rnd() * 40, bath: 40 + this.rnd() * 45, fun: 45 + this.rnd() * 40, sat: 62, home: b.id, bed: i, job: 0, car: 0, awe: 0, act: null, mode: 'idle', path: null, i: 0, wait: this.rnd() * 2, worked: -1, gripe: {}, born: this.t, gasp: 0, acc: 0, vis: true, pop: 0, low: 0 };
    this.P.push(p); this.maxPop = Math.max(this.maxPop, this.P.length); this.jobs(); this.deal(); if (!first && !born) { this.events.push(['arrive', p]); this.tell('come', p.name); } this.widen(); return p;
  }
  widen() { const l = STEPS.filter(s => this.maxPop >= s[0]).pop()[1]; if (l > this.lim) { this.lim = l; this.events.push(['land', l]); this.grid++; } }
  // ---- finding the way
  flood(sx, sy, car = false) { // cheapest walk from one cell to every other, remembered until something is built or removed
    if (this.wayK !== this.grid) { this.ways.clear(); this.wayK = this.grid; } const s0 = sy * N + sx, key = s0 * 2 + (car ? 1 : 0), old = this.ways.get(key); if (old) return old;
    const D = new Float32Array(N * N).fill(1e9), F = new Int16Array(N * N).fill(-1), q = [s0], k = [0]; D[s0] = 0; // q and k are one heap: cells, and how far they are
    const put = (u, d) => { let i = q.length; q.push(u); k.push(d); while (i) { const p = (i - 1) >> 1; if (k[p] <= d) break; q[i] = q[p]; k[i] = k[p]; i = p; } q[i] = u; k[i] = d; };
    while (q.length) { const u = q[0], d = k[0], lu = q.pop(), ld = k.pop(), n = q.length; if (n) { let i = 0; for (;;) { let c = i * 2 + 1; if (c >= n) break; if (c + 1 < n && k[c + 1] < k[c]) c++; if (k[c] >= ld) break; q[i] = q[c]; k[i] = k[c]; i = c; } q[i] = lu; k[i] = ld; }
      if (d > D[u] + 1e-3) continue; const x = u % N, y = (u - x) / N;
      for (const [dx, dy] of DIR) { const a = x + dx, b = y + dy; if (!this.open(a, b)) continue; const c = this.cells[b * N + a]; if (c && c.t !== 'road' && (!PASS.has(c.t) || car)) continue; if (car && !c) continue; const w = c && c.t === 'road' ? 1 : 2.1, v = b * N + a; if (d + w < D[v] - 1e-3) { D[v] = d + w; F[v] = u; put(v, d + w); } } }
    const o = { D, F }; this.ways.set(key, o); return o;
  }
  gates(b) { const s = this.size(b.t), o = []; for (let k = 0; k < 4; k++) for (const [x, y] of this.front(b.x, b.y, s, (b.r + k) % 4)) { const c = this.at(x, y); if (this.open(x, y) && (!c || c.t === 'road' || c.t === 'grove')) o.push([x, y, k]); } return o; }
  gate(b, D) { let g = null, bd = 1e8; const d = this.doorPos(b), dx = cellOf(d.x + DIR[b.r][0]), dy = cellOf(d.z + DIR[b.r][1]); for (const [x, y, k] of this.gates(b)) { const v = D[y * N + x] + (k ? 2.5 : 0) + (x === dx && y === dy ? 0 : .4); if (v < bd) { bd = v; g = [x, y]; } } return g && [g, bd]; }
  trail(F, x, y) { const o = []; let u = y * N + x; while (u >= 0) { o.push([u % N, Math.floor(u / N)]); u = F[u]; } return o.reverse(); }
  walkLine(cs, side, off) { // the same side of the street all the way
    const o = [], q = 2.12 + off * .5; for (let i = 0; i < cs.length; i++) { const [x, y] = cs[i], a = i ? [x - cs[i - 1][0], y - cs[i - 1][1]] : null, b = i < cs.length - 1 ? [cs[i + 1][0] - x, cs[i + 1][1] - y] : null, d1 = a || b, d2 = b || a; if (!d1) continue; const road = this.at(x, y)?.t === 'road', w = road ? q : .9 + off; const px = -d1[1] * side, pz = d1[0] * side, rx = -d2[1] * side, rz = d2[0] * side; if (d1[0] === d2[0] && d1[1] === d2[1]) o.push([mid(x) + px * w, mid(y) + pz * w]); else o.push([mid(x) + (px + rx) * w, mid(y) + (pz + rz) * w]); }
    return o;
  }
  driveLine(cs) { const o = [], q = .52; for (let i = 0; i < cs.length; i++) { const [x, y] = cs[i], a = i ? [x - cs[i - 1][0], y - cs[i - 1][1]] : null, b = i < cs.length - 1 ? [cs[i + 1][0] - x, cs[i + 1][1] - y] : null, d1 = a || b, d2 = b || a; if (!d1) continue; const l = d => [d[1] * q, -d[0] * q], p = l(d1), r = l(d2), X = mid(x), Z = mid(y); // keep left
      if (d1[0] === d2[0] && d1[1] === d2[1]) o.push([X + p[0], Z + p[1]]); else { const e = 1.5; for (let k = 0; k <= 4; k++) { const t = k / 4, u = 1 - t, A = [X + p[0] - d1[0] * e, Z + p[1] - d1[1] * e], M = [X + p[0] + r[0], Z + p[1] + r[1]], E = [X + r[0] + d2[0] * e, Z + r[1] + d2[1] * e]; o.push([u * u * A[0] + 2 * u * t * M[0] + t * t * E[0], u * u * A[1] + 2 * u * t * M[1] + t * t * E[1]]); } } } return o; }
  spot(p) { let x = clamp(cellOf(p.x), 0, N - 1), y = clamp(cellOf(p.z), 0, N - 1); return [x, y]; }
  from(p) { const b = p.mode === 'in' && p.act ? this.B.get(p.act.b) : null; if (b) { const [cx, cz] = this.center(b), d = this.doorPos(b), g = this.gates(b); if (!g.length) return this.spot(p); const dx = cellOf(d.x + DIR[b.r][0]), dy = cellOf(d.z + DIR[b.r][1]); return g.find(q => q[0] === dx && q[1] === dy) || g[0]; } const [x, y] = this.spot(p), c = this.at(x, y); if (c && c.b && !PASS.has(c.t)) { const g = this.gates(this.B.get(c.b)); if (g.length) return g[0]; } return [x, y]; }
  route(p) { // from where p stands to the chosen place
    const a = p.act, b = this.B.get(a.b), s = this.spot(p), c = this.at(...s), st = c && c.b && !PASS.has(c.t) ? this.gates(this.B.get(c.b))[0] || s : s, { D, F } = this.flood(st[0], st[1]); let line;
    if (a.kind === 'edge') line = this.walkLine(this.trail(F, a.x, a.y), p.side, p.off).concat([a.to]); else { const g = this.gate(b, D); if (!g) { p.act = null; p.mode = 'idle'; p.wait = 3; this.free(p, a); p.gripe.way = this.t; return; } const d = this.doorPos(b), cs = this.trail(F, ...g[0]); line = (cs.length > 1 ? this.walkLine(cs, p.side, p.off) : []).concat([[d.x, d.z]]); }
    p.path = line; p.i = 0; p.mode = 'walk';
  }
  free(p, a) { const b = a && this.B.get(a.b); if (b && a.slot >= 0 && b.occ[a.slot] === p.id) b.occ[a.slot] = 0; }
  // ---- deciding
  choose(p) {
    const h = this.hour, home = this.B.get(p.home), [sx, sy] = this.from(p), { D } = this.flood(sx, sy), was = p.act; let best = null;
    const go = (b, kinds, kind, dur, v) => { let i = -1; const s = this.S[b.t]; for (let k = 0; k < s.length; k++) { const j = (k + p.id) % s.length; if (kinds.includes(s[j][0]) && !b.occ[j]) { i = j; break; } } if (i < 0) return 'full'; const g = was && was.b === b.id && p.mode === 'in' ? [0, 0] : this.gate(b, D); if (!g) return 'far'; const d = g[1], score = v - d * 1.3 / this.mods.walk; if (!best || score > best.score) best = { score, d, b: b.id, slot: i, kind, dur: kind === 'eat' || kind === 'buy' || kind === 'bath' || kind === b.t ? dur / pace(b) : dur }; return ''; };
    const job = this.B.get(p.job), late = h >= 21.5 || h < 5.5;
    if (p.leave && this.t >= p.leave) this.explore(p, D, m => best = m);
    if (best) { /* setting off: nothing else matters now */ } else if (home && (p.rest < 16 || late && p.rest < 82)) { best = { score: 99, b: home.id, slot: p.bed, kind: 'sleep', dur: 9, d: this.gate(home, D)?.[1] ?? 0 }; }
    else if (job && !this.mods.off && p.worked !== this.day && h > 7.5 && h < (job.t === 'lab' ? 17 : 14.5) && p.food > 12) { const r = go(job, ['desk', 'job'], 'work', job.t === 'lab' ? 8.5 : Math.max(3, this.mods.end - h), 90); if (!r) p.worked = this.day; }
    else if (p.kind === 1 && p.studied !== this.day && h > 7.2 && h < 12 && p.food > 12) { for (const b of this.B.values()) if (b.t === 'school') go(b, ['study'], 'study', Math.max(2, 14.5 - h), 90); if (best) p.studied = this.day; }
    if (!best && job && job.t === 'lab' && !this.mods.off && this.goal() === 'edge' && this.prog >= NEEDH.edge * .4 && !this.P.some(q => q.act?.kind === 'edge') && h > 6 && h < 19) this.explore(p, D, m => best = m);
    if (!best) {
      let any = { food: 0, bath: 0, fun: 0 }, full = { food: 0, bath: 0, fun: 0 }; const T = (k, r) => { any[k]++; if (r === 'full') full[k]++; }, U = k => (100 - p[k]);
      for (const b of this.B.values()) { if (p.food < 68) { if (b.t === 'ramen') T('food', go(b, ['eat'], 'eat', 1.1, U('food') * 1.25)); if (b.t === 'sushi') T('food', go(b, ['sushi'], 'sushi', 1.2, U('food') * (1.2 + (p.id % 3) * .06))); if (b.t === 'shop' || b.t === 'bakery') T('food', go(b, ['shop'], 'buy', .6, U('food') * (b.t === 'bakery' && h < 11 ? 1.2 : 1.05))); } if (p.bath < 66 && b.t === 'sento') T('bath', go(b, p.id % 4 === 0 ? ['wash', 'bath'] : ['bath'], 'bath', 1.4, U('bath') * 1.2)); if (p.bath < 66 && b.t === 'ashiyu') T('bath', go(b, ['ashiyu'], 'ashiyu', 1, U('bath') * 1.05)); if (p.fun < 74 && PLAY[b.t]) T('fun', go(b, [b.t], b.t, LAST[b.t] || 1.5, U('fun') * (PLAY[b.t] + (b.t === 'shrine' && p.kind === 2 || b.t === 'dagashi' && p.kind === 1 ? .45 : 0) + (p.id * 7 + b.t.charCodeAt(1) * 3) % 5 * .07))); }
      for (const k of ['food', 'bath', 'fun']) if (p[k] < 45) { if (!any[k]) p.gripe['no' + k] = this.t; else if (full[k] === any[k]) p.gripe['full' + k] = this.t; else if (best && best.d > 9 * this.mods.walk) p.gripe['far' + k] = this.t; }
      if (home && p.food < 42 && (!best || best.score < 30)) go(home, ['sit'], 'cook', 1, U('food') * .7); if (home && p.bath < 25 && !any.bath) go(home, ['sit'], 'shower', .7, 60);
      if (!best && home) { const pk = [...this.B.values()].filter(b => ['park', 'sento', 'pond', 'shrine'].includes(b.t)); if (pk.length && this.rnd() < .5) go(this.pick(pk), ['park', 'rest', 'pond', 'shrine'], 'stroll', 1, 30); if (!best) go(home, ['sit'], 'home', 1.2, 20); if (!best) best = { b: home.id, slot: p.bed, kind: 'home', dur: 1.2, d: 0 }; }
    }
    if (!best) { p.wait = 4; return; } const same = was && was.b === best.b && p.mode === 'in'; if (was) this.free(p, was); if (best.kind !== 'edge' && best.slot >= 0) this.B.get(best.b).occ[best.slot] = p.id; best.trip = best.d; p.far = best.d; p.act = best; p.act.t = 0;
    if (same) { this.enter(p, true); return; } if (p.mode === 'in') { const b = this.B.get(was.b); this.events.push(['leave', p]); if (b) { const d = this.doorPos(b); p.fx = p.x; p.fy = p.y; p.fz = p.z; p.x = d.x; p.z = d.z; p.y = 0; p.pop = 1; p.a = d.a; } }
    const car = this.cars.find(c => c.id === p.car && !c.drv); if (car && best.kind !== 'edge' && best.d > 4.5 && Math.hypot(car.x - p.x, car.z - p.z) < 13 && this.drive(p, car)) return; this.route(p);
  }
  explore(p, D, set) { const m = (N - this.lim) / 2, e = []; for (let y = m; y < N - m; y++) for (let x = m; x < N - m; x++) if ((x === m || y === m || x === N - m - 1 || y === N - m - 1) && D[y * N + x] < 1e8) e.push([x, y, D[y * N + x]]); if (!e.length) return; const q = p.leave ? e.reduce((a, b) => b[2] < a[2] ? b : a) : this.pick(e), dx = q[0] === m ? -1 : q[0] === N - m - 1 ? 1 : 0, dy = dx ? 0 : q[1] === m ? -1 : 1; set({ score: 50, b: p.job, slot: -1, kind: 'edge', dur: 1.2, d: q[2], x: q[0], y: q[1], to: [mid(q[0]) + dx * 2.2, mid(q[1]) + dy * 2.2], out: ang(dx, dy) }); }
  drive(p, car) {
    const b = this.B.get(p.act.b), s = this.spot(car), { D, F } = this.flood(s[0], s[1], true); if (this.at(...s)?.t !== 'road') return false; let g = null, bd = 1e8; for (const [x, y] of this.gates(b)) if (this.at(x, y)?.t === 'road' && D[y * N + x] < bd) { bd = D[y * N + x]; g = [x, y]; } if (!g || bd < 2) return false;
    const cs = this.trail(F, ...g); car.line = this.driveLine(cs); car.i = 0; const l = cs.length, d = [cs[l - 1][0] - cs[l - 2][0], cs[l - 1][1] - cs[l - 2][1]]; car.end = [mid(g[0]) + d[1] * 1.45, mid(g[1]) - d[0] * 1.45]; car.endA = ang(d[0], d[1]); p.path = [[car.x, car.z]]; p.i = 0; p.mode = 'toCar'; car.drv = p.id; return true;
  }
  enter(p, still = false) { const a = p.act, s = this.slotPos(this.B.get(a.b), Math.max(0, a.slot)); if (!still) { p.fx = p.x; p.fz = p.z; p.fy = 0; p.pop = 1; } p.mode = 'in'; p.x = s.x; p.z = s.z; p.y = s.y; p.a = s.a; p.pose = s.pose; p.a0 = s.a; a.t = 0; if (!still) { (p.log ||= []).push([a.kind, this.t]); if (p.log.length > 6) p.log.shift(); } p.path = null; }
  goal() { return this.found.includes('pop') ? (FIND.find(f => !this.found.includes(f.id)) || {}).id : null; }
  staff() { return this.P.filter(p => p.mode === 'in' && p.act.kind === 'work' && this.B.get(p.act.b)?.t === 'lab').length; }
  think(p, dt) { // one person for dt seconds
    const h = dt / HOUR, zz = p.mode === 'in' && p.act.kind === 'sleep', a = p.act; p.rest -= zz ? 0 : 4.6 * h; p.food -= (zz ? 2.6 : 6.2) * h; p.bath -= (zz ? 1.6 : 3.9) * h; p.fun -= (zz ? 1 : 4.2) * h; const M = this.mods; if (!zz) { p.food += M.eat * h; p.bath += M.wet * h; p.fun += M.joy * h; if (M.lunch && p.mode === 'in' && a.kind === 'work') p.food += M.lunch * h; } p.gasp = Math.max(0, p.gasp - dt); p.chat = Math.max(0, (p.chat || 0) - dt); const busy = p.chat > 0;
    if (p.mode === 'idle') { p.wait -= dt; if (p.wait <= 0) this.choose(p); }
    else if (p.mode === 'in') { a.t += h; const k = a.kind, q = this.B.get(a.b), f = q && (k === 'eat' || k === 'buy' || k === 'bath' || k === 'study' || k === q.t) ? pace(q) : 1, up = (n, v) => { p[n] += v * h * f * (v > 0 && n === 'bath' ? M.bath : n === 'fun' ? M.fun : n === 'rest' && k === 'sleep' ? M.sleep : 1); }; if (k === 'sleep') up('rest', 13); else if (k === 'eat') up('food', 80); else if (k === 'buy') up('food', 80); else if (k === 'sushi') { up('food', 76); up('fun', 8); } else if (k === 'ashiyu') { up('bath', 48); up('fun', 12); up('rest', 5); } else if (k === 'cook') up('food', 42); else if (k === 'bath') { up('bath', 75); up('fun', 14); up('rest', 5); } else if (k === 'shower') up('bath', 45); else if (GAIN[k]) { up('fun', GAIN[k]); if (k === 'cafe' || k === 'field' || k === 'dagashi') up('food', 12); if (k === 'shrine' || k === 'books') up('rest', 3); } else if (k === 'study') up('fun', 9); else if (k === 'stroll') up('fun', 24); else if (k === 'home') { up('rest', 5); up('fun', 6); } 
      if (!busy && a.t > a.dur || k === 'sleep' && p.rest > 97 && this.hour > 5.4 && this.hour < 21) this.choose(p); }
    else if (p.mode === 'walk' || p.mode === 'toCar') { if (p.gasp > 0) { if (p.look) p.a = ang(p.look[0] - p.x, p.look[1] - p.z); } else if (busy && p.mode === 'walk') { if (p.to) p.a = ang(p.to[0] - p.x, p.to[1] - p.z); } else this.go(p, dt * M.walk * (p.kind === 1 ? 2.3 : p.kind === 2 ? 1.9 : 2.6)); }
    else if (p.mode === 'stand') { a.t += h; if (a.t > a.dur) { if (p.leave) { p.out = 1; a.t = 0; } else { this.edges = (this.edges || 0) + 1; p.act = null; p.mode = 'idle'; p.wait = 0; } } }
    for (const k of ['rest', 'food', 'bath', 'fun']) p[k] = clamp(p[k]);
    let g = 0; const f = this.feel(p); for (const k in f) g += f[k]; g = clamp(g); p.sat += (g - p.sat) * (1 - Math.exp(-h * (g > p.sat ? .6 : .3))); p.low = p.sat < 22 ? p.low + h : 0; // a good day is noticed sooner than a bad one
  }
  feel(p) { // what one person's contentment is made of; the parts add up to it
    const m = v => Math.min(100, v * 1.3 + 5), hm = this.B.get(p.home), w = p.kind === 0 ? p.job ? clamp(100 - Math.max(0, (p.far || 0) / this.mods.walk - 7) * 3, 50) : 32 : p.kind === 1 && this.day - (p.studied || -9) < 2 ? 100 : 82; let c = 0; for (const k in p.gripe) if (this.t - p.gripe[k] < 5) c += k.startsWith('far') ? 2 : 4;
    return { rest: .2 * m(p.rest), food: .22 * m(p.food), bath: .2 * m(p.bath), fun: .18 * m(p.fun), work: .2 * w, home: hm ? (hm.green || 0) + (hm.by ? 3 : 0) + this.mods.home : -25, tie: p.tie || 0, gripe: -Math.min(10, c) };
  }
  go(p, s) { // walk s metres along the line
    while (s > 0 && p.path && p.i < p.path.length) { const [x, z] = p.path[p.i], dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); if (d > .02) { const a = ang(dx, dz); p.a = a; const m = Math.min(d, s); if (p.mode === 'walk' && m > 0) this.hist[Math.round(((a % TAU + TAU) % TAU) / TAU * 36) % 36] += m; } if (d <= s) { p.x = x; p.z = z; s -= d; p.i++; } else { p.x += dx / d * s; p.z += dz / d * s; s = 0; } }
    if (!p.path || p.i >= p.path.length) { if (p.mode === 'toCar') { p.mode = 'drive'; const c = this.cars.find(c => c.id === p.car); if (!c) { p.mode = 'walk'; this.route(p); } } else if (p.act.kind === 'edge') { p.mode = 'stand'; p.a = p.act.out; p.act.t = 0; } else this.enter(p); }
  }
  wheel(c, dt) {
    const p = this.P.find(p => p.id === c.drv); if (!p || p.mode !== 'drive') { if (!p) c.drv = 0; return; } let goV = 7.2; const fx = Math.sin(c.a), fz = Math.cos(c.a);
    if (c.wait < 2.6) { for (const o of this.cars) if (o !== c && o.drv) { const dx = o.x - c.x, dz = o.z - c.z, f = dx * fx + dz * fz, l = Math.abs(dx * fz - dz * fx); if (f > .3 && f < 3.4 && l < .85 && (Math.cos(o.a - c.a) > .2 || o.id < c.id)) goV = 0; } for (const o of this.P) if (o.mode === 'walk' || o.mode === 'toCar') { const dx = o.x - c.x, dz = o.z - c.z, f = dx * fx + dz * fz, l = Math.abs(dx * fz - dz * fx); if (f > .5 && f < 2.6 && l < .85) goV = 0; } }
    const k = this.keeper; if (k) { const dx = k.x - c.x, dz = k.z - c.z, f = dx * fx + dz * fz, l = Math.abs(dx * fz - dz * fx); if (f > .5 && f < 3.4 && l < 1.05) { goV = 0; c.wait = 0; } } const left = c.line ? c.line.length - c.i : 0; if (left <= 1) goV = Math.min(goV, 3); if (goV === 0) c.wait += dt; else if (c.v > 1) c.wait = Math.max(0, c.wait - dt * .5); if (c.wait > 5) c.wait = 0; c.v += (goV - c.v) * (1 - Math.exp(-dt * (goV < c.v ? 9 : 2.2))); if (c.v < .02) c.v = 0; let s = c.v * dt; const L = c.line || [];
    while (s > 0 && c.i <= L.length) { const q = c.i < L.length ? L[c.i] : c.end, dx = q[0] - c.x, dz = q[1] - c.z, d = Math.hypot(dx, dz); if (d > .05 && c.i < L.length) c.ta = ang(dx, dz); if (c.i === L.length) c.ta = c.endA; if (d <= s) { c.x = q[0]; c.z = q[1]; s -= d; c.i++; } else { c.x += dx / d * s; c.z += dz / d * s; s = 0; } }
    const da = Math.atan2(Math.sin((c.ta ?? c.a) - c.a), Math.cos((c.ta ?? c.a) - c.a)); c.a += da * (1 - Math.exp(-dt * 9)); p.x = c.x; p.z = c.z; p.a = c.a;
    if (c.i > L.length) { c.drv = 0; c.v = 0; c.a = c.endA; c.line = null; p.x = c.x + Math.cos(c.a) * .9; p.z = c.z - Math.sin(c.a) * .9; const b = this.B.get(p.act?.b); if (!b) { p.act = null; p.mode = 'idle'; p.wait = 1; return; } const d = this.doorPos(b); p.path = [[d.x, d.z]]; p.i = 0; p.mode = 'walk'; }
  }
  step(dt) { // dt in seconds of town time
    const h = dt / HOUR; this.t += h; this.hours += h; this.k++; let inc = 0, sum = 0;
    for (let i = this.P.length - 1; i >= 0; i--) { const p = this.P[i]; p.acc += dt; if (p.vis || (this.k + p.id) % 8 === 0) { const d = p.acc; p.acc = 0; this.upd[p.vis ? 0 : 1]++; this.upd[p.vis ? 2 : 3] += d; this.think(p, d); } p.pop = Math.max(0, p.pop - dt * 2.2); sum += p.sat; inc += p.sat / 100 * (p.job ? 3.2 * (this.B.get(p.job)?.t === 'office' ? pace(this.B.get(p.job)) : 1) : 1.9); if (p.low > 20 && this.P.length > 3 && !p.leave) this.gone(p); }
    for (const c of this.cars) if (c.drv) this.wheel(c, dt);
    inc = inc * this.mods.pay * (this.mods.off ? .6 : 1) - upkeep(this); this.money += inc * h; this.income = inc; this.sat = this.P.length ? sum / this.P.length : 0; this.bornT -= h * (this.sat > 42 ? .6 + (this.sat - 42) / 28 : 0); if (this.bornT <= 0) { this.bornT = 1.3; this.arrive(); }
    const g = this.goal(); if (g && g !== 'pop') { const n = this.staff(); this.crew = n; const lb = [...this.B.values()].find(b => b.t === 'lab'); if (n) { this.prog += h * n / 4 * (lb ? pace(lb) : 1); if (g === 'dice') for (let k = 0; k < n * dt * 40 && this.roll.length < 14000; k++) { this.dice = (this.dice * 1229 + 351) % 4096; this.roll.push(1 + Math.floor(this.dice / 4096 * 6)); } } if (this.prog >= NEEDH[g] && this.ready(g)) this.find(g); }
    if ((this.tick = (this.tick || 0) + dt) > 3) { tend(this, this.tick / HOUR); tendFolk(this); tendBox(this, this.tick / HOUR); survey(this); tendLife(this); this.widen(); this.tick = 0; this.houseAll(); this.jobs(); this.greens(); this.meet(); }
  }
  meet() { // sharing a bath, a counter or a bench makes people known to each other
    const m = new Map(); for (const p of this.P) if (p.mode === 'in' && p.act.kind !== 'sleep' && this.B.get(p.act.b)) { const l = m.get(p.act.b) || []; for (const q of l) if (Math.abs(p.y - q.y) < 1 && Math.hypot(p.x - q.x, p.z - q.z) < 3) bond(p, q, .09 * this.mods.bond); l.push(p); m.set(p.act.b, l); }
    for (const p of this.P) { let n = 0; for (const k in p.fam || {}) n += Math.min(1, p.fam[k] / 5); p.tie = Math.min(6, n * TIE + (p.mate && this.P.some(q => q.id === p.mate) ? 2 : 0)); }
  }
  need(g) { return NEEDH[g]; }
  clue(g) { // what the work needs besides time -> [words, now, wanted]
    const B = [...this.B.values()]; return { grid: ['みんなが、あわせて1,500メートル歩く', this.hist.reduce((a, b) => a + b, 0), 1500], sky: ['緑を15か所で育てる', B.filter(b => OPEN.has(b.t) && b.t !== 'ashiyu' && b.t !== 'clock').length, 15], edge: ['だれかが、世界の端まで歩く', this.edges || 0, 1], mem: ['8人に声をかけて、思い出を聞く', this.P.filter(p => p.met).length, 8], dice: ['さいころを8,800回振る', this.roll.length, 8800],
      name: ['人口を51人にする', this.maxPop, NAMES.length + 1], frame: ['時計台を建てる', B.filter(b => b.t === 'clock').length, 1], seen: ['住人を、しばらく画面の外に置く', this.upd[3], 60], nest: ['研究所を★★に改装する', Math.max(0, ...B.filter(b => b.t === 'lab').map(b => lvOf(b) - 1)), 2] }[g]; }
  ready(g) { const c = this.clue(g); return !c || c[1] >= c[2]; }
  stuck() { const g = this.goal(); return g && g !== 'pop' && this.prog >= NEEDH[g] && !this.ready(g) ? g : null; } // the work is done and only the clue is missing
  period() { const r = this.roll; for (let p = 1; p < r.length / 2; p++) { let ok = true; for (let i = 0; i < r.length - p; i++) if (r[i] !== r[i + p]) { ok = false; break; } if (ok) return p; } return 0; }
  greens() { for (const b of this.B.values()) if (CAT[b.t].beds) { let g = 0, l = 0, r = 0; for (let y = b.y - 3; y <= b.y + 3; y++) for (let x = b.x - 3; x <= b.x + 3; x++) { const c = this.at(x, y); if (!c) continue; g += GREEN[c.t] || 0; if (c.lamp) l += 2; } r = this.gates(b).some(([x, y]) => this.at(x, y)?.t === 'road') ? 0 : -8; b.green = Math.min(7, g) + Math.min(3, l) + r - 3 + (lvOf(b) - 1) * 3; } }
  gone(p, glad = false) { // glad: set off on a journey, rather than given up on the town
    if (!glad) this.care.calm = 0; for (const q of this.P) if (q.mate === p.id) q.mate = 0; if (p.act) this.free(p, p.act); const c = this.cars.find(c => c.drv === p.id); if (c) c.drv = 0; this.cars.forEach(c => { if (c.own === p.id) c.own = 0; }); this.P.splice(this.P.indexOf(p), 1); if (!glad) { this.events.push(['gone', p]); this.tell('gone', p.name); } for (const q of this.P) if (q.fam) delete q.fam[p.id]; for (const k in this.tales) if (this.tales[k].who === p.id && this.tales[k].ch < 4) delete this.tales[k]; this.deal(); this.jobs(); }
  // ---- what the town would like next
  wish() {
    const has = t => [...this.B.values()].some(b => b.t === t), next = l => l.find(t => this.maxPop >= CAT[t].pop && !has(t)); const n = this.P.length; if (!n) return { k: 'house', s: '家を建てると、だれかが暮らし始めます。' }; const av = k => this.P.reduce((a, p) => a + p[k], 0) / n, cnt = k => this.P.filter(p => p.gripe[k] > this.t - 6).length, o = [], un = this.P.filter(p => p.kind === 0 && !p.job).length, nr = [...this.B.values()].filter(b => b.green < -8).length;
    if (nr) o.push([70, 'road', `道につながっていない家が${nr}軒あります。`]); if (un) o.push([un / n * 130 + 8, 'office', `仕事を探している人が${un}人います。`]);
    for (const [k, t, a, b] of [['food', next(['ramen', 'shop', 'bakery', 'sushi']) || 'ramen', '食べる場所がほしい', '食堂の席が足りない'], ['bath', this.maxPop >= 14 ? 'sento' : 'sento', '銭湯がほしい', '銭湯が混みすぎている'], ['fun', next(['park', 'cafe', 'books', 'pond', 'dagashi', 'shrine', 'flower', 'clock', 'cinema', 'arcade']) || 'park', '遊ぶ場所がほしい', '遊ぶ場所が混んでいる']]) { const x = cnt('no' + k), y = cnt('full' + k), z = cnt('far' + k); if (x) o.push([x / n * 120, t, `「${a}」という人が${x}人います。`]); if (y) o.push([y / n * 110, t, `「${b}」という人が${y}人います。`]); if (z) o.push([z / n * 70, 'car', `遠くて困っている人が${z}人います。車や近くの店が助けになります。`]); if (av(k) < 46) o.push([(60 - av(k)) * 1.2, t, `「${a}」という声が多くなっています。`]); }
    { const c = this.P.filter(p => p.kind === 1).length; if (c > 2 && this.maxPop >= CAT.school.pop && !has('school')) o.push([30 + c, 'school', `子どもが${c}人います。学校がほしいそうです。`]); }
    if (!this.beds().length && this.sat > 50) o.push([45, this.maxPop >= 12 ? 'apart' : 'house', '空いている部屋がありません。家が増えると人も増えます。']); const g = [...this.B.values()].filter(b => CAT[b.t].beds && b.green < 0); if (g.length) o.push([14 + g.length, 'grove', '家のまわりに緑や街灯が足りません。']);
    if (this.found.includes('pop') && this.maxPop >= 16 && ![...this.B.values()].some(b => b.t === 'lab')) o.push([64, 'lab', '「この世界を調べたい」という人たちがいます。']); { const g = this.goal(); if (g === 'frame' && !has('clock')) o.push([50, 'clock', '時間を測りたい人たちが、時計台をほしがっています。']); if (g === 'sky' && !this.ready(g)) o.push([28, 'grove', '空を調べる人たちが、もっと緑を見たがっています。']); } if (n >= 12 && this.life.rules.length < slots(this) && this.sat < 88) o.push([26, 'life', '街のきまりをひとつ決められます。暮らしがよくなります。']); if (!o.length) return null; o.sort((a, b) => b[0] - a[0]); return { k: o[0][1], s: o[0][2] };
  }
  thought(p) { return thought(this, p); }
  save() { const { S, events, roll, keeper, ways, wayK, mods, streets, surveyed, ...o } = this; return JSON.stringify({ ...o, B: [...this.B.values()], hist: [...this.hist], roll: roll.length }, (k, v) => typeof v === 'number' && !Number.isInteger(v) ? Math.round(v * 1e4) / 1e4 : v); }
  static load(S, s) { const o = grow(JSON.parse(s)), T = new Town(S), care = T.care, life = T.life, { folk, box, world, tests } = T; const { B, hist, roll, ...r } = o; Object.assign(T, r); T.care = { ...care, ...r.care }; T.life = { ...life, ...r.life }; T.folk = { ...folk, ...r.folk }; T.box = { ...box, ...r.box }; T.world = { ...world, ...r.world }; T.tests = { ...tests, ...r.tests }; if (T.tests.run) { T.money += T.tests.run.cost; T.tests.run = null; } T.B = new Map(B.map(b => [b.id, b])); T.hist = Float64Array.from(hist); T.dice = 77; T.roll = []; for (let i = 0; i < roll; i++) { T.dice = (T.dice * 1229 + 351) % 4096; T.roll.push(1 + Math.floor(T.dice / 4096 * 6)); } T.events = []; for (const p of T.P) for (const k of ['rest', 'food', 'bath', 'fun', 'sat', 'x', 'z']) if (typeof p[k] !== 'number') p[k] = 50; survey(T); T.mods = modsOf(T); T.events = []; return T; }
  start() { // the first morning: the bath house of the picture and a few homes, on squares numbered for a world 18 wide
    const o = (N - 18) / 2, r = (x, y) => { x += o; y += o; if (!this.at(x, y)) this.build('road', x, y, 0, true); }; for (let x = 5; x <= 12; x++) r(x, 9); for (let y = 6; y <= 12; y++) r(11, y); for (let x = 6; x <= 11; x++) r(x, 12); for (let y = 9; y <= 12; y++) r(6, y);
    const b = (t, x, y, q) => this.build(t, x + o, y + o, q, true); b('sento', 8, 7, 0); b('house', 7, 10, 2); b('house', 9, 10, 2); b('house', 12, 10, 3); b('ramen', 10, 8, 0); b('park', 8, 11, 0); b('grove', 7, 8, 0); b('grove', 10, 7, 0); b('grove', 5, 10, 0); for (const [x, y] of [[7, 9], [10, 9], [11, 11], [6, 11]]) this.at(x + o, y + o).lamp = true; b('car', 9, 12); for (let i = 0; i < 6; i++) this.arrive(true); this.greens(); this.grid++; }
}
