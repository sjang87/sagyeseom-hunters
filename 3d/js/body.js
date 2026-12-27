/* 사냥꾼의 몸놀림: 규칙이 정한 상태(act, at)를 보고 이번 순간의 자세를 만든다. 나와 친구가 함께 쓴다 */
import * as THREE from '../lib/three.module.js';
import * as A from './anim.js'; import { turn } from './rig.js'; import { mount } from './mount.js';
import { G, V, clamp, lerp, ease, angDiff, wrap, smooth, PI, TAU } from './core.js';
/* 걸음: 길이, 자연스러운 빠르기(m/s), 왼발이 앞에 오는 때 */
const GAIT = { walk: [1.38, .90, 0], back: [.96, .75, 0], left: [.96, .55, .07], right: [.96, .44, .66], limp: [1.63, .59, 0], jog: [1.17, 4.7, .94], run: [.79, 6.93, .92], hRun: [.79, 3.33, .92], carry: [1.96, .65, 0], crouchW: [2.46, .57, 0] };
/* 공격마다: 동작 이름, 준비 시작, 때리기 시작, 때리기 끝, 마무리 끝, 이어지는 가라앉는 동작 */
export const ACT = {
  sword: { a1: ['s1', .02, .185, .30, .415, 's1r'], a2: ['s2', .02, .225, .325, .50, 's2r'], a3: ['s3', .06, .555, .73, 1.24, 's3', 1.24], dash: ['s1', .07, .185, .30, .415, 's1r'], counter: ['sAtk', .20, .41, .61, .98, 'sAtk', .98] },
  hammer: { a1: ['chop', 1.40, 1.86, 2.05, 2.50, 'chop', 2.50], a2: ['swing', .12, .465, .63, .98, 'swing', .98], a3: ['slam', .10, .575, .76, 1.30, 'slam', 1.30], dash: ['swing', .25, .465, .63, .98, 'swing', .98], c1: ['swing', .36, .465, .63, .98, 'swing', .98], c2: ['golf', 1.08, 1.29, 1.50, 1.60, 'slam', 1.52], c3: ['slam', .12, .575, .76, 1.22, 'slam', 1.22] },
};
const NEW = n => Array.from({ length: n }, () => A.pose()), P = NEW(9), Q = () => new THREE.Quaternion(); let LEG = null, ARMS = null, IDL = null;
const qm = (a, i, b, j, o, k) => { const ax = a[i], ay = a[i + 1], az = a[i + 2], aw = a[i + 3], bx = b[j], by = b[j + 1], bz = b[j + 2], bw = b[j + 3]; o[k] = aw * bx + ax * bw + ay * bz - az * by; o[k + 1] = aw * by - ax * bz + ay * bw + az * bx; o[k + 2] = aw * bz + ax * by - ay * bx + az * bw; o[k + 3] = aw * bw - ax * bx - ay * by - az * bz; };
const T1 = new Float32Array(4), T2 = new Float32Array(4), PX = A.pose();
/* 아래는 lo, 위는 up. 윗몸이 보는 방향은 up 그대로 지킨다 */
export function split(lo, up, k, out) {
  T1[0] = -lo.q[0]; T1[1] = -lo.q[1]; T1[2] = -lo.q[2]; T1[3] = lo.q[3]; qm(T1, 0, up.q, 0, T2, 0); PX.q.set(up.q); PX.h.set(lo.h); qm(T2, 0, up.q, 4, PX.q, 4); for (let i = 0; i < 4; i++) PX.q[i] = lo.q[i]; for (let i = 14 * 4; i < A.NB * 4; i++) PX.q[i] = lo.q[i]; return A.mix(lo, PX, k, out);
}
function init() { LEG = A.mask(n => /thigh|calf|foot|toe/.test(n) ? 1 : 0); ARMS = A.mask(n => /clav|arm|hand/.test(n) ? 1 : 0); IDL = A.pose(); A.sample('idle', 0, 1, IDL); }
const step = (n, ph, out, amp = 1) => { const g = GAIT[n]; A.sample(n, (ph + g[2]) * g[0], 1, out); if (amp !== 1) { A.mix(IDL, out, amp, PX, LEG); for (let i = 0; i < A.NB * 4; i++) if (LEG[i >> 2]) out.q[i] = PX.q[i]; } return out; };
/* 걷고 뛰는 자세. 앞뒤좌우로 움직일 때는 네 방향을 섞는다. 발걸음 때를 돌려준다 */
function loco(h, dt, out) {
  const s = h.vs, drawn = h.drawn, ham = h.wt === 'hammer'; const loc = angDiff(h.ry, Math.atan2(h.vx, h.vz)), side = h.strafe; A.sample(drawn && h.wt === 'sword' ? 'sIdle' : h.tired ? 'hurtIdle' : 'idle', h.life, 1, P[0]); if (s < .06) { h.ph += (Math.round(h.ph * 2) / 2 - h.ph) * ease(3, dt); return A.copy(P[0], out); } let rate;
  if (side > .5) {
    const f = Math.cos(loc), l = Math.sin(loc), wf = Math.max(0, f), wb = Math.max(0, -f), wl = Math.abs(l), am = 1.5; step(f >= 0 ? 'walk' : 'back', h.ph, P[1], am); step(l > 0 ? 'left' : 'right', h.ph, P[2], 1.7); A.mix(P[1], P[2], wl / (wl + wf + wb), P[1]); rate = Math.min(1.75, s / (f >= 0 ? .9 * am * 1.38 : .75 * am * .96) * (wf + wb) + s / (.5 * 1.7 * .96) * wl);
  } else if (h.limpK > 0) { step('limp', h.ph, P[1], 1.15); rate = s / (.59 * 1.15 * 1.63); }
  else {
    const j = ham && drawn ? 'hRun' : 'jog', w1 = smooth(1.5, 3.2, s), w2 = smooth(5.1, 6.6, s), g = GAIT[j]; if (w1 < 1) step('walk', h.ph, P[1], 1.35); if (w1 > 0) { step(j, h.ph, P[2]); if (w2 > 0) A.mix(P[2], step('run', h.ph, P[3]), w2, P[2]); if (w1 < 1) A.mix(P[1], P[2], w1, P[1]); else A.copy(P[2], P[1]); } rate = lerp(s / (.9 * 1.35 * 1.38), lerp(s / (g[0] * g[1]), s / (.79 * 6.93), w2), w1); rate = Math.min(rate, 2);
  }
  const p0 = h.ph; h.ph += rate * dt; if (Math.floor(p0 * 2) !== Math.floor(h.ph * 2)) h.foot = (Math.floor(h.ph * 2) & 1) + 1; if (h.ph > 1000) h.ph -= 1000; return A.mix(P[0], P[1], smooth(0, .9, s), out);
}
/* 망치를 두 손으로 앞에 든 자세를 팔에 입힌다 */
const READY = { t: ['slam', 1.78] }; let RDY = null; const ready = () => RDY ||= A.sample(READY.t[0], READY.t[1], 0, A.pose());
const mapT = (m, c, at) => { const [, a, b, d, e] = c; if (at < m.w) return lerp(a, b, (at / m.w) ** .85); if (at < m.w + m.a) return lerp(b, d, (at - m.w) / m.a); const k = clamp((at - m.w - m.a) / m.r); return lerp(d, e, 1 - (1 - k) ** 1.6); };
const v1 = V(), v2 = V(), v3 = V(), v4 = V(), v5 = V(), q1 = Q(), q2 = Q(), q3 = Q(), M = new THREE.Matrix4(), qo = [Q(), Q(), Q()];
/* 손 s 가 오른손에 든 자루를 d 만큼 떨어진 곳에서 함께 쥔다 */
export function haft(r, f, s, d, k = 1, W = 'R') {
  r.solve(); const hr = f.hold[W], iR = r.ix['hand' + W], qR = r.qm[iR], Y = v1.set(0, 1, 0).applyQuaternion(hr.quaternion).applyQuaternion(qR), p = v2.copy(hr.position).applyQuaternion(qR).add(r.pm[iR]).addScaledVector(Y, d); rod(r, f, s, p, Y, k);
}
/* 손 s 가 점 p 에서 Y 쪽으로 뻗은 자루를 쥔다 (몸 기준 좌표). pole: 팔꿈치가 향할 곳 */
export function rod(r, f, s, p, Y, k = 1, pole) {
  r.solve(); const hl = f.hold[s], fd = v3.subVectors(f.rest['md1' + s], f.rest['hand' + s]).normalize(), sg = Math.sign(v4.set(1, 0, 0).applyQuaternion(hl.quaternion).dot(fd)) || 1;
  r.at('uarm' + s, v3); const X = v4.copy(p).sub(v3).normalize(); X.addScaledVector(Y, -X.dot(Y)).normalize().multiplyScalar(sg); v5.crossVectors(X, Y); q1.setFromRotationMatrix(M.makeBasis(X, Y, v5)); q2.copy(q1).multiply(q3.copy(hl.quaternion).invert()); const t = v3.copy(p).sub(v5.copy(hl.position).applyQuaternion(q2)); limb(r, 'uarm' + s, 'farm' + s, 'hand' + s, t, pole || v5.set(s === 'L' ? .5 : -.5, -.9, -.35).normalize(), q2, k);
}
export function limb(r, a, b, c, t, pole, foot, k = 1) { const n = [a, b, c]; if (k < 1) n.forEach((x, i) => qo[i].copy(r.qm[r.ix[x]])); r.leg(a, b, c, t.clone(), pole.clone(), foot ? foot.clone() : null); r.solve(); if (k < 1) { n.forEach((x, i) => { const q = r.qm[r.ix[x]].clone(); r.abs(x, qo[i].slerp(q, k)); }); r.solve(); } }
/* 두 귀를 막는다 */
function ears(r, f, k) { r.solve(); const h = r.at('head', V()), q = r.qm[r.ix.head]; for (const s of ['L', 'R']) { const e = s === 'L' ? 1 : -1, t = V(.115 * e, .075, .015).applyQuaternion(q).add(h), hl = f.hold[s], Y = V(-.25 * e, 1, -.1).applyQuaternion(q).normalize(), Z = V(-e, 0, 0).applyQuaternion(q), X = V().crossVectors(Y, Z).normalize(); Z.crossVectors(X, Y); const qd = Q().setFromRotationMatrix(M.makeBasis(X, Y, Z)).multiply(hl.quaternion.clone().invert()); limb(r, 'uarm' + s, 'farm' + s, 'hand' + s, t.sub(hl.position.clone().applyQuaternion(qd)), V(.8 * e, -.3, .5).normalize(), qd, k); } }
const HANDP = { sword: ['fist', 'grip'], hammer: ['grip', 'grip'], bow: ['hold', 'relax'] };
/* 이번 순간의 자세. dt 는 초 */
export function animate(h, dt) {
  const f = h.body; if (!f) return; if (!LEG) init(); const sp = Math.hypot(h.vx, h.vz), act = h.act, at = h.at, o = { gy: G.land ? (x, z) => G.land.h(x, z) : null, stick: 1, dy: .013 + (h.up || 0) }, wt = h.wt, FC = f.face, sec = at / 60; h.life += dt; h.vs += (sp - h.vs) * ease(sp > h.vs ? 11 : 9, dt); let ry = h.ry, hands = h.drawn ? HANDP[wt] : ['relax', 'relax'], two = h.drawn && wt === 'hammer' ? 1 : 0, key = 'loco', fade = .16, fn, rm = null, spin = 0; FC.fierce = FC.pain = FC.open = 0; FC.blink = 0; FC.smile = h.happy > 0 ? .8 : 0;
  h.strafe += ((act === 'guard' || act === 'charge' || act === 'draw' || act === 'shoot' || act === 'rain' ? 1 : 0) - h.strafe) * ease(12, dt); const L = P[4], run = () => loco(h, dt, L); h.foot = 0;
  const seg = (n, t, loop) => p => A.sample(n, t, loop, p); let tk = 0;
  switch (act) {
    case 'atk': { const m = h.m, c = (ACT[wt] || ACT.sword)[h.mn] || ACT.sword.a1, t = mapT(m, c, at); key = 'atk' + h.atkN; fade = h.mn === 'counter' ? .05 : wt === 'hammer' ? .12 : .07; fn = seg(c[0], t, c[0] === 'chop'); if (m.leap) { const s0 = fn, k = smooth(.12, .5, h.up); fn = p => { s0(p); if (k > 0) A.mix(p, A.sample('air', .3, 1, P[6]), k * .85, p, LEG); }; o.stick = k > .3 ? 0 : 1; } FC.fierce = 1; FC.open = at > m.w - 3 && at < m.w + m.a + 5 ? .6 : 0; h.setl = c; h.setT = c[6] ?? 0; break; }
    case 'roll': { key = 'roll' + h.actN; fade = .07; const k = at / h.ad; fn = seg('roll', lerp(.09, 1.13, k)); o.stick = k > .15 && k < .62 ? 0 : 1; two = 0; break; }
    case 'dodge': key = 'dodge' + h.actN; fade = .06; fn = seg(h.dk, lerp(.05, .78, at / h.ad)); break;
    case 'charge': { run(); const k = smooth(0, 16, at), l3 = h.lv > 2, sh = h.lv * .010; A.sample('golf', lerp(.72, 1.08, k) + Math.sin(at * 1.3) * sh, 0, P[5]); if (h.lv > 2) A.mix(P[5], A.sample('slam', .44 + Math.sin(at * 1.7) * .012, 0, P[6]), smooth(0, 10, at - h.lvT), P[5]); split(L, P[5], 1, P[7]); P[7].h[1] -= .09 * k; key = 'charge'; fade = .18; fn = p => A.copy(P[7], p); FC.fierce = 1; void l3; break; }
    case 'guard': { run(); A.sample('shield', h.life, 1, P[5]); split(L, P[5], 1, P[7]); P[7].h[1] -= .12; key = 'guard'; fade = .08; fn = p => A.copy(P[7], p); o.lean = [.10 + (h.gk || 0) * -.35, .18, 0]; h.gk = (h.gk || 0) * Math.exp(-9 * dt); FC.fierce = 1; break; }
    case 'draw': case 'shoot': case 'rain': {
      run(); if (act === 'draw') { const t = .34 + .92 * smooth(-3, 24, at); if (at < 26) A.sample('bPull', t, 0, P[5]); else A.sample('bHold', h.life, 1, P[5]); } else A.sample(act === 'rain' && at < 15 ? 'bPull' : 'bRel', act === 'rain' ? at < 15 ? .4 + at / 15 * .86 : (at - 15) / 60 : sec * 1.1, 0, P[5]); split(L, P[5], 1, P[7]); key = 'bow'; fade = .12; fn = p => A.copy(P[7], p); ry -= .33; const pi = act === 'rain' ? lerp(h.pit, .85, smooth(0, 12, at) * smooth(34, 26, at)) : h.pit; o.aim = [clamp(pi, -.8, 1.1), 0]; hands = ['hold', act === 'draw' || act === 'rain' && at < 15 ? 'pull' : 'open']; FC.fierce = .6; break;
    }
    case 'drink': { run(); A.sample('drink', lerp(.12, 1.12, at / h.ad), 0, P[5]); split(L, P[5], smooth(0, 7, at) * smooth(h.ad, h.ad - 6, at), P[7]); key = 'drink'; fn = p => A.copy(P[7], p); hands = ['hold', h.drawn ? 'grip' : 'relax']; two = 0; break; }
    case 'whet': key = 'whet'; fade = .2; fn = seg('fix', at < 24 ? at / 24 * .62 : at > h.ad - 16 ? lerp(5.4, 6.3, (at - h.ad + 16) / 16) : .62 + (at - 24) / 60 * 1.5 % 3.6); two = 0; hands = ['hold', 'grip']; break;
    case 'gather': { const n = h.gt === 'ore' ? 'mine' : h.gt === 'x' ? 'place' : h.gt === 'bug' ? 'harvest' : 'pick', k = at / h.ad; key = 'g' + n + h.actN; fade = .14; fn = n === 'mine' ? seg('mine', .1 + k * 1.46 * Math.max(1, Math.round(h.ad / 46)), 1) : seg(n, n === 'place' ? lerp(.25, 2.45, k) : n === 'harvest' ? lerp(.25, 1.9, k) : lerp(.25, 2.0, k)); two = 0; hands = ['relax', h.gt === 'ore' ? 'grip' : 'relax']; break; }
    case 'carve': case 'revive': key = act + h.actN; fade = .18; fn = seg('fix', at < 12 ? at / 12 * .62 : at > h.ad - 10 ? lerp(5.5, 6.2, (at - h.ad + 10) / 10) : .7 + (at - 12) / 60 * 1.9); two = 0; hands = ['relax', act === 'carve' ? 'grip' : 'relax']; break;
    case 'throw': key = 'throw' + h.actN; fade = .08; fn = seg('throw', lerp(.10, 1.0, at / h.ad)); two = 0; hands = [HANDP[wt][0], at < h.ad * .3 ? 'hold' : 'open']; break;
    case 'hurt': key = 'hurt' + h.actN; fade = .05; fn = seg(h.hk === 'h' ? 'hitH' : 'hitC', Math.min(.45, sec * 1.25)); FC.pain = 1; FC.open = .5; two *= .6; break;
    case 'cover': { const k = smooth(0, 9, at) * smooth(h.ad, h.ad - 10, at); key = 'cover'; fade = .1; fn = p => { A.sample('crouch', h.life, 1, P[5]); A.mix(IDL, P[5], .42 * k + .06, p); }; o.lean = [.34 * k, 0, Math.sin(h.life * 31) * .012 * k]; o.after = (r, q) => ears(r, q, k); two = 0; hands = ['open', 'open']; FC.pain = k; FC.blink = k > .5 ? 1 : 0; break; }
    case 'lie': { key = 'lie' + h.actN; fade = .05; const up = h.ad - 26; if (at < up) fn = seg('knock', Math.min(.66, .05 + sec * 1.45)); else { key = 'getup' + h.actN; fade = .1; fn = seg('getup', lerp(.08, 1.40, (at - up) / 26)); } o.stick = at < 20 ? 0 : 1; two = 0; FC.pain = 1; FC.open = at < 30 ? .7 : 0; FC.blink = at > 16 && at < up ? 1 : 0; hands = [HANDP[wt][0], HANDP[wt][1]]; break; }
    case 'down': key = 'down'; fade = .1; fn = seg('faint', Math.min(1.95, .1 + sec * 1.25)); two = 0; FC.pain = at < 60 ? 1 : .3; FC.blink = at > 50 ? 1 : 0; break;
    case 'ride': { rm = h.rm || (h !== G.me ? riding(h) : null); const R = mount(h, o, FC, rm); key = R.key; fade = R.fade; fn = R.fn; hands = R.hands; two = R.two; spin = R.spin; if (R.yaw) ry += R.yaw; h.sw = 0; break; }
    case 'emote': key = 'em' + h.emo; fade = .22; fn = seg(h.emo || 'hi', h.eT0 + sec, 1); two = 0; hands = ['relax', 'relax']; FC.smile = 1; break;
    case 'sit': key = 'sit'; fade = .3; fn = seg('sit', h.life, 1); two = 0; hands = ['relax', 'relax']; if (h.seat) o.dy += .05; FC.smile = .6; tk = .045; break;
    default: {
      /* 때린 뒤 아무것도 안 하면 자세를 천천히 추스른다 */
      if (h.setl && sp < .5) { const c = h.setl, d = A.CLIP[c[5]].d, end = c[5] === 'chop' ? c[6] + .75 : d; h.setT += dt * (wt === 'hammer' ? 1.25 : 1.1); key = 'set' + h.atkN; fade = .10; fn = seg(c[5], Math.min(end - .01, h.setT), c[5] === 'chop'); h.vs = 0; if (h.setT >= end - .05) h.setl = null; break; } h.setl = null; run(); fn = p => A.copy(L, p); fade = .2;
      if (h.act2 > 0) { /* 달리며 물건 쓰기 같은 짧은 손짓 */ }
    }
  }
  if (act !== 'atk' && act !== '') h.setl = null; if (act === 'whet' || act === 'carve' || act === 'revive' || act === 'gather' || act === 'cover' || act === 'ride') tk = .03; if (f.tuck) f.tuck.value += (tk - f.tuck.value) * ease(12, dt);
  /* 망치를 든 팔은 언제나 준비 자세에서 조금만 흔들린다 */
  if (two && (act === '' && key === 'loco')) { const s = h.vs, R = ready(), k = smooth(5.8, 6.8, s); A.copy(L, P[6]); A.mix(R, L, .12, P[7]); split(P[6], P[7], .94 - k * .1, P[8]); A.copy(P[8], L); fn = p => A.copy(L, p); }
  if (h.drawn && wt === 'bow' && act === '' && h.vs > .4) { /* 활은 옆으로 뉘어 든다 */ }
  /* 꺼내고 넣기: 달리면서도 된다 */
  if (h.sw > 0 && (act === '' || act === 'atk' && h.sw < 5)) { h.sw--; const k = Math.sin(clamp(1 - h.sw / h.swN) * PI); if (act === '') { A.sample(wt === 'sword' ? 'draw' : 'sAtk', wt === 'sword' ? lerp(.25, .75, h.swD ? 1 - h.sw / h.swN : h.sw / h.swN) : .33, 0, P[5]); split(L, P[5], k * .9, P[8]); A.copy(P[8], L); key = 'loco'; fn = p => A.copy(L, p); two = 0; } }
  if (f.drawn !== h.drawn && (h.sw <= h.swN * .5 || !h.sw)) { f.flip(0); f.wield(h.drawn); }
  h.twoK = (h.twoK ?? two) + (two - (h.twoK ?? two)) * ease(16, dt); if (h.twoK > .02) { const prev = o.after, k = h.twoK, d = -.27; o.after = (r, q) => { prev?.(r, q); haft(r, q, 'L', d, k); }; }
  f.play(key, fade, fn); f.setHand('L', hands[0]); f.setHand('R', hands[1]);
  /* 몸을 기울이기: 빠르게 돌 때 안쪽으로 */
  if (!o.lean && act === '') { const tr = clamp(angDiff(h.ryv ?? h.ry, h.ry) / Math.max(dt, .001) * .03, -.3, .3) * smooth(2, 6, h.vs); h.ln = (h.ln || 0) + (tr - (h.ln || 0)) * ease(7, dt); o.lean = [.03 * smooth(4, 7, h.vs), 0, -h.ln]; } h.ryv = h.ry;
  if (h.lookAt && act !== 'down' && act !== 'lie' && act !== 'roll' && act !== 'cover') o.look = h.lookAt;
  /* 올라탄 동안에는 이번 순간의 등에 꼭 붙고, 그 자리의 기울기를 따른다 */
  let tx = 0, tz = 0; f.root.position.set(h.x, h.y, h.z); if (rm?.X.seat && 'jswfg'.includes(h.rp || 's')) { rm.seat(SV, SQ); SE.setFromQuaternion(SQ); const k = h.rp === 'j' ? smooth(6, 20, h.at) : 1; tx = SE.x * k; tz = SE.z * k; if (h.rp !== 'j' && SV.distanceTo(f.root.position) < 3) f.root.position.copy(SV); }
  h.tx = (h.tx || 0) + (tx - (h.tx || 0)) * ease(16, dt); h.tz = (h.tz || 0) + (tz - (h.tz || 0)) * ease(16, dt); f.root.rotation.set(h.tx + spin, ry, h.tz, 'YXZ'); if (spin) { /* 공중제비는 허리를 가운데 두고 돈다 */ const c = Math.cos(spin), s = Math.sin(spin); f.root.position.y += .92 * (1 - c); f.root.position.x -= .92 * s * Math.sin(ry); f.root.position.z -= .92 * s * Math.cos(ry); } f.flip(act === 'ride' && wt === 'sword' && h.drawn && (h.rp === 'f' || h.rp === 'g')); f.step(dt, o); f.root.updateMatrixWorld(true); if (wt === 'bow' && h.str) string(h, act);
}
const SV = V(), SQ = Q(), SE = new THREE.Euler(0, 0, 0, 'YXZ');
/* 친구가 올라탄 몬스터: 가장 가까운 것 */
export const riding = h => G.mons.reduce((a, b) => b.st !== 'dead' && (!a || Math.hypot(b.x - h.x, b.z - h.z) < Math.hypot(a.x - h.x, a.z - h.z)) ? b : a, null);
/* 활줄과 메긴 화살 */
const SG = new THREE.CylinderGeometry(.0022, .0022, 1, 5, 1).translate(0, .5, 0);
export function bowString(h) { const W = h.body.W; if (!W || W.type !== 'bow') { h.str = null; return; } const m = new THREE.MeshStandardMaterial({ color: 0xd9cfb8, roughness: .6 }), a = [0, 1].map(() => { const s = new THREE.Mesh(SG, m); s.castShadow = false; W.parts.main.add(s); return s; }); h.str = a; }
const up = V(0, 1, 0);
function string(h, act) {
  const f = h.body, W = f.W, B = W.parts.main, tip = W.meta.tip || [-.15, .722], br = W.meta.brace ?? -.165, pull = act === 'draw' && h.at > 5 || act === 'rain' && h.at < 15 && h.at > 4 || act === 'ride' && h.rp === 'f' && h.at - h.rp0 > 8, N = v1; if (pull) { f.hold.R.getWorldPosition(N); B.worldToLocal(N); h.nk = 1; } else { h.nv = (h.nv || 0); N.set(br, 0, 0); if (h.nk > .02) { h.nk *= .55; N.x += Math.sin(h.at * 2.6) * .03 * h.nk; } }
  h.str.forEach((s, i) => { const T = v2.set(tip[0], i ? -tip[1] : tip[1], 0); s.position.copy(T); const d = v3.subVectors(N, T), l = d.length(); s.quaternion.setFromUnitVectors(up, d.normalize()); s.scale.set(1, l, 1); });
  const ar = f.arrow; if (ar) { ar.visible = pull && h.drawn; if (ar.visible) { const n = B.localToWorld(v4.copy(N)), g = B.localToWorld(v5.set(-.02, .02, 0)); f.root.worldToLocal(n); f.root.worldToLocal(g); ar.position.copy(n); ar.quaternion.setFromUnitVectors(v3.set(1, 0, 0), g.sub(n).normalize()); } }
}
/* 휘두른 날의 두 끝(세계) */
export function blade(h, a, b) { const f = h.body, W = f.W; if (!W) return false; const m = W.parts.main; if (W.type === 'sword') { a.set(0, .13 * 1, 0); b.set(0, .80, 0); } else if (W.type === 'hammer') { a.set(0, .66, 0); b.set(0, 1.0, 0); } else return false; m.updateWorldMatrix(true, false); m.localToWorld(a); m.localToWorld(b); return true; }
