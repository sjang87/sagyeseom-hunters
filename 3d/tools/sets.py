"""옷 일곱 벌과 마을 사람 옷. 길이는 미터, 부위 0 모자 1 옷 2 장갑 3 신발"""
import sys, os, math, numpy as np
from arm import *
PI = math.pi
def basics(s):
    m = s.mat
    m('linen', [.60, .53, .41], [.47, .40, .29], .88); m('leather', [.185, .090, .042], [.095, .045, .022], .52, kind=1, wear=[.46, .30, .17], wk=.5); m('dark', [.060, .040, .029], [.034, .023, .018], .58, kind=1, wear=[.24, .165, .10], wk=.45); m('brass', [.72, .47, .18], [.52, .31, .10], .33, 1., 2, [.95, .76, .42], .55, .25); m('steel', [.40, .40, .41], [.25, .25, .27], .38, 1., 2, [.80, .79, .77], .6, .55); m('sole', [.050, .040, .032], [.030, .024, .02], .85, kind=1, wk=.2); m('dye', [.70, .70, .70], [.46, .46, .46], .9, al=1.); m('wrap', [.40, .34, .25], [.29, .24, .17], .92); m('pants', [.115, .090, .068], [.070, .055, .042], .92); m('wool', [.70, .64, .54], [.52, .46, .37], .95)
def trousers(s, c='pants', off=.016, p1=.0075): s.add(3, 0, .10, 1.02, c, off=off, pat=1, p1=p1, p2=2.7, p3=1, sm=.92, sleeve=0)
def boots(s, c='leather', c2='dark', top=1.55, trim='dark', off=.020):
    s.add(3, 0, -.016, .125, c, off=.013, sm=1., sleeve=0, k=.012); s.add(3, 2, top, 2.03, c, off=off, sm=.8, fl=.010, fp=-2., trim=.012, tm=trim, thk=.0025, stitch=.004, k=.012); s.add(3, 0, -.020, .010, 'sole', off=.021, sm=1., bev=.004, sleeve=0); s.add(3, 0, -.02, .034, 'sole', off=.0165, sm=1., bev=.004, sleeve=0)
    for y in (1.90,): s.add(3, 2, y - .035, y + .035, c2, off=off + .009, th=.004, sm=.9, bev=.002)
def shirt(s, c='linen', sl=1.16, vd=.10, vw=.5, off=.011, p1=.0055): s.add(1, 0, .93, 1.450, c, off=off, pat=1, p1=p1, p2=2.8, p3=0, sleeve=sl, vd=vd, vw=vw, sm=.85)
def scarf(s, c='dye', p=1, r=.074, y=1.492, d=.009): s.add(p, 4, y - .092, y, c, th=.016, bev=.013, sm=1, sk=dict(y=y, r=r, fl=.42, p=1., ex=1.06, z=.030, n=5, d=d), pat=1, p1=.007, p2=3.4, p3=1, grain=.0006)
# ---------------------------------------------------------------- 1 새내기
def start(s):
    basics(s); s.mat('olive', [.150, .165, .080], [.090, .105, .050], .9); s.mat('hem', [.42, .30, .15], [.30, .20, .10], .85)
    shirt(s); s.add(1, 0, .95, 1.432, 'olive', off=.021, pat=1, p1=.0055, p2=2.4, p3=0, sleeve=.60, vd=.17, vw=.60, sm=.85, trim=.020, tm='hem', thk=.003, stitch=.005)
    for a, w in ((0., 1.12), (PI, 1.62)): s.add(1, 4, .70 if a else .66, 1.06, 'olive', th=.0065, a0=a, aw=w, bev=.004, rc=.03, trim=.018, tm='hem', thk=.002, stitch=.005, sk=dict(y=1.06, r=0.1190, fl=0.2100, p=.62, ex=1.29, z=.034, n=9, d=.012), pat=1, p1=.004, p2=2., p3=0)
    s.add(1, 0, 1.030, 1.088, 'leather', off=.034, th=.006, sm=.9, sleeve=0, trim=.006, tm='dark', stitch=.004, grain=.0008); s.add(1, 0, 1.000, 1.030, 'dark', off=.040, th=.004, sm=.95, sleeve=0, tilt0=.012, tilt1=.012); s.ell(1, (.012, 1.060, .172), (.034, .030, .006), 'brass', box=.006, mid=1); s.ell(1, (.012, 1.060, .176), (.021, .017, .010), 'leather', box=.004, mid=1); s.cone(1, (-.012, 1.060, .182), (.028, 1.060, .182), .0035, .003, 'brass', mid=1)
    s.add(1, 5, mat='leather', off=.033, th=.0045, sm=.75, trim=.005, tm='dark', stitch=.003, sleeve=-1, ribbon=((.77, -.62, 0), .021, (.02, 1.235, 0), 1.075, 1.44)); s.ell(1, (.046, 1.27, .166), (.017, .020, .005), 'brass', rot=(-.12, .1, .68), box=.004, mid=1)
    for i, (a, b, o) in enumerate(((.02, .42, .031), (-.20, .16, .040))): s.add(1, 1, a, b, 'leather', a0=-.05, aw=1.22 - i * .10, off=o, th=.005, fl=.010, fp=1.6, rc=.035, trim=.008, tm='dark', thk=.002, stitch=.004, side=1, grain=.0009, bone='uarmL' if i == 0 else None, sm=.9)
    s.add(1, 1, .24, .30, 'dark', off=.034, th=.004, side=1, sm=.9); scarf(s)
    for x, c in ((.150, 'leather'), (-.158, 'dark')): s.ell(1, (x, .985, .050), (.024, .046, .040), c, rot=(0, (.25 if x > 0 else -.25), 0), box=.014, mid=1, k=.0); s.ell(1, (x * 1.06, 1.008, .052), (.024, .028, .044), 'dark' if c == 'leather' else 'leather', rot=(0, (.25 if x > 0 else -.25), 0), box=.012, mid=1); s.ell(1, (x * 1.22, .992, .060), (.004, .007, .007), 'brass', mid=1)
    s.cone(1, (-.125, 1.005, -.150), (.125, 1.005, -.150), .050, .050, 'wrap', mid=1, pat=10, p1=.004, p2=.028)
    for x in (-.075, .075): s.cone(1, (x - .009, 1.005, -.150), (x + .009, 1.005, -.150), .056, .056, 'leather', mid=1)
    # 팔 보호대
    s.add(2, 1, 1.02, 1.90, 'dark', off=.0135, fl=.015, fp=-3.2, trim=.006, tm='dark', thk=.0022, sm=.85, pat=1, p1=.002, p2=5, p3=1); s.add(2, 1, 1.12, 1.80, 'leather', off=.020, th=.006, sm=.9, fl=.008, fp=-1.6, trim=.008, tm='dark', thk=.002, stitch=.004, grain=.0009, a0=0, aw=2.35, rc=.02)
    for a in (1.24, 1.45, 1.66): s.add(2, 1, a - .030, a + .030, 'dark', off=.0265, th=.0035, sm=.9, fl=.006, fp=-1.6)
    # 바지와 신발
    trousers(s); s.add(3, 2, .84, 1.13, 'leather', a0=0, aw=.92, off=.030, th=.005, rc=.035, bulge=.010, trim=.007, tm='dark', stitch=.004, grain=.0009, sm=1.)
    for a in (.89, 1.08): s.add(3, 2, a - .018, a + .018, 'dark', off=.0255, th=.0035, sm=1.)
    s.add(3, 2, 1.20, 1.62, 'wrap', off=.022, pat=10, p1=.005, p2=.036, sm=.95); boots(s, top=1.56)
    # 머리띠
    s.add(0, 3, .16, .44, 'dye', off=.013, th=.0055, pat=1, p1=.0032, p2=4.5, p3=1, tilt0=.04, tilt1=.04, bev=.005); s.ell(0, (0, 1.612, -.083), (.020, .015, .015), 'dye', mid=1, k=.006); s.cone(0, (.008, 1.606, -.088), (.045, 1.545, -.105), .009, .014, 'dye', mid=1, k=.006); s.cone(0, (-.008, 1.606, -.088), (-.030, 1.530, -.100), .009, .013, 'dye', mid=1, k=.006)
def start_x(P, s, ME, occ):
    rng = np.random.default_rng(4); x = Ext(s, ME, 0); q, n = x.on((.105, 1.640, .020)); J, W = x.w(q)
    for i, (L, a) in enumerate(((.62, .10), (.50, -.22))): d = nrm(np.array([.30, .72, -.72 + a])); feather(x.g, q + n * .02 + np.array([0, 0, i * .03]), d, nrm(np.array([1., .1, .2])), L, .13, [.62, .58, .50] if i == 0 else [.20, .30, .34], [.90, .87, .80] if i == 0 else [.10, .16, .20], J, W, rng, curl=.45, sway=.35, seg=5, bar=1 if i == 0 else 0)
    x.out(P, 'feath', .6, .6)
def collar(x, y0, r0, ex=1.18, zc=.0):
    """목 둘레를 도는 자리: 각도와 바깥 정도로 몸 겉면을 찾는다"""
    def f(a, k): p = np.array([math.sin(a) * r0 * ex * (1 + k), y0, zc + math.cos(a) * r0 * (1 + k)]); q, n = x.on(p); o = nrm(np.array([math.sin(a) * ex, -.55, math.cos(a)])); d = nrm(o - n * (o @ n)); return q, n, d
    return f
# ---------------------------------------------------------------- 2 무쇠: 찰갑
def iron(s):
    basics(s); m = s.mat; m('indigo', [.034, .044, .085], [.020, .027, .055], .86); m('plate', [.36, .36, .37], [.20, .20, .22], .40, 1., 2, [.78, .77, .75], .65, .6); m('lam', [.27, .27, .285], [.15, .15, .165], .42, 1., 2, [.72, .71, .69], .7, .55); m('fur', [.17, .115, .075], [.075, .05, .034], .95)
    s.add(1, 0, .95, 1.452, 'indigo', off=.015, pat=4, p1=.0042, p2=.044, sleeve=1.10, sm=.9)
    s.add(1, 0, 1.062, 1.405, 'lam', off=.030, th=.012, sm=.92, sleeve=0, hole=.092, pat=2, p1=.0042, p2=.036, p3=.027, m2='dye', trim=.010, tm='dark', thk=.0045, tilt1=-.012, bulge=.004)
    s.add(1, 4, 1.405, 1.470, 'plate', th=.0065, bev=.004, trim=.008, tm='brass', thk=.002, sk=dict(y=1.470, r=.088, fl=.55, p=1.2, ex=1.10, z=.022, n=1, d=0), sm=1, wave=.0)
    for i, (a, b, o) in enumerate(((.28, .56, .026), (.10, .40, .034), (-.10, .22, .042), (-.30, .02, .050))): s.add(1, 1, a, b, 'plate', a0=-.02, aw=1.42 - i * .06, off=o, th=.0055, fl=.012, fp=1.7, rc=.03, trim=.0075, tm='brass', thk=.0018, sm=.95, bone='uarmL' if i < 2 else None, pat=12, p1=.0006, p2=9.)
    s.add(1, 0, 1.018, 1.078, 'leather', off=.044, th=.008, sm=.95, sleeve=0, trim=.007, tm='dark', stitch=.004, grain=.0008); s.ell(1, (0, 1.048, .183), (.040, .040, .010), 'brass', mid=1); s.ell(1, (0, 1.048, .191), (.028, .028, .008), 'plate', mid=1); s.cone(1, (0, 1.048, .194), (0, 1.048, .204), .010, .006, 'brass', mid=1)
    for a, w, y0 in ((PI, 1.05, .60), (1.35, .62, .62), (.36, .30, .66)): s.add(1, 4, y0, 1.045, 'lam', th=.0065, a0=a, aw=w, bev=.003, rc=.012, trim=.012, tm='indigo', thk=.0025, sk=dict(y=1.045, r=0.1322, fl=0.2300, p=.62, ex=1.29, z=.034, n=2, d=.004), pat=2, p1=.0040, p2=.036, p3=.027, m2='dye')
    s.add(1, 4, .56, 1.04, 'indigo', th=.0065, a0=PI, aw=2.55, bev=.003, trim=.010, tm='dye', thk=.0015, sk=dict(y=1.04, r=0.1250, fl=0.2150, p=.62, ex=1.29, z=.034, n=8, d=.010), pat=1, p1=.003, p2=2., p3=0)
    s.add(2, 1, 1.02, 1.92, 'dark', off=.0135, fl=.015, fp=-3.2, trim=.006, tm='dark', thk=.0022, sm=.85, pat=1, p1=.002, p2=5, p3=1); s.add(2, 1, 1.06, 1.84, 'plate', a0=.0, aw=1.75, off=.022, th=.006, sm=.95, fl=.012, fp=-1.5, rc=.02, trim=.008, tm='brass', thk=.002, pat=13, p1=.0040, p2=.052); s.ell(2, (.363, 1.168, -.012), (.036, .036, .024), 'plate', rot=(.2, 0, -.7), bone='farmL', pat=12, p1=.0005, p2=9.)
    for a in (1.22, 1.62): s.add(2, 1, a - .03, a + .03, 'leather', off=.019, th=.0035, sm=.9)
    trousers(s, 'indigo', .017); s.add(3, 2, .22, .80, 'lam', a0=.45, aw=1.25, off=.030, th=.007, rc=.012, pat=2, p1=.0040, p2=.036, p3=.027, m2='dye', trim=.009, tm='dark', thk=.003, sm=1.)
    s.add(3, 2, 1.12, 1.90, 'plate', a0=0, aw=1.75, off=.026, th=.006, rc=.025, bulge=.004, trim=.008, tm='brass', thk=.002, sm=.95, pat=12, p1=.0006, p2=8.); s.cone(3, (.142, .42, .098), (.170, .125, .062), .0085, .006, 'plate', k=.012); s.add(3, 2, .86, 1.13, 'plate', a0=0, aw=.92, off=.031, th=.0065, rc=.055, bulge=.018, trim=.0075, tm='brass', thk=.002, sm=1., pat=12, p1=.0006, p2=8.)
    for a in (1.30, 1.72): s.add(3, 2, a - .022, a + .022, 'leather', off=.022, th=.0035, sm=.95)
    boots(s, 'dark', 'leather', 1.70); s.add(3, 0, .004, .075, 'plate', a0=0, aw=.0, off=.0) if 0 else None; s.ell(3, (.180, .036, .150), (.048, .034, .062), 'plate', k=.0, bone='toeL', pat=12, p1=.0006, p2=8.)
    # 투구: 사발, 이마 띠, 드림, 술
    s.add(0, 3, .10, 1.05, 'plate', off=.0215, th=.005, sm=1, bev=.003, pat=6, p1=.0022, p2=.0655); s.add(0, 3, .06, .27, 'brass', off=.0245, th=.0045, bev=.003, trim=.004, tm='plate', thk=.001, tilt0=.05, tilt1=.05); s.cone(0, (0, 1.735, .040), (0, 1.775, .038), .016, .006, 'brass', mid=1, k=.012); s.cone(0, (0, 1.775, .038), (0, 1.800, .036), .005, .005, 'plate', mid=1); s.ell(0, (0, 1.740, .040), (.030, .008, .030), 'brass', mid=1)
    s.add(0, 4, 1.478, 1.622, 'lam', th=.006, a0=PI, aw=1.92, bev=.003, rc=.02, pat=2, p1=.0036, p2=.034, p3=.024, m2='dye', trim=.010, tm='leather', thk=.003, sk=dict(y=1.622, r=.112, fl=.30, p=1.1, ex=.98, z=.036, n=1, d=0))
def tuft(g, o, n, H_, R_, D_, w, cols, J, W, rng):
    """말총 술: 위로 솟았다가 사방으로 드리운다"""
    o = np.asarray(o, float); tt = np.linspace(0, 1, 7)
    for i in range(n):
        a = i * 2.39996 + rng.normal() * .1; k = .55 + .45 * rng.random(); dr = np.array([math.cos(a), 0, math.sin(a)]); sd = np.array([-math.sin(a), 0, math.cos(a)]); r = R_ * k * (1 - np.exp(-3.2 * tt)); y = H_ * (.6 + .4 * rng.random()) * 4 * tt * (1 - tt) * (1 - .45 * tt) - D_ * (.75 + .35 * rng.random()) * tt ** 1.7; P = []; N = []; C = []; c = np.asarray(cols[i % len(cols)], float)
        for q in range(7):
            m = o + dr * r[q] + np.array([0, y[q], 0]) + sd * w * .8 * math.sin(tt[q] * 3 + i); ww = w * (1 - .55 * tt[q])
            for j in (-.5, .5): P.append(m + sd * j * ww); N.append(nrm(dr + np.array([0, .8 * (1 - tt[q]), 0]) + sd * j)); C.append([*(c * (.55 + .7 * rng.random() * (.5 + .5 * tt[q]))), .25 * tt[q] ** 2])
        g.add(P, N, grid_idx(7, 2), C, J, W)
def iron_x(P, s, ME, occ):
    rng = np.random.default_rng(5); x = Ext(s, ME, 0); tuft(x.g, np.array([0, 1.796, .036]) * S, 110, .17, .30, .62, .030, ([.46, .020, .016], [.34, .014, .012], [.56, .035, .025]), H.BI['head'], (1, 0, 0, 0), rng); x.out(P, 'leaf', .5, .5)
# ---------------------------------------------------------------- 3 꽃등: 달팽이 껍데기와 꽃
def snail(s):
    basics(s); m = s.mat; m('ivory', [.66, .57, .47], [.55, .45, .36], .84); m('sage', [.165, .205, .085], [.095, .130, .050], .9); m('shell', [.80, .50, .40], [.62, .25, .24], .22, 0., 3, [.95, .80, .68], .45, .12); m('shell2', [.84, .66, .52], [.74, .40, .36], .22, 0., 3, [.98, .88, .76], .45, .12); m('pinkc', [.70, .33, .34], [.56, .22, .25], .82); m('gold', [.80, .56, .25], [.62, .40, .15], .28, 1., 2, [.98, .82, .5], .5, 0.)
    shirt(s, 'ivory', 1.18, .09, .5, .012, .007); s.add(1, 0, .95, 1.425, 'sage', off=.021, pat=1, p1=.004, p2=2.2, p3=0, sleeve=.30, vd=.15, vw=.62, sm=.9, trim=.014, tm='gold', thk=.002)
    s.add(1, 0, 1.135, 1.345, 'shell', a0=0, aw=1.18, off=.036, th=.006, sm=1., sleeve=0, hole=.085, rc=.05, bulge=.006, trim=.008, tm='gold', thk=.002, pat=3, p1=.0055, p2=.034, p3=0, tilt1=-.02)
    for sg, k in ((1, 1.), (-1, .80)):
        c = np.array([.232, 1.392, .012]); s.ell(1, c, (.098 * k, .066 * k, .092 * k), 'shell' if sg > 0 else 'shell2', rot=(0, 0, -.85), side=sg, bone='uarmL', pat=14, p1=.0072, p2=.09, p3=1.15); s.add(1, 1, .16, .50, 'shell2' if sg > 0 else 'shell', a0=-.03, aw=1.25, off=.026, th=.0055, fl=.016, fp=1.6, rc=.03, trim=.007, tm='gold', thk=.0018, side=sg, bone='uarmL', pat=3, p1=.0034, p2=.024, p3=0, sm=.95, wave=.02, wn=9)
    s.add(1, 0, 1.030, 1.100, 'dye', off=.036, th=.009, sm=.95, sleeve=0, pat=1, p1=.0035, p2=3.5, p3=1); s.ell(1, (.030, 1.062, .178), (.030, .024, .016), 'dye', mid=1, k=.01); s.add(1, 4, .60, 1.045, 'dye', th=.0065, a0=.18, aw=.14, one=1, bev=.003, sk=dict(y=1.045, r=0.1400, fl=0.1950, p=.62, ex=1.29, z=.034, n=8, d=.006), pat=1, p1=.003, p2=3., p3=0)
    for i, (y0, c, r, fl, wn) in enumerate(((.62, 'ivory', .121, .262, 11), (.74, 'pinkc', .127, .268, 11))): s.add(1, 4, y0, 1.06, c, th=.0065, a0=PI, aw=2.72 if i else 9., bev=.004, sk=dict(y=1.06, r=r, fl=fl, p=.62, ex=1.29, z=.034, n=11, d=.016), pat=1, p1=.002, p2=2., p3=0, wave=.016, wn=wn, trim=.010, tm='linen' if i else 'pinkc', thk=.0018)
    s.add(2, 1, 1.02, 1.90, 'ivory', off=.0135, fl=.015, fp=-3.2, trim=.006, tm='ivory', thk=.0022, sm=.85, pat=10, p1=.003, p2=.032); s.add(2, 1, 1.10, 1.72, 'shell2', a0=.0, aw=1.5, off=.022, th=.0055, sm=.95, fl=.012, fp=-1.5, rc=.03, trim=.007, tm='gold', thk=.002, pat=3, p1=.0032, p2=.024, p3=0); s.add(2, 1, 1.78, 1.86, 'gold', off=.018, th=.004, sm=.9)
    trousers(s, 'sage', .016); boots(s, 'ivory', 'gold', 1.22, 'pinkc'); s.add(3, 2, .86, 1.13, 'shell', a0=0, aw=.92, off=.031, th=.0065, rc=.055, bulge=.018, trim=.0075, tm='gold', thk=.002, sm=1., pat=3, p1=.0035, p2=.021, p3=0); s.add(3, 2, 1.24, 1.60, 'shell2', a0=0, aw=1.0, off=.030, th=.005, rc=.03, trim=.006, tm='gold', thk=.0018, pat=3, p1=.003, p2=.024, p3=0, sm=.95)
    s.add(0, 3, .33, .46, 'gold', off=.0125, th=.004, bev=.003, tilt0=.05, tilt1=.05)
    for sg in (1, -1): s.cone(0, (.040, 1.700, .070), (.062, 1.775, .100), .0055, .0045, 'pinkc', side=sg, k=.006); s.cone(0, (.062, 1.775, .100), (.086, 1.815, .092), .0045, .0040, 'pinkc', side=sg, k=.004); s.ell(0, (.089, 1.820, .091), (.0095, .0095, .0095), 'gold', side=sg)
def bloom(x, p, r, rng, col=None, n=None, lift=.012, petals=5):
    q, m = x.on(p); J, W = x.w(q); c = col if col is not None else [[.90, .50, .55], [.93, .78, .76], [.86, .36, .42]][int(rng.integers(3))]; n = nrm(m + rng.normal(size=3) * .18) if n is None else n; flower(x.g, q + m * lift * S, n, r * S, c, [.86, .60, .12], J, W, rng, petals, .16, .42, .95, sway=.05)
    for k in range(3): a = rng.random() * 6.28; t, b, _ = frame(m); d = nrm(t * math.cos(a) + b * math.sin(a) + m * .35); leaf(x.g, q + m * .01, d, m, r * S * 1.25, r * S * .55, [.085, .17, .045], J, W, rng, sway=.05)
def snail_x(P, s, ME, occ):
    rng = np.random.default_rng(6); x = Ext(s, ME, 0)
    for i in range(15): a = i / 15 * 6.283 + rng.normal() * .05; bloom(x, (.105 * math.sin(a), 1.655 + .012 * math.cos(a) + rng.normal() * .006, .040 + .125 * math.cos(a)), .021 + .012 * rng.random(), rng, lift=.006)
    x.out(P, 'leaf', .6, .5); x = Ext(s, ME, 1)
    for p, r in (((.13, 1.40, .10), .036), ((.10, 1.385, .13), .026), ((.155, 1.36, .09), .024), ((-.12, 1.40, .10), .026), ((.05, 1.06, .19), .030), ((.085, 1.05, .185), .020), ((.24, 1.44, -.06), .026), ((.20, 1.46, -.05), .020), ((-.23, 1.44, -.04), .022), ((-.05, 1.05, -.13), .030), ((.0, 1.06, -.13), .024)): bloom(x, p, r, rng)
    for sg in (1, -1):
        for i in range(70): a = rng.random() * 6.28; p = (sg * (.205 + .05 * math.cos(a)), 1.43 + .03 * math.sin(a) + rng.normal() * .01, .01 + .075 * math.sin(a * 2 + 1)); q, m = x.on(p); J, W = x.w(q); blade(x.g, q, nrm(m + rng.normal(size=3) * .5), .10 + .08 * rng.random(), .028, [.10, .19, .035], J, W, rng, .7)
    x.out(P, 'leaf', .6, .5)
# ---------------------------------------------------------------- 4 통박: 수박
def turtle(s):
    basics(s); m = s.mat; m('rind', [.24, .37, .085], [.014, .062, .016], .20, 0., 4, [.50, .60, .22], .35, .1, p=5.2); m('rim', [.62, .66, .36], [.48, .54, .26], .45); m('flesh', [.50, .040, .040], [.36, .022, .026], .82); m('seed', [.012, .008, .006], [.008, .006, .005], .18); m('vine', [.13, .17, .045], [.075, .105, .028], .7, kind=7); m('green', [.055, .095, .034], [.030, .056, .020], .88)
    s.add(1, 0, .95, 1.452, 'flesh', off=.016, pat=4, p1=.0045, p2=.048, sleeve=1.14, sm=.9); s.add(1, 0, .95, 1.40, 'green', off=.022, pat=1, p1=.004, p2=2.4, p3=0, sleeve=.22, vd=.10, vw=.7, sm=.9, trim=.010, tm='rim', thk=.002)
    s.add(1, 0, 1.105, 1.372, 'rind', a0=0, aw=1.32, off=.038, th=.0085, sm=1., sleeve=0, hole=.082, rc=.07, bulge=.016, trim=.011, tm='rim', thk=.002, tilt1=-.02); s.ell(1, (0, 1.232, -.078), (.178, .205, .115), 'rind', hollow=.018, mid=1, trim=0, rot=(PI / 2 + .06, 0, 0), ycut=.012) if 0 else s.add(1, 0, 1.06, 1.395, 'rind', a0=PI, aw=1.30, off=.044, th=.009, sm=1., sleeve=0, hole=.080, rc=.10, bulge=.060, trim=.013, tm='rim', thk=.003)
    for i, (a, b, o) in enumerate(((.20, .50, .030), (-.24, .30, .040))): s.add(1, 1, a, b, 'rind', a0=-.02, aw=1.42, off=o, th=.008, fl=.016, fp=1.6, rc=.05, bulge=.018 if i else .006, trim=.009, tm='rim', thk=.002, sm=1., bone='uarmL')
    s.add(1, 0, 1.030, 1.078, 'vine', off=.038, th=.009, sm=.95, sleeve=0, pat=10, p1=.007, p2=.030); s.ell(1, (0, 1.055, .182), (.036, .036, .016), 'rind', mid=1); s.ell(1, (0, 1.055, .192), (.012, .012, .010), 'rim', mid=1)
    for a, w, y0 in ((.0, .30, .74), (.92, .40, .70), (1.95, .40, .70), (PI, .52, .68)): s.add(1, 4, y0, 1.035, 'rind', th=.0075, a0=a, aw=w, bev=.004, rc=.07, trim=.010, tm='rim', thk=.002, sk=dict(y=1.035, r=0.1322, fl=0.2850, p=.62, ex=1.29, z=.034, n=4, d=.004))
    s.add(1, 4, .66, 1.04, 'flesh', th=.0065, a0=0, aw=9., bev=.003, sk=dict(y=1.04, r=0.1202, fl=0.2200, p=.62, ex=1.29, z=.034, n=9, d=.012), pat=11, p1=.0052, p2=.052, p3=.046, m2='seed', trim=.012, tm='green', thk=.002)
    s.add(2, 1, 1.02, 1.92, 'flesh', off=.0135, fl=.015, fp=-3.2, trim=.006, tm='flesh', thk=.0022, sm=.85, pat=4, p1=.003, p2=.036); s.add(2, 1, 1.08, 1.78, 'rind', a0=0, aw=1.75, off=.024, th=.008, sm=1., fl=.012, fp=-1.5, rc=.04, bulge=.008, trim=.009, tm='rim', thk=.002)
    for a in (1.18, 1.66): s.add(2, 1, a - .03, a + .03, 'vine', off=.020, th=.005, sm=.9)
    trousers(s, 'green', .017); s.add(3, 2, .86, 1.13, 'rind', a0=0, aw=.92, off=.031, th=.0065, rc=.055, bulge=.018, trim=.0075, tm='rim', thk=.002, sm=1.); s.add(3, 2, 1.16, 1.80, 'rind', a0=0, aw=1.65, off=.028, th=.008, rc=.05, bulge=.010, trim=.009, tm='rim', thk=.002, sm=1.); s.add(3, 2, .30, .76, 'rind', a0=.7, aw=.85, off=.028, th=.0075, rc=.05, bulge=.008, trim=.009, tm='rim', thk=.002, sm=1.); boots(s, 'leather', 'vine', 1.62)
    # 반으로 가른 수박 모자
    s.add(0, 3, .02, 1.05, 'rind', off=.026, th=.0085, sm=1, bev=.005, trim=.010, tm='rim', thk=.002, tilt0=.10, wave=.028, wn=14); s.add(0, 3, .0, .8, 'flesh', off=.0135, th=.004, sm=1, tilt0=.10); s.cone(0, (0, 1.735, .038), (.010, 1.772, .020), .011, .006, 'vine', mid=1, k=.02); s.cone(0, (.010, 1.772, .020), (.040, 1.785, -.005), .006, .004, 'vine', mid=1, k=.01)
def mleaf(g, o, d, up, L, J, W, rng):
    d = nrm(d); s = nrm(np.cross(up, d)); z = np.cross(d, s); c0, c1 = np.array([.035, .115, .025]) * (.8 + .5 * rng.random()), np.array([.12, .25, .06]); P = [np.asarray(o, float)]; N = [z]; C = [[*(c1 * 1.3), .02]]; I = []; pts = [(-.30, .10), (-.52, .30), (-.20, .34), (-.62, .62), (-.24, .60), (-.34, .92), (-.10, .78), (0, 1.12), (.10, .78), (.34, .92), (.24, .60), (.62, .62), (.20, .34), (.52, .30), (.30, .10)]
    for i, (a, b) in enumerate(pts): r2 = a * a + b * b; P.append(P[0] + s * a * L + d * b * L - z * L * (.22 * r2) + z * L * .05 * (1 if i % 2 else -1)); N.append(nrm(z + s * a * .6 + d * b * .3)); C.append([*mixc(c0, c1, .35 + .3 * rng.random()), .06 + .1 * b])
    for i in range(len(pts) - 1): I += [0, i + 1, i + 2]
    g.add(P, N, I, C, J, W)
def curl(x, q, m, e, L, J, W, turns=2.6): tt = np.linspace(0, 1, 16)[:, None]; an = tt * turns * 6.28; c = q + e * tt * L + m * (.02 + .3 * L * tt); tube(x.g, c + (m * np.cos(an) + np.cross(e, m) * np.sin(an)) * .16 * L * (1 - tt * .6), np.linspace(.020, .006, 16), [.20, .30, .08], J, W, 4)
def turtle_x(P, s, ME, occ):
    rng = np.random.default_rng(7); x = Ext(s, ME, 0); J, W = H.BI['head'], (1, 0, 0, 0)
    for d, L in (((.7, .1, -.5), .40), ((-.75, .15, -.2), .34), ((.1, .2, -1.), .30)): mleaf(x.g, np.array([.008, 1.756, .028]) * S, nrm(d), (0, 1, 0), L, J, W, rng)
    curl(x, np.array([.02, 1.77, .02]) * S, np.array([0, 1., 0]), nrm(np.array([.8, .2, .4])), .34, J, W); x.out(P, 'leaf', .6, .5); x = Ext(s, ME, 1)
    for i in range(17):
        a = i / 17 * 6.283; q, m = x.on((.17 * math.sin(a), 1.055, .02 + .16 * math.cos(a))); J, W = x.w(q); t = nrm(np.cross([0, 1, 0], m))
        if i % 2 == 0: mleaf(x.g, q, nrm(m * .7 + np.array([0, -.8, 0]) + t * rng.normal() * .5), nrm(m + np.array([0, .5, 0])), .26 + .10 * rng.random(), J, W, rng)
        elif i % 3 == 0: curl(x, q, m, nrm(t + m * .4 - np.array([0, .4, 0])), .26, J, W)
    for sg in (1, -1): q, m = x.on((sg * .20, 1.425, .03)); J, W = x.w(q); [mleaf(x.g, q, nrm(np.array([sg * dx, .1, dz])), nrm(m), .30, J, W, rng) for dx, dz in ((-.4, .8), (.2, -1.))]; flower(x.g, q + m * .06, m, .16, [.88, .66, .04], [.80, .42, .02], J, W, rng, 5, .12, .6, .62, sway=.05)
    x.out(P, 'leaf', .6, .5)
# ---------------------------------------------------------------- 5 알밤: 밤과 단풍
def hedge(s):
    basics(s); m = s.mat; m('suede', [.125, .070, .040], [.070, .038, .022], .92, kind=1, wear=[.24, .15, .09], wk=.3); m('nut', [.135, .042, .016], [.055, .016, .008], .16, 0., 5, [.42, .19, .08], .4, .05); m('pale', [.52, .38, .22], [.40, .27, .15], .7); m('tan', [.42, .29, .16], [.30, .195, .105], .93); m('rust', [.36, .105, .028], [.25, .060, .018], .88); m('bronze', [.56, .33, .14], [.38, .20, .08], .36, 1., 2, [.85, .62, .32], .55, .35)
    shirt(s, 'tan', 1.16, .08, .5); s.add(1, 0, .95, 1.432, 'suede', off=.022, pat=1, p1=.0045, p2=2.3, p3=0, sleeve=.72, vd=.12, vw=.6, sm=.9, trim=.012, tm='rust', thk=.002, stitch=.004)
    for i, (a, b, o) in enumerate(((1.105, 1.200, .036), (1.170, 1.270, .040), (1.240, 1.355, .044))): s.add(1, 0, a, b, 'nut', a0=0, aw=1.16 - i * .03, off=o, th=.0065, sm=1., sleeve=0, hole=.086, rc=.035, bulge=.006, fl=.003, fp=-1.4, trim=.006, tm='bronze', thk=.0018, tilt1=-.012 if i == 2 else 0)
    for i, (a, b, o) in enumerate(((.24, .56, .028), (.04, .38, .036), (-.20, .20, .045))): s.add(1, 1, a, b, 'nut', a0=-.02, aw=1.40 - i * .05, off=o, th=.007, fl=.014, fp=1.6, rc=.045, bulge=.008, trim=.0065, tm='bronze', thk=.0018, sm=1., bone='uarmL' if i < 2 else None)
    s.add(1, 0, 1.026, 1.090, 'leather', off=.036, th=.007, sm=.95, sleeve=0, trim=.006, tm='dark', stitch=.004); s.ell(1, (0, 1.058, .180), (.036, .032, .014), 'nut', mid=1); s.add(1, 0, 1.048, 1.068, 'bronze', off=.0375, th=.007, sm=.95, sleeve=0)
    for a, w in ((0., 1.05), (PI, 1.70)): s.add(1, 4, .72 if a else .76, 1.05, 'suede', th=.0065, a0=a, aw=w, bev=.004, rc=.03, trim=.014, tm='rust', thk=.002, stitch=.004, sk=dict(y=1.05, r=0.1226, fl=0.2350, p=.62, ex=1.29, z=.034, n=9, d=.012), pat=1, p1=.003, p2=2., p3=0)
    s.add(1, 4, .64, 1.415, 'rust', th=.0075, a0=PI, aw=1.18, bev=.004, sm=1, sk=dict(y=1.415, r=.128, fl=.165, p=.62, ex=1.28, z=-.012, n=9, d=.014), pat=1, p1=.0022, p2=1.6, p3=0, trim=.014, tm='bronze', thk=.002, wave=.02, wn=13, rc=.05)
    s.add(2, 1, 1.02, 1.90, 'suede', off=.0135, fl=.015, fp=-3.2, trim=.006, tm='suede', thk=.0022, sm=.85, pat=1, p1=.002, p2=5, p3=1); s.add(2, 1, 1.08, 1.76, 'nut', a0=0, aw=1.55, off=.023, th=.0065, sm=1., fl=.012, fp=-1.5, rc=.04, bulge=.006, trim=.007, tm='bronze', thk=.002)
    for a in (1.20, 1.64): s.add(2, 1, a - .03, a + .03, 'leather', off=.019, th=.004, sm=.9)
    trousers(s, 'tan', .017); s.add(3, 2, .86, 1.13, 'nut', a0=0, aw=.92, off=.031, th=.0065, rc=.055, bulge=.018, trim=.0075, tm='bronze', thk=.002, sm=1.); s.add(3, 2, 1.18, 1.72, 'nut', a0=0, aw=1.45, off=.027, th=.0065, rc=.05, bulge=.008, trim=.007, tm='bronze', thk=.002, sm=1.); boots(s, 'suede', 'leather', 1.52, 'rust')
    # 밤 모자: 반질한 껍질, 뽀얀 밑, 둥근 귀
    s.add(0, 3, .02, 1.05, 'nut', off=.026, th=.0075, sm=1, bev=.005, trim=.008, tm='bronze', thk=.0018, tilt0=.14, bulge=.004); s.ell(0, (0, 1.735, .040), (.016, .022, .016), 'pale', mid=1, k=.018)
    for sg in (1, -1): s.ell(0, (.092, 1.700, .030), (.030, .034, .012), 'suede', rot=(0, .35, -.55), side=sg, k=.006); s.ell(0, (.0935, 1.7005, .040), (.019, .022, .008), 'pale', rot=(0, .35, -.55), side=sg)
def hedge_x(P, s, ME, occ):
    rng = np.random.default_rng(8); x = Ext(s, ME, 0); cq = ([.060, .024, .011], [.16, .070, .030], [.40, .235, .115], [.78, .62, .40])
    for i in range(130): u = rng.random(); a = rng.normal() * .62; p = (.10 * math.sin(a), 1.735 - .14 * u, .045 - .12 * math.sin(min(1.57, u * 2.0))); q, m = x.on(p); d = nrm(m + np.array([rng.normal() * .15, -.05, -.70])); quill(x.g, q, d, (.36 + .16 * rng.random()) * (1 - .3 * abs(a)), .016, cq, H.BI['head'], (1, 0, 0, 0), rng, .10)
    x.out(P, 'quill', .5, .45); x = Ext(s, ME, 1)
    f = collar(x, 1.42, .105, 1.35, -.005)
    for row, (k, n, L) in enumerate(((1.15, 60, .52), (.85, 62, .56), (.55, 58, .54), (.28, 50, .46), (.05, 40, .38))):
        for i in range(n):
            a = PI + (i / (n - 1) - .5) * 4.5 + rng.normal() * .03; q, m, d = f(a, k + rng.normal() * .05); J, W = x.w(q); quill(x.g, q, nrm(d + m * (.55 + .30 * rng.random()) + rng.normal(size=3) * .10), L * (.80 + .4 * rng.random()), .019, cq, J, W, rng, .12)
    x.out(P, 'quill', .5, .45)
    for i in range(150):
        u = rng.random() ** .85; y = 1.36 - .68 * u; a = PI + (rng.random() - .5) * 2.25; dn = (1.415 - y); r = (.128 + .165 * (dn * S) ** .62 / S ** .62 * 1.0) + .012; r = .128 + .165 * dn ** .62 + .012; p = (math.sin(a) * r * 1.28, y, -.012 + math.cos(a) * r); q, m = x.on(p, 8)
        if np.linalg.norm(q / S - p) > .06: continue
        J, W = x.w(q); c = [([.48, .06, .015], [.72, .20, .02]), ([.66, .28, .03], [.84, .50, .06]), ([.36, .035, .015], [.60, .10, .02])][int(rng.integers(3))]; maple(x.g, q + m * (.02 + .03 * rng.random()), nrm(np.array([rng.normal() * .35, -1, 0]) + m * .12), m, .20 + .10 * rng.random(), c[0], c[1], J, W, rng, .3, .12)
    for a in (.55, -.55, .2): q, m, d = f(a, .35); J, W = x.w(q); maple(x.g, q + m * .05, d, m, .30, [.55, .07, .015], [.80, .26, .03], J, W, rng, .25, .05)
    x.out(P, 'leaf', .55, .5)
# ---------------------------------------------------------------- 6 솜눈: 깃털과 누비
def owl(s):
    basics(s); m = s.mat; m('ice', [.40, .52, .66], [.30, .41, .55], .80); m('snow', [.78, .79, .80], [.64, .67, .71], .86); m('whitel', [.66, .64, .60], [.50, .48, .45], .55, kind=1, wear=[.85, .83, .80], wk=.35, dirt=.15); m('silver', [.72, .74, .78], [.50, .53, .58], .26, 1., 2, [.95, .96, .98], .6, .0); m('navy', [.040, .062, .120], [.024, .038, .080], .85)
    s.add(1, 0, .95, 1.455, 'navy', off=.013, pat=1, p1=.004, p2=3, p3=0, sleeve=1.15, sm=.9); s.add(1, 0, .95, 1.435, 'ice', off=.0175, pat=4, p1=.0050, p2=.050, sleeve=.98, vd=.07, vw=.5, sm=.95, trim=.013, tm='snow', thk=.003)
    s.add(1, 0, 1.125, 1.345, 'silver', a0=0, aw=.82, off=.034, th=.005, sm=1., sleeve=0, hole=.085, rc=.05, bulge=.005, trim=.007, tm='snow', thk=.002, pat=9, p1=.0042, p2=.030, p3=.034)
    s.add(1, 0, 1.030, 1.086, 'whitel', off=.036, th=.007, sm=.95, sleeve=0, trim=.005, tm='silver', thk=.0015, stitch=.004); s.ell(1, (0, 1.058, .186), (.030, .030, .010), 'silver', mid=1, rot=(0, 0, .785), box=.004)
    for a, w, y0 in ((0., .95, .60), (PI, 1.62, .52)): s.add(1, 4, y0, 1.05, 'ice', th=.0075, a0=a, aw=w, bev=.005, rc=.03, trim=.020, tm='snow', thk=.003, sk=dict(y=1.05, r=0.1250, fl=0.2500, p=.62, ex=1.29, z=.034, n=8, d=.012), pat=4, p1=.0055, p2=.056)
    s.add(2, 1, 1.02, 1.92, 'navy', off=.0135, fl=.015, fp=-3.2, trim=.006, tm='navy', thk=.0022, sm=.85, pat=1, p1=.002, p2=5, p3=1); s.add(2, 1, 1.20, 1.80, 'whitel', off=.021, th=.006, a0=0, aw=2.4, sm=.95, rc=.02, trim=.007, tm='silver', thk=.0018, stitch=.004); s.add(2, 1, 1.30, 1.62, 'silver', a0=0, aw=.75, off=.028, th=.0045, rc=.03, sm=1., pat=9, p1=.0032, p2=.024, p3=.026)
    trousers(s, 'navy', .016); s.add(3, 2, .10, .82, 'ice', a0=.5, aw=1.6, off=.026, th=.007, rc=.04, pat=4, p1=.005, p2=.052, trim=.010, tm='snow', thk=.002, sm=1.); s.add(3, 2, .86, 1.13, 'silver', a0=0, aw=.92, off=.031, th=.0065, rc=.055, bulge=.018, trim=.0075, tm='snow', thk=.002, sm=1., pat=9, p1=.0032, p2=.026, p3=.028); boots(s, 'whitel', 'silver', 1.30, 'snow')
    s.add(0, 3, .24, .38, 'silver', off=.0135, th=.004, bev=.003, tilt0=.06, tilt1=.06); s.ell(0, (0, 1.660, .152), (.012, .017, .007), 'silver', mid=1, rot=(0, 0, 0))
def owl_x(P, s, ME, occ):
    rng = np.random.default_rng(9); x = Ext(s, ME, 0); J, W = H.BI['head'], (1, 0, 0, 0); w0, w1, g0 = [.72, .75, .80], [.95, .96, .97], [.34, .42, .52]; B = H.BI; Y = s.man.J
    for sg in (1, -1):
        for i in range(11): q = np.array([sg * (.088 + .009 * (i % 3)), 1.668 + .004 * (i // 3), .045 - .012 * i]) * S; feather(x.g, q, nrm(np.array([sg * (.40 + .07 * (i % 3)), .95, -.40 - .10 * i])), nrm(np.array([sg, .1, .3])), .56 - .030 * i, .12, w0 if i % 3 else g0, w1, J, W, rng, .25, .04, 4, 1 if i % 3 == 0 else 0)
    x.plumes([((.112 * math.sin(a), 1.640 - .010 * r, .04 + .13 * math.cos(a)), (math.sin(a) * .2, -1, math.cos(a) * .2), .34 + .08 * rng.random(), .13, w0, w1, 0, .02 + .015 * (1 - r), .05) for r in range(2) for a in [PI + (i / 25 - .5) * 3.5 + r * .06 for i in range(26)]], 3); x.out(P, 'feath', .6, .6)
    x = Ext(s, ME, 1); f = collar(x, 1.42, .100, 1.42, -.004); L = []
    for row, (k, n, l, w, b) in enumerate(((1.45, 46, .62, .19, 2), (1.10, 46, .60, .18, 1), (.78, 42, .54, .17, 0), (.48, 36, .46, .16, 0), (.18, 30, .38, .14, 0))):
        for i in range(n):
            a = PI + (i / (n - 1) - .5) * (5.5 if row else 4.6) + rng.normal() * .02; fr = max(0, math.cos(a)); q, m, d = f(a, (k + rng.normal() * .03) * (1 - .25 * fr)); L.append((q / S, nrm(d + rng.normal(size=3) * .05), l * (.9 + .2 * rng.random()) * (1 - .30 * fr), w, g0 if b == 2 else w0, w1, b, .030 + .020 * (4 - row), .075 + .030 * (4 - row) + .02 * rng.random()))
    x.plumes(L, 4, .06)
    def cape(u, c): t = np.clip((Y['cp1'][1] - c[1]) / (Y['cp1'][1] - Y['cp2'][1]), 0, 2); g = np.clip((Y['cp1'][1] + .02 - c[1]) / .10, 0, 1); return [B['cp1'], B['cp2'], B['cp3'], B['chest']], [g * max(0, 1 - abs(t)), g * max(0, 1 - abs(t - 1)), g * max(0, 1 - abs(t - 2)), 1 - g]
    x.plumes([((.17 * math.sin(a), 1.330 - .030 * r - .05 * abs(i - 11) / 11, -.02 + .14 * math.cos(a)), (math.sin(a) * .10, -1, math.cos(a) * .10), (1.55 - .30 * r) * (1 - .30 * abs(i - 11) / 11), .27, g0 if (i + r) % 2 else w0, w1, 2 if (i + r) % 2 else 1, .04 + .03 * (1 - r), .26 - .06 * r) for r in range(2) for i in range(23) for a in [PI + (i / 22 - .5) * 2.1 + r * .05]], 6, .05, .2, cape); x.out(P, 'feath', .6, .5)
    x = Ext(s, ME, 2); L = []
    for sg in (1, -1):
        e, w_ = Y['farmL'] * np.array([sg, 1, 1]), Y['handL'] * np.array([sg, 1, 1]); ax = nrm(w_ - e); t, b, _ = frame(ax)
        for r_ in range(2):
            for i in range(15): a = i / 15 * 6.283 + r_ * .2; d = t * math.cos(a) + b * math.sin(a); L.append((e + (w_ - e) * (.20 + .09 * r_) + d * .06, -ax, .34, .13, w0, w1, r_, .02, .10))
    x.plumes(L, 3, .10, 0.); x.out(P, 'feath', .6, .5)
    x = Ext(s, ME, 3); x.plumes([((sg * .140 + .075 * math.sin(a), .415 + .014 * (i % 2), .030 + .080 * math.cos(a)), (0, 1, 0), .30 + .06 * rng.random(), .14, w0, w1, i % 2, .02, .12) for sg in (1, -1) for i in range(26) for a in [i / 26 * 6.283]], 3, .10, 0.); x.out(P, 'feath', .6, .5)
    x = Ext(s, ME, 1); q, m = x.on((0, 1.385, .16)); J, W = x.w(q)
    for i in range(6): a = i / 6 * 6.283; crystal(x.g, q + m * .05, nrm(np.array([math.cos(a), math.sin(a), 0]) + m * .15), .12, .020, J, W, rng)
    crystal(x.g, q + m * .05, m, .09, .030, J, W, rng); x.out(P, 'gem', shade_=False)
# ---------------------------------------------------------------- 7 온철: 별밤 외투
def whale(s):
    basics(s); m = s.mat; m('star', [.012, .017, .060], [.007, .010, .036], .62, 0., 8, [.05, .07, .20], .3, -1.); m('pearl', [.62, .62, .70], [.44, .47, .60], .20, .15, 3, [.92, .92, .96], .5, 0.); m('gold', [.80, .56, .25], [.60, .39, .15], .26, 1., 2, [.98, .82, .5], .5, 0.); m('p1', [.78, .34, .40], None, .7); m('p2', [.16, .36, .10], None, .7); m('p3', [.74, .27, .035], None, .7); m('p4', [.74, .80, .86], None, .7); m('night', [.022, .027, .052], [.013, .017, .034], .8)
    s.add(1, 0, .95, 1.455, 'night', off=.013, pat=1, p1=.004, p2=3, p3=0, sleeve=1.15, sm=.9); s.add(1, 0, .95, 1.440, 'star', off=.023, pat=1, p1=.0045, p2=2., p3=0, sleeve=1.02, vd=.18, vw=.50, sm=.92, trim=.011, tm='gold', thk=.0022)
    s.add(1, 0, 1.120, 1.350, 'pearl', a0=0, aw=1.02, off=.034, th=.006, sm=1., sleeve=0, hole=.085, rc=.05, bulge=.007, trim=.007, tm='gold', thk=.002, pat=13, p1=.0038, p2=.046, tilt1=-.02)
    s.add(1, 4, 1.400, 1.505, 'star', th=.006, a0=PI, aw=2.35, bev=.004, trim=.009, tm='gold', thk=.002, sk=dict(y=1.505, r=.128, fl=-.34, p=1., ex=1.05, z=.012, n=1, d=0), sm=1, rc=.03)
    for i, (a, b, o) in enumerate(((.26, .60, .028), (.04, .40, .037), (-.24, .20, .047))): s.add(1, 1, a, b, 'pearl', a0=-.02, aw=1.35, off=o, th=.006, fl=.022, fp=1.8, rc=.03, bulge=.004, trim=.007, tm='gold', thk=.002, sm=1., bone='uarmL' if i < 2 else None, pat=3, p1=.0024, p2=.034, p3=0)
    s.add(1, 0, 1.030, 1.082, 'night', off=.036, th=.007, sm=.95, sleeve=0, trim=.008, tm='gold', thk=.002); s.ell(1, (0, 1.056, .182), (.034, .034, .010), 'gold', mid=1); s.ell(1, (0, 1.056, .190), (.022, .022, .009), 'pearl', mid=1)
    sk = dict(y=1.05, r=.121, fl=.255, p=.62, ex=1.29, z=.034, n=9, d=.014)
    s.add(1, 4, .40, 1.05, 'star', th=.0065, a0=PI, aw=2.55, bev=.004, trim=.010, tm='gold', thk=.002, sk=sk, pat=1, p1=.002, p2=1.6, p3=0)
    for i, c in enumerate(('p1', 'p2', 'p3', 'p4')): s.add(1, 4, .424 + i * .015, .437 + i * .015, c, th=.0100, a0=PI, aw=2.51, bev=.002, sk=sk)
    s.add(2, 1, 1.02, 1.92, 'night', off=.0135, fl=.015, fp=-3.2, trim=.006, tm='night', thk=.0022, sm=.85, pat=1, p1=.002, p2=5, p3=1); s.add(2, 1, 1.05, 1.82, 'pearl', a0=0, aw=1.70, off=.022, th=.006, sm=1., fl=.020, fp=-1.7, rc=.03, bulge=.003, trim=.008, tm='gold', thk=.002, pat=13, p1=.0036, p2=.060)
    trousers(s, 'night', .016); s.add(3, 2, .86, 1.13, 'pearl', a0=0, aw=.92, off=.031, th=.0065, rc=.055, bulge=.018, trim=.0075, tm='gold', thk=.002, sm=1., pat=13, p1=.0036, p2=.05); s.add(3, 2, 1.12, 1.88, 'pearl', a0=0, aw=1.65, off=.025, th=.006, rc=.03, bulge=.005, trim=.008, tm='gold', thk=.002, sm=1., pat=13, p1=.0036, p2=.075); boots(s, 'night', 'gold', 1.50, 'gold'); s.ell(3, (.180, .036, .150), (.047, .033, .062), 'pearl', bone='toeL')
    s.add(0, 3, .36, .48, 'gold', off=.0115, th=.004, bev=.003, tilt0=.06, tilt1=.06); s.ell(0, (0, 1.682, .148), (.013, .020, .008), 'pearl', mid=1)
def whale_x(P, s, ME, occ):
    rng = np.random.default_rng(10); x = Ext(s, ME, 0); J, W = H.BI['head'], (1, 0, 0, 0)
    for i in range(9): a = (i - 4) * .30; h = .40 - .055 * abs(i - 4); q, m = x.on((.105 * math.sin(a), 1.650 + .008 * math.cos(a), .04 + .12 * math.cos(a))); crystal(x.g, q + np.array([0, .02, 0]), nrm(np.array([math.sin(a) * .42, 1, math.cos(a) * .30])), h, .042, J, W, rng)
    x.out(P, 'gem', shade_=False); x = Ext(s, ME, 1)
    for sg, k in ((1, 1.), (-1, .7)):
        q, m = x.on((sg * .232, 1.425, .0)); J, W = x.w(q); cluster(x.g, q - m * .02, nrm(m + np.array([sg * .35, .35, -.25])), .62 * k, 7 if sg > 0 else 5, J, W, rng, .55)
    q, m = x.on((0, 1.30, .18)); J, W = x.w(q); crystal(x.g, q, m, .10, .060, J, W, rng); x.out(P, 'gem', shade_=False); x = Ext(s, ME, 2)
    for sg in (1, -1): e, w_ = s.man.J['farmL'] * np.array([sg, 1, 1]), s.man.J['handL'] * np.array([sg, 1, 1]); q, m = x.on(e + (w_ - e) * .25 + np.array([sg * .05, .05, -.02])); J, W = x.w(q); cluster(x.g, q - m * .01, nrm(m - nrm(w_ - e) * .6), .26, 4, J, W, rng, .5)
    x.out(P, 'gem', shade_=False)
# ================================================================ 마을 사람
def cuffs(s, c, trim, a=.95, b=1.86, off=.020, fl=.030): s.add(1, 1, a, b, c, off=off, th=.0055, fl=fl, fp=2.2, sm=.7, pat=1, p1=.004, p2=3., p3=1, trim=.011, tm=trim, thk=.0018)
def slip(s, c='leather'): boots(s, c, 'dark', 1.86, 'dark', .016)
def longskirt(s, c, y0, y1=1.05, n=11, d=.016, r=.119, fl=.235, hem=None, hw=.022, aw=9., a0=PI, off=0., pat=1, **q): s.add(1, 4, y0, y1, c, th=.0065, a0=a0, aw=aw, bev=.004, sk=dict(y=y1, r=r + off, fl=fl, p=.62, ex=1.29, z=.034, n=n, d=d), pat=pat, p1=.0022, p2=1.6, p3=0, trim=hw if hem else 0, tm=hem, thk=.0018, **q)
def elder(s):
    basics(s); m = s.mat; m('moss', [.115, .150, .052], [.070, .100, .034], .88); m('cream', [.66, .59, .46], [.54, .46, .34], .9); m('gold', [.80, .56, .25], [.60, .39, .15], .3, 1., 2, [.98, .82, .5], .5, 0.); m('olive', [.27, .27, .11], [.19, .20, .07], .9)
    s.add(1, 0, .95, 1.455, 'cream', off=.012, pat=1, p1=.004, p2=2.8, p3=0, sleeve=1.92, vd=.05, vw=.4, sm=.85); s.add(1, 0, .95, 1.445, 'moss', off=.020, pat=1, p1=.0045, p2=2.2, p3=0, sleeve=1.0, vd=.17, vw=.40, sm=.9, trim=.020, tm='cream', thk=.0022); cuffs(s, 'moss', 'gold', .92, 1.80, .024, .034)
    longskirt(s, 'cream', .20, n=12, d=.013, fl=.195); longskirt(s, 'moss', .34, n=12, d=.013, aw=2.80, off=.013, fl=.225, hem='gold'); s.add(1, 0, 1.040, 1.110, 'olive', off=.037, th=.007, sm=.95, sleeve=0, trim=.010, tm='gold', thk=.0018); s.ell(1, (.020, 1.072, .178), (.022, .022, .010), 'gold', mid=1); s.cone(1, (.022, 1.050, .186), (.030, .900, .205), .0035, .0035, 'dye', mid=1); s.cone(1, (.030, .900, .205), (.033, .830, .210), .010, .017, 'dye', mid=1, pat=6, p1=.003, p2=.012); s.ell(1, (.030, .905, .205), (.011, .013, .011), 'gold', mid=1)
    s.add(2, 1, 1.70, 1.93, 'cream', off=.012, th=.004, sm=.9, trim=.006, tm='olive', thk=.0015); trousers(s, 'cream', .012); slip(s, 'leather'); s.add(0, 3, .30, .37, 'gold', off=.0125, th=.0035, bev=.002, tilt0=.06, tilt1=.06)
def elder_x(P, s, ME, occ):
    rng = np.random.default_rng(21); x = Ext(s, ME, 1); f = collar(x, s.my(1.42), .098, 1.40, -.002); cs = ([.10, .20, .045], [.20, .28, .06], [.34, .32, .08], [.52, .40, .10])
    for row, (k, n, L) in enumerate(((1.25, 34, .50), (.88, 32, .46), (.52, 28, .40), (.20, 22, .34))):
        for i in range(n): a = PI + (i / (n - 1) - .5) * 5.2 + rng.normal() * .03; q, m, d = f(a, k + rng.normal() * .04); J, W = x.w(q); c = np.array(cs[int(rng.integers(4))]) * (.8 + .4 * rng.random()); leaf(x.g, q + m * (.05 + .035 * (3 - row)), nrm(d + m * .12 + np.array([0, -.2, 0]) + rng.normal(size=3) * .10), m, L * (.85 + .3 * rng.random()), .20, c, J, W, rng, curl=.5, sway=.05)
    x.out(P, 'leaf', .6, .5)
def smith(s):
    basics(s); m = s.mat; m('hide', [.150, .075, .036], [.075, .036, .018], .5, kind=1, wear=[.42, .27, .15], wk=.6, dirt=.5); m('shirt', [.30, .26, .20], [.21, .18, .14], .92); m('burnt', [.060, .040, .030], [.030, .020, .016], .6, kind=1, wear=[.22, .15, .10], wk=.5); m('ember', [.30, .055, .028], [.20, .035, .02], .88)
    s.add(1, 0, .93, 1.450, 'shirt', off=.013, pat=1, p1=.0060, p2=2.6, p3=0, sleeve=1.20, vd=.10, vw=.5, sm=.85); s.add(1, 0, 1.0, 1.36, 'hide', a0=0, aw=1.10, off=.025, th=.0055, sleeve=0, hole=.085, rc=.05, trim=.010, tm='burnt', thk=.002, stitch=.005, grain=.001, sm=.95); s.add(1, 4, .46, 1.08, 'hide', th=.0060, a0=0, aw=1.15, bev=.004, rc=.05, sk=dict(y=1.08, r=.124, fl=.155, p=.62, ex=1.27, z=.034, n=5, d=.007), trim=.010, tm='burnt', thk=.002, stitch=.005, grain=.001)
    for sg in (1, -1): s.add(1, 5, mat='burnt', off=.027, th=.0045, sm=.8, sleeve=-1, ribbon=((.92, -.30 * sg, 0), .020, (.075 * sg, 1.33, 0), 1.10, 1.45))
    s.add(1, 0, 1.030, 1.092, 'burnt', off=.036, th=.007, sm=.95, sleeve=0, trim=.006, tm='leather', stitch=.004); s.ell(1, (0, 1.060, .184), (.030, .028, .007), 'steel', box=.005, mid=1); s.ell(1, (0, 1.060, .189), (.018, .016, .007), 'burnt', box=.003, mid=1)
    s.ell(1, (-.165, .985, .060), (.022, .055, .045), 'leather', rot=(0, -.25, 0), box=.012, mid=1); s.cone(1, (.178, 1.050, .030), (.190, .850, .045), .0095, .0105, 'wrap', mid=1); s.cone(1, (.172, 1.062, .075), (.176, 1.062, -.020), .019, .019, 'steel', mid=1)
    s.add(1, 1, -.10, .34, 'hide', a0=-.04, aw=1.15, off=.030, th=.0055, fl=.012, fp=1.6, rc=.04, trim=.008, tm='burnt', thk=.002, stitch=.004, side=1, sm=.95); s.add(2, 1, 1.02, 1.93, 'burnt', off=.0135, fl=.015, fp=-3.2, trim=.006, tm='burnt', thk=.002, sm=.85, pat=1, p1=.002, p2=5, p3=1); s.add(2, 1, 1.02, 1.62, 'hide', off=.022, th=.006, fl=.022, fp=-1.8, trim=.009, tm='burnt', thk=.002, stitch=.005, grain=.001, sm=.95); s.add(2, 1, 1.36, 1.44, 'burnt', off=.028, th=.004, sm=.95)
    trousers(s, 'pants', .017); s.add(3, 2, .86, 1.13, 'hide', a0=0, aw=.92, off=.030, th=.0055, rc=.045, bulge=.010, trim=.007, tm='burnt', thk=.002, stitch=.004, sm=1.); boots(s, 'burnt', 'leather', 1.45); s.ell(3, (0, 0, 0), (.001, .001, .001), 'steel')
    s.add(0, 3, .26, 1.05, 'ember', off=.0125, th=.0050, sm=1, bev=.004, tilt0=.10, pat=1, p1=.0028, p2=3.4, p3=1, trim=.006, tm='ember', thk=.0015); s.ell(0, (0, 1.628, -.090), (.020, .016, .015), 'ember', mid=1, k=.006); s.cone(0, (.008, 1.620, -.094), (.040, 1.560, -.112), .010, .014, 'ember', mid=1, k=.006); s.cone(0, (-.008, 1.620, -.094), (-.026, 1.545, -.108), .010, .013, 'ember', mid=1, k=.006); s.rows.pop([i for i, r in enumerate(s.rows) if r[0] == 9 and r[21] == 3][0])
def cook(s):
    basics(s); m = s.mat; m('rose', [.74, .32, .34], [.60, .22, .25], .86); m('white', [.80, .78, .73], [.68, .65, .59], .88); m('red', [.46, .035, .030], [.32, .022, .02], .84); m('blush', [.72, .46, .40], [.60, .35, .31], .88)
    s.add(1, 0, .95, 1.450, 'white', off=.012, pat=1, p1=.004, p2=2.8, p3=0, sleeve=1.0, vd=.05, vw=.4, sm=.85); s.add(1, 0, 1.0, 1.440, 'rose', off=.0185, pat=1, p1=.0045, p2=2.4, p3=0, sleeve=1.52, vd=.15, vw=.38, sm=.9, trim=.018, tm='white', thk=.002)
    s.add(2, 1, 1.44, 1.93, 'white', off=.0135, sm=.9, pat=1, p1=.002, p2=4, p3=1); s.add(2, 1, 1.40, 1.56, 'white', off=.028, th=.0075, sm=.9, bev=.006, trim=.005, tm='rose', thk=.001)
    longskirt(s, 'rose', .30, n=12, d=.013, fl=.215, hem='red'); s.add(1, 0, 1.055, 1.345, 'white', a0=0, aw=.92, off=.0335, th=.0055, sleeve=0, hole=.085, rc=.03, trim=.008, tm='blush', thk=.0015, stitch=.004, sm=.95, pat=1, p1=.0025, p2=2.2, p3=0); longskirt(s, 'white', .42, 1.05, 12, .013, .119, .250, 'blush', .010, 1.18, 0., .019)
    s.add(1, 0, 1.046, 1.092, 'white', off=.036, th=.007, sm=.95, sleeve=0); [s.ell(1, (sg * .050, 1.088, -.105), (.050, .026, .016), 'white', rot=(0, sg * .3, sg * .30), mid=1, k=.008, pat=1, p1=.003, p2=5, p3=0) for sg in (1, -1)]; s.ell(1, (0, 1.080, -.110), (.018, .017, .016), 'white', mid=1, k=.006); [s.cone(1, (sg * .010, 1.075, -.112), (sg * .055, .845, -.185), .011, .018, 'white', mid=1, k=.008) for sg in (1, -1)]
    s.add(1, 4, 1.405, 1.500, 'red', th=.014, bev=.012, sm=1, sk=dict(y=1.500, r=.066, fl=.42, p=1., ex=1.06, z=.030, n=5, d=.008), pat=1, p1=.006, p2=3.4, p3=1); s.ell(1, (0, 1.412, .125), (.020, .017, .014), 'red', mid=1, k=.008); [s.cone(1, (sg * .006, 1.405, .130), (sg * .034, 1.335, .150), .010, .015, 'red', mid=1, k=.008) for sg in (1, -1)]
    trousers(s, 'white', .012); boots(s, 'leather', 'dark', 1.60)
    s.add(0, 3, .36, .74, 'white', off=.0145, th=.0055, sm=1, bev=.004, tilt0=.10, tilt1=.10, trim=.005, tm='blush', thk=.001); s.ell(0, (0, 1.772, .020), (.122, .070, .120), 'white', mid=1, k=.016, pat=6, p1=.010, p2=.060); s.ell(0, (.042, 1.812, .028), (.078, .046, .080), 'white', mid=1, k=.03); s.ell(0, (-.045, 1.806, -.004), (.074, .046, .078), 'white', mid=1, k=.03); s.ell(0, (0, 1.722, .034), (.094, .050, .106), 'white', mid=1, k=.02)
def shop(s):
    basics(s); m = s.mat; m('violet', [.165, .070, .240], [.105, .042, .160], .86); m('lilac', [.52, .42, .62], [.42, .32, .52], .88); m('plum', [.060, .026, .085], [.036, .015, .052], .82); m('gold', [.80, .56, .25], [.60, .39, .15], .28, 1., 2, [.98, .82, .5], .5, 0.)
    s.add(1, 0, .95, 1.452, 'lilac', off=.012, pat=1, p1=.0050, p2=2.8, p3=0, sleeve=1.0, vd=.07, vw=.45, sm=.85); cuffs(s, 'lilac', 'gold', .85, 1.84, .015, .040); s.add(1, 0, 1.0, 1.425, 'violet', off=.021, pat=1, p1=.003, p2=2.4, p3=0, sleeve=.16, vd=.20, vw=.55, sm=.92, trim=.013, tm='gold', thk=.002)
    longskirt(s, 'plum', .22, n=13, d=.013, fl=.205, hem='gold', hw=.014); longskirt(s, 'violet', .44, n=13, d=.013, aw=2.45, off=.012, fl=.230, hem='gold', hw=.016); longskirt(s, 'lilac', .74, 1.05, 13, .013, .119, .250, 'gold', .010, .62, 0., .020)
    s.add(1, 0, 1.040, 1.106, 'leather', off=.037, th=.007, sm=.95, sleeve=0, trim=.007, tm='gold', thk=.0018); s.ell(1, (0, 1.073, .184), (.026, .026, .009), 'gold', mid=1)
    for i, (x, z, c) in enumerate(((.165, .070, 'leather'), (-.165, .070, 'plum'), (.150, -.070, 'plum'), (-.150, -.070, 'leather'))): s.ell(1, (x, .985, z), (.024, .042, .040), c, rot=(0, .3 * (1 if x * z > 0 else -1), 0), box=.013, mid=1); s.ell(1, (x * 1.05, 1.008, z * 1.05), (.024, .022, .043), 'leather' if c == 'plum' else 'plum', rot=(0, .3 * (1 if x * z > 0 else -1), 0), box=.011, mid=1); s.ell(1, (x * 1.20, .992, z * 1.12), (.0065, .0065, .0065), 'gold', mid=1)
    for i in range(7): a = (i - 3) * .30; x, z = .185 * math.sin(a) * 1.25, .034 + .160 * math.cos(a); s.ell(1, (x, .958 - .016 * (i % 2), z + .018), (.0145, .0155, .0145), 'gold', mid=1); s.cone(1, (x, 1.030, z), (x, .970 - .016 * (i % 2), z + .018), .0022, .0022, 'gold', mid=1)
    s.add(1, 4, 1.235, 1.462, 'violet', th=.0075, bev=.005, sm=1, sk=dict(y=1.462, r=.090, fl=.30, p=.80, ex=1.36, z=.010, n=9, d=.010), pat=1, p1=.0030, p2=2., p3=0, trim=.013, tm='gold', thk=.002, a0=PI, aw=2.80, rc=.04); s.ell(1, (0, 1.445, -.075), (.110, .062, .070), 'violet', mid=1, k=.03, pat=1, p1=.008, p2=4., p3=1); s.ell(1, (0, 1.485, -.045), (.075, .035, .050), 'plum', mid=1, k=.012); s.ell(1, (0, 1.425, .115), (.020, .020, .010), 'gold', mid=1); [s.cone(1, (sg * .045, 1.440, .100), (sg * .008, 1.425, .117), .0050, .0050, 'gold', mid=1) for sg in (1, -1)]
    s.add(2, 1, 1.72, 1.93, 'plum', off=.0125, th=.004, sm=.9, trim=.006, tm='gold', thk=.0015); trousers(s, 'plum', .012); boots(s, 'dark', 'gold', 1.55, 'gold'); s.add(0, 3, .34, .41, 'gold', off=.0125, th=.0035, bev=.002, tilt0=.06, tilt1=.06)
    for sg in (1, -1): s.ell(0, (.098, 1.650, .060), (.013, .014, .013), 'gold', side=sg); s.ell(0, (.099, 1.622, .062), (.010, .011, .010), 'gold', side=sg); s.cone(0, (.098, 1.664, .058), (.099, 1.615, .062), .0020, .0020, 'dye', side=sg)
def gem(s):
    basics(s); m = s.mat; m('frost', [.52, .66, .74], [.40, .54, .64], .82); m('aqua', [.075, .260, .290], [.045, .180, .210], .84); m('white', [.78, .79, .80], [.66, .68, .70], .86); m('silver', [.74, .76, .80], [.52, .55, .60], .24, 1., 2, [.96, .97, .99], .5, 0.); m('navy', [.040, .062, .110], [.024, .038, .072], .86)
    s.add(1, 0, .95, 1.452, 'white', off=.012, pat=1, p1=.0045, p2=2.8, p3=0, sleeve=1.0, vd=.05, vw=.4, sm=.85); s.add(1, 0, .95, 1.440, 'frost', off=.020, pat=1, p1=.0040, p2=2.2, p3=0, sleeve=1.60, vd=.21, vw=.45, sm=.92, trim=.014, tm='aqua', thk=.002); s.add(1, 1, 1.46, 1.70, 'aqua', off=.024, th=.006, fl=.010, fp=1.6, sm=.9, trim=.006, tm='silver', thk=.0015)
    longskirt(s, 'frost', .50, n=9, aw=2.78, d=.011, off=.004, fl=.175, hem='aqua', hw=.018); longskirt(s, 'navy', .62, n=9, d=.008, off=-.006, fl=.140); s.add(1, 0, 1.036, 1.094, 'navy', off=.034, th=.007, sm=.95, sleeve=0, trim=.006, tm='silver', thk=.0016); s.ell(1, (0, 1.065, .180), (.026, .024, .008), 'silver', box=.004, mid=1)
    [s.ell(1, (-.040, y, .150 + dz), (.0085, .0085, .005), 'silver', mid=1) for y, dz in ((1.20, .0), (1.15, .0), (1.25, .004))] if 0 else None
    for i, x in enumerate((.150, .170, -.160)): s.cone(1, (x, 1.060, .085 - .05 * i), (x * 1.08, .955, .095 - .05 * i), .0075, .0045 if i % 2 else .0100, ['wrap', 'silver', 'leather'][i], mid=1)
    s.ell(1, (-.155, .990, .062), (.022, .044, .042), 'leather', rot=(0, -.25, 0), box=.013, mid=1); s.add(1, 4, 1.400, 1.500, 'aqua', th=.0135, bev=.011, sm=1, sk=dict(y=1.500, r=.066, fl=.42, p=1., ex=1.06, z=.030, n=5, d=.008), pat=1, p1=.006, p2=3.4, p3=1); s.ell(1, (0, 1.385, .140), (.016, .018, .008), 'silver', mid=1)
    s.add(2, 1, 1.52, 1.93, 'white', off=.0125, th=.005, sm=.9, trim=.006, tm='silver', thk=.0012); trousers(s, 'navy', .012); boots(s, 'dark', 'silver', 1.40, 'silver')
    e = s.man.J['eyeL']; s.gx = e
    for sg in (1, -1): s.cone(0, (.034, 1.640, .128), (.034, 1.640, .129), .0005, .0005, 'silver', side=sg)
    s.add(0, 3, .40, .46, 'silver', off=.0120, th=.0030, bev=.002, tilt0=.06, tilt1=.06)
def gem_x(P, s, ME, occ):
    rng = np.random.default_rng(22); x = Ext(s, ME, 0); J, W = H.BI['head'], (1, 0, 0, 0); G2 = x.g; R = [.022, .0205]; col = [.55, .58, .64]
    for sg in (1, -1):
        c = s.man.J['eyeL'] * np.array([sg, 1, 1]) + np.array([sg * .001, -.002, .0215]); an = np.linspace(0, 2 * PI, 25); cv = lambda px: -.055 * ((px - c[0]) * sg) ** 1 * .22
        tube(G2, np.stack([c[0] + R[0] * np.cos(an), c[1] + R[1] * np.sin(an), c[2] + np.array([cv(c[0] + R[0] * math.cos(a)) for a in an])], 1) * S, np.full(25, .0011 * S), col, J, W, 6)
        o = c + np.array([sg * R[0], .004, -.0008]); er = np.array([sg * (s.man.hd[1][0] + .004), c[1] + .004, s.man.hd[0][2] - .010]); tube(G2, np.array([o, o + np.array([sg * .006, .001, -.004]), er, er + np.array([-.002 * sg, -.022, -.018])]) * S, np.full(4, .0011 * S), col, J, W, 6)
    c = s.man.J['eyeL']; tube(G2, np.array([[c[0] - R[0], c[1] + .001, c[2] + .0215], [0, c[1] + .006, c[2] + .0255], [-c[0] + R[0], c[1] + .001, c[2] + .0215]]) * S, np.full(3, .0012 * S), col, J, W, 6); x.out(P, 'wire', shade_=False)
    x = Ext(s, ME, 1); q, m = x.on(s.mp((0, 1.360, .150))); Jq, Wq = x.w(q); crystal(x.g, q + m * .06 + np.array([0, .05, 0]), nrm(np.array([0, -1, .1])), .22, .045, Jq, Wq, rng); [crystal(x.g, q + m * .05 + np.array([sg * .07, .07, 0]), nrm(np.array([sg * .3, -1, .1])), .13, .026, Jq, Wq, rng) for sg in (1, -1)]
    x.out(P, 'gem', shade_=False)
SETS = dict(start=(start, start_x), iron=(iron, iron_x), snail=(snail, snail_x), turtle=(turtle, turtle_x), hedge=(hedge, hedge_x), owl=(owl, owl_x), whale=(whale, whale_x), elder=(elder, elder_x, ('elder',)), smith=(smith, None, ('smith',)), cook=(cook, None, ('cook',)), shop=(shop, None, ('shop',)), gem=(gem, gem_x, ('gem',)))
if __name__ == '__main__':
    n = sys.argv[1]; res = int(sys.argv[2]) if len(sys.argv) > 2 else 1024; h = float(sys.argv[3]) if len(sys.argv) > 3 else .026; ps = tuple(int(c) for c in sys.argv[4]) if len(sys.argv) > 4 else (0, 1, 2, 3); f, x = SETS[n][:2]; who = SETS[n][2] if len(SETS[n]) > 2 else ('f', 'm'); st = Suit(Manikin(who)); f(st); build(n, st, x, res, h, tris=(2600, 15000 if len(SETS[n]) > 2 else 7000, 2400, 6000), parts=ps)
