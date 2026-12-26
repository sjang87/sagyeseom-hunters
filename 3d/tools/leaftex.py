"""찍어 둔 가지/낙엽 그림 -> 웹용. 투명한 곳은 가까운 색으로 채워 테두리가 검게 번지지 않게 한다."""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt as edt
def rd(p, s=None):
    m = Image.open(p).convert('RGBA'); a = np.asarray(m).astype(np.float32) / 255
    if s and m.size[0] != s: a[..., :3] *= a[..., 3:]; k = m.size[0] // s; a = a.reshape(s, k, s, k, 4).mean((1, 3)); a[..., :3] /= np.maximum(a[..., 3:], 1e-4)
    return a
def main(src, out, size, rank):
    c, n = rd(src + '_c.png', size), rd(src + '_n.png', size); a = c[..., 3]; i = edt(a < .5, return_distances=False, return_indices=True); rgb = np.where((a > .5)[..., None], c[..., :3], c[i[0], i[1], :3]); nn = n[i[0], i[1], :3]
    if rank: r = rd(src + '_r.png', size); a = np.where(a > .5, 1 - r[..., 0] * .94, 0.)
    Image.fromarray((np.dstack([rgb, a]).clip(0, 1) * 255 + .5).astype(np.uint8)).save(out + '_c.webp', quality=88, alpha_quality=92, method=6, exact=True); Image.fromarray((nn.clip(0, 1) * 255 + .5).astype(np.uint8)).save(out + '_n.jpg', quality=84, subsampling=0); print(out, a.shape)
if __name__ == '__main__': main(sys.argv[1], sys.argv[2], int(sys.argv[3]), len(sys.argv) > 4)
