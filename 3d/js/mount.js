/* 몬스터 등에 올라탄 사냥꾼의 몸놀림. 규칙은 saddle.js 에 있고, 여기서는 h.rp(단계)와 h.rn(찌른 수)만 보고 자세를 만든다.
   좌표는 사냥꾼 몸 기준: 왼쪽이 +x, 위가 +y, 앞이 +z */
import * as THREE from '../lib/three.module.js';
import * as A from './anim.js'; import { rod } from './body.js'; import { V, PI, clamp, lerp, smooth } from './core.js';
/* 다섯 번째마다 두 손으로 크게 찍는다. 칼끝이 닿는 때와 다음 찌르기까지의 최소 간격(1/60초) */
export const isBig = n => n > 0 && n % 5 === 0, hitAt = n => isBig(n) ? 7 : 3, gapOf = n => isBig(n) ? 14 : 7;
/* 무기를 치켜들어 박기까지, 비틀어 뽑기까지, 뛰어내리는 데, 착지 */
export const IMP = 32, WRENCH = 26, FLY = 30, LAND = 13, LIFT = 5;
/* 찌를 자리: [왼쪽, 앞]. 5 는 왼손이 붙잡는 곳 */
export const SPOTS = [[-.17, .45], [.13, .49], [-.02, .53], [-.25, .33], [.04, .37], [.25, .42]];
export const spotOf = n => isBig(n) ? 2 : [0, 1, 3, 4][n * 7 % 4];
const P = Array.from({ length: 3 }, () => A.pose()), S = V(), N = V(), D = V(), D0 = V(), H = V(), H0 = V(), H1 = V(), Y = V(), pole = V(), t1 = V(), t2 = V();
/* 칼을 치켜든 자리: 오른쪽 어깨 위, 왼쪽 어깨 위, 머리 위 */
const UP = [V(-.36, 1.16, .02), V(.02, 1.18, .10), V(-.05, 1.40, .06)], upOf = n => UP[isBig(n) ? 2 : n & 1];
/* 이번 찌르기가 얼마나 들어갔는가: 0 치켜든 자세, 1 박힌 자세 */
const stabK = (n, u) => { const h = hitAt(n), b = isBig(n), c = b ? 4 : 0; if (n < 1 || u < c) return 0; if (u <= h) return ((u - c) / (h - c)) ** 1.5; const s = b ? 4 : 2; return 1 - smooth(h + s, h + s + (b ? 7 : 5), u); };
/* 몸 전체의 자세를 고른다. o 는 folk.step 에 넘길 것들 */
export function mount(h, o, FC, m) {
  const t = h.at - (h.rp0 || 0), p = h.rp || 's', n = h.rn || 0, u = h.at - (h.rb ?? -99), out = { key: 'ride' + p, fade: .10, hands: ['relax', 'fist'], two: 0, fn: null, fly: 0, spin: 0 }; o.stick = 0; o.gy = null; FC.fierce = 1;
  if (p === 'j') { const k = smooth(LIFT, 20, t); out.fade = .06; out.fn = q => { if (t < LIFT) A.sample('crouch', .2, 0, q); else A.sample('jumpAtk', lerp(.52, 1.02, k), 0, q); q.h[1] = lerp(q.h[1], -.02, smooth(LIFT, LIFT + 3, t)); }; o.after = (r, f) => { const w = smooth(2, 9, t); H.copy(UP[2]); H.y += .42; Y.set(.1, .75, -.6).normalize(); rod(r, f, 'R', H, Y, w, pole.set(-.9, .1, -.4).normalize()); }; FC.open = .8; return out; }
  if (p === 'o' || p === 'x') {
    const k = clamp(t / FLY); if (p === 'x') { out.fn = q => A.sample('knock', lerp(.12, .42, k), 0, q); out.spin = -k * PI * .55; FC.fierce = 0; FC.pain = 1; FC.open = 1; return out; }
    if (t < FLY - 2) { out.fn = q => { A.sample('air', .3 + k * .5, 1, P[0]); A.sample('crouch', .4, 0, P[1]); A.mix(P[0], P[1], Math.sin(smooth(.05, .95, k) * PI) * .9, q); q.h[1] *= 1 - .8 * Math.sin(k * PI); }; out.spin = -PI * 2 * smooth(.10, .82, k); } else { out.key = 'rideL'; out.fade = .05; out.fn = q => A.sample('land', clamp(.10 + (t - FLY + 2) / 60 * 1.6, 0, 1.4), 0, q); }
    out.hands = h.wt === 'bow' ? ['hold', 'relax'] : h.wt === 'hammer' ? ['grip', 'grip'] : ['fist', 'grip']; out.two = h.wt === 'hammer' ? 1 : 0; return out;
  }
  if (p === 'f' || p === 'g') return finish(h, o, FC, m, p, t, out);
  /* 납작 엎드려 붙잡고 찌르기 */
  const w = p === 'w' ? smooth(0, 10, t) : 0, big = isBig(n), nx = p === 'w' ? 5 : n + 1, k = stabK(n, u), c = Math.min(1, k * 1.02), rise = big ? smooth(0, 4, u) * (1 - smooth(4, 7, u)) : 0, tw = big ? smooth(0, 4, u) * (1 - smooth(11, 17, u)) : 0, two = Math.max(tw, w), shake = Math.sin(h.life * 37) * .008 + Math.sin(h.life * 23) * .006;
  out.fn = q => { A.sample('fix', 1.32 + Math.sin(h.life * 2.2) * .05, 0, q); q.h[1] += rise * .10 + w * .12 - k * .035; };
  o.lean = [lerp(-.52, -.02, c) - rise * .30 - w * .32 + shake, lerp(spotSide(n, u) * .30, -spotSide(n, u) * .12, c) * (1 - two), 0]; FC.open = big && u > 4 && u < 15 || w > .4 ? .9 : k > .4 ? .35 : 0; out.hands = [two > .4 ? 'grip' : 'pull', 'fist'];
  o.after = (r, f) => {
    const root = f.root, spot = i => root.worldToLocal(m.spot(i, t1, t2)), to = u < gapOf(n) - 2 || nx === n ? n : nx; if (m) { S.copy(spot(spotOf(Math.max(1, n)))); N.copy(t2).transformDirection(t2m.copy(root.matrixWorld).invert()); } else { S.set(-.1, .02, .46); N.set(0, 1, 0); }
    /* 치켜든 자리에서 찌를 자리로 곧게 내리꽂는다. 뽑을 때는 다음 자리로 돌아간다 */
    const a = upOf(Math.max(1, u > hitAt(n) ? nx : n)); H0.copy(a).addScaledVector(UP[2], 0).lerp(H1.copy(UP[2]).add(t1.set(0, .10, 0)), w); if (rise) H0.y += rise * .06; H0.x += shake; D.subVectors(S, H0).normalize(); D0.set(.05, -.62, .78).normalize(); H1.copy(S).addScaledVector(D, -(.326 - .19)); H.lerpVectors(H0, H1, k); D0.lerp(D, smooth(0, .5, k)).normalize(); Y.copy(D0).negate(); const tq = big && u > 7 && u < 12 ? Math.sin((u - 7) / 4 * PI) * .5 : 0; if (tq) Y.applyAxisAngle(t1.set(0, 0, 1), tq * .5);
    rod(r, f, 'R', H, Y, 1, pole.set(-.92, lerp(.25, -.05, k), -.30).normalize());
    /* 왼손: 평소에는 등을 움켜쥐고, 크게 찍을 때는 오른손 위에 포갠다 */
    if (m) t1.copy(spot(5)); else t1.set(.25, 0, .42); t1.y += .035; t2.set(-1, .05, .25).normalize(); if (two > .01) { H0.copy(H).addScaledVector(Y, .082); t1.lerp(H0, two); t2.lerp(Y, two).normalize(); } rod(r, f, 'L', H1.copy(t1), Y.copy(t2), 1, pole.set(.85, -.25, -.35).normalize());
  };
  if (m) o.look = m.spot(2, LK); return out;
}
const t2m = new THREE.Matrix4(), LK = V(), spotSide = (n, u) => (u > hitAt(n) + 1 ? n + 1 : n) & 1 ? .4 : -1;
/* 자기 무기로 마지막 한 방 */
function finish(h, o, FC, m, p, t, out) {
  const w = h.wt, g = p === 'g', up = g ? 1 : smooth(1, 14, t), k = g ? 1 : t < IMP - 7 ? 0 : ((t - IMP + 7) / 7) ** 1.7, back = Math.sin(h.life * 41) * .006 * up * (1 - k), pull = g ? smooth(WRENCH - 5, WRENCH, t) : 0, wr = g ? Math.sin(t * .55) * smooth(3, 6, t) * (1 - pull) : 0; FC.open = t > IMP - 8 || g ? 1 : .2; out.fade = .14; out.key = 'rideF';
  if (w === 'bow') {
    out.key = g ? 'rideG' : 'rideF'; out.fade = g ? .03 : .16; out.fn = q => { if (g) A.sample('bRel', clamp(t / 60 * 1.2, 0, .8), 0, q); else if (t < 24) A.sample('bPull', lerp(.34, 1.26, smooth(4, 24, t)), 0, q); else A.sample('bHold', h.life, 1, q); q.h[1] -= .10; }; out.yaw = -.33; o.aim = [-1.0 * smooth(2, 16, t + (g ? 40 : 0)), 0]; o.lean = [.18 + (g ? -.35 * Math.exp(-t * .12) : 0), 0, 0]; out.hands = ['hold', !g && t > 6 ? 'pull' : 'open']; if (m) o.look = m.spot(2, LK); return out;
  }
  const s = w === 'sword', kk = clamp(k - pull * .55); out.fn = q => { A.sample('pound', 1.70, 0, P[0]); A.sample('pound', 2.40, 0, P[1]); A.sample('fix', 1.32, 0, P[2]); A.mix(P[0], P[1], kk, P[0]); A.mix(P[2], P[0], up, q); }; o.lean = [lerp(-.16 * up, s ? .10 : .02, k) + back, wr * .16, 0]; out.hands = [s ? 'fist' : 'grip', s ? 'fist' : 'grip']; const drawn = h.drawn;
  o.after = (r, f) => {
    if (!drawn) return; const root = f.root; if (m) S.copy(root.worldToLocal(m.spot(2, t1, t2))); else S.set(0, 0, .5);
    if (s) { /* 칼끝을 아래로 거꾸로 쥐고 두 손으로 */
      H0.set(-.03, 1.80, .20); H0.y += back * 3; D.set(.0 + wr * .16, -.97, .22).normalize(); D0.set(0, -.98, .18).lerp(D, k).normalize(); H1.copy(S).addScaledVector(D, -(.80 - .40) - pull * .42); const e = smooth(5, 15, g ? 99 : t); t1.set(-.30, 1.02, -.05); H0.lerp(t1, 1 - e); H.lerpVectors(H0, H1, k); Y.copy(D0).negate(); rod(r, f, 'R', H, Y, 1, pole.set(-.9, lerp(.3, -.1, k), -.3).normalize()); H0.copy(H).addScaledVector(Y, .092); rod(r, f, 'L', H0, Y.clone(), smooth(9, 15, g ? 99 : t), pole.set(.9, lerp(.3, -.1, k), -.3).normalize());
    } else { /* 머리 뒤까지 젖혔다가 크게 원을 그리며 내려친다 */
      const a = lerp(-1.02, 2.22, k) - pull * .5; D.set(.02, Math.cos(a), Math.sin(a)).normalize(); H0.set(-.10, 1.74, .02); t1.set(-.22, 1.12, .16); H0.lerp(t1, 1 - smooth(5, 15, g ? 99 : t)); H1.copy(S).addScaledVector(D, -.80); H1.y += .06; H.lerpVectors(H0, H1, k * k * (3 - 2 * k)); if (k > 0 && k < 1) H.z += Math.sin(k * PI) * .16; rod(r, f, 'R', H, D, 1, pole.set(-.9, .1, -.35).normalize()); H0.copy(H).addScaledVector(D, -.27); rod(r, f, 'L', H0, D.clone(), smooth(8, 14, g ? 99 : t), pole.set(.9, .1, -.35).normalize());
    }
  };
  if (m) o.look = m.spot(2, LK); return out;
}
/* 단검의 두 끝(세계) */
export function knife(h, a, b) { const g = h.body?.hold?.R; if (!g) return false; g.updateWorldMatrix(true, false); g.localToWorld(a.set(0, -.09, 0)); g.localToWorld(b.set(0, -.34, 0)); return true; }
