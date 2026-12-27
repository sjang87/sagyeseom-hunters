/* 몬스터의 움직임. 자세는 모두 시간과 상태로 계산한다 */
import * as THREE from '../lib/three.module.js';
import { V, turn } from './rig.js'; import { G, FX, ease } from './core.js';
const sin = Math.sin, cos = Math.cos, PI = Math.PI, TAU = PI * 2, mix = (a, b, t) => a + (b - a) * t, cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x, ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
/* 자세를 이루는 값들. 앞줄은 상태가, 뒷줄은 공격 동작이 정한다
   by 몸 높이 bz 앞으로 bx 옆으로 bp 앞으로 숙임 br 옆으로 기움 bw 몸 비틀기 / hy 고개 옆 hp 고개 아래 he 목 뻗기 hl 고개 들기 hr 고개 기울기 mo 입 / ty 꼬리 옆 tp 꼬리 들기 / cr 웅크림 sv 떨림 puff 부풀기 fl fr 왼·오른 앞발 들기 fs 앞발 휘두르기 / wo 날개 펴기 wf 날개 위아래 ws 날개 앞뒤 */
export const KEYS = ['flop', 'sit', 'limp', 'weary', 'daze', 'bind', 'shock', 'buck', 'dead', 'cry', 'ball', 'blind', 'graze', 'fly', 'by', 'bz', 'bx', 'bp', 'br', 'bw', 'hy', 'hp', 'he', 'hl', 'hr', 'mo', 'ty', 'tp', 'cr', 'sv', 'puff', 'fl', 'fr', 'fs', 'wo', 'wf', 'ws'];
/* 몸의 치수. r 걸어 다닐 때의 반지름, turn 도는 빠르기, pace 빠르기 배수, hits 맞는 자리(뼈, 자리, 반지름), discs 발로 막히는 원, seat 올라타는 자리 */
export const SPEC = {
  snail: {
    r: 1.9, yaw: 1, turn: 2.1, pace: 4.8, top: 4.8, meet: [9.6, 1.05], view: 1.9, sl: 2.4, look: ['neck2'], seat: ['shell', .62, 4.42, -1.16, -.42, -.24], rc: [.80, .32, 2.8, 1], tailR: 4.4, tailB: .65, flinch: { bz: -5, hl: 7, br: 1.6 },
    hits: { head: [['head', 0, 1.68, 3.0, .78], ['neck2', 0, 1.35, 2.1, .72], ['eyeBL', .5, 2.8, 3.35, .30], ['eyeBR', -.5, 2.8, 3.35, .30]], shell: [['shell', 0, 2.55, -.25, 1.5], ['shell', 0, 3.6, -.45, .95]], tail: [['tail3', 0, .45, -2.9, .62], ['tail4', 0, .4, -3.7, .52], ['stem1', 0, .8, -4.25, .42]], foot: [['hip', 0, .75, .3, 1.05], ['hip', 0, .7, -1.05, .95], ['neck1', 0, .85, 1.25, .9], ['tail2', 0, .55, -2.2, .68]] },
    discs: [['hip', 1.45], ['neck1', 1.0], ['neck2', .8, -.9], ['head', .78, -.8], ['tail1', .95], ['tail2', .75], ['tail4', .45]],
  },
};
/* 새 날개: k 0 활짝, 1 접기. flap 퍼덕임(라디안), tw 비틀기 */
const FD = { wa: [[.22, -.62, -.75], [1, .15, .30]], wb: [[.10, .30, .95], [1, .1, -.10]], wc: [[-.10, -.86, -.50], [1, .1, .15]] }, qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qz = new THREE.Quaternion(), ZA = V(0, 0, 1), XA = V(1, 0, 0);
export function wings(r, k, flap = 0, sweep = 0, side = [1, -1], bend = 0, tw = 0) {
  const w = r.b.m.meta.wing, P = [w.S, w.E, w.W, w.T].map(a => V(...a)); r.solve(); const body = r.qm[r.ix.chest];
  for (const s of side) {
    const n = s > 0 ? 'L' : 'R', m = v => { const o = v.clone(); o.x *= s; return o; }; const d = [P[1].clone().sub(P[0]), P[2].clone().sub(P[1]), P[3].clone().sub(P[2])], up = V(0, 1, 0), ks = Array.isArray(k) ? k[s > 0 ? 0 : 1] : k, fa = Array.isArray(flap) ? flap[s > 0 ? 0 : 1] : flap; const fl = [fa, fa * 1.25 - bend * .5, fa * 1.55 - bend], out = [];
    ['wa', 'wb', 'wc'].forEach((nm, i) => {
      const d0 = m(d[i]); qa.setFromAxisAngle(ZA, fl[i] * s); if (sweep) qa.multiply(qz.setFromAxisAngle(V(0, 1, 0), sweep * s * [.5, 1, 1.2][i])); turn(d0, up, m(V(...FD[nm][0])), m(V(...FD[nm][1])), qb); const q = qa.clone().slerp(qb, ss(0, 1, cl(ks * 1.12 - [0, .06, .12][i] * (1 - ks)))); if (tw) q.premultiply(qz.setFromAxisAngle(XA, tw * [.55, .85, 1][i])); q.premultiply(body); r.abs(nm + n, q); out.push(q);
    });
    const kk = ss(0, 1, ks), go = (nm, d0, base, fold, lift) => { qa.copy(base); turn(m(d0), up, m(fold), m(V(1, .12, .10)), qb).premultiply(body); r.abs(nm, qa.slerp(qb, kk)); };
    go('wt' + n, V(.17, 0, -1), out[0], V(-.10, -.52, -.84));
    for (let i = 0; i < w.np; i++) { const t = i / (w.np - 1), a = -.10 + 1.36 * t ** .9; go(`p${i}${n}`, V(cos(a), -.03, -sin(a)), out[2], V(-.20 + .05 * t, -.80 + .10 * t, -.56 - .08 * t)); }
    for (let i = 0; i < w.ns; i++) { const t = (i + .5) / w.ns, a = 1.30 + .24 * t; go(`s${i}${n}`, V(cos(a), -.03, -sin(a)), out[1], V(-.12, -.74 + .10 * t, -.64 - .06 * t)); }
  }
}
/* ── 늦게 따라오는 부위 ── 끝점을 세계에 두고 용수철로 끌어온다. [뼈, 끝점 x,y,z, 세기, 가라앉힘, 가장 큰 각도] */
const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), a1 = V(), a2 = V(), a3 = V(), a4 = V(), a5 = V();
function jig(m, r, dt, L) {
  const R = m.b.root, k0 = m.scale; q0.copy(R.quaternion).invert(); if (dt > .05) dt = .05;
  for (const [n, x, y, z, k, d, w] of L) {
    const i = r.ix[n]; r.solve(i); const sm = r.sm[i]; if (sm < .2) { delete m.jg[n]; continue; } const o = a1.set(x, y, z).sub(m.b.rest[n]), len = o.length() * sm * k0, dir = a2.copy(o).normalize().applyQuaternion(r.qm[i]).applyQuaternion(R.quaternion), base = a3.copy(r.pm[i]).applyMatrix4(R.matrix), tgt = a4.copy(base).addScaledVector(dir, len); let s = m.jg[n]; if (!s || s.p.distanceToSquared(tgt) > 9) s = m.jg[n] = { p: tgt.clone(), v: V() };
    s.v.addScaledVector(a5.subVectors(tgt, s.p), k * dt).multiplyScalar(Math.exp(-d * dt)); s.p.addScaledVector(s.v, dt); a5.subVectors(s.p, base).normalize(); const c = dir.dot(a5), a = Math.acos(cl(c, -1, 1)); if (a > w) a5.lerp(dir, 1 - w / a).normalize(); s.p.copy(base).addScaledVector(a5, len);
    dir.applyQuaternion(q0); a5.applyQuaternion(q0); r.abs(n, q1.setFromUnitVectors(dir, a5).multiply(r.qm[i]));
  } r.solve();
}
/* 옆으로 넘어뜨리기: 발바닥 모서리(반너비 w)를 축으로 굴러, 둥근 등(높이 c, 반지름 R)이 땅에 닿을 때까지. s 방향, k 0~1 */
function tip(r, k, s, h, w, c, R, max) { const a = max * k, y = Math.max(h * cos(a) + w * sin(a), R - (c - h) * cos(a)), x = w - w * cos(a) + h * sin(a); r.rot('hip', 0, 0, -a * s).mov('hip', x * s * .55, y - h, 0); return a; }
/* ── 발 딛기 ── 발은 땅에 붙어 있다가 차례가 되면 들려서 앞으로 나아간다. 몸이 뜨거나 누우면(free) 몸에 매달려 움직인다
   L: [위, 가운데, 끝 뼈, 차례 0~1, 걸을 때 앞뒤로 옮길 자리], o: { len 한 바퀴에 가는 거리, duty 땅을 딛는 몫, lift 발 드는 높이, run 달리는 빠르기, on 몸통 뼈, hang(번호) 매달릴 때 [x, y, z, 앞뒤 기울기], ex(번호) 앞발질처럼 더할 자리 } */
const f0 = V(), f1 = V(), f2 = V(), iM = new THREE.Matrix4(), qf = new THREE.Quaternion(), qh = new THREE.Quaternion(), eu = new THREE.Euler();
function paws(m, r, dt, L, o, free = 0) {
  const R = m.b.root.matrix, k = m.scale, F = G.area, N = m.foot, sp = Math.hypot(m.vx, m.vz) + Math.abs(m.vr) * 1.3 * k, run = cl(sp / (o.run * k)), f = sp / (o.len * k * mix(.6, 1, run)), go = sp > .25 && free < .5, T = 1 / Math.max(f, .5), Ts = cl((1 - o.duty) * T, .15, .42);
  if (go) m.gp = ((m.gp || 0) + f * dt) % 1; m.run = run; iM.copy(R).invert(); r.solve(); let busy = 0; for (const q of L) if (N[q[2]]?.u < 1) busy++;
  L.forEach(([a, b, c, off, dz = 0], i) => {
    const h = r.rest[r.ix[c]], pa = r.par[r.ix[a]], hw = f0.set(h.x, 0, h.z + dz * run).applyMatrix4(R), hx = hw.x, hz = hw.z, vx = m.vx + m.vr * (hz - m.z), vz = m.vz - m.vr * (hx - m.x), ph = ((m.gp || 0) + off) % 1;
    let S = N[c]; const far = S ? Math.hypot(S.x - hx, S.z - hz) : 9; if (!S || far > 2.6 * k || free > .95) S = N[c] = { x: hx, z: hz, ax: hx, az: hz, u: 1, ph, T: .3 };
    if (S.u >= 1 && (go ? ph < S.ph || far > o.len * k * .66 : far > .17 * k && busy < (L.length > 2 ? 2 : 1))) { S.u = 0; S.ax = S.x; S.az = S.z; S.T = go ? Ts : .28; busy++; } S.ph = ph;
    if (S.u < 1) { S.u = Math.min(1, S.u + dt / S.T); const q = ss(0, 1, S.u), w = go ? (1 - S.u) * S.T + o.duty * T * .5 : 0; S.x = mix(S.ax, hx + vx * w, q); S.z = mix(S.az, hz + vz * w, q); if (S.u >= 1 && go && free < .1) FX.tread(m, S.x, S.z, run); }
    const u = S.u, up = u < 1 ? sin(PI * u ** .85) * o.lift * (go ? .55 + .45 * run : .5) : 0, P = f1.set(S.x, F.h(S.x, S.z), S.z).applyMatrix4(iM), sx = cl(-Math.atan2(m.g(P.x, P.z + .4) - m.g(P.x, P.z - .4), .8), -.5, .5), sz = cl(Math.atan2(m.g(P.x + .4, P.z) - m.g(P.x - .4, P.z), .8), -.4, .4);
    qf.setFromEuler(eu.set(sx + (u < 1 ? .55 * sin(TAU * u) : 0), 0, sz)); P.y += h.y + up; const e = o.ex?.(i); if (e) { P.x += e[0]; P.y += e[1]; P.z += e[2]; qf.multiply(qh.setFromEuler(eu.set(e[3] || 0, e[4] || 0, e[5] || 0))); }
    if (free > .001) { const j = r.ix[o.on?.[i] || 'hip'], g = o.hang(i), H = f2.copy(h).sub(r.rest[j]); H.x += g[0]; H.y += g[1]; H.z += g[2]; H.applyQuaternion(r.qm[j]).add(r.pm[j]); P.lerp(H, free); qf.slerp(qh.setFromEuler(eu.set(g[3] || 0, 0, g[4] || 0)).premultiply(r.qm[j]), free); }
    const A = r.rest[r.ix[a]], B = r.rest[r.ix[b]], ac = f0.copy(h).sub(A).normalize(), pole = f2.copy(B).sub(A); pole.addScaledVector(ac, -pole.dot(ac)).normalize().applyQuaternion(r.qm[pa]); r.leg(a, b, c, P, pole.clone(), qf.clone());
  }); r.solve(); return run;
}
/* 고개를 땅에 내려놓기: 머리뼈 n 이 땅에서 h 만큼 뜨도록 목뼈 b 를 마저 숙인다 */
function lay(m, r, w, b, n, h, len) { if (w < .02) return; r.solve(); const H = r.pm[r.ix[n]]; r.rot(b, cl((H.y - h - m.g(H.x, H.z)) / len, -.9, .9) * w); }
const hug = (m, r, L, w = 1) => { let d0 = 0; for (const [n, x, z] of L) { const d = cl(m.g(x, z), -.9, .9) * w; r.mov(n, 0, d - d0, 0); d0 = d; } };
export const DRIVE = {
  /* ── 꽃등팽이 ── 배로 물결치며 기고, 목과 눈자루가 흐느적거린다 */
  snail(m, r, p, dt) {
    const t = m.life, w = m.walk * 2.9, a = cl(Math.abs(m.fw || 0) / 1.2), IN = ss(.12, .95, p.ball), E = 1 - IN, side = m.side ||= m.uid & 1 ? 1 : -1, lie = Math.max(p.flop, p.dead), wg = p.flop * (1 - p.dead), up = 1 - lie, slow = p.sit, br = sin(t * mix(1.5, .8, slow)), lm = p.limp, pant = p.weary, sh = p.shock * .035 * sin(t * 71) + p.sv * .03 * sin(t * 47);
    /* 몸통: 숨, 물결, 휘청임 */
    r.mov('hip', p.bx + p.bind * .10 * sin(t * 13), p.by + .02 * br + a * .03 * sin(w * 2) + p.buck * .30 * Math.abs(sin(t * 7)) - lm * .06, p.bz + a * .05 * sin(w)); r.rot('hip', p.bp + p.buck * .17 * sin(t * 7) - p.bind * .05 * sin(t * 9), p.bw + p.bind * .14 * sin(t * 10.5) + sh, p.br + p.buck * .13 * sin(t * 5.1) + p.daze * .07 * sin(t * 2.6 - .8) + lm * .055 * sin(w * .7) + p.bind * .07 * sin(t * 12));
    if (lie > .002) tip(r, lie, side, .9, 1.15, 2.6, 1.5, mix(1.30, 1.40, p.dead));
    r.rot('shell', a * .035 * sin(w - .7) - p.he * .05 + br * .008 + sh, sh * 2 + p.sv * .03 * sin(t * 39), a * .02 * sin(w * .5) + br * .006 + p.sv * .04 * sin(t * 33)); r.mov('shell', 0, br * .018 * (1 + slow * 1.6), 0); if (p.puff) r.scl('shell', 1 + p.puff * .07);
    /* 껍데기 속으로 숨기: 머리와 꼬리가 먼저 들어가고 배발이 오므라들며 껍데기가 땅에 내려앉는다 */
    if (IN > .001) { const k = mix(1, .40, ss(.25, 1, IN)); r.scl('hip', k).scl('shell', 1 / k); r.mov('hip', 0, -.18 * IN, 0); r.mov('neck1', 0, .55 * IN, -1.0 * IN).scl('neck1', mix(1, .30, IN)); r.mov('neck2', 0, 0, -.7 * IN); r.mov('head', 0, 0, -.5 * IN); r.mov('tail1', 0, .35 * IN, .9 * IN).scl('tail1', mix(1, .25, IN)); r.mov('tail2', 0, 0, .8 * IN); r.mov('tail3', 0, 0, .7 * IN); }
    /* 팽이처럼 돌기: 축이 살짝 기울어 맴돈다 */
    if (p.ball > .5) { const sp = cl(Math.abs(m.spv) / .3), pr = m.life * 5.2, tl = (.05 + .13 * sp) * ss(.6, 1, p.ball), ln = m.tiltF || 0; q0.setFromAxisAngle(a1.set(sin(pr), 0, cos(pr)), tl); if (ln) q0.premultiply(q1.setFromAxisAngle(a1.set(1, 0, 0), ln)); q1.setFromAxisAngle(a1.set(0, 1, 0), m.spin); r.abs('hip', q0.multiply(q1)); } else if (m.spin) { m.spin = 0; }
    hug(m, r, [['neck1', 0, 1.6], ['neck2', 0, 2.8]], .7 * E * up); hug(m, r, [['tail1', 0, -1.6], ['tail2', 0, -2.5], ['tail3', 0, -3.3], ['tail4', 0, -4]], E * up);
    /* 목과 머리 */
    const ly = side * lie, hy = p.hy * up + p.daze * .42 * sin(t * 3) + p.blind * .5 * sin(t * 8.5) + p.buck * .5 * sin(t * 6) + .07 * sin(t * .63) * up + wg * .16 * sin(t * 8), hp = p.hp + p.daze * .22 * cos(t * 3) + .04 * sin(t * .91) + p.graze * .10 * sin(t * 4.6) + p.cry * (-.5 + .06 * sin(t * 37)), hl = p.hl * up - slow * .92 - p.graze * .95 + p.cry * .75 - lm * .42 - pant * .34 + pant * .10 * sin(t * 5.6) - p.blind * .3 + p.bind * .4 * sin(t * 6.2), he = p.he + p.graze * .25 + slow * .30 + .05 * br - p.blind * .25 + lie * .22 + a * (1 - lm) * .10;
    r.rot('neck1', -.34 * hl + .20 * hp, .26 * hy + ly * .20, .15 * p.hr).mov('neck1', 0, 0, .30 * he + a * .10 * sin(w)); r.rot('neck2', -.30 * hl + .30 * hp, .34 * hy + ly * .24, .25 * p.hr).mov('neck2', 0, 0, .42 * he + a * .10 * sin(w - .9)); r.rot('head', .60 * hl + .55 * hp - slow * .10, .42 * hy - ly * .10, .6 * p.hr + p.daze * .16 * sin(t * 3 + 1) + sh * 2).mov('head', 0, a * .03 * sin(w * 2 - 1), .28 * he + a * .06 * sin(w - 1.7));
    const mo = Math.max(p.mo, p.cry, pant * (.35 + .2 * sin(t * 5.6))) + p.graze * .25 * Math.max(0, sin(t * 9)); r.rot('lip', mo * .55).mov('lip', 0, -mo * .10, mo * .04);
    /* 눈자루: 따로따로 두리번거리고, 놀라면 쑥 들어간다 */
    const shy = Math.max(p.blind * .75, slow * .55, p.shock * .5, p.dead * .35, IN * .6); for (const [s, n, o] of [[1, 'L', 0], [-1, 'R', 2.1]]) { const q = t * .8 + o, e = 1 - shy; r.rot('eyeA' + n, .12 * sin(q) * e + shy * .5 + p.cry * -.35 + a * .06, (.10 * sin(q * .7 + 1) + hy * .1) * e, s * (.07 * sin(q * .9) - shy * .25)); r.rot('eyeB' + n, .10 * sin(q * 1.3 + .6) * e + slow * .35, .12 * sin(q * .8) * e, s * .08 * sin(q * 1.1)); r.rot('eyeC' + n, .12 * sin(q * 1.1 + 2) * e + slow * .3, .16 * sin(q * .6 + o) * e, 0); r.scl('eyeA' + n, 1 - shy * .28); r.mov('eyeB' + n, 0, -.36 * shy, 0).mov('eyeC' + n, 0, -.40 * shy, 0); r.rot('feel' + n, .25 * sin(t * 2.3 + o), .2 * sin(t * 1.7 + o * 2)); }
    /* 꼬리와 새싹 */
    const ty = p.ty * up + .08 * sin(t * .8) * up - ly * .5 + slow * .9 + p.buck * .5 * sin(t * 6.6) + p.bind * .5 * sin(t * 8.3), tp = p.tp + wg * .15 * sin(t * 9); r.rot('tail1', .10 * tp + .02 * sin(w + 1), ty * .24).mov('tail1', 0, 0, -a * .07 * sin(w + 1.2)); r.rot('tail2', .24 * tp, ty * .32).mov('tail2', 0, 0, -a * .08 * sin(w + 2.1)); r.rot('tail3', .26 * tp - .05 * sin(w + 3), ty * .36).mov('tail3', 0, 0, -a * .07 * sin(w + 3)); r.rot('tail4', .22 * tp, ty * .36); r.rot('stem1', .06 * sin(t * 1.3), .05 * sin(t * .9)); if (m.sev) r.scl('tail3', .02);
    r.solve(); jig(m, r, dt, [['tree', .1, 6.6, -.4, 210, 9, .20], ['eyeAL', .47, 2.72, 3.32, 170, 9, .55], ['eyeBL', .68, 3.36, 3.62, 130, 7, .6], ['eyeAR', -.47, 2.72, 3.32, 170, 9, .55], ['eyeBR', -.68, 3.36, 3.62, 130, 7, .6], ['feelL', .5, 1.0, 4.35, 160, 9, .7], ['feelR', -.5, 1.0, 4.35, 160, 9, .7], ['tail3', 0, .3, -3.6, 260, 16, .5], ['tail4', 0, .6, -4.15, 190, 12, .6], ['stem1', 0, 1.25, -4.5, 150, 8, .7], ['stem2', 0, 1.9, -4.52, 120, 7, .7]]);
  },
};
export { sin, cos, PI, TAU, mix, cl, ss, V, jig, tip, hug, paws, lay, ease };
