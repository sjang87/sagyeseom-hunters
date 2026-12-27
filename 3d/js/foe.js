/* 몬스터의 몸과 생각. 방장 쪽에서만 생각하고(cast), 결과는 모두의 화면에서 똑같이 일어난다(doEv) */
import * as THREE from '../lib/three.module.js';
import { G, FX, SND, UI, NET, V, PI, TAU, Spr, clamp, lerp, rnd, pick, roll1, angDiff, wrap, dirTo, gdist, ease } from './core.js';
import { MON, ITEM } from './data.js'; import { Rig } from './rig.js'; import { DRIVE, KEYS, SPEC } from './poses.js'; import { BRAIN, roar, detour, begin } from './acts.js'; import { SPOTS } from './mount.js'; import { onSkin } from './gather.js'; import { skinCloud } from './beast.js'; import './turtle.js'; import './hedge.js'; import './owl.js'; import './whale.js';
import { hitMe, heal, pickup, rare, strikeMon, shotHit, hittable, detonate, KEGS, OPEN, lob } from './fight.js';
const DT = 1 / 60, r2 = v => Math.round(v * 100) / 100; export const num = (v, a = -1e6, b = 1e6) => { v = +v; return Number.isFinite(v) ? clamp(v, a, b) : 0; };
/* 쓰러지는 장면: 마지막 울부짖음, 넘어가기, 갈무리할 수 있는 때. STILL 부터는 바람에 날리는 잎 말고는 아무것도 움직이지 않는다 */
export const FALL = [54, 84], FALLT = 112, STILL = 160;
/* 넘어져 있는 시간: 다리를 맞았을 때, 뛰거나 구르다 떨어졌을 때, 꼬리가 잘렸을 때, 섬광에 하늘에서 떨어졌을 때, 기절 */
const DOWN = { leg: 236, air: 290, tail: 310, sky: 400, stun: 450 };
const SQ = new THREE.Quaternion(), SE = new THREE.Euler(), SV = V();
export function cast(...e) { e = e.map(v => typeof v === 'number' ? r2(v) : v); doEv(e); NET.ev?.(e); }
export const uidMon = u => G.mons.find(m => m.uid === u);
/* 바닥에 그린 모양 안에 있나: c 원, d 가운데가 빈 원, n 부채꼴, l 길쭉한 네모 */
export function inShape(s, x, z, a, b, c, px, pz, pad = .3) {
  const dx = px - x, dz = pz - z, d = Math.hypot(dx, dz); if (s === 'c') return d < a + pad; if (s === 'd') return d < a + pad && d > b - .15; if (s === 'n') return d < c + pad && (d < 1 || Math.abs(angDiff(a, Math.atan2(dx, dz))) < b / 2 + .08);
  const u = dx * Math.sin(a) + dz * Math.cos(a), v = dx * Math.cos(a) - dz * Math.sin(a); return u > -.6 && u < b + pad && Math.abs(v) < c + pad;
}
const inAir = h => (h.up || 0) > .55;
/* ── 모두의 화면에서 일어나는 일 ── */
export function doEv(e) {
  const N = i => num(e[i]), h = G.me; if (G.mode !== 'field' || !h) return;
  switch (e[0]) {
    case 'T': G.tele.push({ s: e[1], x: N(2), z: N(3), a: N(4), b: N(5), c: N(6), d: Math.max(1, N(7)), t: 0 }); break;
    case 'S': {
      const [s, x, z, a, b, c, dmg, kind, bad] = [e[1], N(2), N(3), N(4), N(5), N(6), N(7), N(8), e[9]]; if (inShape(s, x, z, a, b, c, h.x, h.z) && !inAir(h)) hitMe(dmg, kind, x, z, bad); if (G.bean && inShape(s, x, z, a, b, c, G.bean.x, G.bean.z, 0) && Math.random() < .5) G.bean.hit();
      for (const o of G.objs) if (!o.dead && KEGS[o.k] && (o.k === 'gim' ? NET.host : o.own) && inShape(s, x, z, a, b, c, o.x, o.z)) detonate(o, 1); break;
    }
    /* 몸의 어느 부위가 지금 닿으면 아픈가 */
    case 'H': { const m = uidMon(e[1]); if (m) m.hot = { ids: String(e[2]).split(','), dmg: N(3), kind: N(4), n: num(e[5], 1, 900), r: N(6), bad: e[7] || 0, hit: 0, bean: 0 }; break; }
    case 'h': { const m = uidMon(e[1]); if (m) m.hot = null; break; }
    case 'J': { const m = uidMon(e[1]); if (m) m.jet = e[2] ? { n: num(e[2], 1, 400), L: N(3), dmg: N(4), bad: e[5] || 0, k: e[6] || 'water' } : null; break; }
    case 'P': { const [ty, x, z, a, sp, n, sr, dmg, bad, y] = [e[1], N(2), N(3), N(4), N(5), num(e[6], 1, 40), N(7), N(8), e[9], N(10)]; for (let i = 0; i < n; i++) shot(ty, x, z, a + (n > 1 ? (i / (n - 1) - .5) * sr : 0), sp, dmg, bad, y); SND.play(ty === 'flake' ? 'ice' : 'spit', { x, z }); break; }
    case 'Y': G.emits.push({ x: N(1), z: N(2), a: N(3), sp: N(4), n: num(e[5], 1, 90), iv: num(e[6], 1, 60), st: N(7), arms: num(e[8], 1, 6), dmg: N(9), ty: e[10], y: N(11), t: 0 }); break;
    case 'L': lob({ k: e[1], x0: N(2), y0: N(3), z0: N(4), x1: N(5), z1: N(6), d: num(e[7], 4, 240), h: N(8), r: N(9), dmg: N(10), kind: N(11), bad: e[12] }); if (N(9) > 0) G.tele.push({ s: 'c', x: N(5), z: N(6), a: N(9), b: 0, c: 0, d: num(e[7], 4, 240), t: 0 }); break;
    case 'A': G.areas.push({ k: e[1], x: N(2), z: N(3), y: G.area.h(N(2), N(3)), r: N(4), life: num(e[5], 1, 1200), dmg: N(6), vx: N(7), vz: N(8), t: 0 }); break;
    case 'W': G.waves.push({ x: N(1), z: N(2), y: G.area.h(N(1), N(2)), r: N(3), sp: N(4), max: N(5), dmg: N(6), k: e[7] || '' }); break;
    case 'V': G.tides.push({ a: N(1), x: N(2), z: N(3), g: N(4), gw: N(5), sp: N(6), dmg: N(7), w: N(8), len: N(9), go: 0 }); break;
    case 'R': { const x = N(1), z = N(2), far = N(3), lv = G.stat.S('ear'), m = uidMon(e[4]); SND.play('roar', { x, z, k: m?.kind }); const d = Math.hypot(h.x - x, h.z - z); G.cam.shake(.75 * clamp(1.3 - d / 40, 0, 1)); FX.roar(m || { x, z, y: G.area.h(x, z) }, far); if (d < far && lv < 2 && !h.inv && !G.area.inCamp(h) && ['', 'atk', 'charge', 'draw', 'drink', 'whet', 'gather', 'shoot', 'throw'].includes(h.act)) { h.fin = null; h.start('cover', lv ? 28 : 58, { kx: 0, kz: 0 }); } break; }
    case 'F': FX.ev(e[1], N(2), N(3), e[4], uidMon(e[5])); fxSound(e[1], N(2), N(3), e[4], uidMon(e[5])); break;
    case 'B': { const m = uidMon(e[1]), P = m && MON[m.kind].parts[e[2]]; if (!P) break; m.brk[e[2]] = 1; const c = m.hits.find(q => q.id === e[2]) || { x: m.x, y: m.y + 2, z: m.z }; SND.play('break', m); G.stop = Math.max(G.stop, 10); if (!NET.on) G.slow = 18; G.cam.shake(.9); FX.breakPart(m, e[2], c); FX.word(c.x, c.y + 1.6, c.z, P.n + ' 결정 부수기!', '#e6b8ff', 1); if (P.drop) { G.breaks.push([m.kind, P.drop]); if (Math.random() < .5) { const [x, z] = open(c.x + rnd(-1.6, 1.6), c.z + rnd(-1.6, 1.6)); G.shines.push({ k: 'drop', id: P.drop, x, z, y: G.area.h(x, z), y0: c.y, x0: c.x, z0: c.z, t: 0 }); } } break; }
    case 'C': {
      const m = uidMon(e[1]); if (!m) break; m.sev = true; const c = m.hits.find(q => q.id === 'tail') || { x: m.x, y: m.y + 1, z: m.z }; SND.play('cutoff', m); G.stop = Math.max(G.stop, 12); if (!NET.on) G.slow = 22; G.cam.shake(1); FX.cutTail(m, c); FX.word(c.x, c.y + 1.7, c.z, '꼬리 자르기!', '#ffe45e', 1); const [tx, tz] = Number.isFinite(e[2]) && Number.isFinite(e[3]) ? [N(2), N(3)] : tailSpot(m); addTail({ uid: m.uid, kind: m.kind, x: tx, z: tz, x0: c.x, y0: c.y, z0: c.z, a: m.ry, s: r2(m.scale), t: 0 }, m); break;
    }
    /* 토벌(hunt) 또는 포획(nap). 토벌하면 결정이 모두 깨지며 쓰러지고, 포획하면 덩굴에 감긴 채 잠든다 */
    case 'D': {
      const m = uidMon(e[1]); if (!m) break; const nap = e[2] === 'nap'; m.st = 'dead'; m.cap = nap ? 1 : 0; m.nc = nap ? 0 : 1; m.cv = nap ? 0 : 3; m.hot = m.jet = null; m.rage = m.tired = m.pois = 0; m.dk = e[3] ? FALL[1] - 2 : 0; m.low = e[3] ? 1 : 0; m.solid = 1;
      if (nap) { SND.play('catch', m); G.stop = Math.max(G.stop, 9); G.slow = 26; FX.flash(.4, '#e6d8ff'); G.cam.shake(.5); FX.capture(m); FX.word(m.x, m.y + (m.topY || 4) + 1, m.z, '포획!', '#a9f0ea', 1); }
      else { SND.play('break', m); SND.play('boom', m); if (!e[3]) SND.play('dying', { x: m.x, z: m.z, k: m.kind }); G.stop = Math.max(G.stop, 18); G.slow = 60; FX.flash(.7, '#ffffff'); G.cam.shake(1.1); FX.slain(m); }
      UI.monDown(m, e[2]); G.onDown?.(m, e[2]); break;
    }
    case 'M': { const p = /^phase(\d)$/.exec(e[1]); if (p) for (const m of G.mons) if (m.kind === e[2]) m.phase = +p[1]; UI.beastNote(e[1], e[2]); break; }
    case 'Z': { const m = uidMon(e[1]); if (m) { FX.word(m.x, m.y + (m.topY || 4) + 1, m.z, '화났다!', '#ff7a4d', 1); FX.rage(m); } SND.play('warn'); break; }
  }
}
/* 몬스터가 낸 소리. 'draw' 는 숨과 바람을 빨아들이는 소리다 */
function fxSound(n, x, z, p, m) { SND.play(n === 'draw' ? 'inhale' : n === 'land' ? +p >= 3.6 ? 'fall' : 'stomp' : n, { x, z, k: m?.kind }); const q = { land: .6, bump: .4, boom: .5, trap: .55, blizz: .5, stomp: .28 }[n]; if (q) G.cam.shake(q * clamp(1.3 - Math.hypot(G.me.x - x, G.me.z - z) / 32, 0, 1)); if (n === 'flash') FX.flash(.9, '#fffbe6'); }
export const open = (x, z, r = .5) => { const F = G.area, q = { x, z }; for (let i = 0; i < 60 && !F.free(q.x, q.z, r); i++) { const g = F.push(q.x, q.z, r); if (!g[0] && !g[1]) break; q.x += g[0] * 3; q.z += g[1] * 3; } return [q.x, q.z]; };
const SHOTS = { petal: 1, seed: 1, spine: 1, flake: 1, leaf: 1 };
function shot(ty, x, z, a, sp, dmg, bad, y) { if (G.shots.length > 260 || !SHOTS[ty]) return; const y0 = y || G.area.h(x, z) + 1; G.shots.push({ k: ty, own: 0, x, y: y0, z, vx: Math.sin(a) * sp, vy: 0, vz: Math.cos(a) * sp, a, t: 0, life: 210, dmg, bad, hov: 1, s: rnd(.85, 1.15), r: rnd(TAU) }); }
/* ── 날아다니는 것, 바닥에 남는 것 ── */
export function updHaz() {
  const h = G.me, F = G.area; for (const w of G.tele) w.t++; G.tele = G.tele.filter(w => w.t < w.d);
  for (const s of G.shots) {
    s.t++; const x0 = s.x, y0 = s.y, z0 = s.z; if (s.g) s.vy -= s.g * DT; s.x += s.vx * DT; s.y += s.vy * DT; s.z += s.vz * DT; const gy = F.h(s.x, s.z);
    /* 꽃잎과 씨앗은 땅에서 가슴 높이로 떠서 온다 */
    if (s.hov) s.y += (gy + .95 + Math.sin(s.t * .09 + s.r) * .12 - s.y) * .09;
    if (s.own) { s.d += Math.hypot(s.vx, s.vy, s.vz) * DT; if (s.own === 1 && shotHit(s, x0, y0, z0)) { s.t = 1e9; continue; } if (s.y < gy + .02) { FX.arrowLand(s, gy); s.t = 1e9; } }
    else if (Math.hypot(h.x - s.x, h.z - s.z) < .62 && s.y < h.y + (h.up || 0) + 1.8 && s.y > h.y + (h.up || 0) - .3) { hitMe(s.dmg, 0, s.x - s.vx, s.z - s.vz, s.bad); if (h.act !== 'roll') { FX.shotPop(s); s.t = 1e9; } }
    if (s.t < 1e8 && F.at(s.x, s.z) < (F.def.theme === 'sky' ? -8 : s.own ? -6 : -1.5)) { if (!s.own) FX.shotPop(s); s.t = 1e9; }
  } G.shots = G.shots.filter(s => s.t < s.life);
  for (const e of G.emits) { if (e.t++ % e.iv === 0) { for (let i = 0; i < e.arms; i++) shot(e.ty, e.x, e.z, e.a + i / e.arms * TAU, e.sp, e.dmg, 0, e.y); e.a += e.st; e.n--; if (e.n % 3 === 0) SND.play('spit', e); } } G.emits = G.emits.filter(e => e.n > 0);
  for (const l of G.lobs) { l.t++; if (l.t >= l.d) landLob(l); } G.lobs = G.lobs.filter(l => l.t < l.d);
  for (const a of G.areas) {
    a.t++; const d = Math.hypot(h.x - a.x, h.z - a.z), on = d < a.r && h.act !== 'roll' && !inAir(h);
    if (a.k === 'slime' && on && a.t > 8) h.bad.slow = Math.max(h.bad.slow || 0, 12); if (a.k === 'mine' && d < a.r + .2 && a.t > 14 && !inAir(h) && hitMe(a.dmg, 0, a.x, a.z, 'pois')) { a.t = a.life; FX.poof(a.x, a.y + .3, a.z, '#8a5a30'); }
    if (a.k === 'torn') { const nx = a.x + a.vx * DT, nz = a.z + a.vz * DT; if (F.at(nx, a.z) < 1.2) a.vx *= -1; if (F.at(a.x, nz) < 1.2) a.vz *= -1; a.x += a.vx * DT; a.z += a.vz * DT; a.y = F.h(a.x, a.z); if (d < a.r) hitMe(a.dmg, 1, a.x, a.z); }
    if (a.k === 'melon' && a.t >= a.life) { FX.ev('boom', a.x, a.z, a.r); FX.melon(a); SND.play('boom', a); G.cam.shake(.4 * clamp(1.3 - d / 26, 0, 1)); if (d < a.r + .3 && !inAir(h)) hitMe(a.dmg, 1, a.x, a.z, 'wet'); if (Math.random() < .55) G.shines.push({ k: 'slice', x: a.x, z: a.z, y: a.y, t: 0 }); }
    if (a.k === 'rain' && a.t > 20) { if (a.t % 3 === 0) FX.rainArrow(a); if (a.own && a.t % 11 === 0) for (const m of G.mons) if (hittable(m)) { const q = m.hits.filter(c => Math.hypot(c.x - a.x, c.z - a.z) < c.r + a.r); if (q.length) { q.sort((a, b) => b.y + b.r - a.y - a.r); const c = pick(q.slice(0, 3)); strikeMon(m, c.id, { mv: .25, kind: 'pierce', x: c.x + rnd(-.4, .4) * c.r, y: c.y + c.r * .85, z: c.z + rnd(-.4, .4) * c.r, hs: 0, shot: 1, stun: 0 }); } } }
  } G.areas = G.areas.filter(a => a.t < a.life);
  for (const w of G.waves) { w.r += w.sp * DT; const d = Math.hypot(h.x - w.x, h.z - w.z); if (!w.hit && Math.abs(d - w.r) < .5) { if (inAir(h)) continue; w.hit = 1; hitMe(w.dmg, 1, w.x, w.z); } } G.waves = G.waves.filter(w => w.r < w.max);
  for (const w of G.tides) { w.go += w.sp * DT; const sx = Math.sin(w.a), sz = Math.cos(w.a), dx = h.x - w.x, dz = h.z - w.z, u = dx * sx + dz * sz, v = dx * sz - dz * sx; if (!w.hit && Math.abs(u - w.go) < .8 && Math.abs(v) < w.w) { w.hit = 1; if (Math.abs(v - w.g) > w.gw / 2) hitMe(w.dmg, 1, h.x - sx * 2, h.z - sz * 2, 'wet'); } } G.tides = G.tides.filter(w => w.go < w.len);
  for (const o of G.objs) {
    o.t++; if (o.fuse && --o.fuse.t <= 0) { const f = o.fuse; o.fuse = null; detonate(o, f.mine); } if ((o.k === 'keg' || o.k === 'bigkeg') && o.own && o.t > 420) detonate(o, 1); if (o.dead && o.back && --o.back <= 0) { o.dead = 0; o.back = 0; o.t = 0; }
    if (NET.host && !o.dead && (o.k === 'vtrap' || o.k === 'ztrap') && o.t > 26) for (const m of G.mons) if (m.st !== 'dead' && m.st !== 'trap' && m.st !== 'zap' && m.up < .7 && m.kind !== 'whale' && Math.hypot(m.x - o.x, m.z - o.z) < 2.3) { o.dead = 1; NET.ev?.(['ox', o.id]); const z = o.k === 'ztrap', d = Math.round((z ? 420 : 500) / (1 + m.nTrap++ * .4)); m.unball(); m.knock(z ? 'zap' : 'trap', d); m.x = lerp(m.x, o.x, .6); m.z = lerp(m.z, o.z, .6); cast('F', z ? 'zap' : 'trap', o.x, o.z, 0, m.uid); break; }
  } G.objs = G.objs.filter(o => !o.dead || o.back);
  for (const s of G.shines) { s.t++; if (s.t > 24 && Math.hypot(h.x - s.x, h.z - s.z) < 1.1 && h.act !== 'down') { if (s.k === 'slice') { s.t = 1e9; heal(12); } if (s.k === 'drop') { s.t = 1e9; pickup(s.id, 1, s.x, s.z); } } } G.shines = G.shines.filter(s => s.t < 9000); updTails();
}
/* ── 잘린 꼬리 ── 날아가 땅에 떨어진 뒤, 의뢰가 끝날 때까지 그 자리에 남는다. 갈무리는 각자 자기 몫으로 두 번 */
export const TAILN = 2, TAILF = 46; const tailGot = new Map(), tailKey = t => [t.uid, t.kind, Math.round(t.x), Math.round(t.z)].join();
export const tailClear = () => tailGot.clear();
function tailSpot(m) { const F = G.area; let b = null, bs = -1e9; const L = SPEC[m.kind].tailR || 4; for (const [k, w] of [[1.25, 9], [1.6, 7], [.95, 5], [2.1, 1]]) for (const da of [0, .45, -.45, .9, -.9, 1.5, -1.5, 2.4, -2.4]) { const a = m.ry + PI + da, x = m.x + Math.sin(a) * L * k, z = m.z + Math.cos(a) * L * k; if (!F.free(x, z, 1.3) || !F.clear(m, { x, z }, .4)) continue; let v = w - Math.abs(da) * 3; for (const n of F.nodes) if (n.n > 0 && Math.hypot(n.x - x, n.z - z) < 2.6) v -= 6; for (const t of G.tails) if (Math.hypot(t.x - x, t.z - z) < 4) v -= 9; if (v > bs) { bs = v; b = [x, z]; } } return b || open(m.x - Math.sin(m.ry) * 3, m.z - Math.cos(m.ry) * 3, .8); }
export function addTail(o, m) { const t = { x0: o.x, y0: G.area.h(o.x, o.z), z0: o.z, out: 0, r: SPEC[o.kind].tailB || .6, ...o, y: G.area.h(o.x, o.z) }; t.n = TAILN - (tailGot.get(tailKey(t)) || 0); G.tails = G.tails.filter(q => { if (q.uid === t.uid) FX.tailGone(q); return q.uid !== t.uid; }); G.tails.push(t); FX.tailNew(t, m); }
/* 지금 위치, 높이, 돌아간 정도, 뒹구는 정도 */
export function tailAt(t) { if (t.t < TAILF) { const k = t.t / TAILF; return [lerp(t.x0, t.x, k), lerp(t.y0, t.y, k) + Math.sin(k * PI) * 3.4, lerp(t.z0, t.z, k), (1 - k) * TAU * 1.5]; } const k = t.t - TAILF, y = k < 16 ? Math.sin(k / 16 * PI) * .75 : k < 26 ? Math.sin((k - 16) / 10 * PI) * .22 : 0; return [t.x, t.y + y, t.z, k > 16 && k < 44 ? Math.sin((k - 16) * .45) * .11 * (1 - (k - 16) / 28) ** 2 : 0]; }
function updTails() { for (const t of G.tails) { t.t++; if (t.out > 0) t.out--; if (t.t === TAILF) { SND.play('land', t); G.cam.shake(t.kind === 'whale' ? .6 : .3); FX.dust(t.x, t.y, t.z, 14); } if (t.t === TAILF + 16) { SND.play('step', t); FX.dust(t.x, t.y, t.z, 6); } } }
/* 첫 번째는 꼭 꼬리, 두 번째는 여러 가지 */
function tailLoot(t) { const c = MON[t.kind].carve, id = MON[t.kind].parts.tail.cut; return t.n >= TAILN ? id : roll1([[id, 52], [c[0][0], 18], [c[1][0], 24], [c[c.length - 1][0], 6]]); }
export function carveTail(t, h) { if (t.n <= 0) return; const id = tailLoot(t); t.n--; tailGot.set(tailKey(t), TAILN - t.n); const q = h.gn?.p; q ? pickup(id, 1, q.x, q.z, q.y) : pickup(id, 1, t.x, t.z); if (ITEM[id].r > 4) rare(h); if (!t.n) { t.out = 46; FX.tailOut(t); } }
export function landLob(l) {
  const { x1: x, z1: z } = l, h = G.me, y = G.area.h(x, z); if (l.r > 0 && l.k !== 'melon' && inShape('c', x, z, l.r, 0, 0, h.x, h.z) && !inAir(h)) hitMe(l.dmg, l.kind, x, z, l.bad);
  if (l.k === 'slime') { G.areas.push({ k: 'slime', x, z, y, r: 1.75, life: 330, t: 0 }); SND.play('pop', { x, z }); FX.splat(x, y, z); } if (l.k === 'melon') { G.areas.push({ k: 'melon', x, z, y, r: 2.9, life: 52, t: 0, dmg: l.dmg }); G.tele.push({ s: 'c', x, z, a: 2.9, b: 0, c: 0, d: 52, t: 0 }); SND.play('land', { x, z }); FX.dust(x, y, z, 5); }
  if (l.k === 'burr') { G.areas.push({ k: 'mine', x, z, y, r: .75, life: 560, t: 0, dmg: l.dmg }); FX.dust(x, y, z, 3); } if (l.k === 'nut') { FX.ev('boom', x, z, 1.9); SND.play('boom', { x, z }); } if (l.k === 'icicle') { SND.play('ice', { x, z }); FX.icicle(x, y, z, l); }
  if (l.k === 'love') { if (l.own) heal(Math.round(G.stat.hp * .3)); FX.healed(h); }
  if (l.k === 'flash') { FX.ev('flash', x, z); fxSound('flash', x, z); if (NET.host) for (const m of G.mons) if (m.st !== 'dead' && m.st !== 'sleep' && gdist(m, { x, z }) < 15) { const fly = m.up > 1, n = m.nBlind = (m.nBlind || 0) + 1; m.unball(); m.fade = 1; m.knock(fly ? 'down' : 'blind', Math.round((fly ? DOWN.sky : 210) / (1 + (n - 1) * .3))); if (fly) cast('F', 'land', m.x, m.z, 3); } }
  if (l.k === 'lull') { SND.play('sleep', { x, z }); FX.lull(x, y, z); if (NET.host) for (const m of G.mons) if (gdist(m, { x, z }) < 5.2 && (m.st === 'trap' || m.st === 'zap' || m.st === 'sleep')) { m.lull = (m.lull || 0) + 1; if (m.lull >= 2 && m.hp < m.max * .25 && m.kind !== 'whale') m.die('nap'); else if (m.lull >= 2) cast('M', 'strong', m.kind); } }
}
/* ── 몬스터 하나 ── */
let monUid = 1; const tq = new THREE.Quaternion(), te = new THREE.Euler(0, 0, 0, 'YXZ'), tv = V();
export const resetUid = () => monUid = 1;
export class Foe {
  constructor(kind, o = {}) {
    const D = MON[kind], X = SPEC[kind]; Object.assign(this, { kind, X, uid: monUid++, x: 0, y: 0, z: 0, px: 0, py: 0, pz: 0, up: 0, ry: 0, r: X.r, topY: X.top, camD: X.view, st: 'calm', sT: 0, act: null, eye: 0, brk: {}, sev: false, pd: {}, t: 0, walk: 0, flash: 0, rage: 0, tired: 0, pois: 0, scale: 1, fade: 1, spin: 0, spv: 0, ballK: 0, hot: null, jet: null, hard: 0, cool: 60, stay: 5200, fl: 0, leg: 0, stn: 0, ang: 0, bu: { poison: 0, sleep: 0 }, nTrap: 0, mad: {}, room: 1, last: null, sp: 1, phase: 0, vx: 0, vz: 0, vr: 0, sl: [0, 0], hits: [], discs: [], life: rnd(100), lost: 0, foot: {} }, o);
    const k = (o.mul || 1) * (1 + .62 * ((o.n || 1) - 1)); this.max = Math.round((this.hard ? D.hhp : D.hp) * k); this.hp = this.max; this.pow = (this.hard ? D.hpow : D.pow) * (o.mul ? 1.4 : 1); this.flMax = this.max * .085; this.legMax = this.max * .055; this.stnMax = 130 * (this.hard ? 1.4 : 1); this.buMax = { poison: 100, sleep: 130 }; this.scale = o.scale || (this.hard ? 1.1 : rnd(.95, 1.05)); this.r = X.r * this.scale; this.topY = X.top * this.scale;
    this.P = {}; for (const n of KEYS) this.P[n] = new Spr(0, 60, 11); this.p = {}; for (const n of KEYS) this.p[n] = 0; if (!NET.host) this.remote = 1;
  }
  /* 몸통 모델 붙이기(있을 때만 그림이 나온다). 뼈대는 모델 없이도 계산할 수 있어야 하므로 여기서 만든다 */
  body(b) { this.b = b; this.rig = new Rig(b); this.jg = {}; const X = this.X, R = b.rest; this.hd = []; for (const id in X.hits) for (const [n, x, y, z, r] of X.hits[id]) { this.hd.push({ id, i: this.rig.ix[n], o: V(x, y, z).sub(R[n]), r }); this.hits.push({ id, x: 0, y: 0, z: 0, r }); } this.all = this.hits.slice(); this.dd = X.discs.map(([n, r, up = 0, o]) => ({ i: this.rig.ix[n], r, up, o: o && V(...o).sub(R[n]) })); this.discs = this.dd.map(() => ({ x: 0, z: 0, r: 0, y0: 0 })); b.root.scale.setScalar(this.scale); this.drive(1 / 60); X.init?.(this); return this; }
  put(x, z, ry) { this.x = this.px = x; this.z = this.pz = z; this.y = this.py = G.area.h(x, z); this.ry = this.pry = ry ?? this.ry; this.lx = x; this.lz = z; if (this.rig) this.drive(DT); return this; }
  pw(k) { return this.pow * k * (this.rage ? 1.14 : 1); }
  q(f) { return Math.max(3, Math.round(f / this.sp)); }
  /* 자세 목표. to 는 나머지를 모두 풀고, add 는 적은 것만 바꾼다. k 가 클수록 빠르다 */
  to(o = {}, k = 60, d) { for (const n of KEYS) { const s = this.P[n]; s.g = o[n] || 0; s.k = k; s.d = d ?? 1.45 * Math.sqrt(k); } return this; }
  add(o, k = 60, d) { for (const n in o) { const s = this.P[n]; s.g = o[n]; s.k = k; s.d = d ?? 1.45 * Math.sqrt(k); } return this; }
  kick(o) { for (const n in o) this.P[n].v += o[n]; return this; }
  /* 껍데기에 숨거나 나오기. 옆으로 돌던 몬스터는 나올 때 바라보던 쪽을 그대로 앞으로 삼는다 */
  ball(v) { this.ballK = v; if (v) return; this.spv = 0; if (this.X.yaw && this.spin) { this.ry = wrap(this.ry + this.spin); this.pry = this.lr = this.ry; } this.spin = 0; } unball() { if (this.ballK) this.ball(0); this.hot = null; }
  get balled() { return this.p.ball > .5; }
  /* t 쪽으로 몸을 돌린다. 남은 각도를 돌려준다 */
  face(t, k = 1) { const a = typeof t === 'number' ? t : dirTo(this, t), v = this.X.turn * k * this.sp * DT, d = angDiff(this.ry, a); this.ry = wrap(this.ry + clamp(d * .14, -v, v)); return Math.abs(d); }
  slip(p, v) { const d = Math.hypot(p.x - this.x, p.z - this.z) || 1, s = Math.min(d, Math.max(.1, v)); this.x += (p.x - this.x) / d * s; this.z += (p.z - this.z) / d * s; }
  /* a 쪽으로 v(m/s) 로 움직인다. 막히면 true */
  go(a, v) { const F = G.area, r = this.X.r; v *= DT; if (!F.free(this.x, this.z, r)) { const i = F.cell(this, r); if (i >= 0) { this.slip(F.mid(i), v); return false; } } return F.move(this, Math.sin(a) * v, Math.cos(a) * v, r); }
  /* 몸을 돌리면서 앞으로 걷는다. 곧장 갈 수 없으면 길을 찾아 돌아간다 */
  stride(t, v, tk = 1) {
    if (!(this.wpT > this.t) || this.wp && gdist(this, this.wp) < 1.6) {
      const F = G.area, r = this.X.r, i = F.cell(this, r), p = i >= 0 && F.mid(i), still = this.wpT === this.t && Math.hypot(this.x - this.ox, this.z - this.oz) < .22; this.ox = this.x; this.oz = this.z; this.wpT = this.t + 14; this.wp = F.clear(this, t, r, 3.4) ? null : F.way(this, t, r); this.esc = still ? this.wp || t : p && !F.clear(this, p, r) ? p : null; const e = F.cell(t, r); this.end = i >= 0 && e >= 0 && gdist(this, F.mid(e)) < 2.4;
    }
    const g = this.esc || this.wp || t, d = this.face(g, tk), a = this.esc ? dirTo(this, g) : this.ry; if (this.esc) this.slip(g, v * DT); else this.go(a, v * clamp(Math.cos(d) * 1.3 - .2, .12, 1));
  }
  reach(tx, tz, max) { const d = Math.hypot(tx - this.x, tz - this.z), n = Math.ceil(Math.min(d, max) / .5); let x = this.x, z = this.z; for (let i = 1; i <= n; i++) { const k = Math.min(max, d) / (d || 1) * i / n, a = this.x + (tx - this.x) * k, b = this.z + (tz - this.z) * k; if (!G.area.free(a, b, 1.5)) break; x = a; z = b; } return [x, z]; }
  foes() { const o = [], F = G.area; if (G.me && G.me.act !== 'down' && !G.over && !F.inCamp(G.me)) o.push(G.me); for (const p of G.pals.values()) if (p.map === G.me.map && !p.down && !F.inCamp(p)) o.push(p); return o; }
  tg() { if (this.tgt && (this.tgt.act === 'down' || this.tgt.down || G.area.inCamp(this.tgt) || this.tgt !== G.me && this.tgt !== G.bean && !G.pals.has(this.tgt.id))) this.tgt = null; return this.tgt || this.choose() || { x: this.x + Math.sin(this.ry) * 5, z: this.z + Math.cos(this.ry) * 5, none: 1 }; }
  choose() { const f = this.foes(); if (!f.length) return this.tgt = null; let b = null, s = -1e9; for (const p of f) { const v = -gdist(this, p) * .8 + rnd(12) + (this.mad[p === G.me ? 'me' : p.id] || 0) / this.max * 13; if (v > s) { s = v; b = p; } } if (G.bean && G.bean.st !== 'ko' && gdist(this, G.bean) < 7 && !G.area.inCamp(G.bean) && Math.random() < .14) b = G.bean; return this.tgt = b; }
  /* 넘어지거나 멈추는 시간(1/60초). 다리를 맞아 비틀거리면 짧고, 꼬리가 잘리거나 하늘에서 떨어지면 길다. 등에서 무기를 박아 넣었을 때(saddle.js)가 가장 길다 */
  knock(st, d) { if (this.st === 'dead') return; this.act = null; if (this.hot || this.jet) cast('h', this.uid); this.hot = this.jet = null; this.fade = 1; this.st = st; this.sT = Math.round(d); this.to(); if (st !== 'flinch') this.unball(); this.cool = 26; if (st === 'down') this.rode = 0; if (st === 'flinch') this.kick(this.X.flinch || {}); if (['flinch', 'down', 'trap', 'zap'].includes(st)) cast('F', 'cry', r2(this.x), r2(this.z), 0, this.uid); }
  /* 토벌('hunt')되거나 포획('nap')된다. 넘어져 있을 때 토벌하면 그대로 축 늘어진다 */
  die(how = 'hunt') { if (this.st === 'dead') return; const low = this.st === 'down' && this.p.flop > .5 ? 1 : 0; this.act = null; this.unball(); this.jet = null; this.to(); this.hp = 0; this.rage = this.tired = this.pois = 0; this.fz = 0; this.fade = 1; this.st = 'dead'; cast('D', this.uid, how, low); }
  /* 마지막으로 울부짖고, 비틀거리다 넘어가서, 쿵. 하늘에 있었으면 떨어진 다음에 */
  fall() {
    if (!this.remote && this.up > 0 && this.dk > 4) { this.fz += .012; this.up = Math.max(0, this.up - this.fz); } const was = this.dk ?? 999, k = this.dk = was === FALL[1] - 1 && this.up > .25 ? was : was + 1; if (k === was) return;
    if (k === FALL[1]) { SND.play('fall', this); G.cam.shake(1 * clamp(1.4 - gdist(this, G.me) / 30, .1, 1)); FX.fallen(this); FX.word(this.x, this.y + this.topY * .8 + 1, this.z, '토벌!', '#ffe45e', 1); if (G.bean && gdist(G.bean, this) < 30) { G.bean.joy = 150; SND.play('hi', G.bean); } } if (k === FALL[1] + 14) { SND.play('land', this); G.cam.shake(.2); FX.dust(this.x, this.y, this.z, 8); }
  }
  /* 누가 등에 있는가: 1 올라타 찌르는 중, 2 무기가 박힌 순간, 0 없음 */
  ridden() { const h = G.me, k = p => 'jswf'.includes(p.rp || 'j') ? 1 : p.rp === 'g' ? 2 : 0; if (h && h.act === 'ride' && h.rm === this) return k(h); for (const p of G.pals.values()) if (p.act === 'ride' && p.map === G.me.map && Math.hypot(p.x - this.x, p.z - this.z) < 5) return k(p); return 0; }
  /* 올라탄 자리(세계): 그 자리 살갗이 따르는 뼈들을 똑같이 섞는다. 뒤의 두 수는 겉면의 앞뒤, 좌우 기울기 */
  seat(p, q) {
    const [, x, y, z, a = 0, c = 0] = this.X.seat, r = this.rig, w = this.seatW ||= this.skinAt(x, y, z); p.set(0, 0, 0); SQ.set(0, 0, 0, 0);
    for (const [i, k] of w) { p.addScaledVector(SV.set(x, y, z).sub(r.rest[i]).multiplyScalar(r.sm[i]).applyQuaternion(r.qm[i]).add(r.pm[i]), k); const o = r.qm[i], s = SQ.dot(o) < 0 ? -k : k; SQ.set(SQ.x + o.x * s, SQ.y + o.y * s, SQ.z + o.z * s, SQ.w + o.w * s); }
    p.applyMatrix4(this.b.root.matrix); if (q) q.copy(this.b.root.quaternion).multiply(SQ.normalize()).multiply(SQ.setFromEuler(SE.set(a, 0, c, 'YXZ'))); return p;
  }
  /* 쉬는 자세의 살갗 한 점을 지금 자리(세계)로 */
  skin(p, x, y, z, w) { const r = this.rig; p.set(0, 0, 0); for (const [i, k] of w) p.addScaledVector(SV.set(x, y, z).sub(r.rest[i]).multiplyScalar(r.sm[i]).applyQuaternion(r.qm[i]).add(r.pm[i]), k); return p.applyMatrix4(this.b.root.matrix); }
  /* 올라탄 사람 앞의 k 번째 찌를 자리. n 을 주면 겉면이 보는 쪽도 돌려준다 */
  spot(k, p, n) { const L = this.X.spots ||= [], s = L[k] ||= this.findSpot(...SPOTS[k]); this.skin(p, ...s.p, s.w); if (n) n.copy(s.n).applyQuaternion(this.rig.qm[s.w[0][0]]).applyQuaternion(this.b.root.quaternion); return p; }
  findSpot(u, v) {
    /* 등딱지나 가시가 덮고 있으면 그 겉면을 고른다 */
    const [, x, y, z, a = 0, c = 0] = this.X.seat, q = new THREE.Quaternion().setFromEuler(new THREE.Euler(a, 0, c, 'YXZ')).invert(), t = V(); let B = null, d = 1e9;
    for (const k of ['body', 'lid', 'quill', 'quill_b']) { const A = this.b.m.parts[k]?.attributes, P = A?.position.array; if (P) for (let i = 0; i < P.length; i += 3) { t.set(P[i] - x, P[i + 1] - y, P[i + 2] - z); if (t.lengthSq() > 1.4) continue; t.applyQuaternion(q); if (t.y < -.7 || t.y > .4) continue; const r = Math.hypot(t.x - u, t.z - v), e = r < .13 ? r * .25 - t.y : r * 4; if (e < d) { d = e; B = [A, i]; } } }
    const [A, i] = B, P = A.position.array, R = A.normal?.array, J = A.skinIndex, W = A.skinWeight, p = [P[i], P[i + 1], P[i + 2]], n = R ? V(R[i], R[i + 1], R[i + 2]).normalize() : V(0, 1, 0), w = [];
    if (J) for (let k = 0, v = i / 3; k < 4; k++) { const g = W.getComponent(v, k); if (g > .02) w.push([J.getComponent(v, k), g]); } const sum = w.reduce((a, b) => a + b[1], 0); for (const b of w) b[1] /= sum; if (n.y < .5) n.y += .8; n.normalize(); return { p, n, w: w.length ? w.sort((a, b) => b[1] - a[1]) : this.skinAt(...p) };
  }
  /* 쓰러진 몸에서 손이 닿는 가장 가까운 겉면. 완전히 멈춘 뒤의 겉면은 한 번만 옮겨 둔다 */
  pelt(h) { const D = this.peltD || this.posed(); if ((this.dk ?? 999) > STILL) this.peltD = D; return onSkin(D, h, this.kind) || (() => { const a = Math.atan2(h.x - this.x, h.z - this.z), r = this.r || 1; return { x: this.x + Math.sin(a) * r, y: h.y + .6, z: this.z + Math.cos(a) * r, nx: Math.sin(a), ny: .2, nz: Math.cos(a), kind: this.kind }; })(); }
  /* 지금 자세의 겉면을 세계로 옮겨 놓은 점들 */
  posed() { const r = this.rig, R = this.b.root; return skinCloud(this.b, r.qm.map((q, i) => new THREE.Matrix4().makeScale(r.sm[i], r.sm[i], r.sm[i]).premultiply(new THREE.Matrix4().makeRotationFromQuaternion(q)).setPosition(r.pm[i]).multiply(new THREE.Matrix4().makeTranslation(-r.rest[i].x, -r.rest[i].y, -r.rest[i].z)).premultiply(R.matrix)), [['body', 1], ['lid', 1], ['quill_b', 3], ['feath', 5]]); }
  /* 가장 가까운 살갗 점의 [뼈, 무게] */
  skinAt(x, y, z) { const A = this.b.m.parts.body.attributes, P = A.position.array, J = A.skinIndex, W = A.skinWeight; let b = 0, d = 1e9; for (let i = 0, n = P.length / 3; i < n; i++) { const e = (P[i * 3] - x) ** 2 + (P[i * 3 + 1] - y) ** 2 + (P[i * 3 + 2] - z) ** 2; if (e < d) { d = e; b = i; } } const w = [0, 1, 2, 3].map(k => [J.getComponent(b, k), W.getComponent(b, k)]).filter(e => e[1] > .02), t = w.reduce((s, e) => s + e[1], 0); return w.map(e => [e[0], e[1] / t]); }
  at(n, x, y, z, out = V()) { const r = this.rig, i = r.ix[n]; return out.set(x, y, z).sub(this.b.rest[n]).multiplyScalar(r.sm[i]).applyQuaternion(r.qm[i]).add(r.pm[i]).applyMatrix4(this.b.root.matrix); }
  /* 자세를 계산하고 맞는 자리를 세계로 옮긴다 */
  drive(dt) {
    const F = G.area, P = this.P, p = this.p, gone = this.st === 'dead' && !this.cap ? this.dk ?? 999 : -1; for (const n in P) p[n] = P[n].step(dt); this.life += dt * (gone < 0 ? 1 : clamp((FALL[1] + 22 - gone) / 20)); const X = this.X, L = X.sl || 2.2, gy = F.h(this.x, this.z), s = this.up > .3 || X.fly || X.flat ? [0, 0] : F.slope(this.x, this.z, this.ry, L, L * .7); const k = ease(8, dt); this.sl[0] += (s[0] - this.sl[0]) * k; this.sl[1] += (s[1] - this.sl[1]) * k; this.y = this.y === undefined || Math.abs(gy - this.y) > 3 ? gy : this.y + (gy - this.y) * ease(12, dt);
    const R = this.b.root; R.position.set(this.x, this.y + this.up, this.z); te.set(-this.sl[0], this.ry, this.sl[1]); R.quaternion.setFromEuler(te); R.updateMatrix(); this.g = (x, z) => { tv.set(x, 0, z).applyMatrix4(R.matrix); return (F.h(tv.x, tv.z) - tv.y) / this.scale; };
    const r = this.rig; r.clear(); DRIVE[this.kind](this, r, p, dt); r.solve();
    let j = 0; this.hits.length = 0; for (const h of this.hd) { const o = this.all[j++], i = h.i, sm = r.sm[i]; if (h.id === 'tail' && this.sev || h.r * sm < .16) continue; tv.copy(h.o).multiplyScalar(sm).applyQuaternion(r.qm[i]).add(r.pm[i]).applyMatrix4(R.matrix); o.x = tv.x; o.y = tv.y; o.z = tv.z; o.r = h.r * sm * this.scale; this.hits.push(o); }
    this.dd.forEach((d, i) => { const o = this.discs[i]; if (d.o) tv.copy(d.o).multiplyScalar(r.sm[d.i]).applyQuaternion(r.qm[d.i]).add(r.pm[d.i]).applyMatrix4(R.matrix); else tv.copy(r.pm[d.i]).applyMatrix4(R.matrix); o.x = tv.x; o.z = tv.z; o.r = d.r * r.sm[d.i] * this.scale; o.y0 = tv.y + d.up; });
    /* 동그랗게 말리면 공 하나로 친다 */
    if (this.orb && p.ball > .5) { const b = this.orb, o = b.o ||= { id: b.id, x: 0, y: 0, z: 0, r: 0 }; tv.copy(b.p).applyMatrix4(R.matrix); o.x = tv.x; o.y = tv.y; o.z = tv.z; o.r = b.r * this.scale; this.hits.length = 0; this.hits.push(o); this.discs.forEach((q, i) => { q.x = tv.x; q.z = tv.z; q.r = i ? 0 : b.d * this.scale; q.y0 = tv.y - 1.2; }); }
  }
  hz(id, k) { const P = MON[this.kind].parts[id]; return (this.brk[id] && P.hzb ? P.hzb : P.hz)[k] / 100; }
  /* 카메라가 바라볼 곳 */
  aimPt(o) { const i = this.rig.ix[this.X.look[0]]; return o.copy(this.rig.pm[i]).applyMatrix4(this.b.root.matrix); }
  /* 모두의 화면에서 매 순간 */
  animate() {
    const dx = this.x - (this.lx ?? this.x), dz = this.z - (this.lz ?? this.z), jump = Math.hypot(dx, dz) > 2; this.vx += ((jump ? 0 : dx * 60) - this.vx) * .25; this.vz += ((jump ? 0 : dz * 60) - this.vz) * .25; this.vr += (angDiff(this.lr ?? this.ry, this.ry) * 60 - this.vr) * .25; this.lx = this.x; this.lz = this.z; this.lr = this.ry; this.fw = this.vx * Math.sin(this.ry) + this.vz * Math.cos(this.ry); this.walk += (Math.abs(this.fw) + Math.abs(this.vr) * 1.1) * DT;
    this.t++; if (this.st === 'dead') { if (this.cap) this.dk++; else this.fall(); } if (this.flash > 0) this.flash--; if (this.rcd > 0) this.rcd--; if (this.crash > 0 && --this.crash === 0) this.thud(); const st = this.st, on2 = st === 'down' ? this.ridden() : 0, rd = on2 > 0, lie = st === 'dead' && !this.cap && this.dk >= FALL[0]; this.rid = on2;
    /* 상태에 따라 저절로 정해지는 자세 */
    const net = this.remote && this.net?.on && st !== 'dead', on = (n, v, k = 40) => { if (net) return; const s = this.P[n]; s.g = v; s.k = k; s.d = 1.7 * Math.sqrt(k); }; on('flop', st === 'down' && !rd ? this.sT < 46 ? .82 : 1 : lie && this.low ? 1 : 0, 70); on('sit', st === 'sleep' || this.cap ? 1 : 0, 14); on('limp', st === 'travel' && this.limp ? 1 : 0, 30); on('weary', this.tired > 0 && st === 'fight' && !this.act ? 1 : 0, 20); on('daze', st === 'dizzy' || st === 'stun' ? 1 : 0, 40); on('bind', st === 'trap' ? 1 : 0, 50); on('shock', st === 'zap' ? 1 : 0, 90); on('buck', on2 === 1 ? 1 : 0, 50); on('dead', lie ? 1 : 0, 26); on('cry', on2 === 2 || st === 'dead' && !this.cap && !this.low && this.dk < FALL[0] ? 1 : 0, 60); on('ball', this.ballK, 70); on('blind', st === 'blind' ? 1 : 0, 50);
    this.spin += this.spv; const shut = st === 'sleep' || st === 'dead' && (this.cap || this.dk > FALL[0]) || st === 'zap' || st === 'blind' ? 1 : this.tired > 0 || this.limp ? .42 : this.rage > 0 ? .12 : 0; if (--this.bk < -7 || this.bk === undefined) this.bk = rnd(90, 320) | 0; this.eye += (Math.max(shut, this.bk < 0 ? 1 : 0) - this.eye) * (this.bk < 0 ? .5 : .2);
    if (st !== 'dead' || this.cap || this.dk < STILL || Math.hypot(this.x - this.b.root.position.x, this.z - this.b.root.position.z) > .02) this.drive(DT); FX.beastTick(this); const h = G.me; if (!h) return;
    /* 닿으면 아픈 부위: 사냥꾼 몸(세로로 긴 알약)과 견준다 */
    if (this.hot) { const H = this.hot, y0 = h.y + (h.up || 0); if (!H.hit) for (const q of this.hits) if (H.ids.includes(q.id) || H.ids[0] === '*') { const cy = clamp(q.y, y0 + .3, y0 + 1.5), d = Math.hypot(q.x - h.x, q.y - cy, q.z - h.z); if (d < q.r + H.r + .32) { if (hitMe(H.dmg, H.kind, this.x, this.z, H.bad) || h.act === 'roll' && h.just) H.hit = 1; break; } } if (G.bean && !H.bean && this.hits.some(q => (H.ids.includes(q.id) || H.ids[0] === '*') && Math.hypot(q.x - G.bean.x, q.z - G.bean.z) < q.r + .4 && q.y - q.r < G.bean.y + 1)) { H.bean = 1; G.bean.hit(); } for (const o of G.objs) if (!o.dead && KEGS[o.k] && (o.k === 'gim' ? NET.host : o.own) && this.hits.some(q => H.ids.includes(q.id) && Math.hypot(q.x - o.x, q.z - o.z) < q.r + .4 && q.y - q.r < o.y + 1)) detonate(o, 1); if (--H.n <= 0) this.hot = null; }
    if (this.jet) { const J = this.jet, [b, x, y, z, dx, dy, dz] = this.X.jet, p = this.at(b, x, y, z, tv), q = this.at(b, x + dx, y + dy, z + dz, new THREE.Vector3()).sub(p).normalize(), px = p.x, py = p.y, pz = p.z; J.p = [px, py, pz]; J.d = [q.x, q.y, q.z]; const y0 = h.y + (h.up || 0); let far = 1e9, u = 0; for (let y = .2; y < 1.75; y += .3) { const s = clamp((h.x - px) * q.x + (y0 + y - py) * q.y + (h.z - pz) * q.z, 0, J.L), d = Math.hypot(h.x - px - q.x * s, y0 + y - py - q.y * s, h.z - pz - q.z * s); if (d < far) { far = d; u = s; } } if (far < .48 + u * .042) hitMe(J.dmg, 1, px, pz, J.bad); if (this.t % 16 === 0) SND.play('jet', this); if (--J.n <= 0) this.jet = null; }
  }
  /* 크게 넘어져 땅에 부딪히는 순간 */
  thud() { if (this.st === 'dead') return; SND.play('fall', this); G.cam.shake(.95 * clamp(1.4 - gdist(this, G.me) / 30, .1, 1)); FX.fallen(this); FX.word(this.x, this.y + this.topY * .7 + 1, this.z, '크게 넘어졌다!', '#ffe45e', 1); }
  update() {
    this.px = this.x; this.py = this.y; this.pz = this.z; this.pry = this.ry; this.pup = this.up; if (this.remote) { /* 친구 화면의 몬스터: 방장이 보낸 자리와 자세를 그대로 따른다 */ const N = this.net; if (N) { this.x = N.x; this.z = N.z; this.ry = N.ry; this.up = N.up; this.spv = N.spv; this.spin = N.spin - N.spv; this.tiltF = N.tilt; if (this.st !== 'dead') { this.fade = N.fade; if (N.on) for (let i = 0; i < KEYS.length; i++) this.P[KEYS[i]].set(N.P[i]); } } this.animate(); return; }
    this.think(); this.animate();
  }
  think() {
    if (this.st === 'dead') return; if (this.rage > 0 && --this.rage === 0) { this.tired = 900; cast('M', 'tired', this.kind); } if (this.tired > 0) this.tired--; if (this.pois > 0) { this.pois--; if (this.pois % 30 === 0) this.bleed(this.max * .0021); if (this.st === 'dead') return; } this.sp = (this.rage ? 1.2 : this.tired ? .84 : 1) * (this.hard ? 1.1 : 1); const D = MON[this.kind], spd = D.spd * this.X.pace;
    const LIE = ['down', 'stun', 'trap', 'zap', 'sleep', 'dizzy', 'blind'].includes(this.st); if (this.act) this.fz = 0; else if (this.X.fly && !LIE) { this.fz = 0; this.up += (this.X.fly - this.up) * .045; } else if (this.up > 0) { this.fz = (this.fz || 0) + .011; this.up = Math.max(0, this.up - .05 - this.fz); } else this.fz = 0; if (this.hy0 !== undefined) this.look(this.tgt);
    if (['flinch', 'down', 'stun', 'trap', 'zap', 'sleep', 'dizzy', 'blind'].includes(this.st)) { if (this.st === 'sleep' && this.nest && this.t % 60 === 0) this.hp = Math.min(this.max * .3, this.hp + this.max * .004); if (this.st === 'stun' && this.t % 70 === 0) cast('F', 'stun', this.x, this.z, 0, this.uid); if (this.st === 'down') { if (this.rid && (this.rdT = (this.rdT || 0) + 1) < 700) { this.sT = Math.max(this.sT, 40); return; } this.rdT = this.rid ? this.rdT : 0; if (this.sT === 47) cast('F', 'growl', this.x, this.z, 0, this.uid); } if (--this.sT <= 0) { this.st = 'fight'; this.to(); this.nest = 0; this.cool = 16; this.lull = 0; } return; }
    const near1 = this.foes().map(p => [gdist(this, p), p]).sort((a, b) => a[0] - b[0])[0];
    if (this.st === 'calm') {
      if (near1 && (near1[0] < (Math.abs(angDiff(this.ry, dirTo(this, near1[1]))) < 1.2 ? 13 : 7.5) || this.alert)) { this.st = 'notice'; this.alert = 0; this.tgt = near1[1]; this.act = roar(this, 0); return; }
      if (--this.cool <= 0) { this.wa = rnd(TAU); this.cool = rnd(120, 300); this.wgo = rnd() < .62; } if (this.wgo && this.cool > 40) { const r = G.area.rooms[this.room]; if (r && Math.hypot(this.x - r.x, this.z - r.z) > r.r * .5) this.wa = dirTo(this, r); this.face(this.wa, .5); this.go(this.ry, spd * .5); this.add({ graze: 0 }, 12); } else this.add({ graze: 1 }, 10); if (this.kind !== 'whale' && --this.stay < 0) this.leave(); return;
    }
    if (this.st === 'notice') { if (!this.act || this.act.next().done) { this.act = null; this.st = 'fight'; this.to(); this.cool = 20; } return; }
    if (this.st === 'travel') {
      const t = this.way[0]; if (!t) { this.unball(); this.up = this.X.fly || 0; this.to(); this.room = this.goal; if (this.limp) { this.limp = 0; this.nest = 1; this.st = 'sleep'; this.sT = 3600; cast('M', 'nap', this.kind); } else { this.st = near1 && near1[0] < 17 ? 'fight' : 'calm'; this.cool = 40; this.stay = rnd(4300, 6200); } return; }
      if (this.kind === 'owl' && !this.limp) { const a = dirTo(this, t), d = gdist(this, t); this.face(a, 1.4); this.x += Math.sin(this.ry) * Math.min(9, d * 60) * DT; this.z += Math.cos(this.ry) * Math.min(9, d * 60) * DT; this.up += (4.5 - this.up) * .03; this.add({ fly: 1 }, 30); if (d < 2) this.way.shift(); return; }
      this.stride(t, this.limp ? spd * .62 : spd * 1.75, 1.2); if (this.end) this.way.shift(); return;
    }
    /* 싸움 */
    if (this.act) { if (this.act.next().done) { this.act = null; if (this.st === 'fight') { this.to({}, 30); this.cool = Math.round(rnd(20, 48) * (this.rage ? .55 : this.tired ? 2.1 : 1) / this.sp); this.choose(); } } return; }
    if (!near1 || near1[0] > 34) { if (++this.lost > 420 && this.kind !== 'whale') { this.lost = 0; this.st = 'calm'; this.rage = 0; this.cool = 60; this.room = G.area.roomAt(this.x, this.z) || 1; } } else this.lost = 0;
    if (!near1) { this.watch(spd); return; }
    if (this.wantRage && !this.tired) { this.wantRage = 0; this.ang = 0; this.rage = 2100; cast('Z', this.uid); this.act = roar(this, 1); return; }
    if (this.kind === 'whale') { const ph = this.hp > this.max * .75 ? 0 : this.hp > this.max * .5 ? 1 : this.hp > this.max * .25 ? 2 : 3; if (ph > this.phase) { this.phase = ph; cast('M', 'phase' + ph, 'whale'); this.act = roar(this, 1); return; } }
    else if (this.hp < this.max * .22 && !this.limped) { this.limped = 1; this.rage = 0; cast('M', 'weak', this.kind); if (G.area.def.nest !== undefined && !this.stayPut) { this.leave(G.area.def.nest, 1); return; } } else if (--this.stay < 0 && !this.rage && !this.limped) { this.leave(); return; }
    const t = this.tg(), d = gdist(this, t), a = angDiff(this.ry, dirTo(this, t)); if (--this.cool > 0) { if (!this.tired) { if (d > 6.5) this.stride(t, spd * .8); else if (Math.abs(a) > .5 && Math.abs(a) < 2.2) this.face(t, .8); } this.look(t); return; }
    if (!this.X.fly && this.kind !== 'owl' && !G.area.clear(this, t, 1, 1.5) && !this.end) { this.act = detour(this); return; }
    const L = BRAIN[this.kind](this, t, d, Math.abs(a) > 1.9).filter(x => x && x[1] > 0).map(x => [x[0], x[0] === this.last ? x[1] * .3 : x[1]]); let s = L.reduce((a, b) => a + b[1], 0) * Math.random(), f = L[0][0]; for (const [g, w] of L) if ((s -= w) < 0) { f = g; break; } this.last = f; this.act = begin(this, f, t, a);
  }
  /* 사냥꾼이 모두 캠프로 피했거나 쓰러졌다: 그쪽을 노려보다가 자기 자리로 돌아간다 */
  watch(spd) { let b = null, d = 1e9; for (const p of [G.me, ...G.pals.values()]) if (p.map === undefined || p.map === G.me.map) { const q = gdist(this, p); if (q < d) { d = q; b = p; } } if (!b) return; const c = G.area.rooms[1]; if (this.lost < 150 || gdist(this, c) < 12) { this.face(b, .7); this.look(b); } else { this.stride(c, spd * .7); this.look(null); } }
  /* 고개로 바라보기 */
  look(t, k = 30) { if (!t) return; const a = angDiff(this.ry, dirTo(this, t)); this.add({ hy: clamp(a, -1.1, 1.1) }, k); }
  leave(to, limp) {
    const F = G.area, now = F.roomAt(this.x, this.z), c = F.rooms.map((_, i) => i).filter(i => i !== now && i !== 0 && i !== F.def.nest); this.goal = to ?? pick(c); if (this.goal === undefined || F.rooms.length < 3 || this.goal === now) { if (limp) { this.nest = 1; this.st = 'sleep'; this.sT = 3600; } this.stay = 5000; return; }
    this.way = this.kind === 'owl' && !limp ? F.route(now, this.goal) : [F.rooms[this.goal]]; this.wpT = 0; this.end = false; this.limp = limp; this.st = 'travel'; this.act = null; this.hot = null; this.to(); cast('M', limp ? 'limp' : 'move', this.kind);
  }
  /* 맞았을 때의 반짝임, 모습을 감출 때의 흩어짐 */
  tint() { const b = this.b, h = b.hit.value, f = this.fade ?? 1; b.clk.value = this.life; b.lit.value += ((this.st === 'dead' && !this.cap ? .12 : 1) - b.lit.value) * .05; if (f < 1) h.set(.55, .78, 1, f - 1); else h.set(1, .35, .2, this.flash / 4); }
  bleed(d) { this.hp -= d; if (G.q && G.q.def.type === 'capture') this.hp = Math.max(this.hp, this.max * .04); if (this.hp <= 0) this.die(); }
}
/* 방장 쪽에서 실제로 체력을 깎는다 */
export function hurtMon(m, pid, dmg, pd, ki, stun, sta, stv, top, x, y, z, from) {
  if (!m || m.st === 'dead') return; const P0 = MON[m.kind].parts[pid]; if (!P0) return; dmg = num(dmg, 0, 9000); pd = num(pd, 0, 12000); if (m.st === 'sleep') { m.nest = 0; m.st = 'flinch'; m.sT = 50; cast('F', 'growl', m.x, m.z, 0, m.uid); } if (m.st === 'calm') m.alert = 1; if (m.st === 'travel' && !m.limp) m.alert = 1; if (!m.foes().length) m.lost += 90;
  m.hp -= dmg; if (G.q && G.q.def.type === 'capture') m.hp = Math.max(m.hp, m.max * .04); m.mad[from] = (m.mad[from] || 0) + dmg; for (const k in m.mad) m.mad[k] *= .995; if (m.hp <= 0) { m.die(); return; } m.pd[pid] = (m.pd[pid] || 0) + pd; const free = !OPEN[m.st] || m.st === 'dizzy', solid = m.ballK > .5 && !top;
  if (P0.brk && !P0.cut && !m.brk[pid] && m.pd[pid] >= P0.brk * m.max) { cast('B', m.uid, pid); if (free && !solid) m.knock('flinch', 60); } if (P0.cut && !m.sev && ki !== 1 && m.pd[pid] >= P0.brk * m.max) { cast('C', m.uid, ...tailSpot(m)); m.sev = true; if (free) { m.unball(); m.knock('down', DOWN.tail); } }
  m.fl += dmg; if (['foot', 'paw', 'claw', 'fin'].includes(pid)) m.leg += dmg; if (free && !solid) { if (top || m.leg > m.legMax) { m.leg = 0; m.legMax *= 1.22; m.knock('down', Math.max(DOWN.leg * .72, DOWN.leg * .92 ** (m.nTrip = (m.nTrip || 0) + 1))); cast('F', 'land', m.x, m.z, 3, m.uid); } else if (m.fl > m.flMax) { m.fl = 0; m.flMax *= 1.08; const air = m.up > 1.2 && !m.X.fly; m.knock(air ? 'down' : 'flinch', air ? DOWN.air : 40); } }
  if (stun) { m.stn += num(stun, 0, 300); if (m.stn > m.stnMax && free) { m.stn = 0; m.stnMax *= 1.55; m.unball(); m.knock('stun', DOWN.stun); cast('M', 'stun', m.kind); } } if ((sta === 'poison' || sta === 'sleep') && stv > 0) { m.bu[sta] += num(stv, 0, 90); if (m.bu[sta] > m.buMax[sta]) { m.bu[sta] = 0; m.buMax[sta] *= 1.5; if (sta === 'poison') { m.pois = 900; cast('M', 'poison', m.kind); } else if (free) { m.unball(); m.knock('sleep', 560); cast('M', 'sleepy', m.kind); } } }
  m.ang += dmg; if (!m.rage && !m.tired && m.ang > m.max * .16) m.wantRage = 1;
}
/* 의뢰 진행은 game.js 가 맡는다 */
export const addFaint = n => G.addFaint?.(n), finishQuest = w => G.finish?.(w);
