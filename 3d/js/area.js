/* 사냥터의 규칙 쪽: 걸을 수 있는 곳, 부딪히는 것, 길 찾기, 채집할 것이 놓인 자리 */
import { clamp, lerp, seeded, TAU } from './core.js';
const TRUNK = { cherry: .5, cherry2: .42, elder: 3.1 }, CELL = 2.8;
export class Area {
  constructor(id, def, land) {
    this.id = id; this.def = def; this.land = land; const f = land.f; this.rooms = f.rooms.map(r => ({ ...r })); this.links = f.links; this.grid = new Map(); this.solid = []; this.open = {}; this.x0 = land.x0; this.size = land.size;
    for (const t of f.trees) if (this.at(t[1], t[3]) > -6) this.addSolid(t[1], t[3], (TRUNK[t[0]] ?? .45) * t[4], 1); for (const r of f.rocks) if (this.at(r[1], r[3]) > -6) this.addSolid(r[1], r[3], r[4] * .92); for (const q of f.solid || []) this.addSolid(q[0], q[1], q[2], q[2] > 1.2);
    const c = this.rooms[0]; this.camp = { x: c.x, z: c.z }; this.cr = id === 'village' ? 0 : c.r + 1; this.nodes = []; this.gims = []; this.traces = []; this.smalls = [];
  }
  /* 가장자리까지 남은 거리. 0보다 크면 걸을 수 있는 땅 */
  at(x, z) { return -this.land.d(x, z); }
  h(x, z) { return this.land.h(x, z); }
  addSolid(x, z, r, tall) { const s = { x, z, r, tall }; this.solid.push(s); for (let i = Math.floor((x - r) / 12); i <= Math.floor((x + r) / 12); i++) for (let j = Math.floor((z - r) / 12); j <= Math.floor((z + r) / 12); j++) { const k = i * 1000 + j; if (!this.grid.has(k)) this.grid.set(k, []); this.grid.get(k).push(s); } return s; }
  near(x, z, r = 0) { const out = new Set(); for (let i = Math.floor((x - r) / 12); i <= Math.floor((x + r) / 12); i++) for (let j = Math.floor((z - r) / 12); j <= Math.floor((z + r) / 12); j++) for (const s of this.grid.get(i * 1000 + j) || []) out.add(s); return out; }
  /* 허리보다 깊은 물에는 들어가지 않는다 */
  deep(x, z) { return this.land.water > -50 && this.land.h(x, z) < this.land.water - .62; }
  /* 캠프 둘레 안쪽. 큰 몬스터는 들어오지 못하고, 이 안에서는 다치지 않는다 */
  inCamp(p, m = 0) { return this.cr > 0 && Math.hypot(p.x - this.camp.x, p.z - this.camp.z) < this.cr + m; }
  free(x, z, r = .4) { if (this.at(x, z) < r || this.deep(x, z) || r > 1.4 && this.cr && Math.hypot(x - this.camp.x, z - this.camp.z) < this.cr + r) return false; for (const s of r > 1 ? this.near(x, z, r) : this.grid.get(Math.floor(x / 12) * 1000 + Math.floor(z / 12)) || []) if (!s.off && Math.hypot(s.x - x, s.z - z) < s.r + r * .85) return false; return true; }
  /* 벽을 따라 미끄러지며 이동한다. 부딪히면 true */
  move(e, dx, dz, r = .4) {
    let hit = false; const l0 = Math.hypot(dx, dz); if (!l0) return false; const n = Math.max(1, Math.ceil(l0 / Math.max(.2, r * .5))); dx /= n; dz /= n; const l = l0 / n;
    for (let i = 0; i < n; i++) {
      if (!this.free(e.x, e.z, r)) { const g = this.push(e.x, e.z, r); e.x += g[0]; e.z += g[1]; }
      if (this.free(e.x + dx, e.z + dz, r)) { e.x += dx; e.z += dz; continue; } hit = true;
      /* 막은 것의 겉을 따라 흐르게: 바깥쪽 방향을 찾아 그만큼 뺀다 */
      let nx = 0, nz = 0; const X = e.x + dx, Z = e.z + dz; const q = .35, a = this.at(X, Z); if (a < r) { nx = this.at(X + q, Z) - this.at(X - q, Z); nz = this.at(X, Z + q) - this.at(X, Z - q); } else if (this.deep(X, Z)) { nx = this.h(X + q, Z) - this.h(X - q, Z); nz = this.h(X, Z + q) - this.h(X, Z - q); } for (const s of this.near(X, Z, r)) { const d = Math.hypot(X - s.x, Z - s.z); if (!s.off && d < s.r + r * .85 && d > .001) { nx += (X - s.x) / d; nz += (Z - s.z) / d; } } if (r > 1.4 && this.cr) { const c = this.camp, d = Math.hypot(X - c.x, Z - c.z); if (d < this.cr + r) { nx += (X - c.x) / d; nz += (Z - c.z) / d; } }
      const m = Math.hypot(nx, nz); if (m > 1e-4) { nx /= m; nz /= m; const k = dx * nx + dz * nz; if (k < 0) { const sx = dx - nx * k * 1.02, sz = dz - nz * k * 1.02; if (this.free(e.x + sx, e.z + sz, r)) { e.x += sx; e.z += sz; continue; } } }
      const px = -dz / l, pz = dx / l; for (const s of [1, -1]) { const k = s * l * .8; if (this.free(e.x + px * k, e.z + pz * k, r) && this.free(e.x + dx * 3 + px * s * r * 2, e.z + dz * 3 + pz * s * r * 2, r)) { e.x += px * k; e.z += pz * k; break; } }
    }
    return hit;
  }
  /* 끼었으면 가장 가까운 빈 곳으로 조금씩 밀어낸다 */
  push(x, z, r) { for (let q = .15; q < 16; q *= 1.35) for (let i = 0; i < 16; i++) { const a = i * TAU / 16, X = Math.sin(a) * q, Z = Math.cos(a) * q, k = Math.min(1, .16 / q); if (this.free(x + X, z + Z, r)) return [X * k, Z * k]; } return [0, 0]; }
  clear(a, b, r, stop = 0) { const d = Math.hypot(b.x - a.x, b.z - a.z), st = Math.max(.7, r * .6); for (let s = st; s < d - stop; s += st) if (!this.free(lerp(a.x, b.x, s / d), lerp(a.z, b.z, s / d), r)) return false; return true; }
  /* 몸집 r 이 돌아다닐 수 있는 칸들 가운데 서로 이어진 가장 큰 덩어리 */
  cells(r) {
    const key = Math.round(r * 10); if (this.open[key]) return this.open[key]; const w = this.gw = Math.ceil(this.size / CELL), ok = new Uint8Array(w * w); for (let j = 0, i = 0; j < w; j++) for (let x = 0; x < w; x++, i++) ok[i] = +this.free(this.x0 + (x + .5) * CELL, this.x0 + (j + .5) * CELL, r);
    let best = []; const seen = ok.slice(); for (let i = 0; i < ok.length; i++) if (seen[i]) { const Q = [i]; seen[i] = 0; for (let k = 0; k < Q.length; k++) for (const d of [1, -1, w, -w]) { const c = Q[k] + d; if (seen[c]) { seen[c] = 0; Q.push(c); } } if (Q.length > best.length) best = Q; } const K = new Uint8Array(w * w); for (const i of best) K[i] = 1; return this.open[key] = K;
  }
  cell(p, r) { const ok = this.cells(r), w = this.gw, x = Math.floor((p.x - this.x0) / CELL), z = Math.floor((p.z - this.x0) / CELL); let b = -1, bd = 1e9; for (const q of [5, 60]) { for (let j = Math.max(0, z - q); j <= Math.min(w - 1, z + q); j++) for (let i = Math.max(0, x - q); i <= Math.min(w - 1, x + q); i++) if (ok[j * w + i]) { const c = this.mid(j * w + i), d = Math.hypot(c.x - p.x, c.z - p.z); if (d < bd) { bd = d; b = j * w + i; } } if (b >= 0) break; } return b; }
  mid(i) { return { x: this.x0 + (i % this.gw + .5) * CELL, z: this.x0 + ((i / this.gw | 0) + .5) * CELL }; }
  /* 길 찾기: b 에서부터 물이 퍼지듯 칸을 채운 뒤, a 가 곧장 갈 수 있는 가장 먼 칸을 돌려준다 */
  way(a, b, r) {
    const ok = this.cells(r), w = this.gw, s = this.cell(b, r), e = this.cell(a, r); if (s < 0 || e < 0) return b; const from = new Int32Array(ok.length).fill(-1), Q = [s]; from[s] = s;
    for (let i = 0; i < Q.length && from[e] < 0; i++) for (const [dx, dz] of [[1, 0], [-1, 0], [0, w], [0, -w], [1, w], [-1, w], [1, -w], [-1, -w]]) { const c = Q[i], n = c + dx + dz; if (ok[n] && from[n] < 0 && ok[c + dx] && ok[c + dz]) { from[n] = c; Q.push(n); } }
    if (from[e] < 0) return b; let best = this.mid(e); if (Math.hypot(best.x - a.x, best.z - a.z) < 2.2) best = this.mid(from[e]); for (let c = e, miss = 0; c !== s && miss < 7;) { c = from[c]; const p = this.mid(c); if (this.clear(a, p, r)) { best = p; miss = 0; } else miss++; } return best;
  }
  roomAt(x, z) { let b = 0, bd = 1e9; this.rooms.forEach((r, i) => { const d = Math.hypot(r.x - x, r.z - z) - r.r; if (d < bd) { bd = d; b = i; } }); return b; }
  route(a, b) {
    const prev = { [a]: -1 }, q = [a]; while (q.length) { const c = q.shift(); if (c === b) break; for (const [u, v] of this.links) { const o = u === c ? v : v === c ? u : -1; if (o > 0 && !(o in prev)) { prev[o] = c; q.push(o); } } } if (!(b in prev)) return [this.rooms[b]]; const p = []; for (let c = b; c !== a && c !== -1; c = prev[c]) p.unshift(c);
    const out = []; let f = a; for (const t of p) { const B = this.rooms[t], [la, lb] = this.links.find(l => l.includes(f) && l.includes(t)), P = this.rooms[la], Q = this.rooms[lb]; out.push({ x: (P.x + Q.x) / 2 + (Q.z - P.z) * .1, z: (P.z + Q.z) / 2 - (Q.x - P.x) * .1 }, { x: B.x, z: B.z }); f = t; } return out;
  }
  /* 땅이 기운 방향으로 몸을 눕히는 값: 앞뒤, 좌우 */
  slope(x, z, ry, a, b) { const s = Math.sin(ry), c = Math.cos(ry), h = this.land; return [Math.atan2(h.h(x + s * a, z + c * a) - h.h(x - s * a, z - c * a), 2 * a), Math.atan2(h.h(x + c * b, z - s * b) - h.h(x - c * b, z + s * b), 2 * b)]; }
  /* 채집할 것, 톡톡 열매, 흔적, 작은 동물이 놓일 자리. 씨앗이 같으면 누구에게나 같은 자리 */
  dress() {
    const d = this.def, r = seeded(d.seed), c = this.camp, used = [], n1 = this.size / 2 - 20; let id = 0;
    const spot = (lo, hi, gap = 9, far = 12) => { for (let n = 0; n < 400; n++) { const x = (r() * 2 - 1) * n1, z = (r() * 2 - 1) * n1, f = this.at(x, z); if (f > lo && f < hi && this.free(x, z, 1.1) && this.h(x, z) > this.land.water + .12 && used.every(u => Math.hypot(u.x - x, u.z - z) > gap) && Math.hypot(x - c.x, z - c.z) > far) { const o = { x, z, y: this.h(x, z), a: r() * TAU, s: .85 + r() * .3 }; used.push(o); return o; } } return null; };
    if (this.id === 'spring') { const p = this.rooms[1], k = [[.28, 3], [.45, -5], [.62, 4]]; for (const [t, o] of k) { const x = lerp(c.x, p.x, t) + o * .5, z = lerp(c.z, p.z, t) + o; if (this.free(x, z, 1)) { const q = { x, z, y: this.h(x, z), a: r() * TAU, s: 1 }; used.push(q); this.nodes.push({ id: id++, t: 'herb', ...q, n: 1 }); } } }
    for (const t in d.nodes) for (let k = 0; k < d.nodes[t]; k++) { const o = spot(1.3, 7); if (o) this.nodes.push({ id: id++, t, ...o, n: t === 'ore' ? 3 : t === 'bone' ? 2 : 1 }); }
    for (let k = 0; k < d.gim; k++) { const o = spot(6, 18, 24); if (o) this.gims.push({ id: k, ...o }); } for (let k = 0; k < 9; k++) { const o = spot(4.5, 24, 16); if (o) this.traces.push({ id: k, ...o }); }
    for (const t in d.small) for (let k = 0; k < d.small[t]; k++) { const o = spot(5, 24, 11, 40); if (o) this.smalls.push({ t, ...o }); } this.nodes.forEach(n => n.n0 = n.n); return this;
  }
  clampIn(x, z) { const m = this.size / 2 - 4; return [clamp(x, -m, m), clamp(z, -m, m)]; }
}
