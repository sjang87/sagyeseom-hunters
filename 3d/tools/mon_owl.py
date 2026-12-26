"""솜눈빼미"""
import sys, math, numpy as np
from sculpt import *
from parts import *
from PIL import Image
K = Clay(); B = K.bone
B('root', None, (0, 0, 0)); B('hip', 'root', (0, 2.25, 0)); B('chest', 'hip', (0, 3.3, .1)); B('neck', 'chest', (0, 4.15, .2)); B('head', 'neck', (0, 4.65, .25)); B('jaw', 'head', (0, 4.66, 1.12)); B('tail1', 'hip', (0, 1.75, -1.1))
WS, WE, WW, WT = [np.array(v, float) for v in ((1.02, 3.80, .05), (2.60, 4.10, -.30), (4.30, 4.20, .20), (5.45, 4.15, -.10))]; NP_, NS = 10, 11
for s, n in ((1, 'L'), (-1, 'R')):
    m = np.array([s, 1, 1]); B('la' + n, 'hip', (.64 * s, 1.75, 0)); B('lb' + n, 'la' + n, (.66 * s, .98, .02)); B('lc' + n, 'lb' + n, (.66 * s, .26, .14)); B('wa' + n, 'chest', WS * m); B('wb' + n, 'wa' + n, WE * m); B('wc' + n, 'wb' + n, WW * m)
    B('wt' + n, 'wa' + n, (WS + (WE - WS) * .5) * m)
    for i in range(NP_): B(f'p{i}{n}', 'wc' + n, (WT + (WW - WT) * (i / (NP_ - 1)) ** 1.1) * m)
    for i in range(NS): B(f's{i}{n}', 'wb' + n, (WW + (WE - WW) * ((i + .5) / NS)) * m)
for i in range(9): B(f't{i}', 'tail1', (.10 * (i - 4), 1.72, -1.28))
K.ell((0, 2.75, -.05), (1.40, 1.62, 1.34), 'hip', k=.4); K.ell((0, 3.45, .16), (1.32, 1.12, 1.20), 'chest', k=.4); K.ell((0, 4.20, .20), (1.05, .72, .98), 'neck', k=.35); K.ell((0, 5.02, .26), (1.18, 1.00, 1.04), 'head', k=.30); K.ell((0, 1.80, -.95), (.62, .52, .62), 'tail1', k=.3)
for s in (1, -1):
    n = 'L' if s > 0 else 'R'; m = np.array([s, 1, 1]); K.dig((.48 * s, 5.03, 1.80), (.48 * s, 5.03, 1.80), .68, .68, .16)
    K.cone((.04 * s, 4.98, 1.24), (.66 * s, 5.52, 1.02), .115, .10, 'head', .10); K.cone((.10 * s, 4.80, 1.20), (.60 * s, 4.52, .98), .10, .16, 'head', .16)
    K.ell((.66 * s, 1.55, .0), (.58, .78, .62), 'la' + n, k=.25); K.cone((.66 * s, 1.0, .02), (.66 * s, .30, .12), .34, .22, 'lb' + n, .16)
    for a, L in ((-.42, .62), (.02, .70), (.46, .62), (3.0, .46)):
        d = np.array([math.sin(a * s), 0, math.cos(a)]); o = np.array([.66 * s, .20, .14]); p1 = o + d * L * .55 + [0, .06, 0]; p2 = o + d * L + [0, -.08, 0]; K.chain([o, p1, p2], [.17, .145, .115], 'lc' + n, .06, 1); K.chain([p2 + d * .02, p2 + d * .20 + [0, .03, 0], p2 + d * .36 + [0, -.12, 0]], [.10, .072, .018], 'lc' + n, .03, 4)
    K.chain([WS * m + [-.25 * s, -.1, 0], WE * m, WW * m, WT * m], [.40, .23, .165, .08], ['wa' + n, 'wb' + n, 'wc' + n], .16, 2); K.dig((.43 * s, 5.04, 1.10), (.43 * s, 5.04, 1.10), .275, .275, .03)
K.chain([(0, 4.92, 1.16), (0, 4.76, 1.42), (0, 4.46, 1.44)], [.165, .125, .03], 'head', .05, 4); K.cone((0, 4.62, 1.14), (0, 4.50, 1.33), .10, .035, 'jaw', .02, 4)
T = K.table()
@njit(fastmath=True, cache=True)
def step_(a, x): return 1. if x > a else 0.
@njit(fastmath=True, cache=True)
def ring(x, y, z):
    """얼굴 둥근 판: 눈에서 퍼지는 거리"""
    return math.sqrt((abs(x) - .43) ** 2 + (y - 5.03) ** 2 + ((z - 1.05) * .5) ** 2)
@njit(fastmath=True, cache=True)
def disp(x, y, z, mt, lod):
    if mt == 4: return .003 * math.sin(y * 60 + z * 30) + (.001 * gn(x * 60, y * 60, z * 60, 5) if lod > 0 else 0.)
    if mt == 1: f1, f2, c = wor(x * 13, y * 13, z * 13, 7); return .016 * (math.sqrt(sst(0., .4, f2 - f1)) - .6) + .01 * fbm(x * 5, y * 5, z * 5, 2, 8)
    h = .05 * fbm(x * 1.3, y * 1.3, z * 1.3, 3, 11); fc = sst(.55, .95, z) * sst(4.2, 4.5, y); r = ring(x, y, z); a = math.atan2(y - 5.03, abs(x) - .43)
    h += fc * (.030 * math.exp(-((r - .74) / .07) ** 2) - .012 * math.sin(r * 34) * sst(.30, .42, r))
    if lod > 0: h += mix(.020 * fbm(x * 7, y * 4, z * 7, 3, 13), .012 * math.sin(a * 46 + 5 * gn(x * 5, y * 5, z * 5, 15)) * sst(.28, .5, r), fc) + .010 * fbm(x * 17, y * 8, z * 17, 3, 14)
    if lod > 1: h += .004 * gn(x * 60, y * 22, z * 60, 16)
    return h
@njit(fastmath=True, cache=True)
def fn(T, x, y, z, lod):
    d, i = clay(T, x, y, z, 0.)
    if d < .25 and lod >= 0: d -= disp(x, y, z, int(T[i, 11]), lod)
    return d
@njit(fastmath=True, cache=True)
def paint(T, x, y, z, nx, ny, nz_, cv, ao, o):
    n1 = fbm(x * 1.3, y * 1.3, z * 1.3, 4, 51); n2 = fbm(x * 6, y * 5, z * 6, 3, 53); n3 = gn(x * 40, y * 18, z * 40, 55); d, i = clay(T, x, y, z, 0.); mt = int(T[i, 11]); o[3] = 0.; o[5] = 0.
    if mt == 4: k = clp(.5 + n2, 0., 1.); b = sst(4.3, 4.5, y); o[0], o[1], o[2], o[4], o[5] = mix(.022, .055, k), mix(.022, .050, k), mix(.028, .055, k), .22, .5; return
    if mt == 1: k = sst(.3, 1., cv); o[0], o[1], o[2], o[4] = mix(.10, .36, k), mix(.095, .33, k), mix(.095, .30, k), .5; return
    k = clp(.5 + n1 + n2 * .6, 0., 1.); r, g, b = mix(.66, .80, k), mix(.70, .82, k), mix(.78, .86, k); fc = sst(.55, .95, z) * sst(4.2, 4.5, y); rr = ring(x, y, z); a = math.atan2(y - 5.03, abs(x) - .43)
    sh = sst(.36, .27, rr) * fc; r, g, b = mix(r, .030, sh), mix(g, .032, sh), mix(b, .045, sh); q = fc * sst(.10, .60, math.sin(rr * 34) * .5 + n2 * 1.4 + .2 * math.sin(a * 46)) * sst(.34, .5, rr) * .34; r, g, b = mix(r, .40, q), mix(g, .48, q), mix(b, .64, q); rm = fc * math.exp(-((rr - .80) / .06) ** 2); r, g, b = mix(r, .16, rm * .6), mix(g, .19, rm * .6), mix(b, .28, rm * .6)
    bk = sst(.3, -.7, z + n1 * .4) * (1 - fc); f1, f2, c = wor(x * 4.2, y * 5.5, z * 4.2, 57); sp = sst(.34, .20, f1) * step_(.35, c) * bk; r, g, b = mix(r, .10, sp * .8), mix(g, .125, sp * .8), mix(b, .19, sp * .8); w = mix(clp(cv * 1.15, .55, 1.12), 1., .35) * (1 + n3 * .10 + n2 * .10); o[0], o[1], o[2] = clp(r * w * 1.08, 0., .93), clp(g * w * 1.08, 0., .94), clp(b * w * 1.08, 0., .96)
    o[3] = clp(.62 + .3 * n2 + .25 * (1 - fc), 0., 1.) * (1. - .62 * fc) * sst(.27, .36, mix(1., rr, fc)) * mix(1., .34, sst(4.35, 4.05, y) * sst(.8, 1.15, y)); o[4] = .88
if __name__ == '__main__':
    out = sys.argv[1]; res = int(sys.argv[2]) if len(sys.argv) > 2 else 1024; tg = int(sys.argv[3]) if len(sys.argv) > 3 else 20000; h = float(sys.argv[4]) if len(sys.argv) > 4 else .055
    V, N, F = mesh(fn, T, (-5.8, -.08, -1.9), (5.8, 6.3, 1.95), h, tg); vm, F2, uv = unwrap(V, N, F, res, smooth=(fn, T)); V2, N2 = V[vm], N[vm]; tri, bc = raster(uv, F2, res); AO = ao_bake(V2, N2, F2, tri, bc, V, F, res // 2, 40, 2., 0.); C, NN, M = bake(fn, paint, T, V2, N2, F2, tri, bc, AO.astype(np.float32), res // 2, .003 if res > 1500 else .005); write(out + '_body', C, NN, M, tri); log('굽기')
    idx, w = skin(T, V2, 10.); col = np.zeros((len(V2), 4)); fl = np.array(Image.open(out + '_body_c.webp'))[..., 3] / 255.; ix = lambda a, m: np.clip((a * m).astype(int), 0, m - 1); col[:, 0] = fl[ix(uv[:, 1], fl.shape[0]), ix(uv[:, 0], fl.shape[1])]
    P = {'body': dict(pos=V2, nor=N2, uv=uv, idx=F2, jnt=idx, wgt=w, col=col)}; rng = np.random.default_rng(12); S = Skin(V2, N2, F2, idx, w); BI = K.bi; O1 = (1, 0, 0, 0); WH, BL, DK = np.array([.80, .83, .88]), np.array([.55, .64, .80]), np.array([.17, .21, .31])
    def dens(c, n):
        f = np.ones(len(c)); r = np.array([ring(*q) for q in c]); f[(c[:, 2] > .55) & (c[:, 1] > 4.3) & (r < .86)] = 0; f[c[:, 1] < .85] = 0; f[np.abs(c[:, 0]) > 1.62] = 0; return f * (1 + .6 * (c[:, 1] > 4.2))
    G = Geo(); nb = 0
    for p, n, J, W in S.pick(6000, dens, rng, .086):
        hd = p[1] > 4.25; back = p[2] < .1; d = np.array([0, -1., -.25]) if not hd else np.array([.0, -.75, -.9]) + np.array([p[0] * .5, 0, 0]); d = nrm(d - n * (d @ n)); L = (.46 if not hd else .25) * (.8 + .4 * rng.random()); q = rng.random(); br = (3 if q < .55 else 2) if back and not hd else (1 if q < .4 else 0) if back else (2 if q < .10 else 1 if q < .42 else 0); c = mixc(WH, BL, .35 * rng.random()); feather(G, p + n * .03, nrm(d + n * (.24 + .18 * rng.random())), n, L, L * .62, c * .78, c * 1.05, J, W, rng, .34, .12, 3, br); nb += 1
    for p, n, J, W in S.pick(2600, lambda c, n: (np.abs(c[:, 0]) > 1.45) * 1., rng, .085):  # 날개 팔을 덮는 잔깃
        s = np.sign(p[0]); d = nrm(np.array([.55 * s, 0, -.85]) - n * (np.array([.55 * s, 0, -.85]) @ n)); L = .34 * (.8 + .4 * rng.random()); c = mixc(WH, BL, .3 * rng.random()); feather(G, p + n * .025, nrm(d + n * .22), n, L, L * .66, c * .8, c * 1.05, J, W, rng, .3, .05, 3, 2 if rng.random() < .25 and n[1] > 0 else 0); nb += 1
    log('깃털', nb); X = {'feath': G}
    def wing(s, n):
        m = np.array([s, 1, 1]); up = np.array([0, 1, 0]); PR = Geo(); CV = Geo(); hb, fb, ab = BI['wc' + n], BI['wb' + n], BI['wa' + n]; prim = []
        for i in range(NP_):
            t = i / (NP_ - 1); o = (WT + (WW - WT) * t ** 1.1); a = -.10 + 1.36 * t ** .9; d = np.array([math.cos(a), -.03, -math.sin(a)]); L = 3.05 - .16 * abs(i - 2.2) ** 1.25; prim.append((o, d)); c = mixc(WH, BL, .15); feather(PR, o * m + [0, .012 * i, 0], d * m, up, L, .52 - .012 * i, c * .85, c, BI[f'p{i}{n}'], O1, rng, .16 + .05 * rng.random(), .25, 7, 3 if i > 1 else 2, .05, -.035 * s)
        for i in range(NS):
            t = (i + .5) / NS; o = WW + (WE - WW) * t; a = 1.30 + .24 * t; d = np.array([math.cos(a), -.03, -math.sin(a)]); L = 2.10 - .25 * t; c = mixc(WH, BL, .2); feather(PR, o * m + [0, .012 * i, 0], d * m, up, L, .46, c * .85, c, BI[f's{i}{n}'], O1, rng, .20, .2, 6, 3, .06)
        for i in range(6): t = (i + .5) / 6; o = WE + (WS - WE) * t; c = mixc(WH, BL, .2); feather(PR, o * m, np.array([.10 * s, -.10, -1]), up, 1.65 - .25 * t, .50, c * .85, c, BI['wt' + n], O1, rng, .3, .2, 5, 2, .08)
        seg = [(WS, WE, ab, .34, 9), (WE, WW, fb, .25, 13), (WW, WT, hb, .16, 9)]
        for side in (1, -1):
            for row, (off, L0, wd) in enumerate(((-.10, 1.05, .34), (.06, .66, .27), (.22, .40, .22))):
                for a, b, bn, r, k in seg:
                    k = int(k * (1.25 if row else 1))
                    for i in range(k):
                        t = (i + .5 + rng.normal() * .12) / k; o = a + (b - a) * t; q = 1.40 if bn != hb else mixc([1.30], [.35], t)[0]; d = np.array([math.cos(q), 0, -math.sin(q)]); o = o + np.array([0, side * (r * (.9 - .5 * t if bn == hb else .82) + .03 * row), 0]) + np.array([0, 0, 1]) * off * 1.1; br = (2 if rng.random() < .55 else 3) if side > 0 else 0; c = mixc(WH, BL, .3 * rng.random()) * (1 if side > 0 else .9); fb_ = BI['wt' + n] if bn == ab else BI[f's{min(NS - 1, max(0, int((1 - t) * NS)))}{n}'] if bn == fb else BI[f'p{min(NP_ - 1, max(0, int(round(((1 - t) ** .91) * (NP_ - 1)))))}{n}']; feather(CV, o * m, nrm(d * m + [0, -side * (.10 + .05 * row), 0]), up * side, L0 * (.9 + .2 * rng.random()) * (1 if bn != hb else 1.05), wd * 1.1, c * .84, c, fb_, O1, rng, .18, .10, 3, br)
        for i in range(34):  # 앞날개 잔깃
            t = i / 33; a, b, bn, r = (WS, WE, ab, .36) if t < .33 else (WE, WW, fb, .25) if t < .72 else (WW, WT, hb, .14); u = (t / .33) if t < .33 else (t - .33) / .39 if t < .72 else (t - .72) / .28
            for e in (.9, .3, -.3, -.9): o = a + (b - a) * u; n_ = np.array([0, math.sin(e), math.cos(e)]); c = mixc(WH, BL, .25 * rng.random()); feather(CV, o * m + n_ * r * .85, nrm([.35 * s, math.sin(e) * .5, -.9]), n_, .34, .22, c * .85, c, bn, O1, rng, .5, .06, 3, 1 if rng.random() < .3 and e > 0 else 0)
        return PR, CV
    A = [wing(1, 'L'), wing(-1, 'R')]
    for k, i in (('prim', 0), ('cov', 1)): g = Geo(); [g.L.extend([(q[0], q[1], q[2], q[3], q[4], q[5], q[6] + g.n) for q in a[i].L]) or setattr(g, 'n', g.n + a[i].n) for a in A]; X[k] = g
    G = Geo()
    for i in range(9): a = (i - 4) * .13; d = np.array([math.sin(a), -.42, -math.cos(a)]); c = mixc(WH, BL, .15); feather(G, [.10 * (i - 4), 1.72 + .03 * (4 - abs(i - 4)), -1.28], d, [0, 1, 0], 2.35 - .10 * abs(i - 4), .52, c * .85, c, BI[f't{i}'], O1, rng, .22, .2, 6, 3, .06)
    for i in range(16): a = (i - 7.5) * .10; d = np.array([math.sin(a), -.36, -math.cos(a)]); c = mixc(WH, BL, .3 * rng.random()); feather(G, [.07 * (i - 7.5), 1.88 + .05 * (i % 2), -1.18], d, [0, 1, .2], .85, .32, c * .85, c, BI['tail1'], O1, rng, .3, .1, 3, 2)
    X['tail'] = G
    for k, g in X.items(): p = g.part(True); P[k] = shade(p, V, F, .72, .35) if k in ('feath', 'cov') else p
    G = Geo()
    for q, d, sz, c in (((0, 6.4, .75), (0, .5, .5), .62, 7), ((.62, 6.2, .55), (.5, .5, .4), .42, 5), ((-.62, 6.2, .55), (-.5, .5, .4), .42, 5)): x, n = snap(fn, T, np.array([q], float), 40, 0); cluster(G, x[0] - n[0] * .02, nrm(n[0] + np.array(d)), sz, c, BI['head'], O1, rng, .6)
    P['cr_head'] = G.part(); G = Geo()
    for s, n in ((1, 'L'), (-1, 'R')):
        for a, b, bn, t, sz in ((WE, WW, 'wb', .98, .62), (WE, WW, 'wb', .55, .42), (WW, WT, 'wc', .5, .40)): o = (a + (b - a) * t) * [s, 1, 1] + [0, .16, .10]; cluster(G, o, nrm([.3 * s, .8, .7]), sz, 5, BI[bn + n], O1, rng, .7)
    P['cr_wing'] = G.part(); G = Geo()
    for s, n in ((1, 'L'), (-1, 'R')): cluster(G, [.66 * s, .62, .38], nrm([.2 * s, .5, .8]), .34, 5, BI['lb' + n], O1, rng, .6)
    P['cr_claw'] = G.part(); n = mdl.save(out + '.bin', P, dict(bones=K.bones, wing=dict(S=WS.tolist(), E=WE.tolist(), W=WW.tolist(), T=WT.tolist(), np=NP_, ns=NS))); log('끝', {k: len(np.ravel(p['idx'])) // 3 for k, p in P.items()}, n // 1024, 'KB')
