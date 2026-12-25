'use strict';
/* 픽셀 도구: 작은 도화지에 점을 찍어 스프라이트로 만든다 */
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const seeded = s => () => {
  s |= 0; s = s + 0x6D2B79F5 | 0;
  let t = Math.imul(s ^ s >>> 15, 1 | s);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
};

const rgbCache = new Map();
const rgb = c => {
  let v = rgbCache.get(c);
  if (c.length === 4) return rgb('#' + c[1] + c[1] + c[2] + c[2] + c[3] + c[3]);
  if (!v) rgbCache.set(c, v = [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)]);
  return v;
};
const mix = (a, b, t) => {
  const A = rgb(a), B = rgb(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
};
const darkCache = new Map();
const darken = c => {
  let v = darkCache.get(c);
  if (!v) darkCache.set(c, v = mix(c, '#2a1840', .68));
  return v;
};

/* 색 단계: 어두운 색 → 밝은 색 */
const R = {
  pink: ['#b04a80', '#e277a6', '#f7a3c2', '#ffd0de'],
  peach: ['#c98467', '#efb591', '#fcd6b0', '#ffecd2'],
  leaf: ['#2f7a4b', '#4fae57', '#80d065', '#b9ec88'],
  moss: ['#2c6652', '#3f8f5a', '#5fb263', '#8dd070'],
  bark: ['#5e3a35', '#8a5a44', '#b07a54', '#cf9c6c'],
  melon: ['#1f6b45', '#2f9150', '#4db55a', '#7fd670'],
  lime: ['#6f9a35', '#a3cc4a', '#cbe66d', '#ebf9a6'],
  burr: ['#6b4327', '#94632f', '#b98a3e', '#dcb75a'],
  nut: ['#5a2520', '#8b3b28', '#b95c36', '#e08e55'],
  cream: ['#c9966b', '#ecc794', '#fae3b9', '#fff5dc'],
  snow: ['#8fa8cf', '#bcd0ea', '#e2edf9', '#ffffff'],
  frost: ['#5b7bb5', '#86a8d9', '#b4d0ef', '#dff0ff'],
  night: ['#27305e', '#3b4c8c', '#5670b8', '#86a2dc'],
  belly: ['#8fa9d0', '#bfd3e8', '#e3eef4', '#ffffff'],
  gold: ['#a3632a', '#dd9a35', '#fac958', '#ffeb9c'],
  iron: ['#50566f', '#7d88a3', '#aeb9cc', '#dfe7ef'],
  ember: ['#8e2a2c', '#d8502f', '#f98a3d', '#ffd166'],
  aqua: ['#1f6f92', '#2ea3bf', '#5ccfd9', '#a9f0ea'],
  crystal: ['#6a35b8', '#a45cf0', '#d08cff', '#f7dcff'],
  rock: ['#5d6076', '#858a9c', '#aab0bd', '#cfd5dc'],
  maple: ['#a1351f', '#dc5a2a', '#f58a37', '#ffbe5c'],
  yellowleaf: ['#a8691f', '#dc9a2b', '#f6c544', '#ffe681'],
  pine: ['#1f4d57', '#2c6d69', '#43907c', '#6cb594'],
  cherry: ['#c0558b', '#ee86b0', '#ffb3cd', '#ffdce8'],
  straw: ['#b07f35', '#e0b355', '#f6d67c', '#ffefad'],
  red: ['#8c2340', '#cc3f4c', '#ee6a62', '#ff9f8a'],
  blue: ['#2c4c99', '#4274cc', '#6a9fec', '#a8cdfb'],
  violet: ['#573b8f', '#7f5bc4', '#a985e6', '#d5bcf8'],
  leather: ['#6d4634', '#9b6a47', '#c18e5e', '#dfb482'],
  wood: ['#6e4530', '#99663f', '#c08a53', '#dcb074'],
  cloud: ['#c9a9d6', '#e6cfea', '#f8ebf8', '#ffffff'],
  bean: ['#4a8a3c', '#79bd4e', '#aede6b', '#dcf7a0'],
  white: ['#a9aec6', '#d3d7e4', '#f0f2f7', '#ffffff'],
  sand: ['#c9a262', '#e6c988', '#f5e0a6', '#fff1c9'],
  poison: ['#5c2f87', '#8d47b8', '#bd74db', '#e7b5f5'],
};
const INK = '#2b1d33';

const tone = (c, dx, dy, nz) => c[clamp(Math.floor((-dx * .42 - dy * .62 + nz * .66 + .28) / 1.18 * c.length), 0, c.length - 1)];

class Px {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Array(w * h).fill(0); }
  set(x, y, c) {
    x = Math.floor(x); y = Math.floor(y);
    if (c && x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = c;
    return this;
  }
  at(x, y) { x = Math.floor(x); y = Math.floor(y); return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0; }
  cut(test) {
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (test(x, y)) this.d[y * this.w + x] = 0;
    return this;
  }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); return this; }
  ell(cx, cy, rx, ry, c, test) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const dx = (x + .5 - cx) / rx, dy = (y + .5 - cy) / ry, r = dx * dx + dy * dy;
      if (r > 1 || (test && !test(x, y))) continue;
      this.set(x, y, Array.isArray(c) ? tone(c, dx, dy, Math.sqrt(1 - r)) : c);
    }
    return this;
  }
  poly(pts, c, test) {
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) {
      let inside = false; const px = x + .5, py = y + .5;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [ax, ay] = pts[i], [bx, by] = pts[j];
        if ((ay > py) !== (by > py) && px < (bx - ax) * (py - ay) / (by - ay) + ax) inside = !inside;
      }
      if (!inside || (test && !test(x, y))) continue;
      this.set(x, y, Array.isArray(c) ? tone(c, (px - (x0 + x1) / 2) / (x1 - x0 + 1) * 1.6, (py - (y0 + y1) / 2) / (y1 - y0 + 1) * 1.6, .55) : c);
    }
    return this;
  }
  line(x0, y0, x1, y1, c, th = 1) {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5));
    for (let i = 0; i <= n; i++) {
      const x = lerp(x0, x1, i / n), y = lerp(y0, y1, i / n);
      if (th <= 1) this.set(x, y, c); else this.ell(x + .5, y + .5, th / 2, th / 2, c);
    }
    return this;
  }
  /* 굵기가 변하는 줄기. pts = [[x, y, 반지름], …] */
  tube(pts, c, test) {
    const X = pts.flatMap(([x, , r]) => [x - r, x + r]), Y = pts.flatMap(([, y, r]) => [y - r, y + r]);
    for (let y = Math.floor(Math.min(...Y)); y <= Math.max(...Y); y++) for (let x = Math.floor(Math.min(...X)); x <= Math.max(...X); x++) {
      let b = 0, dx = 0, dy = 0; const px = x + .5, py = y + .5;
      for (let i = 1; i < pts.length; i++) {
        const [ax, ay, ar] = pts[i - 1], [bx, by, br] = pts[i], vx = bx - ax, vy = by - ay, t = clamp(((px - ax) * vx + (py - ay) * vy) / (vx * vx + vy * vy || 1), 0, 1), r = ar + (br - ar) * t, u = (px - ax - vx * t) / r, v = (py - ay - vy * t) / r, k = 1 - Math.hypot(u, v);
        if (k > b) { b = k; dx = u; dy = v; }
      }
      if (b > 0 && (!test || test(x, y))) this.set(x, y, Array.isArray(c) ? tone(c, dx, dy, Math.sqrt(1 - dx * dx - dy * dy)) : c);
    }
    return this;
  }
  flower(x, y, a, b = '#ffe681') { this.set(x - 1, y, a).set(x + 1, y, a).set(x, y - 1, a).set(x, y + 1, a).set(x, y, b); return this; }
  blit(o, ox, oy) { for (let y = 0; y < o.h; y++) for (let x = 0; x < o.w; x++) this.set(x + ox, y + oy, o.d[y * o.w + x]); return this; }
  outline(c) {
    const s = this.d.slice(), g = (x, y) => x >= 0 && y >= 0 && x < this.w && y < this.h ? s[y * this.w + x] : 0;
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      if (s[y * this.w + x]) continue;
      const n = g(x, y - 1) || g(x - 1, y) || g(x + 1, y) || g(x, y + 1);
      if (n) this.d[y * this.w + x] = c || darken(n);
    }
    return this;
  }
  /* 기준점(px,py)을 가진 캔버스로 */
  spr(px = this.w / 2, py = this.h) {
    const cv = document.createElement('canvas'); cv.width = this.w; cv.height = this.h;
    const cx = cv.getContext('2d'), im = cx.createImageData(this.w, this.h);
    for (let i = 0; i < this.d.length; i++) if (this.d[i]) {
      const v = rgb(this.d[i]); im.data.set([v[0], v[1], v[2], 255], i * 4);
    }
    cx.putImageData(im, 0, 0); cv.px = px; cv.py = py;
    return cv;
  }
}
const P = (w, h) => new Px(w, h);

/* 기준점에 맞춰 그리기 */
function put(c, s, x, y, rot = 0, sx = 1, sy = 1) {
  if (!rot && sx === 1 && sy === 1) { c.drawImage(s, Math.round(x - s.px), Math.round(y - s.py)); return; }
  c.save(); c.translate(Math.round(x), Math.round(y)); if (rot) c.rotate(rot); if (sx !== 1 || sy !== 1) c.scale(sx, sy);
  c.drawImage(s, -s.px, -s.py); c.restore();
}

/* 숫자용 작은 글꼴 (3x5) */
const DIGROWS = {
  0: [7, 5, 5, 5, 7], 1: [2, 6, 2, 2, 7], 2: [7, 1, 7, 4, 7], 3: [7, 1, 3, 1, 7], 4: [5, 5, 7, 1, 1],
  5: [7, 4, 7, 1, 7], 6: [7, 4, 7, 5, 7], 7: [7, 1, 2, 2, 2], 8: [7, 5, 7, 5, 7], 9: [7, 5, 7, 1, 7],
};
const digCache = {};
function digits(n, col, big) {
  const key = n + col + (big ? 1 : 0);
  if (digCache[key]) return digCache[key];
  const s = String(n), k = big ? 2 : 1, p = P(s.length * 4 * k + 2, 5 * k + 2);
  [...s].forEach((ch, i) => DIGROWS[ch].forEach((row, y) => { for (let b = 0; b < 3; b++) if (row & (4 >> b)) p.rect(1 + (i * 4 + b) * k, 1 + y * k, k, k, col); }));
  const keys = Object.keys(digCache); if (keys.length > 600) keys.slice(0, 300).forEach(k => delete digCache[k]);
  return digCache[key] = p.outline(INK).spr();
}
