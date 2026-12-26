"""무기 아홉 갈래 × 세 가지. 나무 w1, 무쇠 w2, 검은쇠 w3, 달팽이 s, 수박 t, 밤 h, 불씨 f, 눈 o, 별 z"""
import sys, os, math, numpy as np
from weap import *
def mats(w):
    m = w.mat
    m('wood', [.27, .150, .070], [.150, .080, .036], .62, kind=7, wear=[.46, .32, .19], wk=.45); m('dark', [.075, .043, .024], [.040, .024, .014], .55, kind=7, wear=[.22, .14, .08], wk=.4); m('leather', [.185, .090, .042], [.095, .045, .022], .52, kind=1, wear=[.46, .30, .17], wk=.5); m('black', [.050, .036, .028], [.028, .020, .016], .55, kind=1, wear=[.20, .14, .09], wk=.45)
    m('brass', [.72, .47, .18], [.50, .30, .10], .32, 1., 2, [.95, .76, .42], .55, .25); m('gold', [.86, .58, .24], [.62, .39, .14], .24, 1., 2, [1., .84, .5], .5, 0.); m('steel', [.52, .52, .53], [.36, .36, .38], .30, 1., 2, [.88, .87, .85], .6, .35); m('iron', [.30, .30, .31], [.17, .17, .18], .46, 1., 2, [.66, .64, .62], .6, .6); m('blue', [.115, .145, .205], [.060, .078, .120], .26, 1., 2, [.50, .58, .70], .5, 0.); m('silver', [.76, .78, .82], [.54, .57, .62], .22, 1., 2, [.96, .97, .99], .5, 0.); m('coal', [.060, .055, .055], [.030, .027, .027], .52, .85, 2, [.26, .24, .23], .5, .25)
    m('red', [.40, .026, .022], [.25, .016, .014], .85); m('linen', [.58, .50, .38], [.44, .36, .26], .9); m('moss', [.105, .165, .040], [.055, .095, .022], .95); m('vine', [.150, .185, .055], [.085, .110, .030], .68, kind=7)
    m('shell', [.82, .50, .42], [.64, .27, .27], .20, 0., 3, [.96, .82, .72], .45); m('petal', [.88, .46, .50], [.74, .26, .33], .24, 0., 3, [1., .84, .84], .4); m('cream', [.84, .74, .62], [.70, .56, .44], .35)
    m('rind', [.24, .37, .085], [.014, .062, .016], .20, 0., 4, [.50, .60, .22], .35, p=0., q=5.2); m('rim', [.66, .70, .42], [.50, .56, .28], .45); m('flesh', [.62, .050, .042], [.48, .028, .030], .30, kind=11, wear=[.9, .3, .25], wk=.2)
    m('nut', [.150, .046, .017], [.060, .017, .008], .15, 0., 5, [.44, .20, .08], .4); m('pale', [.52, .38, .22], [.40, .27, .15], .7); m('ember', [.022, .017, .015], [.010, .008, .008], .80, 0., 9, [.09, .07, .06], .4); m('ice', [.48, .68, .86], [.30, .52, .76], .10, 0., 10, [1., 1., 1.], .5); m('snow', [.86, .88, .91], [.74, .78, .84], .75, 0., 12, [.96, .97, 1.], .3)
    m('star', [.014, .018, .075], [.007, .010, .040], .16, 0., 8, [.10, .16, .45], .4); m('pearl', [.70, .70, .78], [.50, .53, .66], .18, .15, 3, [.95, .95, .98], .5)
def grip(w, p, y0, y1, r, mat, pat=10, p1=.0016, p2=.012, ends='brass'):
    w.lathe(p, (0, 0, 0), y0, y1, [r * .96, r * 1.05, r * 1.08, r * .98, r * .94], mat, pat=pat, p1=p1, p2=p2, rnd=.003)
    if ends: w.ring(p, (0, y0 + .004, 0), r * 1.0, .0042, ends); w.ring(p, (0, y1 - .004, 0), r * .98, .0042, ends)
ROT_X = (0, 0, PI / 2)   # y 축을 x 쪽으로
# ================================================================ 검과 방패
def sword(k):
    w = Weapon(); mats(w); M, D = 'main', 'shield'; gem = None
    if k == 'w1':
        w.blade(M, .098, .66, [.0235, .0220, .0225, .0250, .0230], .0036, 'iron', tip=.84, bev=.55, tp=1.8); grip(w, M, -.075, .078, .0145, 'leather'); w.box(M, (0, .088, 0), (.062, .0085, .0115), 'wood', .006); w.ell(M, (.060, .088, 0), (.012, .0125, .0135), 'brass', sym=1); w.ell(M, (0, -.092, 0), (.021, .018, .019), 'wood'); w.ring(M, (0, -.079, 0), .0155, .004, 'brass'); w.box(M, (0, .104, 0), (.017, .014, .0062), 'iron', .003)
        w.dome(D, (0, 0, 0), .225, .030, .0085, 'wood', planar=1, pat=13, p1=.0024, p2=.052); w.mt[1 + w.mats['wood'], 14] = .105 * S; w.ring(D, (0, 0, .001), .224, .0115, 'iron', rot=(PI / 2, 0, 0), pat=12, p1=.0006, p2=9.); w.ell(D, (0, 0, .034), (.046, .046, .028), 'iron', pat=12, p1=.0006, p2=9.); w.ring(D, (0, 0, .034), .047, .0055, 'brass', rot=(PI / 2, 0, 0))
        for i in range(8): a = i / 8 * 6.283 + .39; w.ell(D, (math.sin(a) * .224, math.cos(a) * .224, .011), (.0075, .0075, .0055), 'brass')
    elif k in ('w2', 'w3'):
        A, B, C = ('steel', 'brass', 'red') if k == 'w2' else ('blue', 'gold', 'black')
        w.blade(M, .100, .76, [.0245, .0235, .0230, .0235, .0225], .0046, A, tip=.88, curve=-.030, bev=.62, full=(.55, .0016), one=1, tp=1.7); grip(w, M, -.095, .080, .0142, C, 10, .0022, .011, B); w.lathe(M, (0, .090, 0), -.0045, .0045, [.040, .047, .040], B, ribs=(8, .055), rnd=.002); w.box(M, (-.001, .106, 0), (.0185, .012, .0068), B, .003); w.ring(M, (0, -.127, 0), .0235, .0058, B, rot=(PI / 2, 0, 0)); w.cone(M, (0, -.098, 0), (0, -.108, 0), .010, .008, B); w.ell(M, (0, -.127, 0), (.0065, .012, .0045), B)
        w.dome(D, (0, 0, 0), .240, .052, .0052, A if k == 'w3' else 'iron', pat=12, p1=.0006, p2=8., trim=.018, tm=B, thk=.0035, pw=2.2); w.ring(D, (0, 0, .020), .172, .0050, C if k == 'w2' else B, rot=(PI / 2, 0, 0), flat=1.); w.dome(D, (0, 0, .040), .082, .030, .0050, A, trim=.010, tm=B, thk=.003, pat=12, p1=.0007, p2=9.); w.ell(D, (0, 0, .073), (.020, .020, .014), B)
        for R_, n in ((.205, 20), (.128, 8)):
            for i in range(n): a = (i + .5) / n * 6.283; z = .052 * (1 - (R_ / .24) ** 2.2); w.ell(D, (math.sin(a) * R_, math.cos(a) * R_, z + .005), (.0085, .0085, .0075), B)
        for i in range(4): a = i * PI / 2; w.bez(D, (math.sin(a) * .075, math.cos(a) * .075, .058), (math.sin(a + .35) * .13, math.cos(a + .35) * .13, .048), (math.sin(a) * .165, math.cos(a) * .165, .026), .0085, .0035, B, flat=.7)
    elif k == 's':
        w.blade(M, .105, .70, [.0220, .0330, .0400, .0360, .0220], .0050, 'petal', tip=.62, bev=.80, tp=1.55, pat=3, p1=.0011, p2=.012, p3=0, trim=.10, tm='cream', thk=.0006); w.bez(M, (0, .085, 0), (.004, .40, 0), (0, .74, 0), .0060, .0018, 'gold', flat=1.15); grip(w, M, -.080, .072, .0142, 'moss', 10, .0020, .014, 'gold')
        w.ell(M, (.034, .092, 0), (.026, .026, .017), 'shell', sym=1, rot=(PI / 2, 0, 0) if 0 else (0, 0, 0)); w.ell(M, (0, .092, 0), (.024, .018, .016), 'gold', k=.006); w.ell(M, (0, -.103, 0), (.023, .023, .021), 'shell', pat=3, p1=.0016, p2=.010, p3=0)
        w.dome(D, (0, 0, 0), .225, .098, .0085, 'shell', pat=14, p1=.0100, p2=.225, p3=1.05, pw=1.9); w.ring(D, (0, 0, .003), .226, .0095, 'gold', rot=(PI / 2, 0, 0)); w.ell(D, (0, 0, .102), (.020, .020, .012), 'gold')
    elif k == 't':
        w.blade(M, .102, .68, [.044, .054, .060, .057, .045], .0082, 'flesh', tip=.70, bev=.75, one=1, tp=2.1, x0=.008); w.bez(M, (-.034, .10, 0), (-.050, .40, 0), (-.036, .72, 0), .0068, .0030, 'rim', flat=1.3); grip(w, M, -.085, .074, .0150, 'vine', 10, .0026, .017, None); w.ring(M, (0, .084, 0), .022, .0080, 'vine', flat=1.3); w.bez(M, (.020, .086, 0), (.055, .080, .004), (.058, .112, .008), .0065, .0030, 'vine', sym=1); w.ell(M, (0, -.105, 0), (.026, .024, .026), 'rind'); w.cone(M, (0, -.128, 0), (.006, -.142, 0), .0050, .0035, 'vine')
        w.dome(D, (0, 0, 0), .230, .150, .0110, 'rind', pw=2.1); w.ring(D, (0, 0, .001), .228, .0125, 'rim', rot=(PI / 2, 0, 0)); w.dome(D, (0, 0, -.004), .222, .010, .004, 'flesh', planar=1); w.ell(D, (0, 0, .150), (.018, .018, .012), 'vine'); w.bez(D, (0, 0, .155), (.004, .012, .185), (.030, .022, .182), .0065, .0035, 'vine')
    elif k == 'h':
        w.blade(M, .100, .70, [.0260, .0290, .0300, .0285, .0220], .0056, 'nut', tip=.80, curve=.055, bev=.60, one=1, tp=1.8, ser=(.0065, .046), trim=.0, tm='brass'); w.bez(M, (-.020, .105, 0), (-.022, .40, 0), (.020, .72, 0), .0046, .0022, 'brass', flat=1.1); grip(w, M, -.080, .072, .0145, 'leather', 10, .0020, .013); w.ell(M, (0, .090, 0), (.040, .0175, .020), 'nut'); w.ell(M, (0, .084, 0), (.030, .013, .0205), 'pale'); w.ell(M, (0, -.100, 0), (.023, .022, .021), 'nut'); w.cone(M, (0, -.118, 0), (0, -.130, 0), .006, .002, 'pale', k=.006)
        w.dome(D, (0, 0, 0), .215, .075, .0090, 'nut', pw=2.0, trim=.014, tm='brass', thk=.003); w.dome(D, (0, 0, .058), .092, .050, .008, 'nut', pw=2.4); w.ring(D, (0, 0, .060), .094, .0065, 'brass', rot=(PI / 2, 0, 0)); w.ell(D, (0, 0, .100), (.030, .030, .012), 'pale')
    elif k == 'f':
        w.blade(M, .100, .72, [.0320, .0290, .0290, .0275, .0230], .0066, 'ember', tip=.80, bev=.62, tp=1.5, ser=(.0032, .070)); grip(w, M, -.080, .072, .0145, 'black', 10, .0020, .013, 'coal'); w.ell(M, (0, .090, 0), (.030, .017, .018), 'coal', k=.004); w.bez(M, (.018, .090, 0), (.075, .080, 0), (.070, .130, 0), .0095, .0030, 'coal', sym=1, k=.004); w.ell(M, (0, .092, .0), (.0115, .0115, .0215), 'ember'); w.ell(M, (0, -.100, 0), (.021, .021, .021), 'coal', pat=12, p1=.0008, p2=8.); w.ell(M, (0, -.100, 0), (.0125, .0125, .0235), 'ember')
        w.dome(D, (0, 0, 0), .225, .062, .0070, 'ember', pw=2.); w.ring(D, (0, 0, .001), .226, .0145, 'coal', rot=(PI / 2, 0, 0), pat=12, p1=.0008, p2=8.); w.dome(D, (0, 0, .052), .064, .028, .006, 'coal', pat=12, p1=.0008, p2=8.); w.ell(D, (0, 0, .082), (.020, .020, .012), 'ember')
        for i in range(8): a = i / 8 * 6.283; w.bez(D, (math.sin(a) * .050, math.cos(a) * .050, .070), (math.sin(a) * .15, math.cos(a) * .15, .070), (math.sin(a) * .222, math.cos(a) * .222, .004), .0100, .0125, 'coal', flat=.65)
    elif k == 'o':
        w.blade(M, .104, .76, [.0230, .0245, .0265, .0255, .0215], .0052, 'ice', tip=.78, bev=.95, tp=1.45); w.blade(M, .100, .50, [.0110, .0095, .0080, .0060, .0040], .0064, 'silver', tip=.85, bev=.8, tp=1.4); grip(w, M, -.080, .074, .0142, 'linen', 10, .0018, .012, 'silver'); w.ell(M, (0, .090, 0), (.026, .016, .015), 'silver'); w.bez(M, (.015, .090, 0), (.060, .084, 0), (.078, .118, 0), .0080, .0025, 'silver', sym=1, k=.003); w.ell(M, (0, -.098, 0), (.019, .020, .019), 'silver'); w.ell(M, (0, .092, 0), (.0095, .0125, .0185), 'ice')
        w.dome(D, (0, 0, 0), .205, .058, .0060, 'silver', pat=9, p1=.0030, p2=.036, p3=.044, trim=.014, tm='silver', thk=.004); w.dome(D, (0, 0, .048), .070, .030, .006, 'ice'); w.ring(D, (0, 0, .050), .072, .0060, 'silver', rot=(PI / 2, 0, 0))
    else:
        w.blade(M, .104, .80, [.0275, .0260, .0270, .0290, .0245], .0062, 'star', tip=.76, bev=.85, tp=1.6, trim=.14, tm='gold', thk=.0010); grip(w, M, -.085, .074, .0142, 'black', 10, .0018, .012, 'gold'); w.ell(M, (0, .092, 0), (.028, .018, .017), 'gold', k=.004); w.bez(M, (.016, .090, 0), (.074, .070, 0), (.092, .125, 0), .0095, .0028, 'pearl', sym=1, k=.004); w.ell(M, (0, .094, 0), (.0125, .0125, .0205), 'star'); w.ring(M, (0, -.112, 0), .0205, .0052, 'gold', rot=(PI / 2, 0, 0)); w.ell(M, (0, -.112, 0), (.013, .013, .010), 'star'); w.cone(M, (0, -.088, 0), (0, -.094, 0), .010, .009, 'gold')
        w.dome(D, (0, 0, 0), .240, .058, .0065, 'star', sc=(.035, 4), trim=.013, tm='gold', thk=.003); w.ring(D, (0, 0, .034), .150, .0048, 'gold', rot=(PI / 2, 0, 0)); w.dome(D, (0, 0, .050), .066, .030, .006, 'pearl', trim=.008, tm='gold', thk=.003)
    return w
def sword_x(k):
    def f(P, w, ME):
        rng = np.random.default_rng(3); x = WX(w, 'main', ME); y = WX(w, 'shield', ME); c0, c1 = [.72, .75, .80], [.95, .96, .97]
        if k == 's':
            for i in range(9): a = i / 9 * 6.283; q, m = x.on((.030 * math.cos(a), .092 + .008 * math.sin(a * 2), .018 * math.sin(a))); flower(x.g, q + m * .02, m, .085 + .04 * rng.random(), [[.90, .50, .55], [.93, .78, .76]][i % 2], [.86, .60, .12], 0, (1, 0, 0, 0), rng, 5, .16, .42, .95, sway=.05); leaf(x.g, q, nrm(m + np.array([0, -.4, 0])), m, .12, .05, [.085, .17, .045], 0, (1, 0, 0, 0), rng, sway=.05)
            x.out(P, 'leaf')
            for i in range(16): a = i / 16 * 6.283 + rng.normal() * .1; q, m = y.on((.215 * math.sin(a), .215 * math.cos(a), .030)); flower(y.g, q + m * .02, nrm(m + np.array([0, 0, .5])), .13 + .06 * rng.random(), [[.90, .50, .55], [.93, .78, .76], [.86, .36, .42]][i % 3], [.86, .60, .12], 0, (1, 0, 0, 0), rng, 5, .16, .42, .95, sway=.05); [leaf(y.g, q, nrm(m * .4 + np.array([math.sin(a + s_), math.cos(a + s_), 0])), m, .17, .07, [.085, .17, .045], 0, (1, 0, 0, 0), rng, sway=.05) for s_ in (.7, -.7)]
            y.out(P, 'leaf')
        elif k == 't':
            from sets import mleaf
            for i in range(3): a = i * 2.1; mleaf(x.g, np.array([.012 * math.cos(a), .086, .016 * math.sin(a)]) * S, nrm(np.array([math.cos(a) * .8, -.55, math.sin(a) * .8])), nrm(np.array([math.cos(a), .8, math.sin(a)])), .20, 0, (1, 0, 0, 0), rng)
            x.out(P, 'leaf')
            for i in range(4): a = i * 1.57 + .4; mleaf(y.g, np.array([0, 0, .158]) * S, nrm(np.array([math.cos(a), math.sin(a), .10])), (0, 0, 1), .30, 0, (1, 0, 0, 0), rng)
            y.out(P, 'leaf')
        elif k == 'h':
            cq = ([.060, .024, .011], [.16, .070, .030], [.40, .235, .115], [.78, .62, .40])
            for i in range(60): a = rng.random() * 6.283; q, m = x.on((.034 * math.cos(a), .085 + rng.normal() * .006, .018 * math.sin(a))); quill(x.g, q, nrm(m + np.array([0, -.5 * rng.random(), 0])), .10 + .06 * rng.random(), .009, cq, 0, (1, 0, 0, 0), rng, .1)
            x.out(P, 'quill')
            for r in range(5):
                for i in range(46): a = i / 46 * 6.283 + r * .07 + rng.normal() * .03; R = .105 + .023 * r; q, m = y.on((R * math.sin(a), R * math.cos(a), .06)); quill(y.g, q, nrm(m * (1. - .12 * r) + np.array([math.sin(a), math.cos(a), 0]) * (.35 + .22 * r) + rng.normal(size=3) * .10), .30 + .12 * rng.random(), .017, cq, 0, (1, 0, 0, 0), rng, .1)
            y.out(P, 'quill')
            for i in range(3): maple(y.g, np.array([.02 * i - .02, -.06, .108]) * S, nrm(np.array([i - 1., -.8, .25])), (0, 0, 1), .30, [.55, .07, .015], [.82, .28, .03], 0, (1, 0, 0, 0), rng, .25, .05)
            y.out(P, 'leaf')
        elif k == 'o':
            for sg in (1, -1):
                for r in range(2):
                    for i in range(7): feather(x.g, np.array([sg * (.018 + .010 * i), .088 + .003 * i, .006 * (1 if r else -1)]) * S, nrm(np.array([sg * (.55 + .16 * i), .9 - .17 * i, 0])), (0, 0, 1 if r else -1), .40 + .03 * i, .085, c0, c1, 0, (1, 0, 0, 0), rng, .15, .03, 3, i % 2)
            x.out(P, 'feath')
            for r, (R, L, n, b) in enumerate(((.196, .36, 34, 2), (.178, .30, 30, 1), (.158, .24, 26, 0))):
                for i in range(n): a = (i + .5 * r) / n * 6.283; q, m = y.on((R * math.sin(a), R * math.cos(a), .03)); feather(y.g, q + m * (.015 + .012 * r), nrm(np.array([math.sin(a), math.cos(a), -.05])), m, L * (.9 + .2 * rng.random()), .17, [.36, .44, .54] if b == 2 else c0, c1, 0, (1, 0, 0, 0), rng, .25, .03, 3, b)
            y.out(P, 'feath')
        elif k == 'z':
            for sg in (1, -1): cluster(x.g, np.array([sg * .024, .088, 0]) * S, nrm(np.array([sg * 1., .9, 0])), .22, 4, 0, (1, 0, 0, 0), rng, .5)
            x.out(P, 'gem', shade_=False); y2 = y
            for i in range(8): a = i / 8 * 6.283; q, m = y.on((.152 * math.sin(a), .152 * math.cos(a), .04)); crystal(y.g, q - m * .02, nrm(m + np.array([math.sin(a), math.cos(a), 0]) * .6), .17 if i % 2 else .24, .026, 0, (1, 0, 0, 0), rng)
            crystal(y.g, np.array([0, 0, .076]) * S, (0, 0, 1), .16, .060, 0, (1, 0, 0, 0), rng); y.out(P, 'gem', shade_=False)
        elif k in ('w2', 'w3'):
            from sets import tuft
            tuft(x.g, np.array([0, -.152, 0]) * S, 70, .02, .075, .62, .022, ([.46, .020, .016], [.34, .014, .012]) if k == 'w2' else ([.70, .44, .12], [.52, .30, .08]), 0, (1, 0, 0, 0), rng); x.out(P, 'leaf')
        elif k == 'w1':
            for i in range(2): feather(x.g, np.array([.004 * i, -.105, .012]) * S, nrm(np.array([.25 - .5 * i, -1, .12])), (0, 0, 1), .30, .07, [.62, .58, .50], [.90, .87, .80], 0, (1, 0, 0, 0), rng, .25, .2, 4, i)
            x.out(P, 'feath')
    return f
# ================================================================ 큰 망치 (머리 가운데 높이 .84)
HY = .84
def haft(w, mat, r=.0175, wrap='leather', cap='brass', y1=.78, pat=0):
    M = 'main'; w.lathe(M, (0, 0, 0), -.44, y1, [r * 1.10, r, r * .98, r, r * 1.05, r * 1.15], mat, rnd=.003, **({} if not pat else dict(pat=pat, p1=.0022, p2=.022)))
    for a, b in ((-.34, -.20), (-.08, .08)): w.lathe(M, (0, 0, 0), a, b, [r * 1.16, r * 1.24, r * 1.16], wrap, pat=10, p1=.0018, p2=.013); w.ring(M, (0, a, 0), r * 1.16, .0045, cap); w.ring(M, (0, b, 0), r * 1.16, .0045, cap)
    w.ell(M, (0, -.450, 0), (r * 1.7, r * 1.4, r * 1.7), cap)
def hammer(k):
    w = Weapon(); mats(w); M = 'main'; X = dict(rot=ROT_X)
    if k == 'w1':
        haft(w, 'wood', cap='iron', y1=.95); w.lathe(M, (0, HY, 0), -.215, .215, [.118, .126, .122, .122, .122, .126, .118], 'wood', rnd=.012, pat=1, p1=.0012, p2=1.2, **X)
        for sx in (.150, -.150): w.lathe(M, (sx, HY, 0), -.026, .026, [.130, .1315, .130], 'iron', rnd=.003, pat=12, p1=.0007, p2=8., **X)
        for sx in (.150, -.150):
            for i in range(8): a = i / 8 * 6.283; w.ell(M, (sx, HY + .131 * math.cos(a), .131 * math.sin(a)), (.0085, .0085, .0085), 'brass')
        w.ell(M, (0, .972, 0), (.024, .012, .024), 'iron')
    elif k in ('w2', 'w3'):
        A, B, C = ('steel', 'brass', 'red') if k == 'w2' else ('blue', 'gold', 'black'); haft(w, 'dark', wrap=C, cap=B, y1=.98)
        w.lathe(M, (0, HY, 0), -.200, .200, [.132, .136, .118, .108, .108, .118, .136, .132], A, rnd=.010, ribs=(8, .11), poly=1, pat=12, p1=.0006, p2=8., **X)
        for sg in (1, -1): w.lathe(M, (sg * .196, HY, 0), -.012, .012, [.108, .112, .108], B, rnd=.003, ribs=(8, .11), poly=1, **X); w.ell(M, (sg * .212, HY, 0), (.020, .062, .062), A); [w.ell(M, (sg * .208, HY + .086 * math.cos(a), .086 * math.sin(a)), (.012, .011, .011), B) for a in np.arange(8) / 8 * 6.283 + .39]
        w.lathe(M, (0, HY, 0), -.036, .036, [.122, .126, .122], B, rnd=.004, ribs=(8, .11), poly=1, **X); w.cone(M, (0, .965, 0), (0, 1.045, 0), .020, .003, A); w.ring(M, (0, .968, 0), .023, .007, B); w.lathe(M, (0, 0, 0), .660, .725, [.024, .030, .034], B)
    elif k == 's':
        haft(w, 'vine', cap='gold', wrap='moss', y1=.74, pat=10); w.r(2, M, 'shell', (.015, HY + .01, 0), pat=14, p1=.0125, p2=.19, p3=1.05, rot=(PI / 2, 0, 0))[5:8] = np.array([.205, .120, .190]) * S
        w.bez(M, (-.10, HY - .10, 0), (-.24, HY - .13, 0), (-.225, HY + .02, 0), .070, .088, 'shell', flat=1.15, pat=3, p1=.0040, p2=.030, p3=0, k=.02); w.ring(M, (-.226, HY + .030, 0), .080, .0115, 'gold', flat=1.); w.ell(M, (-.224, HY + .024, 0), (.076, .020, .082), 'cream'); w.ell(M, (.015, HY + .01, .118), (.024, .024, .012), 'gold', sym=3); w.lathe(M, (0, 0, 0), .600, .680, [.020, .030, .042], 'gold')
    elif k == 't':
        haft(w, 'vine', cap='rim', wrap='linen', y1=.72, pat=10); w.ell(M, (0, HY, 0), (.250, .186, .186), 'rind', rot=(0, 0, 0)); w.rows[-1][20:29] = euler(0, 0, PI / 2).T.ravel(); w.rows[-1][5:8] = np.array([.186, .250, .186]) * S; w.ell(M, (.246, HY, 0), (.010, .024, .024), 'vine'); w.bez(M, (.248, HY, 0), (.285, HY + .005, 0), (.292, HY + .040, .01), .0105, .0060, 'vine'); w.ell(M, (-.247, HY, 0), (.006, .016, .016), 'rim')
        w.bez(M, (0, .62, .020), (.05, .70, .19), (.03, HY + .02, .189), .0095, .0060, 'vine'); w.bez(M, (0, .60, -.020), (-.05, .70, -.19), (-.03, HY + .04, -.187), .0095, .0060, 'vine'); w.lathe(M, (0, 0, 0), .610, .668, [.022, .036, .050], 'vine', pat=10, p1=.003, p2=.02)
    elif k == 'h':
        haft(w, 'dark', cap='brass', y1=.74); w.ell(M, (0, HY, 0), (.150, .150, .150), 'pale'); w.lathe(M, (0, 0, 0), .600, .690, [.022, .034, .060], 'brass', ribs=(6, .06))
        for c, r in (((.112, HY + .045, .050), (.085, .080, .062)), ((.120, HY - .035, -.030), (.080, .085, .066)), ((.100, HY + .050, -.072), (.070, .070, .058))): w.ell(M, c, r, 'nut')
    elif k == 'f':
        haft(w, 'coal', cap='coal', wrap='black', y1=.98); w.lathe(M, (0, HY, 0), -.170, .170, [.106, .118, .120, .120, .120, .118, .106], 'ember', rnd=.010, **X)
        for sg in (1, -1): w.lathe(M, (sg * .190, HY, 0), -.026, .026, [.128, .138, .128], 'coal', rnd=.006, ribs=(6, .11), poly=1, pat=12, p1=.0008, p2=7., **X)
        for i in range(6): a = i / 6 * 6.283; w.cone(M, (-.18, HY + .126 * math.cos(a), .126 * math.sin(a)), (.18, HY + .126 * math.cos(a), .126 * math.sin(a)), .0125, .0125, 'coal', pat=12, p1=.0008, p2=7.)
        w.lathe(M, (0, HY, 0), -.018, .018, [.132, .135, .132], 'coal', rnd=.004, **X); w.lathe(M, (0, 0, 0), .640, .720, [.022, .034, .040], 'coal'); w.cone(M, (0, .97, 0), (0, 1.03, 0), .020, .008, 'coal'); w.ell(M, (0, 1.035, 0), (.017, .022, .017), 'ember')
    elif k == 'o':
        haft(w, 'dark', cap='silver', wrap='linen', y1=.74); w.ell(M, (0, HY, 0), (.185, .172, .175), 'snow', pat=12, p1=.0030, p2=3.); w.ell(M, (0, HY + .225, 0), (.122, .116, .120), 'snow', pat=12, p1=.0024, p2=3.6, k=.03); w.ring(M, (0, HY + .150, 0), .098, .0230, 'red', flat=.95, pat=8, p1=.0024, p2=.012, p3=.010); w.box(M, (.050, HY + .085, .118), (.022, .062, .010), 'red', .008, pat=8, p1=.0022, p2=.012, p3=.010, rot=(-.25, 0, .12))
        w.cone(M, (0, HY + .228, .112), (0, HY + .222, .205), .0165, .0035, 'pale'); [w.ell(M, (sx * .040, HY + .258, .108), (.0125, .0135, .0085), 'coal') for sx in (1, -1)]; [w.ell(M, (.052 * math.sin(a), HY + .222 - .050 * math.cos(a), .108 - .004), (.0068, .0068, .0055), 'coal') for a in (-.9, -.45, 0, .45, .9)]; [w.ell(M, (0, HY + dy, .172), (.0120, .0120, .0075), 'coal') for dy in (.040, -.022)]
        w.mt[1 + w.mats['pale'], :6] = [.80, .28, .030, .66, .20, .02]; [w.cone(M, (sg * .165, HY + .06, .02), (sg * .285, HY + .145, .04), .0085, .0055, 'dark') for sg in (1, -1)]; [w.cone(M, (sg * .240, HY + .113, .03), (sg * .262, HY + .165, .035), .0050, .0030, 'dark') for sg in (1, -1)]; w.lathe(M, (0, 0, 0), .600, .690, [.022, .034, .062], 'silver')
    else:
        haft(w, 'black', cap='gold', wrap='star', y1=.74); w.r(2, M, 'star', (0, HY, 0), rot=ROT_X)[5:8] = np.array([.160, .215, .160]) * S; w.ring(M, (0, HY, 0), .205, .0100, 'gold', rot=(0, 0, .45), flat=2.); w.ring(M, (0, HY, 0), .232, .0065, 'gold', rot=(.5, 0, -.6), flat=2.); [w.lathe(M, (sg * .188, HY, 0), -.012, .012, [.092, .098, .092], 'pearl', rnd=.004, **X) for sg in (1, -1)]; w.lathe(M, (0, 0, 0), .600, .690, [.022, .034, .060], 'gold', ribs=(8, .05))
    return w
def hammer_x(k):
    def f(P, w, ME):
        rng = np.random.default_rng(5); x = WX(w, 'main', ME); O = (1, 0, 0, 0)
        if k == 's':
            for i in range(26): a = rng.random() * 6.283; q, m = x.on((rng.normal() * .07, HY + .19 + rng.normal() * .02, rng.normal() * .06)); flower(x.g, q + m * .02, nrm(m + rng.normal(size=3) * .25), .13 + .08 * rng.random(), [[.90, .50, .55], [.93, .78, .76], [.86, .36, .42]][i % 3], [.86, .60, .12], 0, O, rng, 5, .16, .42, .95, sway=.05); leaf(x.g, q, nrm(m * .4 + rng.normal(size=3)), m, .18, .07, [.085, .17, .045], 0, O, rng, sway=.05)
            for i in range(260): q, m = x.on((rng.normal() * .10, HY + .17, rng.normal() * .07)); blade(x.g, q, nrm(m + rng.normal(size=3) * .5), .10 + .10 * rng.random(), .030, [.10, .19, .035], 0, O, rng, .7)
            for i in range(9): a = i * .9; q, m = x.on((.02 * math.cos(a), .20 + .05 * i, .02 * math.sin(a))); leaf(x.g, q, nrm(m + np.array([0, .8, 0])), m, .20, .08, [.085, .19, .045], 0, O, rng, sway=.05)
            x.out(P, 'leaf')
        elif k == 't':
            from sets import mleaf
            for i in range(9): a = i * 2.4; q, m = x.on((.02 * math.cos(a), .16 + .055 * i, .02 * math.sin(a))); mleaf(x.g, q, nrm(m + np.array([0, .3, 0])), nrm(m * .3 + np.array([0, 1, 0])), .26, 0, O, rng)
            for i in range(5): mleaf(x.g, np.array([.255, HY + .01, 0]) * S, nrm(np.array([.15, math.cos(i * 1.257), math.sin(i * 1.257)])), (1, 0, 0), .40, 0, O, rng)
            q, m = x.on((.03, HY, .19)); flower(x.g, q + m * .05, m, .24, [.90, .68, .05], [.80, .42, .02], 0, O, rng, 5, .12, .6, .62, sway=.05); x.out(P, 'leaf')
        elif k == 'h':
            cq = ([.070, .040, .014], [.20, .13, .040], [.46, .34, .12], [.80, .66, .36]); n = 900
            for i in range(n):
                z = 1 - 2 * (i + .5) / n; a = i * 2.39996; d = np.array([math.sqrt(1 - z * z) * math.cos(a), z, math.sqrt(1 - z * z) * math.sin(a)])
                if d[0] > .56 or (d[1] < -.93): continue
                quill(x.g, (np.array([0, HY, 0]) + d * .148) * S, nrm(d + rng.normal(size=3) * .22), .34 + .16 * rng.random(), .016, cq, 0, O, rng, .12)
            for i in range(44): a = i / 44 * 6.283; d = nrm(np.array([.60, math.cos(a) * .80, math.sin(a) * .80])); quill(x.g, (np.array([0, HY, 0]) + d * .150) * S, nrm(d + np.array([-.1, 0, 0]) + rng.normal(size=3) * .18), .42 + .12 * rng.random(), .017, cq, 0, O, rng, .12)
            x.out(P, 'quill', .3, .6)
            for i in range(4): a = i * 1.7; maple(x.g, np.array([.03 * math.cos(a), .640, .03 * math.sin(a)]) * S, nrm(np.array([math.cos(a), -.35, math.sin(a)])), nrm(np.array([math.cos(a) * .4, 1, math.sin(a) * .4])), .42, [.55, .07, .015], [.82, .28, .03], 0, O, rng, .25, .05)
            x.out(P, 'leaf')
        elif k == 'o':
            for sg in (1, -1):
                for i in range(26): a = rng.random() * 6.283; blade(x.g, np.array([sg * .122, HY + .230, 0]) * S + np.array([0, math.cos(a), math.sin(a)]) * .12 * rng.random(), nrm(np.array([sg, math.cos(a) * .9, math.sin(a) * .9])), .16, .05, [.93, .94, .96], 0, O, rng, .4)
            for i in range(20): a = i / 20 * 6.283; feather(x.g, np.array([.060 * math.cos(a), .690, .060 * math.sin(a)]) * S, nrm(np.array([math.cos(a) * .5, -1, math.sin(a) * .5])), nrm(np.array([math.cos(a), .4, math.sin(a)])), .42, .13, [.72, .75, .80] if i % 2 else [.36, .44, .54], [.95, .96, .97], 0, O, rng, -.3, .05, 4, 2 if i % 2 == 0 else 0)
            x.out(P, 'feath')
        elif k == 'z':
            for sg in (1, -1): cluster(x.g, np.array([sg * .170, HY, 0]) * S, (sg, 0, 0), .52, 9, 0, O, rng, .55)
            for i in range(8): a = i / 8 * 6.283; crystal(x.g, np.array([.045 * math.cos(a), .690, .045 * math.sin(a)]) * S, nrm(np.array([math.cos(a), -.5, math.sin(a)])), .22, .030, 0, O, rng)
            x.out(P, 'gem', shade_=False)
        elif k in ('w2', 'w3'):
            from sets import tuft
            tuft(x.g, np.array([0, .705, 0]) * S, 120, .02, .26, .80, .030, ([.46, .020, .016], [.34, .014, .012]) if k == 'w2' else ([.70, .44, .12], [.52, .30, .08]), 0, O, rng); x.out(P, 'leaf')
    return f
# ================================================================ 활 (배 쪽 = -X, 시위는 게임에서 그린다)
def bow(k):
    w = Weapon(); mats(w); M = 'main'; A, B, G = dict(w1=('wood', 'brass', 'leather'), w2=('dark', 'brass', 'red'), w3=('blue', 'gold', 'black'), s=('vine', 'gold', 'moss'), t=('rind', 'rim', 'vine'), h=('nut', 'brass', 'leather'), f=('ember', 'coal', 'black'), o=('snow', 'silver', 'linen'), z=('star', 'gold', 'black'))[k]
    fat = 1.35 if k in ('t', 'f') else 1.; P1, P2 = {}, {}
    if k == 's': P1 = dict(pat=10, p1=.0030, p2=.050)
    if k == 'w2': P1 = dict(pat=12, p1=.0005, p2=6.)
    w.bez(M, (.004, .060, 0), (.085, .340, 0), (-.110, .560, 0), .0100 * fat, .0070 * fat, A, flat=2.05 if k != 's' else 1.4, belly=.12, sym=2, **P1); w.bez(M, (-.110, .560, 0), (-.172, .632, 0), (-.140, .735, 0), .0070 * fat, .0058 * fat, A, flat=1.8 if k != 's' else 1.3, sym=2, **P1); w.ell(M, (-.139, .742, 0), (.0115 * fat, .016, .0135), B, sym=2)
    for y, x_ in ((.075, .0105), (.560, -.110)): w.ring(M, (x_, y, 0), .0135 * fat + .004, .0052, B, flat=1.8, sym=2, rot=(0, 0, .30 if y < .1 else -.62))
    w.lathe(M, (0, 0, 0), -.070, .070, [.0165, .0185, .0165, .0185, .0165], G, pat=10, p1=.0018, p2=.013, rnd=.004); w.box(M, (.004, .078, .006), (.0125, .013, .0165), B, .006)
    if k in ('w2', 'w3', 'w1'): [w.bez(M, (*a, 0), (*c, 0), (*b, 0), .0100, .0092, G if k != 'w1' else 'linen', flat=2.1, sym=2, pat=10, p1=.0018, p2=.010) for a, c, b in (((.028, .165), (.033, .19), (.034, .215)), ((-.012, .420), (-.024, .445), (-.040, .468)))]
    if k == 's': w.bez(M, (.012, .060, .010), (.115, .330, .050), (-.105, .560, .004), .0062, .0040, 'vine', sym=2, pat=10, p1=.002, p2=.03); w.ell(M, (.012, 0, .020), (.018, .022, .010), 'shell', pat=3, p1=.0014, p2=.009, p3=0)
    if k == 't': [w.ell(M, (-.118, sy * .548, .0), (.030, .036, .030), 'rind') for sy in (1, -1)]; w.bez(M, (.012, .060, .016), (.120, .330, .050), (-.105, .540, .010), .0055, .0035, 'vine', sym=2)
    if k == 'h': [w.ell(M, (.030, sy * .100, 0), (.026, .030, .024), 'nut') for sy in (1, -1)]
    if k == 'f': [w.bez(M, (x0, y0, 0), (x0 + .01, y0 + .02, 0), (x1, y0 + .045, 0), .0150, .0140, 'coal', flat=1.9, sym=2, pat=12, p1=.0008, p2=7.) for x0, y0, x1 in ((.026, .130, .033), (.030, .300, .018), (-.035, .455, -.060))]
    if k == 'o': [w.bez(M, (x0, y0, 0), (x0 + .004, y0 + .014, 0), (x1, y0 + .028, 0), .0120, .0115, 'silver', flat=2., sym=2) for x0, y0, x1 in ((.026, .135, .031), (-.010, .415, -.024))]
    if k == 'z': w.ring(M, (.010, 0, 0), .060, .0052, 'gold', rot=(PI / 2, 0, 0), flat=1.); [w.bez(M, (x0, y0, 0), (x0 + .004, y0 + .010, 0), (x1, y0 + .020, 0), .0118, .0114, 'gold', flat=2., sym=2) for x0, y0, x1 in ((.026, .135, .029), (.033, .270, .029), (-.010, .415, -.020))]
    # 화살: 시위 쪽 끝이 원점, +X 로 날아간다
    AR = 'arrow'; tipm = {'w1': 'iron', 'w2': 'steel', 'w3': 'blue', 's': 'petal', 't': 'rim', 'h': 'nut', 'f': 'ember', 'o': 'ice', 'z': 'star'}[k]; w.cone(AR, (.012, 0, 0), (.74, 0, 0), .0044, .0040, 'pale' if k not in ('f', 'z') else 'dark'); w.r(4, AR, tipm, (.735, 0, 0), rot=(0, 0, -PI / 2)); r = w.rows[-1]; r[29] = .075 * S; r[30:35] = np.array([.0050, .0165, .0150, .0110, .0070]) * S; r[35:45] = [.72, .0048 * S, 0, 0, 0, .8, 0, 1, 1.3, 0]; w.lathe(AR, (.73, 0, 0), -.018, .012, [.0052, .0062, .0052], B, rot=ROT_X); w.cone(AR, (.004, 0, 0), (.020, 0, 0), .0058, .0050, B)
    w.X = dict(tip=[-.150, .722], brace=-.165); return w
def bow_x(k):
    def f(P, w, ME):
        rng = np.random.default_rng(7); x = WX(w, 'main', ME); O = (1, 0, 0, 0); y = WX(w, 'arrow', ME); c0, c1 = dict(w1=([.62, .58, .50], [.90, .87, .80]), w2=([.36, .03, .025], [.52, .05, .04]), w3=([.08, .10, .15], [.70, .46, .16]), s=([.80, .36, .42], [.95, .78, .76]), t=([.05, .14, .03], [.42, .52, .16]), h=([.42, .06, .015], [.80, .30, .04]), f=([.05, .03, .03], [.80, .20, .02]), o=([.70, .74, .80], [.95, .96, .98]), z=([.05, .07, .25], [.60, .72, .98]))[k]
        for i in range(3):
            a = i * 2.094 + .5; u = np.array([0, math.cos(a), math.sin(a)]); s = np.cross(u, [1, 0, 0]); Pp = [np.array([.030 + .115 * t, 0, 0]) * S + u * (.004 * S + h * S) for t, h in ((0, 0), (1, 0), (.86, .012), (.20, .020), (-.05, .016))]; y.g.add(Pp, [s] * 5, [0, 1, 2, 0, 2, 3, 0, 3, 4], [[*c0, 0], [*c0, 0], [*c1, 0], [*c1, 0], [*c1, 0]], 0, O)
        y.out(P, 'leaf', shade_=False)
        Bz = lambda A, C, B, t: np.array(A) * (1 - t) ** 2 + np.array(C) * 2 * t * (1 - t) + np.array(B) * t * t
        def on(t, sg, side=1.):  # 활채 위 자리(등 쪽 +)
            q = Bz((.004, .060, 0), (.085, .340, 0), (-.110, .560, 0), t); d = nrm(np.array([2 * (1 - t) * .081 + 2 * t * -.195, 2 * (1 - t) * .28 + 2 * t * .22, 0])); n = np.array([d[1], -d[0], 0]) * side; M_ = np.array([1, sg, 1]); return (q + n * .010) * M_ * S, n * M_, d * M_
        if k == 's':
            for sg in (1, -1):
                for i in range(15): t = .04 + .94 * i / 15; q, n, d = on(t, sg); a = rng.normal() * .9; m = nrm(n * math.cos(a) + np.array([0, 0, 1]) * math.sin(a)); (flower(x.g, q + m * .02, m, .10 + .07 * rng.random(), [[.90, .50, .55], [.93, .78, .76], [.86, .36, .42]][i % 3], [.86, .60, .12], 0, O, rng, 5, .16, .42, .95, sway=.05) if i % 2 == 0 else None); [leaf(x.g, q, nrm(d * (.8 if j else -.4) + m * .8 + rng.normal(size=3) * .4), m, .20, .08, [.085, .18, .045], 0, O, rng, sway=.05) for j in range(2)]
            x.out(P, 'leaf')
        elif k == 't':
            from sets import mleaf
            for sg in (1, -1):
                for i in range(6): q, n, d = on(.10 + .15 * i, sg); mleaf(x.g, q, nrm(n + d * .6 + np.array([0, 0, (-1) ** i * .8])), nrm(n * .3 + np.array([0, 0, 1])), .28, 0, O, rng)
            x.out(P, 'leaf')
        elif k == 'h':
            cq = ([.060, .024, .011], [.16, .070, .030], [.40, .235, .115], [.78, .62, .40])
            for sg in (1, -1):
                for i in range(120): t = .10 + .86 * rng.random(); q, n, d = on(t, sg); quill(x.g, q - n * .02, nrm(n + d * .75 + np.array([0, 0, rng.normal() * .35])), .26 + .14 * rng.random(), .013, cq, 0, O, rng, .1)
            x.out(P, 'quill')
            for sg in (1, -1): [maple(x.g, np.array([.02, sg * .070, .012 * j]) * S, nrm(np.array([.7, sg * (.3 + .5 * i), j * .5])), (0, 0, j), .30, [.55, .07, .015], [.82, .28, .03], 0, O, rng, .25, .05) for i, j in ((0, 1), (1, -1), (2, 1))]
            x.out(P, 'leaf')
        elif k == 'o':
            for sg in (1, -1):
                for r in range(2):
                    for i in range(17): t = .06 + .90 * i / 17; q, n, d = on(t, sg); feather(x.g, q - n * .02 + np.array([0, 0, .03 * (1 if r else -1)]), nrm(n * (.85 - .5 * t) + d * (.6 + .5 * t)), (0, 0, 1 if r else -1), .60 - .22 * t, .15, [.36, .44, .54] if (i + r) % 3 == 0 else c0, c1, 0, O, rng, .15, .05, 4, 2 if (i + r) % 3 == 0 else 0)
            x.out(P, 'feath')
        elif k == 'z':
            for sg in (1, -1): cluster(x.g, np.array([-.128, sg * .575, 0]) * S, nrm(np.array([.8, sg * .8, 0])), .34, 5, 0, O, rng, .5); q, n, d = on(.12, sg); cluster(x.g, q - n * .03, nrm(n + d * .5), .22, 4, 0, O, rng, .5)
            x.out(P, 'gem', shade_=False)
        elif k in ('w2', 'w3'):
            from sets import tuft
            for sg in (1,): tuft(x.g, np.array([-.112, .545, 0]) * S, 50, .015, .05, .42, .018, ([.46, .020, .016], [.34, .014, .012]) if k == 'w2' else ([.70, .44, .12], [.52, .30, .08]), 0, O, rng)
            x.out(P, 'leaf')
        elif k == 'w1':
            for i in range(2): feather(x.g, np.array([-.105, .550, .010]) * S, nrm(np.array([-.25 + .3 * i, -1, .15])), (0, 0, 1), .32, .07, c0, c1, 0, O, rng, .2, .2, 4, i)
            x.out(P, 'feath')
    return f
KS = ('w1', 'w2', 'w3', 's', 't', 'h', 'f', 'o', 'z')
def make(t, k, res=1024, q=1.):
    if t == 'sword': build(f'sword_{k}', sword(k), dict(main=((-.115, -.17, -.032), (.115, .93, .032)), shield=((-.27, -.27, -.03), (.27, .27, .20))), dict(main=.0105 / q, shield=.021 / q), dict(main=4200, shield=4600), sword_x(k), res)
    elif t == 'hammer': build(f'hammer_{k}', hammer(k), dict(main=((-.34, -.50, -.25), (.34, 1.21, .26))), .021 / q, dict(main=6500), hammer_x(k), res)
    else: build(f'bow_{k}', bow(k), dict(main=((-.20, -.78, -.075), (.12, .78, .075)), arrow=((-.01, -.03, -.03), (.83, .03, .03))), dict(main=.013 / q, arrow=.0085 / q), dict(main=4200, arrow=420), bow_x(k), res)
if __name__ == '__main__':
    for a in sys.argv[1:]: t, k = a.split(':'); make(t, k, int(os.environ.get('RES', 1024)), float(os.environ.get('Q', 1)))
