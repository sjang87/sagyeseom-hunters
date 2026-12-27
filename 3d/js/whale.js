/* 온철고래: 등에 네 계절을 짊어지고 구름마당을 헤엄치는 고래. 물속처럼 하늘을 유영하고, 땅을 덮칠 듯 내려앉고, 노래로 계절을 부른다 */
import { G, PI, TAU, clamp, lerp, rnd, angDiff, dirTo, gdist } from './core.js';
import { SPEC, DRIVE, sin, cos, mix, cl, ss } from './poses.js';
import { BRAIN, MOVESET, hold, turnFace, hot, cool, at, openUp, fast, walkTo, cast, open } from './acts.js';

const two = (n, x, y, z, r) => [[n + 'L', x, y, z, r], [n + 'R', -x, y, z, r]];
SPEC.whale = {
  r: 2.5, flat: 1, fly: 1.05, meet: [20, .3, .8, .4], turn: .95, pace: 7.2, top: 7.6, view: 5.6, look: ['head'], seat: ['head', .95, 5.22, 5.75, .2, -.34], rc: [1.36, .22, 3.1, 1], bs: 1, tailR: 10, tailB: 1.05, flinch: { bp: -1.6, hl: 2.6, br: 1.2 },
  hits: {
    horn: [['head', .1, 5.75, 7.9, .95], ['head', 0, 5.5, 6.7, .85]],
    head: [['head', 0, 3.45, 6.3, 2.05], ['head', 0, 3.4, 8.9, 1.75], ['jaw', 0, 2.2, 8.4, 1.15]],
    belly: [['mid', 0, 3.2, 0, 2.35], ['chest', 0, 3.2, 2.9, 2.3], ['tail1', 0, 3.3, -2.9, 2.1], ['tail2', 0, 3.35, -5.6, 1.62]],
    fin: [...two('fa', 2.7, 2.35, 3.3, .78), ...two('fb', 4.7, 1.75, 2.6, .78), ...two('fc', 6.7, 1.35, 1.6, .72)],
    tail: [['tail3', 0, 3.4, -8.3, 1.12], ['tail4', 0, 3.4, -9.8, .8], ...two('ka', 1.4, 3.42, -10.6, .72), ...two('kb', 3.2, 3.45, -11.3, .72)],
  },
  discs: [['mid', 2.1, -2.35], ['chest', 2.15, -2.35], ['head', 2.05, -2.4, [0, 3.4, 6.1]], ['head', 1.7, -2.0, [0, 3.4, 9]], ['tail1', 1.85, -2.1, [0, 3.4, -3]], ['tail2', 1.4, -1.6, [0, 3.4, -5.6]], ['tail3', 1.0, -1.1, [0, 3.4, -8]]],
};
const TL = ['tail1', 'tail2', 'tail3', 'tail4'];
DRIVE.whale = (m, r, p, dt) => {
  const t = m.life, side = m.side ||= m.uid & 1 ? 1 : -1, fl = p.flop, dd = p.dead * (1 - fl), wg = fl * (1 - p.dead), lie = Math.max(fl, dd), nap = p.sit * (1 - lie), low = Math.max(lie, nap, p.daze, p.shock * .9, p.bind * .8), air = 1 - low, sp = cl(Math.abs(m.fw || 0) / 13), lm = Math.max(p.limp, p.weary * .7);
  /* 헤엄: 물결이 머리에서 꼬리로 흘러간다 */
  m.sw = (m.sw || 0) + dt * (mix(1.25, 4.6, sp) * mix(1, .7, lm) + p.buck * 3.6 + wg * 3.4 + p.bind * 3 + cl(p.ws) * 2.6); const A = (mix(.060, .150, sp) * air * (1 - p.puff * .4) + wg * .12 + p.buck * .15 + p.bind * .09 + cl(p.ws) * .05) * (1 - p.dead), S = k => sin(m.sw - k), br = sin(t * mix(.95, .6, nap)) * (1 - p.dead), sh = p.shock * .022 * sin(t * 67) + p.sv * .012 * sin(t * 43);
  /* 몸통: 떠 있을 때는 숨결처럼 오르내리고, 내려앉으면 배가 땅에 닿는다 */
  r.mov('mid', p.bx + p.bind * .18 * sin(t * 9), p.by - low * .94 + air * (.24 * sin(t * .72) + .10 * S(.3)) + p.buck * .55 * Math.abs(sin(t * 4.6)) + .02 * br, p.bz);
  const roll = p.br * 1 + p.daze * (.20 + .05 * sin(t * 1.7)) * side + p.buck * .24 * sin(t * 3.9) + nap * .16 * side + (fl * 1.22 + dd * .98) * side + wg * .07 * sin(t * 2.6) + sh - cl(m.vr * .55, -.38, .38) * air + lm * .10 * side + .035 * sin(t * .53) * air;
  r.rot('mid', p.bp - p.cry * .20 + A * .55 * S(.2) + p.buck * .15 * sin(t * 4.6) + .025 * sin(t * .61) * air, p.bw + sh, roll);
  r.rot('chest', p.cr * .16 + A * .55 * S(-.5) - p.cry * .10 + nap * .02, p.bw * .25 + cl(m.vr * .25, -.16, .16) * air + p.hy * .14, 0); r.scl('chest', 1 + p.puff * .035 + .004 * br);
  /* 머리와 입 */
  const hp = p.hp - p.hl * .55 + p.cr * .20 + A * .6 * S(-1.1) - p.cry * (.22 - .03 * sin(t * 31)) + p.daze * .10 * sin(t * 1.9) + lm * .12 + wg * .12 * sin(t * 3.1) - nap * .02;
  r.rot('head', hp, p.hy * .30 * (1 - lie) + p.daze * .14 * sin(t * 1.6) + p.buck * .16 * sin(t * 4.2) + p.blind * .18 * sin(t * 6) + sh, p.hr * .4 + dd * .10 * side).mov('head', 0, 0, .25 * p.he);
  r.rot('jaw', .30 * Math.max(p.mo, p.cry * 1.1, lm * .25 + p.weary * .15 * sin(t * 3), wg * (.4 + .3 * sin(t * 3.3)), p.dead * .55) + .012 * br);
  /* 꼬리: 위아래로 크게 젓는다. ty 옆으로 휘두르기, tp 들어 올리기 */
  const ty = p.ty + nap * .55 * side - cl(m.vr * .8, -.5, .5) * air + p.buck * .35 * sin(t * 3.4) + dd * .22 * side + wg * .20 * sin(t * 2.8), tp = p.tp - p.cr * .5 + p.cry * .25 - nap * .02 - p.weary * .1;
  TL.forEach((n, i) => r.rot(n, (.17 + .03 * i) * tp - A * (1.0 + .32 * i) * S(.8 + .62 * i) - low * [.03, .03, .02, 0][i] * (1 - lie), ty * [.20, .26, .28, .24][i], 0));
  for (const [n, s] of [['L', 1], ['R', -1]]) { r.rot('ka' + n, -A * 1.9 * S(3.3) + .10 * tp + lie * .1, 0, -s * (.10 * A * S(3.3) + p.dead * .28 + nap * .22 + low * .05)); r.rot('kb' + n, -A * 1.5 * S(3.9), 0, -s * (p.dead * .30 + nap * .15)); }
  /* 가슴지느러미: 날개처럼 천천히 젓고, 누우면 아래쪽은 몸에 붙이고 위쪽은 늘어뜨린다 */
  for (const [n, s] of [['L', 1], ['R', -1]]) {
    const up = s > 0 ? p.fl : p.fr, below = s === side ? 0 : 1, q = m.sw * .5 - .4, beat = (.13 + .12 * sp) * air * sin(q) + p.buck * .3 * sin(t * 5 + s) + p.bind * .35 * sin(t * 8 + s), L = lie;
    /* z: 위로 들기(+), y: 뒤로 젖히기(+), x: 비틀기 */
    const z = beat + p.wf * .8 + up * 1.15 + .10 * p.wo + p.cry * .35 - low * (1 - lie) * .06 - L * (below ? 1.18 : dd ? .62 * dd : .15 - .45 * wg * sin(t * 4.2)) - lm * (s === side ? .28 : .06), y = p.ws * .85 + (sp * .30 + lm * .1) * air + nap * .62 + L * (below ? .75 : .30 * p.dead + wg * .25 * sin(t * 3.7)) - p.wo * .18 - p.fs * Math.abs(up) * .5, x = beat * .5 * cos(q) - p.wf * .15 + up * -.25;
    r.rot('fa' + n, x, y * s, z * s); r.rot('fb' + n, 0, y * .45 * s, ((.16 + .10 * sp) * air * sin(q - .75) + p.wf * .35 + up * .42 - p.dead * (below ? 0 : .30) - low * (1 - lie) * .05 + L * (below ? .10 : 0)) * s); r.rot('fc' + n, 0, y * .30 * s, ((.17 + .10 * sp) * air * sin(q - 1.5) + p.wf * .30 + up * .36 - p.dead * (below ? 0 : .34)) * s);
  }
  if (m.sev) r.scl('tail3', .02); r.solve();
};

/* ── 공격 ── */
const arena = () => { const r = G.area.rooms[1] || G.area.rooms[0]; return { x: r.x, z: r.z, r: r.r }; };
const sing = (m, f = 34) => (m.to({ hl: .75, bp: -.16, mo: .5, wo: 1, wf: .35, tp: .5, puff: 1 }, 22), cast('F', 'song', m.x, m.z, 0, m.uid), hold(m, f, k => { m.P.hr.g = sin(k * 9) * .35; }));
/* 그림자를 드리우며 솟았다가 온몸으로 내려앉는다 */
function* whSlam(m) {
  const n = m.rage ? 3 : 2; yield* turnFace(m, 30, .7); for (let k = 0; k < n; k++) {
    m.to({ bp: -.50, tp: -.6, wo: 1, wf: -.4, hl: .2 }, 26); cast('F', 'takeoff', m.x, m.z, 1, m.uid); for (let i = 0, f = m.q(k ? 46 : 64); i < f; i++) { const t = m.tg(), a = dirTo(m, t), d = gdist(m, t), v = Math.min(d, 11 * m.sp / 60) * ss(0, 16, i); if (i === (f * .4 | 0)) m.to({ bp: -.10, tp: .3, wo: 1, wf: .7 }, 20); m.face(t, 1.3); m.look(t); m.up += (9.5 - m.up) * .065; m.x += sin(a) * v; m.z += cos(a) * v; yield; }
    const [x, z] = open(m.x, m.z, 1.5), x0 = m.x, z0 = m.z, u = m.up; cast('T', 'c', x, z, 7.6, 0, 0, m.q(20) + m.q(10)); cast('F', 'warn', x, z, 0); m.to({ bp: .10, tp: 1.6, hl: .9, wo: 1, wf: 1.1 }, 70); for (let i = 1, f = m.q(20); i <= f; i++) { m.x = lerp(x0, x, i / f); m.z = lerp(z0, z, i / f); m.up = u + .7 * ss(0, 1, i / f); yield; }
    m.to({ bp: .06, tp: .8, hl: .5, wf: 1.3, wo: 1 }, 260); const f = m.q(10), h = m.up; for (let i = 1; i <= f; i++) { m.up = h * (1 - (i / f) ** 1.8); yield; } m.up = 0; m.to({ by: -1.15, tp: -.3, hl: -.25, wf: -.12, bp: .02, cr: -.1 }, 620, 28); cast('S', 'c', x, z, 7.6, 0, 0, m.pw(1.2), 1); cast('F', 'land', x, z, 6, m.uid); cast('W', x, z, 6, 13.4, 17, m.pw(.6)); yield* hold(m, 20);
  } openUp(m, 124);
}
/* 꼬리를 모았다가 뒤쪽을 크게 쓸어 낸다 */
function* whTail(m) { const t = m.tg(), s = angDiff(m.ry + PI, dirTo(m, t)) > 0 ? 1 : -1, L = m.sev ? 9 : 14.5; m.to({ ty: 1.7 * s, tp: 1.1, bw: .24 * s, hy: -.6 * s, br: -.12 * s }, 26); cast('T', 'n', ...at(m, -1.5), m.ry + PI, 2.3, L, m.q(38)); yield* hold(m, 33); cast('F', 'whoosh', ...at(m, -6), m.ry); m.to({ ty: -2.1 * s, tp: -1.0, bw: -.42 * s, by: -.55, br: .16 * s }, 300 * fast(m), 28); yield* hold(m, 5); cast('S', 'n', ...at(m, -1.5), m.ry + PI, 2.3, L, m.pw(.95), 1); cast('F', 'sweep', ...at(m, -7), m.ry, m.uid); yield* hold(m, 16); m.to({}, 14); yield* hold(m, 26); }
/* 지느러미를 하늘 높이 들었다가 내려친다 */
function* whSwipe(m) { yield* turnFace(m, 26, .9, 1.4); const n = m.rage ? 2 : 1; for (let k = 0; k < n; k++) { const s = angDiff(m.ry, dirTo(m, m.tg())) > 0 ? 1 : -1, F = v => ({ [s > 0 ? 'fl' : 'fr']: v }); m.to({ ...F(1.05), br: -.30 * s, bw: -.16 * s, hy: .4 * s, by: .25 }, 30); yield* hold(m, 6); const [x, z] = at(m, 4.2, s * 4.4); cast('T', 'c', x, z, 5.6, 0, 0, m.q(30)); yield* hold(m, 26); cast('F', 'whoosh', x, z, 0); m.to({ ...F(-.62), br: .34 * s, bw: .20 * s, by: -.75, fs: 1 }, 520 * fast(m), 32); yield* hold(m, 4); cast('S', 'c', x, z, 5.6, 0, 0, m.pw(.95), 1); cast('F', 'land', x, z, 4, m.uid); yield* hold(m, 16); m.to({}, 18); yield* hold(m, 14); } yield* hold(m, 12); }
/* 구름을 가르며 곧장 들이받는다 */
function* whRush(m) { const n = m.rage ? 3 : 2; for (let k = 0; k < n; k++) { m.to({ bz: -1.6, bp: -.14, wo: 1, wf: .5, tp: .5, hl: .2 }, 26); for (let i = 0; i < 44; i++) { const t = m.tg(); m.look(t); if (m.face(t, 2.1) < .06) break; yield; } const a = m.ry, f = m.q(k ? 26 : 38); cast('T', 'l', m.x, m.z, a, 34, 3.3, f); yield* hold(m, f); m.to({ by: -1.35, bz: .5, ws: 1, bp: .03, hp: .06 }, 160); hot(m, 'head,belly,fin', 1.05, 1, 60, .2); cast('F', 'rush', m.x, m.z, a, m.uid); for (let i = 0; i < 58; i++) { if (m.go(a, 28 * m.sp * ss(0, 7, i + 1) * (i > 46 ? .55 : 1))) break; yield; } cool(m); m.to({ hl: .2, bp: -.12, wo: 1, wf: .6 }, 50); for (let i = 0; i < 14; i++) { m.go(a, 9 * (1 - i / 14)); yield; } } openUp(m, 86); }
/* 노래하면 등나무의 꽃잎이 소용돌이로 흩날린다 */
function* whPetal(m) { yield* sing(m, 36); m.add({ sv: 1 }, 30); cast('Y', m.x, m.z, rnd(TAU), 7.4, 34, 6, .3 * (Math.random() < .5 ? 1 : -1), m.phase > 0 ? 3 : 2, m.pw(.48), ['petal', 'seed', 'leaf', 'flake'][m.phase || 0], m.y + 2.6); yield* hold(m, 204, k => { m.P.hr.g = sin(k * 22) * .3; }); m.to({ hp: .15 }, 20); yield* hold(m, 54); }
/* 구름 파도를 부른다. 물마루가 낮은 틈으로 지나가야 한다 */
function* whTide(m) { const A = arena(); m.to({ cr: .8, by: .6, wf: -.4 }, 20); cast('F', 'song', m.x, m.z, 0, m.uid); yield* hold(m, 32); let s = rnd(TAU); for (let k = 0; k < 4; k++) { const t = m.tg(), dx = sin(s), dz = cos(s), v = (t.x - A.x) * dz - (t.z - A.z) * dx; m.to({ cr: -.5, wo: 1, wf: k % 2 ? .9 : -.5, hl: .7, by: .8, br: k % 2 ? .2 : -.2 }, 40); cast('V', s, A.x - dx * (A.r + 3), A.z - dz * (A.r + 3), clamp(v + rnd(-8, 8), -A.r * .7, A.r * .7), k > 2 ? 5.4 : 6.6, 14.6 + k * .7, m.pw(.85), A.r * .96, A.r * 2 + 6); cast('F', 'whoosh', m.x, m.z, 0); yield* hold(m, 84); s += PI + (k % 2 ? rnd(-.5, .5) : 0) + (k === 1 ? PI / 2 : 0); } yield* hold(m, 60); openUp(m, 70); }
/* 낙엽 회오리 넷을 풀어놓는다 */
function* whTorn(m) { m.to({ wo: 1, wf: .9, hl: .5, by: .7 }, 24); cast('F', 'song', m.x, m.z, 0, m.uid); yield* hold(m, 34); m.to({ wo: 1, wf: -.5, bp: .10 }, 200); const b = rnd(TAU); for (let i = 0; i < 4; i++) { const a = b + i / 4 * TAU; cast('A', 'torn', m.x + sin(a) * 6, m.z + cos(a) * 6, 1.6, 520, m.pw(.75), sin(a + .5) * 7, cos(a + .5) * 7); } yield* hold(m, 46); m.to({ wo: 1, wf: .6 }, 80); yield* hold(m, 6); cast('P', 'leaf', m.x, m.z, 0, 8.2, 16, TAU * 15 / 16, m.pw(.5), 0, m.y + 2.4); yield* hold(m, 60); }
/* 겨울 노래: 하늘에서 고드름이 쏟아진다 */
function* whIce(m) { const A = arena(); yield* sing(m, 30); for (let k = 0; k < 4; k++) { const t = m.tg(); for (let i = 0; i < 9; i++) { const a = rnd(TAU), d = i < 5 ? rnd(4, 13) : Math.sqrt(rnd()) * A.r * .9, o = i < 5 ? t : A, [x, z] = i ? open(o.x + sin(a) * d, o.z + cos(a) * d, .6) : [t.x, t.z], y = G.area.h(x, z); cast('L', 'icicle', x, y + 17, z, x, z, 52 + i * 2, 0, 2.2, m.pw(.8), 0, 'cold'); } m.kick({ hl: 3, wf: -5 }); yield* hold(m, 32); } m.to({}, 20); yield* hold(m, 36); }
/* 큰 노래: 웅크렸다가 온 하늘을 울린다 */
function* whSong(m) { m.to({ cr: 1.3, wf: -.55, by: -.35, puff: 1, sv: .5 }, 12); cast('F', 'song', m.x, m.z, 0, m.uid); cast('T', 'c', m.x, m.z, 7, 0, 0, m.q(74)); const f = m.q(74); for (let i = 0; i < f; i++) { if (i % 8 === 0) cast('F', 'draw', m.x, m.z, i / f, m.uid); yield; } m.to({ cr: -1.0, wo: 1, wf: 1.0, hl: 1.2, mo: 1, tp: 1.2, by: .5 }, 300, 24); yield* hold(m, 4); cast('S', 'c', m.x, m.z, 7, 0, 0, m.pw(1), 1); const n = 3 + (m.phase > 2 ? 2 : 0); for (let i = 0; i < n; i++) { cast('W', m.x, m.z, 4, 13.9, 38, m.pw(.75)); cast('F', 'big', m.x, m.z, 0, m.uid); m.kick({ hl: 4, puff: 6 }); yield* hold(m, 44, k => { m.P.hr.g = sin(k * 14) * .25; }); } openUp(m, 140); }
const whWalk = function* (m) { yield* walkTo(m, 9, 80); };
BRAIN.whale = (m, t, d, back) => { const p = m.phase, sp = [[whPetal, 2.4 - p * .4], [whTide, p === 1 ? 3 : p > 1 ? 1.2 : 0], [whTorn, p === 2 ? 3 : p > 2 ? 1.3 : 0], [whIce, p === 3 ? 3 : 0], [whSong, p > 0 ? 1.2 + p * .3 : .5]]; return (back && d < 15 ? [[whTail, 6], [whSlam, 1]] : d < 10.5 ? [[whSwipe, 4.4], [whTail, back ? 2 : .4], [whSlam, 1.8]] : [[whRush, 2.8], [whSlam, 2.4], [whWalk, 2]]).concat(sp); };
MOVESET.whale = { whSlam, whTail, whSwipe, whRush, whPetal, whTide, whTorn, whIce, whSong };

