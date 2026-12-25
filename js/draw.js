'use strict';
/* 움직이는 것들을 그리는 곳. 몬스터는 부위별 조각을 이어 붙여 그린다. */

/* p: 자세. hx,hy,hr 머리 / by,br 몸 / tr 꼬리 / w 날개·다리 / sp 회전 / md 1이면 웅크림 / sq 찌그러짐 */
const POSE = ['hx', 'hy', 'hr', 'by', 'br', 'tr', 'w', 'sp', 'md', 'sq'];
const newPose = () => Object.fromEntries(POSE.map(k => [k, 0]));

const cry = (c, m, ...a) => { if (!m.nc) put(c, ...a); };
const DRAW = {
  snail(c, m) {
    const p = m.p, b = m.brk, sh = b.shell ? S.snShellB : S.snShell, bob = Math.sin(m.t * .05) * 1.2;
    if (p.md > .5) { put(c, sh, 0, -30, p.sp); if (!b.shell) { c.save(); c.translate(0, -30); c.rotate(p.sp); cry(c, m, S.crysBig, -14, -22, -.5); cry(c, m, S.crysMid, 12, -24, .4); c.restore(); } return; }
    const w = Math.sin(m.walk) * 2;
    put(c, m.sev ? S.snTailCut : S.snTail, -28 - w * .5, -1, p.tr); if (!m.sev) cry(c, m, S.crysSmall, -44 - w * .5, -8, -.7 + p.tr);
    put(c, S.snFoot, 0, 0, 0, 1 + Math.sin(m.walk) * .035, 1);
    put(c, S.snHead[m.eye], 25 + p.hx + w * .4, -2 + p.hy, p.hr); if (!b.head) cry(c, m, S.crysMid, 34 + p.hx, -36 + p.hy, .15 + p.hr);
    put(c, sh, -5, -33 + bob + p.by, p.br);
    if (!b.shell) { cry(c, m, S.crysBig, -20, -56 + bob + p.by, -.35 + p.br); cry(c, m, S.crysMid, 9, -59 + bob + p.by, .3 + p.br); }
  },
  turtle(c, m) {
    const p = m.p, b = m.brk, sh = b.shell ? S.ttShellB : S.ttShell, s = Math.sin(m.walk) * 3, bob = Math.abs(Math.sin(m.walk)) * -1.4;
    if (p.md > .5) { const k = Math.cos(p.sp), q = Math.abs(k) < .2 ? .2 * Math.sign(k || 1) : k; put(c, sh, 0, 0, Math.sin(p.sp * .5) * .08, q, 1); if (!b.shell) cry(c, m, S.crysBig, 6 * q, -42, 0); return; }
    put(c, S.ttLegB, -18 - s, -12); put(c, S.ttLegB, 27 + s, -13);
    put(c, m.sev ? S.ttTailCut : S.ttTail, -32, -7 + bob, p.tr); if (!m.sev) cry(c, m, S.crysSmall, -50, -18 + bob, -.7);
    put(c, S.ttHead[m.eye], 31 + p.hx, -11 + bob + p.hy, p.hr); if (!b.head) cry(c, m, S.crysSmall, 42 + p.hx, -31 + bob + p.hy, -.1 + p.hr);
    put(c, sh, 0, -8 + bob + p.by, p.br);
    if (!b.shell) { cry(c, m, S.crysBig, -18, -48 + bob + p.by, -.35); cry(c, m, S.crysMid, 14, -52 + bob + p.by, .25); }
    put(c, S.ttLeg, -26 + s, -12); put(c, S.ttLeg, 21 - s + p.w * 6, -13 - p.w * 8); if (!b.paw) cry(c, m, S.crysSmall, 27 - s + p.w * 6, -7 - p.w * 8, .9);
  },
  hedge(c, m) {
    const p = m.p, b = m.brk, s = Math.sin(m.walk) * 3.4, bob = Math.abs(Math.sin(m.walk)) * -2;
    if (p.md > .5) { put(c, S.hgBall, 0, -31, p.sp, 1 + p.sq * .5, 1 - p.sq); if (!b.back) { c.save(); c.translate(0, -31); c.rotate(p.sp); cry(c, m, S.crysBig, -4, -24); c.restore(); } return; }
    put(c, m.sev ? S.hgTailCut : S.hgTail, -32, -14 + bob, p.tr); if (!m.sev) cry(c, m, S.crysSmall, -48, -16 + bob, -.7);
    put(c, S.hgPaw, -10 + s, -7); put(c, b.back ? S.hgBodyB : S.hgBody, 0, bob + p.by, p.br, 1 + p.sq * .4, 1 - p.sq * .3);
    if (!b.back) { cry(c, m, S.crysBig, -16, -58 + bob + p.by, -.4); cry(c, m, S.crysMid, 8, -62 + bob + p.by, .2); }
    put(c, S.hgHead[m.eye], 21 + p.hx, -8 + bob + p.hy, p.hr); if (!b.head) cry(c, m, S.crysSmall, 36 + p.hx, -30 + bob + p.hy, .3 + p.hr);
    put(c, S.hgPaw, -18 - s, -5); put(c, S.hgPaw, 18 - s + p.w * 12, -6 - p.w * 14, -p.w * .8); if (!b.paw) cry(c, m, S.crysSmall, 24 - s + p.w * 12, -2 - p.w * 14, 1);
  },
  owl(c, m) {
    const p = m.p, b = m.brk, fly = m.z > 6, bob = Math.sin(m.t * .06) * 1.2, fl = fly ? Math.sin(m.t * .3) * .6 + 1.5 : Math.sin(m.t * .04) * .05, W = b.wing ? S.owWingB : S.owWing, a = p.w + fl;
    const wing = (x, y, r, f) => { c.save(); c.translate(x, y); c.scale(f, 1); put(c, W, 0, 0, r); c.restore(); };
    put(c, m.sev ? S.owTailCut : S.owTail, -18, -20 + bob, p.tr); if (!m.sev) cry(c, m, S.crysSmall, -38, -10 + bob, -.9);
    wing(24, -48 + bob, a, -1);
    put(c, S.owFoot, -9, -5 + (fly ? 3 : 0)); put(c, S.owFoot, 11 + p.w * -3, -5 + (fly ? 3 : 0)); if (!b.claw) cry(c, m, S.crysSmall, 14, 1, .9);
    put(c, S.owBody, 0, -2 + bob + p.by, p.br, 1 + p.sq * .3, 1 - p.sq * .3);
    wing(-22, -47 + bob, a, 1); if (!b.wing) cry(c, m, S.crysMid, -30, -50 + bob, -.6 + a * .3);
    put(c, S.owFace[m.eye], 5 + p.hx, -58 + bob + p.hy, p.hr); if (!b.head) cry(c, m, S.crysMid, 10 + p.hx, -78 + bob + p.hy, .1 + p.hr);
  },
  whale(c, m) {
    const p = m.p, b = m.brk, bob = Math.sin(m.t * .03) * 3 - 8;
    put(c, m.sev ? S.whTailCut : S.whTail, -72, -44 + bob, p.tr + Math.sin(m.t * .05) * .12); if (!m.sev) cry(c, m, S.crysMid, -98, -44 + bob, -.7);
    put(c, S.whFinB && b.fin ? S.whFinB : S.whFin, 40, -18 + bob, -.25 + p.w * .5 + Math.sin(m.t * .05) * .15, .8, .8);
    put(c, S.whBody, 0, bob + p.by, p.br + p.hr * .3);
    c.save(); c.translate(0, bob + p.by); c.rotate(p.br + p.hr * .3);
    put(c, S.whFace[m.eye], 52, -46); if (!m.nc) put(c, b.horn ? S.whHornB : S.whHorn, 54, -55, .35); c.restore();
    put(c, b.fin ? S.whFinB : S.whFin, 12, -16 + bob, p.w + Math.sin(m.t * .05 + 1) * .2); if (!b.fin) cry(c, m, S.crysSmall, -4, -4 + bob, -.8 + p.w);
  },
};

const buf = document.createElement('canvas'); buf.width = 280; buf.height = 210; const bx = buf.getContext('2d');
const flashBuf = document.createElement('canvas'); flashBuf.width = 280; flashBuf.height = 210; const fbx = flashBuf.getContext('2d');
function drawMonster(c, m, ox, oy) {
  bx.setTransform(1, 0, 0, 1, 0, 0); bx.clearRect(0, 0, 280, 210); bx.imageSmoothingEnabled = false;
  const k = m.scale || 1, q = m.p.sq * (m.p.md > .5 ? 0 : .25);
  bx.setTransform(m.face * k * (1 + q), 0, 0, k * (1 - q), 140, 178); if (m.tilt) { bx.translate(0, -22); bx.rotate(m.tilt); bx.translate(0, 22 - Math.abs(m.tilt) * 6); } DRAW[m.kind](bx, m); bx.setTransform(1, 0, 0, 1, 0, 0);
  const tint = m.flash > 0 ? ['#fff8e2', .42] : m.rage > 0 && (m.t >> 3) % 2 ? ['#ff4a3d', .16] : m.pois > 0 ? ['#b04ae0', .22] : m.hard ? ['#7a2ad0', .12] : null;
  if (tint) { fbx.globalCompositeOperation = 'source-over'; fbx.globalAlpha = 1; fbx.clearRect(0, 0, 280, 210); fbx.drawImage(buf, 0, 0); fbx.globalCompositeOperation = 'source-atop'; fbx.globalAlpha = tint[1]; fbx.fillStyle = tint[0]; fbx.fillRect(0, 0, 280, 210); fbx.globalAlpha = 1; }
  const al = m.fade ?? 1; if (al < 1) c.globalAlpha = al;
  c.drawImage(tint ? flashBuf : buf, Math.round(m.x - ox - 140), Math.round(m.y - oy - m.z - 178)); if (al < 1) c.globalAlpha = 1;
}
function shadow(c, x, y, rx, a = .24) { c.fillStyle = `rgba(35,20,60,${a})`; const ry = Math.max(1, Math.round(rx * .42)); x = Math.round(x); y = Math.round(y); for (let j = -ry; j <= ry; j++) { const w = Math.round(rx * Math.sqrt(1 - (j / (ry + .5)) ** 2)); c.fillRect(x - w, y + j, w * 2, 1); } }

/* ── 사냥꾼 ── */
function drawHunter(c, h, ox, oy) {
  const sh = hunterSheet(h.look, h.lk), X = Math.round(h.x - ox), Y = Math.round(h.y - oy - h.z), a = h.act, t = h.at, wt = h.wt, wl = h.wl;
  const face = h.dir === 'side' ? h.face : 1, W = S.weapon(wt, wl);
  const spr = (s, dx = 0, dy = 0, r = 0, sx = 1, sy = 1) => put(c, s, X + dx, Y + dy, r, face * sx, sy);
  if (a === 'down' || a === 'lie') { put(c, sh.side[0], X + 8 * h.face, Y - 4, -1.45 * h.face, h.face, 1); return; }
  if (a === 'roll') { const k = h.ap; c.save(); c.translate(X, Y - 11 - Math.sin(k * Math.PI) * 5); c.rotate(k * TAU * (Math.cos(h.aim) >= 0 ? 1 : -1)); const s = sh[h.dir][0]; c.scale(face * .92, .82); c.drawImage(s, -13, -19); c.restore(); return; }
  let f = h.mv > .1 ? (h.step | 0) % 4 : 0, dy = 0, sq = 1; if (!h.mv && !a) sq = 1 + Math.sin(h.t * .07) * .018;
  if (a === 'hurt') dy = -Math.sin(Math.min(1, t / 16) * Math.PI) * 6; if (a === 'drink') f = 0;
  const out = ['atk', 'charge', 'guard', 'draw', 'rain', 'shoot'].includes(a), up = h.dir === 'up', ang = h.aim;
  const back = () => { if (h.hide) return; if (wt === 'bow') put(c, W, X - 3 * face, Y - 12, up ? .6 : -.6, face, 1); else put(c, W, X + (up ? 2 : -3 * face), Y - 13, (up ? .7 : -.7) * face + Math.PI, 1, 1); if (wt === 'sword' && up) put(c, S.shield(wl), X - 3, Y - 9); };
  const body = () => spr(sh[h.dir][f], 0, dy, 0, 1, sq);
  if (!out) { if (up) { body(); if (a !== 'ride') back(); } else { back(); body(); } if (a === 'drink' && h.itm) { const bob = Math.sin(t * .4) * 1.5; c.drawImage(h.itm, X - 9, Y - 36 + bob); } if (a === 'whet') { put(c, W, X + 7 * face, Y - 9, 1.2 * face, face, 1); } return; }
  const hx = Math.cos(ang), hy = Math.sin(ang); let r, ox2, oy2, k = h.ap;
  if (a === 'guard') { const wx = X + hx * 9, wy = Y - 11 + hy * 6; if (hy < -.3) { put(c, S.shield(wl), wx, wy); body(); } else { body(); put(c, W, X - hx * 5, Y - 10, ang - 1.2 + Math.PI / 2, 1, 1); put(c, S.shield(wl), wx, wy, 0, 1.1, 1.1); } return; }
  if (wt === 'bow') { const bxx = X + hx * 9, by = Y - 11 + hy * 7, draw = () => { put(c, W, bxx, by, ang); if (a === 'draw') put(c, S.arrow, bxx - hx * (3 + Math.min(3, h.lv) * 1.5), by - hy * (3 + Math.min(3, h.lv) * 1.5), ang); }; if (hy < -.2) { draw(); body(); } else { body(); draw(); } return; }
  if (a === 'charge') { const j = h.lv > 1 ? Math.sin(t * 1.3) * (h.lv - 1) * .6 : 0; r = ang + 2.5 + j * .05; ox2 = -hx * 3 + j; oy2 = -hy * 2; put(c, W, X + ox2, Y - 12 + oy2, r + Math.PI / 2); body(); return; }
  const sd = h.sd || 1, e = k < .28 ? -(.5 + .12 * Math.sin(k * 11)) : k < .62 ? lerp(-.5, .55, 1 - (1 - (k - .28) / .34) ** 3) : .55 + (k - .62) * .12;
  r = ang + e * (h.arc || 2) * sd; const R = wt === 'hammer' ? 9 : 8; ox2 = Math.cos(r) * R; oy2 = Math.sin(r) * R * .8;
  const wdraw = () => { put(c, W, X + ox2, Y - 11 + oy2, r + Math.PI / 2, wt === 'hammer' ? 1.08 : 1.12, wt === 'hammer' ? 1.08 : 1.12); if (wt === 'sword') put(c, S.shield(wl), X - Math.cos(ang) * 6 * sd, Y - 9); };
  if (Math.sin(r) < -.1) { wdraw(); body(); } else { body(); wdraw(); }
}

/* 휘두른 자국 */
function drawSlash(c, s, ox, oy) {
  const k = s.t / s.life, X = s.x - ox, Y = s.y - oy, a1 = s.a + s.arc / 2 * s.d, a0 = s.a - s.arc / 2 * s.d, head = lerp(a0, a1, Math.min(1, k * 2.4)), tail = lerp(a0, a1, clamp(k * 1.5 - .5, 0, 1)), n = Math.ceil(Math.abs(head - tail) * s.r / 1.1);
  for (let i = 0; i <= n; i++) { const q = i / (n || 1), a = lerp(tail, head, q), w = Math.ceil((s.w || 7) * Math.sin(q * Math.PI * .6 + .25) * (1 - k * .6)); for (let j = 0; j < w; j++) { const r = s.r - j * 1.1; c.fillStyle = j === 0 ? s.c : j < w * .55 ? '#ffffff' : s.c; c.globalAlpha = j > w * .7 ? .5 : 1; c.fillRect(Math.round(X + Math.cos(a) * r), Math.round(Y + Math.sin(a) * r * .86), 2, 2); } }
  c.globalAlpha = 1;
}
const disc = (c, x, y, rx, ry, col) => { c.fillStyle = col; x = Math.round(x); y = Math.round(y); ry = Math.max(1, Math.round(ry)); for (let j = -ry; j <= ry; j++) { const w = Math.round(rx * Math.sqrt(Math.max(0, 1 - (j / (ry + .5)) ** 2))); c.fillRect(x - w, y + j, w * 2, 1); } };
const rim = (c, x, y, rx, ry, col, s = 1) => { c.fillStyle = col; const n = Math.ceil(rx * 5); for (let i = 0; i < n; i++) { const a = i / n * TAU; c.fillRect(Math.round(x + Math.cos(a) * rx), Math.round(y + Math.sin(a) * ry), s, s); } };
const FLAT = 1.22;
/* 예고 표시: 안쪽이 가득 차는 순간 공격이 나온다 */
function drawTele(c, w, ox, oy) {
  const k = clamp(w.t / w.d, 0, 1), x = w.x - ox, y = w.y - oy, a = 'rgba(255,72,86,.2)', b = 'rgba(255,72,86,.34)', e = (w.t >> 2) % 2 && k > .6 ? '#ffffff' : '#ff5a68';
  if (w.s === 'c') { disc(c, x, y, w.a, w.a / FLAT, a); disc(c, x, y, w.a * k, w.a * k / FLAT, b); rim(c, x, y, w.a, w.a / FLAT, e); }
  if (w.s === 'd') { const ring = (R0, r, f) => { c.fillStyle = f; const ry = Math.round(R0 / FLAT); for (let j = -ry; j <= ry; j++) { const o = Math.round(R0 * Math.sqrt(Math.max(0, 1 - (j / ry) ** 2))), q = r * r - (j * FLAT) ** 2, i = q > 0 ? Math.round(Math.sqrt(q)) : 0, Y = Math.round(y) + j, X = Math.round(x); if (i) { c.fillRect(X - o, Y, o - i, 1); c.fillRect(X + i, Y, o - i, 1); } else c.fillRect(X - o, Y, o * 2, 1); } }; ring(w.a, w.b, a); ring(lerp(w.b, w.a, k), w.b, b); rim(c, x, y, w.a, w.a / FLAT, e); rim(c, x, y, w.b, w.b / FLAT, '#8ff0ff'); }
  if (w.s === 'n') { const cone = (r, f) => { c.fillStyle = f; c.beginPath(); c.moveTo(x, y); for (let i = 0; i <= 14; i++) { const q = w.a - w.b / 2 + w.b * i / 14; c.lineTo(x + Math.cos(q) * r, y + Math.sin(q) * r / FLAT); } c.fill(); }; cone(w.c, a); cone(w.c * k, b); for (let i = 0; i <= 60; i++) { const q = w.a - w.b / 2 + w.b * i / 60; c.fillStyle = e; c.fillRect(Math.round(x + Math.cos(q) * w.c), Math.round(y + Math.sin(q) * w.c / FLAT), 1, 1); } }
  if (w.s === 'l') { const line = (L, W, f) => { c.fillStyle = f; c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(1, 1 / FLAT); c.rotate(w.a); c.fillRect(0, -W, L, W * 2); c.restore(); }; line(w.b, w.c, a); line(w.b, w.c * k, b); }
}
