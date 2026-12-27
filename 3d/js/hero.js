/* 사냥꾼: 조작을 읽어 움직이고 때린다. 자세는 body.js 가 만든다. 시간은 1/60초, 길이는 미터 */
import { G, S, FX, SND, NET, V, PI, clamp, rnd, angDiff, wrap, turnTo, dirTo, ease, smooth } from './core.js';
import { In } from './input.js'; import { animate, blade } from './body.js'; import { PLAN, toil } from './gather.js'; import { strikeMon, hitSmall, detonate, interact, target, toWork, useItem, dummy, faintDone, sayMe, heal, hittable, nearMon, KEGS } from './fight.js'; import { SHARP, WTYPE } from './data.js'; import { sharpLv } from './rules.js'; import { ride } from './saddle.js';
const DT = 1 / 60;
/* w 준비, a 타격, r 회수, mv 위력, step 내딛는 거리, hs 멈칫, slam 땅을 울리는 반지름 */
export const MOVES = {
  sword: {
    a1: { w: 8, a: 7, r: 10, mv: .45, step: .6, next: 'a2', hs: 3, snd: 'swing' }, a2: { w: 8, a: 6, r: 11, mv: .48, step: .6, next: 'a3', hs: 3, snd: 'swing' },
    a3: { w: 15, a: 9, r: 21, mv: 1.04, step: 1.4, next: 'a1', hs: 7, snd: 'heavy', big: 1 }, dash: { w: 6, a: 8, r: 13, mv: .72, step: 2.3, next: 'a2', hs: 5, snd: 'heavy' },
    counter: { w: 4, a: 9, r: 18, mv: 2.2, step: 1.2, next: 'a2', hs: 11, snd: 'heavy', big: 2 },
  },
  hammer: {
    a1: { w: 15, a: 7, r: 15, mv: .66, step: .6, next: 'a2', hs: 6, snd: 'heavy' }, a2: { w: 14, a: 8, r: 16, mv: .7, step: .6, next: 'a3', hs: 6, snd: 'heavy' },
    a3: { w: 24, a: 7, r: 28, mv: 1.52, step: .8, slam: 1.9, next: 'a1', hs: 12, snd: 'heavy', big: 2 }, dash: { w: 11, a: 8, r: 17, mv: .86, step: 1.9, next: 'a2', hs: 6, snd: 'heavy' },
    c1: { w: 6, a: 8, r: 15, mv: .76, step: 1, next: 'a2', hs: 6, snd: 'heavy' }, c2: { w: 9, a: 9, r: 21, mv: 1.28, step: 1.5, next: 'a3', hs: 9, snd: 'heavy', big: 1 },
    c3: { w: 19, a: 8, r: 33, mv: 2.3, step: 2.7, leap: 1.25, slam: 2.8, next: 'a1', hs: 15, snd: 'heavy', big: 3 },
  },
};
export class Hunter {
  constructor(o) {
    Object.assign(this, { x: 0, y: 0, z: 0, px: 0, py: 0, pz: 0, ry: 0, aim: 0, pit: 0, vx: 0, vz: 0, up: 0, act: '', at: 0, ad: 0, actN: 0, atkN: 0, m: null, mn: '', lv: 0, lvT: 0, wt: 'sword', wid: 'w1', drawn: false, sw: 0, swN: 20, hp: 100, sta: 100, staMax: 100, red: 100, inv: 0, hs: new Set(), next: '', nextT: 0, bad: {}, buff: {}, ctr: 0, zeal: 0, oil: null, sharp: 60, down: 0, say: null, t: 0, runT: 0, calmT: 0, life: rnd(9), vs: 0, ph: 0, strafe: 0, limpK: 0, happy: 0, kx: 0, kz: 0, name: '', aimP: V(), b0: V(), b1: V(), c0: V(), c1: V(), bOn: 0, wet: 0 }, o);
  }
  start(a, d = 0, o) { this.act = a; this.at = 0; this.ad = d; this.actN++; if (o) Object.assign(this, o); }
  end() { this.act = ''; this.at = 0; this.up = 0; this.fin = null; }
  put(x, z, ry) { this.x = this.px = x; this.z = this.pz = z; this.y = this.py = G.area ? G.area.h(x, z) : 0; if (ry !== undefined) { this.ry = ry; this.ryv = ry; } this.vx = this.vz = 0; this.up = 0; }
}
/* 무기를 꺼내고 넣기 */
export const unsheathe = h => { h.calmT = 0; if (h.drawn) return; h.drawn = true; h.sw = 9; h.swN = 18; h.swD = 1; SND.play('draw', h); };
export const sheathe = h => { if (!h.drawn) return; h.drawn = false; h.sw = h.swN = 22; h.swD = 0; h.setl = null; SND.play('sheath', h); };
export const wantDir = () => { const [ix, iy] = In.move(); return ix || iy ? wrap(G.cam.yaw - Math.atan2(ix, iy)) : null; };
const byMouse = () => !In.touch && (In.lock || In.mouse > 0);
/* 몸 겉면까지 가장 가까운 부위 */
export function nearPart(m, x, y, z, w = null) { let b = null, bd = 1e9; for (const q of m.hits) { const d = Math.hypot(q.x - x, q.y - y, q.z - z) - q.r - (w ? w(q) : 0); if (d < bd) { bd = d; b = q; } } return b && { q: b, d: bd }; }
/* 가까이서 휘두를 방향: 겨눈 몬스터, 가려는 쪽, 가장 가까운 몬스터 순서 */
export function aimDir(h) {
  const L = G.cam.lock; if (L && hittable(L) && Math.hypot(L.x - h.x, L.z - h.z) < 14) { const p = nearPart(L, h.x, h.y + 1.2, h.z, q => q.id === 'head' ? .7 : 0); if (p) return dirTo(h, p.q); }
  const want = wantDir(), m = nearMon(h.x, h.z, 7.5); let a = null; if (m) { const p = nearPart(m, h.x, h.y + 1.2, h.z, q => q.id === 'head' ? .7 : 0); if (p && p.d < 5) a = dirTo(h, p.q); }
  if (want !== null) return a !== null && Math.abs(angDiff(want, a)) < .95 ? a : want; if (a !== null) return a; const s = G.small.find(s => Math.hypot(s.x - h.x, s.z - h.z) < 3.2); if (s) return dirTo(h, s); if (G.mode === 'village' && G.dummy && Math.hypot(G.dummy.x - h.x, G.dummy.z - h.z) < 4) return dirTo(h, G.dummy); return byMouse() ? G.cam.yaw : h.ry;
}
const o = V(), d = V(), p = V(), n1 = V();
/* 활: 마우스면 화면 한가운데, 아니면 화살이 잘 드는 곳을 골라 겨눈다 */
export function aimBow(h) {
  const P = h.aimP, ey = h.y + 1.36; let ok = 0; const L = G.cam.lock, auto = !byMouse() || L && G.cam.free < 1;
  if (auto) { const m = L && hittable(L) ? L : nearMon(h.x, h.z, 34); if (m) { const b = nearPart(m, h.x, ey, h.z, q => (m.hz?.(q.id, 2) ?? .5) * 5); if (b) { const t = Math.hypot(b.q.x - h.x, b.q.z - h.z) / 60; P.set(b.q.x + (m.vx || 0) * t, b.q.y, b.q.z + (m.vz || 0) * t); ok = 1; } } else { const s = G.small.find(s => Math.hypot(s.x - h.x, s.z - h.z) < 12); if (s) { P.set(s.x, s.y + (s.up || .5), s.z); ok = 1; } else if (G.mode === 'village' && G.dummy && Math.hypot(G.dummy.x - h.x, G.dummy.z - h.z) < 16) { P.set(G.dummy.x, h.y + 1.3, G.dummy.z); ok = 1; } } }
  if (!ok) {
    const c = G.cam.cam; o.copy(c.position); c.getWorldDirection(d); if (!byMouse() && !L) { const w = wantDir(); d.set(Math.sin(w ?? h.ry), -.02, Math.cos(w ?? h.ry)); o.set(h.x, ey, h.z); } let T = 70, k = null; const near = (h.x - o.x) * d.x + (h.y + 1.4 - o.y) * d.y + (h.z - o.z) * d.z;
    for (let s = Math.max(1, near); s < 70; s += .8) if (o.y + d.y * s < G.land.h(o.x + d.x * s, o.z + d.z * s)) { T = s; break; }
    for (const m of G.mons) if (hittable(m)) for (const q of m.hits) { const s = (q.x - o.x) * d.x + (q.y - o.y) * d.y + (q.z - o.z) * d.z; if (s < near || s - q.r > T) continue; p.copy(o).addScaledVector(d, s); const e = Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z); if (e < q.r + .35) { const s1 = s - Math.sqrt(Math.max(0, q.r * q.r - e * e)); if (s1 < T) { T = s1; k = e > q.r ? q : null; } } }
    P.copy(o).addScaledVector(d, T); if (k) { n1.set(P.x - k.x, P.y - k.y, P.z - k.z).setLength(k.r * .9); P.set(k.x + n1.x, k.y + n1.y, k.z + n1.z); }
  }
  h.aim = Math.atan2(P.x - h.x, P.z - h.z); h.pit = Math.atan2(P.y - ey, Math.hypot(P.x - h.x, P.z - h.z)); return h.aim;
}
/* ── 매 순간의 나 ── */
export function updMe() {
  const h = G.me, st = G.stat, F = G.area, S1 = st.S, field = G.mode === 'field'; h.t++; h.px = h.x; h.py = h.y; h.pz = h.z; for (const k of ['inv', 'nextT', 'ctr', 'zeal', 'happy']) if (h[k] > 0) h[k]--; for (const k in h.bad) if (--h.bad[k] <= 0) delete h.bad[k]; for (const k in h.buff) if (--h.buff[k] <= 0) delete h.buff[k]; if (h.say && --h.say.t <= 0) h.say = null;
  if (field && h.act !== 'down') { if (h.t % 420 === 0 && h.staMax > 55) h.staMax -= 1.5; if (h.bad.pois && h.t % 24 === 0) { h.hp = Math.max(1, h.hp - 1); h.red = Math.max(h.hp, h.red - 1); FX.bubble(h.x, h.y + 1.3, h.z, '#bd74db'); } if (h.hp < h.red && h.t % 34 === 0) h.hp++; if (st.has('snail', 4) && h.t % 90 === 0) heal(1, 1); }
  const [ix, iy] = In.move(), mag = Math.hypot(ix, iy), want = wantDir(), can = !G.menu && !G.talk, run0 = (In.down('run') || In.touch && mag > .93) && want !== null; let regen = .44 * (h.bad.wet ? .5 : 1), tv = 0, strafe = 0, face = null, rate = 12, brake = 13; const deep = F.land.water > -50 ? clamp((F.land.water - F.h(h.x, h.z)) / .5) : 0, slow = (h.bad.slow ? .62 : 1) * (h.bad.cold ? .8 : 1) * (1 - .3 * deep); h.wet = deep;
  const go = (v, side) => { if (want === null) return; tv = v * slow * Math.min(1, mag * 1.1); strafe = side; if (!side) face = want; }; const roll2 = () => { if (!In.has('roll')) return false; h.end(); return roll(h, want); };
  h.at++;
  switch (h.act) {
    case '': {
      if (!can) break; const run = run0 && h.sta > 0 && !h.tired; if (run && field) { const f = G.fightT > 0 ? .17 : .045; regen = 0; h.sta -= f * (1 - .15 * S1('run')); if (h.sta <= 0) { h.sta = 0; h.tired = 1; } } if (h.tired && h.sta > 28) h.tired = 0;
      go(run ? 7 : h.tired ? 2.5 : h.drawn ? h.wt === 'hammer' ? 3.6 : 4.3 : 4.7); h.runT = run ? h.runT + 1 : 0; h.calmT = G.fightT > 0 ? 0 : h.calmT + 1; if (h.drawn && (h.runT > 34 || h.calmT > 420)) sheathe(h); actions(h, want); break;
    }
    case 'atk': {
      const m = h.m; regen = .2; if (h.at <= m.w) { if (h.at < 7) { const a = aimDir(h); h.aim = Math.abs(angDiff(h.aim, a)) < 1.2 || h.at < 3 ? a : h.aim; } face = h.aim; rate = 24; } const e = m.w + m.a * .7, k = m.step * (smooth(2, e, h.at) - smooth(2, e, h.at - 1)) * (slow < 1 ? .8 : 1); if (k > 0) F.move(h, Math.sin(h.aim) * k, Math.cos(h.aim) * k, .38);
      if (m.leap) h.up = Math.sin(clamp((h.at - 2) / (m.w + 1)) * PI) * m.leap; if (h.at === m.w - 1) { SND.play(m.snd, h); FX.swish(h, m); } if (m.slam && h.at === m.w + Math.round(m.a * .55)) slam(h, m);
      if (h.at > m.w + m.a) { if (roll2()) break; if (h.at > m.w + m.a + m.r * .3 && In.take('atk')) { swingStart(h, m.next); break; } if (h.at > m.w + m.a + m.r * .4 && In.down('sp')) { if (h.wt === 'hammer') { h.start('charge', 0, { lv: 0 }); break; } h.start('guard', 0); break; } }
      if (h.at >= m.w + m.a + m.r) { h.next = m.next; h.nextT = 24; h.act = ''; h.at = 0; } break;
    }
    case 'roll': {
      const k = h.at / h.ad, v = (1 - k * .75) * 14.6 * (slow < 1 ? .85 : 1); F.move(h, Math.sin(h.aim) * v * DT, Math.cos(h.aim) * v * DT, .38); face = h.aim; rate = 30; regen = 0; if (h.at === 8 || h.at === 14) FX.dust(h.x, h.y, h.z, 3);
      if (h.at >= h.ad - 7 && In.has('atk') && h.wt !== 'bow') { In.take('atk'); swingStart(h, 'dash'); break; } if (h.at >= h.ad) { h.end(); h.vx = Math.sin(h.aim) * 3.4; h.vz = Math.cos(h.aim) * 3.4; if (st.has('owl', 2)) h.buff.owl = 180; } break;
    }
    case 'charge': {
      regen = 0; const f = 1 - .12 * S1('charge'); h.sta -= .2 * (1 - .15 * S1('run')); go(3.2); if (want === null) { face = aimDir(h); rate = 7; } const lv = h.at > 104 * f ? 3 : h.at > 60 * f ? 2 : h.at > 25 * f ? 1 : 0; if (lv > h.lv) { h.lv = lv; h.lvT = h.at; SND.play('charge' + lv, h); FX.charge(h, lv); }
      if (roll2()) break; if (!In.down('sp') || h.sta <= 0 || !can) { if (h.sta <= 0) h.sta = 0; swingStart(h, h.lv ? 'c' + h.lv : 'a1'); } break;
    }
    case 'guard': { regen = .12; face = aimDir(h); rate = 10; go(1.9, 1); if (In.take('atk')) { swingStart(h, h.ctr > 0 ? 'counter' : 'a1'); break; } if (roll2()) break; if (!In.down('sp') || !can) { h.end(); } break; }
    case 'draw': {
      regen = 0; h.sta -= .07 * (1 - .15 * S1('run')); face = aimBow(h); rate = 16; go(2.2, 1); const f = 1 - .12 * S1('charge'), lv = h.at > 64 * f ? 3 : h.at > 36 * f ? 2 : h.at > 12 * f ? 1 : 0; if (lv > h.lv) { h.lv = lv; SND.play(lv > 1 ? 'charge' + lv : 'pull', h); if (lv > 1) FX.charge(h, lv); }
      if (roll2()) break; if (In.take('sp') && h.sta > 18) { rain(h); break; } if ((!In.down('atk') || h.sta <= 0) && h.at > 11) shoot(h); break;
    }
    case 'shoot': face = h.aim; rate = 16; go(1.6, 1); if (h.at > 8 && roll2()) break; if (h.at >= h.ad) h.end(); break;
    case 'rain': face = h.aim; rate = 12; if (h.at === 16) { SND.play('shoot', h); G.areas.push({ k: 'rain', x: h.tx, z: h.tz, y: F.h(h.tx, h.tz), r: 2.7, t: 0, life: 118, own: 1 }); FX.volley(h); NET.ev?.(['ra', h.tx, h.tz]); } if (h.at >= h.ad) h.end(); break;
    /* 캘 곳, 갈무리할 곳으로 바짝 다가선다 */
    case 'near': {
      const dx = h.nx - h.x, dz = h.nz - h.z, d = Math.hypot(dx, dz), v = d > .02 ? Math.min(4.3, .5 + d * 10) * slow / d : 0; face = h.faceTo; rate = 13; brake = 0; strafe = 0; const k = ease(18, DT); h.vx += (dx * v - h.vx) * k; h.vz += (dz * v - h.vz) * k; if (roll2()) break; if ((d < .09 && Math.abs(angDiff(h.ry, face)) < .16 || h.at >= h.ad) && h.at > (h.sw > 0 ? 12 : 2)) { h.vx = h.vz = 0; toWork(h); } break;
    }
    case 'gather': case 'carve': case 'revive': {
      const L = PLAN[h.gt]; face = h.faceTo; rate = 13; if (h.nx !== undefined && h.at < 16) { const k = .22; F.move(h, (h.nx - h.x) * k, (h.nz - h.z) * k, .3); } if (h.act === 'revive' && !(h.pal && h.pal.down)) { h.end(); break; } toil(h, h.at - 1, h.at); if (h.at === L.fa) { const f = h.fin; h.fin = null; f?.(); if (!(h.act === 'gather' || h.act === 'carve')) break; } if (h.at > 5 && roll2()) break;
      /* 손에 넣은 다음에는 언제든 다른 일로 넘어갈 수 있고, E 를 누르고 있으면 남은 것을 이어서 캔다 */
      if (h.at >= L.out && can) { const e = In.take('act'); if (e || In.down('act')) { const t = target(h), n = h.actN; if (t && (e || t.k === 'node' && t.o.t === h.gt || (t.k === 'carve' || t.k === 'tail') && h.act === 'carve')) { interact(h, t); if (h.actN === n) h.end(); break; } } if (want !== null || In.has('atk') || In.has('sp') || In.has('item')) { h.end(); go(4.7); actions(h, want); break; } } if (h.at >= h.ad) h.end(); break;
    }
    case 'drink': case 'whet': {
      if (h.act === 'drink') go(2.3); else if (h.faceTo !== undefined) { face = h.faceTo; rate = 9; } if (h.act === 'whet' && h.at > 20 && h.at % 15 === 8) { SND.play('whet', h); FX.sparks(h.x + Math.sin(h.ry) * .45, h.y + .55, h.z + Math.cos(h.ry) * .45, 6, '#ffd98a'); }
      if (h.at > 6 && roll2()) break; if (h.at >= h.ad) { const f = h.fin; h.end(); f?.(); } break;
    }
    case 'throw': face = h.aim; rate = 18; if (h.at === Math.round(h.ad * .32)) h.fin?.(); if (h.at >= h.ad) h.end(); break;
    case 'hurt': case 'cover': if (h.kx || h.kz) { F.move(h, h.kx * DT, h.kz * DT, .38); h.kx *= .86; h.kz *= .86; } if (h.at >= h.ad) h.end(); break;
    case 'lie': F.move(h, h.kx * DT, h.kz * DT, .38); h.kx *= .9; h.kz *= .9; h.up = Math.max(0, Math.sin(Math.min(1, h.at / 18) * PI) * .75); if (h.at === 17) { SND.play('land', h); FX.dust(h.x, h.y, h.z, 7); } if (h.at > 30 && In.has('roll') && h.at < h.ad - 27) { In.take('roll'); h.at = h.ad - 27; } if (h.at >= h.ad) { h.end(); h.inv = Math.max(h.inv, 34); } break;
    case 'ride': ride(h); regen = .1; break;
    case 'down': faintDone(h); break;
    case 'emote': if (h.at >= h.ad || want !== null || In.has('atk') || In.has('roll')) h.end(); break;
    case 'sit': { const q = h.seat; if (q) { const k = ease(7, DT); h.x += (q.x - h.x) * k; h.z += (q.z - h.z) * k; } if (h.at > 12 && (want !== null || In.has('atk') || In.has('roll') || In.has('act'))) { In.take('act'); h.end(); if (q) { h.x = q.out.x; h.z = q.out.z; } h.seat = null; } break; }
  }
  if (h.act !== 'draw' && h.act !== 'charge' && h.act !== 'atk' && h.act !== 'shoot') h.lv = 0;
  /* 몸을 돌리고, 바라보는 쪽으로 속도가 붙는다 */
  if (h.act !== 'ride') {
    if (face !== null) { const q = angDiff(h.ry, face), s = q * ease(rate, DT) * 1.25, m = rate * DT; h.ry = wrap(h.ry + (Math.abs(q) < .01 ? q : clamp(s, -m, m))); } const q = strafe || want === null ? 0 : angDiff(h.ry, want), dir = strafe ? want : h.ry, v = tv * (strafe ? 1 : clamp(Math.cos(q) * .7 + .3, .15, 1)), k = ease(tv ? 10 : brake, DT), tx = tv ? Math.sin(dir) * v : 0, tz = tv ? Math.cos(dir) * v : 0; h.vx += (tx - h.vx) * k; h.vz += (tz - h.vz) * k; if (!tv && Math.hypot(h.vx, h.vz) < .05) h.vx = h.vz = 0;
    if (h.vx || h.vz) { const x = h.x, z = h.z; if (F.move(h, h.vx * DT, h.vz * DT, .38)) { h.vx += ((h.x - x) / DT - h.vx) * .5; h.vz += ((h.z - z) / DT - h.vz) * .5; } }
    /* 몬스터 몸은 뚫고 지나갈 수 없다 */
    if (h.act !== 'down') for (const m of G.mons) if (m.st === 'dead') { if (h.act !== 'carve' && !(h.act === 'near' && h.go?.act === 'carve')) around(h, m, tv ? want : null); } else if (!(m.up > 1.6) && !m.ghost) for (const c of m.discs || []) { const r = c.r + .34, dx = h.x - c.x, dz = h.z - c.z, e = Math.hypot(dx, dz); if (e < r && e > .01 && c.y0 < h.y + 1.5) { const q = Math.min(.16, r - e); F.move(h, dx / e * q, dz / e * q, .38); } }
    const gy = F.h(h.x, h.z); h.y += (gy - h.y) * ease(Math.abs(gy - h.y) > .5 ? 26 : 18, DT); if (h.y < gy - .12) h.y = gy - .12;
  }
  if (field) h.sta = clamp(h.sta + regen, 0, h.staMax); else { h.sta = h.staMax = st.sta; h.hp = h.red = st.hp; }
}
/* 아무 동작도 하지 않을 때 누른 것 처리 */
function actions(h, want) {
  const field = G.mode === 'field'; if (In.has('roll') && roll(h, want)) return; if (In.take('act') && interact(h)) return;
  if (h.wt === 'bow') { if (In.down('atk') || In.has('atk')) { In.take('atk'); unsheathe(h); h.start('draw', 0, { lv: 0 }); return; } if (In.take('sp')) { if (h.sta > 18) { unsheathe(h); rain(h); } else SND.play('no'); return; } }
  else { if (In.take('atk')) { swingStart(h, h.nextT > 0 && h.next ? h.next : h.runT > 12 ? 'dash' : 'a1'); return; } if (In.down('sp')) { In.take('sp'); unsheathe(h); if (h.wt === 'hammer') { if (h.sta > 6) h.start('charge', 0, { lv: 0 }); } else h.start('guard', 0); return; } }
  if (In.take('whet')) { if (h.wt === 'bow') sayMe('활은 갈지 않아도 돼요'); else if (h.sharp >= G.stat.sharpMax) sayMe('날이 이미 가장 날카로워요'); else h.start('whet', Math.round(112 * (1 - .3 * G.stat.S('whet')) * (G.stat.has('iron', 2) ? .75 : 1)), { faceTo: undefined, fin: () => { h.sharp = G.stat.sharpMax; SND.play('sharp', h); FX.shine(h, SHARP[sharpLv()].c); sayMe('번쩍!', '#ffe9a0'); } }); return; }
  if (field && In.take('item')) useItem(h);
}
export function roll(h, want) {
  In.take('roll'); if (S.v) S.v.tut |= 2; const cost = 20 * (1 - .1 * G.stat.S('roll')); if (h.sta < 8 || h.tired) { SND.play('no'); return false; } if (G.mode === 'field') h.sta = Math.max(0, h.sta - cost); h.aim = want ?? h.ry; h.start('roll', 28, { just: 0 }); h.vx = h.vz = 0; for (const k of ['cold', 'wet', 'slow']) if (h.bad[k]) h.bad[k] = Math.max(1, h.bad[k] - 140); SND.play('roll', h); FX.dust(h.x, h.y, h.z, 4); return true;
}
export function swingStart(h, n) { const m = MOVES[h.wt][n] || MOVES[h.wt].a1; unsheathe(h); h.aim = aimDir(h); h.start('atk', m.w + m.a + m.r, { m, mn: MOVES[h.wt][n] ? n : 'a1', hs: new Set(), bOn: 0, lv: n[0] === 'c' ? +n[1] || 0 : 0 }); h.atkN++; h.up = 0; if (n === 'counter') h.ctr = 0; }
const ARROW = 64;
export function shoot(h) {
  const lv = Math.max(1, h.lv), n = [0, 2, 3, 4][lv], mv = [0, .2, .31, .44][lv]; aimBow(h); h.start('shoot', 15, { lv }); SND.play('shoot', h); const ey = h.y + 1.36, D = h.aimP.distanceTo(p.set(h.x, ey, h.z)), V0 = ARROW + lv * 6, t = D / V0; for (let i = 0; i < n; i++) { const a = h.aim + (i - (n - 1) / 2) * .042, e = h.pit, c = Math.cos(e); G.shots.push({ k: 'arrow', own: 1, x: h.x + Math.sin(a) * .7, y: ey + Math.sin(e) * .7, z: h.z + Math.cos(a) * .7, vx: Math.sin(a) * c * V0, vy: Math.sin(e) * V0 + 3 * Math.min(t, .6), vz: Math.cos(a) * c * V0, g: 6, t: 0, life: 66, mv, lv, d: 0 }); }
  if (lv > 2) G.cam.shake(.16); FX.twang(h, lv); NET.ev?.(['ar', h.x, h.z, h.aim, h.pit, n, lv]);
}
function rain(h) { aimBow(h); h.sta -= 24; let x = h.aimP.x, z = h.aimP.z; if (!byMouse()) { const m = nearMon(h.x, h.z, 30); if (m) { x = m.x; z = m.z; } } const e = Math.hypot(x - h.x, z - h.z), q = clamp(e, 4, 26) / Math.max(e, .1); x = h.x + (x - h.x) * q; z = h.z + (z - h.z) * q; h.start('rain', 36, { tx: x, tz: z }); }
/* ── 휘두르기 판정: 날이 지나간 자리와 몬스터 몸의 공들을 견준다 ── */
const a0 = V(), b0 = V(), q0 = V();
export function sweep(h) {
  if (h.act !== 'atk' || h.wt === 'bow' || !h.body) { h.bOn = 0; return; } const m = h.m; if (h.at < m.w - 1 || h.at > m.w + m.a) { h.bOn = 0; return; } if (!blade(h, h.b0, h.b1)) return; const ham = h.wt === 'hammer'; h.b1.addScaledVector(q0.subVectors(h.b1, h.b0), ham ? .55 : .5); if (!h.bOn) { h.c0.copy(h.b0); h.c1.copy(h.b1); h.bOn = 1; if (h.at < m.w) return; }
  if (h !== G.me) { h.c0.copy(h.b0); h.c1.copy(h.b1); return; } const R = ham ? .58 : .44, last = h.at === m.w + m.a; const pts = ham ? [0, .5, 1] : [.1, .4, .7, 1];
  const touch = (x, y, z, r) => { let bd = 1e9; for (let s = 1; s <= 4; s++) { a0.lerpVectors(h.c0, h.b0, s / 4); b0.lerpVectors(h.c1, h.b1, s / 4); for (const u of pts) { q0.lerpVectors(a0, b0, u); const e = Math.hypot(q0.x - x, q0.y - y, q0.z - z) - r; if (e < bd) { bd = e; p.copy(q0); } } } return bd; };
  /* 날이 스치지 않았어도 바로 앞에 붙어 있으면 맞은 것으로 친다 */
  const front = (q, reach) => { const dx = q.x - h.x, dz = q.z - h.z, e = Math.hypot(dx, dz) - q.r; return e < reach && q.y - q.r < h.y + 2.7 && q.y + q.r > h.y - .3 && (e < .1 || Math.abs(angDiff(h.aim, Math.atan2(dx, dz))) < .8 + Math.asin(Math.min(1, q.r / Math.max(q.r, e + q.r)))); };
  for (const t of G.mons) {
    if (!hittable(t) || h.hs.has(t)) continue; let b = null, bd = R; for (const q of t.hits) { const e = touch(q.x, q.y, q.z, q.r) - (q.id === 'head' ? .1 : 0); if (e < bd) { bd = e; b = q; o.copy(p); } } if (!b && last) { const e = nearPart(t, h.x + Math.sin(h.aim) * .8, h.y + 1.1, h.z + Math.cos(h.aim) * .8); if (e && front(e.q, ham ? 1.75 : 1.55)) b = e.q; }
    if (b) { h.hs.add(t); d.set(h.x - b.x, h.y + 1.25 - b.y, h.z - b.z).setLength(b.r * .92); strikeMon(t, b.id, { mv: m.mv, kind: WTYPE[h.wt].kind, x: b.x + d.x, y: b.y + d.y, z: b.z + d.z, hs: m.hs, big: m.big, stun: ham ? m.mv * 25 : m.mv * 5 }); }
  }
  for (const q of G.small) if (!h.hs.has(q) && (touch(q.x, q.y + (q.up || .5), q.z, .55) < R || last && Math.hypot(q.x - h.x, q.z - h.z) < 2 && Math.abs(angDiff(h.aim, dirTo(h, q))) < 1)) { h.hs.add(q); hitSmall(q, h.aim); }
  for (const g of G.objs) if (KEGS[g.k] && !g.dead && g.t > 8 && (touch(g.x, g.y + .5, g.z, .55) < R || last && Math.hypot(g.x - h.x, g.z - h.z) < 2 && Math.abs(angDiff(h.aim, dirTo(h, g))) < 1)) detonate(g, 1);
  if (G.mode === 'village' && G.dummy && !h.hs.has('d') && (touch(G.dummy.x, G.dummy.y + 1.2, G.dummy.z, .5) < R || last && Math.hypot(G.dummy.x - h.x, G.dummy.z - h.z) < 2.3)) { h.hs.add('d'); dummy(m); }
  h.c0.copy(h.b0); h.c1.copy(h.b1);
}
/* 망치로 땅을 내리찍기 */
export function slam(h, m) {
  const x = h.x + Math.sin(h.aim) * 1.15, z = h.z + Math.cos(h.aim) * 1.15, y = G.area.h(x, z); G.cam.shake(m.big > 2 ? .8 : .45); SND.play('land', h); FX.slam(x, y, z, m.slam); if (h !== G.me) return;
  for (const t of G.mons) if (hittable(t) && !h.hs.has(t)) { const e = nearPart(t, x, y + .6, z); if (e && e.d < m.slam) { h.hs.add(t); const b = e.q; d.set(x - b.x, y + 1 - b.y, z - b.z).setLength(b.r * .92); strikeMon(t, b.id, { mv: m.mv, kind: 'blunt', x: b.x + d.x, y: b.y + d.y, z: b.z + d.z, hs: m.hs, big: m.big, stun: m.mv * 25 }); } }
}
/* 자세를 만들고 날의 판정까지. 나와 친구 모두 */
/* 쓰러진 몸에도 파묻히지 않는다. 발이나 지느러미는 넘어 다니고, 몸통은 동그라미들을 고무줄로 두른 볼록한 한 덩어리로 본다.
   그래서 오목하게 끼는 곳이 없고, 계속 밀고 가면 가까운 쪽으로 몸을 끼고 돌아간다 */
const LIMB = new Set(['paw', 'claw', 'fin', 'foot', 'horn', 'wing', 'tail']), BC = [];
function around(h, m, want) {
  const F = G.area; let cx = 0, cz = 0, a = 0, s = -1e9; BC.length = 0;
  for (const q of m.hits) { if (LIMB.has(q.id)) continue; const dy = Math.max(0, q.y - h.y - 1.2), x = q.x - h.x, z = q.z - h.z; cx += x; cz += z; if (q.r > dy) BC.push(x, z, Math.sqrt(q.r * q.r - dy * dy) * .92 + .32); } if (!BC.length) return;
  const out = b => { const X = Math.sin(b), Z = Math.cos(b); let t = -1e9; for (let i = 0; i < BC.length; i += 3) t = Math.max(t, X * BC[i] + Z * BC[i + 1] + BC[i + 2]); return -t; }, tri = b => { const t = out(b); if (t > s) { s = t; a = b; } };
  for (let i = 0; i < 24; i++) tri(i * PI / 12); if (s >= 0) return; for (let q = PI / 24; q > .01; q *= .5) { const b = a; tri(b + q); tri(b - q); } if (s >= 0) return;
  const X = Math.sin(a), Z = Math.cos(a), k = Math.min(.14, -s), vn = h.vx * X + h.vz * Z; F.move(h, X * k, Z * k, .38); if (vn >= 0) return; h.vx -= vn * X; h.vz -= vn * Z; if (want === null || Math.cos(want - a) > -.3) return;
  const e = 1 - 2 * Math.abs(Math.sin(want - a)), t = cx * Math.cos(want) - cz * Math.sin(want) > 0 ? .06 : -.06; if (e > 0) F.move(h, Z * t * e, -X * t * e, .38);
}
export function moveBody(h, dt = DT) { animate(h, dt); if (h.foot) FX.step(h); sweep(h); }
