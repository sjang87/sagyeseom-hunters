'use strict';
/* 게임의 심장: 화면 그리기, 시간 흐름, 사냥의 시작과 끝, 입력, 친구와 맞추기 */
const cv = document.getElementById('game'), cx = cv.getContext('2d', { alpha: false });
const STEP = 1000 / 60;

/* ── 화면 크기: 도트 하나가 늘 정수 배로 커지게 ── */
function resize() {
  const dpr = window.devicePixelRatio || 1, DW = Math.max(320, Math.round(innerWidth * dpr)), DH = Math.max(240, Math.round(innerHeight * dpr));
  const k = Math.max(1, Math.min(Math.round(DH / 255), Math.floor(DW / (DW > DH ? 380 : 270)))); G.view = { w: Math.ceil(DW / k), h: Math.ceil(DH / k), k, s: k / dpr };
  cv.width = G.view.w; cv.height = G.view.h; cv.style.width = G.view.w * k / dpr + 'px'; cv.style.height = G.view.h * k / dpr + 'px'; vign = null; amb.length = 0; UI.size(dpr); if (G.me) snapCam();
}

/* ── 도트 글자 ── */
const lab = new Map();
function label(t, col = '#fff', big = 0) {
  const k = t + col + big; let c = lab.get(k); if (c) return c;
  const px = big ? 15 : 12, font = `${px}px ${big ? 'Galmuri14' : 'Galmuri11'}, Galmuri11, sans-serif`; c = document.createElement('canvas'); let x = c.getContext('2d'); x.font = font; const w = Math.max(1, Math.ceil(x.measureText(t).width));
  c.width = w + 4; c.height = px + 5; x = c.getContext('2d'); x.font = font; x.textBaseline = 'alphabetic'; x.fillStyle = INK; const by = big ? 14 : 12;
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) if (i || j) x.fillText(t, 2 + i, by + j); x.fillText(t, 2, by + 2); x.fillStyle = col; x.fillText(t, 2, by); c.px = c.width >> 1; c.py = c.height; if (lab.size > 500) lab.clear(); lab.set(k, c); return c;
}

/* ── 맵 드나들기 ── */
const fieldCache = {};
function getField(id) { if (!fieldCache[id]) { const f = fieldCache[id] = id === 'village' ? buildVillage() : new Field(id, FIELD[id]); f.props.sort((a, b) => a.y - b.y); f.nodes.forEach(n => n.n0 = n.n); } return fieldCache[id]; }
function enter(id) {
  const F = G.field = getField(id), h = G.me || (G.me = new Hunter({ x: 0, y: 0 })); Object.assign(G, { mons: [], shots: [], tele: [], areas: [], waves: [], lobs: [], emits: [], tides: [], fx: [], nums: [], objs: [], shines: [], tails: [], slashes: [], small: [], hush: 0, stop: 0, slow: 0, shake: 0, combo: 0, over: 0, win: 0, fin: 0, conf: [], hurt: 0, talk: false, loot: {}, breaks: [], naps: 0, calmed: [], nHit: 0, nDodge: 0, dealt: 0, maxCombo: 0, dummyHit: 0, supply: 0, guideT: 0 });
  G.inT = G.t; Object.assign(h, { act: '', at: 0, z: 0, bad: {}, buff: {}, oil: null, guts: 0, inv: 60, down: 0, zeal: 0, ctr: 0, fin: null, say: null, tired: 0, map: F.id, x: F.camp.x + 12, y: F.camp.y + 32, dir: 'down', aim: Math.PI / 2, kx: 0, ky: 0 }); dressMe(); h.hp = h.red = G.stat.hp; h.sta = h.staMax = G.stat.sta; h.sharp = G.stat.sharpMax;
  G.bean = new Bean(h.x - 18, h.y + 4, h); for (const p of G.pals.values()) p.fresh = 1; amb.length = 0; snapCam();
}
function goVillage() {
  G.q = null; G.mode = 'village'; enter('village'); G.me.x = 430; G.me.y = 470; G.bean.x = 412; G.bean.y = 476; snapCam(); Snd.music('village'); UI.mode(); save(); if (!SAVE.told[SAVE.ch] && SAVE.ch > 0) setTimeout(() => { if (G.mode === 'village' && !G.menu) UI.story(SAVE.ch); }, 700);
}
function startHunt(qid) {
  const def = QMAP[qid]; if (!def) return; G.q = { id: qid, def, left: def.t * 60, faints: 0, idx: 0, n: 0, tr: 0, clear: 0, wait: 0 }; G.mode = 'field'; enter(def.f); const F = G.field, h = G.me;
  G.carry = {}; for (const k in ITEM) if (ITEM[k].use) G.carry[k] = Math.min(ITEM[k].max, have(k)); G.selId = ['potion', 'hpotion', 'herb'].find(k => G.carry[k] > 0) || ''; F.nodes.forEach(n => n.n = n.n0); F.traces.forEach(t => t.got = 0); G.small = F.smalls.filter(s => Math.hypot(s.x - F.camp.x, s.y - F.camp.y) > 260).map(s => newSmall(s.t, s.x, s.y)); G.objs = F.gims.map(g => ({ id: 'g' + g.id, k: 'gim', x: g.x, y: g.y, t: 99 }));
  h.x += rnd(-10, 14); snapCam(); if (Net.host && def.mon.length) spawnNext(); Snd.music('calm'); UI.mode(); UI.banner(def.n, F.def.n + ' · ' + QTYPE[def.type], 150);
}
function spawnNext() {
  const q = G.q, F = G.field, kind = q.def.mon[q.idx]; if (!kind) return; const last = G.mons[G.mons.length - 1], rooms = F.rooms.map((_, i) => i).filter(i => i && (F.rooms.length < 3 || (i !== F.def.nest && i !== F.roomAt(G.me.x, G.me.y)))), room = pick(rooms), r = F.rooms[room]; void last;
  const m = new Beast(kind, { x: r.x, y: r.y, room, hard: q.def.hard || 0, mul: q.def.mul, n: 1 + G.pals.size }); for (let i = 0; i < 60 && !F.free(m.x, m.y, 20); i++) { m.x = r.x + rnd(-r.r, r.r) * .5; m.y = r.y + rnd(-r.r, r.r) * .4; } if (kind === 'whale') { m.x = r.x + 60; m.y = r.y; m.scale = q.def.hard ? 1.14 : 1.05; } G.mons.push(m); if (q.idx > 0) cast('M', 'next', kind);
}
/* 함께하는 사람이 늘거나 줄면 몬스터의 기운도 그만큼 맞춘다 */
function fitMons() {
  let n = 1; for (const p of G.pals.values()) if (p.map === G.me.map) n++;
  for (const m of G.mons) if (!m.remote && m.st !== 'dead' && m.n !== n) { const k = (1 + .62 * (n - 1)) / (1 + .62 * ((m.n || 1) - 1)); m.n = n; for (const f of ['max', 'hp', 'flMax', 'legMax', 'fl', 'leg', 'ang', 'tail']) m[f] *= k; m.max = Math.round(m.max); for (const o of [m.pd, m.mad]) for (const f in o) o[f] *= k; }
}
/* 모두 토벌했으면 토벌 완료, 모두 포획했으면 포획 완료, 섞였거나 채집이면 의뢰 완료 */
const endWord = () => { const c = G.mons.filter(m => m.st === 'dead'), k = c.filter(m => m.cap).length; return !c.length || k && k < c.length ? '의뢰 완료!' : k ? '포획 완료!' : '토벌 완료!'; };
/* 몬스터를 토벌하거나 포획했을 때 */
function onMonDown(m, how) {
  const L = SAVE.log[m.kind] = SAVE.log[m.kind] || { n: 0, nap: 0, big: 0, small: 9, best: 0 }; L.n++; if (how === 'nap') { L.nap++; G.naps++; } L.big = Math.max(L.big, m.scale); L.small = Math.min(L.small, m.scale); G.calmed.push([m.kind, how === 'nap' ? 1 : 0, m.scale]);
  const q = G.q; if (!q) return; UI.clearToasts(); $('#tips').replaceChildren(); G.hush = 210; G.fightT = 0; if (G.mons.every(b => b.st === 'dead')) { G.tele.length = G.emits.length = G.waves.length = G.tides.length = 0; G.shots = G.shots.filter(s => s.own); G.lobs = G.lobs.filter(l => l.own); G.areas = G.areas.filter(a => a.k === 'rain'); }
  if (G.calmed.length >= q.def.mon.length) q.end = how === 'nap' ? 105 : 140; if (Net.host && ++q.idx < q.def.mon.length) q.wait = 60 * 14;
}
function addFaint(name) { const q = G.q; if (!q || G.over || q.end > 0) return; q.faints++; Net.ev(['ft', q.faints, name]); UI.toast(`${name}님이 쓰러졌어요. 앞으로 ${Math.max(0, 3 - q.faints)}번 더 쓰러지면 실패예요.`, 'bad'); if (q.faints >= 3) finishQuest(false, 'faint'); }
function finishQuest(win, why = '') { Net.ev(['qe', win ? 1 : 0, why]); questEnd(win, why); }
function questEnd(win, why) {
  const q = G.q; if (!q || G.over) return; G.over = 1; G.win = win; G.fin = 1; q.used = q.def.t - (q.left / 60 | 0); G.me.bad = {}; Snd.music(''); UI.clearToasts(); $('#tips').replaceChildren(); if (win) { Snd.play('win'); q.clear = q.def.type === 'gather' ? 240 : G.calmed.every(c => c[1]) && !G.tails.some(t => t.n > 0) ? 420 : 3600; UI.banner(q.word = endWord(), UI.leftover() || (q.word[0] === '포' ? '포획해서 보상을 더 받아요' : G.pals.size ? '모두 수고했어요' : '수고했어요'), 200, 'done'); confetti(); if (G.me.act === 'down') revive(); setTimeout(() => { if (G.mode === 'field' && G.over) Snd.music('village'); }, 3400); }
  else { Snd.play('faint'); q.clear = 260; UI.banner('의뢰 실패', why === 'time' ? '시간이 다 됐어요' : why === 'quit' ? '의뢰를 그만두었어요' : '세 번 쓰러졌어요', 200, 'lost'); }
}
/* 의뢰가 끝난 순간: 화면 전체가 부드럽게 어두워지고, 해냈으면 양쪽에서 꽃가루가 터진다 */
function confetti() { if (calmMotion.matches) return; const V = G.view, C = ['#ffb3cd', '#ffe45e', '#9ff07a', '#8ff0ff', '#ffffff', '#ff9a5c', '#d08cff']; for (let i = 0; i < 110; i++) { const s = i % 2 ? 1 : -1, v = rnd(.35, 1); G.conf.push({ x: s > 0 ? -4 : V.w + 4, y: V.h * rnd(.62, .8), vx: s * v * V.w * .019, vy: -rnd(.5, 1) * V.h * .03, p: rnd(TAU), v: rnd(.12, .3), w: rnd(2, 4) | 0, h: rnd(2, 5) | 0, c: pick(C), d: rnd(14) | 0 }); } }
function finTick() { if (!G.fin) return; G.fin++; for (const c of G.conf) { if (c.d > 0) { c.d--; continue; } c.p += c.v; c.vx *= .966; c.vy = Math.min(c.vy * .975 + .11, .9); c.x += c.vx + Math.sin(c.p * .5) * .35; c.y += c.vy; } if (G.conf.length && G.fin % 30 === 0) G.conf = G.conf.filter(c => c.y < G.view.h + 8); }
function drawFin(V) { const f = G.fin, a = !f || G.mode !== 'field' ? 0 : G.win ? Math.min(1, f / 16) * clamp((230 - f) / 45, 0, 1) : Math.min(1, f / 40); if (a <= 0) return; cx.fillStyle = `rgba(28,16,52,${(G.win ? .4 : .5) * a})`; cx.fillRect(0, 0, V.w, V.h); cx.globalAlpha = a; cx.drawImage(vign, 0, 0); cx.globalAlpha = 1; }
function drawConf() { for (const c of G.conf) if (c.d <= 0) { const w = Math.max(1, Math.round(Math.abs(Math.cos(c.p)) * c.w)); cx.fillStyle = c.c; cx.fillRect(Math.round(c.x - w / 2), Math.round(c.y), w, c.h); } }
function questTick() {
  const q = G.q; if (!q) return; if (G.over) { if (q.clear > 0 && --q.clear <= 0) showResult(); return; }
  if (G.hush > 0) { G.hush--; Snd.music(''); } if (q.end > 0) { if (--q.end <= 0 && Net.host) finishQuest(true); return; } if (q.left > 0) q.left--; if (Net.host) { if (q.left <= 0) finishQuest(false, 'time'); if (q.wait > 0 && --q.wait === 0) spawnNext(); if (G.t % 40 === 0) fitMons(); }
  const f = G.mons.some(m => ['notice', 'fight', 'flinch', 'down', 'stun', 'trap', 'zap', 'dizzy', 'blind'].includes(m.st) && gdist(m, G.me) < 420); if (G.hush > 0) return; if (f) G.fightT = 300; else if (G.fightT > 0) G.fightT--; Snd.music(G.fightT > 0 ? (q.def.mon.includes('whale') ? 'whale' : 'hunt') : 'calm');
}

/* ── 보상 ── */
const GIFT = { q0: { iron: 4, bone: 1, potion: 3, rice: 2, raw1: 1 }, q1: { sn_shell: 2, sn_slime: 2, raw1: 2, dust: 3, gear: 2 }, q3: { tt_rind: 2, tt_juice: 1, sky: 3, raw1: 2, dust: 4 }, q5: { hg_spine: 2, hg_nut: 1, raw1: 2, raw2: 1, dust: 5 }, q7: { ow_down: 2, ow_claw: 1, star: 2, raw2: 2, dust: 6 }, q8: { wh_skin: 2, wh_song: 1, star: 5, raw2: 3, dust: 10 } };
function showResult() {
  const q = G.q; if (!q || G.mode !== 'field') return; G.mode = 'result'; const d = q.def, win = !!G.win, list = [], first = win && !SAVE.done[q.id], luck = G.stat.S('luck'), add = (id, why, n = 1) => { const o = list.find(x => x.id === id && x.why === why); if (o) o.n += n; else list.push({ id, n, why }); gain(id, n); }; let coin = 0;
  if (win) {
    coin = Math.round(d.coin * (first ? 1.5 : 1)); SAVE.coin += coin; for (const [k, nap, sc] of G.calmed) { let n = 3 + (nap ? 2 : 0) + (d.hard ? 2 : 0); for (let i = 0; i < 2; i++) if (Math.random() < luck * .2) n++; for (let i = 0; i < n; i++) add(roll1(MON[k].reward), nap ? '포획 보상' : '토벌 보상'); if (Math.random() < (d.hard ? .22 : .05)) add(MON[k].carve[MON[k].carve.length - 1][0], '깜짝 보상'); void sc; }
    for (const [k, dr] of G.breaks) if (Math.random() < .85) add(dr, '부위 부수기'); if (d.star > 1) add('raw1', '원석', 1 + (d.star > 3 ? 1 : 0)); if (Math.random() < [0, 0, .1, .2, .4, .7, 1, 1][d.star]) add('raw2', '원석', d.hard ? 2 : 1); if (d.star > 1) add('dust', '원석', d.star); if (first && GIFT[q.id]) for (const id in GIFT[q.id]) add(id, '첫 완료 선물', GIFT[q.id][id]);
    SAVE.done[q.id] = (SAVE.done[q.id] || 0) + 1; for (const [k] of G.calmed) if (d.mon.length === 1 && !d.hard && (!SAVE.log[k].best || q.used < SAVE.log[k].best)) SAVE.log[k].best = q.used; if (d.key && d.ch === SAVE.ch) SAVE.ch++;
  }
  SAVE.meal = null; save(); UI.result({ win, list, coin, first, q, mon: G.calmed[G.calmed.length - 1], loot: { ...G.loot }, dealt: G.dealt, hit: G.nHit, dodge: G.nDodge, combo: G.maxCombo });
}

/* ── 저장 ── */
const SKEY = 'sagyeseom-save-1'; let cloud = null, saveT = 0;
function save() { if (!SAVE) return; SAVE.at = Date.now(); try { localStorage.setItem(SKEY, JSON.stringify(SAVE)); } catch { /* 저장 공간을 쓸 수 없는 화면 */ } if (cloud) { clearTimeout(saveT); saveT = setTimeout(() => cloud.put(SAVE), 800); } }
function fixSave(s) {
  if (!s || typeof s !== 'object' || s.v !== 1) return null; const d = newSave(), o = { ...d, ...s, look: { ...d.look, ...s.look }, equip: { ...d.equip, ...s.equip }, opt: { ...d.opt, ...s.opt } }; o.name = cleanName(o.name); if (!HAIR[o.look.hair]) o.look.hair = '밤색'; if (!SKIN[o.look.skin]) o.look.skin = 1; if (!SCARF[o.look.scarf]) o.look.scarf = '빨강'; o.look.style = clamp(o.look.style | 0, 1, 3);
  for (const k of ['inv', 'gems', 'charms', 'slots', 'lv', 'log', 'done', 'told', 'fresh', 'seen']) if (!o[k] || typeof o[k] !== 'object') o[k] = {}; for (const k in o.inv) if (!ITEM[k] || !(o.inv[k] > 0)) delete o.inv[k]; o.weps = (Array.isArray(o.weps) ? o.weps : []).filter(w => WEAPON[w]); if (!o.weps.length) o.weps = d.weps; o.arms = (Array.isArray(o.arms) ? o.arms : []).filter(a => ARMOR[a]); if (!o.arms.length) o.arms = d.arms; if (!o.weps.includes(o.equip.w)) o.equip.w = o.weps[0]; for (const p in PART) if (!ARMOR[o.equip[p]]) o.equip[p] = 'start_' + p; if (o.equip.charm && !CHARM[o.equip.charm]) o.equip.charm = null; o.coin = Math.max(0, +o.coin || 0); o.ch = clamp(o.ch | 0, 0, 6); return o;
}
function loadLocal() { try { return fixSave(JSON.parse(localStorage.getItem(SKEY))); } catch { return null; } }
const cleanName = n => [...String(n || '').replace(/[\u0000-\u001f<>&"'`\\\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim()].slice(0, 8).join('') || '사냥꾼';

/* ── 카메라 ── */
/* 휴대폰을 세로로 들면 버튼이 아래쪽을 가리므로 그만큼 위쪽에서 보여 준다 */
const padLift = () => isTouch() && innerHeight > innerWidth && (G.mode === 'field' || G.mode === 'village') ? Math.round(228 / G.view.s) : 0;
function camGoal() {
  const h = G.me, V = G.view, F = G.field; let x = h.x, y = h.y - 14; if (G.mode === 'field') { const m = G.mons.find(m => m.st === 'dead' && (m.dk ?? 999) < 110 && gdist(m, h) < 280) || nearMon(h.x, h.y, 280); if (m && m.st !== 'calm') { x += clamp((m.x - h.x) * .32, -64, 64); y += clamp((m.y - 34 - h.y) * .28, -38, 38); } }
  if (In.mouse > 0 && !In.touch && !G.menu) { x += (In.sx - V.w / 2) * .1; y += (In.sy - V.h / 2) * .1; } const P = padLift(), H = V.h - P; x -= V.w / 2; y -= H / 2; return [F.W <= V.w ? (F.W - V.w) / 2 : clamp(x, 0, F.W - V.w), F.H <= H ? (F.H - H) / 2 : clamp(y, 0, F.H - H)];
}
function snapCam() { [G.cam.x, G.cam.y] = camGoal(); }

/* ── 1/60초마다 ── */
function step() {
  In.tick(); finTick(); if (G.white > 0) G.white = Math.max(0, G.white - .05); G.shake *= .86; if (G.shake < .3) G.shake = 0; if (G.hurt > 0) G.hurt--; if (G.mode === 'title') { G.t++; return; } if (G.mode === 'boot') return;
  const solo = !Net.on; if (solo && G.menu && G.mode === 'field') return; let hold = false; if (G.stop > 0) { G.stop--; if (solo) return; hold = true; } if (G.slow > 0) { G.slow--; if (G.slow % 3 && solo) return; }
  G.t++; const h = G.me; In.mx = G.cam.x + In.sx; In.my = G.cam.y + In.sy; if (!hold) updMe(); if (G.mode === 'village' || G.mode === 'field' || G.mode === 'result') {
    updPals(); G.bean.update(); if (G.mode === 'field') { updSmall(); for (const m of G.mons) m.update(); updHaz(); questTick(); guide(); } else { updLight(); } updFx();
    if (G.comboT > 0 && --G.comboT === 0) G.combo = 0; G.maxCombo = Math.max(G.maxCombo || 0, G.combo); if (G.dummyHit > 0) G.dummyHit--;
    const [x, y] = camGoal(); G.cam.x += (x - G.cam.x) * .1; G.cam.y += (y - G.cam.y) * .1; if (G.mode === 'village' && G.t % 3600 === 0) save();
  } void h;
}
function updLight() { for (const s of G.shots) { s.t++; s.x += s.vx; s.y += s.vy; if (s.own === 1 && G.mode === 'village' && shotHit(s)) s.t = 1e9; if (G.field.at(s.x, s.y) < -12) s.t = 1e9; } G.shots = G.shots.filter(s => s.t < s.life); for (const a of G.areas) a.t++; G.areas = G.areas.filter(a => a.t < a.life); G.tele.length = 0; }
function updFx() {
  for (const f of G.fx) { f.t++; f.x += f.vx; f.y += f.vy; f.z += f.vz; if (f.g) { f.vz -= f.g; if (f.z < 0) { f.z = 0; f.vz *= -.4; f.vx *= .6; f.vy *= .6; } } if (f.spin) f.r = (f.r || 0) + f.spin; } G.fx = G.fx.filter(f => f.t < f.life);
  for (const n of G.nums) { n.t++; n.y += n.vy; n.vy *= n.n === undefined ? .95 : .92; n.x += n.vx || 0; } G.nums = G.nums.filter(n => n.t < n.life); for (const s of G.slashes) s.t++; G.slashes = G.slashes.filter(s => s.t < s.life);
}
/* 민들레 홀씨: 흔적으로, 그다음에는 몬스터에게 데려다준다 */
function guide() {
  const q = G.q, h = G.me, F = G.field; if (!q || G.over || !q.def.mon.length || G.t % 5 || h.act === 'down') return; let to = null; const live = G.mons.filter(m => m.st !== 'dead'); if (live.some(m => gdist(m, h) < 190)) { if (q.tr < 3 && live.some(m => gdist(m, h) < 150)) q.tr = 3; return; }
  if (q.tr >= 3 || F.id === 'sky') { let b = null, d = 1e9; for (const m of live) { const g = gdist(m, h); if (g < d) { d = g; b = m; } } to = b; } else { let d = 1e9; for (const t of F.traces) if (!t.got) { const g = gdist(t, h); if (g < d) { d = g; to = t; } } } if (!to) return;
  const a = F.roomAt(h.x, h.y), b = F.roomAt(to.x, to.y); let w = to; if (a !== b) { const way = F.route(a, b); w = way.find((p, i) => gdist(p, h) > 60 && !(way[i + 1] && gdist(way[i + 1], h) < gdist(p, way[i + 1]))) || way[way.length - 1]; } const g = Math.atan2(w.y - h.y, w.x - h.x); G.guideA = g;
  fx({ k: 'seed', x: h.x + Math.cos(g) * rnd(10, 26) + rnd(-7, 7), y: h.y + Math.sin(g) * rnd(8, 20) + rnd(-5, 5), z: rnd(10, 22), vx: Math.cos(g) * 1.5, vy: Math.sin(g) * 1.5, vz: rnd(-.06, .1), life: 46, c: q.tr >= 3 ? '#ffffff' : '#d9ffb0' });
}

/* ── 친구들 ── */
const DIRS = ['down', 'up', 'side'], HK = Object.keys(HAIR), CK = Object.keys(SCARF), SK = Object.keys(SET), LK = Object.keys(LINE), TK = Object.keys(WTYPE), ACTS = ['', 'atk', 'roll', 'charge', 'guard', 'draw', 'shoot', 'rain', 'drink', 'whet', 'gather', 'carve', 'revive', 'hurt', 'cover', 'lie', 'ride', 'down', 'emote'], MVS = ['a1', 'a2', 'a3', 'dash', 'counter', 'c1', 'c2', 'c3'];
function packMe() {
  const h = G.me; if (!h || !SAVE || G.mode === 'title' || G.mode === 'boot') return { n: SAVE ? SAVE.name : '', m: '' }; const e = SAVE.equip, st = p => SK.indexOf(ARMOR[e[p]].set), b = G.bean;
  return { n: SAVE.name, m: h.map, p: [Math.round(h.x), Math.round(h.y), Math.round(h.z), DIRS.indexOf(h.dir), h.face, +h.aim.toFixed(2), +h.mv.toFixed(1), ACTS.indexOf(h.act), h.at % 9999, h.ad, h.lv, Math.ceil(h.hp), G.stat.hp, MVS.indexOf(h.mn)], w: [TK.indexOf(h.wt), LK.indexOf(h.wl)], l: [+SAVE.look.skin, HK.indexOf(SAVE.look.hair), +SAVE.look.style, CK.indexOf(SAVE.look.scarf), st('head'), st('body'), st('arm'), st('leg')], b: [Math.round(b.x), Math.round(b.y), b.face, b.st === 'ko' ? 1 : 0, Math.round(b.z)] };
}
function readPal(r, s) {
  if (!s || typeof s !== 'object') return; let p = G.pals.get(r.id); if (!p) { p = new Hunter({ id: r.id, map: '' }); p.fresh = 1; G.pals.set(r.id, p); } p.name = cleanName(s.n); const map = String(s.m || '').slice(0, 12); if (map !== p.map) p.fresh = 1; p.map = map; if (!Array.isArray(s.p) || !Array.isArray(s.w) || !Array.isArray(s.l)) return;
  const q = s.p.map(v => num(v)), at = (A, i) => A[clamp(i | 0, 0, A.length - 1)]; p.tx = q[0]; p.ty = q[1]; p.tz = q[2]; if (p.fresh) { p.x = p.tx; p.y = p.ty; p.fresh = 0; } p.dir = at(DIRS, q[3]); p.face = q[4] < 0 ? -1 : 1; p.aim = q[5]; p.mv = q[6]; const act = at(ACTS, q[7]); if (act !== p.act || q[8] < p.at - 12) { p.act = act; p.at = q[8]; p.cut = 0; } else if (q[8] > p.at + 4) p.at = q[8];
  p.ad = q[9]; p.lv = clamp(q[10] | 0, 0, 3); p.hp = q[11]; p.hpMax = Math.max(1, q[12]); p.mn = at(MVS, q[13]); p.down = act === 'down'; const w = s.w.map(v => num(v, 0, 30)); p.wt = at(TK, w[0]); p.wl = at(LK, w[1]); const l = s.l.map(v => num(v, 0, 30)), key = 'p' + l.join();
  if (p.lk !== key) { p.lk = key; const e = {}; ['head', 'body', 'arm', 'leg'].forEach((k, i) => e[k] = at(SK, l[4 + i]) + '_' + k); p.look = playerLook({ look: { skin: clamp(l[0], 1, 3), hair: at(HK, l[1]), style: clamp(l[2], 1, 3), scarf: at(CK, l[3]) }, equip: e }); } if (Array.isArray(s.b)) p.bt = s.b.map(v => num(v));
}
function updPals() {
  /* 가만히 서 있는데 친구와 자리가 겹치면 옆으로 조금 비켜선다 */
  const me = G.me; if (me && me.act === '' && me.mv < .1) for (const p of G.pals.values()) if (p.look && p.map === me.map && !p.down && Math.hypot(me.x - p.x, (me.y - p.y) * 1.5) < 19) G.field.move(me, (Math.abs(me.x - p.x) > 2 ? Math.sign(me.x - p.x) : Net.id < p.id ? -1 : 1) * .6, 0, 5);
  for (const p of G.pals.values()) {
    if (!p.look || p.map !== G.me.map) continue; p.t++; p.at++; if (p.say && --p.say.t <= 0) p.say = null; const d = Math.hypot(p.tx - p.x, p.ty - p.y); if (d > 150) { p.x = p.tx; p.y = p.ty; } else { p.x += (p.tx - p.x) * .3; p.y += (p.ty - p.y) * .3; } p.z += (p.tz - p.z) * .4; if (p.act === 'ride') { const m = G.mons.find(m => m.st === 'down' && gdist(m, p) < 70); if (m) { const q = seat(m); p.x = m.x + q[0]; p.y = m.y + 1; p.z = q[1]; } } p.step += p.mv * .085; p.ap = p.ad ? Math.min(1, p.at / p.ad) : 0;
    if (p.act === 'atk') { const M = MOVES[p.wt] && MOVES[p.wt][p.mn]; if (M) { p.sd = M.sd; p.arc = M.arc; p.ap = p.at < M.w ? .28 * p.at / M.w : p.at < M.w + M.a ? .28 + .34 * (p.at - M.w) / M.a : Math.min(1, .62 + .38 * (p.at - M.w - M.a) / M.r); if (p.at >= M.w && !p.cut) { p.cut = 1; G.slashes.push({ x: p.x, y: p.y - 11, a: p.aim, arc: Math.min(M.arc + .5, 5), r: M.reach + 3, d: M.sd, w: M.big ? 10 : 6, t: 0, life: 10, c: LINE[p.wl].r[2] }); } } }
    if (p.bt) { p.bean = p.bean || { x: p.bt[0], y: p.bt[1], t: 0 }; const b = p.bean; b.t++; b.mv = Math.hypot(p.bt[0] - b.x, p.bt[1] - b.y); if (b.mv > 140) { b.x = p.bt[0]; b.y = p.bt[1]; } b.x += (p.bt[0] - b.x) * .25; b.y += (p.bt[1] - b.y) * .25; b.face = p.bt[2] < 0 ? -1 : 1; b.ko = p.bt[3]; b.z = p.bt[4]; }
  }
}
function packWorld() {
  const q = G.q, w = { mp: G.mode === 'title' ? '' : G.me ? G.me.map : '' }; if (!q || G.mode !== 'field') return w; w.q = [q.id, q.faints, q.left, q.idx, G.over ? 1 : 0, q.n, q.tr]; if (G.tails.length) w.l = G.tails.map(t => [t.uid, t.kind, t.x, t.y, t.f, t.s, Math.min(999, t.t)]);
  w.m = G.mons.map(m => [m.uid, m.kind, Math.round(m.x), Math.round(m.y), Math.round(m.z), m.face, MST.indexOf(m.st), EYES.indexOf(m.eye), POSE.map(k => r2(k === 'md' || k === 'sp' ? m.p[k] % 628 : m.pt[k])), r2(m.spv), Math.max(0, Math.ceil(m.hp)), m.max, m.rage > 0 ? 1 : 0, m.tired > 0 ? 1 : 0, m.pois > 0 ? 1 : 0, Object.keys(MON[m.kind].parts).map(k => m.brk[k] ? 1 : 0).join(''), m.sev ? 1 : 0, r2(m.fade), m.hard, r2(m.scale), m.touch || 0, m.beam ? m.beam.map(r2) : 0, m.phase, m.limp ? 1 : 0, m.n || 1, m.cap ? 1 : 0]); return w;
}
function readWorld(w) {
  if (!w || typeof w !== 'object') return; Net.map = String(w.mp || '').slice(0, 12); const q = Array.isArray(w.q) ? w.q : null; Net.quest = q && QMAP[q[0]] ? String(q[0]) : ''; Net.live = q ? !q[4] : false; if (G.mode !== 'field' || !G.q || !q || q[0] !== G.q.id || G.over) return;
  G.q.faints = num(q[1], 0, 9); if (Math.abs(G.q.left - num(q[2], 0, 1e6)) > 90) G.q.left = num(q[2], 0, 1e6); G.q.idx = num(q[3], 0, 9); G.q.n = Math.max(G.q.n, num(q[5], 0, 99)); G.q.tr = Math.max(G.q.tr, num(q[6], 0, 9)); /* 나중에 온 사람에게도 잘린 꼬리가 보이게 */ if (Array.isArray(w.l)) for (const a of w.l.slice(0, 6)) if (Array.isArray(a) && isMon(a[1]) && num(a[6]) > 90 && !G.tails.some(t => t.uid === num(a[0], 0, 1e9))) addTail({ uid: num(a[0], 0, 1e9), kind: a[1], x: num(a[2]), y: num(a[3]), f: a[4] < 0 ? -1 : 1, s: num(a[5], .5, 2), t: 900 });
  if (!Array.isArray(w.m)) return; const seen = new Set();
  for (const a of w.m.slice(0, 6)) {
    if (!Array.isArray(a) || !isMon(a[1])) continue; let m = uidMon(a[0]); if (m && !m.remote) continue; const late = !m; if (!m) { m = new Beast(a[1], { x: num(a[2]), y: num(a[3]), remote: 1 }); m.uid = num(a[0], 0, 1e9); m.z = num(a[4]); G.mons.push(m); } seen.add(m.uid); m.tx = num(a[2]); m.ty = num(a[3]); m.tz = num(a[4], 0, 300); m.face = a[5] < 0 ? -1 : 1; const st = MST[num(a[6], 0, 12) | 0]; if (m.st !== st) { m.st = st; if (st === 'down') m.rode = 0; if (st === 'dead') m.dk = late ? 999 : 0; } m.eye = EYES[num(a[7], 0, 2) | 0];
    if (Array.isArray(a[8])) POSE.forEach((k, i) => { const v = num(a[8][i], -700, 700); if (k === 'md') m.p.md = m.pt.md = v; else if (k === 'sp') { if (Math.abs(m.p.sp - v) > 1.5) m.p.sp = v; } else m.pt[k] = v; }); m.spv = num(a[9], -2, 2); m.hp = num(a[10], 0, 1e6); m.max = num(a[11], 1, 1e6); m.rage = a[12] ? 1 : 0; m.tired = a[13] ? 1 : 0; m.pois = a[14] ? 1 : 0; const ks = Object.keys(MON[m.kind].parts), b = String(a[15]); ks.forEach((k, i) => { if (b[i] === '1') m.brk[k] = 1; }); m.sev = !!a[16]; m.fade = num(a[17], 0, 1); m.hard = a[18] ? 1 : 0; m.scale = num(a[19], .5, 2); m.touch = Array.isArray(a[20]) ? [num(a[20][0], 0, 90), num(a[20][1], 0, 300), a[20][2] ? 1 : 0] : null; m.beam = Array.isArray(a[21]) ? [num(a[21][0]), num(a[21][1], 0, 400)] : null; m.phase = num(a[22], 0, 3); m.limp = a[23] ? 1 : 0; m.n = num(a[24], 1, 4); if (m.st === 'dead') { m.touch = m.beam = null; if (a.length > 25) m.cap = a[25] ? 1 : 0; m.nc = m.cap ? 0 : 1; if (m.cap) m.cv = 0; }
  } G.mons = G.mons.filter(m => !m.remote || seen.has(m.uid));
}
const HOSTEV = new Set(['T', 'S', 'P', 'Y', 'L', 'A', 'W', 'V', 'R', 'F', 'B', 'C', 'D', 'M', 'Z']);
function netEvent(r, e) {
  const p = G.pals.get(r.id), N = i => num(e[i]), near1 = p && G.me && p.map === G.me.map, t = e[0]; if (HOSTEV.has(t)) { if (r.host && !Net.host && near1) doEv(e.slice(0, 13)); return; }
  if (t === 'go') { if (r.host && QMAP[e[1]]) UI.joinHunt(e[1], p ? p.name : '친구'); return; } if (t === 'ask') { if (Net.host && QMAP[e[1]] && G.mode === 'village') UI.asked(e[1], p ? p.name : '친구'); return; } if (t === 'hi') { UI.toast(`${p ? p.name : '친구'}님이 들어왔어요!`, 'good'); return; } if (t === 'em' && p) { p.say = { e: EMOTE[num(e[1], 0, 5) | 0][0], t: 150 }; if (near1) Snd.play('hi'); return; }
  if (!near1 || G.mode === 'title') return;
  switch (t) {
    case 'h': { const m = uidMon(e[1]); if (!m || m.st === 'dead') break; m.flash = 2; numPop(N(10), N(11) - 8, num(e[3], 0, 9000) | 0, '#bfe6ff', 0); burst(N(10), N(11) + 8, 4, ['#fff', '#bfe6ff'], 1.6); if (Net.host) hurtMon(m, String(e[2]), e[3], e[4], num(e[5], 0, 2), e[6], e[7], e[8], e[9] ? 1 : 0, N(10), N(11), r.id); break; }
    case 'ar': { const a0 = N(3), n = num(e[4], 1, 4), lv = num(e[5], 1, 3); for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * .055; G.shots.push({ k: 'arrow', own: 2, x: N(1), y: N(2), z: 11, vx: Math.cos(a) * (7 + lv), vy: Math.sin(a) * (7 + lv), a, t: 0, life: 32, d: 0 }); } Snd.play('shoot'); break; }
    case 'ra': G.areas.push({ k: 'rain', x: N(1), y: N(2), r: 30, t: 0, life: 112 }); break;
    case 'pl': if (ITEM[e[2]] && ITEM[e[2]].use === 'place') placeObj({ id: String(e[1]).slice(0, 24), k: e[2], x: N(3), y: N(4) }, 0); break; case 'th': if (ITEM[e[1]] && ITEM[e[1]].use === 'throw') G.lobs.push({ k: e[1], x0: N(2), y0: N(3), x1: N(4), y1: N(5), t: 0, d: 22, h: 26, r: 0 }); break;
    case 'dt': { const o = G.objs.find(o => o.id === e[1]); if (o) detonate(o, 0); break; } case 'ox': { const o = G.objs.find(o => o.id === e[1]); if (o) o.dead = 1; break; }
    case 'tc': { const o = G.field.traces.find(o => o.id === e[1]); if (o && !o.got) { o.got = 1; addTrace(o); } break; } case 'rd': { const m = uidMon(e[1]); if (m) { m.rode = 1; if (Net.host) m.sT = Math.max(m.sT, 190); } break; }
    case 'rv': if (e[1] === Net.id) revive(); break; case 'hf': if (e[1] === Net.id && G.me.act === '') { G.me.look2(Math.atan2(p.y - G.me.y, p.x - G.me.x)); G.me.start('emote', 40); word((G.me.x + p.x) / 2, p.y - 40, '짝!', '#ffe45e', 1); Snd.play('hi'); } break;
    case 'fa': if (Net.host) addFaint(p.name); break; case 'ft': if (r.host && G.q && !G.over) { G.q.faints = num(e[1], 0, 9); UI.toast(`${cleanName(e[2])}님이 쓰러졌어요. 앞으로 ${Math.max(0, 3 - G.q.faints)}번 더 쓰러지면 실패예요.`, 'bad'); } break; case 'qe': if (r.host) questEnd(!!e[1], String(e[2] || '').slice(0, 8)); break; case 'gt': if (Net.host && G.q && G.q.def.type === 'gather' && !G.over) { G.q.n += num(e[1], 0, 5); if (G.q.n >= G.q.def.need[1]) finishQuest(true); } break;
  }
}
function onNetChange(r, left) { if (left) { const p = left.name || ''; UI.toast((p || '친구') + '님이 나갔어요.'); } if (r) Net.ev(['hi']); UI.net(); }
function onHostLost() { UI.toast('방장과 연결이 끊겼어요. 지금부터는 혼자 이어서 할 수 있어요.', 'bad'); if (G.mode === 'field') for (const m of G.mons) if (m.remote) { const f = new Beast(m.kind, { hard: G.q.def.hard || 0, mul: G.q.def.mul }); m.hard = f.hard; m.pow = f.pow; m.stnMax = f.stnMax; m.flMax = m.max * .085; m.legMax = m.max * .055; m.remote = 0; m.act = null; m.touch = m.beam = null; m.room = G.field.roomAt(m.x, m.y); m.z = 0; if (m.st !== 'dead') { m.st = 'fight'; m.sT = 0; m.ball(0); m.pose(); } } const q = G.q; if (G.mode === 'field' && q && !G.over && q.def.mon.length && !G.mons.some(m => m.st !== 'dead')) { q.idx = Math.max(q.idx, G.calmed.length); if (q.idx >= q.def.mon.length) { if (!(q.end > 0)) finishQuest(true); } else if (!q.wait) q.wait = 300; } UI.net(); }

/* ── 그리기 ── */
let vign = null, skyBg = null; const amb = [], glows = {};
function glow(r, col) { const k = r + col; if (!glows[k]) { const c = document.createElement('canvas'); c.width = c.height = r * 2; const x = c.getContext('2d'); for (let i = 9; i > 0; i--) { x.globalAlpha = .022 + (9 - i) * .006; disc(x, r, r, r * i / 9, r * i / 9, col); } glows[k] = c; } return glows[k]; }
function light(x, y, r, col) { cx.globalCompositeOperation = 'lighter'; cx.drawImage(glow(r, col), Math.round(x - r), Math.round(y - r)); cx.globalCompositeOperation = 'source-over'; }
function skyPaint(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'), cs = ['#2a2560', '#3b3180', '#5744a0', '#7a5cb8', '#a478c8', '#d096cc', '#f3b6c8', '#ffd2bf']; for (let j = 0; j < h; j++) for (let i = 0; i < w; i += 2) { const v = j / h * (cs.length - 1) + (((i >> 1) + j) % 2 ? .28 : -.1) + ((i >> 2) % 2 ? .12 : 0); x.fillStyle = cs[clamp(Math.round(v), 0, cs.length - 1)]; x.fillRect(i, j, 2, 1); } const r = seeded(4); for (let k = 0; k < w * h / 900; k++) { x.fillStyle = r() < .3 ? '#ffe9a0' : '#ffffff'; x.globalAlpha = .4 + r() * .6; const a = r() * w | 0, b = r() * h * .7 | 0; x.fillRect(a, b, 1, 1); if (r() < .12) { x.fillRect(a - 1, b, 3, 1); x.fillRect(a, b - 1, 1, 3); } } return c; }
function drawAmb(ox, oy) {
  const V = G.view, F = G.field, t = F.th.amb, N = calmMotion.matches ? 8 : t === 'snow' ? 90 : t === 'spark' ? 46 : 30;
  while (amb.length < N) amb.push({ x: rnd(V.w), y: rnd(V.h), v: rnd(.4, 1), p: rnd(TAU), s: Math.random() < .4 ? 2 : 1, i: rnd(3) | 0 });
  for (const a of amb) {
    a.p += .03; if (t === 'spark') { if (a.p > 5) { a.p = 0; a.wx = ox + rnd(V.w); a.wy = oy + rnd(V.h); a.ok = F.at(a.wx, a.wy) < -9; } if (a.ok && a.p < 1.6) { const s = Math.sin(a.p / 1.6 * Math.PI) * 3 | 0; cx.fillStyle = '#ffffff'; cx.fillRect(Math.round(a.wx - ox) - s, Math.round(a.wy - oy), s * 2 + 1, 1); if (s > 1) cx.fillRect(Math.round(a.wx - ox), Math.round(a.wy - oy) - 1, 1, 3); } continue; }
    const dx = G.cam.x - (a.cx ?? G.cam.x), dy = G.cam.y - (a.cy ?? G.cam.y); a.cx = G.cam.x; a.cy = G.cam.y; if (t === 'petal') { a.x += -.35 * a.v + Math.sin(a.p) * .35 - dx; a.y += .42 * a.v - dy; } if (t === 'leaf') { a.x += -.5 * a.v + Math.sin(a.p) * .7 - dx; a.y += .55 * a.v - dy; } if (t === 'snow') { a.x += -.25 * a.v + Math.sin(a.p * .7) * .25 - dx; a.y += .75 * a.v - dy; } if (t === 'star') { a.x += Math.sin(a.p * .5) * .2 - dx; a.y -= .22 * a.v + dy; }
    a.x = (a.x % (V.w + 20) + V.w + 20) % (V.w + 20); a.y = (a.y % (V.h + 20) + V.h + 20) % (V.h + 20); const X = a.x - 10, Y = a.y - 10; if (t === 'petal') put(cx, S.petal[a.i], X, Y, a.p); else if (t === 'leaf') put(cx, S.leafs[a.i % 2], X, Y, a.p); else { cx.fillStyle = t === 'snow' ? '#ffffff' : ['#ffd0de', '#fff0c2', '#a9f0ea'][a.i]; cx.globalAlpha = t === 'star' ? .5 + Math.sin(a.p * 2) * .4 : .92; cx.fillRect(X | 0, Y | 0, a.s, a.s); cx.globalAlpha = 1; }
  }
}
function drawFx(f, ox, oy) {
  const X = Math.round(f.x - ox), Y = Math.round(f.y - oy - f.z), k = f.t / f.life; switch (f.k) {
    case 'puff': { const r = f.s * (1 - k * .75); disc(cx, X, Y, r, r, f.c); break; } case 'ring': { const r = f.s * (1 - (1 - k) ** 2); rim(cx, X, Y, r, r / FLAT, f.c, k < .45 ? 3 : k < .75 ? 2 : 1); break; }
    case 'hit': { cx.fillStyle = f.c; const r1 = f.s * (.35 + .65 * Math.min(1, k * 2)), r0 = f.s * k; for (let i = 0; i < 8; i++) { const a = f.r + i / 8 * TAU, L = i % 2 ? .55 : 1; for (let q = r0; q < r1 * L; q++) { const w = q < r1 * .4 ? 2 : 1; cx.fillRect(Math.round(X + Math.cos(a) * q), Math.round(Y + Math.sin(a) * q), w, w); } } if (k < .3) disc(cx, X, Y, f.s * .3, f.s * .3, '#fff'); break; }
    case 'plus': cx.fillStyle = f.c; cx.fillRect(X - 2, Y, 5, 1); cx.fillRect(X, Y - 2, 1, 5); break; case 'spr': if (k > .75) cx.globalAlpha = (1 - k) * 4; put(cx, f.spr, X, Y, f.r || 0); cx.globalAlpha = 1; break;
    case 'boom': { const cs = ['#ffffff', '#ffe9a0', '#ffb04a', '#ee6a3c', '#8a6a78', '#6d5a72'], c = cs[Math.min(5, k * 6 | 0)]; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + f.x, r = f.s * (.25 + k * .75); disc(cx, X + Math.cos(a) * r * .8, Y + Math.sin(a) * r * .55 - k * 12, f.s * .42 * (1 - k * .8), f.s * .42 * (1 - k * .8), c); } if (k < .5) disc(cx, X, Y, f.s * (.7 - k), f.s * (.7 - k), cs[Math.max(0, (k * 6 | 0) - 1)]); break; }
    case 'z': { cx.fillStyle = INK; cx.fillRect(X - 1, Y - 1, 7, 7); cx.fillStyle = f.c; cx.fillRect(X, Y, 5, 1); cx.fillRect(X + 3, Y + 1, 1, 1); cx.fillRect(X + 2, Y + 2, 1, 1); cx.fillRect(X + 1, Y + 3, 1, 1); cx.fillRect(X, Y + 4, 5, 1); } break;
    case 'seed': { const a = k < .2 ? k * 5 : 1 - k; cx.globalAlpha = clamp(a * 1.2, 0, 1); cx.fillStyle = f.c; cx.fillRect(X, Y, 2, 2); cx.fillRect(X - 1, Y - 2, 1, 1); cx.fillRect(X + 2, Y - 2, 1, 1); cx.fillRect(X, Y - 3, 2, 1); cx.globalAlpha = 1; break; }
    default: { const s = k > .7 ? 1 : f.s; cx.fillStyle = f.c; cx.fillRect(X, Y, s, s); }
  }
}
function heart(x, y, c = '#ff8fb4') { cx.fillStyle = INK; cx.fillRect(x - 5, y - 3, 11, 6); cx.fillRect(x - 3, y - 5, 3, 11); cx.fillRect(x + 1, y - 5, 3, 11); cx.fillRect(x - 1, y - 2, 3, 9); cx.fillStyle = c; cx.fillRect(x - 4, y - 3, 9, 4); cx.fillRect(x - 3, y - 4, 3, 7); cx.fillRect(x + 1, y - 4, 3, 7); cx.fillRect(x - 2, y + 2, 5, 2); cx.fillRect(x, y + 3, 1, 2); cx.fillStyle = '#fff'; cx.fillRect(x - 3, y - 3, 1, 1); }
function bubble(x, y, e) {
  const text = (EMOTE.find(q => q[0] === e) || [0, e])[1], L = label(text, '#fff'), w = e === 'heart' ? 22 : L.width + 8, h = 20; x = Math.round(x - w / 2); y = Math.round(y - h); cx.fillStyle = INK; cx.fillRect(x, y + 1, w, h - 2); cx.fillRect(x + 1, y, w - 2, h); cx.fillStyle = '#fff6e6'; cx.fillRect(x + 1, y + 2, w - 2, h - 4); cx.fillRect(x + 2, y + 1, w - 4, h - 2); cx.fillStyle = INK; cx.fillRect(x + (w >> 1) - 2, y + h, 5, 1); cx.fillRect(x + (w >> 1) - 1, y + h + 1, 3, 1); cx.fillRect(x + (w >> 1), y + h + 2, 1, 1); if (e === 'heart') heart(x + 11, y + 9); else cx.drawImage(inkLabel(text), x + 4, y + 2);
}
const inkLab = new Map();
function inkLabel(t, c = INK) { const k = t + c; if (inkLab.has(k)) return inkLab.get(k); const q = document.createElement('canvas'); let x = q.getContext('2d'); x.font = '12px Galmuri11, sans-serif'; q.width = Math.ceil(x.measureText(t).width) + 1; q.height = 16; x = q.getContext('2d'); x.font = '12px Galmuri11, sans-serif'; x.fillStyle = c; x.fillText(t, 0, 12); inkLab.set(k, q); return q; }
function render() {
  const V = G.view; cx.imageSmoothingEnabled = false; if (G.mode === 'boot') { cx.fillStyle = '#2a2560'; cx.fillRect(0, 0, V.w, V.h); return; } if (G.mode === 'title') { drawTitle(); return; }
  const F = G.field, h = G.me, sh = G.shake, ox = Math.round(G.cam.x + (sh ? rnd(-sh, sh) : 0)), oy = Math.round(G.cam.y + (sh ? rnd(-sh, sh) * .7 : 0)), t = G.t, vis = (x, y, m = 60) => x > ox - m && x < ox + V.w + m && y > oy - m && y < oy + V.h + m + 40;
  if (F.season === 'sky') { if (!skyBg || skyBg.width < V.w || skyBg.height < V.h) skyBg = skyPaint(V.w, V.h); cx.drawImage(skyBg, 0, 0); for (let i = 0; i < 9; i++) { const x = ((i * 137 + t * (.12 + i % 3 * .06) - ox * (.2 + i % 3 * .1)) % (V.w + 160) + V.w + 160) % (V.w + 160) - 80, y = ((i * 71 - oy * .25) % (V.h + 60) + V.h + 60) % (V.h + 60) - 20; cx.globalAlpha = .5; disc(cx, x, y, 34, 7, '#f3e4f6'); disc(cx, x + 8, y - 6, 18, 7, '#ffffff'); cx.globalAlpha = 1; } } else { cx.fillStyle = F.th.sky; cx.fillRect(0, 0, V.w, V.h); }
  cx.drawImage(F.ground, -ox, -oy); if (F.season !== 'sky' && oy + V.h > F.H && padLift()) for (let d = F.id === 'village' ? 20 : 40, y = F.H - oy, f = 1; y < V.h; y += d, f ^= 1) { if (f) cx.setTransform(1, 0, 0, -1, 0, y * 2 + d); cx.drawImage(F.ground, 0, F.H - d, F.W, d, -ox, y, F.W, d); cx.setTransform(1, 0, 0, 1, 0, 0); }
  if (F.season === 'summer') { cx.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 40; i++) { const x = ((i * 97) % 640) + ((ox / 640 | 0) * 640), y = ((i * 61) % 400) + ((oy / 400 | 0) * 400), X = x + (x < ox ? 640 : 0), Y = y + (y < oy ? 400 : 0), f = F.at(X, Y); if (f < -12) cx.fillRect(Math.round(X - ox + Math.sin(t * .03 + i) * 4), Math.round(Y - oy), 6 + i % 5, 1); } }
  /* 바닥에 깔리는 것 */
  for (const a of G.areas) { if (!vis(a.x, a.y)) continue; const x = a.x - ox, y = a.y - oy, k = Math.min(1, a.t / 10) * Math.min(1, (a.life - a.t) / 20); if (a.k === 'slime') { disc(cx, x, y, a.r * k, a.r * k / FLAT, 'rgba(79,174,87,.5)'); disc(cx, x - 3, y - 2, a.r * k * .7, a.r * k * .55, 'rgba(185,236,136,.6)'); cx.fillStyle = '#fff'; cx.fillRect(x - 6 | 0, y - 5 | 0, 3, 1); } if (a.k === 'rain') { rim(cx, x, y, a.r, a.r / FLAT, '#a8cdfb'); } }
  for (const w of G.tele) drawTele(cx, w, ox, oy); for (const w of G.waves) { const x = w.x - ox, y = w.y - oy; rim(cx, x, y, w.r, w.r / FLAT, '#ffffff', 3); rim(cx, x, y + 2, w.r - 4, (w.r - 4) / FLAT, '#ffb04a', 2); rim(cx, x, y - 3, w.r + 1, (w.r + 1) / FLAT, '#ffe9a0', 1); }
  for (const w of G.tides) { const L = Math.round(w.x - ox), a = w.dir > 0 ? L : 0, b = w.dir > 0 ? V.w : L; cx.fillStyle = 'rgba(169,240,234,.28)'; cx.fillRect(Math.max(0, a), Math.round(w.gy - w.gh / 2 - oy), Math.max(0, b - Math.max(0, a)), Math.round(w.gh)); }
  /* 발밑 표시 */
  for (const p of G.pals.values()) if (p.map === h.map && p.look && vis(p.x, p.y)) rim(cx, p.x - ox, p.y - oy, 9, 4, '#ff9fc2'); if (Net.on) rim(cx, h.x - ox, h.y - oy, 9, 4, '#ffffff');
  /* 앞뒤 순서대로 */
  /* last: 말풍선, 이름, 동그란 진행 표시는 몬스터나 나무에 가리지 않게 맨 나중에 그린다 */
  const L = [], add = (y, f) => L.push([y, f]), Z = [], last = f => Z.push(f); const hb = h.y;
  for (const p of F.props) { const s = p.s; if (p.x < ox - 60 || p.x > ox + V.w + 60 || p.y < oy - 10 || p.y > oy + V.h + 100) continue; const hide = s.height > 34 && F.id !== 'village' && (p.y > hb && p.y - s.height < hb - 6 && Math.abs(p.x - h.x) < s.width / 2 + 2 || G.mons.some(m => p.y > m.y && p.y - s.height < m.y - 8 && Math.abs(p.x - m.x) < s.width / 2 + MON[m.kind].rad * m.scale) || G.tails.some(q => q.n > 0 && p.y > q.y && p.y - s.height < q.y - 4 && Math.abs(p.x - q.x) < s.width / 2 + 10)); add(p.y, () => { shadowOnce(s, p, ox, oy); if (hide) cx.globalAlpha = .5; put(cx, s, p.x - ox, p.y - oy); cx.globalAlpha = 1; }); }
  if (F.nodes) for (const n of F.nodes) if (n.n > 0 && vis(n.x, n.y)) add(n.y, () => { put(cx, S.node[n.t], n.x - ox, n.y - oy + (n.t === 'bug' ? Math.sin(t * .08 + n.id) * 3 - 5 : 0)); if ((t + n.id * 37) % 130 < 12) { cx.fillStyle = '#fff'; const X = Math.round(n.x - ox + (n.id % 9) - 4), Y = Math.round(n.y - oy - 12); cx.fillRect(X - 2, Y, 5, 1); cx.fillRect(X, Y - 2, 1, 5); } });
  if (G.mode !== 'village' && G.q && G.q.def.mon.length && F.id !== 'sky') { const kind = G.q.def.mon[Math.min(G.q.idx, G.q.def.mon.length - 1)]; for (const o of F.traces) if (!o.got && vis(o.x, o.y)) add(o.y, () => { put(cx, S.trace[MON[kind].trace], o.x - ox, o.y - oy); if (t % 40 < 22) rim(cx, o.x - ox, o.y - oy, 9 + (t % 40) * .25, 5 + (t % 40) * .15, '#d9ffb0'); }); }
  const fr = S.fire[(t >> 3) % 3]; if (F.fire) add(F.fire.y, () => { put(cx, fr, F.fire.x - ox, F.fire.y - oy); }); if (F.id === 'village') { add(DUM.y, () => { const q = G.dummyHit; put(cx, S.dummy, DUM.x - ox, DUM.y - oy, q ? Math.sin(q * 1.1) * q * .012 : 0); }); for (const n of NPCS) add(n.y, () => npcDraw(n, ox, oy)); }
  for (const o of G.objs) if (vis(o.x, o.y)) add(o.y - (o.k[1] === 't' ? 20 : 0), () => objDraw(o, ox, oy));
  for (const a of G.areas) if ((a.k === 'mine' || a.k === 'melon' || a.k === 'torn') && vis(a.x, a.y)) add(a.y, () => { const x = a.x - ox, y = a.y - oy; if (a.k === 'mine') put(cx, S.burr, x, y); if (a.k === 'melon') { const q = 1 + Math.sin(a.t * a.t * .006) * .12; put(cx, S.miniMelon, x, y, 0, q, q); } if (a.k === 'torn') for (let i = 0; i < 9; i++) { const w = 5 + i * 2.1, o = Math.sin(t * .22 + i * .6) * (2 + i * .5); rim(cx, x + o, y - i * 5, w, w * .4, i % 2 ? '#ffffff' : '#ffbe5c', 2); } });
  for (const s of G.shines) if (vis(s.x, s.y)) add(s.y, () => { const x = s.x - ox, y = s.y - oy - (s.z || 0), b = Math.sin(s.t * .09) * 2; shadow(cx, x, s.y - oy, 6); if (s.k === 'slice') put(cx, S.slice, x, y - 2 + b); else cx.drawImage(icon(...ITEM[s.id].i, false), Math.round(x - 9), Math.round(y - 18 + b)); if (s.t % 50 < 10) { cx.fillStyle = '#fff'; cx.fillRect(x - 4 | 0, y - 14 | 0, 5, 1); cx.fillRect(x - 2 | 0, y - 16 | 0, 1, 5); } });
  for (const s of G.tails) if ((s.n > 0 || s.out > 0) && vis(s.x, s.y, 120)) { const [X, Y, Z, r] = tailAt(s); add(s.t < TAILF ? Y + 60 : Y, () => tailDraw(s, X - ox, Y - oy, Z, r)); }
  for (const s of G.small) if (vis(s.x, s.y)) add(s.y, () => { const x = s.x - ox, y = s.y - oy; shadow(cx, x, y, s.t === 'bee' ? 6 : 11); const f = (s.n >> (s.t === 'bee' ? 1 : 3)) % 2; if (s.t === 'bee') put(cx, S.bee[f], x, y - s.z + 6, 0, s.face, 1); else { const A = s.hp > 0 ? S.sheep : S.sheepBald; put(cx, A[s.mv ? f : 0], x, y - (s.mv ? f * 2 : 0), 0, s.face, 1); } });
  const bdraw = (b, own) => add(b.y, () => { const x = b.x - ox, y = b.y - oy; shadow(cx, x, y, 7); const mv = (b.mv || 0) > .3, s = S.bean[mv ? 1 : 0][mv ? (b.t >> 3) % 2 : (b.t >> 5) % 2]; if (b.st === 'ko' || b.ko) { put(cx, S.bean[0][0], x, y - 3, 1.5); rim(cx, x + 6, y - 14, 5, 2, '#ffe45e'); } else put(cx, s, x, y - (b.z || 0) - (mv ? Math.abs(Math.sin(b.t * .3)) * 3 : 0), 0, b.face || 1, 1); if (own && b.say) last(() => bubble(x, y - 26 - (b.z || 0), b.say.e)); }); if (G.bean) bdraw(G.bean, 1);
  for (const p of G.pals.values()) if (p.map === h.map && p.look) { if (vis(p.x, p.y)) { if (p.bean) bdraw(p.bean); add(p.y + (p.act === 'ride' ? 40 : 0), () => { shadow(cx, p.x - ox, p.y - oy, 8); drawHunter(cx, p, ox, oy); last(() => { put(cx, label(p.name, '#ffd0de'), p.x - ox, p.y - oy - 34 - p.z); if (p.say) bubble(p.x - ox, p.y - oy - 50 - p.z, p.say.e); }); }); } }
  add(h.y + (h.act === 'ride' ? 40 : 0), () => { shadow(cx, h.x - ox, h.y - oy, 8); if (!(h.inv > 0 && h.act === '' && G.mode === 'field' && G.t - G.inT > 62 && (t >> 2) % 2)) drawHunter(cx, h, ox, oy); last(() => { if (h.act === 'gather' || h.act === 'carve' || h.act === 'whet' || h.act === 'revive') ringP(h.x - ox, h.y - oy - 38, h.ap); if (h.act === 'ride') ringP(h.x - ox, h.y - oy - h.z - 54, Math.min(1, h.at / 150)); if (h.say) bubble(h.x - ox, h.y - oy - 36 - h.z, h.say.e); }); if (h.zeal > 0 && t % 4 === 0) fx({ x: h.x + rnd(-7, 7), y: h.y, z: 0, vz: rnd(.6, 1.3), life: 20, c: '#8ff0ff' }); if (h.buff.atk && t % 9 === 0) fx({ x: h.x + rnd(-7, 7), y: h.y, z: 4, vz: .8, life: 18, c: '#ff8a5c' }); });
  for (const m of G.mons) if (vis(m.x, m.y, 150)) add(m.y, () => { const lie = m.st === 'dead' && !m.cap && m.dk >= FALL[1] && LIESH[m.kind]; if (lie) shadow(cx, m.x - ox + m.face * lie[0], m.y - oy, lie[1] * m.scale, .24, .25); else shadow(cx, m.x - ox, m.y - oy, Math.max(12, (MON[m.kind].rad + 20) * m.scale * (1 - m.z / 260)), .24 * (m.fade ?? 1)); if (m.st === 'zap') put(cx, S.trapZap, m.x - ox, m.y - oy + 2, 0, 1.9, 1.9); drawMonster(cx, m, ox, oy); if (m.st === 'trap' || m.st === 'zap' || m.cap) held(m, m.x - ox, m.y - oy); if (m.st === 'sleep' || m.cap) snot(m, m.x - ox, m.y - oy); if (['stun', 'dizzy', 'blind'].includes(m.st)) { const c = circles(m)[0]; for (let i = 0; i < 3; i++) { const a = t * .12 + i / 3 * TAU; put(cx, icon('star', R.gold, false), c[1] - ox + Math.cos(a) * 16, c[2] - oy - 20 + Math.sin(a) * 5, 0, .6, .6); } } });
  for (const w of G.tides) for (let y = w.y0; y < w.y1; y += 7) { if (Math.abs(y - w.gy) < w.gh / 2) continue; const x = w.x - ox + Math.sin(y * .07 + t * .12) * 5, Y = y; if (x < -40 || x > V.w + 40) continue; add(Y, () => { const H = 24 + Math.sin(y * .11 + t * .2) * 5; cx.fillStyle = '#38a6c8'; cx.fillRect(x - 7 | 0, Y - oy - H | 0, 14, H); cx.fillStyle = '#6ed6de'; cx.fillRect(x - 5 | 0, Y - oy - H | 0, 7, H - 4); cx.fillStyle = '#ffffff'; cx.fillRect(x - 7 + w.dir * 3 | 0, Y - oy - H - 3 | 0, 14, 5); cx.fillRect(x + w.dir * 7 - 2 | 0, Y - oy - H + 3 | 0, 4, 3); }); }
  L.sort((a, b) => a[0] - b[0]); for (const [, f] of L) f();
  for (const p of G.pals.values()) if (p.map === h.map && p.look && vis(p.x, p.y) && covered(p, F)) ghost(p, ox, oy, '#ff9fc2'); if (covered(h, F)) ghost(h, ox, oy, '#ffe9a8');
  if (G.mode !== 'village') for (const m of G.mons) if (m.beam) { const [a, len] = m.beam, x = m.x + m.face * 36 - ox, y = m.y - oy - 12, n = len / 3 | 0; for (let i = 0; i < n; i++) { const q = i * 3, w = 5 + Math.sin(i * .5 - t * .6) * 1.6 + i * .03, X = x + Math.cos(a) * q, Y = y + Math.sin(a) * q / FLAT; cx.fillStyle = '#5ccfd9'; cx.fillRect(X - w | 0, Y - w | 0, w * 2, w * 2); } for (let i = 0; i < n; i++) { const q = i * 3, X = x + Math.cos(a) * q, Y = y + Math.sin(a) * q / FLAT; cx.fillStyle = (i + t) % 5 < 2 ? '#a9f0ea' : '#ffffff'; cx.fillRect(X - 2 | 0, Y - 2 | 0, 4, 4); } }
  /* 날아다니는 것 */
  for (const s of G.shots) { if (!vis(s.x, s.y, 20)) continue; shadow(cx, s.x - ox, s.y - oy, 4, .2); put(cx, s.spr || S.arrow, s.x - ox, s.y - oy - s.z, s.k === 'arrow' || !s.spin ? s.a : s.t * s.spin); }
  for (const l of G.lobs) { const k = l.t / l.d, x = lerp(l.x0, l.x1, k) - ox, gy = lerp(l.y0, l.y1, k) - oy; if (l.k === 'icicle') { const z = (1 - k) ** 1 * 190; if (k > .35) { shadow(cx, x, gy, 4 + k * 6); put(cx, S.icicle, x, gy - z * (k > .35 ? (1 - k) / .65 : 1)); } continue; } const z = Math.sin(k * Math.PI) * l.h; shadow(cx, x, gy, 6); const sp = l.k === 'slime' ? icon('slime', R.leaf, false) : l.k === 'melon' ? S.miniMelon : l.k === 'burr' ? S.burr : l.k === 'nut' ? S.chestnut : l.k === 'love' ? icon('nut', R.pink, false) : icon(...(ITEM[l.k] || ITEM.lull).i, false); put(cx, sp, x, gy - z, l.t * .2); }
  for (const s of G.slashes) drawSlash(cx, s, ox, oy); for (const f of G.fx) if (vis(f.x, f.y, 200)) drawFx(f, ox, oy); for (const f of Z) f();
  /* 빛 */
  if (F.fire) light(F.fire.x - ox, F.fire.y - oy - 8, 44 + ((t >> 3) % 3) * 2, '#ffb04a'); if (F.id === 'village') for (const p of F.props) if (p.s === S.lamp && vis(p.x, p.y)) light(p.x - ox, p.y - oy - 26, 22, '#ffe08a'); for (const m of G.mons) if (m.st !== 'dead' && !m.nc && m.rage && vis(m.x, m.y)) light(m.x - ox, m.y - oy - 34, 50, '#ff5a4a');
  drawAmb(ox, oy); if (F.season === 'autumn') { cx.fillStyle = 'rgba(255,140,60,.07)'; cx.fillRect(0, 0, V.w, V.h); } if (F.season === 'winter') { cx.fillStyle = 'rgba(90,130,220,.08)'; cx.fillRect(0, 0, V.w, V.h); }
  if (!vign) { vign = document.createElement('canvas'); vign.width = V.w; vign.height = V.h; const x = vign.getContext('2d'), g = x.createRadialGradient(V.w / 2, V.h / 2, Math.min(V.w, V.h) * .42, V.w / 2, V.h / 2, Math.hypot(V.w, V.h) * .56); g.addColorStop(0, 'rgba(30,15,60,0)'); g.addColorStop(1, 'rgba(30,15,60,.42)'); x.fillStyle = g; x.fillRect(0, 0, V.w, V.h); } cx.drawImage(vign, 0, 0); drawFin(V);
  for (const n of G.nums) { const k = n.t / n.life, X = n.x - ox, Y = n.y - oy, s = n.t < 4 ? 1.6 - n.t * .15 : 1; if (k > .8) cx.globalAlpha = (1 - k) * 5; if (n.n !== undefined) { const d = digits(n.n, n.c, n.big); put(cx, d, X, Y, 0, s, s); } else put(cx, label(n.text, n.c, n.big), clamp(X, 30, V.w - 30), Math.max(n.big ? 24 : 16, Y), 0, n.big ? s : 1, n.big ? s : 1); cx.globalAlpha = 1; }
  /* 화면 밖 친구와 몬스터 방향 */
  const edge = (x, y, f) => { const X = x - ox, Y = y - oy; if (X > 0 && X < V.w && Y > 0 && Y < V.h + 10) return; const x1 = clamp(X, 22, V.w - 22), y1 = clamp(Y, 34, V.h - 34); f(x1, x1 > V.w - 84 && y1 < 84 ? 84 : y1, Math.atan2(Y - V.h / 2, X - V.w / 2)); }; const arrow = (x, y, a, c) => put(cx, mark(c), x + Math.cos(a) * (12 + Math.sin(t * .15) * 2), y + Math.sin(a) * (12 + Math.sin(t * .15) * 2), a);
  if (G.mode !== 'result') { for (const p of G.pals.values()) if (p.map === h.map && p.look) edge(p.x, p.y - 14, (x, y, a) => { arrow(x, y, a, p.down ? '#ff5a68' : '#ff9fc2'); cx.drawImage(hunterSheet(p.look, p.lk).down[0], 4, 2, 20, 18, Math.round(x - 10), Math.round(y - 9), 20, 18); }); if (G.q && G.q.tr >= 3) for (const m of G.mons) if (m.st !== 'dead') edge(m.x, m.y - 30, (x, y, a) => arrow(x, y, a, m.rage ? '#ff5a4a' : '#d08cff')); else if (carvable(m)) edge(m.x, m.y - 24, (x, y, a) => { arrow(x, y, a, '#ffe45e'); cx.drawImage(icon(...ITEM[MON[m.kind].carve[0][0]].i, false), Math.round(x - 9), Math.round(y - 9)); }); for (const s of G.tails) if (s.n > 0 && s.t > TAILF && (G.over || gdist(s, h) < 460)) edge(s.x, s.y - 10, (x, y, a) => { arrow(x, y, a, '#ffe45e'); cx.drawImage(icon(...ITEM[MON[s.kind].parts.tail.cut].i, false), Math.round(x - 9), Math.round(y - 9)); }); }
  const tg = !G.menu && !G.talk && h.act === '' && G.mode !== 'result' && target(h); G.tgt = tg || null; if (tg) { const on = Math.abs(tg.x - h.x) < 44 && tg.y > h.y - 36 && tg.y < h.y + 16; UI.prompt([(tg.x - ox) * V.s, ((on ? h.y - 38 : tg.y) - oy) * V.s, tg.n]); } else UI.prompt(null);
  if (G.mode === 'village') { const o = UI.goal && UI.goal.at; if (o && !(tg && Math.hypot(tg.x - o[0], tg.y - o[1]) < 70)) { const on = o[0] > ox + 10 && o[0] < ox + V.w - 10 && o[1] > oy - 26 && o[1] < oy + V.h - 10, y = Math.max(16, o[1] - oy) + Math.sin(t * .12) * 3; if (on) { cx.fillStyle = INK; for (let i = 0; i < 9; i++) cx.fillRect(Math.round(o[0] - ox - 8 + i), Math.round(y - 11 + i), 17 - i * 2, 2); cx.fillStyle = '#ffd84f'; for (let i = 0; i < 6; i++) cx.fillRect(Math.round(o[0] - ox - 5 + i), Math.round(y - 9 + i), 11 - i * 2, 1); } else edge(o[0], o[1], (x, yy, a) => arrow(x, yy, a, '#ffd84f')); } }
  if (h.hp < G.stat.hp * .3 && G.mode === 'field' && h.act !== 'down') { cx.globalAlpha = .16 + Math.sin(t * .1) * .1; frameRed(V, 14); cx.globalAlpha = 1; } if (G.hurt > 0) { cx.globalAlpha = G.hurt / 14 * .5; frameRed(V, 10); cx.globalAlpha = 1; } if (h.act === 'down') { cx.fillStyle = 'rgba(40,20,60,.45)'; cx.fillRect(0, 0, V.w, V.h); }
  drawConf(); if (G.white > 0) { cx.fillStyle = `rgba(255,255,255,${Math.min(calmMotion.matches ? .15 : .7, G.white)})`; cx.fillRect(0, 0, V.w, V.h); }
  if (In.mouse > 0 && !In.touch && !G.menu && !G.talk && G.mode !== 'result') { const x = Math.round(In.sx), y = Math.round(In.sy), d = G.stat.w.t === 'bow' && h.act === 'draw' ? 6 - h.lv : 5; for (const [c, w] of [[INK, 3], ['#fff', 1]]) { cx.fillStyle = c; const o = w >> 1; cx.fillRect(x - d - 3 - o, y - o, 4 + o, w); cx.fillRect(x + d - 1, y - o, 4 + o, w); cx.fillRect(x - o, y - d - 3 - o, w, 4 + o); cx.fillRect(x - o, y + d - 1, w, 4 + o); } }
}
const marks = {}, mark = c => marks[c] || (marks[c] = P(15, 15).poly([[2, 2], [13, 7.5], [2, 13], [5, 7.5]], c).outline().spr(7, 7));
const frameRed = (V, n) => { for (let i = 0; i < n; i += 2) { cx.fillStyle = `rgba(255,60,80,${1 - i / n})`; cx.fillRect(i, i, V.w - i * 2, 2); cx.fillRect(i, V.h - i - 2, V.w - i * 2, 2); cx.fillRect(i, i + 2, 2, V.h - i * 2 - 4); cx.fillRect(V.w - i - 2, i + 2, 2, V.h - i * 2 - 4); } };
function shadowOnce(s, p, ox, oy) { if (s.width < 60 && s.height > 14) shadow(cx, p.x - ox, p.y - oy, Math.min(20, s.width * .36), .18); }
function ringP(x, y, k) { cx.fillStyle = INK; cx.fillRect(Math.round(x - 13), Math.round(y), 26, 6); cx.fillStyle = '#fffaf0'; cx.fillRect(Math.round(x - 12), Math.round(y + 1), 24, 4); cx.fillStyle = '#ffb63d'; cx.fillRect(Math.round(x - 12), Math.round(y + 1), Math.round(24 * k), 4); }
function npcDraw(n, ox, oy) { const s = hunterSheet(NPCLOOK[n.id], 'npc_' + n.id), h = G.me, d = Math.hypot(h.x - n.x, h.y - n.y), x = n.x - ox, y = n.y - oy, side = d < 70 && Math.abs(h.x - n.x) > 18 && Math.abs(h.x - n.x) > Math.abs(h.y - n.y); shadow(cx, x, y, 8); put(cx, s[side ? 'side' : 'down'][0], x, y, 0, side && h.x < n.x ? -1 : 1, 1 + Math.sin(G.t * .06 + n.x) * .02); if (d < 120 && d > 33) put(cx, label(n.n.split(' ')[1], '#fff2c4'), x, y - 34); if (UI.news && UI.news[n.id] && d > 40) put(cx, label('!', '#ffd84f', 1), x, y - (d < 120 ? 48 : 38) + Math.round(Math.sin(G.t * .12) * 2)); }
/* 함정에 걸린 몬스터: 덩굴이 휘감거나 번개가 튄다 */
function held(m, x, y) {
  const w = (MON[m.kind].rad + 20) * m.scale, t = G.t; if (m.st === 'trap' || m.cap) { const n = Math.max(5, Math.round(w / 7)); for (const i of Array.from({ length: n }, (_, i) => i).sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2))) { const k = i / (n - 1) * 2 - 1, q = 1 + Math.sin(t * (m.cap ? .05 : .28) + i * 1.7) * (m.cap ? .02 : .05); put(cx, S.hold[(i * 2) % 3], x + k * w, y + 8 - k * k * 9, k * .12, k < 0 ? 1 : -1, q * [1, .78, .92][i % 3]); } return; }
  const r = seeded((t >> 2) * 7 + m.uid * 13); for (let i = 0; i < 4; i++) { let X = x + (r() - .5) * w * 1.7, Y = y - 6 - r() * 46; for (let j = 0; j < 6; j++) { const a = X + (r() - .5) * 15, b = Y - 1 - r() * 7, n = Math.ceil(Math.hypot(a - X, b - Y)); for (let q = 0; q < n; q++) { const u = Math.round(lerp(X, a, q / n)), v = Math.round(lerp(Y, b, q / n)); cx.fillStyle = '#ffd84f'; cx.fillRect(u - 1, v, 3, 2); cx.fillStyle = '#fff'; cx.fillRect(u, v, 1, 1); } X = a; Y = b; } }
}
/* 자는 몬스터의 콧방울. 숨을 쉴 때마다 부풀었다 줄어든다 */
const NOSE = { snail: [51, -9], turtle: [53, -8], hedge: [56, -8], owl: [9, -44], whale: [80, -34] };
function snot(m, x, y) { const [a, b] = NOSE[m.kind], r = 1.6 + (1 + Math.sin(m.t * .045)) * 2.2, k = Math.round(r); if ((m.sitK || 0) < .9) return; x += m.face * (a * m.scale + r); y += b * m.scale; disc(cx, x, y, k + 1, k + 1, '#5f86b8'); disc(cx, x, y, k, k, '#d5ecff'); cx.fillStyle = '#ffffff'; cx.fillRect(Math.round(x - k * .5), Math.round(y - k * .5), k > 3 ? 2 : 1, k > 3 ? 2 : 1); }
/* 큰 몬스터나 지붕 뒤에 가려진 사냥꾼은 비쳐 보인다 */
function covered(p, F) {
  if (p.act === 'ride' || p.hide) return false; const X = p.x, Y = p.y - (p.z || 0) - 14; if (G.mons.some(m => m.y > p.y && (m.fade ?? 1) > .5 && circles(m).some(c => Math.hypot(c[1] - X, c[2] - Y) < c[3] + 3))) return true;
  return F.id === 'village' && F.props.some(o => o.y > p.y && o.s.height > 40 && o.y - o.s.height < p.y - 14 && Math.abs(o.x - X) < o.s.width / 2 - 3);
}
const gb = document.createElement('canvas'), gbx = gb.getContext('2d'); gb.width = gb.height = 80;
function ghost(p, ox, oy, col) {
  gbx.setTransform(1, 0, 0, 1, 0, 0); gbx.globalAlpha = 1; gbx.globalCompositeOperation = 'source-over'; gbx.imageSmoothingEnabled = false; gbx.clearRect(0, 0, 80, 80); const X = Math.round(p.x - ox), Y = Math.round(p.y - oy - (p.z || 0)); drawHunter(gbx, p, ox + X - 40, oy + Y - 56);
  gbx.globalCompositeOperation = 'source-atop'; gbx.globalAlpha = .3; gbx.fillStyle = col; gbx.fillRect(0, 0, 80, 80); cx.globalAlpha = .68; cx.drawImage(gb, X - 40, Y - 56); cx.globalAlpha = 1;
}
/* 땅에 떨어진 꼬리. 아직 갈무리할 수 있으면 둘레가 반짝이고 위에 화살표가 뜬다 */
function tailDraw(s, x, y, z, r) {
  const big = s.kind === 'whale', S0 = S.tailDrop[s.kind], w = (big ? 30 : 20) * s.s, on = s.n > 0 && s.t > TAILF + 20, q = s.t % 50; if (on) rim(cx, x, y - 2, w + q * .16, (w + q * .16) * .5, q < 34 ? '#ffe9a0' : '#fff6e0'); shadow(cx, x, y - 1, w * (1 - z / 200)); if (s.n <= 0) cx.globalAlpha = s.out / 46;
  put(cx, S0, x, y - z - (r ? S0.py - S0.height / 2 : 0) * (z > 0 ? 1 : 0), r, s.f * s.s, s.s); cx.globalAlpha = 1;
  if (on) { const Y = y - (big ? 58 : 36) * s.s + Math.sin(G.t * .12) * 2.5; for (const [c, k] of [[INK, 6], ['#ffe45e', 4]]) { cx.fillStyle = c; for (let i = 0; i < k; i++) cx.fillRect(Math.round(x - k + i), Math.round(Y - k / 2 + i), (k - i) * 2 - 1, k > 4 ? 2 : 1); } }
}
function objDraw(o, ox, oy) {
  const x = o.x - ox, y = o.y - oy; if (o.k === 'gim') { if (o.dead) { cx.fillStyle = R.leaf[1]; cx.fillRect(x - 1 | 0, y - 5 | 0, 2, 5); cx.fillStyle = R.leaf[2]; cx.fillRect(x - 4 | 0, y - 7 | 0, 4, 2); cx.fillRect(x + 1 | 0, y - 8 | 0, 4, 2); } else { shadow(cx, x, y, 9); put(cx, S.boomfruit, x, y, Math.sin(G.t * .05 + o.x) * .05); } return; }
  if (o.k === 'vtrap') put(cx, S.trapVine, x, y); else if (o.k === 'ztrap') { put(cx, S.trapZap, x, y); if (G.t % 16 < 4) { cx.fillStyle = '#ffe45e'; cx.fillRect(x + rnd(-12, 12) | 0, y - rnd(12) | 0, 2, 3); } } else { const late = o.t > 300 && (G.t >> 3) % 2; shadow(cx, x, y, 9); put(cx, o.k === 'bigkeg' ? S.kegBig : S.keg, x, y, 0, late ? 1.1 : 1, late ? .94 : 1); if (G.t % 3 === 0) fx({ x: o.x + 4, y: o.y, z: o.k === 'bigkeg' ? 27 : 19, vx: rnd(-.4, .4), vz: rnd(.4, 1), life: 12, c: pick(['#ffd166', '#fff']) }); }
}

/* ── 첫 화면 그림 ── */
let titleBg = null; const titleP = [];
/* 섬에 심는 작은 나무와 소품 */
const mini = (() => {
  const ball = (r, d) => { const p = P(24, 27).rect(11, 17, 3, 9, R.bark[1]).rect(11, 17, 1, 9, R.bark[2]).ell(12, 10, 8.5, 7.5, r).ell(6, 13, 4.8, 4.2, r).ell(18, 13, 4.8, 4.2, r); if (d) for (const [x, y] of [[8, 6], [14, 8], [5, 12], [17, 13], [11, 13]]) p.set(x, y, d); return p.outline().spr(12, 26); };
  const palm = f => { const p = P(28, 30).line(13, 28, 15, 11, R.bark[2], 2.6).line(13, 28, 15, 11, R.bark[1], 1); for (const [x, y, x2, y2] of [[8, 5, 3, 10], [9, 9, 6, 15], [21, 5, 26, 10], [21, 9, 24, 15], [15, 3, 12, 2]]) p.line(15, 9, x, y, R.leaf[2], 3).line(x, y, x2, y2, R.leaf[1], 2.4); p.line(15, 8, 9, 4, R.leaf[3], 1).line(15, 8, 21, 4, R.leaf[3], 1).ell(14, 12, 2, 2, R.nut); return f ? p.outline().spr(14, 28) : p.outline().spr(13, 28); };
  const pine = w => { const p = P(24, 32).rect(11, 25, 3, 5, R.bark[1]); [[1, 11, 5], [7, 19, 8], [14, 27, 10]].forEach(([a, b, q]) => { p.poly([[12.5, a], [12.5 + q * w, b], [12.5 - q * w, b]], R.pine); for (let x = -q * w + 1; x < q * w - 1; x++) if ((x * 7 | 0) % 3) p.set(12.5 + x, b - 1, R.snow[3]).set(12.5 + x, b - 2, R.snow[2]); }); p.poly([[12.5, 1], [16, 7], [9, 7]], R.snow[3]); return p.outline().spr(12, 30); };
  const man = P(16, 20).ell(8, 14, 5.5, 5, R.snow).ell(8, 6, 4, 3.8, R.snow).rect(4, 9, 8, 2, R.red[1]).set(7, 5, INK).set(10, 5, INK).set(9, 7, R.maple[2]).set(10, 7, R.maple[2]).line(2, 12, 0, 9, R.bark[1]).line(13, 12, 15, 9, R.bark[1]).outline().spr(8, 19), sol = P(22, 20).line(11, 4, 11, 19, R.wood[1], 1).ell(11, 9, 9.5, 8, '#fff', (x, y) => y < 9).ell(11, 9, 6, 8, R.red[2], (x, y) => y < 9).ell(11, 9, 2.6, 8, '#fff', (x, y) => y < 9).outline().spr(11, 19), pump = P(14, 12).ell(7, 7, 5.6, 4.4, R.maple).line(7, 4, 7, 10, R.maple[0], 1).line(4, 5, 4, 9, R.maple[1], 1).rect(6, 1, 2, 2, R.leaf[1]).outline().spr(7, 11), mill = P(26, 34).poly([[8, 12], [18, 12], [21, 33], [5, 33]], R.cream).poly([[7, 13], [13, 4], [19, 13]], R.red).rect(11, 25, 5, 8, R.bark[1]).rect(11, 17, 4, 4, R.night[1]).outline().spr(13, 33);
  return { spring: [ball(R.cherry, '#fff'), ball(R.cherry), ball(R.leaf, R.leaf[3]), ball(R.pink)], summer: [palm(0), palm(1)], autumn: [ball(R.maple), ball(R.yellowleaf), ball(R.ember), ball(R.yellowleaf, '#fff3c0')], winter: [pine(1), pine(.8)], man, sol, pump, mill };
})();
/* 앞 언덕의 높이, 모닥불 자리, 그리고 단추가 거기 선 사냥꾼들을 가리지 않게 언덕을 올릴 도트 수 */
const hill = (V, i) => (V.h > V.w ? V.h * .765 : V.h - 38) - Math.sin(i / V.w * Math.PI * 1.1 + .5) * (V.h > V.w ? 7 : 12) - NOISE(i * 2, 80) * 7, camp = V => Math.round(V.w * (V.w > 420 ? .2 : .3));
function titleUp(V) {
  const f = camp(V), a = (f - 76) * V.s, b = (f + 62) * V.s, B = [...document.querySelectorAll('#title nav > *')].map(e => e.getBoundingClientRect()).filter(r => r.width); if (!B.length) return V.up || 0;   // 다른 창에 가려 단추가 숨은 동안은 그대로 둔다
  const top = Math.min(...B.filter(r => r.right > a && r.left < b).map(r => r.top / V.s));
  let low = 0; for (let i = -50; i <= 50; i += 10) low = Math.max(low, hill(V, clamp(f + i, 0, V.w - 1)) + 6); return clamp(Math.ceil(low + 3 - top), 0, Math.round(V.h * .2));
}
function paintTitle(V) {
  const c0 = document.createElement('canvas'), tall = V.h > V.w, up = V.up; let c = c0; c.width = V.w; c.height = V.h; let x = c.getContext('2d'); const hz = Math.round(V.h * (tall ? .6 : .76) - (tall ? Math.max(0, up - V.h * .165 + 35) : up)), cs = ['#2b2a6e', '#4a3b94', '#7450ac', '#a968ba', '#dd86ba', '#f9aab4', '#ffcfae', '#ffe9b8'];
  for (let j = 0; j < hz; j++) for (let i = 0; i < V.w; i += 2) { const v = j / hz * (cs.length - 1) + (((i >> 1) + j) % 2 ? .3 : -.15) + ((i >> 2) % 2 ? .1 : 0); x.fillStyle = cs[clamp(Math.round(v), 0, 7)]; x.fillRect(i, j, 2, 1); } const r = seeded(12);
  for (let k = 0; k < V.w * V.h / 1300; k++) { x.fillStyle = r() < .3 ? '#ffe9a0' : '#fff'; const a = r() * V.w | 0, b = r() ** 1.6 * hz * .6 | 0; x.globalAlpha = .5 + r() * .5; x.fillRect(a, b, 1, 1); if (r() < .15) { x.fillRect(a - 1, b, 3, 1); x.fillRect(a, b - 1, 1, 3); } } x.globalAlpha = 1; const mx = Math.round(V.w * (tall ? .84 : .88)), my = Math.round(tall ? hz * .52 : V.h * .17); disc(x, mx, my, 20, 20, 'rgba(255,240,200,.18)'); disc(x, mx, my, 14, 14, '#fff2c8'); disc(x, mx - 4, my - 2, 2, 2, '#f0d9a0'); disc(x, mx + 4, my + 4, 3, 2, '#f0d9a0');
  /* 멀리 뜬 구름 */
  for (let k = 0; k < 7; k++) { const a = r() * V.w, b = hz * (.55 + r() * .4), w = 16 + r() * 26; for (const [o, s, col] of [[2, 1, '#e58fb4'], [0, 1, '#ffd9d6'], [-2, .7, '#fff0e4']]) { disc(x, a, b + o, w * s, 3, col); disc(x, a + w * .3, b + o - 3, w * .45 * s, 4, col); } }
  for (let j = hz; j < V.h; j++) { const k = (j - hz) / (V.h - hz); x.fillStyle = mix('#f2a0b4', '#3d3a86', Math.min(1, k * 1.3)); x.fillRect(0, j, V.w, 1); } for (let k = 0; k < 130; k++) { const j = hz + 1 + (r() ** 1.5) * (V.h - hz) | 0; x.fillStyle = r() < .5 ? 'rgba(255,240,210,.55)' : 'rgba(255,190,200,.5)'; x.fillRect(r() * V.w | 0, j, 3 + r() * 10 | 0, 1); }
  const back = c0; c = document.createElement('canvas'); c.width = V.w; c.height = V.h; x = c.getContext('2d');
  /* 네 계절이 나란히 선 섬 */
  const cxm = Math.round(V.w / 2), iw = Math.min(V.w * .47, 215), G4 = [['#a3dd78', '#7fc35d', '#b98a5e', '#8c5f4c'], ['#fdeebf', '#f0d794', '#d9b06a', '#b98a50'], ['#f0b863', '#d28f4b', '#a65f42', '#7f4538'], ['#ffffff', '#d5e3f4', '#93a9cc', '#6b80ad']]; const dome = i => Math.sqrt(Math.max(0, 1 - ((i - cxm) / iw) ** 2)), top = i => hz - 5 - dome(i) * 24 - NOISE(i * 3, 9) * 8;
  for (let i = cxm - iw | 0; i < cxm + iw; i++) { const y0 = top(i), y1 = hz + 5 + dome(i) * 7; for (let j = Math.round(y0); j < y1; j++) { const d = j - y0, q = clamp(((i - cxm + iw) / (iw * 2) + (NOISE(i * 4, j * 4) - .5) * .09) * 4 | 0, 0, 3), n = NOISE(i * 4, j * 9); x.fillStyle = d < 3 ? G4[q][0] : d < 8 + n * 7 ? G4[q][1] : j > y1 - 2 ? '#fff6e6' : j > y1 - 5 ? '#f3d9a8' : n > .58 ? G4[q][3] : G4[q][2]; x.fillRect(i, j, 1, 1); } }
  const at = f => { const i = Math.round(cxm + f * iw); return [i, top(i)]; }, plant = [];
  ['spring', 'summer', 'autumn', 'winter'].forEach((s, q) => { const T = mini[s], n = Math.round(iw / 19); for (let k = 0; k < n; k++) { const f = -1 + (q + .12 + (k + r() * .7) / n * .84) / 2; if (Math.abs(f) < .13 || Math.abs(f + .5) < .055) continue; plant.push([f, T[r() * T.length | 0], 3 + (k % 3) * 4]); } }); plant.push([-.36, mini.sol, 15], [.27, mini.pump, 14], [.33, mini.pump, 16], [.74, mini.man, 16]); plant.sort((a, b) => a[2] - b[2]).forEach(([f, s, d]) => { const [i, y] = at(f); put(x, s, i, y + d); });
  const [hx0, hy0] = at(0), [mx0, my0] = at(-.5); put(x, S.b.home, hx0, hy0 + 11, 0, .5, .5); put(x, mini.mill, mx0, my0 + 6); c.mill = [mx0, my0 - 15]; c.chim = [hx0 + 7, hy0 - 24];
  /* 앞 언덕 */
  const hy = i => hill(V, i) - up; for (let i = 0; i < V.w; i++) { const y = Math.round(hy(i)); x.fillStyle = '#23204f'; x.fillRect(i, y - 1, 1, 2); for (let j = y; j < V.h; j++) { const d = j - y; x.fillStyle = d < 2 ? '#7fbf82' : d < 6 ? '#4f9270' : NOISE(i * 2, j * 2) > .56 ? '#38705f' : '#2f6158'; x.fillRect(i, j, 1, 1); } if (r() < .12) { x.fillStyle = '#9ad68c'; x.fillRect(i, y - 3, 1, 3); x.fillRect(i + 2, y - 2, 1, 2); } if (r() < .035) { x.fillStyle = pick(['#ffb3cd', '#fff', '#ffe27a']); x.fillRect(i - 1, y - 4, 3, 1); x.fillRect(i, y - 5, 1, 3); } } c.hy = hy; c.up = up; c.back = back; c.hz = hz; return c;
}
const titleWhale = { kind: 'whale', x: 0, y: 0, z: 0, face: 1, t: 0, walk: 0, eye: 'open', brk: {}, sev: false, p: newPose(), scale: 1, flash: 0, rage: 0, pois: 0, hard: 0, fade: 1 };
function drawTitle() {
  const V = G.view, t = G.t; if (V.up === undefined || t % 30 === 0) V.up = titleUp(V); if (!titleBg || titleBg.width !== V.w || titleBg.height !== V.h || titleBg.up !== V.up) titleBg = paintTitle(V); cx.drawImage(titleBg.back, 0, 0); const w = titleWhale; w.t = t; w.x = V.w * .5 + Math.sin(t * .0032) * V.w * .3; w.face = Math.cos(t * .0032) > 0 ? 1 : -1; w.y = titleBg.hz - (V.h > V.w ? 44 : 25) + Math.sin(t * .013) * 5; w.p.br = Math.sin(t * .013 + 1) * .05; w.p.w = Math.sin(t * .03) * .3;
  if (t % 3 === 0 && titleP.length < 90 && !calmMotion.matches) { const k = Math.random() * 4 | 0; titleP.push({ k, x: w.x - w.face * rnd(20, 100), y: w.y - rnd(10, 70), vx: -w.face * rnd(.1, .5), vy: rnd(.15, .5), t: 0, r: rnd(TAU) }); } drawMonster(cx, w, 0, 0); cx.drawImage(titleBg, 0, 0);
  /* 풍차와 굴뚝 연기 */
  const [mx, my] = titleBg.mill; for (let i = 0; i < 4; i++) { const a = t * .018 + i * Math.PI / 2, ca = Math.cos(a), sa = Math.sin(a); for (let k = 2; k < 14; k++) { cx.fillStyle = INK; cx.fillRect(Math.round(mx + ca * k), Math.round(my + sa * k), 1, 1); if (k > 4) { cx.fillStyle = k % 3 ? '#fff6e6' : '#e6cfa8'; cx.fillRect(Math.round(mx + ca * k - sa * 2), Math.round(my + sa * k + ca * 2), 2, 2); } } } cx.fillStyle = INK; cx.fillRect(mx - 1, my - 1, 3, 3);
  for (let i = 0; i < 4; i++) { const k = ((t * .006 + i / 4) % 1); cx.globalAlpha = (1 - k) * .75; disc(cx, titleBg.chim[0] + Math.sin(k * 5 + i) * 3 + k * 8, titleBg.chim[1] - k * 22, 1.5 + k * 3.5, 1.5 + k * 3, '#fff6f0'); } cx.globalAlpha = 1;
  for (let i = titleP.length - 1; i >= 0; i--) { const p = titleP[i]; p.t++; p.x += p.vx + Math.sin(p.t * .04 + p.r) * .3; p.y += p.vy; if (p.t > 420 || p.y > V.h) { titleP.splice(i, 1); continue; } if (p.k === 0) put(cx, S.petal[p.t & 0], p.x, p.y, p.r + p.t * .03); else if (p.k === 1) { cx.fillStyle = p.t % 20 < 10 ? '#a9f0ea' : '#fff'; cx.fillRect(p.x | 0, p.y | 0, 2, 2); } else if (p.k === 2) put(cx, S.leafs[0], p.x, p.y, p.r + p.t * .04); else { cx.fillStyle = '#fff'; cx.fillRect(p.x | 0, p.y | 0, 2, 2); } }
  const hy = titleBg.hy, fx0 = camp(V), at = i => Math.round(hy(clamp(i, 0, V.w - 1))) + 4; put(cx, S.tent, fx0 - 50, at(fx0 - 50) + 2); put(cx, S.fire[(t >> 3) % 3], fx0, at(fx0) + 1); light(fx0, at(fx0) - 8, 46 + ((t >> 3) % 3) * 3, '#ffb04a');
  const L = SAVE ? playerLook(SAVE) : playerLook(newSave()), a = hunterSheet(L, SAVE ? lookKey(SAVE) : 'title0'), b = hunterSheet(TITLE2, 'title2'), bob = i => 1 + Math.sin(t * .05 + i) * .02; put(cx, a.side[0], fx0 + 24, at(fx0 + 24) + 1, 0, 1, bob(0)); put(cx, b.side[0], fx0 + 50, at(fx0 + 50) + 1, 0, -1, bob(2)); const q = S.bean[0][(t >> 5) % 2]; put(cx, q, fx0 - 20, at(fx0 - 20) + 1 - Math.max(0, Math.sin(t * .06)) * 3); if (t % 300 > 220) heart(fx0 + 37, at(fx0 + 37) - 34 - Math.round((t % 300 - 220) * .1));
}
const TITLE2 = { skin: SKIN[1], hair: R.bark, style: 2, scarf: R.pink, hat: 'flower', c: R.pink, g: R.leaf, b: R.leaf, trim: R.leaf };

/* ── 조작 ── */
const KEY = { KeyJ: 'atk', KeyK: 'sp', Space: 'roll', KeyL: 'roll', KeyE: 'act', KeyF: 'act', KeyQ: 'item', KeyR: 'whet' }, typing = () => { const a = document.activeElement; return a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA'); };
addEventListener('keydown', e => {
  if (typing()) { if (e.code === 'Escape') document.activeElement.blur(); return; } if (UI.key(e)) { e.preventDefault(); return; } if (e.ctrlKey || e.metaKey || e.altKey) return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab', 'Quote', 'Slash'].includes(e.code)) e.preventDefault(); if (e.repeat) return; In.k[e.code] = 1; In.touch = false; const a = KEY[e.code];
  if (e.code.startsWith('Shift')) In.hold.run = 1; if (a) { In.hold[a] = 1; In.press(a); if (e.code === 'KeyJ' || e.code === 'KeyK') In.mouse = 0; } if (G.menu || G.talk || G.mode === 'title') return; if (e.code === 'KeyZ') nextItem(-1); if (e.code === 'KeyX') nextItem(1); if (/^Digit[1-6]$/.test(e.code)) emote(+e.code[5] - 1);
});
addEventListener('keyup', e => { delete In.k[e.code]; if (e.code.startsWith('Shift')) In.hold.run = 0; const a = KEY[e.code]; if (a) In.hold[a] = 0; });
const clearIn = () => { In.k = {}; In.hold = {}; In.ax = In.ay = 0; }; addEventListener('blur', () => { clearIn(); if (G.mode === 'field' && !Net.on && !G.menu && !G.over) UI.open('pause'); });
function emote(i) { const h = G.me; if (!h || !EMOTE[i] || (h.sayCd || 0) > G.t) return; h.sayCd = G.t + 40; h.say = { e: EMOTE[i][0], t: 150 }; if (h.act === '') h.start('emote', 40); Snd.play('hi'); Net.ev(['em', i]); }
const mpos = e => { In.sx = e.clientX / G.view.s; In.sy = e.clientY / G.view.s; };
cv.addEventListener('pointermove', e => { if (e.pointerType === 'touch') return; mpos(e); In.mouse = 180; In.touch = false; });
cv.addEventListener('pointerdown', e => { Snd.init(); if (e.pointerType === 'touch') return; e.preventDefault(); window.focus(); if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur(); mpos(e); In.mouse = 180; const a = e.button === 2 ? 'sp' : e.button === 0 ? 'atk' : ''; if (a) { In.hold[a] = 1; In.press(a); try { cv.setPointerCapture(e.pointerId); } catch { /* 괜찮다 */ } } });
addEventListener('pointerup', e => { if (e.pointerType === 'touch') return; if (e.button === 2) In.hold.sp = 0; if (e.button === 0) In.hold.atk = 0; }); addEventListener('contextmenu', e => { if (!typing()) e.preventDefault(); }); 
/* 휠로 아이템 넘기기: 마우스는 딸깍 한 번에 한 칸, 터치패드는 잘게 여러 번 들어오므로 모아서 한 칸씩 */
const wheel = { last: 0, sum: 0, next: 0, step: 0, notch: true };
cv.addEventListener('wheel', e => {
  if (G.mode !== 'field' || G.menu || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; const t = performance.now(), d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1), w = wheel;
  if (t - w.last > 180 || d * w.sum < 0) { w.sum = 0; w.next = 40; w.notch = Math.abs(d) >= 50; } else if (t - w.last < 25) w.notch = false; w.last = t; w.sum += d;
  if (w.notch ? t - w.step < 25 : Math.abs(w.sum) < w.next || t - w.step < 90) return; w.step = t; w.next = Math.abs(w.sum) + 160; nextItem(d > 0 ? 1 : -1);
}, { passive: true });

/* ── 돌리기 ── */
let last = performance.now(), acc = 0;
function pump(now) { let dt = Math.min(200, now - last); last = now; if (Math.abs(dt - STEP) < 2.5) dt = STEP; acc += dt; let n = 0; while (acc >= STEP - .01 && n < 6) { step(); acc -= STEP; n++; } if (n === 6) acc = 0; }
function frame(now) { requestAnimationFrame(frame); pump(now); render(); UI.hud(); }
try { const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),40)'], { type: 'text/javascript' }))); w.onmessage = () => { if (document.hidden && Net.on) { pump(performance.now()); Net.send(); } }; } catch { /* 보조 시계가 없어도 게임은 돌아간다 */ }
