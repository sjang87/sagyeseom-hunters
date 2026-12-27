"""나무 키우기: 줄기 -> 큰 가지 -> 잔가지 -> 잎 카드. 가까운 모습(0)과 중간 모습(1)을 함께 만든다."""
import sys, os, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import mdl
nrm = lambda v: v / max(1e-9, np.linalg.norm(v))
def rotv(v, k, a): c, s = math.cos(a), math.sin(a); return v * c + np.cross(k, v) * s + k * np.dot(k, v) * (1 - c)
def perp(d): a = np.cross(d, [0, 1, 0]) if abs(d[1]) < .95 else np.cross(d, [1, 0, 0]); return nrm(a)
SP = {
 'cherry': dict(seed=5, h=2.6, r=.30, trunk=dict(seg=9, wob=.22, up=.16), lim=(5, .50, 4.6, .60), up=(.10, .02, -.03), sub=(9, .85, 1.9, .38), sub2=(6, .75, .85, .34), card=(1.18, 2), bark='bark', flare=1.6, root=.5),
 'cherry2': dict(seed=9, h=1.7, r=.23, trunk=dict(seg=8, wob=.26, up=.14), lim=(4, .62, 3.7, .62), up=(.06, -.02, -.05), sub=(8, .9, 1.65, .4), sub2=(5, .8, .8, .34), card=(1.12, 2), bark='bark', flare=1.6, root=.5),
 'bonsai': dict(seed=14, h=.62, r=.15, trunk=dict(seg=7, wob=.34, up=.10), lim=(5, .86, 1.75, .62), up=(.07, .02, -.05), sub=(6, .9, .78, .42), sub2=(4, .8, .36, .36), card=(.50, 2), bark='bark', flare=1.5, root=.8),
 'maple': dict(seed=31, h=3.1, r=.27, trunk=dict(seg=10, wob=.20, up=.18), lim=(6, .55, 4.5, .58), up=(.13, .02, -.02), sub=(9, .85, 1.9, .38), sub2=(6, .75, .85, .34), card=(1.16, 2), bark='bark', flare=1.6, root=.6),
 'maple2': dict(seed=43, h=1.9, r=.20, trunk=dict(seg=8, wob=.26, up=.14), lim=(5, .66, 3.5, .60), up=(.05, -.01, -.05), sub=(8, .9, 1.55, .4), sub2=(5, .8, .75, .34), card=(1.08, 2), bark='bark', flare=1.6, root=.6),
 'oak': dict(seed=52, h=2.7, r=.40, trunk=dict(seg=9, wob=.20, up=.16), lim=(6, .68, 5.0, .58), up=(.09, .02, -.02), sub=(9, .85, 2.1, .38), sub2=(6, .75, .95, .34), card=(1.30, 2), bark='bark', flare=1.8, root=.9),
 'elder': dict(seed=21, h=7.5, r=1.75, trunk=dict(seg=20, wob=.15, up=.2), lim=(9, .72, 11.5, .5), up=(.05, .03, -.02), sub=(13, .8, 5.2, .36), sub2=(9, .8, 2.1, .32), card=(1.35, 4), bark='bark', flare=2.1, root=3.2),
}
def grow(k):
    p = SP[k]; rng = np.random.default_rng(p['seed']); B = []; tips = []
    def path(o, d, L, n, wob, up, r0, r1, pw=1.):
        P = [np.array(o, float)]; D = []; R = [r0]
        for i in range(n):
            ax = nrm(rng.normal(size=3)); d = nrm(rotv(d, ax, rng.normal() * wob) + np.array([0, up, 0])); D.append(d); P.append(P[-1] + d * L / n); t = (i + 1) / n; R.append(r1 + (r0 - r1) * (1 - t) ** pw)
        return np.array(P), np.array(R)
    T, R = path([0, -.4, 0], np.array([.0, 1, 0]), p['h'] + .4, p['trunk']['seg'], p['trunk']['wob'], p['trunk']['up'], p['r'], p['r'] * .74); hh = np.clip((T[:, 1]) / (p['h'] * .45), 0, 1); R = R * (1 + (p['flare'] - 1) * (1 - hh) ** 3); R = R * (1 + rng.normal(size=len(R)) * .045); B.append((T, R, 0))
    nl, an, LL, rr = p['lim']; a0 = rng.random() * 6.28
    for i in range(nl):
        top = i / max(1, nl - 1); f = .62 + .38 * top; ix = f * (len(T) - 1); q = int(min(len(T) - 2, math.floor(ix))); o = T[q] + (T[q + 1] - T[q]) * (ix - q); d0 = nrm(T[-1] - T[-3]); s = perp(d0); a = a0 + i * 2.399 + rng.normal() * .25; ang = an * (1.35 - .75 * top) + rng.normal() * .08; d = rotv(rotv(d0, s, ang), d0, a); L = LL * (.82 + .3 * rng.random()) * (1 - .18 * top); r = p['r'] * rr * (.8 + .3 * rng.random())
        P1, R1 = path(o, d, L, 11, .15, p['up'][0], r, r * (.16 if k != 'elder' else .035), 1.1); B.append((P1, R1, 1)); n2, a2, L2, r2 = p['sub']
        for j in range(n2):
            f = .24 + .76 * (j + .6 * rng.random()) / n2; ix = f * (len(P1) - 1); q = int(min(len(P1) - 2, math.floor(ix))); o = P1[q] + (P1[q + 1] - P1[q]) * (ix - q); d0 = nrm(P1[q + 1] - P1[q]); d = rotv(rotv(d0, perp(d0), a2 * (.75 + .5 * rng.random())), d0, j * 2.399 + rng.normal() * .3); d = nrm(d + np.array([0, .12, 0])); l = L2 * (1.12 - .55 * f) * (.8 + .4 * rng.random()); r = max(.012, R1[q] * r2)
            P2, Q2 = path(o, d, l, 7, .2, p['up'][1], r, r * (.22 if k != 'elder' else .06)); B.append((P2, Q2, 2)); n3, a3, L3, r3 = p['sub2']
            for m in range(n3):
                f = .3 + .7 * (m + .5 * rng.random()) / n3; ix = f * (len(P2) - 1); q = int(min(len(P2) - 2, math.floor(ix))); o = P2[q] + (P2[q + 1] - P2[q]) * (ix - q); d0 = nrm(P2[q + 1] - P2[q]); d = rotv(rotv(d0, perp(d0), a3 * (.7 + .6 * rng.random())), d0, m * 2.399 + rng.normal() * .4); l = L3 * (1.1 - .4 * f) * (.8 + .4 * rng.random()); P3, Q3 = path(o, d, l, 4, .2, p['up'][2], max(.006, Q2[q] * r3), .003); B.append((P3, Q3, 3)); tips.append((P3[1], nrm(P3[-1] - P3[0]))); tips.append((P3[-1], nrm(P3[-1] - P3[-2])))
            tips.append((P2[-1], nrm(P2[-1] - P2[-2])))
    return p, B, tips, rng
def tubes(B, sides, lvmax, skip, uvs, root, rng, r):
    V = []; N = []; T = []; C = []; I = []; n = 0
    for P, R, lv in B:
        if lv > lvmax: continue
        ii = list(range(0, len(P), skip[lv])); 
        if ii[-1] != len(P) - 1: ii.append(len(P) - 1)
        k = sides[lv]; Pp = P[ii]; Rr = R[ii]; L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(Pp, axis=0), axis=1))]); d = nrm(Pp[1] - Pp[0]); s = perp(d); rep = max(1, round(R[0] * 6.28 / uvs))
        for i in range(len(Pp)):
            d2 = nrm(Pp[min(i + 1, len(Pp) - 1)] - Pp[max(0, i - 1)]); s = nrm(s - d2 * np.dot(s, d2)); u = np.cross(d2, s)
            for j in range(k + 1):
                a = j / k * 6.283185; dr = s * math.cos(a) + u * math.sin(a); q = Rr[i]
                if lv == 0 and root > 0: h = max(0., 1 - max(0., Pp[i][1]) / (r * 2.2)); q *= 1 + root * .12 * h * h * (1 + math.cos(a * 5 + 1.3)) + .075 * math.sin(a * 3 + i * .55) + .05 * math.sin(a * 5 - i * .8 + 2) + .035 * math.sin(a * 2 + i * 1.7) 
                V.append(Pp[i] + dr * q); N.append(dr); T.append((j / k * rep, L[i] / (uvs * 1.0))); y = Pp[i][1]; C.append((min(1, .42 + .58 * max(0, y) / (r * 3 + .4)) if lv == 0 else .72, min(1, lv * .22 + .15 * i / len(Pp)) if lv else 0, (hash((lv, round(P[0][0], 2))) % 97) / 97, 0))
        for i in range(len(Pp) - 1):
            for j in range(k): a = n + i * (k + 1) + j; b = a + k + 1; I += [a, b, a + 1, a + 1, b, b + 1]
        n += len(Pp) * (k + 1)
    return dict(pos=V, nor=N, uv=T, col=C, idx=I)
def cards(tips, size, per, frac, grow_, rng, bent):
    V = []; N = []; T = []; C = []; I = []; n = 0; A = np.array([t[0] for t in tips]); c = A.mean(0); c[1] = A[:, 1].min() * .55 + A[:, 1].mean() * .45; rad = np.percentile(np.linalg.norm((A - c) * [1, 1.15, 1], axis=1), 92)
    for o, d in tips:
        for k in range(per):
            if rng.random() > frac: continue
            out = nrm(o - c); f = nrm(d * .75 + out * .55 + rng.normal(size=3) * .45 + np.array([0, .12, 0])); s = nrm(np.cross(f, nrm(out + rng.normal(size=3) * .65))); z = np.cross(s, f); S = size * grow_ * (.8 + .42 * rng.random()); q = rng.integers(0, 4); u0, v0 = (q % 2) * .5, (q // 2) * .5; b = o - f * S * .16; ph = rng.random(); g = 2 if bent else 1
            for y in range(g + 1):
                for x in range(g + 1):
                    a, e = x / g, y / g; p = b + s * (a - .5) * S + f * e * S + z * ((-.16 * S * (4 * (a - .5) ** 2) - .13 * S * e * e) if bent else 0); on = nrm(p - c); de = min(1., np.linalg.norm((p - c) * [1, 1.15, 1]) / rad); V.append(p); N.append(nrm(on * .78 + z * (.35 if np.dot(z, on) > 0 else -.35) + np.array([0, .18, 0]))); T.append((u0 + .008 + a * .484, v0 + .5 - .008 - e * .484)); C.append((.16 + .84 * de ** 2.1, .55 + .45 * e, ph, rng.random() * .0 + ph))
            for y in range(g):
                for x in range(g): a = n + y * (g + 1) + x; I += [a, a + 1, a + g + 1, a + 1, a + g + 2, a + g + 1]
            n += (g + 1) ** 2
    return dict(pos=V, nor=N, uv=T, col=C, idx=I)
def strip(o, d, L, w, seg, sag, rng, u0, ph, de):
    '''야자 잎 한 장'''
    V = []; N = []; T = []; C = []; I = []; p = np.array(o, float); d = nrm(np.array(d, float)); P = [p.copy()]; D = [d.copy()]
    for i in range(seg): d = nrm(d + np.array([0, -sag * (.4 + 1.5 * i / seg), 0])); p = p + d * L / seg; P.append(p.copy()); D.append(d.copy())
    for i in range(seg + 1):
        t = i / seg; s = nrm(np.cross(D[i], [0, 1, 0])); up = np.cross(s, D[i])
        for k in (-1, 0, 1): fold = -.34 * abs(k) * (.6 + .5 * t); V.append(P[i] + s * k * w * .5 + up * fold * w * .5); N.append(nrm(up * .8 + s * k * -.25 + np.array([0, .35, 0]))); T.append((u0 + .25 + k * .245, .994 - .988 * t)); C.append((.30 + .70 * min(1, t * 1.6) * de, .25 + .75 * t * t, ph, ph))
    for i in range(seg):
        for k in range(2): a = i * 3 + k; I += [a, a + 1, a + 3, a + 1, a + 4, a + 3]
    return V, N, T, C, I
def join(L):
    o = dict(pos=[], nor=[], uv=[], col=[], idx=[])
    for V, N, T, C, I in L: n = len(o['pos']); o['pos'] += V; o['nor'] += N; o['uv'] += T; o['col'] += C; o['idx'] += [i + n for i in I]
    return o
def palm(seed, h, n):
    rng = np.random.default_rng(seed); P = []; d = nrm(np.array([.30, 1., .06])); p = np.array([0., -.4, 0.]); seg = 46
    for i in range(seg + 1): P.append(p.copy()); d = nrm(d + np.array([-.010, .012, 0]) + rng.normal(size=3) * .006); p = p + d * (h + .4) / seg
    P = np.array(P); t = np.arange(seg + 1) / seg; R = (.155 - .055 * t + .13 * np.exp(-t * 11)) * (1 + .055 * np.where(np.arange(seg + 1) % 2 == 0, 1, -1)); top = P[-1]; B = tubes([(P, R, 0)], (13,), 0, (1,), .42, 0, rng, .16); B1 = tubes([(P, R, 0)], (7,), 0, (5,), .42, 0, rng, .16); F0 = []; F1 = []
    for i in range(n):
        a = i * 2.39996 + rng.normal() * .12; k = i / (n - 1); el = 1.25 - 1.45 * k ** .8 + rng.normal() * .05; L = (2.5 + 1.0 * math.sin(k * 2.6 + .3)) * (.92 + .16 * rng.random()); d = (math.cos(a) * math.cos(el), math.sin(el), math.sin(a) * math.cos(el)); u0 = .5 * (i % 2); ph = rng.random(); sag = .10 + .09 * k; w = 1.55; de = .72 + .28 * (1 - k)
        F0.append(strip(top + np.array(d) * .05, d, L, w, 9, sag, rng, u0, ph, de)); F1.append(strip(top, d, L, w * 1.05, 4, sag * 2.2, rng, u0, ph, de))
    for i in range(5):
        a = i * 1.257 + .4; c = top + np.array([math.cos(a) * .17, -.12 - .05 * (i % 2), math.sin(a) * .17]); n0 = len(B['pos'])
        for v in range(7):
            for u in range(9): f = v / 6 * math.pi; g = u / 8 * 6.2832; q = np.array([math.sin(f) * math.cos(g), math.cos(f) * 1.12, math.sin(f) * math.sin(g)]); B['pos'].append(c + q * .125); B['nor'].append(nrm(q)); B['uv'].append((u / 8 * .3, v / 6 * .3)); B['col'].append((.62, .1, .5, 0))
        for v in range(6):
            for u in range(8): a_ = n0 + v * 9 + u; B['idx'] += [a_, a_ + 1, a_ + 9, a_ + 1, a_ + 10, a_ + 9]
    return {'bark0': B, 'leaf0': join(F0), 'bark1': B1, 'leaf1': join(F1)}, .16
def pine(seed, h, w0):
    '''눈 얹힌 전나무: 가지가 처마처럼 층층이 처지고, 가지마다 곁가지가 옆으로 벌어져 어느 쪽에서 봐도 속이 비지 않는다'''
    rng = np.random.default_rng(seed); nt = 18; w1, w2 = rng.random(2) * 6; ys = np.linspace(-.4, h, nt + 1); T = np.array([[.05 * math.sin(y * .7 + w1) * min(1, max(0, y) / 2), y, .05 * math.sin(y * .6 + w2) * min(1, max(0, y) / 2)] for y in ys]); R = .185 * h / 8 * (1 - np.arange(nt + 1) / (nt + .4)) + .012; R[:3] *= (1.55, 1.3, 1.08); B = [(T, R, 0)]; C0 = []; C1 = []; y = .78; A0 = rng.random() * 6
    def card(o, f, S, roll, de, ph, gx, gy, hang=.24, eave=.30):
        s = nrm(np.cross(f, [0, 1, 0])); u = np.cross(s, f); s2 = s * math.cos(roll) + u * math.sin(roll); z = np.cross(s2, f); z = z if z[1] > 0 else -z; q = rng.integers(0, 4); u0, v0 = (q % 2) * .5, (q // 2) * .5; V = []; N = []; T_ = []; C = []; I = []; ou = nrm(np.array([f[0], .0, f[2]]) + 1e-6)
        for b in range(gy + 1):
            for a in range(gx + 1): x, e = a / gx, b / gy; w = 2 * x - 1; V.append(o + s2 * (x - .5) * S * .96 + f * (e - .10) * S + z * (-hang * S * e * e - eave * S * abs(w) ** 1.35 * (.45 + .55 * e))); N.append(nrm(z * .50 + ou * .42 + s2 * w * .42 + np.array([0, .42, 0]))); T_.append((u0 + .008 + x * .484, v0 + .492 - e * .484)); C.append((min(1, de + .34 * e), .35 + .3 * e, ph, ph))
        for b in range(gy):
            for a in range(gx): n = b * (gx + 1) + a; I += [n, n + 1, n + gx + 1, n + 1, n + gx + 2, n + gx + 1]
        return V, N, T_, C, I
    turn = lambda d, a: np.array([d[0] * math.cos(a) + d[2] * math.sin(a), d[1], d[2] * math.cos(a) - d[0] * math.sin(a)]); lv = 0
    while y < h * .955:
        k = y / h; L = (w0 * (1 - k) ** .90 * (1 + .13 * math.sin(lv * 2.1 + seed)) + .17) * (.72 + .28 * min(1, y / 1.3)); n = max(5, int(round(8.2 - 3.4 * k))); el = -.16 + .66 * k ** 1.6
        for i in range(n):
            a = A0 + lv * 1.05 + i * 6.2832 / n + rng.normal() * .13; l = L * (.80 + .36 * rng.random()); f = nrm(np.array([math.cos(a), math.tan(el + rng.normal() * .07), math.sin(a)])); o = np.array([0, y + rng.normal() * .07, 0]) + np.array([np.interp(y, ys, T[:, 0]), 0, np.interp(y, ys, T[:, 2])]); m = 7; P = []; g = f.copy(); p = o.copy()
            for q in range(m): P.append(p.copy()); g = nrm(g + np.array([0, (-.150 + .040 * q) * (1.1 - .6 * k), 0])); p = p + g * l / (m - 1)
            P = np.array(P); B.append((P[:5], np.linspace(.036 * (1 - k) + .012, .005, 5), 1)); S = min(1.22, .50 + l * .34); c = max(1, int(round((l - S * .55) / .50)))
            at = lambda t: (lambda q: (P[int(q)] + (P[min(m - 1, int(q) + 1)] - P[int(q)]) * (q - int(q)), nrm(P[min(m - 1, int(q) + 1)] - P[int(q)] + 1e-6)))(min(.999, max(.04, t)) * (m - 1))
            for q in range(c + 1):
                t = (l - S * .84) * q / max(1, c) / l; pt, fd = at(t); C0.append(card(pt, fd, S * (.92 + .16 * rng.random()), rng.normal() * .16, .10 + .56 * max(.05, t), rng.random(), 2, 2))
            if l > .85:
                for sd in (1, -1):
                    for t in ((.26, .56) if l > 1.7 else (.36,)): pt, fd = at(t + rng.normal() * .04); C0.append(card(pt, nrm(turn(fd, sd * (.80 + rng.normal() * .10)) + np.array([0, -.10, 0])), S * (.80 - .16 * t), sd * .10, .12 + .50 * t, rng.random(), 2, 2))
            pt, fd = at((l - S * .84) / l); C1.append(card(pt, fd, S * 1.16, rng.normal() * .15, .56, rng.random(), 2, 1))
            if l > 1.1: pt, fd = at(.18); C1.append(card(pt, fd, S * 1.36, rng.normal() * .15, .30, rng.random(), 2, 1))
        y += .43 * (1 - .40 * k); lv += 1
    tp = np.array([T[-1][0], h, T[-1][2]])
    for i in range(3): C0.append(card(tp - [0, .80, 0], np.array([.02, 1, .02]), .92, i * 1.05, .66, .5, 2, 2, .0, .12)); C1.append(card(tp - [0, .82, 0], np.array([.02, 1, .02]), 1.0, i * 1.05, .66, .5, 2, 1, .0, .12))
    return {'bark0': tubes(B, (10, 4), 1, (1, 2), .9, .3, rng, .17), 'leaf0': join(C0), 'bark1': tubes(B, (6, 3), 0, (3, 3), .9, .3, rng, .17), 'leaf1': join(C1)}, .17
def bcard(o, f, S, roll, de, ph, g, rng, bend=.22):
    '''잎가지 그림 한 장: f 쪽으로 뻗고 바깥을 본다'''
    f = nrm(f); s = np.cross(f, [0, 1, 0]); s = nrm(s) if np.linalg.norm(s) > .05 else np.array([1., 0, 0]); u = np.cross(s, f); s2 = s * math.cos(roll) + u * math.sin(roll); z = np.cross(s2, f); z = z if z[1] > 0 else -z; q = rng.integers(0, 4); u0, v0 = (q % 2) * .5, (q // 2) * .5; V = []; N = []; T_ = []; C = []; I = []; ou = nrm(np.array([o[0], .35 * abs(o[1]) + .3, o[2]]) + 1e-4)
    for b in range(g + 1):
        for a in range(g + 1): x, e = a / g, b / g; V.append(o + s2 * (x - .5) * S + f * (e - .10) * S + z * (-bend * S * e * e - .10 * S * (2 * x - 1) ** 2)); N.append(nrm(z * .35 + ou * .8)); T_.append((u0 + .008 + x * .484, v0 + .492 - e * .484)); C.append((min(1, de + .3 * e), .25 + .35 * e, ph, ph))
    for b in range(g):
        for a in range(g): n = b * (g + 1) + a; I += [n, n + 1, n + g + 1, n + 1, n + g + 2, n + g + 1]
    return V, N, T_, C, I
def bush(seed, R, h, n):
    rng = np.random.default_rng(seed); B = []; C0 = []; C1 = []; G = (1 + 5 ** .5) / 2
    for i in range(9):
        a = i * 2.4; r = R * (.25 + .55 * rng.random()); e = np.array([math.cos(a) * r, h * (.55 + .3 * rng.random()), math.sin(a) * r]); t = np.linspace(0, 1, 6)[:, None]; P = e * t + np.array([0, -.1, 0]) * (1 - t) + np.array([math.cos(a) * r, 0, math.sin(a) * r]) * (-.35 * t * (1 - t)); B.append((P, np.linspace(.024, .007, 6), 0))
    for i in range(n):
        y = 1 - (i + .5) / n * 1.08; q = math.sqrt(max(0, 1 - y * y)); a = 6.28318 * i / G + rng.normal() * .2; d = np.array([math.cos(a) * q, y, math.sin(a) * q]); lump = .80 + .30 * math.sin(a * 3 + seed) * q + .16 * rng.random(); k = .60 + .42 * rng.random() ** .6; S = .52 + .16 * rng.random(); p = np.array([d[0] * R * k * lump, max(.05, (.12 + .74 * max(0, y)) * h * k), d[2] * R * k * lump]) - d * S * .30; C0.append(bcard(p, d * np.array([1, .85, 1]) + rng.normal(size=3) * .28 + np.array([0, .22, 0]), S, rng.normal() * .5, .10 + .62 * k * (.5 + .5 * max(0, y + .35)), rng.random(), 2, rng))
        if i % 3 == 0: C1.append(bcard(p, d + np.array([0, .3, 0]), S * 1.32, rng.normal() * .4, .22 + .5 * k * (.5 + .5 * max(0, y + .35)), rng.random(), 1, rng))
    return {'bark0': tubes(B, (6,), 0, (1,), .9, .2, rng, .17), 'leaf0': join(C0), 'bark1': tubes(B[:4], (3,), 0, (3,), .9, .2, rng, .17), 'leaf1': join(C1)}, .1
def fern(seed, n, L0):
    rng = np.random.default_rng(seed); F0 = []; F1 = []; B = [(np.array([[0, -.1, 0], [0, .02, 0], [0, .06, 0]], float), np.array([.05, .05, .02]), 0)]
    for i in range(n):
        a = i * 2.39996 + rng.normal() * .15; k = i / (n - 1); el = 1.30 - .95 * k + rng.normal() * .08; L = L0 * (.75 + .4 * rng.random()) * (1.05 - .2 * abs(k - .5)); d = (math.cos(a) * math.cos(el), math.sin(el), math.sin(a) * math.cos(el)); o = np.array([math.cos(a) * .05, 0, math.sin(a) * .05]); u0 = .5 * (i % 2); ph = rng.random(); F0.append(strip(o, d, L, L * .46, 8, .17 + .05 * k, rng, u0, ph, .55 + .45 * k)); F1.append(strip(o, d, L, L * .50, 3, .44 + .12 * k, rng, u0, ph, .55 + .45 * k))
    return {'bark0': tubes(B, (5,), 0, (1,), .9, .2, rng, .17), 'leaf0': join(F0), 'bark1': tubes(B, (3,), 0, (1,), .9, .2, rng, .17), 'leaf1': join(F1)}, .05
def write(k, out, parts, r): A = np.concatenate([np.array(parts['bark0']['pos']), np.array(parts['leaf0']['pos'])]); n = mdl.save(out, parts, dict(r=r, lo=A.min(0).round(2).tolist(), hi=A.max(0).round(2).tolist())); print(k, {a: len(b['idx']) // 3 for a, b in parts.items()}, 'size', A.min(0).round(1), A.max(0).round(1), n // 1024, 'KB')
if __name__ == '__main__' and sys.argv[1] in ('palm', 'palm2', 'pine', 'pine2', 'bush', 'bush2', 'fern'):
    k = sys.argv[1]; write(k, sys.argv[2], *{'palm': lambda: palm(4, 7.6, 17), 'palm2': lambda: palm(9, 5.4, 15), 'pine': lambda: pine(5, 8.6, 2.35), 'pine2': lambda: pine(8, 5.4, 1.75), 'bush': lambda: bush(3, .95, 1.05, 74), 'bush2': lambda: bush(8, 1.35, .80, 92), 'fern': lambda: fern(6, 15, 1.15)}[k]()); sys.exit()
if __name__ == '__main__':
    k, out = sys.argv[1], sys.argv[2]; p, B, tips, rng = grow(k); big = k == 'elder'; uv = .9 if not big else 2.4; sz, per = p['card']
    import wood; thin = [b for b in B if b[2] >= 2]; r2 = np.random.default_rng(p['seed'] + 1000)
    trunk = wood.sculpt(k, p, B, r2, 1.8 if big else uv, 15000 if big else p.get('tri', 4200), .095 if big else .028, knots=p.get('knots', 2), extra=p.get('extra', 2), tw=p.get('tw', .55), rcut=.26 if big else .065, sides=14 if big else 9)
    parts = {'bark0': wood.glue(*trunk, tubes(thin, (14, 9, 6, 4) if not big else (30, 14, 8, 3), 3, (1, 1, 1, 2), uv, p['root'], rng, p['r'])), 'leaf0': cards(tips, sz, per, .74 if not big else .8, 1, rng, True), 'bark1': tubes(B, (8, 5, 3, 3), 2, (2, 2, 3, 3), uv, p['root'], rng, p['r']), 'leaf1': cards(tips, sz, 1, .85 if not big else .9, 1.22, rng, False)}
    A = np.concatenate([parts['bark0']['pos'], parts['leaf0']['pos']]); n = mdl.save(out, parts, dict(r=p['r'], lo=A.min(0).round(2).tolist(), hi=A.max(0).round(2).tolist())); print(k, {a: len(b['idx']) // 3 for a, b in parts.items()}, 'size', A.min(0).round(1), A.max(0).round(1), n // 1024, 'KB')
