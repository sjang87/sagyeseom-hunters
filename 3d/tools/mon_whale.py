"""온철고래: 등에 사계절 정원을 얹고 하늘을 헤엄치는 별빛 고래"""
import sys, math, numpy as np
from sculpt import *
from parts import *
from PIL import Image
K = Clay(); B = K.bone; Y = 3.4
B('root', None, (0, 0, 0)); B('mid', 'root', (0, Y, 0)); B('chest', 'mid', (0, Y, 2.6)); B('head', 'chest', (0, Y + .1, 5.2)); B('jaw', 'head', (0, 2.7, 5.5))
for i, z in enumerate((-2.4, -5.0, -7.4, -9.4)): B(f'tail{i + 1}', 'mid' if not i else f'tail{i}', (0, Y, z))
for s, n in ((1, 'L'), (-1, 'R')):
    B('fa' + n, 'chest', (1.75 * s, 2.55, 3.5)); B('fb' + n, 'fa' + n, (4.0 * s, 1.85, 2.9)); B('fc' + n, 'fb' + n, (6.0 * s, 1.45, 1.7)); B('ka' + n, 'tail4', (.55 * s, Y, -10.2)); B('kb' + n, 'ka' + n, (2.4 * s, Y + .05, -10.9))
Z = [(-10.6, .32, .42), (-9.4, .46, .66), (-7.4, .82, 1.05), (-5.0, 1.42, 1.60), (-2.4, 2.02, 2.08), (0, 2.42, 2.38), (2.6, 2.60, 2.48), (4.6, 2.42, 2.30)]; BN = ['tail4', 'tail4', 'tail3', 'tail2', 'tail1', 'mid', 'chest', 'head']
for i, (z, rx, ry) in enumerate(Z): dz = 1.35 if i < 3 else 2.2; K.ell((0, Y, z), (rx, ry, dz), BN[i], k=.9 if i > 2 else .55)
K.ell((0, 3.62, 6.6), (1.98, 1.62, 2.5), 'head', (.04, 0, 0), .8); K.ell((0, 3.58, 8.7), (1.36, .98, 1.9), 'head', (.10, 0, 0), .7); K.ell((0, 3.36, 10.0), (.78, .52, .95), 'head', (.12, 0, 0), .4)
K.ell((0, 2.52, 6.7), (1.86, 1.18, 2.7), 'jaw', (.02, 0, 0), .45); K.ell((0, 2.62, 8.9), (1.32, .80, 2.0), 'jaw', (-.08, 0, 0), .95)
for s in (1, -1):
    n = 'L' if s > 0 else 'R'
    K.ell((2.02 * s, 3.36, 5.55), (.50, .42, .62), 'head', (0, .15 * s, 0), .30); K.dig((2.44 * s, 3.36, 5.62), (2.44 * s, 3.36, 5.62), .30, .30, .06)
    K.cone((1.75 * s, 2.55, 3.5), (4.0 * s, 1.85, 2.9), .3, .3, 'fa' + n, grp=1); K.cone((4.0 * s, 1.85, 2.9), (6.0 * s, 1.45, 1.7), .3, .25, 'fb' + n, grp=1); K.cone((6.0 * s, 1.45, 1.7), (7.9 * s, 1.35, -.2), .25, .1, 'fc' + n, grp=1)
    K.cone((.4 * s, Y, -10.2), (2.4 * s, Y + .05, -10.9), .3, .25, 'ka' + n, grp=1); K.cone((2.4 * s, Y + .05, -10.9), (4.4 * s, Y - .05, -12.2), .25, .1, 'kb' + n, grp=1)
K.ell((0, 4.55, -6.6), (.15, .62, .72), 'tail2', (-.5, 0, 0), .35)
T = K.table(); rs_ = np.random.default_rng(23)
# 별자리: 몸 옆에 별과 이은 줄
def stars():
    P = []
    while len(P) < 96:
        z = rs_.uniform(-8.5, 8.6); a = rs_.uniform(-.15, 1.15); s = rs_.choice([-1, 1]); r = np.interp(z, [q[0] for q in Z] + [6.6, 8.7], [q[2] for q in Z] + [1.6, 1.0]); p = np.array([s * r * math.cos(a), Y + r * math.sin(a), z])
        if all(np.linalg.norm(p - q[:3]) > .62 for q in P) and np.hypot(abs(p[0]) - 2.4, np.hypot(p[1] - 3.36, z - 5.6)) > .7: P.append(np.array([*p, rs_.random()]))
    P = np.array(P); L = []; deg = np.zeros(len(P), int)
    D = np.linalg.norm(P[:, None, :3] - P[None, :, :3], axis=2) + np.eye(len(P)) * 99
    for i, j in sorted(((i, j) for i in range(len(P)) for j in range(i)), key=lambda q: D[q]):
        if D[i, j] < 1.75 and deg[i] < 2 and deg[j] < 2 and P[i, 0] * P[j, 0] > 0 and rs_.random() < .72: L.append((i, j)); deg[i] += 1; deg[j] += 1
    return P, np.array(L)
ST, LK = stars()
@njit(fastmath=True, cache=True)
def step_(a, x): return 1. if x > a else 0.
@njit(fastmath=True, cache=True)
def vane(x, y, z, ax, ay, az, bx, by, bz, cx, cy, cz, w0, w1, th, kind, lod):
    """납작한 지느러미: 굽은 중심선 + 너비 + 두께. (거리, 길이 비율, 앞뒤 자리)"""
    bt = 0.; bd = 1e9
    for i in range(17):
        t = i / 16.; u = 1 - t; px = u * u * ax + 2 * u * t * bx + t * t * cx - x; py = u * u * ay + 2 * u * t * by + t * t * cy - y; pz = u * u * az + 2 * u * t * bz + t * t * cz - z; d = px * px + py * py + pz * pz
        if d < bd: bd = d; bt = t
    if bd > 9.: return math.sqrt(bd) - 1.5, bt, 0.
    s = .5 / 16
    for k in range(5):
        for q in (-1, 1):
            t = min(1., max(0., bt + q * s)); u = 1 - t; px = u * u * ax + 2 * u * t * bx + t * t * cx - x; py = u * u * ay + 2 * u * t * by + t * t * cy - y; pz = u * u * az + 2 * u * t * bz + t * t * cz - z; d = px * px + py * py + pz * pz
            if d < bd: bd = d; bt = t
        s *= .5
    t = bt; u = 1 - t; px = x - (u * u * ax + 2 * u * t * bx + t * t * cx); py = y - (u * u * ay + 2 * u * t * by + t * t * cy); pz = z - (u * u * az + 2 * u * t * bz + t * t * cz); tx = 2 * u * (bx - ax) + 2 * t * (cx - bx); ty = 2 * u * (by - ay) + 2 * t * (cy - by); tz = 2 * u * (bz - az) + 2 * t * (cz - bz); l = math.sqrt(tx * tx + ty * ty + tz * tz); tx /= l; ty /= l; tz /= l
    sx, sy, sz = tz, 0., -tx; l = math.sqrt(sx * sx + sz * sz) + 1e-9; sx /= l; sz /= l; nx, ny, nz_ = ty * sz - tz * sy, tz * sx - tx * sz, tx * sy - ty * sx
    c = px * sx + pz * sz; v = px * nx + py * ny + pz * nz_; e = px * tx + py * ty + pz * tz
    if sz < 0: c = -c  # c > 0 앞쪽
    w = (w0 + (w1 - w0) * t) * (math.sin(math.pi * min(1., .30 + .62 * t)) ** .55); 
    if kind == 0 and lod >= 0 and c > 0: w *= 1 + .085 * max(0., math.sin(t * 34.)) ** 2 * sst(.2, .8, c / w)
    if kind == 1 and c < 0: w *= 1.12 + .05 * math.sin(t * 21.) - .30 * math.exp(-(t / .07) ** 2)
    k = c / w; th_ = th * (1 - .72 * t) * (1 - .55 * max(0., -k)) + .03; q0 = math.sqrt(k * k + (v / th_) ** 2 + (e / max(.2, w * .5)) ** 2); q1 = math.sqrt((c / w / w) ** 2 + (v / th_ / th_) ** 2 + (e / max(.2, w * .5) ** 2) ** 2) + 1e-9; return q0 * (q0 - 1) / q1, t, k
@njit(fastmath=True, cache=True)
def fins(x, y, z, lod):
    X = abs(x); a = 1e3; ta = 0.; ka = 0.; kd = 0
    if z > -3.5 and z < 6.5 and X > .8: a, ta, ka = vane(X, y, z, 1.55, 2.62, 3.55, 4.9, 1.45, 3.1, 7.9, 1.35, -.35, .98, .50, .30, 0, lod)
    if z < -8.2:
        b, tb, kb = vane(X, y, z, .10, Y, -10.15, 2.5, Y + .10, -10.2, 4.6, Y - .05, -12.6, 1.08, .34, .26, 1, lod)
        if b < a: a, ta, ka, kd = b, tb, kb, 1
    return a, ta, ka, kd
@njit(fastmath=True, cache=True)
def bed(x, y, z):
    """등 정원(0..1)"""
    n = gn(x * .9, y * .9, z * .9, 31) * .55 + gn(x * 2.6, y * 2.6, z * 2.6, 32) * .22; r = 1.30 * math.sqrt(max(0., 1 - ((z + .1) / 5.0) ** 2)); return sst(-.10, .16, r - abs(x) + n * .55) * sst(4.55, 4.85, y + .02 * z * z) * sst(5.2, 4.7, abs(z + .1))
@njit(fastmath=True, cache=True)
def lip(y, z):
    """입술 선에서 위아래로 떨어진 거리"""
    t = 11.2 - z; ym = 3.10 - .018 * t * t + .10 * math.sin(t * .9) * .6 - .55 * sst(4.4, 6.1, t) ** 2; return y - ym
@njit(fastmath=True, cache=True)
def disp(x, y, z, lod):
    a = math.atan2(abs(x), -(y - Y)); m = sst(1.42, 1.18, a + .04 * gn(x, y, z, 41)) * sst(-3.2, -1.2, z + .5 * abs(x)) * sst(10.6, 9.6, z); g = math.sin(abs(x) * 9.6 / (1 + .06 * max(0., z - 4.)) + 1.2); h = m * (.105 * sst(-.8, .15, g) - .08); h += .05 * fbm(x * .5, y * .5, z * .5, 3, 42)
    if z > 4.6: q = lip(y, z); mz = sst(5.0, 5.5, z); h += mz * (-.20 * math.exp(-(q / .050) ** 2) + .055 * math.exp(-((q - .17) / .11) ** 2) + .045 * math.exp(-((q + .17) / .12) ** 2))
    rz = sst(6.2, 7.6, z) * sst(3.35, 3.75, y)
    if rz > 0: f1, f2, c = wor(x * 1.55, y * 1.0, z * 1.35, 43); h += rz * .10 * sst(.30, .02, f1) * step_(.30, c)
    b = bed(x, y, z)
    if b > 0: h += b * (.13 + .10 * fbm(x * 1.4, y * 1.4, z * 1.4, 4, 44))
    if lod > 0:
        h += .012 * fbm(x * 3.5, y * 3.5, z * 2.2, 4, 45) * (1 - b); f1, f2, c = wor(x * 5.5, y * 5.5, z * 5.5, 46); bn = sst(.30, .42, gn(x * .8, y * .8, z * .8, 47) + .16 * sst(9.4, 10.4, z)) * step_(.45, c); h += .05 * bn * sst(.42, .16, f1) - .055 * bn * sst(.16, .06, f1); h += .012 * math.sin(z * 7 + 3 * gn(x, y, z, 48)) * sst(1.2, 1.5, a) * (1 - b) * .35
        if b > 0: h += b * .05 * fbm(x * 8, y * 8, z * 8, 4, 49)
    if lod > 1: h += .004 * gn(x * 22, y * 22, z * 14, 50) + .010 * b * gn(x * 34, y * 34, z * 34, 51)
    return h
@njit(fastmath=True, cache=True)
def fn(T, x, y, z, lod):
    d, i = clay(T, x, y, z, 0.); f, t, k, kd = fins(x, y, z, lod)
    if d < .6 and lod >= 0: d -= disp(x, y, z, lod)
    if f < .4 and lod > 0: f -= .012 * fbm(x * 3, y * 3, z * 3, 3, 61) + .010 * math.sin(k * 16 + t * 5) * sst(.2, -.6, k)
    return smin(d, f, .55) if f < 2 else d
@njit(fastmath=True, cache=True)
def paint(T, x, y, z, nx, ny, nz_, cv, ao, o):
    d, i = clay(T, x, y, z, 0.); f, t, k, kd = fins(x, y, z, 0); n1 = fbm(x * .7, y * .7, z * .7, 4, 71); n2 = fbm(x * 3, y * 3, z * 3, 4, 72); n3 = gn(x * 20, y * 20, z * 14, 73); a = math.atan2(abs(x), -(y - Y)); o[3] = 0.; o[5] = 0.
    bl = sst(1.62, 1.05, a + n1 * .45 + .10 * n2); up = sst(1.5, 2.6, a); r, g, b = mix(.030, .012, up), mix(.085, .022, up), mix(.205, .080, up); fz = sst(.25, -.1, f - d); under = sst(.1, -.35, ny)
    r, g, b = mix(r, .60, bl * .92), mix(g, .62, bl * .92), mix(b, .72, bl * .92); e_ = math.exp(-((bl - .5) / .22) ** 2); r, g, b = mix(r, .16, e_ * .45), mix(g, .36, e_ * .45), mix(b, .62, e_ * .45)
    if fz > 0: q = under * .8 + .12 * n2; r, g, b = mix(r, mix(.020, .55, q), fz), mix(g, mix(.055, .60, q), fz), mix(b, mix(.150, .74, q), fz); ed = sst(.72, .98, abs(k)) * fz; r, g, b = mix(r, .22, ed * .6), mix(g, .50, ed * .6), mix(b, .80, ed * .6)
    # 고래상어 같은 점무늬
    f1, f2, c = wor(x * 1.9, y * 1.9 + .4 * z, z * 1.9, 74); sp = sst(.24, .15, f1 * (1.2 - .5 * c)) * (1 - bl) * step_(.25, c); f3, f4, c2 = wor(x * 5.2, y * 5.2, z * 5.2, 75); sp2 = sst(.18, .10, f3) * (1 - bl) * step_(.55, c2); s_ = clp(sp * .75 + sp2 * .5, 0., 1.); r, g, b = mix(r, .42, s_ * .6), mix(g, .60, s_ * .6), mix(b, .86, s_ * .6)
    gl = sp2 * .25 + sp * .10; bd = bed(x, y, z); sd = 1e9
    if bd < .5:
        for q in range(ST.shape[0]):
            dx, dy, dz = x - ST[q, 0], y - ST[q, 1], z - ST[q, 2]; e = math.sqrt(dx * dx + dy * dy + dz * dz)
            if e < .5: R = .045 + .05 * ST[q, 3]; an = math.atan2(dy, dz); sr = R * (1 + .9 * max(0., math.cos(an * 4)) ** 12); gl = max(gl, sst(sr * 1.5, sr * .5, e)); gl = max(gl, .35 * math.exp(-(e / (R * 2.6)) ** 2))
        for q in range(LK.shape[0]):
            i0, i1 = LK[q, 0], LK[q, 1]; ax, ay, az = ST[i0, 0], ST[i0, 1], ST[i0, 2]; ex, ey, ez = ST[i1, 0] - ax, ST[i1, 1] - ay, ST[i1, 2] - az; u = ((x - ax) * ex + (y - ay) * ey + (z - az) * ez) / (ex * ex + ey * ey + ez * ez); u = max(.10, min(.90, u)); dx, dy, dz = x - ax - ex * u, y - ay - ey * u, z - az - ez * u; px = math.sqrt(max(0., dx * dx + dy * dy + dz * dz - .0)); l2 = abs(dx * ny - dy * nx) * 0.
            # 줄은 몸을 따라 휘므로 살 두께 방향 거리는 뺀다
            dn = dx * nx + dy * ny + dz * nz_; px = math.sqrt(max(0., dx * dx + dy * dy + dz * dz - dn * dn)); gl = max(gl, .42 * sst(.028, .010, px) * step_(.0, .6 - abs(dn)))
    f1, f2, c = wor(x * 5.5, y * 5.5, z * 5.5, 46); bn = sst(.30, .42, gn(x * .8, y * .8, z * .8, 47) + .16 * sst(9.4, 10.4, z)) * step_(.45, c) * sst(.45, .30, f1); r, g, b = mix(r, .52, bn * .8), mix(g, .50, bn * .8), mix(b, .46, bn * .8); gl *= 1 - bn
    q = lip(y, z) if z > 4.6 else 9.; mt_ = math.exp(-(q / .045) ** 2) * sst(5.0, 5.5, z); r, g, b = mix(r, .012, mt_ * .9), mix(g, .014, mt_ * .9), mix(b, .030, mt_ * .9); pg = sst(1.42, 1.18, a) * sst(-3.2, -1.2, z) * sst(10.6, 9.6, z) * sst(-.2, -.95, math.sin(abs(x) * 9.6 / (1 + .06 * max(0., z - 4.)) + 1.2)); r, g, b = mix(r, .16, pg * .55), mix(g, .20, pg * .55), mix(b, .36, pg * .55); dirt = sst(.35, 1., cv); w = mix(.50, 1.06, dirt) * (1 + .10 * n3 + .14 * n2); r, g, b = r * w, g * w, b * w; ro = mix(mix(.34, .48, clp(.5 + n2, 0., 1.)), .88, bn); fl = 0.
    if bd > 0:
        u = z + n1 * .7 + n2 * .25; k_ = clp(.5 + n2 * 1.3, 0., 1.); gr = (mix(.10, .22, k_), mix(.13, .27, k_), mix(.03, .06, k_)); s0 = sst(2.0, 2.5, u); s1 = sst(-.35, .15, u) * (1 - s0); s3 = sst(-2.35, -2.75, u); s2 = 1 - s0 - s1 - s3
        pk = sst(.48, .60, gn(x * 6, y * 6, z * 6, 81) * .5 + .5); r0, g0, b0 = mix(gr[0], .84, pk * .8), mix(gr[1], .48, pk * .8), mix(gr[2], .58, pk * .8); r1, g1, b1 = gr[0] * .75, gr[1] * 1.15, gr[2] * .6; q = gn(x * 9, y * 9, z * 9, 82) * .5 + .5; r2, g2, b2 = mix(.50, .28, q), mix(.13, .06, q), mix(.018, .012, q); sn = .80 + .08 * n2
        gr0, gr1, gr2 = r0 * s0 + r1 * s1 + r2 * s2 + sn * s3, g0 * s0 + g1 * s1 + g2 * s2 + (sn + .03) * s3, b0 * s0 + b1 * s1 + b2 * s2 + (sn + .09) * s3; w = mix(.45, 1.1, sst(.2, 1., cv)); r, g, b = mix(r, gr0 * w, bd), mix(g, gr1 * w, bd), mix(b, gr2 * w, bd); ro = mix(ro, .92 - .25 * s3, bd); fl = bd * (s0 * .6 + s1 + s2 * .35) * sst(.25, .6, bd) * (.6 + .5 * k_); gl *= 1 - bd
    o[0], o[1], o[2], o[3], o[4], o[5] = r, g, b, clp(fl, 0., 1.), ro, clp(gl, 0., 1.)
if __name__ == '__main__':
    import tree as TT
    out = sys.argv[1]; res = int(sys.argv[2]) if len(sys.argv) > 2 else 1024; tg = int(sys.argv[3]) if len(sys.argv) > 3 else 24000; h = float(sys.argv[4]) if len(sys.argv) > 4 else .11
    V, N, F = mesh(fn, T, (-8.8, -.2, -13.4), (8.8, 6.4, 11.4), h, tg); vm, F2, uv = unwrap(V, N, F, res, smooth=(fn, T)); V2, N2 = V[vm], N[vm]; tri, bc = raster(uv, F2, res); AO = ao_bake(V2, N2, F2, tri, bc, V, F, res // 2, 32, 4., None); C, NN, M = bake(fn, paint, T, V2, N2, F2, tri, bc, AO.astype(np.float32), res // 2, .008 if res > 1500 else .014); write(out + '_body', C, NN, M, tri); log('굽기')
    idx, w = skin(T, V2, 2.6); col = np.zeros((len(V2), 4)); fl = np.array(Image.open(out + '_body_c.webp'))[..., 3] / 255.; ix = lambda a, m: np.clip((a * m).astype(int), 0, m - 1); col[:, 0] = fl[ix(uv[:, 1], fl.shape[0]), ix(uv[:, 0], fl.shape[1])]
    P = {'body': dict(pos=V2, nor=N2, uv=uv, idx=F2, jnt=idx, wgt=w, col=col)}; rng = np.random.default_rng(8); S = Skin(V2, N2, F2, idx, w); BI = K.bi; O1 = (1, 0, 0, 0); bd_ = lambda c: np.array([bed(*q) for q in c])
    def top(x, z): p, n = snap(fn, T, np.array([[x, 6.2, z]], float), 90, 0); return p[0], n[0]
    def seat(p): return S.at(p)
    BK, LF = [], []
    def plant(kind, x, z, sc, ry, lvl=3, leaf_=None, per=None):
        o, _ = top(x, z); J, W = seat(o); TT.SP[kind] = dict(TT.SP['bonsai'], seed=TT.SP['bonsai']['seed'] + len(BK) * 7); pp, BB, tips, rg = TT.grow(kind); bark = TT.tubes(BB, (10, 7, 5, 3), lvl, (1, 1, 1, 2), .55, pp['root'], rg, pp['r']); R = euler(0, ry, 0); Q = lambda d: ((np.asarray(d['pos']) * sc) @ R.T + o, np.asarray(d['nor']) @ R.T); p, n = Q(bark); BK.append(dict(pos=p, nor=n, uv=bark['uv'], col=np.column_stack([np.asarray(bark['col'])[:, :1].repeat(3, 1), np.asarray(bark['col'])[:, 1] * .3]), idx=np.array(bark['idx']), J=J, W=W)); tp = [((np.asarray(a) * sc) @ R.T + o, np.asarray(d) @ R.T) for a, d in tips]
        if leaf_ is None: lf = TT.cards(tips, *pp['card'], per or .85, 1, rg, True); p, n = Q(lf); c = np.asarray(lf['col']); LF.append(dict(pos=p, nor=n, uv=lf['uv'], col=np.column_stack([mixc([.62, .40, .50], [1, 1, 1], c[:, :1]), c[:, 1] * .5]), idx=np.array(lf['idx']), J=J, W=W))
        return o, J, W, tp
    G = Geo(); gw = Geo(); O = plant('w0', .15, 3.05, 1.35, .4, 2); plant('w1', -.72, 1.95, .75, 2., 2); plant('w5', .62, 4.15, .62, 4., 2)
    for q in range(2):  # 단풍나무
        o, J, W, tp = plant(f'w{2 + q}', *((-.10, -1.15), (.62, -2.15))[q], (1.22, .74)[q], (1.2, 3.)[q], 2, 1); c = np.mean([a for a, _ in tp], 0)
        for a, d in tp:
            for k in range(2): m = nrm(a - c + rng.normal(size=3) * .5); q0 = rng.integers(3); A_, B_ = (([.62, .045, .012], [.84, .20, .02]), ([.74, .22, .015], [.88, .48, .05]), ([.42, .025, .015], [.70, .10, .02]))[q0]; maple(gw, a + rng.normal(size=3) * .07, nrm(d + rng.normal(size=3) * .8 + [0, -.3, 0]), nrm(m + [0, .4, 0]), .27 + .12 * rng.random(), A_, B_, J, W, rng, .6, .4)
    # 여름: 야자, 해바라기, 작은 수박
    o, n = top(.05, .75); J, W = seat(o); q = [o + [0, -.1, 0]]; d = np.array([.12, 1., .05])
    for i in range(7): q.append(q[-1] + nrm(d) * .34); d = d + [.03, 0, .02]
    tube(G, q, [.125 * (1 - .06 * i) * (1.12 if i % 2 else 1) for i in range(8)], [.20, .13, .075], J, W, 8); tpp = q[-1]
    for i in range(11): a = i * 2.4; e = np.array([math.cos(a), .55 - .06 * (i % 4), math.sin(a)]); leaf(G, tpp, e, nrm([0, 1, 0] + e * -.4), 1.55, .42, [.07, .17, .025], J, W, rng, 1.5, .55, 9, .5, [.22, .33, .05], .42)
    for i in range(4): a = i * 1.6; lathe(G, tpp + [math.cos(a) * .13, -.12, math.sin(a) * .13], [0, 1, 0], [(.001, -.10), (.09, -.05), (.10, .03), (.05, .10), (.001, .12)], [.13, .075, .03], J, W, 9)
    for x, z, hh in ((.82, .55, .95), (1.02, 1.05, .78), (-.85, .35, 1.15), (-1.05, .95, .80), (.72, 1.45, .72), (-.6, -.1, .7)):
        o, n = top(x, z); J, W = seat(o); m = nrm([x * .25, 1, .12]); tube(G, [o - m * .05, o + m * hh * .5 + [.02, 0, 0], o + m * hh], [.032, .027, .022], [.12, .20, .04], J, W, 5, .4); f = nrm([x * .5, .55, .75]); c = o + m * hh + f * .03; flower(G, c, f, .27, [.85, .46, .02], [.09, .04, .015], J, W, rng, 15, .0, .12, .42, np.array([.95, .62, .05]), .5); lathe(G, c + f * .01, f, [(.115, .0), (.10, .035), (.001, .05)], [[.05, .022, .01], [.10, .05, .018], [.16, .09, .025]], J, W, 12, .5)
        for k in range(3): a = rng.random() * 6.28; leaf(G, o + m * hh * (.3 + .2 * k), [math.cos(a), .3, math.sin(a)], [0, 1, 0], .30, .22, [.09, .19, .03], J, W, rng, .8, .2, 5, .5)
    for x, z in ((.35, 1.55), (-.35, 1.2)):
        o, n = top(x, z); J, W = seat(o); r = .19; prof = [(max(.001, r * math.sin(i / 8 * math.pi)), r * .9 * (1 - math.cos(i / 8 * math.pi))) for i in range(9)]; g0 = Geo(); lathe(g0, o, n, prof, [.10, .24, .04], J, W, 20); L = list(g0.L[0]); a = np.arange(len(L[0])) % 21; L[2][a % 4 < 2, :3] = np.sqrt([.018, .065, .015]); L[6] = L[6] + G.n; G.L.append(tuple(L)); G.n += len(L[0])
    # 겨울: 눈 덮인 전나무, 서리 수정
    for x, z, s in ((.02, -3.15, 1.0), (-.62, -2.75, .62), (.62, -3.35, .70), (-.35, -4.05, .55), (.30, -4.25, .42)):
        o, n = top(x, z); J, W = seat(o); H = 1.75 * s; tube(G, [o + [0, -.1, 0], o + [0, H * .9, 0]], [.07 * s, .015], [.13, .08, .05], J, W, 6)
        for l in range(12):
            u = l / 12; R = .62 * s * (1 - u) + .08; y = H * (.16 + .80 * u); m = int(19 - 10 * u)
            for k in range(m): a = k / m * 6.283 + l * 1.3 + rng.normal() * .12; e = np.array([math.cos(a), -.12 - .10 * rng.random(), math.sin(a)]); p = o + [0, y + .02 * rng.normal(), 0]; L_ = R * (.85 + .3 * rng.random()); leaf(G, p, e, [0, 1, 0], L_, R * .34, [.022, .060, .036], J, W, rng, .75, .35, 5, .35, [.04, .085, .05], .5); leaf(G, p + [0, .045 * s, 0], e, [0, 1, 0], L_ * (.72 + .2 * rng.random()), R * .26, [.78, .82, .90], J, W, rng, .70, .3, 4, .3, [.88, .90, .95], .3) if rng.random() < .8 else None
        lathe(G, o + [0, H * .90, 0], [0, 1, 0], [(.07 * s, 0), (.05 * s, .10 * s), (.001, .22 * s)], [.84, .88, .94], J, W, 8)
    # 풀과 잔꽃, 떨어진 잎
    for p, n, J, W in S.pick(620, lambda c, n: bd_(c) * (np.abs(c[:, 2]) < 4.6), rng, .10):
        z = p[2]
        if z > 2.1: (blade(G, p, nrm(n + rng.normal(size=3) * .4), .26, .03, [.16, .27, .05], J, W, rng) if rng.random() < .6 else flower(G, p + n * .05, nrm(n + rng.normal(size=3) * .3), .055 + .03 * rng.random(), [.86, .52, .64], [.8, .6, .1], J, W, rng))
        elif z > -.2: blade(G, p, nrm(n + rng.normal(size=3) * .4), .34, .035, [.10, .26, .03], J, W, rng)
        elif z > -2.5: maple(G, p + n * .02, rng.normal(size=3), nrm(n + rng.normal(size=3) * .3), .17, [.60, .08, .015], [.82, .34, .03], J, W, rng, .5, .1)
        elif rng.random() < .3: lathe(G, p - n * .02, n, [(.09, 0), (.08, .05), (.045, .09), (.001, .10)], [.80, .85, .93], J, W, 7)
    # 옆구리로 늘어진 덩굴
    for i in range(22):
        s = 1 if i % 2 else -1; z = 4.0 - 7.6 * (i + .5) / 22 + rng.normal() * .1; o, n = top(1.15 * s, z); q, m = walk(fn, T, snap, o, [s, -.6, rng.normal() * .3], .9 + 1.5 * rng.random(), 9, rng, .13, (.10 * s, -.22, 0), .03); JW = [seat(p) for p in q]; wc = z < -2.5; tube(G, q, np.linspace(.030, .009, len(q)), [.55, .62, .70] if wc else [.12, .11, .035], np.array([a for a, _ in JW]), np.array([a for _, a in JW]), 5)
        for k in range(1, len(q)):
            for e in range(3):
                d = nrm(q[k] - q[k - 1]); d = nrm(np.cross(m[k], d) * (1 if e % 2 else -1) + d * .7 + m[k] * .4 + rng.normal(size=3) * .2); J, W = JW[k]
                if z > 2.2: flower(G, q[k] + m[k] * .04 + rng.normal(size=3) * .05, m[k], .07, [.84, .46, .60], [.85, .6, .1], J, W, rng) if e < 2 else leaf(G, q[k], d, m[k], .20, .11, [.14, .27, .05], J, W, rng)
                elif z > -.2: leaf(G, q[k], d, m[k], .25, .15, [.08, .22, .03], J, W, rng)
                elif not wc: maple(G, q[k], d, m[k], .22, [.62, .06, .012], [.84, .30, .03], J, W, rng, .6, .3)
                elif e == 0: lathe(G, q[k], [0, -1, 0], [(.022, -.02), (.017, .10), (.001, .20 + .2 * rng.random())], [.70, .82, .95], J, W, 5)
    P['flora'] = shade(G.part(), V, F, .55, 1.); P['maple'] = gw.part()
    def join(L):
        n = 0; I = []; 
        for d in L: I.append(np.asarray(d['idx']).ravel() + n); n += len(d['pos'])
        return dict(pos=np.concatenate([d['pos'] for d in L]), nor=np.concatenate([d['nor'] for d in L]), uv=np.concatenate([np.asarray(d['uv']) for d in L]), col=np.concatenate([d['col'] for d in L]), jnt=np.concatenate([np.tile(d['J'], (len(d['pos']), 1)) for d in L]), wgt=np.concatenate([np.tile(d['W'], (len(d['pos']), 1)) for d in L]), idx=np.concatenate(I))
    P['bark'] = join(BK); P['blossom'] = join(LF); G = Geo(); o, n = snap(fn, T, np.array([[0, 5.4, 7.6]], float), 80, 0); cluster(G, o[0] - n[0] * .2, nrm([0, .72, .69]), 2.7, 5, BI['head'], O1, rng, .55); cluster(G, o[0] + [0, .12, -.9] - n[0] * .1, nrm([0, .9, .35]), 1.3, 6, BI['head'], O1, rng, .8); P['cr_horn'] = G.part(); G = Geo()
    for s, n in ((1, 'L'), (-1, 'R')):
        for q, sz, bn in (((3.3 * s, 2.7, 4.0), .85, 'fa'), ((5.6 * s, 2.2, 3.1), .7, 'fb')): x, m = snap(fn, T, np.array([q], float), 60, 0); cluster(G, x[0] - m[0] * .06, nrm(m[0] + [0, .5, .3]), sz, 6, BI[bn + n], O1, rng, .7)
    P['cr_fin'] = G.part(); G = Geo()
    for q, sz in (((0, .6, .8), 1.0), ((.9, .7, -.6), .7), ((-.8, .7, 2.3), .7)): x, m = snap(fn, T, np.array([q], float), 80, 0); J, W = S.at(x[0]); cluster(G, x[0] - m[0] * .06, m[0], sz, 6, J, W, rng, .7)
    P['cr_belly'] = G.part(); n = mdl.save(out + '.bin', P, dict(bones=K.bones)); log('끝', {k: len(np.ravel(p['idx'])) // 3 for k, p in P.items()}, n // 1024, 'KB')
