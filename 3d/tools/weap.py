"""무기 조각: 검과 방패, 큰 망치, 활. 길이는 미터(안에서는 5배). 손잡이 가운데가 원점, +Y 날 방향, X 날 폭, Z 두께"""
import sys, os, math, numpy as np
from sculpt import *
from parts import *
import mdl
from arm import pat, S
PI = math.pi; NM = 32; L0 = 1 + NM; WC = 48
@njit(fastmath=True, cache=True)
def cat5(T, i, k, n, t):
    """n 개 값 사이를 부드럽게"""
    q = clp(t, 0., 1.) * (n - 1); j = min(n - 2, int(q)); f = q - j; a, b, c, d = T[i, k + max(0, j - 1)], T[i, k + j], T[i, k + j + 1], T[i, k + min(n - 1, j + 2)]
    return b + .5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)))
@njit(fastmath=True, cache=True)
def wlay(T, i, x, y, z, lod):
    """한 덩어리: 거리, u(길이), v(둘레), e(가장자리 정도), 축거리"""
    k = int(T[i, 0]); sy = int(T[i, 1])
    if sy == 1 or sy == 4: x = abs(x)
    if sy == 2: y = abs(y)
    if sy == 3 or sy == 4: z = abs(z)
    px, py, pz = x - T[i, 2], y - T[i, 3], z - T[i, 4]
    if k in (2, 3, 4, 6, 7, 8): px, py, pz = T[i, 20] * px + T[i, 21] * py + T[i, 22] * pz, T[i, 23] * px + T[i, 24] * py + T[i, 25] * pz, T[i, 26] * px + T[i, 27] * py + T[i, 28] * pz
    a, b, c = T[i, 5], T[i, 6], T[i, 7]; e = -9.; ax = 1.
    if k == 1:
        bx, by, bz = a - T[i, 2], b - T[i, 3], c - T[i, 4]; l2 = bx * bx + by * by + bz * bz + 1e-9; t = clp((px * bx + py * by + pz * bz) / l2, 0., 1.); qx, qy, qz = px - bx * t, py - by * t, pz - bz * t; ax = math.sqrt(qx * qx + qy * qy + qz * qz); d = ax - (T[i, 8] + (T[i, 9] - T[i, 8]) * t); l = math.sqrt(l2); u = t * l; v = math.atan2(qx, qz) * T[i, 8] if abs(by) > .5 * l else math.atan2(qy, qz) * T[i, 8]
    elif k == 2:
        k0 = math.sqrt((px / a) ** 2 + (py / b) ** 2 + (pz / c) ** 2); k1 = math.sqrt((px / a / a) ** 2 + (py / b / b) ** 2 + (pz / c / c) ** 2); d = k0 * (k0 - 1) / max(k1, 1e-9); u = py; v = math.atan2(px, pz); ax = math.sqrt(px * px + pz * pz); v = v if T[i, 10] == 14 else v * max(a, c)
    elif k == 3:
        r = T[i, 8]; ex, ey, ez = abs(px) - a + r, abs(py) - b + r, abs(pz) - c + r; d = math.sqrt(max(ex, 0.) ** 2 + max(ey, 0.) ** 2 + max(ez, 0.) ** 2) + min(max(ex, max(ey, ez)), 0.) - r; u, v = py, (px if abs(pz) / c > abs(px) / a else pz); e = max(ex, max(ey, ez)) - r
    elif k == 4:  # 날
        L = T[i, 29]; u = py / L; uc = clp(u, 0., 1.); hw = cat5(T, i, 30, 5, uc); ut = T[i, 35]; hw *= math.sqrt(max(0., 1 - (max(0., uc - ut) / (1 - ut)) ** T[i, 43])) if uc > ut else 1.; hw = max(hw, .004); cx = px - T[i, 37] * uc * uc
        if T[i, 41] > 0:
            f = py * T[i, 42]; f -= math.floor(f); s = T[i, 41] * (f if f < .7 else (1 - f) / .3) * sst(.02, .10, uc) * sst(1., .85, uc)
            if T[i, 44] == 0: hw += s
            elif cx < 0: hw += s
        q = clp(cx / hw, -1.2, 1.2); t0 = T[i, 36] * (1 - .42 * uc); bv = T[i, 40]
        if T[i, 44] == 0: th = t0 * min(1., (1.02 - abs(q)) / bv) * (1 - .10 * abs(q))
        else: th = t0 * min(1., (1.02 - q) / bv) * (math.sqrt(max(0., 1 - ((-q - .8) / .22) ** 2)) if q < -.8 else 1.)
        if T[i, 39] > 0: th -= T[i, 39] * sst(T[i, 38], T[i, 38] * .55, abs(q)) * sst(.02, .06, uc) * sst(.80, .66, uc)
        th = max(th, .0068); sl = t0 / max(bv * hw, .01); cf = 1 / math.sqrt(1 + min(sl, 1.2) ** 2); dz = (abs(pz) - th) * cf; dx = abs(cx) - hw; d = max(dz, dx) if dx < 0 or dz < 0 else math.sqrt(dx * dx + dz * dz); d = max(d, max(-py, py - L)); u = py; v = cx; e = q; ax = uc
    elif k == 5:  # 휘어진 막대(이차 곡선)
        x0, y0, z0 = T[i, 2], T[i, 3], T[i, 4]; x2, y2, z2 = T[i, 29], T[i, 30], T[i, 31]; bt = 0.; bd = 1e9
        for j in range(9):
            t = j / 8.; w0, w1, w2 = (1 - t) ** 2, 2 * t * (1 - t), t * t; q = (x0 * w0 + a * w1 + x2 * w2 - x) ** 2 + (y0 * w0 + b * w1 + y2 * w2 - y) ** 2 + (z0 * w0 + c * w1 + z2 * w2 - z) ** 2
            if q < bd: bd = q; bt = t
        st = .0625
        for _ in range(7):
            for sg in (-1., 1.):
                t = clp(bt + sg * st, 0., 1.); w0, w1, w2 = (1 - t) ** 2, 2 * t * (1 - t), t * t; q = (x0 * w0 + a * w1 + x2 * w2 - x) ** 2 + (y0 * w0 + b * w1 + y2 * w2 - y) ** 2 + (z0 * w0 + c * w1 + z2 * w2 - z) ** 2
                if q < bd: bd = q; bt = t
            st *= .5
        t = bt; w0, w1, w2 = (1 - t) ** 2, 2 * t * (1 - t), t * t; qx, qy, qz = x - (x0 * w0 + a * w1 + x2 * w2), y - (y0 * w0 + b * w1 + y2 * w2), z - (z0 * w0 + c * w1 + z2 * w2); tx, ty, tz = 2 * (1 - t) * (a - x0) + 2 * t * (x2 - a), 2 * (1 - t) * (b - y0) + 2 * t * (y2 - b), 2 * (1 - t) * (c - z0) + 2 * t * (z2 - c); l = math.sqrt(tx * tx + ty * ty + tz * tz) + 1e-9; nx, ny = ty / l, -tx / l; inp = qx * nx + qy * ny; fl = T[i, 32]; r = T[i, 8] + (T[i, 9] - T[i, 8]) * t; r = r * (1 + T[i, 33] * math.sin(t * PI)); al = (qx * tx + qy * ty + qz * tz) / l; ax = math.sqrt(inp * inp + (qz / fl) ** 2 + al * al) if fl != 1. else math.sqrt(qx * qx + qy * qy + qz * qz); d = (ax - r) * (1. if fl <= 1 else min(1., (1 / fl) + abs(inp) / max(ax, 1e-6) * (1 - 1 / fl))) if fl > 1 else (ax - r) * fl; u = t * (math.sqrt((a - x0) ** 2 + (b - y0) ** 2) + math.sqrt((x2 - a) ** 2 + (y2 - b) ** 2)); v = math.atan2(inp, qz / fl) * r * fl
    elif k == 6: q = math.sqrt(px * px + pz * pz); ax = q; dx = q - T[i, 8]; f = max(T[i, 29], .01); d = (math.sqrt(dx * dx + (py / f) ** 2) - T[i, 9]) * min(1., f); u = math.atan2(px, pz) * T[i, 8]; v = math.atan2(py, dx) * T[i, 9]
    elif k == 7:  # 돌려 깎은 모양
        y0, y1 = T[i, 29], T[i, 30]; t = (py - y0) / (y1 - y0); r = cat5(T, i, 31, 8, t); q = math.sqrt(px * px + pz * pz); an = math.atan2(px, pz)
        if T[i, 39] > 0: r *= 1 + T[i, 40] * (math.cos(an * T[i, 39]) if T[i, 41] == 0 else (1 / max(.3, math.cos(abs(an) - math.floor(abs(an) * T[i, 39] / (2 * PI) + .5) * 2 * PI / T[i, 39])) - 1) * 9)
        dq = 1e-2; sl = (cat5(T, i, 31, 8, t + dq) - cat5(T, i, 31, 8, t - dq)) / (2 * dq * (y1 - y0)); cf = 1 / math.sqrt(1 + min(sl * sl, 6.)); d = (q - r) * cf
        if T[i, 42] > 0: d = abs(d + T[i, 42]) - T[i, 42]
        d = smax(d, max(y0 - py, py - y1), max(.004, T[i, 9])); u = py; v = an * max(r, .02); e = t; ax = q
    else:  # 8 방패 판
        py2 = py / T[i, 32]; q = math.sqrt(px * px + py2 * py2); an = math.atan2(px, py2); R = T[i, 8] * (1 + T[i, 30] * math.cos(an * T[i, 31])); H = T[i, 29]; t = min(q / T[i, 8], 1.25); zz = H * (1 - t ** T[i, 33]); sl = H * T[i, 33] * max(t, .02) ** (T[i, 33] - 1) / T[i, 8]; cf = 1 / math.sqrt(1 + min(4., sl * sl)); d = abs(pz - zz) * cf - T[i, 9]; e = q - R; d = smax(d, e, .012); ax = q; u, v = (py, px) if T[i, 34] == 1 else (q, an if T[i, 10] == 14 else an * q)
        if T[i, 34] == 1 and T[i, 10] == 2: u, v = py, px
    if d < .15 and lod >= 0:
        h = 0.
        if T[i, 10] > 0:
            if k == 4: q = sst(1.01, .90, abs(e)) if T[i, 44] == 0 else sst(1.01, .7, e)
            else: q = 1.
            h = pat(int(T[i, 10]), T[i, 11], T[i, 12], T[i, 13], u, v, ax, x, y, z, lod) * q
        if T[i, 14] > 0:
            tr = sst(-T[i, 14] - .005, -T[i, 14] + .005, e) if k == 8 or k == 3 else (sst(1 - T[i, 14] - .02, 1 - T[i, 14] + .02, abs(e)) if k == 4 else 0.); h = h * (1 - tr) + T[i, 16] * tr
        d -= h
    return d, u, v, e, ax
@njit(fastmath=True, cache=True)
def wfn(T, x, y, z, lod):
    n = int(T[0, 0]); pt = T[0, 1]; d = 9.
    for i in range(L0, L0 + n):
        if T[i, 18] != pt: continue
        q = wlay(T, i, x, y, z, lod)[0]; k = T[i, 17]; d = min(d, q) if k == 0 else (max(d, -q) if k < 0 else smin(d, q, k))
    return d
@njit(fastmath=True, cache=True)
def wwin(T, x, y, z):
    n = int(T[0, 0]); pt = T[0, 1]; bd = 99.; bi = L0
    for i in range(L0, L0 + n):
        if T[i, 18] != pt or T[i, 17] < 0: continue
        q = wlay(T, i, x, y, z, 1)[0]
        if q < bd: bd = q; bi = i
    return bi
@njit(fastmath=True, cache=True)
def wpaint(T, x, y, z, nx, ny, nz_, cv, ao, o):
    i = wwin(T, x, y, z); d, u, v, e, ax = wlay(T, i, x, y, z, 1); kn = int(T[i, 0]); mt = int(T[i, 19]); p, p1, p2, p3 = int(T[i, 10]), T[i, 11], T[i, 12], T[i, 13]
    if T[i, 14] > 0 and ((kn in (3, 8) and e > -T[i, 14]) or (kn == 4 and abs(e) > 1 - T[i, 14])): mt = int(T[i, 15])
    elif p == 11 and T[i, 45] >= 0:
        a, b = u / p2, v / p3; j = math.floor(a); b += .5 * (j % 2); fa, fb = (a - j - .5) * p2, (b - math.floor(b) - .5) * p3
        if fa * fa + fb * fb < p1 * p1: mt = int(T[i, 45])
    elif p == 2 and T[i, 45] >= 0:
        fu = u / p2; fu -= math.floor(fu); fv = v / p3; fv -= math.floor(fv); l = abs(abs(fv - .5) - .17)
        if l < .05 and .50 < fu < .90: mt = int(T[i, 45])
    r = 1 + mt; n1 = fbm(x * 1.1 + 7, y * 1.1, z * 1.1, 3, 351); n2 = fbm(x * 6, y * 6, z * 6, 3, 352); n3 = gn(x * 40, y * 40, z * 40, 353); k = clp(.5 + n1 * .9 + n2 * .8, 0., 1.); c0, c1, c2 = mix(T[r, 0], T[r, 3], k), mix(T[r, 1], T[r, 4], k), mix(T[r, 2], T[r, 5], k); ro, me = T[r, 6], T[r, 7]; kd = int(T[r, 12]); al = 0.; ex = sst(.93, 1.16, cv); ca = sst(.92, .45, cv); w2, w3, w4 = T[r, 8], T[r, 9], T[r, 10]
    if kd == 0: t1, t2 = gn(u * 90, v * 7, z * 2, 361), gn(u * 7, v * 90, z * 2, 362); w = 1 + .16 * t1 + .16 * t2 + .05 * n3; c0 *= w; c1 *= w; c2 *= w; ro += .05 * t1; ex *= .5
    elif kd == 1: f1, f2, cc = wor(x * 16, y * 16, z * 16, 363); g = sst(.0, .25, f2 - f1); w = .80 + .20 * g + .10 * n3 + .12 * (cc - .5); c0 *= w; c1 *= w; c2 *= w; sc = sst(.62, .82, ridge(x * 5, y * 5, z * 5, 2, 364)) * .5; ex = min(1., ex + sc * .6); ro += .10 * (1 - g) - .10 * ex + .10 * n2
    elif kd == 2:
        sc = sst(.74, .92, ridge(x * 4 + n2, y * 9, z * 4, 3, 365)); br = gn(x * 60, y * 4, z * 60, 377); w = 1 + .10 * n2 + .05 * n3 + .05 * br; c0 *= w; c1 *= w; c2 *= w; ro += .14 * n2 + .08 * n1 + .12 * ca - .08 * ex + .12 * sc + .035 * br; rs = sst(.10, .45, n1 + n2 * .7 - .05 + ca * .25) * T[r, 13]; c0, c1, c2 = mix(c0, .16, rs), mix(c1, .075, rs), mix(c2, .035, rs); me *= 1 - rs * .8; ro += rs * .3
    elif kd == 3: b = math.sin(u * 26 + 3 * n1 + 2 * n2); w = .5 + .5 * b; c0, c1, c2 = mix(c0, T[r, 3], w * .7), mix(c1, T[r, 4], w * .7), mix(c2, T[r, 5], w * .7); ro += .12 * n2 + .1 * ca
    elif kd == 4: an = v / max(ax, .02) if kn == 2 else v * T[r, 15]; w = (an * 7. if kn == 2 else an) + 1.1 * fbm(x * 2, y * 2, z * 2, 3, 366) + .5 * fbm(x * 9, y * 9, z * 9, 2, 367); s = sst(-.2, .2, math.cos(w) + .9 * fbm(x * 14, y * 14, z * 14, 2, 368)); c0, c1, c2 = mix(T[r, 0], T[r, 3], s), mix(T[r, 1], T[r, 4], s), mix(T[r, 2], T[r, 5], s); w = 1 + .5 * n2; c0 *= w; c1 *= w; c2 *= w; ro += .15 * n2
    elif kd == 5: f = gn(v * 34, u * 2.2, z, 369) * .6 + gn(v * 12, u * 1.1, z, 370) * .6; c0 *= 1 + .55 * f; c1 *= 1 + .6 * f; c2 *= 1 + .6 * f; ro += .10 * f + .08 * n2
    elif kd == 7:
        f = math.sin((v * 60 + 9 * gn(x * 3, y * 1, z * 3, 371)) + u * 2) * .5 + gn(v * 80, u * 5, z, 372); c0 *= 1 + .25 * f; c1 *= 1 + .25 * f; c2 *= 1 + .25 * f
        if T[r, 14] > 0:  # 꽃 문장
            q = math.sqrt(x * x + y * y); an = math.atan2(x, y); R = T[r, 14] * (.62 + .38 * abs(math.cos(an * 2.5)) ** .6); em = sst(.02, -.02, q - R) * (1 if q > T[r, 14] * .20 else 0) * sst(-.35, .05, n2 + n1 * .3 + .25); c0, c1, c2 = mix(c0, .62, em * .9), mix(c1, .20, em * .9), mix(c2, .20, em * .9)
    elif kd == 8:
        f1, f2, cc = wor(x * 7, y * 7, z * 7, 373); g1, g2, c3 = wor(x * 17, y * 17, z * 17, 374); al = max(sst(.10, .03, f1) * sst(.35, .9, cc), .6 * sst(.14, .05, g1) * sst(.5, .9, c3)); nb = sst(.0, .5, fbm(x * 1.9, y * 1.9, z * 1.9, 4, 375)); c0, c1, c2 = mix(c0, .10, nb), mix(c1, .13, nb), mix(c2, .42, nb); sh = al; c0, c1, c2 = mix(c0, .80, sh), mix(c1, .90, sh), mix(c2, 1., sh); al = max(al, nb * .35)
    elif kd == 9:  # 숯불
        rg = ridge(x * 2.6, y * 2.6, z * 2.6, 3, 380); r2 = ridge(x * 7, y * 7, z * 7, 2, 381); cr = max(sst(.78, .93, rg + n2 * .10), .6 * sst(.82, .95, r2) * sst(.5, .8, rg)); cr = max(cr, sst(.6, .2, cv) * .8); hot = sst(.4, 1., cr); w = 1 + .8 * n2 + .4 * n3; c0, c1, c2 = c0 * w, c1 * w, c2 * w; c0, c1, c2 = mix(c0, mix(.85, 1., hot), cr), mix(c1, mix(.13, .55, hot), cr), mix(c2, mix(.015, .10, hot), cr); al = cr; ro = mix(ro, .6, cr)
        if kn == 4: q = sst(.62, .98, abs(e) if T[i, 44] == 0 else e); al = max(al, q * .75); c0, c1, c2 = mix(c0, 1., q * .8), mix(c1, .30, q * .8), mix(c2, .04, q * .8)
    elif kd == 10:  # 얼음
        rg = sst(.80, .96, ridge(x * 3, y * 3, z * 3, 2, 382)); fr = sst(.0, .5, fbm(x * 5, y * 5, z * 5, 3, 383)); c0, c1, c2 = mix(c0, .92, max(rg, fr * .5)), mix(c1, .96, max(rg, fr * .5)), mix(c2, 1., max(rg, fr * .5)); ro += .25 * fr; al = .10 + .30 * rg
    elif kd == 11:  # 수박 속살
        q = e if kn == 4 else -.2; w = 1 + .5 * n2 + .12 * n3; c0 *= w; c1 *= w; c2 *= w; f1, f2, cc = wor(u * 3.4, v * 5.2 + 3, 1.5, 384); sd = sst(.24, .17, f1) * sst(.45, .5, cc) * (1. if q > -.42 and q < .55 else 0.); c0, c1, c2 = mix(c0, .012, sd), mix(c1, .008, sd), mix(c2, .006, sd); ro = mix(ro, .15, sd)
        if kn == 4: a = sst(-.50, -.60, q + n2 * .12); c0, c1, c2 = mix(c0, .72, a), mix(c1, .76, a), mix(c2, .50, a); b = sst(-.66, -.70, q + n2 * .05); g = sst(-.2, .3, math.sin(u * 9 + 3 * n1) + n2 * 1.5); c0, c1, c2 = mix(c0, mix(.20, .015, g), b), mix(c1, mix(.36, .075, g), b), mix(c2, mix(.08, .018, g), b); ro = mix(ro, .24, b); h = sst(.62, .95, q); c0, c1, c2 = mix(c0, 1., h * .5), mix(c1, .55, h * .5), mix(c2, .50, h * .5); ro = mix(ro, .12, h)
    elif kd == 12:  # 눈
        w = .92 + .16 * n2 + .05 * n3; c0 *= w; c1 *= w; c2 *= w; sp = sst(.55, .75, gn(x * 60, y * 60, z * 60, 385)); ro = mix(ro, .25, sp * .7); al = 0.
    elif kd == 13:  # 유리에 담긴 물: 아래는 짙고 목 쪽은 맑다
        q = sst(-.35, .45, y + .05 * n1); c0, c1, c2 = mix(T[r, 0], T[r, 3], q), mix(T[r, 1], T[r, 4], q), mix(T[r, 2], T[r, 5], q); bb, b2, cc = wor(x * 9, y * 9, z * 9, 386); sd = sst(.10, .05, bb) * sst(.6, .8, cc); c0, c1, c2 = mix(c0, 1., sd * .5), mix(c1, 1., sd * .5), mix(c2, 1., sd * .5); ex = 0.; al = .10 + .10 * (1 - q)
    elif kd == 14:  # 돌: 위쪽에는 이끼
        g1 = fbm(x * 9, y * 9, z * 9, 3, 387); cr = sst(.80, .95, ridge(x * 2.2, y * 2.2, z * 2.2, 3, 388)); w = 1 + .30 * n2 + .10 * n3 + .18 * g1; c0 *= w; c1 *= w; c2 *= w; c0, c1, c2 = mix(c0, c0 * .45, cr), mix(c1, c1 * .45, cr), mix(c2, c2 * .45, cr); ms = sst(.35, .75, ny + n1 * .7 + n2 * .5) * T[r, 14]; mv = .75 + .5 * gn(x * 50, y * 50, z * 50, 389); c0, c1, c2 = mix(c0, .085 * mv, ms), mix(c1, .125 * mv, ms), mix(c2, .030 * mv, ms); ro = mix(ro + .08 * n2, .95, ms); ex *= 1 - ms
    elif kd == 15:  # 나무껍질: 세로로 갈라진다
        f = ridge(v * 3.2 + n1, u * .55, z * .4, 3, 390); g1 = gn(v * 22, u * 3.5, z * 2, 391); w = .62 + .62 * sst(.86, .55, f) + .16 * g1; c0 *= w; c1 *= w; c2 *= w; ms = sst(.55, .95, n1 * .9 + .5 + n2 * .4 - y * .10) * T[r, 14]; c0, c1, c2 = mix(c0, .080, ms), mix(c1, .115, ms), mix(c2, .028, ms); ro = .92; ex *= .4
    wr = ex * T[r, 11]; c0, c1, c2 = mix(c0, w2, wr), mix(c1, w3, wr), mix(c2, w4, wr); g = mix(1., .42, ca) if kd != 9 else 1.; c0 *= g; c1 *= g; c2 *= g
    o[0], o[1], o[2], o[3], o[4], o[5] = clp(c0, .002, .98), clp(c1, .002, .98), clp(c2, .002, .98), al, clp(ro, .08, 1.), clp(me, 0., 1.)
class Weapon:
    def __init__(s): s.rows = []; s.mats = {}; s.mt = np.zeros((NM, WC), np.float32); s.pn = []; s.X = {}
    def mat(s, n, c1, c2=None, rough=.8, metal=0., kind=0, wear=None, wk=.35, dirt=.3, p=0., q=0.): i = len(s.mats); s.mats[n] = i; c2 = c2 or [v * .72 for v in c1]; s.mt[i, :16] = [*c1, *c2, rough, metal, *(wear or [min(1, v * 1.6 + .05) for v in c1]), wk, kind, dirt, p, q]; return n
    def r(s, kind, part, mat, c, sym=0, pat=0, p1=0., p2=.1, p3=.1, trim=0., tm=None, thk=0., k=0., m2=None, rot=None):
        r = np.zeros(WC, np.float32); r[0] = kind; r[1] = sym; r[2:5] = np.array(c, float) * S; r[10] = pat; r[11:14] = [p1 * S, p2, p3] if pat in (1,) else ([p1 * S, p2, 0] if pat == 12 else ([p1 * S, p2 * S, p3] if pat == 14 else [p1 * S, p2 * S, p3 * S])); r[14] = trim if kind == 4 else trim * S; r[15] = s.mats[tm] if tm else 0; r[16] = thk * S; r[17] = k * S; r[19] = s.mats[mat]; r[45] = s.mats[m2] if m2 else -1; r[20:29] = (np.eye(3) if rot is None else euler(*rot).T).ravel()
        if part not in s.pn: s.pn.append(part)
        r[18] = s.pn.index(part); s.rows.append(r); return r
    def cone(s, part, a, b, r0, r1, mat, **q): r = s.r(1, part, mat, a, **q); r[5:8] = np.array(b, float) * S; r[8:10] = [r0 * S, r1 * S]
    def ell(s, part, c, rad, mat, **q): r = s.r(2, part, mat, c, **q); r[5:8] = np.array(rad, float) * S
    def box(s, part, c, h, mat, rnd=.004, **q): r = s.r(3, part, mat, c, **q); r[5:8] = np.array(h, float) * S; r[8] = rnd * S
    def blade(s, part, y0, L, hw, th, mat, tip=.86, curve=0., bev=.6, full=(0, 0), ser=(0, 1), tp=2., one=0, x0=0., **q): r = s.r(4, part, mat, (x0, y0, 0), **q); r[29] = L * S; r[30:35] = np.array(hw) * S; r[35:46] = [tip, th * S, curve * S, full[0], full[1] * S, bev, ser[0] * S, ser[1] / S, tp, one, r[45]]
    def bez(s, part, a, c, b, r0, r1, mat, flat=1., belly=0., **q): r = s.r(5, part, mat, a, **q); r[5:8] = np.array(c, float) * S; r[8:10] = [r0 * S, r1 * S]; r[29:34] = [*(np.array(b, float) * S), flat, belly]
    def ring(s, part, c, R, r_, mat, flat=1., **q): r = s.r(6, part, mat, c, **q); r[8:10] = [R * S, r_ * S]; r[29] = flat
    def lathe(s, part, c, y0, y1, rad, mat, rnd=.002, ribs=(0, 0), poly=0, hollow=0., **q): r = s.r(7, part, mat, c, **q); r[9] = rnd * S; r[29:31] = [y0 * S, y1 * S]; R = np.interp(np.linspace(0, 1, 8), np.linspace(0, 1, len(rad)), rad); r[31:39] = R * S; r[39:43] = [ribs[0], ribs[1], poly, hollow * S]
    def dome(s, part, c, R, H, th, mat, sc=(0, 1), tall=1., pw=2., planar=0, **q): r = s.r(8, part, mat, c, **q); r[8:10] = [R * S, th * S]; r[29:35] = [H * S, sc[0], sc[1], tall, pw, planar]
    def table(s, p): T = np.zeros((L0 + len(s.rows), WC), np.float32); T[0, 0] = len(s.rows); T[0, 1] = p; T[1:1 + NM] = s.mt; T[L0:] = np.array(s.rows); return T
class WX:
    """무기에 다는 장식"""
    def __init__(s, w, part, ME): s.V, s.N, s.F, s.T = ME[part]; s.g = Geo(); s.part = part
    def on(s, p, it=14): q, n = snap(wfn, s.T, np.array([p], float) * S, it, 0); return q[0], n[0]
    def out(s, P, name, occ=.7, dark=.5, shade_=True): q = s.g.part(name == 'feath'); q = shade(q, s.V, s.F, occ, dark) if shade_ else q; q['pos'] = np.asarray(q['pos']) / S; [q.pop(k, None) for k in ('jnt', 'wgt')]; P[s.part + '_' + name] = q; s.g = Geo()
def build(name, w, box, h, tris, extra=None, res=1024, out=None):
    """box: {부위: (lo, hi)} 미터"""
    ME = {}; V0 = []; N0 = []; F0 = []; PT = []; o = 0
    for i, pn in enumerate(w.pn): T = w.table(i); lo, hi = np.array(box[pn], float) * S; V, N, F = mesh(wfn, T, lo, hi, h[pn] if isinstance(h, dict) else h, tris[pn], 4); ME[pn] = (V, N, F, T); V0.append(V); N0.append(N); F0.append(F + o); PT.append(np.full(len(F), i)); o += len(V)
    V, N, F, PT = np.concatenate(V0), np.concatenate(N0), np.concatenate(F0), np.concatenate(PT); vm, F2, uv = unwrap(V, N, F, res, 3, 2.4); V2, N2 = V[vm], N[vm]; tri, bc = raster(uv, F2, res); C = np.zeros((res, res, 4), np.float32); NN = np.zeros((res, res, 3), np.float32); MM = np.zeros((res, res, 3), np.float32); P = {}
    for i, pn in enumerate(w.pn):
        t = np.where((tri >= 0) & (PT[np.maximum(tri, 0)] == i), tri, -1).astype(np.int32); v, n, f, T = ME[pn]; AO = ao_bake(V2, N2, F2, t, bc, v, f, res // 4, 40, .9, None).astype(np.float32); c, n, m = bake(wfn, wpaint, T, V2, N2, F2, t, bc, AO, res // 4, .0030); q = t >= 0; C[q], NN[q], MM[q] = c[q], n[q], m[q]
        f = F2[PT == i]; u = np.unique(f); mp = -np.ones(len(V2), int); mp[u] = np.arange(len(u)); P[pn] = dict(pos=V2[u] / S, nor=N2[u], uv=uv[u], idx=mp[f])
    out = out or os.path.join(os.path.dirname(os.path.abspath(__file__)), '../assets/wep/'); os.makedirs(out, exist_ok=True); write(out + name, C, NN, MM, tri, qn=86, msize=res // 2)
    if extra: extra(P, w, ME)
    n = mdl.save(out + name + '.bin', P, w.X); log('끝', name, {k: len(np.ravel(p['idx'])) // 3 for k, p in P.items()}, n // 1024, 'KB')
