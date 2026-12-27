"""사냥터 땅 만들기: 방과 길 배치 -> 높이 -> 침식 -> 물 -> 나무와 바위 자리 -> 햇빛과 그늘 지도. 결과는 assets/f_이름/ 에 저장."""
import sys, os, math, time, json, gzip, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from numba import njit, prange
from nz import *
N, CELL = 641, .6; SIZE = (N - 1) * CELL; X0 = -SIZE / 2
S = .2
F = {
 'spring': dict(bush=[('bush', .42), ('azalea', .30), ('fern', .28)], nbush=900, seed=11, W=1480, H=1100, rooms=[['캠프',190,890,95,2.2],['꽃길 들판',480,800,150,3.4],['버찌 언덕',900,880,150,8.6],['이끼 샘터',520,420,165,1.2],['큰나무 그늘',990,470,175,6.2],['달팽이 쉼터',1290,700,115,11.5]],
    links=[[0,1],[1,2],[1,3],[2,4],[3,4],[4,5],[2,5]], rise=(7, 24), cliff=.35, pond=(430, 330, 15.5, -.35), tree=[('cherry', .72), ('cherry2', .28)], tsp=6.2, rock=('mossy',), nrock=62, big=(990, 400, 'elder'), sun=(36, 118), edge=0),
 'summer': dict(bush=[('bush', .5), ('fern', .5)], nbush=700, seed=23, W=1480, H=1140, rooms=[['캠프',750,1010,92,3.4],['조개 모래밭',750,760,155,1.7],['산호 여울',370,640,152,-.22],['수박밭',1120,650,165,2.5],['파도 광장',750,370,180,.75],['그늘 바위',310,270,116,2.4]],
    links=[[0,1],[1,2],[1,3],[2,4],[3,4],[2,5],[4,5]], rise=(3, 17), cliff=.42, wl=0., sea=[(0, -1, 60), (-1, 0, 96)], tree=[('palm', .58), ('palm2', .42)], tsp=6.4, thin=.62, nrock=70, big=None, sun=(50, 60), edge=0, dry=1,
    deco=[('melon', 'r3', 34, .55, 1.25), ('shellA', 'shore', 40, .6, 1.3), ('shellB', 'shore', 44, .6, 1.4), ('seastar', 'shore', 26, .7, 1.3), ('coral', 'r2', 46, .6, 1.7), ('driftwood', 'shore', 9, .8, 1.3)]),
 'autumn': dict(bush=[('bushy', .4), ('bushr', .32), ('ferny', .28)], nbush=900, seed=37, W=1480, H=1020, rooms=[['캠프',180,200,90,12.5],['낙엽 비탈',430,320,145,9.2],['버섯 두렁',420,700,155,3.4],['붉은 벼랑',850,270,155,8.4],['밤나무 터',870,700,180,3.2],['바스락 굴',1270,480,120,6.4]],
    links=[[0,1],[1,2],[1,3],[2,4],[3,4],[4,5],[3,5]], rise=(5, 19), cliff=.75, tree=[('maple', .44), ('maple2', .22), ('mapley', .22), ('maple2y', .12)], tsp=6.6, nrock=80, big=None, sun=(27, 205), edge=0, pond=(330, 790, 9.5, -.3), pr=2,
    deco=[('stump', 'edge', 12, .7, 1.4), ('log', 'edge', 9, .8, 1.3), ('burr', 'r4', 46, .6, 1.2), ('burr', 'edge', 30, .5, 1.), ('toad', 'r2', 40, .6, 1.8), ('toad', 'edge', 26, .5, 1.3)]),
 'winter': dict(bush=[('bushw', 1.)], nbush=520, seed=53, W=1480, H=1100, rooms=[['캠프',1300,930,90,4.4],['눈꽃 들',1050,800,150,3.4],['얼음 거울',610,870,155,1.],['은빛 능선',1090,380,160,10.2],['바람 고개',580,430,182,7.2],['솜눈 둥지',210,690,118,9.6]],
    links=[[0,1],[1,2],[1,3],[2,4],[3,4],[2,5],[4,5]], rise=(6, 24), cliff=.42, lake=(2, 27.5), tree=[('pine', .40), ('pine2', .28), ('frost', .32)], tsp=6.2, nrock=74, big=None, sun=(22, 150), edge=0,
    deco=[('icespike', 'edge', 30, .7, 1.9), ('icespike', 'lake', 16, .6, 1.4), ('snowlump', 'edge', 40, .7, 1.8), ('snowman', 'camp', 2, .9, 1.1)]),
 'sky': dict(bush=[('bush', .4), ('azalea', .3), ('bushr', .3)], nbush=90, seed=71, W=1160, H=860, rooms=[['캠프',170,470,84,9.4],['구름마당',680,450,268,8.]], links=[[0,1]], rise=(3, 12), cliff=.5, isle=1, tree=[('cherry', .3), ('oak', .2), ('maple', .25), ('frost', .25)], tsp=7.6, nrock=46, big=None, sun=(30, 300), edge=0,
    deco=[('crystal', 'edge', 26, .7, 2.), ('icespike', 'edge', 6, .6, 1.2), ('toad', 'edge', 10, .5, 1.)]),
 'village': dict(bush=[('bush', .45), ('azalea', .3), ('fern', .25)], nbush=900, seed=59, W=860, H=640, s=.13, cell=.4, rooms=[['모닥불 광장',430,330,205,2.6],['대장간 길',236,300,70,3.2],['장터',655,320,84,2.7],['문 앞',430,545,58,1.9],['언덕',418,158,76,4.4],['주방 앞',672,404,62,2.6],['공방 앞',222,418,58,2.6],['집 앞',318,140,52,4.4]], links=[[0,1],[0,2],[0,3],[0,4],[0,5],[0,6],[4,7]], rise=(4, 17), cliff=.3, tree=[('oak', .5), ('cherry', .2), ('maple', .12), ('cherry2', .18)], tsp=7.2, nrock=34, big=(505, 12, 'elder'), sun=(35, 128), edge=0, plaza=(430, 338, 9.), deco=[],
    # 건물 자리: 이름, x, z, 방향, (편평한 땅 반지름)
    place=[('smith', -25.2, -13.65, 0, 7.5), ('shop', 29.0, -14.2, -.12, 6.5), ('cook', 34.0, 12.6, -1.5, 8.5), ('gem', -30.0, 13.6, 1.45, 6.5), ('elder', 0, -22.2, 0, 11.5), ('home', -17.5, -27.5, .62, 6.5), ('board', 12.6, -12.0, -.8, 4), ('gate', 0, 35.6, 3.14159, 9), ('mill', -36, -31, .75, 6), ('cota', 21.5, -31, -.45, 6), ('cotb', -40, 0, 1.4, 6.5), ('cota', 43.5, -3.5, -1.5, 6), ('cotb', 26, 29.5, -2.5, 6.5), ('cota', -24, 31, 2.5, 6),
      ('hearth', 0, 2.3, 0), ('well', 10.4, 11.6, .5), ('stall', 17.6, -7.4, -1.1), ('stall', 21.8, 3.6, -1.75), ('cart', 22.4, -14.4, .9), ('cart', -34.6, -6.6, 2.2), ('hay', -33.0, -10.2, .4), ('hay', -29.4, -26.0, 1.2), ('dummy', -7.3, 15.3, 2.7), ('target', -11.4, 17.4, 2.2),
      ('pole', 6.4, 8.7, 0), ('pole', -6.4, 8.7, 0), ('pole', 6.4, -4.1, 0), ('pole', -6.4, -4.1, 0),
      ('post', 4.0, 17.2, -1.57), ('post', -4.0, 24.6, 1.57), ('post', 4.0, 30.2, -1.57), ('post', -13.6, -6.4, .4), ('post', -19.6, 2.4, 2.8), ('post', 13.4, -3.6, .3), ('post', 24.8, -3.2, 2.6), ('post', -4.6, -10.6, 1.4), ('post', 4.8, -13.6, -1.5), ('post', 18.8, 9.8, 2.9), ('post', -17.8, 9.0, 2.9), ('post', -11.6, -17.6, .9),
      ('fence', -20.0, -20.6, 1.1), ('fence', -21.0, -22.6, 1.1), ('fence', 9.6, -17.6, .1), ('fence', 11.8, -17.9, .15), ('fence', -9.0, 22.6, .7), ('fence', -10.7, 24.0, .7), ('fence', 9.2, 21.2, -.6), ('fence', 11.0, 22.5, -.65), ('fence', 24.6, 18.4, -.3), ('fence', 26.7, 19.1, -.35)],
    road=[[(0, 28), (0, 36), (1.5, 48), (9, 64), (24, 82)]]),
}
S0 = .2
# 건물마다: 부딪히는 네모 (x0, z0, x1, z1) 와 동그라미 (x, z, r), 해를 가리는 덩이 (x, z, 밑, 위, 반지름)
SOL = {'smith': ([(-4.3, -2.9, 4.3, 2.9)], [(5.1, -.7, .7), (5.0, .3, .5), (-4.7, -1.3, .5)], [(-2, 0, 0, 5.4, 3.4), (2, 0, 0, 5.4, 3.4)]), 'shop': ([(-3.3, -2.5, 3.3, 3.0)], [(3.6, 3.3, .7), (3.6, 4.1, .6), (3.9, -.6, .6), (-3.7, .6, .7), (-1.6, 3.9, .15), (2.9, 3.9, .15)], [(-1, 0, 0, 8.2, 3.7), (1, 0, 0, 8.2, 3.7)]), 'cook': ([(-3, -5.4, 4.2, -.8), (-2.5, -.7, -.3, .4)], [(1.1, .75, 1.15), (-1.0, 2.05, .85), (-2.1, 2.05, .85), (2.75, 3.1, .22), (0, 3.1, .22), (-2.75, 3.1, .22), (3.5, .7, .8), (3.47, -.6, .4), (-3.6, .5, .6)], [(0, -3.1, 0, 5.2, 3.6), (0, 1.4, 2.4, 4.4, 3.2)]),
 'gem': ([], [(0, 0, 3.05), (-2.6, -1.5, 1.55), (1.75, 4.0, .75), (2.35, 3.85, .7), (-1.75, 3.6, .55), (3.75, .3, .5)], [(0, 0, 0, 7.4, 3.5), (-2.6, -1.5, 0, 8.6, 1.8)]), 'elder': ([(-7, -3.4, 7, 2.2), (-3.7, -4.9, 3.7, 3.7), (-2.4, 3.6, 2.4, 6.6)], [], [(-4.6, -.6, 0, 5.6, 3.6), (4.6, -.6, 0, 5.6, 3.6), (0, -.6, 0, 8, 4.4), (0, 4.4, 2, 5, 2.4)]), 'home': ([(-4.0, -2.4, 3.2, 2.4)], [(1.7, 3.35, .55), (2.4, 3.3, .55), (-1.45, 4.6, .15), (-1.95, 2.95, .45), (4.1, -1.6, .1), (4.3, 1.9, .1)], [(-1.4, 0, 0, 4.9, 3.), (1.4, 0, 0, 4.9, 3.)]), 'board': ([(-1.95, -.12, 1.95, .5)], [(-2.5, .25, .3), (2.5, .25, .3)], [(0, 0, .5, 3.6, 1.4)]),
 'gate': ([(3.0, -.75, 9.2, .75), (-9.2, -.75, -3.0, .75)], [(2.6, 1.3, .4), (-2.6, 1.3, .4), (3.6, 1.75, .35), (-3.6, 1.75, .35)], [(0, 0, 4.6, 6.8, 3.2), (3.4, 0, 0, 5.6, .8), (-3.4, 0, 0, 5.6, .8)]), 'mill': ([], [(0, 0, 3.0)], [(0, 0, 0, 11, 2.7)]), 'cota': ([(-2.9, -2.3, 2.9, 2.3)], [], [(-1.2, 0, 0, 5, 2.9), (1.2, 0, 0, 5, 2.9)]), 'cotb': ([(-3.3, -2.4, 3.3, 2.4)], [], [(-1.5, 0, 0, 5.2, 3.), (1.5, 0, 0, 5.2, 3.)]),
 'hearth': ([], [(0, 0, 1.35)] + [(1.945 + a, 1.945 + b, .32) for a, b in ()] + [(math.cos(q) * 2.75 - math.sin(q) * o, math.sin(q) * 2.75 + math.cos(q) * o, .34) for q in (.785, 2.356, 3.927, 5.498) for o in (-.7, 0, .7)], []), 'well': ([], [(0, 0, 1.0)], []), 'stall': ([(-1.35, -.6, 1.35, .6)], [], [(0, 0, 1.6, 2.6, 1.2)]), 'cart': ([(-.75, -1.0, .75, 1.0)], [], []), 'hay': ([], [(0, 0, .5), (.8, .1, .5)], []), 'dummy': ([], [(0, 0, .42)], []), 'target': ([], [(0, 0, .5)], []), 'pole': ([], [(0, 0, .2)], []), 'post': ([], [(0, 0, .2)], []), 'fence': ([(-1.1, -.08, 1.1, .16)], [], [])}
def solids(place):
    out = []; occ = []; boxes = []
    for q in place:
        n, x, z, r = q[:4]; c, s = math.cos(r), math.sin(r); W = lambda a, b: (x + a * c + b * s, z - a * s + b * c)
        if n not in SOL: continue
        for x0, z0, x1, z1 in SOL[n][0]:
            w, d = x1 - x0, z1 - z0; R = min(w, d) / 2; m = max(1, int(math.ceil(max(w, d) / max(R * 1.1, .18)))); L = max(w, d) - 2 * R
            rr = R * 1.06
            for i in range(m + 1): t = i / m; a, b = (x0 + R + L * t, (z0 + z1) / 2) if w >= d else ((x0 + x1) / 2, z0 + R + L * t); out.append([*W(a, b), rr])
            if R > .6: [out.append([*W(a, b), .5]) for a in (x0 + .5, x1 - .5) for b in (z0 + .5, z1 - .5)]
            boxes.append((x, z, r, x0, z0, x1, z1))
        out += [[*W(a, b), q_] for a, b, q_ in SOL[n][1]]; occ += [(*W(a, b), y0, y1, q_) for a, b, y0, y1, q_ in SOL[n][2]]
        boxes += [(x, z, r, a - q_, b - q_, a + q_, b + q_) for a, b, q_ in SOL[n][1] if q_ > .3]
    return out, occ, boxes
@njit(fastmath=True, cache=True)
def seg(px, pz, ax, az, bx, bz):
    dx, dz = bx - ax, bz - az; t = clp(((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz), 0., 1.)
    return math.hypot(px - ax - dx * t, pz - az - dz * t), t

@njit(parallel=True, fastmath=True, cache=True)
def shape(N, cell, x0, R, L, seed, rise0, rise1, cliff, edge, isle, sc):
    H = np.zeros((N, N), np.float32); D = np.zeros((N, N), np.float32); P = np.zeros((N, N), np.float32)
    for j in prange(N):
        for i in range(N):
            x = x0 + i * cell; z = x0 + j * cell
            wx = x + 7 * fbm(x * .021, .3, z * .021, 3, seed + 1); wz = z + 7 * fbm(x * .021, 5.3, z * .021, 3, seed + 2)
            d = 1e9; sw = 0.; sh = 0.; pd = 1e9
            for a in range(R.shape[0]):
                q = math.hypot(wx - R[a, 0], wz - R[a, 1]) - R[a, 2]; k = 9. * sc; e = clp(.5 + .5 * (d - q) / k, 0., 1.); d = d * (1 - e) + q * e - k * e * (1 - e) if d < 1e8 else q
                w = 1 / (max(q + R[a, 2] * .55, 0.) + 3.) ** 3; sw += w; sh += w * R[a, 3]
            for b in range(L.shape[0]):
                a0, a1 = L[b, 0], L[b, 1]; q, t = seg(wx, wz, R[a0, 0], R[a0, 1], R[a1, 0], R[a1, 1]); pd = min(pd, q)
                q2 = q - 8.5 * sc; k = 9. * sc; e = clp(.5 + .5 * (d - q2) / k, 0., 1.); d = d * (1 - e) + q2 * e - k * e * (1 - e)
                w = .8 / (max(q - 4., 0.) + 3.) ** 3; t = t * t * (3 - 2 * t); sw += w; sh += w * (R[a0, 3] * (1 - t) + R[a1, 3] * t)
            d += 2.6 * fbm(x * .06, 1.3, z * .06, 3, seed + 3) + .8 * gn(x * .22, 4.3, z * .22, seed + 4)
            h = sh / sw; h += .9 * fbm(x * .035, 2.3, z * .035, 3, seed + 5) + .16 * fbm(x * .23, 3.3, z * .23, 2, seed + 6)
            o = max(0., d); n = fbm(x * .017, 6.1, z * .017, 4, seed + 7); rg = ridge(x * .022, 8.8, z * .022, 5, seed + 8)
            am = rise0 + (rise1 - rise0) * clp(.45 + n * 1.5 + rg * .25, 0., 1.)
            up = am * sst(0., 34., o) * (.55 + .8 * rg) + o * .06
            c = sst(.02, .25, fbm(x * .03, 7.7, z * .03, 3, seed + 9) + cliff - .3); st = 4.6; q = up / st; f = q - math.floor(q); cl = (math.floor(q) + sst(.30, .62, f)) * st
            up = mix(up, cl, c * .8 * sst(1., 6., o))
            if isle > 0:
                q = max(0., o - 1.5); up = -34 * (1 - math.exp(-(q / 9.) ** 1.5)) * (.75 + .5 * rg) - 2.2 * sst(.3, 2.6, o) * (.6 + n)
                s1, s2, s3 = wor(x * .021, .5, z * .021, seed + 60); pk = sst(.30, .02, s1) * sst(26, 44, o) * (h01(int(s3 * 1e5), 3, 1, 5) if False else 1.); up += pk * (30 + 26 * n)
            H[j, i] = h + up; D[j, i] = d; P[j, i] = pd
    return H, D, P

@njit(fastmath=True, cache=True)
def erode(H, D, n, seed, amt):
    N = H.shape[0]; np.random.seed(seed)
    for k in range(n):
        x = np.random.random() * (N - 3) + 1; z = np.random.random() * (N - 3) + 1; dx = dz = 0.; sp = 1.; w = 1.; sd = 0.
        for t in range(46):
            i, j = int(x), int(z); u, v = x - i, z - j
            if i < 1 or j < 1 or i > N - 3 or j > N - 3: break
            a, b, c, d = H[j, i], H[j, i + 1], H[j + 1, i], H[j + 1, i + 1]; gx = (b - a) * (1 - v) + (d - c) * v; gz = (c - a) * (1 - u) + (d - b) * u; h = a * (1 - u) * (1 - v) + b * u * (1 - v) + c * (1 - u) * v + d * u * v
            dx = dx * .35 - gx * .65; dz = dz * .35 - gz * .65; l = math.hypot(dx, dz)
            if l < 1e-5: break
            dx /= l; dz /= l; x += dx; z += dz; i2, j2 = int(x), int(z)
            if i2 < 1 or j2 < 1 or i2 > N - 3 or j2 > N - 3: break
            u2, v2 = x - i2, z - j2; h2 = H[j2, i2] * (1 - u2) * (1 - v2) + H[j2, i2 + 1] * u2 * (1 - v2) + H[j2 + 1, i2] * (1 - u2) * v2 + H[j2 + 1, i2 + 1] * u2 * v2; dh = h2 - h
            cap = max(-dh, .008) * sp * w * 5.; soft = amt * (.15 + .85 * sst(-3., 8., D[j, i]))
            if sd > cap or dh > 0:
                q = min(dh, sd) if dh > 0 else (sd - cap) * .3
                sd -= q; H[j, i] += q * (1 - u) * (1 - v); H[j, i + 1] += q * u * (1 - v); H[j + 1, i] += q * (1 - u) * v; H[j + 1, i + 1] += q * u * v
            else:
                q = min((cap - sd) * .3, -dh) * soft; sd += q
                for jj in range(-1, 3):
                    for ii in range(-1, 3): 
                        e = max(0., 1.6 - math.hypot(ii - u, jj - v)); H[clp(j + jj, 0, N - 1), clp(i + ii, 0, N - 1)] -= q * e * .19
            sp = math.sqrt(max(0., sp * sp - dh * 3.)); w *= .97

@njit(fastmath=True, cache=True)
def bil(A, x, z):
    N = A.shape[0]; x = clp(x, 0., N - 1.001); z = clp(z, 0., N - 1.001); i, j = int(x), int(z); u, v = x - i, z - j
    return (A[j, i] * (1 - u) + A[j, i + 1] * u) * (1 - v) + (A[j + 1, i] * (1 - u) + A[j + 1, i + 1] * u) * v

@njit(parallel=True, fastmath=True, cache=True)
def light(H, cell, x0, M, T, sun, rays, water):
    """T: 나무 [x,z,밑,위,반지름,빽빽함]. 땅 높이에서 해가 보이는 정도와 하늘 트임."""
    N = H.shape[0]; out = np.zeros((M, M, 2), np.float32); size = cell * (N - 1); G = 48; gs = size / G
    cnt = np.zeros((G, G), np.int32); lst = np.zeros((G, G, 48), np.int32)
    for t in range(T.shape[0]):
        r = T[t, 4]
        for b in range(int(clp((T[t, 1] - r - x0) / gs, 0, G - 1)), int(clp((T[t, 1] + r - x0) / gs, 0, G - 1)) + 1):
            for a in range(int(clp((T[t, 0] - r - x0) / gs, 0, G - 1)), int(clp((T[t, 0] + r - x0) / gs, 0, G - 1)) + 1):
                if cnt[b, a] < 48: lst[b, a, cnt[b, a]] = t; cnt[b, a] += 1
    for j in prange(M):
        for i in range(M):
            px = x0 + (i + .5) / M * size; pz = x0 + (j + .5) / M * size; py = max(bil(H, (px - x0) / cell, (pz - x0) / cell), water) + .25
            sv = 0.; wv = 0.; sn = 0.
            for r in range(rays.shape[0] + 5):
                if r < 5: dx = sun[0] + (h01(i, j, r, 1) - .5) * .035; dy = sun[1] + (h01(i, j, r, 2) - .5) * .035; dz = sun[2] + (h01(i, j, r, 3) - .5) * .035
                else: dx, dy, dz = rays[r - 5]
                tr = 1.; t = .6; hz = math.hypot(dx, dz)
                for n in range(34):
                    x = px + dx * t; y = py + dy * t; z = pz + dz * t
                    if y > 90: break
                    gd = bil(H, (x - x0) / cell, (z - x0) / cell) - y
                    if gd > 0: tr *= max(0., 1 - gd * 1.2)
                    if tr < .02: break
                    st = max(.9, t * .16); a = int((x - x0) / gs); b = int((z - x0) / gs)
                    if 0 <= a < G and 0 <= b < G:
                        for c in range(cnt[b, a]):
                            q = lst[b, a, c]; cy = (T[q, 2] + T[q, 3]) * .5; ry = (T[q, 3] - T[q, 2]) * .5
                            e = ((x - T[q, 0]) / T[q, 4]) ** 2 + ((z - T[q, 1]) / T[q, 4]) ** 2 + ((y - cy) / ry) ** 2
                            if e < 1: tr *= math.exp(-T[q, 5] * st * (1 - e) * (.55 + 1.1 * h01(int(x * 1.6), int(y * 1.6), int(z * 1.6), 7)))
                    t += st
                if r < 5: sv += tr / 5
                else: wv += tr * dy; sn += dy
            out[j, i, 0] = sv; out[j, i, 1] = wv / sn
    return out

def main(k, assets):
    t0 = time.time(); f = F[k]; S = f.get('s', S0); CELL = f.get('cell', .6); SIZE = (N - 1) * CELL; X0 = -SIZE / 2; rng = np.random.default_rng(f['seed']); s = f['seed'] * 100
    wx = lambda x: (x - f['W'] / 2) * S
    wz = lambda y: (y - f['H'] / 2) * S
    R = np.array([[wx(r[1]), wz(r[2]), r[3] * S, r[4]] for r in f['rooms']], float); L = np.array(f['links'], np.int64)
    H, D, P = shape(N, CELL, X0, R, L, s, *f['rise'], f['cliff'], f['edge'], f.get('isle', 0), S / .2); erode(H, D, 260000, s, .9)
    from scipy.ndimage import gaussian_filter as gf
    H = np.where(D < 1, gf(H, 1.6), H).astype(np.float32)
    ii = np.arange(N) * CELL + X0; XX, ZZ = np.meshgrid(ii, ii); water = -99.
    fb = np.vectorize(lambda x, z, q, o, sd: fbm(x * q, .7, z * q, o, sd), otypes=[np.float32])
    n1 = fb(XX[::2, ::2], ZZ[::2, ::2], .05, 4, s + 50); n1 = np.kron(n1, np.ones((2, 2), np.float32))[:N, :N]; n1 = gf(n1, 1); n2 = fb(XX, ZZ, .16, 3, s + 51)
    wet = np.zeros((N, N), np.float32)
    if f.get('pond'):
        px, pz, pr, wl = f['pond']; px, pz = wx(px), wz(pz); q = np.hypot((XX - px) * .82, ZZ - pz) + n1 * 9 + n2 * 1.6; e = np.clip((pr - q) / 6.5, -1.2, 1); lv = wl + R[f.get('pr', 3), 3]
        bank = np.clip((pr + 7 - q) / 7, 0, 1); bank = bank * bank * (3 - 2 * bank); H = H * (1 - bank) + bank * (lv + .32 - np.clip(e, -.25, 1) * 2.1 + n2 * .1); water = lv; wet = np.clip((pr + 2.6 - q) / 3.2, 0, 1)
    sea = np.full((N, N), -99., np.float32)
    if f.get('sea'):
        for nx, nz, q in f['sea']: v = XX * nx + ZZ * nz - q; e = np.clip(.5 + .5 * (v - sea) / 26, 0, 1); sea = sea * (1 - e) + v * e + 26 * e * (1 - e)
        sea = sea + n1 * 16 + n2 * 2.; wl = water = f['wl']; bed = np.where(sea < 0, wl - sea * .062, wl - sea * .085 - np.maximum(sea - 12, 0) * .09) + n2 * .10; a = np.clip((sea + 24) / 22, 0, 1); a = a * a * (3 - 2 * a); b = np.clip((D + 3) / 9, 0, 1); b = np.maximum(b * b * (3 - 2 * b), np.clip((sea + 1) / 9, 0, 1)); H = (H * (1 - a * b) + bed * a * b).astype(np.float32); wet = np.clip((wl + .42 - H) / .36, 0, 1).astype(np.float32)
    if f.get('lake'):
        ri, lr = f['lake']; lv = R[ri, 3]; q = np.hypot(XX - R[ri, 0], ZZ - R[ri, 1]) + n1 * 10 + n2 * 1.8; b = np.clip((lr + 9 - q) / 9, 0, 1); b = b * b * (3 - 2 * b); H = np.where(q < lr, lv, H * (1 - b) + (lv + np.clip((q - lr) * .09, 0, .8) + .02) * b).astype(np.float32); wet = np.clip((lr - q) / .9 + .5, 0, 1).astype(np.float32)
    for x, z, r in f.get('keep', []): x, z = wx(x), wz(z); q = np.hypot(XX - x, ZZ - z); b = np.clip((r + 3 - q) / 4, 0, 1); b = b * b * (3 - 2 * b); H = (H * (1 - b) + float(bil(H, (x - X0) / CELL, (z - X0) / CELL)) * b).astype(np.float32)
    for q in f.get('place', []):
        if len(q) > 4: x, z, r = q[1], q[2], q[4]; g_ = np.hypot(XX - x, ZZ - z); b = np.clip((r + 3.5 - g_) / 4.5, 0, 1); b = b * b * (3 - 2 * b); H = (H * (1 - b) + float(bil(gf(H, 6), (x - X0) / CELL, (z - X0) / CELL)) * b).astype(np.float32)
    rd = np.full((N, N), 1e3, np.float32); base = None
    for pl in f.get('road', []):
        for (ax, az), (bx, bz) in zip(pl, pl[1:]): dx, dz = bx - ax, bz - az; t = np.clip(((XX - ax) * dx + (ZZ - az) * dz) / (dx * dx + dz * dz), 0, 1); rd = np.minimum(rd, np.hypot(XX - ax - dx * t, ZZ - az - dz * t)).astype(np.float32)
        lv = float(bil(H, (pl[0][0] - X0) / CELL, (pl[0][1] - X0) / CELL)); b = np.clip((13 - rd - n2 * 3) / 9, 0, 1); b = b * b * (3 - 2 * b) * np.clip((ZZ - 30) / 4, 0, 1); H = (H * (1 - b) + (lv + np.maximum(ZZ - 40, 0) * .045 + n2 * .2) * b).astype(np.float32)
    gy, gx = np.gradient(H, CELL); slope = np.hypot(gx, gy)
    # 자리 잡기
    hq = lambda x, z: float(bil(H, (x - X0) / CELL, (z - X0) / CELL)); dq = lambda x, z: float(bil(D, (x - X0) / CELL, (z - X0) / CELL)); sq = lambda x, z: float(bil(slope.astype(np.float32), (x - X0) / CELL, (z - X0) / CELL)); wq = lambda x, z: float(bil(wet, (x - X0) / CELL, (z - X0) / CELL))
    trees = []; grid = {}
    def near(x, z, r):
        a, b = int(x // 8), int(z // 8)
        for i in range(a - 2, a + 3):
            for j in range(b - 2, b + 3):
                for q in grid.get((i, j), ()):
                    if math.hypot(q[0] - x, q[1] - z) < r + q[2]: return True
        return False
    def add(x, z, r): grid.setdefault((int(x // 8), int(z // 8)), []).append((x, z, r))
    if f.get('big'): bx, bz, bn = f['big']; bx, bz = wx(bx), wz(bz); trees.append([bn, bx, hq(bx, bz) - .3, bz, 1., .7]); add(bx, bz, 8)
    f['keepw'] = [(wx(x), wz(z), r) for x, z, r in f.get('keep', [])]
    f['keepw'] += [(q[1], q[2], q[4] * .82 if len(q) > 4 else 1.5) for q in f.get('place', [])] + [((a[0] * (1 - t) + b[0] * t), (a[1] * (1 - t) + b[1] * t), 3.6) for pl in f.get('road', []) for a, b in zip(pl, pl[1:]) for t in (0, .2, .4, .6, .8)]
    for x, z, r in f['keepw']: add(x, z, r)
    sol, occ, boxes = solids(f.get('place', []))
    isle = f.get('isle'); names = [t[0] for t in f['tree']]; pr = np.array([t[1] for t in f['tree']]); sp = f['tsp']; tries = 26000
    for a in range(tries):
        x, z = (rng.random(2) - .5) * (SIZE - 14); d = dq(x, z)
        if isle:
            if not (-8 < d < -.6) or sq(x, z) > .8 or (d < -3 and rng.random() > .25): continue
        else:
            if d < -3.2 or wq(x, z) > .02 or sq(x, z) > 1.25: continue
            if d < 1.2 and rng.random() > .10: continue
            if f.get('thin') and rng.random() < f['thin'] * (1 if d > 14 else .55): continue
            if f.get('sea') and float(bil(sea, (x - X0) / CELL, (z - X0) / CELL)) > -7: continue
        r = sp * (.42 + .16 * rng.random()) * (1.45 if d < 1.2 else 1 + max(0, d - 45) * .006)
        if near(x, z, r): continue
        add(x, z, r); sc = .78 + .5 * rng.random(); trees.append([names[int(rng.choice(len(names), p=pr))], x, hq(x, z) - .15, z, sc, rng.random() * 6.283])
    rocks = []
    for a in range(9000):
        if len(rocks) >= f['nrock']: break
        x, z = (rng.random(2) - .5) * (SIZE - 60); d = dq(x, z)
        if not (-5 < d < (0 if isle else 7)) or wq(x, z) > .75: continue
        if d < -1 and rng.random() > .12: continue
        sc = .7 + 2.4 * rng.random() ** 2.2
        if near(x, z, sc * 1.15): continue
        add(x, z, sc * 1.1); rocks.append([int(rng.integers(0, 6)), x, hq(x, z) - sc * .22, z, sc, rng.random() * 6.283])
    if f.get('pond'):
        for a in range(400):
            an = rng.random() * 6.283; rr = pr_ = f['pond'][2] + rng.normal() * 2.2; x, z = px + math.cos(an) * rr / .82, pz + math.sin(an) * rr; w = wq(x, z)
            if .15 < w < .95 and not near(x, z, .8): sc = .35 + 1.1 * rng.random() ** 2; add(x, z, sc * .8); rocks.append([int(rng.integers(0, 6)), x, hq(x, z) - sc * .25, z, sc, rng.random() * 6.283])
    if f.get('sea'):
        n0 = len(rocks); sq2 = lambda x, z: float(bil(sea, (x - X0) / CELL, (z - X0) / CELL))
        for a in range(9000):
            if len(rocks) > n0 + 46: break
            x, z = (rng.random(2) - .5) * (SIZE - 20); q = sq2(x, z)
            if not (2 < q < 70) or dq(x, z) < 3: continue
            sc = (.8 + 5.2 * rng.random() ** 2) * min(1, .3 + q / 25)
            if near(x, z, sc * 1.3): continue
            add(x, z, sc * 1.2); rocks.append([int(rng.integers(0, 6)), x, hq(x, z) - sc * .18, z, sc, rng.random() * 6.283])
    deco = []
    for kind, where, cnt, s0, s1 in f.get('deco', []):
        got = 0; RD = {'coral': .8, 'stump': .8, 'log': 1.6, 'icespike': .9, 'crystal': .8, 'driftwood': 1.2, 'snowman': .8, 'snowlump': .9}.get(kind, .35)
        for a in range(cnt * 160):
            if got >= cnt: break
            if where[0] == 'r' and where[1:].isdigit(): q = R[int(where[1:])]; an = rng.random() * 6.283; rr = q[2] * rng.random() ** .5 * .98; x, z = q[0] + math.cos(an) * rr, q[1] + math.sin(an) * rr
            elif where == 'camp': q = R[0]; an = rng.random() * 6.283; rr = q[2] * (.62 + .25 * rng.random()); x, z = q[0] + math.cos(an) * rr, q[1] + math.sin(an) * rr
            else: x, z = (rng.random(2) - .5) * (SIZE - 60)
            d = dq(x, z); sc = s0 + (s1 - s0) * rng.random() ** 1.6
            if where == 'edge' and not ((-4.5 < d < -.8) if isle else (-4 < d < 2.5)): continue
            if where == 'lake' and not (.05 < wq(x, z) < .95 or (wq(x, z) <= .05 and float(bil(gf(wet, 6), (x - X0) / CELL, (z - X0) / CELL)) > .12)): continue
            if where == 'shore' and (not (-15 < float(bil(sea, (x - X0) / CELL, (z - X0) / CELL)) < 1.5) and not (d < 0 and hq(x, z) < .5) or hq(x, z) < -.12 or d > 8): continue
            if d > 6 or sq(x, z) > .7 or (kind == 'coral' and hq(x, z) > -.1) or (kind == 'melon' and hq(x, z) < .5): continue
            if RD > .5 and d < -14 and where[0] != 'r': continue
            if near(x, z, RD * sc): continue
            add(x, z, RD * sc * .8); deco.append([kind, x, hq(x, z), z, sc, rng.random() * 6.283]); got += 1
    bush = []; un = n1 / max(1e-6, float(np.abs(n1).max())); BP = f.get('bush', [])
    if BP:
        bn = [b[0] for b in BP]; bp = np.array([b[1] for b in BP], float); bp /= bp.sum(); g2 = {}; NB = f.get('nbush', 900)
        for a in range(60000):
            if len(bush) >= NB: break
            x, z = (rng.random(2) - .5) * (SIZE - 24); d = dq(x, z)
            if d < (-3.5 if isle else -2.2) or d > (-.7 if isle else 46) or wq(x, z) > .02 or sq(x, z) > (.8 if isle else 1.15): continue
            if d < 0 and rng.random() > .30: continue
            if d > 9 and rng.random() > .20: continue
            if f.get('sea') and (float(bil(sea, (x - X0) / CELL, (z - X0) / CELL)) > -5 or hq(x, z) < 1.7): continue
            c = float(bil(n2, (x - X0) / CELL, (z - X0) / CELL)); c2 = float(bil(P, (x - X0) / CELL, (z - X0) / CELL))
            if c < -.02 + .25 * (rng.random() - .5) or c2 < 2.4: continue
            sc = .62 + .75 * rng.random() ** 1.4
            if any(math.hypot(q[0] - x, q[1] - z) < q[2] * .92 for q in f.get('keepw', [])): continue
            hit = 0
            for i in range(int(x // 4) - 1, int(x // 4) + 2):
                for j in range(int(z // 4) - 1, int(z // 4) + 2):
                    for q in g2.get((i, j), ()): hit |= math.hypot(q[0] - x, q[1] - z) < .72 * (sc + q[2])
            if hit or any(math.hypot(r[1] - x, r[3] - z) < r[4] * .8 for r in rocks if abs(r[1] - x) < 6): continue
            kd = bn[int(rng.choice(len(bn), p=bp))] if rng.random() < .35 else bn[int(np.searchsorted(np.cumsum(bp), min(.999, max(0, .5 + float(bil(n1, (x - X0) / CELL, (z - X0) / CELL)) * 1.6))))]
            g2.setdefault((int(x // 4), int(z // 4)), []).append((x, z, sc)); bush.append([kd, x, hq(x, z) - .06, z, sc, rng.random() * 6.283])
    M = 768; el, az = math.radians(f['sun'][0]), math.radians(f['sun'][1]); sun = np.array([math.cos(el) * math.cos(az), math.sin(el), math.cos(el) * math.sin(az)])
    TS = {'cherry': (2.6, 8.4, 4.6, .30), 'cherry2': (2.2, 6.6, 3.7, .32), 'elder': (7, 25, 15, .16), 'maple': (2.8, 8.3, 4., .28), 'mapley': (2.8, 8.3, 4., .28), 'maple2': (2.0, 6.4, 3.6, .30), 'maple2y': (2.0, 6.4, 3.6, .30), 'oak': (2.8, 9.2, 5., .30), 'palm': (7., 10., 3., .16), 'palm2': (4.8, 7.6, 2.8, .16), 'pine': (.8, 8.6, 1.9, .34), 'pine2': (.5, 5.4, 1.4, .34), 'frost': (2.6, 8.4, 4.4, .13)}
    T = np.array([[t[1], t[3], t[2] + TS[t[0]][0] * t[4], t[2] + TS[t[0]][1] * t[4], TS[t[0]][2] * t[4], TS[t[0]][3]] for t in trees] + [[x, z, hq(x, z) + a, hq(x, z) + b, r, 2.2] for x, z, a, b, r in occ])
    g = (1 + 5 ** .5) / 2; rays = np.array([[math.cos(6.28318 * n / g) * math.sqrt(1 - y * y), y, math.sin(6.28318 * n / g) * math.sqrt(1 - y * y)] for n in range(22) for y in [((n + .5) / 22) ** .6 * .94 + .05]])
    lm = light(H, CELL, X0, M, T, sun, rays, water); lm = gf(lm, (.8, .8, 0))
    from PIL import Image
    up = lambda A: np.array(Image.fromarray(A.astype(np.float32)).resize((M, M), Image.BICUBIC))
    un1, un2, uP, uD, uS, uW = up(n1), up(n2), up(P), up(D), up(slope), up(wet)
    path = np.clip(1.25 - (uP + un1 * 5.5 + un2 * 2.2 - .2) / 1.9, 0, 1) * (uD < 4); camp = np.hypot(up(XX) - R[0, 0], up(ZZ) - R[0, 1]); path = np.maximum(path, np.clip((9 - camp + un2 * 4) / 3, 0, 1)); path = np.maximum(path, np.clip(uW * 1.4 - .1, 0, 1) * .9)
    if f.get('plaza'): px, pz, pr_ = f['plaza']; q = np.hypot(up(XX) - wx(px), up(ZZ) - wz(pz)) + un2 * 1.2; path = np.maximum(path, np.clip((pr_ - q) / .9, 0, 1))
    if f.get('road'): path = np.maximum(path * (up(ZZ) < 34), np.clip((2.5 + un2 * 1.6 - up(rd)) / 1.1, 0, 1))
    if boxes:  # 건물 둘레는 돌을 깔고 풀을 없앤다
        uX, uZ = up(XX), up(ZZ); foot = np.full((M, M), 9.)
        for x, z, r, x0, z0, x1, z1 in boxes: c, s_ = math.cos(r), math.sin(r); a = (uX - x) * c - (uZ - z) * s_; b = (uX - x) * s_ + (uZ - z) * c; qx, qz = np.maximum(np.maximum(x0 - a, a - x1), 0), np.maximum(np.maximum(z0 - b, b - z1), 0); foot = np.minimum(foot, np.hypot(qx, qz))
        path = np.maximum(path, np.clip((.85 + un2 * .8 - foot) / .6, 0, 1))
    if isle: path = np.minimum(path, np.clip(-uD / 2, 0, 1))
    if f.get('lake'): path = path * (1 - uW)
    moss = np.clip(.5 + un1 * 2.4 - (lm[..., 1] - .45) * 1.4, 0, 1)
    grass = np.clip(1.15 + un1 * 1.9 + un2 * .7, .12, 1) * (1 - np.clip(path * 1.25, 0, 1)) * np.clip((1.05 - uS) / .35, 0, 1) * (1 - np.clip(uW * 1.5, 0, 1)) * np.clip(.35 + lm[..., 1] * 1.1, 0, 1)
    if f.get('sea'): uh = up(H); grass = grass * np.clip((uh - 1.5 - un1 * 2.2) / 1.1, 0, 1) * (.35 + .65 * np.clip((uD + 3) / 6, 0, 1)); moss = np.clip((uh - 2.6 - un1 * 3) / 1.6, 0, 1) * np.clip((uD + 5) / 7, 0, 1); path = path * .8 * np.clip((uh - .9) / .7, 0, 1)
    if isle: grass = grass * np.clip((1.2 - uD) / 1.6, 0, 1)
    if k == 'winter': grass = grass * np.clip(un1 * 3.4 - .15, 0, 1) * .8
    out = f'{assets}/f_{k}'; os.makedirs(out, exist_ok=True); q8 = lambda *c: (np.clip(np.stack(c, -1), 0, 1) * 255 + .5).astype(np.uint8)
    Image.fromarray(q8(lm[..., 0], lm[..., 1], uW)).save(out + '/land.webp', quality=92, method=6); Image.fromarray(q8(path, moss, grass)).save(out + '/mask.webp', quality=92, method=6)
    if isle:  # 빗물이 파먹은 벼랑 가장자리는 걸을 수 있는 땅에서 뺀다: 가파른 곳을 막고 거리를 다시 잰다
        from scipy.ndimage import label, distance_transform_edt as edt, binary_opening as bop, binary_fill_holes as fill
        q = np.hypot(*np.gradient(gf(H, 1.), CELL)); ok = bop((D < 0) & (q < .62), iterations=2); lb, _ = label(ok); ok = lb == lb[int((R[1, 1] - X0) / CELL), int((R[1, 0] - X0) / CELL)]; ok = fill(ok); D = np.maximum(D, (edt(~ok) - edt(ok)) * CELL + .25).astype(np.float32)
    lo, hi = float(H.min()), float(H.max()); hh = ((H - lo) / (hi - lo) * 65535 + .5).astype(np.uint16); dd = np.clip((D + 32) * 2, 0, 255).astype(np.uint8)[::2, ::2]
    dl = hh.astype(np.int32); dl = np.diff(dl, axis=1, prepend=0).astype(np.int16)
    open(out + '/h.bin', 'wb').write(gzip.compress(dl.tobytes() + dd.tobytes(), 9))
    json.dump(dict(n=N, cell=CELL, lo=lo, hi=hi, nd=dd.shape[0], water=None if water < -50 else round(float(water), 3), sun=[round(float(v), 4) for v in sun], rooms=[dict(n=r[0], x=round(R[i, 0], 2), z=round(R[i, 1], 2), r=round(R[i, 2], 2), y=round(hq(R[i, 0], R[i, 1]), 2)) for i, r in enumerate(f['rooms'])], links=f['links'],
        trees=[[t[0]] + [round(float(v), 2) for v in t[1:]] for t in trees], rocks=[[r[0]] + [round(float(v), 2) for v in r[1:]] for r in rocks], **({'bush': [[r[0]] + [round(float(v), 2) for v in r[1:]] for r in bush]} if bush else {}), **({'deco': [[r[0]] + [round(float(v), 2) for v in r[1:]] for r in deco]} if deco else {}), **({'place': [list(q[:4]) for q in f['place']], 'solid': [[round(float(v), 2) for v in q] for q in sol]} if f.get('place') else {}), **({'ice': 1} if f.get('lake') else {})), open(out + '/field.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    # 미리보기
    n = np.dstack([-gx, np.ones_like(H), -gy]); n /= np.linalg.norm(n, axis=2, keepdims=True); sh = np.clip((n * sun).sum(2), 0, 1); al = np.dstack([.16 + .1 * n1, .26 + .1 * n1, .09 + 0 * n1]); rk = np.clip((slope - .75) / .3, 0, 1)[..., None]; al = al * (1 - rk) + np.array([.33, .31, .28]) * rk
    pm = np.array(Image.fromarray((path * 255).astype(np.uint8)).resize((N, N)))[..., None] / 255.; al = al * (1 - pm) + np.array([.42, .32, .22]) * pm; al = np.where((H < water)[..., None], np.array([.05, .2, .25]), al); al = np.where((wet > .5)[..., None] & bool(f.get('lake')), np.array([.3, .5, .6]), al); lu = np.array(Image.fromarray((lm[..., 0] * 255).astype(np.uint8)).resize((N, N)))[..., None] / 255.; sk = np.array(Image.fromarray((lm[..., 1] * 255).astype(np.uint8)).resize((N, N)))[..., None] / 255.
    im = al * (sh[..., None] * lu * 1.6 + sk * .7); pim = Image.fromarray((np.clip(im, 0, 1) ** (1 / 2.2) * 255).astype(np.uint8)); from PIL import ImageDraw; dr = ImageDraw.Draw(pim)
    for i, r in enumerate(R): cx, cy = (r[0] - X0) / CELL, (r[1] - X0) / CELL; dr.ellipse([cx - r[2] / CELL, cy - r[2] / CELL, cx + r[2] / CELL, cy + r[2] / CELL], outline=(255, 240, 80))
    for t in trees: cx, cy = (t[1] - X0) / CELL, (t[3] - X0) / CELL; dr.point([cx, cy], fill=(255, 90, 160))
    for t in deco: cx, cy = (t[1] - X0) / CELL, (t[3] - X0) / CELL; dr.point([cx, cy], fill=(90, 255, 255))
    pim.save(sys.argv[3] if len(sys.argv) > 3 else out + '/prev.png')
    print(k, 'bush', len(bush), 'deco', len(deco), 'h', round(lo, 1), round(hi, 1), 'trees', len(trees), 'rocks', len(rocks), 'water', water, {n: os.path.getsize(f'{out}/{n}') // 1024 for n in os.listdir(out)}, round(time.time() - t0, 1), 's')
if __name__ == '__main__': main(sys.argv[1], sys.argv[2])
