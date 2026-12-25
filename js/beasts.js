'use strict';
/* 몬스터의 생각과 공격. 방장 쪽에서만 생각하고(cast), 결과는 모두의 화면에서 똑같이 일어난다(doEv). */
const MST = ['calm', 'notice', 'fight', 'flinch', 'down', 'stun', 'trap', 'zap', 'sleep', 'dizzy', 'travel', 'blind', 'dead'];
const EYES = ['open', 'angry', 'shut'];
const gdist = (a, b) => Math.hypot(a.x - b.x, (a.y - b.y) * FLAT);
const gang = (a, b) => Math.atan2((b.y - a.y) * FLAT, b.x - a.x);
const r2 = v => Math.round(v * 100) / 100;
function cast(...e) { e = e.map(v => typeof v === 'number' ? r2(v) : v); doEv(e); Net.ev(e); }

/* ── 모두의 화면에서 일어나는 일 ── */
function inShape(s, x, y, a, b, c, px, py, pad = 4) {
  const dx = px - x, dy = (py - y) * FLAT, d = Math.hypot(dx, dy); if (s === 'c') return d < a + pad; if (s === 'd') return d < a + pad && d > b - 2;
  if (s === 'n') return d < c + pad && (d < 14 || Math.abs(angDiff(a, Math.atan2(dy, dx))) < b / 2 + .08); const u = dx * Math.cos(a) + dy * Math.sin(a), v = -dx * Math.sin(a) + dy * Math.cos(a); return u > -8 && u < b + pad && Math.abs(v) < c + pad;
}
const SHOTSPR = { petal: () => pick(S.petal), seed: () => S.seed, spine: () => S.spine, flake: () => S.flake, leaf: () => pick(S.leafs) };
const uidMon = u => G.mons.find(m => m.uid === u);
function doEv(e) {
  const N = i => num(e[i]), h = G.me; if (G.mode !== 'field') return;
  switch (e[0]) {
    case 'T': G.tele.push({ s: e[1], x: N(2), y: N(3), a: N(4), b: N(5), c: N(6), d: Math.max(1, N(7)), t: 0 }); break;
    case 'S': {
      const [s, x, y, a, b, c, dmg, kind, bad] = [e[1], N(2), N(3), N(4), N(5), N(6), N(7), N(8), e[9]]; if (inShape(s, x, y, a, b, c, h.x, h.y)) hitMe(dmg, kind, x, y, bad); if (G.bean && inShape(s, x, y, a, b, c, G.bean.x, G.bean.y, 0) && Math.random() < .5) G.bean.hit();
      for (const o of G.objs) if (!o.dead && ['keg', 'bigkeg', 'gim'].includes(o.k) && (o.k === 'gim' ? Net.host : o.own) && inShape(s, x, y, a, b, c, o.x, o.y)) detonate(o, 1); break;
    }
    case 'P': { const [ty, x, y, a, sp, n, sr, dmg, bad] = [e[1], N(2), N(3), N(4), N(5), num(e[6], 1, 40), N(7), N(8), e[9]]; for (let i = 0; i < n; i++) shot(ty, x, y, a + (n > 1 ? (i / (n - 1) - .5) * sr : 0), sp, dmg, bad); Snd.play(ty === 'flake' ? 'ice' : 'spit'); break; }
    case 'Y': G.emits.push({ x: N(1), y: N(2), a: N(3), sp: N(4), n: num(e[5], 1, 90), iv: num(e[6], 1, 60), st: N(7), arms: num(e[8], 1, 6), dmg: N(9), ty: e[10], t: 0 }); break;
    case 'L': G.lobs.push({ k: e[1], x0: N(2), y0: N(3), x1: N(4), y1: N(5), d: num(e[6], 4, 200), h: N(7), r: N(8), dmg: N(9), kind: N(10), bad: e[11], t: 0 }); if (e[8] > 0) G.tele.push({ s: 'c', x: N(4), y: N(5), a: N(8), b: 0, c: 0, d: num(e[6], 4, 200), t: 0 }); break;
    case 'A': G.areas.push({ k: e[1], x: N(2), y: N(3), r: N(4), life: num(e[5], 1, 1200), dmg: N(6), vx: N(7), vy: N(8), t: 0 }); break;
    case 'W': G.waves.push({ x: N(1), y: N(2), r: N(3), sp: N(4), max: N(5), dmg: N(6) }); break;
    case 'V': G.tides.push({ dir: N(1), x: N(2), gy: N(3), gh: N(4), sp: N(5), dmg: N(6), y0: N(7), y1: N(8), len: N(9), go: 0 }); break;
    case 'R': { const x = N(1), y = N(2), far = N(3), lv = G.stat.S('ear'); Snd.play('roar'); quake(6); fx({ k: 'ring', x, y: y - 20, s: far, life: 26, c: '#fff' }); fx({ k: 'ring', x, y: y - 20, s: far * .7, life: 20, c: '#ffd166' }); if (gdist({ x, y }, h) < far && lv < 2 && !h.inv && ['', 'atk', 'charge', 'draw', 'drink', 'whet', 'gather', 'shoot'].includes(h.act)) { h.fin = null; h.start('cover', lv ? 24 : 50, { kx: 0, ky: 0 }); word(h.x, h.y - 36, '으악!', '#fff'); } break; }
    case 'F': fxEv(e[1], N(2), N(3), e[4]); break;
    case 'B': { const m = uidMon(e[1]); if (!m || !MON[m.kind].parts[e[2]]) break; m.brk[e[2]] = 1; const c = circles(m).find(q => q[0] === e[2]) || [0, m.x, m.y - 30]; Snd.play('break'); freeze(9); if (!Net.on) G.slow = 14; quake(8); G.white = .25; burst(c[1], c[2] + 14, 40, R.crystal.concat('#fff'), 4.4, { z: 14, up: 1.6, life: 46 }); word(c[1], c[2] - 26, MON[m.kind].parts[e[2]].n + ' 결정 부수기!', '#e6b8ff', 1); const dr = MON[m.kind].parts[e[2]].drop; if (dr) { G.breaks.push([m.kind, dr]); if (Math.random() < .5) G.shines.push({ k: 'drop', id: dr, x: c[1] + rnd(-20, 20), y: m.y + rnd(8, 20), t: 0 }); } break; }
    case 'C': {
      const m = uidMon(e[1]); if (!m) break; m.sev = true; const c = MON[m.kind].parts.tail.c[0], x = m.x + m.face * c[0] * m.scale, z = m.z - c[1] * m.scale; Snd.play('cutoff'); freeze(11); if (!Net.on) G.slow = 18; quake(9); G.white = .3; burst(x, m.y - z, 26, R.crystal.concat('#fff', '#ffe9a0'), 3.6); word(x, m.y - z - 34, '꼬리 자르기!', '#ffe45e', 1);
      const [tx, ty] = Number.isFinite(e[4]) && Number.isFinite(e[5]) ? [N(4), N(5)] : tailSpot(m); addTail({ uid: m.uid, kind: m.kind, x: tx, y: ty, x0: x, y0: m.y, z0: z, f: m.face, s: r2(m.scale), t: 0 }); break;
    }
    /* 토벌(hunt) 또는 포획(nap). 토벌하면 결정이 모두 깨지며 쓰러지고, 포획하면 덩굴에 감긴 채 잠든다 */
    case 'D': {
      const m = uidMon(e[1]); if (!m) break; const nap = e[2] === 'nap'; m.st = 'dead'; m.eye = 'shut'; m.cap = nap ? 1 : 0; m.nc = nap ? 0 : 1; m.cv = nap ? 0 : 3; m.touch = m.beam = null; m.dk = e[3] ? FALL[1] - 2 : 0;
      if (nap) { Snd.play('catch'); freeze(8); G.slow = 20; G.white = .35; quake(4); fx({ k: 'ring', x: m.x, y: m.y - 14, s: 74, life: 24, c: '#d5bcf8' }); burst(m.x, m.y, 26, R.leaf.concat('#fff', '#e7b5f5'), 2.6, { z: 16, up: 1.3, life: 46 }); word(m.x, m.y - 94, '포획!', '#a9f0ea', 1); }
      else { Snd.play('break'); Snd.play('boom'); if (!e[3]) Snd.play('dying'); freeze(16); G.slow = 46; G.white = .6; quake(12); for (let i = 0; i < 3; i++) setTimeout(() => burst(m.x + rnd(-30, 30), m.y - 6, 34, R.crystal.concat('#fff'), 4.6, { z: rnd(10, 46), up: 1.5, life: 60 }), i * 130); }
      onMonDown(m, e[2]); break;
    }
    case 'M': UI.beastNote(e[1], e[2]); break;
    case 'Z': { const m = uidMon(e[1]); if (m) word(m.x, m.y - 96, '화났다!', '#ff7a4d', 1); Snd.play('warn'); break; }
  }
}
function fxEv(n, x, y, p) {
  if (n === 'land') { Snd.play('land'); quake(6); dust(x, y, 16); fx({ k: 'ring', x, y, s: num(p, 10, 200) || 50, life: 16, c: '#fff' }); } else if (n === 'bump') { Snd.play('land'); quake(5); dust(x, y, 10); }
  else if (n === 'bloom') { Snd.play('pop'); for (let i = 0; i < 40; i++) { const a = rnd(TAU), v = rnd(1, 3.4); fx({ k: 'spr', spr: pick(S.petal), x, y, z: 26, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .7, vz: rnd(.2, 1.4), g: .05, life: rnd(26, 50), spin: rnd(-.2, .2) }); } }
  else if (n === 'boom') { Snd.play('boom'); quake(5); fx({ k: 'boom', x, y: y - 6, s: num(p, 8, 80) || 26, life: 16 }); burst(x, y, 16, R.ember.concat('#fff'), 3); } else if (n === 'gust') { Snd.play('whoosh'); for (let i = 0; i < 26; i++) { const a = num(p) + rnd(-.9, .9); fx({ x, y, z: rnd(6, 30), vx: Math.cos(a) * rnd(2, 5), vy: Math.sin(a) * rnd(2, 5) / FLAT, life: rnd(14, 28), c: pick(['#fff', '#dff0ff', '#b4d0ef']) }); } }
  else if (n === 'zap') { Snd.play('zap'); burst(x, y, 20, ['#ffe45e', '#fff'], 3); } else if (n === 'trap') { Snd.play('trap'); quake(6); dust(x, y, 14); burst(x, y, 12, R.leaf, 2); } else if (n === 'song') { Snd.play('whale'); for (let i = 0; i < 24; i++) fx({ x: x + rnd(-90, 90), y: y + rnd(-60, 40), z: rnd(0, 40), vz: rnd(.3, 1), life: 50, c: pick(['#ffb3cd', '#a9f0ea', '#ffbe5c', '#fff']) }); } else if (n === 'blizz') { Snd.play('ice'); Snd.play('whoosh'); quake(5); for (let i = 0; i < 50; i++) { const a = rnd(TAU), r = rnd(44, 160); fx({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r / FLAT, z: rnd(0, 50), vx: -Math.sin(a) * 2.5, vy: Math.cos(a) * 2, life: rnd(14, 34), c: pick(['#fff', '#dff0ff']), s: 3 }); } }
  else if (n === 'flash') { Snd.play('flash'); G.white = .9; fx({ k: 'ring', x, y, s: 150, life: 22, c: '#fff' }); } else Snd.play(n);
}
/* 자는 몬스터 머리 위로 zZ가 떠오르는 곳 */
const ZAT = { snail: [58, 36], turtle: [60, 28], hedge: [58, 28], owl: [30, 84], whale: [74, 74] };
/* 쓰러진 몸에서 갇혀 있던 계절이 풀려난다 */
const SEASONBIT = { spring: () => ({ k: 'spr', spr: pick(S.petal) }), summer: () => ({ c: pick(['#a9f0ea', '#ffffff', '#ffe27a']), s: 3 }), autumn: () => ({ k: 'spr', spr: pick(S.leafs) }), winter: () => rnd() < .38 ? { k: 'spr', spr: S.flake } : { c: pick(['#ffffff', '#ffffff', '#d5ecff']), s: 2 } };
function freeSeason(m) { const one = SEASONBIT[MON[m.kind].season], all = Object.values(SEASONBIT); for (let i = 0; i < (one ? 38 : 72); i++) { const a = rnd(TAU), v = rnd(.4, 2); fx({ x: m.x + rnd(-28, 28), y: m.y + rnd(-5, 5), z: rnd(6, 40), vx: Math.cos(a) * v, vy: Math.sin(a) * v * .5, vz: rnd(.6, 2), g: .02, life: rnd(60, 125), spin: rnd(-.12, .12), ...(one || all[i % 4])() }); } }
function shot(ty, x, y, a, sp, dmg, bad) { if (G.shots.length > 260 || !SHOTSPR[ty]) return; const vx = Math.cos(a) * sp, vy = Math.sin(a) * sp / FLAT; G.shots.push({ k: ty, spr: SHOTSPR[ty](), own: 0, x, y, z: 13, vx, vy, a: Math.atan2(vy, vx), t: 0, life: 210, dmg, bad, spin: ty === 'spine' || ty === 'seed' ? 0 : .13 }); }

/* 날아다니는 것, 바닥에 남는 것 */
function updHaz() {
  const h = G.me, F = G.field; for (const w of G.tele) w.t++; G.tele = G.tele.filter(w => w.t < w.d);
  for (const s of G.shots) { s.t++; s.x += s.vx; s.y += s.vy; if (s.own) { s.d += Math.hypot(s.vx, s.vy); if (s.own === 1 && shotHit(s)) s.t = 1e9; } else if (Math.hypot(h.x - s.x, (h.y - s.y) * 1.3) < 9) { hitMe(s.dmg, 0, s.x - s.vx * 9, s.y - s.vy * 9, s.bad); if (h.act !== 'roll') s.t = 1e9; } if (s.t < 1e8 && F.at(s.x, s.y) < (F.season === 'sky' ? -60 : -12)) { s.t = 1e9; if (s.own) burst(s.x, s.y, 3, ['#fff'], 1); } } G.shots = G.shots.filter(s => s.t < s.life);
  for (const e of G.emits) { if (e.t++ % e.iv === 0) { for (let i = 0; i < e.arms; i++) shot(e.ty, e.x, e.y, e.a + i / e.arms * TAU, e.sp, e.dmg); e.a += e.st; e.n--; if (e.n % 3 === 0) Snd.play('spit'); } } G.emits = G.emits.filter(e => e.n > 0);
  for (const l of G.lobs) { l.t++; if (l.t >= l.d) landLob(l); } G.lobs = G.lobs.filter(l => l.t < l.d);
  for (const a of G.areas) {
    a.t++; const d = Math.hypot(h.x - a.x, (h.y - a.y) * FLAT), on = d < a.r && h.act !== 'roll' && h.z < 4;
    if (a.k === 'slime' && on && a.t > 8) h.bad.slow = Math.max(h.bad.slow || 0, 12); if (a.k === 'mine' && d < a.r + 3 && a.t > 14 && hitMe(a.dmg, 0, a.x, a.y, 'pois')) { a.t = a.life; burst(a.x, a.y, 10, R.burr, 2); }
    if (a.k === 'torn') { const nx = a.x + a.vx, ny = a.y + a.vy; if (F.at(nx, a.y) < 14) a.vx *= -1; if (F.at(a.x, ny) < 14) a.vy *= -1; a.x += a.vx; a.y += a.vy; if (d < a.r) hitMe(a.dmg, 1, a.x, a.y); if (a.t % 3 === 0) fx({ k: 'spr', spr: pick(S.leafs), x: a.x + rnd(-12, 12), y: a.y, z: rnd(0, 40), vx: rnd(-1, 1), vz: 1, life: 20, spin: .3 }); }
    if (a.k === 'melon' && a.t >= a.life) { fxEv('boom', a.x, a.y, 30); burst(a.x, a.y, 18, R.red.concat(R.melon), 3); if (inShape('c', a.x, a.y, a.r, 0, 0, h.x, h.y)) hitMe(a.dmg, 1, a.x, a.y, 'wet'); if (Math.random() < .55) G.shines.push({ k: 'slice', x: a.x, y: a.y, t: 0 }); }
    if (a.k === 'rain' && a.t > 18) { if (a.t % 3 === 0) { const x = a.x + rnd(-26, 26), y = a.y + rnd(-20, 20); fx({ k: 'spr', spr: S.arrow, r: Math.PI / 2, x, y, z: 92, vz: -9, life: 10 }); } if (a.own && a.t % 11 === 0) for (const m of G.mons) if (hittable(m)) { const q = circles(m).filter(c => Math.hypot(c[1] - a.x, (c[2] - a.y + 14) * .8) < c[3] + a.r); if (q.length) { const c = pick(q); strikeMon(m, c[0], { mv: .24, kind: 'pierce', x: c[1] + rnd(-8, 8), y: c[2] + rnd(-8, 8), hs: 0, shot: 1, stun: 0 }); } } }
  } G.areas = G.areas.filter(a => a.t < a.life);
  for (const w of G.waves) { w.r += w.sp; const d = Math.hypot(h.x - w.x, (h.y - w.y) * FLAT); if (!w.hit && Math.abs(d - w.r) < 7) { w.hit = 1; hitMe(w.dmg, 1, w.x, w.y); } } G.waves = G.waves.filter(w => w.r < w.max);
  for (const w of G.tides) { w.x += w.dir * w.sp; w.go += w.sp; if (!w.hit && Math.abs(h.x - w.x) < 10) { w.hit = 1; if (Math.abs(h.y - w.gy) > w.gh / 2) hitMe(w.dmg, 1, w.x - w.dir * 20, h.y, 'wet'); } if (G.t % 2 === 0) fx({ x: w.x, y: rnd(w.y0, w.y1), z: rnd(4, 26), vx: w.dir * 1.5, vz: 1, g: .1, c: pick(['#fff', '#a9f0ea']), life: 16 }); } G.tides = G.tides.filter(w => w.go < w.len);
  for (const o of G.objs) { o.t++; if ((o.k === 'keg' || o.k === 'bigkeg') && o.own && o.t > 420) detonate(o, 1); if (o.dead && o.back && --o.back <= 0) { o.dead = 0; o.back = 0; o.t = 0; } if (Net.host && !o.dead && (o.k === 'vtrap' || o.k === 'ztrap') && o.t > 26) for (const m of G.mons) if (m.st !== 'dead' && m.st !== 'trap' && m.st !== 'zap' && m.z < 8 && m.kind !== 'whale' && Math.hypot(m.x - o.x, (m.y - o.y) * FLAT) < 27) { o.dead = 1; Net.ev(['ox', o.id]); const z = o.k === 'ztrap', d = Math.round((z ? 420 : 500) / (1 + m.nTrap++ * .4)); m.ball(0); m.knock(z ? 'zap' : 'trap', d); m.x = lerp(m.x, o.x, .7); m.y = lerp(m.y, o.y, .7); cast('F', z ? 'zap' : 'trap', o.x, o.y, 0); break; } }
  G.objs = G.objs.filter(o => !o.dead || o.back);
  for (const s of G.shines) { s.t++; if (s.vz !== undefined) { s.z = Math.max(0, s.z + s.vz); s.vz -= .2; if (s.z <= 0) s.vz = 0; } if (s.t > 20 && Math.hypot(h.x - s.x, h.y - s.y) < 14 && h.act !== 'down') { if (s.k === 'slice') { s.t = 1e9; heal(12); } if (s.k === 'drop') { s.t = 1e9; pickup(s.id, 1, s.x, s.y); } } } G.shines = G.shines.filter(s => s.t < 9000); updTails();
}

/* ── 잘린 꼬리 ── 날아가 땅에 떨어진 뒤, 의뢰가 끝날 때까지 그 자리에 남는다. 갈무리는 각자 자기 몫으로 두 번 */
const TAILN = 2, TAILF = 46, tailGot = new Map(), tailKey = t => [t.uid, t.kind, Math.round(t.x), Math.round(t.y)].join();
const isMon = k => typeof k === 'string' && Object.hasOwn(MON, k);
/* 몬스터에게 가려지지 않는, 뒤쪽 앞자리에 떨어뜨린다 */
function tailSpot(m) {
  const F = G.field, far = (Math.abs(MON[m.kind].parts.tail.c[0][0]) + 15) * m.scale; let b = null, bs = -1e9;
  for (const [k, w] of [[1, 9], [1.35, 6], [.6, 4], [1.8, 0], [-1, -8], [-1.4, -10], [0, -12]]) for (const dy of [20, 30, 12, 44, 2, -14, -34]) {
    const x = Math.round(m.x - m.face * far * k), y = Math.round(m.y + dy); if (!F.free(x, y, 14) || !sees(m, { x, y })) continue;
    let v = w - Math.abs(dy - 22) * .3; for (const n of F.nodes) if (n.n > 0 && Math.hypot(n.x - x, n.y - y) < 40) v -= 9; for (const t of G.tails) if (Math.hypot(t.x - x, t.y - y) < 50) v -= 12; if (F.box && Math.hypot(F.box.x - x, F.box.y - y) < 60) v -= 20; for (const p of F.props) if (p.y > y && p.y - p.s.height < y + 4 && Math.abs(p.x - x) < p.s.width / 2 + 18) v -= 14; /* 나무 뒤는 피한다 */ if (v > bs) { bs = v; b = [x, y]; }
  }
  return b || [Math.round(m.x), Math.round(m.y + 4)];
}
function addTail(o) { const t = { x0: o.x, y0: o.y, z0: 0, out: 0, ...o }; t.n = TAILN - (tailGot.get(tailKey(t)) || 0); G.tails = G.tails.filter(q => q.uid !== t.uid); G.tails.push(t); }
/* 지금 위치와 높이와 기울기 */
function tailAt(t) {
  if (t.t < TAILF) { const k = t.t / TAILF; return [lerp(t.x0, t.x, k), lerp(t.y0, t.y, k), t.z0 * (1 - k) + Math.sin(k * Math.PI) * 54, -(1 - k) * TAU * t.f * (t.kind === 'whale' ? 1 : 2)]; }
  const k = t.t - TAILF, z = k < 15 ? Math.sin(k / 15 * Math.PI) * 11 : k < 24 ? Math.sin((k - 15) / 9 * Math.PI) * 4 : 0; return [t.x, t.y, z, k > 24 && k < 200 ? Math.sin(k * .55) * .13 * (1 - k / 200) : 0];
}
function updTails() {
  for (const t of G.tails) {
    t.t++; if (t.out > 0) t.out--; if (t.t < TAILF && t.t % 2 === 0) { const [x, y, z] = tailAt(t); fx({ x: x + rnd(-8, 8), y, z: z + 8, vz: .3, life: 22, c: pick(R.crystal.concat('#fff')) }); }
    if (t.t === TAILF) { Snd.play('land'); quake(t.kind === 'whale' ? 6 : 3); dust(t.x, t.y, 12); fx({ k: 'ring', x: t.x, y: t.y, s: 30, life: 16, c: '#fff' }); } if (t.t === TAILF + 15) { Snd.play('step'); dust(t.x, t.y, 5); }
    if (t.n > 0 && t.t > TAILF && t.t % 26 === 0) fx({ k: 'plus', x: t.x + rnd(-16, 16), y: t.y, z: rnd(4, 20), vz: .25, life: 26, c: pick(['#fff', '#ffe45e', '#e6b8ff']) });
  }
}
/* 첫 번째는 꼭 꼬리, 두 번째는 여러 가지 */
function tailLoot(t) { const c = MON[t.kind].carve, id = MON[t.kind].parts.tail.cut; return t.n >= TAILN ? id : roll1([[id, 52], [c[0][0], 18], [c[1][0], 24], [c[c.length - 1][0], 6]]); }
function carveTail(t, h) { if (t.n <= 0) return; const id = tailLoot(t); t.n--; tailGot.set(tailKey(t), TAILN - t.n); pickup(id, 1, t.x, t.y - 6); if (ITEM[id].r > 4) rare(h); if (!t.n) { t.out = 46; dust(t.x, t.y, 10); burst(t.x, t.y, 14, R.crystal.concat('#fff'), 1.6, { z: 6 }); } }
function landLob(l) {
  const { x1: x, y1: y } = l, h = G.me; if (l.r > 0 && l.k !== 'melon' && inShape('c', x, y, l.r, 0, 0, h.x, h.y)) hitMe(l.dmg, l.kind, x, y, l.bad);
  if (l.k === 'slime') { G.areas.push({ k: 'slime', x, y, r: 21, life: 330, t: 0 }); Snd.play('pop'); burst(x, y, 8, R.leaf, 1.6); } if (l.k === 'melon') { G.areas.push({ k: 'melon', x, y, r: 34, life: 52, t: 0, dmg: l.dmg }); G.tele.push({ s: 'c', x, y, a: 34, b: 0, c: 0, d: 52, t: 0 }); Snd.play('land'); dust(x, y, 4); }
  if (l.k === 'burr') { G.areas.push({ k: 'mine', x, y, r: 9, life: 560, t: 0, dmg: l.dmg }); dust(x, y, 2); } if (l.k === 'nut') fxEv('boom', x, y, 22); if (l.k === 'icicle') { Snd.play('ice'); quake(2); burst(x, y, 12, R.frost.concat('#fff'), 2.4); }
  if (l.k === 'love') { if (l.own) heal(Math.round(G.stat.hp * .3)); burst(x, y, 10, R.pink, 1.4, { z: 16 }); }
  if (l.k === 'flash') { fxEv('flash', x, y); if (Net.host) for (const m of G.mons) if (m.st !== 'dead' && m.st !== 'sleep' && gdist(m, { x, y }) < 170) { const fly = m.z > 8, n = m.nBlind = (m.nBlind || 0) + 1; m.ball(0); m.fade = 1; m.knock(fly ? 'down' : 'blind', Math.round((fly ? 260 : 210) / (1 + (n - 1) * .3))); if (fly) cast('F', 'land', m.x, m.y, 40); } }
  if (l.k === 'lull') { Snd.play('sleep'); for (let i = 0; i < 16; i++) fx({ k: 'puff', x: x + rnd(-16, 16), y: y + rnd(-10, 10), z: 4, vz: .5, life: 34, s: rnd(4, 8), c: pick(R.violet) }); if (Net.host) for (const m of G.mons) if (gdist(m, { x, y }) < 62 && (m.st === 'trap' || m.st === 'zap' || m.st === 'sleep')) { m.lull = (m.lull || 0) + 1; if (m.lull >= 2 && m.hp < m.max * .25 && m.kind !== 'whale') m.die('nap'); else if (m.lull >= 2) cast('M', 'strong', m.kind); } }
}

/* 언덕이나 물 너머에 있으면 길을 돌아간다 */
const sees = (m, t) => { const n = Math.ceil(Math.hypot(t.x - m.x, t.y - m.y) / 12); for (let i = 1; i < n; i++) if (G.field.at(lerp(m.x, t.x, i / n), lerp(m.y, t.y, i / n)) < -3) return false; return true; };
function* detour(m) { for (let i = 0; i < 300; i++) { const t = m.tg(); if (i % 12 === 0 && (sees(m, t) || (i && m.end))) return; m.stride(t, MON[m.kind].spd * 1.7 * m.sp); m.look(m.wp || t); yield; } }

/* ── 몬스터 하나 ── */
let monUid = 1;
class Beast {
  constructor(kind, o = {}) {
    const D = MON[kind]; Object.assign(this, { kind, uid: monUid++, x: 0, y: 0, z: 0, face: -1, st: 'calm', sT: 0, act: null, p: newPose(), pt: newPose(), eye: 'open', brk: {}, sev: false, pd: {}, tail: 0, t: 0, walk: 0, flash: 0, rage: 0, tired: 0, pois: 0, scale: 1, fade: 1, tilt: 0, spv: 0, touch: null, beam: null, hard: 0, cool: 60, stay: 5200, fl: 0, leg: 0, stn: 0, ang: 0, bu: { poison: 0, sleep: 0 }, nTrap: 0, mad: {}, room: 1, last: null, sp: 1, phase: 0 }, o);
    const k = (o.mul || 1) * (1 + .62 * ((o.n || 1) - 1)); this.max = Math.round((this.hard ? D.hhp : D.hp) * k); this.hp = this.max; this.pow = (this.hard ? D.hpow : D.pow) * (o.mul ? 1.4 : 1); this.flMax = this.max * .085; this.legMax = this.max * .055; this.stnMax = 130 * (this.hard ? 1.4 : 1); this.buMax = { poison: 100, sleep: 130 }; this.scale = o.scale || (this.hard ? 1.1 : rnd(.94, 1.06));
  }
  pw(k) { return this.pow * k * (this.rage ? 1.14 : 1); }
  q(f) { return Math.max(3, Math.round(f / this.sp)); }
  pose(o = {}) { for (const k of POSE) if (k !== 'md' && k !== 'sp') this.pt[k] = o[k] || 0; }
  ball(v) { if (this.p.md !== v) { this.p.md = this.pt.md = v; this.p.sp = 0; this.spv = 0; if (!v) this.touch = null; } }
  look(t) { if (Math.abs(t.x - this.x) > 7) this.face = t.x > this.x ? 1 : -1; }
  /* 뛰다가 벽 틈에 끼었으면 가까운 넓은 곳으로 미끄러져 나온다 */
  slip(p, v) { const d = Math.hypot(p.x - this.x, p.y - this.y) || 1, s = Math.min(d, Math.max(1.2, v)); this.x += (p.x - this.x) / d * s; this.y += (p.y - this.y) / d * s; this.walk += s * .16; }
  go(a, v) {
    const F = G.field, r = MON[this.kind].rad, ox = this.x, oy = this.y; if (!F.free(ox, oy, r)) { const i = F.cell(this, r); if (i >= 0) { this.slip(F.spot(i), v); return false; } }
    const b = F.move(this, Math.cos(a) * v, Math.sin(a) * v / FLAT, r); this.walk += Math.hypot(this.x - ox, this.y - oy) * .16; return b;
  }
  /* t 쪽으로 걷는다. 곧장 갈 수 없으면 길을 찾아 돌아간다 */
  stride(t, v) {
    if (!(this.wpT > this.t) || (this.wp && gdist(this, this.wp) < 6)) {
      const F = G.field, r = MON[this.kind].rad, i = F.cell(this, r), p = i >= 0 && F.spot(i), still = this.wpT === this.t && Math.hypot(this.x - this.ox, this.y - this.oy) < 3; this.ox = this.x; this.oy = this.y; this.wpT = this.t + 12; this.wp = F.clear(this, t, r, 44) && sees(this, t) ? null : F.way(this, t, r); this.esc = still ? this.wp || t : p && !F.clear(this, p, r) ? p : null; /* 좁은 목에 걸려 제자리면 그대로 비집고 지나간다 */ this.end = i >= 0 && gdist(this, F.spot(F.cell(t, r))) < 18;
    }
    if (this.esc) this.slip(this.esc, v); else this.go(gang(this, this.wp || t), v);
  }
  reach(tx, ty, max) { const d = Math.hypot(tx - this.x, ty - this.y), n = Math.ceil(Math.min(d, max) / 6); let x = this.x, y = this.y; for (let i = 1; i <= n; i++) { const k = Math.min(max, d) / (d || 1) * i / n, a = this.x + (tx - this.x) * k, b = this.y + (ty - this.y) * k; if (!G.field.free(a, b, 15)) break; x = a; y = b; } return [x, y]; }
  foes() { const o = []; if (G.me && G.me.act !== 'down' && !G.over) o.push(G.me); for (const p of G.pals.values()) if (p.map === G.me.map && !p.down) o.push(p); return o; }
  tg() { if (this.tgt && (this.tgt.act === 'down' || this.tgt.down || (this.tgt !== G.me && this.tgt !== G.bean && !G.pals.has(this.tgt.id)))) this.tgt = null; return this.tgt || this.choose() || { x: this.x + this.face * 60, y: this.y }; }
  choose() { const f = this.foes(); if (!f.length) return this.tgt = null; let b = null, s = -1e9; for (const p of f) { const v = -gdist(this, p) * .8 + rnd(150) + (this.mad[p === G.me ? 'me' : p.id] || 0) / this.max * 160; if (v > s) { s = v; b = p; } } if (G.bean && G.bean.st !== 'ko' && gdist(this, G.bean) < 90 && Math.random() < .16) b = G.bean; return this.tgt = b; }
  knock(st, d) {
    if (this.st === 'dead') return; this.act = null; this.touch = null; this.beam = null; this.fade = 1; if (this.z > 6) this.z = Math.min(this.z, 30); this.st = st; this.sT = Math.round(d); this.pose(); if (st !== 'flinch') this.ball(0); this.eye = ['stun', 'sleep', 'zap', 'dizzy'].includes(st) ? 'shut' : st === 'blind' ? 'shut' : 'open'; this.cool = 26; if (st === 'down') this.rode = 0;
  }
  /* 토벌('hunt')되거나 포획('nap')된다. 넘어져 있을 때 토벌하면 그대로 축 늘어진다 */
  die(how = 'hunt') { if (this.st === 'dead') return; const nap = how === 'nap', low = this.st === 'down' && this.flopK > .5 ? 1 : 0; this.act = null; this.ball(0); this.pose(nap ? { hy: 5, hr: .12 } : {}); this.hp = 0; this.rage = this.tired = this.pois = 0; this.z = nap ? 0 : Math.min(this.z, 130); this.fz = 0; this.fade = 1; this.st = 'dead'; this.eye = 'shut'; cast('D', this.uid, how, low); }
  /* 마지막으로 울부짖고, 비틀거리다 넘어가서, 쿵. 하늘에 있었으면 떨어진 다음에 */
  fall() {
    if (!this.remote && this.z > 0 && this.dk > 4) { this.fz += .3; this.z = Math.max(0, this.z - this.fz); } const was = this.dk ?? 999, k = this.dk = was === FALL[1] - 1 && this.z > 3 ? was : was + 1; if (k === was) return;
    if (k < FALL[0]) this.pose({ hy: -8, hr: -.32, by: -3, w: .7 }); else if (k === FALL[0]) this.pose();
    if (k === FALL[1]) { Snd.play('fall'); quake(9); for (const d of [-32, 0, 32]) dust(this.x + d * this.scale, this.y + 2, 9); fx({ k: 'ring', x: this.x, y: this.y, s: 78, life: 20, c: '#fff' }); freeSeason(this); word(this.x, this.y - 80, '토벌!', '#ffe45e', 1); if (G.bean && gdist(G.bean, this) < 260) { G.bean.say = { e: '해냈다!', t: 130 }; Snd.play('hi'); } }
    if (k === FALL[1] + 14) { Snd.play('land'); quake(3); dust(this.x - 24, this.y + 2, 5); dust(this.x + 24, this.y + 2, 5); }
    if (carvable(this) && this.t % 22 === 0) fx({ k: 'plus', x: this.x + rnd(-44, 44) * this.scale, y: this.y + 1, z: rnd(6, 46), vz: .25, life: 26, c: pick(['#fff', '#ffe45e', '#e6b8ff']) });
  }
  ridden() { const h = G.me; if (h && h.act === 'ride' && h.rm === this) return true; for (const p of G.pals.values()) if (p.act === 'ride' && p.map === G.me.map && Math.hypot(p.x - this.x, p.y - this.y) < 60) return true; return false; }
  /* 모두의 화면에서 매 순간 */
  animate() {
    const vx = clamp(this.x - (this.lx ?? this.x), -6, 6), vy = clamp(this.y - (this.ly ?? this.y), -6, 6); this.vx = (this.vx || 0) + (vx - (this.vx || 0)) * .25; this.vy = (this.vy || 0) + (vy - (this.vy || 0)) * .25; this.lx = this.x; this.ly = this.y;
    this.t++; if (this.st === 'dead') { if (this.cap) this.dk++; else this.fall(); } if (this.flash > 0) this.flash--; for (const k of POSE) if (k !== 'sp' && k !== 'md') this.p[k] += (this.pt[k] - this.p[k]) * .24; if (this.p.md > .5) this.p.sp += this.spv;
    const S0 = this.st, on = (k, v, s) => { this[k] = (this[k] || 0) + (v - (this[k] || 0)) * s; if (Math.abs(this[k] - v) < .01) this[k] = v; }, rd = S0 === 'down' && this.ridden(); on('flopK', S0 === 'down' && !rd ? 1 : 0, .17); on('sitK', S0 === 'sleep' || this.cap ? 1 : 0, .09); on('limK', S0 === 'travel' && this.limp ? 1 : 0, .12); on('weakK', S0 === 'travel' && this.limp || this.tired > 0 && S0 === 'fight' && !this.act ? 1 : 0, .12); this.buck = rd ? Math.abs(Math.sin(this.t * .34)) * 7 : 0;
    const tl = rd ? Math.sin(this.t * .34) * .17 : S0 === 'trap' ? Math.sin(this.t * .5) * .06 : this.st === 'zap' ? Math.sin(this.t * 1.6) * .05 : this.st === 'dizzy' || this.st === 'stun' ? Math.sin(this.t * .09) * .09 : this.st === 'flinch' ? -.14 : 0; this.tilt += (tl - this.tilt) * .2; if (Math.abs(this.tilt) < .004) this.tilt = 0;
    if (this.touch && this.p.md > .5 && this.t % 4 === 0) dust(this.x, this.y + 2, 1); if (this.st === 'zap' && this.t % 9 === 0) burst(this.x + rnd(-20, 20), this.y, 3, ['#ffe45e', '#fff'], 1.6, { z: rnd(10, 40) }); if (this.pois > 0 && this.t % 14 === 0) fx({ k: 'puff', x: this.x + rnd(-26, 26), y: this.y, z: rnd(20, 50), vz: .5, life: 26, s: 4, c: '#bd74db' }); if (this.rage > 0 && this.t % 10 === 0) fx({ k: 'puff', x: this.x + this.face * 30 + rnd(-6, 6), y: this.y, z: 44, vz: .7, life: 22, s: 4, c: '#ffd9cf' });
    if ((this.st === 'sleep' || this.cap) && this.t % 40 === 0) { const [a, b] = ZAT[this.kind]; fx({ k: 'z', x: this.x + this.face * a * this.scale, y: this.y + 1, z: b * this.scale, vx: this.face * .2, vz: .4, life: 60, c: '#fff' }); }
    const h = G.me; if (this.touch && this.z < 20 && h && Math.hypot(h.x - this.x, (h.y - this.y) * FLAT) < this.touch[0] * this.scale) hitMe(this.touch[1], this.touch[2], this.x, this.y); if (this.touch && G.bean && this.z < 20 && gdist(G.bean, this) < this.touch[0]) G.bean.hit();
    if (this.beam && h) { const [a, L] = this.beam, x = this.x + this.face * 36, y = this.y; if (inShape('l', x, y, a, L, 7, h.x, h.y)) hitMe(this.pow * .7, 0, x, y, 'wet'); if (this.t % 2 === 0) { const r = rnd(L); fx({ x: x + Math.cos(a) * r, y: y + Math.sin(a) * r / FLAT, z: rnd(8, 18), vz: rnd(.5, 1.5), g: .1, life: 14, c: '#fff' }); } if (this.t % 16 === 0) Snd.play('jet'); }
  }
  update() {
    this.animate(); if (this.remote) { const f = .24, d = Math.hypot(this.tx - this.x, this.ty - this.y); if (d > 170) { this.x = this.tx; this.y = this.ty; } else { this.x += (this.tx - this.x) * f; this.y += (this.ty - this.y) * f; } this.z += (this.tz - this.z) * .34; this.walk += d * f * .16; return; }
    if (this.st === 'dead') return; if (this.rage > 0 && --this.rage === 0) { this.tired = 900; cast('M', 'tired', this.kind); } if (this.tired > 0) this.tired--; if (this.pois > 0) { this.pois--; if (this.pois % 30 === 0) this.bleed(this.max * .0021); if (this.st === 'dead') return; }
    this.sp = (this.rage ? 1.2 : this.tired ? .84 : 1) * (this.hard ? 1.1 : 1); const D = MON[this.kind];
    if (this.z > 0 && !this.act) { this.z = Math.max(0, this.z - 4); }
    if (['flinch', 'down', 'stun', 'trap', 'zap', 'sleep', 'dizzy', 'blind'].includes(this.st)) {
      if (this.st === 'sleep') { if (this.nest && this.t % 60 === 0) this.hp = Math.min(this.max * .3, this.hp + this.max * .004); } if (this.st === 'trap') this.pt.hx = Math.sin(this.t * .3) * 6; if (this.st === 'stun' && this.t % 60 === 0) cast('F', 'stun', this.x, this.y, 0);
      if (--this.sT <= 0) { this.st = 'fight'; this.eye = 'angry'; this.pose(); this.nest = 0; this.cool = 14; this.lull = 0; } return;
    }
    const near1 = this.foes().map(p => [gdist(this, p), p]).sort((a, b) => a[0] - b[0])[0];
    if (this.st === 'calm') { this.eye = 'open'; if (near1 && (near1[0] < ((near1[1].x - this.x) * this.face > 0 ? 125 : 74) || this.alert)) { this.st = 'notice'; this.alert = 0; this.act = roar(this, 0); this.tgt = near1[1]; return; } if (--this.cool <= 0) { this.wa = rnd(TAU); this.cool = rnd(90, 240); this.wgo = rnd() < .6; } if (this.wgo && this.cool > 40) { const r = G.field.rooms[this.room]; if (r && Math.hypot(this.x - r.x, this.y - r.y) > r.r * .5) this.wa = gang(this, r); this.face = Math.cos(this.wa) > 0 ? 1 : -1; this.go(this.wa, D.spd * .5); this.pose(); } else this.pose({ hy: 5 + Math.sin(this.t * .1) * 3, hr: .16 }); if (this.kind !== 'whale' && --this.stay < 0) this.leave(); return; }
    if (this.st === 'notice') { this.eye = 'angry'; if (!this.act || this.act.next().done) { this.act = null; this.st = 'fight'; this.cool = 20; } return; }
    if (this.st === 'travel') { this.eye = this.limp ? 'open' : 'angry'; const t = this.way[0]; if (!t) { this.ball(0); this.z = 0; this.pose(); this.room = this.goal; if (this.limp) { this.limp = 0; this.nest = 1; this.st = 'sleep'; this.eye = 'shut'; this.sT = 3600; this.pose({ hy: 6, hr: .15 }); cast('M', 'nap', this.kind); } else { this.st = near1 && near1[0] < 200 ? 'fight' : 'calm'; this.cool = 40; this.stay = rnd(4300, 6200); } return; } 
      /* 올빼미는 길 위를 날아가고, 나머지는 언덕과 물을 돌아서 걸어간다 */
      if (this.kind === 'owl' && !this.limp) { const a = gang(this, t), d = gdist(this, t); this.face = Math.cos(a) > 0 ? 1 : -1; this.x += Math.cos(a) * Math.min(2, d); this.y += Math.sin(a) * Math.min(2, d) / FLAT; this.walk += .32; this.z += (44 - this.z) * .06; if (d < 5) this.way.shift(); return; }
      this.stride(t, this.limp ? .95 : 2); this.look(this.wp || t); if (this.limp) this.pose({ hy: 4 + Math.abs(Math.sin(this.t * .1)) * 5, hr: .15 }); else { this.ball(1); this.spv = .2 * this.face; } if (this.end) this.way.shift(); return;
    }
    /* 싸움 */
    this.eye = this.tired ? 'open' : 'angry'; if (this.act) { if (this.act.next().done) { this.act = null; if (this.st === 'fight') { this.pose(); this.cool = Math.round(rnd(16, 40) * (this.rage ? .55 : this.tired ? 2.1 : 1) / this.sp); this.choose(); } } return; }
    if (!near1 || near1[0] > 330) { if (++this.lost > 420 && this.kind !== 'whale') { this.lost = 0; this.st = 'calm'; this.rage = 0; this.cool = 60; this.room = G.field.roomAt(this.x, this.y); } } else this.lost = 0;
    if (this.wantRage && !this.tired) { this.wantRage = 0; this.ang = 0; this.rage = 2100; cast('Z', this.uid); this.act = roar(this, 1); return; }
    if (this.kind === 'whale') { const ph = this.hp > this.max * .75 ? 0 : this.hp > this.max * .5 ? 1 : this.hp > this.max * .25 ? 2 : 3; if (ph > this.phase) { this.phase = ph; cast('M', 'phase' + ph, 'whale'); this.act = roar(this, 1); return; } }
    else if (this.hp < this.max * .22 && !this.limped) { this.limped = 1; this.rage = 0; cast('M', 'weak', this.kind); if (G.field.def.nest !== undefined && !this.stayPut) { this.leave(G.field.def.nest, 1); return; } }
    else if (--this.stay < 0 && !this.rage && !this.limped) { this.leave(); return; }
    const t = this.tg(), d = gdist(this, t); if (--this.cool > 0) { if (this.cool % 24 === 12) this.look(t); this.pose(this.tired ? { hy: 5 + Math.sin(this.t * .12) * 2, hr: .14 } : {}); if (!this.tired && d > 80) this.stride(t, D.spd * .8); return; }
    if (this.kind !== 'whale' && this.kind !== 'owl' && !sees(this, t) && !this.end) { this.act = detour(this); return; }
    this.look(t); const L = BRAIN[this.kind](this, t, d, (t.x - this.x) * this.face < -12).filter(x => x && x[1] > 0).map(x => [x[0], x[0] === this.last ? x[1] * .3 : x[1]]); let s = L.reduce((a, b) => a + b[1], 0) * Math.random(), f = L[0][0]; for (const [g, w] of L) if ((s -= w) < 0) { f = g; break; } this.last = f; this.act = f(this, t);
  }
  leave(to, limp) { const F = G.field, now = F.roomAt(this.x, this.y), c = F.rooms.map((_, i) => i).filter(i => i !== now && i !== 0 && i !== F.def.nest); this.goal = to ?? pick(c); if (this.goal === undefined || F.rooms.length < 3 || this.goal === now) { if (limp) { this.nest = 1; this.st = 'sleep'; this.eye = 'shut'; this.sT = 3600; } this.stay = 5000; return; } this.way = this.kind === 'owl' && !limp ? F.route(now, this.goal) : [F.rooms[this.goal]]; this.wpT = 0; this.end = false; this.limp = limp; this.st = 'travel'; this.act = null; this.touch = null; this.pose(); cast('M', limp ? 'limp' : 'move', this.kind); }
  bleed(d) { this.hp -= d; if (G.q && G.q.def.type === 'capture') this.hp = Math.max(this.hp, this.max * .04); if (this.hp <= 0) this.die(); }
}
/* 방장 쪽에서 실제로 체력을 깎는다 */
function hurtMon(m, pid, dmg, pd, ki, stun, sta, stv, top, x, y, from) {
  if (!m || m.st === 'dead') return; const P0 = MON[m.kind].parts[pid]; if (!P0) return; dmg = num(dmg, 0, 9000); pd = num(pd, 0, 12000); if (m.st === 'sleep') { m.nest = 0; m.st = 'flinch'; m.sT = 50; m.eye = 'angry'; cast('F', 'growl', m.x, m.y, 0); } if (m.st === 'calm') m.alert = 1; if (m.st === 'travel' && !m.limp) m.alert = 1;
  m.hp -= dmg; if (G.q && G.q.def.type === 'capture') m.hp = Math.max(m.hp, m.max * .04); m.mad[from] = (m.mad[from] || 0) + dmg; for (const k in m.mad) m.mad[k] *= .995; if (m.hp <= 0) { m.die(); return; } m.pd[pid] = (m.pd[pid] || 0) + pd; const free = !['down', 'stun', 'trap', 'zap'].includes(m.st), solid = m.p.md > .5 && !top;
  if (P0.brk && !P0.cut && !m.brk[pid] && m.pd[pid] >= P0.brk * m.max) { cast('B', m.uid, pid); if (free && !solid) m.knock('flinch', 56); } if (P0.cut && !m.sev && ki !== 1 && m.pd[pid] >= P0.brk * m.max) { cast('C', m.uid, x, y, ...tailSpot(m)); m.sev = true; if (free) { m.ball(0); m.knock('down', 170); } }
  m.fl += dmg; if (['foot', 'paw', 'claw', 'fin'].includes(pid)) m.leg += dmg; if (free && !solid) { if (top || m.leg > m.legMax) { m.leg = 0; m.legMax *= 1.22; const fly = m.z > 8; m.knock('down', m.kind === 'whale' ? 210 : 240); cast('F', 'land', m.x, m.y, 44); void fly; } else if (m.fl > m.flMax) { m.fl = 0; m.flMax *= 1.08; m.knock(m.z > 14 ? 'down' : 'flinch', m.z > 14 ? 230 : 34); } }
  if (stun) { m.stn += num(stun, 0, 300); if (m.stn > m.stnMax && free) { m.stn = 0; m.stnMax *= 1.55; m.ball(0); m.knock('stun', 250); cast('M', 'stun', m.kind); } } if ((sta === 'poison' || sta === 'sleep') && stv > 0) { m.bu[sta] += num(stv, 0, 90); if (m.bu[sta] > m.buMax[sta]) { m.bu[sta] = 0; m.buMax[sta] *= 1.5; if (sta === 'poison') { m.pois = 900; cast('M', 'poison', m.kind); } else if (free) { m.ball(0); m.knock('sleep', 560); cast('M', 'sleepy', m.kind); } } }
  m.ang += dmg; if (!m.rage && !m.tired && m.ang > m.max * .16) m.wantRage = 1;
}

/* ── 공격 동작들 ── function* 은 한 장면씩 이어지는 연기라고 생각하면 된다 */
function* hold(m, f) { for (let i = m.q(f); i > 0; i--) yield; }
function* roar(m, big) { const t = m.tg(); m.look(t); m.pose({ hy: 4, hr: .2, sq: .2 }); yield* hold(m, 18); m.pose({ hy: -9, hx: 3, hr: -.32, w: .9, sq: -.15 }); cast('R', m.x, m.y, big ? 175 : 150); yield* hold(m, 60); m.pose(); yield* hold(m, 8); }
function* walkTo(m, stop, max) { for (let i = 0; i < max; i++) { const t = m.tg(), d = gdist(m, t); if (d < stop) return; m.stride(t, MON[m.kind].spd * 1.5 * m.sp); m.look(m.wp || t); yield; } }
function* leap(m, x1, y1, f, H) { const x0 = m.x, y0 = m.y, n = m.q(f); if (Math.abs(x1 - x0) > 6) m.face = x1 > x0 ? 1 : -1; for (let i = 1; i <= n; i++) { const k = i / n; m.x = lerp(x0, x1, k); m.y = lerp(y0, y1, k); m.z = Math.sin(k * Math.PI) * H; yield; } m.z = 0; }
const front = (m, d = 14) => [m.x + m.face * d, m.y];
const openUp = (m, f) => { m.st = 'dizzy'; m.sT = Math.round(f / (m.rage ? 1.3 : 1)); m.eye = 'shut'; m.pose({ hy: 5 }); };
function* swipe(m, o) { const t = m.tg(); m.look(t); const a = gang(m, t), [x, y] = front(m, o.d ?? 12), f = m.q(o.w); m.pose(o.p1); cast('T', 'n', x, y, a, o.sp, o.len, f); yield* hold(m, o.w); m.pose(o.p2); if (o.step) { for (let i = 0; i < 6; i++) { m.go(a, o.step / 6); yield; } } cast('S', 'n', x, y, a, o.sp, o.len + (o.step || 0) * .5, m.pw(o.k), o.kind ?? 0, o.bad); cast('F', o.snd || 'whoosh', x, y, a); yield* hold(m, o.r); m.pose(); }

/* 꽃등팽이 */
const snButt = m => swipe(m, { w: 27, sp: 1.5, len: 58, k: 1, kind: 1, r: 26, step: 10, p1: { hx: -11, hr: -.3 }, p2: { hx: 15, hr: .3 } });
const snWalk = function* (m) { yield* walkTo(m, 56, 110); };
function* snTail(m) { const a = m.face > 0 ? Math.PI : 0, L = m.sev ? 34 : 56; /* 잘린 뒤에는 짧다 */ m.pose({ tr: .7 }); cast('T', 'n', m.x - m.face * 16, m.y, a, 1.9, L, m.q(22)); yield* hold(m, 22); m.pose({ tr: -.8 }); cast('S', 'n', m.x - m.face * 16, m.y, a, 1.9, L, m.pw(.7), 0); cast('F', 'whoosh', m.x, m.y, a); yield* hold(m, 20); }
function* snSpit(m) { const t = m.tg(); m.look(t); m.pose({ hy: -7, hr: -.35 }); yield* hold(m, 26); m.pose({ hx: 8, hy: 3, hr: .2 }); const n = m.rage ? 5 : 3; for (let i = 0; i < n; i++) { const x = t.x + (i ? rnd(-54, 54) : 0), y = t.y + (i ? rnd(-42, 42) : 0); cast('L', 'slime', m.x + m.face * 40, m.y - 20, x, y, m.q(40), 46, 22, m.pw(.55), 0, 'slow'); cast('F', 'spit', m.x, m.y, 0); yield* hold(m, 6); } yield* hold(m, 26); }
function* snBloom(m) { m.pose({ by: 4, sq: .3 }); cast('T', 'c', m.x, m.y, 82, 0, 0, m.q(46)); cast('F', 'growl', m.x, m.y, 0); yield* hold(m, 46); m.pose({ by: -5, sq: -.3 }); cast('S', 'c', m.x, m.y, 82, 0, 0, m.pw(1.05), 1); cast('F', 'bloom', m.x, m.y, 0); yield* hold(m, 16); m.pose({ hy: 6, hr: .2 }); yield* hold(m, 52); }
function* snRoll(m) {
  m.ball(1); cast('F', 'land', m.x, m.y, 24); yield* hold(m, 14); const n = m.rage ? 3 : 2;
  for (let r = 0; r < n; r++) { const t = m.tg(); m.look(t); let a = gang(m, t); const f = m.q(r ? 22 : 34); cast('T', 'l', m.x, m.y, a, 235, 21, f); for (let i = 0; i < f; i++) { m.spv = .3 * m.face * i / f; yield; } m.touch = [27, m.pw(1.05), 1]; cast('F', 'whoosh', m.x, m.y, a); let b = 0; for (let i = 0; i < 56 / m.sp; i++) { m.spv = .36 * (Math.cos(a) >= 0 ? 1 : -1); if (m.go(a, 4.2 * m.sp)) { cast('F', 'bump', m.x, m.y, 0); if (b++) break; a = gang(m, m.tg()); } yield; } m.touch = null; m.spv = .06 * m.face; yield* hold(m, 9); }
  m.ball(0); openUp(m, 96);
}
function* snSpin(m) { m.ball(1); cast('F', 'land', m.x, m.y, 24); m.spv = .45; const n = m.rage ? 4 : 3; yield* hold(m, 26); for (let i = 0; i < n; i++) { cast('P', 'petal', m.x, m.y, i * .22, 1.75, 11, TAU * 10 / 11, m.pw(.55)); yield* hold(m, 27); } m.ball(0); openUp(m, 60); }

/* 통박거북 */
const ttBite = m => swipe(m, { w: 25, sp: 1.2, len: 52, k: 1, kind: 0, r: 22, step: 34, p1: { hx: -12, hr: -.15 }, p2: { hx: 14, hr: .1 }, snd: 'growl' });
const ttWalk = function* (m) { yield* walkTo(m, 60, 100); };
const ttTail = snTail;
function* ttSeeds(m) { const n = m.rage ? 3 : 2; for (let i = 0; i < n; i++) { const t = m.tg(); m.look(t); m.pose({ hy: -8, hr: -.4 }); yield* hold(m, i ? 14 : 28); m.pose({ hx: 7, hr: .2 }); cast('P', 'seed', m.x + m.face * 42, m.y, gang({ x: m.x + m.face * 42, y: m.y }, t), 2.9, 5 + i, .95, m.pw(.55)); yield* hold(m, 9); } yield* hold(m, 26); }
function* ttSpin(m) {
  m.ball(1); cast('F', 'land', m.x, m.y, 24); const f = m.q(38), t0 = m.tg(); let a = gang(m, t0); cast('T', 'c', m.x, m.y, 40, 0, 0, f); for (let i = 0; i < f; i++) { m.spv = .55 * i / f; yield; }
  m.touch = [31, m.pw(1), 1]; cast('F', 'whoosh', m.x, m.y, a); m.spv = .62; for (let i = 0; i < 165; i++) { const t = m.tg(); if (t.act !== 'lie') a += clamp(angDiff(a, gang(m, t)), -.03, .03) * m.sp; if (m.go(a, (2.5 + i / 165) * m.sp)) { a = gang(m, m.tg()) + rnd(-.5, .5); cast('F', 'bump', m.x, m.y, 0); } yield; } m.touch = null; for (let i = 0; i < 20; i++) { m.spv *= .85; yield; } m.ball(0); openUp(m, 120);
}
function* ttStomp(m) { const t = m.tg(), [x, y] = m.reach(t.x, t.y, 120), r = 64; m.look(t); m.pose({ sq: .5 }); cast('T', 'c', x, y, r, 0, 0, m.q(20) + m.q(26)); yield* hold(m, 20); m.pose({ sq: -.3, hr: -.2 }); yield* leap(m, x, y, 26, 50); m.pose({ sq: .6 }); cast('S', 'c', x, y, r, 0, 0, m.pw(1.15), 1); cast('F', 'land', x, y, r); cast('W', x, y, 40, 2.5, m.rage ? 190 : 140, m.pw(.6)); yield* hold(m, 34); }
function* ttJet(m) { const t = m.tg(); m.look(t); const a0 = m.face > 0 ? 0 : Math.PI, a = a0 + clamp(angDiff(a0, gang(m, t)), -.9, .9), d = m.face * (Math.random() < .5 ? 1 : -1), hx = m.x + m.face * 36; m.pose({ hx: -8, hr: -.2, sq: .3 }); cast('T', 'n', hx, m.y, a, 1.35, 200, m.q(42)); yield* hold(m, 42); m.pose({ hx: 9 }); for (let i = 0; i < 58; i++) { m.beam = [a + d * lerp(-.62, .62, i / 58), 200]; yield; } m.beam = null; m.pose({ hy: 6 }); yield* hold(m, 44); }
function* ttToss(m) { const n = m.rage ? 5 : 3; m.pose({ sq: .4, hr: .2 }); yield* hold(m, 24); m.pose({ sq: -.3, hr: -.4 }); for (let i = 0; i < n; i++) { const t = m.tg(); cast('L', 'melon', m.x, m.y - 40, t.x + (i ? rnd(-80, 80) : 0), t.y + (i ? rnd(-60, 60) : 0), 34, 84, 0, m.pw(.9), 1); cast('F', 'spit', m.x, m.y, 0); yield* hold(m, 7); } yield* hold(m, 32); }

/* 알밤도치 */
function* hgSwipe(m) { yield* swipe(m, { w: 17, sp: 1.6, len: 48, k: .75, r: 5, step: 24, p1: { w: 1.1, hr: -.15 }, p2: { w: -.3, hx: 7 } }); yield* swipe(m, { w: 14, sp: 1.6, len: 50, k: .75, r: m.rage ? 6 : 20, step: 26, p1: { w: 1.1, hr: -.15 }, p2: { w: -.3, hx: 7 } }); if (m.rage) yield* swipe(m, { w: 18, sp: 2.2, len: 58, k: 1, kind: 1, r: 30, step: 34, p1: { w: 1.5, hr: -.3 }, p2: { w: -.5, hx: 9 } }); }
const hgWalk = function* (m) { yield* walkTo(m, 58, 70); };
function* hgBounce(m) { m.ball(1); m.spv = .15 * m.face; yield* hold(m, 26); for (let i = 0; i < 3; i++) { const t = m.tg(), [x, y] = m.reach(t.x, t.y, 180), f = 32 - i * 3; cast('T', 'c', x, y, 40, 0, 0, m.q(f)); m.spv = .34 * (x > m.x ? 1 : -1); cast('F', 'whoosh', m.x, m.y, 0); yield* leap(m, x, y, f, 74); m.p.sq = .5; cast('S', 'c', x, y, 40, 0, 0, m.pw(1), 1); cast('F', 'land', x, y, 40); yield* hold(m, 9); } m.ball(0); openUp(m, 116); m.st = 'dizzy'; }
function* hgFan(m) { const n = m.rage ? 3 : 2; for (let i = 0; i < n; i++) { const t = m.tg(); m.face = t.x > m.x ? -1 : 1; m.pose({ sq: .45, by: 3 }); yield* hold(m, i ? 16 : 30); m.pose({ sq: -.35, by: -3 }); cast('P', 'spine', m.x, m.y, gang(m, t) + (i % 2 ? .09 : 0), 3.5, 9, 1.65, m.pw(.55), 'pois'); yield* hold(m, 10); } yield* hold(m, 28); }
function* hgMines(m) { m.pose({ br: .1, sq: .3 }); yield* hold(m, 24); m.pose({ sq: -.3 }); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + rnd(.5), r = rnd(50, 118); cast('L', 'burr', m.x, m.y - 30, m.x + Math.cos(a) * r, m.y + Math.sin(a) * r * .8, 30, 46, 0, m.pw(.4), 0); } cast('F', 'pop', m.x, m.y, 0); yield* hold(m, 24); }
function* hgDash(m) { m.ball(1); const n = m.rage ? 3 : 2; for (let i = 0; i < n; i++) { const t = m.tg(); m.look(t); const a = gang(m, t), f = m.q(i ? 17 : 27); cast('T', 'l', m.x, m.y, a, 250, 18, f); for (let j = 0; j < f; j++) { m.spv = .45 * m.face * j / f; yield; } m.touch = [25, m.pw(.95), 1]; cast('F', 'whoosh', m.x, m.y, a); for (let j = 0; j < 42; j++) { if (m.go(a, 5.6 * m.sp)) { cast('F', 'bump', m.x, m.y, 0); break; } yield; } m.touch = null; yield* hold(m, 7); } m.ball(0); openUp(m, 74); }
function* hgNuts(m) { m.pose({ sq: .5, w: 1 }); cast('F', 'growl', m.x, m.y, 0); yield* hold(m, 26); m.pose({ sq: -.4 }); for (let k = 0; k < 2; k++) { const t = m.tg(); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU + k * .6; cast('L', 'nut', m.x, m.y - 40, t.x + (i ? Math.cos(a) * 52 : 0), t.y + (i ? Math.sin(a) * 42 : 0), 52, 96, 26, m.pw(.8), 1); } cast('F', 'pop', m.x, m.y, 0); yield* hold(m, 34); } yield* hold(m, 30); }

/* 솜눈빼미 */
function* owPeck(m) { for (let i = 0; i < 3; i++) { const t = m.tg(), a = gang(m, t); m.look(t); const [x, y] = m.reach(t.x - Math.cos(a) * 24, t.y - Math.sin(a) * 20, 54), f = i ? 13 : 20; m.pose({ hy: -8, hr: -.4 }); cast('T', 'n', x + m.face * 6, y, a, 1.4, 48, m.q(f) + m.q(9)); yield* hold(m, f); yield* leap(m, x, y, 9, 16); m.pose({ hy: 13, hx: 9, hr: .5 }); cast('S', 'n', x + m.face * 6, y, a, 1.4, 48, m.pw(.75), i === 2 ? 1 : 0); cast('F', 'whoosh', x, y, a); yield* hold(m, 6); } yield* hold(m, 30); }
function* owDive(m) {
  const n = m.rage ? 2 : 1; for (let r = 0; r < n; r++) { m.pose({ w: .5 }); yield* hold(m, 12); cast('F', 'whoosh', m.x, m.y, 0); for (let i = 0; i < 26; i++) { m.z += (104 - m.z) * .13; yield; } for (let i = 0; i < 64 / m.sp; i++) { const t = m.tg(), a = gang(m, t), d = gdist(m, t); m.look(t); m.x += Math.cos(a) * Math.min(d, 3 * m.sp); m.y += Math.sin(a) * Math.min(d, 3 * m.sp) / FLAT; yield; } const [x, y] = [m.x, m.y]; cast('T', 'c', x, y, 50, 0, 0, m.q(22)); cast('F', 'warn', x, y, 0); yield* hold(m, 14); m.pose({ w: -.6, hy: 10, hr: .4 }); const z0 = m.z; for (let i = 1; i <= m.q(8); i++) { m.z = z0 * (1 - i / m.q(8)); yield; } m.z = 0; if (!G.field.free(m.x, m.y, 8)) { const [a, b] = G.field.push(m.x, m.y); for (let k = 0; k < 40 && !G.field.free(m.x, m.y, 12); k++) { m.x += a * 3; m.y += b * 3; } } cast('S', 'c', x, y, 50, 0, 0, m.pw(1.25), 1); cast('F', 'land', x, y, 50); cast('W', x, y, 40, 2.7, 130, m.pw(.55)); yield* hold(m, 12); } openUp(m, 92);
}
function* owGust(m) { const t = m.tg(); m.look(t); const a = gang(m, t), n = m.rage ? 3 : 2; m.pose({ w: 1.7, hy: -4 }); cast('T', 'n', m.x, m.y, a, 1.9, 124, m.q(34)); yield* hold(m, 34); for (let i = 0; i < n; i++) { m.pose({ w: -.3, hx: 4 }); cast('S', 'n', m.x, m.y, a, 1.9, 124, m.pw(.55), 1, 'cold'); cast('F', 'gust', m.x, m.y, a); yield* hold(m, 9); m.pose({ w: 1.7 }); yield* hold(m, 10); } m.pose(); yield* hold(m, 26); }
function* owFlakes(m) { m.pose({ w: 2, hy: -6 }); yield* hold(m, 28); const n = m.rage ? 4 : 3; for (let i = 0; i < n; i++) { cast('P', 'flake', m.x, m.y, i * .2, 1.5 + i * .12, 14, TAU * 13 / 14, m.pw(.5), 'cold'); m.pose({ w: i % 2 ? 2 : .4 }); yield* hold(m, 25); } yield* hold(m, 24); }
function* owBlizz(m) { m.pose({ w: 1.2, sq: .3 }); cast('T', 'd', m.x, m.y, 168, 44, 0, m.q(72)); cast('F', 'growl', m.x, m.y, 0); yield* hold(m, 72); m.pose({ w: 2.2, sq: -.3 }); cast('S', 'd', m.x, m.y, 168, 44, 0, m.pw(1.3), 1, 'cold'); cast('F', 'blizz', m.x, m.y, 0); yield* hold(m, 14); openUp(m, 70); }
function* owIce(m) { m.pose({ hr: -.5, hy: -6, w: 1.4 }); cast('F', 'growl', m.x, m.y, 0); yield* hold(m, 22); for (let k = 0; k < (m.rage ? 3 : 2); k++) { const t = m.tg(); for (let i = 0; i < 6; i++) { const x = t.x + (i ? rnd(-100, 100) : 0), y = t.y + (i ? rnd(-78, 78) : 0); cast('L', 'icicle', x, y, x, y, 46 + i * 3, 0, 21, m.pw(.8), 0, 'cold'); } yield* hold(m, 32); } yield* hold(m, 26); }
function* owSneak(m) { m.pose({ sq: .3 }); for (let i = 0; i < 24; i++) { m.fade = 1 - i / 24 * .93; yield; } const t = m.tg(); for (let i = 0; i < 78; i++) { const a = gang(m, t) + 1.2, d = gdist(m, t); m.look(t); m.go(d > 58 ? gang(m, t) + .5 : a, 2.3); yield; } const u = m.tg(), [x, y] = m.reach(u.x, u.y, 90); m.fade = .6; cast('T', 'c', x, y, 46, 0, 0, m.q(28)); cast('F', 'warn', m.x, m.y, 0); yield* hold(m, 12); m.fade = 1; yield* leap(m, x, y, 16, 40); cast('S', 'c', x, y, 46, 0, 0, m.pw(1.15), 1); cast('F', 'land', x, y, 46); yield* hold(m, 44); }
const owWalk = function* (m) { yield* walkTo(m, 60, 80); };

/* 온철고래 */
const arena = () => { const r = G.field.rooms[1]; return { x: r.x, y: r.y, r: r.r }; };
function* whSlam(m) { const n = m.rage ? 3 : 2; for (let k = 0; k < n; k++) { m.pose({ hr: -.5, w: .8 }); for (let i = 0; i < m.q(k ? 38 : 56); i++) { const t = m.tg(), a = gang(m, t), d = gdist(m, t); m.z += (84 - m.z) * .08; m.x += Math.cos(a) * Math.min(d, 2.2 * m.sp); m.y += Math.sin(a) * Math.min(d, 2.2 * m.sp) / FLAT; m.look(t); yield; } cast('T', 'c', m.x, m.y, 80, 0, 0, m.q(24)); cast('F', 'warn', m.x, m.y, 0); yield* hold(m, 16); m.pose({ hr: .2 }); const z = m.z, f = m.q(8); for (let i = 1; i <= f; i++) { m.z = z * (1 - i / f); yield; } cast('S', 'c', m.x, m.y, 80, 0, 0, m.pw(1.2), 1); cast('F', 'land', m.x, m.y, 80); cast('W', m.x, m.y, 60, 2.8, 210, m.pw(.6)); yield* hold(m, 14); } openUp(m, 110); }
function* whTail(m) { const a = m.face > 0 ? Math.PI : 0, L = m.sev ? 74 : 116; m.pose({ tr: .6, br: -.06 }); cast('T', 'n', m.x - m.face * 20, m.y, a, 2.7, L, m.q(32)); yield* hold(m, 32); m.pose({ tr: -.7, br: .1 }); cast('S', 'n', m.x - m.face * 20, m.y, a, 2.7, L, m.pw(.95), 1); cast('F', 'gust', m.x - m.face * 40, m.y, a); yield* hold(m, 28); }
function* whSwipe(m) { const t = m.tg(); m.look(t); const x = m.x + m.face * 44, y = m.y + clamp(t.y - m.y, -30, 30); m.pose({ w: -1, hr: -.3 }); cast('T', 'c', x, y, 60, 0, 0, m.q(30)); yield* hold(m, 30); m.pose({ w: .9, hr: .4 }); cast('S', 'c', x, y, 60, 0, 0, m.pw(.95), 1); cast('F', 'land', x, y, 60); yield* hold(m, 30); }
function* whRush(m) { const n = m.rage ? 2 : 1; for (let k = 0; k <= n; k++) { const t = m.tg(); m.look(t); const a = gang(m, t); m.pose({ hx: 0, br: -.1, tr: .4 }); cast('T', 'l', m.x, m.y, a, 400, 38, m.q(k ? 28 : 42)); yield* hold(m, k ? 28 : 42); m.touch = [44, m.pw(1.05), 1]; cast('F', 'gust', m.x, m.y, a); for (let i = 0; i < 58; i++) { if (m.go(a, 6 * m.sp)) break; yield; } m.touch = null; m.pose(); yield* hold(m, 14); } openUp(m, 80); }
function* whPetal(m) { m.pose({ hr: -.35 }); cast('F', 'song', m.x, m.y, 0); yield* hold(m, 34); const n = m.phase > 0 ? 3 : 2; cast('Y', m.x, m.y, rnd(TAU), 1.55, 34, 6, .3 * (Math.random() < .5 ? 1 : -1), n, m.pw(.48), 'petal'); yield* hold(m, 200); m.pose({ hy: 5 }); yield* hold(m, 60); }
function* whTide(m) { const A = arena(); m.pose({ sq: .3 }); cast('F', 'song', m.x, m.y, 0); yield* hold(m, 30); for (let k = 0; k < 4; k++) { const d = k % 2 ? -1 : 1, t = m.tg(); cast('V', d, A.x - d * (A.r + 40), clamp(t.y + rnd(-90, 90), A.y - 150, A.y + 150), k > 2 ? 64 : 76, 3.1 + k * .15, m.pw(.85), A.y - A.r * .92, A.y + A.r * .92, A.r * 2 + 80); cast('F', 'whoosh', m.x, m.y, 0); yield* hold(m, 82); } yield* hold(m, 60); openUp(m, 60); }
function* whTorn(m) { m.pose({ w: 1, hr: -.2 }); cast('F', 'song', m.x, m.y, 0); yield* hold(m, 30); for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + rnd(.6); cast('A', 'torn', m.x + Math.cos(a) * 50, m.y + Math.sin(a) * 40, 19, 520, m.pw(.75), Math.cos(a) * 1.5, Math.sin(a) * 1.25); } yield* hold(m, 50); cast('P', 'leaf', m.x, m.y, 0, 1.7, 16, TAU * 15 / 16, m.pw(.5)); yield* hold(m, 60); }
function* whIce(m) { const A = arena(); m.pose({ hr: -.4 }); cast('F', 'song', m.x, m.y, 0); yield* hold(m, 26); for (let k = 0; k < 4; k++) { const t = m.tg(); for (let i = 0; i < 7; i++) { const a = rnd(TAU), r = rnd(A.r * .9), x = i ? A.x + Math.cos(a) * r : t.x, y = i ? A.y + Math.sin(a) * r * .85 : t.y; cast('L', 'icicle', x, y, x, y, 50 + i * 2, 0, 27, m.pw(.8), 0, 'cold'); } yield* hold(m, 30); } yield* hold(m, 34); }
function* whSong(m) { m.pose({ hr: .25, sq: .5 }); cast('F', 'song', m.x, m.y, 0); cast('T', 'c', m.x, m.y, 60, 0, 0, m.q(70)); yield* hold(m, 70); m.pose({ hr: -.5, sq: -.4 }); cast('S', 'c', m.x, m.y, 60, 0, 0, m.pw(1), 1); const n = 3 + (m.phase > 2 ? 2 : 0); for (let i = 0; i < n; i++) { cast('W', m.x, m.y, 50, 2.9, 460, m.pw(.75)); cast('F', 'big', m.x, m.y, 0); yield* hold(m, 44); } openUp(m, 130); }
const whWalk = function* (m) { yield* walkTo(m, 90, 60); };

/* 거리와 상황에 따라 [공격, 고를 확률]을 돌려준다 */
const BRAIN = {
  snail: (m, t, d, back) => back && d < 74 ? [[snTail, 5], [snRoll, 1], [snBloom, 1]] : d < 72 ? [[snButt, 6], [snBloom, 2.4], [snRoll, 1.4], [snSpin, m.rage ? 2.5 : .6]] : d < 200 ? [[snRoll, 4], [snSpit, 3.6], [snWalk, 2.6], [snSpin, m.rage ? 2 : 0]] : [[snRoll, 5], [snWalk, 3], [snSpit, 1]],
  turtle: (m, t, d, back) => back && d < 76 ? [[ttTail, 5], [ttSpin, 1], [ttStomp, 2]] : d < 76 ? [[ttBite, 5], [ttStomp, 3], [ttSpin, 1.6], [ttJet, 1]] : d < 210 ? [[ttSeeds, 3], [ttJet, 2.5], [ttSpin, 2.8], [ttToss, 2.6], [ttStomp, 1.6], [ttWalk, 1.5]] : [[ttSpin, 4], [ttSeeds, 2], [ttWalk, 2]],
  hedge: (m, t, d, back) => back && d < 80 ? [[hgFan, 4], [hgSwipe, 2], [hgMines, 1.5]] : d < 78 ? [[hgSwipe, 5.4], [hgMines, 1.4], [hgBounce, 1.6], [hgNuts, m.rage ? 1.8 : 0]] : d < 220 ? [[hgBounce, 3.4], [hgDash, 3], [hgFan, 2.6], [hgWalk, 2], [hgNuts, m.rage ? 3 : .5]] : [[hgDash, 5], [hgBounce, 3]],
  owl: (m, t, d) => d < 74 ? [[owPeck, 4.4], [owGust, 2.6], [owBlizz, 1.4], [owDive, 1.6]] : d < 220 ? [[owDive, 3], [owFlakes, 2.4], [owIce, 2.4], [owSneak, 2], [owBlizz, 1.2], [owWalk, 1.4]] : [[owDive, 5], [owSneak, 3]],
  whale: (m, t, d, back) => { const p = m.phase, sp = [[whPetal, 2.4 - p * .5], [whTide, p === 1 ? 3 : p > 1 ? 1.2 : 0], [whTorn, p === 2 ? 3 : p > 2 ? 1.3 : 0], [whIce, p === 3 ? 3 : 0], [whSong, p > 0 ? 1.2 + p * .3 : .5]]; return (back && d < 120 ? [[whTail, 6]] : d < 100 ? [[whSwipe, 4], [whTail, 1], [whSlam, 1.6]] : [[whRush, 2.6], [whSlam, 2.4], [whWalk, 2]]).concat(sp); },
};
