'use strict';
/* 사계섬의 모든 그림. 전부 코드로 찍은 원본 픽셀 그림이다. */
const S = {};

/* ── 결정 ── */
function shard(w, h, r = R.crystal) {
  const p = P(w + 2, h + 2);
  p.poly([[w * .5 + 1, 1], [w * .86 + 1, h * .34], [w * .66 + 1, h + 1], [w * .34 + 1, h + 1], [w * .14 + 1, h * .34]], r[1]);
  p.poly([[w * .5 + 1, 1], [w * .5 + 1, h + 1], [w * .34 + 1, h + 1], [w * .14 + 1, h * .34]], r[2]);
  p.line(w * .42 + 1, h * .22, w * .4 + 1, h * .62, r[3]);
  return p.outline('#3d1f70');
}
function cluster(n = 3, k = 1) {
  const p = P(26, 24);
  const L = [[8, 9, 6 * k, 13 * k], [15, 5, 8 * k, 18 * k], [3, 13, 5 * k, 9 * k]].slice(0, n);
  L.sort((a, b) => a[3] - b[3]).forEach(([x, y, w, h]) => p.blit(shard(Math.round(w), Math.round(h)), x, y));
  return p;
}
S.crysBig = cluster(3).spr(13, 22);
S.crysMid = cluster(2).spr(13, 22);
S.crysSmall = shard(7, 11).spr(4, 12);
S.crysOne = shard(10, 20).spr(6, 21);

/* ── 나무와 자연물 ── */
function tree(kind, seed) {
  const r = seeded(seed), p = P(52, 62), cx = 26;
  if (kind === 'pine') {
    p.rect(cx - 2, 48, 4, 9, R.bark[1]).rect(cx + 1, 48, 1, 9, R.bark[0]);
    for (let i = 0; i < 4; i++) {
      const y = 50 - i * 11, w = 19 - i * 3.6;
      p.poly([[cx - w, y], [cx + w, y], [cx + 2, y - 17], [cx - 2, y - 17]], R.pine[1]);
      p.poly([[cx - w, y], [cx - 2, y], [cx - 2, y - 17]], R.pine[2]);
      for (let k = -w; k < w; k += 4) p.poly([[cx + k, y], [cx + k + 4, y], [cx + k + 2, y + 3]], k < -2 ? R.pine[2] : R.pine[1]);
      p.poly([[cx - w * .55, y - 7], [cx + w * .5, y - 7], [cx + 1, y - 17], [cx - 1, y - 17]], R.snow[k0(i)]);
      p.line(cx - w * .55, y - 6, cx + w * .5, y - 6, R.snow[1]);
    }
    return p.outline().spr(cx, 56);
  }
  if (kind === 'palm') {
    for (let i = 0; i < 34; i++) { const x = cx + Math.sin(i / 34 * 1.5) * 7 - 4; p.rect(x, 56 - i, 4, 1, i % 4 < 1 ? R.wood[0] : R.wood[2]); p.set(x + 3, 56 - i, R.wood[1]); }
    const tx = cx + 5, ty = 22;
    [[-1, -.2], [-.8, -.75], [1, -.25], [.8, -.8], [-.95, .45], [.95, .4], [0, -1]].forEach(([dx, dy], i) => {
      for (let t = 0; t < 1; t += .03) {
        const x = tx + dx * 21 * t, y = ty + dy * 12 * t + t * t * 11, w = Math.sin(t * Math.PI) * 4 + 1;
        p.line(x, y - w * .5, x, y + w * .5, i % 2 ? R.leaf[1] : R.leaf[2]); p.set(x, y, R.leaf[0]);
      }
    });
    p.ell(tx - 2, ty + 3, 2.5, 2.5, R.bark).ell(tx + 3, ty + 4, 2.5, 2.5, R.bark);
    return p.outline().spr(cx - 2, 56);
  }
  const ramp = { cherry: R.cherry, green: R.leaf, maple: R.maple, yellow: R.yellowleaf, cloud: R.cloud }[kind];
  p.poly([[cx - 3, 57], [cx + 3, 57], [cx + 2, 36], [cx - 2, 36]], R.bark[1]).line(cx + 1, 38, cx + 2, 56, R.bark[0]);
  p.line(cx - 3, 56, cx - 6, 57, R.bark[1]).line(cx + 3, 56, cx + 6, 57, R.bark[0]);
  const blobs = [[cx, 26, 18, 15], [cx - 11, 30, 11, 9], [cx + 11, 31, 11, 9], [cx - 5, 17, 11, 10], [cx + 7, 18, 10, 9]];
  blobs.forEach(([x, y, a, b]) => p.ell(x + r() * 3 - 1.5, y + r() * 3 - 1.5, a, b, ramp));
  for (let i = 0; i < 26; i++) {
    const x = cx + (r() - .5) * 38, y = 10 + r() * 28;
    if (p.at(x, y) && ramp.includes(p.at(x, y))) p.set(x, y, ramp[r() < .5 ? 3 : 1]).set(x + 1, y, ramp[r() < .5 ? 3 : 1]);
  }
  return p.outline().spr(cx, 56);
}
function k0(i) { return i % 2 ? 2 : 3; }
S.trees = {
  spring: [tree('cherry', 1), tree('cherry', 2), tree('green', 3), tree('cherry', 5)],
  summer: [tree('palm', 1), tree('palm', 2)],
  autumn: [tree('maple', 1), tree('yellow', 2), tree('maple', 3), tree('yellow', 6)],
  winter: [tree('pine', 1), tree('pine', 2)],
  sky: [tree('cloud', 3), tree('cloud', 4)],
};
function rock(ramp, w, h, top) {
  const p = P(w + 4, h + 5);
  p.ell(w / 2 + 2, h * .62 + 2, w / 2, h * .55, ramp).ell(w * .4 + 2, h * .45 + 2, w * .32, h * .4, ramp);
  p.cut((x, y) => y > h + 1);
  if (top) for (let x = 0; x < w + 4; x++) for (let y = 0, n = 0; y < h && n < 3 + (x * 7 % 3); y++) if (p.at(x, y)) { p.set(x, y, top[n < 2 ? 3 : 1]); n++; }
  return p.outline().spr(w / 2 + 2, h + 1);
}
S.rocks = {
  spring: [rock(R.rock, 26, 18, R.leaf), rock(R.rock, 18, 12)],
  summer: [rock(R.rock, 26, 17), rock(R.sand, 20, 13)],
  autumn: [rock(R.leather, 26, 18), rock(R.bark, 18, 12, R.yellowleaf)],
  winter: [rock(R.frost, 26, 18, R.snow), rock(R.rock, 18, 12, R.snow)],
  sky: [rock(R.cloud, 26, 16), rock(R.violet, 16, 12)],
};
function bush(ramp, dots) {
  const p = P(24, 18); p.ell(7, 11, 6, 5, ramp).ell(16, 11, 7, 5.5, ramp).ell(12, 7, 7, 6, ramp).cut((x, y) => y > 15);
  if (dots) [[6, 9], [12, 5], [17, 9], [11, 11]].forEach(([x, y]) => p.flower(x, y, dots));
  return p.outline().spr(12, 16);
}
S.bushes = { spring: [bush(R.leaf, '#fff'), bush(R.leaf, '#ffb3cd')], summer: [bush(R.leaf)], autumn: [bush(R.yellowleaf), bush(R.maple)], winter: [bush(R.snow)], sky: [bush(R.cloud)] };

/* ── 채집 지점 ── */
S.node = (() => {
  const o = {};
  let p = P(18, 18); [[4, 8, -2], [9, 4, 0], [13, 8, 2]].forEach(([x, y, d]) => { p.line(9, 16, x, y, R.leaf[1], 2); p.ell(x + d, y, 3.4, 2.6, R.leaf); });
  p.flower(9, 4, '#fff'); o.herb = p.outline().spr(9, 17);
  p = P(20, 20); p.ell(10, 10, 8, 8, R.gold); for (const y of [6, 10, 14]) p.line(3, y, 17, y, R.gold[0]); p.ell(10, 12, 2.5, 2.5, R.bark[0]); p.line(13, 17, 13, 19, R.gold[2]); o.hive = p.outline().spr(10, 19);
  p = P(24, 20); p.ell(12, 13, 10, 7, R.rock).cut((x, y) => y > 17); p.blit(shard(5, 9, R.iron), 5, 3).blit(shard(6, 11, R.aqua), 11, 1).blit(shard(4, 7, R.ember), 17, 7); o.ore = p.outline().spr(12, 18);
  p = P(18, 18); p.rect(5, 9, 3, 7, R.cream[2]).rect(11, 11, 2, 5, R.cream[2]).ell(6.5, 7, 5.5, 4, R.blue, (x, y) => y < 9).ell(12.5, 10, 4, 3, R.blue, (x, y) => y < 12).set(5, 5, '#fff').set(8, 6, '#fff').set(12, 9, '#fff'); o.mush = p.outline().spr(9, 17);
  p = P(18, 18); p.line(4, 16, 8, 3, R.moss[1], 2).line(8, 3, 14, 8, R.moss[2], 2).line(14, 8, 11, 15, R.moss[1], 2); [[5, 10], [9, 4], [14, 9], [11, 13]].forEach(([x, y]) => p.ell(x, y, 2.5, 2, R.leaf)); o.vine = p.outline().spr(9, 17);
  p = P(22, 16); p.line(4, 11, 16, 6, R.white[2], 3).ell(3.5, 10, 2.5, 2.5, R.white).ell(4.5, 13, 2.5, 2.5, R.white).ell(16, 4, 2.5, 2.5, R.white).ell(18, 7, 2.5, 2.5, R.white).line(9, 13, 19, 13, R.cream[2], 2); o.bone = p.outline().spr(11, 15);
  p = P(16, 18); p.line(8, 17, 8, 8, R.leaf[0], 1).ell(5, 10, 3, 2, R.leaf).ell(11, 12, 3, 2, R.leaf).ell(8, 5, 4, 4, R.red).set(7, 3, '#fff').line(8, 1, 10, 0, R.leaf[1]); o.fruit = p.outline().spr(8, 17);
  p = P(18, 18); p.line(9, 17, 9, 5, R.leaf[0], 1); [[5, 8], [13, 7], [6, 13], [12, 13]].forEach(([x, y], i) => i % 2 ? p.ell(x, y, 2, 3, R.red) : p.ell(x, y, 2.4, 2.4, R.bean)); p.ell(9, 4, 4, 2.5, R.leaf); o.crop = p.outline().spr(9, 17);
  p = P(14, 14); p.ell(7, 8, 3, 3.5, R.gold).ell(4, 5, 2.5, 2, R.aqua[3]).ell(10, 5, 2.5, 2, R.aqua[3]).set(6, 7, INK).set(8, 7, INK); o.bug = p.outline().spr(7, 13);
  return o;
})();

/* ── 캠프와 소품 ── */
S.tent = (() => {
  const p = P(60, 48); p.poly([[30, 4], [56, 42], [4, 42]], R.straw[2]); p.poly([[30, 4], [56, 42], [34, 42]], R.straw[1]);
  for (let i = 0; i < 3; i++) p.line(30, 4, 12 + i * 5, 42, R.straw[1]);
  p.poly([[30, 16], [39, 42], [22, 42]], R.bark[0]).poly([[30, 16], [22, 42], [18, 42]], R.straw[3]).poly([[30, 4], [40, 8], [31, 11]], R.red[2]).line(30, 1, 30, 9, R.bark[1]);
  return p.outline().spr(30, 43);
})();
S.box = (() => { const p = P(24, 20); p.rect(3, 8, 18, 10, R.wood[2]).rect(3, 3, 18, 6, R.wood[3]).rect(3, 9, 18, 1, R.wood[0]).rect(6, 3, 2, 15, R.iron[1]).rect(16, 3, 2, 15, R.iron[1]).rect(10, 8, 4, 4, R.gold[2]); return p.outline().spr(12, 19); })();
S.fire = [0, 1, 2].map(i => { const p = P(20, 22); p.line(4, 19, 16, 16, R.bark[1], 3).line(4, 16, 16, 19, R.bark[2], 3).ell(10, 12, 5, 6, R.ember[1]).ell(10 + i % 2, 13, 3.4, 4.6, R.ember[2]).ell(10, 14, 2, 3, R.ember[3]).poly([[7 + i, 9], [10, 1 + i], [13 - i, 9]], R.ember[1]); return p.outline().spr(10, 20); });
S.keg = (() => { const p = P(18, 20); p.ell(9, 11, 7, 8, R.red).rect(2, 7, 14, 2, R.gold[1]).rect(2, 14, 14, 2, R.gold[1]).line(9, 3, 12, 0, R.cream[2]).set(12, 0, R.ember[3]); return p.outline().spr(9, 19); })();
S.kegBig = (() => { const p = P(26, 28); p.ell(13, 16, 10, 11, R.red).rect(3, 10, 20, 3, R.gold[1]).rect(3, 20, 20, 3, R.gold[1]).flower(13, 17, '#fff', '#ffd166').line(13, 5, 17, 1, R.cream[2]).set(17, 1, R.ember[3]).set(18, 0, R.ember[3]); return p.outline().spr(13, 27); })();
S.trapVine = (() => { const p = P(44, 30); for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; p.line(22, 15, 22 + Math.cos(a) * 19, 15 + Math.sin(a) * 12, R.moss[1], 2); } for (const k of [.4, .7, 1]) for (let a = 0; a < TAU; a += .05) p.set(22 + Math.cos(a) * 19 * k, 15 + Math.sin(a) * 12 * k, R.leaf[2]); return p.outline().spr(22, 15); })();
S.trapZap = (() => { const p = P(34, 24); p.ell(17, 12, 15, 10, R.iron[0]).ell(17, 12, 12, 7.5, R.gold[1]).ell(17, 12, 9, 5.5, R.iron[0]).poly([[18, 6], [13, 13], [17, 13], [15, 18], [22, 11], [18, 11]], R.gold[3]); return p.outline().spr(17, 12); })();
S.slice = (() => { const p = P(14, 12); p.poly([[1, 2], [13, 2], [7, 11]], R.red[2]).rect(1, 1, 12, 2, R.melon[2]).set(5, 5, INK).set(8, 5, INK).set(7, 8, INK); return p.outline().spr(7, 11); })();
S.boomfruit = (() => { const p = P(26, 28); p.line(13, 27, 13, 14, R.moss[0], 2).ell(6, 22, 5, 3, R.leaf).ell(20, 23, 5, 3, R.leaf).ell(13, 11, 9, 9, R.ember).ell(9, 7, 2, 1.5, '#fff').line(13, 2, 15, 0, R.leaf[1]); return p.outline().spr(13, 27); })();
S.trace = {
  snail: P(20, 10).ell(6, 5, 5, 2.4, '#cfe9d8').ell(13, 5, 6, 3, '#e6f7ea').spr(10, 5),
  turtle: P(20, 14).ell(5, 4, 3, 3, '#7a5b3a').ell(14, 9, 3, 3, '#7a5b3a').set(5, 4, INK).set(14, 9, INK).spr(10, 7),
  hedge: P(18, 14).ell(5, 9, 4, 3, R.burr).ell(12, 5, 4, 3, R.nut).outline().spr(9, 8),
  owl: P(18, 14).line(3, 12, 13, 3, R.frost[1], 2).ell(9, 6, 5, 2.6, R.snow).outline().spr(9, 8),
};

/* ── 사냥꾼 ── */
const HAIR = { 밤색: R.bark, 검정: ['#1f1b30', '#362f4d', '#51486c', '#7a7099'], 금색: R.gold, 분홍: R.pink, 하늘: R.blue, 은색: R.iron, 빨강: R.maple, 초록: R.moss };
const SKIN = { 1: ['#d99a78', '#f6c9a2', '#ffe0c2', '#ffefdc'], 2: ['#bd7a55', '#e2a679', '#f3c295', '#fbd9b4'], 3: ['#7d4a34', '#a76a48', '#c4875f', '#dba67d'] };
const SCARF = { 빨강: R.red, 파랑: R.blue, 초록: R.leaf, 노랑: R.gold, 보라: R.violet, 하양: R.white };
const SETLOOK = {
  start: { hat: 'band', c: R.leather, g: R.leather, b: R.bark, trim: R.straw },
  iron: { hat: 'iron', c: R.iron, g: R.iron, b: R.iron, trim: R.leather },
  snail: { hat: 'flower', c: R.pink, g: R.leaf, b: R.leaf, trim: R.leaf },
  turtle: { hat: 'melon', c: R.melon, g: R.red, b: R.melon, trim: R.red },
  hedge: { hat: 'burr', c: R.nut, g: R.burr, b: R.nut, trim: R.maple },
  owl: { hat: 'owl', c: R.snow, g: R.frost, b: R.frost, trim: R.blue },
  whale: { hat: 'crown', c: R.night, g: R.gold, b: R.night, trim: R.gold },
};
function hat(p, kind, d, look) {
  const front = d === 'down', side = d === 'side', x = side ? 12.5 : 13;
  if (kind === 'band') { p.rect(6, 8, 14, 2, R.straw[2]).rect(6, 9, 14, 1, R.straw[1]); if (d !== 'down') p.line(side ? 5 : 13, 9, side ? 3 : 14, 13, R.straw[2], 2); }
  if (kind === 'iron') { p.ell(x, 9, 8, 7, R.iron, (a, b) => b < 10).rect(5, 9, 16, 1, R.iron[0]).rect(12, 1, 2, 4, R.red[2]); }
  if (kind === 'flower') { p.ell(x, 8.5, 10.5, 3.4, R.straw).ell(x, 6, 6.5, 4.5, R.straw).rect(7, 7, 12, 1, R.leaf[1]).flower(8, 5, '#ffb3cd').flower(17, 5, '#fff').flower(13, 3, '#f77fa8'); }
  if (kind === 'melon') { p.ell(x, 10, 8.5, 9, R.melon, (a, b) => b < 9); for (const k of [8, 13, 17]) p.line(k, 3, k + (k > 13 ? 1 : k < 13 ? -1 : 0), 8, R.melon[0]); p.rect(5, 9, 16, 1, '#f3ffe0').rect(6, 10, 14, 1, R.red[2]).line(13, 1, 15, 0, R.leaf[1]); }
  if (kind === 'burr') { p.ell(x, 9, 8, 7, R.burr, (a, b) => b < 10); for (let a = Math.PI * 1.02; a < TAU; a += .32) p.line(x + Math.cos(a) * 6, 9 + Math.sin(a) * 6, x + Math.cos(a) * 10, 9 + Math.sin(a) * 9, R.burr[3]); p.rect(5, 9, 16, 1, R.burr[0]).ell(13, 6, 2.4, 2, R.nut); }
  if (kind === 'owl') {
    const face = (a, b) => front ? !(((a + .5 - 13) / 6) ** 2 + ((b + .5 - 14) / 4.6) ** 2 < 1) : side ? !(a > 13 && b > 9) : true;
    p.ell(x, 11, 8.6, 8.4, R.snow, face).line(6, 4, 5, 1, R.frost[1], 2).line(19, 4, 20, 1, R.frost[1], 2);
    if (front) p.ell(9.5, 6.5, 2, 2, R.gold[2]).ell(16.5, 6.5, 2, 2, R.gold[2]).set(9, 6, INK).set(16, 6, INK).set(12, 7, R.ember[2]).set(13, 7, R.ember[2]).set(12, 8, R.ember[1]);
    if (side) p.ell(16, 6.5, 2, 2, R.gold[2]).set(16, 6, INK).set(19, 8, R.ember[2]);
  }
  if (kind === 'crown') { p.rect(6, 7, 14, 3, R.gold[2]).rect(6, 9, 14, 1, R.gold[1]); [[6, R.cherry], [10, R.aqua], [15, R.maple], [19, R.snow]].forEach(([a, r]) => p.rect(a, 4, 1, 3, R.gold[2]).set(a, 3, r[2]).set(a, 8, r[2])); p.rect(12, 4, 2, 3, R.gold[3]).ell(13, 3, 1.6, 1.6, R.crystal); }
  if (kind === 'chef') { p.ell(x, 4, 7, 4.5, R.white).rect(7, 6, 12, 3, R.white[2]).rect(7, 8, 12, 1, R.white[1]); }
  if (kind === 'bandana') { p.ell(x, 9, 8, 6, R.red, (a, b) => b < 10).set(9, 6, '#fff').set(13, 5, '#fff').set(16, 7, '#fff'); }
  if (kind === 'bun') { p.ell(x, 3, 4, 3.4, look.hair).rect(11, 5, 4, 1, R.red[2]); }
  if (kind === 'hood') { p.ell(x, 10, 8.8, 8.4, R.violet, (a, b) => front ? b < 10 || a < 7 || a > 18 : b < 11 || a < 11); p.set(13, 4, R.gold[3]); }
  if (kind === 'glass' && front) { p.rect(8, 12, 4, 1, R.gold[1]).rect(14, 12, 4, 1, R.gold[1]).rect(12, 13, 2, 1, R.gold[1]); }
}
function hunter(L, d, f) {
  const p = P(28, 34), sk = L.skin, up = f % 2 ? -1 : 0;
  const o = p.set.bind(p); void o;
  const B = L.c, y = 0;
  /* 다리 */
  if (d === 'side') {
    const s = [0, 3, 0, -3][f];
    p.rect(11 - s, 25, 3, 2, B[0]).rect(11 - s, 27 - (f === 3 ? 1 : 0), 3, 2, L.b[1]);
    p.rect(12 + s, 25, 3, 2, B[1]).rect(12 + s, 27 - (f === 1 ? 0 : 0), 4, 2, L.b[2]);
  } else {
    const l = f === 1 ? 1 : 0, r = f === 3 ? 1 : 0;
    p.rect(9, 25 - l, 3, 2, B[0]).rect(9, 27 - l, 3, 2, L.b[2]).rect(14, 25 - r, 3, 2, B[0]).rect(14, 27 - r, 3, 2, L.b[1]);
  }
  const q = P(28, 34);
  /* 몸통 */
  if (d === 'side') {
    q.rect(10, 18, 7, 7, B[2]).rect(10, 18, 2, 7, B[1]).rect(9, 24, 9, 1, B[1]).rect(10, 22, 7, 1, L.trim[1]);
    q.rect(12, 19, 3, 3, B[3]).rect(12, 22, 3, 2, L.g[2]);
  } else {
    q.rect(8, 18, 10, 7, B[2]).rect(15, 18, 3, 7, B[1]).rect(7, 24, 12, 1, B[1]).rect(8, 22, 10, 1, L.trim[1]);
    if (d === 'down') q.rect(12, 22, 2, 1, L.trim[3]);
    q.rect(6, 19, 2, 3, B[3]).rect(18, 19, 2, 3, B[1]).rect(6, 22, 2, 2, L.g[2]).rect(18, 22, 2, 2, L.g[1]);
  }
  /* 머리 */
  q.ell(13, 12, 7, 6.6, sk);
  const H = L.hair;
  if (d === 'up') { q.ell(13, 11.5, 7.6, 7.2, H); if (L.style === 2) q.rect(9, 16, 8, 6, H[1]).rect(9, 16, 2, 6, H[2]); if (L.style === 3) q.ell(5, 14, 2.6, 4, H).ell(21, 14, 2.6, 4, H); }
  else if (d === 'side') {
    q.ell(12, 11, 7.4, 7.2, H, (a, b) => b < 9 || a < 10 || (a < 13 && b < 12)); q.set(16, 9, H[1]).set(18, 9, H[1]);
    if (L.style === 2) q.rect(5, 14, 4, 8, H[1]); if (L.style === 3) q.ell(5, 14, 3, 4.5, H);
  } else {
    q.ell(13, 10.5, 7.6, 6.4, H, (a, b) => b < 9 || a < 7 || a > 18); q.set(8, 9, H[2]).set(9, 9, H[1]).set(12, 9, H[2]).set(13, 9, H[2]).set(16, 9, H[1]).set(17, 9, H[1]);
    if (L.style === 2) q.rect(5, 13, 2, 7, H[1]).rect(19, 13, 2, 7, H[0]); if (L.style === 3) q.ell(5, 14, 2.6, 4, H).ell(21, 14, 2.6, 4, H);
  }
  const hatOver = L.hat === 'owl' || L.hat === 'hood';
  if (hatOver) hat(q, L.hat, d, L);
  if (d === 'down') q.rect(10, 13, 1, 2, INK).rect(15, 13, 1, 2, INK).set(8, 15, '#f79a94').set(9, 15, '#f79a94').set(16, 15, '#f79a94').set(17, 15, '#f79a94').set(12, 16, sk[0]).set(13, 16, sk[0]);
  if (d === 'side') q.rect(16, 13, 1, 2, INK).set(15, 15, '#f79a94').set(16, 16, '#f79a94').set(18, 16, sk[0]);
  if (L.beard && d !== 'up') q.ell(13 + (d === 'side' ? 3 : 0), 17, 4.5, 2, H);
  if (!hatOver && L.hat) hat(q, L.hat, d, L);
  /* 목도리 */
  if (L.scarf) { q.rect(9, 18, 8, 2, L.scarf[2]).rect(9, 19, 8, 1, L.scarf[1]); if (d === 'up') q.rect(12, 19, 3, 5, L.scarf[2]).rect(14, 19, 1, 5, L.scarf[1]); if (d === 'side') q.rect(6, 19, 4, 2, L.scarf[1]); }
  if (L.apron && d === 'down') q.rect(10, 20, 6, 5, R.white[3]).rect(15, 20, 1, 5, R.white[1]);
  p.blit(q, 0, up + y);
  return p.outline().spr(13, 30);
}
const sheetCache = {};
function hunterSheet(L, key) {
  if (sheetCache[key]) return sheetCache[key];
  const o = {};
  for (const d of ['down', 'up', 'side']) o[d] = [0, 1, 2, 3].map(f => hunter(L, d, f));
  return sheetCache[key] = o;
}
function playerLook(save) {
  const e = save.equip, L = a => SETLOOK[a ? ARMOR[a].set : 'start'];
  return { skin: SKIN[save.look.skin], hair: HAIR[save.look.hair], style: save.look.style, scarf: SCARF[save.look.scarf], hat: L(e.head).hat, c: L(e.body).c, trim: L(e.body).trim, g: L(e.arm).g, b: L(e.leg).b };
}
const lookKey = s => [s.look.skin, s.look.hair, s.look.style, s.look.scarf, s.equip.head, s.equip.body, s.equip.arm, s.equip.leg].join();

/* ── 도우미 콩이 ── */
S.bean = ['down', 'side'].map(d => [0, 1].map(f => {
  const p = P(20, 24), y = f; p.rect(6, 20, 3, 2, R.bean[0]).rect(11, 20, 3, 2, R.bean[0]);
  p.ell(10, 14 + y, 7, 6.4, R.bean).line(10, 8 + y, 10, 4 + y, R.leaf[0], 1).ell(6.5, 4 + y, 3.6, 2.2, R.leaf).ell(13.5, 3 + y, 3.6, 2.2, R.leaf);
  if (d === 'down') p.rect(7, 13 + y, 1, 2, INK).rect(12, 13 + y, 1, 2, INK).set(5, 16 + y, '#f79a94').set(14, 16 + y, '#f79a94').set(9, 16 + y, INK).set(10, 16 + y, INK);
  else p.rect(12, 13 + y, 1, 2, INK).rect(15, 13 + y, 1, 2, INK).set(11, 16 + y, '#f79a94').set(14, 16 + y, INK);
  return p.outline().spr(10, 22);
}));

/* ── 작은 동물 ── */
S.sheep = [0, 1].map(f => { const p = P(30, 24); p.rect(8 - f, 18, 2, 4, R.bark[0]).rect(13 + f, 18, 2, 4, R.bark[0]).rect(18 - f, 18, 2, 4, R.bark[0]); p.ell(8, 12, 6, 6, R.cloud).ell(14, 9, 7, 7, R.cloud).ell(14, 14, 9, 6, R.cloud).ell(20, 12, 5, 6, R.cloud).ell(24, 11, 4, 4.4, R.peach).set(25, 10, INK).set(25, 11, INK).set(23, 13, '#f79a94').ell(21, 7, 3, 2.5, R.cloud); return p.outline().spr(15, 22); });
S.sheepBald = [0, 1].map(f => { const p = P(30, 24); p.rect(9 - f, 17, 2, 5, R.bark[0]).rect(13 + f, 17, 2, 5, R.bark[0]).rect(18 - f, 17, 2, 5, R.bark[0]); p.ell(14, 13, 8, 5, R.peach).ell(24, 11, 4, 4.4, R.peach).set(25, 11, INK).set(23, 13, '#f79a94').ell(22, 7, 2.5, 2, R.cloud); return p.outline().spr(15, 22); });
S.bee = [0, 1].map(f => { const p = P(20, 18); p.ell(8, f ? 4 : 6, 4, 3, R.aqua[3]).ell(12, f ? 5 : 3, 3.5, 3, '#ffffff').ell(10, 11, 6.5, 5, R.gold).rect(8, 7, 2, 9, R.bark[0]).rect(12, 7, 1, 9, R.bark[0]).line(3, 11, 1, 12, INK).rect(14, 10, 1, 2, INK).set(13, 13, '#f79a94'); return p.outline().spr(10, 17); });

/* ── 몬스터 1: 꽃등팽이 ── */
(() => {
  const B = R.peach;
  const eye = (p, x, y, st) => {
    p.ell(x, y, 4, 4, R.white);
    if (st === 'shut') p.rect(x - 4, y - 4, 8, 4, B[2]).rect(x - 3, y, 6, 1, INK);
    else { p.ell(x + 1, y + .5, 2.3, 2.6, INK).set(x, y - 1, '#fff'); if (st === 'angry') p.rect(x - 4, y - 4, 8, 2, B[1]).line(x - 3, y - 3, x + 3, y - 1, INK); }
  };
  const head = st => {
    const p = P(46, 52);
    p.line(17, 26, 13, 10, B[2], 4).line(26, 25, 31, 9, B[2], 4).line(18, 26, 15, 12, B[1]).line(28, 24, 33, 11, B[1]);
    p.ell(10, 42, 12, 8, B).ell(22, 32, 13, 12, B); eye(p, 12, 7, st); eye(p, 32, 6, st);
    p.ell(16, 36, 2.6, 1.6, '#f79a94').ell(31, 35, 2.2, 1.6, '#f79a94');
    if (st === 'shut') p.line(22, 36, 26, 36, B[0]); else p.line(21, 35, 23, 37, INK).line(23, 37, 27, 37, INK).line(27, 37, 29, 35, INK);
    p.cut((x, y) => y > 48); return p.outline().spr(8, 47);
  };
  S.snHead = { open: head('open'), shut: head('shut'), angry: head('angry') };
  let p = P(86, 20); p.ell(43, 13, 41, 10, B).cut((x, y) => y > 17); for (let i = 6; i < 80; i += 7) p.set(i, 16, B[1]).set(i + 1, 16, B[1]).set(i + 3, 9 + (i % 3), B[3]); S.snFoot = p.outline().spr(43, 18);
  p = P(36, 26); p.poly([[34, 10], [34, 24], [2, 24], [10, 18]], B[2]).poly([[34, 18], [34, 24], [2, 24]], B[1]); p.line(8, 20, 6, 10, R.leaf[1], 1).ell(3, 9, 3.4, 2.2, R.leaf).ell(9.5, 8, 3.6, 2.2, R.leaf); S.snTail = p.outline().spr(33, 24);
  p = P(36, 26); p.poly([[34, 10], [34, 24], [20, 24], [20, 15]], B[2]).poly([[34, 18], [34, 24], [20, 24]], B[1]).ell(20, 20, 2, 4, R.pink[2]); S.snTailCut = p.outline().spr(33, 24);
  p = P(20, 24); p.poly([[17, 12], [17, 21], [3, 21], [7, 17]], B[2]).line(7, 17, 6, 9, R.leaf[1]).ell(3.5, 8, 3, 2, R.leaf).ell(9, 7, 3, 2, R.leaf); S.snTailDrop = p.outline().spr(10, 21);
  const shell = broken => {
    const p = P(70, 66); p.ell(35, 35, 31, 28, R.pink);
    let px = 0, py = 0; for (let a = 0; a < TAU * 2.35; a += .02) { const r = 25 - a * 1.62, x = 35 + Math.cos(a + .4) * r, y = 37 + Math.sin(a + .4) * r * .9; p.set(x, y, R.pink[0]); if (r > 6) p.set(x, y + 1, R.pink[0]); if (r > 12) p.set(x + .8, y - 1.4, R.pink[3]); px = x; py = y; } void px; void py;
    const r = seeded(4);
    for (let x = 4; x < 66; x++) { const k = Math.sqrt(Math.max(0, 1 - ((x - 35) / 31) ** 2)) * 28, t = 35 - k, d = 9 + Math.sin(x * .7) * 2.5 + r() * 3 - Math.abs(x - 35) * .1; for (let y = t; y < t + d; y++) p.set(x, y, y < t + 2 ? R.leaf[3] : y > t + d - 2.5 ? R.leaf[0] : r() < .25 ? R.leaf[1] : R.leaf[2]); }
    if (!broken) [[14, 17, '#fff'], [23, 11, '#ff8fb4'], [33, 7, '#fff'], [43, 10, '#ffd166'], [52, 14, '#ff8fb4'], [57, 21, '#fff'], [28, 14, '#c59bff'], [47, 17, '#fff']].forEach(([x, y, c]) => { p.flower(x, y, c, c === '#ffd166' ? '#fff' : '#ffd84f'); p.set(x - 1, y - 1, c).set(x + 1, y - 1, c).set(x - 1, y + 1, c).set(x + 1, y + 1, c); });
    else { p.line(20, 22, 30, 36, R.pink[0], 2).line(30, 36, 26, 48, R.pink[0], 2).line(30, 36, 44, 40, R.pink[0], 2).poly([[38, 4], [52, 8], [46, 20], [36, 16]], R.pink[1]).line(38, 14, 47, 19, R.pink[0]); }
    return p.outline().spr(35, 35);
  };
  S.snShell = shell(false); S.snShellB = shell(true);
})();

/* ── 몬스터 2: 통박거북 ── */
(() => {
  const G = R.lime;
  const head = st => {
    const p = P(38, 38); p.ell(8, 25, 9, 7, G).ell(20, 20, 13, 12, G);
    p.line(18, 9, 17, 4, R.leaf[0], 2); for (let a = 0; a < 5; a += .1) p.set(21 + Math.cos(a) * (4 - a * .5), 5 + Math.sin(a) * (3.4 - a * .5), R.leaf[1]);
    if (st === 'shut') p.rect(20, 19, 6, 1, INK).rect(28, 19, 4, 1, INK);
    else { p.ell(23, 18, 2.6, 3.6, INK).ell(30, 18, 2, 3.4, INK).set(22, 16, '#fff').set(29, 16, '#fff'); if (st === 'angry') p.line(18, 12, 25, 15, G[0], 2).line(33, 13, 28, 15, G[0], 2); }
    p.ell(18, 24, 2.6, 1.6, '#f79a94').ell(31, 24, 1.8, 1.4, '#f79a94').line(23, 26, 29, 26, G[0]); if (st === 'angry') p.rect(23, 26, 6, 3, R.red[0]).rect(24, 26, 4, 1, '#fff');
    return p.outline().spr(6, 27);
  };
  S.ttHead = { open: head('open'), shut: head('shut'), angry: head('angry') };
  const shell = broken => {
    const p = P(84, 58); const dome = (x, y) => y < 43; p.ell(42, 42, 38, 37, R.melon, dome);
    for (let k = -3; k <= 3; k++) for (let y = 5; y < 43; y++) { const w = Math.sqrt(Math.max(0, 1 - ((y - 42) / 37) ** 2)), x = 42 + k * 11.5 * w + Math.sin(y * .8 + k) * 1.8, t = 2 + w * 1.6; for (let i = 0; i < t; i++) if (p.at(x + i, y)) p.set(x + i, y, k > 0 ? '#195a3a' : R.melon[0]); }
    if (broken) { p.ell(26, 17, 14, 11, '#f3ffe0', (x, y) => p.at(x, y)).ell(26, 16, 12, 9.4, R.red, (x, y) => p.at(x, y)); [[20, 14], [26, 19], [31, 13], [24, 11]].forEach(([x, y]) => p.set(x, y, INK).set(x, y + 1, INK)); }
    p.ell(42, 43, 40, 6, R.lime, (x, y) => y >= 40).rect(4, 43, 76, 1, R.lime[1]);
    return p.outline().spr(42, 48);
  };
  S.ttShell = shell(false); S.ttShellB = shell(true);
  let p = P(20, 20); p.ell(10, 9, 7, 9, G).rect(3, 14, 3, 3, R.cream[3]).rect(8, 15, 3, 3, R.cream[3]).rect(13, 14, 3, 3, R.cream[3]).cut((x, y) => y > 17); S.ttLeg = p.outline().spr(10, 6);
  p = P(20, 20); p.ell(10, 9, 7, 9, ['#4a6a2a', '#6f9a35', '#8bb23f', '#a3cc4a']).cut((x, y) => y > 17); S.ttLegB = p.outline().spr(10, 6);
  p = P(34, 30); for (let a = 0; a < 8.4; a += .04) { const r = 11 - a * 1.15; p.ell(14 + Math.cos(a + .6) * r, 13 + Math.sin(a + .6) * r, 1.6, 1.6, R.leaf[a > 4 ? 2 : 1]); } p.line(20, 20, 32, 25, R.leaf[1], 4).ell(6, 3, 4, 2.5, R.leaf); S.ttTail = p.outline().spr(32, 25);
  p = P(34, 30); p.line(24, 22, 32, 25, R.leaf[1], 4).ell(23, 21.5, 2, 2, R.leaf[3]); S.ttTailCut = p.outline().spr(32, 25);
  p = P(16, 16); p.ell(8, 9, 6, 5.6, R.melon).line(6, 4, 5, 13, R.melon[0]).line(10, 4, 11, 13, R.melon[0]).line(8, 3, 9, 1, R.leaf[1]); S.miniMelon = p.outline().spr(8, 14);
  p = P(10, 8); p.ell(5, 4, 3.6, 2.4, ['#1c1524', '#3a2c40', '#5d4a5d']); S.seed = p.outline().spr(5, 4);
})();

/* ── 몬스터 3: 알밤도치 ── */
(() => {
  const F = R.cream, B = R.burr;
  const spikes = (p, cx, cy, rx, ry, a0, a1, len, step, seed) => { const r = seeded(seed); for (let k = .55; k <= 1.01; k += .15) for (let a = a0; a < a1; a += step) { const j = a + r() * step, x = cx + Math.cos(j) * rx * k, y = cy + Math.sin(j) * ry * k, L = len * (.7 + r() * .5); p.line(x, y, x + Math.cos(j) * L, y + Math.sin(j) * L, r() < .5 ? B[3] : B[2]).set(x, y, B[0]).set(x + Math.cos(j) * L, y + Math.sin(j) * L, '#fff2c4'); } };
  const head = st => {
    const p = P(48, 40); p.ell(12, 9, 5, 5, R.nut).ell(12, 10, 3, 3, R.pink[2]).ell(18, 21, 15, 14, F).ell(34, 25, 9, 7, F).ell(42, 23, 3, 2.6, ['#2b1d33', '#4a3350', '#8a6a86']);
    if (st === 'shut') p.rect(21, 19, 7, 1, INK); else { p.ell(24, 18, 2.8, 4, INK).set(23, 16, '#fff').set(24, 16, '#fff'); if (st === 'angry') p.line(18, 11, 28, 15, B[0], 2); }
    p.ell(20, 27, 3.4, 2, '#f79a94').line(33, 31, 39, 29, F[0]); if (st === 'angry') p.rect(33, 29, 5, 2, '#fff');
    return p.outline().spr(8, 28);
  };
  S.hgHead = { open: head('open'), shut: head('shut'), angry: head('angry') };
  const body = broken => { const p = P(92, 78); p.ell(44, 60, 28, 11, F); p.ell(43, 44, 30, 23, B, (x, y) => y < 62); spikes(p, 43, 46, 30, 24, Math.PI * .92, TAU + .12, broken ? 5 : 13, .15, 7); if (!broken) [[26, 28], [44, 21], [60, 30]].forEach(([x, y]) => p.ell(x, y, 5.4, 5, R.nut).rect(x - 3, y + 2, 6, 2, R.cream[2])); return p.outline().spr(44, 72); };
  S.hgBody = body(false); S.hgBodyB = body(true);
  let p = P(76, 76); p.ell(38, 38, 24, 24, B); spikes(p, 38, 38, 24, 24, 0, TAU, 11, .17, 3); p.ell(30, 28, 5, 5, R.nut).ell(47, 45, 5, 5, R.nut); S.hgBall = p.outline().spr(38, 38);
  p = P(18, 16); p.ell(8, 8, 6.4, 6, F).rect(11, 11, 4, 2, R.nut[0]).rect(10, 13, 4, 1, R.nut[0]).cut((x, y) => y > 13); S.hgPaw = p.outline().spr(8, 5);
  p = P(30, 24); p.poly([[29, 14], [20, 6], [14, 9], [9, 2], [8, 10], [1, 12], [8, 15], [6, 22], [14, 17], [21, 20]], R.maple).line(28, 14, 6, 12, R.maple[0]); S.hgTail = p.outline().spr(28, 14);
  p = P(30, 24); p.line(20, 14, 28, 14, R.maple[0], 2); S.hgTailCut = p.outline().spr(28, 14);
  p = P(16, 6); p.line(1, 3, 13, 3, B[2], 2).rect(11, 2, 4, 1, '#fff2c4'); S.spine = p.outline().spr(8, 3);
  p = P(20, 20); p.ell(10, 11, 5.4, 5, B); spikes(p, 10, 11, 5, 5, 0, TAU, 4, .5, 2); S.burr = p.outline().spr(10, 15);
  p = P(16, 14); p.ell(8, 7, 6, 5.4, R.nut).rect(4, 9, 8, 2, R.cream[2]).set(6, 4, '#fff'); S.chestnut = p.outline().spr(8, 12);
})();

/* ── 몬스터 4: 솜눈빼미 ── */
(() => {
  const W = R.snow, F = R.frost;
  const body = broken => {
    const p = P(76, 84); p.ell(38, 48, 29, 31, W); for (let j = 0; j < 5; j++) for (let i = -3; i <= 3; i++) { const x = 38 + i * 8 + (j % 2) * 4, y = 46 + j * 7; if ((x - 38) ** 2 / 600 + (y - 48) ** 2 / 800 < 1) p.set(x - 1, y, F[1]).set(x, y + 1, F[1]).set(x + 1, y, F[1]); }
    for (let i = 0; i < 9; i++) { const x = 12 + i * 6.4; p.poly([[x - 4, 70], [x + 5, 70], [x + .5, 82]], i % 2 ? W[2] : W[1], (a, b) => (a - 38) ** 2 / 900 + (b - 48) ** 2 / 1150 < 1); }
    void broken; return p.outline().spr(38, 80);
  };
  S.owBody = body(false);
  const face = st => {
    const p = P(72, 52); p.line(14, 14, 7, 2, F[1], 4).line(57, 14, 64, 2, F[1], 4).ell(36, 28, 28, 20, W).ell(25, 28, 12.5, 12.5, '#ffffff').ell(47, 28, 12.5, 12.5, '#ffffff');
    for (let a = 0; a < TAU; a += .09) p.set(25 + Math.cos(a) * 12, 28 + Math.sin(a) * 12, F[2]).set(47 + Math.cos(a) * 12, 28 + Math.sin(a) * 12, F[2]);
    for (const x of [26, 48]) {
      if (st === 'shut') { p.line(x - 7, 28, x - 3, 31, INK).line(x - 3, 31, x + 3, 31, INK).line(x + 3, 31, x + 7, 28, INK); }
      else { p.ell(x, 28, 8, 8, st === 'angry' ? R.ember : R.gold).ell(x + 1, 28, 4.4, 5, INK).ell(x - 1, 25.5, 1.6, 1.6, '#fff'); if (st === 'angry') p.poly(x < 36 ? [[x - 9, 17], [x + 9, 20], [x + 8, 24], [x - 9, 20]] : [[x + 9, 17], [x - 9, 20], [x - 8, 24], [x + 9, 20]], F[1]); }
    }
    p.poly([[33, 30], [41, 30], [37, 39]], R.ember[2]).poly([[37, 30], [41, 30], [37, 39]], R.ember[1]);
    p.ell(14, 36, 3, 1.8, '#f7b0b8').ell(58, 36, 3, 1.8, '#f7b0b8');
    for (let x = 9; x < 64; x++) { const t = 28 - Math.sqrt(Math.max(0, 1 - ((x - 36) / 28) ** 2)) * 20, d = 5 + Math.sin(x * .5) * 2; for (let y = t; y < t + d; y++) p.set(x, y, y > t + d - 2 ? W[1] : '#ffffff'); if (x % 9 === 4) p.line(x, t + d, x, t + d + 3, F[2]); }
    return p.outline().spr(36, 34);
  };
  S.owFace = { open: face('open'), shut: face('shut'), angry: face('angry') };
  const wing = broken => { const p = P(44, 58); p.ell(18, 18, 14, 15, F); [[10, 50, 5], [17, 54, 5], [24, 51, 5], [31, 44, 5], [36, 34, 5]].slice(0, broken ? 3 : 5).forEach(([x, y, w], i) => { p.line(18, 18, x, y, i % 2 ? F[1] : F[2], w + 3).line(18, 20, x, y, F[0]); }); p.ell(18, 15, 11, 10, W); return p.outline().spr(18, 12); };
  S.owWing = wing(false); S.owWingB = wing(true);
  let p = P(18, 14); p.ell(9, 5, 5, 4, R.gold).rect(3, 7, 3, 5, F[0]).rect(8, 8, 3, 5, F[0]).rect(13, 7, 3, 5, F[0]); S.owFoot = p.outline().spr(9, 4);
  p = P(40, 30); [[2, 10], [4, 20], [12, 27]].forEach(([x, y], i) => p.line(36, 8, x + 4, y, i % 2 ? F[2] : F[1], 7).line(36, 8, x + 4, y, F[0])); S.owTail = p.outline().spr(36, 8);
  p = P(40, 30); p.line(36, 8, 28, 13, F[1], 6); S.owTailCut = p.outline().spr(36, 8);
  p = P(15, 15); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; p.line(7, 7, 7 + Math.cos(a) * 5.5, 7 + Math.sin(a) * 5.5, '#ffffff').set(7 + Math.cos(a + .35) * 4, 7 + Math.sin(a + .35) * 4, F[2]).set(7 + Math.cos(a - .35) * 4, 7 + Math.sin(a - .35) * 4, F[2]); } S.flake = p.outline(F[0]).spr(7, 7);
  p = P(16, 36); p.poly([[2, 2], [14, 2], [8, 34]], F[2]).poly([[8, 2], [14, 2], [8, 34]], F[1]).line(5, 4, 7, 24, '#ffffff'); S.icicle = p.outline().spr(8, 34);
})();

/* ── 마지막 몬스터: 온철고래 ── */
(() => {
  const N = R.night, B = R.belly;
  const mini = (p, x, y, kind) => {
    p.rect(x - 1, y - 6, 2, 6, R.bark[1]);
    if (kind === 'pine') { p.poly([[x - 7, y - 4], [x + 7, y - 4], [x, y - 20]], R.pine[2]).poly([[x - 4, y - 13], [x + 4, y - 13], [x, y - 20]], '#ffffff'); }
    else if (kind === 'palm') { p.rect(x - 1, y - 13, 2, 12, R.wood[2]); [[-8, -10], [8, -10], [-6, -16], [6, -16]].forEach(([a, b]) => p.line(x, y - 13, x + a, y + b, R.leaf[2], 3)); }
    else p.ell(x, y - 11, 8, 7, kind === 'cherry' ? R.cherry : R.maple);
  };
  const body = () => {
    const p = P(172, 104);
    p.poly([[2, 42], [52, 30], [52, 84], [8, 60]], N[1]).poly([[4, 52], [52, 62], [52, 84], [8, 60]], N[0]); p.ell(88, 57, 70, 34, N);
    p.ell(100, 74, 52, 20, B, (x, y) => p.at(x, y) && y > 62); for (let k = 0; k < 6; k++) p.line(66 + k * 11, 68 + Math.abs(k - 3), 74 + k * 12, 88 - Math.abs(k - 3) * 2, B[1]);
    const r = seeded(9); for (let i = 0; i < 40; i++) { const x = 14 + r() * 130, y = 32 + r() * 28; if (N.includes(p.at(x, y))) p.set(x, y, r() < .3 ? '#ffe9a8' : '#a9bff0'); }
    for (let x = 34; x < 118; x++) { const t = 57 - Math.sqrt(Math.max(0, 1 - ((x - 88) / 70) ** 2)) * 34, d = 6 + Math.sin(x * .6) * 1.6; for (let y = t - 1; y < t + d; y++) p.set(x, y, y < t + 1 ? R.leaf[3] : y > t + d - 2 ? R.leaf[0] : R.leaf[2]); }
    mini(p, 44, 32, 'cherry'); mini(p, 65, 28, 'palm'); mini(p, 86, 28, 'maple'); mini(p, 106, 29, 'pine');
    return p.outline().spr(82, 92);
  };
  S.whBody = body();
  const face = st => { const p = P(48, 34); if (st === 'shut') p.line(10, 12, 16, 15, INK, 2).line(16, 15, 24, 12, INK, 2); else { p.ell(17, 13, 5.6, 6.4, INK).ell(15, 10.5, 2, 2, '#fff').set(19, 16, '#fff'); if (st === 'angry') p.line(8, 4, 24, 9, N[0], 3); } p.ell(9, 22, 4, 2, '#f79a94').line(18, 26, 34, 26, N[0], 1).line(34, 26, 44, 22, N[0], 1); return p.spr(17, 13); };
  S.whFace = { open: face('open'), shut: face('shut'), angry: face('angry') };
  const fin = br => { const p = P(50, 38); p.poly([[44, 4], [48, 14], [br ? 26 : 4, br ? 24 : 34], [br ? 24 : 10, 16]], N).line(44, 8, br ? 28 : 10, br ? 20 : 28, N[0]); return p.outline().spr(43, 9); };
  S.whFin = fin(false); S.whFinB = fin(true);
  let p = P(62, 62); p.poly([[60, 28], [60, 40], [30, 34], [6, 58], [12, 32], [2, 6], [30, 24]], R.night).line(56, 33, 14, 14, N[0]).line(56, 35, 14, 48, N[0]); [[14, 14, R.cherry[2]], [10, 26, R.aqua[2]], [12, 42, R.maple[2]], [16, 48, '#ffffff']].forEach(([x, y, c]) => p.flower(x, y, c)); S.whTail = p.outline().spr(58, 34);
  p = P(62, 62); p.poly([[60, 28], [60, 40], [40, 36], [40, 28]], N); S.whTailCut = p.outline().spr(58, 34);
  p = P(24, 30); p.blit(shard(14, 26), 4, 1).blit(shard(8, 14), 0, 13); S.whHorn = p.spr(12, 28);
  p = P(24, 14); p.poly([[2, 13], [22, 13], [18, 6], [13, 9], [8, 5]], R.crystal[1]); S.whHornB = p.outline('#3d1f70').spr(12, 13);
  S.petal = ['#ffb3cd', '#ff8fb4', '#ffdce8'].map(c => { const q = P(9, 8); q.ell(4.5, 4, 3.4, 2.4, c).set(3, 3, '#fff'); return q.outline().spr(4, 4); });
  S.leafs = [R.maple, R.yellowleaf].map(r => { const q = P(12, 10); q.ell(6, 5, 4.6, 3, r).line(2, 5, 10, 5, r[0]); return q.outline().spr(6, 5); });
})();

/* ── 무기 ── 갈래(line)마다 모양이 다르다 */
const LINE = {
  base: { r: R.wood, a: R.leather }, iron: { r: R.iron, a: R.leather }, steel: { r: ['#3d4a78', '#6577a8', '#9db0d6', '#e6f0ff'], a: R.red },
  snail: { r: R.pink, a: R.leaf }, turtle: { r: R.melon, a: R.red }, hedge: { r: R.burr, a: R.nut }, ember: { r: R.ember, a: R.iron }, owl: { r: R.frost, a: R.snow }, whale: { r: R.night, a: R.gold },
};
S.weapon = (type, line) => {
  const id = type + line; if (S.weapon.c[id]) return S.weapon.c[id];
  const { r, a } = LINE[line]; let p;
  if (type === 'sword') {
    p = P(13, 32); p.poly([[6.5, 0], [10, 5], [9, 22], [4, 22], [3, 5]], r[2]).poly([[6.5, 0], [10, 5], [9, 22], [6.5, 22]], r[1]).line(5, 5, 5, 19, r[3]);
    if (line === 'turtle') p.rect(4, 5, 5, 16, R.red[2]).rect(3, 4, 1, 18, '#f3ffe0').rect(2, 5, 1, 17, R.melon[1]).set(6, 8, INK).set(5, 13, INK).set(7, 17, INK);
    if (line === 'hedge') for (let y = 4; y < 22; y += 4) p.line(9, y, 12, y - 2, '#fff2c4').line(3, y + 2, 0, y, '#fff2c4');
    if (line === 'snail') p.flower(6, 6, '#fff').flower(6, 14, '#ffd0de');
    if (line === 'whale') p.set(6, 5, R.cherry[2]).set(6, 9, R.aqua[2]).set(6, 13, R.maple[2]).set(6, 17, '#fff');
    p.rect(1, 22, 11, 2, a[2]).rect(5, 24, 3, 5, R.bark[1]).ell(6.5, 30, 2, 1.6, a[2]); p.outline(); p = p.spr(6.5, 28);
  } else if (type === 'hammer') {
    p = P(32, 42); p.rect(15, 14, 3, 26, R.bark[2]).rect(17, 14, 1, 26, R.bark[0]).rect(14, 37, 5, 3, a[1]);
    if (line === 'snail') { p.ell(16, 11, 13, 10, R.pink); for (let t = 0; t < 11; t += .05) p.set(16 + Math.cos(t) * (9 - t * .8), 11 + Math.sin(t) * (7 - t * .6), R.pink[0]); p.flower(8, 4, '#fff').flower(22, 3, '#ffd166', '#fff'); }
    else if (line === 'turtle') { p.ell(16, 11, 14, 10, R.melon); [6, 13, 20, 26].forEach(x => p.line(x, 3, x - 1, 19, R.melon[0], 2)); }
    else if (line === 'hedge') { p.ell(16, 11, 10, 8, R.burr); for (let t = 0; t < TAU; t += .3) p.line(16 + Math.cos(t) * 9, 11 + Math.sin(t) * 7, 16 + Math.cos(t) * 14, 11 + Math.sin(t) * 10, '#fff2c4'); p.ell(16, 11, 4, 4, R.nut); }
    else if (line === 'owl') { p.ell(16, 13, 11, 8, R.snow).ell(16, 6, 7, 6, R.snow).set(13, 5, INK).set(18, 5, INK).rect(15, 7, 3, 1, R.ember[2]).set(16, 12, INK).set(16, 15, INK); }
    else { p.rect(3, 3, 26, 15, r[2]).rect(3, 13, 26, 5, r[1]).rect(3, 3, 26, 2, r[3]).rect(8, 3, 3, 15, a[2]).rect(21, 3, 3, 15, a[2]); if (line === 'ember') p.ell(16, 11, 4, 5, R.ember[3]); if (line === 'whale') [[5, R.cherry], [14, R.aqua], [17, R.maple], [26, R.snow]].forEach(([x, k]) => p.rect(x, 8, 2, 4, k[2])); }
    p.outline(); p = p.spr(16, 34);
  } else {
    p = P(16, 38); for (let t = -1; t <= 1; t += .02) { const x = 3 + Math.cos(t * 1.45) * 9, y = 19 + t * 17; p.ell(x, y, 1.9, 1.6, Math.abs(t) < .25 ? a[1] : t < 0 ? r[2] : r[1]); } p.line(4, 2, 4, 36, '#e9e4f2');
    if (line === 'snail') p.flower(10, 9, '#fff').flower(10, 29, '#ff8fb4'); if (line === 'turtle') p.ell(6, 3, 2.6, 2, R.leaf).ell(6, 35, 2.6, 2, R.leaf); if (line === 'hedge') [8, 14, 24, 30].forEach(y => p.line(12, y, 15, y, '#fff2c4')); if (line === 'owl') p.ell(7, 4, 3, 2.4, R.snow).ell(7, 34, 3, 2.4, R.snow); if (line === 'ember') p.ell(12, 19, 2.4, 3, R.ember[3]);
    if (line === 'whale') p.flower(9, 8, R.cherry[2]).flower(9, 30, '#fff').set(12, 14, R.aqua[2]).set(12, 24, R.maple[2]); p.outline(); p = p.spr(9, 19);
  }
  return S.weapon.c[id] = p;
};
S.weapon.c = {};
S.shield = line => { const k = 's' + line; if (S.weapon.c[k]) return S.weapon.c[k]; const { r, a } = LINE[line], p = P(16, 18); p.poly([[2, 2], [14, 2], [14, 10], [8, 17], [2, 10]], r[1]).poly([[4, 4], [12, 4], [12, 9], [8, 14], [4, 9]], a[2]).rect(7, 5, 2, 7, r[3]); return S.weapon.c[k] = p.outline().spr(8, 9); };
S.arrow = P(18, 7).line(2, 3, 13, 3, R.wood[3], 1).poly([[12, 0], [17, 3.5], [12, 7]], R.iron[3]).line(1, 1, 3, 3, R.red[2]).line(1, 5, 3, 3, R.red[2]).outline().spr(9, 3);

/* ── 아이템 그림 ── */
const ICON = {
  leaf: (p, r) => p.ell(9, 7, 5.5, 4, r).line(3, 13, 12, 5, r[0]).ell(5, 10, 3, 2, r),
  jar: (p, r) => p.rect(5, 1, 6, 3, R.wood[2]).ell(8, 10, 5.6, 5, R.aqua[3]).ell(8, 11, 4.6, 3.6, r).set(5, 8, '#fff').set(5, 9, '#fff'),
  honey: (p, r) => p.ell(8, 9, 6, 5.5, r).rect(3, 2, 10, 3, R.wood[2]).rect(4, 7, 8, 1, r[3]),
  rice: (p, r) => p.poly([[8, 1], [15, 13], [1, 13]], r).rect(5, 9, 6, 5, '#24443a'),
  mush: (p, r) => p.rect(6, 8, 4, 6, R.cream[2]).ell(8, 6, 6.5, 5, r, (x, y) => y < 9).set(5, 4, '#fff').set(9, 3, '#fff').set(11, 6, '#fff'),
  bug: (p, r) => p.ell(8, 9, 3.6, 4.6, r).ell(4, 6, 3, 2.4, R.aqua[3]).ell(12, 6, 3, 2.4, R.aqua[3]).set(7, 7, INK).set(9, 7, INK),
  vine: (p, r) => { for (let a = 0; a < 9; a += .05) p.ell(8 + Math.cos(a) * (6 - a * .4), 8 + Math.sin(a) * (6 - a * .4), 1, 1, r[a > 5 ? 3 : 1]); },
  gear: (p, r) => { for (let i = 0; i < 8; i++) p.ell(8 + Math.cos(i / 8 * TAU) * 5.6, 8 + Math.sin(i / 8 * TAU) * 5.6, 1.6, 1.6, r[1]); p.ell(8, 8, 5, 5, r).ell(8, 8, 2, 2, INK); },
  ore: (p, r) => p.poly([[3, 6], [8, 2], [14, 6], [13, 13], [4, 14], [1, 10]], r).line(8, 2, 7, 8, r[3]).line(7, 8, 13, 13, r[0]).line(7, 8, 2, 10, r[0]),
  bone: (p, r) => p.line(4, 11, 11, 4, r[2], 3).ell(3, 10, 2, 2, r).ell(5, 13, 2, 2, r).ell(11, 3, 2, 2, r).ell(13, 5, 2, 2, r),
  wool: (p, r) => p.ell(5, 9, 4, 4, r).ell(10, 9, 5, 4.4, r).ell(8, 5, 4.4, 4, r),
  sting: (p, r) => p.poly([[2, 13], [6, 14], [14, 2]], r).line(5, 12, 12, 4, r[3]),
  shell: (p, r) => { p.ell(8, 9, 7, 6, r, (x, y) => y < 13); for (const x of [4, 8, 12]) p.line(8, 13, x, 4, r[0]); },
  slime: (p, r) => p.ell(8, 10, 6.5, 4.6, r).ell(8, 6, 3.4, 4, r).set(6, 5, '#fff').set(5, 9, '#fff'),
  petal: (p, r) => p.ell(8, 4, 3, 3.4, r).ell(4, 8, 3.2, 3, r).ell(12, 8, 3.2, 3, r).ell(6, 12, 3, 3, r).ell(10.5, 12, 3, 3, r).ell(8, 8.5, 2, 2, R.gold[3]),
  horn: (p, r) => p.line(4, 14, 7, 7, r[1], 4).line(7, 7, 12, 2, r[2], 3).ell(12, 3, 2, 2, r[3]),
  claw: (p, r) => p.poly([[2, 12], [6, 14], [14, 9], [13, 2], [10, 7], [4, 8]], r),
  feather: (p, r) => p.ell(9, 7, 3.4, 6.6, r).line(3, 15, 11, 3, r[0]).line(9, 3, 7, 12, r[3]),
  nut: (p, r) => p.ell(8, 8, 6, 6, r).rect(4, 11, 8, 2, R.cream[2]).set(6, 4, '#fff').set(5, 5, '#fff'),
  orb: (p, r) => p.ell(8, 8, 6.4, 6.4, r).ell(6, 5, 1.8, 1.4, '#fff'),
  core: (p, r) => p.poly([[8, 1], [14, 6], [11, 14], [5, 14], [2, 6]], r).poly([[8, 1], [8, 14], [5, 14], [2, 6]], r[3]).line(2, 6, 14, 6, r[0]),
  trap: (p, r) => { p.ell(8, 10, 7, 4, r[1]).ell(8, 10, 4.6, 2.4, INK); for (const x of [3, 8, 13]) p.line(x, 10, x, 4, r[3]); },
  bell: (p, r) => p.ell(8, 8, 5.4, 6, r, (x, y) => y < 12).rect(2, 11, 12, 2, r[1]).ell(8, 14, 1.6, 1.4, r[0]).rect(7, 1, 2, 2, R.red[2]),
  keg: (p, r) => p.ell(8, 9, 5.6, 6, r).rect(2, 6, 12, 1, R.gold[2]).rect(2, 11, 12, 1, R.gold[2]).line(8, 3, 11, 0, R.ember[3]),
  star: (p, r) => p.poly([[8, 0], [10, 6], [16, 6], [11, 10], [13, 16], [8, 12], [3, 16], [5, 10], [0, 6], [6, 6]], r),
  chili: (p, r) => p.line(4, 13, 10, 8, r[1], 4).line(10, 8, 12, 4, r[2], 3).line(12, 3, 14, 1, R.leaf[1], 2),
  bean: (p, r) => p.ell(6, 9, 4.4, 5, r).ell(10.5, 6, 4, 4.4, r).set(5, 7, '#fff'),
  smoke: (p, r) => p.ell(5, 10, 4, 4, r).ell(11, 9, 4.4, 4.4, r).ell(8, 5, 4, 4, r),
  oil: (p, r) => p.poly([[6, 1], [10, 1], [10, 5], [13, 14], [3, 14], [6, 5]], r).rect(5, 1, 6, 2, R.wood[2]),
  dust: (p, r) => p.poly([[8, 4], [15, 13], [1, 13]], r).set(4, 4, r[3]).set(12, 3, r[2]).set(8, 1, r[3]).set(6, 8, '#fff'),
  gem: (p, r) => p.poly([[4, 3], [12, 3], [15, 7], [8, 14], [1, 7]], r[1]).poly([[4, 3], [8, 7], [8, 14], [1, 7]], r[2]).poly([[4, 3], [12, 3], [8, 7]], r[3]).set(5, 5, '#fff'),
  raw: (p, r) => p.ell(8, 8, 6, 5.4, r).ell(6, 6, 2, 1.4, r[3]).set(12, 3, '#fff').set(13, 4, '#fff'),
  charm: (p, r) => p.line(8, 0, 8, 4, R.red[2], 1).rect(4, 3, 8, 9, r[2]).rect(4, 3, 8, 1, r[3]).rect(10, 3, 2, 9, r[1]).ell(8, 7.5, 2, 2, '#fff').line(6, 12, 6, 15, R.red[2]).line(9, 12, 9, 15, R.red[2]),
  tail: (p, r) => p.poly([[1, 13], [5, 5], [14, 3], [12, 9], [15, 13]], r).line(3, 12, 12, 6, r[0]),
  skewer: (p, r) => p.line(2, 14, 14, 2, R.wood[2]).ell(5, 11, 2.8, 2.8, r).ell(8, 8, 2.8, 2.8, R.leaf).ell(11, 5, 2.8, 2.8, r).set(4, 10, '#fff').set(10, 4, '#fff'),
  bowl: (p, r) => p.ell(8, 6, 6.4, 3.4, R.white).ell(5, 5, 2, 1.6, r).ell(9, 4, 2, 1.6, R.leaf).ell(11, 6, 1.8, 1.4, R.gold).rect(1, 7, 14, 2, R.wood[3]).poly([[1, 8], [15, 8], [12, 14], [4, 14]], R.wood[2]).rect(5, 13, 6, 2, R.wood[1]),
  slice: (p, r) => p.ell(8, 7, 7, 7, R.leaf, (x, y) => y >= 6).ell(8, 6, 5.6, 5.6, r, (x, y) => y >= 6).rect(1, 5, 14, 1, R.leaf[3]).rect(2, 6, 12, 1, r[3]).set(5, 8, INK).set(8, 9, INK).set(11, 8, INK),
  pot: (p, r) => p.rect(2, 7, 12, 7, R.iron[1]).rect(2, 7, 12, 2, R.iron[2]).rect(0, 8, 2, 2, R.iron[2]).rect(14, 8, 2, 2, R.iron[2]).ell(8, 6, 5.6, 2.4, r).set(6, 2, '#fff').set(7, 1, '#fff').set(10, 3, '#fff').set(10, 2, '#fff'),
  head: (p, r) => p.ell(8, 8, 7, 7, r, (x, y) => y < 9).rect(1, 9, 14, 2, r[1]).rect(1, 11, 14, 1, r[0]),
  body: (p, r) => p.poly([[4, 2], [12, 2], [15, 6], [12, 8], [12, 14], [4, 14], [4, 8], [1, 6]], r).rect(4, 11, 8, 1, r[0]).rect(7, 3, 2, 3, r[0]),
  arm: (p, r) => p.rect(4, 7, 8, 7, r[2]).ell(8, 6, 5, 4.4, r).ell(13, 8, 2, 2.6, r).rect(4, 12, 8, 2, r[1]),
  leg: (p, r) => p.rect(4, 2, 5, 9, r[2]).rect(7, 2, 2, 9, r[1]).ell(8, 12, 5.6, 2.6, r).rect(3, 13, 11, 1, r[0]),
};
const iconCache = {};
function icon(shape, ramp, url = true) {
  const k = shape + ramp[1]; if (!iconCache[k]) { const p = P(18, 18), q = P(16, 16); ICON[shape](q, ramp); p.blit(q, 1, 1).outline(); const c = p.spr(9, 9); iconCache[k] = { c, u: c.toDataURL() }; }
  return url ? iconCache[k].u : iconCache[k].c;
}
const wurl = {};
function weaponUrl(type, line) {
  const k = type + line; if (!wurl[k]) { const s = S.weapon(type, line), c = document.createElement('canvas'), n = 40; c.width = c.height = n; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.translate(n / 2, n / 2); x.rotate(.7); x.drawImage(s, -s.width / 2, -s.height / 2); wurl[k] = c.toDataURL(); }
  return wurl[k];
}

/* ── 마을 건물 ── */
function house(o) {
  const w = o.w, p = P(w + 24, 92), x0 = 12, base = 86, wall = o.wall, roof = o.roof, wy = 44;
  p.rect(x0, wy, w, base - wy, wall[2]).rect(x0 + w - 5, wy, 5, base - wy, wall[1]);
  if (o.brick) for (let y = wy + 3; y < base; y += 6) for (let x = x0 + (y / 6 & 1 ? 2 : 8); x < x0 + w - 4; x += 13) p.rect(x, y, 6, 1, wall[1]); else for (let x = x0 + 8; x < x0 + w; x += 11) p.line(x, wy, x, base, wall[1]);
  const rh = 34; p.poly([[x0 - 8, wy + 4], [x0 + w + 8, wy + 4], [x0 + w - 6, wy - rh], [x0 + 6, wy - rh]], roof[2]);
  for (let y = 0; y < 5; y++) { const yy = wy + 3 - y * 7; for (let x = x0 - 8 + (y % 2) * 5; x < x0 + w + 8; x += 10) if (p.at(x, yy)) p.line(x, yy, x + 5, yy + 1, roof[1], 1).line(x, yy, x, yy - 4, roof[1]); }
  p.rect(x0 - 7, wy + 3, w + 14, 2, roof[0]); p.line(x0 + 7, wy - rh, x0 + w - 7, wy - rh, roof[3], 2);
  const dx = x0 + (o.door ?? w / 2 - 8); p.rect(dx, base - 25, 16, 25, R.bark[1]).rect(dx + 2, base - 23, 12, 23, o.dark ? '#3a2438' : R.wood[1]).set(dx + 11, base - 11, R.gold[3]);
  (o.win || []).forEach(x => p.rect(x0 + x, base - 26, 13, 12, R.bark[1]).rect(x0 + x + 2, base - 24, 9, 8, '#ffe9a0').rect(x0 + x + 6, base - 24, 1, 8, R.bark[1]).rect(x0 + x - 1, base - 13, 15, 3, R.wood[2]).flower(x0 + x + 3, base - 14, '#ff8fb4').flower(x0 + x + 9, base - 14, '#fff'));
  if (o.chimney) p.rect(x0 + w - 22, 2, 11, 18, R.rock[2]).rect(x0 + w - 14, 2, 3, 18, R.rock[1]).rect(x0 + w - 24, 1, 15, 3, R.rock[1]);
  if (o.awning) { for (let x = 0; x < w + 8; x += 8) p.rect(x0 - 4 + x, wy + 3, 8, 11, x % 16 ? '#fff' : o.awning[2]).ell(x0 + x, wy + 14, 4, 3, x % 16 ? '#fff' : o.awning[2]); }
  if (o.sign) { const c = P(16, 16); ICON[o.sign[0]](c, o.sign[1]); p.ell(x0 + w / 2, wy - 13, 12, 12, R.wood[3]).blit(c, x0 + w / 2 - 8, wy - 21); }
  if (o.crystals) p.blit(cluster(3), x0 + 2, 0).blit(shard(7, 12), x0 + w - 18, 2);
  return p.outline().spr(x0 + w / 2, base);
}
S.b = {
  smith: house({ w: 84, wall: R.rock, roof: R.maple, brick: 1, chimney: 1, door: 12, dark: 1, sign: ['ore', R.iron], win: [48] }),
  cook: house({ w: 80, wall: R.cream, roof: R.pink, door: 48, win: [12], chimney: 1, awning: R.red, sign: ['rice', R.white] }),
  shop: house({ w: 72, wall: R.wood, roof: R.violet, door: 28, awning: R.violet, sign: ['jar', R.leaf] }),
  gem: house({ w: 70, wall: R.frost, roof: R.aqua, door: 27, crystals: 1, sign: ['gem', R.crystal] }),
  home: house({ w: 76, wall: R.cream, roof: R.blue, door: 14, win: [46], chimney: 1 }),
};
S.board = (() => { const p = P(60, 52); p.rect(8, 14, 4, 36, R.wood[1]).rect(48, 14, 4, 36, R.wood[1]).rect(4, 10, 52, 28, R.wood[2]).rect(4, 36, 52, 2, R.wood[0]).poly([[0, 11], [60, 11], [54, 2], [6, 2]], R.red); [[9, 14, 12, 14], [24, 13, 13, 16], [40, 15, 11, 13]].forEach(([x, y, w, h], i) => p.rect(x, y, w, h, R.cream[3]).rect(x + 2, y + 6, w - 4, 1, R.cream[0]).rect(x + 2, y + 9, w - 5, 1, R.cream[0]).ell(x + w / 2, y + 2, 1.6, 1.6, [R.red[2], R.aqua[2], R.gold[2]][i])); return p.outline().spr(30, 50); })();
S.gate = (() => { const p = P(84, 74); p.rect(8, 14, 8, 58, R.wood[2]).rect(13, 14, 3, 58, R.wood[0]).rect(68, 14, 8, 58, R.wood[2]).rect(73, 14, 3, 58, R.wood[0]).rect(2, 12, 80, 8, R.wood[3]).rect(2, 18, 80, 2, R.wood[1]).ell(42, 14, 13, 12, R.wood[2]); [[-6, -4, R.cherry], [6, -4, R.aqua], [-6, 6, R.maple], [6, 6, R.snow]].forEach(([x, y, r]) => p.ell(42 + x * .8, 14 + y * .9, 4, 4, r)); for (let i = 0; i < 14; i++) p.ell(4 + i * 6, 11 + (i % 2) * 2, 3.4, 2.4, R.leaf); [9, 24, 60, 77].forEach((x, i) => p.flower(x, 10, i % 2 ? '#fff' : '#ff8fb4')); return p.outline().spr(42, 72); })();
S.dummy = (() => { const p = P(34, 46); p.rect(15, 26, 4, 18, R.wood[1]).rect(5, 20, 24, 4, R.wood[2]).ell(17, 25, 8, 9, R.straw).ell(17, 11, 8, 8, R.straw).rect(9, 18, 16, 2, R.red[2]).line(13, 9, 15, 12, INK).line(15, 9, 13, 12, INK).line(19, 9, 21, 12, INK).line(21, 9, 19, 12, INK).rect(14, 15, 6, 1, INK); return p.outline().spr(17, 44); })();
S.lamp = (() => { const p = P(14, 34); p.rect(6, 10, 2, 23, R.bark[1]).rect(3, 3, 8, 9, R.gold[3]).rect(3, 3, 8, 1, R.bark[1]).rect(2, 11, 10, 1, R.bark[1]).rect(5, 5, 4, 5, '#ffffff'); return p.outline().spr(7, 33); })();
S.fence = (() => { const p = P(34, 18); [3, 14, 25].forEach(x => p.rect(x, 3, 4, 14, R.wood[2]).rect(x + 3, 3, 1, 14, R.wood[0])); p.rect(0, 6, 34, 2, R.wood[3]).rect(0, 11, 34, 2, R.wood[1]); return p.outline().spr(17, 16); })();
const NPCLOOK = {
  elder: { skin: SKIN[1], hair: R.white, style: 1, hat: 'bun', c: R.moss, g: R.moss, b: R.bark, trim: R.gold, scarf: R.leaf },
  smith: { skin: SKIN[3], hair: R.bark, style: 1, hat: 'bandana', c: R.leather, g: R.iron, b: R.bark, trim: R.iron, beard: 1 },
  cook: { skin: SKIN[1], hair: R.gold, style: 1, hat: 'chef', c: R.pink, g: R.white, b: R.red, trim: R.red, apron: 1 },
  shop: { skin: SKIN[2], hair: R.violet, style: 2, hat: 'hood', c: R.violet, g: R.gold, b: R.violet, trim: R.gold },
  gem: { skin: SKIN[2], hair: R.aqua, style: 3, hat: 'glass', c: R.frost, g: R.aqua, b: R.blue, trim: R.crystal, scarf: R.crystal },
};
