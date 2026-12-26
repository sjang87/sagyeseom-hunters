/* 사냥터마다 다른 모습 */
const GREEN = { lt: 'cherryleaf', leaf: { tint: [1.05, 1.08, .92], inner: [.62, .70, .42], trans: [.75, 1.05, .30, 3] }, avg: [.30, .42, .17] };
const BUSH = { bush: { ...GREEN, near: .8, cap: 150 }, fern: { lt: 'palm', near: .8, cap: 130, leaf: { tint: [.92, 1.02, .80], inner: [.45, .55, .30], trans: [.8, 1.1, .3, 3] }, avg: [.28, .40, .15] }, azalea: { geo: 'bush2', lt: 'cherry', near: .8, cap: 130, leaf: { tint: [1.18, .50, .82], inner: [.70, .34, .52], trans: [1.2, .45, .75, 3] }, avg: [.86, .42, .62] } };
const MAPLE = (t, i, a, g) => ({ geo: g, lt: 'maple', leaf: { tint: t, inner: i, trans: [1.25, .62, .22, 3] }, avg: a, moss: [.10, .085, .030], mossK: .5 });
const SNOWB = { moss: [.80, .85, .92], mossK: 1.25, bark: [.42, .39, .38] };
export const LOOK = {
  spring: {
    sky: { sun: 5.6, sunTint: [1, .93, .82], gain: 1.0, fog: [.66, .74, .86], fogSun: [1.25, 1.02, .82], fogP: [.0021, .045, 0, 18], cloud: .22, env: .72, gnd: [.16, .17, .10] },
    land: { tex: ['grassy', 'soil', 'rock', 'mossy'], petal: [1, 1, 1, .9], tint: [[1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1]], grass: { h: .36, a: [.022, .048, .010], b: [.115, .185, .036], c: [.19, .20, .055] } },
    trees: { ...BUSH, cherry: { lt: 'cherry', leaf: { tint: [1.22, 1.12, 1.15], inner: [.92, .66, .74], trans: [1.15, .86, .92, 3] }, avg: [.90, .74, .79] }, cherry2: { lt: 'cherry', leaf: { tint: [1.26, .98, 1.05], inner: [.92, .56, .66], trans: [1.2, .74, .84, 3] }, avg: [.90, .68, .74] }, elder: { lt: 'cherry', near: 2.6, leaf: { tint: [1.22, 1.14, 1.17], inner: [.92, .68, .75], trans: [1.15, .88, .94, 3] }, avg: [.92, .77, .82] } },
    rocks: { tex: ['rock', 'mossy'], top: [.30, 1, 1, 1] },
    flowers: [{ petals: 5, a: [.75, .72, .80], b: [.86, .84, .92], h: .30, r: .032, n: 620 }, { petals: 6, a: [.30, .18, .62], b: [.42, .30, .80], h: .24, r: .026, n: 520 }, { petals: 10, a: [.85, .50, .02], b: [.95, .72, .04], h: .33, r: .030, n: 420 }],
    drift: { n: 900, a: [.92, .62, .70], b: [1, .86, .90] }, water: { abs: [.62, .30, .36], sca: [.010, .026, .018], wave: .10, scale: .16, speed: .018 },
    grade: { exp: 1.7, sat: 1.10, con: 1.26, bloom: .05, rays: .55, key: .2, adapt: .5, adMax: 1.7, tint: [1.03, 1, .97], shadow: [.0004, .0005, .0014] },
  },
  summer: {
    sky: { sun: 6.8, sunTint: [1, .95, .84], gain: 1.0, fog: [.50, .72, .92], fogSun: [1.05, 1.02, .95], fogP: [.0010, .050, 0, 34], cloud: .16, env: .74, gnd: [.36, .31, .22] },
    land: { tex: ['sand', 'sand', 'sandst', 'grassy'], petal: [1, .92, .85, 0], tint: [[1.42, 1.38, 1.30], [1.20, 1.15, 1.06], [1.10, 1.02, .92], [1, 1.04, .82]], scale: [.30, .52, .15, .3], rough: [.94, .92, .85, .95], deep: [.46, .66, .64], grass: { h: .46, hv: .7, w: .0062, clump: 1, a: [.075, .085, .030], b: [.21, .265, .070], c: [.42, .38, .16] } },
    trees: { ...BUSH, palm: { lt: 'palm', near: 1.5, leaf: { tint: [1.06, 1.10, .86], inner: [.50, .56, .32], trans: [.85, 1.15, .32, 3] }, avg: [.33, .43, .17], bark: [1.7, 1.45, 1.18], mossK: 0 }, palm2: { lt: 'palm', near: 1.5, leaf: { tint: [1.12, 1.10, .80], inner: [.50, .54, .30], trans: [.85, 1.15, .32, 3] }, avg: [.35, .43, .17], bark: [1.7, 1.45, 1.18], mossK: 0 } },
    rocks: { tex: ['rock', 'sand'], top: [.62, 1, 1, 1] },
    flowers: [{ petals: 5, a: [.90, .20, .22], b: [.98, .42, .30], h: .34, r: .045, n: 300, c: [.95, .70, .10] }, { petals: 8, a: [.92, .90, .86], b: [1, .98, .94], h: .28, r: .034, n: 380 }],
    water: { abs: [.36, .072, .050], sca: [.006, .070, .085], wave: .16, scale: .13, speed: .030, swell: .05, foam: 1, size: 3200 },
    grade: { exp: 1.85, sat: 1.20, con: 1.38, bloom: .05, rays: .22, key: .2, adapt: .4, adMax: 1.5, tint: [1.02, 1, .98], shadow: [.0002, .0005, .0010] },
  },
  autumn: {
    sky: { el: 25, sun: 5.4, sunTint: [1, .84, .64], gain: 1.12, fog: [.72, .66, .62], fogSun: [1.25, .84, .52], fogP: [.0024, .045, 0, 16], cloud: .20, env: .82, gnd: [.24, .15, .07] },
    land: { tex: ['grassy', 'soil', 'rock', 'mossy'], litter: 'maple', petal: [1.05, 1, .95, 1.5], litterSize: .8, tint: [[1.18, 1, .72], [1, .95, .90], [1.04, .98, .92], [1.05, 1, .80]], grass: { h: .40, a: [.048, .042, .012], b: [.26, .195, .048], c: [.40, .235, .070] } },
    trees: { maple: MAPLE([1.04, .72, .68], [.62, .32, .28], [.80, .26, .08]), mapley: MAPLE([1.22, 2.45, 1.25], [.82, .84, .40], [.94, .66, .17], 'maple'), maple2: MAPLE([.98, .36, .44], [.56, .18, .18], [.68, .14, .07]), maple2y: MAPLE([1.20, 1.62, .80], [.78, .66, .32], [.94, .52, .12], 'maple2'), bushy: { ...GREEN, geo: 'bush', near: .8, cap: 140, leaf: { tint: [1.9, 1.35, .70], inner: [.80, .62, .30], trans: [1.2, .9, .25, 3] }, avg: [.52, .44, .13] }, bushr: { ...MAPLE([1.02, .62, .55], [.62, .28, .22], [.76, .22, .07], 'bush2'), near: .8, cap: 130 }, ferny: { ...BUSH.fern, geo: 'fern', leaf: { tint: [1.85, 1.10, .55], inner: [.72, .46, .22], trans: [1.2, .8, .3, 3] }, avg: [.50, .36, .13] } },
    rocks: { tex: ['rock', 'mossy'], top: [.42, 1, 1, 1] },
    flowers: [{ petals: 12, a: [.62, .46, .80], b: [.80, .68, .92], h: .34, r: .032, n: 420, c: [.92, .66, .08] }, { petals: 8, a: [.92, .60, .10], b: [.98, .78, .20], h: .28, r: .028, n: 360 }],
    drift: { n: 620, a: [.86, .24, .04], b: [.96, .58, .10], size: .036, fall: .7 }, water: { abs: [.70, .42, .56], sca: [.018, .024, .012], wave: .09, scale: .16, speed: .014 },
    grade: { exp: 1.62, sat: 1.10, con: 1.24, bloom: .06, rays: .75, key: .2, adapt: .5, adMax: 1.7, tint: [1.04, 1, .95], shadow: [.0010, .0005, .0008] },
  },
  winter: {
    lake: 2,
    sky: { el: 24, sun: 5.6, sunTint: [1, 1.18, 1.55], gain: 1.05, fog: [.66, .78, .94], fogSun: [1.15, 1.0, .88], fogP: [.0030, .040, 0, 16], cloud: .22, env: .86, gnd: [.56, .62, .74] },
    land: { tex: ['snow', 'snow', 'rock', 'snow'], petal: [1, 1, 1, 0], ice: 1, spark: 1, tint: [[.93, .96, 1], [.78, .82, .90], [.80, .84, .92], [.95, .97, 1]], scale: [.22, .62, .15, .11], rough: [.62, .68, .86, .60], under: 1, grass: { h: .30, hv: .7, n: 3600, clump: 1, a: [.10, .09, .06], b: [.40, .34, .22], c: [.52, .46, .34], snow: 1 } },
    trees: { pine: { lt: 'pinesnow', near: 1.1, leaf: { tint: [1.45, 1.45, 1.48], inner: [.50, .56, .62], trans: [.55, .70, .80, 3] }, avg: [.52, .60, .62], ...SNOWB }, pine2: { lt: 'pinesnow', near: 1.1, leaf: { tint: [1.5, 1.5, 1.54], inner: [.50, .56, .62], trans: [.55, .70, .80, 3] }, avg: [.55, .63, .65], ...SNOWB }, frost: { geo: 'cherry', lt: 'cherry', leaf: { tint: [1.08, 1.34, 1.46], inner: [.60, .74, .88], trans: [.80, .92, 1.1, 3] }, avg: [.82, .88, .94], ...SNOWB }, bushw: { geo: 'bush', lt: 'cherry', near: .8, cap: 130, leaf: { tint: [1.08, 1.32, 1.42], inner: [.58, .72, .86], trans: [.80, .92, 1.1, 3] }, avg: [.80, .87, .94], ...SNOWB } },
    rocks: { tex: ['rock', 'snow'], top: [.22, 1, 1, 1] },
    drift: { snow: 1, n: 1700, a: [.90, .94, 1], b: [1, 1, 1], box: 30, top: 15, size: .013, fall: .85, env: [.62, .70, .82] },
    grade: { exp: 2.0, sat: 1.06, con: 1.24, bloom: .05, rays: .40, key: .2, adapt: .25, adMax: 1.35, tint: [1.0, 1, 1.01], shadow: [.0002, .0006, .0020] },
  },
  sky: {
    fogY: -6, clouds: { y0: -18, y1: -3.5 },
    sky: { el: 32, sun: 5.6, sunTint: [1, .92, .82], gain: 1.0, fog: [.74, .80, .92], fogSun: [1.3, 1.08, .90], fogP: [.0016, .040, 0, 30], cloud: .12, env: .82, gnd: [.62, .64, .72], max: 8192 },
    land: { season: 1, tex: ['grassy', 'soil', 'rock', 'mossy'], petal: [1, .97, .97, 1.2], tint: [[1, 1, 1], [1.05, 1, .95], [1.10, 1.05, 1.02], [1, 1, 1]], grass: { h: .32, a: [.030, .070, .016], b: [.165, .275, .062], c: [.30, .31, .10] } },
    trees: { ...BUSH, cherry: { lt: 'cherry', leaf: { tint: [1.22, 1.06, 1.12], inner: [.92, .62, .72], trans: [1.15, .82, .90, 3] }, avg: [.90, .72, .78] }, oak: GREEN, maple: MAPLE([1.08, .78, .66], [.62, .34, .28], [.80, .28, .08]), frost: { geo: 'cherry', lt: 'cherry', leaf: { tint: [1.10, 1.30, 1.36], inner: [.62, .74, .86], trans: [.80, .92, 1.1, 3] }, avg: [.82, .88, .94], ...SNOWB, mossK: .7 }, bushr: { ...MAPLE([1.02, .62, .55], [.62, .28, .22], [.76, .22, .07], 'bush2'), near: .8, cap: 130 } },
    rocks: { tex: ['rock', 'mossy'], top: [.34, 1, 1, 1] },
    flowers: [{ petals: 5, a: [.75, .72, .80], b: [.86, .84, .92], h: .28, r: .036, n: 1100, th: .42 }, { petals: 8, a: [.92, .52, .10], b: [.98, .74, .20], h: .30, r: .034, n: 900, th: .46 }, { petals: 6, a: [.28, .36, .86], b: [.46, .56, .95], h: .24, r: .032, n: 900, th: .46 }],
    drift: { n: 760, a: [.92, .60, .68], b: [1, .88, .92] },
    grade: { exp: 1.55, sat: 1.10, con: 1.22, bloom: .06, rays: .6, key: .2, adapt: .5, adMax: 1.5, tint: [1.02, 1, .99], shadow: [.0004, .0005, .0016] },
  },
  village: {
    sky: { el: 35, az: 128, lift: .85, sun: 5.6, sunTint: [1, .90, .76], gain: 1.0, fog: [.70, .74, .82], fogSun: [1.35, 1.02, .74], fogP: [.0024, .045, 0, 20], cloud: .18, env: .76, gnd: [.18, .17, .11] },
    land: { tex: ['grassy', 'cobble', 'rock', 'mossy'], petal: [1, 1, 1, .45], tint: [[1, 1, 1], [1.06, 1, .92], [1, 1, 1], [1, 1, 1]], scale: [.32, .30, .16, .3], rough: [.95, .82, .82, .95], grass: { h: .17, a: [.030, .062, .012], b: [.150, .235, .046], c: [.25, .25, .070] } },
    trees: { ...BUSH, elder: { lt: 'cherry', near: 2.6, leaf: { tint: [1.22, 1.14, 1.17], inner: [.92, .68, .75], trans: [1.15, .88, .94, 3] }, avg: [.92, .77, .82] }, oak: GREEN, cherry: { lt: 'cherry', leaf: { tint: [1.22, 1.10, 1.14], inner: [.92, .66, .74], trans: [1.15, .86, .92, 3] }, avg: [.90, .74, .79] }, cherry2: { lt: 'cherry', leaf: { tint: [1.26, .98, 1.05], inner: [.92, .56, .66], trans: [1.2, .74, .84, 3] }, avg: [.90, .68, .74] }, maple: MAPLE([1.10, .90, .72], [.62, .38, .28], [.82, .34, .09]) },
    rocks: { tex: ['rock', 'mossy'], top: [.30, 1, 1, 1] },
    flowers: [{ petals: 5, a: [.75, .72, .80], b: [.86, .84, .92], h: .26, r: .032, n: 520 }, { petals: 10, a: [.85, .50, .02], b: [.95, .72, .04], h: .28, r: .030, n: 420 }, { petals: 6, a: [.80, .20, .34], b: [.92, .42, .50], h: .28, r: .032, n: 420 }],
    drift: { n: 420, a: [.92, .62, .70], b: [1, .86, .90] },
    grade: { exp: 1.6, sat: 1.08, con: 1.22, bloom: .055, rays: .6, key: .2, adapt: .5, adMax: 1.6, tint: [1.03, 1, .96], shadow: [.0006, .0005, .0011] },
  },
};
