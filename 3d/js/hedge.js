/* 알밤도치: 가을을 짊어진 고슴도치. 잰걸음으로 쪼르르 달리고, 밤송이처럼 몸을 말아 튀어 오른다 */
import { faces } from './model.js'; import * as THREE from '../lib/three.module.js';
import { PI, TAU, lerp, rnd, wrap, dirTo, gdist } from './core.js';
import { SPEC, DRIVE, KEYS, sin, cos, mix, cl, ss, jig, paws, lay, ease, V } from './poses.js';
import { BRAIN, MOVESET, FRONT, hold, aim, turnFace, hot, cool, at, lunge, leap, openUp, fast, walkTo, cast } from './acts.js';

SPEC.hedge = {
  r: 1.75, turn: 2.9, pace: 4.7, top: 3.5, view: 1.7, sl: 2.2, look: ['neck'], seat: ['hip', .0, 2.95, .1], tailR: 3.6, tailB: .6, flinch: { bz: -6, hl: 8, br: 1.8 },
  hits: {
    head: [['head', 0, 1.42, 2.75, .62], ['nose', 0, 1.15, 3.35, .36], ['neck', 0, 1.42, 1.95, .72]],
    back: [['hip', 0, 1.85, -1.15, 1.42], ['chest', 0, 1.9, .15, 1.36], ['chest', 0, 1.9, 1.1, 1.0]],
    paw: [['fbL', 1.0, .5, 1.3, .46], ['fcL', 1.0, .16, 1.85, .42], ['fbR', -1.0, .5, 1.3, .46], ['fcR', -1.0, .16, 1.85, .42], ['bcL', 1.1, .2, -.6, .42], ['bcR', -1.1, .2, -.6, .42]],
    tail: [['tail2', 0, 1.5, -3.0, .4], ['tail3', 0, 2.2, -3.7, .74]],
  },
  discs: [['hip', 1.45], ['chest', 1.3], ['neck', .8], ['head', .66, -.6], ['fcL', .4], ['fcR', .4], ['tail2', .4]],
};
/* 몸을 말았을 때 공의 한가운데(골반에서 본 자리)와 반지름 */
const BC = V(0, -.07, .06), BR = 1.74;
const LEGS = [['faL', 'fbL', 'fcL', 0, -.12], ['baR', 'bbR', 'bcR', .08, .06], ['faR', 'fbR', 'fcR', .5, -.12], ['baL', 'bbL', 'bcL', .58, .06]], SX = [1, -1, -1, 1], FZ = [1, -1, 1, -1], ON = ['chest', 'hip', 'chest', 'hip'];
const v0 = V(), v1 = V();
DRIVE.hedge = (m, r, p, dt) => {
  const t = m.life, IN = ss(.05, .92, p.ball), side = m.side ||= m.uid & 1 ? 1 : -1, lie = Math.max(p.flop, p.dead), wg = p.flop * (1 - p.dead), up = 1 - lie, slow = p.sit * up, a = cl(Math.abs(m.fw || 0) / 2) * (1 - IN) * up, w = (m.gp || 0) * TAU, lm = p.limp, br = sin(t * mix(2.3, .9, p.sit)) * (1 - p.dead), sh = p.shock * .035 * sin(t * 71) + p.sv * .05 * sin(t * 53), pant = p.weary, tn = cl(Math.abs(m.vr) / .8) * (1 - IN) * up;
  /* 몸 말기: 0 펴기, 1 공 */
  const K = Math.max(IN, slow * .50, p.dead * .30); m.air = mix(m.air || 0, m.up > .12 ? 1 : 0, ease(16, dt));
  r.mov('hip', p.bx + p.bind * .09 * sin(t * 15), p.by - slow * .62 - p.daze * .16 - p.bind * .34 - lm * .05 - a * .07 + .022 * br + a * .05 * cos(w * 2) + p.buck * .32 * Math.abs(sin(t * 7.5)), p.bz + a * .03 * sin(w * 2));
  r.rot('hip', p.bp - p.daze * .30 - p.cry * .30 + p.buck * .2 * sin(t * 7.5) - a * .02 * sin(w * 2) - p.bind * .06 * sin(t * 10), p.bw * .55 + (a + tn * .6) * .07 * sin(w) + p.bind * .12 * sin(t * 11) + sh, p.br + (a + tn * .6) * .05 * sin(w + .4) + p.daze * .08 * sin(t * 2.8) + p.buck * .18 * sin(t * 6) + p.bind * .08 * sin(t * 13)); if (p.cry) r.mov('hip', 0, p.cry * .12, 0);
  /* 옆으로 넘어져 다리를 버둥거린다. 숨이 끊어지면 반쯤 말린 채 축 늘어진다 */
  if (lie > .002) { const an = mix(1.62, 1.42, p.dead) * lie; r.rot('hip', 0, 0, -(an + wg * .07 * sin(t * 6)) * side).mov('hip', .5 * lie * side, Math.max(1.35 * cos(an) + 1.1 * sin(an), 1.55 * sin(an)) - 1.35, 0); }
  if (K > .001) { r.rot('hip', -.62 * K, 0, 0); r.rot('chest', 1.42 * K, 0, 0).mov('chest', 0, -.05 * IN, -.12 * IN); r.rot('neck', 1.38 * K, 0, 0).mov('neck', 0, 0, -.22 * IN); r.rot('head', 1.15 * K, 0, 0).mov('head', 0, 0, -.30 * IN); r.rot('tail1', -1.1 * K, 0, 0); if (IN > .001) { r.scl('head', 1 - .30 * IN); r.scl('tail1', mix(1, .32, IN)); r.scl('hip', mix(1, .46, ss(.45, 1, IN))); } }
  r.rot('chest', .03 * br - p.buck * .2 * sin(t * 7.5) + p.cry * -.15, p.bw * .75 - (a + tn * .6) * .11 * sin(w) + sh, (a + tn * .4) * -.05 * sin(w)); if (p.puff) r.scl('chest', 1 + .05 * p.puff);
  /* 굴러가기: 공의 한가운데를 축으로 */
  if (p.ball > .3) {
    r.solve(); const j = r.ix.hip, q = m.qx ||= [r.q[0].clone(), r.q[0].clone()], k = ss(.3, .8, p.ball); q[0].copy(r.qm[j]); q[1].setFromAxisAngle(v0.set(1, 0, 0), m.spin); const c = v1.copy(BC).multiplyScalar(r.sm[j]).applyQuaternion(q[0]).add(r.pm[j]), o = v0.copy(r.pm[j]).sub(c).applyQuaternion(q[1]), y = mix(c.y, BR, k), B = m.burr;
    if (B) { const g = ss(.42, .95, p.ball); B.visible = g > .02; B.scale.setScalar(mix(.42, 1, g)); B.quaternion.copy(q[1]); B.position.set(c.x, y, c.z); if (m.burrC) m.burrC.visible = !m.brk.back; } if (m.orb) m.orb.p.set(c.x, y, c.z);
    q[1].multiply(q[0]); r.abs('hip', q[1]); r.t[j].copy(c).add(o).sub(r.rest[j]); r.t[j].y += y - c.y;
  } else if (m.burr) m.burr.visible = false;
  paws(m, r, dt, LEGS, {
    len: 1.7, duty: .46, lift: .26, run: 6.5, on: ON,
    hang: i => { const f = FZ[i], s = SX[i], q = t * 11 + i * 1.7, A = m.air * (1 - lie) * (1 - IN); return [s * (-.25 * Math.max(IN, slow) - .12 * p.dead), wg * .16 * sin(q) + .18 * A + .40 * IN + .10 * p.dead, wg * .34 * cos(q) - .22 * A - f * .45 * IN + f * .10 * p.dead, wg * .5 * sin(q + 1) + A * .5 + p.dead * .5]; },
    ex: i => { const s = SX[i], h = i === 0 ? p.fl : i === 2 ? p.fr : 0; if (Math.abs(h) > .01) { const g = p.fs * Math.min(1, Math.abs(h) * 2); return [s * (.42 * h) - s * g * 1.05, 1.02 * Math.max(h, 0) * (1 - .6 * cl(g)), .30 * h + .85 * cl(g), -.9 * h + .7 * g, 0, -s * .5 * h]; } return lm > .05 && i === (side > 0 ? 0 : 2) ? [0, .22 * lm, .12 * lm, .7 * lm] : p.daze > .05 && FZ[i] > 0 ? [0, .06 * p.daze, .1 * p.daze, 0] : null; },
  }, Math.max(lie, m.air, IN));
  if (IN > .001) for (const [x] of LEGS) r.scl(x, mix(1, .55, IN));
  /* 고개와 코와 귀: 쉴 새 없이 킁킁거린다 */
  const E = 1 - K, hy = p.hy * up + p.daze * .5 * sin(t * 3.2) + p.blind * .5 * sin(t * 9) + p.buck * .5 * sin(t * 6.5) + .08 * sin(t * .73) * up + wg * .22 * sin(t * 5) - a * .06 * sin(w), hp = p.hp + p.daze * .22 * cos(t * 3.2) + .03 * sin(t * 1.1) + p.graze * .10 * sin(t * 6) + p.cry * (-.4 + .07 * sin(t * 41)), hl = p.hl * up - p.graze * .85 + p.cry * .75 - lm * .35 - pant * .34 + pant * .10 * sin(t * 6.4) - p.blind * .3 + p.bind * .4 * sin(t * 7) + wg * (.3 + .25 * sin(t * 4.4)), he = p.he + p.graze * .3 + .03 * br - p.blind * .3 + p.dead * .2;
  r.rot('neck', (-.45 * hl + .32 * hp) * E, .45 * hy * E, .25 * p.hr).mov('neck', 0, 0, .22 * he * E); r.rot('head', (.35 * hl + .60 * hp) * E, .55 * hy * E, .75 * p.hr + p.daze * .18 * sin(t * 3.2 + 1) + sh * 2 + p.dead * .2 * side).mov('head', 0, 0, .26 * he * E);
  const mo = Math.max(p.mo, p.cry, pant * (.35 + .2 * sin(t * 6.4)), wg * (.3 + .25 * sin(t * 4.4))), sn = (1 - p.dead) * (1 - p.sit * .8); r.rot('jaw', .48 * mo); r.rot('nose', (.10 * sin(t * 17) * Math.max(0, sin(t * 1.3)) + .05 * sin(t * 2.1)) * sn - mo * .12, .12 * sin(t * 13.7) * Math.max(0, sin(t * .9 + 1)) * sn, 0); for (const [n, s, o] of [['earL', 1, 0], ['earR', -1, 1.7]]) r.rot(n, .20 * Math.max(0, sin(t * 1.9 + o)) ** 6 - Math.max(p.cry, p.sv, p.shock) * .4 + pant * .25, s * .10 * sin(t * 1.1 + o), s * (pant + lm + p.dead) * -.30);
  /* 단풍잎 꼬리 */
  const ty = p.ty * up + .14 * sin(t * 1.6) * up + a * .18 * sin(w) + p.buck * .5 * sin(t * 7) + p.bind * .5 * sin(t * 9) + wg * .4 * sin(t * 7), tp = p.tp + wg * .3 * sin(t * 8) + a * .12; for (const [n, x, y] of [['tail1', .30, .40], ['tail2', .26, .40], ['tail3', .20, .35]]) r.rot(n, x * tp - (lm + pant * .6 + p.dead) * .28, y * ty); if (m.sev) r.scl('tail1', .02);
  r.solve(); if (IN < .4) { lay(m, r, slow * .5, 'neck', 'head', .5, 1.6); jig(m, r, dt, [['tail2', 0, 1.62, -3.25, 200, 11, .4], ['tail3', 0, 2.3, -4.1, 130, 8, .6]]); }
};

/* ── 공격 ── */
const claw = (l, k, s, f) => l ? { fl: k, fs: s, ...f } : { fr: k, fs: s, ...f };
/* 앞발 할퀴기. 화나면 세 번째에 두 발로 덮친다 */
function* hgSwipe(m) {
  let l = Math.random() < .5; const n = m.rage ? 3 : 2; for (let i = 0; i < n; i++, l = !l) {
    const s = l ? 1 : -1, big = i === 2; if (big) { m.to({ fl: 1, fr: 1, bp: -.42, by: .22, hl: .5, mo: .5, he: -.4 }, 70); yield* aim(m, 20, 1.4); m.to({ fl: .5, fr: .5, fs: 1, bp: .16, by: -.12, bz: .5, mo: 1, he: .4 }, 700, 34); hot(m, 'paw,head', 1, 1, 12, .2); yield* lunge(m, 3.2, 11); cast('F', 'stomp', ...at(m, 2.6), 1); yield* hold(m, 10); m.to({}, 30); yield* hold(m, 26); return; }
    m.to(claw(l, 1, -.25, { bw: .42 * s, br: .12 * s, bp: -.18, hl: .25, hy: -.2 * s, mo: .3 }), i ? 110 : 60); yield* aim(m, i ? 14 : 18, 1.6); cast('F', 'whoosh', ...at(m, 2), m.ry); m.to(claw(l, .55, 1.15, { bw: -.50 * s, br: -.10 * s, bp: .05, bz: .45, hy: .2 * s, mo: .6 }), 760 * fast(m), 38); hot(m, 'paw', .75, 0, 11, .3); yield* lunge(m, 2.0, 10); m.to({}, 70); yield* hold(m, m.rage ? 5 : i ? 20 : 4);
  }
}
const hgWalk = function* (m) { yield* walkTo(m, 5, 80); };
function* curl(m, f = 20) { m.ball(1); cast('F', 'curl', m.x, m.z, 0, m.uid); yield* hold(m, f); }
/* 밤송이가 되어 세 번 튀어 오르기 */
function* hgBounce(m) {
  yield* turnFace(m, 24, .5); yield* curl(m, 24); for (let i = 0; i < 3; i++) { const t = m.tg(), [x, z] = m.reach(t.x, t.z, 14.4), f = 34 - i * 3, r = 3.3; cast('T', 'c', x, z, r, 0, 0, m.q(f)); m.ry = gdist(m, { x, z }) > 1 ? dirTo(m, { x, z }) : m.ry; m.spv = .34; cast('F', 'whoosh', m.x, m.z, 0); yield* leap(m, x, z, f, 4.6); m.spv = .05; cast('S', 'c', x, z, r, 0, 0, m.pw(1), 1); cast('F', 'land', x, z, r * .8, m.uid); yield* hold(m, 9); }
  m.ball(0); openUp(m, 124);
}
/* 등을 돌려 가시를 부채꼴로 쏜다 */
function* hgFan(m) { const n = m.rage ? 3 : 2; for (let i = 0; i < n; i++) { m.to({ by: -.20, bp: .12, sv: 1, puff: 1, hy: .6 }, 60); const f = m.q(i ? 20 : 36); for (let k = 0; k < f; k++) { m.face(wrap(dirTo(m, m.tg()) + PI), 2.6); yield; } m.to({ by: .16, bp: -.20, puff: -.6 }, 640, 26); yield* hold(m, 2); const q = m.at('hip', 0, 2.4, -1.4); cast('P', 'spine', q.x, q.z, dirTo(q, m.tg()) + (i % 2 ? .09 : 0), 15.5, 9, 1.65, m.pw(.55), 'pois', q.y); m.kick({ bz: 4 }); yield* hold(m, 11); } m.to({}, 30); yield* hold(m, 30); }
/* 몸을 털어 밤송이를 흩뿌린다 */
function* hgMines(m) { m.to({ by: -.22, sv: 1, puff: .8, hl: -.3 }, 50); cast('F', 'growl', m.x, m.z, 0, m.uid); yield* hold(m, 26); m.to({ by: .20, sv: 1, puff: -.5, hl: .4 }, 420, 24); yield* hold(m, 3); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + rnd(.5), r = rnd(4.4, 9.2), q = m.at('hip', 0, 3, -.4), x = m.x + Math.sin(a) * r, z = m.z + Math.cos(a) * r; cast('L', 'burr', q.x, q.y, q.z, x, z, 34, 1.8, 0, m.pw(.4), 0); } cast('F', 'pop', m.x, m.z, 0); yield* hold(m, 10); m.to({}, 30); yield* hold(m, 20); }
/* 데굴데굴 돌진 */
function* hgDash(m) {
  yield* turnFace(m, 24, .6); yield* curl(m, 18); const n = m.rage ? 3 : 2; for (let i = 0; i < n; i++) { const a = dirTo(m, m.tg()), f = m.q(i ? 20 : 30); cast('T', 'l', m.x, m.z, a, 19, 1.7, f); for (let j = 0; j < f; j++) { m.face(a, 3); m.spv = lerp(.05, .5, j / f); if (j % 6 === 0) cast('F', 'skid', m.x, m.z, a); yield; } m.ry = a; hot(m, 'back', .95, 1, 44, .1); cast('F', 'whoosh', m.x, m.z, a); for (let j = 0; j < 42; j++) { m.spv = .42; if (m.go(a, 25 * m.sp * (j > 34 ? .55 : 1))) { cast('F', 'bump', m.x, m.z, 0, m.uid); break; } yield; } cool(m); for (let j = 0; j < m.q(9); j++) { m.spv *= .8; yield; } }
  m.ball(0); openUp(m, 82);
}
/* 하늘 높이 알밤을 던져 비처럼 떨어뜨린다 */
function* hgNuts(m) { m.to({ by: -.30, sv: .7, bp: .1, hl: -.4 }, 50); cast('F', 'growl', m.x, m.z, 0, m.uid); yield* hold(m, 28); for (let k = 0; k < 2; k++) { m.to({ by: .24, bp: -.34, hl: .6, mo: .8, puff: -.4 }, 420, 22); yield* hold(m, 3); const t = m.tg(), q = m.at('hip', 0, 3, -.4); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + k * .6; cast('L', 'nut', q.x, q.y, q.z, t.x + (i ? Math.cos(a) * 4.2 : 0), t.z + (i ? Math.sin(a) * 4.2 : 0), 58, 5.4, 2.1, m.pw(.8), 1); } cast('F', 'pop', m.x, m.z, 0); yield* hold(m, 12); m.to({ by: -.24, sv: .5 }, 60); yield* hold(m, 22); } m.to({}, 30); yield* hold(m, 30); }
BRAIN.hedge = (m, t, d, back) => back && d < 6.4 ? [[hgFan, 4], [hgSwipe, 2], [hgMines, 1.5]] : d < 6.2 ? [[hgSwipe, 5.4], [hgMines, 1.4], [hgBounce, 1.6], [hgNuts, m.rage ? 1.8 : 0]] : d < 17.6 ? [[hgBounce, 3.4], [hgDash, 3], [hgFan, 2.6], [hgWalk, 2], [hgNuts, m.rage ? 3 : .5]] : [[hgDash, 5], [hgBounce, 3]];
FRONT.set(hgSwipe, .6);
MOVESET.hedge = { hgSwipe, hgBounce, hgFan, hgMines, hgDash, hgNuts };
/* 밤송이: 공이 되면 몸은 안으로 오므라들고, 등에 나 있던 가시와 단풍잎을 공 위에 고르게 다시 심은 껍질이 덮는다. 모양은 처음 한 번만 만든다 */
let BURR = null;
function burr(b) {
  const P = [], N = [], C = [], I = [], v = V(), n = V(), o = V(), d = V(), u = V(), q = new THREE.Quaternion(), core = new THREE.IcosahedronGeometry(1.33, 7), cp = core.attributes.position; for (let i = 0; i < cp.count; i++) { P.push(cp.getX(i), cp.getY(i), cp.getZ(i)); N.push(cp.getX(i) / 1.33, cp.getY(i) / 1.33, cp.getZ(i) / 1.33); C.push(.20, .12, .07, 0); I.push(i); }
  const all = [['quill', 10, 9, 1.22, .34], ['quill_b', 10, 9, 1.22, .34], ['flora', 39, 0, 1.5, .5]].filter(a => b.m.parts[a[0]]), tot = all.slice(0, 2).reduce((s, a) => s + b.m.parts[a[0]].attributes.position.count / 10, 0); let k = 0, seed = 7; const rn = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (const [nm, sz, tip, s, ji] of all) { const g = b.m.parts[nm], p = g.attributes.position, m = g.attributes.normal, c = g.attributes.aC, ix = faces(g), leaf = nm === 'flora', cnt = Math.floor(p.count / sz), base = P.length / 3; for (let i = 0; i < cnt; i++) {
    o.set(0, 0, 0); if (leaf) { o.fromBufferAttribute(p, i * sz); d.fromBufferAttribute(m, i * sz).normalize(); } else { for (let j = 0; j < 3; j++) o.add(v.fromBufferAttribute(p, i * sz + j)); o.multiplyScalar(1 / 3); d.fromBufferAttribute(p, i * sz + tip).sub(o).normalize(); }
    const t = leaf ? rn() * tot : k++, y = 1 - 2 * (t + .5) / tot, r = Math.sqrt(Math.max(0, 1 - y * y)), a = t * 2.399963; u.set(Math.cos(a) * r, y, Math.sin(a) * r); v.set(rn() - .5, rn() - .5, rn() - .5).multiplyScalar(ji * 2).add(u).normalize(); q.setFromUnitVectors(d, v); const R = leaf ? 1.62 + rn() * .22 : 1.27; for (let j = 0; j < sz; j++) { v.fromBufferAttribute(p, i * sz + j).sub(o).applyQuaternion(q).multiplyScalar(s).addScaledVector(u, R); n.fromBufferAttribute(m, i * sz + j).applyQuaternion(q); P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); C.push(c.getX(i * sz + j), c.getY(i * sz + j), c.getZ(i * sz + j), 0); }
  } for (let i = 0; i < ix.length; i++) I.push(base + ix[i]); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 4)); g.setIndex(I); return g;
}
SPEC.hedge.init = m => {
  const b = m.b, q = b.mesh.quill; if (!q) return; BURR ||= burr(b); const g = m.burr = new THREE.Group(), x = new THREE.Mesh(BURR, q.material); x.castShadow = x.receiveShadow = true; g.add(x); if (b.mesh.cr_back) { const c = m.burrC = new THREE.Mesh(b.mesh.cr_back.geometry, b.mesh.cr_back.material); c.castShadow = true; c.position.set(-.15, -1.18, 1.0); g.add(c); } g.visible = false; b.root.add(g); m.orb = { id: 'back', p: V(), r: 1.78, d: 1.6 };
};
