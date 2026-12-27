// The dials of the world itself, in the keeper's hands once every secret is known. No drawing in it.
import { FIND } from './sim.js';
export const DIALS = {
  sky: { name: '空から降るもの', o: [['なし', '雨の降らない、いつもの空です。'], ['雨', '緑が育ち、家の気分が2上がります。歩くのは少し遅くなります。', { home: 2, walk: .93 }], ['雪', '湯が恋しくなり、お風呂が15%早く満たされます。歩くのは少し遅くなります。', { bath: 1.15, walk: .93 }], ['花びら', '起きている人の楽しみが、減りにくくなります。', { joy: 1 }]] },
  gravity: { name: '重力', o: [['ふつう', 'いつもの重さです。'], ['軽い', '足どりがはずみ、12%早く歩けます。', { walk: 1.12 }], ['とても軽い', '25%早く歩けますが、体が浮いて、10%眠りにくくなります。', { walk: 1.25, sleep: .9 }]] },
  day: { name: '昼の長さ', o: [['ふつう', 'いつもの昼と夜です。'], ['長い昼', '楽しみが12%早く満たされ、10%眠りにくくなります。', { fun: 1.12, sleep: .9 }], ['長い夜', '25%よく眠れて、楽しみは6%ゆっくりになります。', { sleep: 1.25, fun: .94 }]] },
  years: { name: '年月', o: [['ふつう', '子どもは育ち、お年寄りは旅に出ます。'], ['ゆっくり', '育つのも旅立つのも、半分の早さになります。'], ['止める', 'だれも年をとらず、だれも旅立ちません。']] } };
export const COST = 3000;
export const newWorld = () => ({ sky: 0, gravity: 0, day: 0, years: 0, n: 0, rained: 0 });
export const worldOpen = T => T.found.length >= FIND.length;
export const yearsOf = T => [1, .5, 0][T.world.years] ?? 1;
export const worldMods = T => Object.keys(DIALS).map(k => DIALS[k].o[T.world[k]]?.[2]);
export const turnDial = (T, k, i) => { if (!worldOpen(T) || T.world[k] === i || !DIALS[k]?.o[i]) return false; const c = i ? COST : 0; if (T.money < c) return false; T.money -= c; T.world[k] = i; T.world.n++;
  const first = k === 'sky' && i === 1 && !T.world.rained; if (first) T.world.rained = T.day; for (const p of T.P) { p.awe = Math.min(100, p.awe + 10); p.gasp = 2.4; p.look = null; } T.events.push(['world', k, i, first]); return true; };
