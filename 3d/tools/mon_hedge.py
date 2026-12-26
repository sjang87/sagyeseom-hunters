"""알밤도치"""
import sys, math, numpy as np
from sculpt import *
from parts import *
from PIL import Image
K = Clay(); B = K.bone
B('root', None, (0, 0, 0)); B('hip', 'root', (0, 1.35, -.7)); B('chest', 'hip', (0, 1.40, .35)); B('neck', 'chest', (0, 1.40, 1.45)); B('head', 'neck', (0, 1.40, 2.15)); B('jaw', 'head', (0, 1.12, 2.62)); B('nose', 'head', (0, 1.12, 3.35)); B('earL', 'head', (.46, 1.78, 2.28)); B('earR', 'head', (-.46, 1.78, 2.28))
for s, n in ((1, 'L'), (-1, 'R')): B('fa' + n, 'chest', (.72 * s, 1.05, 1.05)); B('fb' + n, 'fa' + n, (.98 * s, .66, 1.22)); B('fc' + n, 'fb' + n, (1.0 * s, .22, 1.48)); B('ba' + n, 'hip', (.78 * s, 1.05, -1.1)); B('bb' + n, 'ba' + n, (1.12 * s, .62, -.92)); B('bc' + n, 'bb' + n, (1.10 * s, .20, -1.10))
for i, p in enumerate(((0, 1.15, -2.15), (0, 1.30, -2.75), (0, 1.62, -3.25))): B(f'tail{i + 1}', 'hip' if not i else f'tail{i}', p)
K.ell((0, 1.48, -.85), (1.36, 1.24, 1.55), 'hip', k=.4); K.ell((0, 1.42, .55), (1.16, 1.06, 1.35), 'chest', k=.4); K.ell((0, 1.40, 1.65), (.78, .76, .85), 'neck', k=.35)
K.ell((0, 1.44, 2.35), (.60, .56, .66), 'head', k=.22); K.cone((0, 1.32, 2.75), (0, 1.13, 3.52), .37, .145, 'head', .20); K.ell((0, 1.145, 3.64), (.155, .135, .13), 'nose', k=.035, mat=5)
K.cone((0, 1.10, 2.68), (0, .985, 3.34), .215, .085, 'jaw', .06)
for s in (1, -1):
    n = 'L' if s > 0 else 'R'; K.ell((.30 * s, 1.26, 2.70), (.26, .25, .34), 'head', k=.16); K.ell((.27 * s, 1.70, 2.62), (.20, .15, .30), 'head', (.2, .2 * s, 0), .12)
    K.ell((.56 * s, 1.88, 2.22), (.30, .34, .085), 'ear' + n, (-.25, .55 * s, -.25 * s), .06, 1); K.dig((.60 * s, 1.90, 2.33), (.60 * s, 1.90, 2.33), .20, .20, .06)
    K.chain([(.70 * s, 1.10, 1.02), (.98 * s, .66, 1.22), (1.0 * s, .24, 1.48)], [.42, .27, .215], ['fa' + n, 'fb' + n], .18, 2); K.ell((1.01 * s, .145, 1.68), (.27, .15, .36), 'fc' + n, k=.12, mat=2)
    K.chain([(.76 * s, 1.10, -1.05), (1.12 * s, .64, -.92), (1.10 * s, .22, -1.08)], [.62, .38, .24], ['ba' + n, 'bb' + n], .20, 2); K.ell((1.10 * s, .13, -.78), (.27, .14, .50), 'bc' + n, k=.12, mat=2)
    for i in range(5): a = -.62 + i * .31; K.chain([(1.01 * s + .20 * math.sin(a), .16, 1.78 + .20 * math.cos(a)), (1.01 * s + .34 * math.sin(a), .19, 1.80 + .36 * math.cos(a)), (1.01 * s + .46 * math.sin(a), .04, 1.80 + .52 * math.cos(a))], [.085, .062, .018], 'fc' + n, .03, 4)
    for i in range(5): a = -.55 + i * .275; K.chain([(1.10 * s + .21 * math.sin(a), .13, -.50 + .16 * math.cos(a)), (1.10 * s + .32 * math.sin(a), .14, -.48 + .32 * math.cos(a)), (1.10 * s + .40 * math.sin(a), .03, -.48 + .44 * math.cos(a))], [.08, .055, .018], 'bc' + n, .03, 4)
    K.dig((.40 * s, 1.55, 2.80), (.40 * s, 1.55, 2.80), .150, .150, .03)
for x in (-.09, .09): K.dig((x, 1.125, 2.80), (x * .5, 1.035, 3.52), .020, .024, .02)
K.chain([(0, 1.25, -2.0), (0, 1.30, -2.75), (0, 1.62, -3.25)], [.26, .11, .085], ['tail1', 'tail2'], .15, 6)
T = K.table(); MT = np.array([(math.radians(a), r) for a, r in MAP]); LO = np.array([0, 1.62, -3.20]); LR = euler(-.62, 0, 0).T  # 잎 평면: 옆 x, 끝 y, 두께 z
@njit(fastmath=True, cache=True)
def step_(a, x): return 1. if x > a else 0.
@njit(fastmath=True, cache=True)
def mleafd(x, y, z):
    px, py, pz = x - LO[0], y - LO[1], z - LO[2]; u = LR[0, 0] * px + LR[0, 1] * py + LR[0, 2] * pz; v = LR[1, 0] * px + LR[1, 1] * py + LR[1, 2] * pz - .34; w = LR[2, 0] * px + LR[2, 1] * py + LR[2, 2] * pz
    r = math.sqrt(u * u + v * v); a = abs(math.atan2(u, v)); w += .16 * r * r - .05 * math.cos(a * 4) * r - .10 * abs(u) * r; rr = .12
    for i in range(MT.shape[0] - 1):
        if a <= MT[i + 1, 0]: t = (a - MT[i, 0]) / (MT[i + 1, 0] - MT[i, 0]); rr = MT[i, 1] + (MT[i + 1, 1] - MT[i, 1]) * t; break
    R = 1.62 * rr * (1 + .035 * math.sin(a * 46)); return r - R, w, r, a, R
@njit(fastmath=True, cache=True)
def leaf_(x, y, z, lod):
    e, w, r, a, R = mleafd(x, y, z)
    if lod < 0: h = 0.
    else:
        h = 0.
        for c in (0., .80, 1.73): h = max(h, .030 * math.exp(-((a - c) * r / (.030 + .010 * (1.6 - r))) ** 2) * sst(1.6, .2, r))
        if lod > 0: q = (r * 7.0 + a * 2.2) ; h += .006 * abs(math.sin(q * 3.14)) ** 8 + .004 * fbm(x * 12, y * 12, z * 12, 3, 91)
    th = .030 + h - .012 * r; return max(e * .42, abs(w) - th)
@njit(fastmath=True, cache=True)
def spk(x, y, z):
    """가시가 난 등(0..1)"""
    n = gn(x * 1.7, y * 1.7, z * 1.7, 81) * .16; b = (y - 1.42) * 1.15 + abs(x) * .20 + n; f = sst(2.18, 1.75, z + (1.9 - y) * .55 + n); return sst(.0, .22, b + .30 * sst(.6, -1.6, z)) * f
@njit(fastmath=True, cache=True)
def disp(x, y, z, mt, lod):
    if mt == 4: return .003 * math.sin(z * 40) + (.0015 * gn(x * 60, y * 60, z * 60, 5) if lod > 0 else 0.)
    if mt == 5: f1, f2, c = wor(x * 26, y * 26, z * 26, 7); return .006 * (sst(0., .4, f2 - f1) - .6) - .035 * sst(.055, .02, math.sqrt((abs(x) - .075) ** 2 + (y - 1.12) ** 2 + (z - 3.74) ** 2))
    if mt == 6: return .012 * fbm(x * 6, y * 6, z * 3, 3, 8)
    h = .035 * fbm(x * 1.5, y * 1.5, z * 1.5, 3, 11)
    if mt == 2: ft = sst(.42, .22, y); f1, f2, c = wor(x * 12, y * 12, z * 12, 21); h += .011 * ft * (math.sqrt(sst(0., .4, f2 - f1)) - .6)
    if lod > 0: st = gn(x * 5 + 2 * gn(x * 2, y * 2, z * 2, 12), y * 5, z * 2.2, 13); h += .012 * math.sin((x * 22 + y * 26 + st * 7)) * .35 + .010 * fbm(x * 16, y * 16, z * 7, 3, 14)
    if lod > 1: h += .0035 * gn(x * 70 + st * 6, y * 62, z * 26, 15) + .0015 * gn(x * 130, y * 130, z * 60, 16)
    return h
@njit(fastmath=True, cache=True)
def fn(T, x, y, z, lod):
    d, i = clay(T, x, y, z, 0.)
    if d < .25 and lod >= 0: d -= disp(x, y, z, int(T[i, 11]), lod)
    if z < -2.7 and y > 1.2: d = smin(d, leaf_(x, y, z, lod), .04)
    return d
@njit(fastmath=True, cache=True)
def paint(T, x, y, z, nx, ny, nz_, cv, ao, o):
    n1 = fbm(x * 1.3, y * 1.3, z * 1.3, 4, 51); n2 = fbm(x * 6, y * 6, z * 6, 3, 53); n3 = gn(x * 40, y * 40, z * 20, 55); d, i = clay(T, x, y, z, 0.); mt = int(T[i, 11]); o[3] = 0.; o[5] = 0.
    if z < -2.7 and y > 1.2:
        q = leaf_(x, y, z, 0)
        if q < d:
            e, w, r, a, R = mleafd(x, y, z); k = clp(r / max(R, .2) * .8 + n1 * 1.1 + n2 * .5, 0., 1.); r1, g1, b1 = mix(.80, .50, k), mix(.26, .028, k), mix(.018, .012, k); ed = sst(.90, 1.0, r / max(R, .05)); r1, g1, b1 = mix(r1, .16, ed * .7), mix(g1, .035, ed * .7), mix(b1, .012, ed * .7); vn_ = 0.
            for c in (0., .80, 1.73): vn_ = max(vn_, math.exp(-((a - c) * r / .035) ** 2) * sst(1.6, .3, r))
            vn_ = max(vn_, .5 * abs(math.sin((r * 7.0 + a * 2.2) * 3.14)) ** 10); r1, g1, b1 = mix(r1, .86, vn_ * .6), mix(g1, .48, vn_ * .6), mix(b1, .08, vn_ * .6); sp = sst(.33, .20, wor(x * 5, y * 5, z * 5, 92)[0]) * step_(.72, wor(x * 5, y * 5, z * 5, 92)[2]); r1, g1, b1 = mix(r1, .12, sp * .7), mix(g1, .04, sp * .7), mix(b1, .015, sp * .7); o[0], o[1], o[2], o[4], o[5] = r1, g1, b1, .48, .9; return
    if mt == 4: k = clp((y - .02) * 5 + n2, 0., 1.); o[0], o[1], o[2], o[4] = mix(.32, .07, k), mix(.24, .045, k), mix(.15, .028, k), .25; return
    if mt == 5: o[0], o[1], o[2], o[4], o[5] = .022, .014, .012, .14, .6; return
    if mt == 6: o[0], o[1], o[2], o[4] = .24, .12, .05, .6; return
    k = clp(.5 + n1 * 1.2 + n2 * .6, 0., 1.); bl = sst(1.35, .75, y + n1 * .3); hd = sst(1.9, 2.5, z); r, g, b = mix(.30, .42, k), mix(.165, .245, k), mix(.080, .125, k); r, g, b = mix(r, .66, bl * .8), mix(g, .49, bl * .8), mix(b, .32, bl * .8)
    r, g, b = mix(r, .62, hd * .55), mix(g, .42, hd * .55), mix(b, .24, hd * .55); ey = math.sqrt((abs(x) - .36) ** 2 + ((y - 1.52) * 1.2) ** 2 + ((z - 2.86) * .7) ** 2); mk = sst(.42, .16, ey + n2 * .1) * hd; st = sst(.20, .06, abs(x) + n2 * .04) * sst(2.4, 2.7, z) * sst(1.2, 1.35, y); r, g, b = mix(r, .10, mk * .85), mix(g, .055, mk * .85), mix(b, .032, mk * .85); r, g, b = mix(r, .78, st * .6), mix(g, .60, st * .6), mix(b, .40, st * .6)
    sp = spk(x, y, z); r, g, b = mix(r, .075, sp * .9), mix(g, .042, sp * .9), mix(b, .022, sp * .9); ft = sst(.40, .16, y) * (1. if mt == 2 else 0.); r, g, b = mix(r, .28, ft * .85), mix(g, .17, ft * .85), mix(b, .125, ft * .85); sn = sst(3.25, 3.5, z); r, g, b = mix(r, .36, sn * .7), mix(g, .21, sn * .7), mix(b, .16, sn * .7)
    ei = sst(.13, .03, math.sqrt((abs(x) - .60) ** 2 + (y - 1.90) ** 2 + (z - 2.24) ** 2) - .10); r, g, b = mix(r, .62, ei * .7), mix(g, .33, ei * .7), mix(b, .27, ei * .7); c = sst(.3, .95, cv); q = mix(.45, 1.10, c) * (1 + n3 * .22 + n2 * .2); o[0], o[1], o[2] = r * q, g * q, b * q
    o[3] = clp((1 - ft) * (1 - sn * .9) * (1 - ei * .9) * (.62 + .5 * bl + .25 * n2) * (1 - .5 * hd) * sst(.10, .22, ey - .02), 0., 1.) * (1 - .55 * sp); o[4] = mix(.82, .50, ft); o[5] = .3 * (sn + ei) + .15 * ft
if __name__ == '__main__':
    out = sys.argv[1]; res = int(sys.argv[2]) if len(sys.argv) > 2 else 1024; tg = int(sys.argv[3]) if len(sys.argv) > 3 else 22000; h = float(sys.argv[4]) if len(sys.argv) > 4 else .045
    V, N, F = mesh(fn, T, (-1.75, -.10, -5.0), (1.75, 3.6, 4.05), h, tg); vm, F2, uv = unwrap(V, N, F, res, smooth=(fn, T)); V2, N2 = V[vm], N[vm]; tri, bc = raster(uv, F2, res); AO = ao_bake(V2, N2, F2, tri, bc, V, F, res // 2, 40, 2., 0.); C, NN, M = bake(fn, paint, T, V2, N2, F2, tri, bc, AO.astype(np.float32), res // 2, .003 if res > 1500 else .005); write(out + '_body', C, NN, M, tri); log('굽기')
    idx, w = skin(T, V2, 10.); lf = np.array([z < -2.9 and y > 1.4 and leaf_(x, y, z, 0) < clay(T, x, y, z, 0.)[0] for x, y, z in V2]); idx[lf] = 0; w[lf] = 0; idx[lf, 0] = K.bi['tail3']; w[lf, 0] = 1; col = np.zeros((len(V2), 4)); fl = np.array(Image.open(out + '_body_c.webp'))[..., 3] / 255.; ix = lambda a, m: np.clip((a * m).astype(int), 0, m - 1); col[:, 0] = fl[ix(uv[:, 1], fl.shape[0]), ix(uv[:, 0], fl.shape[1])]; col[:, 1] = lf
    P = {'body': dict(pos=V2, nor=N2, uv=uv, idx=F2, jnt=idx, wgt=w, col=col)}; rng = np.random.default_rng(6); S = Skin(V2, N2, F2, idx, w); BI = K.bi; O1 = (1, 0, 0, 0); sp = lambda c, n: np.array([spk(*q) for q in c]) * (c[:, 2] > -2.35)
    pal = lambda: [mixc(a, b, rng.random()) for a, b in (([.045, .022, .010], [.07, .035, .015]), ([.20, .095, .030], [.34, .19, .06]), ([.55, .38, .15], [.72, .55, .26]), ([.10, .045, .02], [.80, .66, .40]))]
    brk = lambda p: abs(p[0]) < .75 and -1.5 < p[2] < .55 and p[1] > 2.0  # 깨질 자리
    Q = [Geo(), Geo()]; nq = 0
    NP = []; nutq = [(.34, 3, -.15), (-.44, 3, -.55), (.02, 3, -1.0), (-.18, 3, .28), (.66, 3, -1.1), (1.0, 2.7, .05), (-1.05, 2.7, -.2), (-.78, 3, -1.55), (.36, 3, -1.8), (1.15, 2.5, -.95), (-1.25, 2.3, -1.1)]
    for q in nutq: x, n = snap(fn, T, np.array([q], float), 40, 0); NP.append((x[0], n[0], .24 + .08 * rng.random()))
    for p, n, J, W in S.pick(6400, lambda c, n: sp(c, n) ** 1.5, rng, .056):
        s = float(spk(*p)); 
        if s < .12 or any(np.linalg.norm(p - a) < r * .86 for a, _, r in NP): continue
        back = np.array([0, .32, -.62]); d = nrm(n + back * (.75 + .3 * rng.random()) + rng.normal(size=3) * .20); L = (.34 + .34 * rng.random()) * (.45 + .55 * s) * (1.18 if p[2] < .6 else .95); quill(Q[1 if brk(p) else 0], p, d, L, .019 + .008 * rng.random(), pal(), J, W, rng); nq += 1
    log('가시', nq); P['quill'] = shade(Q[0].part(), V, F, .25, .7); P['quill_b'] = shade(Q[1].part(), V, F, .25, .7)
    G = Geo(); nut = [(.001, -.20), (.60, -.16), (.92, .10), (1.0, .42), (.90, .78), (.62, 1.08), (.30, 1.26), (.07, 1.40), (.02, 1.58)]; hil = np.array([.52, .36, .19]); br = np.array([.155, .040, .014])
    for x, n, r in NP: J, W = S.at(x); m = nrm(n + rng.normal(size=3) * .28 + [0, .2, 0]); lathe(G, x + n * r * .22, m, [(a * r, b * r) for a, b in nut], [hil * .7, hil, br * .9, br, br * 1.15, br * 1.1, br * 1.3, hil * .8, hil], J, W, 16)
    P['nuts'] = shade(G.part(), V, F, .4, .5); G = Geo(); LC = (([.62, .045, .012], [.80, .22, .02]), ([.72, .20, .015], [.86, .50, .05]), ([.40, .025, .015], [.66, .10, .02]))
    for p, n, J, W in S.pick(150, sp, rng, .30):
        a, b = LC[rng.integers(3)]; maple(G, p + n * (.24 + .22 * rng.random()), rng.normal(size=3) + [0, .1, -.4], nrm(n + rng.normal(size=3) * .55), .22 + .18 * rng.random(), a, b, J, W, rng, .8)
    P['flora'] = shade(G.part(), V, F, .55, .4); G = Geo()
    for q, d, sz, c in (((.15, 3, -1.25), (0, .5, -.5), .95, 7), ((-.6, 3, .1), (-.4, .6, -.3), .60, 5), ((.7, 3, -.4), (.5, .5, -.3), .66, 5)): x, n = snap(fn, T, np.array([q], float), 40, 0); J, W = S.at(x[0]); cluster(G, x[0], nrm(n[0] + np.array(d)), sz, c, J, W, rng)
    P['cr_back'] = G.part(); G = Geo(); x, n = snap(fn, T, np.array([[0, 2.4, 2.45]], float), 30, 0); cluster(G, x[0] - n[0] * .03, nrm(n[0] + [0, .2, -.5]), .36, 5, BI['head'], O1, rng, .6); P['cr_head'] = G.part(); G = Geo()
    for s, n in ((1, 'L'), (-1, 'R')): x, m = snap(fn, T, np.array([[1.5 * s, .75, 1.35]], float), 30, 0); cluster(G, x[0] - m[0] * .01, nrm(m[0] + [0, .6, .1]), .48, 6, BI['fb' + n], O1, rng, .6)
    P['cr_paw'] = G.part(); n = mdl.save(out + '.bin', P, dict(bones=K.bones)); log('끝', {k: len(np.ravel(p['idx'])) // 3 for k, p in P.items()}, n // 1024, 'KB')
