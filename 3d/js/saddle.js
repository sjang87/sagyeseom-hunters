/* 넘어진 몬스터에 올라타 연타하기 */
import * as THREE from '../lib/three.module.js';
import { G, FX, SND, V, lerp, rnd, smooth } from './core.js'; import { MON, WTYPE } from './data.js'; import { In } from './input.js'; import { strikeMon, hittable } from './fight.js';
const p = V(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ');
export function ride(h) {
  const m = h.rm; if (!m || !hittable(m) || m.st !== 'down' && h.at > 25) { off(h, m); return; }
  m.seat(p, q); const k = smooth(0, 20, h.at); h.x = lerp(h.jx, p.x, k); h.z = lerp(h.jz, p.z, k); h.y = lerp(h.jy, p.y, k) + Math.sin(k * Math.PI) * 1.4; e.setFromQuaternion(q); h.ry = e.y; h.tilt = k > .95 ? [e.x * .8, e.z * .8] : null; h.rideT = (h.rideT || 0) + (h.rh > 0 ? 1.9 : .5) / 60; if (h.rh > 0) h.rh--;
  const id = Object.keys(MON[m.kind].parts).find(k => ['shell', 'back', 'wing', 'horn'].includes(k)), at = () => ({ x: h.x + rnd(-.5, .5) + Math.sin(h.ry) * .5, y: h.y + .15, z: h.z + rnd(-.5, .5) + Math.cos(h.ry) * .5 });
  if (h.at > 22 && h.at < 150 && h.at - (h.rt || 0) >= 7 && (In.take('atk') || In.down('atk') && h.at % 14 === 0)) { h.rt = h.at; h.rh = 16; strikeMon(m, id, { fixed: Math.round(G.stat.atk * .17), kind: WTYPE[h.wt].kind, ...at(), hs: 1, stun: 0 }); }
  if (h.at >= 150) { strikeMon(m, id, { fixed: Math.round(G.stat.atk * 2.2), kind: 'blunt', ...at(), hs: 12, big: 3, stun: 0 }); FX.word(h.x, h.y + 2, h.z, '내려찍기!', '#ffe45e', 1); SND.play('land', h); off(h, m); }
}
function off(h, m) { h.tilt = null; h.rm = null; h.end(); if (m) { const a = m.ry + Math.PI / 2 * (Math.random() < .5 ? 1 : -1), F = G.area; for (let i = 0; i < 40; i++) { if (F.free(h.x, h.z, .4) && Math.hypot(h.x - m.x, h.z - m.z) > (m.r || 2) + .3) break; h.x += Math.sin(a) * .12; h.z += Math.cos(a) * .12; } } h.y = G.area.h(h.x, h.z); h.px = h.x; h.pz = h.z; h.py = h.y; h.vx = h.vz = 0; h.inv = 50; h.start('hurt', 14, { kx: 0, kz: 0 }); }
