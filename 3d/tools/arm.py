"""옷과 갑옷 조각: 몸 둘레 거리 위에 옷감, 가죽, 판을 겹겹이 쌓는다. 안에서는 5배로 키워서 잰다(1 = 20cm)."""
import sys, os, math, time, numpy as np
from sculpt import *
from parts import *
import human as H, mh, mdl
S = 5.; W = 44; LAY0 = 8; NMAT = 48
CACHE = os.environ.get('ARMCACHE', '/tmp/claude-0/s/307698208706/scratchpad/g3/w/')
# ---------- 몸 ----------
class Manikin:
    def __init__(s, ids):
        ids = tuple(ids); s.ids = ids; s.V = [H.body(i)[0] for i in ids]; s.M = sum(s.V) / len(s.V); s.J = H.rest(s.M); m, a = mh.base(); q = a['faceVerts'].reshape(-1, 4); s.F = np.concatenate([q[:, [0, 1, 2]], q[:, [0, 2, 3]]]); s.used = np.unique(s.F); s.W = H.weights(); s.N = mh.normals(s.M, s.F); from scipy.spatial import cKDTree; s.kd = cKDTree(s.M[s.used]); s.hd = s.head()
        f = CACHE + 'body_' + '_'.join(ids) + '.npz'; key = float(np.abs(s.M).sum())
        if os.path.exists(f) and abs(float(np.load(f)['key']) - key) < 1e-6: z = np.load(f); s.lo, s.n, s.g = z['lo'], z['n'], z['g']
        else: s.dist(); np.savez(f, lo=s.lo, n=s.n, g=s.g, key=key)
        log('몸', ids, '칸', s.n.tolist())
    def dist(s, h=.006):
        from scipy.spatial import cKDTree
        P = s.M[s.used]; lo = P.min(0) - .09; hi = P.max(0) + .09; n = np.ceil((hi - lo) / h).astype(int) + 1; T = s.M[s.F]; ar = np.linalg.norm(np.cross(T[:, 1] - T[:, 0], T[:, 2] - T[:, 0]), axis=1) * .5; rng = np.random.default_rng(3); k = rng.choice(len(T), 500000, p=ar / ar.sum()); u = rng.random((len(k), 2)); fl = u.sum(1) > 1; u[fl] = 1 - u[fl]; w = np.column_stack([1 - u.sum(1), u]); Q = (T[k] * w[..., None]).sum(1); NN = (s.N[s.F[k]] * w[..., None]).sum(1); n = np.array(n); X = np.clip(np.floor((Q - lo) / h + .5).astype(int), 0, n - 1); occ = np.zeros(tuple(n), bool); occ[X[:, 0], X[:, 1], X[:, 2]] = True
        from scipy.ndimage import distance_transform_edt as edt, label
        de = edt(~occ) * h; lb, _ = label(~occ); sg = np.where(lb == lb[0, 0, 0], 1., -1.); g = np.where(occ, 0., de * sg); near = np.argwhere(de < 2.7 * h); d, i = cKDTree(Q).query(lo + near * h, workers=4, distance_upper_bound=5 * h); ok = np.isfinite(d); near, d, i = near[ok], d[ok], i[ok]; t = ((lo + near * h - Q[i]) * NN[i]).sum(1); g[near[:, 0], near[:, 1], near[:, 2]] = d * np.where(t < 0, -1, 1); log('몸 부피', round(float((g < 0).sum() * h ** 3), 4)); s.lo, s.n, s.g = lo, n, g.astype(np.float32); s.h = h
    def head(s): return H.head_box(s.M, s.W, s.J)
    def header(s):
        from scipy.ndimage import gaussian_filter as gf
        g2 = gf(s.g, 2.0); h = .006; J = s.J; R = np.zeros((LAY0 + NMAT, W), np.float32); n = s.n; cells = int(np.prod(n)); r0 = LAY0 + NMAT; nr = (cells + W - 1) // W; pad = lambda a: np.concatenate([a.ravel(), np.zeros(nr * W - cells, np.float32)]).reshape(nr, W)
        R[0, :12] = [0, 0, n[0], n[1], n[2], *(s.lo * S), h * S, 0, 0, 0]
        a, e, w = J['uarmL'] * S, J['farmL'] * S, J['handL'] * S; f = (J['md1L'] * S - w) * 1.9 + w; ax = nrm(w - a); o = np.array([.75, .75, 0.]); o = nrm(o - ax * (o @ ax)); R[1, :18] = [*a, *e, *w, *f, *o, np.linalg.norm(e - a), np.linalg.norm(w - e), 0]
        a, e, w = J['thighL'] * S, J['calfL'] * S, J['footL'] * S; ax = nrm(w - a); o = np.array([0, 0, 1.]); o = nrm(o - ax * (o @ ax)); R[2, :18] = [*a, *e, *w, *(J['toeL'] * S), *o, np.linalg.norm(e - a), np.linalg.norm(w - e), 0]
        c, r = s.hd; R[3, :12] = [*(c * S), *(r * S), J['chest'][2] * S, J['hips'][2] * S, J['neck'][1] * S, J['hips'][1] * S, J['toeL'][0] * S, J['toeL'][2] * S]; s.grids = (pad(s.g * S), pad(g2 * S)); return R, nr
@njit(fastmath=True, cache=True)
def smp(T, r0, x, y, z):
    nx, ny, nz_ = int(T[0, 2]), int(T[0, 3]), int(T[0, 4]); h = T[0, 8]; fx, fy, fz = (x - T[0, 5]) / h, (y - T[0, 6]) / h, (z - T[0, 7]) / h; ox = 0.
    cx, cy, cz = clp(fx, 0., nx - 1.001), clp(fy, 0., ny - 1.001), clp(fz, 0., nz_ - 1.001); ox = math.sqrt((fx - cx) ** 2 + (fy - cy) ** 2 + (fz - cz) ** 2) * h
    i, j, k = int(cx), int(cy), int(cz); u, v, w = cx - i, cy - j, cz - k; r = 0.; w0 = T.shape[1]
    for a in range(2):
        for b in range(2):
            q = ((i + a) * ny + j + b) * nz_ + k; q1 = q + 1; r += (u if a else 1 - u) * (v if b else 1 - v) * (T[r0 + q // w0, q % w0] * (1 - w) + T[r0 + q1 // w0, q1 % w0] * w)
    return r + ox
@njit(fastmath=True, cache=True)
def limb(T, r, x, y, z):
    """팔이나 다리 좌표: 길이 자리(0 위, 1 가운데, 2 끝), 둘레 각, 축까지 거리"""
    ax, ay, az = T[r, 0], T[r, 1], T[r, 2]; bx, by, bz = T[r, 3], T[r, 4], T[r, 5]; cx, cy, cz = T[r, 6], T[r, 7], T[r, 8]; l1, l2 = T[r, 15], T[r, 16]; ux, uy, uz = (bx - ax) / l1, (by - ay) / l1, (bz - az) / l1; vx, vy, vz = (cx - bx) / l2, (cy - by) / l2, (cz - bz) / l2
    if (x - bx) * (ux + vx) + (y - by) * (uy + vy) + (z - bz) * (uz + vz) < 0: t = (x - ax) * ux + (y - ay) * uy + (z - az) * uz; s = t / l1; px, py, pz = x - ax - ux * t, y - ay - uy * t, z - az - uz * t; dx, dy, dz = ux, uy, uz
    else: t = (x - bx) * vx + (y - by) * vy + (z - bz) * vz; s = 1 + t / l2; px, py, pz = x - bx - vx * t, y - by - vy * t, z - bz - vz * t; dx, dy, dz = vx, vy, vz
    ox, oy, oz = T[r, 12], T[r, 13], T[r, 14]; k = ox * dx + oy * dy + oz * dz; ox, oy, oz = ox - dx * k, oy - dy * k, oz - dz * k; k = 1 / math.sqrt(ox * ox + oy * oy + oz * oz); ox, oy, oz = ox * k, oy * k, oz * k; fx, fy, fz = dy * oz - dz * oy, dz * ox - dx * oz, dx * oy - dy * ox
    if r == 1: fx, fy, fz = -fx, -fy, -fz
    return s, math.atan2(px * fx + py * fy + pz * fz, px * ox + py * oy + pz * oz), math.sqrt(px * px + py * py + pz * pz)
@njit(fastmath=True, cache=True)
def coords(T, x, y, z):
    g1, g2 = int(T[0, 1]), int(T[0, 10]); b = smp(T, g1, x, y, z); bs = smp(T, g2, x, y, z); sd = 1. if x >= 0 else -1.; ax = abs(x); sa, aa, ra = limb(T, 1, ax, y, z); sl, al, rl = limb(T, 2, ax, y, z); hx, hy, hz = (x - T[3, 0]) / T[3, 3], (y - T[3, 1]) / T[3, 4], (z - T[3, 2]) / T[3, 5]
    if hy < 0: hy *= .72
    r = math.sqrt(hx * hx + hy * hy + hz * hz) + 1e-6; return b, bs, math.atan2(x, z - T[3, 6]), sa, aa, ra, sl, al, rl, hy / r, math.atan2(hx, hz), (r - 1) * .5, sd
@njit(fastmath=True, cache=True)
def pat(p, p1, p2, p3, u, v, e, x, y, z, lod):
    """겉무늬 높이. u 길이 방향, v 둘레 방향(1 = 20cm)"""
    if p == 1:  # 옷 주름: p1 세기, p2 촘촘함, p3 방향(0 세로로 흐름, 1 가로로 접힘)
        q = p2; w1, w2 = gn(x * 1.3, y * 1.3, z * 1.3, 301), gn(x * 1.3, y * 1.3, z * 1.3, 302); a, b = (u * q * .42 + w1 * .9, v * q * 1.25 + w2 * 1.1) if p3 < .5 else (u * q * 1.35 + w1 * 1.0 + v * .55 * q * .4, v * q * .40 + w2 * .8); n = gn(a, b, 1.7, 303); n2 = gn(a * 2.1 + 4, b * 1.9, 3.1, 304); r = 1 - math.sqrt(n * n + .012) * 2.1; r2 = 1 - math.sqrt(n2 * n2 + .012) * 2.1; return p1 * (.72 * r * abs(r) + .32 * r2 * abs(r2) - .1)
    if p == 2:  # 비늘판을 엮은 찰갑: p1 높이, p2 줄 간격, p3 폭
        fu = u / p2; i = math.floor(fu); fu -= i; fv = v / p3; j = math.floor(fv); fv -= j; g = min(fv, 1 - fv); h = p1 * (.35 + .65 * (1 - fu)) * sst(0., .10, g) * sst(0., .07, fu); h += p1 * .35 * (1 - (fv - .5) ** 2 * 4); l = abs(abs(fv - .5) - .17); h += p1 * .42 * sst(.055, .02, l) * sst(.50, .56, fu) * sst(.90, .84, fu); return h
    if p == 3: return p1 * (abs(math.sin(v * 3.14159 / p2)) ** .7) + p1 * .25 * math.sin(u * p3 + 1.5 * gn(x * 3, y * 3, z * 3, 311))  # 조개 골
    if p == 4:  # 누빔
        a, b = (u + v) / p2, (u - v) / p2; s = abs(math.sin(a * 3.14159) * math.sin(b * 3.14159)); return p1 * (s ** .42 - .55) + p1 * .10 * gn(x * 12, y * 12, z * 12, 312) * s
    if p == 5:  # 사슬
        a, b = u / p2, v / p2; j = math.floor(a); b += .5 * (j % 2); fa, fb = a - j - .5, b - math.floor(b) - .5; r = math.sqrt(fa * fa * .8 + fb * fb); return p1 * (sst(.20, .10, abs(r - .36)) - .4)
    if p == 6: q = v / p2; return p1 * (math.cos(q * 6.28318) * .5) # 넓은 골
    if p == 8:  # 뜨개
        a, b = u / p2, v / p2; fb = b - math.floor(b) - .5; return p1 * (math.sqrt(max(0., 1 - 4 * fb * fb)) * (.62 + .38 * math.sin((a + abs(fb) * 1.5) * 6.28318)))
    if p == 9:  # 둥근 비늘 줄
        a, b = u / p2, v / p3; h = 0.
        for k in range(2):
            j = math.floor(a) + k; bb = b + .5 * (j % 2); fb = bb - math.floor(bb) - .5; fa = a - j; r = math.sqrt(fb * fb * 1.05 + max(0., -(fa) + .0) ** 2 * 1.); 
            if r < .56 and fa < .56: h = p1 * (.95 - .55 * (fa + .5) + .28 * sst(.56, .42, r) - .28); break
        return h
    if p == 10: q = u / p2 + v * .13 + .12 * gn(x * 2, y * 2, z * 2, 313); f = q - math.floor(q); return p1 * (.35 + .65 * f) * sst(1., .90, f) + p1 * .16 * gn(u * 3, v * 14, f * 2, 314)  # 감은 천
    if p == 11:  # 두정(둥근 못)
        a, b = u / p2, v / p3; j = math.floor(a); b += .5 * (j % 2); fa, fb = (a - j - .5) * p2, (b - math.floor(b) - .5) * p3; r = math.sqrt(fa * fa + fb * fb); q = p1; return math.sqrt(max(0., q * q - r * r)) * .75 - .25 * q * sst(q * 2.4, q * 1.02, r) * sst(q * .98, q * 1.02, r)
    if p == 12: return p1 * gn(x * p2, y * p2, z * p2, 315) + p1 * .5 * gn(x * p2 * 2.3, y * p2 * 2.3, z * p2 * 2.3, 316)  # 두드린 자국
    if p == 14:  # 달팽이 소용돌이: e 는 축에서 떨어진 거리, v 는 각도
        ph = math.log(max(e, .02) / p2) * p3 - v / 6.28318; f = ph - math.floor(ph); return p1 * (max(0., math.sin(f * 3.14159)) ** .55 - .6) + p1 * .13 * math.sin(v * 26 + ph * 3)
    if p == 13: q = u / p2; f = q - math.floor(q); return p1 * sst(0., .12, f) * (1.1 - .6 * f)  # 겹친 띠
    return 0.
@njit(fastmath=True, cache=True)
def lay(T, i, x, y, z, C, lod):
    """옷 한 겹: 거리, 길이, 둘레, 가장자리까지(안쪽이 음수), 겉 정도"""
    lm = int(T[i, 0]); sd = C[12]; bad = (9., 0., 0., 0., 0.)
    if T[i, 1] * sd < 0: return bad
    s0, s1, a0, aw, off, th, bev, fl, fp = T[i, 2], T[i, 3], T[i, 4], T[i, 5], T[i, 6], T[i, 7], T[i, 8], T[i, 9], T[i, 10]
    if lm >= 8:  # 덩어리: 8 둥근 막대, 9 타원체, 10 둥근 상자
        X = abs(x) if T[i, 1] == 0 and T[i, 32] == 0 else (x * T[i, 1] if T[i, 1] != 0 else x); m = i
        if lm == 8:
            ax, ay, az = T[m, 2], T[m, 3], T[m, 4]; bx, by, bz = T[m, 5] - ax, T[m, 6] - ay, T[m, 7] - az; px, py, pz = X - ax, y - ay, z - az; l2 = bx * bx + by * by + bz * bz + 1e-9; t = clp((px * bx + py * by + pz * bz) / l2, 0., 1.); qx, qy, qz = px - bx * t, py - by * t, pz - bz * t; d = math.sqrt(qx * qx + qy * qy + qz * qz) - (T[m, 9] + (T[m, 10] - T[m, 9]) * t); u, v = t * math.sqrt(l2), math.atan2(qx, qz) * T[m, 9]
        else:
            px, py, pz = X - T[m, 2], y - T[m, 3], z - T[m, 4]; qx = T[m, 33] * px + T[m, 34] * py + T[m, 35] * pz; qy = T[m, 36] * px + T[m, 37] * py + T[m, 38] * pz; qz = T[m, 39] * px + T[m, 40] * py + T[m, 41] * pz; a, b, c = T[m, 5], T[m, 6], T[m, 7]
            if lm == 9: k0 = math.sqrt((qx / a) ** 2 + (qy / b) ** 2 + (qz / c) ** 2); k1 = math.sqrt((qx / a / a) ** 2 + (qy / b / b) ** 2 + (qz / c / c) ** 2); d = k0 * (k0 - 1) / max(k1, 1e-9)
            else: r = T[m, 9]; ex, ey, ez = abs(qx) - a + r, abs(qy) - b + r, abs(qz) - c + r; d = math.sqrt(max(ex, 0.) ** 2 + max(ey, 0.) ** 2 + max(ez, 0.) ** 2) + min(max(ex, max(ey, ez)), 0.) - r
            u, v = qy, (math.atan2(qx, qz) * max(a, c) if lm == 9 else (qx if abs(qz) / c > abs(qx) / a else qz))
        e = -9.; o = d
        if T[m, 8] > 0:  # 속이 빈 그릇: 두께 T8, 위아래 자르기 T10 은 상자 방향 y
            d = abs(d + T[m, 8]) - T[m, 8]
            if lm == 9: e = T[m, 31] - qy + T[m, 24] * math.cos(math.atan2(qx, qz) * T[m, 25]); d = smax(d, e, .02)
        if d < .12 and lod >= 0 and T[i, 13] > 0: d -= pat(int(T[i, 13]), T[i, 14], T[i, 15], T[i, 16], u, math.atan2(qx, qz) if T[i, 13] == 14 else v, math.sqrt(qx * qx + qz * qz) if T[i, 13] == 14 else e, x, y, z, lod) * sst(-.02, .02, o + .02)
        if T[m, 17] > 0 and e > -9: d -= T[m, 19] * sst(-T[m, 17] - .008, -T[m, 17] + .008, e)
        return d, u, v, e, 1.
    if lm == 1 or lm == 2:
        r = lm; s, a, rd = (C[3], C[4], C[5]) if lm == 1 else (C[6], C[7], C[8]); Ls = T[r, 15] if s < 1 else T[r, 16]; R = .27 if lm == 1 else .36; B = C[0] + (C[1] - C[0]) * T[i, 27]; lim = (.62 if lm == 1 else .80) + off + abs(fl)
        if rd > lim + .5: return bad
    elif lm == 3: s, a, B = C[9], C[10], C[11]; Ls = .62; R = .5; rd = 0.; lim = 9.
    elif lm == 4:  # 치마·망토: T36 꼭대기 y, 37 반지름, 38 퍼짐, 39 곡선, 40 옆 늘임, 41 중심 z, 42 주름 수, 43 주름 깊이
        zc = T[i, 41]; px = x / T[i, 40]; pz = z - zc; q = math.sqrt(px * px + pz * pz); a = math.atan2(px, pz); s = y; dn = max(0., T[i, 36] - y); Rr = T[i, 37] + T[i, 38] * dn ** T[i, 39]; c_, s_ = pz / max(q, .01), px / max(q, .01); Rr += T[i, 43] * min(1., dn * .9) * (math.cos(a * T[i, 42] + 1.6 * gn(c_ * 1.3, s_ * 1.3, y * .4, 321)) + .5 * math.cos(a * math.floor(T[i, 42] * 1.7 + .5) + 2 + 1.2 * gn(c_ * 2 + 5, s_ * 2, y * .5, 322))); B = (q - Rr) * .90; Ls = 1.; R = Rr; rd = 0.; lim = 9.
    elif lm == 5:  # 비스듬한 띠(멜빵): 법선 T36-38, 자리 T39, 너비 s1
        s = x * T[i, 36] + y * T[i, 37] + z * T[i, 38] - T[i, 39]; a = C[2]; B = C[0] + (C[1] - C[0]) * T[i, 27]; Ls = 1.; R = .75; rd = 0.; lim = 9.
        if y > T[i, 40] or y < T[i, 41] or abs(x) > 1.6: return bad
    elif abs(x) > 1.6 and (T[i, 28] <= 0 or C[3] > T[i, 28] + .05): return bad
    else: s, a, B = y, C[2], C[0] + (C[1] - C[0]) * T[i, 27]; Ls = 1.; R = .75; rd = 0.; lim = 9.
    A = abs(a) if T[i, 1] == 0 else a * T[i, 1]
    if lm == 1 or lm == 2: da = abs(a - a0); da = min(da, 6.28318 - da)
    elif T[i, 32] != 0: da = abs(a - a0); da = min(da, 6.28318 - da)
    else: da = abs(A - a0)
    ca = math.cos(a); e0 = s0 + T[i, 26] * ca + T[i, 24] * math.cos(a * T[i, 25]); e1 = s1 + T[i, 29] * ca - T[i, 30] * max(0., 1 - abs(a) / max(T[i, 31], .01)); es = max(e0 - s, s - e1) * Ls; ea = (da - aw) * R if aw < 3.1 else -9.; rc = T[i, 11]
    if rc > 0 and ea > -5: ex, ey = es + rc, ea + rc; e = math.sqrt(max(ex, 0.) ** 2 + max(ey, 0.) ** 2) + min(max(ex, ey), 0.) - rc
    else: e = max(es, ea)
    if lim < 5: e = max(e, rd - lim)
    if lm == 0 or lm == 5:
        sa, ra = C[3], C[5]
        if sa > .10 and ra < .64:
            if T[i, 28] > 0: e = (sa - T[i, 28]) * (T[1, 15] if sa < 1 else T[1, 16])
            elif T[i, 28] == 0: e = max(e, min(T[i, 42] - ra if lm == 0 and T[i, 42] > 0 else .40 - ra, (sa - .02) * 1.4))
            if T[i, 28] <= 0 and sa > .45: e = max(e, min((sa - .45) * T[1, 15], .62 - ra))
        elif T[i, 28] == 0 and ra < .7: e = max(e, min((T[i, 42] if lm == 0 and T[i, 42] > 0 else .40) - ra, (sa - .02) * 1.4))
    if e > .5: return bad
    t = clp((s - s0) / max(1e-4, s1 - s0), 0., 1.); of = off + (fl * (t ** fp if fp > 0 else (1 - t) ** -fp) if fl != 0 else 0.)
    if T[i, 22] != 0: of += T[i, 22] * (1 - (2 * t - 1) ** 2) * (max(0., 1 - (da / aw) ** 2) if aw < 3.1 else 1.)
    if T[i, 34] > 0 and aw < 3.1: of -= T[i, 34] * (da * R) ** 2  # 평평한 판
    D = B - of; u, v = s * Ls if lm != 1 and lm != 2 else ((s - 1) * Ls + (T[int(lm), 15] if s > 1 else T[int(lm), 15])), a * R; h = 0.
    if lm == 4: v = (a if a0 < 2 or a >= 0 else a + 6.28318) * (T[i, 37] + T[i, 38] * max(0., T[i, 36] - .5 * (s0 + s1)) ** T[i, 39])
    if lod >= 0 and D < .12 and e < .05:
        if T[i, 13] > 0: h = pat(int(T[i, 13]), T[i, 14], T[i, 15], T[i, 16], u, v, e, x, y, z, lod)
        if T[i, 17] > 0: tr = sst(-T[i, 17] - .006, -T[i, 17] + .006, e); h = h * (1 - tr) + T[i, 19] * tr
        if lod > 1 and T[i, 33] > 0: q = (u if ea > es else v) / .042; f = q - math.floor(q); h -= .0045 * sst(.0055, .002, abs(e + T[i, 17] + T[i, 33])) * (1. if f < .62 else .2)
        if lod > 1 and T[i, 35] > 0: h += T[i, 35] * gn(x * 52, y * 52, z * 52, 331)
    o = D; 
    if th < 2: D = abs(D + th) - th; h *= sst(-2.0 * th, -.2 * th, o)
    return smax(D - h, e, max(bev, .004)), u, v, e, o
@njit(fastmath=True, cache=True)
def fn(T, x, y, z, lod):
    n = int(T[0, 0]); pt = T[0, 9]; g = smp(T, int(T[0, 1]), x, y, z)
    if g > 1.55 and T[0, 11] < 1: return g - 1.2
    C = coords(T, x, y, z); d = 9.
    for i in range(LAY0 + NMAT, LAY0 + NMAT + n):
        if T[i, 21] != pt: continue
        q = lay(T, i, x, y, z, C, lod)[0]; k = T[i, 23]; d = min(d, q) if k <= 0 else (max(d, -q) if k > 5 else smin(d, q, k))
    return d
@njit(fastmath=True, cache=True)
def win(T, x, y, z, C):
    n = int(T[0, 0]); pt = T[0, 9]; bd = 99.; bi = LAY0 + NMAT
    for i in range(LAY0 + NMAT, LAY0 + NMAT + n):
        if T[i, 21] != pt or T[i, 23] > 5: continue
        q = lay(T, i, x, y, z, C, 1)[0]
        if q < bd: bd = q; bi = i
    return bi
@njit(fastmath=True, cache=True)
def paint(T, x, y, z, nx, ny, nz_, cv, ao, o):
    C = coords(T, x, y, z); i = win(T, x, y, z, C); d, u, v, e, ou = lay(T, i, x, y, z, C, 1); p, p1, p2, p3 = int(T[i, 13]), T[i, 14], T[i, 15], T[i, 16]; mt = int(T[i, 12]); tr = T[i, 17] > 0 and e > -T[i, 17]; st = 0.
    if tr: mt = int(T[i, 18])
    if T[i, 33] > 0 and int(T[i, 0]) < 8: q = (u if abs(e - (u * 0)) < 0 else v) / .042; f = q - math.floor(q); st = sst(.0065, .003, abs(e + T[i, 17] + T[i, 33])) * (1. if f < .62 else 0.)
    m2 = -1
    if not tr:
        if p == 2:
            fu = u / p2; fu -= math.floor(fu); fv = v / p3; fv -= math.floor(fv); l = abs(abs(fv - .5) - .17)
            if l < .05 and .50 < fu < .90: m2 = int(T[i, 37]) if int(T[i, 0]) < 4 else -1
        elif p == 11:
            a, b = u / p2, v / p3; j = math.floor(a); b += .5 * (j % 2); fa, fb = (a - j - .5) * p2, (b - math.floor(b) - .5) * p3
            if fa * fa + fb * fb < p1 * p1: m2 = int(T[i, 37]) if int(T[i, 0]) < 4 else -1
    if m2 >= 0: mt = m2
    r = LAY0 + mt; n1 = fbm(x * 1.1, y * 1.1, z * 1.1, 3, 351); n2 = fbm(x * 6, y * 6, z * 6, 3, 352); n3 = gn(x * 40, y * 40, z * 40, 353); k = clp(.5 + n1 * .9 + n2 * .8, 0., 1.); c0, c1, c2 = mix(T[r, 0], T[r, 3], k), mix(T[r, 1], T[r, 4], k), mix(T[r, 2], T[r, 5], k); ro, me = T[r, 6], T[r, 7]; kd = int(T[r, 12]); al = T[r, 14]; ex = sst(.93, 1.16, cv); ca = sst(.92, .45, cv)
    if kd == 0:  # 천: 씨실과 날실
        t1, t2 = gn(u * 90, v * 7, z * 2, 361), gn(u * 7, v * 90, z * 2, 362); w = 1 + .16 * t1 + .16 * t2 + .05 * n3; c0 *= w; c1 *= w; c2 *= w; ro += .05 * t1; ex *= .5
    elif kd == 1:  # 가죽
        f1, f2, cc = wor(x * 16, y * 16, z * 16, 363); g = sst(.0, .25, f2 - f1); w = .80 + .20 * g + .10 * n3 + .12 * (cc - .5); c0 *= w; c1 *= w; c2 *= w; sc = sst(.62, .82, ridge(x * 5, y * 5, z * 5, 2, 364)) * .5; ex = min(1., ex + sc * .6); ro += .10 * (1 - g) - .10 * ex + .10 * n2
    elif kd == 2:  # 쇠
        sc = sst(.74, .92, ridge(x * 4 + n2, y * 9, z * 4, 3, 365)); w = 1 + .10 * n2 + .05 * n3; c0 *= w; c1 *= w; c2 *= w; ro += .16 * n2 + .10 * n1 + .12 * ca - .08 * ex + .12 * sc; rs = sst(.10, .45, n1 + n2 * .7 - .05 + ca * .25) * T[r, 13]; c0, c1, c2 = mix(c0, .16, rs), mix(c1, .075, rs), mix(c2, .035, rs); me *= 1 - rs * .8; ro += rs * .3
    elif kd == 3:  # 달팽이 껍데기: 자란 띠
        b = math.sin(u * 26 + 3 * n1 + 2 * n2); w = .5 + .5 * b; c0, c1, c2 = mix(c0, T[r, 3], w * .7), mix(c1, T[r, 4], w * .7), mix(c2, T[r, 5], w * .7); ro += .12 * n2 + .1 * ca
    elif kd == 4:  # 수박 껍질
        w = v * T[r, 15] + 1.1 * fbm(x * 2, y * 2, z * 2, 3, 366) + .5 * fbm(x * 9, y * 9, z * 9, 2, 367); s = sst(-.2, .2, math.cos(w) + .9 * fbm(x * 14, y * 14, z * 14, 2, 368)); c0, c1, c2 = mix(T[r, 0], T[r, 3], s), mix(T[r, 1], T[r, 4], s), mix(T[r, 2], T[r, 5], s); w = 1 + .5 * n2; c0 *= w; c1 *= w; c2 *= w; ro += .15 * n2
    elif kd == 5:  # 밤 껍질
        f = gn(v * 34, u * 2.2, z, 369) * .6 + gn(v * 12, u * 1.1, z, 370) * .6; c0 *= 1 + .55 * f; c1 *= 1 + .6 * f; c2 *= 1 + .6 * f; ro += .10 * f + .08 * n2
    elif kd == 7:  # 나무
        f = math.sin((v * 60 + 9 * gn(x * 3, y * 1, z * 3, 371)) + u * 2) * .5 + gn(v * 80, u * 5, z, 372); c0 *= 1 + .25 * f; c1 *= 1 + .25 * f; c2 *= 1 + .25 * f
    elif kd == 8:  # 별하늘 천
        al = 0.; f1, f2, cc = wor(x * 7, y * 7, z * 7, 373); g1, g2, c3 = wor(x * 19, y * 19, z * 19, 374); al = max(sst(.075, .02, f1) * sst(.35, .9, cc), .55 * sst(.12, .04, g1) * sst(.5, .9, c3)); nb = sst(.0, .5, fbm(x * 1.6, y * 1.6, z * 1.6, 4, 375)); c0, c1, c2 = mix(c0, c0 * 2.2 + .012, nb), mix(c1, c1 * 1.6 + .008, nb), mix(c2, c2 * 1.7 + .03, nb); al = max(al, nb * .10)
    wr = ex * T[r, 11]; c0, c1, c2 = mix(c0, T[r, 8], wr), mix(c1, T[r, 9], wr), mix(c2, T[r, 10], wr); g = mix(1., .42, ca); c0 *= g; c1 *= g; c2 *= g
    if st > 0: c0, c1, c2, ro, me = mix(c0, .55, st), mix(c1, .47, st), mix(c2, .34, st), mix(ro, .8, st), me * (1 - st)
    ds = clp(sst(1.6, .0, y) * (.35 + n2 * .9 + n1 * .5), 0., .65) * (1. if T[r, 13] >= 0 else 0.); c0, c1, c2 = mix(c0, .20, ds), mix(c1, .145, ds), mix(c2, .088, ds); ro = mix(ro, .92, ds); me *= 1 - ds * .7
    o[0], o[1], o[2], o[3], o[4], o[5] = clp(c0, .002, .95), clp(c1, .002, .95), clp(c2, .002, .95), al, clp(ro, .08, 1.), clp(me, 0., 1.)
# ---------- 옷 짜기 ----------
class Suit:
    """한 벌. 길이는 미터로 적는다."""
    REF = None
    def __init__(s, man):
        s.man = man; s.rows = []; s.mats = {}; s.mt = np.zeros((NMAT, W), np.float32); s.info = []; s.ref = None
        if man.ids != ('f', 'm'):  # 기준 몸으로 적은 치수를 이 사람 몸에 맞춘다
            r = Suit.REF = Suit.REF or Manikin(('f', 'm')); s.ref = r; ks = ('footL', 'calfL', 'thighL', 'spine1', 'spine2', 'chest', 'clavL', 'neck', 'head'); s.ya = [-.1, 0] + [r.J[k][1] for k in ks] + [r.M[r.used][:, 1].max(), 2.2]; s.yb = [-.1, 0] + [man.J[k][1] for k in ks] + [man.M[man.used][:, 1].max(), 2.2 + man.M[man.used][:, 1].max() - s.ya[-2]]; ys = np.linspace(.84, 1.46, 14); s.ys = ys
            def pr(m, y): P = m.M[m.used]; q = P[(abs(P[:, 1] - y) < .015) & (abs(P[:, 0]) < .23 * y / y)]; return [np.percentile(abs(q[:, 0]), 97), q[:, 2].min(), q[:, 2].max()]
            s.pa = np.array([pr(r, y) for y in ys]); s.pb = np.array([pr(man, s.my(y)) for y in ys]); log('몸 맞춤', (s.pb[:, 0] / s.pa[:, 0]).round(2).tolist())
    def my(s, y): return float(np.interp(y, s.ya, s.yb)) if s.ref else y
    def mp(s, p, part=1):
        """기준 몸 위의 점을 이 사람 몸 위의 점으로"""
        if not s.ref: return p
        p = np.asarray(p, float)
        if part == 0: a, b = s.ref.hd, s.man.hd; return tuple(b[0] + (p - a[0]) * (b[1] / a[1]))
        if part in (2, 3): return tuple(p)
        a = [np.interp(p[1], s.ys, s.pa[:, k]) for k in range(3)]; b = [np.interp(p[1], s.ys, s.pb[:, k]) for k in range(3)]; zm, zn = (a[1] + a[2]) / 2, (b[1] + b[2]) / 2; d = p[2] - zm; h = (a[2] - a[1]) / 2; g = (b[2] - b[1]) / 2; z = zn + (d / h * g if abs(d) < h else (g + abs(d) - h) * np.sign(d)); x = p[0] / a[0] * b[0] if abs(p[0]) < a[0] else np.sign(p[0]) * (abs(p[0]) - a[0] + b[0]); return (x, s.my(p[1]), z)
    def mat(s, n, c1, c2=None, rough=.8, metal=0., kind=0, wear=None, wk=.35, dirt=.3, al=0., p=0.):
        i = len(s.mats); s.mats[n] = i; c2 = c2 or [v * .72 for v in c1]; s.mt[i, :16] = [*c1, *c2, rough, metal, *(wear or [min(1, v * 1.6 + .05) for v in c1]), wk, kind, dirt, al, p]; return n
    def add(s, part, limb, s0=0, s1=1, mat=None, a0=0., aw=9., off=.01, th=9., bev=.003, fl=0., fp=1., rc=0., pat=0, p1=0., p2=.1, p3=.1, trim=0., tm=None, thk=.0015, bone=None, bulge=0., k=0., wave=0., wn=6, tilt0=0., tilt1=0., vd=0., vw=.6, sm=.7, sleeve=-1., stitch=0., one=0, side=0, flat=0., grain=0., m2=None, hole=0., sk=None, ribbon=None):
        if s.ref and limb in (0, 4, 5):
            if limb != 5: s0, s1 = s.my(s0), s.my(s1)
            if sk: q = dict(sk); y = q['y']; a = [np.interp(y, s.ys, s.pa[:, k]) for k in range(3)]; b = [np.interp(y, s.ys, s.pb[:, k]) for k in range(3)]; ra, rb = (a[2] - a[1]) / 2, (b[2] - b[1]) / 2; q['r'] = q['r'] - ra + rb if y < 1.44 else q['r'] * .97; q['ex'] = q.get('ex', 1.2) * ((b[0] + .03) / (rb + .03)) / ((a[0] + .03) / (ra + .03)) if y < 1.3 else q.get('ex', 1.2); q['z'] = q.get('z', 0) + (b[1] + b[2] - a[1] - a[2]) / 2; q['y'] = s.my(y); sk = q
            if ribbon: n_, w_, c_, y0_, y1_ = ribbon; ribbon = (n_, w_, s.mp(c_), s.my(y0_), s.my(y1_))
        r = np.zeros(W, np.float32); sc = S if limb in (0, 4, 5) else 1.; r[:12] = [limb, side, s0 * sc, s1 * sc, a0, aw, off * S, th * S if th < 1 else 9., bev * S, fl * S, fp, rc * S]; r[12:20] = [s.mats[mat], pat, p1 * S, p2 * S, p3 * S, trim * S, s.mats[tm] if tm else 0, thk * S]; r[20] = H.BI[bone] if bone else -1; r[21] = part; r[22] = bulge * S; r[23] = k * S; r[24] = wave * sc; r[25] = wn; r[26] = tilt0 * sc; r[27] = sm; r[28] = sleeve; r[29] = tilt1 * sc; r[30] = vd * sc; r[31] = vw; r[32] = one; r[33] = stitch * S; r[34] = flat / S; r[35] = grain * S; r[37] = s.mats[m2] if m2 else -1
        if pat == 1: r[14:17] = [p1 * S, p2, p3]
        if pat == 12: r[14:17] = [p1 * S, p2, 0]
        if pat == 14: r[14:17] = [p1 * S, p2 * S, p3]
        if limb == 0: r[42] = hole * S
        if limb == 4: q = dict(y=1., r=.17, fl=.3, p=1., ex=1.2, z=0., n=9, d=.012) | (sk or {}); r[36:44] = [q['y'] * S, q['r'] * S, q['fl'] * S ** (1 - q['p']), q['p'], q['ex'], q['z'] * S, q['n'], q['d'] * S]
        if limb == 5: n, w, c, y0, y1 = ribbon; n = nrm(n); r[2], r[3] = -w * S, w * S; r[36:42] = [*n, float(n @ np.array(c)) * S, y1 * S, y0 * S]
        s.rows.append(r); s.info.append(dict(limb=limb, bone=bone, part=part)); return len(s.rows) - 1
    def cone(s, part, a, b, r1, r2, mat, k=0., bone=None, side=0, mid=0, pat=0, p1=0., p2=.1, p3=.1, cut=0):
        a, b = s.mp(a, part), s.mp(b, part); r = np.zeros(W, np.float32); r[0] = 8; r[1] = side; r[2:5] = np.array(a) * S; r[5:8] = np.array(b) * S; r[9], r[10] = r1 * S, r2 * S; r[12] = s.mats[mat]; r[13:17] = [pat, p1 * S, p2 * S, p3 * S]; r[20] = H.BI[bone] if bone else -1; r[21] = part; r[23] = 9. if cut else k * S; r[32] = mid; s.rows.append(r); s.info.append(dict(limb=8, bone=bone, part=part))
    def ell(s, part, c, rad, mat, rot=(0, 0, 0), k=0., bone=None, side=0, mid=0, hollow=0., ycut=-9, wave=0., wn=6, trim=0., tm=None, thk=.0015, pat=0, p1=0., p2=.1, p3=.1, box=0., cut=0):
        c = s.mp(c, part); r = np.zeros(W, np.float32); r[0] = 10 if box else 9; r[1] = side; r[2:5] = np.array(c) * S; r[5:8] = np.array(rad) * S; r[8] = hollow * S * .5; r[9] = box * S; r[12] = s.mats[mat]; r[13:17] = [pat, p1 * S, p2 * S, p3 if pat == 14 else p3 * S]; r[17:20] = [trim * S, s.mats[tm] if tm else 0, thk * S]; r[20] = H.BI[bone] if bone else -1; r[21] = part; r[23] = 9. if cut else k * S; r[24], r[25] = wave * S, wn; r[31] = ycut * S; r[32] = mid; r[33:42] = euler(*rot).T.ravel(); s.rows.append(r); s.info.append(dict(limb=9, bone=bone, part=part))
    def table(s):
        R, nr = s.man.header(); R[LAY0:LAY0 + NMAT] = s.mt; L = np.array(s.rows, np.float32); T = np.concatenate([R, L, *s.man.grids]).astype(np.float32); T[0, 0] = len(L); T[0, 1] = LAY0 + NMAT + len(L); T[0, 10] = T[0, 1] + nr; return T
PN = ['hat', 'coat', 'glove', 'shoe']
def bones_for(s, V, part, lid):
    """몸에서 무게를 옮겨 온다. 단단한 판은 통째로 한 무게."""
    M = s.man; J = M.J; B = H.BI; P = V / S; d, i = M.kd.query(P, k=20, workers=4); w = np.exp(-((d - d[:, :1]) / .022) ** 2); w /= w.sum(1, keepdims=True); WW = (M.W[M.used][i] * w[..., None]).sum(1)
    for q in (['hr1', 'hr2', 'hr3']): WW[:, B[q]] = 0
    if part == 0: WW[:] = 0; WW[:, B['head']] = 1
    # 손가락 무게는 옷에 쓰지 않는다
    for sd in 'LR':
        for f in H.FING:
            if f.endswith(sd): WW[:, B['hand' + sd]] += WW[:, B[f]]; WW[:, B[f]] = 0
    for k in np.unique(lid):
        r = s.rows[k]; m = lid == k
        if r[20] >= 0 and part != 0:
            b = int(r[20]); nm = H.BONES[b][0]
            for sg in (1, -1):
                q = m & (V[:, 0] * sg >= 0) if nm[-1] in 'LR' else m; n2 = nm[:-1] + ('L' if sg > 0 else 'R') if nm[-1] in 'LR' else nm; WW[q] = 0; WW[q, B[n2]] = 1
        elif r[0] == 4:  # 치마·망토
            top = r[36] / S; y = P[m][:, 1]; a = np.arctan2(P[m][:, 0], P[m][:, 2] - r[41] / S); w2 = np.zeros((m.sum(), len(H.BONES)))
            if top > J['chest'][1]:
                y1, y2 = J['cp1'][1], J['cp2'][1]; t = np.clip((y1 - y) / (y1 - y2), 0, 2); up = np.clip((y1 + .02 - y) / .10, 0, 1); w2 += WW[m] * (1 - up)[:, None]
                for j, b in enumerate(('cp1', 'cp2', 'cp3')): w2[:, B[b]] += up * np.clip(1 - np.abs(t - j), 0, 1)
            else:
                yt = J['skFL'][1]; yl = J['slFL'][1]; up = np.clip((yt + .02 - y) / .12, 0, 1); up = up * up * (3 - 2 * up); lo = np.clip((yl + .09 - y) / .18, 0, 1); w2 += WW[m] * (1 - up)[:, None]
                for b, c in (('FL', .785), ('FR', -.785), ('BL', 2.356), ('BR', -2.356)): q = np.abs(np.angle(np.exp(1j * (a - c)))); q = np.clip(1 - q / 1.5708, 0, 1); q = q * q * (3 - 2 * q); w2[:, B['sk' + b]] += up * q * (1 - lo); w2[:, B['sl' + b]] += up * q * lo
                w2 /= w2.sum(1, keepdims=True)
            WW[m] = w2
    return WW
def fit(man, P, sig=.05):
    """평균 몸에서 저마다의 몸으로 옮기는 부드러운 밀기"""
    d, i = man.kd.query(P, k=40, workers=4); w = np.exp(-(d / (sig + d[:, :1])) ** 2 * 2); w /= w.sum(1, keepdims=True); return [P + ((v[man.used] - man.M[man.used])[i] * w[..., None]).sum(1) for v in man.V]
def build(name, suit, extra=None, res=2048, h=.0225, tris=(2600, 7000, 2400, 6000), out=None, parts=(0, 1, 2, 3)):
    T = suit.table(); man = suit.man; V0, N0, F0, PT = [], [], [], []; o = 0; bb = {0: ((-1.05, 6.9, -1.25), (1.05, 9.6, 1.1)), 1: ((-3.3, 2.0, -2.2), (3.3, 7.9, 1.6)), 2: ((-3.3, 3.4, -1.), (3.3, 6.6, 1.6)), 3: ((-1.5, -.16, -1.0), (1.5, 5.6, 1.5))}; top = man.M[man.used][:, 1].max() / 1.7125
    ME = {}
    for p in parts:
        if not any(r[21] == p for r in suit.rows): continue
        Tp = T.copy(); Tp[0, 9] = p; Tp[0, 11] = 1 if p in (0, 1) else 0; lo, hi = np.array(bb[p][0]) * [1.08, top, 1.1], np.array(bb[p][1]) * [1.08, top, 1.1]; V, N, F = mesh(fn, Tp, lo, hi, h if p else h * .7, tris[p] * 2, 3); c = V[F].mean(1); fn_ = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); fn_ /= np.maximum(np.linalg.norm(fn_, axis=1, keepdims=True), 1e-9); keep = inner(Tp, c, fn_); F = F[keep]; 
        if len(F) > tris[p] * 1.15: pass
        u = np.unique(F); mp = -np.ones(len(V), int); mp[u] = np.arange(len(u)); ME[p] = (V[u], N[u], mp[F], Tp); log(PN[p], '속 떼기', len(keep), '->', len(F))
    for p, (V, N, F, _) in ME.items(): V0.append(V); N0.append(N); F0.append(F + o); PT.append(np.full(len(F), p)); o += len(V)
    V, N, F, PT = np.concatenate(V0), np.concatenate(N0), np.concatenate(F0), np.concatenate(PT); vm, F2, uv = unwrap(V, N, F, res, 3, 2.6); V2, N2 = V[vm], N[vm]; tri, bc = raster(uv, F2, res); hb = man.M * S; skinF = man.F[(np.isin(man.W.argmax(1), [H.BI[q] for q in ('head', 'neck', 'handL', 'handR')]))[man.F].all(1)]; occV = np.concatenate([V, hb]); occF = np.concatenate([F, skinF + len(V)]); AO = ao_bake(V2, N2, F2, tri, bc, occV, occF, res // 4, 40, 1.1, 0.).astype(np.float32); C = np.zeros((res, res, 4), np.float32); NN = np.zeros((res, res, 3), np.float32); MM = np.zeros((res, res, 3), np.float32); log('그늘')
    # 펼치기가 면 순서를 바꾸지 않으므로 부위 번호를 그대로 쓴다
    for p, (_, _, _, Tp) in ME.items():
        t = np.where((tri >= 0) & (PT[np.maximum(tri, 0)] == p), tri, -1).astype(np.int32); c, n, m = bake(fn, paint, Tp, V2, N2, F2, t, bc, AO, res // 4, .0032); q = t >= 0; C[q], NN[q], MM[q] = c[q], n[q], m[q]
    out = out or os.path.join(os.path.dirname(os.path.abspath(__file__)), '../assets/arm/'); os.makedirs(out, exist_ok=True); write(out + name, C, NN, MM, tri, qn=84, msize=res // 2); P = {}; ndup = {}
    for p, (_, _, _, Tp) in ME.items():
        f = F2[PT == p]; u = np.unique(f); mp = -np.ones(len(V2), int); mp[u] = np.arange(len(u)); v = V2[u]; lid = owner(Tp, v) - LAY0 - NMAT; WW = bones_for(suit, v, p, lid); i, w = H.top4(WW); fits = fit(man, v / S); P[PN[p]] = dict(pos=fits[0], nor=N2[u], uv=uv[u], idx=mp[f], jnt=i, wgt=w); 
        if len(fits) > 1: P[PN[p]]['alt'] = fits[1:]
    if extra: extra(P, suit, ME, (V, N, F))
    n = mdl.save(out + name + '.bin', P, dict(ids=list(man.ids))); log('끝', name, {k: len(np.ravel(p['idx'])) // 3 for k, p in P.items()}, n // 1024, 'KB')
@njit(parallel=True)
def owner(T, V):
    r = np.empty(len(V), np.int64)
    for i in prange(len(V)): r[i] = win(T, V[i, 0], V[i, 1], V[i, 2], coords(T, V[i, 0], V[i, 1], V[i, 2]))
    return r
@njit(parallel=True)
def inner(T, P, N):
    """보이지 않는 안쪽 면은 버린다(옷감은 양면으로 그린다)"""
    k = np.ones(len(P), np.bool_)
    for i in prange(len(P)):
        x, y, z = P[i]; C = coords(T, x, y, z); j = win(T, x, y, z, C); e = .02
        if T[j, 0] < 8:
            q = lay(T, j, x, y, z, C, -1); xa, ya, za = x + N[i, 0] * e, y + N[i, 1] * e, z + N[i, 2] * e; xb, yb, zb = x - N[i, 0] * e, y - N[i, 1] * e, z - N[i, 2] * e; oa, ob = lay(T, j, xa, ya, za, coords(T, xa, ya, za), -1), lay(T, j, xb, yb, zb, coords(T, xb, yb, zb), -1); th = T[j, 7]
            if oa[0] > 8.5 or ob[0] > 8.5: continue
            back = oa[4] < ob[4] - .012
            if th < 2: k[i] = not (back and q[4] < -th * .8 and q[3] < -.02)
            else: k[i] = not (q[4] < -.06 and C[0] < .02) and not (back and C[0] < .03)
        elif C[0] < -.03: k[i] = False
    return k
class Ext:
    """옷에 다는 꽃, 잎, 깃털, 가시 같은 것. 자리와 뼈 무게를 표면에서 찾는다"""
    def __init__(s, suit, ME, part): s.suit, s.part = suit, part; s.V, s.N, s.F, s.T = ME[part]; s.g = Geo()
    def on(s, p, it=14): q, n = snap(fn, s.T, np.array([p], float) * S, it, 0); return q[0], n[0]
    def w(s, q): lid = owner(s.T, np.array([q])) - LAY0 - NMAT; i, w = H.top4(bones_for(s.suit, np.array([q]), s.part, lid)); return i[0], w[0]
    def ws(s, Q): lid = owner(s.T, Q) - LAY0 - NMAT; return H.top4(bones_for(s.suit, Q, s.part, lid))
    def plumes(s, L_, seg=4, cup=.05, pull=.25, bones=None):
        """겉면을 타고 눕는 깃털 여럿: [(자리m, 방향, 길이, 너비, 뿌리색, 끝색, 줄무늬, 뜨는높이0, 뜨는높이1)]"""
        n = len(L_); q, m = snap(fn, s.T, np.array([l[0] for l in L_], float) * S, 14, 0); d = np.array([nrm(np.asarray(l[1], float)) for l in L_]); L, w, l0, l1 = [np.array([l[k] for l in L_], float) for k in (2, 3, 7, 8)]; Q, M = [q], [m]
        for i in range(seg): dd = d - m * (d * m).sum(1, keepdims=True); dd /= np.maximum(np.linalg.norm(dd, axis=1, keepdims=True), 1e-6); q2, m2 = snap(fn, s.T, q + dd * (L / seg)[:, None], 10, 0); st = q2 - q; r = np.linalg.norm(st, axis=1, keepdims=True); st *= np.minimum(1, (L / seg)[:, None] * 1.25 / np.maximum(r, 1e-6)); q = q + st; m = m * .4 + m2 * .6; m /= np.linalg.norm(m, axis=1, keepdims=True); d = nrm(dd * .75 + st / np.maximum(np.linalg.norm(st, axis=1, keepdims=True), 1e-6) * .25 + np.array([0, -pull / seg, 0])); Q.append(q); M.append(m)
        Q, M = np.array(Q), np.array(M); ix, wt = s.ws(Q.reshape(-1, 3)); ix, wt = ix.reshape(seg + 1, n, 4), wt.reshape(seg + 1, n, 4)
        for k in range(n):
            u = np.linspace(0, 1, seg + 1); c = Q[:, k] + M[:, k] * (l0[k] + (l1[k] - l0[k]) * u ** 1.2)[:, None]; t = np.gradient(c, axis=0); P = []; N = []; C = []; T_ = []; J = []; W_ = []
            for i in range(seg + 1):
                a = nrm(np.cross(M[i, k], t[i])); z = nrm(np.cross(t[i], a)); z = z if z @ M[i, k] > 0 else -z; ww = w[k] * (.42 + .58 * min(1, u[i] * 2.6)); jw = (ix[i, k], wt[i, k]) if bones is None else bones(u[i], c[i] / S)
                for j in (-1, 0, 1): P.append(c[i] + a * j * ww * .5 - z * abs(j) * ww * cup); N.append(nrm(z + a * j * .30)); C.append([*mixc(L_[k][4], L_[k][5], u[i]), .05 * u[i]]); T_.append((2 * L_[k][6] + .02 + .96 * (j * .5 + .5), u[i])); J.append(jw[0]); W_.append(jw[1])
            s.g.add(P, N, grid_idx(seg + 1, 3), C, np.array(J), np.array(W_), T_)
    def out(s, P, name, occ=.8, dark=.45, shade_=True):
        q = s.g.part(name == 'feath')
        if shade_: q = shade(q, s.V, s.F, occ, dark)
        q['pos'] = np.asarray(q['pos'], float) / S; f = fit(s.suit.man, q['pos']); q['pos'] = f[0]
        if len(f) > 1: q['alt'] = f[1:]
        P[PN[s.part] + '_' + name] = q; s.g = Geo()
