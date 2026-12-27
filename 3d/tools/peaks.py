"""먼 산과 섬을 따로 정밀하게 그려 하늘 그림 위에 얹는다.
방향마다 땅 높이를 촘촘히 깔고(극좌표), 보이는 곳만 해그늘 · 골 · 바위 · 눈 · 나무숲의 결을 입힌다.
먼저 sky.py <이름> 8192 w/S_<이름> 과 sky.py <이름> 8192 w/B_<이름> bg 로 전체 그림과 산 없는 배경을 만들어 둔다.
쓰기: peaks.py <이름> <폴더>                    → assets/sky/<이름>.webp
      peaks.py <이름> <폴더> 각0 각1 낮은각 높은각 → <폴더>/pk_<이름>.jpg (미리보기)"""
import sys, os, math, time, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from numba import njit, prange
from nz import *
from sky import S, atmo, suncol, mtn
TAU = 2 * math.pi

@njit(fastmath=True, cache=True)
def gully(x, z, gx, gz, f, oc, amp, s):
    """비탈을 타고 흐른 물이 깎은 골과 능선(미터). 칸마다 비탈 방향의 줄무늬를 깔아 매끈하게 섞고, 큰 골의 옆면에 다시 작은 골을 낸다"""
    h = 0.; dx = 0.; dz = 0.; cr = 0.; w0 = 1.
    for o in range(oc):
        sx, sz = gx + dx, gz + dz; L = math.sqrt(sx * sx + sz * sz) + 1e-6; tx, tz = -sz / L, sx / L
        px, pz = x * f + o * 17.3, z * f - o * 9.1; ix, iz = int(math.floor(px)), int(math.floor(pz)); c = q = w = 0.
        for i in range(-1, 2):
            for j in range(-1, 2):
                vx = px - ix - i - .22 - .56 * h01(ix + i, iz + j, 1, s + o); vz = pz - iz - j - .22 - .56 * h01(ix + i, iz + j, 2, s + o); d = 1. - (vx * vx + vz * vz) * .67
                if d <= 0: continue
                k = d * d * d; a = (vx * tx + vz * tz) * 6.6; c += k * math.cos(a); q += k * math.sin(a); w += k
        if w > 1e-6:
            c /= w; q /= w; m = max(math.sqrt(c * c + q * q), .32); c /= m; q /= m; A = amp * sst(.06, .62, L) * w0
            tri = 1. - .63662 * abs(math.atan2(q, c)); h += A * (c * .45 + tri * .55); cr += (c * .5 + tri * .5) * w0 * .5; k = -q * 6.6 * f * A; dx += k * tx; dz += k * tz
        f *= 2.02; amp *= .50; w0 *= .92
    return h, cr

@njit(fastmath=True, cache=True)
def land(x, z, P, Q, px):
    """땅 높이와, 능선(+)인지 골(-)인지. Q: 0 골 깊이, 1 골 간격, 2 바위 모서리"""
    h = mtn(x, z, 5, P)
    if h < -9: return h, 0.
    e = 20.; gx = (mtn(x + e, z, 4, P) - mtn(x - e, z, 4, P)) / (2 * e); gz = (mtn(x, z + e, 4, P) - mtn(x, z - e, 4, P)) / (2 * e); sl = math.sqrt(gx * gx + gz * gz)
    q, c = gully(x + 55 * gn(x * .0045, 2.2, z * .0045, 301), z + 55 * gn(x * .0045, 8.2, z * .0045, 302), gx, gz, 1 / Q[1], 6, Q[0], 310); k = sst(-6., 70., h)
    h += q * k + (ridge(x * .011, h * .0035, z * .011, 4, 330) - .42) * Q[2] * sst(.35, 1.0, sl) * k * sst(6., 1.6, px) + fbm(x * .05, 3.3, z * .05, 3, 340) * 1.4 * k * sst(2.4, .8, px)
    return h, c * k

@njit(fastmath=True, cache=True)
def grove(x, z, s, sharp):
    """가장 높은 나무갓: 높이(0~1)와 번호"""
    px, pz = x / s, z / s; ix, iz = int(math.floor(px)), int(math.floor(pz)); best = 0.; b0 = b1 = 0
    for i in range(-1, 2):
        for j in range(-1, 2):
            q = h01(ix + i, iz + j, 3, 77); dx = px - ix - i - h01(ix + i, iz + j, 1, 77); dz = pz - iz - j - h01(ix + i, iz + j, 2, 77); R = (.52 + .36 * q) * (1 - .42 * sharp); d = (dx * dx + dz * dz) / (R * R)
            if d >= 1: continue
            v = (.55 + .45 * q) * (math.sqrt(1 - d) * (1 - sharp) + (1 - math.sqrt(d)) * sharp)
            if v > best: best = v; b0 = ix + i; b1 = iz + j
    return best, b0, b1

@njit(fastmath=True, cache=True)
def woods(h, sl, x, z, cr, V):
    """나무가 설 자리의 촘촘함. V: 0 나무 간격, 1 나무 키, 2 나무가 사라지는 높이, 3 촘촘함, 4 뾰족함, 5 나무가 버티는 비탈"""
    n = fbm(x * .0035, 5.5, z * .0035, 4, 350)
    return sst(V[2] + 130, V[2] - 130, h + n * 420 + cr * 40) * sst(V[5] + .35, V[5] - .35, sl + n * .5) * sst(1.5, 5., h) * clp(V[3] + n * 1.1, 0., 1.)

@njit(parallel=True, fastmath=True, cache=True)
def lay(G, Cr, i0, n, K, r0, dr, dt, P, Q):
    for i in prange(n):
        a = (i0 + i + .5) * dt; ca, sa = math.cos(a), math.sin(a)
        for k in range(K): r = r0 * math.exp(k * dr); h, c = land(ca * r, sa * r, P, Q, r * dt); G[i, k] = h; Cr[i, k] = int(clp(c, -1., 1.) * 120)

@njit(parallel=True, fastmath=True, cache=True)
def plant(G, Cr, H, Sl, i0, n, K, r0, dr, dt, V, wrap):
    """비탈을 재고 나무를 심는다. H: 나무까지 얹은 높이, Sl: 비탈"""
    for i in prange(n):
        a = (i0 + i + .5) * dt; ca, sa = math.cos(a), math.sin(a)
        for k in range(K):
            r = r0 * math.exp(k * dr); g = G[i, k]; H[i, k] = g; Sl[i, k] = 0
            if g < -3: continue
            m = min(max(1, int(5. / (dr * r))), 9); q = min(max(1, int(5. / (dt * r))), 40); k0, k1 = max(0, k - m), min(K - 1, k + m)
            u, v = (i - q) % n if wrap else max(0, i - q), (i + q) % n if wrap else min(n - 1, i + q); d = (v - u) % n
            x_ = (G[i, k1] - G[i, k0]) / (r * (math.exp((k1 - k) * dr) - math.exp((k0 - k) * dr))); y_ = (G[v, k] - G[u, k]) / (max(1, d) * dt * r); s = math.sqrt(x_ * x_ + y_ * y_)
            Sl[i, k] = int(clp(s * 60, 0., 250.)); x, z = ca * r, sa * r; w = woods(g, s, x, z, Cr[i, k] / 120., V)
            if w > .02:
                t, b0, b1 = grove(x, z, V[0], V[4])
                if t > 0 and h01(b0, b1, 4, 77) < w: H[i, k] = g + t * V[1] * (.86 + .34 * gn(x * .55, t * 4, z * .55, 361))

@njit(parallel=True, fastmath=True, cache=True)
def soft(H, n, K, r0, dr, dt, wrap):
    """화소보다 가는 나무와 모서리는 옆으로 살짝 뭉개서 먼 능선이 빗살처럼 보이지 않게 한다"""
    for k in prange(K):
        w = sst(.55, 1.5, r0 * math.exp(k * dr) * dt); b = np.empty(n, np.float32)
        if w <= 0: continue
        for o in range(2):
            for i in range(n): b[i] = H[i, k]
            for i in range(n):
                u, v = (i - 1) % n if wrap else max(0, i - 1), (i + 1) % n if wrap else min(n - 1, i + 1)
                H[i, k] = b[i] + ((b[u] + b[v]) * .5 - b[i]) * .5 * w

@njit(parallel=True, fastmath=True, cache=True)
def scan(H, R, te, n, K, r0, dr, y0):
    """방향마다 앞에서 뒤로 훑어 화소 줄마다 처음 만나는 거리"""
    for i in prange(n):
        j = 0; J = len(te); pr = r0; ph = H[i, 0]
        for k in range(1, K):
            r = r0 * math.exp(k * dr); h = H[i, k]; e = (h - y0) / r
            while j < J and te[j] <= e:
                t = te[j]; a = ph - y0 - t * pr; b = h - y0 - t * r; f = a / (a - b) if a < 0 and b > a else 1.
                R[j, i] = pr + (r - pr) * clp(f, 0., 1.); j += 1
            if j >= J: break
            pr = r; ph = h

@njit(fastmath=True)
def at(H, x, z, i0, n, K, r0, dr, dt, wrap):
    r = math.sqrt(x * x + z * z); fk = clp(math.log(max(r, 1.) / r0) / dr, 0., K - 1.001); a = math.atan2(z, x) / dt - .5
    N = TAU / dt; a = (a - i0) % N
    if not wrap:
        if a > (N + n) * .5: a = 0.
        a = min(a, n - 1.001)
    i = int(a); k = int(fk); u, v = a - i, fk - k; i1 = (i + 1) % n if wrap else min(i + 1, n - 1); i = i % n
    return (H[i, k] * (1 - v) + H[i, k + 1] * v) * (1 - u) + (H[i1, k] * (1 - v) + H[i1, k + 1] * v) * u

@njit(fastmath=True, cache=True)
def crag(x, y, z): return ridge(x * .021 + 3.1, y * .013, z * .021, 5, 372) + .5 * ridge(x * .085, y * .05, z * .085, 3, 373)

@njit(parallel=True, fastmath=True, cache=True)
def shade(out, G, Cr, H, Sl, R, te, i0, n, K, r0, dr, dt, sd, scol, C, T, atL, P, Q, V, X, y0, wrap):
    """X: 0 안개 거리, 1 안개 밝기, 2 눈 시작 높이, 3 눈이 붙는 비탈, 4 구름 그늘, 5 나무에 앉은 눈, 6 하늘빛, 7 해빛"""
    sx, sy, sz = sd; ah, aw = atL.shape[:2]; N = TAU / dt
    for j in prange(len(te)):
        c = np.zeros(3)
        for i in range(n):
            r = R[j, i]
            if r <= 0: continue
            a = (i0 + i + .5) * dt; ca, sa = math.cos(a), math.sin(a); x, z = ca * r, sa * r; fk = clp(math.log(r / r0) / dr, 1., K - 2.001); k = int(fk); v = fk - k
            D = (r0 * math.exp((k + 1) * dr) - r0 * math.exp((k - 1) * dr))
            h = H[i, k] * (1 - v) + H[i, k + 1] * v; g = G[i, k] * (1 - v) + G[i, k + 1] * v; cr = (Cr[i, k] * (1 - v) + Cr[i, k + 1] * v) / 120.; sl = (Sl[i, k] * (1 - v) + Sl[i, k + 1] * v) / 60.
            tr = h - g; tree = tr > .12 * V[1]; m_ = max(1, int((1.1 if tree else 3.6) / (dt * r))); u0, u1 = (i - m_) % n if wrap else max(0, i - m_), (i + m_) % n if wrap else min(n - 1, i + m_)
            gr = ((H[i, k + 1] - H[i, k - 1]) * (1 - v) + (H[i, k + 2] - H[i, k]) * v) / D; gt = ((H[u1, k] - H[u0, k]) * (1 - v) + (H[u1, k + 1] - H[u0, k + 1]) * v) / (2 * m_ * dt * r)
            nx, nz_ = -(gr * ca - gt * sa), -(gr * sa + gt * ca); l = (1.2 + 1.6 * dt * r) / math.sqrt(nx * nx + nz_ * nz_ + 1); ox, oy, oz = x + nx * l, h + l, z + nz_ * l  # 그늘을 잴 자리: 겉에서 살짝 띄운다
            if tree: nx *= .55; nz_ *= .55
            else:
                e = 2. + r * .0006; b0_ = crag(x, h, z); f = min(1.2, .16 + .75 * max(0., sl - .35)) * 11 / e; nx -= (crag(x + e, h, z) - b0_) * f; nz_ -= (crag(x, h, z + e) - b0_) * f; hy = (crag(x, h + e, z) - b0_) * f * .6
            l0 = 1. if tree else max(.12, 1. - hy); l = 1 / math.sqrt(nx * nx + nz_ * nz_ + l0 * l0); nx *= l; nz_ *= l; ny = l * l0
            # 해그늘과 하늘이 보이는 정도
            sh = 1.; q = 3. + r * .0012
            for m in range(26):
                d = oy + (.6 if tree else .2) + sy * q - at(H, ox + sx * q, oz + sz * q, i0, n, K, r0, dr, dt, wrap); sh = min(sh, .5 + d / (q * .06 + .6)); q *= 1.34
                if sh <= 0: sh = 0.; break
            sh = max(0., sh); oc = 0.
            for m in range(6):
                b = m * 1.0472 + a; cb, sb = math.cos(b), math.sin(b); hi = 0.; q = 9. + r * .0010
                for o in range(4): hi = max(hi, (at(H, x + cb * q, z + sb * q, i0, n, K, r0, dr, dt, wrap) - h) / q); q *= 2.7
                oc += 1 - hi / math.sqrt(1 + hi * hi)
            oc /= 6; oc = oc * oc
            n1 = fbm(x * .011, 1.1, z * .011, 4, 21); n2 = fbm(x * .06, 4.1, z * .06, 3, 22); n3 = gn(x * .19, .5, z * .19, 23)
            sn = sst(X[2] - 130, X[2] + 130, g + n1 * 260) if X[2] < 9000 else 0.
            if tree:
                t, b0, b1 = grove(x, z, V[0], V[4]); w = h01(b0, b1, 5, 77); w2 = h01(b0, b1, 6, 77); gp = clp(.5 + 1.25 * fbm(x * .0022, 8.8, z * .0022, 3, 360), 0., 1.); s = 0.
                for o in range(len(T)):   # 나무 빛깔: 무리 지은 정도(gp)에 따라 섞이는 몫이 달라진다
                    s += T[o, 3] * (gp if T[o, 4] > 0 else (1 - gp) if T[o, 4] < 0 else 1.)
                w *= s; o = 0
                while o < len(T) - 1:
                    w -= T[o, 3] * (gp if T[o, 4] > 0 else (1 - gp) if T[o, 4] < 0 else 1.)
                    if w <= 0: break
                    o += 1
                f = (.72 + .5 * w2) * (.40 + .75 * clp(tr / (V[1] * .85), 0., 1.)); sw = X[5] * sst(.35, .75, ny + n2 * .3) * (.55 + .45 * w2)
                for m in range(3): c[m] = mix(T[o, m] * f, C[4, m] * .92, sw)
                dif = clp((nx * sx + ny * sy + nz_ * sz + .22) / 1.22, 0., 1.) * sh; oc *= .45 + .55 * clp(tr / (V[1] * .7), 0., 1.)
            else:
                rk = sst(.62, 1.05, sl + n1 * .35 + cr * .12); sn *= sst(X[3] + .42, X[3] - .30, sl + n1 * .55 + n2 * .55 + n3 * .30 + cr * .55); tr1 = clp(.5 + n1 * 1.7 + n2 * .5, 0., 1.); cav = clp(.80 + n2 * .60 + n3 * .22 + cr * .28, .3, 1.3); ck = clp(.42 + b0_ * .62, .35, 1.35)
                st = .5 + .5 * gn(x * .004 + n1, g * .055 + n1 * 2.2, z * .004, 370); st2 = gn(x * .05, g * .02, z * .05, 371)
                for m in range(3):
                    y = mix(C[1, m], C[2, m], tr1); y = mix(y, C[3, m] * (.60 + .75 * st + .45 * st2) * ck, rk) * cav
                    if X[2] >= 9000: y = mix(C[5, m], y, sst(.3, 2.2, g + n1 * 2))
                    c[m] = mix(y, C[4, m] * (.96 + .08 * n2), sn)
                dif = max(0., nx * sx + ny * sy + nz_ * sz) * sh
            if X[4] > 0: dif *= 1 - X[4] * sst(-.02, .16, fbm(x * .00055 + 3.1, 6.6, z * .00055, 4, 380))
            am = (.45 + .55 * ny) * oc; hz = 1 - math.exp(-((r - 200) / X[0]) ** 1.15) if r > 200 else 0.; hz = clp(hz * (.55 + .45 * math.exp(-max(0., h) / 520.)), 0., 1.)
            hl = int((.035 / (math.pi / 2)) ** .5 * ah); fx = ((i0 + i + .5) / N * aw - .5) % aw; hx = int(fx); fx -= hx; h2 = (hx + 1) % aw
            for m in range(3): out[j, i, m] = mix(c[m] * (dif * scol[m] * X[7] + C[0, m] * am * X[6]), (atL[hl, hx, m] * (1 - fx) + atL[hl, h2, m] * fx) * X[1], hz)
            out[j, i, 3] = 1.

# Q 골[깊이, 간격, 바위], V 나무[간격, 키, 사라지는 높이, 촘촘함, 뾰족함], X [안개 거리, 안개 밝기, 눈 높이, 눈 비탈, 구름 그늘, 나무의 눈, 하늘빛, 해빛], T 나무 빛깔 [r, g, b, 몫, 무리]
L = {
 'spring': dict(up=.80, Q=(42, 430, 13), V=(7.4, 6.4, 980, 1.1, .0, 2.3), X=(13500, 1.0, 9e9, 0, .55, 0, .62, 1.05),
    T=[(.052, .092, .024, 5, 0), (.092, .135, .034, 5, 0), (.030, .056, .022, 2.2, -1), (.56, .33, .37, 3.4, 1), (.70, .52, .52, 1.8, 1)]),
 'summer': dict(up=.95, Q=(38, 380, 13), V=(7.6, 6.6, 980, 1.15, .0, 2.3), X=(15500, 1.0, 9e9, 0, .45, 0, .62, 1.05),
    T=[(.040, .090, .020, 5, 0), (.070, .125, .028, 4, 0), (.026, .062, .020, 3, -1), (.110, .150, .040, 1.5, 1)]),
 'autumn': dict(up=.74, Q=(44, 470, 14), V=(7.2, 6.2, 1050, 1.1, .0, 2.3), X=(9500, 1.0, 9e9, 0, .40, 0, .62, 1.05),
    T=[(.38, .052, .016, 6, 1), (.46, .125, .020, 6, 0), (.50, .25, .038, 2.6, -1), (.17, .110, .030, 1.2, 0), (.036, .058, .026, 1.2, -1)]),
 'winter': dict(up=.92, sun=(1.12, 1.30, 1.62), amb=(1.30, 1.36, 1.42), haze=(.92, 1.0, 1.15), Q=(46, 430, 20), V=(5.6, 9, 210, .55, .9, 1.35), X=(8600, 1.0, 20, 2.25, .22, .42, .72, 1.05),
    T=[(.030, .050, .040, 5, 0), (.045, .065, .045, 3, 0)]),
 'village': dict(up=.85, Q=(42, 420, 14), V=(7.4, 6.4, 980, 1.1, .0, 2.3), X=(12500, 1.0, 9e9, 0, .50, 0, .62, 1.05),
    T=[(.048, .088, .024, 6, 0), (.085, .125, .032, 4, 0), (.030, .056, .022, 2, -1), (.56, .33, .37, 1.5, 1), (.36, .10, .02, 1.2, 1)]),
 'sky': dict(up=.9, Q=(46, 440, 18), V=(7.4, 6.4, 980, 1.0, .0, 2.2), X=(15000, 1.0, 9e9, 0, .40, 0, .62, 1.05),
    T=[(.050, .088, .028, 6, 0), (.085, .120, .036, 4, 0), (.50, .32, .36, .9, 1)]),
}

# 하늘 그림의 세로: 산이 있는 고도 -4~25도에 640줄, 그 위 하늘에 896줄 (게임의 sky.js, water.js와 같은 셈)
ROWS, VA = 1536, 640 / 1536
def v_of(e): return (e + 4) / 29 * VA if e < 25 else VA + (e - 25) / 65 * (1 - VA)
def el_of(v): return np.where(v < VA, -4 + 29 * v / VA, 25 + 65 * (v - VA) / (1 - VA))

if __name__ == '__main__':
    from PIL import Image
    k, D = sys.argv[1], sys.argv[2]; A = [float(a) for a in sys.argv[3:]]; W, H_ = 8192, 1024; SX, SY = (2, 2) if not A else (1, 2); s, o = S[k], L[k]; t0 = time.time()
    el, az = math.radians(s['sun'][0]), math.radians(s['sun'][1]); sd = np.array([math.cos(el) * math.cos(az), math.sin(el), math.cos(el) * math.sin(az)])
    ah, aw = 96, 256; at_ = np.zeros((ah, aw, 3))
    for a in range(ah):
        e = ((a + .5) / ah) ** 2 * math.pi / 2
        for b in range(aw): z = (b + .5) / aw * TAU; at_[a, b] = atmo(math.cos(e) * math.cos(z), math.sin(e), math.cos(e) * math.sin(z), *sd, s['mie'])
    at_ *= 20; sc = suncol(sd[1], s['mie']); C = np.array(s['c'], float); P = np.array((list(s['mt']) + [0., 0.])[:10], float); P[2] *= o.get('up', 1); sc = sc * np.array(o.get('sun', (1, 1, 1.))); C[0] *= np.array(o.get('amb', (1, 1, 1.))); at_ = at_ * np.array(o.get('haze', (1, 1, 1.))); y0 = 26. + (190. if s['sea'] == 2 else 0.)
    B = np.load(f'{D}/B_{k}.npz'); row = int(B['row']); rows = H_ - row; a0, a1, e0, e1 = A or (0, 360, -4, 36.8)
    j0 = int(v_of(e0) * ROWS); j1 = int(v_of(min(e1, 36.8)) * ROWS); w = W * SX; i0, i1 = int(a0 / 360 * w), int(a1 / 360 * w); n = i1 - i0; wrap = n == w
    ev = el_of((np.arange(j0 * SY, j1 * SY) + .5) / (ROWS * SY)); te = np.tan(np.radians(ev)); old = lambda e: ((e + 4) / 94) ** (1 / 1.5) * H_ - .5  # old: 바탕 그림(sky.py)의 아래에서 센 줄
    r0 = P[1] * .96; dr = .0010 if not A else .0013; K = int(math.log(15000 / r0) / dr); dt = TAU / w
    G = np.zeros((n, K), np.float32); Cr = np.zeros((n, K), np.int8); H = np.zeros((n, K), np.float32); Sl = np.zeros((n, K), np.uint8); q = [np.array(o[c], float) for c in 'QVXT']
    lay(G, Cr, i0, n, K, r0, dr, dt, P, q[0]); print('땅', n, K, round(time.time() - t0, 1)); plant(G, Cr, H, Sl, i0, n, K, r0, dr, dt, q[1], wrap); soft(H, n, K, r0, dr, dt, wrap); R = np.zeros((len(te), n), np.float32); scan(H, R, te, n, K, r0, dr, y0); print('훑기', round(time.time() - t0, 1))
    dep = np.repeat(B['dep'][::-1][np.clip(np.round(old(ev)).astype(int), 0, rows - 1), i0 // SX:i1 // SX].astype(np.float32), SX, 1); R[R > dep] = 0; O = np.zeros((len(te), n, 4), np.float32)
    shade(O, G, Cr, H, Sl, R, te, i0, n, K, r0, dr, dt, sd, sc, C, q[3], at_, P, q[0], q[1], q[2], y0, wrap); O = O.reshape(j1 - j0, SY, n // SX, SX, 4).mean((1, 3))[::-1]; print('빛', round(time.time() - t0, 1))
    e_ = el_of((np.arange(j0, j1)[::-1] + .5) / ROWS); k_ = np.clip(1 - e_ / 38, 0, 1)[:, None, None] ** 1.4; O[..., :3] *= np.array(s['top']) * (1 - k_) + np.array(s['low']) * k_
    import cv2
    def clean(c, it=2):  # 구름에 남은 점만 지운다
        for _ in range(it):
            m = np.dstack([cv2.medianBlur(np.ascontiguousarray(np.pad(c[..., j], ((0, 0), (4, 4)), 'wrap')), 5)[:, 4:-4] for j in range(3)])
            d = np.abs(c - m).max(2); g = cv2.GaussianBlur(d, (0, 0), 2.); w = np.clip((np.maximum(d * .9, g * 2.2) - .012) / .03, 0, 1)[..., None]; c = c * (1 - w) + np.dstack([cv2.GaussianBlur(m[..., j], (0, 0), .8) for j in range(3)]) * w
        return c
    root = lambda a: np.sqrt(np.clip(a / 4, 0, 1)).astype(np.float32)
    def stretch(c, top, e):  # 바탕 그림(맨 윗줄 = 아래에서 top번째)을 고도 e의 줄들로 옮긴다
        y = np.clip(top - 1 - old(e), 0, len(c) - 1).astype(np.float32); return np.clip(cv2.remap(c, np.tile(np.arange(c.shape[1], dtype=np.float32), (len(y), 1)), np.tile(y[:, None], (1, c.shape[1])), cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE), 0, 1)
    if A:
        c = stretch(clean(root(B['img'].astype(np.float32)[:, i0 // SX:i1 // SX])), rows, e_) ** 2 * 4 * (1 - O[..., 3:]) + O[..., :3]; x = c * 1.15; x = np.clip(x * (2.51 * x + .03) / (x * (2.43 * x + .59) + .14), 0, 1) ** (1 / 2.2)
        ey = np.arange(e1, e0, -360 / W); vy = np.array([v_of(e) for e in ey]) * ROWS; x = cv2.remap(x.astype(np.float32), np.tile(np.arange(x.shape[1], dtype=np.float32), (len(ey), 1)), np.tile((j1 - .5 - vy).astype(np.float32)[:, None], (1, x.shape[1])), cv2.INTER_LINEAR)  # 게임에서 보이는 비율로 편다
        Image.fromarray((np.clip(x, 0, 1) * 255).astype(np.uint8)).save(f'{D}/pk_{k}.jpg', quality=93)
    else:
        full = np.load(f'{D}/S_{k}.npz')['img'].astype(np.float32); full[row:] = B['img']; c = stretch(clean(root(full)), H_, el_of((np.arange(ROWS)[::-1] + .5) / ROWS)) ** 2 * 4; c[ROWS - j1:] = c[ROWS - j1:] * (1 - O[..., 3:]) + O[..., :3]; q = root(c) * 255 + (np.random.default_rng(1).random(c.shape) - .5) * .9
        out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sky', k + '.webp'); Image.fromarray(np.clip(q, 0, 255).astype(np.uint8)).save(out, quality=98, method=6); print(k, c.shape, os.path.getsize(out) // 1024, 'KB')
    print(round(time.time() - t0, 1), 's')
