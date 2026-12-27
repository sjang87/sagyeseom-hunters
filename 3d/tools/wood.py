"""나무 줄기 조각: 줄기, 땅으로 뻗는 뿌리, 큰 가지를 한 덩어리로 부드럽게 잇는다. 껍질 결은 가지마다 둘레와 길이를 따라 입힌다."""
import sys, os, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from numba import njit, prange
from nz import *
import sculpt as SC
nrm = lambda v: v / max(1e-9, np.linalg.norm(v))
def perp(d): a = np.cross(d, [0, 1, 0]) if abs(d[1]) < .95 else np.cross(d, [1, 0, 0]); return nrm(a)
@njit(fastmath=True, cache=True)
def cone(T, i, x, y, z):
    ax, ay, az = T[i, 0], T[i, 1], T[i, 2]; bx, by, bz = T[i, 3] - ax, T[i, 4] - ay, T[i, 5] - az; px, py, pz = x - ax, y - ay, z - az; r1, r2 = T[i, 6], T[i, 7]; l2 = bx * bx + by * by + bz * bz
    rr = r1 - r2
    if l2 < rr * rr + 1e-9: return math.sqrt(px * px + py * py + pz * pz) - max(r1, r2)
    a2 = l2 - rr * rr; il2 = 1. / l2; yy = px * bx + py * by + pz * bz; zz = yy - l2; qx, qy, qz = px * l2 - bx * yy, py * l2 - by * yy, pz * l2 - bz * yy; x2 = qx * qx + qy * qy + qz * qz; y2 = yy * yy * l2; z2 = zz * zz * l2; k = (1. if rr > 0 else -1. if rr < 0 else 0.) * rr * rr * x2
    if (1. if zz > 0 else -1.) * a2 * z2 > k: return math.sqrt(x2 + z2) * il2 - r2
    if (1. if yy > 0 else -1.) * a2 * y2 < k: return math.sqrt(x2 + y2) * il2 - r1
    return (math.sqrt(x2 * a2 * il2) + yy * rr) * il2 - r1
@njit(fastmath=True, cache=True)
def smin(a, b, k):
    if k < 1e-6: return min(a, b)
    h = max(k - abs(a - b), 0.) / k; return min(a, b) - h * h * k * .25
@njit(fastmath=True, cache=True)
def smax(a, b, k): h = max(k - abs(a - b), 0.) / k; return max(a, b) + h * h * k * .25
# 표 한 줄: a xyz, b xyz, r1, r2, 사슬 번호, 섞임, 파내기, 크기
@njit(fastmath=True, cache=True)
def wood(T, x, y, z, lod):
    d = 1e3; dc = 1e3; cur = T[0, 8]; kc = T[0, 9]; rl = .1; best = 1e3; S = T[0, 11]
    for i in range(T.shape[0]):
        if T[i, 10] > 0: continue
        if T[i, 8] != cur: d = smin(d, dc, kc) if d < 900 else dc; dc = 1e3; cur = T[i, 8]; kc = T[i, 9]
        q = cone(T, i, x, y, z)
        if q < dc: dc = q
        if q < best: best = q; rl = .5 * (T[i, 6] + T[i, 7])
    d = smin(d, dc, kc) if d < 900 else dc
    if best > S * 1.2: return d
    f = 1. / S; m = max(.16, min(1., rl * f)); d -= S * m * (.20 * fbm(x * .75 * f, y * .38 * f, z * .75 * f, 3, 5) + .10 * fbm(x * 2.6 * f, y * .55 * f, z * 2.6 * f, 2, 9))
    for i in range(T.shape[0]):
        if T[i, 10] > 0: d = smax(d, -cone(T, i, x, y, z), T[i, 9])
    return d
@njit(parallel=True)
def shade(T, P, N, S):
    A = np.empty(len(P))
    for i in prange(len(P)):
        o = 0.; w = 0.
        for s in (.12, .3, .7, 1.4): q = s * S; o += max(0., 1 - wood(T, P[i, 0] + N[i, 0] * q, P[i, 1] + N[i, 1] * q, P[i, 2] + N[i, 2] * q, 0) / q); w += 1
        A[i] = max(0., 1 - o / w * 1.15)
    return A
def frames(P):
    D = [nrm(P[min(i + 1, len(P) - 1)] - P[max(0, i - 1)]) for i in range(len(P))]; s = perp(nrm(P[1] - P[0])); S = []
    for d in D: s = nrm(s - d * np.dot(s, d)); S.append(s)
    return np.array(D), np.array(S)
class Br:
    """가지 하나의 뼈대: 결을 입힐 때 둘레와 길이를 잰다"""
    def __init__(s, P, R, uvs, rep, lv, ph): s.P = np.asarray(P, float); s.R = np.asarray(R, float); s.D, s.S = frames(s.P); s.U = np.cross(s.D, s.S); s.L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(s.P, axis=0), axis=1))]); s.uvs, s.rep, s.lv, s.ph = uvs, rep, lv, ph
    def loc(s, X):
        A, B = s.P[:-1], s.P[1:]; E = B - A; l2 = (E * E).sum(1); t = np.clip(((X[:, None] - A[None]) * E[None]).sum(2) / l2, 0, 1); C = A[None] + E[None] * t[..., None]; dd = np.linalg.norm(X[:, None] - C, axis=2); rr = s.R[:-1] + (s.R[1:] - s.R[:-1]) * t; i = np.argmin(dd - rr, axis=1); n = np.arange(len(X)); t = t[n, i]; return dd[n, i] - rr[n, i], i, t
    def uv(s, X, i, t):
        q = X - (s.P[i] + (s.P[i + 1] - s.P[i]) * t[:, None]); a = s.S[i] * (1 - t[:, None]) + s.S[i + 1] * t[:, None]; b = s.U[i] * (1 - t[:, None]) + s.U[i + 1] * t[:, None]; return np.arctan2((q * b).sum(1), (q * a).sum(1)) / 6.283185, s.L[i] + t * (s.L[i + 1] - s.L[i])
def ring(b, i0, k, over=1.03):
    """조각한 가지 끝에 이어지는 가는 대롱"""
    V = []; N = []; T = []; C = []; I = []; m = len(b.P); w = np.arange(i0, m)
    for n, i in enumerate(w):
        for j in range(k + 1): a = j / k * 6.283185; dr = b.S[i] * math.cos(a) + b.U[i] * math.sin(a); V.append(b.P[i] + dr * b.R[i] * (over if n < 2 else 1)); N.append(dr); T.append((j / k * b.rep, b.L[i] / b.uvs)); C.append((.72, min(1, .22 + .15 * b.L[i] / b.L[-1]), b.ph, 0))
    for n in range(len(w) - 1):
        for j in range(k): a = n * (k + 1) + j; c = a + k + 1; I += [a, c, a + 1, a + 1, c, c + 1]
    return dict(pos=V, nor=N, uv=T, col=C, idx=I)
def sculpt(k, p, B, rng, uvs, target, h, knots=2, extra=2, tw=.55, rcut=.07, sides=9):
    T0, R0, _ = B[0]; r = p['r']; gy = .15 if r < 1 else .3; W = []; ch = 0; brs = []; ph = lambda P, lv: (hash((lv, round(float(P[0][0]), 2))) % 97) / 97
    def chain(P, R, kk):
        nonlocal ch
        for a, b, r1, r2 in zip(P[:-1], P[1:], R[:-1], R[1:]): W.append([*a, *b, r1, r2, ch, kk, 0, r])
        ch += 1
    rad = p['r'] * (1 - .26 * np.linspace(0, 1, len(T0))); tp = np.linspace(0, 1, len(T0)); core = rad * np.interp(tp, [0, .8, 1], [.90, .90, .74]); core = core * (1 + .22 * np.clip(1 - T0[:, 1] / (r * 3.2), 0, 1) ** 2); chain(T0, core, 0.); D, S = frames(T0); U = np.cross(D, S)
    at = lambda f: (lambda i, t: (T0[i] * (1 - t) + T0[i + 1] * t, S[i] * (1 - t) + S[i + 1] * t, U[i] * (1 - t) + U[i + 1] * t, rad[i] * (1 - t) + rad[i + 1] * t))(min(len(T0) - 2, int(f * (len(T0) - 1))), f * (len(T0) - 1) - min(len(T0) - 2, int(f * (len(T0) - 1))))
    limbs = [(P, R) for P, R, lv in B if lv == 1]; fb = (gy + r * .9 - T0[0, 1]) / (T0[-1, 1] - T0[0, 1]); az = []
    for P, R in limbs:
        q = np.linalg.norm(T0 - P[0], axis=1); i = int(np.argmin(q)); f = i / (len(T0) - 1); d = nrm(P[1] - P[0]); az.append((f, math.atan2(np.dot(d, U[i]), np.dot(d, S[i]))))
    roots = []
    def strand(f1, a1, w, twist):
        """가지에서 뿌리까지 줄기 겉을 타고 내려오는 굵은 결"""
        F = np.linspace(f1, fb, max(4, int((f1 - fb) * len(T0)) + 2)); P = []; R = []
        for f in F: c, s, u, rr = at(f); g = min(1, (f1 - f) / .16); a = a1 + twist * (f1 - f) + .16 * math.sin(f * 9 + a1 * 3); P.append(c + (s * math.cos(a) + u * math.sin(a)) * rr * (.30 + .42 * g)); R.append(rr * w)
        a = a1 + twist * (f1 - fb); c, s, u, rr = at(fb); dr = s * math.cos(a) + u * math.sin(a); dr[1] = 0; dr = nrm(dr); sd = np.array([-dr[2], 0, dr[0]]); wb = rng.normal() * .5; ln = .85 + .5 * rng.random(); Q = []; Z = []
        for e, (m, y, q) in enumerate([(1.30, .42, .86), (1.85, .12, .66), (2.6, -.04, .50), (3.5, -.20, .33), (4.3, -.55, .16)]): m2 = 1 + (m - 1) * ln; Q.append(np.array([c[0], gy, c[2]]) + dr * r * m2 + sd * r * wb * (m2 - 1) ** 1.4 * .22 + np.array([0, y * r, 0])); Z.append(r * w * q)
        chain(np.array(P + Q), np.array(R + Z), r * w * .55); roots.append((np.array([P[-1]] + Q), np.array([R[-1]] + Z)))
    for f, a in az: strand(max(fb + .12, f - .02), a, .40 + .10 * rng.random(), tw * (.6 + .8 * rng.random()))
    A = sorted([(a + tw * (f - fb)) % 6.283 for f, a in az]); gaps = sorted([((A[(i + 1) % len(A)] - A[i]) % 6.283, A[i]) for i in range(len(A))], reverse=True)
    for g, a in gaps[:extra]: strand(.35 + .25 * rng.random(), a + g * .5, .30 + .08 * rng.random(), tw * .5)
    rep = max(1, round(r * .95 * 6.283 / uvs)); brs.append(Br(T0, rad * np.interp(T0[:, 1], [0, r * 2.5], [1.32, 1.0]), uvs, rep, 0, 0)); cut = []
    for P, R in limbs:
        n = len(P); t = np.linspace(0, 1, n); R2 = R * (1 + .28 * np.exp(-t * 8)); c = max(3, int(np.argmax(R2 < rcut)) if (R2 < rcut).any() else n - 1); c = min(c, n - 2); chain(P[:c + 1], R2[:c + 1] * .97, R[0] * .55); b = Br(P, R2, uvs, max(1, round(R[1] * 6.283 / uvs)), 1, ph(P, 1)); brs.append(b); cut.append((b, c - 1))
    for P, R in roots: brs.append(Br(P, R, uvs, 1, 2, 0))
    for i in range(knots):
        f = fb + .1 + (.62 - fb) * rng.random(); c, s, u, rr = at(f); a = rng.random() * 6.283; d = s * math.cos(a) + u * math.sin(a); o = c + d * rr * .82; g = rr * (.30 + .14 * rng.random()); W.append([*o, *(o + d * .02), g, g * .9, ch, rr * .30, 0, r]); ch += 1; o = c + d * rr * 1.30; W.append([*o, *(o + d * rr * .3), g * .30, g * .5, ch, g * .45, 1, r])
    W.sort(key=lambda q: q[8]); W = np.array(W, float); lo = W[:, [0, 1, 2]].min(0); hi = W[:, [0, 1, 2]].max(0); lo = np.minimum(lo, W[:, [3, 4, 5]].min(0)) - r * 1.1; hi = np.maximum(hi, W[:, [3, 4, 5]].max(0)) + r * .8; lo[1] = max(lo[1], gy - r * 1.4)
    V, N, F = SC.mesh(wood, W, lo, hi, h, target, 6); keep = (V[F][:, :, 1] > gy - r * .95).any(1); F = F[keep]
    # 결 입히기: 세모마다 가장 가까운 가지를 고르고, 이음매에서는 점을 나눈다
    X = V[F].mean(1); G = []
    for b in brs:  # 가지가 시작하는 둥근 끝에서는 결이 뭉개지므로 줄기의 결을 쓴다
        d, i, t = b.loc(X); G.append(d + (.0 if b.lv == 0 else .012 * r if b.lv == 1 else .05 * r) + (np.where((i == 0) & (t <= 0), 9., 0) if b.lv else np.where((i == len(b.P) - 2) & (t >= 1), 4., 0)))
    G = np.stack(G, 1); own = np.argmin(G, 1)
    for _ in range(3):  # 외톨이 세모 없애기
        E = {}; vote = [[] for _ in range(len(F))]
        for n, t in enumerate(F):
            for a, b in ((0, 1), (1, 2), (2, 0)): E.setdefault((min(t[a], t[b]), max(t[a], t[b])), []).append(n)
        for q in E.values():
            if len(q) == 2: vote[q[0]].append(own[q[1]]); vote[q[1]].append(own[q[0]])
        own = np.array([max(set(v), key=v.count) if len(v) == 3 and v.count(max(set(v), key=v.count)) >= 2 else own[n] for n, v in enumerate(vote)])
    ao = shade(W, V, N, r); ids = {}; pos = []; nor = []; uv = []; col = []; idx = []; at_ = [None] * len(brs)
    for bi, b in enumerate(brs):
        m = np.nonzero(own == bi)[0]
        if not len(m): continue
        d0, i0, t0 = b.loc(X[m]); a0, l0 = b.uv(X[m], i0, t0); P3 = V[F[m]].reshape(-1, 3); _, i1, t1 = b.loc(P3); a1, l1 = b.uv(P3, i1, t1); a1 = a1.reshape(-1, 3); l1 = l1.reshape(-1, 3); a1 = a0[:, None] + ((a1 - a0[:, None] + .5) % 1 - .5)
        for n, t in enumerate(m):
            for c in range(3):
                vi = F[t, c]; u, v = a1[n, c] * b.rep, l1[n, c] / b.uvs; key = (int(vi), bi, round(u * 48), round(v * 48)); j = ids.get(key)
                if j is None:
                    j = ids[key] = len(pos); pos.append(V[vi]); nor.append(N[vi]); uv.append((u, v)); y = V[vi, 1] - gy; g = min(1, .30 + .70 * max(0, y + r * .15) / (r * 1.6)); q = l1[n, c]; sw = 0 if b.lv != 1 else .22 * min(1, max(0, q - b.R[0] * 1.2) / (b.R[0] * 4)) + .15 * q / b.L[-1]; col.append((max(.06, min(1, (.10 + .90 * ao[vi]) * g)), min(1, max(0, sw)), b.ph if b.lv == 1 else 0, 0))
                idx.append(j)
    parts = [dict(pos=pos, nor=nor, uv=uv, col=col, idx=idx)] + [ring(b, c, sides) for b, c in cut]; print('   줄기', len(idx) // 3, '점', len(pos), '가지 끝', sum(len(q['idx']) // 3 for q in parts[1:]), 'ao', np.round(np.percentile(ao, [5, 50, 95]), 2)); return parts
def glue(*Q):
    o = dict(pos=[], nor=[], uv=[], col=[], idx=[])
    for q in Q: n = len(o['pos']); o['pos'] += list(q['pos']); o['nor'] += list(q['nor']); o['uv'] += list(q['uv']); o['col'] += list(q['col']); o['idx'] += [int(i) + n for i in q['idx']]
    return o
