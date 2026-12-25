'use strict';
/* 움직이는 것들을 그리는 곳. 몬스터는 부위별 조각을 이어 붙여 그린다. */

/* p: 자세. hx,hy,hr 머리 / by,br 몸 / tr 꼬리 / w 날개·다리 / sp 회전 / md 1이면 웅크림 / sq 찌그러짐 */
const POSE = ['hx', 'hy', 'hr', 'by', 'br', 'tr', 'w', 'sp', 'md', 'sq'];
const newPose = () => Object.fromEntries(POSE.map(k => [k, 0]));

/* 몬스터를 그리는 도화지. (BX, BY)가 발밑이다 */
const BW = 360, BH = 260, BX = 180, BY = 206;
const layer = () => { const c = document.createElement('canvas'); c.width = BW; c.height = BH; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; return [c, x]; };
const [buf, bx] = layer(), [flashBuf, fbx] = layer(), [skin, sx] = layer(), [edge, ex] = layer();

const at = (c, x, y, r, f, kx = 1, ky = 1) => { c.save(); c.translate(Math.round(x), Math.round(y)); if (r) c.rotate(r); if (kx !== 1 || ky !== 1) c.scale(kx, ky); f(c); c.restore(); };
/* 여러 조각을 한 덩어리로 그리고 바깥에만 테두리를 두른다. (x, y)에서 r 안쪽에 그린다 */
function fuse(c, x, y, r, f) {
  const T = c.getTransform(), X = T.a * x + T.c * y + T.e, Y = T.b * x + T.d * y + T.f, R = r * Math.max(Math.hypot(T.a, T.b), Math.hypot(T.c, T.d)) + 2;
  const x0 = Math.max(1, Math.floor(X - R)), y0 = Math.max(1, Math.floor(Y - R)), w = Math.min(BW - 1, Math.ceil(X + R)) - x0, h = Math.min(BH - 1, Math.ceil(Y + R)) - y0; if (w < 1 || h < 1) return;
  sx.save(); sx.setTransform(1, 0, 0, 1, 0, 0); sx.clearRect(x0, y0, w, h); sx.beginPath(); sx.rect(x0, y0, w, h); sx.clip(); sx.setTransform(T); f(sx); sx.restore();
  ex.globalCompositeOperation = 'source-over'; ex.globalAlpha = 1; ex.clearRect(x0 - 1, y0 - 1, w + 2, h + 2); for (const [a, b] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) ex.drawImage(skin, x0, y0, w, h, x0 + a, y0 + b, w, h);
  ex.globalCompositeOperation = 'source-atop'; ex.globalAlpha = .68; ex.fillStyle = '#2a1840'; ex.fillRect(x0 - 1, y0 - 1, w + 2, h + 2);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(edge, x0 - 1, y0 - 1, w + 2, h + 2, x0 - 1, y0 - 1, w + 2, h + 2); c.drawImage(skin, x0, y0, w, h, x0, y0, w, h); c.restore();
}
/* 목이나 꼬리처럼 휘는 곳. 동그라미를 촘촘히 찍어 잇는다. pts = [[x, y, 반지름], …] */
const dots = {}, dot = (col, r) => { r = Math.max(.5, Math.round(r * 2) / 2); const k = col + r, n = Math.ceil(r) * 2 + 2; return dots[k] || (dots[k] = P(n, n).ell(n / 2, n / 2, r, r, col).spr(n / 2, n / 2)); };
function limb(c, ramp, pts, lit = [[0, 1, 0, 0], [1, .95, -.05, -.09], [2, .86, -.11, -.17], [3, .64, -.24, -.36]]) {
  for (const [k, q, ox, oy] of lit) for (let i = 1; i < pts.length; i++) { const [ax, ay, ar] = pts[i - 1], [qx, qy, br] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(qx - ax, qy - ay) / Math.max(1, (ar + br) * .18))); for (let j = i > 1 ? 1 : 0; j <= n; j++) { const t = j / n, r = lerp(ar, br, t), s = dot(ramp[k], r * q); c.drawImage(s, lerp(ax, qx, t) + r * ox - s.px, lerp(ay, qy, t) + r * oy - s.py); } }
}
const cry = (c, m, ...a) => { if (!m.nc) put(c, ...a); };
/* 표정: 상태를 보고 고른다 */
function moodOf(m) {
  if (m.st === 'dead' && !m.cap) { const t = m.dk ?? 999; return t < 20 ? 'roar' : t < FALL[1] ? 'ouch' : 'dead'; }
  const s = m.st, p = m.p; if (s === 'down' || s === 'flinch' || s === 'trap' || s === 'zap') return 'ouch'; if (m.eye === 'shut') return s === 'stun' || s === 'dizzy' || s === 'blind' ? 'dizzy' : 'shut';
  if (m.eye === 'angry') return p.hy < -5 || p.hr < -.28 ? 'roar' : 'angry'; return (m.weakK || 0) > .5 ? 'weak' : 'open';
}
/* 고개를 숙일 때는 목을 축으로 기울어진다. 머리가 땅 밑으로 내려가지 않는다 */
const bow = (p, max) => [Math.min(max, p.hy), p.hr + clamp(p.hy, 0, 9) * .03];
/* 뒤집혔을 때 바닥에 닿는 등의 높이 */
const TALL = { snail: 61, turtle: 50, hedge: 58 };
const DRAW = {
  snail(c, m, a) {
    const p = m.p, b = m.brk, K = R.peach, w = Math.sin(m.walk) * 2, bob = Math.sin(m.t * .05) * 1.2;
    const shell = (x, y, r) => at(c, x, y, r, c => { fuse(c, 0, 0, 40, g => put(g, b.shell ? S.snShellB : S.snShell, 0, 0)); if (!b.shell) { cry(c, m, S.crysBig, -15, -23, -.38); cry(c, m, S.crysMid, 14, -26, .32); } });
    if (p.md > .5) return shell(0, -30, p.sp);
    const [dy, dr] = bow(p, 4), f = a.turn, hx = lerp(39 + p.hx + w * .4 + a.sit * 3, 45, f), hy = lerp(-17 + dy + a.sit * 3 + a.dip * 2, -47, f), hr = dr + f * 1.3, tl = [[-22, -8, 8.5]]; let x = -22, y = 0;
    for (let i = 1; i < 6; i++) { const q = p.tr * (.35 + i * .26) + a.kick * i * .16 + Math.sin(m.t * .06 - i * .7) * .05 * i, r = [0, 7.4, 6, 4.6, 3.1, 1.7][i]; x -= Math.cos(q) * 7.4; y -= Math.sin(q) * 7.4; tl.push([x - w * .5, y - r - .6, r]); }
    const end = m.sev ? tl[2] : tl[4], tip = tl[5];
    fuse(c, 2, -26, 88, g => {
      if (!m.sev) at(g, end[0], end[1] - end[2] + 1, p.tr * .9 + Math.sin(m.t * .05) * .08, g => put(g, S.snSprout, 0, 0));
      limb(g, K, m.sev ? tl.slice(0, 3) : tl); if (m.sev) at(g, end[0] - end[2] + 1, end[1], p.tr * .8, g => put(g, S.snCut, 0, 0)); put(g, S.snFoot, 0, 1, 0, 1 + Math.sin(m.walk) * .03, 1);
      limb(g, K, [[20, -11, 9.5], [(24 + hx) / 2, (hy - 11) / 2 + 1, 8.6], [hx - 2, hy + 2, 8.5]]);
      at(g, hx, hy, hr, g => {
        const u = a.weak * 7 + a.sit * 8, v = a.weak * 5, wb = Math.sin(m.t * .07) * .8, L = [-9 - v + a.lx + wb, -25 + u + a.ly], Q = [11 + v + a.lx + wb, -26 + u * .9 + a.ly], thin = [[1, 1, 0, 0], [2, .8, -.1, -.1]];
        limb(g, K, [[-5, -8, 2.8], [L[0] * .8, L[1] * .6, 2.4], [L[0], L[1] + 3, 2.1]], thin); limb(g, K, [[6, -8, 2.8], [Q[0] * .8, Q[1] * .6, 2.4], [Q[0], Q[1] + 3, 2.1]], thin); put(g, S.snHead[a.E], 0, 0); put(g, S.snEye[a.E][0], L[0], L[1]); put(g, S.snEye[a.E][1], Q[0], Q[1]);
      });
    });
    if (!m.sev) cry(c, m, S.crysSmall, tl[3][0], tl[3][1] - 3, -.6 + p.tr); if (!b.head) at(c, hx, hy, hr, c => cry(c, m, S.crysHead, 1, -8, .06));
    shell(-5, -33 + bob + p.by + a.dip * 2, p.br + a.dip * .05); void tip;
  },
  turtle(c, m, a) {
    const p = m.p, b = m.brk, G = R.lime, s = Math.sin(m.walk) * 3, bob = -Math.abs(Math.sin(m.walk)) * 1.4 + a.sit * 5 + a.dip * 2, sh = b.shell ? S.ttShellB : S.ttShell, k = a.kick;
    if (p.md > .5) { const v = Math.cos(p.sp), q = Math.abs(v) < .2 ? .2 * Math.sign(v || 1) : v; return at(c, 0, 0, Math.sin(p.sp * .5) * .08, c => { at(c, 0, 0, 0, c => fuse(c, 0, -20, 48, g => put(g, sh, 0, 0)), q, 1); if (!b.shell) cry(c, m, S.crysBig, 6 * q, -42, 0); }); }
    const leg = (spr, x, y, r, f) => at(c, x, y, r, c => { fuse(c, 0, 2, 14, g => put(g, spr, 0, 0)); if (f) f(c); }), f = a.turn, [dy, dr] = bow(p, 4), hx = lerp(45 + p.hx - a.sit * 4, 49, f), hy = lerp(-18 + bob + dy, -35, f), hr = dr + f * 1.15;
    leg(S.ttLegB, -18 - s, -12 + a.sit * 2, k * .5); leg(S.ttLegB, 27 + s, -13 + a.sit * 2, -k * .5);
    at(c, -31, -7 + bob, p.tr + k * .3 + Math.sin(m.t * .05) * .06, c => { fuse(c, -16, -9, 26, g => put(g, m.sev ? S.ttTailCut : S.ttTail, 0, 0)); if (!m.sev) cry(c, m, S.crysSmall, -19, -13, -.7); });
    fuse(c, 38, -20, 44, g => { limb(g, G, [[22, -14 + bob, 8], [(20 + hx) / 2, (hy - 12 + bob) / 2, 7.6], [hx - 4, hy + 3, 7.6]]); at(g, hx, hy, hr, g => put(g, S.ttHead[a.E], 0, 0)); }); if (!b.head) at(c, hx, hy, hr, c => cry(c, m, S.crysSmall, -4, -10, -.1));
    at(c, 0, -8 + bob + p.by, p.br + a.dip * .04, c => { fuse(c, 0, -20, 48, g => put(g, sh, 0, 0)); if (!b.shell) { cry(c, m, S.crysBig, -18, -40, -.35); cry(c, m, S.crysMid, 14, -44, .25); } });
    leg(S.ttLeg, -26 + s, -12 + a.sit * 2, -k * .6); leg(S.ttLeg, 21 - s + p.w * 5, -13 + a.sit * 2 - Math.max(0, p.w) * 5, -p.w * .7 + k * .6, c => { if (!b.paw) cry(c, m, S.crysSmall, 6, 6, .9); });
  },
  hedge(c, m, a) {
    const p = m.p, b = m.brk, F = R.cream, s = Math.sin(m.walk) * 3.4, bob = -Math.abs(Math.sin(m.walk)) * 2 + a.sit * 3 + a.dip * 2, k = a.kick;
    if (p.md > .5) return at(c, 0, -31, p.sp, c => { fuse(c, 0, 0, 42, g => put(g, S.hgBall, 0, 0)); if (!b.back) cry(c, m, S.crysBig, -4, -24); }, 1 + p.sq * .5, 1 - p.sq);
    const f = a.turn, [dy, dr] = bow(p, 1.5), hx = lerp(31 + p.hx - a.sit * 2, 36, f), hy = lerp(-15 + Math.min(0, bob) + dy, -36, f), hr = dr + f, paw = (x, y, r, x0, y0, crys) => { fuse(c, (x + x0) / 2, (y + y0) / 2, 24, g => { limb(g, F, [[x0, y0, 5], [x, y, 5]]); at(g, x, y, r, g => put(g, S.hgPaw, 0, 0)); }); if (crys && !b.paw) at(c, x, y, r, c => cry(c, m, S.crysSmall, 5, 4, 1)); }, pw = p.w;
    at(c, -26, -15 + bob, p.tr + k * .3 + Math.sin(m.t * .07) * .07, c => { fuse(c, -16, 0, 22, g => put(g, m.sev ? S.hgTailCut : S.hgTail, 0, 0)); if (!m.sev) cry(c, m, S.crysSmall, -17, -5, -.7); });
    paw(-10 + s, -6, k * .5, -10, -10); paw(24 + s, -6, -k * .5, 22, -10);
    at(c, 0, bob + p.by, p.br + a.dip * .05, c => { fuse(c, 0, -34, 54, g => put(g, b.back ? S.hgBodyB : S.hgBody, 0, 0)); if (!b.back) { cry(c, m, S.crysBig, -16, -58, -.4); cry(c, m, S.crysMid, 8, -62, .2); } }, 1 + p.sq * .4, 1 - p.sq * .3);
    fuse(c, hx + 6, hy, 34, g => at(g, hx, hy, hr, g => put(g, S.hgHead[a.E], 0, 0))); if (!b.head) at(c, hx, hy, hr, c => cry(c, m, S.crysSmall, 3, -13, .25));
    paw(-18 - s, -6, -k * .6, -17, -10); paw(18 - s + (pw > 0 ? pw * 2 : -pw * 34), -6 - Math.max(0, pw) * 27, pw > 0 ? -pw * .5 + k * .6 : 0, 14, -11, 1);
  },
  owl(c, m, a) {
    const p = m.p, b = m.brk, fly = m.z > 6, f = a.flop, bob = Math.sin(m.t * .06) * 1.2 + a.sit * 5 + a.dip * 2, fl = fly ? Math.sin(m.t * .3) * .6 + 1.5 : Math.sin(m.t * .04) * .05, ang = p.w + fl + f * (1.1 + Math.sin(m.t * .5) * .35) + a.dip * .3, sp = clamp((ang - .25) / 1.1, 0, 1);
    const wing = (x, y, dir) => at(c, x, y, ang * dir, c => fuse(c, 8, 18, 46, g => put(g, owlWing(sp, b.wing), 0, 0)), dir, 1);
    at(c, -18, -20 + bob, p.tr + Math.sin(m.t * .05) * .05 - f * .4, c => { fuse(c, -16, 8, 28, g => put(g, m.sev ? S.owTailCut : S.owTail, 0, 0)); if (!m.sev) cry(c, m, S.crysSmall, -19, 9, -.9); });
    wing(24, -48 + bob, -1);
    const foot = (x, y, r, cr) => at(c, x, y, r, c => { fuse(c, 0, 3, 12, g => put(g, S.owFoot, 0, 0)); if (cr && !b.claw) cry(c, m, S.crysSmall, 4, 6, .9); }), fy = -5 + (fly ? 3 : 0); foot(-9, fy, a.kick * .7); foot(11 - p.w * 3, fy, -a.kick * .7, 1);
    at(c, 0, -2 + bob + p.by, p.br, c => fuse(c, 0, -36, 46, g => put(g, S.owBody, 0, 0)), 1 + p.sq * .3 + a.sit * .05, 1 - p.sq * .3 - a.sit * .05);
    wing(-22, -47 + bob, 1); if (!b.wing) at(c, -22, -47 + bob, ang * .3, c => cry(c, m, S.crysMid, -7, -5, -.5));
    const hx = 5 + p.hx + f * 2, hy = -58 + bob + p.hy + a.sit * 3 + f * 5; at(c, hx, hy, p.hr - f * 1.05, c => { fuse(c, 0, -10, 44, g => put(g, S.owFace[a.E], 0, 0)); if (!b.head) cry(c, m, S.crysMid, 6, -20, .1); });
  },
  whale(c, m, a) {
    const p = m.p, b = m.brk, f = a.flop, bob = Math.sin(m.t * .03) * 3 * (1 - f) - 8 * (1 - f), br = p.br + p.hr * .3 + f * (.1 + Math.sin(m.t * .2) * .03), fw = f * (Math.sin(m.t * .55) * .5 + .35), sway = Math.sin(m.t * .05);
    const fin = (spr, x, y, r, cr) => at(c, x, y, r, c => { fuse(c, -20, 16, 36, g => put(g, spr, 0, 0)); if (cr && !b.fin) cry(c, m, S.crysSmall, -15, 11, -.6); });
    at(c, 0, bob + p.by, br, c => {
      at(c, 38, -20, 0, c => fin(b.fin ? S.whFinFB : S.whFinF, 0, 0, .12 + p.w * .5 + fw * .6 + sway * .12, 0), .72, .72);
      fuse(c, -28, -44, 122, g => { at(g, -78, -46, p.tr + sway * .12 + f * Math.sin(m.t * .4) * .25, g => put(g, m.sev ? S.whTailCut : S.whTail, 0, 0)); put(g, S.whBody, 0, 0); put(g, S.whFace[a.E], 47, -44); });
      if (!m.sev) at(c, -78, -46, p.tr + sway * .12 + f * Math.sin(m.t * .4) * .25, c => cry(c, m, S.crysMid, -22, 4, -.7)); if (!m.nc) put(c, b.horn ? S.whHornB : S.whHorn, 52, -62, .35);
      fin(b.fin ? S.whFinB : S.whFin, 14, -24, p.w + fw + Math.sin(m.t * .05 + 1) * .16, 1);
    });
  },
};
/* 깃털이 한 장씩 펴지는 부엉이 날개. 펼친 정도마다 한 번만 그려 두고 다시 쓴다 */
const wings = {};
function owlWing(sp, cut) {
  const s = Math.round(sp * 24), k = s + (cut ? 'x' : ''); if (wings[k]) return wings[k]; sp = s / 24; const W = R.snow, F = R.frost, cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = 92; cv.height = 78; cv.px = 26; cv.py = 20; g.imageSmoothingEnabled = false; g.translate(26, 20);
  const N = [[37, 38], [41, 42], [40, 42], [36, 38], [30, 33], [23, 27]], pen = (r, p, l) => limb(g, r, p.map(([x, y, q]) => [Math.round(x), Math.round(y), q]), l);
  for (const i of cut ? [5, 3, 0] : [5, 4, 3, 2, 1, 0]) { const t = i / 5, u = lerp(lerp(-.2, .5, t), lerp(-.12, 1.25, t), sp), L = lerp(N[i][0], N[i][1], sp) - (cut && i ? 10 : 0), X = Math.sin(u), Y = Math.cos(u), A = [X * 6, 4 + Y * 6], B = [X * L, 4 + Y * L]; pen([F[0], F[i % 2 ? 1 : 2], F[3]], [[A[0], A[1], 4.6], [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, 4.8], [B[0], B[1], 3]], [[0, 1, .14, .08], [1, .82, -.1, -.08]]); pen(F, [[lerp(A[0], B[0], .5), lerp(A[1], B[1], .5), .5], [lerp(A[0], B[0], .95), lerp(A[1], B[1], .95), .5]], [[i % 2 ? 2 : 3, 1, 0, 0]]); }
  pen(W, [[0, 0, 9.5], [2, 8, 9.5]]); for (const [n, L0, r] of [[5, 19, 4.4], [4, 12, 4.2]]) for (let i = n - 1; i >= 0; i--) { const t = i / (n - 1), u = lerp(lerp(-.34, .62, t), lerp(-.3, 1.3, t), sp), L = L0 - t * 3, X = Math.sin(u) * L, Y = 2 + Math.cos(u) * L; pen(W, [[X * .7, 2 + (Y - 2) * .7, r], [X, Y, r]], [[1, 1, .06, .16], [n > 4 ? 2 : 3, .84, -.06, -.1]]); }
  return wings[k] = cv;
}
/* ── 토벌했을 때 ── 마지막으로 울부짖고 비틀거리다가(FALL[0]) 쿵 쓰러진다(FALL[1]). 그 뒤로는 몬스터마다 따로 그린 자세로 축 늘어져 있다.
   w는 쓰러진 충격으로 팔다리가 출렁이는 정도. 1에서 0으로 잦아든다 */
const FALL = [26, 50], TONGUE = ['#a83a58', '#e0667e', '#f08a9a', '#ffb4bc'];
const tongue = (c, pts) => limb(c, TONGUE, pts, [[0, 1, .1, .25], [1, .95, 0, 0], [2, .6, -.15, -.25]]);
const DEAD = {
  snail(c, m, b, w) {
    const K = R.peach, tl = [[-24, -7, 8], [-35, -5.5, 6.4], [-45, -4.5, 4.8], [-54, -3.6, 3.2], [-61, -2.6, 1.8]], thin = [[1, 1, 0, 0], [2, .8, -.1, -.1]];
    fuse(c, 2, -20, 90, g => {
      if (!m.sev) at(g, -53, -5, -.9 + w * .3, g => put(g, S.snSprout, 0, 0)); limb(g, K, m.sev ? tl.slice(0, 2) : tl); if (m.sev) at(g, -41, -6, 0, g => put(g, S.snCut, 0, 0)); put(g, S.snFoot, 2, 1, 0, 1.08, .82);
      limb(g, K, [[22, -9, 9.5], [38, -9 - w * 4, 8.8], [52, -11, 8.5]]);
      limb(g, K, [[50, -20, 2.8], [43, -27 - w * 6, 2.4], [35, -26 - w * 6, 2.2], [30, -18, 2.1]], thin); limb(g, K, [[62, -18, 2.8], [71, -23 - w * 6, 2.4], [78, -17 - w * 3, 2.2], [80, -8, 2.1]], thin);
      at(g, 56, -11, .3, g => put(g, S.snHead.dead, 0, 0)); for (const [i, x, y] of [[0, 29, -15], [1, 80, -5]]) { put(g, S.snEye.dead[i], x, y); put(g, S.xS, x, y); } tongue(g, [[58, -5, 2.4], [62, -3, 2.6], [66, -2.4, 2.2]]);
    });
    at(c, -14, -28, -1.05 + w * .12, c => fuse(c, 0, 0, 40, g => put(g, b.shell ? S.snShellB : S.snShell, 0, 0)));
  },
  turtle(c, m, b, w) {
    const G = R.lime, leg = (spr, x, y, r) => at(c, x, y, r, c => fuse(c, 0, 2, 14, g => put(g, spr, 0, 0)));
    leg(S.ttLegB, -22, -40, 2.2 + w * .8); leg(S.ttLegB, 22, -40, -2.2 - w * .8);
    at(c, -37, -30, -.5 - w * .4, c => fuse(c, -16, -9, 26, g => put(g, m.sev ? S.ttTailCut : S.ttTail, 0, 0)));
    at(c, 0, 0, w * .06, c => fuse(c, 0, -22, 52, g => put(g, b.shell ? S.ttDeadB : S.ttDead, 0, 0)));
    fuse(c, 48, -20, 40, g => { limb(g, G, [[32, -34, 8], [45, -35 - w * 3, 7.8], [55, -26 - w * 2, 7.6], [57, -15, 7.6]]); put(g, S.ttHead.dead, 60, -13); put(g, S.xS, 63, -15); put(g, S.xS, 70, -15); tongue(g, [[67, -7, 2.2], [71, -4.5, 2.6], [74, -2.6, 2.4]]); });
    leg(S.ttLeg, -30, -31, 1.25 + w * .9); leg(S.ttLeg, 27, -29, -1.05 - w * .9);
  },
  hedge(c, m, b, w) {
    const F = R.cream, paw = (x0, y0, x1, y1, x, y, r) => fuse(c, (x + x0) / 2, (y + y0) / 2, 26, g => { limb(g, F, [[x0, y0, 5], [x1, y1, 4.8], [x, y, 4.6]]); at(g, x, y, r, g => put(g, S.hgPaw, 0, 0)); });
    at(c, -30, -12, -.12 - w * .3, c => fuse(c, -16, 0, 22, g => put(g, m.sev ? S.hgTailCut : S.hgTail, 0, 0)));
    paw(-8, -36, -10, -50 - w * 3, -17, -52 + w * 5, 1.2); paw(22, -36, 24, -50 - w * 3, 32, -51 + w * 5, -.9);
    at(c, 0, 0, w * .05, c => fuse(c, 0, -30, 56, g => put(g, b.back ? S.hgDeadB : S.hgDead, 0, 0)));
    fuse(c, 42, -18, 36, g => { at(g, 38, -16, -.35 + w * .2, g => { put(g, S.hgHead.dead, 0, 0); at(g, 6, -3, .35 - w * .2, g => put(g, S.xM, 0, 0)); }); tongue(g, [[55, -13, 2.4], [60, -8, 2.8], [62, -4, 2.6]]); });
    paw(-2, -30, -4, -43 - w * 4, -12, -44 + w * 6, 1.5); paw(16, -31, 17, -44 - w * 4, 25, -44 + w * 6, -1.2);
  },
  owl(c, m, b, w) {
    const wing = (x, y, r, sp, dir) => at(c, x, y, r, c => fuse(c, 8, 18, 46, g => put(g, owlWing(sp, b.wing), 0, 0)), dir, 1), foot = (x, y, r) => at(c, x, y, r, c => fuse(c, 0, 3, 12, g => put(g, S.owFoot, 0, 0)));
    at(c, 30, -12, 2.9 + w * .2, c => fuse(c, -16, 8, 28, g => put(g, m.sev ? S.owTailCut : S.owTail, 0, 0)));
    wing(-16, -40, 2.5 - w * .4, .8, -1);
    foot(20, -46, 2.75 + w * .5); at(c, 32, -27, -1.52, c => fuse(c, 0, -36, 46, g => put(g, S.owBody, 0, 0)), .8, 1); foot(33, -42, 2.5 - w * .5);
    wing(-12, -24, .3 + w * .5, .9, 1);
    at(c, -40, -24, -.62 + w * .1, c => { fuse(c, 0, -10, 44, g => { put(g, S.owFace.dead, 0, 0); for (const x of [-10, 12]) at(g, x, -6, .62 - w * .1, g => put(g, S.xL, 0, 0)); }); tongue(c, [[2, 4, 2.4], [4, 9, 2.8], [3, 13, 2.4]]); });
  },
  whale(c, m, b, w) {
    const fin = (spr, x, y, r, s, v = 1) => at(c, x, y, r, c => fuse(c, -20, 16, 36, g => put(g, spr, 0, 0)), s, s * v);
    fin(b.fin ? S.whFinFB : S.whFinF, 34, -60, -.25 + w * .5, .8, -1);
    fuse(c, -20, -30, 118, g => { if (m.sev) put(g, S.whTailCut, -74, -7, .1); else at(g, -76, -7, 0, g => put(g, S.whTail, 0, 0, -.1 - w * .2), 1, .5 + Math.abs(w) * .2); put(g, S.whDead, 0, 0); at(g, 50, -19, 0, g => put(g, S.whFace.dead, 0, 0), 1, -1); put(g, S.xW, 50, -19); });
    fin(b.fin ? S.whFinB : S.whFin, 26, -40, -.1 + w * .5, .92); tongue(c, [[74, -34, 4.4], [82, -31 - w * 4, 5], [86, -21, 5.2], [87 + w * 5, -9, 5]]);
  },
};
/* 누운 몸의 그림자: 가운데가 치우친 정도와 너비 */
const LIESH = { snail: [8, 66], turtle: [8, 58], hedge: [6, 52], owl: [-4, 58], whale: [2, 88] };
/* 쓰러지는 길. 몸을 떨며 울부짖고, 점점 빠르게 넘어간다. 거북, 도치, 고래는 옆으로 굴러 배를 보인다. 누운 몸을 그릴 차례면 true */
function tumble(c, m, t) {
  const k = clamp((t - FALL[0]) / (FALL[1] - FALL[0]), 0, 1), e = k * k; if (t < FALL[0]) c.translate(Math.sin(t * 1.1) * Math.min(1.6, t * .2), 0);
  if (m.kind === 'snail') { c.translate(-24, 0); c.rotate(-.7 * e); c.translate(24, 0); return false; }
  if (m.kind === 'owl') { c.translate(-10 * e, -20 * Math.sin(e * Math.PI) - 22 * e); c.rotate(-1.5 * e); return false; }
  const v = Math.cos(e * Math.PI); c.translate(0, -Math.sin(e * Math.PI) * 20); c.scale(1, Math.max(.52, Math.abs(v))); return v < 0;
}
/* 넘어질 때: 뒤집혀서 등을 대고 버둥거린다. 부엉이는 앞으로 엎어지고, 고래는 바닥에 내려앉는다 */
const OWLFALL = [1.42, -22, -24];
function topple(c, m, f) {
  const H = TALL[m.kind]; if (H) { const g = f * Math.PI, v = Math.cos(g), y = Math.abs(v) < .24 ? v < 0 ? -.24 : .24 : v; c.translate(0, -Math.sin(g) * 13); if (f > .9) c.rotate(Math.sin(m.t * .2) * .075); if (y < 0) c.translate(0, H * y); c.scale(1, y); }
  else if (m.kind === 'owl') { c.translate(OWLFALL[1] * f, OWLFALL[2] * f); c.rotate(OWLFALL[0] * f + (f > .9 ? Math.sin(m.t * .22) * .03 : 0)); }
}
function drawMonster(c, m, ox, oy) {
  const k = m.scale || 1, q = m.p.sq * (m.p.md > .5 ? 0 : .25), f = m.p.md > .5 ? 0 : m.flopK || 0, t = m.pt || m.p, lim = m.limK || 0;
  const a = { E: moodOf(m), flop: f, turn: TALL[m.kind] ? f : 0, sit: m.sitK || 0, weak: m.weakK || 0, kick: f > .4 ? Math.sin(m.t * .5) * f : 0, dip: lim * Math.max(0, Math.sin(m.walk * 1.7)), lx: clamp((m.p.hx - t.hx) * .4, -5, 5), ly: clamp((m.p.hy - t.hy) * .35, -4, 4) };
  bx.setTransform(1, 0, 0, 1, 0, 0); bx.clearRect(0, 0, BW, BH); bx.save(); if (f > .3 && TALL[m.kind]) { bx.beginPath(); bx.rect(0, 0, BW, BY + 4); bx.clip(); }
  const dk = m.st === 'dead' && !m.cap ? m.dk ?? 999 : -1, u = dk - FALL[1];
  if (u >= 0) { const s = Math.exp(-u / 7) * .2 * Math.cos(u * .45), hop = u < 14 ? Math.sin(u / 14 * Math.PI) * 6 : 0; bx.setTransform(m.face * k * (1 + s), 0, 0, k * (1 - s), BX, BY - hop); DEAD[m.kind](bx, m, m.brk, Math.exp(-u / 18) * Math.cos(u * .3)); }
  else {
    bx.setTransform(m.face * k * (1 + q), 0, 0, k * (1 - q), BX, BY - (m.buck || 0)); if (dk >= 0 && tumble(bx, m, dk)) DEAD[m.kind](bx, m, m.brk, 1); else { if (f > .01) topple(bx, m, f); if (m.tilt) { bx.translate(0, -22); bx.rotate(m.tilt); bx.translate(0, 22 - Math.abs(m.tilt) * 6); } DRAW[m.kind](bx, m, a); }
  } bx.restore();
  const tint = m.flash > 0 ? ['#fff8e2', .42] : m.rage > 0 && (m.t >> 3) % 2 ? ['#ff4a3d', .16] : m.pois > 0 ? ['#b04ae0', .22] : u >= 0 ? ['#4a4f78', Math.min(.15, .04 + u * .004)] : m.hard ? ['#7a2ad0', .12] : null;
  if (tint) { fbx.globalCompositeOperation = 'source-over'; fbx.globalAlpha = 1; fbx.clearRect(0, 0, BW, BH); fbx.drawImage(buf, 0, 0); fbx.globalCompositeOperation = 'source-atop'; fbx.globalAlpha = tint[1]; fbx.fillStyle = tint[0]; fbx.fillRect(0, 0, BW, BH); fbx.globalAlpha = 1; }
  const al = m.fade ?? 1; if (al < 1) c.globalAlpha = al;
  c.drawImage(tint ? flashBuf : buf, Math.round(m.x - ox - BX), Math.round(m.y - oy - m.z - BY)); if (al < 1) c.globalAlpha = 1;
}
function shadow(c, x, y, rx, a = .24, f = .42) { c.fillStyle = `rgba(35,20,60,${a})`; const ry = Math.max(1, Math.round(rx * f)); x = Math.round(x); y = Math.round(y); for (let j = -ry; j <= ry; j++) { const w = Math.round(rx * Math.sqrt(1 - (j / (ry + .5)) ** 2)); c.fillRect(x - w, y + j, w * 2, 1); } }

/* ── 사냥꾼 ── */
function drawHunter(c, h, ox, oy) {
  const sh = hunterSheet(h.look, h.lk), X = Math.round(h.x - ox), Y = Math.round(h.y - oy - h.z), a = h.act, t = h.at, wt = h.wt, wl = h.wl;
  const face = h.dir === 'side' ? h.face : 1, W = S.weapon(wt, wl);
  const spr = (s, dx = 0, dy = 0, r = 0, sx = 1, sy = 1) => put(c, s, X + dx, Y + dy, r, face * sx, sy);
  if (a === 'down' || a === 'lie') { put(c, sh.side[0], X + 8 * h.face, Y - 4, -1.45 * h.face, h.face, 1); return; }
  if (a === 'roll') { const k = h.ap; c.save(); c.translate(X, Y - 11 - Math.sin(k * Math.PI) * 5); c.rotate(k * TAU * (Math.cos(h.aim) >= 0 ? 1 : -1)); const s = sh[h.dir][0]; c.scale(face * .92, .82); c.drawImage(s, -13, -19); c.restore(); return; }
  let f = h.mv > .1 ? (h.step | 0) % 4 : 0, dy = 0, sq = 1; if (!h.mv && !a) sq = 1 + Math.sin(h.t * .07) * .018;
  if (a === 'hurt') dy = -Math.sin(Math.min(1, t / 16) * Math.PI) * 6; if (a === 'drink') f = 0; const low = a === 'carve' || a === 'gather' || a === 'revive'; if (low) { f = 0; sq = .84 + Math.abs(Math.sin(t * .224)) * .05; }
  const out = ['atk', 'charge', 'guard', 'draw', 'rain', 'shoot'].includes(a), up = h.dir === 'up', ang = h.aim;
  const back = () => { if (h.hide) return; if (a === 'whet') { if (wt === 'sword' && up) put(c, S.shield(wl), X - 3, Y - 9); return; } if (wt === 'bow') put(c, W, X - 3 * face, Y - 12, up ? .6 : -.6, face, 1); else put(c, W, X + (up ? 2 : -3 * face), Y - 13, (up ? .7 : -.7) * face + Math.PI, 1, 1); if (wt === 'sword' && up) put(c, S.shield(wl), X - 3, Y - 9); };
  const body = () => spr(sh[h.dir][f], 0, dy, 0, 1, sq);
  if (a === 'ride') {
    /* 다리는 앞으로 뻗어 등을 조이고, 무기는 머리 위에서 아래로 내리친다 */
    const p = sh.side[0], w = p.width, H = p.height, L = 7, d = t - (h.rt === undefined ? t - t % 12 : h.rt || -99), big = t > 128 ? Math.min(1, (t - 128) / 10) : 0, s = big ? 0 : d < 4 ? d / 4 : d < 11 ? 1 - (d - 4) / 7 : 0, by = Y - Math.round(big * 3) + Math.round(s * 2), hand = [X + (9 + s * 2) * face, by - 11 - big * 6 + s * 2], arm = () => put(c, W, hand[0], hand[1], (.12 - big * .55 + s * 2.35) * face, face, 1);
    if (wt === 'bow') put(c, W, X - 3 * face, by - 12, -.6 * face, face, 1); else if (s < .3) arm(); c.save(); c.translate(X, by); c.scale(face, 1); c.rotate(s * .22 - big * .16); c.drawImage(p, 0, 0, w, H - L, -p.px, -p.py + 2, w, H - L); c.translate(1, -p.py + H - L + 1); c.rotate(-.95); c.drawImage(p, 0, H - L, w, L, -p.px, 0, w, L); c.restore();
    if (wt === 'bow') put(c, S.arrow, hand[0], hand[1] - 3 + s * 9, (.7 + s * .7) * face, face, 1); else if (s >= .3) arm(); return;
  }
  if (!out) { if (up) { body(); back(); } else { back(); body(); } if (a === 'drink' && h.itm) { const bob = Math.sin(t * .4) * 1.5; c.drawImage(h.itm, X - 9, Y - 45 + bob); } if (a === 'whet') { put(c, W, X + 7 * face, Y - 9, 1.2 * face, face, 1); } if (a === 'carve') { const j = Math.sin(t * .449); put(c, S.knife, X + (h.dir === 'side' ? 9 * face : 5), Y - (up ? 13 : 4) + j * 2, (-.5 + j * .4) * -face, -face, 1); } return; }
  const hx = Math.cos(ang), hy = Math.sin(ang); let r, ox2, oy2, k = h.ap;
  if (a === 'guard') {
    /* 방패를 앞세우고 칼은 몸 뒤로 뺀다 */
    if (up) { put(c, W, X + 7, Y - 8, 2.15); put(c, S.shield(wl), X - 6 + hx * 5, Y - 14); body(); } else if (h.dir === 'side') { put(c, W, X - 5 * face, Y - 8, 1.95 * -face); body(); put(c, S.shield(wl), X + hx * 9, Y - 10 + hy * 6, 0, 1.1, 1.1); } else { put(c, W, X - 7, Y - 9, -2.1); body(); put(c, S.shield(wl), X + hx * 8, Y - 6, 0, 1.1, 1.1); } return;
  }
  if (wt === 'bow') { const bxx = X + hx * 9, by = Y - 11 + hy * 7, pl = a === 'draw' ? Math.min(3, h.lv + (h.lv < 3 ? .5 : 0)) : 0, draw = () => { put(c, S.weapon('bow', wl, pl), bxx, by, ang); if (a === 'draw') put(c, S.arrow, bxx + hx * (3 - pl * 2.5), by + hy * (3 - pl * 2.5), ang); }; if (hy < -.2) { draw(); body(); } else { body(); draw(); } return; }
  if (a === 'charge') { const j = h.lv > 1 ? Math.sin(t * 1.3) * (h.lv - 1) * .6 : 0; r = ang + 2.5 + j * .05; ox2 = -hx * 3 + j; oy2 = -hy * 2; put(c, W, X + ox2, Y - 12 + oy2, r + Math.PI / 2); body(); return; }
  const sd = h.sd || 1, e = k < .28 ? -(.5 + .12 * Math.sin(k * 11)) : k < .62 ? lerp(-.5, .55, 1 - (1 - (k - .28) / .34) ** 3) : .55 + (k - .62) * .12;
  r = ang + e * (h.arc || 2) * sd; const R = wt === 'hammer' ? 9 : 8; ox2 = Math.cos(r) * R; oy2 = Math.sin(r) * R * .8;
  /* 방패는 칼을 쥐지 않은 손에: 앞을 볼 때는 화면 오른쪽, 등을 보일 때는 몸 너머 왼쪽 */
  const wdraw = () => put(c, W, X + ox2, Y - 11 + oy2, r + Math.PI / 2, wt === 'hammer' ? 1.08 : 1.12, wt === 'hammer' ? 1.08 : 1.12), shd = () => { if (wt === 'sword') put(c, S.shield(wl), h.dir === 'side' ? X - face * 6 * sd : X + (up ? -8 : 8), Y - (up ? 11 : 8)); }, far = up || (h.dir === 'side' && sd * face > 0);
  if (far) shd(); if (Math.sin(r) < -.1) { wdraw(); body(); } else { body(); wdraw(); } if (!far) shd();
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
