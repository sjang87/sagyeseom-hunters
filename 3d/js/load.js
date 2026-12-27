/* 파일 읽기. 진행률을 모아서 알려 준다. */
import * as THREE from '../lib/three.module.js';
export const BASE = new URL('../assets/', import.meta.url).href; export const VER = '?v=1';
/* 다시 구운 것만 번호를 올린다: 나머지는 이미 받아 둔 것을 그대로 쓴다 */
const NEW = /^((tree\/(bush2?|cherry2?|elder|maple2?|oak|pine2?)|f_sky\/h|house\/(hearth|smith|cook|gate))\.bin|sky\/\w+\.webp|prop\/node(\.bin|_[cmn]\.\w+))$/, ver = u => NEW.test(u) ? '?v=2' : VER;
export const prog = { n: 0, d: 0, p: 0, on: null, say(k) { prog.p = k; prog.on?.(); } }; const tick = p => { prog.on?.(prog.d, prog.n); return p; };
const track = p => { prog.n++; return p.then(x => { prog.d++; tick(); return x; }, e => { prog.d++; tick(); throw e; }); };
const get = async (u, k) => { for (let i = 0; ; i++) { try { const r = await fetch(BASE + u + ver(u)); if (!r.ok) throw Error(u + ' ' + r.status); return await r[k](); } catch (e) { if (i > 2) throw e; await new Promise(f => setTimeout(f, 400 * (i + 1))); } } };
export const json = u => track(get(u, 'json'));
export const gz = u => track(get(u, 'blob').then(async b => new Response(b.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()));
export const bmp = (u, max) => track(get(u, 'blob').then(async b => { let o = { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }; let m = await createImageBitmap(b, o); if (max && m.width > max) { const k = max / m.width, n = await createImageBitmap(m, { ...o, resizeWidth: max, resizeHeight: Math.round(m.height * k), resizeQuality: 'high' }); m.close(); m = n; } return m; }));
const cache = new Map();
/* 그래픽 장치로 넘어간 그림은 여기 것을 놓아준다(t.onUpdate). 땅 그림(nomip)은 다시 읽으므로 남긴다 */
export function tex(u, o = {}) {
  const k = u + JSON.stringify(o); if (cache.has(k)) return cache.get(k);
  const p = bmp(u, o.max).then(m => { const t = new THREE.Texture(m); t.flipY = false; t.colorSpace = o.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; if (o.rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; if (o.nomip) { t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } t.anisotropy = o.aniso ?? 4; t.needsUpdate = true; if (!o.nomip) t.onUpdate = () => { t.onUpdate = null; m.close(); }; return t; });
  cache.set(k, p); return p;
}
/* 여러 장을 한 묶음(배열 질감)으로 */
export async function texArray(us, size, srgb) {
  const c = new OffscreenCanvas(size, size), g = c.getContext('2d', { willReadFrequently: true }), d = new Uint8Array(size * size * 4 * us.length), ms = await Promise.all(us.map(u => bmp(u)));
  ms.forEach((m, i) => { g.globalCompositeOperation = 'copy'; g.drawImage(m, 0, 0, size, size); d.set(g.getImageData(0, 0, size, size).data, i * size * size * 4); m.close(); });
  const t = new THREE.DataArrayTexture(d, size, size, us.length); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; t.onUpdate = () => { t.onUpdate = null; t.source.data = { data: null, width: size, height: size, depth: us.length }; }; return t;
}
/* 사냥터가 저 혼자 쓰려고 지은 그림들(땅 묶음, 먼 나무 그림판): 떠날 때 한꺼번에 내린다 */
const own = new Set(); export const mine = t => (own.add(t), t); export function dropMine() { for (const t of own) t.dispose(); own.clear(); }
/* 다 쓴 그림은 메모리에서 내린다 */
export function drop(re) { for (const [k, p] of cache) if (re.test(k)) { cache.delete(k); p.then(t => { t.dispose(); t.image?.close?.(); }, () => {}); } }
