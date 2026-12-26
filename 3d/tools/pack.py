"""질감 묶기: 하늘 -> webp, 땅 질감 -> 색(webp) + 법선xy·높이(jpg)"""
import sys, os, json, numpy as np
from PIL import Image
def sky(npz, out, W=8192):
    z = np.load(npz); a = z['img'].astype(np.float32); M = 4.; rng = np.random.default_rng(1)
    c = np.sqrt(np.clip(a / M, 0, 1)) * 255 + rng.random(a.shape) - .5; im = Image.fromarray(np.clip(c, 0, 255).astype(np.uint8)); im.save(out + '.webp', quality=90, method=6)
    json.dump(dict(sun=[round(float(v), 5) for v in z['sun']], sc=[round(float(v), 4) for v in z['sc']], max=M), open(out + '.json', 'w')); print(out, im.size, os.path.getsize(out + '.webp') // 1024, 'KB')
def rd(p, s, m='RGB'): return np.asarray(Image.open(p).convert(m).resize((s, s), Image.LANCZOS)).astype(np.float32) / 255
def layer(out, col, nor, hgt=None, s=1024, gl=1, sat=1., mul=(1, 1, 1), con=1., nk=1., mean=None):
    c = rd(col, s) if isinstance(col, str) else col; n = rd(nor, s) if isinstance(nor, str) else nor; n = n.copy()
    if not gl: n[..., 1] = 1 - n[..., 1]
    if hgt is None: l = c.mean(2); h = l
    else: h = rd(hgt, s, 'L') if isinstance(hgt, str) else hgt
    h = (h - np.percentile(h, 1)) / max(1e-4, np.percentile(h, 99) - np.percentile(h, 1)); h = np.clip(h, 0, 1)
    lin = c ** 2.2; m = lin.mean((0, 1)); lin = m + (lin - m) * con; g = lin.mean(2, keepdims=True); lin = np.clip(g + (lin - g) * sat, 0, 1) * np.array(mul)
    if mean is not None: lin = lin * (np.array(mean) / lin.mean((0, 1)))
    n[..., :2] = .5 + (n[..., :2] - .5) * nk
    Image.fromarray((np.clip(lin, 0, 1) ** (1 / 2.2) * 255 + .5).astype(np.uint8)).save(out + '_c.webp', quality=84, method=6)
    Image.fromarray((np.clip(np.dstack([n[..., 0], n[..., 1], h]), 0, 1) * 255 + .5).astype(np.uint8)).save(out + '_n.jpg', quality=86, subsampling=0)
    print(out, 'mean', (np.clip(lin, 0, 1).mean((0, 1))).round(3), os.path.getsize(out + '_c.webp') // 1024, os.path.getsize(out + '_n.jpg') // 1024)
if __name__ == '__main__':
    if sys.argv[1] == 'sky': sky(sys.argv[2], sys.argv[3])
    if sys.argv[1] == 'land':
        E, o = sys.argv[2], sys.argv[3]; os.makedirs(o, exist_ok=True)
        P = lambda n, a, x='jpg': f'{E}/{n}_2k_jpg/{n}_{a}_2k.{x}'
        layer(o + '/soil', P('forrest_ground_03', 'diff'), P('forrest_ground_03', 'nor'), None, mean=(.155, .105, .066), con=1.25, nk=1.25)
        layer(o + '/grassy', P('aerial_grass_rock', 'diff'), P('aerial_grass_rock', 'nor'), None, mean=(.085, .10, .035), con=1.1, sat=.8)
        layer(o + '/rock', P('rock_05', 'diff'), P('rock_05', 'nor'), P('rock_05', 'disp'), mean=(.21, .195, .175), sat=.65, con=1.15, nk=1.2)
        layer(o + '/mossy', P('mossy_rock', 'diff'), P('mossy_rock', 'nor'), P('mossy_rock', 'disp'), mean=(.105, .125, .06), con=1.1, nk=1.2)
        layer(o + '/sandst', P('sandstone_cracks', 'diff'), P('sandstone_cracks', 'nor'), None, mean=(.42, .27, .16), con=1.2, nk=1.2)
        layer(o + '/snow', f'{E}/Snow003_2K-JPG/Snow003_2K_Color.jpg', f'{E}/Snow003_2K-JPG/Snow003_2K_Normal.jpg', f'{E}/Snow003_2K-JPG/Snow003_2K_Displacement.jpg', mean=(.70, .76, .86), con=.8)
