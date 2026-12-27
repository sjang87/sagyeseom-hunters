/* 멀리서는 성긴 그물로: 모델 파일(.bin)에 간추린 면 목록을 덧붙인다. 점은 그대로 두고 면만 솎는다.
   목록은 앞 번호와의 차이로 적는다(잘 눌리게).
   lod = 눈에 보이는 그림용(모양, 결, 밝기를 함께 지킨다), sh = 그림자용(모양만 지킨다). 넷째 값은 어긋남(미터).
   쓰기: MO=<meshoptimizer 꾸러미 폴더> node lod.mjs [-n] <파일…>     (-n: 재어 보기만) */
import fs from 'fs'; import zlib from 'zlib'; import path from 'path'; import { pathToFileURL } from 'url';
const { MeshoptSimplifier: S } = await import(pathToFileURL(path.join(process.env.MO, 'meshopt_simplifier.js')).href); await S.ready; S.useExperimentalFeatures = true;
const A = { s: Int16Array, S: Uint16Array, b: Int8Array, B: Uint8Array, I: Uint32Array, f: Float32Array }, dry = process.argv.includes('-n'), files = process.argv.slice(2).filter(a => a !== '-n');
const COL = [.003, .010, .030, .080], FACE = [.0015, .004], SHD = [.012, .05], MIN = 700;
let T0 = 0, T1 = 0;
/* 얼굴: 표정이 움직이는 점과, 입술 뒤에 숨은 입안의 점(js/folk.js 의 mouth 와 같은 셈)을 찾는다. 입안과 볼이 한 면으로 이어지면 입가에 검은 얼룩이 진다 */
function face(P, I, mo, k, bones) {
  const nv = P.length / 3, D = new Float32Array(nv * 9), M = new Float32Array(nv), L = new Uint8Array(nv); ['open', 'smile', 'blink'].forEach((n, a) => { const q = mo[k + ':' + n]; if (q) q[0].forEach((i, j) => { let s = 0; for (let d = 0; d < 3; d++) { const v = q[1][j * 3 + d] / 1e5; D[i * 9 + a * 3 + d] = v; s += v * v; } if (s > .0008 ** 2) L[i] = 1; }); });
  const q = mo[k + ':open'], [, ey, ez] = bones.find(b => b[0] === 'eyeL')[2]; let ly = 0, n = 0; q[0].forEach((i, j) => { if (Math.abs(P[i * 3]) < .012 && P[i * 3 + 2] > ez && q[1][j * 3 + 1] < -100 && P[i * 3 + 1] > ey - .075) { ly += P[i * 3 + 1]; n++; } }); if (n) ly /= n;
  const S = .0016, W = 64, H = 44, x0 = -W * S / 2, y0 = ly - .036, Z = new Float32Array(W * H).fill(-9), at = (x, y) => { const i = (x - x0) / S | 0, j = (y - y0) / S | 0; return i < 0 || j < 0 || i >= W || j >= H ? -1 : j * W + i; };
  for (let t = 0; t < I.length; t += 3) { const [a, b, c] = [0, 1, 2].map(o => [P[I[t + o] * 3], P[I[t + o] * 3 + 1], P[I[t + o] * 3 + 2]]); if (a[2] < ez - .04 || Math.abs(a[0]) > .05 || a[1] < y0 || a[1] > y0 + H * S) continue; for (let u = 0; u <= 6; u++) for (let w = 0; w <= 6 - u; w++) { const e = u / 6, f = w / 6, h = 1 - e - f, k = at(a[0] * h + b[0] * e + c[0] * f, a[1] * h + b[1] * e + c[1] * f); if (k >= 0) Z[k] = Math.max(Z[k], a[2] * h + b[2] * e + c[2] * f); } }
  for (let i = 0; i < nv; i++) { const k = at(P[i * 3], P[i * 3 + 1]); if (k >= 0 && Math.abs(P[i * 3]) < .034 && P[i * 3 + 1] > ly - .021 && P[i * 3 + 1] < ly + .016 && P[i * 3 + 2] > ez - .03 && P[i * 3 + 2] < Z[k] - .0045) M[i] = L[i] = 1; }
  return { D, M, L };
}
/* 건물은 기와와 기둥 같은 작은 조각 수천 개로 되어 있다. 조각마다 같은 쪽을 보는 면들을 네모 한 장으로 편다. 못 펴는 것은 rest 로 돌려준다 */
function pieces(idx, P, N, R, E, drop, C) {
  const nv = P.length / 3, par = new Int32Array(nv).map((_, i) => i), F = x => { while (par[x] !== x) x = par[x] = par[par[x]]; return x; }, G = new Map(), out = [], rest = [];
  for (let t = 0; t < idx.length; t += 3) { const a = F(R[idx[t]]), b = F(R[idx[t + 1]]); par[b] = a; par[F(R[idx[t + 2]])] = F(a); } for (let t = 0; t < idx.length; t += 3) { const r = F(R[idx[t]]); let g = G.get(r); if (!g) G.set(r, g = []); g.push(t); }
  const v = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = a => Math.hypot(...a), nz = a => { const l = len(a) || 1; return a.map(x => x / l); };
  for (const g of G.values()) {
    if (g.length > 64) { for (const t of g) rest.push(idx[t], idx[t + 1], idx[t + 2]); continue; }
    const fs = g.map(t => { const a = v(idx[t]), c = cr(sub(v(idx[t + 1]), a), sub(v(idx[t + 2]), a)), l = len(c); return { t, a: l / 2, n: c.map(x => x / (l || 1)) }; }).sort((a, b) => b.a - a.a), cl = [];
    for (const f of fs) { let c = cl.find(c => dot(c.n, f.n) > .72); if (!c) cl.push(c = { n: f.n, s: [0, 0, 0], a: 0, f: [] }); c.f.push(f); c.a += f.a; for (let k = 0; k < 3; k++) c.s[k] += f.n[k] * f.a; }
    for (const c of cl) {
      const n = nz(c.s), vs = [...new Set(c.f.flatMap(f => [idx[f.t], idx[f.t + 1], idx[f.t + 2]]))], keep = () => { for (const f of c.f) out.push(idx[f.t], idx[f.t + 1], idx[f.t + 2]); }; let best = null; const pa = c.f.reduce((s, f) => s + f.a * Math.max(0, dot(f.n, n)), 0);
      /* 가장 작은 네모: 면마다 한 변의 방향을 대어 본다 */
      const o = v(vs[0]); for (const f of c.f.slice(0, 8)) for (let k = 0; k < 3; k++) { let u = sub(v(idx[f.t + (k + 1) % 3]), v(idx[f.t + k])); const d = dot(u, n); u = nz([u[0] - n[0] * d, u[1] - n[1] * d, u[2] - n[2] * d]); const w = cr(n, u); let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const i of vs) { const q = sub(v(i), o), a = dot(q, u), b = dot(q, w); a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b); } const A = (a1 - a0) * (b1 - b0); if (!best || A < best.A) best = { A, u, w, a0, a1, b0, b1 }; }
      const ea = best.a1 - best.a0, eb = best.b1 - best.b0; if (Math.min(ea, eb) < E * drop) { if (Math.max(ea, eb) < E * 24 || drop > .9) continue; } if (c.f.length < 3) { keep(); continue; }
      const co = [[best.a0, best.b0], [best.a1, best.b0], [best.a1, best.b1], [best.a0, best.b1]].map(([a, b]) => { let m = 1e9, r = -1; for (const i of vs) { const q = sub(v(i), o), d = Math.hypot(dot(q, best.u) - a, dot(q, best.w) - b) + (N[i * 3] * n[0] + N[i * 3 + 1] * n[1] + N[i * 3 + 2] * n[2] < 64 ? .004 : 0); if (d < m) { m = d; r = i; } } return r; });
      if (new Set(co).size < 4) { keep(); continue; } const [p0, p1, p2, p3] = co.map(v), area = dot(cr(sub(p2, p0), sub(p3, p1)), n) / 2; if (area < pa * .72 || area > pa * 1.4) { keep(); continue; }
      /* 그늘이 고르지 않은 벽은 네 귀퉁이만으로 그 그늘을 낼 수 없다: 결을 지키는 쪽으로 넘긴다 */
      if (C && vs.length > 4) { let er = 0; for (const i of vs) { const q = sub(v(i), o), s = (dot(q, best.u) - best.a0) / (ea || 1), t = (dot(q, best.w) - best.b0) / (eb || 1), g = [(1 - s) * (1 - t), s * (1 - t), s * t, (1 - s) * t]; for (let k = 0; k < 4; k++) er = Math.max(er, Math.abs(C[i * 4 + k] - g.reduce((a, w, j) => a + w * C[co[j] * 4 + k], 0)) * (k > 2 ? 1 : .6)); } if (er > 255 * (E > .05 ? .20 : .10)) { for (const f of c.f) rest.push(idx[f.t], idx[f.t + 1], idx[f.t + 2]); continue; } }
      out.push(co[0], co[1], co[2], co[0], co[2], co[3]);
    }
  }
  return [Uint32Array.from(out), Uint32Array.from(rest)];
}
for (const f of files) {
  const z = fs.readFileSync(f), raw = zlib.gunzipSync(z), b = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength), n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), get = q => new A[q[2]](b.slice(4 + n + q[0], 4 + n + q[0] + q[1] * A[q[2]].BYTES_PER_ELEMENT)), bones = (h.meta?.bones || []).map(x => x[2] || x[1]);
  /* 예전에 덧붙인 것은 떼고 다시 만든다 */
  let end = 0; for (const e of Object.values(h.parts)) { delete e.lod; delete e.sh; const see = q => { if (Array.isArray(q) && q.length === 3 && typeof q[2] === 'string' && A[q[2]]) end = Math.max(end, q[0] + q[1] * A[q[2]].BYTES_PER_ELEMENT); else if (q && typeof q === 'object') Object.values(q).forEach(see); }; see(e); }
  end = Math.max(end, 0); const keep = h.lodAt ?? b.byteLength - 4 - n, body = [new Uint8Array(b, 4 + n, keep)]; let at = keep; h.lodAt = keep; const push = b => { const a = b.slice(); for (let i = a.length - 1; i; i--) a[i] -= a[i - 1]; const pad = -at & 3; if (pad) { body.push(new Uint8Array(pad)); at += pad; } const q = [at, a.length, a instanceof Uint32Array ? 'I' : 'S']; body.push(new Uint8Array(a.buffer, a.byteOffset, a.byteLength)); at += a.byteLength; return q; };
  const say = [];
  for (const [k, e] of Object.entries(h.parts)) {
    const idx = Uint32Array.from(get(e.idx)), nt = idx.length / 3; if (nt < MIN || e.x?.k) continue; const q = get(e.pos), nv = q.length / 3, P = new Float32Array(q.length), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < q.length; i++) { const a = i % 3; P[i] = e.lo[a] + q[i] * e.sc[a]; if (P[i] < lo[a]) lo[a] = P[i]; if (P[i] > hi[a]) hi[a] = P[i]; }
    const ext = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]), N = get(e.nor), U = e.uv ? get(e.uv) : null, C = e.col ? get(e.col) : null, J = e.jnt ? get(e.jnt) : null, W = e.wgt ? get(e.wgt) : null, rig = J && bones.length > 1, fc = h.meta?.mo?.[k + ':open'] ? face(P, idx, h.meta.mo, k, h.meta.bones) : null, na = 3 + (U ? 2 : 0) + (C ? 4 : 0) + (rig ? 3 : 0) + (fc ? 10 : 0), X = new Float32Array(nv * na); let uk = 1;
    if (U) { let a3 = 0, a2 = 0; const u = i => [e.ul[0] + U[i * 2] * e.us[0], e.ul[1] + U[i * 2 + 1] * e.us[1]], p = i => [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]]; for (let t = 0; t < idx.length; t += 3) { const [a, b, c] = [p(idx[t]), p(idx[t + 1]), p(idx[t + 2])], [d, g, m] = [u(idx[t]), u(idx[t + 1]), u(idx[t + 2])], x = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], y = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; a3 += Math.hypot(x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]); a2 += Math.abs((g[0] - d[0]) * (m[1] - d[1]) - (g[1] - d[1]) * (m[0] - d[0])); } uk = Math.sqrt(a3 / Math.max(a2, 1e-9)) * (fc ? 1.6 : 1); }
    for (let i = 0; i < nv; i++) { let o = i * na; for (let j = 0; j < 3; j++) X[o++] = N[i * 3 + j] / 127; if (U) { X[o++] = (e.ul[0] + U[i * 2] * e.us[0]) * uk; X[o++] = (e.ul[1] + U[i * 2 + 1] * e.us[1]) * uk; } if (C) for (let j = 0; j < 4; j++) X[o++] = C[i * 4 + j] / 255; if (rig) { let s = 0, c = [0, 0, 0]; for (let j = 0; j < 4; j++) { const w = W[i * 4 + j], r = bones[J[i * 4 + j]]; if (!w || !r) continue; s += w; for (let d = 0; d < 3; d++) c[d] += r[d] * w; } for (let d = 0; d < 3; d++) X[o++] = s ? c[d] / s : 0; } if (fc) { for (let d = 0; d < 9; d++) X[o++] = fc.D[i * 9 + d]; X[o++] = fc.M[i]; } }
    const T = e.idx[2] === 'I' ? Uint32Array : Uint16Array, L = [], town = /house/.test(f), R = S.generatePositionRemap(P, 3); let last = nt;
    for (const E of fc ? FACE : COL) { let src = idx, pre = null; if (town) { if (E < .02) continue; [pre, src] = pieces(idx, P, N, R, E, .5, C); } const w = [E / .45, E / .45, E / .45, ...(U ? (fc ? [1, 1] : [.45, .45]) : []), ...(C ? Array(4).fill(E / (fc ? .05 : .22)) : []), ...(rig ? [.35, .35, .35] : []), ...(fc ? [1, 1, 1, 1, 1, 1, 1, 1, 1, .08] : [])].map(v => v / ext), [I0] = !src.length ? [src] : S.simplifyWithAttributes(src, P, 3, X, na, w, fc ? fc.L : null, 0, E, ['ErrorAbsolute', ...(E > .02 ? ['Prune'] : [])]), I = pre ? Uint32Array.from([...pre, ...I0]) : I0; const t = I.length / 3; if (t > last * .78 || t < 8) continue; last = t; L.push([...push(T.from(I)), E]); say.push(`${k}~${E * 1000}:${(t / 1000).toFixed(1)}`); if (t < 260) break; }
    /* 그림자: 같은 자리의 점을 하나로 묶어 솔기를 넘어 솎는다 */
    const D = []; last = nt; for (const E of SHD) { let src = idx, pre = null; if (town) [pre, src] = pieces(idx, P, N, R, E, E > .03 ? 1 : 2); const [I0] = !src.length ? [src] : S.simplify(src.map(i => R[i]), P, 3, 0, E, ['ErrorAbsolute', 'Prune']), I = pre ? Uint32Array.from([...pre, ...I0]) : I0, t = I.length / 3; if (t > last * .8 || t < 4) continue; last = t; D.push([...push(T.from(I)), E]); say.push(`${k}#${E * 1000}:${(t / 1000).toFixed(1)}`); if (t < 160) break; }
    if (L.length) e.lod = L; if (D.length) e.sh = D;
  }
  let H = new TextEncoder().encode(JSON.stringify(h)); H = Uint8Array.from([...H, ...Array(-H.length & 3).fill(32)]); const u = Buffer.alloc(4); u.writeUInt32LE(H.length); const out = zlib.gzipSync(Buffer.concat([u, H, ...body]), { level: 9 }); T0 += z.length; T1 += out.length;
  console.log(path.basename(f), Object.values(h.parts).reduce((s, e) => s + e.idx[1] / 3000, 0).toFixed(1) + 'k', '|', say.join(' '), '|', (z.length / 1024 | 0) + '→' + (out.length / 1024 | 0) + 'KB'); if (!dry) fs.writeFileSync(f, out);
}
console.log('모두', (T0 / 1048576).toFixed(1), '→', (T1 / 1048576).toFixed(1), 'MB');
