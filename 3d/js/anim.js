/* 사람 동작: 읽기, 시간에 맞춰 꺼내기, 섞기 */
import * as L from './load.js';
export const NB = 22; export let NAMES = [], BIND = {}, CLIP = {}, PARENT = []; let D = null;
export async function loadAnim() {
  if (D) return; const b = await L.gz('hum/anim.bin'), n = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, n))), src = new Int16Array(b.slice(4 + n)); NAMES = h.bones.map(q => q[0]); PARENT = h.bones.map(q => q[1]); BIND = h.bind; const W = 3 + NB * 4; D = new Int16Array(src.length);
  for (const k in h.clips) { const [f, d, o] = h.clips[k]; CLIP[k] = { n: f, d, o }; for (let c = 0; c < W; c++) { let a = 0; for (let i = 0; i < f; i++) { a += src[o + c * f + i]; D[o + i * W + c] = a; } } }
}
export const pose = () => ({ q: new Float32Array(NB * 4), h: new Float32Array(3) });
const lerpQ = (o, i, ax, ay, az, aw, bx, by, bz, bw, t) => { if (ax * bx + ay * by + az * bz + aw * bw < 0) { bx = -bx; by = -by; bz = -bz; bw = -bw; } let x = ax + (bx - ax) * t, y = ay + (by - ay) * t, z = az + (bz - az) * t, w = aw + (bw - aw) * t; const l = 1 / Math.hypot(x, y, z, w); o[i] = x * l; o[i + 1] = y * l; o[i + 2] = z * l; o[i + 3] = w * l; };
/* t 초의 자세. loop 이면 끝과 처음을 잇는다 */
export function sample(k, t, loop, out, mir) {
  const c = CLIP[k]; if (!c) throw Error('동작 없음 ' + k); const W = 3 + NB * 4; let u = c.d > 0 ? t / c.d : 0; u = loop ? u - Math.floor(u) : u < 0 ? 0 : u > 1 ? 1 : u; const x = u * (c.n - 1), i = Math.min(c.n - 1, Math.floor(x)), j = Math.min(c.n - 1, i + 1), f = x - i, a = c.o + i * W, b = c.o + j * W, s = 1 / 32767;
  for (let q = 0; q < 3; q++) out.h[q] = (D[a + q] + (D[b + q] - D[a + q]) * f) / 8192;
  for (let q = 0; q < NB; q++) { const p = a + 3 + q * 4, r = b + 3 + q * 4; lerpQ(out.q, q * 4, D[p] * s, D[p + 1] * s, D[p + 2] * s, D[p + 3] * s, D[r] * s, D[r + 1] * s, D[r + 2] * s, D[r + 3] * s, f); }
  if (mir) mirror(out); return out;
}
const MI = []; const T4 = new Float32Array(NB * 4);
function mirror(o) { if (!MI.length) NAMES.forEach((n, i) => { const m = n.slice(0, -1) + (n.endsWith('L') ? 'R' : 'L'); MI[i] = /[LR]$/.test(n) ? NAMES.indexOf(m) : i; }); T4.set(o.q); for (let i = 0; i < NB; i++) { const j = MI[i] * 4, k = i * 4; o.q[k] = T4[j]; o.q[k + 1] = -T4[j + 1]; o.q[k + 2] = -T4[j + 2]; o.q[k + 3] = T4[j + 3]; } o.h[0] = -o.h[0]; }
/* a 와 b 를 섞는다. mask: 뼈마다 세기 */
export function mix(a, b, t, out, mask) { for (let i = 0; i < 3; i++) out.h[i] = a.h[i] + (b.h[i] - a.h[i]) * t * (mask ? mask[0] : 1); for (let i = 0; i < NB; i++) { const k = i * 4, w = mask ? t * mask[i] : t; lerpQ(out.q, k, a.q[k], a.q[k + 1], a.q[k + 2], a.q[k + 3], b.q[k], b.q[k + 1], b.q[k + 2], b.q[k + 3], w); } return out; }
export function copy(a, o) { o.q.set(a.q); o.h.set(a.h); return o; }
/* 뼈 묶음 */
export const mask = f => Float32Array.from(NAMES.map(f));
