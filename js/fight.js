'use strict';
/* 사냥꾼의 움직임과 전투 */
const G = {
  mode: 'boot', field: null, me: null, stat: null, pals: new Map(), mons: [], small: [], shots: [], tele: [], areas: [], waves: [], lobs: [], emits: [], tides: [], fx: [], nums: [], objs: [], shines: [], tails: [], slashes: [],
  bean: null, cam: { x: 0, y: 0 }, view: { w: 480, h: 270, k: 3 }, t: 0, stop: 0, slow: 0, shake: 0, white: 0, fin: 0, conf: [], q: null, carry: {}, selId: '', turned: 0, menu: false, combo: 0, comboT: 0, done: false,
};
let SAVE = null;
const newSave = () => ({
  v: 1, at: 0, name: '사냥꾼', look: { skin: 1, hair: '밤색', style: 1, scarf: '빨강' }, coin: 200, ch: 0, done: {}, inv: { potion: 6, rice: 3, keg: 1 }, gems: {}, weps: ['sword_w1', 'hammer_w1', 'bow_w1'],
  arms: Object.keys(PART).map(p => 'start_' + p), charms: {}, equip: { w: 'sword_w1', head: 'start_head', body: 'start_body', arm: 'start_arm', leg: 'start_leg', charm: null }, slots: {}, lv: {}, meal: null, log: {}, told: {}, opt: { bgm: .5, sfx: .8, shake: 1, hp: 0, easy: 0, keys: 1 }, tut: 0, fresh: {}, seen: {},
});
const have = id => SAVE.inv[id] || 0;
const gain = (id, n = 1) => { SAVE.inv[id] = have(id) + n; if (SAVE.inv[id] <= 0) delete SAVE.inv[id]; };

/* ── 능력치 ── */
function calcStat(s = SAVE) {
  const w = WEAPON[s.equip.w], sk = {}, sets = {}, add = (k, l) => sk[k] = (sk[k] || 0) + l; let def = 0;
  for (const p in PART) { const a = s.equip[p], A = ARMOR[a]; if (!A) continue; def += A.def + (s.lv[a] || 0) * 2; sets[A.set] = (sets[A.set] || 0) + 1; for (const k in A.skills) add(k, A.skills[k]); }
  for (const id of [w.id, ...Object.keys(PART).map(p => s.equip[p])]) (s.slots[id] || []).forEach(g => g && add(g, 1));
  if (s.equip.charm && CHARM[s.equip.charm]) add(CHARM[s.equip.charm].k, s.charms[s.equip.charm] || 1);
  for (const k in sk) sk[k] = Math.min(sk[k], SKILL[k].max); const S0 = k => sk[k] || 0, has = (n, c) => (sets[n] || 0) >= c, m = MEAL.find(x => x.id === s.meal)?.fx || {};
  const o = { w, sk, sets, has, S: S0 };
  o.atk = Math.round((w.atk + S0('atk') * 6) * (1 + (m.atk || 0))); o.crit = (w.crit + S0('crit') * 6) / 100; o.def = def + S0('def') * 8 + (has('iron', 4) ? 10 : 0) + (has('turtle', 4) ? 18 : 0) + (m.def || 0);
  o.hp = 100 + S0('hp') * 15 + (m.hp || 0); o.sta = 100 + (m.sta || 0); o.el = w.el; o.sharpMax = w.sharp.reduce((a, b) => a + b, 0); return o;
}
const sharpLv = (cur = G.me.sharp, w = G.stat.w) => { if (w.t === 'bow') return 2; let s = 0; for (let i = 0; i < 5; i++) { s += w.sharp[i]; if (cur <= s) return i; } return 4; };

/* ── 입력 ── */
const In = {
  k: {}, buf: {}, sx: 0, sy: 0, mx: 0, my: 0, mouse: 0, touch: false, ax: 0, ay: 0, hold: {},
  press(n) { if (!G.menu && !G.talk) this.buf[n] = 11; }, take(n) { if (this.buf[n] > 0) { this.buf[n] = 0; return true; } return false; }, has(n) { return this.buf[n] > 0; },
  down(n) { return !!this.hold[n] && !G.menu && !G.talk; }, tick() { for (const n in this.buf) if (this.buf[n] > 0) this.buf[n]--; if (this.mouse > 0) this.mouse--; },
  move() { if (G.menu || G.talk) return [0, 0]; let x = this.ax, y = this.ay; const k = this.k; if (k.KeyA || k.ArrowLeft) x--; if (k.KeyD || k.ArrowRight) x++; if (k.KeyW || k.ArrowUp) y--; if (k.KeyS || k.ArrowDown) y++; const l = Math.hypot(x, y); return l > 1 ? [x / l, y / l] : [x, y]; },
};

/* ── 반짝이는 효과들 ── */
const fx = o => { if (G.fx.length < 420) G.fx.push(Object.assign({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, t: 0, life: 30, c: '#fff', s: 2 }, o)); };
const burst = (x, y, n, cols, sp = 1.6, o = {}) => { for (let i = 0; i < n; i++) { const a = rnd(TAU), v = rnd(.3, 1) * sp; fx({ x, y, z: o.z ?? 8, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .7, vz: rnd(.4, 1.8) * (o.up ?? 1), g: .09, life: rnd(16, 34), c: pick(cols), s: rnd() < .4 ? 3 : 2, ...o }); } };
const dust = (x, y, n = 4, c = ['#fff', '#e8dcc8']) => { for (let i = 0; i < n; i++) fx({ k: 'puff', x: x + rnd(-6, 6), y: y + rnd(-3, 3), z: 1, vx: rnd(-.5, .5), vz: rnd(.1, .4), life: rnd(14, 24), c: pick(c), s: rnd(3, 6) }); };
const word = (x, y, text, c = '#fff', big = 0) => G.nums.push({ x, y, text, c, big, t: 0, life: big ? 62 : 48, vy: -.7 });
const numPop = (x, y, n, c, big) => G.nums.push({ x: x + rnd(-7, 7), y: y + rnd(-4, 4), n, c, big, t: 0, life: 40, vy: -1.25, vx: rnd(-.35, .35) });
const quake = p => { if (SAVE.opt.shake) G.shake = Math.max(G.shake, p * SAVE.opt.shake); };
const freeze = f => { G.stop = Math.max(G.stop, f); };
const calmMotion = matchMedia('(prefers-reduced-motion: reduce)');

/* ── 공격 동작 ── w 준비, a 타격, r 회수, mv 위력, reach 거리, arc 넓이, step 전진, hs 멈칫 */
const MOVES = {
  sword: {
    a1: { w: 5, a: 5, r: 10, mv: .42, reach: 27, arc: 2.1, step: 6, sd: 1, next: 'a2', hs: 2, snd: 'swing' }, a2: { w: 5, a: 5, r: 11, mv: .45, reach: 27, arc: 2.1, step: 6, sd: -1, next: 'a3', hs: 2, snd: 'swing' },
    a3: { w: 9, a: 6, r: 18, mv: .95, reach: 31, arc: 2.7, step: 11, sd: 1, next: 'a1', hs: 6, snd: 'heavy', big: 1 }, dash: { w: 3, a: 7, r: 13, mv: .66, reach: 33, arc: 1.3, step: 26, sd: 1, next: 'a2', hs: 4, snd: 'heavy' },
    counter: { w: 2, a: 7, r: 16, mv: 2.1, reach: 37, arc: 4.2, step: 14, sd: 1, next: 'a2', hs: 11, snd: 'heavy', big: 2 },
  },
  hammer: {
    a1: { w: 12, a: 6, r: 13, mv: .6, reach: 31, arc: 2.3, step: 7, sd: 1, next: 'a2', hs: 5, snd: 'heavy' }, a2: { w: 11, a: 6, r: 14, mv: .64, reach: 31, arc: 2.3, step: 7, sd: -1, next: 'a3', hs: 5, snd: 'heavy' },
    a3: { w: 20, a: 5, r: 26, mv: 1.4, reach: 25, arc: 1.2, slam: 25, step: 9, sd: 1, next: 'a1', hs: 11, snd: 'heavy', big: 2 }, dash: { w: 9, a: 6, r: 16, mv: .8, reach: 33, arc: 1.6, step: 20, sd: 1, next: 'a2', hs: 5, snd: 'heavy' },
    c1: { w: 3, a: 6, r: 13, mv: .7, reach: 32, arc: 2.4, step: 12, sd: 1, next: 'a2', hs: 5, snd: 'heavy' }, c2: { w: 4, a: 6, r: 18, mv: 1.18, reach: 34, arc: 3.2, step: 18, sd: 1, next: 'a3', hs: 8, snd: 'heavy', big: 1 },
    c3: { w: 9, a: 5, r: 30, mv: 2.15, reach: 25, arc: 1.4, slam: 36, step: 22, sd: 1, next: 'a1', hs: 14, snd: 'heavy', big: 3 },
  },
};
const FREE = { '': 1 };
class Hunter {
  constructor(o) { Object.assign(this, { x: 0, y: 0, z: 0, dir: 'down', face: 1, aim: Math.PI / 2, mv: 0, step: 0, act: '', at: 0, ad: 0, ap: 0, t: 0, lv: 0, sd: 1, arc: 2, wt: 'sword', wl: 'base', hp: 100, sta: 100, staMax: 100, red: 100, inv: 0, hs: new Set(), next: '', nextT: 0, bad: {}, buff: {}, ctr: 0, name: '', say: null, zeal: 0, oil: null, sharp: 60, down: 0 }, o); }
  start(a, d, o) { this.act = a; this.at = 0; this.ad = d; this.ap = 0; if (o) Object.assign(this, o); }
  look2(a) { this.aim = a; const c = Math.cos(a), s = Math.sin(a); if (Math.abs(c) > .62) { this.dir = 'side'; this.face = c > 0 ? 1 : -1; } else this.dir = s > 0 ? 'down' : 'up'; }
}
function dressMe() { const h = G.me; G.stat = calcStat(); h.look = playerLook(SAVE); h.lk = lookKey(SAVE); h.wt = G.stat.w.t; h.wl = G.stat.w.line; h.name = SAVE.name; }

/* 몬스터 부위의 화면 위치 (웅크리면 껍데기만) */
const LIE = { snail: [[-14, -28, 28], [30, -10, 9], [54, -11, 11]], turtle: [[0, -20, 28], [30, -24, 12], [58, -14, 12]], hedge: [[0, -30, 29], [42, -18, 15]], owl: [[0, -26, 24], [-40, -26, 22], [-12, -6, 14]], whale: [[26, -36, 33], [-14, -28, 24], [-46, -14, 12], [58, -30, 20]] };
function circles(m) {
  if (m.st === 'dead' && !m.cap && (m.dk ?? 999) >= FALL[1]) return LIE[m.kind].map(([x, y, r]) => ['', m.x + m.face * x * m.scale, m.y + y * m.scale, r * m.scale]);
  const out = [], D = MON[m.kind]; if (m.p.md > .5) { const id = m.kind === 'hedge' ? 'back' : 'shell'; return [[id, m.x, m.y - m.z - 28, 27 * m.scale]]; }
  const fall = m.kind === 'owl' && (m.flopK || 0) > .5, [A, X, Y] = OWLFALL, C = Math.cos(A), N = Math.sin(A); for (const id in D.parts) { if (id === 'tail' && m.sev) continue; for (let [x, y, r] of D.parts[id].c) { if (fall) [x, y] = [x * C - y * N + X, x * N + y * C + Y]; out.push([id, m.x + m.face * x * m.scale, m.y - m.z + y * m.scale, r * m.scale]); } } return out;
}
const hittable = m => m.st !== 'dead' && (m.fade ?? 1) > .3;
function nearMon(x, y, max = 1e9) { let b = null, d = max; for (const m of G.mons) if (hittable(m)) { const q = Math.hypot(m.x - x, m.y - y); if (q < d) { d = q; b = m; } } return b; }
function aimAng(h) {
  if (In.mouse > 0 && !In.touch) return Math.atan2(In.my - (h.y - 11), In.mx - h.x); const bow = h.wt === 'bow', m = nearMon(h.x, h.y, bow ? 240 : 110), [mx, my] = In.move();
  /* 가장 가까운 곳을 겨눈다. 활은 화살이 잘 드는 곳을 골라, 움직일 자리를 미리 겨눈다 */
  if (m) { let b = null, bd = 1e9; const P = MON[m.kind].parts; for (const c of circles(m)) { const d = Math.hypot(c[1] - h.x, c[2] - h.y + 11) - c[3] - (bow ? P[c[0]].hz[2] * .9 : c[0] === 'head' ? 8 : 0); if (d < bd) { bd = d; b = c; } } const t = bow ? Math.min(28, Math.hypot(b[1] - h.x, b[2] - h.y) / 9) : 0; return Math.atan2(b[2] + (m.vy || 0) * t - h.y + 11, b[1] + (m.vx || 0) * t - h.x); }
  const s = G.small.find(s => Math.hypot(s.x - h.x, s.y - h.y) < 50); if (s) return Math.atan2(s.y - 6 - h.y + 11, s.x - h.x); return mx || my ? Math.atan2(my, mx) : h.aim;
}

/* ── 매 순간의 나 ── */
function updMe() {
  const h = G.me, st = G.stat, F = G.field, S1 = st.S; h.t++; for (const k of ['inv', 'nextT', 'ctr', 'zeal', 'down2']) if (h[k] > 0) h[k]--; for (const k in h.bad) if (--h.bad[k] <= 0) delete h.bad[k]; for (const k in h.buff) if (--h.buff[k] <= 0) delete h.buff[k];
  if (h.say && --h.say.t <= 0) h.say = null; const field = G.mode === 'field';
  if (field && h.act !== 'down') {
    if (h.t % 420 === 0 && h.staMax > 55) h.staMax -= 1.5; if (h.bad.pois && h.t % 24 === 0) { h.hp = Math.max(1, h.hp - 1); h.red = Math.max(h.hp, h.red - 1); fx({ x: h.x, y: h.y, z: 20, vz: .5, c: '#bd74db', life: 24 }); }
    if (h.hp < h.red && h.t % 34 === 0) h.hp++; if (st.has('snail', 4) && h.t % 90 === 0) heal(1, 1);
  }
  const [ix, iy] = In.move(), run0 = In.down('run') || (In.touch && Math.hypot(ix, iy) > .93); let spd = 0, regen = .44 * (h.bad.wet ? .5 : 1); const slow = (h.bad.slow ? .62 : 1) * (h.bad.cold ? .8 : 1), can = !G.menu && !G.talk;
  const go = (v, dirLock) => { if (!ix && !iy) { h.mv = 0; return; } F.move(h, ix * v * slow, iy * v * slow); h.mv = v; h.step += v * .085; if (!dirLock) h.look2(Math.atan2(iy, ix)); if ((h.step | 0) !== h.ls) { h.ls = h.step | 0; if (h.ls % 2 === 0) { Snd.play('step'); if (v > 1.7) dust(h.x - ix * 6, h.y, 1); } } };
  h.at++; h.ap = h.ad ? Math.min(1, h.at / h.ad) : 0; const end = () => { h.act = ''; h.at = 0; h.z = 0; };
  switch (h.act) {
    case '': {
      h.z = 0; if (!can) { h.mv = 0; break; }
      const run = run0 && (ix || iy) && h.sta > 0 && !h.tired; if (run && field) { regen = 0; h.sta -= .17 * (1 - .15 * S1('run')); if (h.sta <= 0) { h.sta = 0; h.tired = 1; } } if (h.tired && h.sta > 28) h.tired = 0;
      go(run ? 2.15 : h.tired ? .95 : 1.42); actions(h); break;
    }
    case 'atk': {
      const m = h.m; h.mv = 0; if (h.at < m.w) { if (h.at < 5) h.look2(aimAng(h)); h.ap = .28 * h.at / m.w; } else if (h.at < m.w + m.a) h.ap = .28 + .34 * (h.at - m.w) / m.a; else h.ap = .62 + .38 * (h.at - m.w - m.a) / m.r;
      if (h.at === m.w) { Snd.play(m.snd); G.slashes.push({ x: h.x + Math.cos(h.aim) * (m.slam ? 4 : 3), y: h.y - 11 + Math.sin(h.aim) * 3, a: h.aim, arc: m.slam ? 2.4 : Math.min(m.arc + .5, 5), r: m.reach + 3, d: m.sd, w: m.big ? 11 : 7, t: 0, life: m.big ? 13 : 9, c: LINE[h.wl].r[2] }); if (m.slam) { quake(m.big > 2 ? 7 : 4); Snd.play('land'); const x = h.x + Math.cos(h.aim) * m.reach, y = h.y + Math.sin(h.aim) * m.reach; dust(x, y, 10); fx({ k: 'ring', x, y, s: m.slam, life: 14, c: '#fff' }); } }
      if (h.at >= m.w && h.at < m.w + m.a) { F.move(h, Math.cos(h.aim) * m.step / m.a, Math.sin(h.aim) * m.step / m.a); swing(h, m); }
      if (h.at > m.w + m.a) { if (In.has('roll')) { end(); if (roll(h, ix, iy)) break; } if (h.at > m.w + m.a + m.r * .3 && In.take('atk')) { swingStart(h, m.next); break; } if (h.at > m.w + m.a + m.r * .4 && In.down('sp') && h.wt === 'hammer') { h.start('charge', 0, { lv: 0 }); break; } }
      if (h.at >= m.w + m.a + m.r) { h.next = m.next; h.nextT = 20; end(); } regen = .2; break;
    }
    case 'roll': {
      const k = h.ap, v = (1 - k * .75) * 4.1 * slow; F.move(h, Math.cos(h.aim) * v, Math.sin(h.aim) * v); h.mv = 0; regen = 0; if (h.at % 5 === 0) dust(h.x, h.y, 1);
      if (h.at >= h.ad - 5 && In.has('atk') && h.wt !== 'bow') { In.take('atk'); swingStart(h, 'dash'); break; } if (h.at >= h.ad) { end(); if (st.has('owl', 2)) h.buff.owl = 180; } break;
    }
    case 'charge': {
      regen = 0; const f = 1 - .12 * S1('charge'); h.sta -= .2 * (1 - .15 * S1('run')); h.look2(aimAng(h)); go(1.02, 1); const lv = h.at > 100 * f ? 3 : h.at > 58 * f ? 2 : h.at > 24 * f ? 1 : 0;
      if (lv > h.lv) { h.lv = lv; Snd.play('charge' + lv); burst(h.x, h.y, 6 + lv * 4, LINE[h.wl].r, 1.4, { z: 16 }); } if (lv && h.t % (9 - lv * 2) === 0) fx({ x: h.x + rnd(-13, 13), y: h.y + rnd(-4, 4), z: 0, vz: rnd(.7, 1.6), c: LINE[h.wl].r[lv], life: 26 });
      if (In.has('roll')) { end(); roll(h, ix, iy); break; } if (!In.down('sp') || h.sta <= 0 || !can) { if (h.sta <= 0) h.sta = 0; swingStart(h, h.lv ? 'c' + h.lv : 'a1'); } break;
    }
    case 'guard': {
      regen = .12; h.look2(aimAng(h)); go(.62, 1); if (In.take('atk')) { swingStart(h, h.ctr > 0 ? 'counter' : 'a1'); break; } if (In.has('roll')) { end(); roll(h, ix, iy); break; } if (!In.down('sp') || !can) end(); break;
    }
    case 'draw': {
      regen = 0; h.sta -= .07 * (1 - .15 * S1('run')); h.look2(aimAng(h)); go(1.05, 1); const f = 1 - .12 * S1('charge'), lv = h.at > 62 * f ? 3 : h.at > 34 * f ? 2 : h.at > 10 * f ? 1 : 0; if (lv > h.lv) { h.lv = lv; Snd.play(lv > 1 ? 'charge' + lv : 'draw'); if (lv > 1) burst(h.x + Math.cos(h.aim) * 12, h.y, 4 + lv * 2, LINE[h.wl].r, 1, { z: 12 }); }
      if (In.has('roll')) { end(); roll(h, ix, iy); break; } if (In.take('sp') && h.sta > 18) { rain(h); break; } if ((!In.down('atk') || h.sta <= 0) && h.at > 9) shoot(h); break;
    }
    case 'shoot': go(.7, 1); if (h.at > 7 && In.has('roll')) { end(); roll(h, ix, iy); break; } if (h.at >= h.ad) end(); break;
    case 'rain': if (h.at === 15) { Snd.play('shoot'); const a = { x: h.tx, y: h.ty }; G.areas.push({ k: 'rain', x: a.x, y: a.y, r: 30, t: 0, life: 112, own: 1 }); Net.ev(['ra', a.x | 0, a.y | 0]); for (let i = 0; i < 5; i++) fx({ k: 'spr', spr: S.arrow, r: -Math.PI / 2, x: h.x + rnd(-8, 8), y: h.y, z: 20, vz: 6, life: 22 }); } if (h.at >= h.ad) end(); break;
    case 'drink': case 'whet': case 'gather': case 'carve': case 'revive': {
      if (h.act === 'drink') go(.72, 0); else h.mv = 0; if (h.act === 'whet' && h.at % 14 === 6) { Snd.play('whet'); burst(h.x + 8 * h.face, h.y, 3, ['#fff', '#ffe9a0'], 1.2); } if (h.act === 'gather' && h.at % 15 === 8) Snd.play(h.gt === 'ore' ? 'mine' : 'step'); if (h.act === 'carve' && h.at % 14 === 7) { Snd.play('carve'); burst(h.x + (h.dir === 'side' ? 11 * h.face : 0), h.y + (h.dir === 'down' ? 6 : h.dir === 'up' ? -8 : 0), 4, R.crystal.concat('#fff'), 1.1, { z: 5 }); }
      if (In.has('roll') && h.at > 6) { end(); roll(h, ix, iy); break; } if (h.act === 'revive' && !(h.pal && h.pal.down)) { end(); break; } if (h.at >= h.ad) { const f = h.fin; h.fin = null; end(); if (f) f(); } break;
    }
    case 'hurt': case 'cover': h.mv = 0; if (h.kx) { F.move(h, h.kx, h.ky); h.kx *= .86; h.ky *= .86; } if (h.at >= h.ad) end(); break;
    case 'lie': h.mv = 0; F.move(h, h.kx, h.ky); h.kx *= .9; h.ky *= .9; h.z = Math.max(0, Math.sin(Math.min(1, h.at / 18) * Math.PI) * 13); if (h.at > 26 && (In.take('roll') || h.at >= h.ad)) { end(); h.inv = 34; } break;
    case 'ride': ride(h); regen = .1; break;
    case 'down': downed(h); break;
    case 'emote': h.mv = 0; h.z = Math.abs(Math.sin(h.at * .22)) * 6; if (h.at >= h.ad || ix || iy) end(); break;
  }
  if (h.act !== 'draw' && h.act !== 'charge') h.lv = h.act === 'atk' ? h.lv : 0;
  if (field) h.sta = clamp(h.sta + regen, 0, h.staMax); else { h.sta = h.staMax = st.sta; h.hp = h.red = st.hp; }
  if (h.act !== 'ride' && h.act !== 'down') for (const m of G.mons) { if (m.st === 'dead' && !m.solid || m.z > 14) continue; const r = MON[m.kind].rad * m.scale + 3, dx = h.x - m.x, dy = (h.y - m.y) * 1.5, d = Math.hypot(dx, dy); if (d < r && d > .01) F.move(h, dx / d * Math.min(1.6, r - d), dy / d * Math.min(1.6, r - d) / 1.5); }
}
/* 아무 동작도 하지 않을 때 누른 것 처리 */
function actions(h) {
  const [ix, iy] = In.move(), field = G.mode === 'field'; if (In.has('roll')) { if (roll(h, ix, iy)) return; }
  if (In.has('act')) { In.take('act'); if (interact(h)) return; }
  if (h.wt === 'bow') { if (In.down('atk')) { In.take('atk'); h.start('draw', 0, { lv: 0 }); return; } if (In.take('sp')) { if (h.sta > 18) rain(h); return; } }
  else {
    if (In.take('atk')) { swingStart(h, h.nextT > 0 && h.next ? h.next : 'a1'); return; }
    if (In.down('sp')) { In.take('sp'); if (h.wt === 'hammer') { if (h.sta > 6) h.start('charge', 0, { lv: 0 }); } else { h.look2(aimAng(h)); h.start('guard', 0); } return; }
  }
  if (In.take('whet')) { if (h.wt === 'bow') word(h.x, h.y - 34, '활은 갈지 않아도 돼요'); else if (h.sharp >= G.stat.sharpMax) word(h.x, h.y - 34, '날이 이미 가장 날카롭다'); else h.start('whet', Math.round(104 * (1 - .3 * G.stat.S('whet')) * (G.stat.has('iron', 2) ? .75 : 1)), { fin: () => { h.sharp = G.stat.sharpMax; Snd.play('sharp'); burst(h.x, h.y, 14, ['#fff', '#ffe9a0', SHARP[sharpLv()].c], 1.8, { z: 14 }); word(h.x, h.y - 34, '번쩍!', '#ffe9a0'); } }); return; }
  if (field && In.take('item')) useItem(h);
}
function roll(h, ix, iy) { In.take('roll'); SAVE.tut |= 2; const cost = 20 * (1 - .1 * G.stat.S('roll')); if (h.sta < 8 || h.tired) { Snd.play('no'); return false; } h.sta = Math.max(0, h.sta - (G.mode === 'field' ? cost : 0)); const a = ix || iy ? Math.atan2(iy, ix) : h.dir === 'side' ? (h.face > 0 ? 0 : Math.PI) : h.dir === 'up' ? -Math.PI / 2 : Math.PI / 2; h.look2(a); h.start('roll', 23, { just: 0 }); for (const k of ['cold', 'wet', 'slow']) if (h.bad[k]) h.bad[k] = Math.max(1, h.bad[k] - 140); Snd.play('roll'); dust(h.x, h.y, 3); return true; }
function swingStart(h, n) { const m = MOVES[h.wt][n] || MOVES[h.wt].a1; h.look2(aimAng(h)); h.start('atk', m.w + m.a + m.r, { m, mn: n, sd: m.sd, arc: m.arc, hs: new Set() }); if (n === 'counter') h.ctr = 0; }
function shoot(h) { const lv = Math.max(1, h.lv), n = [0, 2, 3, 4][lv], mv = [0, .19, .3, .43][lv]; h.start('shoot', 13, { lv }); Snd.play('shoot'); for (let i = 0; i < n; i++) { const a = h.aim + (i - (n - 1) / 2) * .055; G.shots.push({ k: 'arrow', own: 1, x: h.x + Math.cos(a) * 12, y: h.y + Math.sin(a) * 9, z: 11, vx: Math.cos(a) * (7 + lv), vy: Math.sin(a) * (7 + lv), a, t: 0, life: 42, mv, lv, d: 0 }); } if (lv > 2) { quake(1.5); burst(h.x + Math.cos(h.aim) * 14, h.y + Math.sin(h.aim) * 10, 8, LINE[h.wl].r, 2, { z: 11 }); } Net.ev(['ar', h.x | 0, h.y | 0, +h.aim.toFixed(2), n, lv]); }
function rain(h) { h.look2(aimAng(h)); h.sta -= 24; let x, y; if (In.mouse > 0 && !In.touch) { x = In.mx; y = In.my + 8; } else { const m = nearMon(h.x, h.y, 230); x = m ? m.x : h.x + Math.cos(h.aim) * 90; y = m ? m.y : h.y + Math.sin(h.aim) * 90; } const d = Math.hypot(x - h.x, y - h.y); if (d > 190) { x = h.x + (x - h.x) / d * 190; y = h.y + (y - h.y) / d * 190; } h.start('rain', 34, { tx: x, ty: y }); }
function heal(v, quiet) { const h = G.me; h.hp = Math.min(G.stat.hp, h.hp + v); h.red = Math.max(h.red, h.hp); if (!quiet) { Snd.play('heal'); numPop(h.x, h.y - 26, Math.round(v), '#9df07a'); for (let i = 0; i < 9; i++) fx({ k: 'plus', x: h.x + rnd(-11, 11), y: h.y + rnd(-3, 3), z: rnd(0, 10), vz: rnd(.5, 1.2), c: '#9df07a', life: 32 }); } }

/* ── 휘두르기 판정 ── */
function swing(h, m) {
  const px = h.x, py = h.y - 11, c = Math.cos(h.aim), s = Math.sin(h.aim), cx = px + c * m.reach, cy = py + s * m.reach;
  const touch = (x, y, r) => { const d = Math.hypot(x - px, y - py); if (m.slam) return Math.hypot(x - cx, y - cy) < r + m.slam || d < r; return d < r * .7 || (d - r < m.reach && Math.abs(angDiff(h.aim, Math.atan2(y - py, x - px))) < m.arc / 2 + Math.asin(Math.min(1, r / d))); };
  for (const t of G.mons) {
    if (!hittable(t) || h.hs.has(t)) continue; let b = null, bd = 1e9; for (const q of circles(t)) if (touch(q[1], q[2], q[3])) { const d = Math.hypot(q[1] - (px + c * m.reach * .8), q[2] - (py + s * m.reach * .8)) - q[3] * .8; if (d < bd) { bd = d; b = q; } }
    if (b) { h.hs.add(t); const a = Math.atan2(b[2] - py, b[1] - px), d = Math.max(8, Math.hypot(b[1] - px, b[2] - py) - b[3] * .6); strikeMon(t, b[0], { mv: m.mv, kind: WTYPE[h.wt].kind, x: px + Math.cos(a) * d, y: py + Math.sin(a) * d, hs: m.hs, big: m.big, stun: h.wt === 'hammer' ? m.mv * 25 : h.wt === 'sword' ? m.mv * 5 : 0 }); }
  }
  for (const q of G.small) if (!h.hs.has(q) && touch(q.x, q.y - 8 - (q.z || 0), 9)) { h.hs.add(q); hitSmall(q, h.aim); }
  for (const o of G.objs) if ((o.k === 'keg' || o.k === 'bigkeg' || o.k === 'gim') && !o.dead && o.t > 8 && touch(o.x, o.y - 9, 9)) detonate(o, 1);
  if (G.mode === 'village' && !h.hs.has('d') && touch(DUM.x, DUM.y - 22, 13)) { h.hs.add('d'); const cr = Math.random() < G.stat.crit, n = Math.round(G.stat.atk * m.mv * .7 * SHARP[sharpLv(h.sharp)].raw * (cr ? 1.35 : 1) * rnd(.95, 1.05)); Snd.play(WTYPE[h.wt].kind); if (m.big) Snd.play('big'); freeze(m.hs); quake(m.big ? 3 : 1); numPop(DUM.x, DUM.y - 40, n, cr ? '#ffd84f' : '#fff', m.big || cr); burst(DUM.x, DUM.y - 8, 6 + (m.big || 0) * 5, R.straw, 1.8, { z: 16 }); G.dummyHit = 14; SAVE.tut |= 4; }
}
/* 화살 하나가 닿았는지 */
function shotHit(s) {
  const x = s.x, y = s.y - s.z; for (const m of G.mons) if (hittable(m)) for (const q of circles(m)) if (Math.hypot(q[1] - x, q[2] - y) < q[3] * .92 + 2) { const near = s.d > 55 && s.d < 185; strikeMon(m, q[0], { mv: s.mv * (near ? 1.22 : s.d < 30 ? .95 : .8), kind: 'pierce', x, y, hs: s.lv > 2 ? 2 : 0, big: 0, stun: 0, shot: 1 }); return true; }
  for (const q of G.small) if (Math.hypot(q.x - x, q.y - 8 - (q.z || 0) - y) < 11) { hitSmall(q, s.a); return true; } for (const o of G.objs) if ((o.k === 'keg' || o.k === 'bigkeg' || o.k === 'gim') && !o.dead && Math.hypot(o.x - x, o.y - 9 - y) < 11) { detonate(o, 1); return true; }
  if (G.mode === 'village' && Math.hypot(DUM.x - x, DUM.y - 22 - y) < 13) { const n = Math.round(G.stat.atk * s.mv * .7); numPop(DUM.x, DUM.y - 40, n, '#fff'); Snd.play('pierce'); G.dummyHit = 9; SAVE.tut |= 4; return true; } return false;
}

/* ── 내가 몬스터를 때렸을 때: 피해를 계산하고 방장에게 알린다 ── */
function strikeMon(m, pid, o) {
  const h = G.me, st = G.stat, D = MON[m.kind], Pt = D.parts[pid]; let dmg, crit = false, ting = false, weak = false, sta = null, stv = 0; const S1 = st.S;
  if (o.fixed) dmg = o.fixed;
  else {
    const ki = { cut: 0, blunt: 1, pierce: 2 }[o.kind], hz = Math.min(.9, (m.brk[pid] && Pt.hzb ? Pt.hzb : Pt.hz)[ki] / 100 + (m.tired ? .05 : 0) + (['down', 'stun', 'dizzy', 'trap', 'zap'].includes(m.st) ? .06 : 0)), sh = SHARP[sharpLv()]; weak = hz >= .6;
    let atk = st.atk * (h.buff.atk ? 1.12 : 1) * (h.zeal > 0 ? 1.2 : 1) * (h.buff.owl ? 1.08 : 1) * (st.has('whale', 4) && h.hp >= st.hp - 1 ? 1.12 : 1); crit = Math.random() < st.crit + (weak ? S1('weak') * .15 : 0) + (h.zeal > 0 ? .1 : 0); const raw = atk * o.mv * hz * sh.raw * (crit ? 1.32 : 1) * rnd(.96, 1.04); let el = 0;
    if (st.el) { const [k, v] = st.el; if (k === 'poison' || k === 'sleep') { sta = k; stv = v; } else el = v * (D.el[k] ?? 1) * sh.el * (1 + .15 * S1('elem') + (st.has('whale', 2) ? .15 : 0)) * (o.shot ? .42 : o.big ? 1.7 : 1); }
    if (h.oil && h.oil.n > 0 && !o.bean) { sta = h.oil.k; stv = 11; if (--h.oil.n <= 0) h.oil = null; } if (sta) stv *= (1 + .2 * S1('stat')) * (o.shot ? .4 : o.big ? 1.6 : 1) * (D.st[sta] ?? 1);
    ting = !o.shot && hz * sh.raw < .27; dmg = raw + el; if (el > 3) burst(o.x, o.y + 8, 4, ELEM[st.el[0]][1], 1.5);
    if (h.wt !== 'bow' && !o.shot) { const save = Math.random() < S1('keen') * .22 || (weak && st.has('owl', 4)); if (!save) h.sharp = Math.max(1, h.sharp - (ting ? 2 : 1)); }
  }
  if (m.st === 'sleep') { dmg *= 2; word(o.x, o.y - 18, '잠꾸러기 두 배!', '#ffd0de', 1); } dmg = Math.max(1, Math.round(dmg));
  /* 손맛 */
  m.flash = 3; const hs = o.hs || 0; if (ting) { Snd.play('ting'); burst(o.x, o.y + 6, 7, ['#fff', '#ffe9a0'], 2.4); freeze(3); if (h.act === 'atk') { h.at = Math.max(h.at, h.m.w + h.m.a); word(h.x, h.y - 34, '팅!', '#cfd5dc'); } }
  else { Snd.play(o.kind || 'blunt'); if (o.big) Snd.play('big'); freeze(hs + (crit ? 2 : 0)); quake(o.big ? 2 + o.big * 1.6 : .7); burst(o.x, o.y + 8, o.shot ? 4 : 7 + (o.big || 0) * 6, weak ? ['#fff', '#ffd84f', '#ff8a3d'] : ['#fff', '#ffe9a0'], o.big ? 3 : 2); fx({ k: 'hit', x: o.x, y: o.y, life: o.big ? 11 : 7, s: o.big ? 17 : 10, c: weak ? '#ffd84f' : '#fff', r: rnd(TAU) }); }
  if (crit) { Snd.play('crit'); fx({ k: 'hit', x: o.x, y: o.y, life: 9, s: 14, c: '#ff7a4d', r: rnd(TAU) }); }
  numPop(o.x, o.y - 8, dmg, ting ? '#aab0bd' : crit ? '#ffb23d' : weak ? '#ffe45e' : '#fff', (o.big && !ting) || crit); G.combo++; G.comboT = 130; G.dealt = (G.dealt || 0) + dmg;
  const pd = dmg * (1 + .15 * S1('part')), stun = (o.stun || 0) * (1 + .25 * S1('stun')) * (pid === 'head' || pid === 'horn' ? 1 : .15), info = [m.uid, pid, dmg, Math.round(pd), { cut: 0, blunt: 1, pierce: 2 }[o.kind] ?? 1, Math.round(stun), sta, Math.round(stv), o.top ? 1 : 0, o.x | 0, o.y | 0];
  if (Net.host) hurtMon(m, ...info.slice(1), 'me'); Net.ev(['h', ...info]);
}

/* ── 내가 맞았을 때 ── kind 0 움찔, 1 날아감 */
function hitMe(dmg, kind, x, y, bad) {
  const h = G.me, st = G.stat; if (!h || G.mode !== 'field' || G.over || ['down', 'ride'].includes(h.act)) return false; const fr = 14 + 3 * st.S('roll');
  if (h.act === 'roll' && h.at <= fr) {
    if (!h.just) { h.just = 1; h.zeal = 260; h.sta = Math.min(h.staMax, h.sta + 24); Snd.play('dodge'); if (!Net.on) G.slow = 20; G.white = .22; word(h.x, h.y - 36, '아슬!', '#8ff0ff', 1); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; fx({ x: h.x, y: h.y, z: 10, vx: Math.cos(a) * 2.4, vy: Math.sin(a) * 1.7, life: 22, c: '#8ff0ff' }); } G.nDodge = (G.nDodge || 0) + 1; if (st.has('hedge', 4)) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; G.shots.push({ k: 'arrow', spr: S.spine, own: 1, x: h.x, y: h.y, z: 10, vx: Math.cos(a) * 4, vy: Math.sin(a) * 4, a, t: 0, life: 26, mv: .2, lv: 1, d: 60 }); } } return false;
  }
  if (h.inv > 0) return false;
  if (h.act === 'guard') {
    const a = Math.atan2(y - h.y, x - h.x); if (h.at <= 11) { Snd.play('parry'); h.ctr = 55; h.inv = 22; h.sta = Math.min(h.staMax, h.sta + 14); if (!Net.on) G.slow = 16; freeze(8); G.white = .3; word(h.x, h.y - 36, '딱 막기! 반격!', '#ffe45e', 1); burst(h.x + Math.cos(a) * 12, h.y + Math.sin(a) * 8, 16, ['#fff', '#ffe45e'], 3); fx({ k: 'hit', x: h.x + Math.cos(a) * 12, y: h.y - 11, life: 12, s: 20, c: '#ffe45e', r: 0 }); G.nDodge = (G.nDodge || 0) + 1; return false; }
    if (h.sta > 8) { Snd.play('guard'); h.sta = Math.max(0, h.sta - 14 - dmg * .2); h.hp = Math.max(1, h.hp - dmg * .1); h.inv = 14; quake(2); burst(h.x + Math.cos(a) * 12, h.y, 7, ['#fff', '#ffe9a0'], 2); G.field.move(h, -Math.cos(a) * 9, -Math.sin(a) * 7); return false; }
  }
  let d = dmg * 100 / (100 + st.def * 1.2) * (h.buff.def ? .75 : 1) * (SAVE.opt.easy ? .6 : 1) * rnd(.94, 1.06); if (h.act === 'cover') d *= .7; d = Math.max(1, Math.round(d)); const was = h.hp; h.hp -= d; h.red = Math.max(h.hp, Math.min(h.red, h.hp + d * .45)); numPop(h.x, h.y - 26, d, '#ff6b6b', 1); Snd.play('hurt'); quake(kind ? 6 : 3); freeze(kind ? 6 : 3); G.hurt = 14; burst(h.x, h.y, 8, ['#ff8a80', '#fff'], 2); G.nHit = (G.nHit || 0) + 1;
  if (h.hp <= 0) { if (st.S('guts') && was > st.hp / 2 && !h.guts) { h.guts = 1; h.hp = 1; word(h.x, h.y - 36, '오뚝!', '#fff', 1); h.inv = 60; return true; } faint(h); return true; }
  if (bad) { const im = (bad === 'pois' && st.has('hedge', 2)) || ((bad === 'wet' || bad === 'cold') && st.has('turtle', 2)); if (!im && !h.bad[bad]) { h.bad[bad] = { pois: 480, wet: 660, cold: 540, slow: 240 }[bad] || 300; word(h.x, h.y - 40, { pois: '독', wet: '젖음', cold: '추위', slow: '끈적' }[bad], '#d5bcf8'); } }
  const dx = h.x - x, dy = h.y - y, l = Math.hypot(dx, dy) || 1, f = st.has('turtle', 4) ? .55 : 1; h.fin = null; if (kind) { h.start('lie', 62, { kx: dx / l * 4 * f, ky: dy / l * 3.2 * f }); h.inv = 100; if (Math.abs(dx) > 2) h.face = dx > 0 ? -1 : 1; } else { h.start('hurt', 17, { kx: dx / l * 2 * f, ky: dy / l * 1.6 * f }); h.inv = 30; } return true;
}
function faint(h) { h.hp = h.red = 0; h.fin = null; h.start('down', 0, { downT: Net.on && [...G.pals.values()].some(p => p.map === h.map) ? 720 : 100, kx: 0, ky: 0, gone: 0 }); h.down = 1; Snd.play('faint'); if (!Net.on) G.slow = 24; }
function downed(h) {
  h.mv = 0; h.z = 0; if (h.gone || h.at < h.downT || G.over) { if (!h.gone && h.downT > 200 && h.at % 60 === 1) word(h.x, h.y - 30, Math.ceil((h.downT - h.at) / 60) + '', '#ff8a80'); return; }
  h.gone = 1; h.down = 0; if (Net.host) addFaint(SAVE.name); else Net.ev(['fa']); toCamp(); UI.toast('콩이가 캠프까지 데려왔어요.');
}
function toCamp() { const h = G.me, c = G.field.camp; UI.fade(() => { h.x = c.x + 10; h.y = c.y + 30; h.act = ''; h.hp = h.red = G.stat.hp; h.sta = h.staMax = Math.max(h.staMax, 80); h.bad = {}; h.inv = 120; h.down = 0; if (G.bean) { G.bean.x = h.x - 16; G.bean.y = h.y + 4; } snapCam(); }); }
function revive() { const h = G.me; if (h.act !== 'down') return; h.act = ''; h.down = 0; h.hp = h.red = Math.round(G.stat.hp * .5); h.inv = 120; heal(1); word(h.x, h.y - 36, '고마워!', '#ffd0de', 1); }

/* ── 올라타기 ── */
/* 등에 앉는 자리: 몬스터의 흔들림을 그대로 따라간다 */
const SEAT = { snail: [-6, 56], turtle: [-2, 52], hedge: [-4, 46], owl: [0, 81], whale: [-16, 76] };
function seat(m) { const [sx, sz] = SEAT[m.kind], k = m.scale, a = m.tilt || 0, y = 22 - sz - Math.abs(a) * 6; return [(sx * Math.cos(a) - y * Math.sin(a)) * k * m.face, (22 - sx * Math.sin(a) - y * Math.cos(a)) * k + (m.buck || 0) + (m.z || 0)]; }
function ride(h) {
  const m = h.rm; if (!m || !hittable(m) || (m.st !== 'down' && m.st !== 'ridden' && h.at > 25)) { h.act = ''; h.z = 0; h.inv = 30; if (m) h.y = m.y + 16; return; }
  const sp = seat(m); h.x = m.x + sp[0]; h.y = m.y + 1; h.z = sp[1]; h.dir = 'side'; h.face = m.face; if (h.at < 150 && h.at - (h.rt || 0) >= 6 && (In.take('atk') || (In.down('atk') && h.at % 14 === 0))) { h.rt = h.at; const id = Object.keys(MON[m.kind].parts).find(k => ['shell', 'back', 'wing', 'horn'].includes(k)); strikeMon(m, id, { fixed: Math.round(G.stat.atk * .17), kind: WTYPE[h.wt].kind, x: h.x + rnd(-14, 14), y: h.y - h.z + 4, hs: 1, stun: 0 }); }
  if (h.at === 150) { const id = Object.keys(MON[m.kind].parts).find(k => ['shell', 'back', 'wing', 'horn'].includes(k)); strikeMon(m, id, { fixed: Math.round(G.stat.atk * 2.2), kind: 'blunt', x: h.x, y: h.y - h.z + 8, hs: 12, big: 3, stun: 0 }); h.act = ''; h.start('hurt', 20, { kx: -m.face * 1.6, ky: 1.4 }); h.inv = 50; h.z = 0; h.y = m.y + 14; word(h.x, h.y - 60, '내려찍기!', '#ffe45e', 1); }
}

/* ── 아이템 ── */
const pouch = () => Object.keys(ITEM).filter(k => ITEM[k].use && (G.carry[k] || 0) > 0);
/* 다 쓰면 오른쪽에 보이던 아이템이 그 자리로 온다 */
function curItem() { const p = pouch(); if (!p.length) return null; if (!p.includes(G.selId)) { const K = Object.keys(ITEM), i = K.indexOf(G.selId); G.selId = (i >= 0 && p.find(k => K.indexOf(k) > i)) || p[0]; } return G.selId; }
function nextItem(d) { const p = pouch(); if (G.mode !== 'field' || p.length < 2) return; const i = p.indexOf(curItem()); G.selId = p[(i + d + p.length) % p.length]; G.turned = d; Snd.play('ui'); }
function spend(id) { G.carry[id]--; gain(id, -1); }
function useItem(h) {
  const id = curItem(); if (!id) { word(h.x, h.y - 34, '가방이 비었다'); return; } const I = ITEM[id], T = Math.round(48 * (1 - .25 * G.stat.S('gulp'))), itm = icon(...I.i, false);
  const drink = f => h.start('drink', T, { itm, fin: () => { spend(id); f(); } });
  if (I.use === 'heal') { if (h.hp >= G.stat.hp) { word(h.x, h.y - 34, '체력이 가득하다'); return; } Snd.play('drink'); drink(() => { heal(I.v); if (G.stat.S('gulp') && Net.on) { /* 혼자 마신다 */ } }); }
  if (I.use === 'food') { Snd.play('drink'); drink(() => { h.staMax = Math.min(G.stat.sta, h.staMax + I.v); h.sta = h.staMax; Snd.play('heal'); word(h.x, h.y - 34, '든든하다!', '#ffe45e'); }); }
  if (I.use === 'cure') { Snd.play('drink'); drink(() => { h.bad = {}; Snd.play('heal'); word(h.x, h.y - 34, '개운해!', '#a9f0ea'); }); }
  if (I.use === 'buffAtk') { Snd.play('drink'); drink(() => { h.buff.atk = 3600; Snd.play('charge2'); word(h.x, h.y - 34, '화끈!', '#ff8a5c', 1); }); } if (I.use === 'buffDef') { Snd.play('drink'); drink(() => { h.buff.def = 3600; Snd.play('charge2'); word(h.x, h.y - 34, '단단!', '#e0c090', 1); }); }
  if (I.use === 'oil') drink(() => { h.oil = { k: id === 'poil' ? 'poison' : 'sleep', n: 12 }; Snd.play('sharp'); burst(h.x, h.y, 10, id === 'poil' ? R.poison : R.pink, 1.5); word(h.x, h.y - 34, I.n, '#e7b5f5'); });
  if (I.use === 'place') { if (G.objs.filter(o => o.own && o.k === id).length > 2) return; h.start('gather', 30, { gt: 'x', fin: () => { spend(id); const o = { id: Net.id + (G.t | 0) + (Math.random() * 99 | 0), k: id, x: h.x + (h.dir === 'side' ? h.face * 15 : 0), y: h.y + (h.dir === 'up' ? -10 : h.dir === 'down' ? 12 : 2) }; placeObj(o, 1); Net.ev(['pl', o.id, id, o.x | 0, o.y | 0]); } }); }
  if (I.use === 'throw') { h.look2(aimAng(h)); h.start('hurt', 20, { kx: 0, ky: 0 }); spend(id); const x = h.x + Math.cos(h.aim) * 66, y = h.y + Math.sin(h.aim) * 52; G.lobs.push({ k: id, own: 1, x0: h.x, y0: h.y - 4, x1: x, y1: y, t: 0, d: 22, h: 26, r: 0 }); Net.ev(['th', id, h.x | 0, h.y | 0, x | 0, y | 0]); Snd.play('swing'); }
  if (I.use === 'smoke') { spend(id); dust(h.x, h.y, 24, ['#fff', '#d3d7e4']); Snd.play('whoosh'); toCamp(); }
}
function placeObj(o, own) { G.objs.push({ ...o, t: 0, own: !!own }); Snd.play('land'); dust(o.x, o.y, 4); }
/* 통폭죽, 톡톡 열매 터뜨리기. 터뜨린 사람이 피해를 준다 */
function detonate(o, mine) {
  if (o.dead) return; o.dead = 1; const big = o.k === 'bigkeg', gim = o.k === 'gim', r = big ? 62 : gim ? 56 : 44; Snd.play('boom'); quake(big ? 11 : 8); freeze(4); fx({ k: 'ring', x: o.x, y: o.y, s: r, life: 18, c: '#ffd166' }); fx({ k: 'boom', x: o.x, y: o.y - 10, s: r * .7, life: 20 }); burst(o.x, o.y, 34, R.ember.concat('#fff'), 4, { up: 1.7 }); dust(o.x, o.y, 14, ['#5d5168', '#8a7f94']);
  if (mine) { Net.ev(['dt', o.id]); for (const m of G.mons) if (hittable(m) && Math.hypot(m.x - o.x, (m.y - o.y) * FLAT) < r + 22) { let b = null, bd = 1e9; for (const q of circles(m)) { const d = Math.hypot(q[1] - o.x, q[2] - o.y) - q[3]; if (d < bd) { bd = d; b = q; } } strikeMon(m, b[0], { fixed: big ? 420 : gim ? 300 : 170, kind: 'blunt', x: b[1], y: b[2], hs: 6, big: 2, top: gim }); } }
  if (Math.hypot(G.me.x - o.x, (G.me.y - o.y) * FLAT) < r) hitMe(big ? 46 : 28, 1, o.x, o.y); for (const q of G.objs) if (q !== o && !q.dead && ['keg', 'bigkeg', 'gim'].includes(q.k) && Math.hypot(q.x - o.x, q.y - o.y) < r) setTimeout(() => detonate(q, mine), 120); if (gim) o.back = 3600;
}

/* ── 채집, 갈무리, 대화 ── */
const NODE = { herb: ['약초', 34], hive: ['벌집', 40], mush: ['버섯', 32], ore: ['광맥', 46], vine: ['덩굴', 36], bone: ['뼈 무더기', 38], fruit: ['폭죽열매', 32], crop: ['텃밭', 36], bug: ['벌레', 28] };
function drawNode(t) { const r = Math.random(); if (t === 'herb') return ['herb', 1 + (r < .4)]; if (t === 'hive') return ['honey', 1 + (r < .45)]; if (t === 'mush') return [r < .5 ? 'mush' : r < .76 ? 'zmush' : 'pmush', 1 + (Math.random() < .4)]; if (t === 'vine') return ['vine', 1 + (r < .35)]; if (t === 'bone') return ['bone', 1 + (r < .3)]; if (t === 'fruit') return ['bfruit', 1 + (r < .5)]; if (t === 'crop') return [r < .5 ? 'grain' : r < .78 ? 'chili' : 'hbean', r < .5 ? 2 : 1]; if (t === 'bug') return [r < .5 ? 'zbug' : 'fbug', 1]; return [roll1(G.field.def.ore), 1]; }
const roll1 = tb => { let s = 0; for (const [, w] of tb) s += w; let r = Math.random() * s; for (const [k, w] of tb) if ((r -= w) < 0) return k; return tb[0][0]; };
function pickup(id, n, x, y) { gain(id, n); if (ITEM[id].use && ITEM[id].max) G.carry[id] = Math.min(ITEM[id].max, (G.carry[id] || 0) + n); G.loot[id] = (G.loot[id] || 0) + n; Snd.play('pick'); UI.got(id, n); fx({ k: 'spr', spr: icon(...ITEM[id].i, false), x, y, z: 18, vz: .7, life: 40 }); if (G.q && G.q.def.type === 'gather' && G.q.def.need[0] === id) { G.q.n = (G.q.n || 0) + n; if (!Net.host) Net.ev(['gt', n]); else if (G.q.n >= G.q.def.need[1] && !G.over) finishQuest(true); } }
function near(h, x, y, r) { return Math.hypot(h.x - x, (h.y - y) * 1.15) < r; }
/* 몬스터는 옆으로 길쭉하다 */
const beside = (h, m) => Math.hypot((h.x - m.x) * .7, (h.y - m.y) * 1.05) < MON[m.kind].rad + 28;
/* 토벌해서 쓰러진 몬스터. 완전히 쓰러진 다음부터 갈무리할 수 있다 */
const carvable = m => m.st === 'dead' && !m.cap && (m.cv ?? 3) > 0 && (m.dk ?? 999) > FALL[1] + 16;
/* 길게 누운 몸은 머리 쪽이든 꼬리 쪽이든 닿기만 하면 된다 */
const atBody = (h, m) => circles(m).some(([, x, , r]) => Math.hypot(Math.max(0, Math.abs(h.x - x) - r), (h.y - m.y) * 1.05) < 44);
/* 지금 E를 누르면 할 일 */
function target(h) {
  if (G.mode === 'village') { let b = null, d = 40; for (const n of NPCS) { const q = Math.hypot(h.x - n.x, h.y - n.y); if (q < d) { d = q; b = { k: 'npc', o: n, n: n.n + '에게 말 걸기', x: n.x, y: n.y - 36 }; } } if (b) return b; for (const s of SPOTS) if (s.r && near(h, s.x, s.y, s.r)) return { k: 'spot', o: s, n: s.id === 'gate' ? '사냥 떠나기' : s.id === 'fire' ? '모닥불 쬐기' : s.n + ' 보기', x: s.x, y: s.y - (s.id === 'gate' ? 84 : s.id === 'board' ? 66 : 44) }; for (const p of G.pals.values()) if (p.map === h.map && near(h, p.x, p.y, 24)) return { k: 'five', o: p, n: p.name + '님과 하이파이브', x: p.x, y: p.y - 40 }; return null; }
  for (const p of G.pals.values()) if (p.map === h.map && p.down && near(h, p.x, p.y, 26)) return { k: 'revive', o: p, n: p.name + '님 일으키기', x: p.x, y: p.y - 26 };
  /* 꼬리 바로 곁이면 꼬리가 먼저 */
  let tl = null, td = 32; for (const s of G.tails) if (s.n > 0 && s.t > TAILF + 10) { const d = Math.hypot(h.x - s.x, (h.y - s.y) * 1.15); if (d < td) { td = d; tl = { k: 'tail', o: s, n: `잘린 꼬리 갈무리하기 (${s.n})`, x: s.x, y: s.y - (s.kind === 'whale' ? 62 : 40) }; } } if (tl && td < 13) return tl;
  for (const m of G.mons) { if (m.st === 'down' && !m.rode && beside(h, m)) return { k: 'ride', o: m, n: '올라타기!', x: m.x, y: m.y - 78 }; if (tl && td < 27) return tl; if (carvable(m) && atBody(h, m)) return { k: 'carve', o: m, n: `갈무리하기 (${m.cv ?? 3})`, x: m.x, y: m.y - 8 + Math.min(...LIE[m.kind].map(c => c[1] - c[2])) * m.scale }; } if (tl) return tl;
  const F = G.field; if (near(h, F.box.x, F.box.y, 26)) return { k: 'box', n: '보급 상자 열기', x: F.box.x, y: F.box.y - 28 }; if (F.traces) for (const t of F.traces) if (!t.got && G.q && G.q.def.mon.length && near(h, t.x, t.y, 22)) return { k: 'trace', o: t, n: '흔적 살피기', x: t.x, y: t.y - 18 };
  let nb = null, nd = 25; for (const n of F.nodes) if (n.n > 0) { const d = Math.hypot(h.x - n.x, h.y - n.y); if (d < nd) { nd = d; nb = n; } } return nb && { k: 'node', o: nb, n: NODE[nb.t][0] + ' 채집', x: nb.x, y: nb.y - 26 };
}
function interact(h) {
  const t = target(h); if (!t) return false; const o = t.o;
  if (t.k === 'npc') { UI.npc(o.id); return true; } if (t.k === 'spot') { UI.spot(o.id); return true; } if (t.k === 'box') { UI.camp(); return true; }
  if (t.k === 'five') { h.look2(Math.atan2(o.y - h.y, o.x - h.x)); h.start('emote', 40); word((h.x + o.x) / 2, h.y - 40, '짝!', '#ffe45e', 1); Snd.play('hi'); burst((h.x + o.x) / 2, h.y, 16, ['#ffd0de', '#ff8fb4', '#ffe45e'], 2, { z: 16 }); Net.ev(['hf', o.id]); return true; }
  if (t.k === 'revive') { h.look2(Math.atan2(o.y - h.y, o.x - h.x)); h.start('revive', 70, { pal: o, fin: () => { Net.ev(['rv', o.id]); Snd.play('heal'); burst(o.x, o.y, 14, R.pink, 1.6); } }); return true; }
  if (t.k === 'ride') { o.rode = 1; h.start('ride', 0, { rm: o, rt: 0, hs: new Set() }); Snd.play('ride'); word(o.x, o.y - seat(o)[1] - 50, '연타!', '#ffe45e', 1); if (Net.host) o.sT = Math.max(o.sT, 190); Net.ev(['rd', o.uid]); return true; }
  if (t.k === 'carve') { h.look2(Math.atan2(o.y - h.y, o.x - h.x)); h.start('carve', 48, { fin: () => { o.cv = (o.cv ?? 3) - 1; const id = roll1(MON[o.kind].carve); pickup(id, 1, h.x, h.y); if (ITEM[id].r > 4) rare(h); } }); return true; }
  if (t.k === 'tail') { h.look2(Math.atan2(o.y - h.y, o.x - h.x)); h.start('carve', 48, { fin: () => carveTail(o, h) }); return true; }
  if (t.k === 'trace') { h.start('gather', 24, { gt: 'x', fin: () => { if (o.got) return; o.got = 1; Net.ev(['tc', o.id]); addTrace(o); } }); return true; }
  if (t.k === 'node') { h.look2(Math.atan2(o.y - h.y, o.x - h.x)); h.start('gather', NODE[o.t][1], { gt: o.t, fin: () => { if (o.n <= 0) return; o.n--; const [id, n] = drawNode(o.t), more = Math.random() < G.stat.S('gather') * .35 ? 1 : 0; pickup(id, n + more, o.x, o.y); if (o.t === 'hive' && Math.random() < .4) G.small.push(newSmall('bee', o.x, o.y - 6, 1)); if (Math.random() < .035) pickup('raw1', 1, o.x, o.y); } }); return true; }
  return false;
}
function rare(h) { Snd.play('gem'); word(h.x, h.y - 44, '귀한 재료!', '#ffe45e', 1); burst(h.x, h.y, 24, ['#ffe45e', '#fff', '#ffb3cd'], 2.4, { z: 16 }); }
function addTrace(o) { if (G.q) { G.q.tr = (G.q.tr || 0) + 1; Snd.play('ok'); burst(o.x, o.y, 8, ['#d9ffb0', '#fff'], 1.4); if (G.q.tr === 3) UI.toast('민들레 홀씨가 냄새를 기억했어요. 이제 몬스터에게 데려다 줄 거예요.'); else if (G.q.tr < 3) UI.toast(`흔적을 찾았어요. ${3 - G.q.tr}개만 더 찾으면 홀씨가 길을 알려줘요.`); } }

/* ── 작은 동물 (각자 따로) ── */
const newSmall = (t, x, y, mad) => ({ t, x, y, z: t === 'bee' ? 12 : 0, face: 1, hp: t === 'sheep' ? 2 : 1, st: mad ? 'mad' : '', w: rnd(60, 200), vx: 0, vy: 0, n: rnd(99) | 0 });
function updSmall() {
  const h = G.me; for (const s of G.small) {
    s.n++; if (s.calm > 0) s.calm--; const d = Math.hypot(h.x - s.x, h.y - s.y); if (d > 420) continue;
    if (s.t === 'bee') { s.z = 13 + Math.sin(s.n * .12) * 3; if (s.st === 'dash') { G.field.move(s, s.vx, s.vy, 3); if (d < 10 && !G.menu) { if (hitMe(6, 0, s.x, s.y)) { s.st = ''; s.calm = 480; } } if (--s.w <= 0) { s.st = 'mad'; s.w = 70; } } else if (d < (s.st === 'mad' ? 150 : 50) && !(s.calm > 0) && !(G.fightT > 240) && G.mode === 'field' && !['down', 'ride'].includes(h.act)) { s.st = 'mad'; const a = Math.atan2(h.y - s.y, h.x - s.x); if (d > 40) G.field.move(s, Math.cos(a) * .95, Math.sin(a) * .95, 3); s.face = h.x > s.x ? 1 : -1; if (--s.w <= 0 && d < 70) { s.st = 'dash'; s.vx = Math.cos(a) * 2.5; s.vy = Math.sin(a) * 2.5; s.w = 26; Snd.play('spit'); } } else { s.st = ''; if (--s.w <= 0) { const a = rnd(TAU); s.vx = Math.cos(a) * .4; s.vy = Math.sin(a) * .4; s.w = rnd(50, 140); } G.field.move(s, s.vx, s.vy, 3); if (s.vx) s.face = s.vx > 0 ? 1 : -1; } }
    else { if (s.st === 'run') { const a = Math.atan2(s.y - h.y, s.x - h.x); G.field.move(s, Math.cos(a) * 1.9, Math.sin(a) * 1.9, 6); s.face = Math.cos(a) > 0 ? 1 : -1; if (--s.w <= 0) s.st = ''; s.mv = 1; } else { if (--s.w <= 0) { const a = rnd(TAU), go = rnd() < .5; s.vx = go ? Math.cos(a) * .35 : 0; s.vy = go ? Math.sin(a) * .35 : 0; s.w = rnd(70, 200); } G.field.move(s, s.vx, s.vy, 6); s.mv = s.vx ? 1 : 0; if (s.vx) s.face = s.vx > 0 ? 1 : -1; } }
  }
  G.small = G.small.filter(s => !s.dead);
}
function hitSmall(s, a) { Snd.play('cut'); freeze(2); if (s.t === 'bee') { s.dead = 1; burst(s.x, s.y, 9, R.gold.concat('#fff'), 1.8, { z: s.z }); if (rnd() < .75) pickup('sting', 1, s.x, s.y); if (rnd() < .3) pickup('honey', 1, s.x, s.y); } else { if (s.hp > 0) { s.hp--; burst(s.x, s.y, 8, R.cloud, 1.8, { z: 10 }); if (s.hp === 0) { pickup('wool', 1 + (rnd() < .4), s.x, s.y); word(s.x, s.y - 26, '음메?!', '#fff'); } } s.st = 'run'; s.w = 150; G.field.move(s, Math.cos(a) * 7, Math.sin(a) * 6, 6); } }

/* ── 짝꿍 콩이 ── */
class Bean {
  constructor(x, y, owner) { Object.assign(this, { x, y, z: 0, face: 1, t: 0, cd: 80, heal: 600, st: '', sT: 0, owner, mv: 0, say: null }); }
  update() {
    const h = this.owner, mine = h === G.me; this.t++; if (this.say && --this.say.t <= 0) this.say = null; if (this.sT > 0) this.sT--; this.mv = 0; let tx = h.x - (h.face || 1) * 20, ty = h.y + 8, sp = 1.5; const m = mine && G.mode === 'field' && nearMon(h.x, h.y, 170);
    if (this.st === 'ko') { if (this.sT <= 0) { this.st = ''; dust(this.x, this.y, 4); } return; }
    if (this.st === 'hop') { const k = 1 - this.sT / 22; this.z = Math.sin(k * Math.PI) * 20; this.x += this.vx; this.y += this.vy; if (this.sT <= 0) { this.st = ''; this.z = 0; if (this.tm && hittable(this.tm)) { let b = null, bd = 1e9; for (const q of circles(this.tm)) { const d = Math.hypot(q[1] - this.x, q[2] - this.y + 8) - q[3]; if (d < bd) { bd = d; b = q; } } if (bd < 22) strikeMon(this.tm, b[0], { fixed: Math.round(G.stat.atk * .09), kind: 'blunt', x: b[1], y: b[2], hs: 0, bean: 1 }); } } return; }
    if (mine) { if (this.heal > 0) this.heal--; if (G.mode === 'field' && this.heal <= 0 && h.hp < G.stat.hp * .55 && h.act !== 'down') { this.heal = G.stat.has('snail', 2) ? 1500 : 2500; this.say = { e: 'heart', t: 90 }; Snd.play('bell'); G.lobs.push({ k: 'love', own: 1, x0: this.x, y0: this.y - 6, x1: h.x, y1: h.y, t: 0, d: 24, h: 24, r: 0 }); } }
    if (m && m.st !== 'calm' && m.st !== 'travel' && m.st !== 'sleep' && h.act !== 'down') { tx = m.x + (this.x > m.x ? 1 : -1) * 34; ty = m.y + 9; sp = 1.75; if (this.cd > 0) this.cd--; if (Math.hypot(this.x - m.x, this.y - m.y) < 50 && this.cd <= 0) { this.cd = 150; this.st = 'hop'; this.sT = 22; this.tm = m; this.vx = clamp((m.x - this.x) / 30, -1, 1); this.vy = clamp((m.y - this.y) / 30, -1, 1); return; } }
    const dx = tx - this.x, dy = ty - this.y, d = Math.hypot(dx, dy); if (Math.hypot(h.x - this.x, h.y - this.y) > 260) { this.x = h.x - 14; this.y = h.y + 4; dust(this.x, this.y, 5); return; } if (d > 7) { const v = Math.min(d * .12, sp + (d > 70 ? 1.1 : 0)); this.x += dx / d * v; this.y += dy / d * v; this.mv = v; this.face = dx > 0 ? 1 : -1; }
  }
  hit() { if (this.st === 'ko') return; this.st = 'ko'; this.sT = 260; this.z = 0; burst(this.x, this.y, 8, R.bean, 2); }
}
