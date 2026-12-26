"""사람 만들기: 몸 모양 섞기 -> 머리·팔·손만 남기기 -> 표정 -> 머리카락 -> 뼈와 무게. 옷 속 몸통은 만들지 않는다."""
import sys, os, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mh, mdl
from PIL import Image
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../assets/hum/'); os.makedirs(OUT, exist_ok=True)
def both(n, k): return {f'{n.split("/")[0]}/{s}-{n.split("/")[1]}': k for s in 'lr'}
def person(sex, eth=None, mus=.5, wei=0., tall=0., prop=.7, face=None, age=0.):
    P = {}; ages = [('young', 1 - age), ('old', age)] if age else [('young', 1.)]
    for ag, ka in ages:
        for e, k in (eth or {'asian': 1}).items(): P[f'macrodetails/{e}-{sex}-{ag}'] = P.get(f'macrodetails/{e}-{sex}-{ag}', 0) + k * ka
        for m, km in (('averagemuscle', 1 - abs(mus)), ('maxmuscle' if mus > 0 else 'minmuscle', abs(mus))):
            for w, kw in (('averageweight', 1 - abs(wei)), ('maxweight' if wei > 0 else 'minweight', abs(wei))):
                k = km * kw * ka
                if k < 1e-4: continue
                P[f'macrodetails/universal-{sex}-{ag}-{m}-{w}'] = k
                if tall: P[f'macrodetails/height/{sex}-{ag}-{m}-{w}-{"max" if tall > 0 else "min"}height'] = k * abs(tall)
                if prop: P[f'macrodetails/proportions/{sex}-{ag}-{m}-{w}-idealproportions'] = k * prop
    for a, b in (face or {}).items():
        if a.startswith('*'): P.update(both(a[1:], b))
        else: P[a] = b
    return P
LID = lambda k: {'expression/units/asian/eye-left-closure': k, 'expression/units/asian/eye-right-closure': k}
SOFT = {'head/head-age-decr': .25, '*eyes/eye-scale-incr': .45, '*eyes/eye-trans-out': .08, 'head/head-oval': .35, 'nose/nose-scale-depth-decr': .15, 'nose/nose-scale-vert-decr': .15, 'nose/nose-volume-decr': .35, 'nose/nose-scale-horiz-decr': .35, 'nose/nose-point-up': .15, 'chin/chin-width-decr': .25, 'chin/chin-height-decr': .1, 'mouth/mouth-angles-up': .45, 'mouth/mouth-lowerlip-volume-incr': .2, 'mouth/mouth-upperlip-volume-incr': .15, 'mouth/mouth-scale-horiz-decr': .1, 'eyebrows/eyebrows-angle-down': .35}
PEOPLE = {
 'f': dict(p=person('female', {'asian': 1}, .25, -.2, .30, 1., SOFT | LID(.10)), skin='young_asian_female', brow='001', lash='02', h=1.655),
 'm': dict(p=person('male', {'asian': 1}, .6, -.2, .25, 1., {'*eyes/eye-scale-incr': .22, 'head/head-oval': .3, 'nose/nose-scale-horiz-decr': .3, 'nose/nose-volume-decr': .3, 'nose/nose-scale-depth-decr': .15, 'chin/chin-bones-incr': .25, 'chin/chin-prominent-incr': .15, '*cheek/cheek-bones-incr': .2, 'mouth/mouth-angles-up': .4, 'mouth/mouth-scale-horiz-incr': .1, 'eyebrows/eyebrows-trans-down': .2} | LID(.08)), skin='young_asian_male', brow='012', lash='01', h=1.77),
 'elder': dict(p=person('female', {'asian': 1}, -.2, .15, -.5, .2, {'*eyes/eye-scale-incr': .2, 'mouth/mouth-angles-up': .8, 'head/head-round': .3, '*cheek/cheek-volume-incr': .2} | LID(.12), .8), skin='old_asian_female', brow='010', lash='01', h=1.52),
 'smith': dict(p=person('male', {'asian': .5, 'african': .5}, .95, .35, .5, .5, {'chin/chin-width-incr': .4, 'chin/chin-prominent-incr': .3, 'head/head-square': .35, 'mouth/mouth-angles-up': .5} | LID(.12), .22), skin='middleage_asian_male', brow='008', lash='01', h=1.86),
 'cook': dict(p=person('male', {'caucasian': .4, 'asian': .6}, -.1, .62, .0, .1, {'head/head-round': .7, '*eyes/eye-scale-incr': .2, '*cheek/cheek-volume-incr': .7, 'mouth/mouth-angles-up': .8} | LID(.08)), skin='young_asian_male', brow='008', lash='01', h=1.70),
 'shop': dict(p=person('female', {'asian': 1}, .0, .1, .05, .8, SOFT | {'mouth/mouth-angles-up': .7, 'head/head-round': .3} | LID(.1)), skin='young_asian_female', brow='001', lash='02', h=1.62),
 'gem': dict(p=person('female', {'asian': 1}, -.1, -.35, -.1, .9, SOFT | {'*eyes/eye-scale-incr': .6, 'mouth/mouth-scale-horiz-decr': .25} | LID(.06)), skin='young_asian_female', brow='008', lash='02', h=1.58),
}
FN = ['th', 'ix', 'md', 'rg', 'pk']
BONES = [('hips', None), ('spine1', 'hips'), ('spine2', 'spine1'), ('chest', 'spine2'), ('neck', 'chest'), ('head', 'neck'), ('eyeL', 'head'), ('eyeR', 'head')]
for s in 'LR': BONES += [('clav' + s, 'chest'), ('uarm' + s, 'clav' + s), ('farm' + s, 'uarm' + s), ('ftw' + s, 'farm' + s), ('hand' + s, 'farm' + s)] + [(f'{f}{i}{s}', f'{f}{i - 1}{s}' if i > 1 else 'hand' + s) for f in FN for i in (1, 2, 3)]
for s in 'LR': BONES += [('thigh' + s, 'hips'), ('calf' + s, 'thigh' + s), ('foot' + s, 'calf' + s), ('toe' + s, 'foot' + s)]
BONES += [('hr1', 'head'), ('hr2', 'hr1'), ('hr3', 'hr2'), ('cp1', 'chest'), ('cp2', 'cp1'), ('cp3', 'cp2')] + [('sk' + d, 'hips') for d in ('FL', 'FR', 'BL', 'BR')] + [('sl' + d, 'sk' + d) for d in ('FL', 'FR', 'BL', 'BR')]
BI = {n: i for i, (n, _) in enumerate(BONES)}; FING = {f'{f}{j}{s}' for f in FN for j in (1, 2, 3) for s in 'LR'}
def mapbone(n):
    b, s = (n[:-2], n[-1]) if n[-2:] in ('.L', '.R') else (n, '')
    if b in ('root', 'pelvis', 'spine05'): return 'hips'
    if b == 'spine04': return 'spine1'
    if b == 'spine03': return 'spine2'
    if b in ('spine02', 'spine01', 'breast'): return 'chest'
    if b.startswith('neck'): return 'neck'
    if b in ('clavicle', 'shoulder01'): return 'clav' + s
    if b.startswith('upperarm'): return 'uarm' + s
    if b == 'lowerarm01': return 'farm' + s
    if b == 'lowerarm02': return 'ftw' + s
    if b == 'wrist' or b.startswith('metacarpal'): return 'hand' + s
    if b.startswith('finger'): return FN[int(b[6]) - 1] + b[8] + s
    if b.startswith('upperleg'): return 'thigh' + s
    if b.startswith('lowerleg'): return 'calf' + s
    if b == 'foot': return 'foot' + s
    if b.startswith('toe'): return 'toe' + s
    return 'head'
def weights():
    m, a = mh.base(); n = m['vertexCount']; mp = np.array([BI[mapbone(b['name'])] for b in m['bones']]); W = np.zeros((n, len(BONES))); o = a['wOff']; v = np.repeat(np.arange(n), np.diff(o)); np.add.at(W, (v, mp[a['wBone']]), a['wVal']); W /= np.maximum(1e-9, W.sum(1, keepdims=True)); return W
def top4(W): i = np.argsort(-W, 1)[:, :4]; w = np.take_along_axis(W, i, 1); w[w < .015] = 0; return i, w / np.maximum(1e-9, w.sum(1, keepdims=True))
def rest(V):
    J = lambda n, e='head': mh.joint(V, f'{n}____{e}'); R = {}; R['hips'] = J('spine05') * [0, 0, 1] + [0, (J('upperleg01.L')[1] + J('spine05')[1]) * .5, 0]; R['spine1'] = J('spine04'); R['spine2'] = J('spine03'); R['chest'] = J('spine02') * .55 + J('spine01') * .45; R['neck'] = J('neck01'); R['head'] = J('head')
    for s in 'LR':
        R['eye' + s] = J('eye.' + s); R['clav' + s] = J('clavicle.' + s); R['uarm' + s] = J('upperarm01.' + s); R['farm' + s] = J('lowerarm01.' + s); R['hand' + s] = J('wrist.' + s); R['ftw' + s] = (R['farm' + s] + R['hand' + s]) * .5
        for k, f in enumerate(FN):
            for i in (1, 2, 3): R[f'{f}{i}{s}'] = J(f'finger{k + 1}-{i}.{s}')
        R['thigh' + s] = J('upperleg01.' + s); R['calf' + s] = J('lowerleg01.' + s); R['foot' + s] = J('foot.' + s); R['toe' + s] = (J('toe2-1.' + s) + J('toe3-1.' + s)) * .5
    h = R['head']; u = np.linalg.norm(J('head', 'tail') - h); R['hr1'] = h + [0, u * .62, -u * .62]; R['hr2'] = R['hr1'] + [0, -u * .75, -u * .32]; R['hr3'] = R['hr2'] + [0, -u * .9, -u * .05]; c = R['chest']; R['cp1'] = R['neck'] + [0, -u * .35, -u * .55]; R['cp2'] = R['cp1'] + [0, -u * 1.7, -u * .35]; R['cp3'] = R['cp2'] + [0, -u * 1.7, -u * .25]; w = R['hips'][1] + u * .55
    for d in ('FL', 'FR', 'BL', 'BR'): sx = 1 if d[1] == 'L' else -1; sz = 1 if d[0] == 'F' else -1; R['sk' + d] = np.array([sx * u * .42, w, R['hips'][2] + sz * u * .40]); R['sl' + d] = R['sk' + d] + [sx * u * .12, -u * 1.35, sz * u * .15]
    return R
def head_box(V, W, R):
    m = (W.argmax(1) == BI['head']) & (V[:, 1] > R['head'][1] + .055); P = V[m]; top = P[:, 1].max(); ry = .128 * (top - R['neck'][1]) / .27; c = np.array([0, top - ry, (P[:, 2].max() + P[:, 2].min()) * .5 - .006]); up = P[P[:, 1] > c[1] + .02]; return c, np.array([up[:, 0].max(), ry, (up[:, 2].max() - up[:, 2].min()) * .5])
def body(id):
    q = PEOPLE[id]; V = mh.morph(q['p']); used = np.unique(mh.base()[1]['faceVerts']); lo, hi = V[used, 1].min(), V[used, 1].max(); k = q['h'] / (hi - lo); V = (V - [0, lo, 0]) * k; return V, k
HAIR = {'f': ['toigo_curled_under_bob_with_bangs', 'ponytail01', 'elvs_double_mh_braid', 'bob01', 'culturalibre_hair_01'], 'm': ['culturalibre_hair_02', 'short01', 'short03', 'bob01', 'ponytail01'], 'elder': ['rehmanpolanski_hair_bun_brown'], 'smith': ['short04'], 'cook': ['short01'], 'shop': ['elvs_french_braid_variation'], 'gem': ['toigo_inverted_bob_with_bangs']}
def strands(tex, S=512):
    """그림에서 머리카락이 흐르는 방향(그림 좌표)을 읽는다"""
    from scipy.ndimage import gaussian_filter as gf, distance_transform_edt as edt
    im = Image.open(tex).convert('RGBA').resize((S, S), Image.LANCZOS); a = np.asarray(im, float); m = a[..., 3] < 90; ix = edt(m, return_distances=False, return_indices=True); L = a[..., :3].mean(2)[ix[0], ix[1]]; gy, gx = np.gradient(gf(L, .8)); w = (~m).astype(float); f = lambda x: gf(x * w, 9) / (gf(w, 9) + 1e-3); jx, jy, jj = f(gx * gx), f(gy * gy), f(gx * gy); th = .5 * np.arctan2(2 * jj, jx - jy) + np.pi / 2; co = np.hypot(jx - jy, 2 * jj) / (jx + jy + 1e-6); return np.cos(th), np.sin(th), co
def flow(p, tex, N, dn):
    """점마다 머리카락 결의 3차원 방향"""
    V, F, U, uv = p['V'], p['F'], p['U'], p['uv'] * [1, -1] + [0, 1]; c, s, co = strands(tex); S = c.shape[0]; P0, P1, P2 = V[F[:, 0]], V[F[:, 1]], V[F[:, 2]]; a, b, d = uv[U[:, 0]], uv[U[:, 1]], uv[U[:, 2]]; e1, e2 = P1 - P0, P2 - P0; d1, d2 = b - a, d - a; det = d1[:, 0] * d2[:, 1] - d2[:, 0] * d1[:, 1]; det = np.where(np.abs(det) < 1e-12, 1e-12, det)[:, None]; du = (e1 * d2[:, 1:] - e2 * d1[:, 1:]) / det; dv = (e2 * d1[:, :1] - e1 * d2[:, :1]) / det; m = (a + b + d) / 3; ii = np.clip((m[:, 1] % 1 * S).astype(int), 0, S - 1), np.clip((m[:, 0] % 1 * S).astype(int), 0, S - 1); T = du * c[ii][:, None] + dv * s[ii][:, None]; T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-12; sg = np.sign((T * dn[F].mean(1)).sum(1, keepdims=True)); sg[sg == 0] = 1; T *= sg; ar = np.linalg.norm(np.cross(e1, e2), axis=1, keepdims=True); O = np.zeros_like(V)
    for k in range(3): np.add.at(O, F[:, k], T * ar)
    # 이웃과 한 번 더 고르게
    for _ in range(3):
        Q = np.zeros_like(O); n = O / (np.linalg.norm(O, axis=1, keepdims=True) + 1e-12); fm = n[F].mean(1)
        for k in range(3): np.add.at(Q, F[:, k], fm * ar)
        O = Q
    O -= N * (O * N).sum(1, keepdims=True); return O / (np.linalg.norm(O, axis=1, keepdims=True) + 1e-12)
def pack(P, W, x=None):
    i, w = top4(W); return dict(P, jnt=i, wgt=w, x=x)
def build(id, OUT=OUT):
    q = PEOPLE[id]; V, k = body(id); m, a = mh.base(); FV = a['faceVerts'].reshape(-1, 4); FU = a['faceUVs'].reshape(-1, 4); uv = a['uvs'].reshape(-1, 2); W = weights(); R = rest(V); F = np.concatenate([FV[:, [0, 1, 2]], FV[:, [0, 2, 3]]]); U = np.concatenate([FU[:, [0, 1, 2]], FU[:, [0, 2, 3]]]); N = mh.normals(V, F)
    dom = W.argmax(1); nm = [b for b, _ in BONES]; keep = np.zeros(len(V), bool); arm = [BI[n] for n in nm if n[:-1] == 'hand' or n in FING]; keep |= np.isin(dom, arm + [BI['neck'], BI['head'], BI['eyeL'], BI['eyeR']]); keep |= np.minimum(np.linalg.norm(V - R['handL'], axis=1), np.linalg.norm(V - R['handR'], axis=1)) < .085; col = np.isin(dom, [BI['clavL'], BI['clavR'], BI['chest']]) & (V[:, 1] > R['neck'][1] - .035 * q['h']); keep |= col; ok = keep[F].all(1); F2, U2 = F[ok], U[ok]
    vi, uv2, I = mh.corners(V, F2, U2, uv); i, w = top4(W[vi]); hand = np.isin(dom, [BI[n] for n in nm if n.startswith('hand') or n in FING]); fin = np.zeros(len(V))
    for s in 'LR':
        for f in FN:
            for j in (1, 2, 3): fin = np.maximum(fin, W[:, BI[f'{f}{j}{s}']] * j / 3)
    C = np.zeros((len(vi), 4)); from parts import vao; C[:, 0] = np.clip(vao(V[vi] , N[vi], V, F, 48, .10) * 1.12, 0, 1); C[:, 1] = hand[vi]; C[:, 2] = fin[vi]; C[:, 3] = np.clip((W[vi][:, [BI['farmL'], BI['farmR'], BI['ftwL'], BI['ftwR']]].sum(1)), 0, 1)
    P = {'skin': dict(pos=V[vi], nor=N[vi], uv=uv2, idx=I, jnt=i, wgt=w, col=C)}; T = mh.targets()[0]['targets']; ex = [t for t in T if t.startswith('expression') and 'asian' in t] or [t for t in T if t.startswith('expression')]; sk = 'female' if 'female' in q['skin'] else 'male'
    E = lambda n: next(t for t in ex if t.endswith('/' + n)); EX = {'blink': {'eye-left-closure': 1, 'eye-right-closure': 1}, 'smile': {'mouth-corner-puller': .75, 'eye-left-slit': .25, 'eye-right-slit': .25, 'mouth-elevation': .15}, 'open': {'mouth-open': .55}, 'fierce': {'eyebrows-left-down': .8, 'eyebrows-right-down': .8, 'mouth-compression': .4, 'eye-left-slit': .15, 'eye-right-slit': .15}, 'pain': {'eyebrows-left-down': .7, 'eyebrows-right-down': .7, 'eye-left-closure': .7, 'eye-right-closure': .7, 'mouth-retraction': .6, 'mouth-open': .25}, 'worry': {'eyebrows-left-inner-up': .9, 'eyebrows-right-inner-up': .9, 'mouth-part-later': .4}}
    MO = {}
    for n, d in EX.items(): D = (mh.morph({E(a_): b for a_, b in d.items()}) - mh.base()[1]['positions'].reshape(-1, 3)) * k; MO[n] = D
    meta = dict(bones=[[n, -1 if p is None else BI[p], [round(float(v), 5) for v in R[n]]] for n, p in BONES], morph=list(EX), h=q['h'])
    # 손에 쥐는 자리: 손바닥 가운데, 새끼에서 검지 쪽(날 방향), 손바닥이 보는 쪽
    for s in 'LR':
        ix, pk, md, hd = R['ix1' + s], R['pk1' + s], R['md1' + s], R['hand' + s]; ax = ix - pk; ax /= np.linalg.norm(ax); al = md - hd; al /= np.linalg.norm(al); pn = np.cross(al, ax) * (1 if s == 'L' else -1); pn /= np.linalg.norm(pn); meta['grip' + s] = dict(p=(hd + (md - hd) * .86 + pn * .030).round(5).tolist(), up=ax.round(5).tolist(), pal=pn.round(5).tolist())
    r = mh.proxy('eyes_high-poly', V)['V']; 
    for s, sg in (('L', 1), ('R', -1)): e = r[np.sign(r[:, 0]) == sg]; c = (e.max(0) + e.min(0)) * .5; meta['eye' + s] = [*c.round(5).tolist(), round(float((e.max(0) - e.min(0))[:2].mean() * .5), 5)]
    for n, f in (('brow', 'eyebrows_eyebrow' + q['brow']), ('lash', 'eyelashes_eyelashes' + q['lash'])):
        p = mh.proxy(f, V); v2, t2, I2 = mh.corners(p['V'], p['F'], p['U'], p['uv']); NN = mh.normals(p['V'], p['F']); WW = (W[p['refs']] * p['w'][..., None]).sum(1)[v2]; P[n] = pack(dict(pos=p['V'][v2], nor=NN[v2], uv=t2, idx=I2), WW); P[n]['mo'] = {a_: (D[p['refs']] * p['w'][..., None]).sum(1)[v2] for a_, D in MO.items()}
    P['skin']['mo'] = {a_: D[vi] for a_, D in MO.items()}
    # 표정은 움직이는 점만 담는다
    mo = {}; 
    for n in ('skin', 'brow', 'lash'):
        for a_, D in P[n].pop('mo').items(): j = np.nonzero(np.abs(D).max(1) > 2e-5)[0]; mo[f'{n}:{a_}'] = [j.tolist(), np.round(D[j] * 1e5).astype(int).ravel().tolist()]
    meta['mo'] = mo; meta['brow'] = q['brow']; hd = head_box(V, W, R); meta['head'] = dict(c=np.round(hd[0], 5).tolist(), r=np.round(hd[1], 5).tolist()); meta['lash'] = q['lash']; meta['hair'] = HAIR[id]; n = mdl.save(OUT + id + '.bin', P, meta); print(id, 'h', round(q['h'], 2), {a_: len(np.ravel(p['idx'])) // 3 for a_, p in P.items()}, n // 1024, 'KB', flush=True)
    # 피부 그림: 드러나는 곳만 남긴다
    im = Image.open(mh.D + f'textures/skin_{q["skin"]}.jpg').convert('RGB'); S = im.size[0]; M = Image.new('L', im.size, 0); from PIL import ImageDraw, ImageFilter; dr = ImageDraw.Draw(M)
    for t in uv2[I]: dr.polygon([(x * S, y * S) for x, y in t], fill=255)
    M = M.filter(ImageFilter.MaxFilter(17)); A = np.asarray(im, float); mk = np.asarray(M) > 0; avg = A[mk].mean(0); A[~mk] = avg; Image.fromarray(A.astype(np.uint8)).save(OUT + id + '_c.webp', quality=88, method=5); L = (A @ [.3, .59, .11]); from scipy.ndimage import gaussian_filter as gf; h = gf(L, .7) - gf(L, 7); h = np.clip(h, -14, 14); gx = np.gradient(h, axis=1); gy = np.gradient(h, axis=0); q_ = np.dstack([-gx * .11, -gy * .11, np.ones_like(h)]); q_ /= np.linalg.norm(q_, axis=2, keepdims=True); q_[~mk] = [0, 0, 1]; Image.fromarray(((q_ * .5 + .5) * 255 + .5).astype(np.uint8)).save(OUT + id + '_n.jpg', quality=88, subsampling=0)
    for hn in HAIR[id]:
        p = mh.proxy('hair_' + hn, V); v2, t2, I2 = mh.corners(p['V'], p['F'], p['U'], p['uv']); PV = p['V'][v2]; N0 = mh.normals(p['V'], p['F']); NN = N0[v2]; hc = R['head'] + [0, .55 * np.linalg.norm(mh.joint(V, 'head____tail') - R['head']), 0]; o = PV - hc; o /= np.linalg.norm(o, axis=1, keepdims=True); NN = NN * np.sign((NN * o).sum(1, keepdims=True) + 1e-9); N3 = NN * .45 + o * .55; N3 /= np.linalg.norm(N3, axis=1, keepdims=True); WW = np.zeros((len(v2), len(BONES))); WW[:, BI['head']] = 1; y0 = R['head'][1] - .02
        tail = np.clip((R['hr1'][2] + .005 - PV[:, 2]) / .03, 0, 1) if 'pony' in hn else np.zeros(len(PV)); low = np.clip((y0 - PV[:, 1]) / .16, 0, 1)
        if 'pony' in hn:
            t = np.clip((R['hr1'][1] - PV[:, 1]) / (R['hr1'][1] - R['hr3'][1]), 0, 1) * 2
            for j, b in enumerate(('hr1', 'hr2', 'hr3')): WW[:, BI[b]] = tail * np.clip(1 - np.abs(t - j), 0, 1)
            WW[:, BI['head']] = 1 - tail
        else: WW[:, BI['chest']] = low * .55; WW[:, BI['neck']] = low * .3; WW[:, BI['head']] = 1 - low * .85
        dep = np.clip(1 - (np.linalg.norm((PV - hc) * [1, .8, 1], axis=1) - .075) / .05, 0, 1); tf = mh.D + f'textures/hair_{hn}_dye.png'; tf = tf if os.path.exists(tf) else mh.D + f'textures/hair_{hn}.png'; o0 = p['V'] - hc; dn = np.column_stack([o0[:, 0] * .8, np.full(len(o0), -.06), o0[:, 2] * .8]); TT = flow(p, tf, N0, dn)[v2]; C = np.column_stack([1 - .55 * dep, TT * .5 + .5]); mdl.save(OUT + f'{id}_{hn}.bin', {'hair': pack(dict(pos=PV, nor=N3, uv=t2, idx=I2, col=C), WW)}, dict(tris=len(I2)))
        print('  머리', hn, len(I2))
if __name__ == '__main__':
    for id in sys.argv[1:] or PEOPLE: build(id)
