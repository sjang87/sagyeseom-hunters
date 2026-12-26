"""조각 도구: 덩어리 표 -> 부드러운 덩어리(거리 함수) -> 그물 -> 펼치기 -> 질감 굽기(색, 법선, 그늘·거칠기) -> 뼈 무게"""
import sys, os, math, time, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from numba import njit, prange
from nz import *
import mdl
T0 = time.time()
def log(*a): print(f'[{time.time() - T0:6.1f}s]', *a, flush=True)
# 덩어리 표: 0 종류(0 둥근뿔, 1 타원체, 2 파내기), 1-3 a, 4-6 b/반지름, 7 r1, 8 r2, 9 섞임, 10 뼈, 11 재질, 12 무리, 13-21 회전(3x3)
class Clay:
    def __init__(s): s.t = []; s.bones = []; s.bi = {}
    def bone(s, n, par, p): s.bi[n] = len(s.bones); s.bones.append([n, -1 if par is None else s.bi[par], [float(v) for v in p]]); return s
    def _r(s, ty, a, b, r1, r2, k, bone, mat, grp, R=None): s.t.append([ty, *a, *b, r1, r2, k, s.bi[bone], mat, grp, *(np.eye(3) if R is None else R).ravel()])
    def cone(s, a, b, r1, r2, bone, k=.15, mat=0, grp=0): s._r(0, a, b, r1, r2, k, bone, mat, grp)
    def ell(s, c, r, bone, rot=(0, 0, 0), k=.15, mat=0, grp=0): s._r(1, c, r, 0, 0, k, bone, mat, grp, euler(*rot).T)
    def dig(s, a, b, r1, r2, k=.1, grp=0): s._r(2, a, b, r1, r2, k, s.bones[0][0], 0, grp)
    def chain(s, P, Rr, bones, k=.15, mat=0, grp=0):
        for i in range(len(P) - 1): s.cone(P[i], P[i + 1], Rr[i], Rr[i + 1], bones[i] if isinstance(bones, (list, tuple)) else bones, k, mat, grp)
    def table(s): return np.array(s.t, float)
def euler(x, y, z):
    cx, sx, cy, sy, cz, sz = math.cos(x), math.sin(x), math.cos(y), math.sin(y), math.cos(z), math.sin(z)
    return np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]]) @ np.array([[1, 0, 0], [0, cx, -sx], [0, sx, cx]]) @ np.array([[cz, -sz, 0], [sz, cz, 0], [0, 0, 1]])
@njit(fastmath=True, cache=True)
def smin(a, b, k):
    h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25
@njit(fastmath=True, cache=True)
def smax(a, b, k): h = max(k - abs(a - b), 0.) / k; return max(a, b) + h * h * k * .25
@njit(fastmath=True, cache=True)
def prim(T, i, x, y, z):
    if T[i, 0] == 1:
        px, py, pz = x - T[i, 1], y - T[i, 2], z - T[i, 3]; qx = T[i, 13] * px + T[i, 14] * py + T[i, 15] * pz; qy = T[i, 16] * px + T[i, 17] * py + T[i, 18] * pz; qz = T[i, 19] * px + T[i, 20] * py + T[i, 21] * pz; a, b, c = T[i, 4], T[i, 5], T[i, 6]
        k0 = math.sqrt((qx / a) ** 2 + (qy / b) ** 2 + (qz / c) ** 2); k1 = math.sqrt((qx / a / a) ** 2 + (qy / b / b) ** 2 + (qz / c / c) ** 2); return k0 * (k0 - 1) / max(k1, 1e-9)
    ax, ay, az = T[i, 1], T[i, 2], T[i, 3]; bx, by, bz = T[i, 4] - ax, T[i, 5] - ay, T[i, 6] - az; px, py, pz = x - ax, y - ay, z - az; r1, r2 = T[i, 7], T[i, 8]
    l2 = bx * bx + by * by + bz * bz
    if l2 < 1e-12: return math.sqrt(px * px + py * py + pz * pz) - max(r1, r2)
    rr = r1 - r2; a2 = l2 - rr * rr; il2 = 1. / l2; yy = px * bx + py * by + pz * bz; zz = yy - l2; qx, qy, qz = px * l2 - bx * yy, py * l2 - by * yy, pz * l2 - bz * yy; x2 = qx * qx + qy * qy + qz * qz; y2 = yy * yy * l2; z2 = zz * zz * l2; k = (1. if rr > 0 else -1. if rr < 0 else 0.) * rr * rr * x2
    if (1. if zz > 0 else -1.) * a2 * z2 > k: return math.sqrt(x2 + z2) * il2 - r2
    if (1. if yy > 0 else -1.) * a2 * y2 < k: return math.sqrt(x2 + y2) * il2 - r1
    return (math.sqrt(x2 * a2 * il2) + yy * rr) * il2 - r1
@njit(fastmath=True, cache=True)
def clay(T, x, y, z, grp):
    """한 무리의 거리. 가장 가까운 덩어리 번호도 준다."""
    d = 1e3; bd = 1e3; bi = -1
    for i in range(T.shape[0]):
        if T[i, 12] != grp: continue
        q = prim(T, i, x, y, z)
        if T[i, 0] == 2: d = smax(d, -q, T[i, 9]); continue
        if q < bd: bd = q; bi = i
        d = q if d > 900 else smin(d, q, T[i, 9])
    return d, bi
@njit(parallel=True)
def grid(fn, T, lo, n, h, m=4):
    """성긴 칸을 먼저 재고, 표면이 지나갈 수 있는 칸만 촘촘히 잰다"""
    cn = ((n[0] + m - 1) // m, (n[1] + m - 1) // m, (n[2] + m - 1) // m); V = np.empty((n[0], n[1], n[2]), np.float32); far = h * m * 1.25
    for a in prange(cn[0] * cn[1]):
        ci = a // cn[1]; cj = a % cn[1]
        for ck in range(cn[2]):
            i0, j0, k0 = ci * m, cj * m, ck * m; i1, j1, k1 = min(n[0], i0 + m), min(n[1], j0 + m), min(n[2], k0 + m); d = fn(T, lo[0] + (i0 + i1 - 1) * .5 * h, lo[1] + (j0 + j1 - 1) * .5 * h, lo[2] + (k0 + k1 - 1) * .5 * h, 0); near = abs(d) < far
            for i in range(i0, i1):
                for j in range(j0, j1):
                    for k in range(k0, k1): V[i, j, k] = fn(T, lo[0] + i * h, lo[1] + j * h, lo[2] + k * h, 0) if near else d
    return V
@njit(parallel=True)
def snap(fn, T, P, it, lod):
    """점들을 표면에 붙이고 법선을 구한다"""
    N = np.empty_like(P); Q = P.copy(); e = .008
    for i in prange(len(P)):
        x, y, z = P[i]
        for q in range(it + 1):
            a = fn(T, x + e, y - e, z - e, lod); b = fn(T, x - e, y - e, z + e, lod); c = fn(T, x - e, y + e, z - e, lod); d = fn(T, x + e, y + e, z + e, lod)
            nx, ny, nz_ = a - b - c + d, -a - b + c + d, -a + b - c + d; l = math.sqrt(nx * nx + ny * ny + nz_ * nz_) + 1e-12; nx /= l; ny /= l; nz_ /= l
            if q < it: s = (a + b + c + d) * .25; s = max(-.06, min(.06, s)); x -= nx * s * .9; y -= ny * s * .9; z -= nz_ * s * .9
        Q[i, 0], Q[i, 1], Q[i, 2] = x, y, z; N[i, 0], N[i, 1], N[i, 2] = nx, ny, nz_
    return Q, N
def relax(V, F, fn, T, it=4, k=.5):
    """삼각형을 고르게: 이웃 평균 쪽으로 밀고 다시 표면에 붙인다"""
    from scipy.sparse import coo_matrix
    E = np.concatenate([F[:, [0, 1]], F[:, [1, 2]], F[:, [2, 0]]]); E = np.concatenate([E, E[:, ::-1]]); A = coo_matrix((np.ones(len(E)), (E[:, 0], E[:, 1])), (len(V), len(V))).tocsr(); A.data[:] = 1; dg = np.maximum(np.asarray(A.sum(1)).ravel(), 1)[:, None]
    for _ in range(it):
        q, n = snap(fn, T, V, 1, 0); L = A @ q / dg - q; L -= n * (L * n).sum(1, keepdims=True); V = q + L * k
    return snap(fn, T, V, 3, 0)
def mesh(fn, T, lo, hi, h, target, it=5):
    from skimage.measure import marching_cubes
    import pyfqmr
    lo, hi = np.array(lo, float), np.array(hi, float); n = np.ceil((hi - lo) / h).astype(int) + 1; V = grid(fn, T, lo, n, h); log('칸', n, f'{V.size / 1e6:.1f}M'); v, f, _, _ = marching_cubes(V, 0, spacing=(h, h, h)); v = v + lo; f = f[:, ::-1]
    import trimesh
    m = trimesh.Trimesh(v, f, process=False); cs = m.split(only_watertight=False) if False else None
    s = pyfqmr.Simplify(); s.setMesh(v, f); s.simplify_mesh(target_count=target, aggressiveness=4, preserve_border=True, verbose=False); v2, f2, _ = s.getMesh(); log('그물', len(f), '->', len(f2)); v3, nn = relax(np.asarray(v2, float), np.asarray(f2), fn, T, it); f2 = np.asarray(f2)
    a = np.cross(v3[f2[:, 1]] - v3[f2[:, 0]], v3[f2[:, 2]] - v3[f2[:, 0]]); 
    if (a * nn[f2[:, 0]]).sum() < 0: f2 = f2[:, ::-1]
    ar = np.linalg.norm(a, axis=1); f2 = f2[ar > 1e-9]; used = np.unique(f2); mp = -np.ones(len(v3), int); mp[used] = np.arange(len(used)); return v3[used], nn[used], mp[f2]
def unwrap(V, N, F, res, pad=4, cost=2.2, smooth=None):
    import xatlas
    if smooth: V, N = snap(smooth[0], smooth[1], V, 4, -1)
    a = xatlas.Atlas(); a.add_mesh(V.astype(np.float32), F.astype(np.uint32), N.astype(np.float32)); c = xatlas.ChartOptions(); c.max_cost = cost; c.normal_deviation_weight = 1.4; c.max_iterations = 1; p = xatlas.PackOptions(); p.resolution = res; p.padding = pad; p.bilinear = True; p.rotate_charts = True; p.create_image = False; a.generate(c, p); vm, idx, uv = a[0]; log('펼치기', '조각', a.chart_count, '채움', round(float(a.utilization[0]) if hasattr(a.utilization, '__len__') else float(a.utilization), 2), '점', len(V), '->', len(vm), 'atlas', a.width, a.height, a.atlas_count)
    return vm.astype(int), idx.astype(int), uv
@njit(cache=True)
def raster(uv, F, res):
    tri = np.full((res, res), -1, np.int32); B = np.zeros((res, res, 2), np.float32)
    for f in range(len(F)):
        ax, ay = uv[F[f, 0], 0] * res, uv[F[f, 0], 1] * res; bx, by = uv[F[f, 1], 0] * res, uv[F[f, 1], 1] * res; cx, cy = uv[F[f, 2], 0] * res, uv[F[f, 2], 1] * res; D = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay)
        if abs(D) < 1e-12: continue
        for j in range(max(0, int(min(ay, by, cy) - 1.5)), min(res, int(max(ay, by, cy) + 2.5))):
            for i in range(max(0, int(min(ax, bx, cx) - 1.5)), min(res, int(max(ax, bx, cx) + 2.5))):
                px, py = i + .5, j + .5; u = ((px - ax) * (cy - ay) - (cx - ax) * (py - ay)) / D; v = ((bx - ax) * (py - ay) - (px - ax) * (by - ay)) / D; m = min(u, v, 1 - u - v)
                if m >= -1e-4 or (m > -.6 and tri[j, i] < 0 and _edge(px, py, ax, ay, bx, by, cx, cy) < 1.1):
                    if m >= -1e-4 or tri[j, i] < 0: tri[j, i] = f; B[j, i, 0] = u; B[j, i, 1] = v
    return tri, B
@njit(fastmath=True, cache=True)
def _edge(px, py, ax, ay, bx, by, cx, cy):
    m = 1e9
    for x0, y0, x1, y1 in ((ax, ay, bx, by), (bx, by, cx, cy), (cx, cy, ax, ay)):
        dx, dy = x1 - x0, y1 - y0; t = ((px - x0) * dx + (py - y0) * dy) / max(1e-12, dx * dx + dy * dy); t = max(0., min(1., t)); m = min(m, math.hypot(px - x0 - dx * t, py - y0 - dy * t))
    return m
@njit(parallel=True)
def bake(fn, paint, T, V, N, F, tri, B, AO, aores, e):
    """텍셀마다 진짜 표면을 찾아 색·법선·성질을 쓴다"""
    R = tri.shape[0]; C = np.zeros((R, R, 4), np.float32); NN = np.zeros((R, R, 3), np.float32); M = np.zeros((R, R, 3), np.float32)
    for j in prange(R):
        o = np.zeros(8)
        for i in range(R):
            t = tri[j, i]
            if t < 0: continue
            u, v = B[j, i, 0], B[j, i, 1]; w = 1 - u - v; a, b, c = F[t]; x = V[a, 0] * w + V[b, 0] * u + V[c, 0] * v; y = V[a, 1] * w + V[b, 1] * u + V[c, 1] * v; z = V[a, 2] * w + V[b, 2] * u + V[c, 2] * v
            nx = N[a, 0] * w + N[b, 0] * u + N[c, 0] * v; ny = N[a, 1] * w + N[b, 1] * u + N[c, 1] * v; nz_ = N[a, 2] * w + N[b, 2] * u + N[c, 2] * v; l = math.sqrt(nx * nx + ny * ny + nz_ * nz_) + 1e-9; nx /= l; ny /= l; nz_ /= l
            for q in range(5): d = fn(T, x, y, z, 1); d = max(-.05, min(.05, d)); x -= nx * d * .8; y -= ny * d * .8; z -= nz_ * d * .8
            a1 = fn(T, x + e, y - e, z - e, 2); b1 = fn(T, x - e, y - e, z + e, 2); c1 = fn(T, x - e, y + e, z - e, 2); d1 = fn(T, x + e, y + e, z + e, 2); gx, gy, gz = a1 - b1 - c1 + d1, -a1 - b1 + c1 + d1, -a1 + b1 - c1 + d1; l = math.sqrt(gx * gx + gy * gy + gz * gz) + 1e-12; gx /= l; gy /= l; gz /= l
            if gx * nx + gy * ny + gz * nz_ < 0: gx, gy, gz = nx, ny, nz_
            cv = 0.; s_ = (a1 + b1 + c1 + d1) * .25
            for q, h in ((.35, .02), (.35, .06), (.3, .18)): cv += q * max(0., min(1.3, (fn(T, x + gx * h, y + gy * h, z + gz * h, 1) - s_) / h))
            ao = 1.
            if aores > 0: jj = j * aores // R; ii = i * aores // R; ao = AO[jj, ii]
            paint(T, x, y, z, gx, gy, gz, cv, ao, o); C[j, i, 0], C[j, i, 1], C[j, i, 2], C[j, i, 3] = o[0], o[1], o[2], o[3]; NN[j, i, 0], NN[j, i, 1], NN[j, i, 2] = gx, gy, gz; M[j, i, 0] = ao * min(1., .35 + .65 * cv); M[j, i, 1] = o[4]; M[j, i, 2] = o[5]
    return C, NN, M
def ao_bake(V, N, F, tri, B, occV, occF, res, rays=48, dist=3., ground=0.):
    """embree 로 둘레 막힘(그늘)을 잰다. 땅도 막는 것으로 친다(반쯤)."""
    from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
    sc = rs.EmbreeScene(); TriangleMesh(sc, occV.astype(np.float32)[occF]); R = tri.shape[0]; k = R // res; t = tri[k // 2::k, k // 2::k]; b = B[k // 2::k, k // 2::k]; m = t >= 0; f = F[t[m]]; u = b[m]; w = np.stack([1 - u.sum(1), u[:, 0], u[:, 1]], 1); P = (V[f] * w[..., None]).sum(1); n = (N[f] * w[..., None]).sum(1); n /= np.linalg.norm(n, axis=1, keepdims=True) + 1e-9
    rng = np.random.default_rng(1); a = np.where(np.abs(n[:, :1]) > .8, np.array([[0., 1, 0]]), np.array([[1., 0, 0]])); tx = np.cross(a, n); tx /= np.linalg.norm(tx, axis=1, keepdims=True); ty = np.cross(n, tx); acc = np.zeros(len(P)); O = (P + n * .02).astype(np.float32)
    for r in range(rays):
        q = (r + rng.random(len(P))) / rays; ph = 2.399963 * r + rng.random(len(P)) * 6.283; s = np.sqrt(q)[:, None]; c = np.sqrt(1 - q)[:, None]; d = (tx * np.cos(ph)[:, None] + ty * np.sin(ph)[:, None]) * s + n * c; h = sc.run(O, d.astype(np.float32), query='DISTANCE'); z = np.where(h < dist, np.clip(h / dist, 0, 1) ** .6, 1.)
        if ground is not None: g = np.where(d[:, 1] < -1e-3, (O[:, 1] - ground) / -d[:, 1], 1e9); z = np.minimum(z, np.where(g < dist * 1.6, .45 + .55 * np.clip(g / (dist * 1.6), 0, 1), 1.))
        acc += z
    A = np.ones(t.shape, np.float32); A[m] = acc / rays; from scipy.ndimage import distance_transform_edt as edt, gaussian_filter as gf
    i = edt(~m, return_distances=False, return_indices=True); return A[i[0], i[1]]
def skin(T, V, sharp=9., nb=None, only=None):
    """점마다 뼈 넷과 무게: 가까운 덩어리일수록 크게"""
    nb = nb or int(T[:, 10].max()) + 1; W = _skin(T, V, sharp, nb); idx = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, idx, 1); w[w < .02] = 0; w /= w.sum(1, keepdims=True); return idx, w
@njit(parallel=True)
def _skin(T, V, sharp, nb):
    W = np.zeros((len(V), nb))
    for i in prange(len(V)):
        dm = 1e9; ds = np.empty(T.shape[0])
        for p in range(T.shape[0]):
            if T[p, 0] == 2: ds[p] = 1e9; continue
            r = max(T[p, 7], T[p, 8]) if T[p, 0] == 0 else min(T[p, 4], T[p, 5], T[p, 6]); ds[p] = prim(T, p, V[i, 0], V[i, 1], V[i, 2]) / max(.12, r) ** .6; dm = min(dm, ds[p])
        for p in range(T.shape[0]):
            if ds[p] < 1e8: b = int(T[p, 10]); W[i, b] = max(W[i, b], math.exp(-(ds[p] - dm) * sharp))
    return W
def dilate(tri, *A):
    from scipy.ndimage import distance_transform_edt as edt
    i = edt(tri < 0, return_distances=False, return_indices=True); return [a[i[0], i[1]] for a in A]
def write(out, C, NN, M, tri, size=None, qn=88, msize=None):
    from PIL import Image
    C, NN, M = dilate(tri, C, NN, M); u8 = lambda a: (np.clip(a, 0, 1) * 255 + .5).astype(np.uint8); c = np.dstack([np.clip(C[..., :3], 0, 1) ** (1 / 2.2), C[..., 3]]); im = [Image.fromarray(u8(c)), Image.fromarray(u8(NN * .5 + .5)), Image.fromarray(u8(M))]
    if size: im = [i.resize((size, size), Image.LANCZOS) for i in im]
    if msize: im[2] = im[2].resize((msize, msize), Image.LANCZOS)
    im[0].save(out + '_c.webp', quality=88, alpha_quality=88, method=5, exact=True); im[1].save(out + '_n.jpg', quality=qn, subsampling=0); im[2].save(out + '_m.jpg', quality=86, subsampling=0); log('저장', out, [os.path.getsize(out + e) // 1024 for e in ('_c.webp', '_n.jpg', '_m.jpg')], 'KB')
def look(out, parts, views, size=900, tex=None):
    """블렌더로 빨리 보기"""
    pass
