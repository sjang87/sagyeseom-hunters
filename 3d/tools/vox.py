"""섬사람들의 말소리를 굽는다.   python vox.py <나갈 폴더> <모델 폴더> [사람 …]
모델 폴더: kokoro-v1.0.onnx, voices-v1.0.bin, config.json (Kokoro-82M, Apache-2.0). 구울 때만 쓰고 게임에는 넣지 않는다.
섬말은 지어낸 말이다. 낱말마다 뜻을 정해 두어서 인사는 늘 같은 인사로, 고맙다는 말은 늘 같은 말로 들린다."""
import sys, os, json, subprocess, tempfile, numpy as np
from scipy.signal import butter, sosfiltfilt, sosfilt, resample_poly
SR = 44100
# ── 낱말 ── (뜻: 소리). 센 자리는 ˈ
W = dict(hello='mˈiɾuna', thanks='talˈuma', bye='solˈanɛ', good='ˈejona', yes='ˈuha', oh='ˈaɾɛ', hunter='hˈanolu', monster='ɡolmˈuɾa', season='sˈɛluna', island='ˈoɾimi', iron='tˈɛɾok', blade='kadˈunal', fire='hwˈalo',
         food='mˈamolo', soup='poɡˈulu', jewel='ʃilˈina', light='minˈɛlu', trap='kotˈali', bell='panˈulin', go='lˈanta', come='wˈɛla', care='usˈɛɾo', look='pˈalo', spring='pˈolɛ', summer='ʃulˈan', autumn='tˈiɾim', winter='nˈuhal', sky='ˈaʃɛla', wind='huˈalɛ', sea='onˈɛlɛ')
V = 'tuɾˈami delˈaɾi uɾˈali wilˈoɾa belˈuno imˈɛlu ɡulˈawɛ tenˈuɾi piˈalɛ suɾˈina walˈuto kimˈolɛ ɾamˈusa ˈɛdoɾa nalˈuʃɛ mowˈɛna tiɾˈuma jelˈani eɾˈuna ʃumˈalo ɾolˈiwɛ hanˈimo daɾˈulɛ lewˈina'.split()
P = 'na lɛ mo ta ɾɛ lu ɛn wa ni ul im ka'.split()
# ── 사람 ── mix 목소리 섞기, sp 말 빠르기, semi 몸집(반음), trem 떨림(Hz, 높이, 세기), air 숨소리, own 자주 쓰는 낱말
WHO = {
    'elder': dict(mix={'bf_emma': .75, 'af_heart': .25}, sp=.77, semi=-1.7, trem=(5.0, .014, .16), air=.05, own='season island hunter monster spring summer autumn winter sky wind'.split(), seed=11, many=1),
    'smith': dict(mix={'am_michael': .5, 'am_onyx': .5}, sp=1.02, semi=-1.6, own='iron blade fire monster hunter'.split(), seed=22),
    'cook': dict(mix={'am_puck': 1.}, sp=1.02, semi=1.1, own='food soup fire good summer'.split(), seed=33),
    'shop': dict(mix={'af_bella': 1.}, sp=1.04, semi=1.6, own='bell trap good light go'.split(), seed=44),
    'gem': dict(mix={'af_heart': .62, 'af_nicole': .38}, sp=.98, semi=.5, air=.02, own='jewel light season look'.split(), seed=55),
    'f': dict(mix={'af_sarah': .6, 'af_sky': .4}, sp=1.1, semi=.4, seed=66, emo=1),
    'm': dict(mix={'am_fenrir': .6, 'am_michael': .4}, sp=1.1, semi=.2, seed=77, emo=1),
}
def text(r, own, n, end, first=None):
    """낱말 n개로 한 마디를 짓는다"""
    o, last = [first] if first else [], ''
    while len(o) < n:
        w = W[own[r.integers(len(own))]] if r.random() < .34 else V[r.integers(len(V))]
        if w == last or w in o[-4:]: continue
        last = w; o.append(w)
    s = ''; run = 0
    for i, w in enumerate(o):
        s += w; run += 1
        if i == len(o) - 1: break
        if run >= 3 and len(o) - i > 2 and r.random() < .55: s += ', '; run = 0
        elif r.random() < .42: s += ' ' + P[r.integers(len(P))] + ' '
        else: s += ' '
    return s + end
def lines(c, r):
    """갈래마다 할 말들: hi 인사, yes 기쁨과 고마움, ask 물음, ex 외침, st 차분한 말(s 짧게 m 보통 l 길게), bye 작별"""
    o = c.get('own'); T = lambda n, e, f=None: text(r, o, n, e, f); L = {}
    if c.get('emo'): return dict(hi=[W['hello'] + '!', W['hello'] + ', ' + W['hunter'] + '!'], help=[f"{W['oh']}, {W['oh']}! {V[2]}!", f"{V[4]} {W['come']}!"], nice=[f"{W['good']}! {W['good']}!", f"{W['yes']}, {W['good']}!"], sorry=[f"{W['oh']}… {V[8]}.", f"{V[8]} {W['oh']}…"], go=[f"{W['go']}, {W['go']}!", f"{W['hunter']}, {W['go']}!"], heart=[f"{W['thanks']}, {W['good']}.", f"{W['good']} {W['thanks']}!"], win=[f"{W['yes']}! {W['good']}, {W['hunter']}!", f"{W['good']}! {V[3]} {W['go']}!"])
    m = c.get('many', 0)
    L['hi'] = [T(2, '!', W['hello']), T(3, '.', W['hello']), T(3, '!', W['hello'])][:3 if m else 2]
    L['yes'] = [T(2, '!', W['thanks']), T(3, '!', W['good']), T(4, '.', W['thanks']), T(5, '!', W['yes'])][:4 if m else 3]
    L['ask'] = [T(3, '?'), T(4, '?'), T(6, '?')] + ([T(5, '?')] if m else [])
    L['exs'] = [T(2, '!'), T(3, '!'), T(2, '!', W['yes'])]
    L['exm'] = [T(5, '!') for _ in range(3)]
    L['sts'] = [T(3, '.'), T(3, '.'), T(2, '…')] + ([T(3, '.')] if m else [])
    L['stm'] = [T(5, '.') for _ in range(4 + m)]
    L['stl'] = [T(8 - m, '.') for _ in range(3 + 2 * m)]
    L['bye'] = [T(2, '.', W['bye']), T(3, '!', W['bye'])]
    return L
class Mouth:
    def __init__(s, d):
        import onnxruntime as ort
        o = ort.SessionOptions(); o.intra_op_num_threads = 4; s.S = ort.InferenceSession(d + '/kokoro-v1.0.onnx', o, providers=['CPUExecutionProvider']); s.V = np.load(d + '/voices-v1.0.bin', allow_pickle=False); s.C = json.load(open(d + '/config.json'))['vocab']
    def __call__(s, ph, mix, sp):
        t = [s.C[c] for c in ph]; st = sum(s.V[k][len(t)] * a for k, a in mix.items()); return s.S.run(None, {'tokens': np.array([[0, *t, 0]], np.int64), 'style': st.astype(np.float32).reshape(1, 256), 'speed': np.array([sp], np.float32)})[0].astype(np.float64)
def filt(x, kind, f, n=2): return sosfiltfilt(butter(n, f, kind, fs=SR, output='sos'), x)
def loud(x):
    """귀에 들리는 크기 (K 가중, 말소리가 있는 토막만)"""
    y = sosfilt(butter(2, 60, 'high', fs=SR, output='sos'), x); hi = sosfilt(butter(1, 1500, 'high', fs=SR, output='sos'), y); y = y + .58 * hi; n = int(.1 * SR); p = np.array([np.mean(y[i:i + n] ** 2) for i in range(0, max(1, len(y) - n), n // 2)]); p = p[p > p.max() * .03]; return 10 * np.log10(p.mean() + 1e-12)
def body(x, c, r):
    """24kHz 말소리를 그 사람의 몸에 맞춘다: 몸집, 떨림, 숨소리, 고르기"""
    e = np.abs(x); k = np.where(np.convolve(e, np.ones(240) / 240, 'same') > .008)[0]; x = x[max(0, k[0] - 360):k[-1] + 1200]; x = resample_poly(x, 147, 80); n = len(x); t = np.arange(int(n * 1.3)) / SR
    v = np.full(len(t), 2 ** (c.get('semi', 0) / 12))
    if 'trem' in c: f, a, b = c['trem']; w = np.interp(t, np.arange(0, t[-1] + 1, .16), r.normal(0, 1, int((t[-1] + 1) / .16) + 1)[:len(np.arange(0, t[-1] + 1, .16))]); ph = 2 * np.pi * np.cumsum(f * (1 + .10 * w)) / SR; v = v * (1 + a * np.sin(ph) + .004 * w)
    pos = np.cumsum(v); m = int(np.searchsorted(pos, n - 3)); pos = pos[:m]; i = pos.astype(int); f = pos - i; a0, a1, a2, a3 = x[np.maximum(i - 1, 0)], x[i], x[i + 1], x[i + 2]; y = a1 + .5 * f * (a2 - a0 + f * (2 * a0 - 5 * a1 + 4 * a2 - a3 + f * (3 * (a1 - a2) + a3 - a0)))
    if 'trem' in c: y = y * (1 + c['trem'][2] * np.sin(ph[:m] + 1.1))
    if c.get('air'): g = np.convolve(np.abs(y), np.ones(700) / 700, 'same'); y = y + c['air'] * 4 * g * filt(r.standard_normal(m), 'band', [1500, 7500])
    y = filt(y, 'high', 75); g = np.sqrt(np.convolve(y ** 2, np.ones(1400) / 1400, 'same')) + 1e-4; q = np.percentile(g, 85); y = y * (np.maximum(g, q * .18) / q) ** -.28; y *= 10 ** ((-21 - loud(y)) / 20); y = np.tanh(y * 1.15) / 1.15; h = min(m, 260); y[:h] *= np.linspace(0, 1, h); h = min(m, 1400); y[-h:] *= np.linspace(1, 0, h) ** 1.5; return y
def lips(y):
    """입이 벌어지는 크기: 1초에 25칸, 0~9"""
    z = filt(y, 'band', [280, 1500]); n = SR // 25; e = np.array([np.sqrt(np.mean(z[i:i + n] ** 2)) for i in range(0, len(z), n)]); e = np.clip(e / (np.percentile(e, 92) + 1e-9), 0, 1) ** .75; return ''.join(str(int(round(v * 9))) for v in e)
def main(out, model, who):
    os.makedirs(out, exist_ok=True); p = out + '/vox.json'; J = json.load(open(p)) if os.path.exists(p) else {}; M = Mouth(model); log = {}
    for k in who or WHO:
        c = WHO[k]; r = np.random.default_rng(c['seed']); Y, at, R, tx = [np.zeros(int(.06 * SR))], .06, {}, {}
        for g, L in lines(c, r).items():
            for s in L:
                y = body(M(s, c['mix'], c['sp'] * (1 + r.uniform(-.03, .03))), c, r); d = len(y) / SR; R.setdefault(g, []).append([round(at, 3), round(d, 3), lips(y)]); tx.setdefault(g, []).append(s); Y += [y, np.zeros(int(.12 * SR))]; at += d + .12
        y = np.concatenate(Y); f = tempfile.mktemp('.raw'); (np.clip(y, -1, 1) * 32767).astype('<i2').tofile(f); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(SR), '-ac', '1', '-i', f, '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', '64k', f'{out}/v_{k}.mp3'], check=True); os.remove(f); np.save(f'{model}/v_{k}.npy', y.astype(np.float32)); J[k] = R; log[k] = tx
        print(f'{k:6s} {sum(map(len, R.values()))}마디 {len(y) / SR:.1f}초 {os.path.getsize(f"{out}/v_{k}.mp3") // 1024}KB', flush=True)
    json.dump(J, open(p, 'w'), separators=(',', ':'), ensure_ascii=False); q = model + '/text.json'; old = json.load(open(q)) if os.path.exists(q) else {}; json.dump(old | log, open(q, 'w'), ensure_ascii=False)
if __name__ == '__main__': main(sys.argv[1], sys.argv[2], sys.argv[3:])
