/* 솜눈빼미: 겨울을 짊어진 올빼미. 눈처럼 소리 없이 날고, 모습을 감추고, 눈보라를 부른다 */
import { G, FX, TAU, lerp, rnd, dirTo, gdist } from './core.js';
import { SPEC, DRIVE, sin, cos, mix, cl, ss, wings, paws } from './poses.js';
import { BRAIN, MOVESET, FRONT, hold, aim, turnFace, hot, at, leap, openUp, walkTo, cast, open } from './acts.js';

SPEC.owl = { roar: { hl: .30, he: .12, hp: .10, bp: -.18, by: .22 },
  r: 1.5, flat: 1, meet: [11.2, .7, .5], turn: 2.7, pace: 4.3, top: 6.3, view: 2.7, look: ['chest'], seat: ['head', 0, 5.86, -.20, -.32], rc: [1.42, .26, 2.9, -1], tailR: 4, tailB: .4, flinch: { bz: -4, bp: -3, wo: 7, hl: 5 },
  hits: {
    head: [['head', 0, 5.15, .38, 1.12]],
    wing: [['waL', 1.9, 3.95, -.2, .72], ['wbL', 3.5, 4.1, -.35, .70], ['wcL', 5.1, 4.1, -.5, .72], ['waR', -1.9, 3.95, -.2, .72], ['wbR', -3.5, 4.1, -.35, .70], ['wcR', -5.1, 4.1, -.5, .72]],
    body: [['chest', 0, 3.5, .15, 1.30], ['hip', 0, 2.25, .02, 1.32]],
    claw: [['lcL', .7, .22, .45, .50], ['lbL', .68, .85, .02, .42], ['lcR', -.7, .22, .45, .50], ['lbR', -.68, .85, .02, .42]],
    tail: [['tail1', 0, 1.55, -1.55, .50], ['tail1', 0, 1.25, -2.4, .56]],
  },
  discs: [['hip', 1.15, -1.6], ['lcL', .5], ['lcR', .5]],
};
const LEGS = [['laL', 'lbL', 'lcL', 0], ['laR', 'lbR', 'lcR', .5]], SX = [1, -1];
/* 올빼미답게 고개를 딱딱 끊어 돌린다 */
const hash = n => { const x = Math.sin(n * 127.1 + 3.7) * 43758.5453; return (x - Math.floor(x)) * 2 - 1; }, snap = (t, f, o) => { const u = t * f + o, n = Math.floor(u); return mix(hash(n + o), hash(n + 1 + o), ss(0, .16, u - n)); };
DRIVE.owl = (m, r, p, dt) => {
  const t = m.life, side = m.side ||= m.uid & 1 ? 1 : -1, dd = p.dead, fl = p.flop * (1 - dd), lie = Math.max(p.flop, dd), up = 1 - lie, slow = p.sit * up, A = Math.max(p.fly, ss(.3, 1.7, m.up)) * up, v = cl(Math.abs(m.fw || 0) / 10), dive = cl(p.ws), a = cl(Math.abs(m.fw || 0) / 1.8) * (1 - A) * up, w = (m.gp || 0) * TAU, lm = p.limp, br = sin(t * mix(1.7, .85, p.sit)) * (1 - dd), sh = p.shock * .035 * sin(t * 71) + p.sv * .035 * sin(t * 51), pant = p.weary, idle = (1 - Math.max(A, a, slow, lie, p.daze, p.bind)) * (m.st === 'calm' ? 1 : .35);
  /* 날갯짓: 내려칠 때 바람이 인다 */
  const rate = mix(8.6, 6.6, v) + (m.up - (m.up1 ?? m.up)) * 26; m.up1 = m.up; const f0 = m.fp || 0; m.fp = f0 + dt * Math.max(3, rate); const beat = A * (1 - dive), S = sin(m.fp); if (beat > .5 && Math.floor((m.fp - 1.2) / TAU) !== Math.floor((f0 - 1.2) / TAU)) FX.flap(m);
  /* 몸통 */
  r.mov('hip', p.bx + p.bind * .10 * sin(t * 12) + a * .10 * sin(w), p.by - (.26 + slow * .86 + p.daze * .22 + p.bind * .5 + lm * .10 + pant * .10) * (1 - A) * up + .025 * br - beat * .30 * S + a * .07 * cos(w * 2) + p.buck * .40 * Math.abs(sin(t * 6.2)), p.bz);
  r.rot('hip', p.bp * up + A * (.22 + .72 * v) * (1 - dive * .2) + dive * A * .75 - p.cry * .22 + p.buck * .18 * sin(t * 6.2) - p.bind * .06 * sin(t * 9) + slow * .10, p.bw + a * .07 * sin(w) + p.bind * .12 * sin(t * 10) + sh, p.br + a * .10 * sin(w) + p.daze * .10 * sin(t * 2.3) + lm * .10 * side + p.buck * .16 * sin(t * 5) - A * cl(m.vr * .22, -.5, .5) + p.bind * .06 * sin(t * 12));
  /* 옆으로 넘어지면 위쪽 날개를 퍼덕이고, 숨이 끊어지면 날개를 펼친 채 눈밭에 등을 대고 눕는다 */
  if (fl > .002) { const an = 1.42 * fl; r.rot('hip', 0, 0, -(an + fl * .06 * sin(t * 5.6)) * side).mov('hip', .7 * fl * side, 2.25 * cos(an) + 1.16 * sin(an) - 2.25, 0); }
  if (dd > .002) { const an = 1.46 * dd; r.rot('hip', -an, 0, .10 * side * dd).mov('hip', 0, 2.25 * cos(an) + 1.20 * sin(an) - 2.25, -1.1 * dd); }
  r.rot('chest', .012 * br + A * .10 * S * (1 - dive) - p.cry * .12 + p.graze * .10 - dd * .20, p.bw * .5 + sh, 0); if (p.puff || slow) r.scl('chest', 1 + p.puff * .05 + slow * .02);
  /* 날개: 접기, 펴기, 퍼덕이기 */
  const K = s => { const low = s === side; return 1 - cl(Math.max(p.wo, A * (1 - .40 * dive), dd * .95, p.cry * .85, p.daze * (.26 + .08 * sin(t * 2.3 + s)), p.bind * (.45 + .35 * sin(t * 9 + s)), p.buck * (.5 + .4 * sin(t * 7)), lm * (low ? .30 : .05), pant * .16, slow * .03, low ? 0 : fl * (.52 + .30 * sin(t * 6.4)), a * .10 * cl(v * 3))); }, kL = K(1), kR = K(-1);
  const q = beat * (.62 * S + .14) + p.wf + dd * .20 + p.bind * .4 * sin(t * 11) + p.buck * .4 * sin(t * 7.7) + p.cry * .25 + fl * .5 * sin(t * 6.4 + 1), droop = lm * -.35 - pant * .15 - p.daze * .25;
  wings(r, [kL, kR], [q + (side > 0 ? droop : droop * .4), q + (side < 0 ? droop : droop * .4)], dive * A * .62 + dd * .30 + p.cry * -.1, [1, -1], beat * .62 * sin(m.fp - 1.15) + p.wf * .25, dd * -1.5 + beat * .16 * cos(m.fp) - p.wf * .12);
  /* 다리 */
  paws(m, r, dt, LEGS, {
    len: 2.3, duty: .58, lift: .42, run: 5.2,
    hang: i => { const s = SX[i], g = Math.max(p.fl, p.fr), k = t * 9 + i * 2.6; return [s * (.05 + fl * .10), A * mix(.42, .30, g) + fl * (.25 + .18 * sin(k)) + dd * .22, A * mix(-.62, .95, g) + fl * (.35 + .42 * cos(k)) - dd * .55, A * mix(1.1, -1.0, g) + fl * .5 * sin(k) - dd * .5]; },
    ex: i => { const h = i ? p.fr : p.fl; return h > .01 && A < .5 ? [SX[i] * .1 * h, .75 * h, .8 * h, -.8 * h] : lm > .05 && SX[i] === side ? [0, .12 * lm * (1 + sin(w)), 0, .3 * lm] : null; },
  }, Math.max(A, lie));
  /* 얼굴: 커다란 얼굴판을 빙그르르 돌린다 */
  const hy = p.hy * 1.35 * up + p.daze * .75 * sin(t * 2.6) + p.blind * .6 * sin(t * 9) + p.buck * .5 * sin(t * 5.8) + idle * .85 * snap(t, .55, 1) + fl * .35 * sin(t * 5) + slow * .3 * side + dd * .5 * side, hr = p.hr + idle * .42 * snap(t, .42, 9) + p.daze * .35 * cos(t * 2.6) + slow * .22 * side + dd * .3 * side + lm * .1 * side, hp = p.hp + p.graze * .35 + p.cry * (-.35 + .06 * sin(t * 39)) - A * (.12 + .60 * v) - dive * A * .55 + .03 * br + pant * .18 + pant * .08 * sin(t * 5.4) + slow * .55 + lm * .22 + p.daze * .12 * cos(t * 2.6) - p.blind * .1 + dd * -.35 - fl * (.1 + .2 * sin(t * 4.3)), hl = p.hl * up;
  r.rot('neck', .42 * hp - .40 * hl - dd * .30, .45 * hy, .35 * hr).mov('neck', 0, .10 * hl - .14 * slow, .30 * p.he); r.rot('head', .62 * hp - .45 * hl, .90 * hy, .70 * hr + sh * 2).mov('head', 0, 0, .34 * p.he);
  r.rot('jaw', .55 * Math.max(p.mo, p.cry, pant * (.4 + .25 * sin(t * 5.4)), fl * (.3 + .3 * sin(t * 5)), dd * .3));
  /* 꽁지깃은 날 때 부채처럼 펴진다 */
  const fan = .055 + A * .085 + p.wo * .05 + dd * .06 + p.cry * .06, tp = p.tp - A * (.1 + .5 * v) + a * .08 * sin(w * 2) + .05 * sin(t * 1.3) * up - slow * .5 - p.bp * .5 * (1 - A) + dd * -.2; r.rot('tail1', -.55 * tp, .5 * p.ty + .06 * sin(t * .8) + a * .12 * sin(w) + fl * .3 * sin(t * 6), 0); for (let i = 0; i < 9; i++) r.rot('t' + i, .02 * Math.abs(i - 4), (4 - i) * fan, 0); if (m.sev) r.scl('tail1', .02);
  r.solve();
};

/* ── 공격 ── */
/* 부리로 쪼기: 세 번 연달아 내리찍는다 */
function* owPeck(m) { for (let i = 0; i < 3; i++) { m.to({ bp: -.22, hl: .55, he: -.3, wo: .30, wf: .35, by: .05 }, i ? 130 : 70); yield* aim(m, i ? 14 : 22, 1.7); const t = m.tg(), a = dirTo(m, t), d = gdist(m, t), s = Math.min(4.4, Math.max(0, d - 2.5)), [x, z] = m.reach(m.x + Math.sin(a) * s, m.z + Math.cos(a) * s, 4.4); m.add({ bp: .30, wo: .55, wf: -.3 }, 300); yield* leap(m, x, z, 9, .5); m.to({ bp: .98, hp: .62, he: .8, by: -.35, mo: .7, wo: .34, wf: .5 }, 1100, 46); hot(m, 'head', .75, i === 2 ? 1 : 0, 9, .1); cast('F', 'whoosh', ...at(m, 2.6), m.ry); yield* hold(m, 5); cast('F', 'peck', ...at(m, 3.4), 1); yield* hold(m, 4); } m.to({ bp: .4, hp: .3, by: -.15 }, 40); yield* hold(m, 16); m.to({}, 30); yield* hold(m, 18); }
/* 높이 날아올라 그림자로 쫓아오다가, 그림자가 멈추면 내리꽂는다 */
function* owDive(m) {
  const n = m.rage ? 2 : 1; yield* turnFace(m, 20, .7); for (let r = 0; r < n; r++) {
    m.to({ by: -.55, bp: .15, wo: .85, wf: .75, hp: -.2 }, 80); yield* hold(m, 14); m.to({ fly: 1, wo: 1, wf: -.4 }, 260, 24); cast('F', 'takeoff', m.x, m.z, 0, m.uid); for (let i = 0; i < 30; i++) { m.up += (8.4 - m.up) * .11; yield; } m.to({ fly: 1 }, 60);
    for (let i = 0; i < 66 / m.sp; i++) { const t = m.tg(), a = dirTo(m, t), d = gdist(m, t), v = Math.min(d, 14 * m.sp / 60); m.face(t, 1.6); m.look(t); m.x += Math.sin(a) * v; m.z += Math.cos(a) * v; m.up += (8.6 - m.up) * .1; yield; }
    const [x, z] = open(m.x, m.z, .6); cast('T', 'c', x, z, 4, 0, 0, m.q(15) + m.q(9)); cast('F', 'warn', x, z, 0); m.to({ fly: 1, wo: 1, wf: .8, bp: -.35, hp: .5, fl: 1, fr: 1 }, 130); for (let i = 0, f = m.q(15), x0 = m.x, z0 = m.z; i < f; i++) { m.x = lerp(x0, x, (i + 1) / f); m.z = lerp(z0, z, (i + 1) / f); m.up += .02; yield; }
    m.to({ fly: 1, ws: 1, fl: 1, fr: 1, bp: .3, hp: .3 }, 420, 34); const u = m.up, f = m.q(9); cast('F', 'whoosh', x, z, 0); for (let i = 1; i <= f; i++) { m.up = u * (1 - (i / f) ** 1.6); yield; } m.up = 0; m.to({ by: -.62, bp: .42, wo: .9, wf: .15, hp: .2 }, 800, 32); cast('S', 'c', x, z, 4, 0, 0, m.pw(1.25), 1); cast('F', 'land', x, z, 3.4, m.uid); cast('W', x, z, 3, 13, 10.4, m.pw(.55)); yield* hold(m, 16);
  } openUp(m, 98);
}
/* 날개를 크게 쳐서 언 바람을 보낸다 */
function* owGust(m) { const n = m.rage ? 3 : 2; m.to({ wo: 1, wf: 1.0, bp: -.24, hl: .3, by: .1 }, 60); const f = m.q(36); let a = m.ry; for (let i = 0; i < f; i++) { if (i < f * .5) { m.face(m.tg(), 1.5); a = m.ry; } if (i === (f * .5 | 0)) cast('T', 'n', m.x, m.z, a, 1.9, 10.4, f - i); yield; } for (let i = 0; i < n; i++) { m.to({ wo: 1, wf: -.70, bp: .28, hp: -.2, by: .28 }, 520, 34); yield* hold(m, 4); cast('S', 'n', m.x, m.z, a, 1.9, 10.4, m.pw(.55), 1, 'cold'); cast('F', 'gust', ...at(m, 1.8), a); yield* hold(m, 8); m.to({ wo: 1, wf: .95, bp: -.18 }, 160, 20); if (i < n - 1) { cast('T', 'n', m.x, m.z, a, 1.9, 10.4, m.q(13)); yield* hold(m, 13); } } m.to({}, 26); yield* hold(m, 30); }
/* 날개를 떨어 눈꽃을 사방으로 */
function* owFlakes(m) { m.to({ wo: 1, wf: .7, hl: .5, bp: -.12, sv: .6 }, 50); yield* hold(m, 30); const n = m.rage ? 4 : 3; for (let i = 0; i < n; i++) { m.to({ wo: 1, wf: -.45, hl: .2, by: .2 }, 460, 32); yield* hold(m, 3); cast('P', 'flake', m.x, m.z, i * .2, 7.4 + i * .6, 14, TAU * 13 / 14, m.pw(.5), 'cold', m.y + 2.6); m.to({ wo: 1, wf: .7, hl: .5 }, 110); yield* hold(m, 24); } m.to({}, 26); yield* hold(m, 24); }
/* 눈보라: 품 안쪽만 고요하다 */
function* owBlizz(m) { m.to({ wo: .55, wf: -.35, hp: .75, by: -.45, sv: .5, puff: 1 }, 30); cast('T', 'd', m.x, m.z, 13.4, 3.5, 0, m.q(74)); cast('F', 'growl', m.x, m.z, 0, m.uid); const n = m.q(74); for (let i = 0; i < n; i++) { if (i % 8 === 0) cast('F', 'draw', m.x, m.z, i / n); yield; } m.to({ wo: 1, wf: 1.0, hl: .9, by: .35, bp: -.3, mo: 1, tp: .5 }, 700, 32); yield* hold(m, 3); cast('S', 'd', m.x, m.z, 13.4, 3.5, 0, m.pw(1.3), 1, 'cold'); cast('F', 'blizz', m.x, m.z, 0); yield* hold(m, 18); openUp(m, 76); }
/* 하늘에서 고드름이 떨어진다 */
function* owIce(m) { m.to({ hl: 1.0, wo: .8, wf: .55, bp: -.2, mo: .8 }, 50); cast('F', 'growl', m.x, m.z, 0, m.uid); yield* hold(m, 24); for (let k = 0; k < (m.rage ? 3 : 2); k++) { const t = m.tg(); m.kick({ wf: -8, by: 2 }); for (let i = 0; i < 6; i++) { const [x, z] = open(t.x + (i ? rnd(-8, 8) : 0), t.z + (i ? rnd(-8, 8) : 0)), y = G.area.h(x, z); cast('L', 'icicle', x, y + 15, z, x, z, 48 + i * 3, 0, 1.75, m.pw(.8), 0, 'cold'); } yield* hold(m, 34); } m.to({}, 26); yield* hold(m, 26); }
/* 눈 속으로 모습을 감추고 돌다가 덮친다. 그림자와 발자국은 남는다 */
function* owSneak(m) {
  m.to({ by: -.35, wo: .3, hp: .3 }, 50); cast('F', 'veil', m.x, m.z, 0, m.uid); for (let i = 0; i < 26; i++) { m.fade = 1 - i / 25 * .95; yield; } m.to({ by: -.2, bp: .2 }, 40); const s = Math.random() < .5 ? 1 : -1; for (let i = 0; i < 84; i++) { const t = m.tg(), a = dirTo(m, t), d = gdist(m, t); m.look(t); const g = d > 5.4 ? a + .5 * s : a + 1.35 * s; m.face(g, 2.2); m.go(g, 8.8); if (i % 12 === 0) cast('F', 'print', m.x, m.z, g); yield; }
  const u = m.tg(), [x, z] = m.reach(u.x, u.z, 7.2); m.fade = .55; cast('F', 'veil', m.x, m.z, 1, m.uid); cast('T', 'c', x, z, 3.7, 0, 0, m.q(14) + m.q(18)); cast('F', 'warn', m.x, m.z, 0); m.to({ by: -.5, wo: .9, wf: .8, bp: -.1, hl: .3 }, 160); for (let i = 0, f = m.q(14); i < f; i++) { m.face({ x, z }, 3); m.fade = lerp(.55, 1, i / f); yield; } m.fade = 1; m.to({ fly: .6, wo: 1, wf: -.3, fl: 1, fr: 1, bp: -.15 }, 300); yield* leap(m, x, z, 18, 3.4); m.to({ by: -.6, bp: .4, wo: .8, hp: .2 }, 800, 32); cast('S', 'c', x, z, 3.7, 0, 0, m.pw(1.15), 1); cast('F', 'land', x, z, 3, m.uid); yield* hold(m, 18); m.to({}, 26); yield* hold(m, 32);
}
const owWalk = function* (m) { yield* walkTo(m, 5, 90); };
BRAIN.owl = (m, t, d) => d < 6 ? [[owPeck, 4.4], [owGust, 2.6], [owBlizz, 1.4], [owDive, 1.6]] : d < 17.6 ? [[owDive, 3], [owFlakes, 2.4], [owIce, 2.4], [owSneak, 2], [owBlizz, 1.2], [owWalk, 1.4]] : [[owDive, 5], [owSneak, 3]];
FRONT.set(owPeck, .7).set(owGust, .6);
MOVESET.owl = { owPeck, owDive, owGust, owFlakes, owBlizz, owIce, owSneak };

