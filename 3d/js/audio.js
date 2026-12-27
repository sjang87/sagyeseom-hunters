/* 소리: 효과음, 발소리, 몬스터의 목소리, 자연의 소리, 음악.
   브라우저는 사람이 한 번 누르기 전에는 소리를 못 내게 하므로, 첫 입력(SND.init) 뒤에 깨어난다. */
import { G, S, SND, clamp, lerp, rnd } from './core.js'; import { BASE, VER } from './load.js';
const DIR = BASE + 'snd/', VOICE = { roar: 1, growl: 1, cry: 1, dying: 1 }, ALIAS = { bloom: 'pop', song: 'whale' };
/* 얼마나 멀리까지 들리는가 (미터) */
const FAR = { step: 6, whale: 34, fall: 26, boom: 26, cutoff: 24, break: 22, impale: 22, hew2: 16, hew: 14, big: 18, stomp: 20, tread: 13, bump: 18, blizz: 26, takeoff: 20, flap: 15, roar: 32, dying: 34, growl: 17, cry: 20, anvil: 9 };
/* 같은 소리가 이보다 자주 겹치지 않게 (초) */
const GAP = { jet: .62, inhale: .95, whale: 1.6, stun: 1.2, talk: .06, blizz: 2, splash: .09, land: .09, pop: .07, spit: .06, ice: .06, step: .07, tread: .05, rush: 1.2, warn: .5, heart: .4, big: .06, boom: .07 };
const nowS = () => performance.now() / 1000; let C = null, IDX = null, MUS = null, AMB = null, off = 0, lite = 0; const bus = {}, buf = new Map(), last = {}, seen = {}, live = new Set();
const get = async u => { for (let i = 0; ; i++) { try { const r = await fetch(DIR + u + (u === 'sfx.json' ? '?v=2' : VER)); if (!r.ok) throw Error(u + ' ' + r.status); return r; } catch (e) { if (i > 2) throw e; await new Promise(f => setTimeout(f, 500 * (i + 1))); } } };
const decode = b => new Promise((ok, no) => { const p = C.decodeAudioData(b, ok, no); p?.then?.(ok, no); });
/* 말소리는 높은 소리가 적으니 낮은 표본으로 풀어 기억 공간을 반만 쓴다 */
const low = b => { const c = b.slice(0); return new Promise((ok, no) => { const p = new OfflineAudioContext(1, 1, 24000).decodeAudioData(b, ok, no); p?.then?.(ok, no); }).catch(() => decode(c)); };
/* 파일 하나를 풀어 둔다. 음악은 크므로 필요한 것만 남긴다 */
function load(n) { if (buf.has(n)) return buf.get(n).p; const e = { b: null, p: null }; e.p = get(n + '.mp3').then(r => r.arrayBuffer()).then(/^v_/.test(n) ? low : decode).then(b => e.b = b).catch(x => { buf.delete(n); console.warn('소리를 읽지 못했어요', n, x?.message); return null; }); buf.set(n, e); return e.p; }
const has = n => buf.get(n)?.b;
/* 사냥터에 맞는 메아리 */
function echo(sec, bright, taps) { const n = C.sampleRate * sec | 0, b = C.createBuffer(2, n, C.sampleRate); for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { const t = i / n; l += ((Math.random() * 2 - 1) - l) * (bright * (1 - t * .7)); d[i] = l * Math.exp(-t * 6.2) * Math.min(1, i / 900); } for (const [t, a] of taps) { const k = (t + c * .011) * C.sampleRate | 0; for (let i = 0; i < 500 && k + i < n; i++) d[k + i] += (Math.random() * 2 - 1) * a * Math.sin(i / 500 * Math.PI) * .6; } } return b; }
const ROOM = { spring: [1.7, .30, [[.11, .4], [.19, .25]]], summer: [1.3, .35, [[.21, .25]]], autumn: [2.3, .25, [[.15, .5], [.27, .4], [.44, .28]]], winter: [2.9, .42, [[.24, .5], [.41, .42], [.68, .3]]], sky: [2.6, .45, [[.3, .22]]], village: [1.2, .3, [[.09, .35], [.16, .2]]] };
const node = (type, v, to) => { const n = C[type](); if (v !== undefined) n.gain.value = v; if (to) n.connect(to); return n; };
function wake() {
  C = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); lite = document.body.classList.contains('lo') ? 1 : 0; const lim = C.createDynamicsCompressor(); lim.threshold.value = -5; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .16; lim.knee.value = 4; lim.connect(C.destination);
  const cmp = C.createDynamicsCompressor(); cmp.threshold.value = -17; cmp.ratio.value = 3; cmp.attack.value = .004; cmp.release.value = .22; bus.sfx = node('createGain', 1, lim); cmp.connect(bus.sfx); bus.fx = node('createGain', 1, cmp); bus.voc = node('createGain', 1, cmp); bus.amb = node('createGain', 1, bus.sfx); bus.ui = node('createGain', 1, bus.sfx); bus.vox = node('createGain', 1, lim); bus.mus = node('createGain', 1, lim); bus.duck = node('createGain', 1, bus.mus); if (!lite) { bus.rev = C.createConvolver(); bus.rs = node('createGain', 1, bus.rev); bus.rev.connect(node('createGain', .8, bus.sfx)); } SND.set(1);
  Promise.all([get('sfx.json').then(r => r.json()), get('music.json').then(r => r.json()), get('vox.json').then(r => r.json()).catch(() => null)]).then(async ([a, m, x]) => {
    MUS = m; VOX = x; await load('s_ui'); const b = has('s_ui'); if (b) { const d = b.getChannelData(0), n = Math.min(d.length, b.sampleRate * .28 | 0); for (let i = 0; i < n; i++) if (Math.abs(d[i]) > .3) { off = i / b.sampleRate - .05; break; } } IDX = {}; for (const g in a.fx) for (const n in a.fx[g]) IDX[n] = { g: 's_' + g, v: a.fx[g][n][0], t: a.fx[g][n][1], i: -1 }; AMB = a.amb; load('s_fx'); for (const n of early) SND.need(...n); early.length = 0; go();
  }).catch(e => console.warn('소리 없이 시작해요', e));
}
const early = [];
/* 첫 입력, 또는 화면으로 돌아왔을 때 */
SND.init = () => { try { if (!C) wake(); if (C.state !== 'running') C.resume(); } catch (e) { console.warn(e); } };
document.addEventListener('visibilitychange', () => { if (!C) return; if (document.hidden) C.suspend(); else C.resume(); });
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => SND.init(), { capture: true, passive: true });
SND.set = at => { if (!C) return; const o = S.v?.opt || { bgm: .5, sfx: .8 }, f = (n, v) => at === 1 ? n.gain.value = v : n.gain.setTargetAtTime(v, C.currentTime, .04); f(bus.sfx, 1.35 * (o.sfx / .8) ** 1.6); f(bus.vox, 1.35 * ((o.vox ?? .8) / .8) ** 1.6); f(bus.mus, .62 * (o.bgm / .5) ** 1.6); };
/* 이 사냥에 쓸 음악과 목소리만 미리 풀어 둔다 */
SND.need = (field, kinds = []) => { if (!C || !MUS) { early.push([field, kinds]); return; } const keep = new Set([field === 'village' ? 'village' : field === 'title' ? 'title' : 'c_' + field, ...kinds.map(k => 'b_' + k), field === 'village' || field === 'title' ? '' : 'win', kinds.length ? 'nap' : '']); for (const n of [...buf.keys()]) if ((MUS[n] || /^a_/.test(n) && n !== 'a_' + field || field !== 'village' && TOWN.includes(n.slice(2))) && !keep.has(n) && mus?.n !== n) buf.delete(n); for (const n of keep) if (n && MUS[n]) load(n); for (const k of kinds) load('s_' + k); if (field !== 'title') { if (field !== 'village') load('s_dig'); crowd(field); load('a_' + field); if (bus.rev && ROOM[field] && bus.at !== field) { bus.at = field; bus.rev.buffer = echo(...ROOM[field]); } } };
/* ── 듣는 자리 ── 카메라와 사냥꾼 사이. 좌우는 화면을 따른다 */
const E = { x: 0, y: 0, z: 0, rx: 1, rz: 0 };
function ear() { const v = G.cam, c = v?.cam; if (!c) return; const m = c.matrixWorld.elements, k = v.cine || G.live || !G.me ? 0 : .72; E.rx = m[0]; E.rz = m[2]; E.x = lerp(m[12], G.me?.x ?? 0, k); E.y = lerp(m[13], (G.me?.y ?? 0) + 1.4, k); E.z = lerp(m[14], G.me?.z ?? 0, k); }
const place = (x, y, z, R) => { const dx = x - E.x, dy = (y ?? E.y) - E.y, dz = z - E.z, d = Math.hypot(dx, dy, dz); return { d, g: 1 / (1 + (d / R) ** 1.7), p: clamp((dx * E.rx + dz * E.rz) / Math.max(d, 3.5), -1, 1) * .82 }; };
/* 발밑에 무엇이 있는가 */
function under(o) { if (o.wet) return 'water'; const A = G.area, id = A?.id; if (!id) return 'grass'; const p = G.land.path?.(o.x, o.z) ?? 0; if (id === 'village') return p > .45 ? 'stone' : 'grass'; if (id === 'summer') return 'sand'; if (id === 'winter') return 'snow'; if (id === 'autumn') return p > .5 ? 'dirt' : 'leaf'; if (id === 'sky') return p > .5 ? 'dirt' : 'cloud'; return p > .5 ? 'dirt' : 'grass'; }
/* 소리 하나. o: { x, z, y, vol, rate, k(목소리 주인) }. 자리가 없으면 화면 소리 */
SND.play = (name, o) => {
  if (!IDX || C.state !== 'running') return; const base = name; let n = ALIAS[name] || name; if (n === 'step') n = 'st_' + under(o); else if (VOICE[n]) n += '_' + (o?.k || o?.kind); const e = IDX[n]; if (!e) return; const b = has(e.g); if (!b) { load(e.g); return; }
  const t = C.currentTime; if (t - (last[n] ?? -9) < (GAP[base] ?? .035)) return; let v = e.v * (o?.vol ?? 1), pan = 0, d = 0, wet = 0; const R = FAR[base] || 11, spot = o && Number.isFinite(o.x) && Number.isFinite(o.z);
  if (spot) { ear(); const q = place(o.x, Number.isFinite(o.y) ? o.y + 1 : undefined, o.z, R); d = q.d; v *= q.g; pan = q.p; wet = clamp(.05 + d / 90, 0, .5); } if (v < .012 || live.size > 34 && v < .25 || live.size > 60) return; last[n] = t;
  let i = Math.random() * e.t.length | 0; if (e.t.length > 1 && i === e.i) i = (i + 1) % e.t.length; e.i = i; const [a, len] = e.t[i], s = C.createBufferSource(), ui = e.g === 's_ui', vo = VOICE[base] || base === 'song' || base === 'whale'; s.buffer = b; s.playbackRate.value = (o?.rate || 1) * (ui ? 1 : (1 + rnd(-.035, .035)) * (G.slow > 0 && !vo ? .84 : 1)); const g = node('createGain', v); let x = s; const at = t + (d > 12 ? Math.min(.3, d / 343) : 0);
  if (d > R * .8) { const f = C.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = clamp(17000 / (1 + (d / R / 1.6) ** 1.8), 500, 17000); x.connect(f); x = f; } x.connect(g); if (pan && C.createStereoPanner) { const p = C.createStereoPanner(); p.pan.value = pan; g.connect(p); x = p; } else x = g; x.connect(ui && !spot ? bus.ui : vo ? bus.voc : bus.fx); if (wet && bus.rs) { const w = node('createGain', wet, bus.rs); x.connect(w); }
  s.start(at, a + off, len); live.add(s); s.onended = () => { live.delete(s); g.disconnect(); }; if (base === 'roar') duck(.42, 1.6); else if (base === 'boom' || base === 'break' || base === 'cutoff' || base === 'crit' && v > .8) duck(.62, .5);
};
/* 큰 소리가 날 때 음악이 잠깐 비켜 준다 */
function duck(k, s) { const t = C.currentTime, g = bus.duck.gain; g.cancelScheduledValues(t); g.setTargetAtTime(k, t, .03); g.setTargetAtTime(1, t + s, .55); }
/* 자리를 옮길 때 남은 소리를 거둔다 */
SND.hush = () => { for (const s of live) try { s.stop(); } catch { /* 이미 끝났다 */ } live.clear(); for (const k of [...spk.keys()]) SND.unsay(k); };
/* ── 말소리 ── 섬사람들이 쓰는 지어낸 말. 글의 느낌과 길이에 맞는 마디를 골라 이어 말한다 */
const TOWN = ['elder', 'smith', 'cook', 'shop', 'gem'], spk = new Map(), turn = {}; let VOX = null, crowdN = 0;
/* 새로 만난 친구의 목소리도 미리 풀어 둔다 */
SND.know = who => { if (C && VOX) load('v_' + who); };
async function crowd(field) { const n = ++crowdN, b = S.v?.look?.body; for (const w of [...(field === 'village' ? TOWN : []), b]) if (w && n === crowdN) await load('v_' + w); }
/* 같은 마디가 잇달아 나오지 않게 차례로 고른다 */
function clip(who, k) { const L = VOX[who]?.[k]; if (!L) return null; const n = L.length, i = turn[who + k] ?? Math.random() * n | 0; turn[who + k] = (i + 1 + (n > 2 && Math.random() < .4 ? 1 : 0)) % n; return L[i]; }
const mood = t => (t.match(/[^.!?…]+[.!?…]*/g) || []).map(s => { const n = s.replace(/[^가-힣0-9]/g, '').length; return !n ? '' : /안녕|어서 와|반가/.test(s) ? 'hi' : /고마|해냈|잡았|덕분|깨어났/.test(s) && n < 24 ? 'yes' : /\?/.test(s) ? 'ask' : /!/.test(s) ? n < 10 ? 'exs' : 'exm' : n < 9 ? 'sts' : n < 19 ? 'stm' : 'stl'; }).filter(Boolean).slice(0, 4);
/* who: 목소리, t: 화면에 나온 글. o: { id 말하는 이, k 갈래(글 대신), at 자리, R, vol, rate }. 말하는 데 걸리는 초를 돌려준다 (소리를 못 내면 0) */
SND.say = (who, t, o = {}) => {
  if (!VOX || C.state !== 'running' || !bus.vox.gain.value) return 0; const id = o.id || who; SND.unsay(id); const b = has('v_' + who); if (!b) { load('v_' + who); return 0; }
  let v = o.vol ?? 1, pan = 0, wet = .04; if (o.at) { ear(); const q = place(o.at.x, (o.at.y || 0) + 1.5, o.at.z, o.R || 6); v *= q.g; pan = q.p; wet = clamp(.05 + q.d / 60, 0, .35); if (v < .02) return 0; } const g = node('createGain', v), L = [], K = o.k ? [o.k].flat() : mood(t); let x = g, at = C.currentTime + .05;
  if (pan && C.createStereoPanner) { const p = C.createStereoPanner(); p.pan.value = pan; g.connect(p); x = p; } x.connect(bus.vox); if (bus.rs) x.connect(node('createGain', wet, bus.rs)); const r = o.rate || 1; for (const k of K) { const c = clip(who, k); if (!c) continue; const s = C.createBufferSource(); s.buffer = b; s.playbackRate.value = r; s.connect(g); s.start(at, c[0] + off, c[1]); L.push({ s, t: at, e: c[2] }); at += c[1] / r + rnd(.16, .32); }
  if (!L.length) return 0; spk.set(id, { g, x, L, r, end: at }); if (!o.at) duck(.55, at - C.currentTime); return at - C.currentTime;
};
SND.unsay = id => { const q = spk.get(id); if (!q) return; spk.delete(id); const t = C.currentTime; if (t < q.end) { q.g.gain.setTargetAtTime(0, t, .03); for (const c of q.L) try { c.s.stop(t + .2); } catch { /* 이미 끝났다 */ } duck(1, .1); } setTimeout(() => q.x.disconnect(), 420); };
/* 지금 입이 벌어진 크기 0~1. 말하고 있지 않으면 null */
SND.lips = id => { const q = spk.get(id); if (!q) return null; const t = C.currentTime; if (t > q.end) { SND.unsay(id); return null; } for (const c of q.L) { const u = (t - c.t) * 25 * q.r, i = u | 0; if (u >= 0 && i < c.e.length) return lerp(+c.e[i], +(c.e[i + 1] ?? 0), u - i) / 9; } return 0; };
/* ── 음악 ── 이름: title village c_사냥터 b_몬스터, 빈 이름은 조용히 */
let want = '', mus = null; const real = n => n === 'calm' ? G.mode === 'title' ? 'title' : G.area ? 'c_' + G.area.id : 'title' : n;
function start(n, v, fade, once) { const b = has(n), s = C.createBufferSource(), g = node('createGain', 0, bus.duck), [a, z] = MUS[n], t = C.currentTime; s.buffer = b; if (z > a) { s.loop = true; s.loopStart = a + off; s.loopEnd = z + off; } s.connect(g); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + fade); s.start(t, seen[n] && !once && /^c_|^village/.test(n) ? Math.max(0, a + off) : off > 0 ? off : 0); seen[n] = 1; const m = { n, s, g, once }; s.onended = () => { g.disconnect(); if (mus === m) { mus = null; if (once) { want = after(); go(); } } }; return m; }
const fadeOut = (m, sec) => { if (!m) return; const t = C.currentTime; m.g.gain.cancelScheduledValues(t); m.g.gain.setTargetAtTime(0, t, sec / 3.2); try { m.s.stop(t + sec * 1.6); } catch { /* 이미 멈췄다 */ } }, after = () => G.mode === 'village' ? 'village' : G.mode === 'title' ? 'title' : G.area && G.mode !== 'load' ? 'c_' + G.area.id : '';
function go() {
  if (!C || !MUS || mus && (mus.n === want || mus.once)) return; const n = want, fight = /^b_/.test(n), from = mus; if (!n) { fadeOut(from, 1.5); mus = null; return; } if (!MUS[n]) return; if (!has(n)) { load(n).then(b => { if (b && want === n) go(); }); if (from && from.n !== n && !fight) { fadeOut(from, 1.5); mus = null; } return; }
  fadeOut(from, fight ? .7 : /^b_/.test(from?.n || '') ? 3.4 : 1.6); mus = start(n, fight ? .56 : /^c_/.test(n) ? .8 : .85, fight ? .06 : from ? 2.6 : 1.1);
}
SND.music = n => { n = real(n); if (n === want) return; want = n; if (mus?.once && n && !/^b_/.test(n)) return; if (mus?.once) { fadeOut(mus, .8); mus = null; } go(); };
/* 한 번만 울리는 마무리: win 토벌, nap 포획, fail 실패. 끝나면 그 자리의 음악으로 돌아간다 */
SND.sting = n => { if (!C || !MUS) return; load(n).then(b => { if (!b || !MUS[n]) return; fadeOut(mus, .7); mus = start(n, .8, .02, 1); want = n; }); };
/* ── 자연의 소리 ── */
const loops = {}; function hum(n, v, pan = 0, k = .5) { let L = loops[n]; if (!L) { if (v < .004) return; if (!has(n)) { load(n); return; } const [a, z] = AMB[n], s = C.createBufferSource(), g = node('createGain', 0, bus.amb), p = C.createStereoPanner ? C.createStereoPanner() : null; s.buffer = has(n); s.loop = true; s.loopStart = a + off; s.loopEnd = z + off; if (p) { s.connect(p); p.connect(g); } else s.connect(g); s.start(0, a + off + Math.random() * (z - a) * .9); L = loops[n] = { s, g, p }; } const t = C.currentTime; L.g.gain.setTargetAtTime(v, t, k); L.p?.pan.setTargetAtTime(pan, t, .1); if (v < .001) { L.z = (L.z || 0) + 1; if (L.z > 40) { L.s.stop(); L.g.disconnect(); delete loops[n]; } } else L.z = 0; }
let tick = 0, wt = null;
/* 가장 가까운 물가 */
function shore() { const A = G.area, L = G.land; wt = null; if (!A || !(L?.water > -50)) return; let b = 1e9; for (const r of [1.5, 4, 7.5, 12, 18]) { for (let i = 0; i < 12; i++) { const a = i * .5236 + r, x = E.x + Math.sin(a) * r, z = E.z + Math.cos(a) * r; if (L.h(x, z) < L.water - .04 && r < b) { b = r; wt = { x, z, d: r }; } } if (wt) break; } }
/* 화면을 그릴 때마다: 배경 소리와 모닥불, 물가, 위태로운 심장 소리 */
SND.frame = dt => {
  if (!C || !AMB || C.state !== 'running' || (tick += dt) < .12) return; tick = 0; ear(); const on = ['field', 'village', 'pose', 'result'].includes(G.mode), id = on && G.area?.id, quiet = G.menu && G.mode === 'field' ? .45 : 1; for (const n in loops) if (/^a_/.test(n) && n !== 'a_' + id) hum(n, 0, 0, .6); if (id && AMB['a_' + id]) hum('a_' + id, 1.5 * quiet, 0, 1);
  let f = 0, p = 0; if (on) for (const q of G.fires || []) { const l = place(q.x, q.y, q.z, 4.2), v = l.g * (q.s || 1); if (v > f) { f = v; p = l.p; } } hum('l_fire', f > .03 ? f * 1.1 * quiet : 0, p, .2); if (on) shore(); const w = on && wt ? place(wt.x, undefined, wt.z, 5) : null; hum('l_water', w ? w.g * (id === 'summer' ? .35 : .8) * quiet : 0, w ? w.p * .7 : 0, .5);
  const h = G.me; if (G.mode === 'field' && h && h.hp > 0 && !G.over && G.stat && h.hp < G.stat.hp * .25 && !G.menu && nowS() - (last.hb || 0) > (h.hp < G.stat.hp * .12 ? .72 : .98)) { last.hb = nowS(); SND.play('heart'); }
};
SND.state = () => ({ state: C?.state, off, want, mus: mus?.n, once: mus?.once, live: live.size, say: [...spk.keys()].length, vox: !!VOX, loops: Object.fromEntries(Object.entries(loops).map(([k, l]) => [k, +l.g.gain.value.toFixed(3)])), buf: [...buf].filter(([, e]) => e.b).map(([k]) => k) });
