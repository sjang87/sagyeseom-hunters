"""꽃등팽이"""
import sys, math, numpy as np
from sculpt import *
from parts import *
from PIL import Image
K = Clay(); B = K.bone
B('root', None, (0, 0, 0)); B('hip', 'root', (0, .9, .1)); B('shell', 'hip', (0, 1.9, -.2)); B('tree', 'shell', (.02, 4.62, -.62)); B('neck1', 'hip', (0, 1.1, 1.15)); B('neck2', 'neck1', (0, 1.30, 2.05)); B('head', 'neck2', (0, 1.60, 2.75)); B('lip', 'head', (0, 1.42, 3.6))
EX, EY, EZ, ER = .76, 3.50, 3.80, .25
for s, n in ((1, 'L'), (-1, 'R')): B('eyeA' + n, 'head', (.30 * s, 2.1, 3.12)); B('eyeB' + n, 'eyeA' + n, (.47 * s, 2.72, 3.32)); B('eyeC' + n, 'eyeB' + n, (.68 * s, 3.36, 3.62)); B('feel' + n, 'head', (.32 * s, 1.36, 3.85))
B('tail1', 'hip', (0, .85, -1.0)); B('tail2', 'tail1', (0, .62, -2.0)); B('tail3', 'tail2', (0, .42, -2.9)); B('tail4', 'tail3', (0, .30, -3.6)); B('stem1', 'tail4', (0, .60, -4.15)); B('stem2', 'stem1', (0, 1.25, -4.50)); B('leafL', 'stem2', (.05, 1.90, -4.52)); B('leafR', 'stem2', (-.05, 1.90, -4.52))
K.chain([(0, .30, -3.6), (0, .42, -2.9), (0, .62, -2.0), (0, .85, -1.0), (0, 1.05, .2), (0, 1.15, 1.2), (0, 1.32, 2.05), (0, 1.62, 2.75), (0, 1.80, 3.10)], [.15, .30, .50, .78, .98, .95, .80, .68, .60], ['tail3', 'tail2', 'tail1', 'hip', 'hip', 'neck1', 'neck2', 'head'], .3)
K.ell((0, .46, -.9), (1.04, .52, 2.6), 'hip', k=.40); K.ell((0, .48, 1.35), (.98, .50, 1.62), 'neck1', k=.40); K.ell((0, .30, -2.6), (.52, .30, 1.2), 'tail2', k=.3)
K.ell((0, .11, -1.2), (1.42, .14, 2.45), 'hip', k=.34); K.ell((0, .11, 1.0), (1.40, .15, 1.9), 'neck1', k=.34); K.ell((0, .12, 2.2), (1.02, .14, 1.0), 'neck1', k=.32); K.ell((0, .10, -2.9), (.78, .11, 1.15), 'tail2', k=.25)
K.ell((0, 1.80, 3.02), (.68, .60, .74), 'head', (.1, 0, 0), .22); K.ell((0, 1.52, 3.60), (.50, .36, .44), 'lip', (.2, 0, 0), .2); K.ell((0, 1.17, 3.42), (.40, .24, .46), 'lip', (-.12, 0, 0), .14)
for s in (1, -1):
    n = 'L' if s > 0 else 'R'; K.ell((.20 * s, 1.40, 3.93), (.225, .165, .16), 'lip', (0, 0, .25 * s), .07); K.ell((.46 * s, 1.60, 3.28), (.28, .30, .38), 'head', k=.2); K.ell((.33 * s, 2.12, 3.18), (.27, .22, .28), 'head', k=.16)
    K.chain([(.30 * s, 2.10, 3.12), (.47 * s, 2.72, 3.32), (.66 * s, 3.28, 3.58)], [.22, .125, .15], ['eyeA' + n, 'eyeB' + n], .14, 1); K.ell((.72 * s, 3.45, 3.68), (.245, .25, .235), 'eyeC' + n, k=.10, mat=1)
    K.chain([(.28 * s, 1.40, 3.80), (.43 * s, 1.18, 4.08), (.53 * s, 1.10, 4.30)], [.105, .066, .046], 'feel' + n, .09, 1); K.ell((.54 * s, 1.09, 4.33), (.068, .068, .068), 'feel' + n, k=.04, mat=1)
for a, b in (((-.40, 1.36, 3.66), (-.17, 1.235, 4.0)), ((-.17, 1.235, 4.0), (.17, 1.235, 4.0)), ((.17, 1.235, 4.0), (.40, 1.36, 3.66))): K.dig(a, b, .036, .036, .055)
K.chain([(0, .30, -3.55), (0, .56, -4.12), (0, 1.25, -4.50), (0, 1.96, -4.52)], [.16, .125, .10, .09], ['tail4', 'stem1', 'stem2'], .12, 2)
for s, n in ((1, 'L'), (-1, 'R')):
    for i in range(9): t = i / 8; w = math.sin(math.pi * min(1, .12 + t * .86)) ** .75; K.ell((s * (.08 + 1.36 * t), 1.98 + .56 * math.sin(t * 2.0) - .30 * t * t, -4.52 - .20 * t), (.18, .036, .54 * w + .03), 'leaf' + n, (0, 0, s * (.62 - 1.45 * t)), .10, 2)
K.ell((0, 2.10, -4.50), (.17, .26, .17), 'stem2', k=.05, mat=3)
for i in range(18): a = i / 18 * 2 * math.pi; b = (i + 1) / 18 * 2 * math.pi; f = lambda a: (.98 * math.sin(a), 1.62 + .50 * math.cos(a), .92 - .48 * math.cos(a)); K.cone(f(a), f(b), .15, .15, 'hip', .22, 0)
T = K.table()
RT = euler(.10, 0, -.20); C0 = (0.03, 2.75, -.50); G, RHO, A0, XA, WX, PH0 = 2.25, 1.76, .90, .62, 1.20, math.radians(-36)
R00, R01, R02, R10, R11, R12, R20, R21, R22 = [float(v) for v in RT.T.ravel()]
@njit(fastmath=True, cache=True)
def shell(x, y, z):
    px, py, pz = x - C0[0], y - C0[1], z - C0[2]; u = R00 * px + R01 * py + R02 * pz; v = R10 * px + R11 * py + R12 * pz; w = R20 * px + R21 * py + R22 * pz
    r = math.sqrt(v * v + w * w); ph = math.atan2(v, w); f = (ph - PH0) / 6.283185307; f -= math.floor(f); d = 1e3; bs = 0.; ba = 1.; bp = 0.; dm = 1e3
    for n in range(5):
        s = f + n; g = G ** -s; rho = RHO * g; a = A0 * g * (1 + .13 * math.exp(-s * 16)); xo = XA * (1 - g); q = (u - xo) / WX; e = math.sqrt((r - rho) ** 2 + q * q); di = (e - a) * .92
        if di < dm: dm = di; bs = s; ba = a; bp = math.atan2(q, r - rho)
        d = di if d > 900 else smin(d, di, .05 * g + .015)
    if f > .6:  # 입구 끝을 둥글게
        dl = (1 - f) * 6.283185; h = r * math.sin(min(dl, 1.5)); a = A0 * 1.13; e = math.sqrt((r - RHO) ** 2 + (u / WX) ** 2) - a; di = math.sqrt(max(e, 0.) ** 2 + h * h) - .03 if e > 0 or h > .03 else h - .03
        if di < dm: dm = di; bs = 0.; ba = a; bp = math.atan2(u / WX, r - RHO)
        d = min(d, di)
    return d, bs, bp, ba
@njit(fastmath=True, cache=True)
def moss(x, y, z, ny, s):
    n = fbm(x * .9, y * .9, z * .9, 4, 31); m = fbm(x * 3.1, y * 3.1, z * 3.1, 3, 35); return sst(-.02, .42, (y - 3.05) * .42 + n * 1.15 + m * .45 + ny * .32)
@njit(fastmath=True, cache=True)
def shdisp(x, y, z, s, ps, a, d, lod):
    g = math.sin(s * 6.283 * 9 + 1.5 * gn(ps * 1.2, s * 3, 0., 5)); h = .030 * a * sst(.1, 1., g)
    ln = s * 6.283 * 34 + 1.2 * gn(ps * 2.2, s * 9, 3., 6); h += .010 * a * math.sin(ln); c1 = wor(x * 1.15, y * 1.15, z * 1.15, 90); h -= .016 * sst(.05, .0, c1[1] - c1[0]) * sst(.72, .86, c1[2])
    m = moss(x, y, z, 0., s); lm = fbm(x * 5.2, y * 5.2, z * 5.2, 3, 41); h = mix(h, .030 + .055 * (lm + .3), m * .92)
    if lod > 0:
        h += (1 - m) * (.0022 * math.sin(s * 6.283 * 170 + 3 * gn(ps * 6, s * 30, 1., 8)) + .0045 * fbm(x * 9, y * 9, z * 9, 3, 44))
    if lod > 1:
        w1, w2, _ = wor(x * 38, y * 38, z * 38, 46); h += m * (.006 * (.6 - w1) + .010 * fbm(x * 21, y * 21, z * 21, 3, 47)) + (1 - m) * .0007 * gn(x * 90, y * 90, z * 90, 48)
    return h
@njit(fastmath=True, cache=True)
def skdisp(x, y, z, mat, lod):
    if mat == 2:
        return (.004 * math.sin(x * 40 + 3 * gn(x * 3, y * 3, z * 3, 3)) * 0. + (.0035 * gn(x * 25, y * 25, z * 25, 9) if lod > 0 else 0.))
    if mat == 3: return .012 * math.sin(math.atan2(x, z + 4.5) * 5 + (y - 2.) * 7) * sst(1.86, 2.0, y)
    hd = sst(1.9, 3.0, z); ft = sst(.50, .10, y); a = math.atan2(x, z * .42 + .1); e = (1. - .45 * hd) if mat == 0 else .30
    h = (.050 * ft * math.sin(a * 27 + 3 * gn(x * .8, 0., z * .8, 4)) + .02 * ft * math.sin(a * 61 + 4 * gn(x, 2., z, 5))) * sst(-3.7, -2.6, z) + .026 * fbm(x * 1.5, y * 1.5, z * 1.5, 2, 11) * e
    ux, uy, uz = x + .06 * gn(x * 2.6, y * 2.6, z * 2.6, 7), y + .05 * gn(x * 2.6, y * 2.6, z * 2.6, 8), z; f1, f2, c = wor(ux * 7.4, uy * 6.2, uz * 4.3, 21); t1 = math.sqrt(sst(.0, .55, f2 - f1)); f1, f2, c2 = wor(ux * 13., uy * 12., uz * 10., 22); t2 = math.sqrt(sst(.0, .5, f2 - f1)); w = clp(max(hd, sst(.95, .45, y)) if mat == 0 else 1., 0., 1.)
    h += mix(.030 * (t1 - .6) * (.7 + .3 * c), .013 * (t2 - .6) * (.7 + .3 * c2), w) * e * (1 - ft * .8)
    if lod > 0: g1, g2, c = wor(x * 27, y * 27, z * 21, 23); h += .0042 * (math.sqrt(sst(.0, .5, g2 - g1)) - .6) * e
    if lod > 1: h += .0011 * gn(x * 60, y * 60, z * 60, 25) + .0007 * gn(x * 120, y * 120, z * 120, 26)
    return h
@njit(fastmath=True, cache=True)
def fn(T, x, y, z, lod):
    d, i = clay(T, x, y, z, 0.); m = int(T[i, 11])
    if d < .25 and lod >= 0: d -= skdisp(x, y, z, m, lod)
    s = 1e3
    if (x * x + (y - 2.8) ** 2 * .8 + (z + .4) ** 2 * .8) < 9.:
        s, t, p, a = shell(x, y, z)
        if s < .25 and lod >= 0: s -= shdisp(x, y, z, t, p, a, s, lod)
    return min(d, s) + max(0., .02 - y) * 0.
@njit(fastmath=True, cache=True)
def paint(T, x, y, z, nx, ny, nz_, cv, ao, o):
    d, i = clay(T, x, y, z, 0.); mt = int(T[i, 11]); s, t, p, a = shell(x, y, z); n1 = fbm(x * 1.3, y * 1.3, z * 1.3, 4, 51); n2 = fbm(x * 6, y * 6, z * 6, 3, 53); n3 = gn(x * 34, y * 34, z * 34, 55)
    if s - shdisp(x, y, z, t, p, a, s, 0) < d - skdisp(x, y, z, mt, 0):
        m = moss(x, y, z, 0., t); b = abs(math.sin(p * 2.0 + .5)); bd = sst(.55, .95, b + n1 * .35) * sst(3.2, 2.2, t); gl = .5 + .5 * math.sin(t * 6.283 * 34 + 1.2 * gn(p * 2.2, t * 9, 3., 6)); wv = .5 + .5 * math.sin(t * 6.283 * 9 + 1.5 * gn(p * 1.2, t * 3, 0., 5))
        r, g, bb = .56, .37, .185; k = clp(.5 + n1 * 1.3, 0., 1.); r, g, bb = mix(r, .70, k), mix(g, .53, k), mix(bb, .32, k); r, g, bb = mix(r, .17, bd * .85), mix(g, .078, bd * .85), mix(bb, .034, bd * .85); q = (.72 + .34 * gl) * (.80 + .28 * wv) * (1 + n2 * .35); r *= q; g *= q; bb *= q
        r = mix(r, .055, sst(.55, .1, cv) * .8); g = mix(g, .040, sst(.55, .1, cv) * .8); bb = mix(bb, .022, sst(.55, .1, cv) * .8)
        l1, l2, lc = wor(x * 2.6, y * 2.6, z * 2.6, 61); li = sst(.36, .28, l1 + n2 * .22) * step_(.62, lc) * (1 - m); r, g, bb = mix(r, .46, li * .8), mix(g, .52, li * .8), mix(bb, .42, li * .8)
        v = clp(.5 + n1 * .9 + n2 * .9 + n3 * .22, 0., 1.); mr, mg, mb = mix(.030, .190, v), mix(.056, .235, v), mix(.010, .034, v); w = clp((cv - .25) * 1.4, .18, 1.25); mr *= w; mg *= w; mb *= w; yl = sst(.25, .6, fbm(x * 2.2, y * 2.2, z * 2.2, 3, 63) + .1); mr = mix(mr, mr * 1.7, yl); mg = mix(mg, mg * 1.25, yl)
        o[0], o[1], o[2] = mix(r, mr, m), mix(g, mg, m), mix(bb, mb, m); o[3] = m; o[4] = mix(mix(.34, .62, clp(.4 + n2, 0., 1.)) + li * .3, .95, m); o[5] = (1 - m) * (1 - li) * .55; return
    if mt == 2:
        lf = sst(1.45, 1.62, y); ax = abs(x); v = math.exp(-((z + 4.5 + .20 * ax) / .022) ** 2) + .55 * max(0., math.cos((ax * 5.2 - abs(z + 4.5 + .2 * ax) * 3.4) * 6.283)) ** 12; k = clp(.5 + n1 + n2 * .7, 0., 1.); r, g, bb = mix(.075, .16, k), mix(.20, .33, k), mix(.018, .045, k); r, g, bb = mix(r, .30, v * lf * .6), mix(g, .46, v * lf * .6), mix(bb, .12, v * lf * .6)
        rd = sst(.86, 1.12, ax + n2 * .15) * lf; r, g, bb = mix(r, .42, rd * .55), mix(g, .20, rd * .55), mix(bb, .10, rd * .55); st = 1 - lf; r = mix(r, .22, st * .4); g = mix(g, .26, st * .4); bb = mix(bb, .07, st * .4); q = .75 + .35 * min(cv, 1.); o[0], o[1], o[2], o[3], o[4], o[5] = r * q, g * q, bb * q, 0., .42, .35; return
    if mt == 3:
        k = sst(1.9, 2.25, y + n2 * .06); r, g, bb = mix(.10, .80, k), mix(.24, .30, k), mix(.03, .42, k); q = .7 + .4 * min(cv, 1.); o[0], o[1], o[2], o[3], o[4], o[5] = r * q, g * q, bb * q, 0., .45, .5; return
    bk = sst(.85, 1.85, y + n1 * .55 + n2 * .15) * sst(4.3, 2.9, z); ft = sst(.46, .10, y + n2 * .08); hd = sst(2.4, 3.3, z); k = clp(.5 + n1 * 1.2 + n2 * .5, 0., 1.)
    r, g, bb = mix(.60, .70, k), mix(.42, .50, k), mix(.30, .37, k); r, g, bb = mix(r, .150, bk * .86), mix(g, .128, bk * .86), mix(bb, .082, bk * .86); tq = sst(.05, .4, fbm(x * 1.3, y * 1.3, z * 1.3, 3, 71)); r, g, bb = mix(r, r * .62, tq * .6), mix(g, g * .98, tq * .6), mix(bb, bb * 1.05, tq * .6)
    r, g, bb = mix(r, .78, ft * .85), mix(g, .40, ft * .85), mix(bb, .44, ft * .85); ff = ft * (.5 + .5 * math.sin(math.atan2(x, z * .42 + .1) * 54 + 6 * gn(x, 2., z, 5))); r, g, bb = mix(r, .55, ff * .5), mix(g, .26, ff * .5), mix(bb, .42, ff * .5)
    pk = hd * sst(.62, .15, abs(y - 1.42)); r, g, bb = mix(r, .80, pk * .55), mix(g, .42, pk * .55), mix(bb, .36, pk * .55)
    f1, f2, c4 = wor(x * 2.7, y * 2.7, z * 2.1, 75); sp = sst(.27, .16, f1 + n2 * .06) * step_(.42, c4) * bk; rg = sst(.40, .30, f1 + n2 * .06) * step_(.42, c4) * bk; r, g, bb = mix(r, r * .45, rg), mix(g, g * .42, rg), mix(bb, bb * .40, rg); r, g, bb = mix(r, .86, sp), mix(g, .56, sp), mix(bb, .15, sp)
    c = sst(.35, .95, cv); q = mix(.42, 1.10, c) * (1 + n2 * .22 + n3 * .05); r *= q; g *= q * mix(.88, 1., c); bb *= q * mix(.80, 1., c)
    if mt == 1: tp = sst(2.3, 3.2, y); r = mix(r, .30, tp * .45); g = mix(g, .19, tp * .45); bb = mix(bb, .17, tp * .45)
    o[0], o[1], o[2], o[3], o[4], o[5] = r, g, bb, 0., clp(.34 + .22 * (1 - c) + n2 * .20, .18, .72), 1.
@njit(fastmath=True, cache=True)
def step_(a, x): return 1. if x > a else 0.
if __name__ == '__main__':
    out = sys.argv[1]; res = int(sys.argv[2]) if len(sys.argv) > 2 else 2048; tg = int(sys.argv[3]) if len(sys.argv) > 3 else 30000; h = float(sys.argv[4]) if len(sys.argv) > 4 else .04
    V, N, F = mesh(fn, T, (-2.6, -.12, -5.25), (2.6, 5.2, 4.75), h, tg); V[:, 1] = np.where(V[:, 1] < .0, V[:, 1] * .3, V[:, 1]); vm, F2, uv = unwrap(V, N, F, res, smooth=(fn, T)); V2, N2 = V[vm], N[vm]; np.savez('/tmp/claude-0/s/307698208706/scratchpad/g3/w/snail_mesh.npz', V=V2, N=N2, F=F2, uv=uv); tri, bc = raster(uv, F2, res); log('raster', (tri >= 0).mean().round(3))
    AO = ao_bake(V2, N2, F2, tri, bc, V, F, res // 2, 40, 2.6, 0.); log('AO'); C, NN, M = bake(fn, paint, T, V2, N2, F2, tri, bc, AO.astype(np.float32), res // 2, .0035); log('굽기'); write(out + '_body', C, NN, M, tri); idx, w = skin(T, V2, 9.)
    sh = np.array([shell(*v)[0] for v in V2]); bd = np.array([clay(T, *v, 0.)[0] for v in V2]); q = sh < bd; idx[q] = 0; w[q] = 0; idx[q, 0] = K.bi['shell']; w[q, 0] = 1; col = np.zeros((len(V2), 4)); col[:, 1] = np.clip((.6 - V2[:, 1]) / .5, 0, 1) * (~q); col[:, 2] = q
    rng = np.random.default_rng(4); S = Skin(V2, N2, F2, idx, w); BI = K.bi; SH, TR = BI['shell'], BI['tree']; O1 = (1, 0, 0, 0); mo = lambda P, Nn: np.array([moss(*q, 0., 0.) for q in P]) * np.array([1. if q else 0. for q in (np.array([shell(*v)[0] for v in P]) < .06)]); P = {}
    G = Geo()  # 꽃과 풀
    M_ = lambda c, n: (mo(c, n) > .62) * (np.linalg.norm(c - [.02, 4.62, -.62], axis=1) > .55)
    for p, n, J, W in S.pick(230, M_, rng, .15):
        up = nrm(n * .75 + [0, .45, 0] + rng.normal(size=3) * .15); q = rng.random(); r = .085 + .075 * rng.random()
        if q < .42: flower(G, p + n * .07, up, r * 1.15, [.92, .50, .60], [.80, .16, .22], J, W, rng, 5, .28, .62, .66, np.array([.99, .84, .88]))
        elif q < .62: flower(G, p + n * .07, up, r * .9, [.90, .88, .82], [.90, .52, .04], J, W, rng, 10, .04, .14, .30)
        elif q < .74: flower(G, p + n * .07, up, r * .8, [.22, .26, .78], [.92, .80, .30], J, W, rng, 5, .12, .8, .60, np.array([.45, .50, .97]))
        else:
            for k in range(5): blade(G, p + rng.normal(size=3) * .02, nrm(n + rng.normal(size=3) * .45 + [0, .3, 0]), .12 + .16 * rng.random(), .016, [.10, .20, .02], J, W, rng, .9)
    for p, n, J, W in S.pick(26, lambda c, n: (mo(c, n) > .5) * (c[:, 1] < 4.3), rng, .3): mushroom(G, p + n * .03, nrm(n * .5 + [0, .8, 0]), .07 + .10 * rng.random(), [.62, .13, .05] if rng.random() < .5 else [.70, .42, .16], J, W, rng)
    for i in range(11):  # 아래로 늘어진 덩굴
        a = i / 11 * 6.283 + rng.normal() * .2; p0 = np.array([.95 * math.cos(a), 3.9 + .35 * rng.random(), -.6 + 1.25 * math.sin(a)]); L = .7 + 1.0 * rng.random(); m = 12; Q, NN = walk(fn, T, snap, p0, [0, -1, 0], L, m, rng, .16, (0, -.22, 0), .03); J, W = S.at(Q); tube(G, Q, np.linspace(.016, .005, m + 1), [.10, .13, .03], J, W, 4)
        for k in range(1, m + 1):
            for s in (1, -1): d = nrm(np.cross(NN[k], Q[k] - Q[k - 1]) * s + (Q[k] - Q[k - 1]) * 3 + NN[k] * .35); leaf(G, Q[k] + NN[k] * .01, d, NN[k], .11 + .06 * rng.random(), .085, mixc([.05, .14, .015], [.12, .22, .03], rng.random()), J[k], W[k], rng, .7, .3, 4, .25)
    P['flora'] = shade(G.part(), V, F, .30, .5)
    G = Geo()  # 멈춤결정
    for q, d, sz, c in (((.30, 3.95, -1.95), (.15, .55, -1), .95, 7), ((-.55, 3.35, -2.0), (-.5, .25, -1), .62, 5), ((.62, 4.35, .10), (.8, .8, .3), .50, 5)):
        x, n = snap(fn, T, np.array([q], float), 14, 0); J, W = S.at(x[0]); cluster(G, x[0] - n[0] * .06, nrm(n[0] + np.array(d)), sz, c, J, W, rng)
    P['cr_shell'] = G.part(); G = Geo(); x, n = snap(fn, T, np.array([[0, 2.35, 2.95]], float), 14, 0); cluster(G, x[0] - n[0] * .04, nrm(n[0] + [0, .4, -.35]), .42, 6, BI['head'], O1, rng, .6); P['cr_head'] = G.part()
    G = Geo()
    for z, sz in ((-2.35, .42), (-2.75, .34), (-3.15, .26)): x, n = snap(fn, T, np.array([[rng.normal() * .06, 1.2, z]], float), 14, 0); J, W = S.at(x[0]); cluster(G, x[0] - n[0] * .03, nrm(n[0] + [0, .2, -.5]), sz, 4, J, W, rng)
    P['cr_tail'] = G.part()
    import tree as TT  # 껍데기에 뿌리내린 작은 벚나무
    pp, BB, tips, rg = TT.grow('bonsai'); base = np.array([.02, 6.0, -.62]); x, n = snap(fn, T, base[None].copy(), 60, 0); base = x[0]; log('나무 자리', base.round(2), n[0].round(2)); K.bones[TR][2] = [float(v) for v in base - [0, .05, 0]]
    RT_ = euler(-.10, .5, .12); bark = TT.tubes(BB, (12, 8, 5, 3), 3, (1, 1, 1, 2), .55, pp['root'], rg, pp['r']); lf = TT.cards(tips, *pp['card'], .80, 1, rg, True)
    Bp = []
    for i in range(7): a = i / 7 * 6.283 + rng.normal() * .2; Q, NN = walk(fn, T, snap, base, [math.cos(a), -.1, math.sin(a)], .8 + .9 * rng.random(), 9, rng, .22, (0, 0, 0), .0); R = np.linspace(.085, .012, 10) * (.8 + .4 * rng.random()); Bp.append((Q + NN * R[:, None] * .35, R, 1))
    rt = TT.tubes(Bp, (6, 6, 5, 3), 3, (1, 1, 1, 1), .4, 0, rg, .1); Q = lambda d, b, R=None: (np.array(d['pos']) @ (np.eye(3) if R is None else R.T) + (base if R is not None else 0), np.array(d['nor']) @ (np.eye(3) if R is None else R.T))
    bp, bn = Q(bark, 0, RT_); rp, rn = Q(rt, 0); nb = len(bp); hc = lambda c, a: np.column_stack([np.asarray(c)[:, :1].repeat(3, 1) * a, np.asarray(c)[:, 1:2] * .3])
    P['bark'] = dict(pos=np.concatenate([bp, rp]), nor=np.concatenate([bn, rn]), uv=np.concatenate([bark['uv'], rt['uv']]), col=np.concatenate([hc(bark['col'], [1, 1, 1]), hc(rt['col'], [.95, .95, .95])]), jnt=np.concatenate([np.tile([TR, 0, 0, 0], (nb, 1)), np.tile([SH, 0, 0, 0], (len(rp), 1))]), wgt=np.tile([1., 0, 0, 0], (nb + len(rp), 1)), idx=np.concatenate([bark['idx'], np.array(rt['idx']) + nb]))
    lp, ln = Q(lf, 0, RT_); lc = np.array(lf['col']); P['blossom'] = dict(pos=lp, nor=ln, uv=lf['uv'], col=np.column_stack([mixc([.62, .40, .50], [1, 1, 1], lc[:, :1]), lc[:, 1:2] * .5]), jnt=np.tile([TR, 0, 0, 0], (len(lp), 1)), wgt=np.tile([1., 0, 0, 0], (len(lp), 1)), idx=lf['idx'])
    fl = np.array(Image.open(out + '_body_c.webp'))[..., 3] / 255.; col[:, 0] = fl[np.clip((uv[:, 1] * fl.shape[0]).astype(int), 0, fl.shape[0] - 1), np.clip((uv[:, 0] * fl.shape[1]).astype(int), 0, fl.shape[1] - 1)]
    P = {'body': dict(pos=V2, nor=N2, uv=uv, idx=F2, jnt=idx, wgt=w, col=col), **P}; n = mdl.save(out + '.bin', P, dict(bones=K.bones)); log('끝', {k: len(p['idx'].ravel() if hasattr(p['idx'], 'ravel') else p['idx']) // 3 for k, p in P.items()}, n // 1024, 'KB')
