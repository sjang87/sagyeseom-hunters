/* 사냥터나 마을 하나를 통째로 세우고, 떠날 때 치운다 */
import * as THREE from '../lib/three.module.js';
import * as L from './load.js'; import { dropBin } from './model.js'; import { U } from './mat.js'; import { Sky } from './sky.js'; import { Land } from './land.js'; import { Flora } from './flora.js'; import { water } from './water.js'; import { LOOK } from './fields.js';
const BASE = { key: .2, adapt: .6, adMax: 2, exp: 1.5, sat: 1.06, con: 1.05, tint: [1, 1, 1], shadow: [0, 0, 0], vig: .32, bloom: .055, rays: .5, dof: 0, grain: .0035 };
/* 그래픽카드 메모리에서 내리기 */
export function dump(o) { o.traverse(e => { e.geometry?.dispose(); for (const m of [e.material, e.customDepthMaterial].flat()) if (m) { for (const k in m.uniforms || {}) { const t = m.uniforms[k]?.value; if (t?.isTexture && t !== U.uLand.value && t !== U.uHgt.value) t.dispose(); } for (const k of ['map', 'normalMap', 'roughnessMap', 'alphaMap']) m[k]?.dispose?.(); m.dispose(); } }); o.removeFromParent(); }
export class World {
  constructor(g) { this.g = g; this.sky = new Sky(g); this.id = ''; }
  async load(id) {
    if (this.id === id) return this.land; this.clear(); const g = this.g, K = this.K = LOOK[id], land = this.land = new Land(g); this.id = id; await Promise.all([this.sky.set(K.pano || id, K.sky), land.load(id, K.land)]); U.uFogP.value.z = K.fogY ?? land.f.rooms[1]?.y ?? 0;
    const fl = this.fl = new Flora(g, land), T = land.f.trees || [], R = land.f.rocks || []; await Promise.all([T.length ? fl.trees(T, K.trees) : 0, R.length ? fl.rocks(R, K.rocks) : 0]); if (K.flowers) fl.flowers(K.flowers); if (K.drift) fl.drift(K.drift); this.wa = land.water > -50 ? await water(g, land, this.sky, K.water) : null;
    for (const [k, v] of Object.entries({ ...BASE, ...K.grade })) Array.isArray(v) ? g.grade[k].setRGB(...v) : g.grade[k] = v; return land;
  }
  clear() { if (!this.id) return; const id = this.id; this.id = ''; for (const o of [this.land?.grp, this.fl?.grp, this.wa]) if (o) dump(o); this.land?.ht?.dispose(); this.land = this.fl = this.wa = null; L.drop(new RegExp(`^(f_${id}/|sky/|tree/|land/)`)); dropBin(/^tree\//); }
  update(cam) { this.land.update(cam); this.fl.update(cam); }
}
