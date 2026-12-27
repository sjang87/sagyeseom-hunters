"""하늘과 먼 풍경을 계산해 그린다. 대기 산란 + 부피 구름 + 먼 산과 바다. 결과: 8192x1024 (고도 -4도~90도, 지평선 쪽이 더 촘촘함)"""
import sys, os, math, time, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from numba import njit, prange
from nz import *
RE, RA = 6360e3, 6420e3
BR = np.array([5.8e-6, 13.5e-6, 33.1e-6]); BM = 4e-6; HR, HM = 8000., 1200.; OZ = np.array([.65e-6, 1.88e-6, .085e-6])

@njit(fastmath=True, cache=True)
def _exit(px, py, pz, dx, dy, dz, R):
    b = px * dx + py * dy + pz * dz; c = px * px + py * py + pz * pz - R * R
    d = b * b - c
    return -b + math.sqrt(d) if d > 0 else 0.

@njit(fastmath=True, cache=True)
def atmo(dx, dy, dz, sx, sy, sz, mie):
    """한 방향의 하늘빛(산란). 다중 산란은 바탕빛으로 어림."""
    r = np.zeros(3); oy = RE + 300.; dy2 = max(dy, .0015)
    T = _exit(0., oy, 0., dx, dy2, dz, RA); N = 28; tR = 0.; tM = 0.; tO = 0.
    mu = dx * sx + dy * sy + dz * sz; pR = 3 / (16 * math.pi) * (1 + mu * mu); g = .78
    pM = 3 / (8 * math.pi) * (1 - g * g) * (1 + mu * mu) / ((2 + g * g) * max(1e-4, 1 + g * g - 2 * g * mu) ** 1.5)
    prev = 0.
    for i in range(N):
        t1 = T * ((i + 1) / N) ** 2; ds = t1 - prev; t = prev + ds * .5; prev = t1
        x, y, z = dx * t, oy + dy2 * t, dz * t; R = math.sqrt(x * x + y * y + z * z); h = R - RE
        dR = math.exp(-h / HR) * ds; dM = math.exp(-h / HM) * ds * mie; dO = max(0., 1 - abs(h - 25000) / 15000) * ds
        tR += dR; tM += dM; tO += dO
        cs = (x * sx + y * sy + z * sz) / R; lit = sst(-.09, .02, cs)
        L = _exit(x, y, z, sx, sy, sz, RA); lR = lM = lO = 0.
        for j in range(8):
            q = L * ((j + .5) / 8) ** 2; dq = L * (((j + 1) / 8) ** 2 - (j / 8) ** 2)
            a, b, c = x + sx * q, y + sy * q, z + sz * q; hh = max(0., math.sqrt(a * a + b * b + c * c) - RE)
            lR += math.exp(-hh / HR) * dq; lM += math.exp(-hh / HM) * dq * mie; lO += max(0., 1 - abs(hh - 25000) / 15000) * dq
        for k in range(3):
            tv = math.exp(-(BR[k] * tR + BM * 1.1 * tM + OZ[k] * tO)); ts = math.exp(-(BR[k] * lR + BM * 1.1 * lM + OZ[k] * lO))
            r[k] += tv * ((BR[k] * dR * pR + BM * dM * pM) * ts * lit + (BR[k] * dR + BM * dM) * .055 * math.exp(-BR[k] * lR * .35) * sst(-.2, .3, sy + .1))
    return r

@njit(fastmath=True, cache=True)
def suncol(sy, mie):
    r = np.zeros(3); L = _exit(0., RE + 300., 0., math.sqrt(max(0, 1 - sy * sy)), sy, 0., RA); lR = lM = lO = 0.
    for j in range(40):
        q = L * ((j + .5) / 40) ** 2; dq = L * (((j + 1) / 40) ** 2 - (j / 40) ** 2)
        x = math.sqrt(max(0, 1 - sy * sy)) * q; y = RE + 300 + sy * q; hh = max(0., math.sqrt(x * x + y * y) - RE)
        lR += math.exp(-hh / HR) * dq; lM += math.exp(-hh / HM) * dq * mie; lO += max(0., 1 - abs(hh - 25000) / 15000) * dq
    for k in range(3): r[k] = math.exp(-(BR[k] * lR + BM * 1.1 * lM + OZ[k] * lO))
    return r

@njit(fastmath=True, cache=True)
def cloud(x, y, z, cov, base, top, sc, seed, fine):
    h = (y - base) / (top - base)
    if h < 0 or h > 1: return 0.
    w = fbm(x * sc * .30, 1.7, z * sc * .30, 3, seed + 5); hv = clp(.55 + w * 1.6, .25, 1.)
    if h > hv: return 0.
    h /= hv; n = fbm(x * sc, y * sc * .9, z * sc, 4, seed); f1, f2, c = wor(x * sc * 2.1, y * sc * 2.1, z * sc * 2.1, seed + 40)
    d = n * .85 + w * 1.7 + cov - .30 + (.55 - f1) * .85 - (1 - sst(0, .07, h)) * .5 - max(0., h - .25) ** 1.4 * .75
    if d < -.25: return 0.
    g1, g2, c = wor(x * sc * 5.6, y * sc * 5.6, z * sc * 5.6, seed + 60); d += (.55 - g1) * .42
    if fine > 0 and d < .5 and d > -.12:
        k1, k2, c = wor(x * sc * 14, y * sc * 14, z * sc * 14, seed + 80); d += (.5 - k1) * .22
        if fine > 1: m1, m2, c = wor(x * sc * 33, y * sc * 33, z * sc * 33, seed + 90); d += (.5 - m1) * .13 + fbm(x * sc * 60, y * sc * 60, z * sc * 60, 2, seed + 95) * .10
    return min(1., max(0., d) * 5.)

@njit(fastmath=True, cache=True)
def mtn(x, z, o, P):
    """먼 땅 높이. P: 0 seed,1 시작 거리,2 봉우리 높이,3 바다 비율,4 섬 크기"""
    r = math.sqrt(x * x + z * z); s = int(P[0]); a = math.atan2(z, x)
    wx = x + 420 * fbm(x * .0007, .5, z * .0007, 3, s + 90); wz = z + 420 * fbm(x * .0007, 9.5, z * .0007, 3, s + 91)
    m = ridge(wx * .00031, 3.1, wz * .00031, o, s)
    mask = fbm(math.cos(a) * 1.15 + 3.3, math.sin(a) * 1.15, r * .00022, 3, s + 7) * 1.7 + .5 - P[3]
    e = sst(P[1], P[1] * 3.4, r) * (1 - sst(9000, 14000, r) * .35)
    h = (m - .34) * P[2] * e * sst(-.02, .42, mask) * (.62 + .55 * sst(1500, 7000, r))
    h += fbm(x * .0042, 7.7, z * .0042, max(2, o - 2), s + 33) * 34 * e * sst(-.02, .3, mask)
    return h - 55 * (1 - sst(-.06, .16, mask))

@njit(fastmath=True, cache=True)
def cseah(x, z, o):
    '''구름 바다의 높이'''
    wx = x + 160 * fbm(x * .0016, .5, z * .0016, 3, 190); wz = z + 160 * fbm(x * .0016, 9.5, z * .0016, 3, 191); h = 0.; a = 1.; f = .0021
    for i in range(o): h += a * abs(gn(wx * f + i * 7.3, i * 3.1, wz * f, 180 + i)); a *= .50; f *= 2.13
    return h * 165 - 96 + 95 * fbm(x * .0004, 2.5, z * .0004, 2, 195)

@njit(fastmath=True, cache=True)
def puff(x, y, z, t):
    '''구름 바다의 짙기: 큰 물결 위에 크고 작은 뭉치를 겹친다. 둘째 값은 구름 꼭대기까지 남은 높이'''
    q = cseah(x, z, 3) - 6 - 78 * (1 - sst(150, 1500, t)) - y
    if q < -70: return 0., q
    a, b, c = wor(x * .0042, y * .0054, z * .0042, 201); d = q / 62. + (.50 - a) * 1.3
    if d < -.7: return 0., q
    a, b, c = wor(x * .0108, y * .0125, z * .0108, 202); d += (.50 - a) * .88
    if t < 7000: a, b, c = wor(x * .028, y * .031, z * .028, 203); d += (.50 - a) * .44
    if t < 2600: a, b, c = wor(x * .071, y * .078, z * .071, 204); d += (.50 - a) * .23
    if t < 1000: a, b, c = wor(x * .18, y * .19, z * .18, 205); d += (.50 - a) * .12
    return clp(d * 5., 0., 1.), q

@njit(fastmath=True, cache=True)
def csea(dx, dy, dz, sx, sy, sz, y0, mu, scol, CA, sg0, jit, L):
    '''구름 바다를 훑는다. L: 빛 셋, 남은 비침, 거리'''
    tr = 1.; L[0] = L[1] = L[2] = 0.; far = 0.; al = 0.; t = 70. * (1 + .02 * jit); mid = 0.
    p1 = (1 - .62 ** 2) / (4 * math.pi * (1 + .62 ** 2 - 1.24 * mu) ** 1.5); p2 = (1 - .25 ** 2) / (4 * math.pi * (1 + .0625 + .5 * mu) ** 1.5); p0 = 1 / (4 * math.pi); ph = p1 * .6 + p2 * .4
    lo = t; ins = False
    for n in range(900):
        y = y0 + dy * t; x, z = dx * t, dz * t; d, q = puff(x, y, z, t); st = max(3.5, t * .0105)
        if d <= 0: st = max(st, (-q - 70) * .55); lo = t; ins = False
        else:
            if not ins:   # 구름 겉을 정확히 찾는다: 걸음이 성기면 나이테 같은 줄이 생긴다
                hi = t
                for m in range(6):
                    t = (lo + hi) * .5
                    if puff(dx * t, y0 + dy * t, dz * t, t)[0] > 0: hi = t
                    else: lo = t
                t = hi; ins = True; x, y, z = dx * t, y0 + dy * t, dz * t; d, q = puff(x, y, z, t)
            st = max(2., t * .0018)
            od = 0.; w = 6. + t * .002
            for m in range(5): od += puff(x + sx * w, y + sy * w, z + sz * w, 3000. if m < 3 else 9000.)[0] * w * .62; w *= 2.05
            sg = d * sg0; k = od * sg0; hh = clp(1 - q / 95., 0., 1.)
            sun = (math.exp(-k) * ph + math.exp(-k * .30) * (ph * .4 + p0 * .6) * .62 + math.exp(-k * .07) * p0 * .42) * 11.5 * (.62 + .38 * (1 - math.exp(-sg * 180))); am = .42 + .50 * hh; a = 1 - math.exp(-sg * st)
            for c in range(3): L[c] += tr * a * (sun * scol[c] * .70 + CA[c] * am * (1.22 if c == 2 else 1. if c == 1 else .88))
            far += tr * a * t; tr *= 1 - a
            if mid == 0 and tr < .5: mid = t
            if tr < .012: break
        t += st
        if t > 32000 or (dy > 0 and y > 330): break
    L[3] = tr; L[4] = far / max(1e-6, 1 - tr); L[5] = mid

@njit(parallel=True, fastmath=True, cache=True)
def render(W, H, sd, mie, CL, MT, C, atL, scol, exp, sea, W0, y0, CA, RG):
    out = np.zeros((H, W, 4), np.float32); sx, sy, sz = sd  # 넷째 칸은 물이나 구름 바다까지의 거리
    ah, aw = atL.shape[:2]
    for j in prange(H):
        v = (j + .5) / H; el = (-4 + 94 * v ** 1.5) * math.pi / 180
        ce, dy = math.cos(el), math.sin(el); col = np.zeros(3); sk = np.zeros(3); ref = np.zeros(3)
        if j < RG[2] or j >= RG[3]: continue
        for i in range(RG[0], RG[1]):
            az = (i + .5) / W * 2 * math.pi; dx, dz = ce * math.cos(az), ce * math.sin(az)
            mu = dx * sx + dy * sy + dz * sz
            fy = clp((max(el, 0.) / (math.pi / 2)) ** .5 * ah - .5, 0., ah - 1.001); fx = ((i + .5) / W * aw - .5) % aw
            a, b = int(fy), int(fx); tu, tv = fy - a, fx - b; b2 = (b + 1) % aw; a2 = min(a + 1, ah - 1)
            for k in range(3): sk[k] = (atL[a, b, k] * (1 - tv) + atL[a, b2, k] * tv) * (1 - tu) + (atL[a2, b, k] * (1 - tv) + atL[a2, b2, k] * tv) * tu
            for k in range(3): col[k] = sk[k]
            jit = h01(i, j, 3, 5)
            # 구름
            if CL[0] > -9 and dy > .012:
                base, top = CL[1], CL[2]; t0 = base / dy; t1 = top / dy
                cov = CL[0]; tr = 1.; lr = lg = lb = 0.; far = 0.; ns = 110 if dy > .1 else 130
                if t0 < 60000:
                    t1 = min(t1, t0 + 9000); st = (t1 - t0) / ns; t = t0 + st * jit
                    p1 = (1 - .62 ** 2) / (4 * math.pi * (1 + .62 ** 2 - 1.24 * mu) ** 1.5); p2 = (1 - .25 ** 2) / (4 * math.pi * (1 + .0625 + .5 * mu) ** 1.5); p0 = 1 / (4 * math.pi)
                    ph = p1 * .6 + p2 * .4; fn = 2 if t0 < 9000 else 1
                    for n in range(ns):
                        x, y, z = dx * t, dy * t, dz * t; d = cloud(x + CL[5], y, z + CL[6], cov, base, top, CL[3], int(CL[4]), fn)
                        if d > .001:
                            od = 0.; q = 28.
                            for m in range(7):
                                od += cloud(x + CL[5] + sx * q, y + sy * q, z + CL[6] + sz * q, cov, base, top, CL[3], int(CL[4]), 1 if m < 3 else 0) * q * .6; q *= 1.7
                            sg = d * CL[7]; hh = (y - base) / (top - base); k_ = od * CL[7]
                            sun = (math.exp(-k_) * ph + math.exp(-k_ * .30) * (ph * .4 + p0 * .6) * .62 + math.exp(-k_ * .07) * p0 * .42) * 11.5 * (.62 + .38 * (1 - math.exp(-sg * 180)))
                            am = .50 + .50 * hh; s0 = sun * scol[0] + CA[0] * am; s1 = sun * scol[1] + CA[1] * am; s2 = sun * scol[2] + CA[2] * am
                            a_ = 1 - math.exp(-sg * st); lr += tr * a_ * s0; lg += tr * a_ * s1; lb += tr * a_ * s2; far += tr * a_ * t; tr *= 1 - a_
                            if tr < .012: break
                        t += st
                    al = 1 - tr
                    if al > .001:
                        hz = 1 - math.exp(-far / al / CL[8])
                        if CL[10] > 0:   # 흐린 날의 두꺼운 구름을 밝힌다 (해를 등진 쪽일수록 더)
                            r, g, b_ = lr / al, lg / al, lb / al; q = r * .3 + g * .5 + b_ * .2; w = CL[10] * (.62 - .38 * mu); u = 1 + 1.5 * sst(.02, .55, q)
                            lr = al * mix(r, mix(q, r, .45) * 1.05 * u, w); lg = al * mix(g, mix(q, g, .45) * u, w); lb = al * mix(b_, mix(q, b_, .45) * .97 * u, w)
                        col[0] = col[0] * tr + lr * (1 - hz) + sk[0] * al * hz; col[1] = col[1] * tr + lg * (1 - hz) + sk[1] * al * hz; col[2] = col[2] * tr + lb * (1 - hz) + sk[2] * al * hz
            # 높은 새털구름
            if CL[9] > 0 and dy > .03:
                q = 7500 / dy; x, z = dx * q * .00011, dz * q * .00011; w = fbm(x * .7, 2.2, z * .7, 3, 77)
                c = max(0., fbm(x * 1.3 + w * 2.4, .3, z * 4.2 + w * 1.5, 6, 78) + CL[9] - .32) * 1.6 * sst(.03, .2, dy)
                c = min(.8, c); g = .75 + 2.2 * max(0., mu) ** 6
                for k in range(3): col[k] = mix(col[k], scol[k] * g * .5 + C[0, k] * .6, c * .75)
            # 먼 산과 바다
            hit = 0; t = W0; dep = 1e9
            if dy < .56 and MT[2] > 0:
                t = W0; pd = 0.
                yb = y0 + (190. if sea == 2 else 0.)
                for n in range(260):
                    y = yb + dy * t; x, z = dx * t, dz * t; h = max(mtn(x, z, 6, MT), 0.) ; d = y - h
                    if d < t * .0006: hit = 1; break
                    t += max(6., d * .42, t * .006)
                    if t > 15000 or y > 1900: break
            tsea = y0 / -dy if dy < -.0003 and sea == 1 else 1e9
            if sea == 2 and dy < .12:
                Ls = np.zeros(6); csea(dx, dy, dz, sx, sy, sz, y0 + 34, mu, scol, CA, .115, jit, Ls); tr = Ls[3]; hl = int(((.035) / (math.pi / 2)) ** .5 * ah); hx = int(fx); hz = 1 - math.exp(-(Ls[4] / 16000.) ** 1.25)
                if dy < -.002: tr = 0. if Ls[3] > .9 else tr
                for k in range(3): col[k] = col[k] * tr + (Ls[k] * (1 - hz) + (atL[hl, b, k] * (1 - tv) + atL[hl, b2, k] * tv) * 1.04 * hz * (1 - Ls[3]) if Ls[3] < .9 or dy > -.002 else atL[hl, hx, k] * 1.04)
                if Ls[5] > 0: dep = Ls[5]
                hit = 0; tsea = 1e9; t = 1e9
            if hit or (sea == 1 and tsea < 30000):
                if (not hit) or (tsea < t and mtn(dx * tsea, dz * tsea, 5, MT) < 0): t = tsea; hit = 2; dep = t
                x, z = dx * t, dz * t; r = g = b_ = 0.; hm = mtn(x, z, 9, MT) if hit == 1 else -1.
                if hit == 1 and hm > .5:
                    e = max(5., t * .0011); nx = mtn(x - e, z, 9, MT) - mtn(x + e, z, 9, MT); nz_ = mtn(x, z - e, 9, MT) - mtn(x, z + e, 9, MT); ny = 2 * e
                    l = math.sqrt(nx * nx + ny * ny + nz_ * nz_); nx /= l; ny /= l; nz_ /= l
                    sh = 1.; q = 40.
                    for m in range(16):
                        hh = hm + 4 + sy * q
                        dd = hh - mtn(x + sx * q, z + sz * q, 5, MT)
                        sh = min(sh, max(0., .5 + dd / (q * .09))); q *= 1.38
                        if sh <= 0: break
                    n1 = fbm(x * .011, 1.1, z * .011, 4, 21); n2 = fbm(x * .06, 4.1, z * .06, 3, 22); n3 = gn(x * .19, .5, z * .19, 23)
                    rk = sst(.8, .62, ny + n1 * .22); sn = sst(MT[5] - 90, MT[5] + 120, hm + n1 * 260) * sst(.5 - MT[8], .72 - MT[8], ny + n1 * .1)
                    tr1 = clp(.5 + n1 * 1.7 + n2 * .5, 0., 1.); cav = clp(.72 + n2 * .75 + n3 * .28, .25, 1.2)
                    dif = max(0., nx * sx + ny * sy + nz_ * sz) * sh; am = .5 + .5 * ny
                    for k in range(3):
                        c = mix(C[1, k], C[2, k], tr1) * cav; c = mix(c, C[3, k] * (.8 + n1 * .5), rk); c = mix(c, C[4, k], sn)
                        if hm < 7 + n1 * 8: c = mix(C[5, k], c, sst(2., 7., hm + n1 * 5))
                        ref[k] = c * (dif * scol[k] * 1.05 + C[0, k] * am * .5)
                else:
                    wv = gn(x * .012, t * .0002, z * .02, 41) * .6 + gn(x * .05, .4, z * .07, 42) * .4; cs = clp(-dy, .0, 1.); fr = .03 + .97 * (1 - cs) ** 5 * .72
                    bb = int(fx); up = int(clp((abs(el) + .06 + wv * .03) / (math.pi / 2), 0., 1.) ** .5 * (ah - 1))
                    gl_ = max(0., mu * .0 + (dx * sx - dy * sy + dz * sz)); gl_ = gl_ ** 260 * 5 + gl_ ** 40 * .35; sp = 1. if h01(int(x * .4), int(z * .4), 1, 9) > .82 else .35
                    shl = sst(-34., -3., mtn(x, z, 4, MT)) if t < 9000 else 0.
                    for k in range(3): ref[k] = mix(mix(C[6, k], C[7, k], shl) * (.5 * scol[k] + C[0, k] * .55) * (1 + wv * .18), atL[up, bb, k], fr) + gl_ * scol[k] * sp
                hz = 1 - math.exp(-((t - 200) / MT[6]) ** 1.15) if t > 200 else 0.; hl = int(((.035) / (math.pi / 2)) ** .5 * ah); hx = int(fx)
                hf = math.exp(-max(0., y0 + dy * t) / 520.); hz = clp(hz * (.55 + .45 * hf), 0., 1.)
                for k in range(3): col[k] = mix(ref[k], (atL[hl, b, k] * (1 - tv) + atL[hl, b2, k] * tv) * MT[7], hz)
            for k in range(3): out[H - 1 - j, i, k] = col[k]
            out[H - 1 - j, i, 3] = dep
    return out

def look(img, exp):
    x = img * exp; a = x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14); return (np.clip(a, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)

S = {  # 해 높이, 해 방향, 먼지, 구름[양,밑,위,크기,씨앗,x,z,짙기,흐려짐,새털], 산[씨앗,시작,높이,바다비율,섬,눈높이,안개,안개밝기], 색 8가지
 'spring': dict(sun=(36, 118), mie=1.6, cl=[-.07, 1250, 2700, .00040, 11, 5200, 2600, .030, 26000, .16], ca=(.50, .56, .66), low=(1.05, 1.0, .95), top=(.92, .97, 1.05), mt=[5, 520, 1500, .34, 0, 900, 8500, 1.0], sea=1,
    c=[(.17, .27, .46), (.040, .075, .022), (.105, .135, .045), (.16, .15, .135), (.75, .8, .86), (.42, .37, .28), (.008, .045, .07), (.03, .16, .17)]),
 'summer': dict(sun=(56, 60), mie=1.1, cl=[.0, 1100, 3600, .00034, 23, 0, 500, .034, 34000, .06], ca=(.50, .57, .70), low=(1, 1, 1), top=(.88, .97, 1.08), mt=[12, 700, 900, .78, 0, 4000, 9000, 1.0], sea=1,
    c=[(.16, .30, .58), (.030, .080, .018), (.10, .16, .04), (.24, .21, .17), (.8, .82, .85), (.62, .55, .42), (.004, .06, .11), (.03, .30, .30)]),
 'autumn': dict(sun=(13, 205), mie=3.4, cl=[-.02, 1500, 2600, .00038, 31, 0, 0, .026, 24000, .24], ca=(.44, .38, .40), low=(1.22, 1.0, .74), top=(.95, .94, 1.0), mt=[21, 430, 1900, .05, 0, 2300, 3600, 1.05], sea=0,
    c=[(.20, .22, .30), (.17, .060, .015), (.24, .125, .025), (.20, .125, .085), (.8, .8, .82), (.35, .27, .18), (.01, .04, .06), (.03, .12, .12)]),
 'winter': dict(sun=(14, 150), mie=1.5, cl=[-.05, 1500, 2300, .00036, 47, 0, 300, .024, 26000, .22], ca=(.48, .52, .66), low=(1.05, 1.0, 1.02), top=(.86, .95, 1.10), mt=[34, 500, 2350, .10, 0, 20, 8200, 1.0, .20], sea=0,
    c=[(.24, .33, .54), (.20, .25, .27), (.46, .52, .57), (.17, .175, .20), (.86, .91, .98), (.7, .74, .8), (.02, .05, .08), (.10, .18, .22)]),
 'village': dict(sun=(23, 250), mie=2.0, cl=[-.08, 1300, 2600, .00038, 59, 2600, 900, .028, 28000, .20], lift=.85, ca=(.46, .42, .46), low=(1.14, 1.0, .84), top=(.93, .96, 1.04), mt=[43, 620, 1250, .52, 0, 1500, 6000, 1.0], sea=1,
    c=[(.19, .25, .38), (.050, .080, .024), (.13, .135, .05), (.20, .17, .13), (.8, .8, .82), (.5, .42, .3), (.008, .045, .07), (.03, .17, .18)]),
 'sky': dict(sun=(24, 300), mie=1.5, cl=[-.16, 1500, 2900, .00036, 71, 900, 4200, .028, 30000, .30], ca=(.52, .52, .66), low=(1.16, .99, .92), top=(.88, .95, 1.09), mt=[61, 1500, 1500, .50, 0, 700, 9000, 1.0], sea=2,
    c=[(.19, .26, .46), (.045, .075, .03), (.11, .125, .05), (.17, .16, .15), (.8, .84, .9), (.90, .92, .98), (.01, .05, .08), (.03, .16, .17)]),
}
if __name__ == '__main__':
    from PIL import Image
    k = sys.argv[1]; W = int(sys.argv[2]); out = sys.argv[3]; H = W // 8; s = S[k]; t0 = time.time(); bg = 'bg' in sys.argv; up = 'up' in sys.argv  # bg: 고도 37도까지 산 없이 하늘과 물만 (산은 peaks.py가 얹는다), up: 그 위쪽 하늘만
    el, az = math.radians(s['sun'][0]), math.radians(s['sun'][1]); sd = np.array([math.cos(el) * math.cos(az), math.sin(el), math.cos(el) * math.sin(az)])
    ah, aw = 96, 256; at = np.zeros((ah, aw, 3))
    for a in range(ah):
        e = ((a + .5) / ah) ** 2 * math.pi / 2
        for b in range(aw): z = (b + .5) / aw * 2 * math.pi; at[a, b] = atmo(math.cos(e) * math.cos(z), math.sin(e), math.cos(e) * math.sin(z), *sd, s['mie'])
    at *= 20; sc = suncol(sd[1], s['mie']) * 1.0
    C = np.array(s['c'], float); m = np.array((list(s['mt']) + [0., 0.])[:10], float)
    if bg: s = {**s, 'sea': s['sea'] or 1}; m[2] = 0.
    A = [a for a in sys.argv[4:] if a not in ('bg', 'up')] or (['0', '360', '-4', '37'] if bg else ['0', '360', '36', '90'] if up else []); RG = np.array([int(float(A[0]) / 360 * W), int(float(A[1]) / 360 * W), int(((float(A[2]) + 4) / 94) ** (1 / 1.5) * H), int(((float(A[3]) + 4) / 94) ** (1 / 1.5) * H)]) if A else np.array([0, W, 0, H])
    img = render(W, H, sd, s['mie'], np.array(list(s['cl']) + [s.get('lift', 0.)], float), m, C, at, sc, 1., s['sea'], 420., 26., np.array(s['ca'], float), RG); dep = img[..., 3]; img = img[..., :3]
    e_ = -4 + 94 * ((np.arange(H)[::-1] + .5) / H) ** 1.5; k_ = np.clip(1 - e_ / 38, 0, 1)[:, None, None] ** 1.4; img = (img * (np.array(s['top']) * (1 - k_) + np.array(s['low']) * k_)).astype(np.float32); sc = sc * (np.array(s['low']) * .5 + .5)
    if bg: np.savez_compressed(out + '.npz', img=img[H - RG[3]:].astype(np.float16), dep=np.minimum(dep[H - RG[3]:], 6e4).astype(np.float16), sun=sd, sc=sc, row=H - RG[3]); print(k, 'bg', round(time.time() - t0, 1), 's'); sys.exit()
    if A and not up: Image.fromarray(look(img[H - RG[3]:H - RG[2], RG[0]:RG[1]], 1.0)).save(out + '.jpg', quality=92); print('crop', round(time.time() - t0, 1), 's'); sys.exit()
    np.savez_compressed(out + '.npz', img=img.astype(np.float16), sun=sd, sc=sc)
    Image.fromarray(look(img, 1.15)).save(out + '.jpg', quality=90); print(k, img.shape, 'sun', sc.round(3), 'max', img.max(), round(time.time() - t0, 1), 's')
