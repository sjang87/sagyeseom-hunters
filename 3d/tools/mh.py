"""메이크휴먼(CC0) 몸 자료 읽기: 바탕 몸, 모양 바꾸기, 뼈와 무게, 머리카락·눈썹 같은 덧붙임"""
import gzip, json, struct, os, numpy as np
D = os.environ.get('MH', '/tmp/claude-0/s/307698208706/scratchpad/g3/dl/ara/x/package/assets') + '/'
TY = dict(Uint8Array=np.uint8, Uint16Array=np.uint16, Uint32Array=np.uint32, Int8Array=np.int8, Int16Array=np.int16, Int32Array=np.int32, Float32Array=np.float32)
def rd(p):
    b = gzip.open(D + p).read(); assert b[:4] == b'MHP1'; n = struct.unpack('<I', b[4:8])[0]; h = json.loads(b[8:8 + n]); o = 8 + n; o = (o + 7) // 8 * 8 if len(b) - o != max(a['offset'] + np.dtype(TY[a['type']]).itemsize * a['length'] for a in h['arrays']) else o
    return h['meta'], {a['name']: np.frombuffer(b, TY[a['type']], a['length'], o + a['offset']) for a in h['arrays']}
_b = None; _t = None
def base():
    global _b
    if _b is None: _b = rd('base.pack')
    return _b
def targets():
    global _t
    if _t is None: _t = rd('targets.pack')
    return _t
def morph(P):
    """P: {모양 이름: 세기}"""
    m, a = base(); V = a['positions'].reshape(-1, 3).astype(float).copy(); tm, t = targets(); T = tm['targets']
    for n, k in P.items():
        if n not in T: raise KeyError(n)
        s, c, q = T[n][:3]; i = np.cumsum(t['idx'][s:s + c].astype(np.int64)); d = np.stack([np.cumsum((t[x + 'lo'][s:s + c].astype(np.uint16) | (t[x + 'hi'][s:s + c].astype(np.uint16) << 8)).astype(np.int16), dtype=np.int64).astype(np.int16) for x in 'xyz'], 1) * q; V[i] += d * k
    return V
def joint(V, n): return V[base()[0]['joints'][n]].mean(0)
def proxy(p, V):
    m, a = rd('proxies/' + p + '.pack'); r = a['refs'].reshape(-1, 3); w = a['weights'].reshape(-1, 3); o = a['offsets'].reshape(-1, 3); s = np.ones(3); sc = m.get('scale')
    if sc:
        for k in range(3):
            q = sc[k] if isinstance(sc, list) else sc.get('xyz'[k])
            if q: s[k] = abs(V[int(q[0]), k] - V[int(q[1]), k]) / q[2]
    P = (V[r] * w[..., None]).sum(1) + o * s; fs = a['faceSizes'] if 'faceSizes' in a else None; fv = a['faceVerts']; fu = a['faceUVs']; F = []; U = []; q = 0
    for n in (fs if fs is not None else [4] * (len(fv) // 4)):
        n = int(n); v, u = fv[q:q + n], fu[q:q + n]; q += n
        for k in range(1, n - 1): F.append((v[0], v[k], v[k + 1])); U.append((u[0], u[k], u[k + 1]))
    return dict(V=P, F=np.array(F, int), U=np.array(U, int), uv=a['uvs'].reshape(-1, 2), refs=r, w=w, dele=a.get('deleteVerts'), meta=m)
def corners(V, F, U, uv):
    """점+그림 자리마다 하나씩 되도록 다시 묶는다"""
    k = F.ravel().astype(np.int64) * 1000003 + U.ravel(); _, i, inv = np.unique(k, return_index=True, return_inverse=True); vi = F.ravel()[i]; return vi, uv[U.ravel()[i]] * [1, -1] + [0, 1], inv.reshape(-1, 3)
def normals(V, F):
    n = np.cross(V[F[:, 1]] - V[F[:, 0]], V[F[:, 2]] - V[F[:, 0]]); N = np.zeros_like(V); 
    for k in range(3): np.add.at(N, F[:, k], n)
    return N / np.maximum(1e-12, np.linalg.norm(N, axis=1, keepdims=True))
