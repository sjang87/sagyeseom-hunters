"""사람 동작(메시투모션, CC0)을 우리 뼈대용으로 옮긴다. 저장: 부모 기준 회전(묶인 자세에서 0) + 허리 자리"""
import json, struct, sys, os, gzip, glob, numpy as np
R = os.environ.get('M2M', '/tmp/claude-0/s/307698208706/scratchpad/g3/m2mp') + '/'
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../assets/hum/anim.bin')
NM = [('hips', 'pelvis', None), ('spine1', 'spine_01', 'hips'), ('spine2', 'spine_02', 'spine1'), ('chest', 'spine_03', 'spine2'), ('neck', 'neck_01', 'chest'), ('head', 'head', 'neck')]
for s, q in (('L', '_l'), ('R', '_r')): NM += [('clav' + s, 'clavicle' + q, 'chest'), ('uarm' + s, 'upperarm' + q, 'clav' + s), ('farm' + s, 'lowerarm' + q, 'uarm' + s), ('hand' + s, 'hand' + q, 'farm' + s)]
for s, q in (('L', '_l'), ('R', '_r')): NM += [('thigh' + s, 'thigh' + q, 'hips'), ('calf' + s, 'calf' + q, 'thigh' + s), ('foot' + s, 'foot' + q, 'calf' + s), ('toe' + s, 'ball' + q, 'foot' + s)]
CLIPS = {  # 우리 이름: (자료 이름, 초당 장면, [시작, 끝])
 'idle': ('idle-subtle', 15), 'idleB': ('idle-a', 15), 'fold': ('idle-foldarms', 15), 'talk': ('idle-talking', 20), 'shake': ('idle-shakeoff', 20), 'hurtIdle': ('idle-hurt', 15), 'tired': ('tired-hunched', 20), 'listen': ('idle-listening', 15), 'rail': ('idle-rail', 15),
 'walk': ('walk-relaxed', 30), 'walkF': ('walk-female', 30), 'back': ('walk-backwards', 30), 'jog': ('jog', 30), 'run': ('sprint', 30), 'runF': ('run-female', 30), 'limp': ('walk-injured', 30), 'left': ('strafe-left', 30), 'right': ('strafe-right', 30), 'carry': ('walk-carry', 30), 'stealth': ('walk-stealth', 30),
 'sIdle': ('idle-sword', 15), 'gIdle': ('one-hand-weapon-idle', 15), 'shield': ('idle-shield', 15), 'shBreak': ('idle-shield-break', 30), 'bash': ('shield-oneshot', 30), 'block': ('sword-block', 30), 's1': ('sword-regular-a', 40), 's1r': ('sword-regular-a-rec', 30), 's2': ('sword-regular-b', 40), 's2r': ('sword-regular-b-rec', 30), 's3': ('sword-regular-c', 40), 'sCombo': ('sword-regular-combo', 40), 'sAtk': ('sword-attack', 40), 'slash': ('one-hand-slash-combo', 40), 'jumpAtk': ('jump-attack', 30), 'cross': ('dual-wield-cross-slash', 30),
 'hIdle': ('polearm-idle', 15), 'hRun': ('polearm-run', 30), 'slam': ('two-handed-overhead-slam', 40), 'swing': ('two-handed-horizontal-swing', 40), 'golf': ('golf-drive', 40), 'pound': ('attack-ground-pound', 30), 'chop': ('chop-wood', 30), 'spin': ('staff-spin', 40), 'staff': ('staff-combo', 30),
 'bPull': ('bow-pull', 30), 'bHold': ('bow-pull-hold', 15), 'bRel': ('bow-release', 30), 'bow': ('bow', 30),
 'roll': ('roll', 40), 'dBack': ('dodge-back', 40), 'dLeft': ('dodge-left', 40), 'dRight': ('dodge-right', 40), 'slide': ('slide', 30),
 'hitC': ('hit-chest', 30), 'hitH': ('hit-head', 30), 'knock': ('hit-knockback', 30), 'tumble': ('tumbling', 30), 'faint': ('death-b', 30), 'faint2': ('death-c', 30), 'getup': ('laytoidle', 30), 'land3': ('land-three-point', 30), 'dizzy': ('dizzy', 20), 'shiver': ('shiver', 20),
 'jump': ('jump-start', 30), 'air': ('jump-air', 15), 'land': ('jump-land', 30), 'fall': ('freefall', 15), 'crouch': ('crouch-idle', 15), 'crouchW': ('crouch-walk', 30), 'mount': ('mount-idle', 15), 'stab': ('dagger-stab', 30), 'climb': ('climb-wall', 30), 'hang': ('ledge-hang', 15),
 'drink': ('consume', 30), 'throw': ('overhandthrow', 30), 'place': ('farm-plantseed', 24), 'fix': ('fixing-kneeling', 20), 'pick': ('pick-up', 24), 'harvest': ('farm-harvest', 24), 'mine': ('mining', 30), 'use': ('interact', 24), 'hammer': ('hammering', 30), 'kneel': ('kneel', 20), 'power': ('power-up', 20), 'toast': ('consume-powerup', 24),
 'hi': ('greeting', 24), 'cheer': ('cheer-two-arms', 24), 'cheer1': ('cheer-one-arms', 24), 'clap': ('clapping', 30), 'yes': ('yes', 24), 'help': ('help-two-arms', 24), 'sorry': ('pray', 20), 'victory': ('victory', 24), 'fist': ('victory-fist-pump', 24), 'dance': ('dance-simple', 24), 'nod': ('head-nod', 24), 'salute': ('salute', 20), 'dance2': ('dance-arm-pump', 24),
 'sit': ('sitting-idle', 15), 'sitTalk': ('sitting-talking', 15), 'ground': ('sit-ground-idle', 15), 'sleep': ('sleeping', 10), 'draw': ('weapon-draw', 30), 'push': ('push', 15), 'rope': ('rope-pull', 24), 'write': ('sitting-writing', 15), 'dig': ('shovel-dig', 24), 'water': ('farm-watering', 20), 'meditate': ('meditate', 10),
}
CT = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}; NC = {'SCALAR': 1, 'VEC3': 3, 'VEC4': 4}
def glb(p): b = open(p, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; return json.loads(b[20:20 + n]), b[28 + n:]
def acc(j, b, i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]; c = NC[a['type']]; t = CT[a['componentType']]; o = v.get('byteOffset', 0) + a.get('byteOffset', 0); st = v.get('byteStride') or np.dtype(t).itemsize * c; r = np.stack([np.frombuffer(b, t, c, o + k * st) for k in range(a['count'])]); return r.astype(np.float64) / (np.iinfo(t).max if a.get('normalized') else 1)
def qm(a, b): x, y, z, w = np.moveaxis(a, -1, 0); X, Y, Z, W = np.moveaxis(b, -1, 0); return np.stack([w * X + x * W + y * Z - z * Y, w * Y - x * Z + y * W + z * X, w * Z + x * Y - y * X + z * W, w * W - x * X - y * Y - z * Z], -1)
def qi(a): return a * [-1, -1, -1, 1]
def qr(q, v): u = q[..., :3]; t = 2 * np.cross(u, v); return v + q[..., 3:4] * t + np.cross(u, t)
def slerp(a, b, t):
    d = (a * b).sum(-1, keepdims=True); b = np.where(d < 0, -b, b); d = np.abs(d); th = np.arccos(np.clip(d, -1, 1)); s = np.sin(th); k = s < 1e-4; r = np.where(k, a + (b - a) * t, (np.sin((1 - t) * th) * a + np.sin(t * th) * b) / np.where(k, 1, s)); return r / np.linalg.norm(r, axis=-1, keepdims=True)
def bake(f, fps, rng=None):
    j, b = glb(R + f + '.glb'); N = j['nodes']; par = {c: i for i, n in enumerate(N) for c in n.get('children') or []}; an = j['animations'][0]; T1 = max(j['accessors'][s['input']]['max'][0] for s in an['samplers']); t0, t1 = rng or (0, T1); n = max(2, int(round((t1 - t0) * fps)) + 1); ts = np.linspace(t0, t1, n); Q = {}; P = {}
    for c in an['channels']:
        s = an['samplers'][c['sampler']]; ti = acc(j, b, s['input'])[:, 0]; v = acc(j, b, s['output']); 
        if s.get('interpolation') == 'CUBICSPLINE': v = v.reshape(len(ti), 3, -1)[:, 1]
        k = np.clip(np.searchsorted(ti, ts, 'right') - 1, 0, max(0, len(ti) - 2)); k2 = np.minimum(k + 1, len(ti) - 1); u = np.clip((ts - ti[k]) / np.maximum(1e-9, ti[k2] - ti[k]), 0, 1)[:, None]
        if c['target']['path'] == 'rotation': Q[c['target']['node']] = slerp(v[k], v[k2], u)
        elif c['target']['path'] == 'translation': P[c['target']['node']] = v[k] * (1 - u) + v[k2] * u
    G = {}; G0 = {}
    def w(i, an_):
        D = G if an_ else G0
        if i in D: return D[i]
        q = Q.get(i) if an_ else None; q = np.broadcast_to(np.array(N[i].get('rotation', [0, 0, 0, 1]), float), (n, 4)) if q is None else q; p = P.get(i) if an_ else None; p = np.broadcast_to(np.array(N[i].get('translation', [0, 0, 0]), float), (n, 3)) if p is None else p
        if i in par: a, o = w(par[i], an_); D[i] = (qm(a, q), o + qr(a, p))
        else: D[i] = (q, p)
        return D[i]
    ix = {m['name']: i for i, m in enumerate(N)}; D = {}; O = []
    for a, u, p in NM: D[a] = qm(w(ix[u], 1)[0], qi(w(ix[u], 0)[0]))
    for a, u, p in NM: q = D[a] if p is None else qm(qi(D[p]), D[a]); q = q / np.linalg.norm(q, axis=1, keepdims=True); s = np.sign((q[1:] * q[:-1]).sum(1)); s[s == 0] = 1; q[1:] *= np.cumprod(s)[:, None]; O.append(q)
    hp = w(ix['pelvis'], 1)[1] - w(ix['pelvis'], 0)[1]; return ts, hp, np.stack(O, 1), T1, {a: (w(ix[u], 0)[1][0]).round(4).tolist() for a, u, _ in NM}, w
if __name__ == '__main__':
    H = {}; B = []; o = 0; bind = None
    for k, c in CLIPS.items():
        ts, hp, q, T1, bn, _ = bake(c[0], c[1], c[2] if len(c) > 2 else None); bind = bind or bn; n = len(ts); d = np.concatenate([np.clip(np.round(hp * 8192), -32767, 32767), np.round(q.reshape(n, -1) * 32767)], 1).astype(np.int16); H[k] = [n, round(float(ts[-1] - ts[0]), 4), o]; o += d.size; B.append(d)
    # 손 방향 기준(가운데손가락, 엄지 쪽)과 발끝
    h = json.dumps(dict(bones=[[a, [x[0] for x in NM].index(p) if p else -1] for a, _, p in NM], bind=bind, clips=H), separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
    # 이웃 장면과의 차이로 저장하면 훨씬 작다
    X = np.concatenate([np.concatenate([d[:1], (d[1:].astype(np.int32) - d[:-1]).astype(np.int16)]).T.ravel() for d in B]); z = gzip.compress(struct.pack('<I', len(h)) + h + X.tobytes(), 9, mtime=0); open(OUT, 'wb').write(z); print(len(H), '동작', round(sum(v[1] for v in H.values()), 1), '초', len(X) * 2 // 1024, '->', len(z) // 1024, 'KB')
