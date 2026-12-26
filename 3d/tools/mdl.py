"""우리 게임 모델 파일(.bin): gzip( u32 머리길이 + JSON + 숫자 배열들 )"""
import json, gzip, struct, numpy as np
def save(path, parts, meta=None):
    """parts: {이름: {pos, nor, uv, idx, [col], [jnt, wgt], [더 있으면 그대로]}}"""
    H = dict(meta=meta or {}, parts={}); blob = b''
    def put(a):
        nonlocal blob; a = np.ascontiguousarray(a); blob += b'\0' * (-len(blob) % 4); o = len(blob); blob += a.tobytes(); return [o, a.size, {'int16': 's', 'uint16': 'S', 'int8': 'b', 'uint8': 'B', 'uint32': 'I', 'float32': 'f'}[a.dtype.name]]
    for n, p in parts.items():
        P = np.asarray(p['pos'], np.float64).reshape(-1, 3); lo, hi = P.min(0), P.max(0); sc = np.maximum((hi - lo) / 65535, 1e-9); e = dict(n=len(P), lo=lo.round(6).tolist(), sc=sc.tolist(), pos=put(np.clip((P - lo) / sc + .5, 0, 65535).astype(np.uint16)))
        if p.get('alt') is not None:  # 다른 몸에 맞춘 자리
            e['alt'] = []
            for q in p['alt']: q = np.asarray(q, np.float64).reshape(-1, 3); a, b = q.min(0), q.max(0); t = np.maximum((b - a) / 65535, 1e-9); e['alt'].append(dict(lo=a.round(6).tolist(), sc=t.tolist(), pos=put(np.clip((q - a) / t + .5, 0, 65535).astype(np.uint16))))
        N = np.asarray(p['nor'], np.float64).reshape(-1, 3); N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9); e['nor'] = put(np.clip(np.round(N * 127), -127, 127).astype(np.int8))
        if p.get('uv') is not None: T = np.asarray(p['uv'], np.float64).reshape(-1, 2); a, b = T.min(0), T.max(0); s = np.maximum((b - a) / 65535, 1e-9); e['ul'] = a.tolist(); e['us'] = s.tolist(); e['uv'] = put(np.clip((T - a) / s + .5, 0, 65535).astype(np.uint16))
        if p.get('col') is not None: e['col'] = put(np.clip(np.asarray(p['col'], np.float64).reshape(len(P), 4) * 255 + .5, 0, 255).astype(np.uint8))
        if p.get('jnt') is not None: W = np.asarray(p['wgt'], np.float64).reshape(-1, 4); W = W / np.maximum(W.sum(1, keepdims=True), 1e-9); Q = np.round(W * 255).astype(int); Q[np.arange(len(Q)), Q.argmax(1)] += 255 - Q.sum(1); e['wgt'] = put(Q.astype(np.uint8)); e['jnt'] = put(np.asarray(p['jnt']).reshape(-1, 4).astype(np.uint8))
        I = np.asarray(p['idx']).ravel(); e['idx'] = put(I.astype(np.uint16 if len(P) < 65536 else np.uint32)); e['x'] = p.get('x'); H['parts'][n] = e
    h = json.dumps(H, separators=(',', ':'), ensure_ascii=False).encode(); h += b' ' * (-len(h) % 4); d = gzip.compress(struct.pack('<I', len(h)) + h + blob, 9, mtime=0); open(path, 'wb').write(d); return len(d)
def load(path):
    d = gzip.decompress(open(path, 'rb').read()); n = struct.unpack('<I', d[:4])[0]; h = json.loads(d[4:4 + n]); D = {'s': 'i2', 'S': 'u2', 'b': 'i1', 'B': 'u1', 'I': 'u4', 'f': 'f4'}; g = lambda q: np.frombuffer(d, D[q[2]], q[1], 4 + n + q[0]); o = {}
    for k, e in h['parts'].items():
        p = dict(pos=np.array(e['lo']) + g(e['pos']).reshape(-1, 3) * np.array(e['sc']), nor=g(e['nor']).reshape(-1, 3) / 127., idx=g(e['idx']))
        for a, m in (('col', 4), ('jnt', 4), ('wgt', 4)):
            if e.get(a): p[a] = g(e[a]).reshape(-1, m)
        o[k] = p
    return h['meta'], o
