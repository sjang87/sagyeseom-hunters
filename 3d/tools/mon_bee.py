"""콕콕벌: 솜털 두른 커다란 벌. 가시 같은 침, 비치는 날개, 뒷다리의 꽃가루 뭉치."""
import sys, math, numpy as np
from sculpt import *
from parts import *
from PIL import Image
SC = .16
K = Clay(); B = K.bone
B('root', None, (0, 0, 0)); B('thx', 'root', (0, 0, .20)); B('head', 'thx', (0, -.02, .72)); B('jaw', 'head', (0, -.26, 1.10)); B('ab1', 'thx', (0, -.04, -.22)); B('ab2', 'ab1', (0, -.12, -.86)); B('sting', 'ab2', (0, -.30, -1.52))
for s, n in ((1, 'L'), (-1, 'R')):
    B('wa' + n, 'thx', (.26 * s, .40, .34)); B('wb' + n, 'thx', (.27 * s, .36, .08)); B('ana' + n, 'head', (.115 * s, .20, 1.10)); B('anb' + n, 'ana' + n, (.24 * s, .50, 1.30))
    for i, (z, x1, y1, z1, x2, y2, z2) in enumerate(((.55, .52, -.52, .78, .46, -.92, 1.02), (.25, .66, -.56, .30, .72, -1.02, .30), (-.02, .60, -.60, -.30, .66, -1.16, -.62))): B(f'l{i + 1}a{n}', 'thx', (.28 * s, -.34, z)); B(f'l{i + 1}b{n}', f'l{i + 1}a{n}', (x1 * s, y1, z1))
K.ell((0, .02, .22), (.50, .48, .54), 'thx', k=.2); K.ell((0, -.06, -.50), (.50, .47, .50), 'ab1', k=.12, mat=1); K.ell((0, -.14, -1.02), (.43, .41, .52), 'ab2', k=.3, mat=1); K.cone((0, -.22, -1.40), (0, -.30, -1.58), .20, .10, 'ab2', .14, 1)
K.chain([(0, -.29, -1.54), (0, -.345, -1.80), (0, -.44, -2.12)], [.085, .046, .010], 'sting', .02, 3)
K.ell((0, -.03, .90), (.36, .35, .27), 'head', k=.10, mat=2); K.ell((0, -.20, 1.06), (.17, .15, .13), 'head', k=.10, mat=2)
for s in (1, -1):
    n = 'L' if s > 0 else 'R'; K.ell((.262 * s, .03, .975), (.165, .255, .195), 'head', (0, .5 * s, -.16 * s), .012, 4)
    K.cone((.10 * s, -.30, 1.10), (.015 * s, -.385, 1.18), .055, .026, 'jaw', .03, 5)
    K.chain([(.105 * s, .17, 1.10), (.20 * s, .44, 1.26)], [.040, .032], 'ana' + n, .02, 5); K.chain([(.20 * s, .44, 1.26), (.30 * s, .52, 1.48), (.38 * s, .42, 1.72)], [.034, .038, .044], 'anb' + n, .012, 5)
    for i, (z, x1, y1, z1, x2, y2, z2) in enumerate(((.55, .52, -.52, .78, .46, -.92, 1.02), (.25, .66, -.56, .30, .72, -1.02, .30), (-.02, .60, -.60, -.30, .66, -1.16, -.62))):
        q = 1.25 if i == 2 else 1.; K.chain([(.26 * s, -.30, z), (x1 * s, y1, z1)], [.095 * q, .062 * q], f'l{i + 1}a{n}', .05, 5); xm, ym, zm = (x1 + x2) / 2, (y1 + y2) / 2 + .02, (z1 + z2) / 2 + .03; K.chain([(x1 * s, y1, z1), (xm * s, ym, zm)], [.062 * q, .070 * q], f'l{i + 1}b{n}', .02, 5); K.chain([(xm * s, ym, zm), (x2 * s, y2, z2), ((x2 + .05) * s, y2 - .06, z2 + .07)], [.046, .030, .018], f'l{i + 1}b{n}', .012, 5)
        if i == 2: K.ell(((xm + .055) * s, ym + .03, zm), (.115, .175, .125), f'l{i + 1}b{n}', (.35, 0, .12 * s), .02, 6)
T = K.table()
@njit(fastmath=True, cache=True)
def band(y, z):
    """배의 줄무늬: 마디마다 노랑에서 검정으로"""
    q = z - .18 * (y + .10); return (-q - .16) / .345
@njit(fastmath=True, cache=True)
def disp(x, y, z, mt, lod):
    if mt == 1:
        t = band(y, z); f = t - math.floor(t); h = .020 * sst(.0, .22, f) * sst(1., .86, f) - .012
        if lod > 0: h += .006 * fbm(x * 16, y * 16, z * 9, 3, 13)
        if lod > 1: h += .003 * gn(x * 70, y * 70, z * 34, 15)
        return h
    if mt == 4:
        f1, f2, c = wor(x * 46, y * 46, z * 46, 7); return .0014 * (sst(0., .30, f2 - f1) - .7) if lod > 0 else 0.
    if mt == 3: return (.002 * gn(x * 50, y * 50, z * 12, 5) if lod > 0 else 0.)
    if mt == 5: return .005 * math.sin((x * 1. + y * 1.4 + z) * 46) + (.003 * gn(x * 60, y * 60, z * 60, 5) if lod > 0 else 0.)
    if mt == 6: f1, f2, c = wor(x * 21, y * 21, z * 21, 9); return .020 * (sst(0., .5, f2 - f1) - .5)
    h = .014 * fbm(x * 3, y * 3, z * 3, 3, 11)
    if lod > 0: h += .010 * fbm(x * 15, y * 15, z * 15, 3, 12)
    if lod > 1: h += .004 * gn(x * 64, y * 64, z * 40, 15) + .002 * gn(x * 120, y * 120, z * 80, 16)
    return h
@njit(fastmath=True, cache=True)
def fn(T, x, y, z, lod):
    d, i = clay(T, x, y, z, 0.)
    if d < .2 and lod >= 0: d -= disp(x, y, z, int(T[i, 11]), lod)
    return d
@njit(fastmath=True, cache=True)
def paint(T, x, y, z, nx, ny, nz_, cv, ao, o):
    n1 = fbm(x * 2, y * 2, z * 2, 4, 51); n2 = fbm(x * 9, y * 9, z * 9, 3, 53); d, i = clay(T, x, y, z, 0.); mt = int(T[i, 11]); o[3] = 0.; o[5] = 0.; q = mix(.40, 1.08, sst(.25, .95, cv)) * (1 + n2 * .18); k = clp(.5 + n1 * 1.2 + n2 * .5, 0., 1.)
    if mt == 4: f1, f2, c = wor(x * 46, y * 46, z * 46, 7); e = sst(.02, .16, f2 - f1); up = sst(-.2, .25, y); o[0], o[1], o[2], o[4], o[5] = mix(.012, mix(.016, .060, up), e), mix(.008, mix(.010, .026, up), e), mix(.007, mix(.008, .012, up), e), .08, .9; return
    if mt == 3: t = sst(-1.55, -2.05, z); o[0], o[1], o[2], o[4], o[5] = mix(.10, .52, t) * q, mix(.035, .18, t) * q, mix(.020, .035, t) * q, .20, .6; return
    if mt == 5: jo = .5 + .5 * math.sin((x + y * 1.4 + z) * 46); o[0], o[1], o[2], o[4], o[3], o[5] = mix(.040, .085, jo) * q, mix(.024, .046, jo) * q, mix(.016, .026, jo) * q, .34, .22 if y < -.35 else .0, .2; return
    if mt == 6: o[0], o[1], o[2], o[4], o[5] = mix(.80, .95, k) * q, mix(.42, .60, k) * q, mix(.030, .080, k) * q, .72, .5; return
    if mt == 1:
        t = band(y, z); f = t - math.floor(t); nb = math.floor(t); bk = sst(.44, .56, f + n2 * .10); r, g, b = mix(.92, .60, sst(.0, .5, f)), mix(.56, .25, sst(.0, .5, f)), mix(.085, .020, sst(.0, .5, f)); r, g, b = mix(r, .030, bk), mix(g, .020, bk), mix(b, .015, bk); wt = sst(-1.18, -1.34, z); r, g, b = mix(r, .74, wt), mix(g, .60, wt), mix(b, .42, wt)
        o[0], o[1], o[2] = r * q, g * q, b * q; o[3] = clp(.46 + .34 * sst(.30, .0, f) + .5 * wt + .2 * n2, 0., 1.); o[4] = mix(.42, .30, bk); o[5] = .45 * (1 - bk); return
    if mt == 2: fc = sst(.86, 1.05, z); r, g, b = mix(.78, .14, fc), mix(.46, .080, fc), mix(.085, .035, fc); wh = sst(.13, .05, abs(x)) * sst(.0, -.12, y) * fc; r, g, b = mix(r, .85, wh * .7), mix(g, .70, wh * .7), mix(b, .40, wh * .7); o[0], o[1], o[2], o[3], o[4], o[5] = r * q, g * q, b * q, clp(.75 - .45 * fc + .2 * n2, 0., 1.), .6, .2; return
    col = sst(.46, .60, z + n1 * .08); bk = sst(.13, .0, abs(z - .12) + n1 * .05) * sst(-.1, .2, y); r, g, b = mix(.90, .99, k), mix(.56, .69, k), mix(.10, .18, k); r, g, b = mix(r, 1.0, col * .5), mix(g, .82, col * .5), mix(b, .42, col * .5); r, g, b = mix(r, .055, bk * .9), mix(g, .032, bk * .9), mix(b, .020, bk * .9); o[0], o[1], o[2], o[3], o[4], o[5] = r * q, g * q, b * q, clp(.86 + .2 * n2, 0., 1.), .85, .3
# ── 날개 ── 결 있는 얇은 막. uv: 0..1 길이, 0..1 너비
def wing(G, o, s, L, W, J, sweep, kind):
    P = []; N = []; T_ = []; C = []; nu, nv = 9, 5
    for i in range(nu):
        u = i / (nu - 1); w = W * (math.sin(math.pi * min(1, .10 + .84 * u ** .80)) ** .62)
        for j in range(nv): v = j / (nv - 1); x = L * u; z = (v - .42) * w - sweep * L * u * u; y = .05 * L * math.sin(u * 3.0) - .10 * w * (v - .4) ** 2 * 4 * .2; P.append([o[0] + x * s, o[1] + y, o[2] - z * -1 if False else o[2] + z]); N.append([0, 1, 0]); T_.append((u + kind * 2, v)); C.append([1, 1, 1, u])
    I = grid_idx(nu, nv).reshape(-1, 3); I = I if s > 0 else I[:, ::-1]; G.add(P, N, I.ravel(), C, J, (1, 0, 0, 0), T_)
if __name__ == '__main__':
    out = sys.argv[1]; res = int(sys.argv[2]) if len(sys.argv) > 2 else 1024; tg = int(sys.argv[3]) if len(sys.argv) > 3 else 9000; h = float(sys.argv[4]) if len(sys.argv) > 4 else .020
    V, N, F = mesh(fn, T, (-.98, -1.32, -2.20), (.98, .66, 1.86), h, tg); vm, F2, uv = unwrap(V, N, F, res, smooth=(fn, T)); V2, N2 = V[vm], N[vm]; tri, bc = raster(uv, F2, res); AO = ao_bake(V2, N2, F2, tri, bc, V, F, res // 2, 48, .8, None); C, NN, M = bake(fn, paint, T, V2, N2, F2, tri, bc, AO.astype(np.float32), res // 2, .003); write(out + '_body', C, NN, M, tri); log('몸')
    ix = lambda a, m: np.clip((a * m).astype(int), 0, m - 1); fl = np.array(Image.open(out + '_body_c.webp'))[..., 3] / 255.; idx, w = skin(T, V2, 16.); col = np.zeros((len(V2), 4)); col[:, 0] = fl[ix(uv[:, 1], res), ix(uv[:, 0], res)]; G = Geo()
    for s, n in ((1, 'L'), (-1, 'R')): wing(G, (.24 * s, .40, .36), s, 1.62, .66, K.bi['wa' + n], .20, 0); wing(G, (.25 * s, .36, .08), s, 1.10, .50, K.bi['wb' + n], .42, 1)
    W = G.part(uv=True); W['pos'] = W['pos'] * SC; P = {'body': dict(pos=V2 * SC, nor=N2, uv=uv, idx=F2, jnt=idx, wgt=w, col=col), 'wing': W}
    n = mdl.save(out + '.bin', P, dict(bones=[[a, b, [v * SC for v in p]] for a, b, p in K.bones])); log('끝', {k: len(np.ravel(p['idx'])) // 3 for k, p in P.items()}, n // 1024, 'KB')
