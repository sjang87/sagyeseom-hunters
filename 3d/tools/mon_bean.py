"""콩이: 보송보송한 콩알 몸, 머리에 돋은 떡잎, 손뜨개 목도리와 가죽 주머니. 크게 조각한 뒤 0.2배로 줄인다."""
import sys, math, numpy as np
from sculpt import *
from parts import *
from PIL import Image
SC = .2
K = Clay(); B = K.bone
B('root', None, (0, 0, 0)); B('hip', 'root', (0, .42, 0)); B('chest', 'hip', (0, 1.05, .02)); B('stem1', 'chest', (0, 2.12, -.02)); B('stem2', 'stem1', (.02, 2.36, -.05)); B('sc1', 'chest', (0, .99, -.70)); B('sc2', 'sc1', (.02, .66, -.92))
for s, n in ((1, 'L'), (-1, 'R')): B('ua' + n, 'chest', (.58 * s, .90, .10)); B('fa' + n, 'ua' + n, (.80 * s, .73, .22)); B('leg' + n, 'hip', (.30 * s, .42, 0)); B('ft' + n, 'leg' + n, (.31 * s, .15, .04)); B('leaf' + n, 'stem2', (.03 * s + .02, 2.56, -.02))
K.ell((0, .80, -.03), (.75, .72, .65), 'hip', k=.5); K.ell((0, 1.50, .03), (.655, .67, .575), 'chest', k=.5)
for s, n in ((1, 'L'), (-1, 'R')):
    K.ell((.335 * s, 1.275, .425), (.185, .130, .13), 'chest', (0, .4 * s, 0), .16); K.ell((.24 * s, 1.725, .455), (.15, .05, .06), 'chest', (.25, .3 * s, .10 * s), .12)
    K.chain([(.56 * s, .90, .08), (.80 * s, .73, .22), (.92 * s, .58, .37)], [.150, .120, .132], ['ua' + n, 'fa' + n], .13, 1); K.ell((.935 * s, .54, .41), (.145, .15, .15), 'fa' + n, k=.06, mat=1); K.ell((.84 * s, .595, .50), (.055, .06, .085), 'fa' + n, (.5, .3 * s, 0), .05, 1)
    K.cone((.30 * s, .44, 0), (.31 * s, .15, .03), .20, .155, 'leg' + n, .14, 1); K.ell((.315 * s, .125, .135), (.215, .135, .32), 'ft' + n, (0, .12 * s, 0), .10, 1)
    for i in (-1, 0, 1): K.ell(((.32 + .115 * i) * s + .03 * s, .105, .415 - .03 * abs(i)), (.068, .075, .085), 'ft' + n, k=.045, mat=1)
    K.dig((.255 * s, 1.512, .548), (.255 * s, 1.512, .548), .160, .160, .035)
for a, b in (((-.120, 1.302, .620), (-.062, 1.268, .640)), ((-.062, 1.268, .640), (0, 1.258, .648)), ((0, 1.258, .648), (.062, 1.268, .640)), ((.062, 1.268, .640), (.120, 1.302, .620))): K.dig(a, b, .016, .016, .025)
K.ell((0, 1.385, .600), (.040, .028, .034), 'chest', k=.05)
K.chain([(0, 2.06, -.02), (.02, 2.36, -.05), (.02, 2.58, -.01)], [.085, .056, .052], ['stem1', 'stem2'], .14, 2)
# 옆구리 주머니
PC = (-.735, .60, .16); K.ell(PC, (.115, .185, .205), 'hip', (0, .12, .10), .02, 3); K.ell((-.79, .70, .16), (.088, .115, .215), 'hip', (0, .12, .16), .012, 4); K.ell((-.885, .655, .17), (.030, .042, .042), 'hip', (0, .1, .1), .006, 5)
T = K.table()
S0 = np.array([.60, 1.06, 0.]); S1 = np.array([-.72, .66, .14]); SD = S1 - S0; SN = np.cross(SD, [0, 0, 1.]); SN /= np.linalg.norm(SN); SK = float(SN @ S0); sn0, sn1, sn2 = [float(v) for v in SN]
@njit(fastmath=True, cache=True)
def step_(a, x): return 1. if x > a else 0.
@njit(fastmath=True, cache=True)
def leafd(x, y, z):
    """떡잎 두 장: 숟가락처럼 오목하고 끝이 뒤로 젖혀진다"""
    s = 1. if x > .02 else -1.; px, py, pz = (x - .02) * s, y - 2.555, z + .015; ca, sa = .80, .60; u = px * ca + py * sa; w = -px * sa + py * ca; q = pz + .10 * u * u * s; L = .74; t = u / L
    w -= -.52 * u * u + .06 * math.sin(max(0., min(1., t)) * 3.14) ; W = .285 * max(0., math.sin(3.14159 * min(1., max(0., t * .84 + .13)))) ** .62 if t < 1.04 else 0.; v = abs(q); w -= .75 * v * v - .02; e = v - W
    if t < 0: e = math.sqrt(max(e, 0.) ** 2 + (t * L) ** 2) if t < -.02 else e
    if t > .98: e = max(e, (t - .98) * L)
    return e, w, u, v, t, W, s
@njit(fastmath=True, cache=True)
def leaf_(x, y, z, lod):
    e, w, u, v, t, W, s = leafd(x, y, z); th = .036 * (1 - .35 * t) * (1 - .35 * min(1., v / max(W, .05)) ** 2)
    if lod >= 0:
        vn_ = math.exp(-(v / (.016 + .010 * (1 - t))) ** 2) * .016
        if lod > 0: k = (u - v * .85) * 9.5; a = abs(k - math.floor(k) - .5) * 2; vn_ += .0065 * sst(.80, 1., a) * sst(1.02, .75, v / max(W, .05)) + .0025 * fbm(x * 14, y * 14, z * 14, 3, 91)
        th -= vn_ if w > 0 else -vn_ * 1.3
    return max(e * .7, abs(w) - th) * .8
@njit(fastmath=True, cache=True)
def disp(x, y, z, mt, lod, d):
    if mt == 2: return .004 * math.sin(math.atan2(z, x) * 5 + y * 9) + (.0016 * gn(x * 60, y * 22, z * 60, 5) if lod > 0 else 0.)
    if mt >= 3 and mt < 5:
        h = .008 * fbm(x * 7, y * 7, z * 7, 3, 61)
        if lod > 0: f1, f2, c = wor(x * 44, y * 44, z * 44, 62); h += .0032 * (sst(0., .4, f2 - f1) - .6) * 1.
        if mt == 4 and lod > 0: b = math.sqrt(((z - .16) / .19) ** 2 + ((y - .70) / .10) ** 2); st = abs(b - .86); h -= .006 * sst(.05, .0, st); h += .008 * sst(.022, .0, st) * sst(.0, .5, math.sin(math.atan2(y - .70, (z - .16) * .52) * 46))
        return h
    if mt == 5: r = math.sqrt((y - .655) ** 2 + (z - .17) ** 2); return .004 * math.sin(r * 260) - .02 * sst(.008, .004, math.sqrt((abs(z - .17) - .012) ** 2 + (y - .655) ** 2))
    h = .012 * fbm(x * 1.9, y * 1.9, z * 1.9, 3, 11)
    # 콩의 배꼽: 배 앞의 오목한 금
    if z > .2: a = (y - .70) / .15; b = x / .040; r = math.sqrt(a * a + b * b); h += .016 * math.exp(-((r - 1.) / .28) ** 2) - .012 * sst(1., .4, r)
    if mt == 0 and abs(x * sn0 + y * sn1 + z * sn2 - SK) < .12:  # 가죽 끈
        q = abs(x * sn0 + y * sn1 + z * sn2 - SK); e = sst(.066, .056, q); h = h * (1 - e) + e * .026; 
        if lod > 0: st = sst(.010, .004, abs(q - .044)); h += e * (-.004 * st + .005 * st * sst(.2, .6, math.sin((x * .9 - y * .45 + z * 1.2) * 105)) + .0025 * fbm(x * 20, y * 20, z * 20, 2, 63))
    if mt == 1: h += .004 * fbm(x * 6, y * 6, z * 6, 2, 12)
    if lod > 0: h += .0035 * fbm(x * 9, y * 9, z * 9, 3, 13)
    if lod > 1: h += .0016 * gn(x * 60, y * 60, z * 60, 15) + .0008 * gn(x * 120, y * 120, z * 120, 16)
    return h
@njit(fastmath=True, cache=True)
def fn(T, x, y, z, lod):
    d, i = clay(T, x, y, z, 0.)
    if d < .2 and lod >= 0: d -= disp(x, y, z, int(T[i, 11]), lod, d)
    if y > 2.35: d = smin(d, leaf_(x, y, z, lod), .05)
    return d
@njit(fastmath=True, cache=True)
def paint(T, x, y, z, nx, ny, nz_, cv, ao, o):
    n1 = fbm(x * 1.7, y * 1.7, z * 1.7, 4, 51); n2 = fbm(x * 8, y * 8, z * 8, 3, 53); n3 = gn(x * 55, y * 55, z * 55, 55); d, i = clay(T, x, y, z, 0.); mt = int(T[i, 11]); o[3] = 0.; o[5] = 0.
    if y > 2.40 and leaf_(x, y, z, 0) < d:
        e, w, u, v, t, W, s = leafd(x, y, z); k = clp(t * .7 + n1 * .9 + n2 * .4, 0., 1.); r, g, b = mix(.115, .17, k), mix(.30, .40, k), mix(.028, .040, k); vn_ = math.exp(-(v / .020) ** 2); q = (u - v * .85) * 9.5; a = abs(q - math.floor(q) - .5) * 2; vn_ = max(vn_, .55 * sst(.78, 1., a) * sst(1.02, .75, v / max(W, .05)))
        r, g, b = mix(r, .42, vn_ * .55), mix(g, .60, vn_ * .55), mix(b, .16, vn_ * .55); ed = sst(.86, 1.0, v / max(W, .05)); r, g, b = mix(r, .36, ed * .4), mix(g, .46, ed * .4), mix(b, .08, ed * .4); q = .72 + .32 * min(1., cv); o[0], o[1], o[2], o[4], o[5] = r * q, g * q, b * q, .38 + .12 * n2, 1.; return
    if mt == 2: k = sst(2.1, 2.5, y); q = .7 + .35 * cv; o[0], o[1], o[2], o[4], o[5] = mix(.40, .20, k) * q, mix(.56, .42, k) * q, mix(.18, .07, k) * q, .42, .8; return
    if mt == 3 or mt == 4:
        k = clp(.5 + n1 * 1.2 + n2 * .8, 0., 1.); r, g, b = mix(.165, .30, k), mix(.070, .145, k), mix(.028, .062, k); wr = sst(.55, 1.05, cv) * .5; r, g, b = mix(r, .52, wr), mix(g, .30, wr), mix(b, .15, wr); q = mix(.35, 1.1, sst(.2, .9, cv)); o[0], o[1], o[2], o[4], o[5] = r * q, g * q, b * q, .52 - .10 * wr + .1 * n2, .0
        if mt == 4: bb = math.sqrt(((z - .16) / .19) ** 2 + ((y - .70) / .10) ** 2); st = sst(.03, .01, abs(bb - .86)) * sst(.0, .5, math.sin(math.atan2(y - .70, (z - .16) * .52) * 46)); o[0], o[1], o[2] = mix(o[0], .70, st), mix(o[1], .56, st), mix(o[2], .36, st)
        return
    if mt == 5: rr = math.sqrt((y - .655) ** 2 + (z - .17) ** 2); k = .5 + .5 * math.sin(rr * 260); q = .5 + .6 * cv; o[0], o[1], o[2], o[4] = mix(.42, .58, k) * q, mix(.24, .36, k) * q, mix(.10, .17, k) * q, .32; return
    sq = abs(x * sn0 + y * sn1 + z * sn2 - SK)
    if mt == 0 and sq < .062:
        k = clp(.5 + n1 * 1.2 + n2 * .8, 0., 1.); r, g, b = mix(.17, .30, k), mix(.075, .145, k), mix(.030, .065, k); ed = sst(.045, .06, sq); r, g, b = r * (1 - .5 * ed), g * (1 - .5 * ed), b * (1 - .5 * ed); st = sst(.010, .005, abs(sq - .044)) * sst(.2, .6, math.sin((x * .9 - y * .45 + z * 1.2) * 105)); r, g, b = mix(r, .70, st), mix(g, .56, st), mix(b, .36, st); o[0], o[1], o[2], o[4] = r, g, b, .50; return
    k = clp(.5 + n1 * 1.3 + n2 * .35, 0., 1.); up = sst(1.0, 2.15, y - z * .35 + n1 * .25); r, g, b = mix(.40, .50, k), mix(.62, .71, k), mix(.170, .230, k); r, g, b = mix(r, .215, up * .70), mix(g, .470, up * .70), mix(b, .060, up * .70)
    bl = sst(.62, .20, math.sqrt((x / .56) ** 2 + ((y - .68) / .62) ** 2)) * sst(.1, .4, z); r, g, b = mix(r, .74, bl * .75), mix(g, .77, bl * .75), mix(b, .42, bl * .75)
    fc = sst(.75, .25, math.sqrt((x / .62) ** 2 + ((y - 1.43) / .42) ** 2)) * sst(.2, .45, z); r, g, b = mix(r, .60, fc * .55), mix(g, .72, fc * .55), mix(b, .30, fc * .55)
    ck = sst(.185, .05, math.sqrt((abs(x) - .385) ** 2 + ((y - 1.300) * 1.2) ** 2 + ((z - .50) * .5) ** 2) + n2 * .02); r, g, b = mix(r, .90, ck * .78), mix(g, .34, ck * .78), mix(b, .26, ck * .78)
    sp = sst(.24, .15, wor(x * 5.5, y * 5.5, z * 5.5, 75)[0] + n2 * .05) * step_(.66, wor(x * 5.5, y * 5.5, z * 5.5, 75)[2]) * up; r, g, b = mix(r, .46, sp * .5), mix(g, .60, sp * .5), mix(b, .16, sp * .5)
    hl = 0.
    if z > .2: a = math.sqrt(((y - .70) / .15) ** 2 + (x / .040) ** 2); hl = sst(1.15, .7, a); r, g, b = mix(r, .20, hl * .85), mix(g, .12, hl * .85), mix(b, .045, hl * .85)
    mo = 0.
    if z > .55 and y < 1.34 and y > 1.21 and abs(x) < .16: mo = sst(.75, .35, cv); r, g, b = mix(r, .22, mo * .9), mix(g, .055, mo * .9), mix(b, .045, mo * .9)
    lm = 1. if mt == 1 else 0.
    if lm > 0: tp = sst(.34, .06, y) if y < .45 else sst(.74, .56, y); r, g, b = mix(r, .62, .35 + tp * .4), mix(g, .70, .35 + tp * .4), mix(b, .30, .35 + tp * .4)
    c = sst(.25, .95, cv); q = mix(.55, 1.08, c) * (1 + n2 * .10 + n3 * .05); o[0], o[1], o[2] = r * q, g * q * mix(.96, 1., c), b * q
    ey = math.sqrt((abs(x) - .255) ** 2 + (y - 1.512) ** 2 + (z - .548) ** 2); o[3] = clp((.80 - .30 * fc - .25 * lm + .20 * n2) * sst(.166, .215, ey) * (1 - mo) * (1 - hl), 0., 1.); o[4] = .78 - .15 * ck; o[5] = .55 + .3 * lm
# ── 목도리 ── 몸을 두른 고리와 뒤에서 묶은 두 가닥
KS = Clay(); KS.bones, KS.bi = K.bones, K.bi
YC = 1.005
for x0, x1, x2, bn in ((.10, .20, .24, 1), (-.09, -.10, -.20, 1)): KS.chain([(x0 * .3, .98, -.74), (x1, .66 + .03 * x0, -.90), (x2, .34 if x0 > 0 else .44, -.965)], [.10, .125, .14], ['sc1', 'sc2'], .05, 6)
KS.ell((0, .985, -.755), (.155, .125, .105), 'sc1', k=.03, mat=7)
TS = KS.table()
@njit(fastmath=True, cache=True)
def knit(u, v):
    """뜨개코: u 코, v 단"""
    fu, fv = u - math.floor(u), v - math.floor(v); a = abs(fu - .5) * 2; q = fv + (a - .5) * .55; q -= math.floor(q); return math.sqrt(max(0., 1 - (q * 2 - 1) ** 2)) * (1 - .75 * sst(.82, 1., a) - .75 * sst(.18, .0, a))
@njit(fastmath=True, cache=True)
def scarf(T0, TS, x, y, z, lod):
    b, i = clay(T0, x, y, z, 0.); an = math.atan2(x, z); yc = 1.000 + .035 * math.cos(an) * -1. + .012 * math.sin(an * 3 + 1); f = 1 + .16 * math.sin(an * 2 + .6) + .06 * math.sin(an * 7); hw = .118 * f; q = (y - yc) / hw; th = .062 * math.sqrt(max(0., 1 - min(1., abs(q)) ** 2.4)) + .012; e = max(abs(b - .040) - th, (abs(q) - 1) * hw)
    if lod >= 0:
        fd = .5 + .5 * math.sin(q * 5.2 + 1.2 * math.sin(an * 2.3)); e -= .016 * fd * (1 - q * q if abs(q) < 1 else 0)
        if lod > 0: e -= .020 * knit(an * 11.0, (y - yc) * 15.5 + .4 * math.sin(an * 2.3))
    t = 1e3
    if z < -.5:
        p, j = clay(TS, x, y, z, 0.); mt = int(TS[j, 11])
        if mt == 7: t = p - (.010 * math.sin(math.atan2(y - .985, x) * 5 + 2) + (.016 * knit(math.atan2(y - .985, x) * 2.6, math.sqrt(x * x + (y - .985) ** 2) * 16) if lod > 0 else 0.))
        else:  # 납작하게: 앞뒤로 눌린 가닥
            ax, ay, az = TS[j, 1], TS[j, 2], TS[j, 3]; bx, by, bz = TS[j, 4] - ax, TS[j, 5] - ay, TS[j, 6] - az; l2 = bx * bx + by * by + bz * bz; s = ((x - ax) * bx + (y - ay) * by + (z - az) * bz) / l2; s = max(0., min(1., s)); cx, cy, cz = ax + bx * s, ay + by * s, az + bz * s; r = TS[j, 7] + (TS[j, 8] - TS[j, 7]) * s; dx = x - cx; dn = (z - cz) * .95 + (y - cy) * (-bz / math.sqrt(l2)) * .9; cu = .30 * dx * dx / r; hx = abs(dx) - r; t = max(hx, abs(dn + cu) - .030)
            if s >= 1.: t = max(t, cy - .004 - y if True else 0.)
            if lod > 0: t -= .016 * knit(dx * 15 + 40, y * 15.5 + 40)
            t *= .8
    return smin(e, t, .03)
@njit(fastmath=True, cache=True)
def fs(TA, x, y, z, lod): n = int(TA[0, 0]); return scarf(TA[1:n + 1], TA[n + 1:], x, y, z, lod)
@njit(fastmath=True, cache=True)
def ps(TA, x, y, z, nx, ny, nz_, cv, ao, o):
    n1 = fbm(x * 3, y * 3, z * 3, 3, 71); n2 = fbm(x * 30, y * 30, z * 30, 2, 73); an = math.atan2(x, z); w = 0.; yy = y if z < -.80 and y < .93 else 9.
    if yy < 9.: w = sst(.0, .012, .035 - abs((yy - .47) if x > .02 else (yy - .56))) 
    q = mix(.22, 1.10, sst(.30, .92, cv)) * (1 + .25 * n1 + .35 * n2); c = .80; o[0], o[1], o[2] = mix(c, .95, w) * q, mix(c, .95, w) * q, mix(c, .95, w) * q; o[3] = w; o[4] = .92; o[5] = .25
TB = T[:2]; TA = np.zeros((1 + len(TB) + len(TS), T.shape[1])); TA[0, 0] = len(TB); TA[1:len(TB) + 1] = TB; TA[len(TB) + 1:] = TS  # 몸통 두 덩어리만
if __name__ == '__main__':
    out = sys.argv[1]; res = int(sys.argv[2]) if len(sys.argv) > 2 else 1024; tg = int(sys.argv[3]) if len(sys.argv) > 3 else 11000; h = float(sys.argv[4]) if len(sys.argv) > 4 else .022
    V, N, F = mesh(fn, T, (-1.2, -.06, -.80), (1.2, 3.25, .90), h, tg); vm, F2, uv = unwrap(V, N, F, res, smooth=(fn, T)); V2, N2 = V[vm], N[vm]; Vs, Ns, Fs = mesh(fs, TA, (-.98, .14, -1.20), (.98, 1.32, .92), h * .8, int(tg * .55)); vs, Fs2, us = unwrap(Vs, Ns, Fs, res // 2, smooth=(fs, TA)); Vs2, Ns2 = Vs[vs], Ns[vs]
    oc = np.concatenate([V, Vs]); of = np.concatenate([F, Fs + len(V)]); tri, bc = raster(uv, F2, res); AO = ao_bake(V2, N2, F2, tri, bc, oc, of, res // 2, 48, 1.1, 0.); C, NN, M = bake(fn, paint, T, V2, N2, F2, tri, bc, AO.astype(np.float32), res // 2, .003); write(out + '_body', C, NN, M, tri); log('몸')
    r2 = res // 2; tri, bc = raster(us, Fs2, r2); AO = ao_bake(Vs2, Ns2, Fs2, tri, bc, oc, of, r2 // 2, 48, .8, 0.); C, NN, M = bake(fs, ps, TA, Vs2, Ns2, Fs2, tri, bc, AO.astype(np.float32), r2 // 2, .003); write(out + '_scarf', C, NN, M, tri); log('목도리')
    idx, w = skin(T, V2, 14.); BI = K.bi; lf = np.array([y > 2.45 and leaf_(x, y, z, 0) < clay(T, x, y, z, 0.)[0] for x, y, z in V2]); idx[lf] = 0; w[lf] = 0; a = lf & (V2[:, 0] > .02); b = lf & ~a; idx[a, 0] = BI['leafL']; idx[b, 0] = BI['leafR']; w[lf, 0] = 1
    ix = lambda a, m: np.clip((a * m).astype(int), 0, m - 1); fl = np.array(Image.open(out + '_body_c.webp'))[..., 3] / 255.; col = np.zeros((len(V2), 4)); col[:, 0] = fl[ix(uv[:, 1], res), ix(uv[:, 0], res)]; col[:, 1] = lf
    si = np.zeros((len(Vs2), 4), int); sw = np.zeros((len(Vs2), 4)); c = BI['chest']; back = Vs2[:, 2] < -.72; t1 = np.clip((.94 - Vs2[:, 1]) / .12, 0, 1) * (Vs2[:, 2] < -.6); t2 = np.clip((.74 - Vs2[:, 1]) / .22, 0, 1) * t1; si[:] = [c, BI['sc1'], BI['sc2'], BI['hip']]; hp = np.clip((1.02 - Vs2[:, 1]) / .3, 0, .35) * (1 - t1); sw[:] = np.column_stack([(1 - t1) * (1 - hp), t1 * (1 - t2), t2, (1 - t1) * hp])
    P = {'body': dict(pos=V2 * SC, nor=N2, uv=uv, idx=F2, jnt=idx, wgt=w, col=col), 'scarf': dict(pos=Vs2 * SC, nor=Ns2, uv=us, idx=Fs2, jnt=si, wgt=sw, col=np.zeros((len(Vs2), 4)))}
    n = mdl.save(out + '.bin', P, dict(bones=[[a, b, [v * SC for v in p]] for a, b, p in K.bones])); log('끝', {k: len(np.ravel(p['idx'])) // 3 for k, p in P.items()}, n // 1024, 'KB')
