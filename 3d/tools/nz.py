"""노이즈와 거리 함수 모음 (numba). 하늘, 땅, 몬스터 조각에 함께 쓴다."""
import numpy as np
from numba import njit, prange, float32, int32, uint32
import math
F = dict(fastmath=True, inline='always', cache=True)

@njit(**F)
def _h(x, y, z, s):
    n = (np.uint32(x) * np.uint32(374761393)) ^ (np.uint32(y) * np.uint32(668265263)) ^ (np.uint32(z) * np.uint32(2147483647 - 1296)) ^ (np.uint32(s) * np.uint32(1274126177))
    n = np.uint32(n ^ (n >> np.uint32(13))) * np.uint32(1274126177)
    n = np.uint32(n ^ (n >> np.uint32(16))) * np.uint32(2246822519)
    return np.uint32(n ^ (n >> np.uint32(13)))

@njit(**F)
def h01(x, y, z, s):
    return (_h(x, y, z, s) & np.uint32(0xffffff)) * np.float32(1 / 16777216.)

@njit(**F)
def _g(h, x, y, z):
    k = h & np.uint32(15)
    u = x if k < 8 else y
    v = y if k < 4 else (x if (k == 12 or k == 14) else z)
    return (u if (h & np.uint32(1)) == 0 else -u) + (v if (h & np.uint32(2)) == 0 else -v)

@njit(fastmath=True, cache=True)
def gn(x, y, z, s):
    """그라디언트 노이즈 -1..1"""
    fx = math.floor(x); fy = math.floor(y); fz = math.floor(z)
    ix = int(fx); iy = int(fy); iz = int(fz)
    x = np.float32(x - fx); y = np.float32(y - fy); z = np.float32(z - fz)
    u = x * x * x * (x * (x * 6 - 15) + 10); v = y * y * y * (y * (y * 6 - 15) + 10); w = z * z * z * (z * (z * 6 - 15) + 10)
    a = _g(_h(ix, iy, iz, s), x, y, z); b = _g(_h(ix + 1, iy, iz, s), x - 1, y, z)
    c = _g(_h(ix, iy + 1, iz, s), x, y - 1, z); d = _g(_h(ix + 1, iy + 1, iz, s), x - 1, y - 1, z)
    e = _g(_h(ix, iy, iz + 1, s), x, y, z - 1); f = _g(_h(ix + 1, iy, iz + 1, s), x - 1, y, z - 1)
    g = _g(_h(ix, iy + 1, iz + 1, s), x, y - 1, z - 1); h = _g(_h(ix + 1, iy + 1, iz + 1, s), x - 1, y - 1, z - 1)
    a += u * (b - a); c += u * (d - c); e += u * (f - e); g += u * (h - g)
    a += v * (c - a); e += v * (g - e)
    return np.float32(a + w * (e - a))

@njit(fastmath=True, cache=True)
def fbm(x, y, z, o, s):
    a = np.float32(.5); r = np.float32(0)
    for i in range(o):
        r += a * gn(x, y, z, s + i * 17); a *= np.float32(.5)
        x, y, z = x * 2.03 + 13.7, y * 2.03 - 7.1, z * 2.03 + 3.3
    return r

@njit(fastmath=True, cache=True)
def ridge(x, y, z, o, s):
    a = np.float32(.5); r = np.float32(0); p = np.float32(1)
    for i in range(o):
        n = np.float32(1) - abs(gn(x, y, z, s + i * 17)); n *= n
        r += a * n * p; p = min(np.float32(1), n * 1.6); a *= np.float32(.5)
        x, y, z = x * 2.05 + 5.7, y * 2.05 - 9.1, z * 2.05 + 1.3
    return r

@njit(fastmath=True, cache=True)
def wor(x, y, z, s):
    """세포 노이즈: 가장 가까운 거리, 둘째 거리, 세포 번호"""
    ix = int(math.floor(x)); iy = int(math.floor(y)); iz = int(math.floor(z))
    f1 = np.float32(9.); f2 = np.float32(9.); cid = np.float32(0)
    for k in range(-1, 2):
        for j in range(-1, 2):
            for i in range(-1, 2):
                cx = ix + i; cy = iy + j; cz = iz + k
                dx = cx + h01(cx, cy, cz, s) - x; dy = cy + h01(cx, cy, cz, s + 1) - y; dz = cz + h01(cx, cy, cz, s + 2) - z
                d = np.float32(dx * dx + dy * dy + dz * dz)
                if d < f1: f2 = f1; f1 = d; cid = h01(cx, cy, cz, s + 3)
                elif d < f2: f2 = d
    return math.sqrt(f1), math.sqrt(f2), cid

@njit(**F)
def sst(a, b, x):
    t = (x - a) / (b - a)
    t = 0. if t < 0 else (1. if t > 1 else t)
    return t * t * (3 - 2 * t)

@njit(**F)
def mix(a, b, t): return a + (b - a) * t

@njit(**F)
def clp(x, a, b): return a if x < a else (b if x > b else x)
