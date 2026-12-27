/* 게임의 심장: 사냥의 시작과 끝, 시간 흐름, 그리기 */
import * as THREE from '../lib/three.module.js';
import { G, S, FX, UI, SND, NET, V, TAU, PI, clamp, lerp, rnd, pick, roll1, angDiff, dirTo, gdist, ease, smooth, wrap, calmMotion } from './core.js';
import { MON, QMAP, QTYPE, ITEM, FIELD, TOWN, WEAPON, ARMOR } from './data.js'; import { Gfx } from './gfx.js'; import { U } from './mat.js'; import { World, dump } from './world.js'; import { View, sideW } from './view.js'; import { Area } from './area.js'; import { Lag } from './lag.js';
import { In } from './input.js'; import './audio.js'; import { STYLE, HAIR, SKIN, DYE, calcStat, have, gain, save, tone } from './rules.js'; import { Hunter, updMe, moveBody } from './hero.js'; import { bowString, animate } from './body.js'; import { flyStep } from './gather.js'; import { Foe, updHaz, tailClear, resetUid, cast, FALL } from './foe.js'; import { curItem, hittable, revive, target, KEGS } from './fight.js';
import { newSmall, updSmall, Bean } from './small.js'; import { fxInit, fxField, fxClear, fxStep, fxFrame, fxSamples, uFx, put } from './fx.js'; import { initProps, loadProps, buildCamp, propFrame, propSamples, clearProps, hideTail } from './props.js'; import { critInit, critField, critLoad, critClear, critMovers } from './critters.js'; import { spellInit, spellFrame, spellSamples, spellClear, spellField, spellWorld } from './spell.js'; import { Folk } from './folk.js'; import { wear, bare } from './wear.js'; import { weapon } from './arms.js'; import { Beast } from './beast.js'; import { LOOKS } from './mons.js'; import { drop, prog } from './load.js'; import { dropBin } from './model.js'; import { LOOK } from './fields.js';
const DT = 1 / 60;
/* 그림 쪽에서 들고 있는 것 */
export const W = { g: null, world: null, pool: new Map(), ts: 1, t: 0, fps: 60, ready: false, crit: null };
export function init(canvas, words, level) { const g = W.g = new Gfx(canvas, level); W.world = new World(g); G.cam = new View(g.cam); In.init(canvas); fxInit(g, words); initProps(g); spellInit(g); critInit(g); spellWorld(W.world); return g; }
/* ── 사냥꾼 꾸미기 ── */
export const lookOf = (v = S.v) => { const l = v.look, e = v.equip, st = p => ARMOR[e[p]].set, w = WEAPON[e.w]; return { id: l.body, hair: STYLE[l.body][l.style] || STYLE[l.body][0], hc: HAIR[l.hair][1], tone: SKIN[l.skin].t, dye: DYE[l.scarf][1], hat: v.opt.hat ? st('head') : '', coat: st('body'), glove: st('arm'), shoe: st('leg'), wt: w.t, node: w.node }; };
export async function dressUp(h, o) {
  const k = JSON.stringify(o); if (h.lookK === k) return h.lookP; h.lookK = k; const n = h.lookN = (h.lookN || 0) + 1, job = async () => { if (h !== G.me) SND.know(o.id);
    let f = h.body; const same = f && f.id === o.id && f.toneK === String(o.tone); if (!same) { f = await Folk.load(o.id, { hair: o.hair, hairColor: o.hc, tone: o.tone }); f.toneK = String(o.tone); f.wk = {}; } if (n !== h.lookN) return; if (same && (f.hairN !== o.hair || f.hairK !== String(o.hc))) await f.hairSet(o.hair, o.hc); f.hairK = String(o.hc);
    await Promise.all(['hat', 'coat', 'glove', 'shoe'].map(p => { if (f.wk[p] === o[p]) return 0; f.wk[p] = o[p]; return o[p] ? wear(f, p, o[p], o.dye) : bare(f, p); })); f.dye?.value.setRGB(...o.dye); const wk = o.wt + '_' + o.node; if (f.wpk !== wk) { const w = await weapon(o.wt, o.node); if (n !== h.lookN) return; f.wpk = wk; f.arm(w); h.wt = o.wt; h.wid = o.node; h.str = null; h.body = f; bowString(h); f.wield(!!h.drawn); }
    if (n !== h.lookN) return; if (h.shown !== f) { h.shown?.root.removeFromParent(); h.shown = f; } h.body = f; if (!f.root.parent) W.g.scene.add(f.root); if (G.land) animate(h, DT); h.lag = new Lag(f.root, f.list); h.lag.push();
  }; return h.lookP = job();
}
export async function dressMe() { G.stat = calcStat(); const h = G.me; if (!h) return; await dressUp(h, lookOf()); h.staMax = Math.min(h.staMax, G.stat.sta); }
/* ── 사냥터 드나들기 ── */
const EMPTY = () => ({ mons: [], shots: [], tele: [], areas: [], waves: [], lobs: [], emits: [], tides: [], objs: [], shines: [], tails: [], small: [], hush: 0, stop: 0, slow: 0, combo: 0, comboT: 0, over: 0, win: 0, fin: 0, talk: false, loot: {}, breaks: [], naps: 0, calmed: [], nHit: 0, nDodge: 0, dealt: 0, maxCombo: 0, dummyHit: 0, fightT: 0, fightM: null, fightK: '', fires: [], npcs: null, spots: null, dummy: null, q: null });
function clearField() { UI.leaveTown(); critClear(); for (const m of G.mons) if (m.b) dump(m.b.root); clearProps(); spellClear(); fxClear(); for (const q of W.pool.values()) for (const b of q) dump(b.root); W.pool.clear(); if (G.cam) { G.cam.cine = null; G.cam.lock = null; } Object.assign(G, EMPTY()); tailClear(); resetUid(); for (const p of G.pals.values()) p.fresh = 1; }
export async function enter(id) {
  clearField(); SND.hush(); if (id === 'village') SND.need(id); W.ready = false; const old = W.world.id; if (old && old !== id) W.world.clear(); const land = await W.world.load(id); G.land = land; const F = G.area = new Area(id, FIELD[id] || TOWN, land); if (id !== 'village') F.dress(); fxField(LOOK[id]); spellField(LOOK[id]?.drift?.env || LOOK[id]?.fxEnv || [.5, .55, .65]); critField(LOOK[id]?.drift?.env || LOOK[id]?.fxEnv || [.5, .55, .65]); if (!G.me) G.me = new Hunter({ name: S.v.name }); const h = G.me, c = F.camp;
  Object.assign(h, { act: '', at: 0, up: 0, bad: {}, buff: {}, oil: null, guts: 0, inv: 60, down: 0, zeal: 0, ctr: 0, fin: null, say: null, tired: 0, map: id, drawn: false, sw: 0, kx: 0, kz: 0, vs: 0, lookAt: null }); await dressMe(); h.hp = h.red = G.stat.hp; h.sta = h.staMax = G.stat.sta; h.sharp = G.stat.sharpMax; const to = F.rooms[1] || { x: c.x, z: c.z + 9 }; h.put(c.x + 1, c.z + 4.6, 0); h.ry = h.ryv = dirTo(h, to);
  await critLoad(id === 'village' ? ['bean'] : ['bean', 'sheep', 'bee']); G.bean = new Bean(h.x - 1.2, h.z - .8, h); G.bean.y = F.h(G.bean.x, G.bean.z); G.cam.snap(h.ry); h.lag && (h.lag.fresh = 2); return F;
}
/* 캠프 한가운데에 나가는 쪽을 보고 선다 */
export function place(p) { const h = G.me; h.put(p.x, p.z, p.ry); h.ry = h.ryv = p.ry; if (h.lag) h.lag.fresh = 2; const b = G.bean; if (b) { b.x = b.px = h.x - Math.cos(p.ry) * 1.2; b.z = b.pz = h.z + Math.sin(p.ry) * 1.2; b.y = G.area.h(b.x, b.z); } G.cam.snap(p.ry); }
/* 몬스터 모델은 미리 불러 둔다 */
async function stock(kinds) { await Promise.all(kinds.map(async k => { const b = await Beast.load(W.g, k, LOOKS[k]); if (!W.pool.has(k)) W.pool.set(k, []); W.pool.get(k).push(b); })); }
export function newFoe(kind, o) { const b = W.pool.get(kind)?.pop(); if (!b) return null; const m = new Foe(kind, o); m.body(b); W.g.scene.add(b.root); m.lag = new Lag(b.root, b.list); return m; }
export function fit() { const g = W.g, c = g.r.domElement; g.size(c.clientWidth || innerWidth, c.clientHeight || innerHeight, Math.min(devicePixelRatio || 1, W.dprMax || 1.5)); }
/* 쓰일 셰이더를 모두 모아 한꺼번에 준비한다. 사냥 중에 처음 나오는 것들도 표본을 만들어 함께 */
export async function ready() { G.cam.update(1 / 60, 1); UI.critters(1 / 60, 1); fxSamples(); propSamples(); spellSamples(); await W.g.prep(prog.say); }
/* 처음 그릴 때 멈칫하지 않게, 가려진 동안 한 번 그려 둔다 */
async function warm() {
  fit(); const g = W.g, h = G.me, q = [...W.pool.values()].flat(), d = V(Math.sin(G.cam.yaw), 0, Math.cos(G.cam.yaw)); for (const b of q) { b.root.position.set(h.x, h.y, h.z).addScaledVector(d, 9); g.scene.add(b.root); } for (const t of ['dust', 'sparks', 'boom']) FX[t](h.x + d.x * 5, h.y + 1, h.z + d.z * 5, t === 'boom' ? 2 : 6, t === 'boom' ? 1 : '#fff'); G.tele.push({ s: 'c', x: h.x + d.x * 5, z: h.z + d.z * 5, a: 1, b: 0, c: 0, d: 60, t: 1 });
  step(1); await ready(); for (let i = 0; i < 2; i++) { render(1 / 60, 1); await new Promise(f => setTimeout(f)); } G.tele.length = 0; fxClear(); for (const b of q) b.root.removeFromParent();
}
export async function startHunt(qid) {
  const def = QMAP[qid]; if (!def) return; G.mode = 'load'; SND.music(''); In.free(); UI.load(true, def); const t0 = performance.now();
  try {
    const [F] = await Promise.all([enter(def.f), loadProps('hand', 'trap', 'camp', 'node', 'find', ...new Set(def.mon.map(k => ({ turtle: 'beach', hedge: 'wood' }[k])).filter(Boolean)))]); await stock(def.mon); G.q = { id: qid, def, left: def.t * 60, faints: 0, idx: 0, n: 0, tr: 0, clear: 0, wait: 0, end: 0 }; tunes(); G.carry = {}; for (const k in ITEM) if (ITEM[k].use) G.carry[k] = Math.min(ITEM[k].max, have(k)); G.selId = ['potion', 'hpotion', 'herb'].find(k => G.carry[k] > 0) || ''; curItem();
    G.small = F.smalls.map(s => newSmall(s.t, s.x, s.z)); G.objs = F.gims.map(g => ({ id: 'g' + g.id, k: 'gim', x: g.x, y: g.y, z: g.z, a: g.a, s: g.s, t: 99 })); G.supply = 0; buildCamp(); place(F.start); await warm();
  } catch (e) { console.error(e); UI.load(false); UI.fatal(e); return; }
  const left = 1100 - (performance.now() - t0); if (left > 0) await new Promise(f => setTimeout(f, left)); G.mode = 'field'; W.ready = true; if (NET.host && def.mon.length) spawnNext(); arrive(def); UI.load(false); UI.mode(); SND.music('calm');
}
/* 사냥터에 닿은 순간: 높은 곳에서 내려다보다가 등 뒤로 내려온다 */
function arrive(def) {
  const F = G.area, h = G.me, a = h.ry, far = F.rooms[1] || F.camp, N = 270, end = () => { G.cam.cine = null; G.talk = false; G.cam.snap(h.ry); UI.cine(false); UI.banner(def.n, F.def.n + ' · ' + QTYPE[def.type], 170); }; if (calmMotion.matches || NET.on && G.mons.length) { UI.banner(def.n, F.def.n + ' · ' + QTYPE[def.type], 170); return; }
  let t = 0; const p0 = V(h.x - Math.sin(a) * 26, h.y + 17, h.z - Math.cos(a) * 26), l0 = V(far.x, F.h(far.x, far.z) + 4, far.z), p1 = V(), l1 = V(), q = V(); G.talk = 'cine'; UI.cine(true); G.cam.cine = (v, dt) => { t += dt * 60; if (t >= N || v.skip) { v.skip = 0; end(); return; } const k = smooth(0, 1, t / N), e = k * k * (3 - 2 * k); p1.set(h.x - Math.sin(a) * 4.5, h.y + 2.3, h.z - Math.cos(a) * 4.5); l1.set(h.x + Math.sin(a) * 6, h.y + 1.2, h.z + Math.cos(a) * 6); v.cam.position.lerpVectors(p0, p1, e); const gy = G.land.h(v.cam.position.x, v.cam.position.z) + .6; if (v.cam.position.y < gy) v.cam.position.y = gy; v.cam.up.set(0, 1, 0); v.cam.lookAt(q.lerpVectors(l0, l1, e)); v.fov = lerp(44, 58, e); };
}
/* 곧 만날 몬스터의 음악과 목소리를 미리 풀어 둔다 */
export const tunes = () => SND.need(G.area.id, [...new Set([...G.mons.filter(m => m.st !== 'dead').map(m => m.kind), ...G.q.def.mon.slice(G.q.idx, G.q.idx + 2)])]);
export function spawnNext() {
  tunes(); const q = G.q, F = G.area, kind = q.def.mon[q.idx]; if (!kind) return; const h = G.me, R = F.rooms, ids = R.map((_, i) => i).filter(i => i && (R.length < 3 || i !== F.def.nest && i !== F.roomAt(h.x, h.z))), room = q.idx === 0 && F.def.first !== undefined ? F.def.first : pick(ids), r = R[room]; const m = newFoe(kind, { room, hard: q.def.hard || 0, mul: q.def.mul, n: 1 + [...G.pals.values()].filter(p => p.map === h.map).length }); if (!m) return;
  let x = r.x, z = r.z; for (let i = 0; i < 60 && !F.free(x, z, m.X.r); i++) { x = r.x + rnd(-r.r, r.r) * .5; z = r.z + rnd(-r.r, r.r) * .5; } if (kind === 'whale') { m.scale = q.def.hard ? 1.14 : 1.05; m.b.root.scale.setScalar(m.scale); m.up = m.X.fly || 0; } m.put(x, z, rnd(TAU)); G.mons.push(m); if (q.idx > 0) cast('M', 'next', kind);
}
/* 함께하는 사람이 늘거나 줄면 몬스터의 기운도 그만큼 맞춘다 */
function fitMons() { let n = 1; for (const p of G.pals.values()) if (p.map === G.me.map) n++; for (const m of G.mons) if (!m.remote && m.st !== 'dead' && m.n !== n) { const k = (1 + .62 * (n - 1)) / (1 + .62 * ((m.n || 1) - 1)); m.n = n; for (const f of ['max', 'hp', 'flMax', 'legMax', 'fl', 'leg', 'ang']) m[f] *= k; m.max = Math.round(m.max); for (const o of [m.pd, m.mad]) for (const f in o) o[f] *= k; } }
/* ── 의뢰의 흐름 ── */
export const endWord = () => { const c = G.mons.filter(m => m.st === 'dead'), k = c.filter(m => m.cap).length; return !c.length || k && k < c.length ? '의뢰 완료' : k ? '포획 완료' : '토벌 완료'; };
G.onDown = (m, how) => {
  const L = S.v.log[m.kind] = S.v.log[m.kind] || { n: 0, nap: 0, big: 0, small: 9, best: 0 }; L.n++; if (how === 'nap') { L.nap++; G.naps++; } L.big = Math.max(L.big, m.scale); L.small = Math.min(L.small, m.scale); G.calmed.push([m.kind, how === 'nap' ? 1 : 0, m.scale]); if (G.cam.lock === m) G.cam.lock = null;
  const q = G.q; if (!q) return; G.hush = 210; G.fightT = 0; const all = G.mons.every(b => b.st === 'dead'); if (all) { G.tele.length = G.emits.length = G.waves.length = G.tides.length = 0; G.shots = G.shots.filter(s => s.own); G.lobs = G.lobs.filter(l => l.own); G.areas = G.areas.filter(a => a.k === 'rain'); } if (G.calmed.length >= q.def.mon.length) q.end = how === 'nap' ? 125 : 175; if (NET.host && ++q.idx < q.def.mon.length) q.wait = 60 * 14; if (all && !NET.on) finale(m, how);
};
/* 마지막 장면: 쓰러지는 몬스터 둘레를 천천히 돈다 */
function finale(m, how) {
  if (calmMotion.matches) return; const h = G.me, a0 = dirTo(m, h) + .5, R = (m.topY || 4) * 1.25 + 4.5, N = how === 'nap' ? 150 : 200, F = G.area; let t = 0; const q = V(); G.talk = 'cine'; UI.cine(true); h.inv = 400; G.cam.lock = null; let side = 1; for (const s of [1, -1]) { let ok = 1; for (let i = 0; i < 8; i++) { const a = a0 + s * i * .16; if (!F.free(m.x + Math.sin(a) * R, m.z + Math.cos(a) * R, .4)) ok = 0; } if (ok) { side = s; break; } }
  G.cam.cine = (v, dt) => { t += dt * 60; if (t > N || v.skip) { v.skip = 0; v.cine = null; G.talk = false; v.yaw = dirTo(h, m); v.pitch = .16; v.p.set(h.x, h.y + 1.42, h.z); UI.cine(false); return; } const a = a0 + side * t * .0052, r = R - t * .004; v.cam.position.set(m.x + Math.sin(a) * r, 0, m.z + Math.cos(a) * r); v.cam.position.y = Math.max(m.y + 1.5 + t * .002, G.land.h(v.cam.position.x, v.cam.position.z) + .5); const hd = m.hits.find(c => c.id === 'head') || m; q.set(lerp(m.x, hd.x, .4), m.y + (m.topY || 4) * lerp(.5, .3, smooth(40, 110, t)), lerp(m.z, hd.z, .4)); v.cam.up.set(0, 1, 0); v.cam.lookAt(q); v.fov = 46; };
}
/* 몬스터와 처음 마주친 순간: 얼굴을 비추고 이름을 띄운다 */
function meet(m) {
  m.met = 1; const D = MON[m.kind], h = G.me; if (NET.on || calmMotion.matches || G.talk || S.v.opt.intro === 0) { UI.title(D.n, D.sub, m.hard); return; } let t = 0; const q = V(), N = 150, [R0 = m.r * 1.6 + 4.2, up = .25, A0 = .62, mid = 0] = m.X.meet || [], sees = s => { let n = 0; m.aimPt(q); for (let i = 0; i < 6; i++) { const a = m.ry + s * (A0 - i * .05); for (const r of [R0, R0 * .72]) n += G.area.free(q.x + Math.sin(a) * r, q.z + Math.cos(a) * r, .5) ? 1 : 0; } return n; }, L = sees(1) - sees(-1), s = L ? Math.sign(L) : Math.random() < .5 ? 1 : -1; G.talk = 'cine'; UI.cine(true); UI.title(D.n, D.sub, m.hard); h.inv = Math.max(h.inv, 190); h.vx = h.vz = 0;
  G.cam.cine = (v, dt) => { t += dt * 60; if (t > N || v.skip) { v.skip = 0; v.cine = null; G.talk = false; v.yaw = dirTo(h, m); v.pitch = .16; v.p.set(h.x, h.y + 1.42, h.z); UI.cine(false); return; } m.aimPt(q); if (mid) { q.x = lerp(q.x, m.x, mid); q.y = lerp(q.y, m.y + m.up + m.topY * .55, mid); q.z = lerp(q.z, m.z, mid); } const a = m.ry + s * (A0 - t * .0016), R = R0 * (1 - t * .0009); v.cam.position.set(q.x + Math.sin(a) * R, 0, q.z + Math.cos(a) * R); v.cam.position.y = Math.max(G.land.h(v.cam.position.x, v.cam.position.z) + .45, Math.min(q.y - .5, m.y + 1.9)); v.cam.up.set(0, 1, 0); q.y += up; v.cam.lookAt(q); v.fov = 44; };
}
export const fell = (name, n) => UI.toast(`${name}님이 쓰러졌어요.${n < 3 ? ` ${n === 2 ? '한' : '두'} 번 더 쓰러지면 실패예요.` : ''}`, 'bad');
G.addFaint = name => { const q = G.q; if (!q || G.over || q.end > 0) return; q.faints++; NET.ev?.(['ft', q.faints, name]); fell(name, q.faints); if (q.faints >= 3) G.finish(false, 'faint'); };
G.finish = (win, why = '') => { NET.ev?.(['qe', win ? 1 : 0, why]); questEnd(win, why); };
/* 아직 갈무리할 것이 남았는가 */
const uncut = () => G.mons.some(m => m.st === 'dead' && !m.cap && m.cv > 0) || G.tails.some(t => t.n > 0);
export function questEnd(win, why) {
  const q = G.q; if (!q || G.over) return; G.over = 1; G.win = win; G.fin = 1; q.used = q.def.t - (q.left / 60 | 0); G.me.bad = {}; SND.music(''); UI.clearToasts();
  if (win) { q.word = endWord(); SND.sting(q.word[0] === '포' ? 'nap' : 'win'); const left = uncut(); q.clear = q.def.type === 'gather' ? 260 : left ? 3600 : 420; UI.finish(1, q.word, left ? '1분 동안 갈무리할 수 있어요' : q.word[0] === '포' ? '포획해서 보상을 더 받아요' : G.pals.size ? '모두 수고했어요' : '수고했어요'); if (G.me.act === 'down') revive(); }
  else { SND.sting('fail'); q.clear = 280; UI.finish(0, '의뢰 실패', why === 'time' ? '시간이 다 됐어요' : why === 'quit' ? '의뢰를 그만두었어요' : '세 번 쓰러졌어요'); }
}
const BUSY = { notice: 1, fight: 1, flinch: 1, down: 1, stun: 1, trap: 1, zap: 1, dizzy: 1, blind: 1 };
function questTick() {
  const q = G.q, h = G.me; let fm = null, fd = 36; for (const m of G.mons) if (BUSY[m.st] && gdist(m, h) < fd) { fd = gdist(m, h); fm = m; } G.fightM = fm || (G.mons.find(m => m.st === 'dead' && (m.dk ?? 999) < 150) ?? null); if (!q) return; if (G.over) { if (q.clear > 0 && --q.clear <= 0) pose(); /* 혼자일 때 다 갈무리했으면 오래 기다리지 않는다 */ else if (q.clear > 600 && !NET.on && q.clear % 30 === 0 && G.win && !uncut() && !G.shines.length) q.clear = 600; return; } for (const m of G.mons) if (!m.met && m.st === 'notice' && gdist(m, h) < 40) meet(m);
  if (G.hush > 0) { G.hush--; SND.music(''); } if (q.end > 0) { if (--q.end <= 0 && NET.host) G.finish(true); return; } if (q.left > 0) q.left--; if (NET.host) { if (q.left <= 0) G.finish(false, 'time'); if (q.wait > 0 && --q.wait === 0) spawnNext(); if (G.t % 40 === 0) fitMons(); } if (G.hush > 0) return; if (fm && G.area.inCamp(h) && !(S.v.tut & 64)) { S.v.tut |= 64; UI.toast('캠프 안은 안전해요. 몬스터가 들어오지 못해요.'); } if (fm) { G.fightT = 300; if (!G.mons.some(m => m.kind === G.fightK && BUSY[m.st])) G.fightK = fm.kind; } else if (G.fightT > 0) G.fightT--; SND.music(G.fightT > 0 ? 'b_' + G.fightK : 'calm');
}
/* 기념사진 자리와 방향: 나뭇잎과 몸에 가리지 않고, 얼굴에 해가 들고, 되도록 쓰러진 몬스터가 뒤에 보이게 */
function photo(h) {
  const f = G.land.f, F = G.area, D = U.uSunDir.value, sl = Math.hypot(D.x, D.z) || 1, sx = D.x / sl, sz = D.z / sl, near = [], take = (L, r) => { for (const o of L || []) if (Math.hypot(o[1] - h.x, o[3] - h.z) < 18) near.push([o[1], o[3], r * (o[4] || 1)]); }; take(f.trees, 1.7); take(f.bush, 1.5); take(f.rocks, 1.3); take(f.deco, 1); for (const n of F.nodes || []) near.push([n.x, n.z, .9]);
  const B = G.mons.filter(m => m.st === 'dead' && gdist(m, h) < 24), wide = (x, z, r) => B.some(m => m.hits.some(q => Math.hypot(q.x - x, q.z - z) < q.r + r)); let best = { x: h.x, z: h.z, a: h.ry }, bs = -1e9;
  for (let k = 0; k < 41; k++) { const ra = k ? 1.5 + ((k - 1) / 10 | 0) * 2 : 0, ta = k * .628 + ra, X = h.x + Math.sin(ta) * ra, Z = h.z + Math.cos(ta) * ra; if (k && (!F.free(X, Z, .6) || Math.abs(F.h(X, Z) - h.y) > 1.2 || F.deep?.(X, Z)) || wide(X, Z, 1.3)) continue; const y = F.h(X, Z);
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, dx = Math.sin(a), dz = Math.cos(a), cx = X + dx * 3.7, cz = Z + dz * 3.7; let s = (dx * sx + dz * sz) * 1.1 - ra * .08 - Math.abs(F.h(cx, cz) - y) * 1.5; if (!F.free(cx, cz, .5)) s -= 4; if (wide(cx, cz, .9)) s -= 6; for (const [x, z, r] of near) { const t = clamp((x - X) * dx + (z - Z) * dz, -.3, 4), q = Math.hypot(x - X - dx * t, z - Z - dz * t); if (q < r) s -= (1 - q / r) * 6; } for (const m of B) { const x = m.x - X, z = m.z - Z, d = Math.hypot(x, z) || 1, c = (x * dx + z * dz) / d; if (c < -.5) s += 2.2 * -c * Math.max(0, 1 - Math.abs(d - m.r - 5) / 12); else if (c > .2) s -= 2; } if (s > bs) { bs = s; best = { x: X, z: Z, a }; } } }
  return best;
}
/* 돌아가기 전 한 장면: 무기를 거두고 콩이와 함께 기뻐한다 */
export function pose() {
  const h = G.me, q = G.q; if (!q || G.mode !== 'field') return; if (!G.win || calmMotion.matches || h.act === 'down') { showResult(); return; } G.mode = 'pose'; G.menu = false; h.end(); h.vx = h.vz = 0; h.drawn = false; h.start('emote', 1e9, { emo: pick(['victory', 'cheer', 'fist']), eT0: 0 }); setTimeout(() => { if (G.mode === 'pose') SND.say(h.body?.id, '', { id: h, at: h, R: 14, k: 'win', rate: tone(h) }); }, 420); if (G.bean) { const a = h.ry - 1.1; G.bean.x = G.bean.px = h.x + Math.sin(a) * 1.15; G.bean.z = G.bean.pz = h.z + Math.cos(a) * 1.15; G.bean.st = ''; G.bean.joy = 900; G.bean.ry = h.ry; } UI.cine(true);
  { const b = photo(h); h.x = h.px = b.x; h.z = h.pz = b.z; h.y = h.py = G.area.h(b.x, b.z); h.ry = h.pry = wrap(b.a); if (h.lag) h.lag.fresh = 2; } if (G.bean) { const a = h.ry - 1.1; G.bean.x = G.bean.px = h.x + Math.sin(a) * 1.15; G.bean.z = G.bean.pz = h.z + Math.cos(a) * 1.15; G.bean.ry = h.ry; }
  let t = 0, R = 3.3; for (let r = 3.3; r > 1.6; r -= .3) { if (G.area.free(h.x + Math.sin(h.ry) * r, h.z + Math.cos(h.ry) * r, .3)) { R = r; break; } } const p = V(); let nx = 0; G.cam.cine = (v, dt) => { t += dt * 60; const a = h.ry + .42 - Math.min(t, 700) * .0009, k = 1 - Math.exp(-t / 34), D = R + .5 - k * .5; /* 결과 창이 열리면 남은 왼쪽 자리 한가운데로 비켜 선다 */ nx = lerp(nx, G.mode === 'pose' ? .16 : clamp(sideW() / innerWidth, 0, .62), ease(G.mode === 'pose' ? 60 : 5, dt)); const o = nx * D * Math.tan(PI / 9) * v.cam.aspect, ox = Math.cos(a) * o, oz = -Math.sin(a) * o; v.cam.position.set(h.x + Math.sin(a) * D + ox, h.y + 1.25, h.z + Math.cos(a) * D + oz); const gy = G.land.h(v.cam.position.x, v.cam.position.z) + .35; if (v.cam.position.y < gy) v.cam.position.y = gy; v.cam.up.set(0, 1, 0); v.cam.lookAt(p.set(h.x + ox, h.y + 1.08, h.z + oz)); v.fov = 40; }; setTimeout(() => { if (G.mode === 'pose') showResult(); }, 1500);
}
/* ── 보상 ── */
const GIFT = { q0: { iron: 4, bone: 1, potion: 3, rice: 2, raw1: 1 }, q1: { sn_shell: 2, sn_slime: 2, raw1: 2, dust: 3, gear: 2 }, q3: { tt_rind: 2, tt_juice: 1, sky: 3, raw1: 2, dust: 4 }, q5: { hg_spine: 2, hg_nut: 1, raw1: 2, raw2: 1, dust: 5 }, q7: { ow_down: 2, ow_claw: 1, star: 2, raw2: 2, dust: 6 }, q8: { wh_skin: 2, wh_song: 1, star: 5, raw2: 3, dust: 10 } };
export function showResult() {
  const q = G.q, v = S.v; if (!q || G.mode !== 'field' && G.mode !== 'pose') return; G.mode = 'result'; const d = q.def, win = !!G.win, list = [], first = win && !v.done[q.id], luck = G.stat.S('luck'), add = (id, why, n = 1) => { const o = list.find(x => x.id === id && x.why === why); if (o) o.n += n; else list.push({ id, n, why }); gain(id, n); }; let coin = 0;
  if (win) {
    coin = Math.round(d.coin * (first ? 1.5 : 1)); v.coin += coin; for (const [k, nap] of G.calmed) { let n = 3 + (nap ? 2 : 0) + (d.hard ? 2 : 0); for (let i = 0; i < 2; i++) if (Math.random() < luck * .2) n++; for (let i = 0; i < n; i++) add(roll1(MON[k].reward), nap ? '포획 보상' : '토벌 보상'); if (Math.random() < (d.hard ? .22 : .05)) add(MON[k].carve[MON[k].carve.length - 1][0], '깜짝 보상'); }
    for (const [, dr] of G.breaks) if (Math.random() < .85) add(dr, '부위 부수기'); if (d.star > 1) add('raw1', '원석', 1 + (d.star > 3 ? 1 : 0)); if (Math.random() < [0, 0, .1, .2, .4, .7, 1, 1][d.star]) add('raw2', '원석', d.hard ? 2 : 1); if (d.star > 1) add('dust', '원석', d.star); if (first && GIFT[q.id]) for (const id in GIFT[q.id]) add(id, '첫 완료 선물', GIFT[q.id][id]);
    v.done[q.id] = (v.done[q.id] || 0) + 1; for (const [k] of G.calmed) if (d.mon.length === 1 && !d.hard && (!v.log[k].best || q.used < v.log[k].best)) v.log[k].best = q.used; if (d.key && d.ch === v.ch) v.ch++;
  }
  v.meal = null; save(); In.free(); UI.result({ win, list, coin, first, q, mons: G.calmed.slice(-4), loot: { ...G.loot }, dealt: G.dealt, hit: G.nHit, dodge: G.nDodge, combo: G.maxCombo });
}
/* ── 민들레 홀씨 ── 흔적으로, 그다음에는 몬스터에게 데려다준다 */
function guide() {
  const q = G.q, h = G.me, F = G.area; if (!q || G.over || !q.def.mon.length || h.act === 'down') return; const live = G.mons.filter(m => m.st !== 'dead'); let to = null; if (G.t % 30 === 0) { G.goal = null; if (live.some(m => gdist(m, h) < 17 && m.st !== 'travel')) { if (q.tr < 3 && live.some(m => gdist(m, h) < 13)) q.tr = 3; return; } if (q.tr >= 3 || F.id === 'sky') { let d = 1e9; for (const m of live) { const g = gdist(m, h); if (g < d) { d = g; to = m; } } } else { let d = 1e9; for (const t of F.traces) if (!t.got) { const g = gdist(t, h); if (g < d) { d = g; to = t; } } } G.goal = to; if (to) G.gw = F.way(h, to, .8); }
  if (!G.goal || !G.gw || G.t % 4) return; const w = G.gw, d = Math.hypot(w.x - h.x, w.z - h.z) || 1, a = Math.atan2(w.x - h.x, w.z - h.z), r = rnd(1, Math.min(6.5, d)), k = rnd(-.45, .45), x = h.x + Math.sin(a) * r + Math.cos(a) * k, z = h.z + Math.cos(a) * r - Math.sin(a) * k, sure = q.tr >= 3; put(2, x, F.h(x, z) + rnd(.35, 1.25), z, Math.sin(a) * 2.6, rnd(-.1, .3), Math.cos(a) * 2.6, rnd(.8, 1.4), sure ? [1, .97, .86] : [.74, 1, .52], 2.6, .030, .012, 0, .5, 2);
}
/* 흔적: 땅에 남은 자국에서 반짝임이 올라온다 */
function traceTick() { const F = G.area, h = G.me; if (!G.q?.def.mon.length || G.over) return; for (const t of F.traces) if (!t.got && Math.hypot(t.x - h.x, t.z - h.z) < 55 && (G.t + t.id * 7) % 6 === 0) put(2, t.x + rnd(-.6, .6), t.y + rnd(.02, .2), t.z + rnd(-.6, .6), 0, rnd(.3, .9), 0, rnd(.7, 1.4), [.62, 1, .42], 2.4, .034, .01, 0, .3); }
/* ── 1/60초마다 ── */
export function step(only) {
  In.tick(); if (G.mode !== 'field' && G.mode !== 'village' && G.mode !== 'pose' && G.mode !== 'result' && !only) return; const solo = !NET.on; if (solo && G.menu && G.mode === 'field') { /* 장비를 입어 보는 동안에는 사냥꾼만 움직인다 */ if (G.live && h0()) { const h = G.me; gaze(h); animate(h, DT); h.lag.push(); } return; } G.cam.look(DT); let hold = false; if (G.stop > 0) { G.stop--; if (solo) return; hold = true; } G.t++; const h = G.me; if (!hold) { if (In.take('lock')) lockOn(); updMe(); } UI.pals?.(); G.bean?.update();
  if (G.mode !== 'village') { updSmall(); for (const m of G.mons) m.update(); updHaz(); if (G.mode === 'field' && !only) { questTick(); guide(); traceTick(); } } else light(); if (h.body) moveBody(h); for (const p of G.pals.values()) if (p.body && p.map === h.map) moveBody(p); flyStep(); fxStep(); h.lag?.push(); for (const p of G.pals.values()) p.lag?.push(); for (const m of G.mons) if (m.lag) { if (m.sev) hideTail(m); m.rig.apply(); m.lag.push(); }
  if (G.comboT > 0 && --G.comboT === 0) G.combo = 0; if (G.dummyHit > 0) G.dummyHit--; if (G.fin) G.fin++; if (G.mode === 'village' && G.t % 3600 === 0) save(); gaze(h);
}
/* 마을에서는 화살과 바닥 무늬만 움직인다 */
function light() { G.tele.length = 0; }
/* 고개: 겨눈 몬스터나 가까운 몬스터를 바라본다 */
const LK = V(), h0 = () => G.me?.body && G.me.lag; function gaze(h) { if (G.live) { h.lookAt = LK.copy(W.g.cam.position); return; } const m = G.cam.lock || G.fightM; if (m?.aimPt && m.st !== 'dead' && gdist(m, h) < 24) h.lookAt = m.aimPt(LK); else h.lookAt = h.gz || null; }
function lockOn() { const c = G.cam; if (c.lock) { c.lock = null; SND.play('ui'); return; } let b = null, s = 1e9; for (const m of G.mons) if (hittable(m)) { const d = gdist(m, G.me); if (d > 44) continue; const v = d + Math.abs(angDiff(c.yaw, dirTo(G.me, m))) * 14; if (v < s) { s = v; b = m; } } if (b) { c.lock = b; c.free = 0; SND.play('ui'); } else { c.yaw = G.me.ry; c.pitch = .16; } }
/* ── 그리기 ── */
/* 움직이는 몸이 지난 장면에서 얼마나 옮겨 왔는지 알려 준다: 장면을 겹칠 때 몸이 번지지 않게 */
const RP = new WeakMap(); function movers(g) { const L = g.mov; L.length = 0; const add = (o, p, up, r) => { let q = RP.get(o); if (!q) RP.set(o, q = [p.x, p.y, p.z]); const d = [p.x - q[0], p.y - q[1], p.z - q[2]], far = Math.hypot(...d) > 3; L.push([p.x, p.y + up, p.z, r, ...(far ? [0, 0, 0] : d)]); q[0] = p.x; q[1] = p.y; q[2] = p.z; }; for (const h of [G.me, ...G.pals.values()]) if (h?.body?.root.visible) add(h, h.body.root.position, 1, 1.7); for (const m of G.mons) if (m.b) add(m, m.b.root.position, (m.topY || 4) * .4, m.r * 2.6 + 2); critMovers(add); }
/* 몬스터가 사냥꾼을 통째로 가리고 있으면 그 자리만 몸이 반쯤 비친다: 뒤에 있어도 내가 어디 있는지 보이게. 카메라가 몸에 닿으면(등 돌리고 달아날 때) 앞쪽 몸이 스르르 걷힌다 */
let hid = 0, near = 0; function veil(dt) {
  const s = U.uSee.value, a = W.g.cam.position, dx = s.x - a.x, dy = s.y - a.y, dz = s.z - a.z, L = Math.hypot(dx, dy, dz) || 1; let on = false, nr = 0;
  if (s.w > 0) for (const m of G.mons) for (const q of m.hits || []) { const x = q.x - a.x, y = q.y - a.y, z = q.z - a.z, t = (x * dx + y * dy + z * dz) / L; nr = Math.max(nr, 1.35 - (Math.hypot(x, y, z) - q.r) / .8); if (G.me.act !== 'ride' && t > .4 && t < L - q.r * .3 && Math.hypot(x - dx * t / L, y - dy * t / L, z - dz * t / L) < q.r * .82) on = true; } /* 쓰러진 달팽이와 고래의 나뭇가지 밑에서 갈무리할 때 */ if (G.me.act === 'carve' && /snail|whale/.test(G.me.gn?.kind) && s.w > 0) on = true;
  hid = clamp(hid + (on ? 4 : -3) * dt, 0, 1.6); near += (clamp(nr) - near) * ease(12, dt); U.uSeeM.value.set(smooth(0, 1, hid - .6), smooth(.02, .98, near));
}
const PUSH = Array.from({ length: 6 }, () => [0, 0, 0, 0]);
export function render(dt, al = 1) {
  const g = W.g, h = G.me, ts = W.ts; G.al = al; W.t += dt * ts; U.uTime.value = W.t; if (G.land && W.world.id) {
    h?.lag?.mix(al); for (const p of G.pals.values()) { p.lag?.mix(al); if (p.body) p.body.root.visible = p.map === h.map; } for (const m of G.mons) { if (!m.lag) continue; m.lag.mix(al); m.b.blink(m.eye); m.tint(); }
    G.cam.update(dt, al); { const c = G.cam.p; U.uSee.value.set(c.x, c.y - .35, c.z, h && !G.cam.cine && !G.live ? 1.5 : 0); veil(dt); } let i = 0; const P = U.uPush.value, add = (x, z, r, s) => { if (i < P.length) P[i++].set(x, z, r, s); }; if (h) add(h.x, h.z, .75, .85); for (const m of G.mons) if (m.up < 1) for (const d of m.discs.slice(0, 3)) add(d.x, d.z, d.r * 1.5, 1); if (G.bean) add(G.bean.x, G.bean.z, .6, .8); for (const s of G.small) if (s.t === 'sheep' && Math.hypot(s.x - G.cam.p.x, s.z - G.cam.p.z) < 16) add(s.x, s.z, .8, .7); while (i < P.length) P[i++].set(0, 0, 0, 0);
    propFrame(dt * ts); spellFrame(dt * ts); UI.town(dt * ts); UI.critters(dt * ts, al); fxFrame(dt, ts); G.pt = G.t; W.world.update(g.cam);
    movers(g);
  } g.render(W.t); void PUSH;
}
/* ── 돌리기 ── 느린 장면은 규칙의 시계를 늦춰서 만든다 */
let last = 0, acc = 0, ms = 16, slowN = 0, good = 0, lagN = 0;
export function pump(now) { let dt = Math.min(.12, (now - last) / 1000); last = now; if (!(dt > 0)) return 0; if (G.slow > 0 && !NET.on) { G.slow -= dt * 60; W.ts += (.3 - W.ts) * ease(20, dt); } else W.ts += (1 - W.ts) * ease(9, dt); const paused = G.menu && G.mode === 'field' && !NET.on; if (paused) W.ts = 0; else if (W.ts < .05) W.ts = 1; acc += dt * (paused ? 1 : W.ts); let n = 0; while (acc >= DT && n < 7) { step(); acc -= DT; n++; } if (n === 7) acc = 0; return dt; }
/* 느린 컴퓨터에서는 그리는 크기를 저절로 줄인다 */
function tune(dt) { const g = W.g; ms += (dt * 1000 - ms) * .05; W.fps = 1000 / ms; if (G.mode !== 'field' && G.mode !== 'village' || document.hidden) return; if (++slowN < 50) return; slowN = 0; if (ms > 34 && g.scaleDyn < .63) { if (++lagN > 5) { lagN = 0; UI.slower(); } } else lagN = 0; if (ms > 23 && g.scaleDyn > .62) { g.scaleDyn = Math.max(.62, g.scaleDyn * .9); good = -8; } else if (ms < 17.6 && g.scaleDyn < 1 && ++good > 6) { g.scaleDyn = Math.min(1, g.scaleDyn + .05); good = 0; } }
export function frame(now) {
  requestAnimationFrame(frame); const dt = pump(now); if (!dt || document.hidden) return; SND.frame(dt); fit(); if (G.mode === 'boot' || G.mode === 'load' || G.mode === 'title') { UI.hud(dt); return; } tune(dt); render(dt, clamp(acc / DT)); UI.hud(dt); UI.tags(dt);
}
export function run() { last = performance.now(); try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),40)'], { type: 'text/javascript' }))); w.onmessage = () => { if (document.hidden && NET.on) { pump(performance.now()); NET.send?.(); } }; } catch { /* 보조 시계가 없어도 게임은 돌아간다 */ } requestAnimationFrame(frame); }
/* 의뢰를 그만두거나 끝낸 뒤 */
export const quit = () => { if (G.mode === 'field' && !G.over) G.finish(false, 'quit'); };
void cast; void FALL; void PI; void target; void KEGS; void uFx; void dropBin; void drop;
