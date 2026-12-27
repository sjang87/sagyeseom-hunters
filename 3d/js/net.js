/* 온라인 협동. 각자 자기 사냥꾼을 움직이고, 방장(host)이 몬스터를 움직인다.
   1초에 20번 내 모습을 통째로 보내고, 놓치면 안 되는 일(때림, 부서짐 …)은 상대가 받았다고 할 때까지 함께 보낸다.
   받는 쪽은 0.1초쯤 뒤따라 재생한다: 사이사이를 부드럽게 이을 수 있고, 몬스터가 내리치는 순간과 내가 맞는 순간이 어긋나지 않는다 */
import { G, S, FX, SND, UI, NET, V, clamp, lerp, angDiff, wrap, gdist, dirTo } from './core.js';
import { MON, QMAP, ITEM, EMOTE, ARMOR, WEAPON, SET } from './data.js'; import { SKIN, HAIR, DYE, STYLE, cleanName } from './rules.js';
import { KEYS } from './poses.js'; import { doEv, uidMon, hurtMon, addTail, addFaint, finishQuest, num } from './foe.js'; import { Hunter, MOVES, unsheathe, sheathe, slam } from './hero.js';
import { placeObj, detonate, lob, addTrace, revive } from './fight.js'; import { CLIP } from './anim.js'; import { dressUp, newFoe, questEnd, tunes, fell } from './game.js'; import { hideBroken } from './spell.js'; import { doEmote } from './town.js'; import { topple, shaken, jolt } from './saddle.js'; import { hitAt, isBig, spotOf } from './mount.js'; import { riding } from './body.js';
/* 주고받는 내용이 바뀔 때마다 1씩 올린다. 두 사람의 숫자가 다르면 새로고침하라고 알려 준다 */
export const NETVER = 1;
const BASE = 'sagyeseom-3d-v1-', now = () => performance.now(), later = (ms, v) => new Promise(r => setTimeout(() => r(v), ms)), r2 = v => Math.round(v * 100) / 100, r3 = v => Math.round(v * 1000) / 1000;
const ACTS = ['', 'atk', 'roll', 'charge', 'guard', 'draw', 'shoot', 'rain', 'drink', 'whet', 'gather', 'carve', 'revive', 'throw', 'hurt', 'cover', 'lie', 'ride', 'down', 'emote', 'sit'], MST = ['calm', 'notice', 'fight', 'travel', 'flinch', 'down', 'stun', 'trap', 'zap', 'sleep', 'dizzy', 'blind', 'dead'], BST = ['', 'hop', 'ko'];
const SETS = Object.keys(SET), HK = Object.keys(HAIR), DK = Object.keys(DYE), at = (A, i) => A[clamp(i | 0, 0, A.length - 1)];
/* ── 연결 방법 ── */
const why = e => e.type === 'browser-incompatible' ? '이 브라우저에서는 같이 할 수 없어요. 크롬이나 엣지로 열어 주세요.' : '만남 서버에 연결하지 못했어요. 인터넷을 확인하고 다시 해 보세요.';
const TRANSPORT = {
  /* 클로드 페이지 안에서: 이 페이지를 연, 초대받은 사람끼리. 모두가 한 공간에 있으므로 방 코드가 같은 사람의 소식만 듣는다 */
  async claude(code, host, on) {
    const room = await Promise.race([window.claude.use('room'), later(12000, null)]), who = '이 페이지에 초대받은 클로드 계정으로 로그인해야 같이 할 수 있어요.'; if (!room) throw new Error(who);
    const seen = new Map(), was = new Map(), copy = o => JSON.parse(JSON.stringify(o)), gone = p => { const id = seen.get(p.peer); if (id) { seen.delete(p.peer); on.left(id); } };
    /* 받은 값은 얼어 있어서 베껴 쓴다. 창이 가려지면 알림이 멈추므로 보낼 때마다 직접 훑어보기도 한다 */
    const eat = p => { if (p.sameTab || p.kind !== 'viewer' || was.get(p.peer) === p.presence) return; was.set(p.peer, p.presence); const g = p.presence && p.presence.g3; if (g && typeof g === 'object' && g.c === code) { seen.set(p.peer, String(g.id).slice(0, 16)); on.packet(copy(g)); } else gone(p); };
    let no = ''; const off = room.onPeers(ch => { ch.joined.forEach(eat); ch.updated.forEach(eat); ch.left.forEach(p => { was.delete(p.peer); gone(p); }); }, e => { no = e && e.code || 'lost'; on.lost(); });
    for (let i = 0; i < 90 && !no && !room.connected(); i++) await later(100); if (no || !room.connected()) { off(); throw new Error(no === 'not_granted' ? who : '아직 연결되지 않았어요. 잠시 뒤에 다시 해 보세요.'); }
    return { max: 3700, send: p => { room.presence({ g3: copy({ ...p, c: code }) }).catch(() => { }); room.peers().forEach(eat); }, leave: () => { off(); room.presence({ g3: null }).catch(() => { }); } };
  },
  /* 일반 웹페이지에서: 브라우저끼리 직접 연결 */
  async peer(code, host, on) {
    if (!window.Peer) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = new URL('../lib/peerjs.min.js', import.meta.url); s.onload = ok; s.onerror = () => no(new Error('연결 도구를 불러오지 못했어요.')); document.head.append(s); });
    const opt = NET.peerOpt || {}, conns = new Set(), peer = host ? new Peer(BASE + code, opt) : new Peer(opt);
    await new Promise((ok, no) => { const t = setTimeout(() => no(new Error('만남 서버가 대답하지 않아요. 잠시 뒤에 다시 해 보세요.')), 12000); peer.on('open', () => { clearTimeout(t); ok(); }); peer.on('error', e => { clearTimeout(t); no(new Error(e.type === 'unavailable-id' ? '같은 코드의 방이 이미 있어요. 다시 만들어 주세요.' : why(e))); }); });
    const wire = c => { conns.add(c); c.on('data', d => { if (d && typeof d === 'object') { if (d.full && !host) { NET.full = true; return; } c.pid = String(d.f || d.id).slice(0, 16); on.packet(d); if (host) for (const o of conns) if (o !== c && o.open) o.send(d); } }); const bye = () => { if (conns.delete(c) && c.pid) on.left(c.pid); }; c.on('close', bye); c.on('error', bye); };
    if (host) { peer.on('connection', c => { if (conns.size >= 3) { c.on('open', () => { c.send({ full: 1 }); setTimeout(() => c.close(), 1500); }); return; } wire(c); }); peer.on('disconnected', () => setTimeout(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect(); }, 3000)); }
    else {
      const c = peer.connect(BASE + code, { reliable: false, serialization: 'json' });
      await new Promise((ok, no) => { const t = setTimeout(() => no(new Error('방을 찾았지만 연결되지 않았어요. 다른 인터넷(휴대폰 핫스팟 등)으로 바꿔 보세요.')), 15000); c.on('open', () => { clearTimeout(t); ok(); }); peer.on('error', e => { clearTimeout(t); no(new Error(e.type === 'peer-unavailable' ? '그 코드의 방이 없어요. 코드를 다시 확인해 주세요.' : why(e))); }); });
      wire(c); c.on('close', () => on.lost());
    }
    return { max: 12000, send: p => { for (const c of conns) if (c.open) try { c.send(p); } catch { /* 다음 번에 다시 보낸다 */ } }, leave: () => { conns.forEach(c => c.close()); peer.destroy(); } };
  },
  /* 같은 컴퓨터의 두 창 (시험용) */
  async tabs(code, host, on) {
    const b = new BroadcastChannel('sagye3-' + code); b.onmessage = e => { if (e.data.bye) on.left(e.data.bye); else on.packet(e.data); };
    return { max: 3700, send: p => b.postMessage(JSON.parse(JSON.stringify(p))), leave: () => { b.postMessage({ bye: NET.id }); b.close(); } };
  },
};
/* 몬스터에게 일어난 일은 방장만 알릴 수 있다. DELAY 에 있는 일은 그 모습이 화면에 나올 때 맞춰 일으킨다 */
const HOSTEV = new Set(['T', 'S', 'H', 'h_', 'J', 'P', 'Y', 'L', 'A', 'W', 'V', 'R', 'F', 'B', 'C', 'D', 'M', 'Z']), DELAY = new Set([...HOSTEV, 'ar', 'ra', 'pl', 'th', 'em', 'hf', 'dt', 'ox', 'tc', 'rd', 'rf', 'ro']);
/* 한참 지나서 도착하면 그냥 넘기는 일: 이미 끝난 공격과 소리 */
const PAST = new Set(['T', 'S', 'H', 'h_', 'J', 'P', 'Y', 'L', 'A', 'W', 'V', 'R', 'F', 'ar', 'ra', 'th', 'em', 'hf']);
Object.assign(NET, {
  on: false, host: true, code: '', id: 'u' + Math.random().toString(36).slice(2, 10), t: null, peers: new Map(), seq: 0, out: [], timer: 0, kind: '', pk: 0, sentAt: 0, last: '', quest: '', live: false,
  which() { return NET.force || (window.claude && window.claude.use ? 'claude' : /^(https?|file):/.test(location.protocol) ? 'peer' : 'tabs'); },
  async open(code, host) {
    NET.close(); NET.kind = NET.which(); NET.host = host; NET.code = code; NET.out = []; NET.odd = NET.full = false; NET.peers.clear();
    try { NET.t = await TRANSPORT[NET.kind](code, host, { packet: recv, left: id => drop(id), lost }); } catch (e) { NET.host = true; NET.code = ''; throw e; }
    NET.on = true; NET.last = host ? '' : code; NET.timer = setInterval(send, 50);
    if (!host) { const t0 = Date.now(); while (!NET.peers.size && !NET.odd && !NET.full && Date.now() - t0 < 9000) await later(200); if (NET.full) { NET.close(); throw new Error('방이 가득 찼어요. 한 방에는 네 명까지 들어갈 수 있어요.'); } if (NET.odd && !NET.peers.size) { NET.close(); throw new Error('친구와 게임 버전이 달라요. 두 사람 모두 페이지를 새로고침한 뒤 다시 만나요.'); } if (![...NET.peers.values()].some(p => p.host)) { NET.close(); throw new Error('그 코드의 방을 찾지 못했어요. 방장이 방을 열어 두었는지 확인해 주세요.'); } }
  },
  close() { if (NET.timer) clearInterval(NET.timer); NET.timer = 0; if (NET.t) try { NET.t.leave(); } catch { /* 이미 닫힘 */ } NET.t = null; const was = NET.on; NET.on = false; NET.host = true; NET.code = ''; NET.quest = ''; NET.live = false; for (const id of [...NET.peers.keys()]) drop(id, true); if (was) change(); },
  /* 꼭 전달돼야 하는 일 */
  ev(e) { if (!NET.on || !NET.peers.size) return; if (e[0] === 'h' && e.length < 4) e = ['h_', ...e.slice(1)]; NET.out.push([++NET.seq, Math.round(now()), e.map(v => typeof v === 'number' ? r3(v) : v)]); if (NET.out.length > 240) NET.out.splice(0, NET.out.length - 240); },
  send,
});
function send() {
  if (!NET.on || !NET.t) return; const t = now(), d = Date.now(); if (t - NET.sentAt < 38) return; const gap = t - NET.sentAt; NET.sentAt = t;
  /* 내 화면이 잠깐 멈춰 있었으면(불러오는 중 등) 그동안은 친구가 조용했던 것이 아니다. 불러오는 친구는 오래 기다려 준다 */
  if (gap > 1200) for (const p of NET.peers.values()) p.last += gap; for (const [id, p] of NET.peers) if (d - p.last > (p.busy ? 75000 : 22000)) drop(id); if (!NET.t) return;
  const ps = [...NET.peers.values()], min = ps.length ? Math.min(...ps.map(p => p.acked)) : NET.seq; NET.out = NET.out.filter(e => e[0] > min && t - e[1] < 30000);
  const pkt = { v: NETVER, k: ++NET.pk, id: NET.id, h: NET.host ? 1 : 0, q: NET.seq, tm: Math.round(t), a: {}, s: packMe(), e: [] }; for (const [id, p] of NET.peers) pkt.a[id] = [p.seen, p.tm]; if (NET.host) pkt.w = packWorld();
  let size = JSON.stringify(pkt).length; for (const o of NET.out) { const n = JSON.stringify(o).length + 2; if (size + n > NET.t.max) break; size += n; pkt.e.push(o); }
  NET.t.send(pkt);
}
function recv(p) {
  if (!p || p.id === NET.id || typeof p.id !== 'string') return; if (p.v !== NETVER) { if (!NET.odd && NET.on && NET.host) UI.toast('친구의 게임 버전이 달라요. 두 사람 모두 새로고침해 주세요.', 'bad'); NET.odd = true; return; } const id = p.id.slice(0, 16); let r = NET.peers.get(id);
  if (!r) { if (NET.peers.size >= 3) return; r = { id, host: !!p.h, seen: +p.q || 0, acked: NET.seq, last: 0, k: 0, tm: 0, ping: 0, buf: [], q: [], lag: 100, jit: 12, fresh: 1 }; NET.peers.set(id, r); }
  r.last = Date.now(); if (!((+p.k || 0) > r.k)) return; /* 뒤늦게 온 옛 소식 */ r.k = +p.k; r.host = !!p.h; const t = num(p.tm, 0, 1e10), n = now(), a = p.a && p.a[NET.id]; r.tm = t;
  if (Array.isArray(a)) { r.acked = Math.max(r.acked, +a[0] || 0); const d = n - (+a[1] || 0); if (d >= 0 && d < 5000) r.ping = r.ping ? r.ping * .9 + d * .1 : d; }
  /* 상대 시계와 내 시계의 차이. 가장 빨리 도착한 소식을 기준으로 삼고, 들쭉날쭉한 만큼 조금 더 뒤따라간다 */
  const d = n - t; if (r.off === undefined || d < r.off || d - r.off > 1500) r.off = d; else r.off += (d - r.off) * .01; r.jit += (Math.min(d - r.off, 200) - r.jit) * .05; r.lag += (clamp(72 + r.jit * 2.4, 80, 260) - r.lag) * .04;
  const o = tidy(p.s); o.t = t; o.w = r.host && !NET.host ? tidyW(p.w) : null; r.buf.push(o); if (r.buf.length > 60) r.buf.splice(0, r.buf.length - 60); if (o.w) { NET.quest = o.w.q ? o.w.q.id : ''; NET.live = !!o.w.q && !o.w.q.over; }
  let P = G.pals.get(id); if (!P) { P = new Hunter({ id, map: '', name: o.n }); P.fresh = 1; G.pals.set(id, P); } P.name = o.n; P.map = o.m; r.busy = !o.m;
  if (Array.isArray(p.e)) for (const x of p.e) { if (!Array.isArray(x) || !(x[0] > r.seen)) continue; r.seen = x[0]; const e = x[2]; if (!Array.isArray(e)) continue; if (DELAY.has(e[0]) && r.q.length < 500) r.q.push([num(x[1], 0, 1e10), e]); else run(r, e); }
  if (r.fresh) { r.fresh = 0; change(r); } if (!live()) flush(r);
}
const run = (r, e) => { try { event(r, e); } catch (err) { console.warn('net event', err); } }, live = () => ['field', 'village', 'pose', 'result'].includes(G.mode), flush = r => { for (const [, e] of r.q.splice(0)) run(r, e); };
function drop(id, quiet) { const r = NET.peers.get(id); if (!r) return; const P = G.pals.get(id); NET.peers.delete(id); G.pals.delete(id); P?.shown?.root.removeFromParent(); if (P) P.lookN = -1; if (!quiet) { if (r.host && !NET.host) lost(); else change(null, P || {}); } }
function lost() { if (!NET.on) return; const guest = !NET.host; NET.close(); if (guest) hostLost(); else UI.toast('방 연결이 끊겼어요. 방을 다시 만들어 주세요.', 'bad'); }
function change(r, left) { if (left) UI.toast((left.name || '친구') + '님이 나갔어요.'); if (r) NET.ev(['hi']); UI.net(); }
/* ── 보내는 내용 ── */
const PAR = { atk: 'mn', emote: 'emo', gather: 'gt', drink: 'itm', throw: 'itm', hurt: 'hk', ride: 'rk' };
function packMe() {
  const h = G.me, v = S.v; if (!h || !v || !h.map || ['title', 'boot', 'load'].includes(G.mode)) return { n: v ? v.name : '', m: '' };
  const l = v.look, e = v.equip, b = G.bean, st = p => SETS.indexOf(ARMOR[e[p]].set);
  return {
    n: v.name, m: h.map, p: [r2(h.x), r2(h.z), r2(h.y), r2(h.up || 0), r2(h.ry), r2(h.aim), r2(h.pit), ACTS.indexOf(h.act), h.actN % 9973, h.at % 1e5, Math.min(h.ad, 1e5), h.lv, Math.ceil(h.hp), G.stat.hp, (h.drawn ? 1 : 0) | (h.tired ? 2 : 0) | (h.zeal > 0 ? 4 : 0) | (h.happy > 0 ? 8 : 0) | (h.limpK > 0 ? 16 : 0)], a: h[PAR[h.act]] || '',
    w: e.w, l: [l.body === 'm' ? 1 : 0, l.style, HK.indexOf(l.hair), +l.skin, DK.indexOf(l.scarf), v.opt.hat ? st('head') : -1, st('body'), st('arm'), st('leg')], b: b ? [r2(b.x), r2(b.z), r2(b.up || 0), r2(b.ry), BST.indexOf(b.st), b.sT, b.say, b.joy] : 0,
  };
}
function packWorld() {
  const q = G.q, w = { mp: G.me && !['title', 'boot', 'load'].includes(G.mode) ? G.me.map : '' }; if (!q || G.mode === 'load' || G.mode === 'village') return w; w.q = [q.id, q.faints, q.left, q.idx, G.over ? 1 : 0, q.n, q.tr]; if (G.tails.length) w.l = G.tails.map(t => [t.uid, t.kind, r2(t.x), r2(t.z), r2(t.a || 0), r2(t.s || 1), Math.min(999, t.t)]);
  w.m = G.mons.map(m => [m.uid, m.kind, r2(m.x), r2(m.z), r2(m.up), r3(m.ry), MST.indexOf(m.st), Math.max(0, Math.ceil(m.hp)), m.max, (m.rage > 0 ? 1 : 0) | (m.tired > 0 ? 2 : 0) | (m.pois > 0 ? 4 : 0) | (m.limp ? 8 : 0) | (m.hard ? 16 : 0) | (m.cap ? 32 : 0) | (m.low ? 64 : 0) | (m.sev ? 128 : 0), Object.keys(MON[m.kind].parts).map(k => m.brk[k] ? 1 : 0).join(''), r2(m.fade ?? 1), r3(m.scale), m.phase, m.n || 1, r3(m.spin), r3(m.spv), m.dk ?? 0, r2(m.tiltF || 0), m.st === 'dead' ? 0 : KEYS.map(k => r2(m.p[k]))]); return w;
}
/* ── 받은 내용 다듬기 ── 다른 사람이 보낸 값은 믿지 않고 범위 안으로 맞춘다 */
const isMon = k => typeof k === 'string' && Object.hasOwn(MON, k), mapOk = m => /^[a-z]{1,12}$/.test(m) ? m : '';
function tidy(s) {
  if (!s || typeof s !== 'object') return { n: '사냥꾼', m: '' }; const o = { n: cleanName(s.n), m: mapOk(s.m) }; if (!Array.isArray(s.p) || !Array.isArray(s.l)) return o; const q = s.p.map(v => num(v));
  o.p = { x: q[0], z: q[1], y: q[2], up: clamp(q[3], 0, 12), ry: wrap(q[4]), aim: wrap(q[5]), pit: clamp(q[6], -1.6, 1.6), act: at(ACTS, q[7]), n: q[8], at: clamp(q[9], 0, 1e5), ad: clamp(q[10], 0, 1e5), lv: clamp(q[11] | 0, 0, 3), hp: q[12], hm: Math.max(1, q[13]), f: q[14] | 0, a: String(s.a || '').slice(0, 12) };
  const w = typeof s.w === 'string' && Object.hasOwn(WEAPON, s.w) ? WEAPON[s.w] : WEAPON.sword_w1, l = s.l.map(v => num(v, -1, 60)), id = l[0] ? 'm' : 'f', st = i => l[i] < 0 ? '' : at(SETS, l[i]);
  o.key = [s.w, ...l].join(); o.look = { id, hair: at(STYLE[id], l[1]), hc: HAIR[at(HK, l[2])][1], tone: SKIN[clamp(l[3] | 0, 1, 3)].t, dye: DYE[at(DK, l[4])][1], hat: st(5), coat: st(6) || 'start', glove: st(7) || 'start', shoe: st(8) || 'start', wt: w.t, node: w.node };
  if (Array.isArray(s.b)) { const b = s.b.map(v => num(v)); o.b = { x: b[0], z: b[1], up: clamp(b[2], 0, 6), ry: wrap(b[3]), st: at(BST, b[4]), sT: clamp(b[5], 0, 999), say: b[6], joy: b[7] }; } return o;
}
function tidyW(w) {
  if (!w || typeof w !== 'object') return null; const o = { mp: mapOk(w.mp), q: null, l: [], m: [] }; if (Array.isArray(w.q) && Object.hasOwn(QMAP, w.q[0])) o.q = { id: w.q[0], faints: num(w.q[1], 0, 9), left: num(w.q[2], 0, 1e6), idx: num(w.q[3], 0, 9), over: !!w.q[4], n: num(w.q[5], 0, 99), tr: num(w.q[6], 0, 9) };
  if (Array.isArray(w.l)) for (const a of w.l.slice(0, 6)) if (Array.isArray(a) && isMon(a[1])) o.l.push({ uid: num(a[0], 0, 1e9), kind: a[1], x: num(a[2]), z: num(a[3]), a: num(a[4], -9, 9), s: num(a[5], .5, 2), t: num(a[6], 0, 999) });
  if (Array.isArray(w.m)) for (const a of w.m.slice(0, 6)) if (Array.isArray(a) && isMon(a[1])) { const f = num(a[9], 0, 1023) | 0, P = Array.isArray(a[19]) ? KEYS.map((_, i) => num(a[19][i], -60, 60)) : null; o.m.push({ uid: num(a[0], 0, 1e9), kind: a[1], x: num(a[2]), z: num(a[3]), up: num(a[4], 0, 60), ry: wrap(num(a[5], -9, 9)), st: at(MST, num(a[6])), hp: num(a[7], 0, 1e7), max: num(a[8], 1, 1e7), f, brk: String(a[10]).slice(0, 8), fade: num(a[11], 0, 1), sc: num(a[12], .5, 2), phase: num(a[13], 0, 3) | 0, n: num(a[14], 1, 4) | 0, spin: num(a[15], -1e5, 1e5), spv: num(a[16], -3, 3), dk: num(a[17], 0, 1e6), tilt: num(a[18], -2, 2), P }); }
  return o;
}
/* ── 뒤따라 재생하기 ── 지금 보여 줄 때의 앞뒤 두 소식과 그 사이 어디쯤인지 */
function clockTick(r) {
  const L = r.buf; if (!L.length) return false; const to = now() - r.off - r.lag, e = to - r.clk; r.clk = Math.abs(e) < 400 ? r.clk + 1000 / 60 + clamp(e * .06, -8, 8) : to; while (L.length > 2 && L[1].t <= r.clk) L.shift();
  r.A = L[0]; r.B = L[1] || L[0]; const g = r.B.t - r.A.t; r.u = g > 0 ? clamp((r.clk - r.A.t) / g) : 0; if (r.u >= 1) r.A = r.B; while (r.q.length && r.q[0][0] <= r.clk) { const [at, e] = r.q.shift(); if (r.clk - at < 2500 || !PAST.has(e[0])) run(r, e); } if (r.q.length && r.q[0][0] - r.clk > 1500) flush(r); return true;
}
const la = (a, b, k) => wrap(a + angDiff(a, b) * k);
/* 매 순간: 친구들과 방장의 몬스터를 옮긴다. step 이 부른다 */
UI.pals = () => {
  if (!NET.on) return; const h = G.me;
  for (const r of NET.peers.values()) { if (!clockTick(r)) continue; const p = G.pals.get(r.id); if (p) pal(r, p); if (r.host && !NET.host) world(r); }
  /* 가만히 서 있는데 친구와 자리가 겹치면 옆으로 조금 비켜선다 */
  if (h && h.act === '' && h.vs < .3 && G.area) for (const p of G.pals.values()) { if (p.map !== h.map || p.down || !p.body) continue; const d = gdist(p, h); if (d < .62) { const a = d > .05 ? dirTo(p, h) : NET.id < p.id ? 1 : 4; G.area.move(h, Math.sin(a) * .02, Math.cos(a) * .02, .38); } }
};
function pal(r, p) {
  const A = r.A, B = r.B, a = A.p, b = B.p || a; if (!a) return; const k = A === B ? 0 : r.u, n = k > .5 ? B : A; p.hp = n.p ? n.p.hp : a.hp; p.hpMax = a.hm; if (A.key !== p.lk) { p.lk = A.key; p.wantT = A.look; } if (p.wantT && G.land) { const o = p.wantT; p.wantT = null; p.dyeC = o.dye; dressUp(p, o).catch(e => console.warn('pal', e)); }
  if (p.map !== G.me?.map || !G.area) { p.fresh = 1; return; } const far = Math.hypot(b.x - a.x, b.z - a.z) > 5, q = far ? (k > .5 ? b : a) : null, x = q ? q.x : lerp(a.x, b.x, k), z = q ? q.z : lerp(a.z, b.z, k), y = q ? q.y : lerp(a.y, b.y, k), jump = p.fresh || Math.hypot(x - p.x, z - p.z) > 3.5;
  p.px = p.x; p.py = p.y; p.pz = p.z; if (jump) { p.fresh = 0; p.px = x; p.py = y; p.pz = z; p.vx = p.vz = 0; if (p.lag) p.lag.fresh = 2; } else { p.vx += ((x - p.x) * 60 - p.vx) * .35; p.vz += ((z - p.z) * 60 - p.vz) * .35; if (Math.hypot(p.vx, p.vz) < .08) p.vx = p.vz = 0; } p.x = x; p.y = y; p.z = z; p.up = lerp(a.up, b.up, k); p.ry = la(a.ry, b.ry, k); if (jump) p.ryv = p.ry; p.aim = la(a.aim, b.aim, k); p.pit = lerp(a.pit, b.pit, k); p.t++;
  const at0 = p.at, was = p.act, mb = k > 0 && b.n === a.n; if (a.n !== p.rn || a.act !== p.act) { p.rn = a.n; begin(p, a); } p.at = mb ? lerp(a.at, b.at, k) : a.at + (A === B ? Math.min(20, (r.clk - A.t) * .06) : Math.max(0, r.clk - A.t) * .06); p.ad = a.ad; p.down = p.act === 'down' ? 1 : 0; p.tired = a.f & 2 ? 1 : 0; p.zeal = a.f & 4 ? 9 : 0; p.happy = a.f & 8 ? 9 : 0; p.limpK = a.f & 16 ? 1 : 0; p.strafeT = 0;
  if (!!(a.f & 1) !== p.drawn && p.body) { if (a.f & 1) unsheathe(p); else sheathe(p); } if (p.say && --p.say.t <= 0) p.say = null; p.wet = clamp((G.land.water - y) / .5) * (G.land.water > -50 ? 1 : 0); p.seat = p.act === 'sit' ? p : null; if (p.act === 'ride') rideAs(p, n.p?.act === 'ride' ? n.p.a : a.a);
  if (a.lv > p.lv && (p.act === 'charge' || p.act === 'draw')) { p.lvT = p.at; if (p.act === 'charge' || a.lv > 1) { FX.charge(p, a.lv); SND.play('charge' + a.lv, p); } } p.lv = a.lv; const m = G.fightM; p.lookAt = m?.aimPt && m.st !== 'dead' && gdist(m, p) < 24 ? m.aimPt(p.lk3 ||= V()) : null; acts(p, was === p.act && p.at >= at0 ? at0 : -1);
  if (A.b) { const c = A.b, d = B.b || c, e = p.bean ||= { owner: p, x: c.x, z: c.z, y: 0, walk: 0, v: 0, sq: 0, sqv: 0, life: 0, st: '', sT: 0, say: 0, joy: 0, cd: 0 }, bx = lerp(c.x, d.x, k), bz = lerp(c.z, d.z, k), v = Math.hypot(bx - e.x, bz - e.z) * 60, hop = Math.abs(d.x - c.x) + Math.abs(d.z - c.z) > 4 || v > 200; e.px = hop ? bx : e.x; e.pz = hop ? bz : e.z; e.x = bx; e.z = bz; if (!hop) { e.v += (v - e.v) * .25; e.walk += v / 60; } e.up = lerp(c.up, d.up, k); e.ry = la(c.ry, d.ry, k); e.y = G.area.h(bx, bz); if (c.st !== e.st) { if (e.st === 'hop') e.sqv = -7; e.st = c.st; } e.sT = Math.max(0, c.sT - (r.clk - A.t) * .06); e.say = c.say; e.joy = c.joy; e.life += 1 / 60; e.sqv += (-e.sq * 260 - e.sqv * 12) / 60; e.sq += e.sqv / 60; }
}
/* 친구가 등에 올라타 찌르는 모습: 단계와 찌른 수를 받아 그대로 따라 한다 */
const RP = V(), RN = V(); function rideAs(p, s) {
  const k = s && 'jswfgox'.includes(s[0]) ? s[0] : 'j', n = clamp(parseInt(s.slice(1)) | 0, 0, 99), m = p.rm ||= riding(p); if (k !== p.rp) {
    const was = p.rp; p.rp = k; p.rp0 = p.at; if (k === 's') SND.play('land', p); if (k === 'f') SND.play('charge3', p); if (k === 'x') SND.play('hurt', p); if (k === 'o') SND.play('roll', p);
    if (m?.X.seat && k === 'g') { m.spot(2, RP, RN); SND.play('impale', p); SND.play('cry', m); FX.impale(m, RP, RN, p.wt); jolt(m, 3); if (gdist(p, G.me) < 25) G.cam.shake(.5); } if (m?.X.seat && was === 'g' && k === 'o') { m.spot(2, RP, RN); SND.play('stab2', p); FX.rip(m, RP, RN); }
  } if (n > p.rn) p.rb = p.at; p.rn = n;
}
/* 새 동작 시작 */
function begin(p, a) {
  const o = { at: a.at }; if (a.act === 'atk') { const M = MOVES[p.wt] || MOVES.sword; o.mn = Object.hasOwn(M, a.a) ? a.a : 'a1'; o.m = M[o.mn]; p.atkN++; if (!p.drawn && p.body) unsheathe(p); } if (a.act === 'emote') { o.emo = Object.hasOwn(CLIP, a.a) ? a.a : 'hi'; o.eT0 = 0; } if (a.act === 'gather') o.gt = a.a; if (a.act === 'drink' || a.act === 'throw') o.itm = Object.hasOwn(ITEM, a.a) ? a.a : 'potion'; if (a.act === 'hurt') o.hk = a.a; if (a.act === 'ride') Object.assign(o, { rp: 'j', rp0: 0, rn: 0, rb: -99, rm: null }); p.start(a.act, a.ad, o); if (a.act !== 'charge' && a.act !== 'draw') p.lv = a.lv;
}
/* 친구의 동작에 딸린 소리와 먼지. t0 에서 지금까지 지나온 때를 본다 */
function acts(p, t0) {
  const t = p.at, on = n => t0 < n && t >= n, sx = Math.sin(p.ry), sz = Math.cos(p.ry); if (gdist(p, G.me) > 45) return;
  switch (p.act) {
    case 'atk': { const m = p.m; if (!m) break; if (on(m.w - 1)) { SND.play(m.snd, p); FX.swish(p, m); } if (m.slam && on(m.w + Math.round(m.a * .55))) slam(p, m); break; }
    case 'roll': if (on(1)) SND.play('roll', p); if (on(1) || on(8) || on(14)) FX.dust(p.x, p.y, p.z, 3); break;
    case 'drink': if (on(1)) SND.play('drink', p); break; case 'down': if (on(1)) SND.play('faint', p); break; case 'lie': if (on(17)) { SND.play('land', p); FX.dust(p.x, p.y, p.z, 7); } break;
    case 'whet': for (let i = 23; i < 200; i += 15) if (on(i)) { SND.play('whet', p); FX.sparks(p.x + sx * .45, p.y + .55, p.z + sz * .45, 6, '#ffd98a'); } break;
    case 'gather': for (let i = 9; i < 80; i += 16) if (on(i) && p.gt !== 'x') SND.play(p.gt === 'ore' ? 'mine' : 'rustle', p); break;
    case 'ride': { const m = p.rm, h = hitAt(p.rn); if (m?.X.seat && p.rn && t0 >= 0 && t0 - p.rb < h && t - p.rb >= h) { const b = isBig(p.rn), k = spotOf(p.rn); m.spot(k, RP, RN); FX.stab(m, k, RP, RN, b ? 1 : 0, clamp(p.rn / 20)); SND.play(b ? 'stab2' : 'stab', { x: RP.x, y: RP.y, z: RP.z, vol: .7 }); if (b) SND.play('cry', m); jolt(m, b ? 1.5 : .8); } break; }
    case 'carve': for (let i = 9; i < 200; i += 15) if (on(i)) { SND.play('carve', p); FX.sparks(p.x + sx * .7, p.y + .4, p.z + sz * .7, 5, '#e8d8ff'); } break;
  }
}
/* 방장의 소식으로 몬스터를 맞춘다 */
function world(r) {
  const w = r.A.w, v = r.B.w || w, q = G.q; if (!w || !q || !['field', 'pose', 'result'].includes(G.mode) || w.q?.id !== q.id) return; const o = w.q;
  if (!G.over) { q.faints = o.faints; if (Math.abs(q.left - o.left) > 90) q.left = o.left; if (q.idx !== o.idx) { q.idx = o.idx; tunes(); } q.n = Math.max(q.n, o.n); q.tr = Math.max(q.tr, o.tr); }
  /* 나중에 온 사람에게도 잘린 꼬리가 보이게 */ for (const t of w.l) if (t.t > 90 && !G.tails.some(x => x.uid === t.uid)) addTail({ ...t, t: 900 });
  for (const e of w.m) {
    let m = uidMon(e.uid); if (!m) { if (G.over) continue; m = make(e); if (!m) continue; } if (!m.remote) continue; const f = v.m.find(x => x.uid === e.uid) || e, far = Math.hypot(f.x - e.x, f.z - e.z) > 7, k = far ? (r.u > .5 ? 1 : 0) : r.u, N = m.net ||= { P: new Float32Array(KEYS.length) };
    N.x = lerp(e.x, f.x, k); N.z = lerp(e.z, f.z, k); N.up = lerp(e.up, f.up, k); N.ry = la(e.ry, f.ry, k); N.spin = lerp(e.spin, f.spin, k); N.spv = e.spv; N.fade = lerp(e.fade, f.fade, k); N.tilt = lerp(e.tilt, f.tilt, k); N.on = !!e.P; if (e.P) { const P = f.P || e.P; for (let i = 0; i < KEYS.length; i++) N.P[i] = lerp(e.P[i], P[i], k); }
    if (m.st === 'dead') continue; if (e.st === 'dead') { if (++m.miss > 100) gone(m, e); continue; } m.miss = 0; if (m.st !== e.st) { m.st = e.st; if (e.st === 'down') m.rode = 0; } m.hp = e.hp; m.max = e.max; m.rage = e.f & 1 ? 9 : 0; m.tired = e.f & 2 ? 9 : 0; m.pois = e.f & 4 ? 9 : 0; m.limp = e.f & 8 ? 1 : 0; m.phase = Math.max(m.phase, e.phase); m.n = e.n;
  }
}
/* 방장에게만 있던 몬스터를 내 화면에도 세운다. 늦게 왔으면 이미 부서진 곳도 그대로 */
function make(e) {
  const m = newFoe(e.kind, { hard: e.f & 16 ? 1 : 0, mul: G.q.def.mul, n: e.n, scale: e.sc }); if (!m) return null; m.uid = e.uid; m.remote = 1; m.miss = 0; m.up = e.up; m.put(e.x, e.z, e.ry); m.st = e.st === 'dead' ? 'fight' : e.st; m.hp = e.hp; m.max = e.max; m.phase = e.phase; if (e.P) KEYS.forEach((k, i) => m.P[k].set(e.P[i])); G.mons.push(m); tunes();
  Object.keys(MON[m.kind].parts).forEach((k, i) => { if (e.brk[i] === '1') m.brk[k] = 1; }); hideBroken(m); if (e.f & 128) m.sev = true; if (m.st !== 'calm') m.met = 1; if (e.st === 'dead') gone(m, e); return m;
}
/* 쓰러지는 순간을 못 봤을 때: 이미 쓰러진 모습으로 */
function gone(m, e) { m.st = 'dead'; m.cap = e.f & 32 ? 1 : 0; m.low = e.f & 64 ? 1 : 0; m.nc = m.cap ? 0 : 1; m.cv = m.cap ? 0 : 3; m.dk = 999; m.solid = 1; m.hot = m.jet = null; for (const k of KEYS) m.P[k].set(0); if (m.cap) FX.capture(m); else m.P.dead.set(1); }
/* ── 받은 일 ── */
function event(r, e) {
  const p = G.pals.get(r.id), N = i => num(e[i]), t = e[0], who = p ? p.name : '친구', same = p && G.me && p.map === G.me.map;
  if (HOSTEV.has(t)) { if (!r.host || NET.host || !same) return; if (t === 'h_') e = ['h', e[1]]; if (t === 'D') { const m = uidMon(e[1]); if (!m || m.st === 'dead') return; m.act = null; m.unball(); m.jet = null; m.to(); m.hp = 0; m.rage = m.tired = m.pois = 0; m.fade = 1; } if (t === 'B') { const m = uidMon(e[1]); if (!m || m.brk[e[2]]) return; } if (t === 'C') { const m = uidMon(e[1]); if (!m || m.sev) return; } doEv(e.slice(0, 13)); return; }
  if (t === 'go') { if (r.host && Object.hasOwn(QMAP, e[1])) UI.joinHunt(e[1], who); return; } if (t === 'ask') { if (NET.host && Object.hasOwn(QMAP, e[1]) && G.mode === 'village') UI.asked(e[1], who); return; } if (t === 'hi') { UI.toast(`${who}님이 들어왔어요!`, 'good'); SND.play('hi'); return; } if (t === 'em' && p) { if (same) doEmote(p, num(e[1], 0, EMOTE.length - 1) | 0); return; }
  if (!same || !live()) return;
  switch (t) {
    case 'h': { const m = uidMon(e[1]); if (!m || m.st === 'dead') break; const x = N(10), y = N(11), z = N(12), d = num(e[3], 0, 9000) | 0; m.flash = 3; FX.num(x, y + .3, z, d, { c: '#bfe6ff' }); if (gdist(m, G.me) < 40) FX.hit(x, y, z, { kind: ['cut', 'blunt', 'pierce'][N(5) | 0], shot: 1, m: m.kind }); if (NET.host) hurtMon(m, String(e[2]), e[3], e[4], num(e[5], 0, 2), e[6], e[7], e[8], e[9] ? 1 : 0, x, y, z, r.id); break; }
    case 'ar': { const a0 = N(3), pit = num(e[4], -1.6, 1.6), n = num(e[5], 1, 4) | 0, lv = num(e[6], 1, 3) | 0, V0 = 64 + lv * 6, c = Math.cos(pit), ey = G.area.h(N(1), N(2)) + 1.36; for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * .042; G.shots.push({ k: 'arrow', own: 2, x: N(1) + Math.sin(a) * .7, y: ey + Math.sin(pit) * .7, z: N(2) + Math.cos(a) * .7, vx: Math.sin(a) * c * V0, vy: Math.sin(pit) * V0 + .8, vz: Math.cos(a) * c * V0, g: 6, t: 0, life: 40, lv, d: 0 }); } SND.play('shoot', p); FX.twang(p, lv); break; }
    case 'ra': { const x = N(1), z = N(2); G.areas.push({ k: 'rain', x, z, y: G.area.h(x, z), r: 2.7, t: 0, life: 118 }); FX.volley(p); SND.play('shoot', p); break; }
    case 'pl': if (Object.hasOwn(ITEM, e[2]) && ITEM[e[2]].use === 'place' && G.objs.length < 60) placeObj({ id: String(e[1]).slice(0, 24), k: e[2], x: N(3), z: N(4) }, 0); break;
    case 'th': if (Object.hasOwn(ITEM, e[1]) && ITEM[e[1]].use === 'throw') { lob({ k: e[1], x0: N(2) + Math.sin(p.aim) * .5, y0: G.area.h(N(2), N(3)) + 1.7, z0: N(3) + Math.cos(p.aim) * .5, x1: N(4), z1: N(5), d: 26, h: 2.4 }); SND.play('swing', p); } break;
    case 'dt': { const o = G.objs.find(o => o.id === e[1]); if (o) detonate(o, 0); break; } case 'ox': { const o = G.objs.find(o => o.id === e[1]); if (o && r.host) o.dead = 1; break; }
    case 'tc': { const o = G.area.traces?.find(o => o.id === e[1]); if (o && !o.got) { o.got = 1; addTrace(o); } break; } case 'rd': { const m = uidMon(e[1]); if (m) { m.rode = 1; m.rcd = 1200; if (NET.host) m.sT = Math.max(m.sT, 60); } break; } case 'rf': { const m = uidMon(e[1]); if (m) topple(m); break; } case 'ro': { const m = uidMon(e[1]); if (m) shaken(m); break; }
    case 'rv': if (e[1] === NET.id) revive(); else { const o = G.pals.get(e[1]); if (o) FX.healed(o); } break;
    case 'hf': if (e[1] === NET.id && G.me.act === '') { const h = G.me; h.ry = dirTo(h, p); h.start('emote', 50, { emo: 'clap', eT0: 0 }); FX.word((h.x + p.x) / 2, h.y + 2.2, (h.z + p.z) / 2, '짝!', '#ffe45e', 1); FX.sparks((h.x + p.x) / 2, h.y + 1.6, (h.z + p.z) / 2, 18, '#ffd0de'); SND.play('hi', h); } break;
    case 'fa': if (NET.host) addFaint(who); break; case 'ft': if (r.host && G.q && !G.over) { G.q.faints = num(e[1], 0, 9); fell(cleanName(e[2]), G.q.faints); } break;
    case 'qe': if (r.host) questEnd(!!e[1], String(e[2] || '').slice(0, 8)); break; case 'gt': if (NET.host && G.q?.def.type === 'gather' && !G.over) { G.q.n += num(e[1], 0, 5); if (G.q.n >= G.q.def.need[1]) finishQuest(true); } break;
  }
}
/* 방장이 사라지면 몬스터를 내가 이어받아 혼자 계속할 수 있게 한다 */
function hostLost() {
  UI.toast('방장과 연결이 끊겼어요. 지금부터는 혼자 이어서 할 수 있어요.', 'bad'); const q = G.q; UI.net(); if (G.mode !== 'field' || !q) return;
  for (const m of G.mons) if (m.remote) { m.remote = 0; m.net = null; m.act = m.hot = m.jet = null; m.flMax = m.max * .085; m.legMax = m.max * .055; m.room = Math.max(0, G.area.roomAt(m.x, m.z)); m.rage = m.tired = m.pois = 0; if (m.st !== 'dead') { m.unball(); m.fade = 1; m.limp = 0; m.st = 'fight'; m.sT = 0; m.cool = 90; m.to(); } }
  if (!G.over && q.def.mon.length && !G.mons.some(m => m.st !== 'dead')) { q.idx = Math.max(q.idx, G.calmed.length); if (q.idx >= q.def.mon.length) { if (!(q.end > 0)) finishQuest(true); } else if (!q.wait) q.wait = 300; } 
}
