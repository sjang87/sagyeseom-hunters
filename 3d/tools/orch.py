"""관현악 연주기: 공개 녹음(VSCO 2 CE, CC0)으로 악보를 연주해 소리 파일로 만든다.

- 악기마다 녹음된 음을 골라 음높이를 맞추고, 여린 소리와 센 소리를 섞어 셈여림을 만든다.
- 자리(좌우, 앞뒤)를 잡고 연주회장의 울림을 입힌다.
- 끝과 처음이 이어지도록 앞머리 두 마디를 뒤에 한 번 더 붙인다.
"""
import os, re, glob, json, sys, warnings, hashlib
import numpy as np
from numba import njit
from scipy.io import wavfile
from scipy.signal import fftconvolve, butter, sosfilt, sosfiltfilt, lfilter

warnings.filterwarnings('ignore')
SR = 44100
SRC = os.environ.get('VSCO', '/tmp/claude-0/s/307698208706/scratchpad/snd/dl/vsco/')
CACHE = os.environ.get('SNDC', '/tmp/claude-0/s/307698208706/scratchpad/snd/cache/')
NN = {'C': 0, 'D': 2, 'E': 4, 'F': 5, 'G': 7, 'A': 9, 'B': 11}
DYN = {'pppp': 0, 'ppp': 1, 'pp': 2, 'p': 3, 'mp': 4, 'mf': 5, 'f': 6, 'ff': 7, 'fff': 8}


def load(p):
    sr, x = wavfile.read(p)
    x = x.astype(np.float32) / (32768 if x.dtype == np.int16 else 2147483648 if x.dtype == np.int32 else 1)
    if x.ndim == 1: x = np.stack([x, x], 1)
    if sr != SR: x = np.stack([np.interp(np.arange(int(len(x) * SR / sr)) * sr / SR, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1).astype(np.float32)
    return x


def env(x, w=441):
    m = (x ** 2).sum(1); c = np.cumsum(np.concatenate([[0], m])); n = len(m) // w
    return np.sqrt(np.maximum(0, (c[w * np.arange(1, n + 1)] - c[w * np.arange(n)]) / w / 2))


def pitch(x, want):
    """want(미디) 둘레 ±80센트에서 배음이 가장 잘 맞는 음높이"""
    e = env(x); a = int(np.argmax(e)) * 441 + 4410; w = x[a:a + 32768].mean(1)
    if len(w) < 6000: w = x[int(np.argmax(e)) * 441:][:16384].mean(1)
    if len(w) < 3000: return want
    n = 1 << 18; S = np.abs(np.fft.rfft(w * np.hanning(len(w)), n)); best, bs = want, -1; g0 = 440 * 2 ** ((want - 69) / 12)
    for c in np.arange(-80, 81, 2):
        g = g0 * 2 ** (c / 1200); s = 0
        for h in range(1, 7):
            k = int(round(g * h * n / SR))
            if k < len(S) - 2: s += S[k - 1:k + 2].max() / h ** .4
        if s > bs: bs, best = s, want + c / 100
    return best


class Inst:
    """한 악기의 한 주법"""
    ALL = {}

    def __init__(self, name, dirs, off=12, kind='sus', pat='*.wav', note=None, tune=True, lp=0, hp=0):
        self.name, self.kind = name, kind; Inst.ALL[name] = self; self.spec = (dirs if isinstance(dirs, list) else [dirs], off, pat, note, tune, lp, hp); self.S = None

    def ready(self):
        if self.S is not None: return self
        dirs, off, pat, note, tune, lp, hp = self.spec; os.makedirs(CACHE, exist_ok=True); key = hashlib.md5(repr((dirs, off, pat, note, tune, lp, hp, self.kind, 5)).encode()).hexdigest()[:12]; f = CACHE + self.name + '_' + key + '.npz'
        if not os.path.exists(f):
            out = {}; meta = []
            for d in dirs:
                for p in sorted(glob.glob(SRC + d + '/' + pat)):
                    n = os.path.basename(p); m = re.search(r'_([A-G])(#?)(-?\d)(?=[_.])', n); v = re.search(r'_v(\d)', n); dy = re.search(r'_(pppp|ppp|pp|p|mp|mf|f|ff|fff)(?=[_.\d])', n)
                    if note is None and not m: continue
                    mid = note if note is not None else NN[m[1]] + (1 if m[2] else 0) + (int(m[3]) + 1) * 12 + off; x = load(p)
                    if hp: x = sosfiltfilt(butter(2, hp, 'hp', fs=SR, output='sos'), x, axis=0).astype(np.float32)
                    if lp: x = sosfiltfilt(butter(2, lp, 'lp', fs=SR, output='sos'), x, axis=0).astype(np.float32)
                    e = env(x)
                    if len(e) < 6 or e.max() < 1e-4: continue
                    a = int(np.argmax(e > e.max() * (.05 if self.kind == 'sus' else .12))); x = x[max(0, a * 441 - 300):]; e = e[a:]
                    if self.kind == 'sus':
                        k = min(len(e), 200); lev = np.sqrt((e[min(25, k - 5):k] ** 2).mean()); att = int(np.argmax(e > lev * .6)) * 441 / SR
                    else: lev = e[:18].max(); att = int(np.argmax(e > lev * .7)) * 441 / SR; x = x[:int(SR * 7)]
                    q = pitch(x, mid) if tune else mid; i = len(meta); out[f'x{i}'] = (x / lev * 8000).clip(-32767, 32767).astype(np.int16); meta.append([q, int(v[1]) if v else DYN[dy[1]] if dy else 3, float(lev), att, n])
            out['meta'] = np.array(json.dumps(meta)); np.savez(f, **out)
        z = np.load(f); self.S = []
        for i, (q, v, lev, att, n) in enumerate(json.loads(str(z['meta']))): self.S.append(dict(q=q, v=v, lev=lev, att=att, n=n, x=z[f'x{i}'].astype(np.float32) / 8000))
        L = sorted({s['v'] for s in self.S}); self.vs = L; self.rr = {}
        return self

    def pick(self, m, vel, k=0, rr=0):
        """음높이가 가까운 것 가운데 셈여림이 맞는 녹음. k 번째로 가까운 음"""
        qs = {}
        for s in self.S: qs.setdefault(round(s['q']), []).append(s)
        near = sorted(qs, key=lambda q: (abs(q - m), q)); q = near[min(k, len(near) - 1)]
        if k and abs(q - m) > 5: q = near[0]
        L = sorted(qs[q], key=lambda s: s['v']); vs = sorted({s['v'] for s in L}); v = vs[min(len(vs) - 1, int(vel * len(vs) * .999))]; c = [s for s in L if s['v'] == v]
        return c[rr % len(c)]


@njit(cache=True, fastmath=True)
def warp(x, start, ratio, n):
    """세제곱 보간으로 다시 읽어 음높이를 바꾼다"""
    N = len(x); y = np.zeros((n, 2), np.float32)
    for i in range(n):
        p = start + i * ratio; k = int(p); f = p - k
        if k < 1 or k > N - 3: continue
        for c in range(2):
            a, b, d, e = x[k - 1, c], x[k, c], x[k + 1, c], x[k + 2, c]
            y[i, c] = b + .5 * f * (d - a + f * (2 * a - 5 * b + 4 * d - e + f * (3 * (b - d) + e - a)))
    return y


# 악기 자리: 좌우 -1~1, 울림(뒤로 갈수록 크게), 크기
SEAT = {}


def inst(name, dirs, pan=0, wet=.3, gain=1., **k):
    SEAT[name] = (pan, wet, gain); return Inst(name, dirs, **k)


inst('vln', 'Strings/Violin Section/susVib', -.42, .30, 1.0); inst('vlnT', 'Strings/Violin Section/Trem', -.42, .30, .9); inst('vlnS', 'Strings/Violin Section/Spic', -.42, .28, .95, kind='hit'); inst('vlnP', 'Strings/Violin Section/Pizz', -.40, .30, .8, kind='hit')
inst('vl2', 'Strings/Violin Section/susVib', -.12, .32, .85)
inst('vla', 'Strings/Viola Section/susvib', .18, .32, .9); inst('vlaT', 'Strings/Viola Section/trem', .18, .32, .85); inst('vlaS', 'Strings/Viola Section/spic', .18, .28, .9, kind='hit'); inst('vlaP', 'Strings/Viola Section/pizz', .15, .30, .8, kind='hit')
inst('vc', 'Strings/Cello Section/susvib', .40, .28, 1.0); inst('vcT', 'Strings/Cello Section/trem', .40, .28, .9); inst('vcS', 'Strings/Cello Section/spic', .40, .24, 1.05, kind='hit'); inst('vcP', 'Strings/Cello Section/pizzT', .38, .28, .95, kind='hit')
inst('cb', 'Strings/Solo Contrabass/SusVib', .50, .24, 1.0, lp=7000); inst('cbT', 'Strings/Solo Contrabass/Trem', .5, .24, .9, lp=7000); inst('cbS', 'Strings/Solo Contrabass/Spic', .5, .22, 1.05, kind='hit', lp=9000); inst('cbP', 'Strings/Solo Contrabass/Pizz', .46, .24, 1.05, kind='hit', lp=8000)
inst('sv', 'Strings/Solo Violin/Arco Vib', -.10, .34, .8, off=0); inst('harp', 'Strings/Harp', -.52, .34, .8, off=0, kind='hit')
inst('hn', 'Brass/F Horn/sus', -.22, .46, 1.0); inst('hnS', 'Brass/F Horn/stac', -.22, .42, 1.0, kind='hit'); inst('tp', 'Brass/Trumpet/sus', .16, .42, .9); inst('tpS', 'Brass/Trumpet/stac', .16, .40, .9, kind='hit')
inst('tb', 'Brass/Tenor Trombone/sus', .34, .42, 1.0, lp=11000); inst('tbS', 'Brass/Tenor Trombone/stac', .34, .40, 1.0, kind='hit'); inst('tu', 'Brass/Tuba/sus', .42, .40, 1.0, lp=6000); inst('tuS', 'Brass/Tuba/stac', .42, .38, 1.0, kind='hit', lp=8000)
inst('fl', 'Woodwinds/Flute/susvib', -.10, .38, .85); inst('flE', 'Woodwinds/Flute/expvib', -.10, .38, .85); inst('flS', 'Woodwinds/Flute/stac', -.10, .36, .8, kind='hit'); inst('ob', 'Woodwinds/Oboe/Vib', .06, .36, .75); inst('obS', 'Woodwinds/Oboe/Stacc', .06, .34, .7, kind='hit')
inst('cl', 'Woodwinds/Clarinet/susLong', -.18, .36, .8); inst('clS', 'Woodwinds/Clarinet/stac', -.18, .34, .75, kind='hit'); inst('bn', 'Woodwinds/Bassoon/vib', .16, .36, .8); inst('bnS', 'Woodwinds/Bassoon/stac', .16, .34, .8, kind='hit'); inst('pic', 'Woodwinds/Piccolo/Sus', -.05, .38, .5)
inst('mar', 'Percussion/Marimba', .26, .30, .8, kind='hit'); inst('xyl', 'Percussion/Xylo', .20, .34, .5, kind='hit'); inst('glo', 'Percussion/Glock', .30, .42, .42, kind='hit'); inst('pno', 'Keys/Upright Nr1', -.28, .30, .8, off=0, kind='hit')


class Drum:
    """음높이 없는 타악기. 여린 것부터 센 것까지 줄 세운 녹음들"""
    ALL = {}

    def __init__(self, name, pats, pan=0, wet=.3, gain=1., cut=0, hp=0, lp=0, rate=1.):
        self.name, self.p, self.cut, self.hp, self.lp, self.rate = name, pats if isinstance(pats, list) else [pats], cut, hp, lp, rate; SEAT[name] = (pan, wet, gain); Drum.ALL[name] = self; self.S = None

    def ready(self):
        if self.S is not None: return self
        self.S = []
        for i, p in enumerate(self.p):
            for q in sorted(glob.glob(SRC + p)):
                x = load(q); e = env(x)
                if e.max() < 1e-4: continue
                a = int(np.argmax(e > e.max() * .08)); x = x[max(0, a * 441 - 200):]
                if self.hp: x = sosfilt(butter(2, self.hp, 'hp', fs=SR, output='sos'), x, axis=0)
                if self.lp: x = sosfilt(butter(2, self.lp, 'lp', fs=SR, output='sos'), x, axis=0)
                if self.cut: n = int(self.cut * SR); x = x[:n] * np.minimum(1, np.linspace(4, 0, min(n, len(x))))[:, None]
                self.S.append((i, (x / np.sort(env(x))[-6:].mean()).astype(np.float32)))
        return self

    def pick(self, vel, rr):
        n = max(i for i, _ in self.S) + 1; i = min(n - 1, int(vel * n * .999)); c = [x for j, x in self.S if j == i] or [self.S[-1][1]]; return c[rr % len(c)]


V1 = 'VSCO 1 Percussion/'
Drum('bd', ['Percussion/BDrumNewhit_v3*', 'Percussion/BDrumNewhit_v5*', 'Percussion/BDrumNewhit_v7*'], 0, .34, 1.1)
Drum('big', [V1 + 'drums/other/ethnic/giant/hand/*hit_mp*', V1 + 'drums/other/ethnic/giant/mallet/*hit_f_*', V1 + 'drums/other/ethnic/giant/mallet/*hit_ff*'], -.06, .36, 1.2)
Drum('stk', [V1 + 'drums/other/ethnic/giant/sticks/*hit_f_*', V1 + 'drums/other/ethnic/giant/sticks/*hit_ff*'], .10, .34, 1.0)
Drum('rim', V1 + 'drums/other/ethnic/giant/*rimshot*', .18, .34, .6)
Drum('tomL', [V1 + 'drums/tenor/tenor_lower/*'], -.24, .34, .9, cut=1.6); Drum('tomH', [V1 + 'drums/tenor/tenor_higher/*'], .24, .34, .8, cut=1.4)
Drum('snr', ['Percussion/Snare2-HitSN_v3*', 'Percussion/Snare2-HitSN_v7*', 'Percussion/Snare2-HitSN_v9*'], .05, .36, .5); Drum('snrR', 'Percussion/Snare2-rollSN_v5*', .05, .4, .4)
Drum('cym', [V1 + 'varMetal/Cymbals/clash/crash_hit_mp*', V1 + 'varMetal/Cymbals/clash/crash_hit_ff_loose*', V1 + 'varMetal/Cymbals/clash/crash_hit_fff*'], .12, .36, .5)
Drum('swl', V1 + 'varMetal/Cymbals/susp/susp_hit_softmall_roll2_cresc*', -.2, .4, .5); Drum('scy', [V1 + 'varMetal/Cymbals/susp/susp_hit_softmall_p*', V1 + 'varMetal/Cymbals/susp/susp_hit_softmall_ff*'], -.2, .4, .4)
Drum('gong', [V1 + 'varMetal/Gong/gong_hit_mp.wav', V1 + 'varMetal/Gong/gong_hit_ff.wav', V1 + 'varMetal/Gong/gong_hit_fff.wav'], .1, .4, .8)
Drum('tri', V1 + 'varMetal/triangle/1/*', .4, .4, .22); Drum('tam', [V1 + 'varWood/tambourine_up*', V1 + 'varWood/tambourine_down*'], .34, .34, .3); Drum('shk', V1 + "varWood/Camo's Shaker/*", -.36, .28, .22, cut=.5); Drum('cab', V1 + 'varMetal/various/cabasa_[1-6]*', .3, .3, .2)
Drum('clv', V1 + 'varWood/claves_mf*', .3, .36, .3); Drum('wood', [V1 + 'varWood/log_drum/slitdrum2_mp*', V1 + 'varWood/log_drum/slitdrum2_ff*'], -.3, .34, .6); Drum('wooL', [V1 + 'varWood/log_drum/slitdrum0_mp*', V1 + 'varWood/log_drum/slitdrum0_ff*'], -.34, .34, .7)
Drum('cnL', ['Percussion/Conga-HitN_v2*', 'Percussion/Conga-HitN_v3*'], .28, .30, .6); Drum('cnH', ['Percussion/Quinto-HitN_v2*', 'Percussion/Quinto-HitN_v3*'], .36, .30, .55); Drum('anv', 'Percussion/Anvil_Hit1_v2*', .2, .4, .35); Drum('chm', V1 + 'varMetal/various/windchimes_slowAsc1*', -.3, .4, .25); Drum('btr', 'Percussion/BellTree_Stroke1*', .3, .42, .25); Drum('slb', 'Percussion/Sleighbells_Hit*', -.3, .36, .3); Drum('clap', V1 + 'varWood/slapstick[1-3]*', .1, .36, .35)
TIMP = {}
TQ = {1: 41.47, 2: 46.75, 3: 49.5, 4: 52.45, 5: 54.6} # 배음(1 : 1.5 : 2)에서 거꾸로 구한 북의 음


def timpani():
    """팀파니 다섯 대의 실제 음높이를 잰다"""
    if TIMP: return TIMP
    f = CACHE + 'timp.npz'
    if not os.path.exists(f):
        out = {}; meta = []
        for i in range(1, 6):
            for v in (3, 4, 5):
                for p in sorted(glob.glob(SRC + f'Percussion/Timpani/Timpani{i}_Hit_v{v}_*')):
                    x = load(p); e = env(x); a = int(np.argmax(e > e.max() * .1)); x = x[max(0, a * 441 - 200):][:SR * 5]; w = x[6000:6000 + 40000].mean(1); n = 1 << 18; S = np.abs(np.fft.rfft(w * np.hanning(len(w)), n)); k0, k1 = int(65 * n / SR), int(240 * n / SR); fr = (k0 + np.argmax(S[k0:k1])) * SR / n
                    out[f'x{len(meta)}'] = (x / np.sort(env(x))[-8:].mean() * 6000).clip(-32767, 32767).astype(np.int16); meta.append([i, v, 69 + 12 * np.log2(fr / 440), os.path.basename(p)])
        out['meta'] = np.array(json.dumps(meta)); os.makedirs(CACHE, exist_ok=True); np.savez(f, **out)
    z = np.load(f); m = json.loads(str(z['meta'])); TIMP['S'] = [dict(i=a, v=b, q=c, n=n, x=z[f'x{j}'].astype(np.float32) / 6000) for j, (a, b, c, n) in enumerate(m)]
    for s in TIMP['S']: s['q'] = TQ[s['i']]
    TIMP['R'] = []
    for i in range(1, 6): # 굴려 치는 소리
        for v in (3, 4, 5):
            for p in glob.glob(SRC + f'Percussion/Timpani/Rolls/Timpani{i}_Roll_v{v}_*'): x = load(p); e = env(x); a = int(np.argmax(e > e.max() * .15)) * 441; TIMP['R'].append(dict(q=TQ[i], v=v, x=(x[a:] / np.sort(e)[len(e) // 3:].mean()).astype(np.float32)))
    return TIMP


SEAT['tim'] = (.02, .38, 1.0); SEAT['timR'] = (.02, .40, .9)


# ── 울림 ──
def hall(sec=3.2, rt=((90, 2.5), (250, 2.2), (500, 2.0), (1000, 1.8), (2000, 1.45), (4000, 1.05), (8000, .65), (14000, .4)), pre=.020, seed=3, early=1.):
    """연주회장의 울림: 진동수마다 다른 빠르기로 잦아드는 고른 잡음에 가까운 벽의 메아리를 더한다"""
    r = np.random.default_rng(seed); n = int(sec * SR); W = 1024; H = 256; win = np.hanning(W); F = np.fft.rfftfreq(W, 1 / SR); T = np.interp(np.log(np.maximum(F, 30)), np.log([a for a, _ in rt]), [b for _, b in rt]); out = np.zeros((n + W, 2))
    for c in (0, 1):
        x = r.standard_normal(n + 2 * W)
        for i in range(0, n - W, H): out[i:i + W, c] += np.fft.irfft(np.fft.rfft(x[i:i + W] * win) * np.exp(-6.91 * (i / SR) / T)) * win
    out = out[:n]; k = np.minimum(1, np.arange(n) / (.045 * SR)) ** 1.5; out *= k[:, None]; out /= np.sqrt((out ** 2).sum(0)).mean(); e = np.zeros((n, 2))
    for j in range(16):
        t = .011 + .082 * (j / 16) ** 1.2 + r.uniform(0, .004); a = .30 * np.exp(-t * 16) * r.choice([-1, 1]); p = r.uniform(.15, .85); i = int(t * SR); e[i, 0] += a * (1 - p) * 1.4; e[i, 1] += a * p * 1.4
    b, a = butter(1, 5200, 'lp', fs=SR); e = lfilter(b, a, e, axis=0); y = np.zeros((n + int(pre * SR), 2)); y[int(pre * SR):] = out * .55; y[:n] += e * early
    return y.astype(np.float32)


_ir = {}


def reverb(x, kind='hall'):
    if kind not in _ir: _ir[kind] = hall() if kind == 'hall' else hall(2.2, ((90, 1.5), (500, 1.2), (2000, .9), (8000, .45), (14000, .3)), .012, 5) if kind == 'room' else hall(4.6, ((90, 3.8), (500, 3.6), (2000, 2.8), (6000, 1.6), (14000, .7)), .03, 7)
    ir = _ir[kind]; return np.stack([fftconvolve(x[:, c], ir[:, c]) for c in (0, 1)], 1).astype(np.float32)


# ── 악보 읽기 ──
def note(s):
    m = re.fullmatch(r'([a-gA-G])([#b]?)(-?\d)', s)
    if not m: raise ValueError('음이름 ' + s)
    return NN[m[1].upper()] + {'#': 1, 'b': -1, '': 0}[m[2]] + (int(m[3]) + 1) * 12


CH = {'': (0, 4, 7), 'm': (0, 3, 7), '7': (0, 4, 7, 10), 'm7': (0, 3, 7, 10), 'maj7': (0, 4, 7, 11), 'sus4': (0, 5, 7), 'sus2': (0, 2, 7), 'add9': (0, 4, 7, 14), 'madd9': (0, 3, 7, 14), 'm9': (0, 3, 7, 10, 14), 'maj9': (0, 4, 7, 11, 14), 'dim': (0, 3, 6), 'dim7': (0, 3, 6, 9), '7b9': (0, 4, 7, 10, 13), '6': (0, 4, 7, 9), 'm6': (0, 3, 7, 9), 'aug': (0, 4, 8), '5': (0, 7), '7sus4': (0, 5, 7, 10), 'm7b5': (0, 3, 6, 10), '9': (0, 4, 7, 10, 14)}


def chord(s):
    """'F#m7/A' -> (낮은음 음이름, 뿌리, 구성음들)"""
    a, _, b = s.partition('/'); m = re.fullmatch(r'([A-G])([#b]?)(.*)', a)
    if not m or m[3] not in CH: raise ValueError('화음 ' + s)
    r = NN[m[1]] + {'#': 1, 'b': -1, '': 0}[m[2]]; lo = r if not b else NN[b[0]] + (1 if b[1:] == '#' else -1 if b[1:] == 'b' else 0)
    return lo % 12, r % 12, tuple(CH[m[3]])


def mel(s, unit, trans=0):
    """'d4:3 a4:2 r:1 | …' -> [(시작칸, 길이칸, 음 또는 None, 세기 곱)] ; 마디(|)마다 길이가 맞는지 본다. 뒤에 ! 세게, , 여리게"""
    out = []; t = 0
    for bi, bar in enumerate(s.split('|')):
        n = 0
        for w in bar.split():
            k, _, d = w.partition(':'); acc = 1.
            if d.endswith('!'): acc, d = 1.18, d[:-1]
            if d.endswith(','): acc, d = .8, d[:-1]
            d = float(d); ns = [] if k == 'r' else [note(q) + trans for q in k.split('+')]
            for q in ns: out.append((t + n, d, q, acc))
            n += d
        if abs(n - unit) > 1e-6: raise ValueError(f'{bi + 1}째 마디 길이 {n} (기대 {unit}): {bar}')
        t += n
    return out, t


class Score:
    """한 곡. bpm 은 박자 단위(beat)의 빠르기, bar 는 한 마디의 박 수"""

    def __init__(self, bpm, bar=4, seed=1, swing=0):
        self.beat = 60 / bpm; self.bar = bar; self.E = []; self.r = np.random.default_rng(seed); self.rr = {}; self.vo = {}; self.dynm = []; self.swing = swing

    def T(self, bar, beat=0.): return (bar * self.bar + beat) * self.beat

    def add(self, ins, t, d, m, vel, **k):
        c = self.rr[ins] = self.rr.get(ins, -1) + 1; self.E.append(dict(i=ins, t=t + float(self.r.normal(0, .005)), d=d, m=m, v=float(np.clip(vel * (1 + self.r.normal(0, .05)), .03, 1)), rr=c, **k))

    def line(self, ins, bar, s, vel=.6, div=2, trans=0, leg=1.04, **k):
        """가락. div: 한 박을 몇 칸으로 나누나"""
        L, n = mel(s, self.bar * div, trans)
        for t, d, m, a in L:
            for i in (ins if isinstance(ins, (list, tuple)) else [ins]): self.add(i, self.T(bar) + t / div * self.beat, d / div * self.beat * leg, m, vel * a, **k)
        return n / div / self.bar

    def voice(self, ch, lo, hi, n, key):
        """화음을 lo~hi 사이에 n 성부로. 앞 화음에서 가장 적게 움직이는 자리를 고른다"""
        lw, r, iv = chord(ch); pc = [(r + i) % 12 for i in iv]; P = self.vo.get(key); best = None; bs = 1e9; import itertools
        if n == 1 and hi <= 63: m = min((m for m in range(lo, hi + 1) if m % 12 == lw), key=lambda m: abs(m - (P[0] if P else lo + 5)) + (m - lo) * .3); self.vo[key] = (m,); return (m,)
        if 11 in iv: pc = pc[1:]
        C = [m for m in range(lo, hi + 1) if m % 12 in pc]
        for q in itertools.combinations(C, n):
            if any(b - a < 2 for a, b in zip(q, q[1:])): continue
            have = {m % 12 for m in q}; miss = sum(1 for i, p in enumerate(pc) if p not in have and (i != 2 or n >= len(pc))); s = miss * 9 + (0 if P is None else sum(abs(a - b) for a, b in zip(q, P))) * .9 + abs(np.mean(q) - (lo + hi) / 2) * .8 + max(0, q[-1] - q[0] - 19) * .7
            s += sum(7 for a in q for b in q if b - a in (13, 25)) + sum(1.5 for a in q for b in q if b - a == 11)
            if (r + iv[1]) % 12 in [m % 12 for m in q] and sum(1 for m in q if m % 12 == (r + iv[1]) % 12) > 1: s += 2
            if s < bs: bs, best = s, q
        self.vo[key] = best; return best

    def pad(self, ins, bar, chs, vel=.4, lo=50, hi=76, n=3, d=None, key=None, leg=1.03, **k):
        """긴 화음. chs: 'Dm Bb*2 C' (별표는 마디 수, 분수 가능)"""
        t = bar
        for w in chs.split():
            c, _, q = w.partition('*'); q = float(q) if q else 1.
            if c != '-':
                for m in self.voice(c, lo, hi, n, key or ins): self.add(ins, self.T(t), q * self.bar * self.beat * leg * (d or 1), m, vel, **k)
            t += q
        return t - bar

    def bass(self, ins, bar, chs, pat, vel=.6, lo=28, div=2, dur=.9, fifth=7, **k):
        """낮은음. pat 글자: 1 뿌리 5 다섯째음 8 옥타브 3 셋째음 7 일곱째음 . 쉼 - 이어짐 (대문자 A 는 세게 친 뿌리)"""
        t = bar
        for w in chs.split():
            c, _, q = w.partition('*'); q = float(q) if q else 1.; lw, r, iv = chord(c) if c != '-' else (0, 0, (0, 4, 7)); b = lo + (lw - lo) % 12; N = int(q * self.bar * div)
            for i in range(N):
                p = pat[(i + int((t - bar) * self.bar * div)) % len(pat)]
                if p in '.-' or c == '-': continue
                L = 1
                while i + L < N and pat[(i + L + int((t - bar) * self.bar * div)) % len(pat)] == '-': L += 1
                th = (r + iv[1] - lw) % 12; m = {'1': b, 'A': b, '8': b + 12, '5': b + (r + 7 - lw) % 12 if fifth == 7 else b + fifth, '3': b + th, '7': b + 10, '9': b + 14, '6': b + 8, '4': b + 5, '2': b + 2, 'B': b + 12}[p]
                self.add(ins, self.T(t) + i / div * self.beat, L / div * self.beat * dur, m, vel * (1.25 if p in 'AB' else 1), **k)
            t += q
        return t - bar

    def arp(self, ins, bar, chs, pat, vel=.5, lo=48, div=4, ring=1.6, up=2.0, **k):
        """펼친 화음. pat: '0 1 2 3 4 3 2 1' (구성음을 낮은 데서부터 센 번호, . 은 쉼)"""
        P = pat.split(); t = bar; i0 = 0
        for w in chs.split():
            c, _, q = w.partition('*'); q = float(q) if q else 1.
            if c != '-':
                lw, r, iv = chord(c); pc = sorted({(r + i) % 12 for i in iv}); C = [m for m in range(lo, lo + 48) if m % 12 in pc]; b = next(j for j, m in enumerate(C) if m % 12 == lw % 12 or m % 12 == r)
                for i in range(int(round(q * self.bar * div))):
                    p = P[i % len(P)]
                    if p != '.':
                        t0 = i / div * self.beat; left = q * self.bar * self.beat - t0 + .12 * self.beat; self.add(ins, self.T(t) + t0, min(left, 9.) if ins in ('harp', 'pno') else min(left, ring * self.beat), C[b + int(p)], vel * (1.12 if i % div == 0 else .92), damp=1, **k)
            t += q
        return t - bar

    def beat_(self, bar, n, pats, vel=.6, div=4, **k):
        """북 장단. pats {'bd': 'X...x...', …} 대문자 세게, 소문자 보통, o 여리게"""
        for name, p in pats.items():
            p = p.replace(' ', ''); N = int(n * self.bar * div)
            for i in range(N):
                c = p[i % len(p)]
                if c in '.-': continue
                self.add(name, self.T(bar) + i / div * self.beat, 0, 60, vel * {'X': 1.35, 'x': 1., 'o': .6}[c], **k)

    def timp(self, bar, s, vel=.6, div=2, **k):
        L, n = mel(s, self.bar * div)
        for t, d, m, a in L: self.add('tim', self.T(bar) + t / div * self.beat, d / div * self.beat, m, vel * a, **k)
        return n / div / self.bar

    def hit(self, name, bar, beat=0., vel=.6, **k): self.add(name, self.T(bar, beat), 0, 60, vel, **k)

    def swell(self, bar, a, b, n):
        """bar 부터 n 마디에 걸쳐 전체 크기를 a 에서 b 로"""
        self.dynm.append((self.T(bar), self.T(bar + n), a, b))

    def level(self, t):
        g = 1.
        for a, b, x, y in self.dynm:
            if t >= a: g = y if t >= b else x + (y - x) * (t - a) / (b - a)
        return g


def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def play(e, lev=1.):
    """음 하나 -> (시작 표본, 소리, 자리)"""
    name = e['i']; v = e['v'] * lev; pan, wet, gain = SEAT[name]; amp = v ** 1.45 * gain * e.get('g', 1.)
    if name == 'tim':
        S = timpani()['S']; m = e['m']; q = min({s['q'] for s in S}, key=lambda q: abs(q - m)); c = [s for s in S if s['q'] == q]; vs = sorted({s['v'] for s in c}); c = [s for s in c if s['v'] == vs[min(len(vs) - 1, int(v * len(vs) * .999))]]; s = c[e['rr'] % len(c)]; y = warp(s['x'], 0., 2 ** ((m - s['q']) / 12), int(min(len(s['x']), SR * 4.5))); return int(e['t'] * SR) - 200, y * amp, pan, wet
    if name == 'timR':
        S = timpani()['R']; m = e['m']; s = min(S, key=lambda s: abs(s['q'] - m) * 10 - s['v'] * v); r = 2 ** ((m - s['q']) / 12); d = e['d']; N = int((d + .8) * SR); tt = np.arange(N) / SR; y = warp(s['x'], 100., r, N); g = np.minimum(1, tt / .05) * np.where(tt < d, 1, np.exp(-(tt - d) / .2)) * {'up': .18 + .95 * smooth(0, d, tt) ** 1.4, 'down': 1.1 - .9 * smooth(0, d, tt), 'arc': .3 + .8 * np.sin(np.pi * np.clip(tt / d, 0, 1))}.get(e.get('sw', 'up')); return int(e['t'] * SR), (y * g[:, None] * amp).astype(np.float32), pan, wet
    if name in Drum.ALL:
        D = Drum.ALL[name].ready(); x = D.pick(min(1, v), e['rr']); r = D.rate * e.get('rate', 1.) * (1 + .012 * np.sin(e['rr'] * 2.4)); y = warp(x, 0., r, int(min(len(x) / r, SR * e.get('len', 8)))); a = int(np.argmax(env(y)) * 441) if e.get('peak') else 0; return int(e['t'] * SR) - 200 - a, y * amp, pan, wet
    I = Inst.ALL[name].ready(); m = e['m']; d = e['d']; n = e.get('n', 2 if name in ('vln', 'vl2', 'vla', 'vc', 'vlnS', 'vlaS', 'vcS', 'hn', 'tb', 'tp', 'vlnT', 'vlaT') else 1); out = None; t0 = 0
    if I.kind == 'hit':
        for k in range(n):
            s = I.pick(m, v, k, e['rr'] + k); r = 2 ** ((m - s['q']) / 12); L = int(min(len(s['x']) / r, SR * e.get('ring', 6))); y = warp(s['x'], 0., r, L); 
            if e.get('damp'): y[int(d * SR):] *= np.exp(-np.arange(max(0, L - int(d * SR))) / ((.22 if name in ('harp', 'pno') else .12) * SR))[:, None]
            if k: y = np.concatenate([np.zeros((int(.011 * SR), 2), np.float32), y])[:L] * .6
            out = y if out is None else out[:max(len(out), len(y))] + np.pad(y, ((0, max(0, len(out) - len(y))), (0, 0)))[:len(out)] if len(out) >= len(y) else np.pad(out, ((0, len(y) - len(out)), (0, 0))) + y
        return int(e['t'] * SR) - 300 - int(min(I.S[0]['att'], .03) * SR), out * amp / (1 + .35 * (n - 1)), pan, wet
    # 긴 소리: 여린 녹음과 센 녹음을 셈여림에 따라 섞는다
    rel = e.get('rel', .22 if name[0] == 'v' or name[:2] == 'cb' else .13); N = int((d + rel * 3) * SR); tt = np.arange(N) / SR; sw = e.get('sw', 'flat')
    dy = {'flat': np.ones(N), 'arc': .72 + .34 * np.sin(np.pi * np.clip(tt / max(d, .1), 0, 1)) ** .8, 'up': .45 + .60 * smooth(0, d, tt), 'down': 1.05 - .5 * smooth(0, d, tt), 'fp': .55 + .6 * np.exp(-tt / .16) + .45 * smooth(d * .4, d, tt)}[sw]
    short = d < .42; at = e.get('at', .03 if short else .06 if name[:2] in ('hn', 'tp', 'tb', 'tu', 'fl', 'ob', 'cl', 'bn') else .09); g = np.minimum(1, tt / at) ** 1.3 * np.where(tt < d, 1, np.exp(-(tt - d) / rel)); V = v * dy; hi = smooth(.38, .80, V); early = 0.
    for k in range(n):
        yy = None
        for lay, w in ((.05, 1 - hi), (.97, hi)):
            if w.max() < .02: continue
            s = I.pick(m, lay, k, e['rr'] + k); r = 2 ** ((m - s['q'] + (0, .05, -.05)[k % 3] * (1 if n > 1 else 0)) / 12); sk = max(0, s['att'] - (.035 if short else .09)) * r if short or s['att'] > .1 or e.get('slur') else 0.; sk += .06 if e.get('slur') else 0; z = warp(s['x'], (sk + k * .013) * SR, r, N) * w[:, None]; yy = z if yy is None else yy + z; early = max(early, min(.09, s['att'] - sk if s['att'] > sk else 0))
        if yy is None: continue
        if k: yy = np.roll(yy, int(.014 * k * SR), 0); yy[:int(.014 * k * SR)] = 0; yy = yy[:, ::-1] * .8
        out = yy if out is None else out + yy
    if out is None: return 0, np.zeros((1, 2), np.float32), pan, wet
    out = out * (g * V ** .9 / max(v, 1e-3) ** .9)[:, None] * amp / (1 + .55 * (n - 1))
    if short and name in ('vln', 'vl2', 'vla', 'vc') and not e.get('slur'): # 짧은 음은 활 끝소리를 살짝 얹어 또렷하게
        q = play(dict(e, i={'vln': 'vlnS', 'vl2': 'vlnS', 'vla': 'vlaS', 'vc': 'vcS'}[name], v=min(1, e['v'] * .75), n=1, g=.55), lev)[1]; L = min(len(q), len(out)); out[:L] += q[:L]
    return int((e['t'] - early * .8) * SR), out.astype(np.float32), pan, wet


def _job(a):
    E, L, lv = a; n = int(L * SR); dry = np.zeros((n, 2), np.float32); send = np.zeros((n, 2), np.float32)
    for e, l in zip(E, lv):
        i, y, pan, wet = play(e, l)
        if i < 0: y = y[-i:]; i = 0
        y = y[:max(0, n - i)]
        if not len(y): continue
        w = .35 + .3 * (1 - abs(pan)); mid = y.mean(1); side = (y[:, 0] - y[:, 1]) * .5 * w * 1.6; a = (pan + 1) * np.pi / 4; o = np.stack([mid * np.cos(a) * 1.414 + side, mid * np.sin(a) * 1.414 - side], 1); dry[i:i + len(y)] += o * (1 - wet * .55); send[i:i + len(y)] += o * wet
    return dry, send


def render(sc, length, jobs=4, rev='hall', wet=1., groups=None):
    """악보를 소리로. length 초"""
    from multiprocessing import get_context
    E = sorted(sc.E, key=lambda e: (e['i'], e['t'])); lv = [sc.level(e['t']) for e in E]; k = [(E[j::jobs], length + 5, lv[j::jobs]) for j in range(jobs)]
    for n in {e['i'] for e in E}:
        if n in Inst.ALL: Inst.ALL[n].ready()
    if any(e['i'][:3] == 'tim' for e in E): timpani()
    if jobs > 1:
        with get_context('fork').Pool(jobs) as p: R = p.map(_job, k)
    else: R = [_job(q) for q in k]
    dry = sum(r[0] for r in R); send = sum(r[1] for r in R); send = sosfilt(butter(2, 180, 'hp', fs=SR, output='sos'), send, axis=0); w = reverb(send, rev)[:len(dry)]; return dry + w * 1.9 * wet


# ── 마무리 ──
def kweight(x):
    b1, a1 = [1.53512485958697, -2.69169618940638, 1.19839281085285], [1., -1.69065929318241, .73248077421585]; b2, a2 = [1., -2., 1.], [1., -1.99004745483398, .99007225036621]
    return lfilter(b2, a2, lfilter(b1, a1, x, axis=0), axis=0)


def lufs(x):
    y = kweight(x); n = int(.4 * SR); h = n // 4; c = np.cumsum(np.concatenate([[0], (y ** 2).sum(1)])); P = np.array([(c[i + n] - c[i]) / n for i in range(0, max(1, len(y) - n), h)]); L = -.691 + 10 * np.log10(P + 1e-12); g = P[L > -70]
    if not len(g): return -99.
    r = -.691 + 10 * np.log10(g.mean()) - 10; g = P[L > max(-70, r)]; return -.691 + 10 * np.log10(g.mean())


@njit(cache=True)
def _lim(x, thr, look, rel):
    n = len(x); g = np.ones(n, np.float32); pk = np.zeros(n, np.float32)
    for i in range(n): pk[i] = max(abs(x[i, 0]), abs(x[i, 1]))
    cur = 1.
    need = np.ones(n, np.float32)
    for i in range(n): need[i] = min(1., thr / max(pk[i], 1e-9))
    # 앞을 내다보고 미리 줄인다
    mn = np.ones(n, np.float32)
    for i in range(n):
        m = 1.
        for j in range(0, look, 8):
            if i + j < n and need[i + j] < m: m = need[i + j]
        mn[i] = m
    for i in range(n):
        cur = cur + (mn[i] - cur) * (.02 if mn[i] < cur else rel)
        g[i] = cur
    return g


def shelf(x, f, db, hi=True):
    s = butter(1, f, 'hp' if hi else 'lp', fs=SR, output='sos'); return x + sosfilt(s, x, axis=0) * (10 ** (db / 20) - 1)


def master(x, target=-15., comp=1.6, warm=0., air=1.5, ceil=.89):
    x = sosfilt(butter(2, 32, 'hp', fs=SR, output='sos'), x, axis=0); x = x - sosfilt(butter(1, [180, 420], 'bp', fs=SR, output='sos'), x, axis=0) * (1 - 10 ** ((-1.8 + warm) / 20)); x = shelf(x, 7000, air)
    # 느린 눌림: 큰 데는 조금 줄이고 작은 데는 살린다
    e = np.sqrt(np.convolve((x ** 2).mean(1), np.ones(8820) / 8820, 'same') + 1e-12); ref = np.sqrt((e ** 2).mean()); g = (e / ref + .15) ** (1 / comp - 1); g = np.clip(g, .4, 2.2); x = x * g[:, None]
    for _ in range(3):
        x = x * 10 ** ((target - lufs(x)) / 20); g = _lim(x.astype(np.float32), ceil, 160, .0004); x = x * g[:, None]
    return np.clip(x, -.98, .98).astype(np.float32)


def save(x, path, kbps=160, mono=False):
    import subprocess; ff = ['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '2', '-i', '-']; os.makedirs(os.path.dirname(path), exist_ok=True)
    subprocess.run(ff + (['-ac', '1'] if mono else []) + ['-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', '-joint_stereo', '1', path], input=x.astype(np.float32).tobytes(), check=True)


def loop(sc, intro, body, tail=2):
    """앞머리(intro 마디) + 되풀이(body 마디). 되풀이의 처음 tail 마디를 끝에 한 번 더 연주한다. (전체 길이, 되돌아갈 자리 a, 끝 자리 b) 초"""
    a, b = sc.T(intro), sc.T(intro + body); L = b - a; X = [dict(e, t=e['t'] + L) for e in sc.E if a - .02 <= e['t'] < a + tail * sc.bar * sc.beat]; sc.E = [e for e in sc.E if e['t'] < b - .02] + X; j = a + (tail - .5) * sc.bar * sc.beat
    return b + tail * sc.bar * sc.beat, j, j + L
