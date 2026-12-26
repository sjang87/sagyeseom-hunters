"""통박거북"""
import sys, math, numpy as np
from sculpt import *
from parts import *
from PIL import Image
K = Clay(); B = K.bone
B('root', None, (0, 0, 0)); B('hip', 'root', (0, 1.5, -.2)); B('shell', 'hip', (0, 1.7, -.25)); B('neck1', 'hip', (0, 1.75, 1.85)); B('neck2', 'neck1', (0, 2.08, 2.65)); B('head', 'neck2', (0, 2.42, 3.25)); B('jaw', 'head', (0, 2.24, 3.45))
for s, n in ((1, 'L'), (-1, 'R')): B('fa' + n, 'hip', (1.30 * s, 1.55, 1.35)); B('fb' + n, 'fa' + n, (1.78 * s, 1.02, 1.80)); B('fc' + n, 'fb' + n, (1.80 * s, .34, 1.95)); B('ba' + n, 'hip', (1.20 * s, 1.45, -1.65)); B('bb' + n, 'ba' + n, (1.60 * s, .98, -1.75)); B('bc' + n, 'bb' + n, (1.58 * s, .34, -1.95))
for i, p in enumerate(((0, 1.35, -2.6), (0, 1.02, -3.25), (0, .82, -3.85), (0, .80, -4.45), (0, .92, -5.0))): B(f'tail{i + 1}', 'hip' if not i else f'tail{i}', p)
K.ell((0, 1.45, -.2), (1.75, .62, 2.2), 'hip', k=.2)
K.chain([(0, 1.62, 1.5), (0, 1.84, 2.1), (0, 2.12, 2.70), (0, 2.42, 3.25)], [.76, .66, .55, .53], ['neck1', 'neck1', 'neck2'], .25)
K.ell((0, 2.58, 3.62), (.60, .53, .70), 'head', (.08, 0, 0), .15); K.ell((0, 2.50, 4.14), (.43, .36, .47), 'head', (.18, 0, 0), .18); K.cone((0, 2.48, 4.42), (0, 2.21, 4.60), .235, .08, 'head', .10, 4)
K.ell((0, 2.17, 3.70), (.46, .20, .62), 'jaw', (.05, 0, 0), .05); K.ell((0, 2.12, 4.18), (.30, .13, .36), 'jaw', (-.06, 0, 0), .08, 4)
for s in (1, -1):
    n = 'L' if s > 0 else 'R'; K.ell((.40 * s, 2.84, 3.80), (.25, .17, .33), 'head', (.15, .3 * s, 0), .10); K.ell((.42 * s, 2.42, 3.46), (.28, .33, .40), 'head', k=.14)
    K.chain([(1.15 * s, 1.62, 1.25), (1.74 * s, 1.08, 1.78), (1.80 * s, .42, 1.95)], [.62, .50, .46], ['fa' + n, 'fb' + n], .22, 1); K.ell((1.82 * s, .22, 2.06), (.54, .25, .58), 'fc' + n, k=.2, mat=1)
    K.chain([(1.05 * s, 1.50, -1.55), (1.58 * s, 1.0, -1.72), (1.58 * s, .42, -1.92)], [.68, .55, .48], ['ba' + n, 'bb' + n], .22, 1); K.ell((1.60 * s, .22, -1.86), (.53, .25, .58), 'bc' + n, k=.2, mat=1)
    for i in range(5): a = (-.95 + i * .475); K.cone((1.82 * s + .44 * math.sin(a), .20, 2.10 + .44 * math.cos(a)), (1.82 * s + .74 * math.sin(a), .07, 2.10 + .74 * math.cos(a)), .125, .045, 'fc' + n, .035, 4)
    for i in range(4): a = (-.72 + i * .48); K.cone((1.60 * s + .44 * math.sin(a), .19, -1.84 + .44 * math.cos(a)), (1.60 * s + .70 * math.sin(a), .07, -1.84 + .70 * math.cos(a)), .125, .045, 'bc' + n, .035, 4)
for x in (-.19, 0, .19): K.dig((x, 2.335, 3.55), (x * .8, 2.285, 4.50), .034, .042, .03)
for s in (1, -1): K.dig((.515 * s, 2.70, 3.93), (.515 * s, 2.70, 3.93), .178, .178, .03)
K.chain([(0, 1.45, -2.3), (0, 1.02, -3.25), (0, .82, -3.85), (0, .80, -4.45), (0, .92, -5.0)], [.34, .20, .155, .125, .11], ['tail1', 'tail2', 'tail3', 'tail4'], .15, 5); K.ell((0, 1.02, -5.48), (.50, .47, .60), 'tail5', (.15, 0, 0), .06, 6)
T = K.table()
CY, CZ, RX, RYU, RYD, RZ = 1.66, -.28, 2.14, 2.42, .60, 2.66
el = lambda e, a: (math.cos(e) * math.sin(a), math.sin(e), math.cos(e) * math.cos(a)); D = math.radians
SD = [el(D(e), D(a)) for e, a in ((40, 0), (68, 0), (86, 180), (62, 180), (37, 180))] + [el(D(e), D(a) * s) for s in (1, -1) for e, a in ((34, 44), (42, 78), (42, 113), (33, 147))] + [el(D(3), D(7.5 + 15 * i)) for i in range(24)]
SD = np.array(SD); BURST = np.zeros(len(SD)); BURST[[1, 2, 6, 9, 10]] = 1  # 깨지면 속이 드러나는 자리
@njit(fastmath=True, cache=True)
def step_(a, x): return 1. if x > a else 0.
@njit(fastmath=True, cache=True)
def shell(x, y, z):
    """등딱지: 거리, 단위 방향, 판 번호, 판 중심 거리, 경계까지, 깨질 자리 경계까지"""
    az = math.atan2(x, z - CZ); up = .26 * math.exp(-(az / .55) ** 2) + .16 * math.exp(-((abs(az) - 3.1416) / .42) ** 2); h = y - CY - up * sst(1.6, 0., y - CY); ry = RYU - up if h > 0 else RYD; px, py, pz = x / RX, h / ry, (z - CZ) / RZ
    e = 2.25; r = (abs(px) ** e + abs(py) ** e + abs(pz) ** e) ** (1 / e); g = 1e-6 + math.sqrt((px / RX) ** 2 + (py / ry) ** 2 + (pz / RZ) ** 2) / max(1e-6, math.sqrt(px * px + py * py + pz * pz)); d = (r - 1) / g; l = 1 / max(1e-6, math.sqrt(px * px + py * py + pz * pz)); ux, uy, uz = px * l, py * l, pz * l
    if h > 0: d -= .10 * math.exp(-(uy / .10) ** 2)
    f1 = 9.; f2 = 9.; i1 = 0; b1 = 9.; b0 = 9.
    for i in range(SD.shape[0]):
        q = math.sqrt((ux - SD[i, 0]) ** 2 + (uy - SD[i, 1]) ** 2 + (uz - SD[i, 2]) ** 2) * (1. if i < 13 else 1.75)
        if q < f1: f2 = f1; f1 = q; i1 = i
        elif q < f2: f2 = q
        if BURST[i] > 0: b1 = min(b1, q)
        else: b0 = min(b0, q)
    return d, ux, uy, uz, i1, f1, f2 - f1, b0 - b1, az
@njit(fastmath=True, cache=True)
def shdisp(x, y, z, s, lod, lid):
    d, ux, uy, uz, i, f1, gp, bu, az = s; m = 1. if i < 13 else .55; h = 0.
    if uy < -.02: return .02 * fbm(x * 2, y * 2, z * 2, 3, 12) - .02 * sst(.05, 0., gp)
    h += m * .075 * (1 - min(1., f1 / .42) ** 2) - (.045 * m + .012) * sst(.085, .0, gp + .02 * gn(x * 5, y * 5, z * 5, 3)); rg = f1 * 31 + 1.6 * gn(x * 1.5, y * 1.5, z * 1.5, 4); h += m * .0030 * (.4 + .6 * sst(.2, .45, gp * 1.4 + .25 * gn(x * 2, y * 2, z * 2, 77)) * 0. + .5 * gn(x * 3, y * 3, z * 3, 78)) * math.sin(rg) * sst(.03, .12, f1) + .012 * fbm(x * 1.7, y * 1.7, z * 1.7, 3, 5)
    if lid == 0:
        q = sst(.0, .055, bu + .05 * gn(x * 4, y * 4, z * 4, 6)); 
        if q > 0:
            sw1, sw2, sc = wor(x * 4.6, y * 4.6, z * 4.6, 33); fl = -.20 - .10 * sst(0., .5, bu) + .05 * fbm(x * 2.5, y * 2.5, z * 2.5, 3, 34) + .020 * fbm(x * 11, y * 11, z * 11, 3, 35) + .026 * sst(.20, .10, sw1) * step_(.20, sc); h = mix(h, fl, q)
            if lod > 1: h += q * .003 * gn(x * 70, y * 70, z * 70, 36)
    if lod > 0: h += .0016 * math.sin(f1 * 260 + 3 * gn(x * 4, y * 4, z * 4, 7)) * m + .0022 * fbm(x * 13, y * 13, z * 13, 2, 8); w1, w2, c = wor(x * 9, y * 9, z * 9, 9); h -= .006 * sst(.16, .05, w1) * step_(.80, c)
    return h
@njit(fastmath=True, cache=True)
def skdisp(T, x, y, z, i, lod):
    mt = int(T[i, 11])
    if mt == 4: h = .006 * math.sin(z * 30 + 4 * gn(x * 4, y * 4, z * 4, 3)) + (.002 * gn(x * 50, y * 50, z * 50, 5) if lod > 0 else 0.); return h
    if mt == 5: a = math.atan2(x, y - 1.); return .030 * math.cos(3 * a + z * 7.5) + .012 * fbm(x * 9, y * 9, z * 4, 3, 13) + (.003 * math.sin(a * 24 + z * 20) if lod > 0 else 0.)
    if mt == 6: a = math.atan2(x, y - 1.02); return .012 * math.cos(a * 9) + .006 * fbm(x * 6, y * 6, z * 6, 3, 14) + (.0012 * gn(x * 60, y * 60, z * 60, 15) if lod > 0 else 0.)
    h = .035 * fbm(x * 1.6, y * 1.6, z * 1.6, 2, 11)
    if mt == 1:  # 다리: 큰 비늘
        q = 4.6 + 2.2 * sst(.9, .3, y); f1, f2, c = wor(x * q, y * q * 1.15, z * q, 21); t = math.sqrt(sst(.0, .42, f2 - f1)); h += .034 * (t - .55) * (.6 + .5 * c); g1, g2, c2 = wor(x * 14, y * 14, z * 14, 22); h += .006 * (math.sqrt(sst(0., .4, g2 - g1)) - .6)
    else:  # 목과 얼굴: 주름과 잔비늘
        nk = sst(3.45, 3.0, z); h += .040 * nk * math.sin(z * 17 + 3.2 * gn(x * 1.6, y * 1.6, z * 1.2, 23) + abs(x) * 3) * (.6 + .4 * gn(x * 2, y * 2, z * 2, 24)); q = 9. + 3 * nk; f1, f2, c = wor(x * q, y * q, z * q * .85, 25); h += (.020 - .006 * nk) * (math.sqrt(sst(0., .45, f2 - f1)) - .6) * (.6 + .5 * c)
    if lod > 0: g1, g2, c = wor(x * 30, y * 30, z * 30, 26); h += .0040 * (math.sqrt(sst(0., .5, g2 - g1)) - .6)
    if lod > 1: h += .0010 * gn(x * 70, y * 70, z * 70, 27)
    return h
@njit(fastmath=True, cache=True)
def fn(T, x, y, z, lod):
    lid = 1 if T[0, 12] > 0 else 0; s = 1e3
    if x * x / 6.6 + (y - 1.9) ** 2 / 7.5 + (z - CZ) ** 2 / 10. < 1:
        q = shell(x, y, z); s = q[0]
        if abs(s) < .5 and lod >= 0: s -= shdisp(x, y, z, q, lod, lid)
        s *= .85
        if lid: s = max(s, -(s + .105 + .03 * gn(x * 3, y * 3, z * 3, 41))); s = max(s, (.014 - q[7] + (.03 * gn(x * 6, y * 6, z * 6, 42) if lod >= 0 else 0.)) * 1.6); return s
    if lid: return s
    d, i = clay(T, x, y, z, 0.)
    if d < .25 and lod >= 0: d -= skdisp(T, x, y, z, i, lod)
    return min(d, s)
@njit(fastmath=True, cache=True)
def rind(x, y, z, az, n1, n2, n3, o):
    """수박 무늬"""
    w = az * 15. / 2 + 1.5 * fbm(x * 1.1, y * 1.1, z * 1.1, 3, 61) + .9 * fbm(x * 5, y * 5, z * 5, 3, 62); c = math.cos(w * 2); st = sst(-.18, .20, c + 1.1 * fbm(x * 9, y * 9, z * 9, 3, 63)); v = .5 + n2; pr, pg, pb = mix(.20, .33, v), mix(.34, .47, v), mix(.075, .13, v); k = sst(.0, .5, fbm(x * 15, y * 15, z * 15, 2, 64) + .1); pr, pg, pb = mix(pr, .08, k * .45), mix(pg, .19, k * .45), mix(pb, .035, k * .45)
    dr, dg, db = mix(.010, .024, v), mix(.050, .092, v), mix(.012, .024, v); o[0], o[1], o[2] = mix(pr, dr, st), mix(pg, dg, st), mix(pb, db, st)
@njit(fastmath=True, cache=True)
def paint(T, x, y, z, nx, ny, nz_, cv, ao, o):
    lid = 1 if T[0, 12] > 0 else 0; n1 = fbm(x * 1.3, y * 1.3, z * 1.3, 4, 51); n2 = fbm(x * 6, y * 6, z * 6, 3, 53); n3 = gn(x * 34, y * 34, z * 34, 55); q = shell(x, y, z); d, i = clay(T, x, y, z, 0.); mt = int(T[i, 11]); hh = shdisp(x, y, z, q, 0, lid); s = (q[0] - hh) * .85
    if lid or s < d - skdisp(T, x, y, z, i, 0):
        az = q[8]; in_ = q[0] < -.055 if lid else (sst(.0, .05, q[7] + .05 * gn(x * 4, y * 4, z * 4, 6)) > .02)
        if in_:  # 속살
            dp = -q[0]; w = sst(.030, .075, dp + n2 * .02); wr = sst(.075, .13, dp + n2 * .03); r, g, b = mix(.16, .72, w), mix(.32, .78, w), mix(.06, .52, w); fr = clp(.5 + n2 * 1.2 + n3 * .3, 0., 1.); r, g, b = mix(r, mix(.62, .86, fr), wr), mix(g, mix(.018, .085, fr), wr), mix(b, mix(.022, .060, fr), wr)
            sw1, sw2, sc = wor(x * 4.6, y * 4.6, z * 4.6, 33); sd = sst(.19, .15, sw1) * step_(.20, sc) * wr * (0. if lid else 1.); r, g, b = mix(r, .012, sd), mix(g, .007, sd), mix(b, .005, sd); o[0], o[1], o[2], o[3], o[4], o[5] = r, g, b, 0., mix(.30, .14, sd), 1. - sd * .2; return
        if q[2] < -.02:
            k = .5 + n1 + n2; o[0], o[1], o[2], o[3], o[4], o[5] = mix(.38, .52, k), mix(.30, .40, k), mix(.13, .18, k), 0., .5, .1; return
        rind(x, y, z, az, n1, n2, n3, o); c = sst(.3, .95, cv); gr = sst(.10, .0, q[6]); m = mix(.40, 1.12, c) * (1 + n3 * .05); r, g, b = o[0] * m, o[1] * m, o[2] * m; r, g, b = mix(r, .16, gr * .7), mix(g, .11, gr * .7), mix(b, .045, gr * .7); rm = sst(.16, .02, q[2]); r, g, b = mix(r, .46, rm * .45), mix(g, .40, rm * .45), mix(b, .14, rm * .45)
        sc_ = sst(.30, .62, ridge(x * 3.1, y * 5.3, z * 3.1, 3, 66)) * .35; r, g, b = mix(r, .33, sc_), mix(g, .36, sc_), mix(b, .20, sc_); dt = sst(.02, .42, fbm(x * 2.1, y * 2.1, z * 2.1, 4, 65) - .06 + (1 - c) * .45 + sst(.5, .0, q[2]) * .10) * .72; r, g, b = mix(r, .30, dt), mix(g, .235, dt), mix(b, .13, dt); o[0], o[1], o[2] = r, g, b; o[3] = 0.; o[4] = clp(.20 + dt * .75 + gr * .35 + n2 * .14, .12, .95); o[5] = (1 - dt) * (1 - gr) * .9; return
    if mt == 4:
        k = clp(.5 + .5 * math.sin(z * 22 + 5 * gn(x * 3, y * 3, z * 3, 71)) + n2, 0., 1.); o[0], o[1], o[2], o[3], o[4], o[5] = mix(.10, .34, k), mix(.065, .245, k), mix(.035, .13, k), 0., .28, .45; return
    if mt == 5: k = clp(.5 + n2 * 1.6 + n1, 0., 1.); c = sst(.3, 1., cv); m = mix(.4, 1.1, c); o[0], o[1], o[2], o[3], o[4], o[5] = mix(.10, .26, k) * m, mix(.16, .25, k) * m, mix(.03, .08, k) * m, 0., .62, .2; return
    if mt == 6: rind(x, y, z, math.atan2(x, y - 1.02) * 1.2, n1, n2, n3, o); o[3], o[4], o[5] = 0., clp(.16 + n2 * .1, .1, .5), 1.; return
    k = clp(.5 + n1 * 1.3 + n2 * .7, 0., 1.); c = sst(.3, .98, cv); r, g, b = mix(.215, .40, k), mix(.185, .335, k), mix(.115, .205, k)
    if mt == 1: f1, f2, c2 = wor(x * (4.6 + 2.2 * sst(.9, .3, y)), y * (4.6 + 2.2 * sst(.9, .3, y)) * 1.15, z * (4.6 + 2.2 * sst(.9, .3, y)), 21); pl = sst(.12, .5, f2 - f1); r, g, b = mix(r, .46, pl * .55 * c2), mix(g, .375, pl * .55 * c2), mix(b, .195, pl * .55 * c2)
    else: hd = sst(3.3, 3.7, z); yl = hd * sst(.1, .5, fbm(x * 3, y * 3, z * 3, 3, 72) + .25); r, g, b = mix(r, .52, yl * .6), mix(g, .40, yl * .6), mix(b, .16, yl * .6); gl = sst(.1, .45, fbm(x * 2, y * 2, z * 2, 3, 73)); r, g, b = mix(r, .20, gl * .4), mix(g, .25, gl * .4), mix(b, .10, gl * .4)
    if mt == 0 and z > 3.45 and abs(y - (2.335 - .053 * (z - 3.55))) < .055 and cv < .55: r, g, b = .36, .11, .09
    m = mix(.44, 1.12, c) * (1 + n3 * .06); ds = sst(.5, .05, y + n1 * .3) * .5; r, g, b = r * m, g * m * mix(.94, 1., c), b * m * mix(.88, 1., c); r, g, b = mix(r, .42, ds * .6), mix(g, .34, ds * .6), mix(b, .22, ds * .6); o[0], o[1], o[2], o[3], o[4], o[5] = r, g, b, 0., clp(.62 + .2 * (1 - c) + n2 * .2, .35, .95), .12
def mleaf(g, o, d, up, L, J, W, rng):
    """수박 잎: 깊게 갈라진 잎"""
    d = nrm(d); s = nrm(np.cross(up, d)); z = np.cross(d, s); c0, c1 = np.array([.035, .115, .025]) * (.8 + .5 * rng.random()), np.array([.12, .25, .06]); P = [np.asarray(o, float)]; N = [z]; C = [[*(c1 * 1.3), .1]]; I = []
    pts = [(-.30, .10), (-.52, .30), (-.20, .34), (-.62, .62), (-.24, .60), (-.34, .92), (-.10, .78), (0, 1.12), (.10, .78), (.34, .92), (.24, .60), (.62, .62), (.20, .34), (.52, .30), (.30, .10)]
    for i, (a, b) in enumerate(pts): r2 = a * a + b * b; P.append(P[0] + s * a * L + d * b * L - z * L * (.22 * r2) + z * L * .05 * (1 if i % 2 else -1) + rng.normal(size=3) * .012 * L); N.append(nrm(z + s * a * .6 + d * b * .3)); C.append([*mixc(c0, c1, .35 + .3 * rng.random()), .2 + .8 * b])
    for i in range(len(pts) - 1): I += [0, i + 1, i + 2]
    g.add(P, N, I, C, J, W)
def melon(g, o, ax, r, J, W, rng):
    t, b, n = frame(ax, rng.random() * 6); P = []; N = []; C = []; m, k = 7, 20
    for i in range(m + 1):
        th = i / m * math.pi
        for j in range(k + 1): a = j / k * 6.28319; e = (t * math.cos(a) + b * math.sin(a)) * math.sin(th) + n * math.cos(th) * 1.12; P.append(np.asarray(o) + e * r); N.append(nrm(e)); C.append([*(np.array([.018, .075, .018]) if (j + (i % 2) * .3) % 2 < 1 else np.array([.26, .42, .10])), 0])
    g.add(P, N, grid_idx(m + 1, k + 1), C, J, W)
def make(T, out, name, res, tg, h, lo, hi, dist=2.6, occ=None):
    V, N, F = mesh(fn, T, lo, hi, h, tg); vm, F2, uv = unwrap(V, N, F, res, smooth=(fn, T)); V2, N2 = V[vm], N[vm]; tri, bc = raster(uv, F2, res); AO = ao_bake(V2, N2, F2, tri, bc, *(occ or (V, F)), res // 2, 40, dist, 0.); C, NN, M = bake(fn, paint, T, V2, N2, F2, tri, bc, AO.astype(np.float32), res // 2, .0035 if res > 900 else .006); write(out + '_' + name, C, NN, M, tri); log(name, '굽기'); return V, F, V2, N2, F2, uv
if __name__ == '__main__':
    out = sys.argv[1]; res = int(sys.argv[2]) if len(sys.argv) > 2 else 1024; tg = int(sys.argv[3]) if len(sys.argv) > 3 else 26000; h = float(sys.argv[4]) if len(sys.argv) > 4 else .05
    V, F, V2, N2, F2, uv = make(T, out, 'body', res, tg, h, (-2.75, -.12, -6.2), (2.75, 4.5, 5.0)); T2 = T.copy(); T2[0, 12] = 7; LV, LF, L2, LN, LF2, luv = make(T2, out, 'lid', res // 2, tg // 9, h * .9, (-2.4, 2.0, -2.6), (2.4, 4.6, 2.4), 1.2, (V, F))
    idx, w = skin(T, V2, 10.); sh = np.array([shell(*v)[0] for v in V2]); bd = np.array([clay(T, *v, 0.)[0] for v in V2]); q = sh - .02 < bd; SH = K.bi['shell']; idx[q] = 0; w[q] = 0; idx[q, 0] = SH; w[q, 0] = 1; col = np.zeros((len(V2), 4)); col[:, 2] = q; O1 = (1, 0, 0, 0)
    P = {'body': dict(pos=V2, nor=N2, uv=uv, idx=F2, jnt=idx, wgt=w, col=col), 'lid': dict(pos=L2, nor=LN, uv=luv, idx=LF2, jnt=np.tile([SH, 0, 0, 0], (len(L2), 1)), wgt=np.tile([1., 0, 0, 0], (len(L2), 1)), col=np.zeros((len(L2), 4)))}
    T3 = T2.copy(); T3[0, 12] = 0; rng = np.random.default_rng(8); S = Skin(V2, N2, F2, idx, w); BI = K.bi; G = Geo()
    def full(p, it=16):  # 깨지기 전의 등딱지 겉
        p = np.array(p, float)
        for _ in range(it):
            q = shell(*p); e = .01; g = np.array([shell(p[0] + e, p[1], p[2])[0] - q[0], shell(p[0], p[1] + e, p[2])[0] - q[0], shell(p[0], p[1], p[2] + e)[0] - q[0]]); g = nrm(g); p = p - g * q[0] * .9
        return p, g
    for i in range(9):  # 등을 타고 자란 덩굴
        a = 2.6 + i * .42 + rng.normal() * .1; p = np.array([1.9 * math.sin(a), 2.0, CZ + 2.35 * math.cos(a)]); hd = rng.normal() * .5; n = 16; L = 3.0 + 1.4 * rng.random(); Q = []; NN = []; d = np.array([-math.sin(a), 1.2, -math.cos(a)])
        for k in range(n + 1): q, m = full(p); Q.append(q + m * .05); NN.append(m); d = nrm(d + rng.normal(size=3) * .30 + np.cross(m, d) * hd * .12); d = nrm(d - m * (d @ m)); p = q + d * L / n
        Q, NN = np.array(Q), np.array(NN); tube(G, Q, np.linspace(.045, .012, n + 1), [.13, .19, .05], SH, O1, 5)
        for k in range(1, n + 1):
            f = Q[k] - Q[k - 1]; s = nrm(np.cross(NN[k], f)) * (1 if k % 2 else -1)
            if rng.random() < .86: mleaf(G, Q[k] + NN[k] * .07, nrm(s + nrm(f) * .5 + NN[k] * .25), nrm(NN[k] + s * .15), .30 + .20 * rng.random(), SH, O1, rng)
            if rng.random() < .22: flower(G, Q[k] + NN[k] * .14 - s * .08, nrm(NN[k] + rng.normal(size=3) * .3), .11 + .03 * rng.random(), [.88, .66, .04], [.80, .42, .02], SH, O1, rng, 5, .12, .6, .62)
            if rng.random() < .10: melon(G, Q[k] + NN[k] * .13 - s * .2, nrm(f), .11 + .08 * rng.random(), SH, O1, rng)
            if rng.random() < .22: tt = np.linspace(0, 1, 13)[:, None]; an = tt * 17; e = nrm(s - nrm(f) * .4); c = Q[k] + e * tt * .30 + NN[k] * (.05 + .14 * tt); tube(G, c + (NN[k] * np.cos(an) + np.cross(e, NN[k]) * np.sin(an)) * .035 * (1 - tt * .5), np.linspace(.008, .003, 13), [.22, .32, .08], SH, O1, 3)
    P['flora'] = shade(G.part(), V, F, .35, .5); G = Geo()
    tb = [BI[f'tail{i}'] for i in range(1, 6)]
    for k in range(13): z = -2.75 - k * .16; x, n = snap(fn, T, np.array([[.4 * math.cos(k * 2.4), 1.0 + .4 * math.sin(k * 2.4), z]]), 12, 0); J, W = S.at(x[0]); mleaf(G, x[0], nrm(n[0] + [0, .25, -.5]), nrm([0, 1, 0] + n[0] * .3), .30 + .12 * rng.random(), J, W, rng)
    for k in range(5): a = k / 5 * 6.28; mleaf(G, [.05 * math.cos(a), .98 + .05 * math.sin(a), -4.98], nrm([math.cos(a), math.sin(a) + .2, .5]), nrm([math.cos(a) * .4, .6 + math.sin(a) * .4, -1]), .34, BI['tail5'], O1, rng)
    P['tleaf'] = shade(G.part(), V, F, .5, .5); G = Geo()
    for p, d, sz, c in (((.45, 3.6, -1.9), (.2, .7, -.7), .95, 7), ((-.75, 3.1, -2.2), (-.4, .5, -.8), .62, 5), ((1.6, 3.0, .6), (.9, .6, .2), .55, 5)): q, n = full(p); cluster(G, q - n * .08, nrm(n + np.array(d) * .8), sz, c, SH, O1, rng)
    P['cr_shell'] = G.part(); G = Geo(); x, n = snap(fn, T, np.array([[0, 3.4, 3.55], [0, 3.2, 3.20]], float), 14, 0); cluster(G, x[0] - n[0] * .04, nrm(n[0] + [0, .2, -.6]), .40, 5, BI['head'], O1, rng, .5); cluster(G, x[1] - n[1] * .04, nrm(n[1] + [0, .1, -.8]), .28, 4, BI['head'], O1, rng, .5); P['cr_head'] = G.part(); G = Geo()
    for s, n in ((1, 'L'), (-1, 'R')): x, m = snap(fn, T, np.array([[2.15 * s, 1.30, 2.45]], float), 20, 0); cluster(G, x[0] - m[0] * .06, nrm(m[0] + [0, .5, 0]), .44, 6, BI['fb' + n], O1, rng, .6)
    P['cr_paw'] = G.part(); n = mdl.save(out + '.bin', P, dict(bones=K.bones)); log('끝', {k: len(np.ravel(p['idx'])) // 3 for k, p in P.items()}, n // 1024, 'KB')
