/* 작은 동물과 짝꿍 콩이 (각자 화면에서 따로 움직인다) */
import { G, FX, SND, TAU, clamp, rnd, angDiff, wrap, dirTo, ease } from './core.js'; import { hitMe, strikeMon, hittable, nearMon, lob } from './fight.js';
const DT = 1 / 60;
export const newSmall = (t, x, z, mad) => ({ t, x, z, y: G.area.h(x, z), px: x, pz: z, up: t === 'bee' ? 1.2 : .45, ry: rnd(TAU), hp: t === 'sheep' ? 2 : 1, st: mad ? 'mad' : '', w: rnd(60, 200) | 0, v: 0, a: 0, n: rnd(999) | 0, s: rnd(.9, 1.12), walk: rnd(9), life: rnd(50) });
const turn = (s, a, k) => { s.ry = wrap(s.ry + angDiff(s.ry, a) * ease(k, DT)); };
export function updSmall() {
  const h = G.me, F = G.area; for (const s of G.small) {
    s.n++; s.px = s.x; s.pz = s.z; if (s.calm > 0) s.calm--; const d = Math.hypot(h.x - s.x, h.z - s.z); if (d > 70) continue; const go = (a, v, r) => { const x = s.x, z = s.z; F.move(s, Math.sin(a) * v * DT, Math.cos(a) * v * DT, r); s.v += (Math.hypot(s.x - x, s.z - z) * 60 - s.v) * .2; s.walk += Math.hypot(s.x - x, s.z - z); }; if (s.kx || s.kz) { F.move(s, s.kx * DT, s.kz * DT, .4); s.kx *= .88; s.kz *= .88; if (Math.abs(s.kx) + Math.abs(s.kz) < .1) s.kx = s.kz = 0; }
    if (s.t === 'bee') {
      s.up = 1.25 + Math.sin(s.n * .08) * .22; if (s.st === 'dash') { go(s.a, 12, .25); s.up = 1; if (d < .85 && !G.menu && hitMe(6, 0, s.x, s.z)) { s.st = ''; s.calm = 480; } if (--s.w <= 0) { s.st = 'mad'; s.w = 80; } }
      else if (d < (s.st === 'mad' ? 12 : 4) && !(s.calm > 0) && !(G.fightT > 240) && G.mode === 'field' && !['down', 'ride'].includes(h.act)) { s.st = 'mad'; const a = dirTo(s, h); turn(s, a, 8); if (d > 3) go(a, 4.4, .25); if (--s.w <= 0 && d < 5.6) { s.st = 'dash'; s.a = a; s.w = 26; SND.play('bee', s); } } else { s.st = ''; if (--s.w <= 0) { s.a = rnd(TAU); s.w = rnd(50, 140) | 0; s.go = rnd() < .7; } if (s.go) { turn(s, s.a, 4); go(s.a, 1.4, .25); } }
    } else if (s.st === 'run') { const a = dirTo(h, s) + Math.sin(s.n * .05) * .5; turn(s, a, 7); go(s.ry, 5.4, .55); if (--s.w <= 0) s.st = ''; } else { if (d < 5 && h.act === 'atk') { s.st = 'run'; s.w = 110; } if (--s.w <= 0) { s.go = rnd() < .45; s.a = rnd(TAU); s.w = rnd(90, 260) | 0; } if (s.go) { turn(s, s.a, 2.4); go(s.ry, .8, .55); } else s.v *= .9; }
    s.y = F.h(s.x, s.z); s.life += DT;
  } G.small = G.small.filter(s => { if (s.dead) FX.smallGone(s); return !s.dead; });
}
/* 콩이: 뒤를 졸졸 따라다니다가, 싸울 때는 폴짝 뛰어 들이받고, 위험하면 하트를 던져 준다 */
export class Bean {
  constructor(x, z, owner) { Object.assign(this, { x, z, y: 0, px: x, pz: z, up: 0, ry: 0, t: 0, cd: 80, heal: 600, st: '', sT: 0, owner, v: 0, walk: 0, say: 0, joy: 0, life: rnd(9), sq: 0, sqv: 0 }); }
  update() {
    const h = this.owner, mine = h === G.me, F = G.area; this.t++; this.life += DT; this.px = this.x; this.pz = this.z; if (this.say > 0) this.say--; if (this.sT > 0) this.sT--; if (this.joy > 0) this.joy--; const m = mine && G.mode === 'field' && nearMon(h.x, h.z, 14);
    this.sqv += (-this.sq * 260 - this.sqv * 12) * DT; this.sq += this.sqv * DT; const go = (dx, dz) => { const x = this.x, z = this.z; F.move(this, dx * DT, dz * DT, .3); const v = Math.hypot(this.x - x, this.z - z) * 60; this.v += (v - this.v) * .25; this.walk += v * DT; };
    if (this.st === 'ko') { this.v = 0; if (this.sT <= 0) { this.st = ''; this.sqv = -6; FX.dust(this.x, this.y, this.z, 4); } this.y = F.h(this.x, this.z); return; }
    if (this.st === 'hop') { const k = 1 - this.sT / 26; this.up = Math.sin(k * Math.PI) * 1.9; this.x += this.vx * DT; this.z += this.vz * DT; this.y = F.h(this.x, this.z); if (this.sT <= 0) { this.st = ''; this.up = 0; this.sqv = -7; if (this.tm && hittable(this.tm)) { let b = null, bd = 1e9; for (const q of this.tm.hits) { const d = Math.hypot(q.x - this.x, q.y - this.y - .8, q.z - this.z) - q.r; if (d < bd) { bd = d; b = q; } } if (b && bd < 1.5) strikeMon(this.tm, b.id, { fixed: Math.round(G.stat.atk * .09), kind: 'blunt', x: b.x + (this.x - b.x) * .6, y: this.y + 1, z: b.z + (this.z - b.z) * .6, hs: 0, bean: 1 }); } } return; }
    this.up = 0; if (mine) { if (this.heal > 0) this.heal--; if (G.mode === 'field' && this.heal <= 0 && h.hp < G.stat.hp * .55 && h.act !== 'down') { this.heal = G.stat.has('snail', 2) ? 1500 : 2500; this.say = 90; this.sqv = 6; SND.play('bell', this); lob({ k: 'love', own: 1, x0: this.x, y0: this.y + .7, z0: this.z, x1: h.x, z1: h.z, d: 26, h: 2 }); } }
    let tx = h.x - Math.sin(h.ry - .7) * 1.5, tz = h.z - Math.cos(h.ry - .7) * 1.5, sp = 5.2; if (m && !['calm', 'travel', 'sleep', 'dead'].includes(m.st) && h.act !== 'down') { const a = dirTo(m, this), R = (m.r || 2) + 2; tx = m.x + Math.sin(a) * R; tz = m.z + Math.cos(a) * R; sp = 5.6; if (this.cd > 0) this.cd--; if (Math.hypot(this.x - m.x, this.z - m.z) < R + 1.4 && this.cd <= 0) { this.cd = 150; this.st = 'hop'; this.sT = 26; this.tm = m; const dx = m.x - this.x, dz = m.z - this.z, l = Math.hypot(dx, dz) || 1, v = clamp(l - m.r * .7, .5, 4) / 26 * 60; this.vx = dx / l * v; this.vz = dz / l * v; this.ry = Math.atan2(dx, dz); this.sqv = 5; SND.play('hop', this); return; } }
    const dx = tx - this.x, dz = tz - this.z, d = Math.hypot(dx, dz), far = Math.hypot(h.x - this.x, h.z - this.z); if (far > 24) { this.x = this.px = h.x - Math.sin(h.ry) * 1.6; this.z = this.pz = h.z - Math.cos(h.ry) * 1.6; this.y = F.h(this.x, this.z); FX.poof(this.x, this.y + .4, this.z, '#bfe6a0'); return; } if (d > .5) { const v = Math.min(d * 4, sp + (d > 4 ? 3.4 : 0)); go(dx / d * v, dz / d * v); turn(this, Math.atan2(dx, dz), 9); } else { this.v *= .8; turn(this, dirTo(this, m || h), 3); } this.y += (F.h(this.x, this.z) - this.y) * .4;
  }
  hit() { if (this.st === 'ko') return; this.st = 'ko'; this.sT = 260; this.up = 0; FX.poof(this.x, this.y + .4, this.z, '#bfe6a0'); SND.play('beanhit', this); }
}
