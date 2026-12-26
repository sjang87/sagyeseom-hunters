"""바위 여섯 가지와 물결 법선 그림"""
import sys, os, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import mdl
from numba import njit, prange
from nz import *
@njit(parallel=True, fastmath=True, cache=True)
def carve(V, seed, C):
    R = np.zeros(len(V))
    for i in prange(len(V)):
        x, y, z = V[i]; r = 1.
        for c in range(C.shape[0]):
            d = x * C[c, 0] + y * C[c, 1] + z * C[c, 2]
            if d > 1e-3: r = min(r, C[c, 3] / d) if C[c, 3] / d < r else r
        r = r * (1 + .10 * fbm(x * 1.3, y * 1.3, z * 1.3, 4, seed)) - .055 * ridge(x * 2.1, y * 2.6, z * 2.1, 4, seed + 3) + .02 * fbm(x * 7, y * 9, z * 7, 3, seed + 5); R[i] = r
    return R
def ico(n):
    t = (1 + 5 ** .5) / 2; V = [(-1, t, 0), (1, t, 0), (-1, -t, 0), (1, -t, 0), (0, -1, t), (0, 1, t), (0, -1, -t), (0, 1, -t), (t, 0, -1), (t, 0, 1), (-t, 0, -1), (-t, 0, 1)]; F = [(0, 11, 5), (0, 5, 1), (0, 1, 7), (0, 7, 10), (0, 10, 11), (1, 5, 9), (5, 11, 4), (11, 10, 2), (10, 7, 6), (7, 1, 8), (3, 9, 4), (3, 4, 2), (3, 2, 6), (3, 6, 8), (3, 8, 9), (4, 9, 5), (2, 4, 11), (6, 2, 10), (8, 6, 7), (9, 8, 1)]; V = [np.array(v, float) / np.linalg.norm(v) for v in V]
    for _ in range(n):
        m = {}; G = []
        def mid(a, b):
            k = (min(a, b), max(a, b))
            if k not in m: v = V[a] + V[b]; V.append(v / np.linalg.norm(v)); m[k] = len(V) - 1
            return m[k]
        for a, b, c in F: x, y, z = mid(a, b), mid(b, c), mid(c, a); G += [(a, x, z), (b, y, x), (c, z, y), (x, y, z)]
        F = G
    return np.array(V), np.array(F)
def norm(V, F):
    n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros_like(V)
    for k in range(3): np.add.at(N, F[:, k], n)
    return N / np.linalg.norm(N, axis=1, keepdims=True)
out = sys.argv[1]; parts = {}
for i, lv in [(i, l) for i in range(6) for l in (4, 3)]:
    V0, F0 = ico(lv)
    rng = np.random.default_rng(40 + i); n = rng.normal(size=(13, 3)); n /= np.linalg.norm(n, axis=1, keepdims=True); C = np.hstack([n, rng.uniform(.62, .95, (13, 1))]); r = carve(V0, 40 + i * 9, C); s = np.array([1, .72 + .2 * rng.random(), .8 + .3 * rng.random()]); V = V0 * r[:, None] * s; N = norm(V, F0)
    cav = np.array([fbm(*(v * 5), 3, 90 + i) for v in V]); ao = np.clip(.55 + .45 * np.clip((V[:, 1] + .55) / .7, 0, 1) + (r - r.mean()) * .6, 0, 1); parts[f'{"r" if lv == 4 else "s"}{i}'] = dict(pos=V, nor=N, uv=None, col=np.stack([ao, np.clip(.5 + cav, 0, 1), 0 * ao, 0 * ao], 1), idx=F0)
print('rocks', mdl.save(out + '/rocks.bin', parts) // 1024, 'KB', len(F0))
# 물결: 여러 방향 파도를 더한 반복 무늬
from PIL import Image
n = 512; y, x = np.mgrid[0:n, 0:n] / n; h = np.zeros((n, n)); gx = h.copy(); gy = h.copy(); rng = np.random.default_rng(5)
for k in range(220):
    f = 2 + 34 * rng.random() ** 1.7; a = rng.random() * 6.283; kx, ky = round(f * math.cos(a)), round(f * math.sin(a)); kk = math.hypot(kx, ky)
    if kk < 1: continue
    am = kk ** -1.35; ph = rng.random() * 6.283; c = np.cos(6.28318 * (kx * x + ky * y) + ph) * am; h += np.sin(6.28318 * (kx * x + ky * y) + ph) * am; gx += c * kx; gy += c * ky
s = 1 / max(gx.std(), gy.std()) * .17; Image.fromarray(np.clip(np.dstack([.5 + gx * s, .5 + gy * s, .5 + h / h.std() * .2]) * 255, 0, 255).astype(np.uint8)).save(out + '/water_n.jpg', quality=90, subsampling=0)
