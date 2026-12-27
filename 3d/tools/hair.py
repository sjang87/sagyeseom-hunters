"""머리카락: 메이크휴먼(CC0) 머리 껍데기를 바탕에 깔고, 결을 따라 흐르는 머리카락 다발을 수천 가닥 심는다.
   다발은 가운데 줄만 저장하고, 납작한 띠로 펴는 일은 게임이 한다(folk.js strandGeo)"""
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mh, mdl, human as H
from parts import vao
from scipy.spatial import cKDTree
from PIL import Image
K = 7  # 한 다발의 점 개수
# n 다발 수, L 길이(m), lift 껍데기에서 뜨는 정도, curl 구불거림, tip 끝이 껍데기 밖으로 나가는 길이, dn 아래로 처지는 힘
DEF = dict(n=3000, L=(.05, .12), lift=(.0008, .0048), curl=.0016, tip=.022, dn=.35, w=(.0045, .0085), cl=.45)
STY = {'short01': dict(L=(.022, .050), lift=(.001, .0075), tip=.016, dn=.02, curl=.0022, w=(.0035, .006), cl=.6), 'short02': dict(L=(.030, .062), lift=(.001, .008), tip=.018, dn=.05, curl=.0024, w=(.0035, .0065), cl=.6), 'short03': dict(L=(.05, .10), lift=(.001, .0065), tip=.022, dn=.15), 'short04': dict(L=(.035, .075), lift=(.001, .005), tip=.014, dn=.1, w=(.0035, .0065)),
       'ponytail01': dict(L=(.06, .15), lift=(.0006, .0030), tip=.035, dn=.4), 'long01': dict(L=(.08, .17), tip=.03), 'elvs_double_mh_braid': dict(L=(.03, .07), lift=(.0005, .0025), tip=.010, w=(.0035, .006)), 'elvs_french_braid_variation': dict(L=(.03, .08), lift=(.0005, .0025), tip=.010, w=(.0035, .006)), 'rehmanpolanski_hair_bun_brown': dict(L=(.04, .09), lift=(.0005, .0025), tip=.010, w=(.0035, .006)), 'culturalibre_hair_01': dict(L=(.05, .11), tip=.018)}
nrm = lambda a: a / np.maximum(np.linalg.norm(a, axis=-1, keepdims=True), 1e-12)
def shell(id, hn, B=None):
    """껍데기 하나를 몸에 맞춘다"""
    V, k = H.body(id) if B is None else B[:2]; W = H.weights() if B is None else B[2]; R = H.rest(V); BI = H.BI
    p = mh.proxy('hair_' + hn, V); v2, t2, I2 = mh.corners(p['V'], p['F'], p['U'], p['uv']); PV = p['V'][v2]; N0 = mh.normals(p['V'], p['F']); NN = N0[v2]; hc = R['head'] + [0, .55 * np.linalg.norm(mh.joint(V, 'head____tail') - R['head']), 0]; o = nrm(PV - hc); NN = NN * np.sign((NN * o).sum(1, keepdims=True) + 1e-9); N3 = nrm(NN * .45 + o * .55); WW = np.zeros((len(v2), len(H.BONES))); y0 = R['head'][1] - .02
    tail = np.clip((R['hr1'][2] + .005 - PV[:, 2]) / .03, 0, 1) if 'pony' in hn else np.zeros(len(PV)); low = np.clip((y0 - PV[:, 1]) / .16, 0, 1)
    if 'pony' in hn:
        t = np.clip((R['hr1'][1] - PV[:, 1]) / (R['hr1'][1] - R['hr3'][1]), 0, 1) * 2
        for j, b in enumerate(('hr1', 'hr2', 'hr3')): WW[:, BI[b]] = tail * np.clip(1 - np.abs(t - j), 0, 1)
        WW[:, BI['head']] = 1 - tail
    else: WW[:, BI['chest']] = low * .55; WW[:, BI['neck']] = low * .3; WW[:, BI['head']] = 1 - low * .85
    dep = np.clip(1 - (np.linalg.norm((PV - hc) * [1, .8, 1], axis=1) - .075) / .05, 0, 1); tf = mh.D + f'textures/hair_{hn}_dye.png'; tf = tf if os.path.exists(tf) else mh.D + f'textures/hair_{hn}.png'; o0 = p['V'] - hc; dn = np.column_stack([o0[:, 0] * .8, np.full(len(o0), -.06), o0[:, 2] * .8]); T = H.flow(p, tf, N0, dn)[v2]
    if 'pony' in hn:  # 묶은 머리: 머리통에서는 모두 묶은 자리로 모인다
        to = R['hr1'] + [0, .004, .012] - PV; to -= NN * (to * NN).sum(1, keepdims=True); k_ = np.clip((np.linalg.norm(R['hr1'] - PV, axis=1) - .022) / .02, 0, 1)[:, None] * (1 - np.clip(tail * 1.6, 0, 1))[:, None]; T = nrm(T * (1 - k_) + nrm(to) * k_)
    return dict(P=PV, N=NN, N3=N3, uv=t2, I=I2, T=T, W=WW, dep=dep, tex=tf, hc=hc, tail=tail)
def strands(s, hn, seed=5):
    o = DEF | STY.get(hn, {}); rng = np.random.default_rng(seed); P, N, I, T, uv, W = s['P'], s['N'], s['I'], s['T'], s['uv'], s['W']; a, b, c = P[I[:, 0]], P[I[:, 1]], P[I[:, 2]]; ar = np.linalg.norm(np.cross(b - a, c - a), axis=1) * .5
    M = 170000; f = rng.choice(len(I), M, p=ar / ar.sum()); r1, r2 = np.sqrt(rng.random(M)), rng.random(M); w = np.stack([1 - r1, r1 * (1 - r2), r1 * r2], 1); J = I[f]; at = lambda A: (A[J] * w[..., None]).sum(1); S, U = at(P), at(uv); im = np.asarray(Image.open(s['tex']).convert('RGBA').resize((1024, 1024), Image.LANCZOS)); al = im[np.clip((U[:, 1] % 1 * 1024).astype(int), 0, 1023), np.clip((U[:, 0] % 1 * 1024).astype(int), 0, 1023), 3] / 255.
    ok = al > .45; S = S[ok]; J = J[ok]; w = w[ok]; SN, ST = nrm(at(N)), nrm(at(T)); SW = at(W); vis = vao(S, SN, P, I, 14, .05); tree = cKDTree(S); print('   ', hn, '표본', len(S), '열림', vis.mean().round(2), end=' ')
    n = o['n']; L = rng.uniform(*o['L'], n); pw = np.clip(vis, .02, 1) ** 2.2; i0 = rng.choice(len(S), n, p=pw / pw.sum()); h = .006
    def walk(sg, len_, free):
        p = S[i0].copy(); d = ST[i0] * sg; nn = SN[i0].copy(); X = [p.copy()]; Y = [nn.copy()]; I_ = [i0.copy()]; live = np.ones(n, bool); fr = np.zeros(n); go = np.ones(n, bool); D = [np.zeros(n)]
        for q in range(int(o['L'][1] * 1.1 / h) + 6):
            x = p + d * h; e, i = tree.query(x); on = live & (e < .0045); live = on; t = ST[i] * sg; t = np.where((t * d).sum(1, keepdims=True) > -.1, t, d); d1 = nrm(d * .5 + t * .5); px = x - SN[i] * ((x - S[i]) * SN[i]).sum(1, keepdims=True)
            g = nrm(d + np.array([0, -o['dn'] * .16, 0]) * (sg > 0)); go = go & ((D[-1] < len_) & (on | (fr < free))); fr = np.where(on, fr, fr + h); d = np.where(on[:, None], d1, g); nx = np.where(on[:, None], px, x); nn2 = np.where(on[:, None], SN[i], nn); p = np.where(go[:, None], nx, p); nn = np.where(go[:, None], nn2, nn); X.append(p.copy()); Y.append(nn.copy()); I_.append(np.where(go & on, i, I_[-1])); D.append(np.where(go, D[-1] + h, D[-1]))
        return X, Y, I_, D
    back = walk(-1, L * .38, rng.uniform(.001, .005, n)); fw = walk(1, L * .62, rng.uniform(.15, 1, n) * o['tip']); X = np.stack(back[0][::-1] + fw[0][1:], 1); Y = np.stack(back[1][::-1] + fw[1][1:], 1); Z = np.stack(back[2][::-1] + fw[2][1:], 1); s_ = np.concatenate([np.zeros((n, 1)), np.cumsum(np.linalg.norm(np.diff(X, axis=1), axis=2), 1)], 1); tot = s_[:, -1]; good = tot > o['L'][0] * .45
    Q = np.zeros((n, K, 3)); QN = np.zeros((n, K, 3)); QI = np.zeros((n, K), int)
    for j in range(K):
        t = tot * (j / (K - 1)); m = np.clip((s_ <= t[:, None] + 1e-9).sum(1) - 1, 0, X.shape[1] - 2); r = np.arange(n); g = np.clip((t - s_[r, m]) / np.maximum(s_[r, m + 1] - s_[r, m], 1e-9), 0, 1)[:, None]; Q[:, j] = X[r, m] * (1 - g) + X[r, m + 1] * g; QN[:, j] = nrm(Y[r, m] * (1 - g) + Y[r, m + 1] * g); QI[:, j] = np.where(g[:, 0] > .5, Z[r, m + 1], Z[r, m])
    # 끼리끼리 뭉치기
    nl = n // 11; mid = Q[:, 2]; lead = rng.choice(n, nl, replace=False); _, q = cKDTree(np.column_stack([mid[lead], QN[lead, 2] * .02])).query(np.column_stack([mid, QN[:, 2] * .02])); u = np.linspace(0, 1, K)[None, :, None]; dl = Q[lead[q]] - Q; dl *= (np.linalg.norm(dl, axis=2, keepdims=True) < .03); Q = Q + dl * o['cl'] * u ** 1.6 * rng.uniform(.4, 1.15, (n, 1, 1))
    # 층층이 띄우고 살짝 구불거리게
    lay = rng.random(n) ** 1.5; lift = o['lift'][0] + (o['lift'][1] - o['lift'][0]) * lay; fly = rng.random(n) < .035; lift[fly] *= rng.uniform(1.5, 2.3, fly.sum()); pr = np.sin(np.clip(u[..., 0] * 1.25, 0, 1) * np.pi / 2) ** .8; TT = nrm(np.gradient(Q, axis=1)); side = nrm(np.cross(TT, QN)); ph = rng.random((n, 1)) * 6.283; fr = rng.uniform(1.2, 3.2, (n, 1)); Q = Q + QN * (lift[:, None] * pr)[..., None] + side * (np.sin(u[..., 0] * fr * 3.14 + ph) * o['curl'] * u[..., 0])[..., None]
    wd = rng.uniform(*o['w'], n); wd[fly] *= .45; ao = np.clip(vao(Q.reshape(-1, 3) + QN.reshape(-1, 3) * .0015, QN.reshape(-1, 3), P, I, 16, .05).reshape(n, K) * 1.08, .12, 1) * (.62 + .38 * np.clip((lift[:, None] / o['lift'][1]) * pr * 1.5, 0, 1)); tilt = np.clip(rng.normal(0, .36, n), -.9, .9); tint = rng.random(n); WW = SW[QI]
    o_ = rng.permutation(np.nonzero(good)[0]); Q, QN, ao, wd, tilt, tint, WW, tot = Q[o_], QN[o_], ao[o_], wd[o_], tilt[o_], tint[o_], WW[o_], tot[o_]; m = len(o_); col = np.stack([ao, np.repeat(tint[:, None], K, 1), np.repeat((wd / .012)[:, None], K, 1), np.repeat((tilt * .5 + .5)[:, None], K, 1)], 2); print('다발', m, '길이', tot.mean().round(3))
    i, wg = H.top4(WW.reshape(m * K, -1)); return dict(pos=Q.reshape(-1, 3), nor=QN.reshape(-1, 3), idx=[0], col=col.reshape(-1, 4), jnt=i, wgt=wg, x=dict(k=K, n=m))
def make(id, hn, B=None):
    s = shell(id, hn, B); C = np.column_stack([1 - .55 * s['dep'], s['T'] * .5 + .5]); q = {'hair': H.pack(dict(pos=s['P'], nor=s['N3'], uv=s['uv'], idx=s['I'], col=C), s['W']), 'line': strands(s, hn)}; n = mdl.save(H.OUT + f'{id}_{hn}.bin', q, dict(tris=len(s['I']))); print('  머리', id, hn, len(s['I']), n // 1024, 'KB', flush=True)
ALL = {'f': ['ponytail01', 'toigo_blunt_bob_with_bangs', 'long01', 'elvs_double_mh_braid', 'bob01', 'toigo_curled_under_bob_with_bangs', 'elvs_french_braid_variation', 'toigo_inverted_bob', 'culturalibre_hair_01'], 'm': ['short03', 'short04', 'bob01', 'short01', 'short02', 'ponytail01'], 'elder': ['rehmanpolanski_hair_bun_brown'], 'smith': ['short04'], 'cook': ['short01'], 'shop': ['elvs_french_braid_variation'], 'gem': ['toigo_inverted_bob_with_bangs']}
if __name__ == '__main__':
    A = sys.argv[1:]; L = [(i, h) for i, v in ALL.items() for h in v if not A or f'{i}_{h}' in A or i in A]; C = {}
    for i, h in L:
        if i not in C: V, k = H.body(i); C[i] = (V, k, H.weights())
        make(i, h, C[i])
