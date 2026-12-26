"""작은 부위 만들기: 꽃, 잎, 풀, 수정, 버섯, 덩굴, 가시, 깃털. 몸 위에 심고 가까운 살의 뼈 무게를 물려받는다."""
import math, numpy as np
nrm = lambda v: np.asarray(v, float) / np.maximum(1e-9, np.linalg.norm(v, axis=-1, keepdims=True))
def frame(n, a=0.):
    n = nrm(n); t = np.cross([0, 1, 0] if abs(n[1]) < .9 else [1, 0, 0], n); t = nrm(t); b = np.cross(n, t); c, s = math.cos(a), math.sin(a); return t * c + b * s, b * c - t * s, n
class Geo:
    def __init__(s): s.L = []; s.n = 0
    def add(s, P, N, I, C, J, W=(1, 0, 0, 0), T=None):
        P = np.asarray(P, float).reshape(-1, 3); n = len(P); f = lambda a, k, t=float: np.broadcast_to(np.asarray(a, t), (n, k)).copy(); J = [J, 0, 0, 0] if np.isscalar(J) else J; c = f(C, 4); c[:, :3] = np.sqrt(np.clip(c[:, :3], 0, 1)); s.L.append((P, f(N, 3), c, f(J, 4, int), f(W, 4), f((0, 0) if T is None else T, 2), np.asarray(I, int).reshape(-1) + s.n)); s.n += n
    def part(s, uv=False):
        if not s.L: return None
        q = [np.concatenate([a[i] for a in s.L]) for i in range(7)]; d = dict(pos=q[0], nor=q[1], col=np.clip(q[2], 0, 1), jnt=q[3], wgt=q[4], idx=q[6])
        if uv: d['uv'] = q[5]
        return d
def grid_idx(a, b): return np.array([[i * b + j, i * b + j + 1, (i + 1) * b + j, i * b + j + 1, (i + 1) * b + j + 1, (i + 1) * b + j] for i in range(a - 1) for j in range(b - 1)]).ravel()
def mixc(a, b, t): return np.asarray(a, float) * (1 - t) + np.asarray(b, float) * t
def flower(g, o, n, r, col, cen, J, W, rng, petals=5, notch=.18, cup=.45, wide=.95, tip=None, sway=.3, inner=None):
    """꽃잎이 진짜로 휘어 있는 꽃"""
    t, b, n = frame(n, rng.random() * 6.28); o = np.asarray(o, float); inner = inner if inner is not None else mixc(col, cen, .35); tip = tip if tip is not None else np.minimum(1, np.asarray(col) * 1.12); I0 = grid_idx(4, 3)
    for k in range(petals):
        a = k / petals * 6.283 + rng.normal() * .06; d = t * math.cos(a) + b * math.sin(a); s = b * math.cos(a) - t * math.sin(a); rr = r * (.92 + .16 * rng.random()); cu = cup * (.8 + .4 * rng.random()); P = []; N = []; C = []
        for i in range(4):
            u = i / 3; w = wide * r * .62 * (math.sin(math.pi * min(1, u * .80 + .10)) ** .8); 
            for j in (-1, 0, 1):
                L = rr * (u - (notch * u ** 3 if j == 0 else 0) - (.10 * u * u if j else 0)); h = cu * rr * (u * u * .75 + .12 * u) + abs(j) * .10 * rr * u - .06 * rr * u ** 4 * 2; P.append(o + d * L + s * j * w + n * (h + .015 * r)); N.append(nrm(n - d * cu * (1.2 * u + .1) - s * j * .35)); C.append([*(mixc(inner, col, min(1, u * 2.2)) * (1 - max(0, u - .6) / .4) + tip * max(0, u - .6) / .4), sway])
        g.add(P, N, I0, C, J, W)
    P = [o + n * r * .14]; N = [n]; C = [[*cen, sway]]; I = []
    for k in range(6): a = k / 6 * 6.283; d = t * math.cos(a) + b * math.sin(a); P.append(o + d * r * .16 + n * r * .03); N.append(nrm(d + n * .5)); C.append([*(np.asarray(cen) * .6), sway]); I += [0, 1 + k, 1 + (k + 1) % 6]
    g.add(P, N, I, C, J, W)
def leaf(g, o, d, up, L, w, col, J, W, rng, curl=.5, fold=.25, n=5, sway=.6, vein=None, ser=0.):
    d = nrm(d); s = nrm(np.cross(up, d)); z = np.cross(d, s); vein = np.minimum(1, np.asarray(col) * 1.5 + .01) if vein is None else vein; P = []; N = []; C = []
    for i in range(n):
        u = i / (n - 1); ww = w * math.sin(math.pi * min(1, (u * .93 + .05))) ** .72 * (1 + ser * (1 if i % 2 else -1)); a = curl * u; c = np.asarray(o) + d * (L * math.sin(a) / max(curl, 1e-3)) - z * (L * (1 - math.cos(a)) / max(curl, 1e-3)); zz = z * math.cos(a) + d * math.sin(a)
        for j in (-1, 0, 1): P.append(c + s * j * ww * .5 + zz * abs(j) * ww * fold * .5); N.append(nrm(zz - s * j * fold)); C.append([*(vein if j == 0 else np.asarray(col) * (.85 + .3 * u)), sway * u])
    g.add(P, N, grid_idx(n, 3), C, J, W)
def crystal(g, o, d, L, r, J, W, rng, col=(1, 0, 0, 0)):
    """여섯모 수정. 밑은 조금 묻히고 끝은 비스듬히 뾰족하다"""
    t, b, d = frame(d, rng.random() * 6.28); o = np.asarray(o, float); P = []; N = []; C = []; k = 6; ra = r * (.75 + .5 * rng.random(k)); an = np.arange(k) / k * 6.283 + rng.normal(size=k) * .16; tp = .66 + .16 * rng.random(); off = (rng.random(2) - .5) * r * .9; cut = rng.random(k) * .16
    for q, (h, s) in enumerate(((-.26, 1.04), (tp, .86))):
        for i in range(k): e = t * math.cos(an[i]) + b * math.sin(an[i]); P.append(o + d * L * (h - (cut[i] if q else 0)) + e * ra[i] * s); N.append(e); C.append([.15 if not q else .55, 0, 0, 0])
    P.append(o + d * L + t * off[0] + b * off[1]); N.append(d); C.append([1, 0, 0, 0]); I = []
    for i in range(k): j = (i + 1) % k; I += [i, j, k + i, j, k + j, k + i, k + i, k + j, 2 * k]
    g.add(P, N, I, C, J, W)
def cluster(g, o, n, size, cnt, J, W, rng, spread=.75):
    crystal(g, o, nrm(np.asarray(n) + rng.normal(size=3) * .12), size, size * .17, J, W, rng); t, b, n = frame(n)
    for i in range(cnt - 1): a = i * 2.4 + rng.random(); q = .35 + .5 * rng.random(); d = nrm(n + (t * math.cos(a) + b * math.sin(a)) * spread * (.5 + .8 * rng.random())); e = np.asarray(o) + (t * math.cos(a) + b * math.sin(a)) * size * .17 * (.7 + rng.random()); crystal(g, e, d, size * q, size * q * (.16 + .07 * rng.random()), J, W, rng)
def lathe(g, o, n, prof, col, J, W, k=10, sway=0.):
    t, b, n = frame(n); P = []; N = []; C = []; m = len(prof)
    for i, (r, h) in enumerate(prof):
        a, c = prof[max(0, i - 1)], prof[min(m - 1, i + 1)]; dr, dh = c[0] - a[0], c[1] - a[1]
        for j in range(k + 1): an = j / k * 6.283; e = t * math.cos(an) + b * math.sin(an); P.append(np.asarray(o) + e * r + n * h); N.append(nrm(e * dh - n * dr)); C.append([*(col[i] if isinstance(col, list) and not np.isscalar(col[0]) else col), sway])
    g.add(P, N, grid_idx(m, k + 1), C, J, W)
def mushroom(g, o, n, s, col, J, W, rng):
    c2 = np.asarray(col); st = np.array([.72, .62, .48]); lathe(g, o, n, [(s * .15, -.05 * s), (s * .11, .35 * s), (s * .12, .72 * s)], st, J, W, 7); lathe(g, np.asarray(o), n, [(s * .10, .70 * s), (s * .50, .60 * s), (s * .55, .68 * s), (s * .47, .86 * s), (s * .28, 1.02 * s), (.001, 1.08 * s)], [st * .7, st * .6, c2 * .8, c2, c2 * 1.05, c2 * 1.1], J, W, 11)
def blade(g, o, d, L, w, col, J, W, rng, bend=.5):
    d = nrm(d); s = nrm(np.cross(d, rng.normal(size=3))); q = nrm(np.cross(s, d)); P = []; N = []; C = []
    for i in range(3): u = i / 2.; c = np.asarray(o) + d * L * u * (1 - .15 * bend * u) + q * L * bend * u * u * .6; ww = w * (1 - u * .96); 
    for i in range(3):
        u = i / 2.; c = np.asarray(o) + d * L * u * (1 - .15 * bend * u) + q * L * bend * u * u * .6; ww = w * (1 - u * .96)
        for j in (-.5, .5): P.append(c + s * j * ww); N.append(nrm(-q + d * .4 * u + s * j)); C.append([*(np.asarray(col) * (.5 + .75 * u)), u * u])
    g.add(P, N, grid_idx(3, 2), C, J, W)
def tube(g, P, R, col, J, W, k=5, sway=0.):
    P = np.asarray(P, float); d = nrm(P[1] - P[0]); s = frame(d)[0]; V = []; N = []; C = []
    for i in range(len(P)):
        d = nrm(P[min(i + 1, len(P) - 1)] - P[max(0, i - 1)]); s = nrm(s - d * (s @ d)); u = np.cross(d, s)
        for j in range(k + 1): a = j / k * 6.283; e = s * math.cos(a) + u * math.sin(a); V.append(P[i] + e * R[i]); N.append(e); C.append([*col, sway * i / len(P)])
    I = grid_idx(len(P), k + 1).reshape(-1, 3)[:, ::-1].ravel(); JJ = np.repeat(np.asarray(J).reshape(-1, 4), k + 1, 0) if np.ndim(J) == 2 else J; WW = np.repeat(np.asarray(W).reshape(-1, 4), k + 1, 0) if np.ndim(W) == 2 else W; g.add(V, N, I, C, JJ, WW)
def feather(g, o, d, up, L, w, c0, c1, J, W, rng, curl=.3, sway=.5, seg=3, bar=0, cup=.12, skew=0.):
    """깃털: 가운데 깃대에서 양쪽으로 내려앉은 판. uv.x 에 줄무늬 세기(0~3)를 함께 담는다"""
    d = nrm(d); s = nrm(np.cross(up, d)); z = np.cross(d, s); P = []; N = []; C = []; T = []; o = np.asarray(o, float)
    for i in range(seg + 1):
        u = i / seg; ww = w * (.42 + .58 * min(1, u * 2.6)); a = curl * u; k_ = curl if abs(curl) > 1e-3 else 1e-3; c = o + d * (L * math.sin(a) / k_) - z * (L * (1 - math.cos(a)) / k_) + s * skew * L * u * u; zz = z * math.cos(a) + d * math.sin(a)
        for j in (-1, 0, 1): P.append(c + s * j * ww * .5 - zz * abs(j) * ww * cup); N.append(nrm(zz + s * j * .32)); C.append([*mixc(c0, c1, u), sway * u]); T.append((2 * bar + .02 + .96 * (j * .5 + .5), u))
    g.add(P, N, grid_idx(seg + 1, 3), C, J, W, T)
MAP = [(0, 1.0), (7, .80), (13, .64), (19, .70), (25, .52), (31, .44), (38, .66), (46, .93), (53, .74), (59, .60), (65, .64), (72, .46), (80, .40), (90, .58), (99, .70), (107, .52), (118, .42), (135, .30), (158, .22), (180, .12)]
def maple(g, o, d, up, L, c0, c1, J, W, rng, curl=.35, sway=.5):
    """단풍잎"""
    d = nrm(d); s = nrm(np.cross(up, d)); z = np.cross(d, s); c0, c1 = np.asarray(c0), np.asarray(c1); q = [(a, r) for a, r in MAP] + [(-a, r) for a, r in MAP[-2:0:-1]]; P = [np.asarray(o, float) + d * L * .16]; N = [z]; C = [[*(c1 * .9), sway * .3]]; I = []; k = curl * (.6 + .8 * rng.random()); tw = rng.normal() * .3
    for a, r in q: t = math.radians(a); u, w = math.cos(t) * r, math.sin(t) * r; e = r > .6; P.append(P[0] + d * u * L * .86 + s * w * L * .86 - z * L * k * (r * r * .45 + tw * u * w) + z * L * (.03 if e else -.04)); N.append(nrm(z + (d * u + s * w) * k * .8 + s * (.25 if (a // 7) % 2 else -.25))); C.append([*(mixc(c0, c1, .15 + .75 * r * rng.random()) * (1.1 if e else .8)), sway])
    for i in range(len(q)): I += [0, 1 + i, 1 + (i + 1) % len(q)]
    g.add(P, N, I, C, J, W)
def quill(g, o, d, L, r, cols, J, W, rng, bend=.12):
    """가시: 세모뿔 세 마디"""
    t, b, d = frame(d, rng.random() * 6.28); o = np.asarray(o, float); q = nrm(t * rng.normal() + b * rng.normal() + [0, -.6, 0]); P = []; N = []; C = []
    for u, s, c in ((-.06, 1., cols[0]), (.42, .80, cols[1]), (.74, .46, cols[2])):
        for k in range(3): a = k * 2.0944; e = t * math.cos(a) + b * math.sin(a); P.append(o + d * L * u + q * bend * L * u * u + e * r * s); N.append(e); C.append([*c, max(0, u) * .4])
    P.append(o + d * L + q * bend * L); N.append(d); C.append([*cols[3], .4]); I = []
    for i in range(2):
        for k in range(3): a, c = i * 3 + k, i * 3 + (k + 1) % 3; I += [a, c, a + 3, c, c + 3, a + 3]
    for k in range(3): I += [6 + k, 6 + (k + 1) % 3, 9]
    g.add(P, N, I, C, J, W)
class Skin:
    """몸 표면에서 자리를 고르고 뼈 무게를 물려준다"""
    def __init__(s, V, N, F, idx, w):
        from scipy.spatial import cKDTree
        s.V, s.N, s.F, s.i, s.w = V, N, F, idx, w; s.t = cKDTree(V); a = V[F]; s.ar = np.linalg.norm(np.cross(a[:, 1] - a[:, 0], a[:, 2] - a[:, 0]), axis=1) * .5; s.c = a.mean(1); s.fn = nrm(N[F].mean(1))
    def pick(s, n, dens, rng, gap=0.):
        p = s.ar * np.maximum(0, dens(s.c, s.fn)); 
        if p.sum() <= 0: return []
        f = rng.choice(len(p), n, p=p / p.sum()); u = rng.random((n, 2)); m = u.sum(1) > 1; u[m] = 1 - u[m]; w = np.stack([1 - u.sum(1), u[:, 0], u[:, 1]], 1); P = (s.V[s.F[f]] * w[..., None]).sum(1); N = nrm((s.N[s.F[f]] * w[..., None]).sum(1)); out = []; keep = []
        for i in range(n):
            if gap and keep and np.min(np.linalg.norm(np.array(keep) - P[i], axis=1)) < gap: continue
            keep.append(P[i]); _, q = s.t.query(P[i]); out.append((P[i], N[i], s.i[q], s.w[q]))
        return out
    def at(s, P): q = s.t.query(np.asarray(P, float))[1]; return s.i[q], s.w[q]
def walk(fn, T, snap, p, d, L, n, rng, wob=.25, pull=(0, 0, 0), lift=.0):
    """표면을 따라 기어가는 길(뿌리, 덩굴)"""
    P = []; NN = []; p = np.asarray(p, float); d = nrm(d)
    for i in range(n + 1):
        q, m = snap(fn, T, p[None].copy(), 6, 0); q, m = q[0], m[0]; P.append(q + m * lift); NN.append(m); d = d + rng.normal(size=3) * wob + np.asarray(pull); d = nrm(d - m * (d @ m)); p = q + d * L / n + m * .01
    return np.array(P), np.array(NN)
def vao(P, N, V, F, rays=24, dist=1.2):
    """점마다 둘레가 얼마나 막혔는지"""
    from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
    sc = rs.EmbreeScene(); TriangleMesh(sc, V.astype(np.float32)[F]); rng = np.random.default_rng(3); N = nrm(N); a = np.where(np.abs(N[:, :1]) > .8, np.array([[0., 1, 0]]), np.array([[1., 0, 0]])); tx = nrm(np.cross(a, N)); ty = np.cross(N, tx); acc = np.zeros(len(P)); O = (P + N * dist * .025).astype(np.float32)
    for r in range(rays): q = (r + rng.random(len(P))) / rays; ph = 2.399963 * r + rng.random(len(P)) * 6.283; s = np.sqrt(q)[:, None]; c = np.sqrt(1 - q)[:, None]; d = (tx * np.cos(ph)[:, None] + ty * np.sin(ph)[:, None]) * s + N * c; h = sc.run(O, d.astype(np.float32), query='DISTANCE'); acc += np.where(h < dist, np.clip(h / dist, 0, 1) ** .7, 1.)
    return acc / rays
def shade(p, V, F, lo=.35, dist=1.2):
    a = vao(p['pos'], p['nor'], V, F, 20, dist); b = vao(p['pos'], -p['nor'], V, F, 12, dist); a = np.maximum(a, b); p['col'][:, :3] *= np.sqrt(lo + (1 - lo) * a)[:, None]; return p
