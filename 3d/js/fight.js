/* 때리고 맞고 쓰고 줍는 규칙. 2D판의 숫자를 그대로 쓰고 거리만 미터로 바꿨다 */
import { G, S, FX, SND, UI, NET, V, TAU, clamp, rnd, roll1, angDiff, dirTo } from './core.js';
import { MON, SHARP, WTYPE, ELEM, ITEM } from './data.js'; import { sharpLv, gain } from './rules.js'; import { hurtMon, addFaint, finishQuest, carveTail, FALLT } from './foe.js'; import { aimDir, nearPart, unsheathe, sheathe } from './hero.js'; import { PLAN, spotOn, standAt, tailSpot, tailGap, palSpot } from './gather.js'; import { newSmall } from './small.js'; import { startRide } from './saddle.js';
export const KEGS = { keg: 1, bigkeg: 1, gim: 1 }, KIND = { cut: 0, blunt: 1, pierce: 2 }, OPEN = { down: 1, stun: 1, dizzy: 1, trap: 1, zap: 1 };
export const hittable = m => m.st !== 'dead' && (m.fade ?? 1) > .3;
export function nearMon(x, z, max = 1e9) { let b = null, d = max; for (const m of G.mons) if (hittable(m)) { const q = Math.hypot(m.x - x, m.z - z) - (m.r || 0); if (q < d) { d = q; b = m; } } return b; }
export const sayMe = (t, c = '#fff', big = 0) => { const h = G.me; FX.word(h.x, h.y + 2.1, h.z, t, c, big); };
const p = V();
export function heal(v, quiet) { const h = G.me; h.hp = Math.min(G.stat.hp, h.hp + v); h.red = Math.max(h.red, h.hp); if (!quiet) { SND.play('heal', h); FX.num(h.x, h.y + 1.9, h.z, Math.round(v), { c: '#9df07a', heal: 1 }); FX.healed(h); } }
/* ── 내가 몬스터를 때렸을 때: 피해를 계산하고 방장에게 알린다 ── */
export function strikeMon(m, pid, o) {
  const h = G.me, st = G.stat, D = MON[m.kind], Pt = D.parts[pid]; let dmg, crit = false, ting = false, weak = false, sta = null, stv = 0, elk = null; const S1 = st.S; if (!Pt) return;
  if (o.fixed) dmg = o.fixed;
  else {
    const hz = Math.min(.9, (m.brk[pid] && Pt.hzb ? Pt.hzb : Pt.hz)[KIND[o.kind]] / 100 + (m.tired ? .05 : 0) + (OPEN[m.st] ? .06 : 0)), sh = SHARP[sharpLv()]; weak = hz >= .6;
    const atk = st.atk * (h.buff.atk ? 1.12 : 1) * (h.zeal > 0 ? 1.2 : 1) * (h.buff.owl ? 1.08 : 1) * (st.has('whale', 4) && h.hp >= st.hp - 1 ? 1.12 : 1); crit = Math.random() < st.crit + (weak ? S1('weak') * .15 : 0) + (h.zeal > 0 ? .1 : 0); const raw = atk * o.mv * hz * sh.raw * (crit ? 1.32 : 1) * rnd(.96, 1.04); let el = 0;
    if (st.el) { const [k, v] = st.el; if (k === 'poison' || k === 'sleep') { sta = k; stv = v; } else { el = v * (D.el[k] ?? 1) * sh.el * (1 + .15 * S1('elem') + (st.has('whale', 2) ? .15 : 0)) * (o.shot ? .42 : o.big ? 1.7 : 1); elk = k; } }
    if (h.oil && h.oil.n > 0 && !o.bean) { sta = h.oil.k; stv = 11; if (--h.oil.n <= 0) h.oil = null; } if (sta) stv *= (1 + .2 * S1('stat')) * (o.shot ? .4 : o.big ? 1.6 : 1) * (D.st[sta] ?? 1);
    ting = !o.shot && hz * sh.raw < .27; dmg = raw + el; if (h.wt !== 'bow' && !o.shot) { const keep = Math.random() < S1('keen') * .22 || weak && st.has('owl', 4); if (!keep) h.sharp = Math.max(1, h.sharp - (ting ? 2 : 1)); }
  }
  if (m.st === 'sleep') { dmg *= 2; FX.word(o.x, o.y + 1, o.z, '잠꾸러기 두 배!', '#ffd0de', 1); } dmg = Math.max(1, Math.round(dmg));
  /* 손맛 */
  m.flash = 4; const hs = o.hs || 0; if (ting) { SND.play('ting', o); FX.hit(o.x, o.y, o.z, { ting: 1 }); freeze(3); if (h.act === 'atk') { h.at = Math.max(h.at, h.m.w + h.m.a); sayMe('팅!', '#cfd5dc'); } }
  else { if (o.snd !== 0) SND.play(o.snd || o.kind || 'blunt', o); if (o.big) SND.play('big', o); freeze(hs + (crit ? 2 : 0)); G.cam.shake(o.big ? .22 + o.big * .16 : o.shot ? .04 : .11); FX.hit(o.x, o.y, o.z, { big: o.big || 0, weak, crit, shot: o.shot, kind: o.kind, el: el0(elk, sta), a: h.aim, m: m.kind }); }
  if (crit) SND.play('crit', o); FX.num(o.x, o.y + .3, o.z, dmg, { ting, crit, weak, big: (o.big && !ting) || crit }); G.combo++; G.comboT = 130; G.dealt += dmg; G.maxCombo = Math.max(G.maxCombo, G.combo);
  const pd = dmg * (1 + .15 * S1('part')), stun = (o.stun || 0) * (1 + .25 * S1('stun')) * (pid === 'head' || pid === 'horn' ? 1 : .15), r2 = x => Math.round(x * 100) / 100, info = [m.uid, pid, dmg, Math.round(pd), KIND[o.kind] ?? 1, Math.round(stun), sta, Math.round(stv), o.top ? 1 : 0, r2(o.x), r2(o.y), r2(o.z)];
  if (NET.host) hurtMon(m, ...info.slice(1), 'me'); NET.ev?.(['h', ...info]);
}
const el0 = (k, s) => k || s ? ELEM[k || s]?.[1] : null; export const freeze = f => { G.stop = Math.max(G.stop, f); };
/* 화살 하나가 이번 순간에 지나간 길에 무엇이 있었나 */
export function shotHit(s, x0, y0, z0) {
  const dx = s.x - x0, dy = s.y - y0, dz = s.z - z0, L = Math.hypot(dx, dy, dz) || 1, n = Math.ceil(L / .3); const on = (cx, cy, cz, r) => { for (let i = 1; i <= n; i++) { const k = i / n; if (Math.hypot(x0 + dx * k - cx, y0 + dy * k - cy, z0 + dz * k - cz) < r) { p.set(x0 + dx * k, y0 + dy * k, z0 + dz * k); return true; } } return false; };
  for (const m of G.mons) if (hittable(m)) { let b = null, bt = 1e9; for (const q of m.hits) if (on(q.x, q.y, q.z, q.r * .95 + .06)) { const t = Math.hypot(p.x - x0, p.y - y0, p.z - z0); if (t < bt) { bt = t; b = [q, p.x, p.y, p.z]; } } if (b) { const near = s.d > 5 && s.d < 18; strikeMon(m, b[0].id, { mv: s.mv * (near ? 1.22 : s.d < 2.6 ? .95 : .8), kind: 'pierce', x: b[1], y: b[2], z: b[3], hs: s.lv > 2 ? 2 : 0, big: 0, stun: 0, shot: 1 }); FX.stick(m, b, s); return true; } }
  for (const q of G.small) if (on(q.x, q.y + (q.up || .5), q.z, .6)) { hitSmall(q, Math.atan2(s.vx, s.vz)); return true; } for (const g of G.objs) if (KEGS[g.k] && !g.dead && on(g.x, g.y + .5, g.z, .6)) { detonate(g, 1); return true; }
  if (G.mode === 'village' && G.dummy && on(G.dummy.x, G.dummy.y + 1.2, G.dummy.z, .55)) { const n = Math.round(G.stat.atk * s.mv * .7); FX.num(p.x, p.y + .4, p.z, n, {}); FX.hit(p.x, p.y, p.z, { shot: 1, straw: 1 }); SND.play('pierce', G.dummy); G.dummyHit = 9; S.v.tut |= 4; return true; } return false;
}
export function dummy(m) { const h = G.me, D = G.dummy, cr = Math.random() < G.stat.crit, n = Math.round(G.stat.atk * m.mv * .7 * SHARP[sharpLv(h.sharp)].raw * (cr ? 1.35 : 1) * rnd(.95, 1.05)); SND.play(WTYPE[h.wt].kind, D); if (m.big) SND.play('big', D); freeze(m.hs); G.cam.shake(m.big ? .4 : .12); FX.num(D.x, D.y + 1.9, D.z, n, { crit: cr, big: m.big || cr }); FX.hit(D.x - Math.sin(h.aim) * .3, D.y + 1.25, D.z - Math.cos(h.aim) * .3, { big: m.big || 0, straw: 1, a: h.aim }); G.dummyHit = 16; G.dummyDir = h.aim; S.v.tut |= 4; }
/* ── 내가 맞았을 때 ── kind 0 움찔, 1 날아감 */
export function hitMe(dmg, kind, x, z, bad) {
  const h = G.me, st = G.stat; if (!h || G.mode !== 'field' || G.over || ['down', 'ride'].includes(h.act) || G.area.inCamp(h)) return false; const fr = 14 + 3 * st.S('roll');
  if (h.act === 'roll' && h.at <= fr) { if (!h.just) { h.just = 1; h.zeal = 260; h.sta = Math.min(h.staMax, h.sta + 24); SND.play('dodge', h); if (!NET.on) G.slow = 26; FX.flash(.34, '#5fd0ff'); sayMe('아슬!', '#8ff0ff', 1); FX.dodge(h); G.nDodge++; if (st.has('hedge', 4)) for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; G.shots.push({ k: 'arrow', spine: 1, own: 1, x: h.x, y: h.y + 1, z: h.z, vx: Math.sin(a) * 26, vy: 0, vz: Math.cos(a) * 26, g: 2, t: 0, life: 30, mv: .2, lv: 1, d: 6 }); } } return false; }
  if (h.inv > 0) return false;
  if (h.act === 'guard') {
    const a = Math.atan2(x - h.x, z - h.z), gx = h.x + Math.sin(a) * .6, gz = h.z + Math.cos(a) * .6; h.ry = a; h.gk = 1;
    if (h.at <= 12) { SND.play('parry', h); h.ctr = 60; h.inv = 22; h.sta = Math.min(h.staMax, h.sta + 14); if (!NET.on) G.slow = 20; freeze(9); FX.flash(.38, '#ffc860'); sayMe('딱 막기! 반격!', '#ffe45e', 1); FX.parry(gx, h.y + 1.2, gz); G.cam.kick = -.6; G.nDodge++; return false; }
    if (h.sta > 8) { SND.play('guard', h); h.sta = Math.max(0, h.sta - 14 - dmg * .2); h.hp = Math.max(1, h.hp - dmg * .1); h.inv = 14; G.cam.shake(.3); FX.sparks(gx, h.y + 1.2, gz, 12, '#ffe9a0'); G.area.move(h, -Math.sin(a) * .7, -Math.cos(a) * .7, .38); return false; }
  }
  let d = dmg * 100 / (100 + st.def * 1.2) * (h.buff.def ? .75 : 1) * (S.v.opt.easy ? .6 : 1) * rnd(.94, 1.06); if (h.act === 'cover') d *= .7; d = Math.max(1, Math.round(d)); const was = h.hp; h.hp -= d; h.red = Math.max(h.hp, Math.min(h.red, h.hp + d * .45)); FX.num(h.x, h.y + 1.9, h.z, d, { me: 1, big: kind }); SND.play('hurt', h); G.cam.shake(kind ? .75 : .4); freeze(kind ? 6 : 3); FX.hurt(kind ? 1 : .6); FX.hit(h.x, h.y + 1.1, h.z, { me: 1 }); G.nHit++;
  if (h.hp <= 0) { if (st.S('guts') && was > st.hp / 2 && !h.guts) { h.guts = 1; h.hp = 1; sayMe('오뚝!', '#fff', 1); h.inv = 60; return true; } faint(h); return true; }
  if (bad) { const im = bad === 'pois' && st.has('hedge', 2) || (bad === 'wet' || bad === 'cold') && st.has('turtle', 2); if (!im && !h.bad[bad]) { h.bad[bad] = { pois: 480, wet: 660, cold: 540, slow: 240 }[bad] || 300; sayMe({ pois: '독', wet: '젖음', cold: '추위', slow: '끈적' }[bad], '#d5bcf8'); } }
  const dx = h.x - x, dz = h.z - z, l = Math.hypot(dx, dz) || 1, f = st.has('turtle', 4) ? .55 : 1; h.fin = null; h.vx = h.vz = 0; if (kind) { h.start('lie', 66, { kx: dx / l * 21 * f, kz: dz / l * 21 * f }); h.inv = 104; h.ry = Math.atan2(-dx, -dz); } else { const bk = Math.abs(angDiff(h.ry, Math.atan2(-dx, -dz))) > 1.6; h.start('hurt', 18, { kx: dx / l * 9 * f, kz: dz / l * 9 * f, hk: dmg > 24 ? 'h' : 'c' }); if (!bk) h.ry += angDiff(h.ry, Math.atan2(-dx, -dz)) * .5; h.inv = 30; } return true;
}
function faint(h) { h.hp = h.red = 0; h.fin = null; h.vx = h.vz = 0; h.start('down', 0, { downT: NET.on && [...G.pals.values()].some(p => p.map === h.map) ? 720 : 130, gone: 0 }); h.down = 1; SND.play('faint', h); if (!NET.on) G.slow = 30; }
/* 쓰러져 있는 동안 */
export function faintDone(h) { if (h.gone || h.at < h.downT || G.over) { if (!h.gone && h.downT > 200 && h.at % 60 === 1) sayMe(Math.ceil((h.downT - h.at) / 60) + '', '#ff8a80'); return; } h.gone = 1; h.down = 0; if (NET.host) addFaint(S.v.name); else NET.ev?.(['fa']); toCamp(); if (!G.over) UI.toast('콩이가 캠프까지 데려왔어요.'); }
export function toCamp() { const h = G.me, c = G.area.camp; UI.fade(() => { const st = G.area.start; if (st) { h.put(st.x, st.z, st.ry); h.ry = h.ryv = st.ry; } else { h.put(c.x + 1, c.z + 4.4, 0); h.ry = dirTo(h, G.area.rooms[1] || c); } h.end(); h.hp = h.red = G.stat.hp; h.sta = h.staMax = Math.max(h.staMax, 80); h.bad = {}; h.inv = 120; h.down = 0; if (G.bean) { G.bean.x = h.x - 1.2; G.bean.z = h.z + .4; } G.cam.snap(h.ry); }); }
export function revive() { const h = G.me; if (h.act !== 'down') return; h.end(); h.down = 0; h.hp = h.red = Math.round(G.stat.hp * .5); h.inv = 120; heal(1); sayMe('고마워!', '#ffd0de', 1); }
/* ── 아이템 ── */
export const pouch = () => Object.keys(ITEM).filter(k => ITEM[k].use && (G.carry[k] || 0) > 0);
export function curItem() { const p = pouch(); if (!p.length) return null; if (!p.includes(G.selId)) { const K = Object.keys(ITEM), i = K.indexOf(G.selId); G.selId = i >= 0 && p.find(k => K.indexOf(k) > i) || p[0]; } return G.selId; }
export function nextItem(d) { const p = pouch(); if (G.mode !== 'field' || p.length < 2) return; const i = p.indexOf(curItem()); G.selId = p[(i + d + p.length) % p.length]; G.turned = d; SND.play('ui'); }
export function spend(id) { G.carry[id]--; gain(id, -1); }
/* 던질 곳: 앞에 있는 몬스터까지, 없으면 앞쪽 8미터 */
export function throwAt(h) { const a = aimDir(h), L = G.cam.lock, m = L && hittable(L) ? L : nearMon(h.x, h.z, 15); if (m && (Math.abs(angDiff(a, dirTo(h, m))) < 1.1 || Math.hypot(m.x - h.x, m.z - h.z) < 8)) { const q = nearPart(m, h.x, h.y + 1.4, h.z); if (q && q.d < 14) { h.aim = dirTo(h, q.q); return [q.q.x, q.q.z]; } } h.aim = a; return [h.x + Math.sin(a) * 8, h.z + Math.cos(a) * 8]; }
export function useItem(h) {
  const id = curItem(); if (!id) { sayMe('가방이 비었어요'); return; } const I = ITEM[id], T = Math.round(56 * (1 - .25 * G.stat.S('gulp'))); const drink = f => h.start('drink', T, { itm: id, fin: () => { spend(id); f(); } }); h.itm = id;
  if (I.use === 'heal') { if (h.hp >= G.stat.hp) { sayMe('체력이 가득해요'); return; } SND.play('drink', h); drink(() => heal(I.v)); } if (I.use === 'food') { SND.play('drink', h); drink(() => { h.staMax = Math.min(G.stat.sta, h.staMax + I.v); h.sta = h.staMax; SND.play('heal', h); sayMe('든든하다!', '#ffe45e'); }); } if (I.use === 'cure') { SND.play('drink', h); drink(() => { h.bad = {}; SND.play('heal', h); sayMe('개운해!', '#a9f0ea'); }); }
  if (I.use === 'buffAtk') { SND.play('drink', h); drink(() => { h.buff.atk = 3600; SND.play('charge2', h); FX.aura(h, '#ff8a5c'); sayMe('화끈!', '#ff8a5c', 1); }); } if (I.use === 'buffDef') { SND.play('drink', h); drink(() => { h.buff.def = 3600; SND.play('charge2', h); FX.aura(h, '#e0c090'); sayMe('단단!', '#e0c090', 1); }); } if (I.use === 'oil') drink(() => { h.oil = { k: id === 'poil' ? 'poison' : 'sleep', n: 12 }; SND.play('sharp', h); FX.aura(h, id === 'poil' ? '#bd74db' : '#f7a3c2'); sayMe(I.n, '#e7b5f5'); });
  if (I.use === 'place') { if (G.objs.filter(o => o.own && o.k === id).length > 2) { sayMe('이미 세 개나 놓았어요'); return; } if (h.drawn) { sheathe(h); h.sw = 0; } h.start('gather', PLAN.set.ad, { gt: 'set', faceTo: h.ry, nx: undefined, fin: () => { spend(id); const o = { id: NET.id + (G.t | 0) + (Math.random() * 99 | 0), k: id, x: h.x + Math.sin(h.ry) * 1.1, z: h.z + Math.cos(h.ry) * 1.1 }; placeObj(o, 1); NET.ev?.(['pl', o.id, id, o.x, o.z]); } }); }
  if (I.use === 'throw') { const [x, z] = throwAt(h); h.start('throw', 34, { itm: id, fin: () => { h.fin = null; spend(id); lob({ k: id, own: 1, x0: h.x + Math.sin(h.aim) * .5, y0: h.y + 1.7, z0: h.z + Math.cos(h.aim) * .5, x1: x, z1: z, d: 26, h: 2.4 }); NET.ev?.(['th', id, h.x, h.z, x, z]); SND.play('swing', h); } }); }
  if (I.use === 'smoke') { spend(id); FX.smoke(h.x, h.y, h.z); SND.play('whoosh', h); toCamp(); }
}
export function lob(o) { G.lobs.push({ t: 0, h: 2, y1: G.area.h(o.x1, o.z1), r: 0, ...o }); }
export function placeObj(o, own) { G.objs.push({ ...o, y: G.area.h(o.x, o.z), t: 0, a: rnd(TAU), own: !!own }); SND.play('land', o); FX.dust(o.x, G.area.h(o.x, o.z), o.z, 5); }
/* 통폭죽, 톡톡 열매 터뜨리기. 터뜨린 사람이 피해를 준다 */
export function detonate(o, mine) {
  if (o.dead) return; o.dead = 1; const big = o.k === 'bigkeg', gim = o.k === 'gim', r = big ? 5 : gim ? 4.5 : 3.5; SND.play('boom', o); const near = Math.hypot(G.me.x - o.x, G.me.z - o.z); G.cam.shake((big ? 1.1 : .8) * clamp(1.2 - near / 30, .1, 1)); freeze(4); FX.boom(o.x, o.y + (gim ? 1.2 : .5), o.z, r, big ? 1.4 : 1, gim);
  if (mine) { NET.ev?.(['dt', o.id]); for (const m of G.mons) if (hittable(m)) { const e = nearPart(m, o.x, o.y + 1, o.z); if (e && e.d < r) strikeMon(m, e.q.id, { fixed: big ? 420 : gim ? 300 : 170, kind: 'blunt', x: e.q.x, y: e.q.y, z: e.q.z, hs: 6, big: 2, top: gim }); } }
  if (near < r) hitMe(big ? 46 : 28, 1, o.x, o.z); for (const q of G.objs) if (q !== o && !q.dead && KEGS[q.k] && Math.hypot(q.x - o.x, q.z - o.z) < r + .5) q.fuse = { t: 7 + rnd(5) | 0, mine }; if (gim) o.back = 3600;
}
/* ── 채집, 갈무리, 대화 ── */
export const NODE = { herb: ['약초'], hive: ['벌집'], mush: ['버섯'], ore: ['광맥'], vine: ['덩굴'], bone: ['뼈 무더기'], fruit: ['폭죽열매'], crop: ['텃밭'], bug: ['벌레'] };
export function drawNode(t) { const r = Math.random(); if (t === 'herb') return ['herb', 1 + (r < .4)]; if (t === 'hive') return ['honey', 1 + (r < .45)]; if (t === 'mush') return [r < .5 ? 'mush' : r < .76 ? 'zmush' : 'pmush', 1 + (Math.random() < .4)]; if (t === 'vine') return ['vine', 1 + (r < .35)]; if (t === 'bone') return ['bone', 1 + (r < .3)]; if (t === 'fruit') return ['bfruit', 1 + (r < .5)]; if (t === 'crop') return [r < .5 ? 'grain' : r < .78 ? 'chili' : 'hbean', r < .5 ? 2 : 1]; if (t === 'bug') return [r < .5 ? 'zbug' : 'fbug', 1]; return [roll1(G.area.def.ore), 1]; }
export function pickup(id, n, x, z, y) { gain(id, n); if (ITEM[id].use && ITEM[id].max) G.carry[id] = Math.min(ITEM[id].max, (G.carry[id] || 0) + n); G.loot[id] = (G.loot[id] || 0) + n; SND.play('pick'); UI.got(id, n); FX.pick(x, y ?? G.area.h(x, z) + .8, z, ITEM[id].i[1], y !== undefined); if (G.q && G.q.def.type === 'gather' && G.q.def.need[0] === id) { G.q.n = (G.q.n || 0) + n; if (!NET.host) NET.ev?.(['gt', n]); else if (G.q.n >= G.q.def.need[1] && !G.over) finishQuest(true); } }
/* 일할 자리로 두세 걸음 다가가 몸을 낮추고 시작한다. 같은 일을 이어서 하면 일어서지 않고 바로 다음으로 넘어간다 */
function work(h, act, gt, o, fin, pal) {
  const S = spotOn(h, gt, o), [x, z] = standAt(S, gt), ry = Math.atan2(S.p.x - x, S.p.z - z), same = h.act === act && h.gt === gt, d = Math.hypot(x - h.x, z - h.z), turn = Math.abs(angDiff(h.ry, ry)); h.go = { act, gt, gn: S, fin, pal, re: same }; if (h.drawn) sheathe(h);
  if (d < (same ? .32 : .10) && turn < (same ? .55 : .25) && !(h.sw > 0)) { h.nx = x; h.nz = z; h.faceTo = ry; toWork(h); } else h.start('near', 46, { nx: x, nz: z, faceTo: ry }); return true;
}
export function toWork(h) { const g = h.go, S = g.gn; h.go = null; h.sw = 0; if (Math.hypot(h.nx - h.x, h.nz - h.z) > .4) { h.nx = undefined; h.faceTo = dirTo(h, S.p); } h.start(g.act, PLAN[g.gt].ad, { gt: g.gt, gn: S, fin: g.fin, pal: g.pal, gok: 1 }); h.gnN = h.actN; if (g.re) h.at = PLAN[g.gt].re; }
const near = (h, x, z, r) => Math.hypot(h.x - x, h.z - z) < r;
/* 토벌해서 쓰러진 몬스터. 완전히 쓰러진 다음부터 갈무리할 수 있다 */
export const carvable = m => m.st === 'dead' && !m.cap && (m.cv ?? 3) > 0 && (m.dk ?? 999) > FALLT;
const touchBody = (h, m, r) => (m.hits || []).some(q => Math.hypot(h.x - q.x, h.z - q.z) - q.r < r && q.y - q.r < h.y + 1.8);
/* 지금 E를 누르면 할 일 */
export function target(h) {
  if (G.mode === 'village') { let b = null, d = 1e9; for (const n of G.npcs || []) { const q = Math.hypot(h.x - n.x, h.z - n.z); if (q < d && q < (n.r || 2.9)) { d = q; b = { k: 'npc', o: n, n: n.n + '에게 말 걸기', x: n.x, y: n.y + 2.1, z: n.z }; } } if (b) return b; for (const s of G.spots || []) if (s.r && near(h, s.x, s.z, s.r)) return { k: 'spot', o: s, n: s.id === 'gate' ? '사냥 떠나기' : s.id === 'fire' ? '모닥불 쬐기' : s.n + ' 보기', x: s.x, y: s.y + (s.hy || 2.4), z: s.z }; for (const p of G.pals.values()) if (p.map === h.map && near(h, p.x, p.z, 1.9)) return { k: 'five', o: p, n: p.name + '님과 하이파이브', x: p.x, y: p.y + 2.2, z: p.z }; return null; }
  for (const p of G.pals.values()) if (p.map === h.map && p.down && near(h, p.x, p.z, 2.2)) return { k: 'revive', o: p, n: p.name + '님 일으키기', x: p.x, y: p.y + 1.1, z: p.z };
  let tl = null, td = 2.3; for (const s of G.tails) if (s.n > 0 && s.t > 70) { const d = Math.hypot(h.x - s.x, h.z - s.z) > 9 ? 9 : tailGap(h, s); if (d < td) { td = d; tl = { k: 'tail', o: s, n: `잘린 꼬리 갈무리하기 (${s.n})`, x: s.x, y: s.y + 1.3, z: s.z }; } } if (tl && td < .8) return tl;
  for (const m of G.mons) { if (m.st === 'down' && !m.rode && !(m.rcd > 0) && (m.remote || m.sT > 24) && m.up < 1 && touchBody(h, m, 1.7)) return { k: 'ride', o: m, n: '올라타기!', x: m.x, y: m.y + (m.topY || 3), z: m.z }; if (tl && td < 1.8) return tl; if (carvable(m) && touchBody(h, m, 1.5)) { let q = m.hits[0], bd = 1e9; for (const e of m.hits) { const d = Math.hypot(h.x - e.x, h.z - e.z) - e.r; if (d < bd) { bd = d; q = e; } } return { k: 'carve', o: m, n: `갈무리하기 (${m.cv ?? 3})`, x: q.x, y: q.y + q.r * .7 + .3, z: q.z }; } } if (tl) return tl;
  const F = G.area; if (F.box && near(h, F.box.x, F.box.z, 2.2)) return { k: 'box', n: '보급 상자 열기', x: F.box.x, y: F.box.y + 1.3, z: F.box.z }; if (F.traces) for (const t of F.traces) if (!t.got && G.q && G.q.def.mon.length && near(h, t.x, t.z, 2)) return { k: 'trace', o: t, n: '흔적 살피기', x: t.x, y: t.y + .9, z: t.z };
  let nb = null, nd = 2; for (const n of F.nodes) if (n.n > 0) { const d = Math.hypot(h.x - n.x, h.z - n.z); if (d < nd) { nd = d; nb = n; } } return nb && { k: 'node', o: nb, n: NODE[nb.t][0] + ' 채집', x: nb.x, y: nb.y + 1.2, z: nb.z };
}
export function interact(h, t = target(h)) {
  if (!t) return false; const o = t.o, face = () => o ? dirTo(h, o) : h.ry;
  if (t.k === 'npc') { UI.npc(o.id); return true; } if (t.k === 'spot') { UI.spot(o.id); return true; } if (t.k === 'box') { UI.camp(); return true; }
  if (t.k === 'five') { h.ry = face(); h.start('emote', 50, { emo: 'clap', eT0: 0 }); FX.word((h.x + o.x) / 2, h.y + 2.2, (h.z + o.z) / 2, '짝!', '#ffe45e', 1); SND.play('hi', h); FX.sparks((h.x + o.x) / 2, h.y + 1.6, (h.z + o.z) / 2, 18, '#ffd0de'); NET.ev?.(['hf', o.id]); return true; }
  if (t.k === 'revive') return work(h, 'revive', 'revive', palSpot(o), () => { NET.ev?.(['rv', o.id]); SND.play('heal', h); FX.healed(o); }, o);
  if (t.k === 'ride') { startRide(h, o); return true; }
  if (t.k === 'carve') { const s = o.pelt(h); return work(h, 'carve', 'carve', s, () => { o.cv = (o.cv ?? 3) - 1; const id = roll1(MON[o.kind].carve); pickup(id, 1, s.x, s.z, s.y); if (ITEM[id].r > 4) rare(h); }); }
  if (t.k === 'tail') return work(h, 'carve', 'carve', tailSpot(h, o), () => carveTail(o, h));
  if (t.k === 'trace') return work(h, 'gather', 'x', { x: o.x, y: o.y, z: o.z }, () => { if (o.got) return; o.got = 1; NET.ev?.(['tc', o.id]); addTrace(o); });
  if (t.k === 'node') return work(h, 'gather', o.t, o, () => { if (o.n <= 0) return; o.n--; o.tmp = null; const q = h.gn.p; const [id, n] = drawNode(o.t), more = Math.random() < G.stat.S('gather') * .35 ? 1 : 0; pickup(id, n + more, q.x, q.z, q.y + .1); if (o.t === 'hive' && Math.random() < .4) G.small.push(newSmall('bee', o.x, o.z, 1)); if (Math.random() < .035) pickup('raw1', 1, o.x, o.z); });
  return false;
}
export function rare(h) { SND.play('gem'); sayMe('귀한 재료!', '#ffe45e', 1); FX.shine(h, '#ffe45e'); }
export function addTrace(o) { if (G.q) { G.q.tr = (G.q.tr || 0) + 1; SND.play('ok'); FX.pick(o.x, o.y + .12, o.z, '#d9ffb0', 1); if (G.q.tr === 3) UI.toast('민들레 홀씨가 냄새를 기억했어요. 이제 몬스터에게 데려다 줄 거예요.'); else if (G.q.tr < 3) UI.toast(`흔적을 찾았어요. ${3 - G.q.tr}개만 더 찾으면 홀씨가 길을 알려줘요.`); } }
/* 작은 동물 때리기 */
export function hitSmall(s, a) { SND.play('cut', s); freeze(2); if (s.t === 'bee') { s.dead = 1; FX.hit(s.x, s.y + 1.2, s.z, { shot: 1 }); FX.poof(s.x, s.y + 1.2, s.z, '#ffd98a', .35); if (rnd() < .75) pickup('sting', 1, s.x, s.z); if (rnd() < .3) pickup('honey', 1, s.x, s.z); } else { if (s.hp > 0) { s.hp--; FX.poof(s.x, s.y + .6, s.z, '#fff6f0', .7); if (s.hp === 0) { pickup('wool', 1 + (rnd() < .4), s.x, s.z); FX.word(s.x, s.y + 1.6, s.z, '음메?!', '#fff'); SND.play('baa', s); } } s.st = 'run'; s.w = 170; s.kx = Math.sin(a) * 6; s.kz = Math.cos(a) * 6; } }
