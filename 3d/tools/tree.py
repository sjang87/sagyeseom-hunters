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
        P1, R1 = path(o, d, L, 11, .15, p['up'][0], r, r * .16, 1.1); B.append((P1, R1, 1)); n2, a2, L2, r2 = p['sub']
        for j in range(n2):
            f = .24 + .76 * (j + .6 * rng.random()) / n2; ix = f * (len(P1) - 1); q = int(min(len(P1) - 2, math.floor(ix))); o = P1[q] + (P1[q + 1] - P1[q]) * (ix - q); d0 = nrm(P1[q + 1] - P1[q]); d = rotv(rotv(d0, perp(d0), a2 * (.75 + .5 * rng.random())), d0, j * 2.399 + rng.normal() * .3); d = nrm(d + np.array([0, .12, 0])); l = L2 * (1.12 - .55 * f) * (.8 + .4 * rng.random()); r = max(.012, R1[q] * r2)
            P2, Q2 = path(o, d, l, 7, .2, p['up'][1], r, r * .22); B.append((P2, Q2, 2)); n3, a3, L3, r3 = p['sub2']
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
if __name__ == '__main__':
    k, out = sys.argv[1], sys.argv[2]; p, B, tips, rng = grow(k); big = k == 'elder'; uv = .9 if not big else 2.4; sz, per = p['card']
    parts = {'bark0': tubes(B, (14, 9, 6, 4) if not big else (30, 14, 8, 5), 3 if not big else 2, (1, 1, 1, 2), uv, p['root'], rng, p['r']), 'leaf0': cards(tips, sz, per, .74 if not big else .8, 1, rng, True), 'bark1': tubes(B, (8, 5, 3, 3), 2, (2, 2, 3, 3), uv, p['root'], rng, p['r']), 'leaf1': cards(tips, sz, 1, .85 if not big else .9, 1.22, rng, False)}
    A = np.concatenate([parts['bark0']['pos'], parts['leaf0']['pos']]); n = mdl.save(out, parts, dict(r=p['r'], lo=A.min(0).round(2).tolist(), hi=A.max(0).round(2).tolist())); print(k, {a: len(b['idx']) // 3 for a, b in parts.items()}, 'size', A.min(0).round(1), A.max(0).round(1), n // 1024, 'KB')
