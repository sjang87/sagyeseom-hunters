/* 채집·채광·뼈 더미 파기·갈무리하는 몸놀림.
   무엇이 언제 닿는지는 PLAN 한 곳에만 적는다. 자세, 소리, 튀는 흙과 돌, 모형에서 떨어지는 조각이 모두 그 때를 따른다.
   자세의 좌표는 사냥꾼 몸 기준: 왼쪽이 +x, 위가 +y, 앞이 +z */
import * as THREE from '../lib/three.module.js';
import * as A from './anim.js'; import { limb, split } from './body.js'; import { G, FX, SND, V, PI, TAU, clamp, lerp, smooth, rnd, wrap, angDiff } from './core.js';
import { put, chips, puff, glow, star, light } from './fx.js'; import { nodeScale, nodeCut, GEMS, BERRY, tailSkin } from './props.js';
/* ad 전체, fa 손에 들어오는 때, out 다른 동작으로 넘어갈 수 있는 때, re 이어서 또 캘 때 시작하는 때, st 서는 거리, hit [때, 무엇, …] */
export const PLAN = {
  ore: { ad: 100, fa: 50, out: 58, re: 4, st: .90, hit: [[24, 'mine'], [50, 'split'], [70, 'catch']] },
  bone: { ad: 124, fa: 75, out: 82, re: 9, st: .50, hit: [[17, 'dig', 'R'], [27, 'dig', 'L'], [37, 'dig', 'R'], [47, 'dig', 'L'], [58, 'grab'], [75, 'heave'], [91, 'blow']] },
  herb: { ad: 78, fa: 29, out: 34, re: 10, st: .50, hit: [[14, 'touch'], [20, 'cut'], [29, 'reap']] },
  mush: { ad: 92, fa: 50, out: 56, re: 10, st: .56, hit: [[17, 'pluck', 0], [27, 'pluck', 1], [37, 'touch'], [50, 'pop']] },
  fruit: { ad: 82, fa: 40, out: 46, re: 8, st: .66, hit: [[14, 'berry', 0], [22, 'berry', 1], [31, 'berry', 2], [40, 'berry', 3]] },
  crop: { ad: 86, fa: 38, out: 44, re: 10, st: .56, hit: [[13, 'touch'], [20, 'saw'], [28, 'saw'], [38, 'reap']] },
  vine: { ad: 90, fa: 35, out: 48, re: 8, st: .62, hit: [[12, 'touch'], [18, 'tug'], [35, 'rip']] },
  hive: { ad: 92, fa: 34, out: 42, re: 8, st: .60, hit: [[17, 'poke'], [26, 'poke'], [34, 'comb']] },
  bug: { ad: 88, fa: 26, out: 34, re: 8, st: .62, hit: [[26, 'clap'], [52, 'peek']] },
  x: { ad: 60, fa: 28, out: 32, re: 10, st: .50, hit: [[14, 'rub'], [22, 'rub'], [40, 'pinch']] },
  set: { ad: 54, fa: 30, out: 36, re: 8, st: 0, hit: [[14, 'tap'], [22, 'tap'], [30, 'press']] },
  carve: { ad: 96, fa: 54, out: 62, re: 9, st: .54, hit: [[14, 'stab'], [23, 'slice'], [31, 'slice'], [39, 'slice'], [54, 'tear']] },
  revive: { ad: 74, fa: 74, out: 74, re: 0, st: .52, hit: [[16, 'shake'], [26, 'shake'], [36, 'shake'], [58, 'lift']] },
};
/* ── 자리 찾기 ── n: { p 닿을 곳(세계), ax 잡을 것이 놓인 방향, pt 하나씩 딸 것들, key 떨어져 나올 조각, r 놓인 것까지 물러설 거리 } */
const lay = (n, x, y, z) => { const s = nodeScale(n), c = Math.cos(n.a), i = Math.sin(n.a); return V(n.x + (x * c + z * i) * s, n.y + y * s, n.z + (z * c - x * i) * s); }, dirOf = (n, x, z) => Math.atan2(x * Math.cos(n.a) + z * Math.sin(n.a), z * Math.cos(n.a) - x * Math.sin(n.a));
export const FEMUR = { boneb: [.39, .175, .05, -.16, 0, .52], bonea: [.235, .150, -.19, .43, .065, .34] };
const CAPS = { musha: [.03, .17, .03, .30], mushb: [-.21, .11, .11, .20], mushc: [.22, .12, .13, .215], mushd: [.11, .10, -.19, .18] };
const left = (n, ks) => ks.filter(k => !n.off?.has(k));
export function spotOn(h, gt, o) {
  const a = o ? Math.atan2(h.x - o.x, h.z - o.z) : 0, S = { o, p: V(), ax: null, key: null, a }; if (!o) { S.p.set(h.x + Math.sin(h.ry) * .52, 0, h.z + Math.cos(h.ry) * .52); S.p.y = G.area.h(S.p.x, S.p.z); return S; }
  /* 캘 조각이 저쪽에 있으면 그쪽으로 조금 돌아가 선다 */ const side = (want, lim) => { const d = angDiff(want, S.a); if (Math.abs(d) > lim) S.a = wrap(want + Math.sign(d) * lim); };
  switch (gt) {
    case 'ore': { let b = null, bd = 9; for (const k of left(o, ['gem0', 'gem1', 'gem2'])) { const g = GEMS[+k[3]], r = Math.hypot(g[0], g[2]), d = r < .1 ? .9 : Math.abs(angDiff(S.a, dirOf(o, g[0], g[2]))); if (d < bd) { bd = d; b = k; } } b ||= 'gem0'; const g = GEMS[+b[3]]; S.key = b; S.p = lay(o, g[0], g[1] + .03, g[2]); if (Math.hypot(g[0], g[2]) > .1) side(dirOf(o, g[0], g[2]), .95); S.min = .98 * nodeScale(o); break; }
    case 'bone': { const k = left(o, ['boneb', 'bonea'])[0] || 'boneb', f = FEMUR[k]; S.key = k; S.p = lay(o, f[0], f[1], f[2]); S.ax = lay({ ...o, x: 0, y: 0, z: 0 }, f[3], f[4], f[5]).normalize(); side(dirOf(o, f[0], f[2]), .75); break; }
    case 'mush': { const sx = Math.cos(S.a), sz = -Math.sin(S.a), L = left(o, ['mushc', 'mushb', 'mushd']).map(k => { const p = lay(o, ...CAPS[k]); p.k = k; p.d = Math.hypot(p.x - h.x, p.z - h.z); return p; }).sort((u, v) => u.d - v.d).slice(0, 2); L.sort((u, v) => u.x * sx + u.z * sz - v.x * sx - v.z * sz).reverse(); S.pt = L; S.key = 'musha'; S.p = lay(o, ...CAPS.musha); break; }
    case 'fruit': { const L = BERRY.map((b, i) => { const p = lay(o, ...b); p.k = 'berry' + i; p.d = Math.hypot(p.x - o.x - Math.sin(S.a) * .5, p.y - o.y - .45, p.z - o.z - Math.cos(S.a) * .5); return p; }).filter(p => !o.off?.has(p.k)).sort((u, v) => u.d - v.d).slice(0, 4); S.pt = L; S.p = lay(o, 0, .42, 0); break; }
    case 'herb': S.p = lay(o, 0, .05, 0); break; case 'crop': S.p = lay(o, 0, .12, 0); break; case 'bug': S.p = lay(o, 0, .355, 0); break;
    case 'vine': { const r = .12; S.p.set(o.x + Math.sin(S.a) * r, o.y + .66 * nodeScale(o), o.z + Math.cos(S.a) * r); break; }
    case 'hive': { const r = .215 * nodeScale(o); S.p.set(o.x + Math.sin(S.a) * r, o.y + .66 * nodeScale(o), o.z + Math.cos(S.a) * r); break; }
    default: S.p.set(o.x, o.y ?? G.area.h(o.x, o.z), o.z); if (o.nx !== undefined) { S.n = V(o.nx, o.ny, o.nz); S.a = Math.atan2(o.nx, o.nz); } S.kind = o.kind;
  } return S;
}
/* 일할 자리: 닿을 곳에서 알맞게 떨어져 선다 */
export function standAt(S, gt) { const d = PLAN[gt].st, o = S.o; let x = S.p.x + Math.sin(S.a) * d, z = S.p.z + Math.cos(S.a) * d; if (S.min && o) { const e = Math.hypot(x - o.x, z - o.z); if (e < S.min) { x = o.x + Math.sin(S.a) * S.min; z = o.z + Math.cos(S.a) * S.min; } } return [x, z]; }
/* 친구가 캐는 것: 그 둘레에서 같은 종류로 가장 가까운 것 */
function guess(h) {
  let b = null, d = 2.4; if (h.gt === 'carve') { for (const t of G.tails) { const q = tailGap(h, t); if (q < d) { d = q; b = tailSpot(h, t); } } for (const m of G.mons) if (m.st === 'dead') { const s = (m.dk ?? 999) > 112 && m.pelt?.(h); if (s) { const q = Math.hypot(s.x - h.x, s.z - h.z); if (q < d) { d = q; b = s; } } } return b; }
  if (h.gt === 'revive') { for (const p of [G.me, ...G.pals.values()]) if (p !== h && (p.down || p.act === 'down')) { const q = Math.hypot(p.x - h.x, p.z - h.z); if (q < d) { d = q; b = palSpot(p); } } return b; }
  for (const n of G.area?.nodes || []) if (n.t === h.gt) { const q = Math.hypot(n.x - h.x, n.z - h.z); if (q < d) { d = q; b = n; } } return b;
}
/* 손이 닿는 가장 가까운 겉면. D 겉면의 점과 방향, low 땅에 놓인 낮은 것(위를 보는 면도 된다) */
export function onSkin(D, h, kind, low) {
  const P = D.p, N = D.n, y0 = h.y, L = [], lo = low ? .08 : .20, mid = low ? .40 : .5; for (let i = 0; i < P.length; i += 3) {
    const y = P[i + 1] - y0; if (y < lo || y > 1.05) continue; const dx = h.x - P[i], dz = h.z - P[i + 2], d = Math.hypot(dx, dz); if (d > 4) continue; const l = Math.hypot(N[i], N[i + 2]), f = l > .05 ? (N[i] * dx + N[i + 2] * dz) / (l * (d + .01)) : 0; if (low ? N[i + 1] < -.35 || f < .1 && N[i + 1] < .6 : f < .25 && d > .25 || l < .35) continue; L.push([d + Math.abs(y - mid) * .9 + Math.max(0, y - .76) * 3 + (1 - Math.max(0, f)) * .45, i]);
  } if (!L.length) return null; L.sort((a, b) => a[0] - b[0]); let best = null; const T = []; for (const [, i] of L) { if (T.some(j => Math.hypot(P[i] - P[j], P[i + 1] - P[j + 1], P[i + 2] - P[j + 2]) < .18)) continue; T.push(i); if (T.length > 46) break; }
  for (const i of T) {
    let nx = 0, ny = 0, nz = 0, c = 0; for (let j = 0; j < P.length; j += 3) if (Math.abs(P[j] - P[i]) < .13 && Math.abs(P[j + 1] - P[i + 1]) < .13 && Math.abs(P[j + 2] - P[i + 2]) < .13) { nx += N[j]; ny += N[j + 1]; nz += N[j + 2]; c++; }
    /* 위를 보는 면이면 사냥꾼이 선 쪽을 앞으로 삼는다 */ const e = Math.atan2(h.x - P[i], h.z - P[i + 2]), w = Math.max(0, .8 - Math.hypot(nx, nz) / c) * c; nx += Math.sin(e) * w; nz += Math.cos(e) * w; const l = Math.hypot(nx, nz) || 1, q = { x: P[i], y: P[i + 1], z: P[i + 2], nx: nx / l, ny: clamp(ny / l, -.25, .9), nz: nz / l, kind }; best ||= q;
    /* 앉은 몸과 뒤로 뻗은 다리가 파묻히지 않는 곳을 고른다 */ const sx = q.x + q.nx * .56, sz = q.z + q.nz * .56, b0 = y0 + (low ? .10 : .3); let ok = Math.abs(G.area.h(sx, sz) - y0) < .5; for (let j = 0; ok && j < P.length; j += 3) if (P[j + 1] > b0 && P[j + 1] < y0 + 1.6) { const ax = P[j] - sx, az = P[j + 2] - sz, k = clamp(ax * q.nx + az * q.nz, 0, .34); if (Math.hypot(ax - q.nx * k, az - q.nz * k) < .29) ok = false; } if (ok) return q;
  } return best;
}
/* 잘린 꼬리까지의 거리 */
export function tailGap(h, t) { const D = tailSkin(t); if (!D) return Math.max(0, Math.hypot(h.x - t.x, h.z - t.z) - (t.r || .5)); let d = 1e9; const P = D.p; for (let i = 0; i < P.length; i += 9) d = Math.min(d, (P[i] - h.x) ** 2 + (P[i + 2] - h.z) ** 2); return Math.max(0, Math.sqrt(d) - .1); }
export const tailSpot = (h, t) => { const D = tailSkin(t), s = D && onSkin(D, h, t.kind, 1); if (s) return s; const a = Math.atan2(h.x - t.x, h.z - t.z), r = (t.r || .5) * .55; return { x: t.x + Math.sin(a) * r, z: t.z + Math.cos(a) * r, y: t.y + Math.min(.62, (t.r || .5) * .75), nx: Math.sin(a) * .7, ny: .7, nz: Math.cos(a) * .7, kind: t.kind }; };
export const palSpot = p => { const v = V(p.x, p.y + .2, p.z); if (p.body?.r) { p.body.r.at('chest', v); p.body.root.localToWorld(v); } return { x: v.x, y: v.y + .10, z: v.z }; };
export const spotFor = h => h.gn && h.gnN === h.actN ? h.gn : (h.gnN = h.actN, h.gn = spotOn(h, h.gt, guess(h)));
/* ── 손 ── */
const Q = () => new THREE.Quaternion(), X = V(), Y = V(), Z = V(), U = V(), H = V(), W = V(), M = new THREE.Matrix4(), q1 = Q(), P = Array.from({ length: 3 }, () => A.pose()), IQ = Q();
const ez = (u, e) => e === 1 ? u * u : e === 2 ? 1 - (1 - u) * (1 - u) : e === 3 ? u : u * u * (3 - 2 * u), mix3 = (a, b, k) => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)], add = (a, x, y, z) => [a[0] + x, a[1] + y, a[2] + z], arr = v => [v.x, v.y, v.z];
/* 길 [[때, 닿는 자리, 앞축, 손바닥 쪽, 빠르기], …] 을 차례로 지난다. 빠르기: 0 부드럽게, 1 점점 빠르게, 2 점점 느리게, 3 고르게 */
const along = (K, t) => { let i = 0; while (i < K.length - 1 && t >= K[i + 1][0]) i++; const a = K[i], b = K[Math.min(i + 1, K.length - 1)], u = a === b ? 0 : ez(clamp((t - a[0]) / (b[0] - a[0])), b[4]); return [mix3(a[1], b[1], u), mix3(a[2], b[2], u), a[3] && b[3] ? mix3(a[3], b[3], u) : null]; };
/* 손목의 자리와 방향을 구한다. p 닿을 곳, a 손가락(맨손) 또는 자루(연장)가 뻗는 쪽, b 손바닥이 보는 쪽(맨손), off 쥔 곳에서 닿는 곳까지: 맨손은 손끝까지의 길이, 연장은 [옆, 위] */
const bell = (x, w) => Math.exp(-(x * x) / (w * w)), TIP = .088; function wrist(r, f, s, [p, a, b], off, o) {
  const hl = f.hold[s], sg = s === 'L' ? 1 : -1; if (b) { X.set(...a).normalize().multiplyScalar(sg); Z.set(...b); Z.addScaledVector(X, -Z.dot(X)).normalize(); Y.crossVectors(Z, X); H.set(...p).addScaledVector(X, -sg * (off ?? TIP)); }
  else { Y.set(...a).normalize(); r.at('uarm' + s, U); H.set(...p); if (off) H.addScaledVector(Y, -off[1]); for (let i = 0; i < (off ? 3 : 1); i++) { X.copy(H).sub(U); X.addScaledVector(Y, -X.dot(Y)).normalize().multiplyScalar(sg); if (off) H.set(...p).addScaledVector(Y, -off[1]).addScaledVector(X, -off[0]); } Z.crossVectors(X, Y); }
  o.q.setFromRotationMatrix(M.makeBasis(X, Y, Z)).multiply(q1.copy(hl.quaternion).invert()); o.p.copy(H).sub(W.copy(hl.position).applyQuaternion(o.q)); return o;
}
const w0 = { p: V(), q: Q() }, w1 = { p: V(), q: Q() }, PL = { L: V(.80, -.42, -.42).normalize(), R: V(-.80, -.42, -.42).normalize() }, pole = V();
const hand0 = () => ({ p: V(), q: Q(), w: 0, p0: V(), q0: Q(), w0: 0 }), keepOf = h => h.gi ||= { L: hand0(), R: hand0(), n: -1, u: 0 };
/* 손 s 를 보낸다. A1 에서 B1 으로 k 만큼 옮겨 간다. w 는 힘(0 이면 동작 자료 그대로) */
function reach(h, r, f, s, A1, w, B1, k = 0, pl) {
  const g = keepOf(h)[s], c = g.w0 * (1 - smooth(0, 9, h.at - h.gi.u)); wrist(r, f, s, A1[0], A1[1], w0); if (B1 && k > 0) { wrist(r, f, s, B1[0], B1[1], w1); w0.p.lerp(w1.p, k); w0.q.slerp(w1.q, k); } if (c > 0) { w0.p.lerp(g.p0, c); w0.q.slerp(g.q0, c); w = Math.max(w, c); }
  g.p.copy(w0.p); g.q.copy(w0.q); g.w = w; if (w > .001) limb(r, 'uarm' + s, 'farm' + s, 'hand' + s, w0.p, pole.copy(pl || PL[s]), w0.q, w);
}
/* 일을 마치거나 그만두면 손이 하던 자리에서 부드럽게 풀려난다 */
export function relax(h, o) { const g = h.gi; if (!g || !(g.L.w > .01 || g.R.w > .01)) return; g.n = -1; const was = o.after; o.after = (r, f) => { was?.(r, f); for (const s of ['L', 'R']) { const q = g[s]; q.w *= .80; if (q.w > .01) limb(r, 'uarm' + s, 'farm' + s, 'hand' + s, w0.p.copy(q.p), pole.copy(PL[s]), w0.q.copy(q.q), smooth(0, 1, q.w)); else q.w = 0; } }; }
/* ── 몸 ── a 까지 앉고, b 에서 c 까지 일어선다. up: 윗몸을 세우고 들여다보는 정도 */
function squat(q, h, t, a, b, c, up) { if (t < a) A.sample('fix', lerp(.04, 1.05, ez(t / a, 0)), 0, q); else if (t > b) A.sample('fix', lerp(5.38, 6.30, smooth(b, c, t)), 0, q); else A.sample('fix', 1.22 + Math.sin(h.life * 2.1) * .06, 0, q); if (up > .001) { A.sample('kneel', 1.9 + Math.sin(h.life * 1.7) * .08, 0, P[2]); split(q, P[2], up, P[1]); A.copy(P[1], q); } }
const HANDS = { scoop: [[.42, .55, .34], [.30, .30, .22]], claw: [[.75, .85, .55], [.45, .35, .25]], cup: [[.50, .62, .40], [.34, .28, .20]], pinch: [[.80, .95, .45], [.72, .52, .32]], flat: [[.10, .14, .08], [.05, .10, .08]] };
/* 들여다보기: 찾은 것을 얼굴 앞으로 */
const eye = (r, x, y, z) => { r.at('head', U); return [U.x + x, U.y + y, U.z + z]; }, bust = (r, x, y, z) => { r.at('chest', U); return [U.x + x, U.y + y, U.z + z]; }, hip = (r, s) => { r.at('hips', U); return [U.x + (s === 'L' ? .21 : -.21), U.y + .04, U.z - .02]; };
const HIPF = { L: [[-.1, -.95, -.2], [-1, 0, 0]], R: [[.1, -.95, -.2], [1, 0, 0]] };
/* ── 종류마다의 몸놀림 ── 몸·기울기·표정을 정하고 손을 보내는 함수를 돌려준다. S 는 몸 기준으로 옮긴 닿을 곳 */
const DO = {
  /* 두 손으로 흙을 번갈아 퍼내다가, 깊이 찔러 넣어 뼈를 뽑아 들고 들여다본다 */
  bone(h, t, o, FC, out) {
    const up = smooth(77, 90, t), i = clamp(Math.floor((t - 9) / 10), 0, 3), on = t > 9 && t < 55, sd = i & 1 ? 1 : -1, u = t - 17 - 10 * i, dip = on ? bell(u - 1, 4) : 0, draw = on ? bell(u - 6, 4) : 0, deep = smooth(50, 58, t) * (1 - smooth(74, 79, t)), str = smooth(60, 73, t) * (1 - smooth(74, 77, t)), jerk = t > 74 ? bell(t - 77, 4) : 0;
    out.fn = q => { squat(q, h, t, 13, 108, 122, up); q.h[1] -= deep * .03; }; o.lean = [.20 * smooth(3, 13, t) * (1 - up) + dip * .15 - draw * .07 + deep * .13 - str * .14 + Math.sin(t * 1.9) * .014 * str - jerk * .34 + up * .05, on ? -sd * (.20 * dip + .07 - .16 * draw) : 0, on ? sd * .05 * dip : 0];
    out.hands = t < 54 ? [HANDS.scoop, HANDS.scoop] : [t > 97 ? 'relax' : 'grip', 'grip']; FC.fierce = on ? .25 : str * .9; FC.open = str * .5 + (t > 86 && t < 96 ? .35 : 0) + jerk * .6; FC.smile = up; FC.blink = t > 88 && t < 95 ? .7 : 0; out.eye = t < 78 ? 'S' : 'R';
    return (r, f, S, ax) => {
      const sc = (x, c) => [[c - 7, add(S, x * .12, .15, .05), [-x * .12, -.62, .78], [0, -.72, -.62]], [c, add(S, x * .08, -.10, .07), [0, -.94, .34], [0, -.34, -.94], 1], [c + 5, add(S, x * .10, -.08, -.14), [0, -.74, .67], [0, -.55, -.84], 3], [c + 9, add(S, x * .33, .15, -.20), [x * .82, -.22, .52], [x * .10, .58, -.80], 2]], y = ax[0] < 0 ? ax.map(v => -v) : ax, hv = bust(r, .0, -.02 + jerk * .06, .40), lk = eye(r, -.02, -.25, .37), C = along([[56, S, y], [60, S, y], [74, add(S, Math.sin(t * 1.9) * .007, .03, 0), y], [80, hv, [.98, .16, .10], 0, 2], [88, lk, [.95, .28, .08]], [97, add(lk, .01, .015, 0), [.92, -.10, .36]], [103, lk, [.95, .20, .1]], [112, bust(r, -.27, .06, -.10), [.45, .10, -.88]]], t), at = d => [[C[0][0] + C[1][0] * d, C[0][1] + C[1][1] * d, C[0][2] + C[1][2] * d], C[1], null], k = smooth(51, 58, t), gone = 1 - smooth(110, 120, t);
      reach(h, r, f, 'R', [along([...sc(-1, 17), ...sc(-1, 37)], t)], smooth(3, 10, t) * gone, [at(-.13)], k); reach(h, r, f, 'L', [along([[8, add(S, .17, .0, -.10), [-.1, -.80, .60], [0, -.60, -.80]], ...sc(1, 27), ...sc(1, 47)], t)], smooth(3, 10, t) * (1 - smooth(97, 106, t)), [at(.13)], k);
    };
  },
  /* 곡괭이를 머리 뒤까지 들었다가 결정이 박힌 자리를 두 번 내리찍는다. 튀어 오른 결정은 왼손으로 잡아챈다 */
  ore(h, t, o, FC, out) {
    const top = t < 24 ? smooth(0, 13, t) : 1 - (1 - smooth(29, 43, t)), sw = t < 34 ? clamp((t - 17) / 7) : clamp((t - 43) / 7), hit1 = t >= 24 && t < 43, k = t < 24 ? sw ** 1.9 : hit1 ? 1 - smooth(29, 42, t) : sw ** 2.1, u = t < 43 ? t - 24 : t - 50, rec = u >= 0 ? Math.exp(-u * .30) * Math.sin(u * 1.05) : 0, pry = t > 53 && t < 60 ? Math.sin((t - 53) / 7 * PI) : 0, end = smooth(58, 72, t);
    out.fn = q => { const c = t < 24 ? (t < 17 ? lerp(1.18, 1.86, smooth(0, 17, t)) : lerp(1.86, 2.14, sw ** 1.4)) : t < 43 ? (t < 29 ? 2.14 : lerp(2.24, 3.30, smooth(29, 42, t))) : lerp(3.30, 3.62, sw ** 1.4); A.sample('mine', c, 1, q); if (end > 0) { A.sample('idle', h.life, 1, P[0]); A.mix(q, P[0], end, q); } }; out.fade = .14;
    o.lean = [-.16 * (1 - k) * top * (1 - end) + .10 * k * (1 - end) - rec * .05 - pry * .10 + end * .06, (-.30 * (1 - k) + .12 * k) * (1 - end) * Math.max(top, .3), 0]; out.hands = t < 54 ? ['grip', 'grip'] : [t < 69 ? 'open' : t < 93 ? 'hold' : 'relax', 'grip']; FC.fierce = 1 - end; FC.open = (sw > .2 && k > .1 && u < 4 ? .7 : 0) + pry * .4; FC.smile = end; out.eye = t < 56 ? 'S' : t < 70 ? 'F' : 'L';
    return (r, f, S) => {
      const D = [0, .06 - .10 * k, 1], tip = add(S, 0, -.01 + rec * .05 + (t > 50 ? .0 : .0), -rec * .03 - pry * .04); wrist(r, f, 'R', [tip, [0, .10 + pry * .30, .99], null], [-.275, .365], w1); const sp = arr(w1.p); r.at('chest', U); const cy = U.y, cz = U.z, T = [-.15, cy + .56, cz - .02], B = [-.12, cy + .62, cz + .58], a = lerp(2.62, .10 + pry * .30, k ** 1.5), Yd = [lerp(.16, 0, k), Math.sin(a), Math.cos(a)]; void D;
      /* 손의 길은 어깨 위에서 앞으로 크게 도는 활꼴이고, 곡괭이 머리는 늦게 따라오다 끝에서 채찍처럼 꺾인다 */ const e = 1 - k, qx = v => e * e * T[v] + 2 * e * k * B[v] + k * k * SP[v]; SP[0] = sp[0]; SP[1] = sp[1]; SP[2] = sp[2]; wrist(r, f, 'R', [[qx(0), qx(1), qx(2)], Yd, null], null, w0);
      const rest = hip(r, 'R'), p = [qx(0), qx(1), qx(2)], g = 1 - end, hold = [add(rest, -.06, -.02, .12), [-.12, -.42, .90], null], pull = h.gi; void pull; reachRaw(h, r, f, 'R', w0, smooth(0, 6, t) * (1 - smooth(88, 98, t)), hold, end);
      wrist(r, f, 'R', end > .5 ? hold : [p, Yd, null], null, w0); const pr = [p[0] - Yd[0] * .15, p[1] - Yd[1] * .15, p[2] - Yd[2] * .15], c = [bust(r, .16, .02, .40), [-.35, .25, .90], [0, .92, -.30]], look = [eye(r, .06, -.24, .34), [-.45, .35, .80], [0, .75, -.60]], st = [hip(r, 'L'), ...HIPF.L], K = along([[58, ...c], [66, add(c[0], 0, .05, .02), c[1], c[2]], [70, add(c[0], .0, -.03, -.03), c[1], c[2], 1], [80, ...look], [88, ...look], [97, ...st]], t); reach(h, r, f, 'L', [[pr, Yd, null]], smooth(1, 7, t) * (1 - smooth(94, 100, t)), [K, .03], smooth(53, 60, t)); void g;
    };
  },
  /* 왼손으로 줄기를 모아 쥐고 단검으로 밑동을 두 번에 벤다. 향을 맡아 보고 넣는다 */
  herb(h, t, o, FC, out) {
    const up = smooth(33, 46, t), cut = bell(t - 21, 3) + bell(t - 30, 3); out.fn = q => squat(q, h, t, 11, 62, 77, up);
    o.lean = [.22 * smooth(2, 12, t) * (1 - up) + cut * .04 + smooth(44, 48, t) * smooth(56, 52, t) * .10, -.08 * cut, 0]; out.hands = [t < 11 ? 'open' : t < 66 ? 'fist' : 'relax', t < 40 ? 'grip' : 'relax']; FC.smile = up; FC.blink = t > 45 && t < 53 ? 1 : 0; out.eye = t < 31 ? 'S' : 'L';
    return (r, f, S) => { const gp = add(S, .01, .13, .0), lk = eye(r, .05, -.20, .27), kn = (t0, z) => [t0, add(S, .05, .02, z), [.86, -.22, .30]], w = smooth(2, 9, t); reach(h, r, f, 'L', [along([[0, add(gp, .20, .12, -.10), [-.2, .9, .2]], [11, gp, [0, 1, .1]], [29, add(gp, .01, .02, 0), [.1, 1, 0]], [32, add(gp, .03, .16, -.10), [.1, 1, .1], 0, 2], [45, lk, [-.10, .95, .20]], [54, add(lk, -.02, .05, -.05), [-.05, .95, .12]], [66, hip(r, 'L'), [.2, .3, -.9]]], t)], w * (1 - smooth(64, 75, t))); reach(h, r, f, 'R', [along([[4, add(S, -.12, .12, -.10), [.7, -.5, .4]], kn(13, .10), kn(21, -.08), kn(24, .10), [30, add(S, .06, .02, -.12), [.86, -.22, .30], 0, 1], [34, add(S, -.10, .16, -.16), [.8, .2, .3], 0, 2], [44, hip(r, 'R'), [0, -.9, .2]]], t), [0, .19]], w * (1 - smooth(38, 47, t))); };
  },
  /* 작은 버섯을 한 손에 하나씩 뽑고, 큰 버섯은 비틀어 뽑아 냄새를 맡는다 */
  mush(h, t, o, FC, out) {
    const up = smooth(54, 66, t), a = t < 34 ? (t < 22 ? -1 : 1) : 0, d = bell(t - 18, 3) + bell(t - 28, 3) + bell(t - 52, 3) * 1.6; out.fn = q => squat(q, h, t, 12, 76, 91, up); o.lean = [.24 * smooth(2, 12, t) * (1 - up) - d * .07, a * -.10 * smooth(8, 14, t) * smooth(38, 32, t), Math.sin(clamp((t - 38) / 11) * TAU * 1.5) * .035]; out.hands = [t < 22 || t > 34 && t < 38 ? 'relax' : t < 34 ? HANDS.pinch : 'relax', t < 36 ? HANDS.pinch : t < 80 ? 'grip' : 'relax']; FC.smile = up; FC.blink = t > 62 && t < 68 ? 1 : 0; FC.fierce = smooth(38, 42, t) * smooth(52, 49, t) * .6; out.eye = t < 52 ? 'S' : 'R';
    return (r, f, S, ax, lo, n) => {
      const Pt = (i, d) => n.pt?.[i] ? lo(n.pt[i]) : add(S, d, -.04, -.04), a0 = Pt(0, -.14), a1 = Pt(1, .14), hR = hip(r, 'R'), hL = hip(r, 'L'), F = [0, -.86, .50], N = x => [-x * .8, -.3, -.5], w = smooth(2, 9, t), tw = Math.sin(clamp((t - 38) / 11) * TAU * 1.5), lk = eye(r, -.03, -.23, .30);
      reach(h, r, f, 'R', [along([[4, add(a0, -.04, .16, -.08), F, N(-1)], [14, a0, F, N(-1)], [17, add(a0, 0, .01, 0), F, N(-1)], [22, add(a0, -.05, .22, -.14), [.1, -.6, .7], N(-1), 2], [29, add(hR, .02, .06, .08), ...HIPF.R], [36, add(S, -.03, .02, -.02), [.35, -.55, .75], [.8, -.1, -.4]]], t)], w * (1 - smooth(82, 90, t)), [along([[36, add(S, 0, -.02, 0), [tw * .22, 1, .12]], [49, add(S, 0, .0, 0), [tw * .22, 1, .12]], [54, add(S, -.02, .20, -.12), [.1, 1, .1], 0, 2], [64, lk, [.12, .96, .1]], [72, add(lk, 0, .05, -.04), [.05, .96, .2]], [82, hR, [-.2, .3, -.9]]], t)], smooth(33, 38, t));
      reach(h, r, f, 'L', [along([[6, add(a1, .10, .16, -.12), F, N(1)], [23, a1, F, N(1)], [27, add(a1, 0, .01, 0), F, N(1)], [32, add(a1, .05, .22, -.14), [-.1, -.6, .7], N(1), 2], [40, add(hL, 0, .06, .08), ...HIPF.L]], t)], w * (1 - smooth(37, 44, t)));
    };
  },
  /* 익은 열매를 두 손으로 번갈아 톡톡 딴다 */
  fruit(h, t, o, FC, out) {
    const up = smooth(46, 58, t), H4 = [14, 22, 31, 40], d = H4.reduce((s, c) => s + bell(t - c - 1, 2.4), 0); out.fn = q => squat(q, h, t, 11, 66, 81, Math.max(.45 * smooth(4, 12, t), up)); o.lean = [.26 * smooth(2, 12, t) * (1 - up) - d * .05, 0, 0]; out.hands = [t > 48 ? 'relax' : HANDS.pinch, t < 44 ? HANDS.pinch : t < 70 ? 'grip' : 'relax']; FC.smile = up; out.eye = t < 43 ? 'S' : 'R';
    return (r, f, S, ax, lo, n) => {
      const pts = H4.map((c, i) => ({ c, p: n.pt?.[i] ? lo(n.pt[i]) : add(S, i & 1 ? .12 : -.12, .05, -.18) })), w = smooth(2, 9, t), run = s => { const x = s === 'L' ? 1 : -1, F = [-x * .25, -.10, .96], N = [-x * .75, -.55, .10], K = [[2, bust(r, x * .16, -.12, .26), F, N]], me = pts.filter((q, i) => (i & 1 ? 'L' : 'R') === s); for (const q of me) K.push([q.c - 2, q.p, F, N], [q.c, q.p, F, N], [q.c + 3, add(q.p, x * .03, -.05, -.13), F, N, 2], [q.c + 7, bust(r, x * .10, -.20, .24), [-x * .5, .1, .85], [-x * .2, .8, -.3]]); return along(K, t); }, lk = eye(r, -.03, -.24, .31);
      reach(h, r, f, 'R', [run('R')], w * (1 - smooth(70, 79, t)), [along([[42, bust(r, -.10, -.14, .28), [.05, .97, .1]], [54, lk, [.08, .96, .12]], [62, lk, [-.1, .95, .2]], [71, hip(r, 'R'), [-.2, .3, -.9]]], t)], smooth(40, 46, t)); reach(h, r, f, 'L', [run('L')], w * (1 - smooth(48, 58, t)));
    };
  },
  /* 볏단을 왼팔에 안듯 모아 쥐고 세 번에 베어 어깨에 멘다 */
  crop(h, t, o, FC, out) {
    const up = smooth(42, 56, t), u = t < 38 ? ((t - 12) / 8 % 1 + 1) % 1 : 0, saw = t > 12 && t < 38 ? Math.sin(u * TAU) : 0; out.fn = q => squat(q, h, t, 12, 64, 84, up); o.lean = [.26 * smooth(2, 12, t) * (1 - up) + saw * .02, saw * .07, 0]; out.hands = [t < 11 ? 'open' : t < 78 ? 'fist' : 'relax', t < 48 ? 'grip' : 'relax']; FC.smile = up; FC.fierce = smooth(16, 22, t) * smooth(42, 38, t) * .5; out.eye = t < 40 ? 'S' : 'L';
    return (r, f, S) => { const g = add(S, .02, .24, -.02), w = smooth(2, 9, t), ch = bust(r, .14, -.02, .34), sh = bust(r, .17, .06, .14); reach(h, r, f, 'L', [along([[0, add(g, .24, .10, -.12), [-.5, .8, .2]], [12, g, [0, 1, .05]], [38, add(g, .01, .02, -.02), [.06, 1, 0]], [43, add(g, .05, .16, -.12), [.1, 1, .05], 0, 2], [56, ch, [.10, .97, .22]], [66, ch, [.05, .97, .25]], [76, sh, [.30, .85, -.45]]], t)], w * (1 - smooth(76, 85, t))); reach(h, r, f, 'R', [along([[4, add(S, -.16, .10, -.12), [.8, -.2, .5]], [12, add(S, .05, .0, .10), [.90, -.16, .30]], [20, add(S, .05, .0, -.10), [.90, -.16, .30], 0, 3], [23, add(S, .05, .0, .10), [.90, -.16, .30]], [28, add(S, .05, .0, -.10), [.90, -.16, .30], 0, 3], [31, add(S, .06, .0, .11), [.90, -.16, .30]], [38, add(S, .07, .0, -.17), [.90, -.12, .30], 0, 1], [43, add(S, -.12, .16, -.20), [.8, .3, .3], 0, 2], [52, hip(r, 'R'), [0, -.9, .2]]], t), [0, .19]], w * (1 - smooth(46, 56, t))); };
  },
  /* 덩굴을 두 손으로 감아쥐고 온몸으로 잡아당겨 뜯어낸 다음, 팔에 둘둘 감는다 */
  vine(h, t, o, FC, out) {
    const p1 = smooth(12, 18, t) * (1 - smooth(18, 24, t)), p2 = smooth(24, 35, t), off = smooth(35, 39, t), str = p2 * (1 - off), st = Math.sin(clamp((t - 35) / 12) * PI) * (t < 47 ? 1 : 0), end = smooth(66, 84, t), wr = smooth(44, 50, t) * (1 - smooth(66, 72, t)); out.fn = q => { A.sample('rope', .4 + Math.sin(h.life * 2) * .02, 0, q); A.sample('idle', h.life, 1, P[0]); A.mix(P[0], q, smooth(0, 9, t) * (1 - end), q); q.h[2] -= (p1 * .08 + str * .24 + st * .16); q.h[1] -= p1 * .04 + str * .13 + st * .03; };
    o.lean = [.22 * smooth(2, 10, t) * (1 - p2) - p1 * .22 - str * .42 + Math.sin(t * 1.8) * .014 * str - st * .30, 0, 0]; out.hands = [t < 80 && t > 6 ? 'fist' : 'relax', t < 80 && t > 6 ? 'fist' : 'relax']; FC.fierce = Math.max(p1, str); FC.open = str * .6 + st * .5; FC.smile = smooth(46, 54, t); out.eye = t < 40 ? 'S' : 'R';
    return (r, f, S) => { const z = -p1 * .07 - str * .11 + Math.sin(t * 1.8) * .006 * str, w = smooth(2, 10, t) * (1 - smooth(80, 90, t)), g = (x, y) => [add(S, x, y, z + .02), [.30, .92, .05], null], c = bust(r, -.05, .04, .33), a = (t - 44) * .42, cr = along([[35, add(S, -.04, .06, -.22), [.2, .95, .1]], [43, c, [.1, .98, .1], 0, 2], [66, c, [.1, .98, .1]], [78, bust(r, -.26, -.02, .02), [.4, .7, -.6]]], t), cl = [add(c, .13 + Math.cos(a) * .07 * wr, -.10 + Math.sin(a) * .11 * wr, .02 + Math.cos(a) * .06 * wr), [.55, .80, .15], null]; reach(h, r, f, 'R', [g(-.04, .12)], w, [cr], off); reach(h, r, f, 'L', [g(.04, -.10)], w * (1 - smooth(64, 74, t)), [cl], off); };
  },
  /* 한 팔로 얼굴을 가리고 벌집 조각을 떼어 낸다 */
  hive(h, t, o, FC, out) {
    const shy = smooth(2, 12, t) * (1 - smooth(38, 48, t)), pull = smooth(26, 34, t) * (1 - smooth(34, 37, t)), end = smooth(70, 86, t), fl = shy * Math.sin(h.life * 21) * .5 * (Math.sin(h.life * 3.1) > .2 ? 1 : 0); out.fn = q => { A.sample('rope', .4 + Math.sin(h.life * 2) * .02, 0, q); A.sample('idle', h.life, 1, P[0]); A.mix(P[0], q, smooth(0, 9, t) * (1 - end), q); };
    o.lean = [.24 * smooth(2, 12, t) * (1 - smooth(36, 46, t)) - pull * .12, .22 * shy + fl * .05, -.08 * shy + fl * .03]; out.hands = [t < 40 ? 'open' : t < 74 ? HANDS.cup : 'relax', t < 16 ? 'open' : t < 36 ? HANDS.claw : t < 78 ? 'hold' : 'relax']; FC.pain = shy * .55; FC.blink = shy > .5 && Math.sin(h.life * 3.1) > .2 ? .8 : 0; FC.smile = smooth(42, 50, t); FC.open = t > 52 && t < 62 ? .4 : 0; out.eye = t < 36 ? 'S' : 'R';
    return (r, f, S) => { const w = smooth(2, 10, t), gd = eye(r, .10, .06, .22), lk = eye(r, -.05, -.24, .31); reach(h, r, f, 'L', [[add(gd, fl * .10, fl * .05, 0), [-.55, .80, .15], [-.1, .1, 1]]], w * (1 - smooth(76, 88, t)), [along([[40, add(lk, .04, -.15, -.02), [-.75, .05, .60], [.05, 1, 0]], [66, add(lk, .03, -.15, -.02), [-.75, .05, .60], [.05, 1, 0]], [78, hip(r, 'L'), ...HIPF.L]], t), .05], smooth(38, 48, t)); reach(h, r, f, 'R', [along([[4, add(S, -.08, .05, -.22), [.15, -.05, .98], [.6, -.6, 0]], [17, add(S, -.03, .02, .03), [.20, -.10, .97], [.6, -.7, 0], 1], [22, add(S, -.04, .02, -.02), [.20, -.25, .95], [.5, -.8, 0]], [26, add(S, -.03, .0, .05), [.20, -.25, .95], [.5, -.8, 0], 1], [34, add(S, -.04, -.02, -.10), [.20, -.35, .92], [.4, -.8, 0]]], t)], w * (1 - smooth(80, 90, t)), [along([[34, add(S, -.04, -.01, -.16), [.05, .97, .2]], [46, lk, [.10, .97, .15]], [56, add(lk, .02, .04, -.05), [.18, .95, .1]], [66, lk, [.10, .97, .15]], [79, hip(r, 'R'), [-.2, .3, -.9]]], t)], smooth(33, 38, t)); };
  },
  /* 살금살금 두 손을 벌려 다가가다가 덥석. 손가락 틈으로 들여다본다 */
  bug(h, t, o, FC, out) {
    const up = smooth(34, 46, t), jump = bell(t - 27, 3); out.fn = q => squat(q, h, t, 13, 70, 86, Math.max(.35 * (1 - smooth(20, 26, t)), up)); o.lean = [.20 * smooth(3, 14, t) * (1 - up) + jump * .16, Math.sin(t * .35) * .03 * smooth(22, 16, t), 0]; out.hands = t < 24 ? ['open', 'open'] : [HANDS.cup, HANDS.cup]; FC.fierce = 0; FC.open = jump * .6; FC.smile = up; out.eye = t < 30 ? 'S' : 'R';
    return (r, f, S) => { const w = smooth(2, 10, t) * (1 - smooth(76, 87, t)), lk = eye(r, 0, -.24, .33), op = smooth(48, 54, t) * (1 - smooth(60, 65, t)), wob = Math.sin(t * .9) * .006 * up, K = x => along([[4, add(S, x * .24, .20, -.20), [-x * .40, -.25, .88], [-x * .85, -.35, .1]], [20, add(S, x * .15, .09, -.05), [-x * .42, -.30, .86], [-x * .88, -.30, .1]], [23, add(S, x * .17, .12, -.06), [-x * .42, -.30, .86], [-x * .88, -.30, .1]], [26, add(S, x * .012, .035, .05), [-x * .30, -.35, .88], [-x * .80, -.60, 0], 1], [32, add(S, x * .012, .035, .05), [-x * .30, -.35, .88], [-x * .80, -.60, 0]]], t), hipK = s => [hip(r, s), ...HIPF[s]];
      reach(h, r, f, 'R', [K(-1)], w, [along([[34, add(S, 0, .08, -.06), [.62, -.10, .78], [.1, 1, .1]], [46, add(lk, wob, -.03, 0), [.72, .02, .70], [.05, 1, .05]], [66, add(lk, wob, -.03, 0), [.72, .02, .70], [.05, 1, .05]], [77, ...hipK('R')]], t), .045], smooth(31, 40, t)); reach(h, r, f, 'L', [K(1)], w * (1 - smooth(64, 74, t)), [along([[34, add(S, 0, .13, -.06), [-.62, -.10, .78], [-.1, -1, .1]], [46, add(lk, wob, .030 + op * .055, op * .01), [-.72, .02 + op * .30, .70], [-.05, -1, .05]], [66, add(lk, wob, .030 + op * .055, op * .01), [-.72, .02 + op * .30, .70], [-.05, -1, .05]]], t), .045], smooth(31, 40, t)); };
  },
  /* 흔적: 손끝으로 쓸어 보고 비벼서 살핀다 */
  x(h, t, o, FC, out) {
    const up = smooth(30, 40, t); out.fn = q => squat(q, h, t, 10, 46, 59, up * .8); o.lean = [.22 * smooth(2, 11, t) * (1 - up), Math.sin((t - 10) * .4) * .05 * smooth(8, 12, t) * smooth(30, 26, t), 0]; out.hands = ['relax', t < 28 ? HANDS.flat : HANDS.pinch]; out.eye = t < 30 ? 'S' : 'R';
    return (r, f, S) => { const w = smooth(2, 9, t) * (1 - smooth(48, 57, t)), lk = eye(r, -.05, -.17, .27); r.at('calfL', U); const kn = [U.x, U.y + .06, U.z + .02]; reach(h, r, f, 'R', [along([[4, add(S, -.10, .14, -.06), [0, -.6, .8], [0, -.8, -.5]], [10, add(S, .08, .012, .06), [.1, -.52, .85], [0, -.85, -.5]], [18, add(S, -.12, .012, -.02), [-.1, -.52, .85], [0, -.85, -.5], 3], [26, add(S, .09, .012, -.05), [.1, -.52, .85], [0, -.85, -.5], 3], [38, add(lk, 0, Math.sin(t * .8) * .006, 0), [.35, .85, .1], [.3, 0, -1]], [48, lk, [.35, .85, .1], [.3, 0, -1]]], t)], w); reach(h, r, f, 'L', [[kn, [-.5, -.25, .80], [0, -1, 0]], .04], w * .9); };
  },
  /* 함정 놓기: 두 손으로 눌러 심고 단단히 다진다 */
  set(h, t, o, FC, out) {
    const d = [14, 22, 30].reduce((s, c, i) => s + bell(t - c, 2.6) * (i > 1 ? 1.4 : 1), 0); out.fn = q => squat(q, h, t, 10, 40, 53, 0); o.lean = [.16 * smooth(2, 10, t) + d * .10, 0, 0]; out.hands = [HANDS.flat, HANDS.flat]; FC.fierce = .4; out.eye = 'S';
    return (r, f, S) => { const w = smooth(1, 8, t) * (1 - smooth(40, 50, t)), y = .15 - .11 * Math.min(1, d), tw = smooth(30, 36, t) * .5; for (const [s, x] of [['R', -1], ['L', 1]]) reach(h, r, f, s, [[add(S, x * .13, y, x * tw * .10), [-x * (.35 + tw * .4), -.40, .85], [-x * .15, -.95, -.2]], .05], w); };
  },
  /* 갈무리: 단검을 깊이 박고 세 번 당겨 가른 뒤, 두 손으로 뜯어낸다 */
  carve(h, t, o, FC, out, n) {
    const hi = n.p.y - h.y > .78, u = t < 14 ? 0 : clamp((t - 14) / 9 % 1), saw = t > 16 && t < 42 ? 1 : 0, st = bell(t - 14, 2.5), str = smooth(43, 53, t) * (1 - smooth(54, 57, t)), jerk = t > 53 ? bell(t - 57, 4) : 0, up = smooth(57, 70, t), dr = saw * Math.sin(u * PI);
    out.fn = q => { if (hi) { A.sample('rope', .4, 0, q); A.sample('idle', h.life, 1, P[0]); A.mix(P[0], q, smooth(0, 9, t) * (1 - smooth(78, 94, t)), q); } else squat(q, h, t, 11, 80, 95, up); }; o.lean = [.20 * smooth(2, 11, t) * (1 - up) + st * .14 - dr * .06 - str * .10 - jerk * .26 + Math.sin(t * 1.9) * .012 * str, .10 * saw * (u - .5) + (t < 13 ? -.22 * smooth(3, 10, t) : 0), 0]; out.hands = [t < 41 ? HANDS.flat : t < 82 ? 'grip' : 'relax', t < 78 ? 'fist' : 'relax']; FC.fierce = Math.max(saw * .5, str, st); FC.open = str * .5 + jerk * .6; FC.smile = up; out.eye = t < 58 ? 'S' : 'L';
    return (r, f, S, ax, lo, sp, nn) => {
      const N = nn, tx = [N[2], 0, -N[0]], tl = Math.hypot(...tx) || 1, T = tx.map(v => v / tl), D = [-N[0] * .8 + T[0] * .12, -N[1] * .8 - .35, -N[2] * .8 + .25], at = (a, d, y = 0) => [S[0] + T[0] * a + N[0] * d, S[1] + T[1] * a + N[1] * d + y, S[2] + T[2] * a + N[2] * d], w = smooth(1, 7, t), lk = eye(r, .06, -.24, .32), KN = [[0, at(-.05, .20, .16), D], [9, at(-.03, .26, .30), [-.05, -.96, .22]], [14, at(-.02, -.11), D, 0, 1], [17, at(-.02, -.11), D]]; for (let i = 0; i < 3; i++) KN.push([23 + i * 8, at(-.10 - i * .012, -.075, -.05), D, 0, 3], [26 + i * 8, at(.05, -.10, .03), D]);
      KN.push([46, at(-.02, -.09), D], [54, at(-.06, -.04, .03), D], [58, at(-.14, .16, .08), D, 0, 2], [72, hip(r, 'R'), [0, -.9, .25]]); reach(h, r, f, 'R', [along(KN, t), [0, .20]], w * (1 - smooth(72, 84, t)));
      const pr = [at(.17, .012, .02), [-T[0] * .55 + .0, .35, .75], N.map(v => -v)]; reach(h, r, f, 'L', [pr, .03], w * (1 - smooth(82, 93, t)), [along([[42, at(.05, .02, .02), [T[0] * .5, .85, T[2] * .5 - .1]], [53, at(.05, .06, .05 + Math.sin(t * 1.9) * .005), [T[0] * .5, .85, T[2] * .5 - .1]], [58, at(.06, .26, .18), [.2, .95, 0], 0, 2], [68, lk, [.12, .97, .1]], [76, lk, [-.12, .97, .15]], [84, hip(r, 'L'), [.2, .3, -.9]]], t)], smooth(37, 43, t));
    };
  },
  /* 쓰러진 친구를 흔들어 깨우고 일으킨다 */
  revive(h, t, o, FC, out) {
    const d = [16, 26, 36].reduce((s, c) => s + bell(t - c, 3), 0), lf = smooth(46, 66, t); out.fn = q => squat(q, h, t, 11, 200, 210, lf * .5); o.lean = [.24 * smooth(2, 11, t) * (1 - lf) + d * .08 - lf * .08, Math.sin(t * .63) * .05 * smooth(46, 40, t), 0]; out.hands = [HANDS.cup, HANDS.cup]; FC.pain = .5 * (1 - lf); FC.open = d * .6; FC.smile = lf; out.eye = 'S';
    return (r, f, S) => { const w = smooth(1, 9, t); for (const [s, x] of [['R', -1], ['L', 1]]) reach(h, r, f, s, [[add(S, x * .13, .05 - d * .05 + lf * .22, -.02 - lf * .06), [-x * .35, -.45, .82], [-x * .4, -.9, 0]], .05], w); };
  },
};
const SP = [0, 0, 0];
/* 이미 구해 둔 손목을 그대로 쓰는 쪽 (곡괭이) */
function reachRaw(h, r, f, s, a, w, B1, k) { const g = keepOf(h)[s], c = g.w0 * (1 - smooth(0, 9, h.at - h.gi.u)); w2.p.copy(a.p); w2.q.copy(a.q); if (k > 0) { wrist(r, f, s, B1, null, w1); w2.p.lerp(w1.p, k); w2.q.slerp(w1.q, k); } if (c > 0) { w2.p.lerp(g.p0, c); w2.q.slerp(g.q0, c); w = Math.max(w, c); } g.p.copy(w2.p); g.q.copy(w2.q); g.w = w; if (w > .001) limb(r, 'uarm' + s, 'farm' + s, 'hand' + s, w2.p.clone(), pole.copy(PL[s]), w2.q.clone(), w); }
const w2 = { p: V(), q: Q() }, LK = V(), Lp = V(), RQ = Q();
/* 이번 순간의 자세 */
export function gather(h, o, FC) {
  const gt = DO[h.gt] ? h.gt : 'x', t = h.at, n = spotFor(h), g = keepOf(h), out = { key: 'g' + gt + h.actN, fade: .16, hands: ['relax', 'relax'], two: 0, fn: null, eye: '' }; if (g.n !== h.actN) { g.n = h.actN; g.u = t; for (const s of ['L', 'R']) { const q = g[s]; q.p0.copy(q.p); q.q0.copy(q.q); q.w0 = q.w > .1 ? q.w : 0; } }
  const put_ = DO[gt](h, t, o, FC, out, n); o.after = (r, f) => { const R = f.root, lo = v => arr(R.worldToLocal(Lp.copy(v))); r.solve(); RQ.copy(R.quaternion).invert(); const S = lo(n.p), ax = n.ax ? arr(Lp.copy(n.ax).applyQuaternion(RQ)) : [1, 0, 0], nn = n.n ? arr(Lp.copy(n.n).applyQuaternion(RQ)) : [0, .6, -.8]; put_(r, f, S, ax, lo, n, nn); };
  if (out.eye === 'S') o.look = LK.copy(n.p); else if (out.eye === 'L' || out.eye === 'R') { h.body.hold[out.eye].getWorldPosition(LK); LK.y += .05; o.look = LK; } else if (out.eye === 'F' && FLY.length) o.look = LK.copy(FLY[FLY.length - 1].p); return out;
}
/* ── 손에 든 것 ── [손, 물건, 놓는 법] */
const SHOW = { ore: ['L', 70, 95, 'chunk'], bone: ['R', 75, 112, null], herb: ['L', 29, 66, 'herbs'], mush: ['R', 50, 82, 'musha'], fruit: ['R', 44, 71, 'sprig'], crop: ['L', 38, 80, 'sheaf'], vine: ['R', 36, 80, 'coil'], hive: ['R', 34, 79, 'comb'], bug: ['R', 34, 77, 'beetle'], carve: ['L', 55, 84, 'scute'] };
const TOOL = { ore: ['R', 'pick', 0, 98], herb: ['R', 'knife', 3, 42], crop: ['R', 'knife', 3, 50], carve: ['R', 'knife', 1, 76] };
export function inHand(h) {
  const gt = h.gt, t = h.at, out = [], a = TOOL[gt], b = SHOW[gt]; if (a && t >= a[2] && t < a[3]) out.push([a[0], a[1], '']); if (b && t >= b[1] && t < b[2]) { const n = spotFor(h); if (h !== G.me || h.gok) out.push([b[0], b[3] || n.key || 'boneb', 'find', gt === 'carve' ? n.kind : '']); } return out;
}
/* 튀어 오른 결정이 손까지 날아가는 길 */
export const FLY = [];
export function flyStep() { for (let i = FLY.length - 1; i >= 0; i--) { const q = FLY[i], h = q.h; if (++q.t > q.d || h.act !== 'gather' && !h.remote) { FLY.splice(i, 1); continue; } const k = q.t / q.d, b = h.body; if (b?.hold) { b.hold.L.getWorldPosition(LK); q.b.lerp(LK, k > .2 ? .5 : 1); } q.p.lerpVectors(q.a, q.b, k); q.p.y += 4 * .42 * k * (1 - k); } }
/* ── 닿는 순간 ── 나와 친구 모두 같은 때에 같은 일이 일어난다. t0 다음부터 t 까지 지나온 때를 본다 */
export function toil(h, t0, t) { const L = PLAN[h.gt]; if (!L) return; for (const [c, k, x] of L.hit) if (t0 < c && t >= c) strike(h, spotFor(h), k, x); }
const SOIL = [.13, .085, .05], hp = V(), OUTSIDE = 32;
function strike(h, S, k, x) {
  const me = h === G.me, o = S.o, p = S.p, sn = Math.sin(h.ry), cs = Math.cos(h.ry), cut = q => { if (me && o?.t && h.gok !== 0) nodeCut(o, q); }, snd = (n, o2) => SND.play(n, { x: p.x, y: p.y, z: p.z, ...o2 }), shake = (a, b) => { if (me) { G.cam.shake(a); if (b) G.cam.kick = Math.max(G.cam.kick, b); } }, sh = me ? 1 : .8; if (!me && Math.hypot(h.x - G.me.x, h.z - G.me.z) > OUTSIDE) return;
  const palm = s => { h.body?.hold?.[s]?.getWorldPosition(hp); return hp; }, leaves = (n, c = [.16, .34, .08], s = 1.6) => { for (let i = 0; i < n; i++) put(4, p.x + rnd(-.1, .1), p.y + rnd(0, .25), p.z + rnd(-.1, .1), rnd(-s, s), rnd(.4, 1.8), rnd(-s, s), rnd(.7, 1.6), c, 0, .035, .028, 5, 1.6, rnd(4, 9)); };
  switch (k) {
    case 'dig': { /* 흙을 뒤쪽 옆으로 퍼 던진다 */ const sx = x === 'L' ? 1 : -1, wx = cs * sx, wz = -sn * sx, q = palm(x), X0 = q.x + sn * .06, Z0 = q.z + cs * .06, y = Math.max(q.y - .02, G.area.h(X0, Z0) + .03); snd('dig', { vol: sh }); puff(X0, y, Z0, 4, .9, [.34, .25, .16], .10, .42, .7, .5); for (let i = 0; i < 9; i++) { const b = i === 4 && Math.random() < .5; FX.bit(b ? 'shard' : 'clod', X0, y + .03, Z0, wx * rnd(.7, 2.4) - sn * rnd(.4, 1.8) + rnd(-.5, .5), rnd(1.4, 2.9), wz * rnd(.7, 2.4) - cs * rnd(.4, 1.8) + rnd(-.5, .5), b ? rnd(.22, .42) : rnd(.35, 1.0)); } chips(X0, y + .02, Z0, 12, 2.4, SOIL, 0, .030, 10, .9); if (o) o.jt = 1; break; }
    case 'grab': snd('bones', { vol: sh }); puff(p.x, p.y - .05, p.z, 4, .7, [.34, .25, .16], .12, .45, .7, .4); if (o) o.jt = .8; break;
    case 'heave': { cut(S.key); snd('unearth', { vol: sh }); shake(.16); puff(p.x, p.y, p.z, 9, 1.8, [.36, .27, .17], .16, .80, .9, .8); for (let i = 0; i < 20; i++) { const b = i % 9 === 4; FX.bit(b ? 'shard' : 'clod', p.x + rnd(-.18, .18), p.y, p.z + rnd(-.18, .18), rnd(-1.7, 1.7) - sn * .5, rnd(1.5, 3.5), rnd(-1.7, 1.7) - cs * .5, b ? rnd(.25, .5) : rnd(.4, 1.2)); } chips(p.x, p.y + .03, p.z, 26, 3.2, SOIL, 0, .036, 10, 1); if (o) o.jt = 1.6; break; }
    case 'blow': { const q = palm('R'); snd('puff', { vol: sh }); puff(q.x + sn * .1, q.y, q.z + cs * .1, 4, .8, [.50, .42, .32], .06, .32, .6, .3); break; }
    case 'mine': case 'split': { const b = k === 'split', n = V(-sn * .75, .66, -cs * .75); snd(b ? 'hew2' : 'hew', { vol: sh }); FX.sparks(p.x, p.y, p.z, b ? 34 : 20, '#ffdf9a'); star(p.x, p.y, p.z, b ? .62 : .42, [1, .92, .72], 5, .10); light(p.x + n.x * .3, p.y + .3, p.z + n.z * .3, [1, .82, .55], b ? 16 : 9, 9); puff(p.x, p.y, p.z, b ? 7 : 4, 1.2, [.60, .58, .55], .10, .50, .8, .5); for (let i = 0; i < (b ? 14 : 8); i++) FX.bit('stone', p.x, p.y, p.z, n.x * rnd(.6, 2.8) + rnd(-1.4, 1.4), rnd(1.4, 3.8), n.z * rnd(.6, 2.8) + rnd(-1.4, 1.4), rnd(.16, .46)); chips(p.x, p.y, p.z, b ? 26 : 14, 3.6, [.40, .39, .38], 0, .026, 10, .8); shake(b ? .34 : .2, b ? .10 : .04);
      chips(p.x, p.y + .05, p.z, b ? 30 : 8, 3.6, [.22, .46, 1], 1.6, .030, 9, .9); if (o) o.jt = b ? 1.6 : 1; if (b) { cut(S.key); if (me && h.gok) { for (let i = 0; i < 6; i++) FX.bit('gem', p.x, p.y + .05, p.z, n.x * rnd(.4, 2) + rnd(-1.4, 1.4), rnd(2, 4), n.z * rnd(.4, 2) + rnd(-1.4, 1.4), rnd(.25, .6)); } FLY.push({ h, t: 0, d: 20, a: p.clone(), b: p.clone(), p: p.clone() }); if (me && !G.stop) G.stop = Math.max(G.stop || 0, 3); } break; }
    case 'catch': { const q = palm('L'); snd('snatch', { vol: sh }); glow(q.x, q.y + .08, q.z, 8, .8, [.4, .65, 1], 2.4, .03, .5); break; }
    case 'touch': snd('rustle', { vol: .7 * sh }); leaves(2); if (o) o.jt = .6; break; case 'cut': case 'saw': snd('reap', { vol: .8 * sh }); leaves(4, k === 'saw' ? [.62, .46, .14] : undefined); if (o) o.jt = .9; break;
    case 'reap': snd('reap2', { vol: sh }); cut('leaf'); leaves(12, o?.t === 'crop' ? [.66, .48, .14] : undefined, 2.2); chips(p.x, p.y, p.z, 6, 1.4, SOIL, 0, .022, 10, .9); if (o) o.jt = 1; break;
    case 'pluck': case 'pop': { const b = k === 'pop', q = b ? p : S.pt?.[x] || p; if (q.k || b) cut(b ? S.key : q.k); snd(b ? 'popout' : 'pluck', { vol: sh }); puff(q.x, q.y - .05, q.z, b ? 5 : 2, .7, [.36, .34, .20], .06, .30, .7, .5); for (let i = 0; i < (b ? 7 : 3); i++) FX.bit('clod', q.x, q.y - .05, q.z, rnd(-.9, .9), rnd(.8, 2), rnd(-.9, .9), rnd(.2, .5)); if (b) glow(q.x, q.y + .1, q.z, 12, .8, [.75, .85, 1], 1.4, .022, 1.2, -.2); if (o) o.jt = b ? 1.2 : .6; break; }
    case 'berry': { const q = S.pt?.[x]; if (q) cut(q.k); snd('pluck', { vol: sh, rate: 1.1 }); const c = q || p; for (let i = 0; i < 4; i++) put(4, c.x, c.y, c.z, rnd(-1, 1), rnd(.2, 1.4), rnd(-1, 1), rnd(.7, 1.4), [.16, .34, .08], 0, .032, .026, 5, 1.6, rnd(4, 9)); if (o) o.jt = .9; break; }
    case 'tug': snd('strain', { vol: sh }); leaves(6); if (o) o.jt = 1.4; break; case 'rip': snd('rip', { vol: sh }); cut('vinea'); leaves(26, undefined, 3); chips(p.x, p.y, p.z, 14, 2.6, [.20, .14, .09], 0, .026, 10, .9); shake(.14); if (o) o.jt = 2; break;
    case 'poke': snd('squish', { vol: .8 * sh }); if (o) o.jt = .8; chips(p.x, p.y, p.z, 5, 1.2, [.62, .38, .10], .1, .022, 10, .8); break;
    case 'comb': snd('squish2', { vol: sh }); if (o) o.jt = 1.4; chips(p.x, p.y, p.z, 14, 1.8, [.70, .42, .10], .2, .026, 10, .8); for (let i = 0; i < 16; i++) put(6, p.x - sn * .05, p.y, p.z - cs * .05, rnd(-.7, .7) - sn * .6, rnd(-.2, .9), rnd(-.7, .7) - cs * .6, rnd(.5, .9), [1, .62, .08], 0, .030, .022, 8, .5); break;
    case 'clap': cut('beetle'); snd('clasp', { vol: sh }); puff(p.x, p.y, p.z, 3, .6, [.55, .50, .40], .06, .26, .5, .4); glow(p.x, p.y + .05, p.z, 10, 1.0, [.85, 1, .45], 2.6, .024, .6); if (o) o.jt = .8; break; case 'peek': { const q = palm('R'); snd('chirp', { vol: .8 * sh }); glow(q.x, q.y + .05, q.z, 8, .4, [.70, 1, .45], 2.6, .018, .8, -.3); break; }
    case 'rub': snd('rub', { vol: .8 * sh }); puff(p.x + rnd(-.08, .08), p.y, p.z + rnd(-.08, .08), 2, .4, [.42, .34, .24], .05, .24, .6, .3); break; case 'pinch': { const q = palm('R'); for (let i = 0; i < 6; i++) put(5, q.x + rnd(-.02, .02), q.y - .02, q.z + rnd(-.02, .02), rnd(-.1, .1), 0, rnd(-.1, .1), .8, SOIL, 0, .008, .006, 5, .5, 9); break; }
    case 'tap': case 'press': snd('tap', { vol: (k === 'press' ? 1 : .7) * sh }); puff(p.x, p.y + .02, p.z, 3, .7, [.42, .34, .24], .06, .30, .6, .3); break;
    case 'stab': case 'slice': { const b = k === 'stab', c = [.62, .22, .20]; snd(b ? 'gash' : 'flay', { vol: sh }); chips(p.x, p.y, p.z, b ? 10 : 6, 1.8, FX.hide?.(S.kind) || [.55, .42, .36], 0, .022, 9, .9); for (let i = 0; i < (b ? 8 : 5); i++) put(1, p.x, p.y, p.z, -sn * rnd(.4, 2) + rnd(-1, 1), rnd(.4, 2.2), -cs * rnd(.4, 2) + rnd(-1, 1), rnd(.16, .36), [1, .80, .62], 1.6, .008, .004, 7, 1, 0, .018); void c; if (b) shake(.08); break; }
    case 'tear': snd('tear', { vol: sh }); shake(.14); chips(p.x, p.y, p.z, 22, 2.8, FX.hide?.(S.kind) || [.55, .42, .36], 0, .030, 9, 1); FX.sparks(p.x, p.y, p.z, 12, '#ffe4c0'); break;
    case 'shake': snd('rub', { vol: .7 * sh }); break; case 'lift': snd('rustle', { vol: .7 * sh }); break;
  }
}
