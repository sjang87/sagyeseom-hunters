'use strict';
/* 맵 만들기: 둥근 구역과 길을 이어 붙여 땅을 그린다. 같은 번호(seed)면 늘 같은 맵이 나온다. */
const CELL = 4;
const NOISE = (() => {
  const N = 256, out = new Float32Array(N * N), r = seeded(99);
  for (const [step, amp] of [[32, .55], [16, .3], [8, .15]]) {
    const m = N / step, g = Array.from({ length: m * m }, () => r());
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const gx = x / step, gy = y / step, x0 = gx | 0, y0 = gy | 0; let fx = gx - x0, fy = gy - y0;
      fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
      const a = g[y0 * m + x0], b = g[y0 * m + (x0 + 1) % m], c = g[(y0 + 1) % m * m + x0], d = g[(y0 + 1) % m * m + (x0 + 1) % m];
      out[y * N + x] += amp * lerp(lerp(a, b, fx), lerp(c, d, fx), fy);
    }
  }
  return (x, y) => out[(y & 255) << 8 | (x & 255)];
})();

const THEME = {
  spring: { kind: 'cliff', floor: ['#8ed067', '#7fc35d', '#a3dd78'], dirt: ['#e0bd86', '#d3ac75'], face: ['#b98a5e', '#9b6f50', '#7b5545'], top: ['#3f9656', '#35854c', '#4fae61'], lip: '#b9ec88', bits: ['#ffc4d8', '#ffffff', '#ffe27a', '#6fb552'], amb: 'petal', sky: '#35854c' },
  summer: { kind: 'water', floor: ['#f8e3a8', '#f0d794', '#fdeebf'], dirt: ['#ecd08b', '#e4c57d'], bits: ['#ffffff', '#ffb59a', '#d8b46e', '#f7c7b0'], amb: 'spark', sky: '#3aaecb', wet: '#dcbf80' },
  autumn: { kind: 'cliff', floor: ['#dfae66', '#d29f59', '#eac07c'], dirt: ['#c98f56', '#bd834d'], face: ['#a65f42', '#874b3a', '#673a35'], top: ['#b9552f', '#a14729', '#cf6b35'], lip: '#ffc06a', bits: ['#dc5a2a', '#f6c544', '#a1351f', '#f58a37'], amb: 'leaf', sky: '#a14729' },
  winter: { kind: 'cliff', floor: ['#eaf2fb', '#dce8f6', '#f8fcff'], dirt: ['#cfdff2', '#c3d5ec'], face: ['#93a9cc', '#7389b3', '#586c98'], top: ['#3a6f7c', '#30606d', '#4b8590'], lip: '#ffffff', bits: ['#ffffff', '#b9d0ea', '#c8ddf4', '#a5bfe0'], amb: 'snow', sky: '#30606d' },
  sky: { kind: 'cloud', floor: ['#fbf1fb', '#f3e4f6', '#ffffff'], dirt: ['#f6dff0', '#efd3ea'], face: ['#e3c8ec', '#cdaede', '#b495cf'], bits: ['#ffd6ea', '#d9ecff', '#fff0c2', '#e6d2f5'], amb: 'star', sky: '#4b3f86' },
  village: { kind: 'cliff', floor: ['#93d36c', '#85c763', '#a8df7e'], dirt: ['#e8c993', '#dcb981'], face: ['#b98a5e', '#9b6f50', '#7b5545'], top: ['#48a05c', '#3c8f51', '#59b569'], lip: '#c3f093', bits: ['#ffc4d8', '#ffffff', '#ffe27a', '#74ba57'], amb: 'petal', sky: '#3c8f51' },
};

const segDist = (x, y, a, b, c, d) => { const vx = c - a, vy = d - b, t = clamp(((x - a) * vx + (y - b) * vy) / (vx * vx + vy * vy), 0, 1); return Math.hypot(x - a - vx * t, y - b - vy * t); };

class Field {
  constructor(id, def) {
    this.id = id; this.def = def; this.W = def.W; this.H = def.H; this.th = THEME[def.theme]; this.season = def.theme;
    this.gw = Math.ceil(def.W / CELL) + 2; this.gh = Math.ceil(def.H / CELL) + 2;
    this.rooms = def.rooms.map(([n, x, y, r]) => ({ n, x, y, r }));
    this.links = def.links; this.f = new Float32Array(this.gw * this.gh); this.path = new Float32Array(this.gw * this.gh);
    this.props = []; this.solid = []; this.nodes = []; this.grid = new Map(); this.rand = seeded(def.seed);
    this.shape(); this.paint(); this.dress(); this.plug(); this.mini();
  }
  shape() {
    const { gw, gh, rooms, links, def } = this;
    for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
      const x = i * CELL, y = j * CELL, n = (NOISE(x * .55, y * .55) - .5) * 74; let v = -999, p = 999;
      for (const r of rooms) v = Math.max(v, r.r - Math.hypot(x - r.x, (y - r.y) * 1.12) + n);
      for (const [a, b, w = 44] of links) {
        const A = rooms[a], B = rooms[b], mx = (A.x + B.x) / 2 + (B.y - A.y) * .1, my = (A.y + B.y) / 2 - (B.x - A.x) * .1;
        const d = Math.min(segDist(x, y, A.x, A.y, mx, my), segDist(x, y, mx, my, B.x, B.y)); v = Math.max(v, w - d + n * .3); p = Math.min(p, d);
      }
      for (const [hx, hy, hr] of def.holes || []) v = Math.min(v, Math.hypot(x - hx, (y - hy) * 1.2) - hr + n * .12);
      v = Math.min(v, x - 26, def.W - 26 - x, y - 44, def.H - 26 - y);
      this.f[j * gw + i] = v; this.path[j * gw + i] = p;
    }
  }
  at(x, y) {
    const gx = clamp(x / CELL, 0, this.gw - 1.01), gy = clamp(y / CELL, 0, this.gh - 1.01), i = gx | 0, j = gy | 0, u = gx - i, v = gy - j, k = j * this.gw + i, f = this.f;
    return (f[k] * (1 - u) + f[k + 1] * u) * (1 - v) + (f[k + this.gw] * (1 - u) + f[k + this.gw + 1] * u) * v;
  }
  paint() {
    const { W, H, th } = this, cv = this.ground = document.createElement('canvas'); cv.width = W; cv.height = H;
    const c = cv.getContext('2d'), im = c.createImageData(W, H), D = new Uint32Array(im.data.buffer);
    const K = h => { const v = rgb(h); return 255 << 24 | v[2] << 16 | v[1] << 8 | v[0]; };
    const fl = th.floor.map(K), di = th.dirt.map(K), edge = K(mix(th.floor[1], '#3a4a50', .28)), sh = K(mix(th.floor[1], '#2a2a50', .34));
    const face = (th.face || []).map(K), top = (th.top || []).map(K), lip = K(th.lip || '#ffffff');
    const sea = ['#f6fffb', '#a4ece4', '#6ed6de', '#4bbdd4', '#38a6c8', '#8ce4e6'].map(K), wet = K(th.wet || '#ffffff');
    const FH = th.kind === 'cloud' ? 16 : 15;
    for (let x = 0; x < W; x++) {
      let below = 99;
      for (let y = H - 1; y >= 0; y--) {
        const f = this.at(x, y), n = NOISE(x * 1.6 | 0, y * 1.9 | 0), i = y * W + x;
        if (f > 0) {
          below = 0; let col = n < .42 ? fl[1] : n > .6 ? fl[2] : fl[0];
          const p = this.path[(y / CELL | 0) * this.gw + (x / CELL | 0)]; if (p < 15 + (NOISE(x * 3, y * 3) - .5) * 26) col = n > .52 ? di[0] : di[1];
          if (th.kind === 'water') { if (f < 7) col = wet; } else if (f < 2.4) col = edge;
          D[i] = col;
        } else {
          below++;
          if (th.kind === 'water') { const w = f + Math.sin(x * .09 + y * .05) * 1.6; D[i] = w > -2.6 ? sea[0] : w > -10 ? sea[1] : w > -24 ? sea[2] : w > -60 ? (NOISE(x * 2, y * 7) > .7 ? sea[2] : sea[3]) : NOISE(x * 2, y * 7) > .68 ? sea[3] : sea[4]; }
          else if (below <= FH) { const s = (x * 7 + (y >> 2) * 13) % 23 === 0 || NOISE(x * 5, y) > .62; D[i] = below > FH - 4 ? (s ? lip : face[0]) : below > 6 ? (s ? face[2] : face[0]) : s ? face[2] : face[1]; }
          else if (below <= FH + 3 && th.kind === 'cliff') D[i] = lip;
          else if (th.kind === 'cliff') D[i] = n < .42 ? top[1] : n > .58 ? top[2] : top[0];
          else D[i] = 0;
        }
      }
      if (th.kind === 'cliff') { let s = 99; for (let y = 0; y < H; y++) { const f = this.at(x, y); if (f <= 0) s = 0; else if (++s < 6) D[y * W + x] = sh; } }
    }
    c.putImageData(im, 0, 0);
    const r = this.rand, area = W * H / 260;
    for (let k = 0; k < area; k++) {
      const x = r() * W | 0, y = r() * H | 0; if (this.at(x, y) < 6) continue;
      const b = th.bits[r() * th.bits.length | 0], t = r(); c.fillStyle = b;
      if (this.season === 'spring' || this.season === 'village') { if (t < .5) { c.fillStyle = '#6fb552'; c.fillRect(x, y, 1, 3); c.fillRect(x + 2, y - 1, 1, 4); c.fillRect(x + 4, y + 1, 1, 2); } else if (t < .72) { c.fillRect(x - 1, y, 3, 1); c.fillRect(x, y - 1, 1, 3); c.fillStyle = '#ffd84f'; c.fillRect(x, y, 1, 1); } else c.fillRect(x, y, 2, 1); }
      else if (this.season === 'summer') { if (t < .7) c.fillRect(x, y, 2, 1); else if (t < .8) { c.fillRect(x, y, 4, 2); c.fillRect(x + 1, y - 1, 2, 1); } else { c.fillStyle = '#e4c57d'; c.fillRect(x, y, 7, 1); } }
      else if (this.season === 'autumn') { c.fillRect(x, y, 3, 1); if (t < .5) c.fillRect(x + 1, y - 1, 2, 3); }
      else if (this.season === 'winter') { if (t < .6) c.fillRect(x, y, 1 + t * 5 | 0, 1); else { c.fillStyle = '#ffffff'; c.fillRect(x, y, 5, 2); c.fillStyle = '#bcd0ea'; c.fillRect(x, y + 2, 5, 1); } }
      else { c.fillRect(x, y, 4 + t * 6 | 0, 2); }
    }
  }
  addSolid(x, y, r) { const s = { x, y, r }; this.solid.push(s); for (let i = (x - r) >> 6; i <= (x + r) >> 6; i++) for (let j = (y - r) >> 6; j <= (y + r) >> 6; j++) { const k = i * 1000 + j; if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(s); } }
  prop(s, x, y, r) { this.props.push({ s, x, y }); if (r) this.addSolid(x, y, r); }
  dress() {
    const { W, H, season, rooms, def, rand: r } = this; if (season === 'village') return;
    const T = S.trees[season], K = S.rocks[season], B = S.bushes[season], water = this.th.kind === 'water', cloud = this.th.kind === 'cloud';
    for (let y = 30; y < H - 6; y += 20) for (let x = 18; x < W - 10; x += 24) {
      const px = x + r() * 14 - 7, py = y + r() * 12 - 6, f = this.at(px, py), up = this.at(px, py + 18) > 0 && f <= 0;
      if (this.path[(py / CELL | 0) * this.gw + (px / CELL | 0)] < 40 && f > -8) continue;
      if (water) { if (f > 9 && f < 24 && r() < .3) this.prop(T[r() * T.length | 0], px, py, 5); else if (f < -14 && f > -60 && r() < .1) this.prop(K[r() * K.length | 0], px, py); }
      else if (cloud) { if (f > 8 && f < 22 && r() < .12) this.prop(T[r() * T.length | 0], px, py, 5); }
      else if (!up && f < -4 && f > -46 && r() < .72) this.prop(T[r() * T.length | 0], px, py);
      else if (f > 6 && f < 20 && r() < .16) { const b = r(); if (b < .4) this.prop(T[r() * T.length | 0], px, py, 6); else if (b < .75) this.prop(B[r() * B.length | 0], px, py, 6); else this.prop(K[r() * K.length | 0], px, py, 8); }
    }
    rooms.forEach((R0, i) => { if (!i) return; for (let k = 0; k < 2; k++) { const a = r() * TAU, d = R0.r * (.62 + r() * .2), x = R0.x + Math.cos(a) * d, y = R0.y + Math.sin(a) * d * .8; if (this.at(x, y) > 14) this.prop(K[r() * K.length | 0], x, y, 9); } });
    const c = rooms[0]; this.camp = { x: c.x, y: c.y }; if (!cloud && !water) this.props = this.props.filter(p => !(p.s.height > 34 && p.y > c.y + 20 && p.y - p.s.height < c.y + 44 && Math.abs(p.x - c.x - 8) < 30 + p.s.width / 2)); this.prop(S.tent, c.x - 26, c.y - 22, 15); this.addSolid(c.x - 40, c.y - 24, 11); this.addSolid(c.x - 12, c.y - 24, 11);
    this.box = { x: c.x + 24, y: c.y - 20 }; this.prop(S.box, this.box.x, this.box.y, 8); this.fire = { x: c.x + 4, y: c.y + 14 }; this.addSolid(this.fire.x, this.fire.y - 3, 5);
    let id = 0; const used = [];
    const spot = (lo, hi, gap = 46) => { for (let n = 0; n < 200; n++) { const x = 30 + r() * (W - 60), y = 40 + r() * (H - 70), f = this.at(x, y); if (f > lo && f < hi && this.free(x, y, 7) && used.every(u => Math.hypot(u.x - x, u.y - y) > gap) && Math.hypot(x - c.x, y - c.y) > 60) { const o = { x, y }; used.push(o); return o; } } return null; };
    if (this.id === 'spring') [[290, 850], [330, 905], [400, 760]].forEach(([x, y]) => { if (this.at(x, y) > 5) { used.push({ x, y }); this.nodes.push({ id: id++, t: 'herb', x, y, n: 1 }); } });
    for (const t in def.nodes) for (let k = 0; k < def.nodes[t]; k++) { const o = spot(8, 34); if (o) this.nodes.push({ id: id++, t, ...o, n: t === 'ore' ? 3 : t === 'bone' ? 2 : 1 }); }
    this.gims = []; for (let k = 0; k < def.gim; k++) { const o = spot(34, 90, 130); if (o) this.gims.push({ id: k, ...o }); }
    this.traces = []; for (let k = 0; k < 9; k++) { const o = spot(24, 120, 90); if (o) this.traces.push({ id: k, ...o }); }
    this.smalls = []; for (const t in def.small) for (let k = 0; k < def.small[t]; k++) { const o = spot(26, 120, 60); if (o) this.smalls.push({ t, ...o }); }
  }
  free(x, y, r = 5) {
    if (this.at(x, y) < r * .7) return false; const L = this.grid.get((x >> 6) * 1000 + (y >> 6)); if (L) for (const s of L) if (Math.hypot(s.x - x, (s.y - y) * 1.25) < s.r + r * .7) return false; return true;
  }
  /* 벽을 따라 미끄러지며 이동. 정면으로 막히면 가까운 옆으로 돌아간다. 부딪히면 true */
  move(e, dx, dy, r = 5) {
    let hit = false; const n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 3)); dx /= n; dy /= n; const l = Math.hypot(dx, dy); if (!l) return false; const px = -dy / l, py = dx / l;
    for (let i = 0; i < n; i++) {
      if (!this.free(e.x, e.y, r)) { const g = this.push(e.x, e.y, r); e.x += g[0]; e.y += g[1]; }
      if (this.free(e.x + dx, e.y + dy, r)) { e.x += dx; e.y += dy; continue; } hit = true;
      if (Math.abs(dx) > l * .3 && this.free(e.x + dx, e.y, r)) { e.x += dx; continue; } if (Math.abs(dy) > l * .3 && this.free(e.x, e.y + dy, r)) { e.y += dy; continue; }
      let s = 0; for (let d = 2; d < 38 && !s; d += 4) for (const q of [1, -1]) if (this.free(e.x + dx + px * d * q, e.y + dy + py * d * q, r)) { s = q; break; }
      const k = s * l * .85; if (s && this.free(e.x + px * k, e.y + py * k, r)) { e.x += px * k; e.y += py * k; }
    }
    return hit;
  }
  /* 벽이나 나무 틈에 끼었으면 가장 가까운 빈 곳으로 조금씩 밀어낸다 */
  push(x, y, r) { for (let q = 2; q < 70; q += 3) for (let i = 0; i < 16; i++) { const X = Math.cos(i * TAU / 16) * q, Y = Math.sin(i * TAU / 16) * q, k = Math.min(1, 1.6 / q); if (this.free(x + X, y + Y, r)) return [X * k, Y * k]; } return [0, 0]; }
  /* a에서 b까지(마지막 stop만큼은 빼고) 몸집 r로 곧장 걸어갈 수 있는지 */
  clear(a, b, r, stop = 0) { const d = Math.hypot(b.x - a.x, b.y - a.y); for (let s = 5; s < d - stop; s += 5) if (!this.free(lerp(a.x, b.x, s / d), lerp(a.y, b.y, s / d), r)) return false; return true; }
  /* C픽셀 칸으로 나눠 몸집 r이 설 수 있는 칸을 찾고, 서로 이어진 덩어리끼리 묶어 큰 것부터 돌려준다 */
  lumps(C, r) {
    const w = Math.ceil(this.W / C), ok = Uint8Array.from({ length: w * Math.ceil(this.H / C) }, (_, i) => i % w && +this.free((i % w + .5) * C, ((i / w | 0) + .5) * C, r)), out = [];
    for (let i = 0; i < ok.length; i++) if (ok[i]) { const Q = [i]; ok[i] = 0; for (let k = 0; k < Q.length; k++) for (const d of [1, -1, w, -w]) if (ok[Q[k] + d]) { ok[Q[k] + d] = 0; Q.push(Q[k] + d); } out.push(Q); } return out.sort((a, b) => b.length - a.length);
  }
  /* 본길과 이어지지 않은 좁은 틈은 메운다. 떠밀린 사냥꾼이 갇히는 일이 없게 */
  plug() { const w = Math.ceil(this.W / 4); for (const Q of this.lumps(4, 5).slice(1)) for (const i of Q) this.addSolid((i % w + .5) * 4, ((i / w | 0) + .5) * 4, 4); }
  /* 몸집 r이 돌아다닐 수 있는 14픽셀 칸들, p에서 가장 가까운 그런 칸, 그 칸의 한가운데 */
  cells(r) { const K = this.open || (this.open = {}); if (!K[r]) { K[r] = new Uint8Array(Math.ceil(this.W / 14) * Math.ceil(this.H / 14)); for (const i of this.lumps(14, r)[0] || []) K[r][i] = 1; } return K[r]; }
  cell(p, r) {
    const C = 14, w = Math.ceil(this.W / C), h = Math.ceil(this.H / C), ok = this.cells(r), x = p.x / C | 0, y = p.y / C | 0; let b = -1, bd = 1e9;
    for (const q of [6, 200]) { for (let j = Math.max(0, y - q); j <= Math.min(h - 1, y + q); j++) for (let i = Math.max(0, x - q); i <= Math.min(w - 1, x + q); i++) if (ok[j * w + i]) { const d = Math.hypot((i + .5) * C - p.x, (j + .5) * C - p.y); if (d < bd) { bd = d; b = j * w + i; } } if (b >= 0) break; } return b;
  }
  spot(i) { const C = 14, w = Math.ceil(this.W / C); return { x: (i % w + .5) * C, y: ((i / w | 0) + .5) * C }; }
  /* 길 찾기: b에서부터 물이 퍼지듯 칸을 채운 뒤, a가 곧장 갈 수 있는 가장 먼 칸을 돌려준다 */
  way(a, b, r) {
    const w = Math.ceil(this.W / 14), ok = this.cells(r), s = this.cell(b, r), e = this.cell(a, r); if (s < 0 || e < 0) return b; const from = new Int32Array(ok.length).fill(-1), Q = [s]; from[s] = s;
    for (let i = 0; i < Q.length && from[e] < 0; i++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, w], [0, -w], [1, w], [-1, w], [1, -w], [-1, -w]]) { const c = Q[i], n = c + dx + dy; if (ok[n] && from[n] < 0 && ok[c + dx] && ok[c + dy]) { from[n] = c; Q.push(n); } }
    if (from[e] < 0) return b; let best = this.spot(e); if (Math.hypot(best.x - a.x, best.y - a.y) < 11) best = this.spot(from[e]); for (let c = e, miss = 0; c !== s && miss < 9;) { c = from[c]; const p = this.spot(c); if (this.clear(a, p, r)) { best = p; miss = 0; } else miss++; } return best;
  }
  roomAt(x, y) { let b = 0, bd = 1e9; this.rooms.forEach((r, i) => { const d = Math.hypot(r.x - x, r.y - y) - r.r; if (d < bd) { bd = d; b = i; } }); return b; }
  route(a, b) {
    const prev = { [a]: -1 }, q = [a]; while (q.length) { const c = q.shift(); if (c === b) break; for (const [u, v] of this.links) { const o = u === c ? v : v === c ? u : -1; if (o > 0 && !(o in prev)) { prev[o] = c; q.push(o); } } }
    if (!(b in prev)) return [this.rooms[b]]; const p = []; for (let c = b; c !== a && c !== -1; c = prev[c]) p.unshift(c);
    const out = []; let f = a; for (const t of p) { const A = this.rooms[f], B = this.rooms[t], [la, lb] = this.links.find(l => l.includes(f) && l.includes(t)), P1 = this.rooms[la], P2 = this.rooms[lb]; void A; out.push({ x: (P1.x + P2.x) / 2 + (P2.y - P1.y) * .1, y: (P1.y + P2.y) / 2 - (P2.x - P1.x) * .1 }, { x: B.x, y: B.y }); f = t; }
    return out;
  }
  mini() {
    const k = 8, w = Math.ceil(this.W / k), h = Math.ceil(this.H / k), c = this.map = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d');
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const f = this.at(i * k, j * k); if (f > -6) { x.fillStyle = f > 0 ? (this.path[(j * k / CELL | 0) * this.gw + (i * k / CELL | 0)] < 14 ? this.th.dirt[0] : this.th.floor[0]) : INK; x.fillRect(i, j, 1, 1); } }
    c.k = k;
  }
}

/* ── 마을 ── */
const VILLAGE = { n: '모닥마을', W: 860, H: 640, seed: 5, theme: 'village', rooms: [['광장', 430, 330, 205], ['대장간 길', 235, 285, 120], ['장터', 640, 290, 125], ['문 앞', 430, 520, 90], ['언덕', 430, 185, 110]], links: [[0, 1], [0, 2], [0, 3], [0, 4]], holes: [], nodes: {}, ore: [], small: {}, gim: 0 };
const DUM = { x: 374, y: 438 }; // 연습용 허수아비
const NPCS = [
  { id: 'elder', n: '촌장 마루', x: 430, y: 262 }, { id: 'smith', n: '대장장이 화로', x: 236, y: 252 }, { id: 'cook', n: '요리사 보글', x: 620, y: 392 }, { id: 'shop', n: '잡화상 방울', x: 660, y: 254 }, { id: 'gem', n: '보석공 반디', x: 254, y: 398 },
];
const SPOTS = [
  { id: 'board', n: '의뢰판', x: 520, y: 240, r: 46 }, { id: 'gate', n: '출발하는 문', x: 430, y: 560, r: 48 }, { id: 'home', n: '내 보관함', x: 382, y: 196, r: 34 }, { id: 'dummy', n: '연습용 허수아비', x: DUM.x, y: DUM.y, r: 0 }, { id: 'fire', n: '모닥불', x: 430, y: 338, r: 30 },
];
function buildVillage() {
  const v = new Field('village', VILLAGE), r = seeded(8);
  const add = (s, x, y, w, off = 0) => { v.props.push({ s, x, y }); for (let k = -w; k <= w; k += 9) v.addSolid(x + off + k, y - 6, 8); };
  add(S.b.smith, 196, 236, 40); add(S.b.shop, 690, 232, 34); add(S.b.cook, 672, 376, 38); add(S.b.gem, 200, 384, 33); add(S.b.home, 372, 170, 36);
  v.props.push({ s: S.board, x: 520, y: 226 }); for (let k = -24; k <= 24; k += 8) v.addSolid(520 + k, 222, 5);
  v.props.push({ s: S.gate, x: 430, y: 588 }); v.addSolid(398, 584, 6); v.addSolid(462, 584, 6);
  v.dummy = DUM; v.addSolid(DUM.x, DUM.y - 2, 8);
  v.fire = { x: 430, y: 338 }; v.addSolid(430, 335, 9);
  for (const [x, y] of [[330, 300], [530, 300], [330, 400], [530, 420], [390, 520], [470, 520]]) { v.props.push({ s: S.lamp, x, y }); v.addSolid(x, y - 1, 4); }
  const four = [['spring', 1], ['summer', 0], ['autumn', 0], ['winter', 0]];
  for (let y = 40; y < v.H - 6; y += 20) for (let x = 18; x < v.W - 10; x += 25) { const px = x + r() * 14, py = y + r() * 12, f = v.at(px, py), up = v.at(px, py + 18) > 0; if (f < -4 && f > -70 && !up && r() < .8) { const s = px < v.W / 2 ? (py < 330 ? four[3] : four[0]) : py < 330 ? four[2] : four[1]; const T = S.trees[s[0]]; v.props.push({ s: T[r() * T.length | 0], x: px, y: py }); } }
  NPCS.forEach(n => v.addSolid(n.x, n.y - 1, 6));
  v.camp = { x: 430, y: 400 }; v.gims = []; v.traces = []; v.smalls = [];
  return v;
}
