/* 사냥터마다 다른 모습 */
export const LOOK = {
  spring: {
    sky: { sun: 5.6, sunTint: [1, .93, .82], gain: 1.0, fog: [.66, .74, .86], fogSun: [1.25, 1.02, .82], fogP: [.0021, .045, 0, 18], cloud: .22, env: .72, gnd: [.16, .17, .10] },
    land: { tex: ['grassy', 'soil', 'rock', 'mossy'], petal: [1, 1, 1, .9], tint: [[1, 1, 1], [1, 1, 1], [1, 1, 1], [1, 1, 1]], grass: { h: .36, a: [.022, .048, .010], b: [.115, .185, .036], c: [.19, .20, .055] } },
    trees: { cherry: { lt: 'cherry', leaf: { tint: [1.22, 1.12, 1.15], inner: [.92, .66, .74], trans: [1.15, .86, .92, 3] }, avg: [.90, .74, .79] }, cherry2: { lt: 'cherry', leaf: { tint: [1.26, .98, 1.05], inner: [.92, .56, .66], trans: [1.2, .74, .84, 3] }, avg: [.90, .68, .74] }, elder: { lt: 'cherry', near: 2.6, leaf: { tint: [1.22, 1.14, 1.17], inner: [.92, .68, .75], trans: [1.15, .88, .94, 3] }, avg: [.92, .77, .82] } },
    rocks: { tex: ['rock', 'mossy'], top: [.30, 1, 1, 1] },
    flowers: [{ petals: 5, a: [.75, .72, .80], b: [.86, .84, .92], h: .30, r: .032, n: 620 }, { petals: 6, a: [.30, .18, .62], b: [.42, .30, .80], h: .24, r: .026, n: 520 }, { petals: 10, a: [.85, .50, .02], b: [.95, .72, .04], h: .33, r: .030, n: 420 }],
    drift: { n: 900, a: [.92, .62, .70], b: [1, .86, .90] }, water: { abs: [.62, .30, .36], sca: [.010, .026, .018], wave: .10, scale: .16, speed: .018 },
    grade: { exp: 1.7, sat: 1.10, con: 1.26, bloom: .05, rays: .55, key: .2, adapt: .5, adMax: 1.7, tint: [1.03, 1, .97], shadow: [.0004, .0005, .0014] },
  },
};
