/* 통박거북: 여름을 짊어진 거북. 네 발로 뚜벅뚜벅 걷고, 등딱지에 들어가 물을 뿜으며 돌고, 뒤집히면 버둥거린다 */
import { G, V, PI, TAU, clamp, lerp, rnd, angDiff, dirTo, gdist } from './core.js';
import { SPEC, DRIVE, sin, cos, mix, cl, ss, jig, paws, lay, ease } from './poses.js';
import { BRAIN, MOVESET, FRONT, hold, aim, turnFace, hot, cool, at, lunge, leap, openUp, fast, walkTo, cast, open, side, rear } from './acts.js';

const JA = V(), JB = V();
SPEC.turtle = {
  r: 2.3, yaw: 1, turn: 1.6, pace: 4.2, top: 4.3, view: 2.3, sl: 2.6, look: ['neck2'], seat: ['shell', .25, 3.95, -.5], tailR: 5, tailB: .7, flinch: { bz: -4, he: -7, br: 1.2 },
  hits: {
    head: [['head', 0, 2.55, 3.9, .74], ['neck2', 0, 2.2, 2.85, .62]],
    shell: [['shell', 0, 2.35, -.35, 1.72], ['shell', 0, 2.2, 1.15, 1.32], ['shell', 0, 2.2, -1.75, 1.36], ['shell', 1.15, 1.95, -.3, 1.16], ['shell', -1.15, 1.95, -.3, 1.16]],
    paw: [['fbL', 1.85, .85, 1.85, .58], ['fcL', 1.86, .22, 2.25, .52], ['fbR', -1.85, .85, 1.85, .58], ['fcR', -1.86, .22, 2.25, .52], ['bbL', 1.65, .75, -1.95, .56], ['bcL', 1.62, .22, -1.8, .48], ['bbR', -1.65, .75, -1.95, .56], ['bcR', -1.62, .22, -1.8, .48]],
    tail: [['tail2', 0, .95, -3.5, .46], ['tail3', 0, .8, -4.2, .46], ['tail5', 0, 1.0, -5.45, .66]],
  },
  discs: [['shell', 2.1], ['neck1', .9], ['head', .82, -.9], ['fcL', .55], ['fcR', .55], ['bcL', .5], ['bcR', .5], ['tail3', .5], ['tail5', .55]],
  jet: ['head', 0, 2.10, 4.42, 0, -.60, .80],
};
const LEGS = [['faL', 'fbL', 'fcL', 0, -.42], ['baR', 'bbR', 'bcR', .07, .20], ['faR', 'fbR', 'fcR', .5, -.42], ['baL', 'bbL', 'bcL', .57, .20]], SX = [1, -1, -1, 1], FZ = [1, -1, 1, -1];
DRIVE.turtle = (m, r, p, dt) => {
  const t = m.life, IN = ss(.08, .92, p.ball), side = m.side ||= m.uid & 1 ? 1 : -1, fl = p.flop, dd = p.dead * (1 - fl), wg = fl * (1 - p.dead), up = 1 - Math.max(fl, dd), slow = p.sit, a = cl(Math.abs(m.fw || 0) / 1.5) * (1 - IN) * up, w = (m.gp || 0) * TAU, lm = p.limp, br = sin(t * mix(1.5, .75, slow)) * (1 - p.dead), sh = p.shock * .03 * sin(t * 71) + p.sv * .02 * sin(t * 47), nap = Math.max(dd, slow * up), pant = p.weary, turnK = cl(Math.abs(m.vr) / .5) * (1 - IN) * up;
  m.air = mix(m.air || 0, m.up > .12 ? 1 : 0, ease(16, dt));
  /* 몸통: 발은 땅에 두고 등딱지가 묵직하게 기운다 */
  const low = Math.max(slow * .66, dd * .72) + p.daze * .24 + p.bind * .42 + pant * .10 + lm * .08 + a * .13 + IN * .70;
  r.mov('hip', p.bx + p.bind * .10 * sin(t * 13), p.by - low + .02 * br + a * .045 * cos(w * 2) + p.buck * .30 * Math.abs(sin(t * 6)) - lm * a * .09 * sin(w), p.bz + a * .03 * sin(w * 2));
  r.rot('hip', p.bp - p.cry * .24 + p.buck * .15 * sin(t * 6) - p.bind * .05 * sin(t * 9), p.bw + (a + turnK * .5) * .035 * sin(w + .6) + p.bind * .10 * sin(t * 10) + sh, p.br + (a + turnK * .6) * .042 * sin(w) + p.daze * .07 * sin(t * 2.4) + lm * a * .07 * sin(w) + p.buck * .16 * sin(t * 5) + dd * .10 * side + p.bind * .06 * sin(t * 12)); if (p.cry) r.mov('hip', 0, p.cry * .22, -p.cry * .15);
  /* 뒤집히기: 등딱지 모서리를 넘어 등으로 눕는다. 등이 둥글어서 흔들흔들한다 */
  if (fl > .002) { const an = PI * fl, y = an < PI / 2 ? 1.5 * cos(an) + 2.3 * sin(an) : 2.3 - .12 * cos(an); r.rot('hip', wg * .10 * sin(t * 2.1), 0, -(an + wg * .17 * sin(t * 2.9)) * side).mov('hip', 1.2 * sin(an / 2) * side, y - 1.5, 0); }
  /* 등딱지에 숨기: 목과 다리와 꼬리가 쏙 들어간다 */
  if (IN > .001) { r.mov('neck1', 0, -.25 * IN, -1.25 * IN).scl('neck1', mix(1, .34, IN)); r.mov('neck2', 0, 0, -.5 * IN); r.mov('head', 0, 0, -.4 * IN); r.mov('tail1', 0, .3 * IN, 1.25 * IN).scl('tail1', mix(1, .26, IN)); }
  if (p.ball > .5) { const sp = cl(Math.abs(m.spv) / .4), pr = t * 6.1, tl = (.02 + .05 * sp) * ss(.6, 1, p.ball); const qx = m.qx ||= [r.q[0].clone(), r.q[0].clone()], ax = m.ax ||= r.pm[0].clone(); qx[0].setFromAxisAngle(ax.set(sin(pr), 0, cos(pr)), tl); if (m.tiltF) qx[0].premultiply(qx[1].setFromAxisAngle(ax.set(1, 0, 0), m.tiltF)); qx[1].setFromAxisAngle(ax.set(0, 1, 0), m.spin); r.abs('hip', qx[0].multiply(qx[1])); r.mov('hip', 0, sp * .03 * sin(t * 31), 0); }
  r.rot('shell', a * .012 * sin(w * 2 + .5) - br * .004 + sh, sh, a * .012 * sin(w - .7)).mov('shell', 0, .016 * br * (1 + slow), 0); if (p.puff) r.scl('shell', 1 + p.puff * .045);
  /* 다리 */
  paws(m, r, dt, LEGS, {
    len: 1.95, duty: .62, lift: .34, run: 4.2,
    hang: i => { const f = FZ[i], s = SX[i], q = t * 8 + i * 1.9, A = m.air * (1 - fl) * (1 - IN); return [s * (-.30 * fl + .05 * wg * sin(q * .7) - .55 * IN + .12 * p.dead * fl), .42 * fl + wg * .20 * sin(q) + p.dead * fl * .20 + .22 * A + .55 * IN, wg * .42 * cos(q) - f * .15 * fl - .28 * A - f * .75 * IN + p.dead * fl * f * .22, wg * .5 * sin(q + 1) + A * .5]; },
    ex: i => i === 0 && p.fl || i === 2 && p.fr ? [SX[i] * .1, .75 * (i ? p.fr : p.fl), .35 * (i ? p.fr : p.fl) + p.fs * .8, -.5 * (i ? p.fr : p.fl)] : lm > .05 && i === (side > 0 ? 0 : 2) ? [0, .10 * lm * (1 + sin(w)), 0, .3 * lm] : dd > .02 ? [SX[i] * .5 * dd, 0, FZ[i] * .30 * dd] : null,
  }, Math.max(fl, m.air, IN));
  if (IN > .001) for (const [x] of LEGS) r.scl(x, mix(1, .42, IN));
  /* 목과 머리: 걸을 때 앞뒤로 까딱인다 */
  const hy = p.hy * up + p.daze * .45 * sin(t * 2.7) + p.blind * .5 * sin(t * 8.5) + p.buck * .4 * sin(t * 5.4) + .06 * sin(t * .57) * up + wg * .35 * sin(t * 3.7) - a * .05 * sin(w), hp = p.hp + p.daze * .20 * cos(t * 2.7) + .03 * sin(t * .83) + p.graze * .07 * sin(t * 5) + p.cry * (-.35 + .06 * sin(t * 37)), hl = p.hl * up - p.graze * .95 + p.cry * .85 - lm * .42 - pant * .32 + pant * .10 * sin(t * 5.2) - p.blind * .3 + p.bind * .4 * sin(t * 6.2) + fl * (1.0 + wg * .35 * sin(t * 5.3)), he = p.he + p.graze * .35 + .04 * br - p.blind * .4 + dd * .30 + fl * .25 + a * .09 * sin(w * 2 + 1) + p.shock * -.3;
  r.rot('neck1', -.42 * hl + .22 * hp + nap * .72, .28 * hy + nap * side * .26, .12 * p.hr).mov('neck1', 0, 0, .32 * he); r.rot('neck2', -.30 * hl + .26 * hp + nap * .14, .34 * hy + nap * side * .30 * (1 - dd * .5), .22 * p.hr).mov('neck2', 0, 0, .44 * he); r.rot('head', .54 * hl * (1 - fl) + .52 * hp - nap * .84, .38 * hy + nap * side * .10, .66 * p.hr + dd * .42 * side + p.daze * .16 * sin(t * 2.7 + 1) + sh * 2).mov('head', 0, 0, .34 * he); lay(m, r, nap, 'neck1', 'head', .43, 1.7);
  r.rot('jaw', .52 * Math.max(p.mo, p.cry, pant * (.30 + .18 * sin(t * 5.2)), wg * (.35 + .25 * sin(t * 5.3)), p.dead * .30) + p.graze * .18 * Math.max(0, sin(t * 8)));
  /* 꼬리 끝에 달린 아기 수박 */
  const ty = p.ty * up + .10 * sin(t * .9) * up + a * .16 * sin(w) + slow * .8 * side + p.buck * .5 * sin(t * 6.6) + p.bind * .5 * sin(t * 8.3) + wg * .5 * sin(t * 6), tp = p.tp - nap * .25 + wg * .3 * sin(t * 7) - lm * .3; for (const [n, x, y] of [['tail1', .16, .30], ['tail2', .22, .34], ['tail3', .22, .34], ['tail4', .20, .30], ['tail5', .14, .22]]) r.rot(n, x * tp, y * ty); if (m.sev) r.scl('tail1', .02);
  r.solve(); if (IN < .5) jig(m, r, dt, [['tail3', 0, .8, -4.45, 230, 12, .45], ['tail4', 0, .92, -5, 180, 10, .55], ['tail5', 0, 1.0, -5.8, 150, 8, .6]]);
};

/* ── 공격 ── */
/* 목을 움츠렸다가 번개처럼 뻗어 문다 */
function* ttBite(m) { m.to({ he: -1.2, hl: .30, hp: -.05, bz: -.40, bp: -.05, mo: .25, by: -.10 }, 45); yield* aim(m, 28, 1.2); cast('F', 'whoosh', ...at(m, 4), m.ry); const a = side(m); m.to({ he: 2.0, hl: -.30, hp: .10, bz: .85, mo: 1.25, bp: .06, hy: a }, 620 * fast(m), 36); hot(m, 'head', 1, 0, 13, .15); yield* lunge(m, 2.4, 9, null, a * .6); m.add({ mo: 0 }, 1500, 60); cast('F', 'snap', ...at(m, 6.6)); yield* hold(m, 14); m.to({}, 24); yield* hold(m, 18); }
const ttWalk = function* (m) { yield* walkTo(m, 6, 110); };
/* 꼬리 끝 수박을 철퇴처럼 휘두른다 */
function* ttTail(m) { const t = m.tg(), s = angDiff(m.ry + PI, dirTo(m, t)) > 0 ? 1 : -1; m.to({ ty: 1.5 * s, tp: .7, bw: .34 * s, hy: -.7 * s, by: -.08 }, 40); const d = yield* rear(m, 28, 4.3); cast('F', 'whoosh', ...at(m, -4), m.ry); m.to({ ty: -1.8 * s, tp: .1, bw: -.62 * s, hy: .5 * s }, 330 * fast(m), 30); hot(m, 'tail', .75, 1, 18, .25); yield* lunge(m, d, 10, null, PI); yield* hold(m, 8); m.to({}, 24); yield* hold(m, 18); }
/* 씨앗 뱉기: 볼에 모았다가 부채꼴로 */
function* ttSeeds(m) { const n = m.rage ? 3 : 2; for (let i = 0; i < n; i++) { m.to({ hl: .85, he: -.7, hp: -.25, mo: .1, bp: -.05 }, 60); yield* aim(m, i ? 16 : 30, 1.4, .8); m.to({ hl: .30, he: .9, hp: -.52, mo: 1.7, bp: .05 }, 640, 34); yield* hold(m, 3); const q = m.at('head', 0, 2.02, 4.6); cast('P', 'seed', q.x, q.z, dirTo(q, m.tg()), 13, 5 + i, .95, m.pw(.55), 0, q.y); m.kick({ he: -5, hp: -2 }); yield* hold(m, 9); } m.to({}, 24); yield* hold(m, 26); }
/* 등딱지에 들어가 물을 뿜으며 미끄러지듯 쫓아온다 */
function* ttSpin(m) {
  yield* turnFace(m, 24, .7); m.ball(1); cast('F', 'tuck', m.x, m.z, 0, m.uid); yield* hold(m, 18); const f = m.q(38); let a = dirTo(m, m.tg()); cast('T', 'c', m.x, m.z, 3.4, 0, 0, f); for (let i = 0; i < f; i++) { m.spv = lerp(.05, .5, i / f); yield; }
  a = dirTo(m, m.tg()); cast('F', 'splash', m.x, m.z); for (let i = 0; i < 165; i++) { if (i % 55 === 0) { hot(m, 'shell', 1, 1, 54, .1); cast('F', 'whoosh', m.x, m.z, a); } const t = m.tg(); if (!t.none) a += clamp(angDiff(a, dirTo(m, t)), -.03, .03) * m.sp; m.spv = .5; m.tiltF = .05 * cos(angDiff(m.ry, a)); if (m.go(a, (10.5 + i / 165 * 4) * m.sp)) { a = dirTo(m, m.tg()) + rnd(-.5, .5); cast('F', 'bump', m.x, m.z, 0, m.uid); } yield; }
  cool(m); m.tiltF = 0; for (let i = 0; i < 26; i++) { m.spv *= .88; m.go(a, 9 * (1 - i / 26)); yield; } m.ball(0); openUp(m, 128);
}
/* 뛰어올라 배로 내려찍기 */
function* ttStomp(m) { const t = m.tg(), [x, z] = m.reach(t.x, t.z, 9.6), r = 5.1; m.to({ by: -.52, bp: .05, he: -.6, hl: -.2 }, 60); cast('T', 'c', x, z, r, 0, 0, m.q(24) + m.q(30)); for (let i = 0, n = m.q(24); i < n; i++) { m.face({ x, z }, 1.4); yield; } m.to({ by: .15, bp: -.30, hl: .7, he: .3, mo: .5 }, 300, 24); cast('F', 'stomp', m.x, m.z, 1); let k1 = 0; yield* leap(m, x, z, 30, 3.8, k => { if (!k1 && k > .55) { k1 = 1; m.to({ by: 0, bp: .16, hl: .2, he: -.3 }, 160); } }); m.to({ by: -.55, bp: .02, hl: -.4 }, 700, 24); cast('S', 'c', x, z, r, 0, 0, m.pw(1.15), 1); cast('F', 'land', x, z, r * .8, m.uid); cast('W', x, z, 3.2, 12, m.rage ? 15 : 11, m.pw(.6)); yield* hold(m, 16); m.to({ by: -.1 }, 30); yield* hold(m, 26); }
/* 물대포: 상대가 선 곳에 맞춰 고개를 숙이고, 땅을 훑으며 쓸어 낸다 */
const level = (m, k = .3) => {
  const [b, x, y, z, dx, dy, dz] = SPEC.turtle.jet, p = m.at(b, x, y, z, JA), q = m.at(b, x + dx, y + dy, z + dz, JB).sub(p).normalize(), t = m.tg(), D = Math.max(.9, Math.hypot(t.x - p.x, t.z - p.z)), ty = G.area.h(t.x, t.z) + .85, want = clamp(Math.atan2(ty - p.y, D), -1.0, .15); m.P.hp.g = clamp(m.P.hp.g + (Math.asin(clamp(q.y, -1, 1)) - want) * k, -1.3, 1.1);
};
function* ttJet(m) {
  const d = Math.random() < .5 ? 1 : -1, n = m.q(44); m.to({ hl: .55, he: -.9, hp: -.2, bz: -.25, mo: .2, hy: -.62 * d, puff: 1 }, 40); const f0 = n; for (let i = 0; i < f0; i++) { if (i < f0 * .6) m.face(m.tg(), 1.3); if (i === (f0 * .5 | 0)) cast('T', 'n', ...at(m, 3.4), m.ry, 1.5, 15, f0 - i); yield; }
  const near = gdist(m, m.tg()) < 7.5 ? 1 : 0; m.to({ hl: .30 + near * .15, he: .55 - near * 1.1, hp: -.48, mo: 1.75, hy: -.72 * d, bz: .15 - near * .5 }, 420, 34); for (let i = 0; i < 12; i++) { level(m, .35); yield; } cast('J', m.uid, 66, 17, m.pw(.7), 'wet', 'water'); for (let i = 0; i < 64; i++) { m.P.hy.g = lerp(-.74, .74, i / 63) * d; m.P.hy.k = 200; m.P.hy.d = 24; level(m, .22); yield; }
  m.to({ hl: -.3, weary: 0 }, 20); yield* hold(m, 44);
}
/* 등을 털어 수박 폭탄을 던진다 */
function* ttToss(m) { const n = m.rage ? 5 : 3; m.to({ by: -.34, bp: .10, he: -.7, puff: 1, sv: 1 }, 36); yield* aim(m, 26); m.to({ by: .16, bp: -.16, he: .3, hl: .4, puff: -.4 }, 420, 22); yield* hold(m, 3); for (let i = 0; i < n; i++) { const t = m.tg(), [x, z] = open(t.x + (i ? rnd(-6.2, 6.2) : 0), t.z + (i ? rnd(-6.2, 6.2) : 0)), q = m.at('shell', 0, 4, -.3); cast('L', 'melon', q.x, q.y, q.z, x, z, 40, 3.2, 0, m.pw(.9), 1); cast('F', 'spit', m.x, m.z, 0); m.kick({ by: 2.4, bp: -1 }); yield* hold(m, 8); } m.to({}, 26); yield* hold(m, 30); }
BRAIN.turtle = (m, t, d, back) => back && d < 7 ? [[ttTail, 5], [ttSpin, 1], [ttStomp, 2]] : d < 7 ? [[ttBite, 5], [ttStomp, 3], [ttSpin, 1.6], [ttJet, 1]] : d < 17 ? [[ttSeeds, 3], [ttJet, 2.5], [ttSpin, 2.8], [ttToss, 2.6], [ttStomp, 1.6], [ttWalk, 1.5]] : [[ttSpin, 4], [ttSeeds, 2], [ttWalk, 2]];
for (const [f, k] of [[ttBite, .5], [ttSeeds, .6], [ttJet, .5]]) FRONT.set(f, k);
MOVESET.turtle = { ttBite, ttTail, ttSeeds, ttSpin, ttStomp, ttJet, ttToss };

