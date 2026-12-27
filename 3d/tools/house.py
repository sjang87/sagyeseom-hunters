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
    def tiles(s, f, rows, cols, tint, w=.25, ex=.21, th=.020, moss=.35, edge=4, skip=None):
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
        y = P[:, 1]; w = np.isin(L[:, 0], [PLA, SIDE, BEAM]) & (y < 1.1); C[w] *= (.70 + .30 * np.clip(y[w] / 1.1, 0, 1) ** .6)[:, None]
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
# ================================================================ 건물
IRON = (.105, .105, .115); GOLD = (.72, .50, .18); COAL = (.045, .042, .042)
def lantern(k, c, s=1., hang=.0, tint=(1., .62, .26), glow=.95):
    '''쇠틀 등불. c 는 바닥 한가운데'''
    x, y, z = c; w, h = .20 * s, .30 * s; k.box((x, y + .015 * s, z), (w * 1.22, .03 * s, w * 1.22), IRON, MET, bev=.005); k.box((x, y + h, z), (w * 1.22, .025 * s, w * 1.22), IRON, MET, bev=.005); q = w * .46
    for a, b in ((q, q), (q, -q), (-q, q), (-q, -q)): k.box((x + a, y + h / 2, z + b), (.022 * s, h, .022 * s), IRON, MET, ax=1, bev=.004)
    for i in range(4): k.push((x, y + .03 * s, z), ry(i * PI / 2)); k.quad((-q, 0, q * .92), (q, 0, q * .92), (q, h - .04 * s, q * .92), (-q, h - .04 * s, q * .92), tint, FLAT, .3, glow=glow, moss=0); k.box((0, h * .5, q), (.012 * s, h, .012 * s), IRON, MET, ax=1, bev=.002); k.pop()
    k.lathe((x, y + h, z), [(0, w * .86), (.05 * s, w * .52), (.10 * s, w * .22), (.13 * s, w * .20), (.15 * s, 0)], 4, IRON, MET, R=ry(PI / 4), flat=True); k.tube([(x + .035 * s * math.cos(a), y + h + .175 * s + .035 * s * math.sin(a), z) for a in np.linspace(0, 2 * PI, 11)], .006 * s, 5, IRON, MET)
    if hang: k.tube([(x, y + h + .20 * s, z), (x, y + h + .20 * s + hang, z)], .006, 5, IRON, MET)
def stool(k, x, z, h=.44, r=.19, tint=WOOD, y=0.):
    k.lathe((x, y + h - .05, z), [(0, 0), (0, r * .92), (.02, r), (.05, r * .96), (.055, 0)], 14, tint, DECK)
    for i in range(3): a = i * 2.094 + k.rng.random(); k.beam((x + math.cos(a) * r * .55, y + h - .05, z + math.sin(a) * r * .55), (x + math.cos(a) * r * .95, y, z + math.sin(a) * r * .95), .045, .045, tint)
def table(k, c, w, d, h=.78, tint=WOOD, n=4, yaw=0.):
    k.push(c, ry(yaw))
    for i in range(n): k.box((0, h - .03, -d / 2 + d * (i + .5) / n), (w, .06, d / n - .008), tint, BEAM, bev=.010, wob=.003)
    for sx in (1, -1):
        for sz in (1, -1): k.beam((sx * (w / 2 - .14), h - .06, sz * (d / 2 - .10)), (sx * (w / 2 - .10), 0, sz * (d / 2 - .06)), .085, .085, tint)
        k.beam((sx * (w / 2 - .13), h - .12, -d / 2 + .06), (sx * (w / 2 - .13), h - .12, d / 2 - .06), .05, .09, tint); k.beam((sx * (w / 2 - .11), .20, -d / 2 + .08), (sx * (w / 2 - .11), .20, d / 2 - .08), .045, .06, tint)
    k.beam((-w / 2 + .11, .21, 0), (w / 2 - .11, .21, 0), .05, .05, tint); k.pop()
def bench(k, c, w, yaw=0., tint=WOOD, h=.45, d=.32):
    k.push(c, ry(yaw)); k.box((0, h - .03, 0), (w, .065, d), tint, BEAM, bev=.014, wob=.004)
    for sx in (1, -1): k.beam((sx * (w / 2 - .22), h - .05, .05), (sx * (w / 2 - .16), 0, d / 2 - .02), .07, .07, tint); k.beam((sx * (w / 2 - .22), h - .05, -.05), (sx * (w / 2 - .16), 0, -d / 2 + .02), .07, .07, tint)
    k.beam((-w / 2 + .2, .18, 0), (w / 2 - .2, .18, 0), .04, .055, tint); k.pop()
def pot(k, c, r=.16, h=.22, tint=(.44, .19, .10), kind=0, fl=((.9, .2, .25), (.98, .75, .30), (.95, .92, .9))):
    x, y, z = c; k.lathe((x, y, z), [(0, 0), (0, r * .66), (h * .2, r * .74), (h * .8, r * .98), (h * .82, r * 1.12), (h, r * 1.12), (h, r * .94), (h * .84, r * .90)], 14, tint, TILE, moss=.15); k.lathe((x, y + h * .84, z), [(0, r * .92), (.004, 0)], 12, (.07, .05, .035), FLAT)
    if kind == 0: k.leaves((x, y + h + r * .55, z), (r * 1.15, r * .85, r * 1.15), 90, size=r * .42, fl=fl, fn=16, fs=r * .20)
    elif kind == 1: k.leaves((x, y + h + r * 1.2, z), (r * .9, r * 1.6, r * .9), 120, (.075, .17, .05), size=r * .5)
def wheel(k, c, r, R=np.eye(3), tint=WOOD, n=10, w=.07):
    k.push(c, R); k.lathe((0, 0, 0), [(-w, r * .90), (-w, r), (w, r), (w, r * .90), (-w, r * .90)], 28, tint, BEAM, R=rx(PI / 2)); k.lathe((0, 0, 0), [(-w * .9, r + .002), (-w * .9, r + .014), (w * .9, r + .014), (w * .9, r + .002)], 28, IRON, MET, R=rx(PI / 2)); k.lathe((0, 0, 0), [(-w * 1.7, 0), (-w * 1.7, r * .13), (-w, r * .17), (w, r * .17), (w * 1.7, r * .13), (w * 1.7, 0)], 14, tint, BEAM, R=rx(PI / 2))
    for i in range(n): a = i / n * 2 * PI; k.beam((math.cos(a) * r * .14, math.sin(a) * r * .14, 0), (math.cos(a) * r * .92, math.sin(a) * r * .92, 0), .045, .05, tint, up=(0, 0, 1), caps=False)
    k.pop()
def bricks_arc(k, c, r, a0, a1, n, w, d, h, tint=STONE, axis='z'):
    '''둥글게 쌓은 돌'''
    for i in range(n):
        a = a0 + (a1 - a0) * (i + .5) / n; j = .9 + .2 * k.rng.random()
        if axis == 'z': k.box((c[0] + math.cos(a) * r, c[1] + math.sin(a) * r, c[2]), (h * j, w * .94, d), tint, RUB, R=rz(a), bev=.03, moss=.3)
        else: k.box((c[0] + math.cos(a) * r, c[1] + (k.rng.random() - .5) * .02, c[2] + math.sin(a) * r), (h * j, d, w * .94), tint, RUB, R=ry(-a), bev=.03, moss=.4)
def pave(k, x0, x1, z0, z1, y=.03, tint=STONE): k.quad((x0, y, z1), (x1, y, z1), (x1, y, z0), (x0, y, z0), tint, RUB, .5, moss=.35)
def rope(k, a, b, sag=.3, r=.010, tint=(.42, .32, .19), n=10): a, b = A(*a), A(*b); t = np.linspace(0, 1, n)[:, None]; k.tube(a * (1 - t) + b * t - A(0, 1, 0) * 4 * sag * t * (1 - t), r, 5, tint, STR)
def bunting(k, a, b, n, cols, sag=.35, s=.24):
    '''줄에 매단 세모 깃발'''
    a, b = A(*a), A(*b); rope(k, a, b, sag, .008, n=14); d = nrm(b - a); f = lambda t: a * (1 - t) + b * t - A(0, 1, 0) * 4 * sag * t * (1 - t)
    for i in range(n):
        t = (i + .5) / n; p, q = f(t - .32 / n), f(t + .32 / n); m = (p + q) / 2 - A(0, s, 0) + nrm(np.cross(d, [0, 1, 0])) * k.rng.normal() * .03; nn = nrm(np.cross(q - p, m - p))
        for sg in (1, -1): k.fix([p, q, m, (p + q) / 2 + nn * .012], np.tile(nn * sg, (4, 1)), [(0, 0), (s, 0), (s / 2, s), (s / 2, 0)], cols[i % len(cols)], CLO, [0, 3, 2, 3, 1, 2], 0., 0.)
def smith():
    k = Kit(11); W, D, H = 8.6, 5.8, 2.75; TL = (.235, .090, .066); x0, x1, z0, z1 = -W / 2, W / 2, -D / 2, D / 2; plinth(k, W, D, .16); y = .16; xm = -1.15
    wall(k, (x0, z1), (xm, z1), y, H, [(.95, .92, 0, 2.05, 'door', dict(step=0)), (2.28, .80, 1.02, .98, 'win', dict(box=0))], brace=0); wall(k, (x1, z1 - 2.1), (x1, z0), y, H, lay=PLA); wall(k, (x1, z0), (x0, z0), y, H); wall(k, (x0, z0), (x0, z1), y, H, [(2.9, .95, 1.0, 1.05, 'win', {})]); wall(k, (xm, z1), (xm, z0), y, H, rail=False, brace=0)
    for x, z in ((x0, z1), (x0, z0), (x1, z0), (x1, z1), (xm, z1), (1.70, z1), (x1, z1 - 2.1)): corner(k, x, z, y, H)
    k.beam((xm, y + H - .12, z1), (x1, y + H - .12, z1), .22, .26, WOOD); k.beam((x1, y + H - .12, z1), (x1, y + H - .12, z1 - 2.1), .22, .26, WOOD)
    for x, s in ((xm, 1), (1.70, -1), (1.70, 1), (x1, -1)): k.cbeam((x + s * .06, y + H - 1.0, z1), (x + s * .12, y + H - .36, z1), (x + s * .85, y + H - .22, z1), .13, .14)
    for i in range(4): zz = z0 + D * (i + .5) / 4; k.beam((x0, y + H - .02, zz), (x1, y + H - .02, zz), .15, .17, DARK, caps=False, moss=0)
    G = Gable(W, D, y + H, 2.55, .62, .80); G.build(k, TL)
    # 화덕: 막돌로 쌓고 굴뚝이 지붕을 뚫는다
    fx, fz = 2.55, z0 + .95; q = 1.05; k.box((fx, y + .40, fz), (2.1, .80, 1.5), STONE, RUB, bev=.04, moss=0); k.box((fx, y + .84, fz), (2.24, .12, 1.62), STONE, RUB, bev=.03, moss=0)
    for sg in (1, -1): k.box((fx + sg * .92, y + 1.28, fz - .12), (.26, .78, 1.2), STONE, RUB, bev=.03, moss=0)
    P = []; I = []; T = []; NN = []; hood = [(1.72, 1.06, -.12, .78), (1.80, .98, -.16, .66), (2.25, .56, -.30, .40), (2.72, .38, -.34, .32)]
    for (ya, wa, zc, da), (yb, wb, zd, db) in zip(hood, hood[1:]):
        for (ax, az, bx, bz) in ((-1, 1, 1, 1), (1, 1, 1, -1), (-1, -1, -1, 1)): a, b = (fx + ax * wa, y + ya, fz + zc + az * da), (fx + bx * wa, y + ya, fz + zc + bz * da); c, d = (fx + bx * wb, y + yb, fz + zd + bz * db), (fx + ax * wb, y + yb, fz + zd + az * db); k.quad(a, b, c, d, STONE, RUB, .4, moss=0, flip=False)
    k.beam((fx - 1.10, y + 1.70, fz + .68), (fx + 1.10, y + 1.70, fz + .68), .17, .17, DARK, moss=0); chimney(k, fx, fz - .34, y + 2.70, 6.35, .78, 2)
    k.lathe((fx, y + .90, fz - .02), [(0, .66), (.10, .60), (.17, .40), (.20, .16), (.21, 0)], 14, COAL, RUB, sq=.72, moss=0, wob=.3)
    for i in range(70): a, r = k.rng.random() * 6.28, .55 * k.rng.random() ** .6; g = max(0., 1.0 - r * 1.35) * (.6 + .5 * k.rng.random()); s = .05 + .06 * k.rng.random(); k.box((fx + math.cos(a) * r, y + .92 + .16 * (1 - r / .62), fz + math.sin(a) * r * .72), (s, s * .8, s), (1., .26 + .22 * g, .05) if g > .28 else COAL, FLAT if g > .28 else RUB, R=ry(a) @ rx(r * 9), bev=.012) if g <= .28 else k.fix(*emb(k, (fx + math.cos(a) * r, y + .95 + .17 * (1 - r / .62), fz + math.sin(a) * r * .72), s * .62), (1., .24 + .22 * g, .04), FLAT, EMBI, 0., 0., g)
    # 풀무
    k.push((fx - 1.62, y + .78, fz + .1), ry(PI / 2)); k.box((0, .16, 0), (.62, .04, .92), WOOD, BEAM, R=rx(-.16)); k.box((0, -.16, 0), (.62, .04, .92), WOOD, BEAM)
    for i in range(5): yy = -.12 + .056 * i; k.lathe((0, yy, .02 * i), [(0, .30), (.014, .345), (.028, .345), (.042, .30)], 4, (.20, .10, .055), CLO, R=ry(PI / 4), sq=1.0)
    k.lathe((0, -.10, .45), [(0, .07), (.4, .03)], 8, IRON, MET, R=rx(PI / 2)); k.beam((0, .22, -.40), (0, .55, -.95), .05, .05, WOOD); [k.beam((sx * .24, -.18, sz * .30), (sx * .27, -.78, sz * .34), .06, .06, WOOD) for sx in (1, -1) for sz in (1, -1)]; k.pop()
    # 모루와 받침
    ax_, az_ = .55, 1.0; k.lathe((ax_, y, az_), [(0, .34), (.05, .31), (.50, .285), (.53, .27), (.53, 0)], 14, (.27, .19, .125), DECK, wob=.12); [k.lathe((ax_, y + h, az_), [(0, .312), (.0, .322), (.035, .322), (.035, .31)], 14, IRON, MET) for h in (.12, .40)]
    k.box((ax_, y + .575, az_), (.36, .09, .30), IRON, MET, bev=.02); k.box((ax_, y + .68, az_), (.20, .16, .16), IRON, MET, bev=.03); k.box((ax_ + .02, y + .805, az_), (.60, .12, .19), (.20, .20, .215), MET, bev=.014); k.lathe((ax_ - .28, y + .81, az_), [(0, .075), (.12, .062), (.25, .030), (.31, .004)], 10, (.18, .18, .19), MET, R=rz(PI / 2))  # 달군 쇠와 망치는 대장장이가 들고 있다
    # 물통, 숯 상자, 숫돌, 무기 걸이
    barrel(k, (3.62, y, 1.6), .72, .34); k.lathe((3.62, y + .60, 1.6), [(0, .285), (.003, 0)], 16, (.035, .055, .06), MET); crate(k, (1.0, y, z0 + .55), (.85, .5, .6), yaw=.05, open_=balls(COAL, .075, 26))
    k.push((-.35, y, 1.95), ry(.5)); k.lathe((0, .62, 0), [(-.06, 0), (-.06, .33), (-.05, .345), (.05, .345), (.06, .33), (.06, 0)], 26, (.40, .39, .37), TILE, R=rz(PI / 2)); k.tube([(-.32, .62, 0), (.36, .62, 0)], .022, 7, IRON, MET); k.tube([(.36, .62, 0), (.37, .46, 0), (.47, .46, 0)], .016, 6, IRON, MET)
    for sx in (1, -1): k.beam((sx * .20, .68, 0), (sx * .24, 0, .34), .06, .07, WOOD); k.beam((sx * .20, .68, 0), (sx * .24, 0, -.34), .06, .07, WOOD)
    k.box((0, .24, 0), (.34, .16, .62), DARK, BEAM, bev=.01); k.pop()
    def sword(kk, L, col=(.55, .56, .58)): kk.beam((0, 0, 0), (0, L, 0), .062, .012, col, MET, up=(0, 0, 1), bev=.0055); kk.box((0, -.01, 0), (.20, .03, .035), GOLD, MET, bev=.008); kk.beam((0, -.02, 0), (0, -.17, 0), .028, .028, (.20, .10, .06), CLO, up=(0, 0, 1)); kk.lathe((0, -.21, 0), [(0, 0), (.01, .022), (.03, .022), (.04, 0)], 8, GOLD, MET)
    def axe(kk): kk.beam((0, -.35, 0), (0, .62, 0), .034, .034, WOOD, up=(0, 0, 1)); kk.box((.10, .50, 0), (.20, .20, .030), (.45, .46, .48), MET, bev=.012); kk.box((-.06, .50, 0), (.10, .09, .05), IRON, MET, bev=.01)
    def ham(kk): kk.beam((0, -.38, 0), (0, .58, 0), .036, .036, WOOD, up=(0, 0, 1)); kk.box((0, .54, 0), (.32, .16, .16), IRON, MET, bev=.025); [kk.box((s * .165, .54, 0), (.02, .18, .18), GOLD, MET, bev=.006) for s in (1, -1)]
    k.push((xm + .13, y + 1.35, .2), ry(PI / 2)); k.box((0, .38, -.02), (2.5, .09, .06), WOOD); k.box((0, -.38, -.02), (2.5, .09, .06), WOOD)
    for i, f in enumerate((lambda: sword(k, .86), lambda: ham(k), lambda: sword(k, .70, (.62, .50, .30)), lambda: axe(k), lambda: sword(k, .95))): k.push((-1.0 + i * .5, -.16 if i % 2 == 0 else 0, .05), rz((-1) ** i * .05)); f(); k.pop()
    k.pop(); k.push((x1 - .13, y + 1.6, -.2), ry(-PI / 2)); k.box((0, .15, -.02), (1.6, .07, .05), WOOD)
    for i in range(6): x = -.66 + i * .265; k.tube([(x, .15, .02), (x, .11, .06), (x, .08, .04)], .007, 5, IRON, MET); L = .30 + .16 * k.rng.random(); k.beam((x, .08, .05), (x, .08 - L, .05), .022, .018, (IRON, WOOD)[i % 2], (MET, BEAM)[i % 2], up=(0, 0, 1)); k.box((x, .07 - L, .05), (.10, .05, .03) if i % 2 else (.03, .10, .03), IRON, MET, bev=.008)
    k.pop()
    for i in range(4): k.tube([(-.70 + .02 * i, y + H - .16, z1 - .5 + i * .16), (-.70 + .02 * i, y + H - .52, z1 - .5 + i * .16)], .006, 5, IRON, MET); k.tube([(-.70 + .02 * i + .055 * math.sin(a), y + H - .575 + .06 * math.cos(a), z1 - .5 + i * .16) for a in np.linspace(.5, 5.8, 10)], .011, 6, (.20, .20, .21), MET)
    lantern(k, (1.70, y + H - .82, z1 + .30), 1.05, .22); k.tube([(1.70, y + H - .12, z1 + .05), (1.70, y + H - .10, z1 + .34)], .012, 6, IRON, MET)
    def draw(kk): kk.push((0, 0, .03)); kk.beam((-.16, -.13, 0), (.10, .10, 0), .035, .02, (.72, .50, .22), MET, up=(0, 0, 1)); kk.push((.12, .12, 0), rz(.72 + PI / 2)); kk.box((0, 0, 0), (.24, .12, .03), (.72, .50, .22), MET, bev=.012); kk.pop(); kk.push((.05, -.12, 0)); kk.box((0, 0, 0), (.26, .06, .03), GOLD, MET, bev=.01); kk.box((0, -.05, 0), (.12, .06, .03), GOLD, MET, bev=.01); kk.pop(); kk.pop()
    sign(k, (xm, y + H - .75, z1 + .13), np.eye(3), 1.0, .62, draw=draw); pave(k, xm, x1 + .9, z1 - .1, z1 + 1.6)
    crate(k, (x1 + .75, 0, -.9), (.8, .6, .7), yaw=.2); crate(k, (x1 + .80, .6, -.86), (.55, .45, .5), yaw=-.25); barrel(k, (x1 + .72, 0, .25)); [k.beam((x0 - .32 - .13 * (i % 3), .10 + .20 * (i // 3), -2.0), (x0 - .32 - .13 * (i % 3) - .02, .10 + .20 * (i // 3), -.6), .16, .16, (.28, .20, .13), BEAM, bev=.05) for i in range(9)]
    return k
_g = (1 + 5 ** .5) / 2; _t = np.array([[-1, _g, 0], [1, _g, 0], [-1, -_g, 0], [1, -_g, 0], [0, -1, _g], [0, 1, _g], [0, -1, -_g], [0, 1, -_g], [_g, 0, -1], [_g, 0, 1], [-_g, 0, -1], [-_g, 0, 1]]) / (1 + _g * _g) ** .5
EMBI = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1]
def emb(k, c, s):
    '''숯덩이 하나: 울퉁불퉁하고 조금 납작하다. 붉게 타는 틈은 그릴 때 만든다(house.js)'''
    q = _t * (.72 + .56 * k.rng.random((12, 1))) * (1.25, .82, .95) @ rx(k.rng.normal() * .5) @ ry(k.rng.random() * 6); return A(*c) + q * s, q / np.linalg.norm(q, axis=1, keepdims=True), np.zeros((12, 2))

# ---------------------------------------------------------------- 지붕 종류
def cone(k, y0, R, H, tint, p=1.35, n=None, ex=.21, w=.24, moss=.3, wood=DARK, fin=True, c=(0, 0, 0), sag=.0):
    """둥근 집의 고깔 지붕"""
    t = np.linspace(0, 1, 80); rr = R * t; y = y0 + H * (1 - t) ** p; l = np.r_[0, np.cumsum(np.hypot(np.diff(rr), np.diff(y)))]; L = l[-1]; rows = int((L - .10) / ex); k.push(c)
    def F(a, t_): return A(math.cos(a) * R * t_, y0 + H * max(0, 1 - t_) ** p, math.sin(a) * R * t_)
    def cols(j): t_ = float(np.interp(L - (j + .45) * ex, l, t)); return max(5, int(2 * PI * R * t_ / w))
    def f(u, j):
        t_ = float(np.interp(L - (j + .45) * ex, l, t)); a = u * 2 * PI; pt = F(a, t_); d = nrm(F(a, min(1, t_ + .01)) - F(a, max(0, t_ - .01))); sd = A(-math.sin(a), 0, math.cos(a)); n = nrm(np.cross(sd, d)); n = n if n[1] > 0 else -n; return pt, n, d, sd, 2 * PI * R * t_ / cols(j) / w * 1.04
    k.tiles(f, rows, cols, tint, w, ex, moss=moss); m = 26
    for i in range(6): t0, t1 = i / 6, (i + 1) / 6; k.lathe((0, 0, 0), [(F(0, t1)[1] - .06, R * t1 - .02), (F(0, t0)[1] - .06, max(.0, R * t0 - .02))], m, np.array(wood) * 1.2, SIDE, moss=0)
    for i in range(m): a = i / m * 2 * PI; q = A(math.cos(a), 0, math.sin(a)); k.beam(F(a, .62) - A(0, .12, 0), F(a, .985) - A(0, .12, 0), .07, .10, wood, moss=0)
    k.lathe((0, 0, 0), [(F(0, 1)[1] - .13, R * .985), (F(0, 1)[1] + .0, R * .995), (F(0, 1)[1], R * .95)], 40, wood, BEAM)
    if fin: k.lathe((0, y0 + H - .16, 0), [(0, .24), (.10, .20), (.18, .10), (.26, .075), (.30, .15), (.40, .17), (.50, .12), (.58, .04), (.95, .022), (1.02, 0)], 14, GOLD, MET)
    k.pop(); return F
def thatch(k, W, D, y0, rise, ox=.55, oz=.8, th=.34, tint=(.50, .375, .19), c=(0, 0, 0)):
    """볏짚 지붕: 두툼하고 끝이 둥글다"""
    G = Gable(W, D, y0, rise, ox, oz, 1.22, .12, .16); G.sag = .14; k.push(c); nt, nx = 16, max(10, int(G.X * 5)); r = k.rng; hump = r.normal(size=(2, nx + 1, nt + 1)) * .022
    for si, sg in enumerate((1, -1)):
        P = []; N = []; T = []; C = []; I = []
        for i in range(nx + 1):
            x = -G.X + 2 * G.X * i / nx; e = min(1., (G.X - abs(x)) / .22)
            for j in range(nt + 1):
                t = j / nt * 1.02; p, n, d, sd = G.fr(x, min(1, t), sg); p = p + d * max(0, t - 1) * G.S; q = th * (math.sqrt(max(0, 1 - (1 - e) ** 2)) * .85 + .15) * (1 if t < .93 else math.sqrt(max(0, 1 - ((t - .93) / .09) ** 2)) * .9 + .1); lay = .035 * (1 - ((t * 5) % 1)) ** 2; pp = p + n * (q + hump[si, i, j] + lay); n2 = nrm(n + d * max(0, (t - .90) / .12) * 1.4 + sd * math.copysign(max(0, 1 - e), x) * 1.6); P.append(pp); N.append(n2); T.append((x, -t * G.L)); C.append(np.array(tint) * (1.08 - .30 * (1 - (t * 5) % 1) ** 6) * (1 + r.normal() * .05))
        for i in range(nx):
            for j in range(nt): a = i * (nt + 1) + j; I += [a, a + 1, a + nt + 1, a + 1, a + nt + 2, a + nt + 1]
        k.fix(P, N, T, np.array(C), STR, I, 0., .75)
        for e_ in (1, -1):  # 옆면
            P = []; N = []; T = []
            for j in range(nt + 1): t = min(1, j / nt); p, n, d, sd = G.fr(e_ * (G.X - .01), t, sg); P += [p - n * .03, p + n * (th * .17)]; N += [A(e_, 0, 0)] * 2; T += [(t * G.L, 0), (t * G.L, .1)]
            k.fix(P, N, T, np.array(tint) * .75, STR, [v for j in range(nt) for a in (j * 2,) for v in (a, a + 1, a + 2, a + 1, a + 3, a + 2)], 0., 0.)
        Q = []; T = []; NN = []
        for i in range(nx + 1):
            x = -G.X + 2 * G.X * i / nx
            for j in range(5): p, n, d, sd = G.fr(x, j / 4, sg); Q.append(p - n * .03); NN.append(-n); T.append((x, j / 4 * G.L))
        k.fix(Q, NN, T, np.array(DARK) * 1.3, SIDE, [v for i in range(nx) for j in range(4) for a in (i * 5 + j,) for v in (a, a + 1, a + 5, a + 1, a + 6, a + 5)], 0., 0.); tw = (D / 2 - .1) / G.S
        for i in range(int(2 * G.X / .6) + 1): x = -G.X + .14 + (2 * G.X - .28) * i / int(2 * G.X / .6); k.beam(G.F(x, tw * .92, sg, -.09), G.F(x, .96, sg, -.09), .08, .10, DARK, moss=0)
        for ex_ in (1, -1): Q = [G.F(ex_ * (G.X - .06), t, sg, -.10) for t in np.linspace(0, 1, 7)]; [k.beam(Q[i], Q[i + 1], .07, .20, WOOD, caps=i in (0, 5)) for i in range(6)]
    # 용마루: 엮은 짚단과 물결무늬
    m = 18; Q = [G.F(-G.X * 1.0 + 2 * G.X * i / m, 0, 1, th * .93) for i in range(m + 1)]; k.tube([Q[0] - A(.04, .03, 0)] + Q + [Q[-1] + A(.04, -.03, 0)], [.05] + [.17] * (m + 1) + [.05], 12, np.array(tint) * .86, STR, moss=.6)
    for i in range(int(2 * G.X / .34)): x = -G.X + .17 + i * .34; p = G.F(x, 0, 1, th * .93); k.tube([p + A(0, .19 * math.cos(a), .19 * math.sin(a)) for a in np.linspace(-1.9, 1.9, 9)], .018, 5, (.33, .23, .12), STR)
    for sg in (1, -1):
        for tq in (.13, .23): k.tube([(lambda q: q[0] + q[1] * (th + .045))(G.fr(-G.X * .94 + 1.88 * G.X * i / 40, tq + .028 * (1 if i % 2 else -1), sg)) for i in range(41)], .020, 5, (.33, .23, .12), STR)
    for ex_ in (1, -1):
        x = ex_ * W / 2; n = 12
        for i in range(n):
            z0, z1 = -D / 2 + D * i / n, -D / 2 + D * (i + 1) / n; h0, h1 = [G.F(x, abs(z) / G.S, 1 if z >= 0 else -1, -.02)[1] for z in (z0, z1)]; k.quad((x, y0 - .05, z0), (x, y0 - .05, z1), (x, h1, z1), (x, h0, z0), WALL, PLA, .4, uv=(z0 + 9, 1.2), flip=ex_ > 0)
        H = G.yr - y0 - .22; k.beam((x + ex_ * .015, y0 + .02, -D / 2), (x + ex_ * .015, y0 + .02, D / 2), .19, .20, WOOD); k.beam((x + ex_ * .012, y0, 0), (x + ex_ * .012, y0 + H, 0), .15, .15, WOOD, up=(1, 0, 0), caps=False); [k.cbeam((x + ex_ * .008, y0 + .12, sg * D * .34), (x + ex_ * .008, y0 + H * .55, sg * D * .30), (x + ex_ * .008, y0 + H * .78, sg * .06), .12, .13, WOOD, 6) for sg in (1, -1)]
    k.pop(); return G
def steps(k, w, n, h, d, z0, tint=STONE, x=0.):
    for i in range(n): k.box((x, h * (n - i) / n - h / n / 2 - .06, z0 + d * (i + .5)), (w + i * .14, h / n + .12, d + .04), tint, RUB, bev=.025, moss=.4)
def dormer(k, x, G, t, w=1.5, h=1.25, sg=1, tint=(.2, .1, .1), wood=WOOD, tk={}):
    """지붕에 난 작은 창"""
    p = G.F(x, t, sg); k.push(p, ry(0 if sg > 0 else PI)); dp = 2.2; b = -.35
    k.push((0, b, 0)); wall(k, (-w / 2, 0), (w / 2, 0), 0, h - b, [(w / 2, w * .50, .62, .72, 'win', dict(sh=None, box=0, **tk))], sp=9, brace=0); [corner(k, sx * w / 2, 0, 0, h - b, .14, wood) for sx in (1, -1)]; k.quad((w / 2, 0, 0), (w / 2, 0, -dp), (w / 2, h - b, -dp), (w / 2, h - b, 0), WALL, PLA, .5); k.quad((-w / 2, 0, -dp), (-w / 2, 0, 0), (-w / 2, h - b, 0), (-w / 2, h - b, -dp), WALL, PLA, .5); k.pop()
    k.push((0, 0, -dp / 2 + .12), ry(PI / 2)); g = Gable(dp, w, h, .82, .30, .30, 1.15, .02, .05); g.build(k, tint, wood, .22, .19, deco=0, rid=.10); k.pop(); k.pop()
# ---------------------------------------------------------------- 촌장 마루의 큰 집
def elder():
    k = Kit(21); TL = (.052, .150, .140); W, D, H = 7.4, 8.6, 3.3; y = .55; k.push((0, 0, -.6)); plinth(k, W + 6.6, 5.6, y, .10); plinth(k, W, D, y); x0, x1, z0, z1 = -W / 2, W / 2, -D / 2, D / 2
    ww = dict(sh=(.33, .13, .10)); wall(k, (x0, z1), (x1, z1), y, H, [(W / 2, 1.9, 0, 2.45, 'door', dict(step=0, col=(.26, .13, .07))), (1.35, .95, 1.0, 1.25, 'win', ww), (W - 1.35, .95, 1.0, 1.25, 'win', ww)], brace=0); wall(k, (x1, z0), (x0, z0), y, H); wall(k, (x1, z1), (x1, 2.8), y, H, brace=0); wall(k, (x0, 2.8), (x0, z1), y, H, brace=0); [corner(k, x, z, y, H, .28) for x in (x0, x1) for z in (z0, z1)]
    k.beam((0, y + .02, z1 - .10), (0, y + 2.4, z1 - .10), .10, .06, DARK, up=(0, 0, 1))
    k.push((0, 0, 0), ry(PI / 2)); G = Gable(D, W, y + H, 4.1, .95, .95, 1.36, .16, .30); G.build(k, TL, w=.27, ex=.225, rid=.17); k.pop()
    # 앞 박공의 큰 문양과 창
    k.lathe((0, y + H + 1.25, z1 + .02), [(0, .86), (.10, .90), (.14, .84), (.14, .74), (.05, .72)], 36, WOOD, BEAM, R=rx(PI / 2)); k.lathe((0, y + H + 1.25, z1 + .06), [(0, .74), (.01, 0)], 30, (.10, .12, .16), FLAT, R=rx(PI / 2)); emblem(k, (0, y + H + 1.25, z1 + .09), .70)
    # 양쪽 날개채
    WW, DD, h2 = W + 6.4, 5.4, 2.65; a, b = WW / 2, DD / 2; ops = dict(sh=(.33, .13, .10))
    for sg in (1, -1):
        xa, xb = (x1, a) if sg > 0 else (-a, x0); wall(k, (xa, b), (xb, b), y, h2, [((xb - xa) / 2, 1.15, .95, 1.10, 'win', ops)], brace=0); wall(k, (xb, -b), (xa, -b), y, h2, [((xb - xa) / 2, .9, 1.0, 1.0, 'win', dict(box=0, **ops))]); s_ = [(a, b), (a, -b)] if sg > 0 else [(-a, -b), (-a, b)]; wall(k, s_[0], s_[1], y, h2, [(DD / 2, 1.0, .95, 1.1, 'win', ops)]); [corner(k, sg * a, z, y, h2, .25) for z in (b, -b)]
    G2 = Gable(WW, DD, y + h2, 2.35, .7, .8, 1.32, .06, .24); G2.build(k, np.array(TL) * 1.06, w=.27, ex=.225, rid=.15, skip=lambda x, t, sg: abs(x) < W / 2 - .1); [chimney(k, sg * 5.3, -1.2, 3.4, 6.5, .66, 1) for sg in (1,)]
    # 현관
    k.box((0, .27, z1 + 1.35), (4.6, .55, 2.7), STONE, RUB, bev=.03, moss=.2); steps(k, 3.4, 3, .55, .36, z1 + 2.7)
    for sx in (1, -1):
        for z in (z1 + .25, z1 + 2.35): k.beam((sx * 1.95, y, z), (sx * 1.95, y + 2.62, z), .23, .23, WOOD, up=(0, 0, 1), bev=.03); k.box((sx * 1.95, y + .09, z), (.36, .18, .36), STONE, RUB, bev=.03)
        k.beam((sx * 1.95, y + 2.66, z1), (sx * 1.95, y + 2.66, z1 + 2.75), .20, .22, WOOD); k.cbeam((sx * 1.90, y + 1.85, z1 + 2.35), (sx * 1.86, y + 2.45, z1 + 2.35), (sx * 1.05, y + 2.62, z1 + 2.35), .13, .15); k.beam((sx * 1.95, y + .85, z1 + .3), (sx * 1.95, y + .85, z1 + 2.3), .09, .09, WOOD); [k.beam((sx * 1.95, y + .1, z1 + .55 + i * .30), (sx * 1.95, y + .82, z1 + .55 + i * .30), .055, .055, WOOD, up=(0, 0, 1)) for i in range(6)]
        lantern(k, (sx * 1.95, y + 1.55, z1 + 2.72), 1.1); k.tube([(sx * 1.95, y + 2.1, z1 + 2.45), (sx * 1.95, y + 2.12, z1 + 2.72), (sx * 1.95, y + 1.94, z1 + 2.72)], .012, 6, IRON, MET); pot(k, (sx * 1.45, y, z1 + .45), .24, .34); pot(k, (sx * 2.65, 0, z1 + 2.9), .30, .40, kind=1)
        # 드리운 깃발
        for s2 in (1, -1):
            P = []; T = []; I = []
            for i in range(9): t = i / 8; [(P.append((sx * 3.02 + u * .34, y + 3.05 - 2.05 * t - (.16 * (1 - abs(u)) if i == 8 else 0), z1 + .20 + .035 * math.sin(t * 5 + u) + .006 * s2)), T.append((u * .34, t * 2))) for u in (-1, 0, 1)]
            for i in range(8): q = i * 3; I += [q, q + 1, q + 3, q + 1, q + 4, q + 3, q + 1, q + 2, q + 4, q + 2, q + 5, q + 4]
            k.fix(P, np.tile(A(0, 0, s2), (len(P), 1)), T, (.50, .10, .085), CLO, I, 0., 0.)
        k.beam((sx * 3.02 - .44, y + 3.08, z1 + .20), (sx * 3.02 + .44, y + 3.08, z1 + .20), .04, .04, GOLD, MET); emblem(k, (sx * 3.02, y + 2.35, z1 + .235), .23, tint=((.92, .74, .40),) * 4, th=.004)
    k.beam((-2.15, y + 2.66, z1 + 2.35), (2.15, y + 2.66, z1 + 2.35), .20, .24, WOOD); k.push((0, 0, z1 + 1.30), ry(PI / 2)); g = Gable(2.75, 3.95, y + 2.78, 1.45, .32, .42, 1.25, .03, .10); g.build(k, np.array(TL) * 1.1, w=.25, ex=.21, rid=.12, gab=False); k.pop()
    k.beam((0, y + 2.75, z1 + 2.38), (0, y + 3.9, z1 + 2.38), .12, .12, WOOD, up=(0, 0, 1)); k.pop(); return k
# ---------------------------------------------------------------- 방울의 잡화점
def shop():
    k = Kit(31); TL = (.055, .165, .215); W, D, H = 6.6, 5.0, 2.65; x0, x1, z0, z1 = -W / 2, W / 2, -D / 2, D / 2; y = .16; plinth(k, W, D, y); sh = dict(sh=(.62, .40, .12))
    # 아래층: 앞이 트인 가게
    wall(k, (x0, z1), (x0 + 1.55, z1), y, H, [(.80, .92, 0, 2.05, 'door', dict(step=0, col=(.13, .22, .20)))], brace=0); wall(k, (x1 - .5, z1), (x1, z1), y, H, brace=0); wall(k, (x1, z1), (x1, z0), y, H, [(D / 2, 1.0, 1.0, 1.05, 'win', sh)]); wall(k, (x1, z0), (x0, z0), y, H); wall(k, (x0, z0), (x0, z1), y, H, [(D / 2, 1.0, 1.0, 1.05, 'win', sh)]); [corner(k, x, z, y, H, .25) for x in (x0, x1) for z in (z0, z1)]; [corner(k, x, z1, y, H, .20) for x in (x0 + 1.58, x1 - .5)]
    xa, xb = x0 + 1.68, x1 - .6; k.box(((xa + xb) / 2, y + .42, z1 - .10), (xb - xa, .84, .10), WOOD, SIDE, bev=.01); k.box(((xa + xb) / 2, y + .88, z1 + .06), (xb - xa + .1, .07, .62), (.34, .21, .12), BEAM, bev=.018)
    for i in range(4): zz = z0 + D * (i + .5) / 4; k.beam((x0, y + H - .02, zz), (x1, y + H - .02, zz), .15, .17, DARK, caps=False, moss=0)
    k.quad((x0, y + H + .05, z1), (x1, y + H + .05, z1), (x1, y + H + .05, z0), (x0, y + H + .05, z0), WOOD, SIDE, .6, flip=True)
    # 안쪽 선반과 병
    cols = [(.70, .16, .12), (.16, .42, .20), (.72, .48, .10), (.18, .30, .62), (.55, .22, .50), (.80, .78, .70)]
    for j in range(4):
        yy = y + .55 + j * .52; k.box((.55, yy, z0 + .32), (4.3, .045, .40), WOOD, BEAM)
        if j < 4:
            for i in range(13):
                x = -1.45 + i * .335 + k.rng.normal() * .02
                if k.rng.random() < .12: continue
                q = k.rng.integers(0, 4); c = cols[k.rng.integers(0, 6)]; r = .075 + .03 * k.rng.random()
                if q == 0: k.lathe((x, yy + .02, z0 + .32), [(0, 0), (0, r), (.16, r), (.21, r * .4), (.27, r * .36), (.27, 0)], 10, c, TILE, moss=0)
                elif q == 1: k.lathe((x, yy + .02, z0 + .32), [(0, 0), (0, r * .9), (.10, r * 1.25), (.19, r * .8), (.20, r * .95), (.23, 0)], 10, c, TILE, moss=0)
                elif q == 2: k.box((x, yy + .12, z0 + .32), (.17, .20, .20), WOOD, BEAM)
                else: k.lathe((x, yy + .02, z0 + .32), [(0, 0), (0, r * 1.1), (.22, r * 1.1), (.23, 0)], 10, (.60, .50, .34), CLO, moss=0); k.lathe((x, yy + .09, z0 + .32), [(0, r * 1.12), (.03, r * 1.12)], 10, (.60, .14, .12), CLO, moss=0)
    # 계산대 위 물건
    zc = z1 + .10; crate(k, (xa + .42, y + .915, zc), (.62, .16, .42), yaw=.03, open_=balls((.72, .09, .05), .070, 17)); crate(k, (xa + 1.12, y + .915, zc), (.56, .16, .42), yaw=-.03, open_=balls((.80, .42, .06), .065, 17)); k.lathe((xa + 1.70, y + .915, zc), [(0, .13), (.02, .15), (.05, .05), (.16, .04), (.18, .18), (.22, .20), (.22, .17), (.19, .0)], 16, GOLD, MET); [k.lathe((xa + 2.05 + i * .17, y + .915, zc + .04 * (-1) ** i), [(0, 0), (0, .055), (.11, .055), (.15, .024), (.19, .024), (.19, 0)], 10, cols[i], TILE, moss=0) for i in range(5)]
    k.lathe((xb - .34, y + .915, zc), [(0, .10), (.015, .11), (.05, .10), (.10, .05), (.13, .03), (.145, .035), (.16, 0)], 16, GOLD, MET)  # 방울
    awning(k, xa - .15, xb + .15, y + 2.36, z1 + .06, y + 1.98, z1 + 1.55, (.66, .16, .13), (.82, .74, .58), 9, posts=True)
    # 위층은 앞으로 조금 나온다
    y2 = y + H + .10; o = .38; H2 = 2.05; zb = z1 + o; k.box((0, y2 - .06, (z0 + zb) / 2), (W + .22, .20, zb - z0 + .14), WOOD, BEAM, bev=.02); [k.beam((x, y2 - .22, z1 - .1), (x, y2 - .22, zb + .10), .14, .16, DARK) for x in np.linspace(x0 + .1, x1 - .1, 8)]
    wall(k, (x0, zb), (x1, zb), y2, H2, [(1.35, .95, .72, 1.05, 'win', sh), (W / 2, .95, .72, 1.05, 'win', sh), (W - 1.35, .95, .72, 1.05, 'win', sh)], brace=0, mid=.52); wall(k, (x1, zb), (x1, z0), y2, H2, [(1.6, .85, .72, 1.0, 'win', dict(box=0, **sh))], mid=.52); wall(k, (x1, z0), (x0, z0), y2, H2, mid=.52); wall(k, (x0, z0), (x0, zb), y2, H2, [(D - .9, .85, .72, 1.0, 'win', dict(box=0, **sh))], mid=.52); [corner(k, x, z, y2, H2, .24) for x in (x0, x1) for z in (z0, zb)]
    k.push((0, 0, o / 2)); G = Gable(W, D + o, y2 + H2, 2.75, .58, .72, 1.34, .08, .24); G.build(k, TL); dormer(k, -1.45, G, .56, 1.45, 1.15, 1, np.array(TL) * 1.08); dormer(k, 1.45, G, .56, 1.45, 1.15, 1, np.array(TL) * 1.08); k.pop(); chimney(k, 2.3, -1.3, y2 + H2 + .6, 8.35, .60, 1)
    def draw(kk): kk.lathe((0, -.16, .03), [(0, .17), (.03, .19), (.08, .165), (.18, .10), (.25, .06), (.29, .07), (.32, 0)], 18, GOLD, MET, sq=.35); kk.lathe((0, -.19, .05), [(0, 0), (.0, .035), (.05, .035), (.05, 0)], 10, GOLD, MET)
    sign(k, (x0 + .05, y + 2.30, zb + .02), np.eye(3), 1.05, .66, tint=(.12, .20, .20), draw=draw); lantern(k, (x0 + 1.62, y + 1.72, z1 + .34), .95); k.tube([(x0 + 1.62, y + 2.24, z1 + .08), (x0 + 1.62, y + 2.24, z1 + .34), (x0 + 1.62, y + 2.06, z1 + .34)], .011, 6, IRON, MET)
    # 가게 앞 물건들
    crate(k, (xb + .55, 0, z1 + .75), (.75, .42, .6), yaw=-.12, open_=balls((.30, .42, .08), .10, 13)); crate(k, (xb + .62, 0, z1 + 1.55), (.7, .34, .55), yaw=.15, open_=balls((.78, .34, .05), .085, 15)); barrel(k, (x1 + .60, 0, -.3)); barrel(k, (x1 + .66, 0, -1.05), .78, .28); [k.lathe((x0 - .45, .0, 1.2 - i * .62), [(0, 0), (.02, .24), (.16, .30), (.42, .26), (.56, .13), (.60, .10), (.68, .15), (.70, 0)], 14, (.52, .43, .29), CLO, wob=.18) for i in range(3)]; pot(k, (x0 + .10, 0, z1 + .55), .20, .28); pave(k, x0, x1 + .9, z1 - .1, z1 + 1.75)
    # 말린 약초 다발
    for i in range(5): x = xa + .35 + i * .62; k.leaves((x, y + H - .42, z1 - .30), (.07, .17, .07), 46, ((.12, .20, .05), (.36, .30, .10), (.22, .14, .26))[i % 3], size=.085); k.tube([(x, y + H - .1, z1 - .3), (x, y + H - .28, z1 - .3)], .006, 4, (.4, .3, .18), STR)
    return k
# ---------------------------------------------------------------- 보글의 주방
def cook():
    k = Kit(41); TL = (.43, .150, .058); W, D, H = 6.0, 4.6, 2.6; x0, x1, z0, z1 = -W / 2, W / 2, -D / 2, D / 2; y = .16; k.push((0, 0, -3.1)); plinth(k, W, D, y); sh = dict(sh=(.14, .26, .16)); wall(k, (x0, z1), (x1, z1), y, H, [(1.1, .95, 0, 2.05, 'door', dict(step=0, col=(.34, .15, .07))), (3.9, 1.9, .95, 1.10, 'win', dict(grid=(4, 2), **sh))], brace=0); wall(k, (x1, z1), (x1, z0), y, H, [(D / 2, 1., .95, 1.05, 'win', sh)]); wall(k, (x1, z0), (x0, z0), y, H); wall(k, (x0, z0), (x0, z1), y, H, [(D / 2, 1., .95, 1.05, 'win', sh)]); [corner(k, x, z, y, H) for x in (x0, x1) for z in (z0, z1)]; G = Gable(W, D, y + H, 2.35, .55, .75, 1.32, .08, .22); G.build(k, TL); dormer(k, .2, G, .58, 1.4, 1.05, 1, np.array(TL) * 1.08)
    k.box((x1 + .62, 1.1, -.4), (1.25, 2.2, 1.7), STONE, RUB, bev=.05); k.box((x1 + .62, 2.27, -.4), (1.0, .4, 1.35), STONE, RUB, bev=.05); chimney(k, x1 + .62, -.4, 2.3, 6.2, .72, 2); k.pop()
    # 지붕 아래 부뚜막
    X, Z0, Z1, h = 2.75, -.35, 3.1, 2.55; zc = (Z0 + Z1) / 2; pave(k, -X - .45, X + .45, Z0 - .4, Z1 + .5, y=.06)
    for x in (-X, 0, X):
        for z in (Z0, Z1): k.box((x, .10, z), (.36, .24, .36), STONE, RUB, bev=.03); k.beam((x, .2, z), (x, h, z), .19, .19, WOOD, up=(0, 0, 1), bev=.025)
    for z in (Z0, Z1): k.beam((-X - .3, h, z), (X + .3, h, z), .20, .22, WOOD); [k.cbeam((x + s * .06, h - .8, z), (x + s * .10, h - .25, z), (x + s * .75, h - .08, z), .11, .12) for x, s in ((-X, 1), (0, -1), (0, 1), (X, -1))]
    for x in (-X, 0, X): k.beam((x, h + .02, Z0 - .2), (x, h + .02, Z1 + .2), .16, .18, WOOD)
    k.push((0, 0, zc)); g = Gable(2 * X, Z1 - Z0, h + .10, 1.65, .55, .65, 1.25, .06, .16); g.build(k, np.array(TL) * 1.06, gab=False, rid=.12); [k.beam((sx * (X - .02), h + .1, 0), (sx * (X - .02), h + 1.62, 0), .13, .13, WOOD, up=(1, 0, 0)) for sx in (1, -1)]; k.pop()
    # 큰 솥
    sx, sz = 1.1, .75; [bricks_arc(k, (sx, .13 + .19 * j, sz), .74, .75 + j * .12, 5.53 + j * .12, 10, .42, .19, .34, axis='y') for j in range(4)]; k.lathe((sx, .72, sz), [(0, .30), (.04, .50), (.16, .72), (.34, .82), (.50, .80), (.56, .76), (.60, .80), (.63, .80), (.63, .74), (.56, .71), (.40, .73), (.34, .74)], 28, (.085, .085, .092), MET); k.lathe((sx, 1.17, sz), [(0, .74), (.012, .5), (.018, 0)], 26, (.60, .20, .055), FLAT); [k.tube([(sx + s * .80, 1.24, sz - .10), (sx + s * .94, 1.20, sz), (sx + s * .80, 1.24, sz + .10)], .022, 7, IRON, MET) for s in (1, -1)]
    for i in range(26): a, r = k.rng.random() * 6.28, .60 * k.rng.random() ** .5; c = [(.80, .30, .06), (.86, .74, .42), (.20, .40, .08), (.72, .10, .06)][i % 4]; s = .035 + .03 * k.rng.random(); k.lathe((sx + math.cos(a) * r, 1.175, sz + math.sin(a) * r), [(0, s), (s * .6, s * .75), (s * .9, 0)], 7, c, TILE, moss=0)
    for i in range(30): a, r = k.rng.random() * 6.28, .5 * k.rng.random() ** .5; k.fix(*emb(k, (sx + math.cos(a) * r, .12 + .05 * k.rng.random(), sz + math.sin(a) * r), .055), (1., .30 + .15 * k.rng.random(), .05), FLAT, EMBI, 0., 0., .8 + .2 * k.rng.random())
    for i in range(6): a = i * 1.047 + .3; k.beam((sx + math.cos(a) * .15, .20, sz + math.sin(a) * .15), (sx + math.cos(a) * .95, .07, sz + math.sin(a) * .95), .10, .10, (.10, .065, .045), BEAM, bev=.03)
    k.box((sx, .25, -.40), (1.35, .38, .60), STONE, RUB, bev=.04)  # 요리사가 딛고 서는 디딤돌
    # 조리대와 재료
    table(k, (-1.35, .06, -.02), 2.1, .72, .86); T = .925; k.box((-1.85, T + .02, .02), (.50, .035, .34), (.45, .30, .17), BEAM, R=ry(.12)); k.lathe((-1.92, T + .04, .02), [(0, 0), (0, .03), (.02, .034), (.30, .010), (.30, 0)], 8, (.80, .32, .05), TILE, R=ry(.5) @ rz(PI / 2)); k.lathe((-1.80, T + .04, .10), [(0, 0), (0, .03), (.02, .034), (.28, .010), (.28, 0)], 8, (.80, .32, .05), TILE, R=ry(.2) @ rz(PI / 2)); k.box((-1.62, T + .045, -.02), (.20, .004, .05), (.6, .6, .62), MET, R=ry(.6), bev=.001)
    k.lathe((-.95, T, -.02), [(0, .10), (.01, .11), (.08, .19), (.12, .21), (.12, .195), (.05, .10), (.04, 0)], 18, (.62, .52, .38), TILE, moss=0); [k.lathe((-.95 + .07 * math.cos(i * 1.6), T + .10, -.02 + .07 * math.sin(i * 1.6)), [(-.055, 0), (-.04, .04), (0, .055), (.04, .04), (.055, 0)], 9, [(.74, .10, .06), (.80, .45, .08), (.35, .45, .10), (.62, .16, .30)][i], TILE, moss=0) for i in range(4)]; [k.lathe((-.55 + i * .13, T, -.16), [(0, 0), (0, .05), (.12, .05), (.13, 0)], 10, c, TILE, moss=0) for i, c in enumerate([(.7, .16, .1), (.75, .55, .15), (.25, .35, .12)])]
    # 매달린 냄비, 마늘, 고추, 말린 생선
    k.beam((-X + .15, h - .22, Z0 + .10), (-.15, h - .22, Z0 + .10), .035, .035, IRON, MET)
    for i in range(6):
        x = -X + .45 + i * .40; zz = Z0 + .10; k.tube([(x, h - .20, zz), (x, h - .34, zz)], .006, 4, IRON, MET)
        if i in (0, 3): r = .15 + .03 * (i == 0); k.lathe((x, h - .38 - r * 1.1, zz), [(-.03, 0), (-.03, r), (.05, r), (.05, r * .95), (-.015, r * .93), (-.015, 0)], 18, (.40, .20, .10), MET, R=rx(PI / 2)); k.beam((x, h - .38 - .1, zz), (x, h - .32, zz), .025, .012, (.40, .20, .10), MET, up=(0, 0, 1))
        elif i in (1, 4): [k.lathe((x + .035 * math.cos(q * 2.2), h - .40 - q * .055, zz + .035 * math.sin(q * 2.2)), [(-.04, 0), (-.03, .032), (0, .042), (.03, .02), (.05, .004)], 8, (.82, .78, .68), TILE, moss=0) for q in range(8)]
        else: [k.tube([(x, h - .36 - q * .035, zz), (x + .07 * math.cos(q * 2.4), h - .42 - q * .035, zz + .07 * math.sin(q * 2.4)), (x + .09 * math.cos(q * 2.4), h - .52 - q * .035, zz + .09 * math.sin(q * 2.4))], [.016, .015, .003], 6, (.66, .05, .03), TILE, moss=0) for q in range(10)]
    # 손님 자리
    table(k, (-1.55, .06, 2.05), 1.9, .80, .74); bench(k, (-1.55, .06, 1.32), 1.8); bench(k, (-1.55, .06, 2.78), 1.8, PI); T = .80
    for i, (a, b) in enumerate([(-2.1, 1.88), (-1.1, 2.24)]): k.lathe((a, T, b), [(0, .05), (.01, .06), (.06, .115), (.075, .12), (.075, .11), (.05, .095), (.048, 0)], 16, (.58, .46, .32), TILE, moss=0); k.lathe((a, T + .05, b), [(0, .098), (.006, 0)], 14, (.60, .22, .07), FLAT); k.beam((a + .06, T + .06, b), (a + .19, T + .14, b + .05), .018, .012, WOOD)
    k.lathe((-1.6, T, 2.05), [(0, .055), (.02, .075), (.10, .085), (.16, .05), (.20, .035), (.22, .045), (.22, .0)], 14, (.30, .42, .50), TILE, moss=0); k.leaves((-1.6, T + .30, 2.05), (.09, .08, .09), 16, size=.06, fl=((.9, .75, .3), (.9, .4, .45), (.95, .92, .88)), fn=14, fs=.026)
    [lantern(k, (x, h - .60, Z1 - .02), .95, .08) for x in (-X / 2, X / 2)]; crate(k, (X + .75, 0, .3), (.8, .45, .62), yaw=.1, open_=balls((.55, .40, .20), .075, 22)); crate(k, (X + .75, 0, 1.15), (.72, .40, .6), yaw=-.14, open_=balls((.22, .36, .08), .115, 11)); barrel(k, (X + .72, 0, -.6)); [k.beam((-X - .55 - .15 * (i % 4), .11 + .17 * (i // 4), .1), (-X - .55 - .15 * (i % 4), .11 + .17 * (i // 4), 1.0), .15, .15, (.33, .24, .15), BEAM, bev=.05) for i in range(12)]
    def draw(kk): kk.lathe((0, -.10, .03), [(0, .05), (.01, .09), (.08, .17), (.13, .19), (.14, .0)], 18, GOLD, MET, sq=.3); [kk.tube([(x, .07, .04), (x + .03, .12, .04), (x - .01, .17, .04), (x + .02, .21, .04)], .010, 5, GOLD, MET) for x in (-.08, 0, .08)]
    sign(k, (X + .02, h - .55, Z1 + .10), np.eye(3), .95, .60, draw=draw); pot(k, (-X - .5, 0, Z1 + .2), .22, .30); pot(k, (X + .5, 0, Z1 + .3), .26, .34, kind=1); return k
# ---------------------------------------------------------------- 반디의 보석 공방
def crystal(k, c, h, r, tint=(.42, .30, .95), glow=.30, R=np.eye(3)):
    k.push(c, R); k.lathe((0, 0, 0), [(-.1, r * .8), (h * .12, r), (h * .70, r * .86), (h, 0)], 6, tint, FLAT, flat=True, glow=glow, moss=0); k.pop()
def gem():
    k = Kit(51); TL = (.115, .085, .270); R, H = 2.75, 3.0; y = .25; n = 14
    for i in range(24): a0, a1 = i / 24 * 2 * PI, (i + 1) / 24 * 2 * PI; f = lambda a, r, yy: (math.cos(a) * r, yy, math.sin(a) * r); k.quad(f(a1, R + .14, -.35), f(a0, R + .14, -.35), f(a0, R + .14, y), f(a1, R + .14, y), STONE, RUB, .4, uv=((24 - i) * .76, 0), moss=.5)
    k.lathe((0, y, 0), [(0, R + .14), (.01, 0)], 24, STONE, RUB)
    for i in range(n):  # 벽 열네 면
        a0, a1 = PI / 2 + (i - .5) / n * 2 * PI, PI / 2 + (i + .5) / n * 2 * PI; p, q = (math.cos(a1) * R, math.sin(a1) * R), (math.cos(a0) * R, math.sin(a0) * R); L = math.hypot(p[0] - q[0], p[1] - q[1])
        op = [(L / 2, .95, 0, 2.1, 'door', dict(col=(.16, .11, .28), step=1))] if i == 0 else [(L / 2, .62, .95, 1.15, 'win', dict(sh=None, grid=(2, 3), fl=((.55, .40, .90), (.85, .75, .95), (.95, .85, .5))))] if i in (2, 5, 9, 12) else []; wall(k, p, q, y, H, op, brace=i in (3, 7, 11), sp=9); corner(k, p[0], p[1], y, H, .19)
    F = cone(k, y + H - .35, R + 1.0, 4.3, TL, 1.5, moss=.22)
    # 옆에 붙은 전망 탑
    k.push((-2.6, 0, -1.5)); r2 = 1.25; h2 = 5.6; k.lathe((0, -.3, 0), [(0, r2 + .22), (1.6, r2 + .10), (1.62, r2 + .20), (1.80, r2 + .20), (1.82, r2)], 20, STONE, RUB, moss=.4); k.lathe((0, 1.5, 0), [(0, r2), (h2 - 1.5, r2)], 20, WALL, PLA)
    for i in range(10): a = i / 10 * 2 * PI; k.beam((math.cos(a) * r2, 1.5, math.sin(a) * r2), (math.cos(a) * r2, h2, math.sin(a) * r2), .13, .13, WOOD, up=(math.cos(a), 0, math.sin(a)))
    for yy in (3.3, h2 - .1): k.lathe((0, yy, 0), [(-.09, r2 + .01), (-.09, r2 + .09), (.09, r2 + .09), (.09, r2 + .01)], 20, WOOD, BEAM)
    for i in range(10): a = (i + .5) / 10 * 2 * PI; k.push((math.cos(a) * r2 * .97, h2 - 1.35, math.sin(a) * r2 * .97), ry(PI / 2 - a)); k.quad((-.24, 0, .06), (.24, 0, .06), (.24, .95, .06), (-.24, .95, .06), (.78, .66, 1.), FLAT, .3, glow=.40, moss=0); [k.beam((x, 0, .085), (x, .95, .085), .035, .03, WOOD, up=(0, 0, 1), caps=False) for x in (-.24, 0, .24)]; [k.beam((-.24, yq, .085), (.24, yq, .085), .035, .03, WOOD, caps=False) for yq in (0, .48, .95)]; k.pop()
    cone(k, h2 - .15, r2 + .62, 2.9, np.array(TL) * 1.12, 1.45, w=.22, ex=.19); k.pop()
    # 문 앞 일터: 탁자, 돋보기, 보석
    k.push((1.95, 0, R + 1.25), ry(-.35)); table(k, (0, 0, 0), 1.75, .78, .82); T = .855
    for i in range(16): c = [(.90, .10, .12), (.10, .35, .95), (.10, .75, .30), (.95, .65, .08), (.65, .22, .90), (.10, .75, .85)][i % 6]; crystal(k, (-.62 + .5 * k.rng.random(), T + .01, -.20 + .40 * k.rng.random()), .055 + .06 * k.rng.random(), .024 + .014 * k.rng.random(), c, .22, rx(k.rng.normal() * .5) @ rz(k.rng.normal() * .5 + 1.2 * (i % 3 == 0)))
    k.lathe((.12, T, .06), [(0, .10), (.02, .10), (.03, .02), (.26, .015), (.27, 0)], 12, GOLD, MET); k.lathe((.24, T + .30, .06), [(-.012, .115), (-.012, .13), (.012, .13), (.012, .115)], 20, GOLD, MET, R=rx(1.1)); k.lathe((.24, T + .30, .06), [(0, .115), (.008, 0)], 18, (.62, .78, .90), FLAT, R=rx(1.1), glow=.12); k.tube([(.12, T + .26, .06), (.20, T + .27, .06)], .008, 5, GOLD, MET)
    k.lathe((.60, T, -.10), [(0, .13), (.02, .15), (.12, .16), (.13, .13), (.13, 0)], 16, (.30, .29, .30), RUB, moss=0); k.box((.55, T + .02, .22), (.30, .03, .20), (.30, .06, .10), CLO); crystal(k, (.55, T + .035, .22), .12, .045, (.95, .16, .30), .34); k.pop(); stool(k, 1.75, R + .45)
    # 자라난 수정들
    for (x, z, m, s) in ((-1.75, R + .85, 7, 1.0), (R + 1.0, .3, 6, .85), (-2.9, 1.7, 5, .7), (.2, -R - .9, 6, .9)):
        for i in range(m): a = i / m * 6.28 + k.rng.random() * .5; t = 0 if i == 0 else .28 + .28 * k.rng.random(); q = 0 if i == 0 else .20 * s * (1 + k.rng.random()); crystal(k, (x + math.cos(a) * q, 0, z + math.sin(a) * q), (1.05 if i == 0 else .35 + .45 * k.rng.random()) * s, (.15 if i == 0 else .085) * s, [(.42, .30, .95), (.62, .34, .92), (.30, .45, .98)][i % 3], .27, ry(-a) @ rz(-t))
        for i in range(6): a = k.rng.random() * 6.28; k.box((x + math.cos(a) * .42 * s, .02, z + math.sin(a) * .42 * s), (.26 * s, .20 * s, .22 * s), STONE, RUB, R=ry(a) @ rx(.2), bev=.05, moss=.6)
    lantern(k, (.95, 2.05, R + .42), 1., tint=(.66, .52, 1.)); k.tube([(.95, 2.62, R - .02), (.95, 2.62, R + .42), (.95, 2.38, R + .42)], .012, 6, IRON, MET)
    def draw(kk): kk.push((0, 0, .03)); kk.lathe((0, -.15, 0), [(0, 0), (.17, .17), (.25, .12), (.25, 0)], 8, (.60, .45, 1.), FLAT, flat=True, glow=.45, sq=.35); kk.pop()
    sign(k, (-.95, 2.35, R - .02), np.eye(3), .90, .62, tint=(.17, .12, .26), draw=draw); pot(k, (.85, 0, R + .62), .20, .28, fl=((.55, .40, .90), (.85, .75, .95), (.95, .85, .5))); pave(k, -1.3, 1.1, R - .1, R + 1.9); return k
# ---------------------------------------------------------------- 사냥꾼의 집
def home():
    k = Kit(61); W, D, H = 6.4, 4.8, 2.35; x0, x1, z0, z1 = -W / 2, W / 2, -D / 2, D / 2; y = .22; plinth(k, W, D, y); sh = dict(sh=(.10, .22, .34)); wall(k, (x0, z1), (x1, z1), y, H, [(W / 2 - .2, 1.0, 0, 2.02, 'door', dict(col=(.36, .13, .07))), (1.25, 1.0, .85, 1.0, 'win', sh), (W - 1.35, 1.25, .85, 1.0, 'win', dict(grid=(3, 2), **sh))], brace=0); wall(k, (x1, z1), (x1, z0), y, H, [(D / 2, 1., .85, 1.0, 'win', sh)]); wall(k, (x1, z0), (x0, z0), y, H); wall(k, (x0, z0), (x0, z1), y, H, [(D / 2, 1., .85, 1.0, 'win', sh)]); [corner(k, x, z, y, H) for x in (x0, x1) for z in (z0, z1)]
    thatch(k, W, D, y + H, 2.5); k.box((x0 - .42, 1.0, -.2), (.95, 2.3, 1.35), STONE, RUB, bev=.05); k.box((x0 - .38, 2.3, -.2), (.8, .5, 1.05), STONE, RUB, bev=.05); chimney(k, x0 - .36, -.2, 2.3, 5.75, .66, 1)
    # 문 위 작은 처마
    for sx in (1, -1): k.cbeam((-.2 + sx * .72, y + 1.55, z1 + .06), (-.2 + sx * .74, y + 2.05, z1 + .2), (-.2 + sx * .74, y + 2.30, z1 + .85), .09, .10)
    k.push((-.2, 0, z1 + .42), ry(PI / 2)); Gable(1.05, 1.55, y + 2.34, .62, .10, .22, 1.15, .02, .05).build(k, (.30, .105, .065), rid=.09, w=.2, ex=.18); k.pop()
    lantern(k, (.75, y + 1.62, z1 + .26), .9); k.tube([(.75, y + 2.1, z1 + .04), (.75, y + 2.1, z1 + .26), (.75, y + 1.94, z1 + .26)], .011, 6, IRON, MET); emblem(k, (-.2, y + 1.62, z1 - .06), .15)
    # 보관함 (큰 궤짝)과 무기 걸이
    k.push((2.05, .0, z1 + .95), ry(-.10)); w, h, d = 1.35, .62, .72
    for sg in (1, -1): [k.box((0, .08 + h * (i + .5) / 3, sg * (d / 2 - .02)), (w, h / 3 - .008, .05), (.30, .165, .085), BEAM) for i in range(3)]; k.box((sg * (w / 2 - .02), .08 + h / 2, 0), (.05, h, d - .04), (.30, .165, .085), BEAM, ax=1)
    n = 7
    for i in range(n): a0, a1 = PI * i / n, PI * (i + 1) / n; am = (a0 + a1) / 2; k.box((0, .08 + h + math.sin(am) * d * .46 + .01, math.cos(am) * d * .47), (w + .03, .05, d * .5 * PI / n * 1.03), (.33, .18, .09), BEAM, R=rx(PI / 2 - am) if True else None)
    for x in (-w * .40, 0, w * .40): k.tube([(x, .08 + h + math.sin(a) * d * .52, math.cos(a) * d * .53) for a in np.linspace(0, PI, 12)], .026, 6, GOLD, MET); [k.box((x, .08 + h / 2, sg * (d / 2 + .012)), (.075, h, .014), GOLD, MET, ax=1, bev=.004) for sg in (1, -1)]
    k.box((0, .08 + h - .02, d / 2 + .035), (.18, .22, .05), GOLD, MET, bev=.012); [k.quad((-w / 2 + .02, .08 + h, 0), (-w / 2 + .02, .08 + h, 0), (-w / 2 + .02, .08 + h, 0), (-w / 2 + .02, .08 + h, 0), GOLD, MET) for _ in range(0)]
    for sg in (1, -1): P = [(sg * w / 2, .08 + h, 0)] + [(sg * w / 2, .08 + h + math.sin(a) * d * .46, math.cos(a) * d * .47) for a in np.linspace(0, PI, 12)]; k.fix(P, np.tile(A(sg, 0, 0), (len(P), 1)), [(p[2], p[1]) for p in P], (.30, .165, .085), BEAM, [v for a in range(1, 12) for v in (0, a, a + 1)], 0., 0.)
    k.pop()
    # 빨랫줄, 꽃밭, 우편함
    k.beam((x1 + .9, 0, -1.6), (x1 + .9, 2.0, -1.6), .09, .09, WOOD, up=(0, 0, 1)); k.beam((x1 + 1.1, 0, 1.9), (x1 + 1.1, 2.0, 1.9), .09, .09, WOOD, up=(0, 0, 1)); a_, b_ = A(x1 + .9, 1.92, -1.6), A(x1 + 1.1, 1.92, 1.9); rope(k, a_, b_, .10)
    for i, c in enumerate([(.80, .76, .66), (.52, .16, .12), (.16, .30, .46), (.80, .76, .66)]):
        t0 = .10 + i * .215; w = .165; hh = (.72, .92, .60, .80)[i]
        for s2 in (1, -1):
            P = []; T = []; I = []
            for j in range(7):
                for u in range(4): t = t0 + w * u / 3; p = a_ * (1 - t) + b_ * t - A(0, .4 * t * (1 - t), 0); P.append(p - A(0, hh * j / 6, 0) + A(.045 * math.sin(j * .9 + u * 1.7 + i) * j / 6 + .006 * s2, 0, 0)); T.append((u * .18, j * .13))
            for j in range(6):
                for u in range(3): q = j * 4 + u; I += [q, q + 1, q + 4, q + 1, q + 5, q + 4]
            k.fix(P, np.tile(A(s2, 0, 0), (len(P), 1)), T, c, CLO, I, 0., 0.)
    for (cx, ww) in ((x0 + 1.25, 1.9),): k.box((cx, .08, z1 + .55), (ww, .20, .60), (.33, .22, .13), BEAM, bev=.02); k.leaves((cx, .30, z1 + .55), (ww * .5, .20, .32), 260, size=.10, fl=((.85, .16, .20), (.95, .66, .74), (.95, .86, .50), (.60, .45, .85)), fn=60, fs=.036)
    k.beam((-1.45, 0, z1 + 2.2), (-1.45, 1.05, z1 + 2.2), .09, .09, WOOD, up=(0, 0, 1)); k.box((-1.45, 1.17, z1 + 2.2), (.26, .26, .40), (.42, .12, .09), BEAM); k.box((-1.45, 1.32, z1 + 2.2), (.34, .035, .48), (.20, .10, .07), BEAM, R=rz(.12)); barrel(k, (x1 + .45, 0, z1 - .3), .80, .29); return k
# ---------------------------------------------------------------- 의뢰판
def board():
    k = Kit(71); W, h0, h1 = 3.9, .95, 2.75; TL = (.235, .090, .066)
    for x in (-W / 2, W / 2): k.box((x, .12, 0), (.44, .34, .44), STONE, RUB, bev=.04, moss=.6); k.beam((x, .2, 0), (x, h1 + .30, 0), .22, .22, WOOD, up=(0, 0, 1), bev=.03, seg=2); [k.cbeam((x, h1 - .55, sg * .06), (x, h1 + .0, sg * .12), (x, h1 + .22, sg * .62), .10, .11) for sg in (1, -1)]
    k.beam((-W / 2 - .2, h1 + .20, 0), (W / 2 + .2, h1 + .20, 0), .18, .22, WOOD); k.beam((-W / 2, h0 - .06, 0), (W / 2, h0 - .06, 0), .16, .16, WOOD); n = 8
    for i in range(n): k.box((0, h0 + (h1 - h0) * (i + .5) / n, 0), (W - .22, (h1 - h0) / n - .008, .07), (.30, .195, .115), BEAM, bev=.010, wob=.003)
    for x in (-W / 2 + .14, W / 2 - .14): k.beam((x, h0, .045), (x, h1, .045), .10, .05, DARK, up=(0, 0, 1))
    k.beam((-W / 2 + .1, h1 - .03, .05), (W / 2 - .1, h1 - .03, .05), .06, .10, DARK); k.push((0, 0, 0)); Gable(W + .1, .9, h1 + .26, .72, .34, .38, 1.2, .03, .10).build(k, TL, w=.22, ex=.19, gab=False, rid=.10, moss=.5); k.pop()
    # 종이들
    r = k.rng; PAP = [(.80, .72, .54), (.74, .64, .44), (.84, .78, .64), (.70, .58, .38)]; INK = (.10, .07, .05); POS = [(-1.42, 2.28, .44, .60), (-.86, 2.18, .50, .70), (-.22, 2.34, .46, .52), (.34, 2.20, .54, .74), (.98, 2.32, .46, .58), (1.50, 2.12, .40, .56), (-1.46, 1.55, .48, .62), (-.88, 1.42, .44, .58), (-.30, 1.62, .52, .66), (.30, 1.42, .42, .54), (.86, 1.58, .54, .68), (1.46, 1.44, .42, .56)]
    for i, (x, y, w, h) in enumerate(POS):
        c = np.array(PAP[i % 4]) * (.9 + .2 * r.random()); k.push((x, y, .040 + .004 * (i % 3)), rz(r.normal() * .055)); P = []; T = []; I = []
        for a in range(5):
            for b in range(4): u, v = b / 3 - .5, a / 4; cur = .030 * v ** 3 * (.4 + r.random() * .3) + .010 * abs(u) * v; P.append((u * w, h / 2 - v * h, cur)); T.append((u * w, v * h))
        for a in range(4):
            for b in range(3): q = a * 4 + b; I += [q, q + 1, q + 4, q + 1, q + 5, q + 4]
        k.fix(P, np.tile(A(0, .1, 1), (len(P), 1)), T, c, PLA, I, 0., 0.); k.lathe((0, h / 2 - .035, .01), [(0, .020), (.018, .016), (.024, 0)], 8, (GOLD, (.62, .10, .08))[i % 2], MET, R=rx(PI / 2)); zz = .016
        # 그림 자리와 글줄
        if i % 2 == 0:
            k.push((0, h * .13, zz)); kind = (i // 2) % 5; m = 14; f = [lambda a: .8 + .25 * math.sin(a * 2 + 1), lambda a: .9 + .12 * math.cos(a * 6), lambda a: .78 + .22 * abs(math.sin(a * 7)), lambda a: .55 + .45 * abs(math.cos(a)), lambda a: .85 + .2 * math.cos(a * 2)][kind]; P = [(0, 0, 0)] + [(math.cos(a) * f(a) * w * .30, math.sin(a) * f(a) * h * .20, 0) for a in np.linspace(0, 2 * PI, m + 1)]; k.fix(P, np.tile(A(0, 0, 1), (len(P), 1)), [(0, 0)] * len(P), [(.55, .20, .28), (.16, .36, .20), (.38, .22, .12), (.42, .50, .60), (.30, .26, .52)][kind], FLAT, [v for a in range(1, m + 1) for v in (0, a, a + 1)], 0., 0.); k.pop(); lines = 3; ys = -.18
        else: lines = 6; ys = .22
        for j in range(lines): ll = w * (.62 + .16 * r.random()); yy = h * ys - j * .055; k.quad((-w * .39, yy, zz + .006 + .02 * max(0, (.5 - yy / h)) ** 3), (-w * .39 + ll, yy, zz + .006 + .02 * max(0, (.5 - yy / h)) ** 3), (-w * .39 + ll, yy + .016, zz + .006 + .02 * max(0, (.5 - yy / h)) ** 3), (-w * .39, yy + .016, zz + .006 + .02 * max(0, (.5 - yy / h)) ** 3), INK, FLAT, 9, moss=0)
        if i in (3, 8): k.lathe((w * .28, -h * .36, .035), [(0, .052), (.012, .048), (.016, .0)], 12, (.60, .06, .05), TILE, R=rx(PI / 2), moss=0)
        k.pop()
    k.push((0, h1 + .62, .52)); k.box((0, -.02, 0), (1.35, .42, .06), (.30, .18, .10), BEAM, bev=.02); emblem(k, (0, -.02, .035), .17); [k.tube([(s * .55, .18, 0), (s * .55, .40, -.12)], .008, 5, IRON, MET) for s in (1, -1)]; [k.lathe((s * .42, -.02, .035), [(0, .05), (.015, .04), (.02, 0)], 10, GOLD, MET, R=rx(PI / 2)) for s in (1, -1)]; k.pop()
    for x in (-W / 2, W / 2): lantern(k, (x, h1 - .62, .50), .9); k.tube([(x, h1 - .05, .10), (x, h1 - .03, .50), (x, h1 - .20, .50)], .011, 6, IRON, MET)
    k.box((0, .42, .35), (1.7, .05, .34), WOOD, BEAM); [k.beam((s * .7, .42, .35), (s * .7, 0, .35), .07, .22, WOOD, up=(0, 0, 1)) for s in (1, -1)]; [k.lathe((-.45 + i * .16, .47, .33), [(0, .035), (.30, .035), (.30, 0)], 8, PAP[i % 4], PLA, R=rz(PI / 2) @ rx(i), moss=0) for i in range(2)]; k.lathe((.45, .445, .35), [(0, .05), (.07, .045), (.075, .02), (.07, 0)], 10, (.10, .10, .13), TILE, moss=0); k.tube([(.45, .5, .35), (.52, .68, .30)], [.004, .012], 5, (.85, .83, .78), CLO)
    pot(k, (-W / 2 - .55, 0, .25), .24, .32); pot(k, (W / 2 + .55, 0, .25), .24, .32, fl=((.95, .75, .25), (.9, .5, .15), (.95, .92, .85))); return k
# ---------------------------------------------------------------- 마을 문
def gate():
    k = Kit(81); TL = (.052, .150, .140); X, H = 3.6, 4.3
    for sg in (1, -1):
        k.box((sg * X, .75, 0), (1.35, 1.75, 1.35), STONE, RUB, bev=.07, moss=.6); k.box((sg * X, 1.68, 0), (1.5, .16, 1.5), STONE, RUB, bev=.05, moss=.6); k.beam((sg * X, 1.7, 0), (sg * X, H + .55, 0), .46, .46, WOOD, up=(0, 0, 1), bev=.06, seg=3); [k.lathe((sg * X, yy, 0), [(0, .335), (.0, .35), (.09, .35), (.09, .335)], 4, IRON, MET, R=ry(PI / 4), flat=True) for yy in (2.1, 3.6)]
        [k.cbeam((sg * X, H - 1.0, s2 * .22), (sg * X, H - .1, s2 * .35), (sg * X, H + .45, s2 * 1.15), .18, .20) for s2 in (1, -1)]; k.cbeam((sg * (X - .22), H - 1.25, 0), (sg * (X - .35), H - .30, 0), (sg * (X - 1.55), H + .02, 0), .22, .24)
        # 열어 둔 문짝
        k.push((sg * (X - .70), 0, .55), ry(-sg * 1.32)); w = 2.2; [k.box((-sg * w * (i + .5) / 6, 1.45, 0), (w / 6 - .012, 2.7, .10), (.27, .165, .095), BEAM, ax=1, bev=.018) for i in range(6)]
        for yy in (.55, 1.45, 2.35): k.box((-sg * w / 2, yy, .07), (w * .97, .17, .05), IRON, MET, bev=.01); [k.lathe((-sg * w * (i + .5) / 6, yy, .095), [(0, .04), (.02, .032), (.03, 0)], 8, IRON, MET, R=rx(PI / 2)) for i in range(6)]
        k.beam((-sg * .1, .35, -.075), (-sg * (w - .1), 2.55, -.075), .16, .06, WOOD); k.pop()
        # 횃불 화로
        k.push((sg * (X + .02), 0, 1.75)); k.lathe((0, 0, 0), [(0, .20), (.06, .18), (.10, .06), (1.05, .05), (1.10, .10), (1.16, .27), (1.36, .34), (1.38, .30), (1.22, .20), (1.2, 0)], 14, IRON, MET); [k.fix(*emb(k, (.14 * math.cos(i * 2.4) * (i / 14), 1.30 + .03 * k.rng.random(), .14 * math.sin(i * 2.4) * (i / 14)), .075), (1., .32 + .15 * k.rng.random(), .05), FLAT, EMBI, 0., 0., .95) for i in range(14)]; k.pop()
        # 옆으로 이어진 돌담과 나무 울타리
        k.box((sg * (X + 3.0), .55, 0), (4.8, 1.35, .72), STONE, RUB, bev=.06, moss=.6); n = 17
        for i in range(n): x = sg * (X + .85 + 4.5 * i / (n - 1)); h = 2.35 + .22 * k.rng.random(); k.lathe((x, 1.1, 0), [(0, .125), (h - 1.1 - .28, .118), (h - 1.1, .0)], 9, (.31, .215, .135), BEAM, moss=.3)
        for yy in (1.45, 2.0): k.beam((sg * (X + .6), yy, -.16), (sg * (X + 5.4), yy, -.16), .08, .10, WOOD)
        lantern(k, (sg * (X - .95), H - 1.55, 0), 1.35, .35)
        for s2 in (1, -1):
            P = []; T = []; I = []; zz = .27
            for i in range(9): t = i / 8; [(P.append((sg * X + u * .30, H - .55 - 1.75 * t + (.20 * (1 - abs(u)) if i == 8 else 0), zz + .04 * math.sin(t * 5 + u) + .006 * s2)), T.append((u * .3, t * 1.7))) for u in (-1, 0, 1)]
            for i in range(8): q = i * 3; I += [q, q + 1, q + 3, q + 1, q + 4, q + 3, q + 1, q + 2, q + 4, q + 2, q + 5, q + 4]
            k.fix(P, np.tile(A(0, 0, s2), (len(P), 1)), T, (.50, .10, .085), CLO, I, 0., 0.)
        emblem(k, (sg * X, H - 1.10, .315), .20, tint=((.92, .74, .40),) * 4, th=.004)
    k.beam((-X - 1.0, H + .12, 0), (X + 1.0, H + .12, 0), .36, .42, WOOD, seg=4, sag=-.06, bev=.05); k.beam((-X - .55, H - .62, 0), (X + .55, H - .62, 0), .20, .24, WOOD); [k.beam((x, H - .5, 0), (x, H - .08, 0), .14, .14, WOOD, up=(0, 0, 1)) for x in (-2.2, -1.1, 1.1, 2.2)]
    k.beam((-X - .8, H + .52, 0), (X + .8, H + .52, 0), .26, .30, WOOD, bev=.04); [k.beam((-X - .9, H + .46, s2 * 1.12), (X + .9, H + .46, s2 * 1.12), .14, .16, WOOD) for s2 in (1, -1)]; Gable(2 * X + 1.2, 2.5, H + .62, 1.70, .70, .72, 1.42, .10, .42).build(k, TL, w=.27, ex=.225, gab=False, rid=.18, moss=.5)
    k.push((0, H - .25, .22)); k.lathe((0, 0, 0), [(0, .68), (.10, .72), (.15, .66), (.15, .58), (.06, .56)], 34, WOOD, BEAM, R=rx(PI / 2)); k.lathe((0, 0, .06), [(0, .58), (.01, 0)], 28, (.07, .10, .12), FLAT, R=rx(PI / 2)); emblem(k, (0, 0, .09), .54); k.pop(); k.push((0, H - .25, -.22), ry(PI)); k.lathe((0, 0, 0), [(0, .68), (.10, .72), (.15, .66), (.15, .58), (.06, .56)], 34, WOOD, BEAM, R=rx(PI / 2)); k.lathe((0, 0, .06), [(0, .58), (.01, 0)], 28, (.07, .10, .12), FLAT, R=rx(PI / 2)); emblem(k, (0, 0, .09), .54); k.pop(); return k
# ---------------------------------------------------------------- 작은 것들
def dummy():
    k = Kit(91); ST = (.55, .42, .21); k.beam((0, -.2, 0), (0, 1.95, 0), .13, .13, WOOD, up=(0, 0, 1)); k.beam((-.72, 1.42, 0), (.72, 1.42, 0), .09, .09, WOOD); [k.beam((sx * .42, 0, sz * .42), (0, .45, 0), .08, .08, WOOD) for sx in (1, -1) for sz in (1, -1)]
    k.lathe((0, .55, 0), [(0, .12), (.04, .24), (.18, .30), (.42, .29), (.70, .33), (.92, .27), (1.0, .10)], 18, ST, STR, wob=.10, uvs=1.); k.lathe((0, 1.60, 0), [(0, .09), (.04, .15), (.14, .20), (.26, .19), (.36, .11), (.40, 0)], 16, ST, STR, wob=.08); [k.lathe((sx * .36, 1.42, 0), [(0, .13), (.12, .12), (.30, .10), (.34, .05)], 12, ST, STR, R=rz(-sx * PI / 2)) for sx in (1, -1)]
    for yy, r in ((.72, .30), (1.05, .315), (1.38, .30), (1.66, .165)): k.tube([(math.cos(a) * (r + .012), yy + .012 * math.sin(a * 3), math.sin(a) * (r + .012)) for a in np.linspace(0, 2 * PI, 25)], .017, 6, (.36, .25, .13), STR)
    for i in range(80): a = k.rng.random() * 6.28; yy = k.rng.random() * .1; b = k.rng.integers(0, 2); p = A(math.cos(a) * (.27, .12)[b], (.56, 1.60)[b] + yy, math.sin(a) * (.27, .12)[b]); q = p + A(math.cos(a) * .12, -.10 - .1 * k.rng.random(), math.sin(a) * .12); k.tube([p, q], [.008, .003], 3, ST, STR)
    for sx in (1, -1):
        for i in range(16): a = k.rng.random() * 6.28; p = A(sx * .68, 1.42 + .06 * math.cos(a), .06 * math.sin(a)); k.tube([p, p + A(sx * (.12 + .1 * k.rng.random()), .06 * math.cos(a), .06 * math.sin(a))], [.008, .003], 3, ST, STR)
    k.lathe((0, 1.06, .315), [(0, .26), (.05, .25), (.065, .20), (.075, .0)], 22, (.60, .13, .10), BEAM, R=rx(PI / 2 - .04)); k.lathe((0, 1.06, .365), [(0, .185), (.028, .175), (.032, 0)], 22, (.82, .74, .58), BEAM, R=rx(PI / 2 - .04)); k.lathe((0, 1.06, .382), [(0, .10), (.026, .09), (.034, 0)], 18, (.60, .13, .10), BEAM, R=rx(PI / 2 - .04)); [k.lathe((sx * .07, 1.80, .178), [(0, .022), (.012, .018), (.014, 0)], 8, (.06, .05, .045), FLAT, R=rx(PI / 2)) for sx in (1, -1)]; k.tube([(-.07, 1.715, .185), (0, 1.700, .195), (.07, 1.715, .185)], .008, 5, (.20, .09, .06), CLO)
    k.lathe((0, 1.90, 0), [(0, .33), (.02, .30), (.04, .19), (.20, .13), (.24, .0)], 16, (.46, .34, .16), STR, wob=.06); return k
def target():
    k = Kit(92); k.beam((-.55, 0, .15), (-.18, 1.95, -.05), .08, .08, WOOD); k.beam((.55, 0, .15), (.18, 1.95, -.05), .08, .08, WOOD); k.beam((0, 0, -.70), (0, 1.85, -.08), .08, .08, WOOD); k.beam((-.42, .62, .16), (.42, .62, .16), .07, .07, WOOD); k.push((0, 1.12, .12), rx(-.10)); k.lathe((0, 0, 0), [(-.09, 0), (-.09, .54), (-.05, .58), (.05, .58), (.09, .54), (.09, 0)], 26, (.55, .42, .21), STR, R=rx(PI / 2))
    for i, (r, c) in enumerate(((.53, (.80, .74, .62)), (.42, (.16, .28, .42)), (.31, (.60, .13, .10)), (.20, (.80, .74, .62)), (.09, (.78, .52, .10)))): k.lathe((0, 0, .092 + i * .004), [(0, r), (.004, r * .98), (.005, 0)], 24, c, CLO, R=rx(PI / 2))
    for x, y, a in ((.05, .06, .05), (-.16, -.10, -.08), (.24, .18, .1)): k.tube([(x, y, .08), (x + a, y + .05, .72)], .008, 5, WOOD, BEAM); [k.fix([(x + a * .8, y + .04, .58), (x + a, y + .05, .72), (x + a + .045 * math.cos(q), y + .05 + .045 * math.sin(q), .72), (x + a * .8 + .045 * math.cos(q), y + .04 + .045 * math.sin(q), .61)], np.tile(A(-math.sin(q), math.cos(q), 0), (4, 1)), [(0, 0)] * 4, (.75, .16, .12), CLO, [0, 1, 2, 0, 2, 3], 0., 0.) for q in (0, 2.1, 4.2)]
    k.pop(); return k
def well():
    k = Kit(93); k.lathe((0, 0, 0), [(0, .84), (1.0, .84), (1.0, .70), (0, .70)], 20, np.array(STONE) * .7, RUB); [bricks_arc(k, (0, .13 + .23 * j, 0), .78, j * .2, j * .2 + 2 * PI, 14, .345, .235, .30, axis='y') for j in range(4)]; [bricks_arc(k, (0, .98, 0), .78, .1, .1 + 2 * PI, 12, .42, .11, .40, axis='y')]; k.lathe((0, .55, 0), [(0, .66), (.002, 0)], 20, (.012, .03, .035), FLAT); [k.beam((sx * .98, 0, 0), (sx * .98, 2.35, 0), .15, .15, WOOD, up=(0, 0, 1)) for sx in (1, -1)]; k.lathe((-.86, 1.72, 0), [(0, .05), (.0, .10), (1.72, .10), (1.72, .05)], 12, WOOD, BEAM, R=rz(-PI / 2)); [k.tube([(-.22 + i * .05 + .025 * a / 6.28, 1.72 + .115 * math.cos(a), .115 * math.sin(a)) for a in np.linspace(0, 6.28, 11)], .014, 5, (.42, .32, .19), STR) for i in range(8)]; k.tube([(.0, 1.70, .11), (.0, 1.20, .11)], .014, 5, (.42, .32, .19), STR); k.tube([(1.02, 1.72, 0), (1.22, 1.72, 0), (1.24, 1.44, 0), (1.44, 1.44, 0)], .018, 6, IRON, MET)
    k.lathe((0, .92, .11), [(0, 0), (0, .115), (.26, .15), (.26, .135), (.03, .10)], 14, WOOD, DECK); [k.lathe((0, .92 + h, .11), [(0, .118 + h * .13), (.03, .124 + h * .13)], 14, IRON, MET) for h in (.03, .20)]; k.tube([(.14, 1.17, .11), (.09, 1.32, .11), (0, 1.37, .11), (-.09, 1.32, .11), (-.14, 1.17, .11)], .008, 5, IRON, MET); k.push((0, 0, 0)); Gable(2.1, 1.35, 2.30, .85, .28, .40, 1.2, .02, .08).build(k, (.25, .095, .065), gab=False, w=.22, ex=.19, rid=.10, moss=.5); k.pop(); k.leaves((-.95, .10, .75), (.35, .18, .25), 90, size=.09, fl=((.9, .9, .95), (.95, .8, .35)), fn=16); return k
def post():
    '''길가 등불 기둥'''
    k = Kit(94); k.box((0, .08, 0), (.36, .30, .36), STONE, RUB, bev=.04, moss=.6); k.beam((0, .1, 0), (0, 2.55, 0), .13, .13, WOOD, up=(0, 0, 1), bev=.02); k.cbeam((0, 1.95, .03), (0, 2.38, .12), (0, 2.44, .56), .07, .08); k.beam((0, 2.46, -.16), (0, 2.46, .72), .08, .10, WOOD); lantern(k, (0, 1.82, .56), 1.15, .28); k.lathe((0, 2.55, 0), [(0, .11), (.05, .12), (.12, .06), (.16, 0)], 8, (.235, .09, .066), TILE); return k
def fence():
    k = Kit(95); [k.beam((x, -.1, 0), (x + k.rng.normal() * .01, 1.02 + .05 * k.rng.random(), 0), .11, .11, (.34, .25, .165), up=(0, 0, 1), bev=.02) for x in (-1.0, 1.0)]
    for yy in (.38, .78): k.beam((-1.1, yy + k.rng.normal() * .01, .06), (1.1, yy + k.rng.normal() * .01, .06), .05, .13, (.34, .25, .165), wob=.012, seg=3)
    return k
def cart():
    k = Kit(96); y = .72; W, L = 1.15, 2.0; [k.box((x, y, 0), (W / 5 - .01, .05, L), WOOD, BEAM, ax=2) for x in (-W / 2 + W * (np.arange(5) + .5) / 5)]
    for sx in (1, -1): [k.box((sx * (W / 2 + .02 + .03 * j), y + .13 + j * .19, 0), (.04, .17, L), (.36, .24, .14), BEAM, ax=2) for j in range(2)]; [k.beam((sx * (W / 2 + .05), y - .05, z), (sx * (W / 2 + .13), y + .45, z), .06, .06, WOOD, up=(0, 0, 1)) for z in (-.8, 0, .8)]; k.beam((sx * .38, y - .08, -L / 2), (sx * .30, y - .20, L / 2 + 1.35), .075, .085, WOOD); wheel(k, (sx * (W / 2 + .20), .52, -.15), .52, ry(PI / 2))
    [k.box((0, y + .13 + j * .19, sz * L / 2), (W, .17, .04), (.36, .24, .14), BEAM) for j in range(2) for sz in (1, -1)]; k.beam((-W / 2 - .3, .52, -.15), (W / 2 + .3, .52, -.15), .09, .09, IRON, MET); k.beam((.0, y - .1, .85), (.0, 0, .95), .07, .07, WOOD)
    for i in range(38): a, b = k.rng.random(2); r = .13 + .05 * k.rng.random(); c = [(.80, .33, .05), (.20, .36, .07), (.78, .50, .10)][i % 3]; k.lathe(((a - .5) * (W - .3), y + .10 + .30 * (1 - abs(a - .5)) * k.rng.random() + .08, (b - .5) * (L - .3)), [(-r * .8, 0), (-r * .7, r * .55), (-r * .2, r), (r * .3, r * .95), (r * .72, r * .5), (r * .66, 0)], 10, c, TILE, R=ry(a * 6) @ rx(k.rng.normal() * .3), moss=0)
    return k
def hay():
    k = Kit(97); ST = (.62, .47, .22)
    for (x, y, z, a) in ((0, .24, 0, .05), (.95, .24, .10, -.2), (.45, .70, .02, .12)):
        k.push((x, y, z), ry(a)); k.box((0, 0, 0), (.88, .46, .48), ST, STR, bev=.05, moss=0); [k.tube([(xx, .245 * math.cos(q) * 1.0, .255 * math.sin(q)) for q in ()] or [(xx, .24, -.25), (xx, .24, .25), (xx, -.24, .25), (xx, -.24, -.25), (xx, .24, -.25)], .012, 5, (.36, .24, .12), STR) for xx in (-.24, .24)]
        for i in range(60): p = A((k.rng.random() - .5) * .9, .23, (k.rng.random() - .5) * .5) if i % 2 else A(math.copysign(.44, k.rng.random() - .5), (k.rng.random() - .5) * .42, (k.rng.random() - .5) * .46); k.tube([p, p + k.rng.normal(size=3) * .055 + (A(0, .03, 0) if i % 2 else A(0, 0, 0))], [.006, .003], 3, ST, STR)
        k.pop()
    return k
def ico(n):
    V = [np.array(v) for v in _t]; F = np.array(EMBI).reshape(-1, 3).tolist()
    for _ in range(n):
        mid = {}; G = []
        def m(a, b):
            q = (min(a, b), max(a, b))
            if q not in mid: mid[q] = len(V); V.append(nrm(V[a] + V[b]))
            return mid[q]
        for a, b, c in F: x, y, z = m(a, b), m(b, c), m(c, a); G += [[a, x, z], [x, b, y], [z, y, c], [x, y, z]]
        F = G
    return np.array(V), np.array(F)
ICO2 = ico(2)
def rock(k, c, sz, R=np.eye(3), tint=STONE, lay=PLA, moss=.35):
    '''자연석: 둥근 덩어리를 여러 면으로 쳐낸다'''
    r = k.rng; V = ICO2[0].copy(); F = ICO2[1]
    for _ in range(9): n = nrm(r.normal(size=3)); d = .62 + .26 * r.random(); V -= np.maximum(0, V @ n - d)[:, None] * n * .92
    for f, a in ((3.1, .035), (7.3, .014)): p = r.random(3) * 9; V *= 1 + a * (np.sin(V @ [f, f * .7, -f * .5] + p[0]) + np.sin(V @ [-f * .6, f, f * .8] + p[1]) + np.sin(V @ [f * .4, -f * .9, f] + p[2]))[:, None]
    V = V / np.abs(V).max(0) * np.array(sz) / 2; fn = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros_like(V); [np.add.at(N, F[:, i], fn) for i in range(3)]; N /= np.linalg.norm(N, axis=1, keepdims=True)
    ed = np.zeros(len(V)); ct = np.zeros(len(V)); fu = fn / np.linalg.norm(fn, axis=1, keepdims=True)
    for i in range(3): np.add.at(ed, F[:, i], 1 - (fu * N[F[:, i]]).sum(1)); np.add.at(ct, F[:, i], 1)
    ax = np.abs(fn).argmax(1); uv = np.stack([np.where(ax[:, None] == 0, V[F][:, :, 2], V[F][:, :, 0]), np.where(ax[:, None] == 1, V[F][:, :, 2], V[F][:, :, 1])], 2) + r.random(2) * 3; W = np.clip(ed / ct * 9, 0, .8)
    k.push(c, R); k.fix(V[F].reshape(-1, 3), N[F].reshape(-1, 3), uv.reshape(-1, 2), k.tone(tint, .16), lay, np.arange(len(F) * 3), W[F].ravel(), moss); k.pop()
def log(k, a, b, r, tint=(.20, .135, .085), ch=(2., 3.), sides=11, seg=7):
    '''통나무: 조금 휘고 껍질이 울퉁불퉁하다. ch 사이에서 까맣게 탄다'''
    a, b = np.array(a, float), np.array(b, float); d = b - a; L = np.linalg.norm(d); d /= L; X = nrm(np.cross(d, [.31, .9, .2])); Y = np.cross(d, X); g = k.rng; bx, by = g.normal(size=2) * L * .035; ph = g.random(4) * 6.28; t = k.tone(tint); P = []; N = []; T = []; C = []; I = []; ou = g.random() * 3
    f = lambda z, q: r * (1.06 - .20 * z) * (1 + .055 * math.sin(3 * q + ph[0] + z * 2) + .045 * math.sin(7 * q + ph[1] - z * 3) + .03 * math.sin(z * L * 17 + ph[2] + 2 * q))
    for i in range(seg + 1):
        z = i / seg; o = a + d * L * z + (X * bx + Y * by) * math.sin(z * PI); c = min(1, max(0, (z - ch[0]) / (ch[1] - ch[0]))); c = c * c * (3 - 2 * c)
        for j in range(sides + 1): q = j / sides * 2 * PI; e = X * math.cos(q) + Y * math.sin(q); P.append(o + e * f(z, q % (2 * PI))); N.append(e); T.append((ou + z * L, j / sides * 2 * PI * r)); C.append(t * (1 - c) + np.array((.022, .019, .018)) * c)
    for i in range(seg):
        for j in range(sides): q = i * (sides + 1) + j; I += [q, q + 1, q + sides + 1, q + 1, q + sides + 2, q + sides + 1]
    k.fix(P, N, T, C, BEAM, I, 0., .0)
    for z, s in ((0, -1), (1, 1)):
        o = a + d * L * z; Q = [o + d * s * r * .06] + [o + (X * math.cos(j / sides * 2 * PI) + Y * math.sin(j / sides * 2 * PI)) * f(z, j / sides * 2 * PI % (2 * PI)) for j in range(sides)]; E = [(ou, ou)] + [(ou + math.cos(j / sides * 2 * PI) * r, ou + math.sin(j / sides * 2 * PI) * r) for j in range(sides)]; k.fix(Q, [d * s] * (sides + 1), E, (.030, .025, .022) if z * (ch[1] < 2) else (.46, .33, .21), DECK, sum([[0, 1 + j, 1 + (j + 1) % sides] for j in range(sides)], []), 0., 0.)
def hearth():
    '''광장 한가운데 모닥불 자리'''
    k = Kit(98); k.lathe((0, 0, 0), [(0, 1.24), (.18, 1.24), (.18, 1.08), (0, 1.08)], 24, np.array(STONE) * .6, RUB); k.lathe((0, .02, 0), [(0, 1.1), (.04, .7), (.06, 0)], 20, (.07, .062, .058), PLA)
    for i in range(17): a = (i + .24 * k.rng.random()) / 17 * 2 * PI; q = k.rng.random(3); rock(k, (math.cos(a) * (1.17 + .05 * q[0]), .12, math.sin(a) * (1.17 + .05 * q[0])), (.37 + .07 * q[1], .32 + .14 * q[2], .45 + .05 * q[0]), ry(-a) @ rz(k.rng.normal() * .12), [(.42, .40, .37), (.36, .345, .33), (.47, .43, .37)][i % 3])
    for i in range(8): a = i * .785 + .2 + k.rng.normal() * .07; log(k, (math.cos(a) * .80, .07, math.sin(a) * .80), (math.cos(a + 2.7) * .13, .90 + .16 * k.rng.random(), math.sin(a + 2.7) * .13), .062 + .026 * k.rng.random(), (.21, .14, .088) if i % 3 else (.30, .22, .145), (.30, .72))
    for i in range(3): a = i * 2.1 + .9; log(k, (math.cos(a) * .52, .13, math.sin(a) * .52), (math.cos(a + 2.5) * .50, .20, math.sin(a + 2.5) * .50), .058, (.10, .07, .05), (.1, .5))
    for i in range(46): a, r = k.rng.random() * 6.28, .62 * k.rng.random() ** .6; k.fix(*emb(k, (math.cos(a) * r, .10 + .10 * (1 - r), math.sin(a) * r), .05 + .04 * k.rng.random()), (1., .26 + .22 * k.rng.random(), .045), FLAT, EMBI, 0., 0., .75 + .25 * k.rng.random())
    for i in range(4):
        a = i * PI / 2 + PI / 4; k.push((math.cos(a) * 2.75, 0, math.sin(a) * 2.75), ry(-a + PI / 2)); k.lathe((-.95, .23, 0), [(0, 0), (0, .235), (1.9, .225), (1.9, 0)], 14, (.27, .185, .115), BEAM, R=rz(-PI / 2), moss=.5); k.box((0, .42, 0), (1.72, .05, .30), (.42, .29, .18), BEAM, bev=.015); [k.lathe((s * .955, .23, 0), [(-.002, .225), (.002, 0)], 14, (.52, .38, .24), DECK, R=rz(-s * PI / 2)) for s in (1, -1)]; k.pop()
    return k
def stall():
    '''장터 노점: 꽃과 채소'''
    k = Kit(99); awning(k, -1.35, 1.35, 2.35, -.55, 1.98, .85, (.16, .33, .26), (.84, .76, .58), 7, posts=True); [k.beam((x, -.1, -.50), (x, 2.38, -.50), .10, .10, WOOD, up=(0, 0, 1)) for x in (-1.29, 1.29)]; k.beam((-1.4, 2.33, -.5), (1.4, 2.33, -.5), .08, .09, WOOD); table(k, (0, 0, .10), 2.4, .80, .80); T = .83; [crate(k, (-.88 + i * .58, T, .12), (.52, .16, .56), yaw=k.rng.normal() * .04, open_=balls(c, r, n)) for i, (c, r, n) in enumerate((((.74, .10, .06), .062, 20), ((.24, .40, .08), .085, 12), ((.82, .46, .08), .070, 16), ((.42, .14, .34), .070, 16)))]; [pot(k, (-1.0 + i * .52, 0, 1.15 + .12 * (i % 2)), .16, .22, kind=0, fl=[((.9, .2, .25), (.95, .6, .65)), ((.98, .75, .30), (.95, .9, .6)), ((.6, .45, .85), (.85, .75, .95)), ((.95, .92, .9), (.95, .7, .75)), ((.95, .5, .15), (.98, .75, .3))][i]) for i in range(5)]; return k
def flags():
    '''광장 위로 걸린 줄 깃발 하나 (길이 9)'''
    k = Kit(100); bunting(k, (0, 0, 0), (9, 0, 0), 15, [(.62, .13, .10), (.80, .70, .50), (.10, .30, .32), (.78, .48, .12), (.36, .20, .44)], .75, .27); return k
def pole():
    k = Kit(101); k.beam((0, -.2, 0), (0, 4.6, 0), .13, .13, WOOD, up=(0, 0, 1), bev=.02); k.box((0, .10, 0), (.40, .34, .40), STONE, RUB, bev=.05, moss=.6); k.lathe((0, 4.6, 0), [(0, .08), (.04, .12), (.14, .13), (.24, .05), (.30, 0)], 12, GOLD, MET); return k
# ---------------------------------------------------------------- 풍차와 이웃집
def mill():
    k = Kit(111); TL = (.30, .105, .066); r0, r1, h1, r2, h2 = 2.75, 2.35, 3.3, 1.55, 8.8; k.lathe((0, -.4, 0), [(0, r0 + .06), (h1 + .4, r1)], 24, STONE, RUB, moss=.5); n = 8; a_ = [PI / 8 + i * PI / 4 for i in range(n)]
    for i in range(n):
        a, b = a_[i], a_[(i + 1) % n]; f = lambda an, t: ((r1 + (r2 - r1) * t) * math.cos(an) * 1.04, h1 + (h2 - h1) * t, (r1 + (r2 - r1) * t) * math.sin(an) * 1.04)
        for j in range(5): t0, t1 = j / 5, (j + 1) / 5; k.quad(f(b, t0), f(a, t0), f(a, t1), f(b, t1), (.43, .33, .23), SIDE, .5, uv=(i * 1.3, h1 + (h2 - h1) * t0))
        k.beam(f(a, 0), f(a, 1.0), .19, .19, WOOD, up=(math.cos(a), 0, math.sin(a)), seg=2)
        for t in (.0, .5, .99): k.beam(f(a, t), f(b, t), .13, .16, WOOD, caps=False)
    k.box((0, h1 - .04, 0), (.01, .01, .01)); k.lathe((0, h1 - .10, 0), [(0, r1), (0, r1 + 1.05), (.10, r1 + 1.05), (.10, r1)], 24, (.36, .25, .15), SIDE)
    for i in range(16): a = i / 16 * 2 * PI; R = r1 + .95; k.beam((math.cos(a) * R, h1, math.sin(a) * R), (math.cos(a) * R, h1 + .92, math.sin(a) * R), .08, .08, WOOD, up=(0, 0, 1)); b = a + 2 * PI / 16; [k.beam((math.cos(a) * R, h1 + yy, math.sin(a) * R), (math.cos(b) * R, h1 + yy, math.sin(b) * R), .06, .08, WOOD, caps=False) for yy in (.46, .90)]; i % 2 == 0 and k.cbeam((math.cos(a) * (r1 + .02), h1 - 1.05, math.sin(a) * (r1 + .02)), (math.cos(a) * (r1 + .2), h1 - .3, math.sin(a) * (r1 + .2)), (math.cos(a) * (r1 + .85), h1 - .12, math.sin(a) * (r1 + .85)), .12, .13)
    k.push((0, 0, r0 - .22)); door(k, 0, 1.05, 2.1, col=(.13, .22, .20)); k.pop()
    for a, yy, rr in ((.9, 1.35, 2.62), (2.3, 1.5, 2.6), (PI / 2, 5.0, 2.12), (PI / 2 + PI / 2, 5.2, 2.10), (0, 5.2, 2.1)): k.push((math.cos(a) * rr, yy, math.sin(a) * rr), ry(PI / 2 - a)); window(k, 0, 0, .75, .95, box=yy < 2, sh=None); k.pop()
    cone(k, h2 - .12, r2 + .72, 2.7, TL, 1.3, moss=.35, fin=True); hub = (0., h2 - .25, r2 + .95); k.beam((0, hub[1], -.6), (0, hub[1], hub[2] + .30), .32, .32, WOOD, bev=.05)
    q = Kit(112); q.lathe((0, 0, 0), [(-.18, 0), (-.18, .30), (.0, .36), (.18, .30), (.30, .16), (.34, 0)], 12, WOOD, BEAM, R=rx(PI / 2))
    for i in range(4):
        q.push((0, 0, 0), rz(i * PI / 2 + .3)); L = 4.9; q.beam((0, .1, 0), (0, L, 0), .13, .15, WOOD, up=(0, 0, 1)); w = 1.15
        for j in range(12): yy = 1.0 + (L - 1.1) * j / 11; q.beam((-.12, yy, .04), (w, yy, .10), .045, .05, (.36, .25, .15), up=(0, 0, 1), caps=False)
        for x in (w * .5, w): q.beam((x, 1.0, .04 + .06 * x), (x, L - .1, .04 + .06 * x), .045, .05, (.36, .25, .15), up=(0, 0, 1))
        for s2 in (1, -1):
            P = []; T = []; I = []
            for a in range(4):
                for b in range(9): x = .02 + (w - .05) * a / 3; yy = 1.05 + (L - 1.2) * b / 8; P.append((x, yy, .09 + .06 * x + .07 * math.sin(a / 3 * PI) * (.6 + .4 * math.sin(b * 1.4)) + .006 * s2)); T.append((x, yy))
            for a in range(3):
                for b in range(8): u = a * 9 + b; I += [u, u + 1, u + 9, u + 1, u + 10, u + 9]
            q.fix(P, np.tile(A(0, 0, s2), (len(P), 1)), T, (.76, .69, .56), CLO, I, 0., 0.)
        q.pop()
    k.sub = {'sail': (q, hub)}; barrel(k, (1.6, 0, r0 + .35)); [k.lathe((-1.5 - .1 * i, 0, r0 + .25 + i * .55), [(0, 0), (.02, .24), (.16, .30), (.42, .26), (.56, .13), (.60, .10), (.68, .15), (.70, 0)], 14, (.52, .43, .29), CLO, wob=.18) for i in range(2)]; return k
def _cot(seed, TL, W, D, H, shc, dc, rise=2.35, dm=1):
    k = Kit(seed); x0, x1, z0, z1 = -W / 2, W / 2, -D / 2, D / 2; y = .20; plinth(k, W, D, y); sh = dict(sh=shc); wall(k, (x0, z1), (x1, z1), y, H, [(1.25, .95, .9, 1.0, 'win', sh), (W / 2 + .1, .95, 0, 2.02, 'door', dict(col=dc)), (W - 1.15, .95, .9, 1.0, 'win', sh)], brace=0); wall(k, (x1, z1), (x1, z0), y, H, [(D / 2, 1., .9, 1.0, 'win', sh)]); wall(k, (x1, z0), (x0, z0), y, H); wall(k, (x0, z0), (x0, z1), y, H, [(D / 2, 1., .9, 1.0, 'win', sh)]); [corner(k, x, z, y, H) for x in (x0, x1) for z in (z0, z1)]
    G = Gable(W, D, y + H, rise, .55, .72, 1.32, .08, .22); G.build(k, TL, moss=.5)
    if dm: dormer(k, -.1, G, .58, 1.35, 1.05, 1, np.array(TL) * 1.08)
    chimney(k, x1 - 1.2, -.9, y + H + .8, y + H + rise + .95, .6, 1); pot(k, (x0 + .5, 0, z1 + .5), .22, .3); lantern(k, (W / 2 - W / 2 + .1 + .78, y + 1.62, z1 + .24), .9); barrel(k, (x1 + .42, 0, .5), .8, .29); return k
def cota(): return _cot(121, (.21, .17, .13), 5.8, 4.6, 2.45, (.42, .13, .10), (.12, .20, .28))
def cotb(): return _cot(122, (.44, .20, .075), 6.6, 4.8, 2.45, (.13, .28, .20), (.36, .13, .07), 2.6, 0)
ALL = {}
def bake(names, out):
    import time
    for n in names: t = time.time(); k = globals()[n](); d = k.done(); v = len(d['pos']); sub = getattr(k, 'sub', {}); print(n, v, len(d['idx']) // 3, mdl.save(f'{out}/{n}.bin', {'a': d, **{a: q[0].done(False) for a, q in sub.items()}}, dict(at={a: q[1] for a, q in sub.items()})) // 1024, 'KB', d['pos'].min(0).round(2), d['pos'].max(0).round(2), round(time.time() - t, 1), 's', flush=True)
if __name__ == '__main__': bake(sys.argv[2:], sys.argv[1])
