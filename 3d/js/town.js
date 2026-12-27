/* 마을: 사람들이 하는 일, 대화할 때의 카메라, 불과 연기, 드나들기 */
import * as THREE from '../lib/three.module.js';
import { G, S, FX, UI, SND, NET, V, PI, TAU, clamp, lerp, rnd, pick, angDiff, dirTo, gdist, ease, smooth, calmMotion } from './core.js';
import { EMOTE, TOWN } from './data.js'; import { tone } from './rules.js'; import { W, enter, place, dressMe, fit, ready, render, step } from './game.js'; import { Folk } from './folk.js'; import { dress } from './wear.js'; import { sample, copy, mix, pose } from './anim.js';
import { rod, split } from './body.js'; import { loadProps, prop } from './props.js'; import { put, fire } from './fx.js'; import { cryMat } from './beast.js'; import { std } from './mat.js'; import { drop } from './load.js'; import { dropBin } from './model.js'; import { save, newSave, loadLocal, cleanName } from './rules.js'; import { In } from './input.js'; import { X, toast, oneTip, story } from './ui.js';
const Q = () => new THREE.Quaternion(), va = V(), vb = V(), vc = V(), qa = Q(), up = V(0, 1, 0);
/* at: [기준이 되는 건물, 옆, 앞, 도는 각, 바닥 높이]. 건물이 없으면 마을 좌표 그대로 */
const CAST = {
  elder: { n: '촌장 마루', at: [null, 0, -7.5, 0, 0], hc: [.55, .54, .52], tools: ['staff'], cam: [1.85, .30, -.30] },
  smith: { n: '대장장이 화로', at: ['smith', .52, .32, 0, .17], hc: [.02, .016, .014], tone: [.62, .52, .46], tools: ['ham', 'tong', 'bar'], r: 4, cam: [2.75, .34, 0] },
  cook: { n: '요리사 보글', at: ['cook', 1.1, -.34, 0, .44], hc: [.42, .24, .07], tools: ['ladle'], r: 3.8, cam: [2.55, -.38, .02], brow: -.8 },
  shop: { n: '잡화상 방울', at: ['shop', 1.62, 1.92, 0, .17], hc: [.11, .05, .20], tools: ['book'], cam: [2.05, -.22, 0] },
  gem: { n: '보석공 반디', at: ['gem', 1.79, 3.45, .16, 0], hc: [.07, .24, .27], tools: ['loupe'], r: 3.6, cam: [2.0, -.46, .10] },
};
const spotOf = ([b, a, c, r, y]) => { if (!b) return { x: a, z: c, ry: r, y: G.land.h(a, c) + y }; const [, x, z, q] = G.land.f.place.find(p => p[0] === b), s = Math.sin(q), k = Math.cos(q); return { x: x + a * k + c * s, z: z - a * s + c * k, ry: q + r, y: G.land.h(x, z) + y }; };
let who = [], talk = null, P1 = null, fires = [], smoke = [], lamp = null, key = null, dm = null, dT = V(), dV = V(), lastT = 0;
/* ── 사람 부르기와 보내기 ── */
async function people() {
  const max = (W.g.level > 1 ? undefined : 1024); await loadProps('vil');
  who = await Promise.all(Object.entries(CAST).map(async ([id, c], i) => {
    const f = await Folk.load(id, { hairColor: c.hc, tone: c.tone, max }); f.max = max; await dress(f, { all: id }); const p = spotOf(c.at), n = { id, n: c.n, ...p, ry0: p.ry, r: c.r || 3, hy: f.rest.head.y + .42, f, w: 1, t: i * 1.37, jt: i * .9, acc: 0, saw: 0, tool: {}, lk: V() };
    for (const t of c.tools) n.tool[t] = prop(t, t === 'bar' ? { glow: 3.2 } : {}); f.root.position.set(p.x, p.y, p.z); f.root.rotation.y = p.ry; W.g.scene.add(f.root); SET[id](n, f); return n;
  })); G.npcs = who;
}
function leave() {
  for (const n of who) { n.f.root.removeFromParent(); n.f.root.traverse(o => { if (o.isMesh) { o.skeleton?.dispose(); o.geometry.dispose(); for (const m of [o.material].flat()) m.dispose(); } }); } if (who.length) { drop(/^(hum|arm)\/(elder|smith|cook|shop|gem)_/); dropBin(/^(hum|arm)\/(elder|smith|cook|shop|gem)[._]/); }
  who = []; talk = null; fires = []; smoke = []; dm = null; lamp?.removeFromParent(); key?.removeFromParent(); lamp = key = null;
}
/* 손에 쥐이거나 곁에 두는 도구 */
const hang = (g, o, x = 0, y = 0, z = 0, ax = 0, ay = 0, az = 0) => { o.position.set(x, y, z); o.rotation.set(ax, ay, az); g.add(o); return o; };
const SET = {
  elder(n, f) { n.sp = V(-.36, 1.02, .20); n.sy = V(.05, 1, -.07).normalize(); const s = n.tool.staff; s.position.copy(n.sp); s.quaternion.setFromUnitVectors(up, n.sy).multiply(qa.setFromAxisAngle(up, -1.1)); f.root.add(s); },
  smith(n, f) { hang(f.hold.R, n.tool.ham, 0, 0, 0, 0, PI, 0); n.tg = new THREE.Group(); f.root.add(n.tg); n.tg.add(n.tool.tong); hang(n.tg, n.tool.bar, 0, .37, 0); },
  cook(n, f) { n.lg = new THREE.Group(); f.root.add(n.lg); n.lg.add(n.tool.ladle); },
  shop(n, f) { hang(f.hold.L, n.tool.book, 0, .02, .035, -.35, PI, 0); hang(f.hold.R, feather(), 0, .01, 0, .25, 0, 0); },
  gem(n, f) { hang(f.hold.R, n.tool.loupe); const g = n.stone = new THREE.Mesh(new THREE.OctahedronGeometry(.018, 0), cryMat({ key: 'pd', c: [.95, .18, .42], glow: 1.6, s: 60 })); g.scale.set(1, 1.35, 1); f.root.add(g); },
};
/* 글씨 쓰는 깃털 */
function feather() {
  const s = new THREE.Shape(), L = [], R = []; for (let i = 0; i <= 26; i++) { const t = i / 26, y = .025 + t * .20, n = i % 7 === 5 ? .72 : 1; L.push([-.026 * Math.sin(Math.min(1, t * 1.5 + .06) * PI * .5) * Math.sqrt(1 - t ** 3) * n, y]); R.push([.017 * Math.sin(Math.min(1, t * 1.7 + .05) * PI * .5) * Math.sqrt(1 - t ** 4) * (i % 9 === 4 ? .7 : 1), y]); }
  s.moveTo(-.0014, -.075); s.lineTo(-.0018, .02); for (const p of L) s.lineTo(...p); for (const p of R.reverse()) s.lineTo(...p); s.lineTo(.0018, .02); s.lineTo(.0014, -.075); const g = new THREE.ShapeGeometry(s, 1), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i), x = P.getX(i); P.setZ(i, 1.5 * Math.max(0, y) ** 2 + 9 * x * x); } g.computeVertexNormals();
  return new THREE.Mesh(g, std({ color: 0xf3ece0, roughness: .72, side: THREE.DoubleSide }, { key: 'quill' }));
}
/* ── 하는 일 ── 0~1 로 나뉜 힘 n.w 만큼만 일하는 자세가 된다. 말을 걸면 0 으로 내려간다 */
const clip = (k, t, l = 1) => p => sample(k, t, l, p), T0 = V(), T1 = V(), T2 = V(), T3 = V(), Y2 = V(0, 1, 0), P0 = pose(), P2 = pose(), half = (t, k, u) => p => split(sample('idle', t, 1, P0), sample(k, u, 1, P2), 1, p);
const JOB = {
  elder(n, o) { o.after = (r, f) => rod(r, f, 'R', T0.copy(n.sp), T1.copy(n.sy), 1); n.f.setHand('R', 'grip'); return ['idle', clip('idle', n.t)]; },
  smith(n, o) {
    const q = n.jt % 6.6, hit = q < 4.4, p = hit ? q % 1.1 / 1.1 : 0, u = !hit ? .30 : p < .09 ? .20 * p / .09 : p < .62 ? lerp(.20, 1, smooth(.09, .62, p)) : p < .74 ? 1 : 1 - ((p - .74) / .26) ** 2.2, w = n.w, k = Math.floor(q / 1.1);
    if (hit && w > .9 && n.k0 !== k) { if (n.k0 !== undefined && k > 0 || q < .2) strike(n); n.k0 = k; } if (!hit && n.k0 !== 9) { if (n.k0 === 3) strike(n); n.k0 = 9; }
    const e = u * u * (3 - 2 * u), sw = Math.sin(e * PI), hd = T0.set(lerp(-.04, -.31, e) - .05 * sw, lerp(.965, 1.38, e) + .03 * sw, lerp(.455, .30, e) + .12 * sw), Y = T1.set(lerp(.25, -.05, e), lerp(-.08, .95, e), lerp(.96, -.32, e)).normalize(); if (!hit) { hd.set(-.24, 1.0, .43); Y.set(.28, .34, .90).normalize(); } n.hp = (n.hp || hd.clone()).lerp(hd, hit ? ease(60, n.dt) : ease(8, n.dt)); n.hY = (n.hY || Y.clone()).lerp(Y, hit ? ease(60, n.dt) : ease(8, n.dt)).normalize();
    const g = T2.copy(n.hp), tp = T3.set(.20, 1.05 - .02 * (hit ? 0 : 1), .42), rl = hit ? 0 : Math.sin(clamp((q - 4.7) / 1.2) * PI) * 1.4; n.tg.position.copy(tp); vc.set(-.02, .885, .74).sub(tp).normalize(); n.tg.quaternion.setFromUnitVectors(up, vc).multiply(qa.setFromAxisAngle(up, .35 + rl));
    const gp = g.clone(), gy = n.hY.clone(), ty = vc.clone(), tq = tp.clone().addScaledVector(ty, -.12); o.lean = [(.20 + .10 * (1 - e)) * w, (.12 - .22 * e) * w, 0]; o.after = (r, f) => { if (w > .01) { rod(r, f, 'R', gp, gy, w); rod(r, f, 'L', tq, ty, w); } }; n.f.setHand('R', 'grip'); n.f.setHand('L', w > .4 ? 'grip' : 'relax'); if (w > .4) o.look = n.f.root.localToWorld(vb.set(0, .95, .74)).clone(); return ['idle', clip('idle', n.t)];
  },
  cook(n, o) {
    const a = n.jt * 1.9, w = n.w, tip = T0.set(.17 * Math.cos(a), .70, .78 + .13 * Math.sin(a)), Y = T1.set(.10 * Math.cos(a), -.82, .52 + .10 * Math.sin(a)).normalize(), g = tip.clone().addScaledVector(Y, -.60); if (w < .99) { g.lerp(T2.set(-.26, 1.02, .46), 1 - w); Y.lerp(T3.set(.10, -.80, .60), 1 - w).normalize(); }
    n.lg.position.copy(g).addScaledVector(Y, .18); n.lg.quaternion.setFromUnitVectors(up, Y).multiply(qa.setFromAxisAngle(up, PI)); const y = Y.clone(); o.lean = [.20 * w, -.06 * Math.cos(a) * w, 0]; o.after = (r, f) => rod(r, f, 'R', g, y, 1); const R = n.f.rest; T2.set(R.thighL.x + .115, R.hips.y + .10, .03); const hp = T2.clone(), hq = Y2.clone(); const am = o.after; o.after = (r, f) => { am(r, f); r.solve(); const h = r.at('hips', V()); hp.x += h.x; hp.z += h.z; r.leg('uarmL', 'farmL', 'handL', hp, vc.set(.85, .05, -.55).normalize()); r.solve(); }; n.f.setHand('L', 'fist'); n.f.setHand('R', 'grip'); if (w > .5 && n.near > 6) o.look = n.f.root.localToWorld(vb.set(0, .8, .9)).clone(); return ['idle', clip('idle', n.t)];
  },
  shop(n) { const w = n.w; n.f.setHand('L', 'hold'); n.f.setHand('R', 'pull'); if (n.hi > 0) { n.hi -= n.dt; return ['hi', clip('hi', 2.6 - n.hi)]; } return w > .5 ? ['write', half(n.t, 'write', n.jt)] : ['idle', clip('idle', n.t)]; },
  gem(n, o) {
    const w = n.w, tw = .5 + .5 * Math.sin(n.jt * .8); o.dy = .06; o.stick = 0; o.gy = null; n.f.tuck.value = .045; o.lean = [.16 * w, 0, 0]; o.after = (r, f) => { r.solve(); const h = r.qm[r.ix.head], e = r.at('eyeR', V()), g = V(-.012, -.092 + .004, .062).applyQuaternion(h).add(e), y = V(0, 1, .06).applyQuaternion(h).normalize(); if (w > .01) rod(r, f, 'R', g, y, w); const s = V(.028, -.030 + .012 * tw, .20).applyQuaternion(h).add(e); s.lerp(V(.16, .90, .34), 1 - w); const gy = V(-.55, .62, .35).normalize(); rod(r, f, 'L', s.clone().addScaledVector(gy, -.045), gy, 1); n.stone.position.copy(s); };
    n.stone.rotation.y = n.jt * 1.3; n.f.setHand('R', 'hold'); n.f.setHand('L', 'pull'); if (w > .5) o.look = null; return ['sit', clip('sit', n.t)];
  },
};
function strike(n) { const p = n.f.root.localToWorld(va.set(.0, .93, .74)); if (gdist(p, G.me) < 45) { SND.play('anvil', { x: p.x, y: p.y, z: p.z }); for (let i = 0; i < 16; i++) { const a = rnd(TAU), v = rnd(.8, 3.2); put(1, p.x, p.y, p.z, Math.cos(a) * v, rnd(.4, 2.6), Math.sin(a) * v, rnd(.25, .6), [1, .62, .20], 6, .0065, .003, 9, 1, 0, .03); } put(2, p.x, p.y + .03, p.z, 0, 0, 0, .16, [1, .6, .25], 5, .22, .1); } }
/* ── 매 장면 ── */
const inView = (n, c) => { va.set(n.x, n.y + 1, n.z).project(c); return va.z < 1 && Math.abs(va.x) < 1.35 && Math.abs(va.y) < 1.6 || gdist(n, c.position) < 4; };
UI.town = dt => {
  if (G.mode !== 'village' || !who.length) return; const h = G.me, c = W.g.cam, dt0 = dt; for (const n of who) {
    n.acc += dt; const d = n.near = gdist(n, h), cd = gdist(n, c.position), f = n.f, on = cd < 62 && inView(n, c); f.root.visible = on; if (!on) { n.t += n.acc; n.jt += n.acc; n.acc = 0; continue; } if (cd > 26 && n.acc < .03) continue; dt = n.dt = Math.min(.05, n.acc); n.acc = 0; n.t += dt; const mine = talk?.n === n; n.w += ((mine ? 0 : 1) - n.w) * ease(mine ? 6 : 3.5, dt); if (n.w > .5) n.jt += dt;
    const o = { gy: (x, z) => G.land.h(x, z), stick: 0, look: null }; if (n.id !== 'elder') o.gy = null; if (d < 7 && Math.abs(angDiff(n.ry0, dirTo(n, h))) < 1.9 || mine) o.look = n.lk.lerp(vb.set(h.x, h.y + 1.52, h.z), ease(5, dt)); else n.lk.set(h.x, h.y + 1.5, h.z); if (mine) o.look = n.lk.lerp(c.position, ease(6, dt));
    if (n.id === 'shop' && d < 9 && !n.saw && !mine) { n.saw = 1; n.hi = 2.6; n.ch = .35; } else if (d > 20) n.saw = n.met = 0; let [key, fn] = JOB[n.id](n, o); const F = f.face; F.smile = mine ? .8 : d < 7 ? .6 : .35; F.open = 0; F.fierce = CAST[n.id].brow ?? -.25;
    const lip = SND.lips(n.id); if (lip >= 0 && lip !== null) F.open = .04 + .62 * lip; else if (mine && X.talk && X.talk.c < X.talk.lines[X.talk.i].length) F.open = .12 + .38 * Math.abs(Math.sin(n.t * 11) * Math.sin(n.t * 6.3 + 1)); call(n, d, mine, dt);
    if (mine) { if (talk.g && n.id !== 'gem') { talk.gt += dt; key = 'g' + talk.k; const k = talk.g, t = talk.gt; fn = p => { sample(k, t, 1, p); }; if (n.id === 'elder' || n.id === 'cook') { /* 한 손은 지팡이나 국자를 쥐고 있다 */ } } n.tt = angDiff(n.ry0, dirTo(n, h)); }
    const want = mine && n.id === 'elder' ? clamp(n.tt || 0, -.9, .9) : 0; n.tr = (n.tr || 0) + (want - (n.tr || 0)) * ease(4, dt); if (n.id !== 'elder') f.root.rotation.y = n.ry0 + n.tr; f.play(key, .35, fn); if (n.tr && n.id === 'elder') o.aim = [0, n.tr * .6]; f.step(dt, o);
  } dt = dt0; if (G.t < lastT) lastT = G.t - 1; for (let t = Math.max(lastT + 1, G.t - 6); t <= G.t; t++) burn(t); lastT = G.t; straw(dt); fill(dt);
};
/* 지나가는 사냥꾼에게 건네는 말. 한 번에 한 사람만, 가끔 */
let callT = 0; function call(n, d, mine, dt) { callT -= dt; if (mine || G.menu || G.talk) { n.ch = Math.max(n.ch ?? 0, 6); return; } n.ch = (n.ch ?? rnd(.4, 1.5)) - dt; if (d > (n.id === 'shop' ? 9.5 : 5.5) || n.ch > 0 || callT > 0) return; if (SND.say(n.id, '', { at: n, R: 5, vol: .85, k: n.met ? pick(['sts', 'exs', 'stm', 'ask']) : 'hi' })) { n.met = 1; callT = 5; n.ch = rnd(13, 28); } else n.ch = 1; }
/* 이야기하는 동안의 손짓 */
const GEST = { hi: ['hi', 'talk'], yes: ['yes', 'nod', 'talk'], talk: ['talk', 'talk', 'fold'] };
UI.gesture = (id, t) => { if (!talk || talk.n.id !== id) return; const k = /안녕|어서 와|반가/.test(t) ? 'hi' : /고마|좋|해냈|잡았/.test(t) ? 'yes' : 'talk'; talk.g = pick(GEST[k]); talk.k = talk.n.id + (talk.gn = (talk.gn || 0) + 1); talk.gt = rnd(.4); };
/* ── 말을 걸면 얼굴을 비춘다 ── on 1: 대화, 2: 가게 창(오른쪽 창에 가리지 않게 왼쪽으로) */
UI.face = (id, on) => {
  const g = W.g.grade, h = G.me; if (!on) { if (!talk) return; const q = talk; if (q.menu && X.talk) return; talk = null; if (G.cam.cine === shot) { G.cam.cine = null; G.cam.yaw = dirTo(h, q.n); G.cam.pitch = .12; G.cam.p.set(h.x, h.y + 1.42, h.z); G.cam.lift = h.y; G.cam.pull = .55; } g.dof = 0; h.gz = null; return; }
  const n = who.find(q => q.id === id); if (!n) return; if (talk?.n === n) { talk.menu = on === 2; talk.on = on === 2 ? 0 : 1; return; } h.vx = h.vz = 0; if (h.drawn && !h.act) { h.drawn = false; } h.ry = dirTo(h, n); h.gz = V(n.x, n.y + n.f.rest.head.y + .08, n.z); const c = W.g.cam, a = clamp(angDiff(n.ry0, dirTo(n, h)), -.5, .5); talk = { n, menu: on === 2, on: on === 2 ? 0 : 1, t: 0, a: n.ry0 + a * .5 + CAST[id].cam[1], R: CAST[id].cam[0], y: CAST[id].cam[2], p: c.position.clone(), q: c.quaternion.clone(), f: c.fov, nx: null };
  /* 사냥꾼이 카메라 앞을 가리지 않게 한 걸음 물러선다 */
  { const b = dirTo(n, h), d = gdist(n, h), R = talk.R + .75; if (d < R) { const x = n.x + Math.sin(b) * R, z = n.z + Math.cos(b) * R; if (G.area.free(x, z, .35)) { h.x = h.px = x; h.z = h.pz = z; h.y = h.py = G.land.h(x, z); h.lag && (h.lag.fresh = 2); } } } G.cam.cine = shot;
};
const L0 = V(), L1 = V(), L2 = V(), MX = new THREE.Matrix4();
function shot(v, dt) {
  if (!talk) { v.cine = null; return; } const q = talk, n = q.n, c = v.cam, k0 = q.t = Math.min(1, q.t + dt / (calmMotion.matches ? .01 : .62)), k = k0 * k0 * (3 - 2 * k0), fov = 33, w = $w(), as = innerWidth / innerHeight, nx = q.menu ? clamp((innerWidth - w) / innerWidth - 1, -.75, 0) : 0; q.nx = q.nx === null ? nx : lerp(q.nx, nx, ease(6, dt));
  const hy = n.f.rest.head.y + (n.id === 'gem' ? -.28 : 0), a = q.a + Math.sin(W.t * .22) * .015, tn = Math.tan(fov * PI / 360), off = -q.nx * q.R * tn * as; L0.set(n.x + Math.sin(a) * q.R, n.y + hy + .13 + q.y, n.z + Math.cos(a) * q.R); L1.set(n.x, n.y + hy + (q.menu ? -.02 : -.10), n.z); L2.set(Math.cos(a), 0, -Math.sin(a)); L0.addScaledVector(L2, off); L1.addScaledVector(L2, off);
  const gy = G.land.h(L0.x, L0.z) + .3; if (L0.y < gy) L0.y = gy; MX.lookAt(L0, L1, up); qa.setFromRotationMatrix(MX); c.position.lerpVectors(q.p, L0, k); c.quaternion.slerpQuaternions(q.q, qa, k); v.fov = lerp(q.f, fov, k); W.g.grade.dof = .85 * k; W.g.grade.focus = q.R;
}
const $w = () => { const e = document.querySelector('#panel:not([hidden]) .win'); return e ? e.offsetWidth : 0; };
/* ── 불과 연기 ── 가장 가까운 불에만 등불 하나를 놓는다 */
function hearths() {
  const P = n => G.land.f.place.find(p => p[0] === n), at = (n, a, y, c) => { const [, x, z, q] = P(n), s = Math.sin(q), k = Math.cos(q); return V(x + a * k + c * s, G.land.h(x, z) + y, z - a * s + c * k); };
  fires = [{ p: at('hearth', 0, .16, 0), s: 1.55, L: 9 }, { p: at('smith', 2.55, 1.12, -1.95), s: .62, L: 15 }, { p: at('cook', 1.1, .20, .75), s: .8, L: 9, w: .4 }]; smoke = [[at('smith', 2.55, 6.7, -2.29), .9, [.30, .29, .29]], [at('cook', 3.62, 6.35, -3.5), .8, [.66, .65, .64]], [at('home', -3.56, 5.95, -.2), .6, [.70, .69, .68]]]; fires.soup = at('cook', 1.1, 1.22, .75); G.fires = fires.map(f => ({ x: f.p.x, y: f.p.y, z: f.p.z, s: Math.min(1.2, f.s) }));
  lamp = new THREE.PointLight(0xff9a4a, 0, 15, 1.7); key = new THREE.PointLight(0xffe6cc, 0, 6.5, 1.5); for (const l of [lamp, key]) { l.layers.enableAll(); W.g.scene.add(l); } key.w = 0; lamp.w = 1; lamp.b = null;
}
function burn(t) {
  const c = W.g.cam.position; let b = null, bd = 1e9; for (const f of fires) { const d = Math.hypot(f.p.x - c.x, f.p.z - c.z); if (d < bd) { bd = d; b = f; } if (d > 60) continue; const { x, y, z } = f.p, s = f.s; fire(x, y, z, s, t + (f.w ? 5 : 0), s > 1 ? 1 : 0); }
  if (b && lamp) { lamp.b ||= b; if (lamp.b === b) lamp.w = Math.min(1, lamp.w + .035); else if ((lamp.w -= .05) <= 0) { lamp.w = 0; lamp.b = b; } b = lamp.b; lamp.position.copy(b.p).y += .85 * b.s; lamp.intensity = lamp.w * b.L * (1 + .17 * Math.sin(t * .31) + .12 * Math.sin(t * .77)); }
  for (const [p, s, col] of smoke) if (t % 13 === (p.x | 0) % 13 && Math.hypot(p.x - c.x, p.z - c.z) < 110) put(0, p.x + rnd(-.1, .1), p.y, p.z + rnd(-.1, .1), .25, rnd(.8, 1.1), .1, rnd(5, 7), col, 0, .28 * s, 1.9 * s, -.06, .22, rnd(-.3, .3)); if (fires.soup && t % 9 === 0) { const p = fires.soup; put(0, p.x + rnd(-.35, .35), p.y, p.z + rnd(-.35, .35), .05, rnd(.5, .8), 0, 2.1, [.95, .94, .92], -.42, .14, .62, -.1, .5, rnd(-.4, .4)); }
}
/* 그늘에 선 사람의 얼굴이 어둡게 묻히지 않게, 카메라 쪽 위에서 부드럽게 비춘다 */
function fill(dt) {
  if (!key) return; const c = W.g.cam.position; let b = talk?.n, bd = 15; if (!b) for (const n of who) { const d = gdist(n, c); if (d < bd) { bd = d; b = n; } } if (key.n !== b) { key.w -= dt * 4; if (key.w <= 0) { key.w = 0; key.n = b; } } else key.w = Math.min(1, key.w + dt * 2.2); const n = key.n; if (!n) { key.intensity = 0; return; }
  const a = Math.atan2(c.x - n.x, c.z - n.z) + .55; key.position.set(n.x + Math.sin(a) * 1.45, n.y + 2.15, n.z + Math.cos(a) * 1.45); key.intensity = key.w * (CAST[n.id].lit ?? 6);
}
/* 허수아비: 맞은 쪽으로 기울었다가 흔들리며 선다 */
function straw(dt) { const D = G.dummy; if (!D || !dm) return; if (G.dummyHit > 0 && G.dummyHit !== dm.h && G.dummyHit >= (dm.h || 0)) { const a = G.dummyDir ?? G.me.ry, k = G.dummyHit > 12 ? 3.4 : 1.6; dV.x += Math.cos(a) * k; dV.z -= Math.sin(a) * k; for (let i = 0; i < 10; i++) put(4, D.x + rnd(-.3, .3), D.y + rnd(.9, 1.7), D.z + rnd(-.3, .3), rnd(-1.4, 1.4), rnd(.5, 2.4), rnd(-1.4, 1.4), rnd(.9, 1.7), [.72, .56, .24], 0, .035, .030, 3, 1.4, rnd(-6, 6)); } dm.h = G.dummyHit; const n = Math.ceil(dt / .012); for (let i = 0; i < n; i++) { const s = dt / n; dV.addScaledVector(dT, -120 * s).multiplyScalar(Math.exp(-5 * s)); dT.addScaledVector(dV, s); } dT.clampLength(0, .42); dm.o.quaternion.setFromEuler(EU.set(dT.x, 0, dT.z)).multiply(dm.q); }
const EU = new THREE.Euler();
/* ── 드나들기 ── */
const DEF = { f: 'village', ...TOWN }, ARR = { x: .6, z: 25.5, ry: PI };
UI.village = async (o = {}) => {
  const back = G.mode === 'field' || G.mode === 'result' || G.mode === 'pose', fresh = !seen; G.mode = 'load'; G.q = null; SND.music(''); In.free(); UI.hush(); UI.load(true, DEF); const t0 = performance.now();
  try { await enter('village'); await people(); dressing(); place(o.at || ARR); await warm(); } catch (e) { console.error(e); UI.load(false); UI.fatal(e); return; }
  const left = 900 - (performance.now() - t0); if (left > 0) await new Promise(f => setTimeout(f, left)); G.mode = 'village'; W.ready = true; seen = 1; if (!o.make) save(); UI.mode(); SND.music('village'); if (fresh && !o.make && !o.then) fly(() => first(o)); UI.load(false); if (!fresh || o.make || o.then) first(o); void back;
};
let seen = 0;
function first(o) { if (o.then) { o.then(); return; } if (o.make) return; UI.banner(TOWN.n, TOWN.sub, 150); In.grab(); const v = S.v; if (!v.told[v.ch] && v.ch > 0) setTimeout(() => { if (G.mode === 'village' && !G.menu && !G.talk) story(v.ch); }, 900); }
function dressing() {
  const sp = (id, n, x, z, r, hy) => ({ id, n, x, z, y: G.land.h(x, z), r, hy }); G.spots = [sp('board', '의뢰판', 11.35, -10.75, 2.6, 2.7), sp('gate', '출발하는 문', 0, 31.4, 3.4, 3), sp('home', '내 보관함', -13.89, -25.96, 2.5, 1.5), sp('fire', '모닥불', 0, 2.3, 4.1, 1.9), sp('dummy', '허수아비', -7.3, 15.3, 0, 2.6)]; { const c = G.spots[2]; G.area.addSolid(c.x, c.z, .62); } const d = G.spots[4]; G.dummy = { x: d.x, y: d.y, z: d.z };
  const m = W.world.hs?.getObjectByName('dummy'); dm = m ? { o: m, q: m.quaternion.clone(), h: 0 } : null; dT.set(0, 0, 0); dV.set(0, 0, 0); hearths();
}
async function warm() { fit(); G.mode = 'village'; W.ts = 1; step(1); for (const n of who) n.near = 3; G.mode = 'load'; await ready(); G.mode = 'village'; for (let i = 0; i < 2; i++) { render(1 / 60, 1); await new Promise(f => setTimeout(f)); } G.mode = 'load'; }
/* 처음 온 날: 문 밖 하늘에서 광장으로 내려온다 */
function fly(done) {
  const h = G.me; if (calmMotion.matches) { done(); return; } let t = 0; const N = 330, e = V(h.x - Math.sin(h.ry) * 4.6, h.y + 2.35, h.z - Math.cos(h.ry) * 4.6), g = e.z > 20, m = g ? V(e.x + 9, h.y + 6, e.z + 1) : V(e.x + 4.5, h.y + 8, e.z + 11), C = new THREE.CatmullRomCurve3([V(24, h.y + 25, 66), V(g ? 19 : 13, h.y + 15.5, g ? 47 : 38), m, e]), D = new THREE.CatmullRomCurve3([V(0, h.y + 5, -12), V(0, h.y + 4.6, -8), V(0, h.y + 3.4, -2), V(h.x + Math.sin(h.ry) * 6, h.y + 1.35, h.z + Math.cos(h.ry) * 6)]), p = V(), q = V(); G.talk = 'cine'; UI.cine(true);
  G.cam.cine = (v, dt) => { t += dt * 60; if (t >= N || v.skip) { v.skip = 0; v.cine = null; G.talk = false; v.snap(h.ry); UI.cine(false); done(); return; } const k = t / N, e = k * k * (3 - 2 * k); C.getPoint(e, p); D.getPoint(e, q); const gy = G.land.h(p.x, p.z) + .8; if (p.y < gy) p.y = gy; v.cam.position.copy(p); v.cam.up.set(0, 1, 0); v.cam.lookAt(q); v.fov = lerp(46, 58, e); };
}
/* ── 새로 시작하기 ── 마을 광장에서 모습을 고른다 */
UI.newHunter = () => { S.v = newSave(); G.me = dropMe(); UI.village({ make: 1, at: { x: 1.2, z: 9.4, ry: -.25 } }).then(() => { if (G.mode === 'village') UI.open('make'); }); };
UI.cancelMake = () => { UI.close(); S.v = loadLocal(); G.me = dropMe(); UI.fade(() => UI.front()); };
UI.begin = nm => { const v = S.v; v.name = cleanName(nm || ''); UI.close(); G.me.name = v.name; dressMe(); save(); UI.fade(() => { place({ x: .5, z: -3.3, ry: PI }); fly(() => { UI.banner(TOWN.n, TOWN.sub, 130); In.grab(); G.talk = 'cine'; setTimeout(() => { G.talk = false; if (G.mode === 'village') story(0); }, 2300); }); }); };
function dropMe() { const h = G.me; if (h) { h.shown?.root.removeFromParent(); h.body?.root.removeFromParent(); } return null; }
/* 인사 */
const EMO = { heart: ['cheer1', 2.0, '#ff9fc2'], hi: ['hi', 2.5, '#ffffff'], help: ['help', 2.6, '#ffb27a'], nice: ['clap', 2.4, '#ffe45e'], sorry: ['sorry', 3.0, '#cfe0ff'], go: ['fist', 2.2, '#a9f0b0'] };
export function doEmote(h, i) { const e = EMOTE[i], c = e && EMO[e[0]]; if (!c) return; h.say = { t: 170, n: e[1], k: e[0], c: c[2] }; if (h === G.me) { if (h.act && h.act !== 'emote' && h.act !== 'sit') return; h.start('emote', c[1] * 60, { emo: c[0], eT0: 0 }); } FX.shine(h, c[2]); SND.play('hi', { x: h.x, y: h.y, z: h.z, vol: SND.say(h.body?.id, '', { id: h, at: h, R: 9, k: e[0], rate: tone(h) }) ? .4 : 1 }); }
UI.emote = i => { const h = G.me; if (!h || G.menu || G.talk || G.mode !== 'field' && G.mode !== 'village' || !EMOTE[i]) return; if ((h.emT || 0) > G.t) return; h.emT = G.t + 40; doEmote(h, i); NET.ev?.(['em', i]); };
/* 모닥불 쬐기: 가장 가까운 통나무에 앉는다 */
UI.rest = () => { const h = G.me, f = G.spots.find(s => s.id === 'fire'); let b = null, bd = 9; for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4, x = f.x + Math.cos(a) * 2.75, z = f.z + Math.sin(a) * 2.75, d = Math.hypot(x - h.x, z - h.z); if (d < bd) { bd = d; b = { x, z }; } } if (!b) return; h.end(); h.drawn = false; const ry = dirTo(b, f); h.start('sit', 0, { ry, seat: { x: b.x + Math.sin(ry) * .25, z: b.z + Math.cos(ry) * .25, out: { x: b.x + Math.sin(ry) * .85, z: b.z + Math.cos(ry) * .85 } } }); SND.play('bell'); toast('모닥불이 따뜻해요. ' + oneTip()); };
UI.leaveTown = leave; void copy; void mix; void P1;
