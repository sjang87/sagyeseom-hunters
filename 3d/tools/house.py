"""마을 건물: 기둥과 들보, 회벽, 막돌, 한 장씩 얹은 기와. 길이는 미터, y=0 이 땅, 앞은 +Z
꼭짓점마다: 색(tint 3) + 그늘, 재질 번호 / 스스로 빛나는 정도 / 모서리 닳음 / 이끼"""
import sys, os, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mdl
BEAM, SIDE, PLA, RUB, TILE, CLO, MET, STR, DECK, FLAT = range(10); PI = math.pi
nrm = lambda v: v / max(1e-9, float(np.linalg.norm(v))); A = lambda *a: np.array(a, float)
def rx(a): c, s = math.cos(a), math.sin(a); return np.array([[1, 0, 0], [0, c, -s], [0, s, c]], float)
def ry(a): c, s = math.cos(a), math.sin(a); return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]], float)
def rz(a): c, s = math.cos(a), math.sin(a); return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]], float)
WOOD = (.30, .185, .105); DARK = (.165, .098, .056); GREY = (.36, .31, .255); WALL = (.72, .625, .47); STONE = (.40, .37, .33)
class Kit:
    def __init__(s, seed): s.P = []; s.N = []; s.T = []; s.C = []; s.L = []; s.I = []; s.n = 0; s.rng = np.random.default_rng(seed); s.st = [(np.eye(3), np.zeros(3))]; s.nap = []
    # 자리 옮기기
    def push(s, p=(0, 0, 0), R=np.eye(3)): M, o = s.st[-1]; s.st.append((M @ R, o + M @ np.array(p, float)))
    def pop(s): s.st.pop()
    def raw(s, P, N, T, tint, lay, I, glow=0., wear=0., moss=0.):
        M, o = s.st[-1]; P = np.asarray(P, float).reshape(-1, 3) @ M.T + o; N = np.asarray(N, float).reshape(-1, 3) @ M.T; n = len(P); tint = np.asarray(tint, float); tint = np.broadcast_to(tint, (n, 3)) if tint.ndim == 1 else tint
        s.P.append(P); s.N.append(N); s.T.append(np.asarray(T, float).reshape(-1, 2)); s.C.append(tint); q = np.zeros((n, 4)); q[:, 0] = lay; q[:, 1] = np.clip(glow, 0, 1) * 255; q[:, 2] = np.asarray(wear) * 255; q[:, 3] = moss * 255; s.L.append(q); s.I.append(np.asarray(I, int).ravel() + s.n); s.n += n
    def tone(s, t, k=.12): return np.clip(np.array(t, float) * (1 + s.rng.normal() * k) * (1 + s.rng.normal(size=3) * k * .15), .01, 1)
    # 모서리를 깎은 네모
    def beam(s, a, b, w, h, tint=WOOD, lay=BEAM, up=(0, 1, 0), bev=None, seg=1, sag=0., wob=.006, moss=.25, caps=True, tw=0.):
        a, b = np.array(a, float), np.array(b, float); d = b - a; L = np.linalg.norm(d); d = d / L; X = np.cross(np.array(up, float), d); X = nrm(X) if np.linalg.norm(X) > .05 else nrm(np.cross([1., 0, 0], d)); Y = np.cross(d, X); bev = min(w, h) * .11 if bev is None else bev; t = s.tone(tint); r = s.rng
        w2, h2, q = w / 2, h / 2, bev; R = [(w2 - q, h2), (w2, h2 - q), (w2, -h2 + q), (w2 - q, -h2), (-w2 + q, -h2), (-w2, -h2 + q), (-w2, h2 - q), (-w2 + q, h2)]; F = [(0, 1, 1), (1, 2, 0), (2, 3, 1), (3, 4, 0), (4, 5, 1), (5, 6, 0), (6, 7, 1), (7, 0, 0)]; nm = [(1, 0), (0, -1), (-1, 0), (0, 1)]
        ou, ov = r.random(2) * 3; off = [np.array([r.normal() * wob, r.normal() * wob]) for _ in range(seg + 1)]; P = []; N = []; T = []; W = []; I = []; per = 0
        for (i, j, be) in F:
            p, q_ = np.array(R[i]), np.array(R[j]); e = np.linalg.norm(q_ - p); n1 = np.array([(q_ - p)[1], -(q_ - p)[0]]) / max(e, 1e-9); n1 = -n1 if n1 @ (p + q_) < 0 else n1; k0 = len(P)
            for k in range(seg + 1):
                z = k / seg; c = a + d * L * z + X * off[k][0] + Y * (off[k][1] - sag * 4 * z * (1 - z)); an = tw * z; ca, sa = math.cos(an), math.sin(an)
                for v, pp in ((0, p), (1, q_)): pq = np.array([pp[0] * ca - pp[1] * sa, pp[0] * sa + pp[1] * ca]); P.append(c + X * pq[0] + Y * pq[1]); N.append(X * n1[0] + Y * n1[1]); T.append((ou + L * z, ov + per + e * v)); W.append(.95 if be else .0)
            for k in range(seg): q0 = k0 + k * 2; I += [q0, q0 + 1, q0 + 2, q0 + 1, q0 + 3, q0 + 2]
            per += e
        if caps:
            for z, sg in ((0, -1), (1, 1)):
                k0 = len(P); c = a + d * L * z + X * off[z * seg][0] + Y * off[z * seg][1]; P.append(c + d * sg * q * .3); N.append(d * sg); T.append((ou, ov)); W.append(0)
                for (x, y) in R: P.append(c + X * x + Y * y); N.append(d * sg); T.append((ou + x, ov + y)); W.append(.4)
                for k in range(8): I += [k0, k0 + 1 + k, k0 + 1 + (k + 1) % 8] if sg < 0 else [k0, k0 + 1 + (k + 1) % 8, k0 + 1 + k]
        s.fix(P, N, T, t, lay, I, W, moss)
    def fix(s, P, N, T, t, lay, I, W=0., moss=0., glow=0.):
        '''면이 법선과 같은 쪽을 보게 뒤집어 넣는다'''
        P = np.array(P); N = np.array(N); I = np.array(I).reshape(-1, 3); g = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); m = (g * (N[I[:, 0]] + N[I[:, 1]] + N[I[:, 2]])).sum(1) < 0; I[m] = I[m][:, ::-1]; s.raw(P, N, T, t, lay, I, glow, np.array(W) if np.ndim(W) else W, moss)
    def box(s, c, sz, tint=WOOD, lay=BEAM, R=None, bev=.012, moss=.2, ax=0, wob=.0):
        c = np.array(c, float); x, y, z = sz; R = np.eye(3) if R is None else R; s.push(c, R)
        if ax == 0: s.beam((-x / 2, 0, 0), (x / 2, 0, 0), z, y, tint, lay, (0, 1, 0), bev, 1, 0, wob, moss)
        elif ax == 1: s.beam((0, -y / 2, 0), (0, y / 2, 0), x, z, tint, lay, (0, 0, 1), bev, 1, 0, wob, moss)
        else: s.beam((0, 0, -z / 2), (0, 0, z / 2), x, y, tint, lay, (0, 1, 0), bev, 1, 0, wob, moss)
        s.pop()
    # 잘게 나눈 네모 벽
    def quad(s, p00, p10, p11, p01, tint, lay, step=.45, uv=None, glow=0., moss=.1, bump=0., flip=False, var=.0):
        p00, p10, p11, p01 = [np.array(p, float) for p in (p00, p10, p11, p01)]; lu, lv = np.linalg.norm(p10 - p00), np.linalg.norm(p01 - p00); nu, nv = max(1, int(round(lu / step))), max(1, int(round(lv / step))); n = nrm(np.cross(p10 - p00, p01 - p00)) if np.linalg.norm(np.cross(p10 - p00, p01 - p00)) > 1e-6 else nrm(np.cross(p10 - p00, p11 - p00)); n = -n if flip else n; ou, ov = s.rng.random(2) * 3 if uv is None else uv; P = []; T = []; I = []
        for j in range(nv + 1):
            for i in range(nu + 1): u, v = i / nu, j / nv; P.append((p00 * (1 - u) + p10 * u) * (1 - v) + (p01 * (1 - u) + p11 * u) * v + n * bump * s.rng.normal()); T.append((ou + u * lu, ov + v * lv))
        for j in range(nv):
            for i in range(nu): a = j * (nu + 1) + i; I += [a, a + 1, a + nu + 1, a + 1, a + nu + 2, a + nu + 1]
        s.fix(P, np.tile(n, (len(P), 1)), T, s.tone(tint, var), lay, I, 0., moss, glow)
    # 둥근 것: 축을 따라 (높이, 반지름)
    def lathe(s, c, prof, seg=16, tint=WOOD, lay=BEAM, R=None, moss=.1, glow=0., wear=0., a0=0., a1=2 * PI, uvs=1., wob=0., flat=False, sq=1.):
        s.push(c, np.eye(3) if R is None else R); prof = np.array(prof, float); P = []; N = []; T = []; I = []; ou, ov = s.rng.random(2) * 3; ln = np.r_[0, np.cumsum(np.hypot(*np.diff(prof, axis=0).T))]; m = len(prof); rm = max(prof[:, 1].max(), .02)
        if flat:
            for j in range(m - 1):
                for i in range(seg):
                    q = []; 
                    for (jj, ii) in ((j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i)): an = a0 + (a1 - a0) * ii / seg; q.append((prof[jj, 1] * math.cos(an), prof[jj, 0], prof[jj, 1] * math.sin(an) * sq))
                    q = np.array(q); n = np.cross(q[2] - q[0], q[3] - q[1]); n = nrm(n) if np.linalg.norm(n) > 1e-9 else A(0, 1, 0); mid = q.mean(0); n = -n if n @ (mid * [1, 0, 1] + 1e-6) < 0 and abs(n[1]) < .98 else n; k = len(P); P += list(q); N += [n] * 4; T += [(ou + (ii / seg) * rm * 6.28 * uvs, ov + ln[jj] * uvs) for jj, ii in ((j, i), (j, i + 1), (j + 1, i + 1), (j + 1, i))]; I += [k, k + 1, k + 2, k, k + 2, k + 3]
        else:
            dn = np.gradient(prof, axis=0); nn = np.stack([-dn[:, 1], dn[:, 0]], 1); nn = nn / np.maximum(np.linalg.norm(nn, axis=1, keepdims=True), 1e-9)
            for j in range(m):
                for i in range(seg + 1): an = a0 + (a1 - a0) * i / seg; r = prof[j, 1] * (1 + wob * math.sin(an * 3 + j) * .5); P.append((r * math.cos(an), prof[j, 0], r * math.sin(an) * sq)); N.append((nn[j, 1] * math.cos(an), nn[j, 0], nn[j, 1] * math.sin(an))); T.append((ou + i / seg * rm * 6.28 * uvs, ov + ln[j] * uvs))
            for j in range(m - 1):
                for i in range(seg): a = j * (seg + 1) + i; I += [a, a + 1, a + seg + 1, a + 1, a + seg + 2, a + seg + 1]
        s.fix(P, N, T, s.tone(tint), lay, I, wear, moss, glow); s.pop()
    def tube(s, pts, r, seg=7, tint=WOOD, lay=BEAM, moss=.1, wear=0., glow=0.):
        P0 = np.array(pts, float); n = len(P0); r = np.broadcast_to(np.array(r, float), (n,)); D = np.gradient(P0, axis=0); D /= np.linalg.norm(D, axis=1, keepdims=True); u = nrm(np.cross(D[0], [0, 1, 0]) + 1e-3); P = []; N = []; T = []; I = []; ln = 0; ou = s.rng.random() * 3
        for i in range(n):
            u = nrm(u - D[i] * (u @ D[i])); v = np.cross(D[i], u); ln += np.linalg.norm(P0[i] - P0[i - 1]) if i else 0
            for k in range(seg + 1): a = k / seg * 2 * PI; q = u * math.cos(a) + v * math.sin(a); P.append(P0[i] + q * r[i]); N.append(q); T.append((ou + ln, k / seg * 2 * PI * float(r.max())))
        for i in range(n - 1):
            for k in range(seg): a = i * (seg + 1) + k; I += [a, a + 1, a + seg + 1, a + 1, a + seg + 2, a + seg + 1]
        s.fix(P, N, T, s.tone(tint), lay, I, wear, moss, glow)
    def curve(s, a, m, b, n=8): t = np.linspace(0, 1, n)[:, None]; a, m, b = [np.array(v, float) for v in (a, m, b)]; return (1 - t) ** 2 * a + 2 * t * (1 - t) * m + t * t * b
    def cbeam(s, a, m, b, w, h, tint=WOOD, n=6, moss=.2):
        '''휜 들보'''
        C = s.curve(a, m, b, n + 1); t = s.tone(tint); up = nrm(np.cross(C[-1] - C[0], np.cross(C[n // 2] - C[0], C[-1] - C[0]) + 1e-6)); side = nrm(np.cross(up, C[-1] - C[0])); P = []; N = []; T = []; W = []; I = []; ou = s.rng.random() * 3; D = np.gradient(C, axis=0); q = min(w, h) * .11; w2, h2 = w / 2, h / 2; R = [(w2 - q, h2), (w2, h2 - q), (w2, -h2 + q), (w2 - q, -h2), (-w2 + q, -h2), (-w2, -h2 + q), (-w2, h2 - q), (-w2 + q, h2)]; ln = 0
        for i in range(n + 1):
            d = nrm(D[i]); y = nrm(np.cross(d, side)); ln += np.linalg.norm(C[i] - C[i - 1]) if i else 0; per = 0
            for k in range(8): p, p2 = np.array(R[k]), np.array(R[(k + 1) % 8]); e = np.linalg.norm(p2 - p); nn = nrm(p + p2) if k % 2 == 0 else np.array([[1, 0], [0, -1], [-1, 0], [0, 1]][k // 2], float); [(P.append(C[i] + side * v[0] + y * v[1]), N.append(side * nn[0] + y * nn[1]), T.append((ou + ln, per + e * j)), W.append(.9 if k % 2 == 0 else 0)) for j, v in enumerate((p, p2))]; per += e
        for i in range(n):
            for k in range(8): a0 = i * 16 + k * 2; I += [a0, a0 + 1, a0 + 16, a0 + 1, a0 + 17, a0 + 16]
        s.fix(P, N, T, t, BEAM, I, W, moss)
    # 기와 한 장: 끝이 둥근 납작 기와
    def tiles(s, f, rows, cols, tint, w=.25, ex=.21, th=.020, moss=.35, edge=5, skip=None):
        '''f(u,v)-> (자리, 바깥법선, 아래쪽방향, 옆방향, 옆 폭비율). u 0..1 옆, v 줄 번호'''
        P = []; N = []; T = []; C = []; W = []; I = []; r = s.rng; base = np.array(tint, float)
        for j in range(rows):
            m = cols(j) if callable(cols) else cols
            for i in range(m + (j % 2)):
                u = (i + .5 - (j % 2) * .5) / m
                q = f(u, j)
                if q is None or (skip and skip(u, j)): continue
                p, n, d, sd, kw = q; ww = w * kw * (.97 + .03 * r.random()); lift = .022 + .010 * r.random(); d2 = nrm(d + n * (.055 + r.normal() * .012) + sd * r.normal() * .022); n2 = nrm(np.cross(sd, d2)); n2 = -n2 if n2 @ n < 0 else n2; L = ex * 1.42; o = p + n * lift - d2 * ex * .42; t = base * (1 + r.normal() * .13) * (1 + r.normal(size=3) * .035); 
                if r.random() < .07: t = t * (.62 + .2 * r.random())
                uv = r.random(2) * 4; k = len(P); E = [(-.5, 0.), (.5, 0.), (.5, .72)] + [(.5 * math.cos(a), .72 + .28 * math.sin(a)) for a in np.linspace(0, PI, edge + 1)[1:-1]] + [(-.5, .72)]
                for x, y in E: arch = .020 * (1 - (2 * x) ** 2); P.append(o + sd * x * ww + d2 * y * L + n2 * arch); N.append(nrm(n2 + sd * x * .30)); T.append((uv[0] + x * ww, uv[1] + y * L)); C.append(t); W.append(0.)
                ne = len(E); I += [v for a in range(1, ne - 1) for v in (k, k + a, k + a + 1)]; k2 = len(P)
                for a in range(2, ne):
                    x, y = E[a]; arch = .020 * (1 - (2 * x) ** 2); c = o + sd * x * ww + d2 * y * L + n2 * arch; en = nrm(sd * x * 1.2 + d2 * max(.0, y - .55) * 2 + 1e-6)
                    for z, wv in ((0, 1.), (-th, .2)): P.append(c + n2 * z); N.append(en); T.append((uv[0] + a * .05, uv[1] + z)); C.append(t); W.append(wv)
                for a in range(ne - 3): q0 = k2 + a * 2; I += [q0, q0 + 1, q0 + 2, q0 + 1, q0 + 3, q0 + 2]
        s.fix(P, N, T, np.array(C), TILE, I, W, moss)
    def ridge(s, pts, r, tint, step=.34, moss=.5):
        P0 = np.array(pts, float); L = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P0, axis=0), axis=1))]; n = int(L[-1] / step); at = lambda t: np.array([np.interp(t, L, P0[:, k]) for k in range(3)])
        for i in range(n):
            a, b = at(i / n * L[-1]), at(min(L[-1], (i + 1.18) / n * L[-1])); d = nrm(b - a); sd = nrm(np.cross(d, [0, 1, 0])); up = np.cross(sd, d); t = s.tone(tint, .14); P = []; N = []; T = []; I = []; W = []; ou = s.rng.random() * 4
            for z in (0, 1):
                rr = r * (1.0 if z == 0 else 1.10); c = a if z == 0 else b
                for k in range(9): an = PI * k / 8; q = sd * math.cos(an) + up * math.sin(an); P.append(c + q * rr + up * (z * .014 - .015)); N.append(q); T.append((ou + k * .05, z * step)); W.append(.7 * z)
            for k in range(8): I += [k, k + 1, k + 9, k + 1, k + 10, k + 9]
            m = len(P); [(P.append(b + (sd * math.cos(PI * k / 8) + up * math.sin(PI * k / 8)) * r * q_ + up * -.001), N.append(d), T.append((ou + k * .05, q_ * .1)), W.append(.6)) for q_ in (1.10, .82) for k in range(9)]
            for k in range(8): I += [m + k, m + k + 1, m + k + 9, m + k + 1, m + k + 10, m + k + 9]
            s.fix(P, N, T, t, TILE, I, W, moss)
    def leaves(s, c, r, n, tint=(.10, .20, .045), size=.07, fl=None, fn=0, flat=.6, fs=.028):
        P = []; N = []; T = []; C = []; I = []; G = s.rng; c = np.array(c, float); r = np.broadcast_to(np.array(r, float), (3,))
        for i in range(n): d = nrm(G.normal(size=3) * [1, flat, 1] + [0, .35, 0]); p = c + d * r * (.55 + .5 * G.random()); f = nrm(d + G.normal(size=3) * .7); sd = nrm(np.cross(f, G.normal(size=3))); L = size * (.7 + .6 * G.random()); t = np.array(tint) * (.6 + .8 * G.random()) * (1 + G.normal(size=3) * .06); nn = nrm(np.cross(sd, f) + d * .8); k = len(P); P += [p, p + f * L * .5 + sd * L * .28, p + f * L, p + f * L * .5 - sd * L * .28]; N += [nn] * 4; T += [(0, 0)] * 4; C += [t * .6, t, t * 1.2, t]; I += [k, k + 1, k + 2, k, k + 2, k + 3]
        for i in range(fn):
            d = nrm(G.normal(size=3) * [1, .5, 1] + [0, .8, 0]); p = c + d * r * (.95 + .25 * G.random()); sd = nrm(np.cross(d, G.normal(size=3))); v = np.cross(d, sd); col = np.array(fl[i % len(fl)]); k = len(P); P.append(p + d * .004); N.append(d); T.append((0, 0)); C.append(np.array([.75, .50, .06])); R = fs * (.8 + .4 * G.random())
            for q in range(10): a = q / 10 * 2 * PI; rr = R if q % 2 == 0 else R * .42; P.append(p + (sd * math.cos(a) + v * math.sin(a)) * rr + d * (.006 if q % 2 == 0 else 0)); N.append(nrm(d + (sd * math.cos(a) + v * math.sin(a)) * .4)); T.append((0, 0)); C.append(col)
            I += [w for q in range(10) for w in (k, k + 1 + q, k + 1 + (q + 1) % 10)]
        s.fix(P, N, T, np.array(C), FLAT, I, 0., 0.)
    # 그늘 계산하고 내보내기
    def done(s, ground=True, rays=40, dist=2.4):
        P, N, T, C, L, I = [np.concatenate(x) for x in (s.P, s.N, s.T, s.C, s.L, s.I)]; from embreex import rtcore_scene as rs; from embreex.mesh_construction import TriangleMesh
        sc = rs.EmbreeScene(); V = P[I].reshape(-1, 3, 3)
        if ground: g = 40.; V = np.concatenate([V, np.array([[[-g, -.02, -g], [g, -.02, -g], [g, -.02, g]], [[-g, -.02, -g], [g, -.02, g], [-g, -.02, g]]])])
        TriangleMesh(sc, V.astype(np.float32)); r = np.random.default_rng(5); n = len(P); N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); oc = np.zeros(n)
        for k in range(rays): d = r.normal(size=(n, 3)); d /= np.linalg.norm(d, axis=1, keepdims=True); d = d + N * 1.02; d /= np.maximum(np.linalg.norm(d, axis=1, keepdims=True), 1e-6); t = sc.run((P + N * .022).astype(np.float32), d.astype(np.float32), query='DISTANCE'); t = np.minimum(np.where(t <= 0, 1e9, t), 1e9); oc += np.clip(1 - t / dist, 0, 1) ** .6
        ao = np.clip(1 - oc / rays * 1.12, .05, 1); return dict(pos=P, nor=N, uv=T, col=np.c_[np.sqrt(np.clip(C, 0, 1)), ao], jnt=L, wgt=np.tile([1., 0, 0, 0], (n, 1)), idx=I)
# ================================================================ 집 짓는 조각
def frame(a, b, y):
    a, b = A(a[0], 0, a[1]), A(b[0], 0, b[1]); d = nrm(b - a); return (a[0], y, a[2]), np.stack([d, A(0, 1, 0), A(-d[2], 0, d[0])], 1), float(np.linalg.norm(b - a))
def window(k, cx, y0, w, h, tint=WOOD, glow=.42, sh=(.16, .30, .27), box=1, grid=(2, 3), dep=.13, fl=((.85, .16, .20), (.95, .70, .74), (.95, .88, .55))):
    x0, x1, y1 = cx - w / 2, cx + w / 2, y0 + h; k.quad((x0, y0, -dep), (x1, y0, -dep), (x1, y1, -dep), (x0, y1, -dep), (1., .58, .22), FLAT, .3, glow=glow, moss=0)
    for p, q in (((x0, y0), (x0, y1)), ((x1, y1), (x1, y0)), ((x0, y1), (x1, y1)), ((x1, y0), (x0, y0))): k.quad((*p, -dep), (*q, -dep), (*q, 0), (*p, 0), (.42, .30, .20), PLA, .3)
    f = .085; [k.beam((x, y0 - .06, .028), (x, y1 + .06, .028), f, .10, tint, up=(0, 0, 1)) for x in (x0 - f / 2, x1 + f / 2)]; k.beam((x0 - .14, y1 + .05, .035), (x1 + .14, y1 + .05, .035), .12, .115, tint); k.beam((x0 - .15, y0 - .05, .06), (x1 + .15, y0 - .05, .06), .19, .075, tint)
    for i in range(1, grid[0]): x = x0 + w * i / grid[0]; k.beam((x, y0, -dep + .03), (x, y1, -dep + .03), .035, .04, tint, up=(0, 0, 1), caps=False)
    for i in range(1, grid[1]): y = y0 + h * i / grid[1]; k.beam((x0, y, -dep + .03), (x1, y, -dep + .03), .04, .032, tint, caps=False)
    if sh is not None:
        for sg in (1, -1):
            k.push((cx + sg * (w / 2 + .10), y0, .055), ry(-sg * (.16 + .10 * k.rng.random()))); m = w / 2
            for i in range(3): x = sg * (.02 + m * (i + .5) / 3); k.box((x, h / 2, 0), (m / 3 - .008, h, .028), sh, BEAM, ax=1, bev=.006)
            for yy in (.16, .84): k.box((sg * m / 2, h * yy, .026), (m * .96, .07, .024), sh, BEAM, bev=.006)
            k.box((sg * .06, h * .16, .044), (.16, .030, .010), (.10, .10, .11), MET, bev=.003); k.box((sg * .06, h * .84, .044), (.16, .030, .010), (.10, .10, .11), MET, bev=.003); k.pop()
    if box:
        k.box((cx, y0 - .20, .19), (w * .96, .18, .22), tint, BEAM, bev=.012); k.box((cx, y0 - .30, .09), (w * .5, .05, .05), tint); k.leaves((cx, y0 - .06, .20), (w * .48, .11, .11), int(w * 105), size=.085, fl=fl, fn=int(w * 26), fs=.030)
def door(k, cx, w, h, tint=WOOD, arch=0, col=(.24, .15, .09), dep=.10, step=1):
    x0, x1 = cx - w / 2, cx + w / 2; n = 5
    for i in range(n): x = x0 + w * (i + .5) / n; k.box((x, h / 2, -dep), (w / n - .008, h, .05), col, BEAM, ax=1, bev=.008)
    for y in (h * .20, h * .80): k.box((cx, y, -dep + .032), (w * .9, .055, .012), (.10, .10, .11), MET, bev=.004); k.lathe((x0 + w * .92, y, -dep + .040), [(-.02, .03), (0, .036), (.008, .02), (.010, 0)], 8, (.10, .10, .11), MET, R=rx(PI / 2))
    k.tube([(x1 - .16 + .055 * math.cos(a), h * .47 + .055 * math.sin(a), -dep + .055) for a in np.linspace(0, 2 * PI, 13)], .009, 6, (.45, .32, .14), MET); f = .15
    for x in (x0 - f / 2, x1 + f / 2): k.beam((x, 0, .02), (x, h + .05, .02), f, .16, tint, up=(0, 0, 1))
    k.beam((x0 - .26, h + .10, .035), (x1 + .26, h + .10, .035), .20, .18, tint)
    for sg in (1, -1): k.cbeam((cx + sg * w / 2, h - .28, .02), (cx + sg * w / 2, h + .0, .02), (cx + sg * (w / 2 - .26), h + .02, .02), .08, .08, tint, 4)
    if step: k.box((cx, -.02, .42), (w + .5, .20, .62), STONE, RUB, bev=.03); k.box((cx, -.14, .80), (w + .8, .20, .50), STONE, RUB, bev=.03)
def wall(k, a, b, y, H, ops=(), sp=1.55, lay=PLA, tint=WALL, wood=WOOD, brace=1, mid=1.02, pw=.19, rail=True):
    '''기둥 사이를 벽으로 채운다. ops: (가운데, 폭, 아래, 높이, 종류, 옵션)'''
    p, R, L = frame(a, b, y); k.push(p, R); ops = sorted(ops); cut = sorted({0., L, *[v for o in ops for v in (o[0] - o[1] / 2, o[0] + o[1] / 2)]})
    for x0, x1 in zip(cut, cut[1:]):
        if x1 - x0 < .01: continue
        o = next((o for o in ops if o[0] - o[1] / 2 <= x0 + .001 and o[0] + o[1] / 2 >= x1 - .001), None)
        if o is None: k.quad((x0, 0, 0), (x1, 0, 0), (x1, H, 0), (x0, H, 0), tint, lay, .42, uv=(x0 + p[0], p[2] * .37))
        else:
            if o[2] > .01: k.quad((x0, 0, 0), (x1, 0, 0), (x1, o[2], 0), (x0, o[2], 0), tint, lay, .42, uv=(x0 + p[0], p[2] * .37))
            if o[2] + o[3] < H - .01: k.quad((x0, o[2] + o[3], 0), (x1, o[2] + o[3], 0), (x1, H, 0), (x0, H, 0), tint, lay, .42, uv=(x0 + p[0], o[2] + o[3]))
    n = max(1, int(round(L / sp))); X = [L * i / n for i in range(n + 1)]; free = lambda x, m=.16: all(abs(x - o[0]) > o[1] / 2 + m for o in ops); X = [x for x in X if free(x) or x in (0, L)]
    for x in X[1:-1]: k.beam((x, .1, .01), (x, H - .1, .01), pw * .84, pw * .9, wood, up=(0, 0, 1), caps=False)
    if rail:
        k.beam((0, .09, .025), (L, .09, .025), pw, .20, wood, caps=False); k.beam((0, H - .10, .025), (L, H - .10, .025), pw, .20, wood, caps=False); XX = sorted(X + [v for o in ops for v in (o[0] - o[1] / 2 - .08, o[0] + o[1] / 2 + .08)])
        for x0, x1 in zip(XX, XX[1:]):
            c = (x0 + x1) / 2; o = next((o for o in ops if abs(c - o[0]) < o[1] / 2), None)
            if o is None and x1 - x0 > .5:
                k.beam((x0 + .06, mid, .008), (x1 - .06, mid, .008), pw * .8, .13, wood, caps=False)
                if brace and k.rng.random() < .75: sg = 1 if c < L / 2 else -1; q = (x0 + .1, x1 - .1) if sg > 0 else (x1 - .1, x0 + .1); k.cbeam((q[0], mid + .06, .006), ((q[0] * .75 + q[1] * .25), (mid + H * 1.6) / 2.6, .006), (q[1], H - .2, .006), .11, .125, wood, 5)
    for o in ops:
        if o[4] == 'win': window(k, o[0], o[2], o[1], o[3], wood, **(o[5] if len(o) > 5 else {}))
        elif o[4] == 'door': door(k, o[0], o[1], o[3], wood, **(o[5] if len(o) > 5 else {}))
    k.pop(); return L
def corner(k, x, z, y, H, w=.24, wood=WOOD): k.beam((x, y - .02, z), (x, y + H, z), w, w, wood, up=(0, 0, 1), bev=.022, seg=2)
def plinth(k, W, D, h, o=.12, tint=STONE):
    x, z = W / 2 + o, D / 2 + o; q = [(-x, z), (x, z), (x, -z), (-x, -z)]
    for i in range(4): a, b = q[i], q[(i + 1) % 4]; k.quad((a[0], -.35, a[1]), (b[0], -.35, b[1]), (b[0], h, b[1]), (a[0], h, a[1]), tint, RUB, .4, moss=.5)
    k.quad((-x, h, z), (x, h, z), (x, h, -z), (-x, h, -z), tint, RUB, .6, moss=.3)
class Gable:
    '''맞배지붕. 용마루는 X 방향'''
    def __init__(s, W, D, y0, rise, ox=.60, oz=.75, p=1.32, sag=.10, cr=.20): s.X = W / 2 + ox; s.S = D / 2 + oz; s.yr = y0 + rise; tw = (D / 2) / s.S; q = (1 - tw) ** p; s.ye = (y0 + .14 - s.yr * q) / (1 - q); s.p = p; s.sag = sag; s.cr = cr; s.W = W; s.D = D; s.y0 = y0; t = np.linspace(0, 1, 90); z = s.S * t; y = s.ye + (s.yr - s.ye) * (1 - t) ** p; l = np.r_[0, np.cumsum(np.hypot(np.diff(z), np.diff(y)))]; s.L = l[-1]; s.tt = t; s.ll = l
    def F(s, x, t, sg, o=0.): u = x / s.X; y = s.ye + (s.yr - s.ye) * max(0, 1 - t) ** s.p - s.sag * (1 - u * u) * (1 - .5 * t) + s.cr * abs(u) ** 3.5 * (.35 + .65 * t); return A(x, y + o, sg * s.S * t)
    def fr(s, x, t, sg): e = .01; d = nrm(s.F(x, min(1, t + e), sg) - s.F(x, max(0, t - e), sg)); sd = nrm(s.F(x + e, t, sg) - s.F(x - e, t, sg)); n = nrm(np.cross(sd, d)); return s.F(x, t, sg), (n if n[1] > 0 else -n), d, sd
    def build(s, k, tint, wood=DARK, w=.25, ex=.21, wall=WALL, lay=PLA, moss=.35, gab=True, deco=1, rid=.135, skip=None):
        rows = int((s.L - .04) / ex); cols = int(2 * s.X / w)
        for sg in (1, -1):
            def f(u, j): t = float(np.interp(s.L - (j + .45) * ex, s.ll, s.tt)); p, n, d, sd = s.fr(-s.X + 2 * s.X * u, t, sg); return p, n, d, sd, 1.
            k.tiles(f, rows, cols, tint, w, ex, moss=moss, skip=(lambda u, j: skip(-s.X + 2 * s.X * u, float(np.interp(s.L - (j + .45) * ex, s.ll, s.tt)), sg)) if skip else None); nt = 7
            for i in range(nt):  # 지붕 밑 널
                t0, t1 = i / nt, (i + 1) / nt; m = max(4, int(s.X / .5)); P = []; T = []; I = []
                for a in range(m + 1): x = -s.X + .03 + (2 * s.X - .06) * a / m; [(P.append(s.F(x, t, sg, -.055)), T.append((x, t * s.L))) for t in (t0, t1)]
                for a in range(m): q = a * 2; I += [q, q + 1, q + 2, q + 1, q + 3, q + 2]
                n = -s.fr(0, (t0 + t1) / 2, sg)[1]; k.fix(P, np.tile(n, (len(P), 1)), T, np.array(wood) * 1.25, SIDE, I, 0., 0.)
            nr = max(3, int(2 * s.X / .52)); tw = (s.D / 2 - .1) / s.S  # 서까래
            for i in range(nr + 1): x = -s.X + .10 + (2 * s.X - .20) * i / nr; k.beam(s.F(x, tw * .92, sg, -.115), s.F(x, .985, sg, -.115), .075, .11, wood, moss=0)
            a = s.F(-s.X, 1, sg, -.03); m_ = 10; Q = [s.F(-s.X + 2 * s.X * i / m_, .995, sg, -.045) for i in range(m_ + 1)]
            for i in range(m_): k.beam(Q[i], Q[i + 1], .035, .12, wood, caps=False)
            for ex_ in (1, -1):  # 박공널
                Q = [s.F(ex_ * (s.X - .015), t, sg, .002) for t in np.linspace(0, 1, 9)]
                for i in range(8): k.beam(Q[i], Q[i + 1] + (Q[i + 1] - Q[i]) * .04, .055, .24, wood, caps=i in (0, 7), moss=.3)
        k.ridge([s.F(x, 0, 1, .035) for x in np.linspace(-s.X - .05, s.X + .05, 14)], rid, np.array(tint) * .92)
        for ex_ in (1, -1):
            c = s.F(ex_ * s.X, 0, 1); k.lathe(c + A(0, .06, 0), [(0, .10), (.05, .13), (.10, .075), (.17, .11), (.25, .09), (.31, .03), (.36, .0)], 10, np.array(tint) * .85, TILE, moss=.4)
            if not gab: continue
            x = ex_ * s.W / 2; n = 14
            for i in range(n):  # 박공벽
                z0, z1 = -s.D / 2 + s.D * i / n, -s.D / 2 + s.D * (i + 1) / n; h0, h1 = [s.F(x, abs(z) / s.S, 1 if z >= 0 else -1, -.06)[1] for z in (z0, z1)]
                if min(h0, h1) > s.y0 - .05: k.quad((x, s.y0 - .05, z0), (x, s.y0 - .05, z1), (x, h1, z1), (x, h0, z0), wall, lay, .4, uv=(z0 + 9, 1.2) if lay != SIDE else (1.3, z0 + 9), flip=ex_ > 0)
            H = s.yr - s.y0 - .25; k.beam((x + ex_ * .015, s.y0 + .02, -s.D / 2), (x + ex_ * .015, s.y0 + .02, s.D / 2), .19, .20, wood); k.beam((x + ex_ * .012, s.y0, 0), (x + ex_ * .012, s.y0 + H, 0), .16, .16, wood, up=(1, 0, 0), caps=False)
            if deco: [k.cbeam((x + ex_ * .008, s.y0 + .12, sg * s.D * .33), (x + ex_ * .008, s.y0 + H * .55, sg * s.D * .26), (x + ex_ * .008, s.y0 + H * .72, sg * .06), .12, .13, wood, 6) for sg in (1, -1)]; k.beam((x + ex_ * .01, s.y0 + H * .36, -s.D * .28), (x + ex_ * .01, s.y0 + H * .36, s.D * .28), .13, .13, wood, caps=False)
def chimney(k, x, z, y0, y1, w=.62, pots=1):
    a = w / 2; q = [(-a, a), (a, a), (a, -a), (-a, -a)]
    for i in range(4): p, r = q[i], q[(i + 1) % 4]; k.quad((x + p[0], y0, z + p[1]), (x + r[0], y0, z + r[1]), (x + r[0], y1, z + r[1]), (x + p[0], y1, z + p[1]), STONE, RUB, .4, moss=.35)
    k.box((x, y1 + .05, z), (w + .20, .13, w + .20), STONE, RUB, bev=.03, moss=.6); k.box((x, y1 + .15, z), (w + .06, .08, w + .06), STONE, RUB, bev=.02)
    for i in range(pots): dx = (i - (pots - 1) / 2) * .26; k.lathe((x + dx, y1 + .17, z), [(0, .13), (.06, .115), (.26, .10), (.30, .125), (.34, .12), (.34, .085), (.1, .08)], 12, (.42, .17, .09), TILE, moss=.2)
def barrel(k, c, h=.86, r=.30, tint=WOOD, top=(.24, .16, .10)):
    n = 16; k.lathe(c, [(0, r * .84), (h * .25, r * .97), (h * .5, r), (h * .75, r * .97), (h, r * .84)], n, tint, DECK, uvs=.8, moss=.15); k.lathe((c[0], c[1] + h - .03, c[2]), [(0, r * .80), (.0, .0)], 14, top, DECK)
    k.lathe((c[0], c[1] + h - .035, c[2]), [(0, r * .78), (.035, r * .80), (.035, r * .85)], n, tint, BEAM)
    for y in (.10, .30, .70, .90): rr = r * (.84 + .16 * math.sin(y * PI) ** .6); k.lathe((c[0], c[1] + h * y - .02, c[2]), [(0, rr + .001), (.0, rr + .009), (.042, rr + .009), (.042, rr + .001)], n, (.11, .11, .12), MET)
def crate(k, c, s, tint=(.36, .25, .15), yaw=0., open_=None):
    w, h, d = s; k.push(c, ry(yaw)); t = .03
    for sg in (1, -1):
        for i in range(3): y = h * (i + .5) / 3; k.box((0, y, sg * (d / 2 - t / 2)), (w - .01, h / 3 - .012, t), tint, BEAM, bev=.006); k.box((sg * (w / 2 - t / 2), y, 0), (t, h / 3 - .012, d - .01), tint, BEAM, bev=.006, ax=2)
        for s2 in (1, -1): k.box((sg * (w / 2 + .004), h / 2, s2 * (d / 2 + .004)), (.055, h, .055), tint, BEAM, ax=1, bev=.008)
    if open_ is None: [k.box((0, h - .015, -d / 2 + d * (i + .5) / 4), (w, t, d / 4 - .012), tint, BEAM, bev=.006) for i in range(4)]
    else: k.quad((-w / 2 + .03, h * .55, d / 2 - .03), (w / 2 - .03, h * .55, d / 2 - .03), (w / 2 - .03, h * .55, -d / 2 + .03), (-w / 2 + .03, h * .55, -d / 2 + .03), (.10, .07, .045), FLAT, .3); open_(k, w, h, d)
    k.pop()
def balls(tint, r, n):
    def f(k, w, h, d):
        for i in range(n): a, b = k.rng.random(2); q = r * (.85 + .3 * k.rng.random()); k.lathe(((a - .5) * (w - .12 - q), h * .62 + .05 * k.rng.random() + q * .4 * (1 - abs(a - .5) * 1.4), (b - .5) * (d - .12 - q)), [(-q, 0), (-q * .92, q * .38), (-q * .62, q * .78), (0, q), (q * .62, q * .80), (q * .88, q * .42), (q * .84, 0)], 9, tint, TILE, R=rx(k.rng.normal() * .4) @ rz(k.rng.normal() * .4), moss=0)
    return f
def awning(k, x0, x1, y0, z0, y1, z1, c1, c2, n=9, posts=True, wood=WOOD):
    '''줄무늬 차양: 위(y0,z0)에서 앞(y1,z1)으로'''
    m = 7; W = x1 - x0
    for i in range(n):
        P = []; N = []; T = []; I = []; u0, u1 = x0 + W * i / n, x0 + W * (i + 1) / n
        for a in range(3):
            for b in range(m + 1): u = u0 + (u1 - u0) * a / 2; t = b / m; sag = -.10 * math.sin(t * PI) - .035 * math.sin(((u - x0) / W * 4 % 1) * PI) * t; P.append((u, y0 + (y1 - y0) * t + sag, z0 + (z1 - z0) * t)); T.append((u, t * 1.6))
        for a in range(2):
            for b in range(m): q = a * (m + 1) + b; I += [q, q + 1, q + m + 1, q + 1, q + m + 2, q + m + 1]
        n0 = nrm(A(0, z1 - z0, y0 - y1)); col = c1 if i % 2 else c2; k.fix(P, np.tile(n0, (len(P), 1)), T, col, CLO, I, 0., .12); k.fix(np.array(P) - n0 * .012, np.tile(-n0, (len(P), 1)), T, np.array(col) * .7, CLO, I, 0., 0.)
        P = [(u0, y1 - .02, z1), (u1, y1 - .02, z1)] + [(u1 + (u0 - u1) * (1 - math.cos(a)) / 2, y1 - .18 - .10 * math.sin(a), z1 + .012) for a in np.linspace(0, PI, 7)]; I = [v for a in range(1, len(P) - 1) for v in (0, a, a + 1)]; k.fix(P, np.tile(A(0, 0, 1), (len(P), 1)), [(p[0], p[1]) for p in P], col, CLO, I, 0., .1); k.fix(np.array(P) - A(0, 0, .012), np.tile(A(0, 0, -1), (len(P), 1)), [(p[0], p[1]) for p in P], np.array(col) * .7, CLO, I, 0., 0.)
    if posts:
        for x in (x0 + .06, x1 - .06): k.beam((x, -.1, z1 - .06), (x, y1 - .02, z1 - .06), .10, .10, wood, up=(0, 0, 1)); k.cbeam((x, y1 - .55, z1 - .06), (x, y1 - .1, z1 - .1), (x, y1 - .03, z1 - .5), .06, .06, wood, 4)
        k.beam((x0 - .05, y1 - .05, z1 - .06), (x1 + .05, y1 - .05, z1 - .06), .08, .09, wood)
def emblem(k, c, r, R=np.eye(3), tint=((.95, .62, .70), (.98, .78, .30), (.86, .34, .12), (.70, .84, .95)), glow=0., th=.02):
    '''사계절 네 꽃잎 무늬'''
    k.push(c, R)
    for i in range(4):
        a0 = i * PI / 2 + PI / 4; P = [(0, 0, th)]; m = 10
        for j in range(m + 1): t = j / m; q = r * math.sin(t * PI) * .36; l = r * (.10 + .90 * t); P.append((math.cos(a0) * l - math.sin(a0) * q, math.sin(a0) * l + math.cos(a0) * q, th))
        for j in range(m - 1, 0, -1): t = j / m; q = -r * math.sin(t * PI) * .36; l = r * (.10 + .90 * t); P.append((math.cos(a0) * l - math.sin(a0) * q, math.sin(a0) * l + math.cos(a0) * q, th))
        k.fix(P, np.tile(A(0, 0, 1), (len(P), 1)), [(p[0], p[1]) for p in P], tint[i], TILE, [v for b in range(1, len(P) - 1) for v in (0, b, b + 1)], 0., 0., glow)
    k.lathe((0, 0, 0), [(0, r * .16), (th + .015, r * .15), (th + .03, r * .08), (th + .034, 0)], 12, (.80, .56, .20), MET, R=rx(PI / 2)); k.pop()
def sign(k, p, R, w=.8, h=.5, tint=(.30, .19, .11), draw=None):
    k.push(p, R); k.tube([(0, .42, -.02), (0, .42, w * .75)], .014, 6, (.10, .10, .11), MET); k.tube([(0, .16, -.02), (0, .24, w * .22), (0, .41, w * .42)], .010, 6, (.10, .10, .11), MET); [k.tube([(0, .42, z), (0, h / 2 - .02 - .1, z)], .006, 5, (.10, .10, .11), MET) for z in (w * .12, w * .62)]; k.push((0, .02, w * .37), ry(PI / 2)); k.box((0, -.02, 0), (w * .74, h, .045), tint, BEAM, bev=.02)
    for sg in (1, -1):
        k.push((0, -.02, 0), ry(0 if sg > 0 else PI)); [k.beam((-w * .37, y, .026), (w * .37, y, .026), .012, .03, (.62, .44, .16), MET, caps=False) for y in (-h / 2 + .03, h / 2 - .03)]; draw and draw(k); k.pop()
    k.pop(); k.pop()
