/* 넘어진 몬스터에 뛰어올라 단검으로 마구 찌르고, 자기 무기를 박아 넣은 뒤 뛰어내리기.
   h.rp 는 지금 단계: j 뛰어오르기, s 마구 찌르기, w 마무리 기다리기, f 무기 치켜들기, g 박아 넣고 비틀기, o 뛰어내리기, x 떨쳐지기.
   h.rp0 단계가 시작된 때, h.rn 찌른 수, h.rb 마지막으로 찌른 때, h.rg 채운 만큼(0~1), h.rk 친구에게 보내는 '단계+수' */
import * as THREE from '../lib/three.module.js';
import { G, FX, SND, NET, V, PI, clamp, lerp, rnd, smooth, wrap, angDiff, calmMotion } from './core.js'; import { MON, WTYPE } from './data.js'; import { In } from './input.js'; import { strikeMon, hittable } from './fight.js';
import { isBig, hitAt, gapOf, spotOf, IMP, WRENCH, FLY, LAND, LIFT } from './mount.js';
const p = V(), n = V(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), FULL = 24, LIMIT = 330;
/* 연타는 등의 결정이나 등껍질에 들어간다 */
const partOf = m => Object.keys(MON[m.kind].parts).find(k => ['shell', 'back', 'wing', 'horn'].includes(k));
/* 이 힘으로 몸이 움찔한다. 방장의 몬스터만 직접 흔들고, 친구 화면에는 방장이 보낸 자세로 보인다 */
export const jolt = (m, k = 1) => { if (!m.remote) m.kick({ hp: -3.4 * k, mo: 7 * k, bp: rnd(-.9, .9) * k, br: rnd(-1.5, 1.5) * k, by: -1.1 * k, hy: rnd(-2.6, 2.6) * k }); };
export function startRide(h, m) {
  h.drawn = false; h.sw = 0; h.start('ride', 0, { rm: m, rp: 'j', rp0: 0, rn: 0, rb: -99, rg: 0, rk: 'j0', rs0: 0, hs: new Set(), jx: h.x, jy: h.y, jz: h.z, jr: h.ry, vx: 0, vz: 0 }); m.rode = 1; m.rcd = 1200;
  SND.play('ride', h); if (NET.host) m.sT = Math.max(m.sT, 60); NET.ev?.(['rd', m.uid]);
}
const go = (h, k) => { h.rp = k; h.rp0 = h.at; h.rk = k + h.rn; };
export function ride(h) {
  const m = h.rm, t = h.at - h.rp0, k0 = h.rp; if (k0 === 'o' || k0 === 'x') { fly(h, m, t); return; } if (!m || !hittable(m) || m.st !== 'down' && h.at > 30) { leave(h, m, 'o'); return; }
  m.seat(p, q); e.setFromQuaternion(q); h.y0 = p.y;
  if (k0 === 'j') {
    const k = smooth(LIFT, 22, t); h.x = lerp(h.jx, p.x, k); h.z = lerp(h.jz, p.z, k); h.y = lerp(h.jy, p.y, k) + Math.sin(k * PI) * 1.25; h.ry = wrap(h.jr + angDiff(h.jr, e.y) * smooth(2, 18, t));
    if (t === LIFT) { SND.play('roll', h); FX.dust(h.x, h.y, h.z, 5); } if (t === 22) { SND.play('land', h); jolt(m, .8); G.cam.shake(.24); FX.dust(p.x, p.y, p.z, 4); } if (t >= 25) { go(h, 's'); h.rs0 = h.at; h.rb = h.at - 99; In.buf.atk = Math.min(In.buf.atk || 0, 6); } return;
  }
  h.x = p.x; h.y = p.y; h.z = p.z; h.ry = e.y;
  if (k0 === 's') {
    const u = h.at - h.rb, g = gapOf(h.rn); if (h.rn && u === hitAt(h.rn)) blow(h, m); if (h.act !== 'ride' || h.rm !== m) return;
    if (h.rg >= 1 && u >= hitAt(h.rn) + 4) { go(h, 'w'); In.buf.atk = 0; SND.play('charge2', h); return; } if (In.has('roll') && h.at - h.rs0 > 12) { In.take('roll'); leave(h, m, 'o'); return; }
    if (h.rg < 1 && u >= g && (In.take('atk') || In.down('atk') && u >= g + 3)) { h.rn++; h.rb = h.at; h.rk = 's' + h.rn; } else if (h.at - h.rs0 > LIMIT && u > g) leave(h, m, 'x'); return;
  }
  if (k0 === 'w') { if (t > 5 && In.take('atk') || t > 44) { go(h, 'f'); SND.play('charge3', h); } return; }
  if (k0 === 'f') { if (t === 7) { h.drawn = true; h.sw = 0; SND.play('draw', h); } if (t === IMP - 9) { SND.play('heavy', h); if (!NET.on && !calmMotion.matches) G.slow = 26; } if (t >= IMP) drive(h, m); return; }
  if (k0 === 'g') { if (t === 9 || t === 17) { m.spot(2, p, n); SND.play('stab', { x: p.x, y: p.y, z: p.z, rate: .8 }); FX.stab(m, 2, p, n, 1, 1); jolt(m, 1.4); G.cam.shake(.4); } if (t >= WRENCH) { SND.play('stab2', h); m.spot(2, p, n); FX.rip(m, p, n); topple(m); NET.ev?.(['rf', m.uid]); leave(h, m, 'o'); } }
}
/* 한 번 찌르기 */
function blow(h, m) {
  const b = isBig(h.rn), k = spotOf(h.rn); m.spot(k, p, n); h.rg = Math.min(1, h.rg + (b ? 2 : 1) / FULL); const g = h.rg, x = p.x, y = p.y, z = p.z, o = { x, y, z };
  FX.stab(m, k, p, n, b ? 1 : 0, g); SND.play(b ? 'stab2' : 'stab', { ...o, rate: .92 + g * .26 }); if (b) SND.play('cry', m); jolt(m, b ? 1.5 : .8); G.cam.shake(b ? .5 + g * .2 : .16 + g * .12); G.cam.kick = -(b ? .5 : .16) - g * .16;
  strikeMon(m, partOf(m), { fixed: Math.max(1, Math.round(G.stat.atk * (b ? .40 : .15) * rnd(.95, 1.05))), kind: 'cut', snd: 0, ...o, hs: b ? 6 : 2, big: 0, stun: 0 });
}
/* 마지막 한 방: 무기를 깊이 박는다 */
function drive(h, m) {
  m.spot(2, p, n); const x = p.x, y = p.y, z = p.z, w = h.wt; go(h, 'g'); SND.play('impale', h); SND.play('cry', m); FX.impale(m, p, n, w); G.cam.kick = -1.3; G.cam.shake(1.15); jolt(m, 3);
  strikeMon(m, partOf(m), { fixed: Math.round(G.stat.atk * (w === 'hammer' ? 3.6 : 3.2)), kind: WTYPE[w].kind, snd: 0, x, y, z, hs: 17, big: 3, stun: 0 });
}
/* 등에서 벗어나 몬스터 옆 빈자리로 */
function leave(h, m, how) {
  const F = G.area, R = m ? (m.r || 2) + 2.3 : 1.5, cx = m ? m.x : h.x, cz = m ? m.z : h.z, /* 배가 보이는 쪽으로 내린다 */ side = m ? m.ry + PI / 2 * (m.X.bs || -1) * (m.side || 1) : h.ry, c = G.cam?.cam?.position; let b = null, bs = 1e9;
  for (let i = 0; i < 16; i++) for (const r of [R, R + 1.2]) { const a = side + i * PI / 8, x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r; if (!F.free(x, z, .45) || G.mons.some(o => o !== m && o.st !== 'dead' && Math.hypot(o.x - x, o.z - z) < (o.r || 2) + .5)) continue; const s = Math.abs(angDiff(side, a)) * 1.2 + (c ? Math.hypot(c.x - x, c.z - z) * .12 : 0) + (r - R); if (s < bs) { bs = s; b = [x, z]; } }
  if (!b) b = [h.x, h.z]; h.lx0 = h.x; h.ly0 = h.y; h.lz0 = h.z; [h.lx1, h.lz1] = b; h.ly1 = F.h(b[0], b[1]); h.lr0 = h.ry; const a = m ? Math.atan2(m.x - b[0], m.z - b[1]) : h.ry; h.lr1 = a; go(h, how); h.inv = 90; if (how === 'x') { SND.play('hurt', h); NET.ev?.(['ro', m?.uid]); if (m) shaken(m); FX.word(h.x, h.y + 1.6, h.z, '으앗!', '#ffd0a0', 1); } else SND.play('roll', h);
}
function fly(h, m, t) {
  const x = h.rp === 'x', D = FLY + (x ? 4 : 0), k = clamp(t / D), j = 1 - (1 - k) ** 1.15; h.x = lerp(h.lx0, h.lx1, j); h.z = lerp(h.lz0, h.lz1, j); h.y = lerp(h.ly0, h.ly1, k * k * .55 + k * .45) + Math.sin(k * PI) * (x ? 1.9 : 1.55); h.ry = wrap(h.lr0 + angDiff(h.lr0, h.lr1) * smooth(.05, .7, k));
  if (t === D) { SND.play('land', h); FX.dust(h.x, h.y, h.z, x ? 10 : 7); G.cam.shake(x ? .4 : .2); if (x) { h.rm = null; h.rp = ''; h.start('lie', 62, { kx: Math.sin(h.ry + PI) * 1.6, kz: Math.cos(h.ry + PI) * 1.6 }); return; } } if (t > D) { h.x = h.lx1; h.z = h.lz1; h.y = G.area.h(h.x, h.z); }
  if (t >= D + LAND || t > D + 4 && (In.has('atk') || In.has('roll') || In.move().some(v => v))) { h.rm = null; h.rp = ''; h.vx = h.vz = 0; h.end(); }
}
/* 방장: 박힌 무기가 뽑히면 크게 넘어져 한참 못 일어난다. 떨쳐냈으면 곧 일어난다 */
export function topple(m) { if (m.st === 'dead') return; if (!m.remote) m.knock('down', 660); m.rode = 1; m.rcd = 2700; m.crash = 26; }
export function shaken(m) { if (!m.remote && m.st === 'down') m.sT = Math.min(m.sT, 44); m.rode = 1; m.rcd = 1500; }
