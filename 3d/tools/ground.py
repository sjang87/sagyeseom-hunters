"""땅 질감 가운데 사진이 없는 것을 계산으로 만든다: 모래, 돌길, 벽(회벽). 이어 붙여도 티가 나지 않는다."""
import sys, os, math, numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from scipy.ndimage import gaussian_filter as gf
def noise(n, lo, hi, seed, an=(1, 1), p=1.):
    """주파수 lo~hi 사이만 남긴 잡음 (저절로 이어진다)"""
    r = np.random.default_rng(seed); F = np.fft.fft2(r.normal(size=(n, n))); f = np.fft.fftfreq(n) * n; X, Y = np.meshgrid(f * an[0], f * an[1]); q = np.hypot(X, Y); w = np.where((q >= lo) & (q <= hi), 1 / np.maximum(q, 1) ** p, 0); a = np.fft.ifft2(F * w).real; return (a - a.mean()) / a.std()
def normal(h, k): gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) * k; gy = (np.roll(h, -1, 0) - np.roll(h, 1, 0)) * k; n = np.dstack([-gx, gy, np.ones_like(h)]); return n / np.linalg.norm(n, axis=2, keepdims=True)
def save(out, lin, h, nk, q=86):
    N = normal(h, nk); hh = np.clip((h - np.percentile(h, 1)) / (np.percentile(h, 99) - np.percentile(h, 1)), 0, 1)
    Image.fromarray((np.clip(lin, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8)).save(out + '_c.webp', quality=q, method=6); Image.fromarray((np.clip(np.dstack([N[..., 0] * .5 + .5, N[..., 1] * .5 + .5, hh]), 0, 1) * 255 + .5).astype(np.uint8)).save(out + '_n.jpg', quality=88, subsampling=0); print(out, lin.mean((0, 1)).round(3), os.path.getsize(out + '_c.webp') // 1024, os.path.getsize(out + '_n.jpg') // 1024)
def sand(out, n=1024):
    y, x = np.mgrid[0:n, 0:n] / n; w = noise(n, 1, 6, 1, p=1.6) * .55; ph = (y * 13 + .5 * np.sin(x * 6.2832 + w) + w * .75) * 6.2832; rip = (.5 + .5 * np.sin(ph + .5 * np.sin(ph))) ** 1.25; amp = np.clip(.5 + .35 * noise(n, 1, 4, 2, p=1.2), .1, 1); rip *= amp
    g = noise(n, 90, 420, 3, p=.2); g2 = noise(n, 30, 90, 4, p=.6); soft = noise(n, 4, 24, 5, p=1.3); h = rip * 1.1 + soft * .16 + g2 * .035 + g * .05; r = np.random.default_rng(6); c = np.array([.545, .435, .295])[None, None] * (1 + .05 * soft + .085 * (rip - rip.mean()) + .075 * g + .04 * g2)[..., None]
    dk = r.random((n, n)); c = np.where((dk < .012)[..., None], c * .48, c); c = np.where((dk > .986)[..., None], c * 1.34, c); c = gf(c, (.5, .5, 0), mode='wrap'); save(out + '/sand', c, h, 5.2)
def vor(n, m, seed, jit=.36):
    r = np.random.default_rng(seed); P = r.random((m, m, 2)) * jit * 2 + .5 - jit; K = r.random((m, m, 4)); y, x = np.mgrid[0:n, 0:n] / n * m; f1 = np.full((n, n), 9.); f2 = f1.copy(); id_ = np.zeros((n, n, 4)); cx = np.zeros((n, n)); cy = np.zeros((n, n))
    ix, iy = x.astype(int), y.astype(int)
    for b in range(-2, 3):
        for a in range(-2, 3): j, i = (iy + b), (ix + a); off = (j % 2) * .5; q = P[j % m, i % m]; px = i + q[..., 0] + 0 * off; py = j + q[..., 1]; d = ((np.abs(px - x) ** 2.6 + np.abs(py - y) ** 2.6) ** (1 / 2.6)); nw = d < f1; f2 = np.where(nw, f1, np.minimum(f2, d)); id_ = np.where(nw[..., None], K[j % m, i % m], id_); cx = np.where(nw, x - px, cx); cy = np.where(nw, y - py, cy); f1 = np.where(nw, d, f1)
    return f1, f2, id_, cx, cy
def cobble(out, n=1024):
    f1, f2, k, cx, cy = vor(n, 9, 11); e = f2 - f1 + noise(n, 8, 60, 12, p=1) * .012; top = np.clip(e / .22, 0, 1); dome = top * top * (3 - 2 * top); gn = noise(n, 20, 300, 13, p=.8); md = noise(n, 3, 16, 14, p=1.2); h = dome * (1 + .22 * (k[..., 3] - .5)) - .32 * f1 ** 2 + (cx * (k[..., 0] - .5) + cy * (k[..., 1] - .5)) * .30 * dome + gn * .022 + md * .02
    base = np.array([.235, .215, .190]) * (.62 + .72 * k[..., :1]) * (1 + np.array([.16, 0, -.18]) * (k[..., 1:2] - .5)); gap = np.array([.085, .078, .045]) * (1 + .3 * md[..., None] * .5); mossy = np.clip(.5 + md * .8 - dome * .9, 0, 1)[..., None] * .8; gap = gap * (1 - mossy) + np.array([.055, .085, .022]) * mossy
    c = gap * (1 - dome[..., None]) + base * (1 + .10 * gn[..., None]) * (.72 + .28 * np.clip(e / .4, 0, 1))[..., None] * dome[..., None]; save(out + '/cobble', c, h, 9.)
def plaster(out, n=1024):
    a = noise(n, 2, 14, 21, p=1.4); b = noise(n, 14, 90, 22, p=1.); g = noise(n, 90, 400, 23, p=.3); s = noise(n, 6, 60, 24, (.35, 2.2), p=1.); h = a * .25 + b * .12 + s * .16 + g * .03; c = np.array([.66, .575, .445])[None, None] * (1 + .045 * a + .05 * b + .03 * s + .02 * g)[..., None]
    f1, f2, k, _, _ = vor(n, 5, 25, .45); cr = np.exp(-((f2 - f1 + noise(n, 8, 80, 26, p=1) * .02) / .006) ** 2) * (noise(n, 1, 5, 27, p=1) > .35); c = c * (1 - .35 * cr[..., None]); h = h - cr * .5; save(out + '/plaster', c, h, 3.2)
def ice(out, n=1024):
    """얼음: 색은 셰이더가 깊이로 만든다. 여기서는 금(빨강), 뿌연 정도(초록), 기포(파랑)"""
    w = noise(n, 2, 20, 31, p=1.1) * .035; L = np.zeros((n, n))
    for m, wd, amp, sd in ((3, .010, 1., 32), (6, .0065, .7, 33), (13, .006, .38, 34)): f1, f2, *_ = vor(n, m, sd, .48); e = (f2 - f1 + w * (m / 4)) / m; L = np.maximum(L, amp * np.exp(-np.abs(e) / wd * 1.6) * np.clip(.55 + noise(n, 1, 7, sd + 50, p=1.) * .6, 0, 1))
    r = np.random.default_rng(35); B = np.zeros((n, n))
    for _ in range(420):
        x, y = r.random(2) * n; q = 1.2 + 4.5 * r.random() ** 3; jj, ii = np.mgrid[-8:9, -8:9]; d = np.hypot(ii, jj); v = np.exp(-((d - q) / 1.1) ** 2) * .8 + np.exp(-(d / q) ** 2) * .35; yy, xx = (int(y) + jj) % n, (int(x) + ii) % n; B[yy, xx] = np.maximum(B[yy, xx], v)
    mil = np.clip(.42 + .30 * noise(n, 1, 10, 36, p=1.3) + .06 * noise(n, 20, 200, 37, p=.8), 0, 1); Image.fromarray((np.clip(np.dstack([L, mil, B]), 0, 1) * 255).astype(np.uint8)).save(out + '/ice.jpg', quality=90, subsampling=0); print('ice', os.path.getsize(out + '/ice.jpg') // 1024)
def rubble(out, n=1024):
    '''막돌로 쌓은 벽'''
    r = np.random.default_rng(41); y, x = np.mgrid[0:n, 0:n] / n; wob = noise(n, 2, 14, 42, p=1.2) * .006; wob2 = noise(n, 2, 14, 43, p=1.2) * .006; R = 9; ys = np.sort((np.arange(R) + r.random(R) * .42) / R); yy = (y + wob) % 1; row = np.searchsorted(ys, yy, 'right') - 1; y0 = np.where(row < 0, ys[-1] - 1, ys[row]); y1 = np.where(row + 1 >= R, ys[0] + 1, ys[np.minimum(row + 1, R - 1)]); y1 = np.where(row < 0, ys[0], y1); row = row % R
    e = np.zeros((n, n)); K = np.zeros((n, n, 4)); cx = np.zeros((n, n)); cy = np.zeros((n, n))
    for k in range(R):
        m = 5 + int(r.integers(0, 3)); xs = np.sort((np.arange(m) + r.random(m) * .55) / m); q = row == k; xx = (x + wob2)[q] % 1; c = np.searchsorted(xs, xx, 'right') - 1; a = np.where(c < 0, xs[-1] - 1, xs[c]); b = np.where(c < 0, xs[0], np.where(c + 1 >= m, xs[0] + 1, xs[np.minimum(c + 1, m - 1)])); w, h = (b - a) / 2, ((y1 - y0) / 2)[q]; u = np.abs(xx - (a + b) / 2) / w; v = np.abs(yy[q] - ((y0 + y1) / 2)[q]) / h; rr = .30; dx = np.maximum(u * w - (w - rr * h), 0); dy = np.maximum(v * h - (h - rr * h), 0); d = np.minimum(np.minimum(w - u * w, h - v * h), rr * h - np.hypot(dx, dy)); e[q] = d; K[q] = r.random((m, 4))[c % m]; cx[q] = (xx - (a + b) / 2) / w; cy[q] = (yy[q] - ((y0 + y1) / 2)[q]) / h
    fine = noise(n, 20, 340, 44, p=.8); md = noise(n, 4, 24, 45, p=1.1); t = np.clip((e + fine * .0010 + md * .0016 - .003) / .020, 0, 1); dome = t * t * (3 - 2 * t); h = dome * (.8 + .5 * (K[..., 3] - .5)) + (cx * (K[..., 0] - .5) + cy * (K[..., 1] - .5)) * .5 * dome + md * .06 * dome + fine * .035
    st = np.array([.30, .275, .245]) * (.55 + .85 * K[..., :1]) * (1 + np.array([.22, 0, -.22]) * (K[..., 1:2] - .5)) * (1 + .13 * fine + .16 * md)[..., None]; mo = np.array([.235, .205, .165]) * (1 + .12 * fine)[..., None]; c = mo * (1 - dome[..., None]) * .62 + st * dome[..., None]; save(out + '/rubble', c * (.50 / c.mean()), h, 7.5)
def tile(out, n=1024):
    '''구운 기와 겉면'''
    a = noise(n, 2, 12, 51, p=1.3); b = noise(n, 14, 90, 52, p=1.); g = noise(n, 90, 420, 53, p=.25); s = noise(n, 4, 60, 54, (3.2, .35), p=1.); sp = np.clip(noise(n, 30, 140, 55, p=.7) - 1.7, 0, 1); c = np.array([.5, .5, .5])[None, None] * (1 + .11 * a + .10 * b + .10 * s + .05 * g)[..., None] * np.array([1., 1., 1.]) + sp[..., None] * np.array([.22, .24, .20]); save(out + '/tile', c * (.5 / c.mean()), a * .10 + b * .16 + g * .10 + s * .08 - sp * .5, 3.4)
def straw(out, n=1024):
    '''볏짚: 세로로 흐르는 줄기들'''
    r = np.random.default_rng(61); H = np.zeros((n, n)); C = np.zeros((n, n)); S = np.zeros((n, n))
    for i in range(5200):
        x, y = r.random(2) * n; L = int(n * (.10 + .22 * r.random())); sl = r.normal() * .10; w = 1.6 + 2.0 * r.random(); lv = i / 5200 + r.random() * .15; t = np.arange(L); yy = (y + t).astype(int) % n; cxx = x + sl * t + 2.5 * np.sin(t * .02 + r.random() * 6)
        for k in range(-4, 5): q = np.abs(np.floor(cxx) + k - cxx) / w; ok = q < 1; xx = (np.floor(cxx) + k).astype(int) % n; hh = lv + .16 * np.sqrt(np.maximum(0, 1 - q * q)); up = ok & (hh > H[yy, xx]); H[yy[up], xx[up]] = hh[up]; C[yy[up], xx[up]] = (.55 + .75 * r.random()); S[yy[up], xx[up]] = np.sqrt(np.maximum(0, 1 - q * q))[up]
    c = np.array([.62, .47, .24])[None, None] * (C * (.45 + .55 * S))[..., None] * (.45 + .55 * np.clip(H, 0, 1))[..., None]; save(out + '/straw', c * (.5 / c.mean()), H * 1.6 + S * .3, 3.4)
if __name__ == '__main__':
    for k in sys.argv[2:]: globals()[k](sys.argv[1])
