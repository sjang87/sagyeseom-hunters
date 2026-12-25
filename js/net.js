'use strict';
/* 온라인 협동. 각자 자기 캐릭터를 움직이고, 방장(host)이 몬스터를 움직인다.
   1초에 20번 내 상태를 통째로 보내고, 놓치면 안 되는 사건(때림, 부서짐 등)은 상대가 받았다고 할 때까지 함께 보낸다. */
/* 주고받는 내용이 바뀔 때마다 1씩 올린다. 첫 화면 구석에도 보인다. (index.html의 ?v= 숫자는 파일을 고쳐 올릴 때마다 올린다. 그래야 예전 파일이 섞이지 않는다) */
const NETVER = 2;
const later = (ms, v) => new Promise(r => setTimeout(() => r(v), ms));

const TRANSPORT = {
  /* 클로드 페이지 안에서: 이 페이지를 연, 초대받은 사람끼리. 모두가 한 공간에 있으므로 방 코드가 같은 사람의 소식만 듣는다 */
  async claude(code, host, on) {
    const room = await Promise.race([window.claude.use('room'), later(12000, null)]), who = '이 페이지에 초대받은 클로드 계정으로 로그인해야 같이 할 수 있어요.'; if (!room) throw new Error(who);
    const seen = new Map(), was = new Map(), copy = o => JSON.parse(JSON.stringify(o)), gone = p => { const id = seen.get(p.peer); if (id) { seen.delete(p.peer); on.left(id); } };
    /* 받은 값은 얼어 있어서 베껴 쓴다. 창이 가려지면 알림이 멈추므로 보낼 때마다 직접 훑어보기도 한다 */
    const eat = p => { if (p.sameTab || p.kind !== 'viewer' || was.get(p.peer) === p.presence) return; was.set(p.peer, p.presence); const g = p.presence && p.presence.g; if (g && typeof g === 'object' && g.c === code) { seen.set(p.peer, String(g.id).slice(0, 16)); on.packet(copy(g)); } else gone(p); };
    let no = ''; const off = room.onPeers(ch => { ch.joined.forEach(eat); ch.updated.forEach(eat); ch.left.forEach(p => { was.delete(p.peer); gone(p); }); }, e => { no = e && e.code || 'lost'; on.lost(); });
    for (let i = 0; i < 90 && !no && !room.connected(); i++) await later(100); if (no || !room.connected()) { off(); throw new Error(no === 'not_granted' ? who : '아직 연결되지 않았어요. 잠시 뒤에 다시 해 보세요.'); }
    return { max: 3700, send: p => { room.presence({ g: copy({ ...p, c: code }) }).catch(() => { }); room.peers().forEach(eat); }, leave: () => { off(); room.presence({ g: null }).catch(() => { }); } };
  },
  /* 일반 웹페이지에서: 브라우저끼리 직접 연결 */
  async peer(code, host, on) {
    if (!window.Peer) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'lib/peerjs.min.js'; s.onload = ok; s.onerror = () => no(new Error('연결 도구를 불러오지 못했어요.')); document.head.append(s); });
    const opt = Net.peerOpt || {}, base = 'sagyeseom-hunt-v1-', conns = new Set();
    const peer = host ? new Peer(base + code, opt) : new Peer(opt);
    await new Promise((ok, no) => { const t = setTimeout(() => no(new Error('만남 서버가 대답하지 않아요. 잠시 뒤에 다시 해 보세요.')), 12000); peer.on('open', () => { clearTimeout(t); ok(); }); peer.on('error', e => { clearTimeout(t); no(new Error(e.type === 'unavailable-id' ? '같은 코드의 방이 이미 있어요. 다시 만들어 주세요.' : '연결하지 못했어요. (' + e.type + ')')); }); });
    const wire = c => { conns.add(c); c.on('data', d => { if (d && typeof d === 'object') { c.pid = String(d.f || d.id).slice(0, 16); on.packet(d); if (host) for (const o of conns) if (o !== c && o.open) o.send(d); } }); const bye = () => { if (conns.delete(c) && c.pid) on.left(c.pid); }; c.on('close', bye); c.on('error', bye); };
    if (host) { peer.on('connection', c => { if (conns.size >= 3) { c.on('open', () => c.close()); return; } wire(c); }); peer.on('disconnected', () => setTimeout(() => { if (!peer.destroyed && peer.disconnected) peer.reconnect(); }, 3000)); }
    else {
      const c = peer.connect(base + code, { reliable: false, serialization: 'json' });
      await new Promise((ok, no) => { const t = setTimeout(() => no(new Error('방을 찾았지만 연결되지 않았어요. 다른 인터넷(휴대폰 핫스팟 등)으로 바꿔 보세요.')), 15000); c.on('open', () => { clearTimeout(t); ok(); }); peer.on('error', e => { clearTimeout(t); no(new Error(e.type === 'peer-unavailable' ? '그 코드의 방이 없어요. 코드를 다시 확인해 주세요.' : '연결하지 못했어요. (' + e.type + ')')); }); });
      wire(c); c.on('close', () => on.lost());
    }
    return { max: 12000, send: p => { for (const c of conns) if (c.open) try { c.send(p); } catch { /* 다음 번에 다시 보낸다 */ } }, leave: () => { conns.forEach(c => c.close()); peer.destroy(); } };
  },
  /* 같은 컴퓨터의 두 창 (시험용) */
  async tabs(code, host, on) {
    const b = new BroadcastChannel('sagye-' + code); b.onmessage = e => { if (e.data.bye) on.left(e.data.bye); else on.packet(e.data); };
    return { max: 3700, send: p => b.postMessage(JSON.parse(JSON.stringify(p))), leave: () => { b.postMessage({ bye: Net.id }); b.close(); } };
  },
};

const Net = {
  on: false, host: true, code: '', id: 'u' + Math.random().toString(36).slice(2, 10), t: null, peers: new Map(), seq: 0, out: [], timer: 0, kind: '', ping: 0, pk: 0, sentAt: 0, last: '',
  which() { return Net.force || (window.claude && window.claude.use ? 'claude' : /^(https?|file):/.test(location.protocol) ? 'peer' : 'tabs'); },
  async open(code, host) {
    this.close(); this.kind = this.which(); this.host = host; this.code = code; this.out = []; this.odd = false; this.peers.clear();
    const t = await TRANSPORT[this.kind](code, host, { packet: p => this.recv(p), left: id => this.drop(id), lost: () => this.lost() });
    this.t = t; this.on = true; this.last = host ? '' : code; this.timer = setInterval(() => this.send(), 50);
    if (!host) { const t0 = Date.now(); while (!this.peers.size && !this.odd && Date.now() - t0 < 9000) await later(200); if (this.odd && !this.peers.size) { this.close(); throw new Error('친구와 게임 버전이 달라요. 두 사람 모두 페이지를 새로고침한 뒤 다시 만나요.'); } if (![...this.peers.values()].some(p => p.host)) { this.close(); throw new Error('그 코드의 방을 찾지 못했어요. 방장이 방을 열어 두었는지 확인해 주세요.'); } }
  },
  close() { if (this.timer) clearInterval(this.timer); this.timer = 0; if (this.t) try { this.t.leave(); } catch { /* 이미 닫힘 */ } this.t = null; const was = this.on; this.on = false; this.host = true; this.code = ''; for (const id of [...this.peers.keys()]) this.drop(id, true); if (was && window.onNetChange) onNetChange(); },
  /* 꼭 전달돼야 하는 사건 */
  ev(e) { if (!this.on || !this.peers.size) return; this.out.push([++this.seq, Date.now(), e]); if (this.out.length > 160) this.out.splice(0, this.out.length - 160); },
  send() {
    if (!this.on || !this.t) return; const now = Date.now(); if (now - this.sentAt < 38) return; this.sentAt = now;
    for (const [id, p] of this.peers) if (now - p.last > 9000) this.drop(id); if (!this.t) return;
    const ps = [...this.peers.values()], min = ps.length ? Math.min(...ps.map(p => p.acked)) : this.seq; this.out = this.out.filter(e => e[0] > min && now - e[1] < 9000);
    const pkt = { v: NETVER, k: ++this.pk, id: this.id, h: this.host ? 1 : 0, q: this.seq, tm: now % 1e8, a: {}, s: packMe(), e: [] }; for (const [id, p] of this.peers) pkt.a[id] = [p.seen, p.tm]; if (this.host) pkt.w = packWorld();
    let size = JSON.stringify(pkt).length; for (const [q, , e] of this.out) { const n = JSON.stringify(e).length + 12; if (size + n > this.t.max) break; size += n; pkt.e.push([q, e]); }
    this.t.send(pkt);
  },
  recv(p) {
    if (!p || p.id === this.id || typeof p.id !== 'string') return; if (p.v !== NETVER) { if (!this.odd && this.on && this.host) UI.toast('친구의 게임 버전이 달라요. 두 사람 모두 새로고침해 주세요.', 'bad'); this.odd = true; return; } const id = p.id.slice(0, 16); let r = this.peers.get(id);
    if (!r) { if (this.peers.size >= 3) return; r = { id, host: !!p.h, seen: +p.q || 0, acked: this.seq, last: 0, k: 0, tm: 0, ping: 0 }; this.peers.set(id, r); r.fresh = true; }
    r.last = Date.now(); if (!((+p.k || 0) > r.k)) return; /* 뒤늦게 온 옛 소식 */ r.k = +p.k; r.host = !!p.h; r.tm = +p.tm || 0; const a = p.a && p.a[this.id]; if (Array.isArray(a)) { r.acked = Math.max(r.acked, +a[0] || 0); const d = Date.now() % 1e8 - (+a[1] || 0); if (d >= 0 && d < 5000) r.ping = r.ping ? r.ping * .9 + d * .1 : d; }
    readPal(r, p.s); if (r.host && !this.host && p.w) readWorld(p.w);
    if (Array.isArray(p.e)) for (const x of p.e) { if (!Array.isArray(x) || !(x[0] > r.seen)) continue; r.seen = x[0]; if (Array.isArray(x[1])) try { netEvent(r, x[1]); } catch (err) { console.warn('net event', err); } }
    if (r.fresh) { r.fresh = false; if (window.onNetChange) onNetChange(r); }
  },
  drop(id, quiet) { const r = this.peers.get(id); if (!r) return; this.peers.delete(id); G.pals.delete(id); if (!quiet) { if (r.host && !this.host) this.lost(); else if (window.onNetChange) onNetChange(null, r); } },
  lost() { if (!this.on) return; const wasClient = !this.host; this.close(); if (wasClient) onHostLost(); else UI.toast('방 연결이 끊겼어요. 방을 다시 만들어 주세요.', 'bad'); },
};
const makeCode = () => Array.from({ length: 5 }, () => pick([...'ABCDEFGHJKMNPQRSTUVWXYZ23456789'])).join('');
/* 다른 사람이 보낸 값은 믿지 않고 범위 안으로 맞춘다 */
const num = (v, a = -1e5, b = 1e5) => clamp(Number.isFinite(+v) ? +v : 0, a, b);
