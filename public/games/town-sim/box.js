// The town inside the box on the laboratory's desk. It builds itself with what it is sent, and what happens there happens here a little later. No drawing in it.
import { note } from './folk.js';
export const W = 12, OPENS = 5; // squares to a side; secrets known before the box is begun
export const WANT = { even: ['ほどよく', {}], home: ['家を多く', { h: .15 }], bath: ['湯と店を多く', { b: .08, s: .08 }], green: ['緑を多く', { g: .15 }] };
const SHARE = { h: .42, s: .17, b: .09, g: .2, w: .12 }, LEVELS = [25, 90, 180];
export const LVS = ['まだ小さな街です。', 'お風呂が8%早く満たされます。', 'お風呂と楽しみが、8%ずつ早く満たされます。', 'お風呂と楽しみが8%ずつ早く満たされ、きまりを1つ多く選べます。'];
export const newBox = () => { const c = Array(W * W).fill('.'); for (let i = 3; i < 9; i++) c[6 * W + i] = c[i * W + 6] = 'r'; return { on: 0, t: 0, c: c.join(''), fund: 0, sent: 0, pop: 0, sat: 60, want: 'even', wait: 0, echo: null, next: 0, lv: 0, log: [], n: 0 }; };
export const boxMods = T => [T.box.lv > 0 && { bath: 1.08 }, T.box.lv > 1 && { fun: 1.08 }];
export const tally = X => { const o = { h: 0, s: 0, b: 0, g: 0, w: 0, r: 0, '.': 0, n: 0 }; for (const k of X.c) o[k]++; return o; };
export const people = T => T.found.includes('nest') ? '人' : '個の光'; // until the last secret nobody is sure what is moving in there
export const nextLv = X => LEVELS[X.lv];
export const send = (T, n) => { if (!T.box.on || T.money < n || full(T.box)) return false; T.money -= n; T.box.fund += n; T.box.sent += n; return true; };
export const cost = X => 100 + 9 * [...X.c].filter(k => k !== '.' && k !== 'r').length;
const AROUND = [[0, 1], [1, 0], [0, -1], [-1, 0]], at = (c, x, y) => x < 0 || y < 0 || x >= W || y >= W ? '' : c[y * W + x];
const line = (x, y) => x % 4 === 2 || y % 4 === 2; // roads run every fourth square, and nothing else is put there
const spots = (c, want) => { const o = []; for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) if (at(c, x, y) === '.' && line(x, y) === (want === 'r') && AROUND.some(([a, b]) => { const q = at(c, x + a, y + b); return want === 'r' ? q === 'r' : q && q !== '.'; })) o.push([x, y]); return o; };
export const full = X => !X.c.includes('.') || !spots(X.c, 'b').length && !spots(X.c, 'r').length;
const raise = (T, X) => { const c = [...X.c], n = tally(X), all = n.h + n.s + n.b + n.g + n.w + 1, more = WANT[X.want][1]; let k = 'h', worst = -9; for (const q in SHARE) { const d = SHARE[q] + (more[q] || 0) - n[q] / all; if (d > worst) { worst = d; k = q; } }
  const road = spots(c, 'r'), lots = spots(c, 'b'); if (road.length && lots.length < 7) k = 'r'; const l = k === 'r' ? road : lots; if (!l.length) return false; const p = cost(X), pay = k === 'r' ? 30 : p; if (X.fund < pay) return false; const near = ([x, y]) => Math.hypot(x - 5.5, y - 5.5) + T.rnd() * 2, [x, y] = l.map(q => [near(q), q]).sort((a, b) => a[0] - b[0])[0][1]; c[y * W + x] = k; X.c = c.join(''); X.fund -= pay; return true; };

// ---- echoes: something in the box, and a few hours later the same thing here
const each = (T, f) => { for (const p of T.P) f(p); }, up = (k, n) => T => m => each(T, p => { p[k] = Math.max(0, Math.min(100, p[k] + n * m)); });
export const ECHO = {
  feast: { good: 1, there: '箱の中で、お祭りが始まりました。', here: '理由もなく、街じゅうがうきうきしています。', act: up('fun', 22) },
  bath: { good: 1, there: '箱の中で、新しい湯がわきました。', here: '街じゅうの湯が、急にいい香りになりました。', act: up('bath', 26) },
  crop: { good: 1, there: '箱の中の畑が、豊作です。', here: 'どの台所にも、覚えのない野菜が届いています。', act: up('food', 26) },
  luck: { good: 1, there: '箱の中で、大きな貯金箱が見つかりました。', here: '予算の帳簿に、覚えのない入金がありました。', act: T => m => { T.money += Math.round((T.income || 100) * 4 * m); } },
  dark: { good: 0, there: '箱の中が、停電しています。', here: '街の明かりが、いっせいに瞬きました。みんな、少し不安そうです。', act: up('fun', -18) },
  cold: { good: 0, there: '箱の中の湯が、冷めてしまいました。', here: '街じゅうの湯が、ぬるくなりました。', act: up('bath', -20) } };
export const helpCost = T => 300 + 300 * T.box.lv;
export const help = T => { const e = T.box.echo; if (!e || e.help || T.money < helpCost(T)) return false; T.money -= helpCost(T); e.help = 1; return true; }; // a good thing doubles, a bad one never arrives
export const tendBox = (T, h) => { const X = T.box; if (!X.on) { if (T.found.length >= OPENS && [...T.B.values()].some(b => b.t === 'lab')) { X.on = 1; X.next = T.t + 10; note(T, 'box', '研究所の机の上で、箱の中の街づくりが始まりました。'); T.events.push(['box']); } return; }
  X.t += h * 6; X.wait -= h; if (X.wait <= 0 && raise(T, X)) X.wait = .25; const n = tally(X), r = (k, w) => Math.min(1, n[k] / Math.max(1, n.h * w)); X.sat += ((n.h ? 25 + 20 * r('s', .35) + 20 * r('b', .18) + 20 * r('g', .4) + 15 * r('w', .22) : 50) - X.sat) * Math.min(1, h * .5); const goal = n.h * 6 * Math.min(1.1, X.sat / 80); X.pop += (goal - X.pop) * Math.min(1, h * .25);
  while (X.lv < 3 && X.pop >= LEVELS[X.lv]) { X.lv++; if (X.lv === 3) { const c = [...X.c], i = c.lastIndexOf('w') >= 0 ? c.lastIndexOf('w') : c.lastIndexOf('h'); c[i] = 'n'; X.c = c.join(''); } note(T, 'box', X.lv === 3 ? '箱の中の街が、自分たちの箱を作り始めました。' : `箱の中の街が、${LEVELS[X.lv - 1]}${people(T)}をこえました。`); T.events.push(['boxLv', X.lv]); }
  if (X.echo && T.t >= X.echo.at) { const e = X.echo, k = ECHO[e.k], stop = !k.good && e.help; X.echo = null; X.next = T.t + 12 + T.rnd() * 10; if (!stop) k.act(T)(k.good && e.help ? 2 : 1); X.n++; X.log.push([T.day, k.there, stop ? '早く直したので、こちらには何も起きませんでした。' : k.here]); if (X.log.length > 12) X.log.shift(); T.events.push(['echo', stop ? 'stop' : e.k]); }
  else if (!X.echo && X.pop >= 6 && T.t >= X.next) { const good = T.rnd() < (X.sat >= 60 ? .85 : .35), l = Object.keys(ECHO).filter(k => !!ECHO[k].good === good && k !== X.last); X.last = T.pick(l); X.echo = { k: X.last, at: T.t + 7 }; T.events.push(['there', X.last]); } };
