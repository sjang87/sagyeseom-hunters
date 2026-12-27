/* 함께 쓰는 셈과 게임 상태 */
import * as THREE from '../lib/three.module.js';
export const PI = Math.PI, TAU = PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const clamp = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, lerp = (a, b, t) => a + (b - a) * t, smooth = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
export const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
/* 방향은 모두 atan2(dx, dz): 0 이면 +Z 를 본다 */
export const wrap = a => { a %= TAU; return a > PI ? a - TAU : a < -PI ? a + TAU : a; }, angDiff = (a, b) => wrap(b - a), dirTo = (a, b) => Math.atan2(b.x - a.x, b.z - a.z), gdist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const turnTo = (a, b, v) => { const d = angDiff(a, b); return Math.abs(d) <= v ? b : a + Math.sign(d) * v; };
/* dt 와 상관없이 같은 빠르기로 다가가기 */
export const ease = (k, dt) => 1 - Math.exp(-k * dt);
export const seeded = s => { let a = s * 7919 + 13 | 0; return () => { a = a + 0x6d2b79f5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
export const roll1 = tb => { let s = 0; for (const [, w] of tb) s += w; let r = Math.random() * s; for (const [k, w] of tb) if ((r -= w) < 0) return k; return tb[0][0]; };
/* 용수철: 목표를 따라가며 살짝 넘쳤다가 돌아온다 */
export class Spr {
  constructor(x = 0, k = 90, d = 13) { this.x = this.g = x; this.v = 0; this.k = k; this.d = d; }
  step(dt) { const n = dt > .017 ? Math.ceil(dt / .012) : 1, h = dt / n; for (let i = 0; i < n; i++) { this.v += ((this.g - this.x) * this.k - this.v * this.d) * h; this.x += this.v * h; } return this.x; }
  set(x) { this.x = this.g = x; this.v = 0; }
}
/* 게임 상태. 1초에 60번 step 이 고친다. 길이는 미터, 시간은 1/60초 */
/* 그리는 횟수와 상관없이 박자 n 번에 한 번만 참 (화면이 빠르거나 느려도 불티와 연기 양이 같다) */
export const beat = (n, o = 0) => Math.floor((G.t - o) / n) > Math.floor(((G.pt ?? 0) - o) / n);
export const G = {
  mode: 'boot', t: 0, area: null, land: null, me: null, stat: null, pals: new Map(), bean: null, mons: [], small: [], shots: [], lobs: [], areas: [], waves: [], tele: [], emits: [], tides: [], objs: [], shines: [], tails: [],
  cam: null, stop: 0, slow: 0, over: 0, win: 0, fin: 0, q: null, carry: {}, selId: '', turned: 0, menu: false, talk: false, combo: 0, comboT: 0, loot: {}, breaks: [], calmed: [], fightT: 0, hush: 0, dealt: 0, nHit: 0, nDodge: 0, maxCombo: 0, dummyHit: 0,
};
export const S = { v: null };
/* 서로 부르는 묶음. 그림·소리·화면은 없어도 규칙이 돌아가게 빈 함수로 시작한다 */
const nil = () => {}; export const FX = new Proxy({}, { get: (o, k) => o[k] || nil }), UI = new Proxy({ fade: f => f() }, { get: (o, k) => o[k] ?? nil }), SND = new Proxy({}, { get: (o, k) => o[k] || nil }), NET = { on: false, host: true, id: 'me', peers: new Map(), ev: nil };
export const calmMotion = globalThis.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
