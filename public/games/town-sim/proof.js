// Experiments on whether this world is a computation. Nothing here is made up: each one runs the real rules on copies of the town and reports what came out. No drawing in it.
import { Town, N } from './sim.js';
import { note } from './folk.js';

const DT = 1 / 15, HOURS = 6, STEPS = HOURS * 10 / DT, REACH = 4, AWAY = 4; // the copies live six hours; the walkers go four squares; two copies of a person are apart when 4 metres lie between them
export const newTests = () => ({ done: {}, run: null, answer: '', n: 0, hits: 0 });
export const TESTS = {
  way: { name: '方角の実験', cost: 300, q: '同じ直線距離を歩くとき、まっすぐ行くのと、斜めに行くのでは、どちらが遅いでしょう。', how: '街の複製の中で、ひとりに16の方角へ20メートルほど歩いてもらい、時間を測ります。', o: ['どちらも同じ', '斜めが遅い', 'まっすぐが遅い'],
    ref: '宇宙が格子の上の計算なら、とても強い宇宙線の届く向きに偏りが出るはずだという研究があります（ビーンら、2012年）。' },
  gaze: { name: '見ていない場所の実験', cost: 400, q: 'だれも見ていない間、住人の暮らしはどうなるでしょう。', how: `街を2つに複製し、片方はずっと見て、もう片方は一度も見ずに、${HOURS}時間進めて比べます。`, o: ['止まっている', '全体は同じで、一人ひとりは変わる', '何も変わらない'],
    ref: '観測されたときだけ世界が描かれるのではないかと考え、確かめる実験を提案した論文があります（キャンベルら、2017年）。' },
  redo: { name: 'やり直しの実験', cost: 600, q: '同じ瞬間の街を2つ用意して、別々に進めると、どうなるでしょう。', how: `街を3つに複製し、${HOURS}時間進めます。3つ目だけ、最初にさいころを1回余分に振ります。`, o: ['2つは、ぴったり同じになる', '少しずつ、ずれていく', 'まったく違う街になる'],
    ref: '現実の世界は、同じ瞬間からやり直せません。量子力学では、同じように準備しても、結果がそろわないことがあります。' } };
export const testOpen = T => T.tests.n > 0 || !!T.tests.run || [...T.B.values()].some(b => b.t === 'lab');
export const testBad = (T, k) => T.tests.run ? 'ほかの実験の途中です' : T.P.length < 4 ? '住人が4人いると、始められます' : T.money < TESTS[k].cost ? '予算が足りません' : '';

const steps = T => T.hist.reduce((a, b) => a + b, 0), apart = (A, B) => { const m = new Map(B.P.map(p => [p.id, p])); let n = 0; for (const p of A.P) { const q = m.get(p.id); if (!q || Math.hypot(p.x - q.x, p.z - q.z) > AWAY) n++; } return n / Math.max(1, A.P.length); };
export const begin = (T, k, guess, seen = null) => { // seen: what the app counted while drawing, for the experiment on looking
  if (testBad(T, k)) return null; T.money -= TESTS[k].cost; T.tests.run = { k, cost: TESTS[k].cost }; const raw = T.save(), copy = () => { const U = Town.load(T.S, raw); U.upd = [0, 0, 0, 0]; U.keeper = null; return U; }, j = { T, k, guess, seen, i: 0, line: [] };
  if (k === 'way') { j.U = copy(); const m = (N - 1) / 2, l = []; T.cells.forEach((c, i) => { if (c?.t === 'road') l.push([i % N, Math.floor(i / N)]); }); l.sort((a, b) => Math.hypot(a[0] - m, a[1] - m) - Math.hypot(b[0] - m, b[1] - m)); const n = Math.min(24, l.length); j.from = Array.from({ length: n }, (_, i) => l[Math.floor(i * l.length / n)]); j.all = n; j.sum = Array.from({ length: 16 }, () => [0, 0]); }
  else { j.L = k === 'gaze' ? [copy(), copy()] : [copy(), copy(), copy()]; if (k === 'redo') j.L[2].rnd(); j.w0 = steps(j.L[0]); j.all = STEPS; } return j; };
// one walker, from one square, in sixteen directions: the same legs and the same streets as everybody else
const walk = j => { const U = j.U, [sx, sy] = j.from[j.i], p = U.P.find(p => p.kind === 0) || U.P[0], { D, F } = U.flood(sx, sy); for (let a = 0; a < 16; a++) { const x = sx + Math.round(Math.cos(a * Math.PI / 8) * REACH), y = sy + Math.round(Math.sin(a * Math.PI / 8) * REACH); if (!U.open(x, y) || !(D[y * N + x] < 1e8)) continue;
  const l = U.walkLine(U.trail(F, x, y), 1, 0), e = l.at(-1); [p.x, p.z] = l[0]; const d = Math.hypot(e[0] - p.x, e[1] - p.z); if (d < 1) continue; p.path = l; p.i = 0; p.mode = 'walk'; p.act = { kind: 'edge', out: 0, t: 0 }; let t = 0; while (p.mode === 'walk' && t < 600) { U.go(p, DT * 2.6 * U.mods.walk); t += DT; } j.sum[a][0] += t; j.sum[a][1] += d; } };
export const advance = (j, ms) => { // works for about ms milliseconds; true once it is finished
  const end = performance.now() + ms; do { if (j.i >= j.all) return true; if (j.k === 'way') walk(j); else { if (j.k === 'gaze') j.L.forEach((U, i) => { for (const p of U.P) p.vis = !i; }); for (const U of j.L) { U.step(DT); U.events.length = 0; } if ((j.i + 1) % 30 === 0) j.line.push(j.L.slice(1).map(U => apart(j.L[0], U))); } j.i++; } while (performance.now() < end); return j.i >= j.all; };
export const progress = j => j.i / Math.max(1, j.all);
const three = v => Math.round(v * 1000) / 1000;
export const finish = j => { // what was measured, which answer it bears out, and how it moves the odds
  const { T, k } = j, X = T.tests; X.run = null; let r;
  if (k === 'way') { const per = j.sum.map(([t, d]) => d ? three(t / d) : 0), mean = f => { let t = 0, d = 0; j.sum.forEach((s, i) => { if (i % 4 === f) { t += s[0]; d += s[1]; } }); return d ? t / d : 0; }, a = mean(0), b = mean(2); if (!a || !b) { T.money += TESTS[k].cost; return null; } const q = three(b / a); r = { per, a: three(a), b: three(b), q, ans: q > 1.08 ? 1 : q < .93 ? 2 : 0, lr: q > 1.08 ? 3 : .5 }; }
  if (k === 'gaze') { const [A, B] = j.L, m = [A, B].map(U => (steps(U) - j.w0) / Math.max(1, U.P.length)), same = Math.abs(m[1] - m[0]) < Math.max(2, m[0] * .1), away = three(j.line.reduce((a, l) => Math.max(a, l[0]), 0)); r = { walk: m.map(three), sat: [three(A.sat), three(B.sat)], think: [A.upd[0] + A.upd[1], B.upd[0] + B.upd[1]], away, draw: j.seen, ans: !same ? 0 : away > 0 ? 1 : 2 }; r.lr = (r.think[0] > r.think[1] * 1.5 ? 3 : .5) * (same ? .8 : 1.5); }
  if (k === 'redo') { const [A, B] = j.L, same = A.save() === B.save(), top = i => three(j.line.reduce((a, l) => Math.max(a, l[i]), 0)); r = { same, line: j.line.map(l => l.map(three)), ab: top(0), ac: top(1), ans: same ? 0 : top(0) < .5 ? 1 : 2, lr: same ? 6 : .2 }; }
  r.day = T.day; r.pop = T.P.length; r.guess = j.guess; r.hit = r.ans === j.guess; r.first = !X.done[k]; r.pay = r.first && r.hit ? TESTS[k].cost * 2 : 0; T.money += r.pay; X.n++; if (r.first) { X.hits += r.hit ? 1 : 0; note(T, 'test', `研究所が「${TESTS[k].name}」をしました。`); } X.done[k] = r; T.tell('test', k); return r; };
export const odds = T => { let o = 1; for (const k in T.tests.done) o *= T.tests.done[k].lr; return o / (1 + o); }; // from even odds; only the latest result of each experiment counts, so repeating one adds nothing, and it can never reach 1
