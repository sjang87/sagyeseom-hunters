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
S.crysHead = shard(8, 14).spr(5, 15);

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
/* 덩굴 함정에 걸린 몬스터를 붙잡는 덩굴 */
S.hold = [[[5, 41, 3.2], [6, 28, 3], [11, 15, 2.8], [20, 11, 2.6], [27, 18, 2.4], [25, 26, 2], [20, 25, 1.4]], [[8, 41, 3.2], [5, 27, 3], [7, 13, 2.7], [15, 6, 2.5], [23, 9, 2.2], [24, 17, 1.7], [19, 18, 1.2]], [[14, 41, 3.4], [18, 30, 3], [16, 19, 2.7], [9, 13, 2.4], [6, 19, 2], [10, 23, 1.4]]].map((L, i) => { const p = P(32, 44); p.tube(L, [R.moss[0], R.moss[1], R.leaf[1], R.leaf[2]]); for (const [n, d] of [[1, -1], [2, 1], [3, -1], [4, 1]]) if (L[n]) { const [x, y] = L[n]; p.ell(x + d * 4.5, y - 1, 3, 2, R.leaf[2]).ell(x + d * 5, y - 1.6, 1.6, 1, R.leaf[3]); } const q = L[3]; if (i < 2) p.ell(q[0], q[1] - 3, 2.6, 2.4, '#fff').ell(q[0], q[1] - 3, 1, 1, R.gold[2]); return p.outline().spr(L[0][0], 42); });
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

/* ── 몬스터 그림 조각 ──
   테두리 없이 그려 둔다. 움직일 때 draw.js가 조각들을 이어 붙인 다음 바깥에만 테두리를 둘러서, 목이나 꼬리가 휘어도 이음매가 보이지 않는다. */
const MOODS = ['open', 'angry', 'roar', 'shut', 'weak', 'ouch', 'dizzy', 'dead'], moods = f => Object.fromEntries(MOODS.map(k => [k, f(k)]));
/* 눈꺼풀: 눈 위쪽을 f(가로 위치)까지 살색으로 덮고 선을 긋는다 */
const lidded = (p, x, y, rx, ry, f, skin, ink) => { for (let i = -Math.ceil(rx); i <= rx; i++) { const X = Math.floor(x + i), q = Math.round(y + f(i)); for (let Y = Math.floor(y - ry - 1); Y <= q; Y++) if (((X + .5 - x) / (rx + .6)) ** 2 + ((Y + .5 - y) / (ry + .6)) ** 2 <= 1) p.set(X, Y, Y < q ? skin : ink); } return p; };
/* 쓰러진 몬스터의 X자 눈. 고개가 기울어도 뭉개지지 않게 따로 찍어 둔다 */
const xEye = (n, fat, c) => { const w = n * 2 + 1 + fat, p = P(w + 2, n * 2 + 3), X = (q, col) => { for (let i = 0; i <= n * 2; i++) for (let j = 0; j <= fat; j++) q(i + j + 1, i + 1, col), q(n * 2 - i + j + 1, i + 1, col); }; if (c) X((x, y) => p.rect(x - 1, y - 1, 3, 3, INK), 0); X((x, y, col) => p.set(x, y, col), c || INK); return p.spr((w + 2) / 2, n + 1.5); };
S.xS = xEye(2, 0); S.xM = xEye(3, 1); S.xL = xEye(4, 1); S.xW = xEye(5, 1, '#fff');
/* 까만 눈 하나. s는 코 쪽이 어느 방향인지 */
function inkEye(p, x, y, rx, ry, k, s, skin) {
  if (k === 'shut') return p.line(x - 3, y, x - 1, y + 2, INK).line(x - 1, y + 2, x + 1, y + 2, INK).line(x + 1, y + 2, x + 3, y, INK);
  if (k === 'ouch') return p.line(x - 3 * s, y - 3, x + 2 * s, y, INK).line(x + 2 * s, y, x - 3 * s, y + 3, INK);
  if (k === 'dizzy') { for (let a = 0; a < 10; a += .12) p.set(x + Math.cos(a) * a * .36, y + Math.sin(a) * a * .36, INK); return p; } if (k === 'dead') return p;
  p.ell(x, y, rx, ry, INK).set(x - 1, y - ry * .55, '#fff'); if (rx > 2.4) p.set(x, y - ry * .55, '#fff');
  if (k === 'weak') { lidded(p, x, y, rx, ry, i => .5 - i * s * .45, skin[2], INK); if (rx > 2.4) p.line(x - 3 * s, y - ry - 1, x + 1 * s, y - ry - 3, skin[0]); }
  if (k === 'angry' || k === 'roar') p.line(x - 4 * s, y - ry - 3, x + 3 * s, y - ry + .5, skin[0], 2);
  return p;
}
const wavy = (p, x, y, n = 9) => { for (let i = 0; i < n; i++) p.set(x + i, y + (i >> 1) % 2, INK); return p; };
const maw = (p, x, y, rx, ry) => p.ell(x, y, rx, ry, '#7c2340').ell(x, y + ry * .55, rx * .62, ry * .42, '#f07a86');

/* 꽃등팽이 */
(() => {
  const B = R.peach;
  S.snHead = moods(k => {
    const p = P(32, 30).ell(15, 14, 13, 12, B).ell(7, 18, 2.6, 1.6, '#f79a94').ell(25, 17, 2.2, 1.6, '#f79a94');
    if (k === 'roar') maw(p, 17, 19, 5, 4.6); else if (k === 'dead') p.ell(18, 19, 4.4, 2.8, '#7c2340'); else if (k === 'angry') p.line(12, 20, 14, 18, INK).line(14, 18, 19, 18, INK).line(19, 18, 21, 20, INK); else if (k === 'shut') p.line(15, 18, 19, 18, B[0]); else if (k === 'weak' || k === 'dizzy') wavy(p, 12, 18); else if (k === 'ouch') maw(p, 17, 19, 2.6, 2.4); else p.line(12, 17, 14, 19, INK).line(14, 19, 19, 19, INK).line(19, 19, 21, 17, INK);
    return p.spr(15, 14);
  });
  S.snEye = moods(k => [1, -1].map(s => {
    const p = P(12, 12).ell(6, 6, 4.6, 4.6, k === 'shut' ? B : R.white); if (k === 'shut') return p.line(3, 6, 5, 7, INK).line(5, 7, 7, 7, INK).line(7, 7, 9, 6, INK).spr(6, 6);
    if (k === 'ouch') return p.line(6 - 3 * s, 3, 6 + 2 * s, 6, INK).line(6 + 2 * s, 6, 6 - 3 * s, 9, INK).spr(6, 6); if (k === 'dizzy') { for (let a = 0; a < 9; a += .12) p.set(6 + Math.cos(a) * a * .36, 6 + Math.sin(a) * a * .36, INK); return p.spr(6, 6); } if (k === 'dead') return p.spr(6, 6);
    p.ell(7, k === 'weak' ? 7.6 : 6.5, 2.4, 2.8, INK).set(6, k === 'weak' ? 7 : 5, '#fff'); const lid = f => { for (let x = 0; x < 12; x++) { const q = Math.floor(f(x)); for (let y = 0; y <= q; y++) if (p.at(x, y)) p.set(x, y, y < q ? B[2] : INK); } };
    if (k === 'angry' || k === 'roar') lid(x => 3.6 + (x - 6) * .42 * s); if (k === 'weak') lid(x => 5 - (x - 6) * .2 * s); return p.spr(6, 6);
  }));
  let p = P(96, 24); p.tube([[14, 15, 5], [30, 13, 7.5], [52, 11, 9.5], [74, 11, 9.5], [84, 12, 8]], B).cut((x, y) => y > 19);
  for (let x = 8; x < 92; x++) if (p.at(x, 19)) { p.set(x, 19, B[1]); if (x % 7 < 2) p.set(x, 18, B[1]).set(x, 19, B[0]); } for (let x = 18; x < 84; x += 9) p.set(x, 10 + x % 3, B[3]).set(x + 3, 14, B[1]); S.snFoot = p.spr(48, 20);
  p = P(24, 20); p.line(12, 18, 11, 8, R.leaf[1], 1).line(12, 18, 12, 8, R.leaf[0], 1).ell(6, 6, 5, 3, R.leaf).ell(17, 5, 5.2, 3, R.leaf).line(3, 6, 10, 7, R.leaf[1]).line(13, 6, 20, 5, R.leaf[1]); S.snSprout = p.spr(12, 18);
  S.snCut = P(8, 14).ell(4, 7, 2.6, 5.6, R.pink[1]).ell(4, 7, 1.6, 3.8, R.pink[2]).ell(4, 7, .8, 1.6, '#fff').spr(4, 7);
  const shell = broken => {
    const p = P(70, 66).ell(35, 35, 31, 28, R.pink), on = (x, y) => p.at(x, y);
    for (let a = 0; a < TAU * 2.35; a += .02) { const r = 25 - a * 1.62, x = 35 + Math.cos(a + .4) * r, y = 37 + Math.sin(a + .4) * r * .9; if (!on(x, y)) continue; p.set(x, y, R.pink[0]); if (r > 6) p.set(x, y + 1, R.pink[0]); if (r > 12 && on(x + .8, y - 1.4)) p.set(x + .8, y - 1.4, R.pink[3]); }
    const r = seeded(4); for (let x = 5; x < 66; x++) { let t = 0; while (t < 66 && !on(x, t)) t++; const e = Math.abs(x - 35) / 31, d = (9 + Math.sin(x * .7) * 2.5 + r() * 3) * (1 - e * e * .5); for (let y = t; y < t + d; y++) if (on(x, y)) p.set(x, y, y < t + 2 ? R.leaf[3] : y > t + d - 2.5 ? R.leaf[0] : r() < .25 ? R.leaf[1] : R.leaf[2]); }
    if (!broken) [[14, 17, '#fff'], [23, 11, '#ff8fb4'], [33, 7, '#fff'], [43, 10, '#ffd166'], [52, 14, '#ff8fb4'], [57, 21, '#fff'], [28, 14, '#c59bff'], [47, 17, '#fff']].forEach(([x, y, c]) => { p.flower(x, y, c, c === '#ffd166' ? '#fff' : '#ffd84f'); p.set(x - 1, y - 1, c).set(x + 1, y - 1, c).set(x - 1, y + 1, c).set(x + 1, y + 1, c); });
    else {
      const cr = pts => pts.forEach(([x, y], i) => { if (i) p.line(pts[i - 1][0], pts[i - 1][1], x, y, R.pink[0], 1.6); }); cr([[36, 18], [30, 25], [33, 32], [25, 39], [27, 47]]); cr([[43, 24], [46, 33], [41, 41]]); cr([[54, 20], [59, 28], [57, 36]]); cr([[30, 25], [20, 27]]);
      p.poly([[33, 5], [41, 9], [47, 6], [57, 15], [55, 23], [48, 21], [44, 27], [38, 22], [32, 20], [35, 13]], R.pink[3], on).poly([[35, 7], [41, 11], [47, 8], [55, 16], [53, 21], [47, 19], [43, 24], [39, 20], [34, 18], [37, 13]], '#6d2350', on).poly([[40, 13], [47, 11], [52, 16], [46, 17], [42, 20], [39, 17]], '#4a1638', on);
    }
    return p.spr(35, 35);
  };
  S.snShell = shell(false); S.snShellB = shell(true);
})();

/* 통박거북 */
(() => {
  const G = R.lime;
  S.ttHead = moods(k => {
    const p = P(36, 38).ell(17, 23, 13, 12, G); p.line(15, 12, 14, 6, R.leaf[0], 2); for (let a = 0; a < 5; a += .1) p.set(19 + Math.cos(a) * (4 - a * .5), 7 + Math.sin(a) * (3.4 - a * .5), R.leaf[1]);
    p.ell(14, 28, 2.6, 1.6, '#f79a94').ell(28, 27, 1.6, 1.4, '#f79a94'); inkEye(p, 20, 21, 2.6, 3.6, k, 1, G); inkEye(p, 27, 21, 2, 3.4, k, -1, G);
    if (k === 'roar') maw(p, 24, 29, 4.4, 3.6); else if (k === 'dead') p.ell(24, 29, 4, 2.4, '#7c2340'); else if (k === 'angry') p.rect(20, 28, 7, 3, R.red[0]).rect(21, 28, 5, 1, '#fff'); else if (k === 'ouch') maw(p, 24, 28.5, 2.2, 2); else if (k === 'weak' || k === 'dizzy') wavy(p, 20, 28, 8); else if (k === 'shut') p.line(22, 29, 26, 29, G[0]); else p.line(20, 28, 22, 30, INK).line(22, 30, 26, 30, INK).line(26, 30, 28, 28, INK);
    return p.spr(17, 23);
  });
  const shell = broken => {
    const p = P(84, 58), dome = (x, y) => y < 43; p.ell(42, 42, 38, 37, R.melon, dome);
    for (let k = -3; k <= 3; k++) for (let y = 5; y < 43; y++) { const w = Math.sqrt(Math.max(0, 1 - ((y - 42) / 37) ** 2)), x = 42 + k * 11.5 * w + Math.sin(y * .8 + k) * 1.8, t = 2 + w * 1.6; for (let i = 0; i < t; i++) if (p.at(x + i, y)) p.set(x + i, y, k > 0 ? '#195a3a' : R.melon[0]); }
    if (broken) { const on = (x, y) => p.at(x, y); p.ell(26, 17, 15, 12, '#f3ffe0', on).ell(26, 16, 13, 10, R.red, on); [[20, 13], [26, 19], [31, 12], [24, 10], [33, 18], [19, 19]].forEach(([x, y]) => p.set(x, y, INK).set(x, y + 1, INK)); const cr = pts => pts.forEach(([x, y], i) => { if (i) p.line(pts[i - 1][0], pts[i - 1][1], x, y, '#dff7b8', 1); }); cr([[40, 20], [46, 24], [45, 30], [51, 34]]); cr([[17, 28], [19, 34], [15, 39]]); }
    p.ell(42, 43, 40, 6, R.lime, (x, y) => y >= 40).rect(4, 43, 76, 1, R.lime[1]); return p.spr(42, 48);
  };
  S.ttShell = shell(false); S.ttShellB = shell(true);
  /* 뒤집혀 누운 등딱지: 아래는 수박 그릇, 위로 배딱지가 보인다. 기준점은 바닥 한가운데 */
  const bowl = broken => {
    const p = P(92, 52), Y = 13, on = (x, y) => p.at(x, y); p.ell(46, Y, 40, 35, ['#164f35', ...R.melon.slice(0, 3)], (x, y) => y >= Y);
    for (let k = -3; k <= 3; k++) for (let y = Y; y < 48; y++) { const w = Math.sqrt(Math.max(0, 1 - ((y - Y) / 35) ** 2)), x = 46 + k * 12 * w + Math.sin(y * .8 + k) * 1.8, n = 2 + w * 1.6; for (let i = 0; i < n; i++) if (on(x + i, y)) p.set(x + i, y, '#154a32'); }
    if (broken) { p.ell(25, 32, 13, 9, '#f3ffe0', on).ell(25, 31.5, 11, 7.4, R.red, on); [[20, 29], [26, 34], [30, 29], [23, 35], [32, 33]].forEach(([x, y]) => p.set(x, y, INK).set(x, y + 1, INK)); [[[38, 28], [44, 33], [43, 39], [49, 43]], [[60, 24], [64, 31], [60, 37]]].forEach(q => q.forEach(([x, y], i) => { if (i) p.line(q[i - 1][0], q[i - 1][1], x, y, '#dff7b8', 1); })); }
    p.ell(46, Y, 42, 11, R.lime).ell(46, Y - .5, 36, 8.4, ['#b9c98a', '#dfe9a8', '#f2f6c8', '#fdfde8']); const L = '#a9bb72', in2 = (x, y) => ((x - 46) / 35) ** 2 + ((y - Y + .5) / 7.6) ** 2 < 1; for (let x = 12; x < 80; x++) if (in2(x, Y)) p.set(x, Y, L); for (const x0 of [22, 34, 46, 58, 70]) for (let y = 4; y < 23; y++) { const x = x0 + (y - Y) * (x0 - 46) * .004; if (in2(x, y)) p.set(x, y, L); }
    return p.spr(46, 47);
  };
  S.ttDead = bowl(false); S.ttDeadB = bowl(true);
  const leg = (r, toe) => P(20, 20).ell(10, 9, 7, 9, r).rect(3, 14, 3, 3, toe).rect(8, 15, 3, 3, toe).rect(13, 14, 3, 3, toe).cut((x, y) => y > 17).spr(10, 6); S.ttLeg = leg(G, R.cream[3]); S.ttLegB = leg(['#4a6a2a', '#6f9a35', '#8bb23f', '#a3cc4a'], R.cream[1]);
  let p = P(38, 32); for (let a = 0; a < 8.4; a += .04) { const r = 11 - a * 1.15; p.ell(15 + Math.cos(a + .6) * r, 13 + Math.sin(a + .6) * r, 1.8, 1.8, R.leaf[a > 4 ? 2 : 1]); } p.tube([[22, 20, 2.6], [30, 24, 3.2], [36, 25, 3.6]], R.moss).ell(7, 4, 4.6, 2.8, R.leaf).line(4, 4, 10, 4, R.leaf[1]); S.ttTail = p.spr(36, 25);
  p = P(38, 32); p.tube([[27, 23, 3], [36, 25, 3.6]], R.moss).ell(26, 22.6, 1.8, 3.2, R.leaf[3]).ell(26, 22.6, .8, 1.6, '#fff'); S.ttTailCut = p.spr(36, 25);
  p = P(16, 16); p.ell(8, 9, 6, 5.6, R.melon).line(6, 4, 5, 13, R.melon[0]).line(10, 4, 11, 13, R.melon[0]).line(8, 3, 9, 1, R.leaf[1]); S.miniMelon = p.outline().spr(8, 14);
  p = P(10, 8); p.ell(5, 4, 3.6, 2.4, ['#1c1524', '#3a2c40', '#5d4a5d']); S.seed = p.outline().spr(5, 4);
})();

/* 알밤도치 */
(() => {
  const F = R.cream, B = R.burr;
  const spikes = (p, cx, cy, rx, ry, a0, a1, len, step, seed) => { const r = seeded(seed); for (let k = .55; k <= 1.01; k += .15) for (let a = a0; a < a1; a += step) { const j = a + r() * step, x = cx + Math.cos(j) * rx * k, y = cy + Math.sin(j) * ry * k, L = len * (.7 + r() * .5); p.line(x, y, x + Math.cos(j) * L, y + Math.sin(j) * L, r() < .5 ? B[3] : B[2]).set(x, y, B[0]).set(x + Math.cos(j) * L, y + Math.sin(j) * L, '#fff2c4'); } };
  S.hgHead = moods(k => {
    const p = P(48, 40).ell(11, 9, 5.4, 5.4, R.nut).ell(11, 10, 3.2, 3.2, R.pink[2]); p.ell(17, 21, 15, 14, F).ell(33, 25, 9, 7, F).ell(41, 23, 3.2, 2.8, ['#2b1d33', '#4a3350', '#8a6a86']).ell(19, 28, 3.6, 2, '#f79a94'); inkEye(p, 23, 18, 2.8, 4, k, 1, [B[0], F[1], F[2], F[3]]);
    if (k === 'roar') maw(p, 32, 31, 5, 3.6).rect(35, 28, 2, 2, '#fff'); else if (k === 'dead') p.ell(33, 31, 4.6, 2.6, '#7c2340').rect(36, 29, 2, 2, '#fff'); else if (k === 'angry') p.line(30, 31, 38, 29, INK).rect(33, 30, 2, 2, '#fff').rect(36, 29, 2, 2, '#fff'); else if (k === 'ouch') maw(p, 33, 30.5, 2.6, 2.2); else if (k === 'weak' || k === 'dizzy') wavy(p, 29, 30, 9); else p.line(31, 30, 34, 31, INK).line(34, 31, 38, 29, INK);
    return p.spr(17, 21);
  });
  const body = broken => { const p = P(92, 78); p.ell(44, 60, 28, 11, F); p.ell(43, 44, 30, 23, B, (x, y) => y < 62); spikes(p, 43, 46, 30, 24, Math.PI * .92, TAU + .12, broken ? 5 : 13, .15, 7); if (!broken) [[26, 28], [44, 21], [60, 30]].forEach(([x, y]) => p.ell(x, y, 5.4, 5, R.nut).rect(x - 3, y + 2, 6, 2, R.cream[2]).set(x - 2, y - 2, R.nut[3])); return p.spr(44, 72); };
  S.hgBody = body(false); S.hgBodyB = body(true);
  /* 옆으로 드러누워 벌어진 밤송이처럼 배가 보인다 */
  const open = broken => {
    const p = P(108, 76); p.ell(52, 40, 34, 25, B); spikes(p, 52, 40, 33, 24, 0, TAU, broken ? 5 : 12, .125, 5); if (!broken) [[21, 35], [57, 17], [31, 57]].forEach(([x, y]) => p.ell(x, y, 5, 4.6, R.nut).rect(x - 3, y + 2, 6, 2, R.cream[2]).set(x - 2, y - 2, R.nut[3]));
    p.ell(55, 44, 26, 18, R.burr[0]).ell(55.5, 45, 25, 17, F); for (let i = 0; i < 3; i++) p.line(45 + i * 7, 38 + i, 48 + i * 7, 40 + i, F[1]).line(48 + i * 7, 40 + i, 51 + i * 7, 38 + i, F[1]); for (let i = 0; i < 4; i++) p.line(42 + i * 7, 52 - i % 2, 45 + i * 7, 54 - i % 2, F[1]); return p.spr(52, 68);
  };
  S.hgDead = open(false); S.hgDeadB = open(true);
  let p = P(80, 80); p.ell(40, 40, 24, 24, B); spikes(p, 40, 40, 24, 24, 0, TAU, 11, .17, 3); p.ell(32, 30, 5, 5, R.nut).ell(49, 47, 5, 5, R.nut); S.hgBall = p.spr(40, 40);
  p = P(18, 16); p.ell(8, 7, 6.4, 6, F).rect(3, 11, 3, 2, R.nut[0]).rect(7, 12, 3, 2, R.nut[0]).rect(11, 11, 3, 2, R.nut[0]); S.hgPaw = p.spr(8, 7);
  /* 단풍잎 꼬리 */
  const leaf = (p, x, y, s) => { const L = [[3.14, 14], [2.2, 12.5], [4.08, 12.5], [1.35, 9], [4.93, 9]]; for (const [a, n] of L) { const c = Math.cos(a), d = Math.sin(a), w = 4.2 * s; p.poly([[x - d * w, y + c * w], [x + c * n * .55 * s - d * 3.4 * s, y + d * n * .55 * s + c * 3.4 * s], [x + c * n * s, y + d * n * s], [x + c * n * .55 * s + d * 3.4 * s, y + d * n * .55 * s - c * 3.4 * s], [x + d * w, y - c * w]], R.maple[2]); } p.ell(x, y, 4.6 * s, 4.6 * s, R.maple[2]); for (let j = 0; j < p.h; j++) for (let i = 0; i < p.w; i++) if (p.at(i, j) === R.maple[2]) { const v = (i - x) * .5 + (j - y); if (v > 5 * s) p.set(i, j, R.maple[1]); else if (v < -5 * s) p.set(i, j, R.maple[3]); } for (const [a, n] of L) p.line(x, y, x + Math.cos(a) * n * .72 * s, y + Math.sin(a) * n * .72 * s, R.maple[0]); return p; };
  p = P(40, 38); leaf(p, 19, 18, 1.2); p.line(19, 18, 38, 20, R.maple[0], 2.6).line(24, 18, 36, 19, R.maple[1]); S.hgTail = p.spr(34, 20);
  p = P(40, 38); p.line(27, 20, 38, 20, R.maple[0], 3.4).line(28, 19, 37, 19, R.maple[1]).ell(26.5, 20.5, 1.8, 2.8, R.maple[3]); S.hgTailCut = p.spr(34, 20); S.hgLeaf = leaf;
  p = P(16, 6); p.line(1, 3, 13, 3, B[2], 2).rect(11, 2, 4, 1, '#fff2c4'); S.spine = p.outline().spr(8, 3);
  p = P(20, 20); p.ell(10, 11, 5.4, 5, B); spikes(p, 10, 11, 5, 5, 0, TAU, 4, .5, 2); S.burr = p.outline().spr(10, 15);
  p = P(16, 14); p.ell(8, 7, 6, 5.4, R.nut).rect(4, 9, 8, 2, R.cream[2]).set(6, 4, '#fff'); S.chestnut = p.outline().spr(8, 12);
})();

/* 솜눈빼미 */
(() => {
  const W = R.snow, F = R.frost;
  let p = P(76, 84); p.ell(38, 48, 29, 31, W); for (let j = 0; j < 5; j++) for (let i = -3; i <= 3; i++) { const x = 38 + i * 8 + (j % 2) * 4, y = 46 + j * 7; if ((x - 38) ** 2 / 600 + (y - 48) ** 2 / 800 < 1) p.set(x - 1, y, F[1]).set(x, y + 1, F[1]).set(x + 1, y, F[1]); }
  for (let i = 0; i < 9; i++) { const x = 12 + i * 6.4; p.poly([[x - 4, 70], [x + 5, 70], [x + .5, 82]], i % 2 ? W[2] : W[1], (a, b) => (a - 38) ** 2 / 900 + (b - 48) ** 2 / 1150 < 1); } S.owBody = p.spr(38, 80);
  S.owFace = moods(k => {
    const p = P(76, 60), hot = k === 'angry' || k === 'roar', up = hot ? -3 : k === 'weak' ? 5 : 0;
    /* 귀깃 */
    for (const s of [-1, 1]) { const X = q => 38 + s * q; p.poly([[X(10), 18], [X(25), 24], [X(28), 14 + up], [X(27), 6 + up], [X(20), 9 + up * .6], [X(14), 14]], F[1]).poly([[X(12), 17], [X(20), 20], [X(25), 14 + up], [X(25), 8 + up], [X(19), 11 + up * .6]], F[2]).line(X(17), 17, X(25), 9 + up, F[3]); }
    p.ell(38, 34, 28, 20, W).ell(27, 34, 12.5, 12.5, '#ffffff').ell(49, 34, 12.5, 12.5, '#ffffff'); for (let a = 0; a < TAU; a += .09) p.set(27 + Math.cos(a) * 12, 34 + Math.sin(a) * 12, F[2]).set(49 + Math.cos(a) * 12, 34 + Math.sin(a) * 12, F[2]);
    for (const [x, s] of [[28, 1], [50, -1]]) {
      if (k === 'shut') { p.line(x - 7, 34, x - 3, 37, INK).line(x - 3, 37, x + 3, 37, INK).line(x + 3, 37, x + 7, 34, INK); continue; }
      if (k === 'ouch') { p.line(x - 6 * s, 28, x + 4 * s, 34, INK, 1.6).line(x + 4 * s, 34, x - 6 * s, 40, INK, 1.6); continue; }
      if (k === 'dizzy') { for (let a = 0; a < 15; a += .06) { const r = a * .5; p.set(x + Math.cos(a) * r, 34 + Math.sin(a) * r, INK); } continue; } if (k === 'dead') continue;
      p.ell(x, 34, 8, 8, hot ? R.ember : R.gold).ell(x + 1, k === 'weak' ? 36 : 34, 4.4, 5, INK).ell(x - 1, k === 'weak' ? 34 : 31.5, 1.6, 1.6, '#fff');
      if (hot) p.poly([[x - 9 * s, 23], [x + 9 * s, 26], [x + 8 * s, 31], [x - 9 * s, 26]], F[1]); if (k === 'weak') lidded(p, x, 34, 8, 8, i => -.5 - i * s * .22, W[2], F[0]);
    }
    if (k === 'roar' || k === 'dead') p.poly([[33, 35], [45, 35], [39, 41]], R.ember[2]).poly([[34, 41], [44, 41], [39, 49]], '#7c2340').poly([[36, 45], [42, 45], [39, 50]], R.ember[1]); else p.poly([[35, 36], [43, 36], [39, 45]], R.ember[2]).poly([[39, 36], [43, 36], [39, 45]], R.ember[1]);
    p.ell(16, 42, 3, 1.8, '#f7b0b8').ell(60, 42, 3, 1.8, '#f7b0b8');
    for (let x = 11; x < 66; x++) { const t = 34 - Math.sqrt(Math.max(0, 1 - ((x - 38) / 28) ** 2)) * 20, d = 5 + Math.sin(x * .5) * 2; for (let y = t; y < t + d; y++) if (p.at(x, y)) p.set(x, y, y > t + d - 2 ? W[1] : '#ffffff'); }
    return p.spr(38, 40);
  });
  p = P(18, 14); p.ell(9, 5, 5, 4, R.gold).rect(3, 7, 3, 5, F[0]).rect(8, 8, 3, 5, F[0]).rect(13, 7, 3, 5, F[0]); S.owFoot = p.spr(9, 4);
  /* 부채처럼 겹친 꽁지깃 */
  S.owFan = (p, x, y, L, n, a0, a1) => { for (const i of Array.from({ length: n }, (_, i) => i).sort((a, b) => Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2))) { const a = lerp(a0, a1, i / (n - 1)), l = L - Math.abs(i - (n - 1) / 2) * 1.7, X = x - Math.cos(a) * l, Y = y + Math.sin(a) * l, at = k => [lerp(x, X, k), lerp(y, Y, k)]; p.tube([[x, y, 3.4], [...at(.6), 4.8], [X, Y, 3.8]], [F[0], F[1], i % 2 ? F[1] : F[2], F[2]]); if (L > 20) p.ell(X, Y, 3.4, 3.4, i % 2 ? F[2] : F[3]).ell(...at(.8), 3.6, 3.6, i % 2 ? F[1] : F[2]); p.line(...at(.2), ...at(.9), F[0]); } return p; };
  S.owTail = S.owFan(P(48, 40), 42, 10, 35, 5, -.02, .82).spr(40, 10); S.owTailCut = S.owFan(P(48, 40), 42, 10, 12, 4, .05, .85).spr(40, 10);
  p = P(15, 15); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; p.line(7, 7, 7 + Math.cos(a) * 5.5, 7 + Math.sin(a) * 5.5, '#ffffff').set(7 + Math.cos(a + .35) * 4, 7 + Math.sin(a + .35) * 4, F[2]).set(7 + Math.cos(a - .35) * 4, 7 + Math.sin(a - .35) * 4, F[2]); } S.flake = p.outline(F[0]).spr(7, 7);
  p = P(16, 36); p.poly([[2, 2], [14, 2], [8, 34]], F[2]).poly([[8, 2], [14, 2], [8, 34]], F[1]).line(5, 4, 7, 24, '#ffffff'); S.icicle = p.outline().spr(8, 34);
})();

/* 온철고래 */
(() => {
  const N = R.night, B = R.belly;
  /* 등에 자라는 네 계절의 나무 */
  const plant = (p, x, y, kind) => {
    if (kind === 'pine') { p.rect(x - 1, y - 4, 2, 5, R.bark[1]); [[8, 4, 9], [14, 9, 8], [20, 14, 6]].forEach(([a, b, w]) => p.poly([[x - w, y - b + 1], [x + w, y - b + 1], [x, y - a - 3]], R.pine).line(x - w * .5, y - a + 2, x, y - a - 3, '#ffffff', 2)); }
    else if (kind === 'palm') { p.line(x - 1, y, x + 1, y - 13, R.wood[1], 2.4).line(x - 1, y, x + 1, y - 13, R.wood[2], 1); for (const [a, b, c, d] of [[-7, -17, -11, -11], [-5, -12, -8, -6], [8, -17, 12, -11], [6, -12, 9, -6], [1, -20, -3, -22]]) p.line(x + 1, y - 14, x + a, y + b, R.moss[2], 3).line(x + a, y + b, x + c, y + d, R.moss[1], 2.2); p.ell(x + 1, y - 13, 2, 2, R.nut); }
    else { const r = kind === 'cherry' ? R.cherry : R.maple; p.rect(x - 1, y - 6, 3, 7, R.bark[1]).ell(x - 5, y - 9, 5, 4.4, r).ell(x + 6, y - 9, 5, 4.4, r).ell(x, y - 13, 7.5, 6.5, r); for (const [a, b] of [[-3, -15], [3, -12], [-6, -9], [6, -8]]) p.set(x + a, y + b, kind === 'cherry' ? '#fff' : '#fff3c0'); }
  };
  const low = x => 65 + (160 - x) ** 2 * .0023;
  let p = P(176, 112); p.tube([[8, 58, 5.5], [22, 59, 8.5], [40, 62, 16], [60, 66, 26], [84, 69, 33], [110, 70, 34], [132, 72, 28], [146, 74, 20]], N); const skin = (x, y) => N.includes(p.at(x, y)), r = seeded(9);
  for (let i = 0; i < 46; i++) { const x = 20 + r() * 124, y = 42 + r() * 36; if (skin(x, y)) p.set(x, y, r() < .3 ? '#ffe9a8' : '#a9bff0'); }
  p.ell(108, 82, 60, 24, B, (x, y) => skin(x, y) && y > low(x) + 12); for (let k = 1; k < 5; k++) for (let x = 82 + k * 5; x < 156 - k * 5; x++) { const y = low(x) + 12 + k * 5 - Math.abs(x - 122) * .02; if (B.includes(p.at(x, y))) p.set(x, y, k < 4 ? B[1] : B[0]); }
  for (let x = 38; x < 122; x++) { let t = 0; while (t < 112 && !p.at(x, t)) t++; const e = Math.min(1, (x - 36) / 10, (124 - x) / 10), d = (6.5 + Math.sin(x * .6) * 1.8) * e; for (let y = t - 1; y < t + d; y++) p.set(x, y, y < t + 1 ? R.leaf[3] : y > t + d - 2 ? R.leaf[0] : R.leaf[2]); }
  const top = x => { let t = 0; while (!R.leaf.includes(p.at(x, t)) && t < 111) t++; return t + 1; }, spots = [[48, 'cherry'], [69, 'palm'], [90, 'maple'], [110, 'pine']].map(([x, k]) => [x, top(x), k]); spots.forEach(([x, y, k]) => plant(p, x, y, k)); for (const [x, c] of [[57, '#fff'], [79, '#ffd0de'], [100, '#ffd166'], [119, '#fff']]) p.flower(x, top(x) + 1, c, c === '#ffd166' ? '#fff' : '#ffd84f');
  S.whBody = p.spr(86, 104);
  /* 배를 위로 하고 누운 몸. 등의 네 계절 나무가 방석처럼 깔린다. 기준점은 바닥 */
  p = P(176, 104); p.tube([[10, 90, 5], [24, 85, 8], [42, 77, 15], [62, 69, 24], [86, 63, 31], [112, 61, 33], [134, 62, 28], [149, 65, 20]], N); const side = (x, y) => N.includes(p.at(x, y)), up = x => 61 - (160 - x) ** 2 * .0034, q = seeded(5);
  for (let i = 0; i < 40; i++) { const x = 20 + q() * 124, y = 56 + q() * 32; if (side(x, y)) p.set(x, y, q() < .3 ? '#ffe9a8' : '#a9bff0'); }
  p.ell(110, 50, 60, 27, B, (x, y) => side(x, y) && y < up(x)); for (let k = 1; k < 6; k++) for (let x = 78 + k * 5; x < 164 - k * 6; x++) { const y = up(x) - k * 5 + 1; if (B.includes(p.at(x, y))) p.set(x, y, k < 5 ? B[1] : B[2]); }
  for (let x = 38; x < 126; x++) { let t = 103; while (t > 0 && !p.at(x, t)) t--; const e = Math.min(1, (x - 36) / 10, (128 - x) / 10), d = (7 + Math.sin(x * .6) * 1.8) * e; for (let y = t + 1; y > t - d; y--) p.set(x, y, y > t - 1 ? R.leaf[0] : y < t - d + 2 ? R.leaf[3] : R.leaf[1]); }
  for (const [x, w, r, c] of [[46, 10, R.cherry, '#fff'], [70, 11, R.moss, R.leaf[3]], [94, 11, R.maple, '#fff3c0'], [118, 10, R.pine, '#fff']]) { for (const [a, b, s] of [[-w * .55, 1, .62], [w * .6, 1, .58], [0, -1, .8]]) p.ell(x + a, 95 + b, w * s, 4.4 * (s + .3), r); for (const [a, b] of [[-5, -2], [1, -4], [6, -1], [-1, 1]]) p.set(x + a, 94 + b, c).set(x + a + 1, 94 + b, c); }
  S.whDead = p.spr(86, 97);
  S.whFace = moods(k => {
    const p = P(56, 44); p.ell(10, 25, 4.2, 2.2, '#f79a94');
    if (k === 'shut') p.line(11, 14, 16, 18, INK, 2).line(16, 18, 21, 18, INK, 2).line(21, 18, 26, 14, INK, 2); else if (k === 'ouch') p.line(13, 9, 22, 15, INK, 2).line(22, 15, 13, 21, INK, 2); else if (k === 'dizzy') for (let a = 0; a < 13; a += .06) p.set(18 + Math.cos(a) * a * .52, 15 + Math.sin(a) * a * .52, INK);
    else if (k !== 'dead') { p.ell(18, 15, 5.8, 6.6, INK).ell(16, 12, 2.2, 2.2, '#fff').set(20, 18, '#fff').set(21, 18, '#fff'); if (k === 'weak') lidded(p, 18, 15, 5.8, 6.6, i => -.5 - i * .2, N[2], N[0]); if (k === 'angry' || k === 'roar') p.line(9, 5, 25, 11, N[0], 3); }
    if (k === 'dead') p.poly([[18, 27], [32, 27], [49, 22], [48, 29], [38, 35], [27, 35]], '#7c2340'); else if (k === 'roar') p.poly([[20, 29], [34, 25], [48, 22], [48, 28], [38, 35], [28, 36]], '#7c2340').poly([[26, 33], [36, 30], [42, 31], [34, 36]], '#f07a86'); else if (k === 'ouch' || k === 'weak' || k === 'dizzy') p.line(20, 32, 30, 29, N[0], 1.6).line(30, 29, 40, 30, N[0], 1.6).line(40, 30, 48, 27, N[0], 1.6); else p.line(17, 27, 21, 31, N[0], 1.6).line(21, 31, 34, 30, N[0], 1.6).line(34, 30, 48, 25, N[0], 1.6);
    return p.spr(18, 15);
  });
  const fin = (r, br) => { const p = P(60, 50); p.tube(br ? [[50, 9, 8], [38, 17, 8.5], [28, 24, 6.5]] : [[50, 9, 8], [38, 17, 9], [24, 28, 8], [12, 38, 5], [5, 44, 2]], r); if (br) p.cut((x, y) => x + y * .35 < 33 + [0, 3, 1, 4, 2][y % 5]); else for (let i = 0; i < 4; i++) p.line(40 - i * 8, 15 + i * 7, 30 - i * 7, 26 + i * 5, r[0]); return p.spr(50, 9); };
  S.whFin = fin(N, 0); S.whFinB = fin(N, 1); const D = ['#1d2449', '#27305e', '#33447f', '#4a62a6']; S.whFinF = fin(D, 0); S.whFinFB = fin(D, 1);
  const fluke = p => { p.tube([[60, 40, 6], [46, 34, 9], [28, 20, 9.5], [14, 8, 5], [7, 3, 1.6]], N).tube([[60, 40, 6], [46, 46, 9], [30, 58, 9], [17, 69, 4.6], [11, 74, 1.6]], N).tube([[62, 40, 6], [48, 40, 8]], N).line(56, 38, 22, 14, N[0]).line(56, 42, 25, 64, N[0]); [[26, 17, R.cherry[2]], [36, 28, R.aqua[2]], [28, 58, R.maple[2]], [38, 50, '#ffffff'], [17, 9, '#ffffff'], [19, 67, R.cherry[2]]].forEach(([x, y, c]) => p.flower(x, y, c)); return p; };
  S.whTail = fluke(P(68, 80)).spr(62, 40); p = P(68, 80); p.tube([[62, 40, 6], [50, 40, 6.5]], N).ell(47, 40, 2.6, 6, B[1]).ell(47, 40, 1.4, 3.6, B[3]); S.whTailCut = p.spr(62, 40); S.whFluke = fluke;
  p = P(24, 30); p.blit(shard(14, 26), 4, 1).blit(shard(8, 14), 0, 13); S.whHorn = p.spr(12, 28);
  p = P(24, 14); p.poly([[2, 13], [22, 13], [18, 6], [13, 9], [8, 5]], R.crystal[1]); S.whHornB = p.outline('#3d1f70').spr(12, 13);
  S.petal = ['#ffb3cd', '#ff8fb4', '#ffdce8'].map(c => { const q = P(9, 8); q.ell(4.5, 4, 3.4, 2.4, c).set(3, 3, '#fff'); return q.outline().spr(4, 4); });
  S.leafs = [R.maple, R.yellowleaf].map(r => { const q = P(12, 10); q.ell(6, 5, 4.6, 3, r).line(2, 5, 10, 5, r[0]); return q.outline().spr(6, 5); });
})();

S.knife = P(12, 7).poly([[0, 3], [7, 1], [8, 5], [3, 5.4]], '#dfe8f5').line(1, 3, 7, 1.4, '#ffffff').rect(7, 1, 1, 5, R.gold[2]).rect(8, 2, 3, 3, R.bark[1]).outline().spr(9, 3);
/* 잘려서 땅에 떨어진 꼬리. 단면이 오른쪽에 보인다 */
S.tailDrop = (() => {
  const B = R.peach, F = R.frost, o = {}; let p = P(46, 32); p.tube([[37, 21, 8], [26, 22, 6.6], [15, 23, 4.4], [5, 24, 1.8]], B).ell(38, 21, 3.4, 7.4, R.pink[1]).ell(38, 21, 2.2, 5.2, R.pink[2]).ell(38, 21, 1, 2.2, '#fff').line(13, 20, 12, 10, R.leaf[1]).ell(7, 8, 5, 3, R.leaf).ell(18, 7, 5.2, 3, R.leaf).line(4, 8, 11, 9, R.leaf[1]).line(14, 8, 21, 7, R.leaf[1]); o.snail = p.outline().spr(23, 27);
  p = P(46, 34); for (let a = 0; a < 8.4; a += .04) { const r = 11 - a * 1.15; p.ell(15 + Math.cos(a + .6) * r, 15 + Math.sin(a + .6) * r, 2, 2, R.leaf[a > 4 ? 2 : 1]); } p.tube([[22, 23, 2.8], [30, 27, 3.4], [39, 27, 4]], R.moss).ell(40, 27, 2, 4, R.leaf[3]).ell(40, 27, .9, 1.8, '#fff').ell(7, 5, 4.6, 2.8, R.leaf).line(4, 5, 10, 5, R.leaf[1]); o.turtle = p.outline().spr(22, 26);
  p = P(46, 38); S.hgLeaf(p, 19, 18, 1.15); p.line(19, 18, 40, 22, R.maple[0], 3).line(24, 19, 38, 21, R.maple[1]).ell(40, 22.5, 1.8, 2.6, R.maple[3]); o.hedge = p.outline().spr(22, 26);
  p = S.owFan(P(50, 38), 43, 19, 37, 5, -.4, .4); p.ell(43, 19, 2.4, 4.4, R.snow[1]).ell(43, 19, 1.2, 2.2, '#fff'); o.owl = p.outline().spr(24, 27);
  p = P(76, 82); S.whFluke(p); p.tube([[60, 40, 6], [68, 40, 6.5]], R.night).ell(69, 40, 2.8, 6, R.belly[1]).ell(69, 40, 1.5, 3.6, R.belly[3]); o.whale = p.outline().spr(38, 62); return o;
})();

/* ── 무기 ── 갈래(line)마다 모양이 다르다 */
const LINE = {
  base: { r: R.wood, a: R.leather }, iron: { r: R.iron, a: R.leather }, steel: { r: ['#3d4a78', '#6577a8', '#9db0d6', '#e6f0ff'], a: R.red },
  snail: { r: R.pink, a: R.leaf }, turtle: { r: R.melon, a: R.red }, hedge: { r: R.burr, a: R.nut }, ember: { r: R.ember, a: R.iron }, owl: { r: R.frost, a: R.snow }, whale: { r: R.night, a: R.gold },
};
S.weapon = (type, line, pull = 0) => {
  const id = type + line + (pull || ''); if (S.weapon.c[id]) return S.weapon.c[id];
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
    /* pull: 시위를 당긴 정도 */
    const o = Math.ceil(pull * 2.5); p = P(16 + o, 38); for (let t = -1; t <= 1; t += .02) { const x = 3 + o + Math.cos(t * 1.45) * 9, y = 19 + t * 17; p.ell(x, y, 1.9, 1.6, Math.abs(t) < .25 ? a[1] : t < 0 ? r[2] : r[1]); } p.line(4 + o, 2, 4 + o - pull * 2.5, 19, '#e9e4f2').line(4 + o - pull * 2.5, 19, 4 + o, 36, '#e9e4f2');
    if (line === 'snail') p.flower(10 + o, 9, '#fff').flower(10 + o, 29, '#ff8fb4'); if (line === 'turtle') p.ell(6 + o, 3, 2.6, 2, R.leaf).ell(6 + o, 35, 2.6, 2, R.leaf); if (line === 'hedge') [8, 14, 24, 30].forEach(y => p.line(12 + o, y, 15 + o, y, '#fff2c4')); if (line === 'owl') p.ell(7 + o, 4, 3, 2.4, R.snow).ell(7 + o, 34, 3, 2.4, R.snow); if (line === 'ember') p.ell(12 + o, 19, 2.4, 3, R.ember[3]);
    if (line === 'whale') p.flower(9 + o, 8, R.cherry[2]).flower(9 + o, 30, '#fff').set(12 + o, 14, R.aqua[2]).set(12 + o, 24, R.maple[2]); p.outline(); p = p.spr(9 + o, 19);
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
