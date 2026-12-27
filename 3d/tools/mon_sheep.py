"""뭉게양: 뭉게구름 같은 털을 두른 작은 양. 털옷(wool)은 따로 만들어 깎이면 벗겨진다."""
import sys, math, numpy as np
from sculpt import *
from parts import *
from PIL import Image
SC = .30
K = Clay(); B = K.bone
B('root', None, (0, 0, 0)); B('hip', 'root', (0, 1.55, -.72)); B('chest', 'hip', (0, 1.60, .38)); B('neck', 'chest', (0, 1.92, .98)); B('head', 'neck', (0, 2.30, 1.36)); B('jaw', 'head', (0, 2.17, 1.52)); B('tail', 'hip', (0, 1.78, -1.32))
for s, n in ((1, 'L'), (-1, 'R')): B('ear' + n, 'head', (.24 * s, 2.46, 1.28)); B('fa' + n, 'chest', (.36 * s, 1.25, .58)); B('fb' + n, 'fa' + n, (.38 * s, .72, .60)); B('fc' + n, 'fb' + n, (.38 * s, .20, .62)); B('ba' + n, 'hip', (.38 * s, 1.28, -.80)); B('bb' + n, 'ba' + n, (.42 * s, .74, -.96)); B('bc' + n, 'bb' + n, (.41 * s, .22, -.88))
K.ell((0, 1.50, -.55), (.58, .56, .80), 'hip', k=.4); K.ell((0, 1.54, .36), (.56, .60, .72), 'chest', k=.4); K.cone((0, 1.72, .72), (0, 2.18, 1.26), .38, .25, 'neck', .3)
K.ell((0, 2.36, 1.42), (.285, .285, .33), 'head', k=.16); K.cone((0, 2.30, 1.62), (0, 2.155, 1.99), .215, .150, 'head', .16); K.ell((0, 2.150, 2.055), (.125, .085, .075), 'head', k=.05, mat=5); K.cone((0, 2.12, 1.60), (0, 2.050, 1.95), .125, .085, 'jaw', .06)
for s in (1, -1):
    n = 'L' if s > 0 else 'R'; K.ell((.17 * s, 2.49, 1.60), (.12, .06, .10), 'head', k=.10); K.ell((.155 * s, 2.24, 1.60), (.13, .12, .17), 'head', k=.12)
    K.ell((.50 * s, 2.40, 1.27), (.285, .135, .055), 'ear' + n, (-.55, .15 * s, -.42 * s), .07, 1); K.dig((.50 * s, 2.43, 1.35), (.62 * s, 2.375, 1.36), .055, .035, .07)
    # 작은 뿔: 귀 위에서 바깥으로 동그랗게 말린다
    P = []; Rr = []
    for i in range(13): t = i / 12; a = -1.15 + t * 4.9; r = .235 - .115 * t; P.append(((.245 + .235 * t) * s, 2.56 + r * math.cos(a) - .10, 1.18 - r * math.sin(a) * -1 - .10)); Rr.append(.085 * (1 - t) ** .7 + .020)
    K.chain(P, Rr, 'head', .025, 3)
    K.chain([(.36 * s, 1.30, .56), (.38 * s, .74, .60), (.38 * s, .26, .60)], [.20, .115, .088], ['fa' + n, 'fb' + n], .12, 2); K.ell((.38 * s, .725, .625), (.105, .115, .105), 'fb' + n, k=.08, mat=2)
    K.chain([(.38 * s, 1.30, -.78), (.42 * s, .76, -.94), (.41 * s, .28, -.88)], [.27, .125, .090], ['ba' + n, 'bb' + n], .14, 2)
    for x, z, b in ((.38, .635, 'fc'), (.41, -.845, 'bc')):
        for q in (-1, 1): K.cone((x * s + .040 * q, .20, z - .010), (x * s + .054 * q, .055, z + .055), .068, .078, b + n, .018, 4)
    K.dig((.228 * s, 2.395, 1.650), (.228 * s, 2.395, 1.650), .104, .104, .02)
    K.dig((.050 * s, 2.165, 2.125), (.070 * s, 2.185, 2.09), .012, .016, .012)
K.dig((0, 2.10, 2.13), (0, 2.150, 2.14), .010, .010, .012)
for a, b in (((-.11, 2.10, 1.98), (-.05, 2.078, 2.08)), ((-.05, 2.078, 2.08), (.05, 2.078, 2.08)), ((.05, 2.078, 2.08), (.11, 2.10, 1.98)), ((.11, 2.10, 1.98), (.155, 2.13, 1.82)), ((-.11, 2.10, 1.98), (-.155, 2.13, 1.82))): K.dig(a, b, .010, .010, .014)
K.cone((0, 1.70, -1.20), (0, 1.52, -1.46), .13, .10, 'tail', .10)
T = K.table()
@njit(fastmath=True, cache=True)
def disp(x, y, z, mt, lod):
    if mt == 3: r = math.sqrt((y - 2.46) ** 2 + (z - 1.08) ** 2); a = math.atan2(y - 2.46, z - 1.08); return .006 * math.sin(a * 21 + 3 * gn(x * 4, y * 4, z * 4, 4)) + (.0018 * gn(x * 40, y * 40, z * 40, 5) if lod > 0 else 0.)
    if mt == 4: return .003 * math.sin(y * 90 + 2 * gn(x * 6, y * 6, z * 6, 4)) + (.002 * gn(x * 40, y * 90, z * 40, 5) if lod > 0 else 0.)
    if mt == 5: f1, f2, c = wor(x * 40, y * 40, z * 40, 7); return .0035 * (sst(0., .4, f2 - f1) - .6)
    h = .016 * fbm(x * 2.2, y * 2.2, z * 2.2, 3, 11)
    if lod > 0: st = gn(x * 6, y * 5, z * 4, 13); h += .0045 * math.sin(x * 40 + y * 34 + st * 7) + .006 * fbm(x * 14, y * 14, z * 9, 3, 14)
    if lod > 1: h += .0025 * gn(x * 70 + st * 5, y * 60, z * 40, 15) + .001 * gn(x * 130, y * 130, z * 80, 16)
    return h
@njit(fastmath=True, cache=True)
def fn(T, x, y, z, lod):
    d, i = clay(T, x, y, z, 0.)
    if d < .2 and lod >= 0: d -= disp(x, y, z, int(T[i, 11]), lod)
    return d
@njit(fastmath=True, cache=True)
def paint(T, x, y, z, nx, ny, nz_, cv, ao, o):
    n1 = fbm(x * 1.6, y * 1.6, z * 1.6, 4, 51); n2 = fbm(x * 7, y * 7, z * 7, 3, 53); n3 = gn(x * 50, y * 50, z * 30, 55); d, i = clay(T, x, y, z, 0.); mt = int(T[i, 11]); o[3] = 0.; o[5] = 0.
    if mt == 3: a = math.atan2(y - 2.46, z - 1.08); k = clp(.5 + .5 * math.sin(a * 21 + 3 * gn(x * 4, y * 4, z * 4, 4)) + n2 * .5, 0., 1.); tp = sst(.30, .47, abs(x)); q = mix(.45, 1.05, sst(.2, .9, cv)); o[0], o[1], o[2], o[4], o[5] = mix(mix(.34, .58, k), .30, tp * .5) * q, mix(mix(.235, .44, k), .20, tp * .5) * q, mix(mix(.14, .30, k), .12, tp * .5) * q, .40, .25; return
    if mt == 4: k = clp(y * 5 + n2, 0., 1.); q = .5 + .6 * cv; o[0], o[1], o[2], o[4] = mix(.060, .13, k) * q, mix(.042, .090, k) * q, mix(.032, .066, k) * q, .38; return
    if mt == 5: q = .5 + .6 * cv; o[0], o[1], o[2], o[4], o[5] = .30 * q, .135 * q, .120 * q, .26, .5; return
    k = clp(.5 + n1 * 1.2 + n2 * .5, 0., 1.); hd = sst(1.15, 1.45, z) * sst(1.9, 2.1, y); lg = sst(.95, .45, y)
    r, g, b = mix(.80, .90, k), mix(.655, .765, k), mix(.560, .670, k)  # 깎인 몸: 분홍 기운 도는 우윳빛
    r, g, b = mix(r, mix(.215, .295, k), hd), mix(g, mix(.140, .195, k), hd), mix(b, mix(.105, .145, k), hd); bz = sst(.10, .035, abs(x) + n2 * .03) * sst(1.55, 1.70, z) * hd * sst(2.18, 2.28, y); r, g, b = mix(r, .72, bz * .72), mix(g, .58, bz * .72), mix(b, .46, bz * .72)
    ey = math.sqrt((abs(x) - .228) ** 2 + (y - 2.395) ** 2 + (z - 1.650) ** 2); rg = sst(.165, .112, ey) * hd; r, g, b = mix(r, .60, rg * .55), mix(g, .44, rg * .55), mix(b, .33, rg * .55); mz = sst(1.88, 2.02, z) * hd; r, g, b = mix(r, .42, mz * .6), mix(g, .27, mz * .6), mix(b, .22, mz * .6)
    r, g, b = mix(r, .235, lg), mix(g, .155, lg), mix(b, .115, lg); ei = 0.
    if mt == 1: ei = sst(.45, .85, 1 - cv) * sst(.30, .40, abs(x)); r, g, b = mix(r, .60, ei), mix(g, .33, ei), mix(b, .28, ei)
    c = sst(.25, .95, cv); q = mix(.45, 1.08, c) * (1 + n2 * .16 + n3 * .10); o[0], o[1], o[2] = r * q, g * q, b * q; o[4] = .82; o[5] = .30 * ei + .10
    o[3] = clp((.75 - .30 * hd - .35 * lg + .2 * n2) * (1 - ei * .8) * (1 - mz * .8) * sst(.108, .145, ey), 0., 1.)
# ── 털옷 ── 크고 작은 구름 덩어리
KW = Clay(); KW.bones, KW.bi = K.bones, K.bi; rg = np.random.default_rng(21)
KW.ell((0, 1.60, -.62), (.86, .80, .86), 'hip', k=.3); KW.ell((0, 1.66, .34), (.84, .83, .84), 'chest', k=.3); KW.ell((0, 1.98, .82), (.60, .58, .50), 'neck', k=.3)
def lump(c, r, b): KW.ell(tuple(c), (r * (.95 + .1 * rg.random()), r * (.88 + .1 * rg.random()), r * (.95 + .1 * rg.random())), b, k=.12)
n_ = 0
for i in range(400):
    u = rg.random() * 2 - 1; a = rg.random() * 6.283; s_ = math.sqrt(1 - u * u); q = np.array([s_ * math.cos(a), u, s_ * math.sin(a)]); c = np.array([0, 1.62, -.14]) + q * np.array([.76, .70, 1.10])
    if c[1] < 1.12 or (c[2] > .55 and c[1] > 1.75): continue
    r = .27 + .17 * rg.random()
    if any(np.linalg.norm(c - np.array(t[1:4])) < (r + t[4]) * .66 for t in KW.t[3:]): continue
    lump(c, r, 'hip' if c[2] < -.15 else 'chest'); n_ += 1
for a in range(9): t = a / 9 * 6.283; lump((.43 * math.cos(t), 2.02 + .42 * math.sin(t), .98 - .10 * math.sin(t)), .23 + .05 * rg.random(), 'neck')
NB = len(KW.t)
for c, r in (((0, 2.72, 1.33), .215), ((.155, 2.66, 1.22), .17), ((-.155, 2.66, 1.22), .17), ((.09, 2.655, 1.49), .135), ((-.10, 2.65, 1.48), .130), ((0, 2.62, 1.12), .19)): lump(c, r, 'head')
for c, r in (((0, 1.72, -1.60), .21), ((.13, 1.60, -1.64), .16), ((-.12, 1.63, -1.68), .16), ((0, 1.48, -1.62), .14)): lump(c, r, 'tail')
TW = KW.table(); log('구름', n_, len(TW))
@njit(fastmath=True, cache=True)
def curl(x, y, z):
    """돌돌 말린 털 뭉치"""
    w = .10 * gn(x * 4, y * 4, z * 4, 31); f1, f2, c = wor(x * 7.4 + w, y * 7.4 + w, z * 7.4, 33); r = .5 + .5 * math.cos(f1 * 21 + c * 40 + 2.6 * gn(x * 8, y * 8, z * 8, 35)); return r * sst(.0, .26, f2 - f1), sst(-.06, .34, f2 - f1), c
@njit(fastmath=True, cache=True)
def fw(T, x, y, z, lod):
    d, i = clay(T, x, y, z, 0.)
    if d < .2 and lod >= 0:
        d -= .030 * fbm(x * 3.2, y * 3.2, z * 3.2, 2, 41)
        if lod > 0: r, e, c = curl(x, y, z); d -= .020 * r + .020 * e - .020
        if lod > 1: d -= .0045 * gn(x * 46, y * 46, z * 46, 43) + .002 * gn(x * 90, y * 90, z * 90, 45)
    return d
@njit(fastmath=True, cache=True)
def pw(T, x, y, z, nx, ny, nz_, cv, ao, o):
    n1 = fbm(x * 1.4, y * 1.4, z * 1.4, 3, 61); n2 = fbm(x * 9, y * 9, z * 9, 3, 63); r, e, c = curl(x, y, z); k = clp(.5 + n1 + n2 * .4, 0., 1.); lo = sst(1.75, 1.05, y); R, G_, B_ = mix(.90, .97, k), mix(.875, .945, k), mix(.845, .915, k); R, G_, B_ = mix(R, .92, lo * .55), mix(G_, .80, lo * .55), mix(B_, .78, lo * .55)
    s = sst(.2, .95, cv) * (.55 + .45 * e) * (.80 + .20 * r); R, G_, B_ = mix(R * .70, R, s), mix(G_ * .66, G_, s), mix(B_ * .70, B_, s); q = 1 + n2 * .10; o[0], o[1], o[2] = R * q, G_ * q, B_ * q; o[3] = clp(.62 + .25 * n2 + .22 * r, 0., 1.); o[4] = .92; o[5] = .55
if __name__ == '__main__':
    out = sys.argv[1]; res = int(sys.argv[2]) if len(sys.argv) > 2 else 1024; tg = int(sys.argv[3]) if len(sys.argv) > 3 else 11000; h = float(sys.argv[4]) if len(sys.argv) > 4 else .026
    V, N, F = mesh(fn, T, (-.95, -.06, -1.75), (.95, 2.95, 2.25), h, tg); vm, F2, uv = unwrap(V, N, F, res, smooth=(fn, T)); V2, N2 = V[vm], N[vm]; Vs, Ns, Fs = mesh(fw, TW, (-1.25, .70, -2.05), (1.25, 3.05, 1.75), h * 1.25, int(tg * .8)); vs, Fs2, us = unwrap(Vs, Ns, Fs, res, smooth=(fw, TW)); Vs2, Ns2 = Vs[vs], Ns[vs]
    tri, bc = raster(uv, F2, res); AO = ao_bake(V2, N2, F2, tri, bc, V, F, res // 2, 48, 1.2, 0.); C, NN, M = bake(fn, paint, T, V2, N2, F2, tri, bc, AO.astype(np.float32), res // 2, .003); write(out + '_body', C, NN, M, tri); log('몸')
    tri, bc = raster(us, Fs2, res); AO = ao_bake(Vs2, Ns2, Fs2, tri, bc, Vs, Fs, res // 2, 48, 1.2, 0.); C, NN, M = bake(fw, pw, TW, Vs2, Ns2, Fs2, tri, bc, AO.astype(np.float32), res // 2, .004); write(out + '_wool', C, NN, M, tri); log('털옷')
    ix = lambda a, m: np.clip((a * m).astype(int), 0, m - 1); fl = np.array(Image.open(out + '_body_c.webp'))[..., 3] / 255.; idx, w = skin(T, V2, 13.); col = np.zeros((len(V2), 4)); col[:, 0] = fl[ix(uv[:, 1], res), ix(uv[:, 0], res)]; si, sw = skin(TW, Vs2, 7.); cw = np.ones((len(Vs2), 4))
    P = {'body': dict(pos=V2 * SC, nor=N2, uv=uv, idx=F2, jnt=idx, wgt=w, col=col), 'wool': dict(pos=Vs2 * SC, nor=Ns2, uv=us, idx=Fs2, jnt=si, wgt=sw, col=cw)}
    n = mdl.save(out + '.bin', P, dict(bones=[[a, b, [v * SC for v in p]] for a, b, p in K.bones])); log('끝', {k: len(np.ravel(p['idx'])) // 3 for k, p in P.items()}, n // 1024, 'KB')
