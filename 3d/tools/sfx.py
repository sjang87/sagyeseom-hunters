"""효과음 공방. 공개 녹음(CC0)을 겹치고 다듬어 사계섬의 소리를 만든다.

쓰는 법: python sfx.py ../assets/snd   → 묶음마다 <이름>.mp3 와 sfx.json
재료: 관현악·타악기 녹음(VSCO 2 CE), game-sound-effects 묶음(Kenney·OpenGameArt·Freesound CC0), 자연 녹음(ESC-50 중 CC0 표시된 것만, Blanket 중 CC0·공개 자산)
"""
import os, sys, json, glob, subprocess, warnings
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
from numba import njit
from scipy.signal import butter, sosfilt, sosfiltfilt, fftconvolve
import orch as O

warnings.filterwarnings('ignore')
SR = 44100
DL = os.environ.get('SNDDL', '/tmp/claude-0/s/307698208706/scratchpad/snd/dl/')
PK, VS, ES, BK = DL + 'npm/gse/package/public/sounds/', DL + 'vsco/', DL + 'env/esc/audio/', DL + 'env/blanket/data/resources/sounds/'
R = np.random.default_rng(7)
_c = {}
USED = set()


def rd(p, ch=1):
    if (p, ch) not in _c:
        USED.add(p); b = subprocess.run(['ffmpeg', '-v', 'error', '-i', p, '-f', 'f32le', '-ar', str(SR), '-ac', str(ch), '-'], capture_output=True).stdout; x = np.frombuffer(b, np.float32).copy(); _c[(p, ch)] = x.reshape(-1, 2) if ch == 2 else x
        if not len(x): raise ValueError('빈 소리 ' + p)
    return _c[(p, ch)]


def trim(x, th=.02, pre=.003):
    k = 220; n = len(x) // k
    if n < 3: return x
    e = np.abs(x[:n * k]).reshape(n, k).max(1); a = np.flatnonzero(e > e.max() * th); return x[max(0, a[0] * k - int(pre * SR)):(a[-1] + 1) * k]


NICK = {'im': 'impact-sounds/', 'og': 'opengameart/', 'fs': 'freesound/', 'rp': 'rpg-audio/', 'ui': 'interface-sounds/', 'sf': 'sci-fi-sounds/', 'ca': 'casino-audio/'}


def g(n, a=0, b=None, db=0):
    """소리 하나 꺼내기. 'im/impactPunch_heavy_000', 'v/Percussion/…', 'e/1-202111-A-3'"""
    k, _, r = n.partition('/')
    if k == 'v': f = glob.glob(VS + glob.escape(r) + '.wav') or glob.glob(VS + r + '.wav'); x = rd(sorted(f)[0])
    elif k == 'e': x = rd(ES + r + '.wav')
    elif k == 'b': x = rd(BK + r + '.ogg')
    else: x = rd(PK + NICK[k] + r + '.mp3')
    x = x[int(a * SR):None if b is None else int(b * SR)]; x = trim(x); return x / max(1e-6, np.abs(x).max()) * 10 ** (db / 20)


def fl(x, f, t, o=2): return sosfilt(butter(o, f, t, fs=SR, output='sos'), x).astype(np.float32)
def lp(x, f, o=2): return fl(x, f, 'lp', o)
def hp(x, f, o=2): return fl(x, f, 'hp', o)
def bp(x, a, b, o=2): return fl(x, [a, b], 'bp', o)


@njit(cache=True, fastmath=True)
def _rs(x, r):
    n = int(len(x) / r); y = np.zeros(n, np.float32); N = len(x)
    for i in range(n):
        p = i * r; k = int(p); f = p - k
        if k < 1 or k > N - 3: continue
        a, b, d, e = x[k - 1], x[k], x[k + 1], x[k + 2]; y[i] = b + .5 * f * (d - a + f * (2 * a - 5 * b + 4 * d - e + f * (3 * (b - d) + e - a)))
    return y


def P(x, semi):
    """빠르기와 함께 음높이를 바꾼다 (낮추면 덩치가 커진 듯 들린다)"""
    r = 2 ** (semi / 12); x = np.asarray(x, np.float32)
    if r > 1.02: x = lp(x, SR * .46 / r, 4)
    return _rs(np.concatenate([np.zeros(2, np.float32), x, np.zeros(4, np.float32)]), r)


@njit(cache=True, fastmath=True)
def _wsola(x, k, W, H, S):
    n = int(len(x) * k); y = np.zeros(n + 2 * W, np.float32); w = np.zeros(n + 2 * W, np.float32); win = np.hanning(W).astype(np.float32); q = 0; prev = 0; N = len(x)
    while q < n:
        c = int(q / k); b = c; best = -1e18
        if q > 0:
            for d in range(-S, S, 4):
                a = c + d
                if a < 0 or a + W >= N or prev + H + W >= N: continue
                s = 0.
                for i in range(0, W, 6): s += x[a + i] * x[prev + H + i]
                if s > best: best = s; b = a
        if b + W >= N: break
        for i in range(W): y[q + i] += x[b + i] * win[i]; w[q + i] += win[i]
        prev = b; q += H
    for i in range(len(y)): y[i] /= max(w[i], .3)
    return y[:n]


def TS(x, k): x = np.concatenate([np.asarray(x, np.float32), np.zeros(4096, np.float32)]); return _wsola(x, k, 2048, 512, 700)
def shift(x, semi): return P(TS(x, 2 ** (semi / 12)), semi)


@njit(cache=True, fastmath=True)
def _svf(x, f, q):
    y = np.zeros(len(x), np.float32); a = 0.; b = 0.
    for i in range(len(x)):
        g_ = np.tan(np.pi * min(f[i], 18000.) / 44100.); k = 1 / q; d = 1 / (1 + g_ * (g_ + k)); v = (a + g_ * (x[i] - b)) * d; u = b + g_ * v; a = 2 * v - a; b = 2 * u - b; y[i] = v * k
    return y


def T(d): return np.arange(int(d * SR)) / SR
def noi(d, c=0.):
    n = int(d * SR); X = np.fft.rfft(R.standard_normal(n)); f = np.maximum(np.fft.rfftfreq(n, 1 / SR), 30); y = np.fft.irfft(X * f ** (-c / 2), n); return (y / np.abs(y).max()).astype(np.float32)
def crv(t, *p): xs, ys = zip(*p); return np.interp(t, xs, ys)
def wh(d, f, amp, q=1.2, c=1.):
    """바람 가르는 소리. f, amp: 시간(0~1)에 따른 자리들"""
    t = np.linspace(0, 1, int(d * SR)); F = np.exp(crv(t, *[(a, np.log(b)) for a, b in f])); y = _svf(noi(d, c), F, q); y2 = _svf(noi(d, c), F * 2.1, q * 1.6) * .5; e = crv(t, *amp); return ((y + y2) * e ** 1.6).astype(np.float32) * 6
def sw(d, f0, f1, k=1., dec=5.): t = T(d); u = t / d; f = f1 + (f0 - f1) * np.exp(-u * 6 * k); return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-u * dec)).astype(np.float32)
def fade(x, a=.002, r=.02): x = np.array(x, np.float32); i, j = min(len(x), int(a * SR)), max(1, min(len(x), int(r * SR))); x[:i] *= np.linspace(0, 1, i) if i else 1; x[len(x) - j:] *= np.linspace(1, 0, j) ** 1.5 if j else 1; return x
def cut(x, d, r=.08): n = int(d * SR); return fade(x[:n], .001, min(r, d)) if len(x) > n else fade(x, .001, .008)
def dec(x, t, h=0.): n = np.arange(len(x)) / SR; return (x * np.exp(-np.maximum(0, n - h) / t)).astype(np.float32)
def rise(x, a): n = np.arange(len(x)) / SR; return (x * np.minimum(1, n / a) ** 1.5).astype(np.float32)
def sat(x, d=2.): return np.tanh(x * d).astype(np.float32) / np.tanh(d)
def unit(x): return x / max(1e-6, np.abs(x).max())


def mix(*L):
    """(소리, 시작 초, 크기) 들을 겹친다"""
    n = max(int(t * SR) + len(x) for x, t, _ in L); y = np.zeros(n, np.float32)
    for x, t, a in L: i = int(t * SR); y[i:i + len(x)] += np.asarray(x, np.float32) * a
    return y


_ir = {}


def rev(x, wet=.2, kind='open', tail=None):
    """울림. open: 트인 들판의 메아리, big: 산골짜기, small: 방"""
    if kind not in _ir:
        r = np.random.default_rng(11); d, tau, lo = {'open': (1.1, .22, 2600), 'big': (3.2, .75, 1900), 'small': (.6, .11, 4200)}[kind]; n = int(d * SR); t = np.arange(n) / SR; h = lp(r.standard_normal(n).astype(np.float32), lo, 1) * np.exp(-t / tau) * np.minimum(1, t / .02)
        for a, s in {'open': ((.093, .5), (.171, .34), (.262, .2)), 'big': ((.21, .6), (.39, .45), (.63, .35), (.97, .22)), 'small': ((.013, .5), (.027, .4))}[kind]: i = int(a * SR); h[i:i + 400] += r.standard_normal(400) * np.hanning(400) * s * 4
        _ir[kind] = (h / np.sqrt((h ** 2).sum())).astype(np.float32)
    y = fftconvolve(x, _ir[kind])[:len(x) + int((tail if tail is not None else {'open': .7, 'big': 2., 'small': .3}[kind]) * SR)]; y[:len(x)] += 0; o = np.zeros(len(y), np.float32); o[:len(x)] += x; return (o + y * wet).astype(np.float32)


def rough(x, f=32, d=.6, j=.2):
    """으르렁거림: 낮은 떨림으로 소리를 거칠게 자른다"""
    n = len(x); ph = np.cumsum(f * (1 + j * np.interp(np.arange(n), np.arange(0, n + 2000, 1500), R.standard_normal(len(np.arange(0, n + 2000, 1500)))))) / SR * 2 * np.pi; return (x * (1 - d * .5 * (1 + np.sin(ph)))).astype(np.float32)


def follow(x, w=.03): k = int(w * SR); e = np.sqrt(np.convolve(x.astype(np.float64) ** 2, np.ones(k) / k, 'same') + 1e-12); return e / e.max()
def sub(x, f0, f1): n = len(x); f = np.linspace(f0, f1, n) * (1 + .02 * np.sin(np.arange(n) / SR * 27)); s = np.sin(2 * np.pi * np.cumsum(f) / SR); return (sat(s + .35 * np.sin(4 * np.pi * np.cumsum(f) / SR), 1.4) * follow(x, .08)).astype(np.float32)
def split(n, th=.10, gap=.09, lo=.05):
    """여러 번 나는 소리를 하나씩 떼어 낸다"""
    x = g(n); k = 441; m = len(x) // k; e = np.sqrt((x[:m * k].reshape(m, k) ** 2).mean(1)); e /= e.max(); on = e > th; out = []; i = 0
    while i < m:
        if on[i]:
            j = i; q = 0
            while j < m and q < gap * 100: q = 0 if on[j] else q + 1; j += 1
            if (j - q - i) * .01 >= lo: out.append(unit(x[max(0, i * k - 150):(j - q + 2) * k]))
            i = j
        else: i += 1
    return out


VN = {'d': 2, 'e': 4, 'f': 5, 'g': 7, 'a': 9, 'b': 11, 'c': 0}
def nt(ins, m, vel=.7, d=2., rr=0):
    """악기 한 음 (미디 번호 또는 'd6')"""
    m = O.note(m) if isinstance(m, str) else m; I = O.Inst.ALL[ins].ready(); s = I.pick(m, vel, 0, rr); x = s['x'].mean(1); return dec(unit(P(x[:int(SR * 5)], m - s['q'])), d)[:int(SR * d * 2.4)]


def loud(x):
    """가장 크게 들리는 0.12초의 크기"""
    y = O.kweight(np.asarray(x, np.float64)[:, None])[:, 0]; k = int(.12 * SR); c = np.cumsum(np.concatenate([[0], y ** 2])); n = len(y); 
    if n <= k: return np.sqrt((y ** 2).mean() * n / k + 1e-12)
    return np.sqrt(((c[k:] - c[:-k]) / k).max() + 1e-12)


def done(x, lev=.22, a=.001, r=.03):
    x = np.asarray(x, np.float32); x = hp(x, 28); x = trim(x, .004, .002); x = x * (lev / loud(x)); p = np.abs(x).max()
    if p > .8: x = np.tanh(x / p * 1.9 * min(2., p / .8)) / np.tanh(1.9 * min(2., p / .8)) * .92
    return fade(x, a, r)


# ── 소리들 ──
F = {}
def snd(grp, vol=1., lev=.22, **o):
    def w(f): F[f.__name__.rstrip('_')] = (grp, vol, lev, o, f); return f
    return w


pick = lambda L, k: L[k % len(L)]
i3 = lambda n, k: f'im/{n}_00{k % 5}'
W_ = 'v/VSCO 1 Percussion/'
BD = [W_ + 'drums/bass/bdrum_fff_1', W_ + 'drums/bass/bdrum_fff_2', W_ + 'drums/bass/bdrum_ff_1', W_ + 'drums/bass/bdrum3_fff_1']
BM = [W_ + 'drums/bass/bdrum_muted_fff_1', W_ + 'drums/bass/bdrum_muted_fff_2', W_ + 'drums/bass/bdrum_muted_ff_1', W_ + 'drums/bass/bdrum_muted_mf_1']
GH = [W_ + 'drums/other/ethnic/giant/mallet/*hit_ff*', W_ + 'drums/other/ethnic/giant/mallet/*hit_f_*', W_ + 'drums/other/ethnic/giant/hand/*hit_mp*']


# 화면 소리
@snd('ui', .55)
def ui(): return [mix((lp(g(f'ui/select_00{a}'), 5200), 0, .5), (hp(nt('mar', m, .4, .10), 300), 0, .5)) for a, m in ((1, 84), (2, 86))]
@snd('ui', .8)
def ok(): return [mix((nt('harp', 'd5', .7, .5), 0, .7), (nt('harp', 'a5', .8, .7), .075, .8), (nt('mar', 'd6', .5, .2), .075, .35), (nt('glo', 'd7', .3, .5), .08, .10))]
@snd('ui', .7)
def no(): return [mix((nt('mar', 'f3', .6, .14), 0, .9), (nt('mar', 'c#3', .6, .18), .11, 1.), (cut(lp(g(i3('impactWood_light', 1)), 900), .1), .11, .3))]
@snd('ui', .75)
def pick_(): return [mix((nt('mar', a, .6, .16), 0, .7), (nt('mar', b, .7, .22), .06, .8), (nt('glo', b, .3, .3), .06, .10), (hp(g('rp/cloth1'), 900), 0, .12)) for a, b in (('a5', 'd6'), ('b5', 'e6'), ('d6', 'f#6'))]
@snd('ui', .8)
def gem(): return [mix(*[(nt('glo', m, .5, .8), .055 * i, .5) for i, m in enumerate(c)], *[(nt('harp', m, .6, .8), .055 * i, .4) for i, m in enumerate(c)], (hp(g('og/chime-1'), 2500), .1, .10)) for c in (('d6', 'f#6', 'a6', 'd7'), ('e6', 'g#6', 'b6', 'e7'))]
@snd('ui', .8)
def coin(): return [mix((hp(g('rp/handleCoins'), 700), 0, .8), (hp(g('ca/chip-lay-1'), 900), .02, .5)), mix((hp(g('rp/handleCoins2'), 700), 0, .8), (hp(g('ca/chip-lay-2'), 900), .03, .5)), mix((hp(P(g('rp/handleCoins'), 2), 700), 0, .8), (hp(g('ca/chips-collide-1'), 900), .02, .4))]
@snd('ui', .7)
def hi(): return [mix((cut(nt('flS', a, .5, .2), .16), 0, .7), (cut(nt('flS', b, .7, .3), .30), .10, .9), (nt('mar', b, .5, .15), .10, .35), (g('og/pop-2'), .10, .12)) for a, b in (('a5', 'd6'), ('b5', 'e6'), ('f#5', 'b5'))]
@snd('ui', .36)
def talk(): return [mix((lp(nt('mar', m, .35, .06), 2400), 0, .8), (cut(bp(g(i3('impactSoft_medium', k)), 400, 2600), .05), 0, .25)) for k, m in enumerate((69, 71, 72, 67, 74))]
@snd('ui', .8)
def bell(): return [mix((nt('glo', a, .6, 1.2), 0, .6), (hp(g('og/bell-3'), 500), 0, .12), (nt('harp', b, .6, 1.), 0, .5)) for a, b in (('d7', 'd5'), ('a6', 'a4'))]
@snd('ui', .8)
def win(): c = ('d5', 'f#5', 'a5', 'd6', 'f#6', 'a6'); return [mix(*[(nt('harp', m, .7, 1.1), .07 * i, .5) for i, m in enumerate(c)], *[(nt('glo', m, .4, .9), .07 * i, .22) for i, m in enumerate(c[2:], 2)], (hp(g('og/chime-2'), 1800), .4, .10))]
@snd('ui', .9)
def forge():
    h = ['v/Percussion/Anvil_Hit1_v3_Sum', 'v/Percussion/Anvil_Hit1_v2_Sum', 'v/Percussion/Anvil_Hit1_v3_Sum']; return [mix(*[(dec(g(h[i]), .35), t, a) for i, (t, a) in enumerate(((0, .8), (.36, .7), (.74, 1.)))], *[(cut(g(i3('impactMetal_heavy', i + s)), .3), t, .35) for i, t in enumerate((0, .36, .74))], (dec(rough(hp(noi(1.4, -.2), 3500), 23, .8, .8), .42), .92, .20), (nt('glo', 'a6', .4, .9), .80, .10)) for s in (0, 2)]
@snd('ui', .8)
def sharp(): return [mix((hp(g('rp/drawKnife3'), 1500), 0, .4), (nt('glo', 'e6', .6, .7), .05, .35), (nt('glo', 'b6', .7, 1.), .12, .45), (dec(g(W_ + 'varMetal/triangle/2/triangle2_hit_mp'), .5), .12, .3))]
@snd('ui', .8)
def warn(): return [mix((dec(nt('cbS', 'd2', .95, .5), .45), 0, .8), (dec(nt('tbS', 'd3', .95, .5), .35), 0, .5), (dec(nt('tbS', 'g#3', .9, .5), .35), 0, .35), (dec(P(g(GH[1]), -2), .4), 0, .7), (rise(cut(lp(noi(.5, 1.), 900), .5), .4), .0, .06))]
@snd('ui', .8)
def heal(): return [mix(*[(nt('harp', m, .6, 1.), .045 * i, .42) for i, m in enumerate(c)], (nt('glo', c[-1], .5, 1.), .22, .22), (dec(hp(g('og/magic-1'), 600), .7), .02, .10), (nt('fl', c[3], .5, .5), .18, .16)) for c in (('d4', 'a4', 'd5', 'f#5', 'a5', 'd6'), ('g4', 'b4', 'd5', 'g5', 'b5', 'd6'))]
@snd('ui', 1.)
def crit(): return [mix((hp(g(i3('impactMetal_light', k)), 1200), 0, .5), (hp(g(i3('impactGlass_light', k)), 1500), 0, .4), (dec(P(g(W_ + 'varMetal/triangle/1/triangle1_hit_mp'), 3 + k), .28), 0, .5), (nt('glo', 86 + 2 * k, .8, .4), .0, .25)) for k in range(3)]


# 사냥꾼
@snd('fx', .7)
def draw(): return [mix((hp(g(f'rp/drawKnife{k}'), 900), 0, .8), (g(f'rp/cloth{k}'), 0, .25), (dec(hp(g(i3('impactMetal_light', k)), 2500), .15), .10, .12)) for k in (1, 2, 3)]
@snd('fx', .7)
def sheath(): return [mix((hp(g(f'rp/drawKnife{k}')[::-1], 1200), 0, .35), (g('rp/metalLatch'), .22, .5), (g('rp/clothBelt2'), .05, .3), (cut(lp(g('rp/dropLeather'), 1500), .2), .24, .4)) for k in (1, 2)]
@snd('fx', .55)
def swing(): return [mix((wh(d, ((0, 420), (.45, f), (1, 500)), ((0, 0), (.42, 1), (.6, .7), (1, 0)), 1.5, .6), 0, 1.), (hp(P(g('og/whip-1', 0, .3), -7), 500), d * .25, .07)) for d, f in ((.26, 2300), (.24, 2700), (.28, 2000), (.23, 3000), (.27, 2450))]
@snd('fx', .8)
def heavy(): return [mix((wh(d, ((0, 130), (.5, f), (1, 170)), ((0, 0), (.5, 1), (.66, .7), (1, 0)), 1.1, 1.1), 0, 1.), (wh(d * .8, ((0, 600), (.5, f * 3.2), (1, 600)), ((0, 0), (.5, 1), (1, 0)), 1.6, .5), d * .1, .32), (rise(sw(d, 70, 48, .4, 2.2), d * .35), 0, .30)) for d, f in ((.46, 620), (.52, 540), (.43, 720), (.49, 480))]
@snd('fx', .5)
def whoosh(): return [wh(d, ((0, 260), (.4, f), (1, 240)), ((0, 0), (.38, 1), (.6, .6), (1, 0)), 1.2, .9) for d, f in ((.42, 1200), (.5, 950), (.38, 1500))]
def _chg(n, a): return mix((dec(nt('glo', a, .6, .8), .5), 0, .4), (dec(nt('harp', a, .8, .8), .5), 0, .5), (rise(cut(hp(g(W_ + 'varMetal/Cymbals/susp/susp_hit_softmall_roll2_cresc', .8, 2.2), 1500), .35, .1), .3), 0, .15 + .06 * n), (fade(rise(sw(.55, 60, 60 + 60 * n, .6, 1.), .25), 0, .3), 0, .3), (dec(P(g(GH[1]), -3 + n), .16), .0, .28 + .16 * n), (wh(.5, ((0, 500), (.5, 1800 + 900 * n), (1, 900)), ((0, 0), (.3, 1), (1, 0)), 2.4, .3), 0, .25))
@snd('fx', .8)
def charge1(): return [_chg(1, 'd5')]
@snd('fx', .9)
def charge2(): return [_chg(2, 'a5')]
@snd('fx', 1.)
def charge3(): return [mix((_chg(3, 'd6'), 0, 1.), (nt('glo', 'f#6', .7, .8), .04, .3), (nt('glo', 'a6', .7, .9), .08, .3))]
@snd('fx', .6)
def pull(): return [mix((bp(P(g(f'rp/creak{k}'), 4), 300, 5000), 0, .6), (hp(g('rp/handleSmallLeather'), 400), .02, .4)) for k in (1, 2, 3)]
@snd('fx', .85)
def shoot(): return [mix((dec(P(nt('cbP', 43 + k, .95, .3), 0), .07), 0, .55), (hp(dec(nt('vcP', 55 + 2 * k, .95, .2), .05), 300), 0, .5), (cut(hp(g('og/whip-1'), 1200), .16), .004, .35), (wh(.30, ((0, 3200), (.3, 2200), (1, 700)), ((0, .7), (.12, 1), (1, 0)), 1.8, .3), .02, .55), (cut(g(i3('impactWood_light', k)), .07), 0, .35)) for k in range(3)]
@snd('fx', .55)
def whet(): return [mix((wh(.26, ((0, 3000), (.5, a), (1, 7600)), ((0, 0), (.15, 1), (.8, .8), (1, 0)), 3.2, 0.), 0, .5), (cut(hp(P(g(W_ + f'varMetal/Cymbals/susp/susp_FX_scrape_{k}', 0, .8), 5), 1800), .3), 0, .6), (hp(g(f'rp/knifeSlice{"" if k % 2 else "2"}'), 2000), .02, .3)) for k, a in ((1, 5200), (2, 5800), (3, 4700))]
@snd('fx', .6)
def rustle(): return [cut(g(f'og/leaves-{k}'), .62, .25) for k in (1, 2, 3, 5)]
@snd('fx', .8)
def land(): return [mix((lp(P(g(i3('impactSoft_heavy', k)), -4), 2200), 0, .8), (g(i3('footstep_grass', k)), .0, .5), (g(f'rp/cloth{k % 4 + 1}'), .02, .3), (sw(.22, 110, 45, 1.2, 4), 0, .5)) for k in range(4)]
@snd('fx', .7)
def roll(): return [mix((g(f'rp/cloth{k % 4 + 1}'), 0, .55), (g(i3('footstep_grass', k)), .07, .5), (lp(P(g(i3('impactSoft_medium', k)), -3), 1800), .10, .5), (g(f'rp/cloth{(k + 1) % 4 + 1}'), .22, .5), (g(i3('footstep_grass', k + 2)), .34, .45), (g('rp/handleSmallLeather2'), .12, .2)) for k in range(4)]
@snd('fx', .9)
def dodge(): return [mix((wh(.34, ((0, 700), (.35, 3600), (1, 900)), ((0, 0), (.3, 1), (1, 0)), 1.4, .4), 0, .9), (cut(hp(g(W_ + 'varMetal/Cymbals/susp/susp_hit_softmall_p')[:int(.9 * SR)][::-1], 1800), .5, .02), 0, .18), (nt('glo', a, .6, .7), .20, .30), (nt('harp', a, .7, .8), .20, .3), (dec(g(W_ + 'varMetal/triangle/3/triangle3_hit_mp'), .5), .20, .2)) for a in ('a6', 'b6')]
@snd('fx', 1.)
def ting(): return [mix((g(i3('impactMetal_medium', k)), 0, .7), (dec(g('v/Percussion/Anvil_Hit1_v1_Sum'), .16), 0, .35), (hp(g('og/clang-4'), 1500), 0, .4), (cut(P(g(i3('impactPlate_light', k)), 4), .25), 0, .3)) for k in range(4)]
@snd('fx', 1.2)
def parry(): return [mix((dec(P(g('v/Percussion/Anvil_Hit1_v3_Sum'), k * 1.5 - 1), .5), 0, .8), (g(i3('impactMetal_heavy', k)), 0, .6), (dec(P(g(i3('impactBell_heavy', k)), 7), .4), 0, .35), (lp(P(g(BM[k]), 2), 900), 0, .7), (dec(g(W_ + 'varMetal/triangle/2/triangle2_hit_mp'), .6), .01, .3), (wh(.4, ((0, 5000), (1, 1500)), ((0, 1), (1, 0)), 1.2, .2), 0, .25)) for k in range(3)]
@snd('fx', 1.1)
def guard(): return [mix((P(g(i3('impactMetal_heavy', k)), -4), 0, .7), (P(g(i3('impactWood_heavy', k)), -3), 0, .7), (lp(g(BM[k % 4]), 700), 0, .7), (dec(g(i3('impactPlate_medium', k)), .12), .0, .3)) for k in range(4)]
@snd('fx', 1.2)
def hurt(): return [mix((P(g(i3('impactPunch_heavy', k)), -2), 0, .8), (lp(g(BM[k % 4]), 600), 0, .6), (g(f'rp/cloth{k % 4 + 1}'), .02, .35), (cut(hp(g(i3('impactPlate_light', k)), 1200), .15), .01, .15), (sw(.25, 130, 42, 1.4, 4), 0, .6)) for k in range(4)]
@snd('fx', 1.)
def faint(): return [mix((lp(g(BD[0]), 400), 0, .9), (dec(nt('cb', 'd2', .8, 1.5), .9), .02, .5), (dec(nt('cb', 'c#2', .8, 1.8), 1.), .55, .55), (dec(nt('vc', 'a2', .7, 1.2), .9), .02, .3), (dec(lp(g(W_ + 'varMetal/Gong/gong_hit_mp'), 900), 1.1), .05, .35), (P(g(i3('impactSoft_heavy', 1)), -6), .42, .6), (g('rp/cloth3'), .40, .25))]
@snd('fx', .75)
def drink(): return [mix((g('og/pop-2'), 0, .3), (g(f'og/drink-{a}'), .14, .8), (g(f'og/drink-{b}'), .50, .7)) for a, b in ((2, 4), (4, 5), (5, 2))]
@snd('fx', .75)
def ride(): return [mix((wh(.42, ((0, 300), (.5, 1400), (1, 400)), ((0, 0), (.45, 1), (1, 0)), 1.2, .8), 0, .6), (g('rp/clothBelt'), .10, .5), (lp(P(g(i3('impactSoft_heavy', 0)), -2), 1500), .36, .8), (g('rp/handleSmallLeather'), .38, .4))]


# ── 채집과 올라타기 ── 돌, 흙, 뼈, 풀, 가죽을 손과 연장으로 다루는 소리
def modal(d, L):
    """두드리면 저마다 울리다 사그라드는 떨림들. L: (Hz, 크기, 사그라드는 초)"""
    t = T(d); y = np.zeros(len(t), np.float32)
    for f, a, q in L: y += (a * np.exp(-t / q) * np.sin(2 * np.pi * f * t + R.uniform(0, 6.28))).astype(np.float32)
    return fade(y, .0003, .008)
def glide(d, f0, f1, q): t = T(d); return (np.sin(2 * np.pi * np.cumsum(f0 * (f1 / f0) ** (t / d)) / SR) * np.exp(-t / q)).astype(np.float32)
def tick(d=.0014, lo=2500, hi=14000): return dec(bp(noi(d * 5 + .003), lo, hi), d)
def pebble(f):
    """돌멩이 하나가 부딪는 소리. 클수록 낮고 길다"""
    q = .009 * (1500 / f) ** .5; return mix((modal(.045, [(f, 1., q), (f * 1.63, .6, q * .7), (f * 2.41, .35, q * .5), (f * 3.3, .2, q * .35)]), 0, 1.), (tick(.0009), 0, .5))
def rubble(d, n, lo=1300, hi=6000, p=1.5):
    """떨어진 돌멩이가 저마다 몇 번씩 튀며 구른다"""
    L = []
    for _ in range(n):
        t = d * .62 * R.random() ** p; f = np.exp(R.uniform(np.log(lo), np.log(hi))); a = min(1., R.pareto(2.) * .32 + .14) * (lo / f) ** .3; e = R.uniform(.05, .13)
        for _ in range(R.integers(1, 5)):
            if t > d: break
            L.append((pebble(f * R.uniform(.93, 1.07)), t, a)); t += e; e *= R.uniform(.55, .8); a *= R.uniform(.4, .72)
    return mix(*L)
def soil(d, env, n=150, lo=450, hi=5600, bed=.5):
    """흙: 크고 작은 알갱이가 무수히 부딪는다. env: 시간(0~1)에 따른 세기"""
    y = np.zeros(int((d + .03) * SR), np.float32); u = np.linspace(0, 1, 400); e = crv(u, *env); c = np.cumsum(e); c /= c[-1]
    for _ in range(n):
        f = np.exp(R.uniform(np.log(lo), np.log(hi))); q = R.uniform(.0012, .006) * (1200 / f) ** .3; m = int(q * 5 * SR); t = np.arange(m) / SR; i = int(np.interp(R.random(), c, u) * d * SR); m = min(m, len(y) - i); y[i:i + m] += ((np.sin(2 * np.pi * f * t + R.uniform(0, 6)) + .8 * R.standard_normal(len(t))) * np.exp(-t / q) * min(1.6, R.pareto(1.9) * .34 + .07) * (900 / f) ** .28)[:m]
    y = unit(lp(y, hi * 1.5)); b = unit(bp(noi(d, .7), 220, 2600) * crv(T(d) / d, *env)); return mix((y, 0, 1.), (b, 0, bed))
def fiber(d, n, env=((0, .3), (.8, 1), (1, .2)), lo=1500, hi=7000):
    """질긴 섬유가 한 올씩 끊어지는 소리"""
    y = np.zeros(int((d + .02) * SR), np.float32); u = np.linspace(0, 1, 400); c = np.cumsum(crv(u, *env)); c /= c[-1]
    for _ in range(n): x = modal(.02, [(np.exp(R.uniform(np.log(lo), np.log(hi))), 1., R.uniform(.0008, .0035)) for _ in range(2)]); i = int(np.interp(R.random(), c, u) * d * SR); m = min(len(x), len(y) - i); y[i:i + m] += x[:m] * min(1.5, R.pareto(2.) * .4 + .1)
    return unit(y)
def bone(f):
    """속이 빈 뼈가 부딪는 소리"""
    return mix((modal(.16, [(f, 1., .026), (f * 1.72, .75, .018), (f * 2.77, .45, .011), (f * 4.1, .25, .007)]), 0, 1.), (tick(.001, 1800, 9000), 0, .4))
def steel(f, k=1.):
    """나무 자루에 박힌 곡괭이 날: 맑게 울리지만 손에 막혀 금세 잦아든다"""
    return modal(.5, [(f * .52, .30, .05 * k), (f, .85, .095 * k), (f * 1.483, 1., .072 * k), (f * 2.07, .72, .052 * k), (f * 2.71, .55, .038 * k), (f * 3.48, .35, .026 * k), (f * 4.4, .2, .018 * k)])
ANV = 'v/Percussion/Anvil_Hit1_v1_Sum'
@snd('dig', 1.05)
def hew(): return [rev(mix((tick(.0016, 2200, 15000), 0, .8), (steel(f), 0, .42), (hp(cut(g(f'og/hammer-{3 + k % 3}'), .14), 1100), 0, .50), (hp(dec(g(ANV), .06), 2200), 0, .20), (modal(.12, [(285 + 22 * k, 1., .022), (530 + 30 * k, .8, .017), (940, .6, .012), (1520, .4, .008)]), 0, .70), (dec(bp(noi(.12, .5), 350, 4200), .020), 0, .60), (sw(.11, 175, 64, 1.5, 5), 0, .55), (rubble(.55, 8 + k % 3 * 2), .035, .34), (soil(.35, ((0, 1), (.4, .4), (1, 0)), 40, 900, 6000, .2), .05, .10)), .10, 'open', .25) for k, f in enumerate((2480, 2640, 2360, 2790, 2550))]
@snd('dig', 1.3)
def hew2(): return [rev(mix((tick(.002, 1800, 15000), 0, .8), (steel(f, 1.15), 0, .40), (hp(cut(g(f'og/hammer-{5 - k}'), .16), 900), 0, .45), (modal(.16, [(205 + 18 * k, 1., .032), (390, .85, .024), (720, .6, .017), (1240, .4, .011)]), 0, .80), (dec(bp(noi(.2, .6), 260, 4000), .036), 0, .70), (sw(.20, 150, 46, 1.3, 4.5), 0, .80), (cut(hp(g('og/ice-2', .42 + .06 * k, 1.1), 500), .42, .3), .004, .50), (hp(g(i3('impactGlass_light', k)), 900), .012, .42), (hp(P(g(i3('impactGlass_medium', k + 1)), 5), 1400), .05, .30), *[(modal(.5, [(fq, 1., .10), (fq * 1.51, .5, .06), (fq * 2.3, .3, .04)]), .06 + .07 * j + .02 * R.random(), .10 / (1 + .3 * j)) for j, fq in enumerate((3950 + 210 * k, 5230, 4480 - 120 * k, 6140))], (rubble(.95, 20, 1000, 5200, 1.3), .05, .42), (soil(.6, ((0, 1), (.3, .5), (1, 0)), 90, 700, 5200, .3), .04, .16)), .14, 'open', .4) for k, f in enumerate((2290, 2440, 2160))]
@snd('dig', .75)
def snatch(): return [mix((cut(bp(g('og/clap-3'), 210, 5200), .10), 0, .8), (dec(bp(noi(.07, .3), 700, 4200), .010), 0, .45), (cut(hp(P(g(i3('impactPunch_medium', k)), 5), 160), .07), 0, .45), (hp(g(i3('impactGlass_light', k + 1)), 1800), .004, .28), (cut(g(f'rp/cloth{k + 1}'), .22), .03, .22)) for k in range(3)]
@snd('dig', .85)
def dig(): return [mix((soil(.25, ((0, .25), (.16, 1), (.5, .7), (1, 0)), 170), 0, .75), (lp(cut(P(g('og/dig-1', 0, .17), -4 - k % 3), .3), 6500), 0, .38), (lp(P(g(f'rp/footstep0{k}'), -3), 2400), .01, .42), (soil(.38, ((0, 1), (.3, .6), (1, 0)), 46, 900, 6500, 0.), .19, .30), (rubble(.42, 2, 1500, 4200), .15, .12)) for k in range(5)]
@snd('dig', .9)
def bones(): return [mix(*[(bone(f * R.uniform(.92, 1.1)), t + .012 * k * R.random(), a) for f, t, a in ((760 + 60 * k, 0, .8), (1040, .062, .5), (890, .118, .62), (1290, .19, .3))], (soil(.3, ((0, .6), (.3, 1), (1, 0)), 90), 0, .34), (cut(g(i3('impactWood_light', k)), .08), 0, .22)) for k in range(4)]
@snd('dig', 1.05)
def unearth(): return [mix((soil(.42, ((0, .1), (.22, 1), (.5, .55), (1, 0)), 320, 320, 5200), 0, .85), (lp(P(g(f'rp/footstep0{k + 3}'), -6), 1800), .05, .55), (sw(.2, 74, 150, .6, 3.), .04, .42), (bone(640 + 50 * k), .13, .55), (bone(980 - 40 * k), .20, .32), (g(f'rp/cloth{k + 2}'), .06, .3), (soil(.55, ((0, 1), (.3, .55), (1, 0)), 80, 800, 6000, 0.), .28, .30), (rubble(.6, 4, 1200, 3800), .24, .14)) for k in range(3)]
@snd('dig', .5)
def puff(): return [mix((lp(P(g('og/breath-2'), -5 - k), 3800), 0, .7), (wh(.36, ((0, 900), (.3, 1700 + 200 * k), (1, 700)), ((0, 0), (.18, 1), (.6, .55), (1, 0)), 1.1, .7), 0, .45), (soil(.26, ((0, .3), (.4, 1), (1, 0)), 26, 1500, 8000, 0.), .08, .12)) for k in range(3)]
@snd('dig', .75)
def reap(): return [mix((hp(g(f'rp/knifeSlice{"" if k % 2 else "2"}'), 1800), 0, .30), (hp(cut(g(f'fs/chop_food-{4 + k % 3}'), .26, .12), 350), .01, .62), (fiber(.12, 16 + 3 * k), .02, .32), (cut(hp(g(f'og/leaves-{k + 1}', .1, .5), 900), .28, .14), .02, .25)) for k in range(4)]
@snd('dig', .95)
def reap2(): return [mix((hp(g(f'rp/knifeSlice{"" if k % 2 else "2"}'), 1200), 0, .45), (hp(cut(g(f'fs/chop_food-{4 + k}'), .34, .14), 260), .01, .62), (fiber(.20, 40), .01, .42), (cut(hp(g(f'og/leaves-{(1, 3, 5)[k]}', .1, .8), 500), .62, .3), .05, .42), (cut(P(g('og/twig_snap-1', .13 + .06 * k, .3), -3), .12), .02, .30)) for k in range(3)]
@snd('dig', .75)
def pluck(): return [mix((modal(.05, [(980 + 90 * k, 1., .009), (1720, .6, .006), (2900, .4, .004)]), 0, .7), (tick(.0012, 1500, 9000), 0, .5), (fiber(.05, 7), 0, .3), (cut(hp(g(f'og/leaves-{k % 5 + 1}', .2, .5), 1100), .22, .14), .004, .30), (soil(.10, ((0, 1), (1, 0)), 14, 700, 5000, 0.), .01, .14)) for k in range(5)]
@snd('dig', .95)
def popout(): return [mix((fade(glide(.075, 230 + 20 * k, 760 + 60 * k, .06), .004, .010), .012, .80), (glide(.06, 760 + 60 * k, 340, .018), .087, .35), (cut(P(g(f'og/pop-{(1, 3, 5)[k]}'), -5), .14), .06, .42), (fiber(.09, 18), 0, .34), (soil(.30, ((0, .4), (.2, 1), (1, 0)), 80, 500, 5200, .3), .03, .36), (cut(hp(g(f'og/leaves-{k + 2}', .1, .5), 900), .26, .16), .06, .2)) for k in range(3)]
@snd('dig', .8)
def strain(): return [mix((bp(P(g(f'rp/creak{k + 1}'), -5 - k), 150, 4200), 0, .62), (fiber(.42, 26, ((0, .1), (1, 1))), .02, .32), (cut(hp(g(f'og/leaves-{k + 1}'), 700), .5, .25), 0, .32), (cut(g('rp/handleSmallLeather'), .2), .0, .3)) for k in range(3)]
@snd('dig', 1.05)
def rip(): return [mix((fiber(.17, 90, ((0, .4), (.7, 1), (1, .6))), 0, .60), (cut(P(g(f'og/twig_snap-2', .38 + .02 * k, .54), -5), .14), .10, .55), (cut(P(g(f'og/paper-{(1, 2, 1)[k]}', .14, .47), -5), .30, .12), 0, .42), (cut(hp(g(f'og/leaves-{(3, 1, 5)[k]}'), 450), .75, .4), .06, .52), (cut(lp(g(i3('impactPunch_medium', k)), 1500), .14), .13, .42), (soil(.4, ((0, 1), (.4, .5), (1, 0)), 50, 700, 5200, .1), .18, .18)) for k in range(3)]
@snd('dig', .7)
def squish(): return [mix((lp(P(g(f'og/squish-{(1, 3, 4)[k]}'), -3), 5200), 0, .7), (cut(lp(g(i3('impactSoft_medium', k)), 1200), .1), 0, .35), (fiber(.10, 9, lo=900, hi=3500), .02, .2)) for k in range(3)]
@snd('dig', .95)
def squish2(): return [mix((P(g(f'og/squish-{(2, 5, 3)[k]}'), -5), .02, .62), (cut(P(g(f'og/eat-{(1, 3, 2)[k]}', .22, .55), -4), .28, .1), 0, .52), (cut(lp(P(g(f'og/bubbles-{k + 1}', .1, .6), -4), 2600), .35, .2), .10, .30), (cut(lp(g(i3('impactPunch_medium', k)), 1300), .12), .0, .38)) for k in range(3)]
@snd('dig', .9)
def clasp(): return [mix((cut(bp(P(g('og/clap-3'), -2 + k), 190, 4200), .13), 0, .85), (dec(bp(noi(.08, .3), 500, 3200), .012), 0, .55), (cut(hp(P(g(i3('impactPunch_medium', k)), 3), 140), .08), 0, .4), (cut(g(f'rp/cloth{k + 1}'), .25), .02, .25)) for k in range(3)]
@snd('dig', .45)
def chirp(): return [mix(*[(fade(np.sin(2 * np.pi * (4150 + 160 * k) * T(.075)).astype(np.float32) * (np.abs(np.sin(np.pi * T(.075) * (52 + 6 * k))) ** 1.5), .01, .02), t, a) for t, a in ((0, .5), (.11, .7), (.22, .6), (.42, .35), (.53, .45))], (fiber(.6, 22, ((0, 1), (1, .3)), 2500, 8000), 0, .16)) for k in range(3)]
@snd('dig', .5)
def rub(): return [mix((soil(.20, ((0, .1), (.35, 1), (.7, .6), (1, 0)), 90, 900, 7000, .35), 0, .8), (cut(hp(g(i3('footstep_carpet', k)), 500), .16), 0, .25)) for k in range(4)]
@snd('dig', .8)
def tap(): return [mix((cut(lp(P(g(i3('impactSoft_medium', k)), -2), 1800), .16), 0, .7), (cut(g(i3('impactWood_light', k)), .09), .01, .40), (soil(.18, ((0, 1), (.4, .5), (1, 0)), 60), .01, .36), (cut(bp(P(g('rp/creak3'), -6), 200, 3500), .16), .03, .09)) for k in range(3)]
@snd('dig', .95)
def gash(): return [mix((hp(g(f'rp/knifeSlice{"" if k % 2 else "2"}'), 1500), 0, .50), (cut(P(g(i3('impactPunch_medium', k)), -2), .14), .01, .62), (cut(lp(P(g(f'og/squish-{k + 3}'), -6), 2600), .22, .1), .02, .55), (cut(P(g('rp/dropLeather'), -2 + k), .2), .02, .40), (sw(.14, 190, 70, 1.5, 4.5), .005, .45)) for k in range(3)]
@snd('dig', .8)
def flay(): return [mix((bp(noi(.26, .3), 700, 5200) * crv(T(.26) / .26, (0, 0), (.2, 1), (.75, .7), (1, 0)).astype(np.float32) * (.35 + .65 * np.abs(np.sin(np.pi * (34 + 4 * k) * T(.26)))).astype(np.float32), 0, .30), (cut(P(g('rp/handleSmallLeather' + ('2' if k % 2 else '')), -3), .3), 0, .55), (fiber(.22, 34, lo=1100, hi=5200), .02, .34), (cut(lp(P(g(f'og/squish-{k + 1}'), -4), 2400), .24, .1), .03, .40), (hp(g(f'rp/knifeSlice{"" if k % 2 else "2"}'), 2500), .0, .18)) for k in range(4)]
@snd('dig', 1.1)
def tear(): return [mix((fiber(.30, 130, ((0, .25), (.75, 1), (1, .3)), 900, 5200), 0, .52), (cut(P(g(f'og/paper-{(2, 1, 2)[k]}', .16, .48), -8), .42, .12), 0, .50), (cut(P(g('rp/dropLeather'), -4 + k), .32), .10, .50), (cut(lp(P(g(f'og/squish-{(5, 2, 4)[k]}'), -8), 2400), .36, .15), .12, .52), (cut(P(g(i3('impactPunch_heavy', k)), -4), .2), .25, .52), (sw(.2, 140, 48, 1.3, 4.5), .25, .55), (g(f'rp/cloth{k + 1}'), .22, .3)) for k in range(3)]
@snd('dig', 1.05)
def stab(): return [mix((cut(P(g(i3('impactPunch_medium', k)), -3 + k % 2), .15), 0, .80), (cut(lp(P(g(f'og/squish-{k % 5 + 1}'), -5 + k % 3), 3000), .20, .1), .008, .62), (hp(g(f'rp/knifeSlice{"" if k % 2 else "2"}'), 2600), 0, .26), (fiber(.05, 12, ((0, 1), (1, .1)), 1100, 4200), 0, .30), (sw(.13, 210, 62, 1.6, 4.5), 0, .60), (dec(modal(.12, [(3300 + 170 * k, 1., .03), (5100, .6, .02)]), .05), 0, .07)) for k in range(5)]
@snd('dig', 1.2)
def stab2(): return [mix((cut(P(g(i3('impactPunch_heavy', k)), -3), .24), 0, .85), (cut(lp(P(g(f'og/squish-{(2, 5, 3)[k]}'), -7), 2800), .30, .14), .01, .65), (hp(g(f'rp/knifeSlice{"" if k % 2 else "2"}'), 1800), 0, .40), (cut(P(g(f'fs/chop_food-{5 + k % 2}'), -7), .24, .1), 0, .50), (sw(.24, 175, 46, 1.4, 4.2), 0, .80), (lp(g(BM[k % 4]), 800), 0, .45), (dec(modal(.3, [(2700 + 160 * k, 1., .06), (4200, .6, .04), (6100, .3, .02)]), .12), .0, .09)) for k in range(3)]
@snd('dig', 1.45)
def impale(): return [rev(mix((wh(.20, ((0, 500), (.7, 2600), (1, 900)), ((0, 0), (.75, 1), (1, .1)), 1.4, .6), 0, .30), (cut(P(g(i3('impactPunch_heavy', k)), -6), .4), .16, .90), (cut(P(g(f'og/squish-{2 + k}'), -9), .55, .2), .17, .75), (cut(P(g(f'fs/chop_food-{4 + k}'), -9), .4, .15), .16, .55), (hp(g('rp/drawKnife2'), 1500), .10, .32), (lp(g(BD[k]), 520), .16, .85), (sw(.5, 150, 34, 1.2, 4), .16, .95), (fiber(.26, 60, ((0, 1), (1, .1)), 700, 3800), .17, .34), (cut(P(g(f'og/ice-{k + 1}', .4, .9), -7), .4, .25), .18, .28)), .16, 'open', .5) for k in range(2)]


# 맞히는 소리
@snd('fx', 1.1)
def cut_(): return [mix((P(g(i3('impactPunch_medium', k)), -2 - k % 2), 0, .7), (hp(g(f'rp/knifeSlice{"" if k % 2 else "2"}'), 1600), 0, .6), (cut(lp(P(g(f'og/squish-{k % 5 + 1}'), -5), 2200), .17, .1), .015, .5), (sw(.18, 180, 55, 1.5, 4), 0, .5), (cut(hp(g('og/whip-1'), 2500), .06), 0, .35)) for k in range(5)]
@snd('fx', 1.2)
def blunt(): return [mix((P(g(i3('impactPunch_heavy', k)), -4), 0, .8), (lp(g(BM[k % 4]), 900), 0, .7), (P(g(i3('impactWood_heavy', k)), -5), 0, .4), (sw(.24, 140, 40, 1.4, 4), 0, .6), (cut(hp(g(i3('impactMining', k)), 1500), .08), 0, .22)) for k in range(5)]
@snd('fx', 1.)
def pierce(): return [mix((cut(P(g(i3('impactSoft_medium', k)), 1), .16), 0, .6), (cut(g(i3('impactWood_medium', k)), .12), 0, .55), (hp(g(f'rp/knifeSlice{"" if k % 2 else "2"}'), 2500), 0, .3), (cut(lp(P(g(f'og/squish-{k % 5 + 1}'), -2), 2200), .14, .08), .01, .35), (sw(.12, 220, 80, 1.5, 4), 0, .4)) for k in range(4)]
@snd('fx', 1.3)
def big(): return [rev(mix((P(g(f'og/ground_slam-{k + 1}'), -4), 0, .7), (lp(g(BD[k % 4]), 500), 0, .8), (P(g(i3('impactPunch_heavy', k)), -7), 0, .6), (sw(.5, 120, 32, 1.1, 4), 0, .8), (dec(lp(g(f'sf/explosionCrunch_00{k % 4}'), 1500), .16), .01, .35)), .16) for k in range(4)]
@snd('fx', 1.4)
def boom(): return [rev(mix((dec(P(g(f'sf/explosionCrunch_00{k}'), -3), .7), 0, .7), (P(g(f'sf/lowFrequency_explosion_00{k % 2}'), -2), 0, .8), (lp(g(BD[k % 4]), 400), 0, .7), (sw(.8, 150, 28, 1.3, 3.4), 0, .9), (dec(hp(noi(.5, .4), 1500), .05), 0, .5), *[(P(g(i3('impactGeneric_light', j)), -5 + j), .28 + .13 * j + .04 * k, .12) for j in range(4)]), .25) for k in range(4)]
GB = [f'v/Miscellania Raw/Misc 1/glass_break{k}' for k in (2, 3, 5, 7)]
@snd('fx', 1.4)
def break_(): return [rev(mix((cut(g(GB[k]), 1.3, .5), 0, .5), (P(g(i3('impactGlass_heavy', k)), -4), 0, .7), (P(g(f'og/ice-{k + 1}', 0, 1.), -3), .0, .35), (P(g(i3('impactWood_heavy', k)), -7), 0, .7), (lp(g(BD[k]), 500), 0, .8), (sw(.4, 130, 38, 1.2, 4), 0, .6), (dec(P(g(W_ + 'varMetal/triangle/1/triangle1_hit_mp'), 2 * k - 2), .5), .02, .22)), .18) for k in range(4)]
@snd('fx', 1.5)
def cutoff(): return [rev(mix((hp(g('rp/knifeSlice2'), 900), 0, .6), (wh(.35, ((0, 1200), (.3, 4200), (1, 800)), ((0, .3), (.2, 1), (1, 0)), 1.6, .3), 0, .5), (P(g(f'og/squish-{k + 1}'), -8), .03, .7), (P(g(i3('impactPunch_heavy', k)), -6), .02, .8), (lp(g(BD[k]), 500), .02, .8), (cut(g(GB[k]), .8, .4), .05, .25), (sw(.5, 140, 34, 1.2, 4), .02, .7), (nt('glo', 'a6', .7, 1.), .06, .14)), .22) for k in range(2)]
@snd('fx', 1.)
def catch(): return [mix((cut(g('og/leaves-2'), 1.2, .5), 0, .4), (bp(P(g('rp/creak1'), -5), 120, 2500), .05, .5), (bp(P(g('rp/creak3'), -7), 100, 2200), .45, .45), *[(nt('glo', m, .5, 1.3), .35 + .16 * i, .3) for i, m in enumerate(('d6', 'a6', 'f#6', 'd7'))], *[(nt('harp', m, .6, 1.4), .35 + .16 * i, .35) for i, m in enumerate(('d5', 'a5', 'f#5', 'd6'))], (lp(P(g(i3('impactSoft_heavy', 2)), -8), 700), .02, .6))]


# 땅과 몸
@snd('fx', 1.5)
def fall(): return [rev(mix((P(g(f'og/ground_slam-{k + 1}'), -8), 0, .8), (lp(g(BD[k]), 420), 0, .9), (P(g('sf/lowFrequency_explosion_000'), -4), 0, .7), (sw(.9, 95, 24, 1.1, 3), 0, 1.), (P(g(f'og/ground_slam-{(k + 2) % 5 + 1}'), -6), .26 + .05 * k, .5), (dec(lp(g('og/leaves-4'), 5000), .6), .08, .22), *[(P(g(i3('impactMining', j)), -5), .34 + .15 * j, .10) for j in range(3)]), .24, 'big', 1.2) for k in range(3)]
@snd('fx', 1.3)
def stomp(): return [rev(mix((P(g(f'og/ground_slam-{k + 1}'), -6), 0, .8), (lp(g(BD[k % 4]), 450), 0, .8), (sw(.5, 100, 30, 1.2, 3.6), 0, .9), (dec(lp(g(i3('impactMining', k)), 2500), .15), .01, .25)), .16) for k in range(4)]
@snd('fx', 1.)
def tread(): return [mix((lp(P(g(f'og/ground_slam-{k + 1}'), -8), 1900), 0, .7), (lp(P(g(i3('impactSoft_heavy', k)), -9), 900), 0, .7), (sw(.34, 82, 34, 1.2, 4), 0, .8), (lp(g(i3('footstep_grass', k)), 3000), .02, .22)) for k in range(5)]
@snd('fx', 1.3)
def bump(): return [mix((P(g(i3('impactWood_heavy', k)), -8), 0, .7), (P(g(i3('impactPunch_heavy', k)), -8), 0, .7), (lp(g(BD[k]), 500), 0, .8), (sw(.4, 120, 36, 1.2, 4), 0, .7), (dec(g(i3('impactMining', k + 1)), .2), .02, .3), (dec(g(f'og/leaves-{k + 1}'), .3), .04, .2)) for k in range(3)]
@snd('fx', .8)
def tuck(): return [mix((P(g('rp/cloth2'), -6), 0, .5), (P(g(i3('impactWood_heavy', k)), -6), .20, .7), (P(g(i3('impactPlank_medium', k)), -7), .23, .5), (lp(P(g(i3('impactSoft_heavy', k)), -6), 900), .21, .6)) for k in range(2)]
@snd('fx', .8)
def curl(): return [mix((dec(g(f'og/leaves-{k}'), .4), 0, .5), *[(P(g(i3('impactWood_light', j)), -3 + j), .05 + .045 * j, .35 - .03 * j) for j in range(7)], (lp(P(g(i3('impactSoft_heavy', k)), -5), 1200), .3, .6)) for k in (1, 3)]
@snd('fx', .8)
def skid(): return [mix((rise(dec(cut(g(f'og/leaves-{k}'), .9, .4), .5, .2), .05), 0, .7), (wh(.8, ((0, 900), (.3, 1500), (1, 400)), ((0, .4), (.2, 1), (1, 0)), .8, .7), 0, .4), (dec(P(g('v/Miscellania Raw/Misc 1/brick_scrape', 0, 1.2), -5), .4), 0, .3)) for k in (2, 4)]
@snd('fx', 1.)
def snap(): return [mix((P(g(i3('impactWood_heavy', k)), -4), 0, .8), (cut(g(W_ + f'varWood/slapstick{k + 1}'), .2), 0, .5), (P(g(i3('impactPlank_medium', k)), -5), .012, .5), (cut(lp(P(g(f'og/squish-{k + 1}'), -7), 1500), .16, .1), .02, .35), (sw(.2, 130, 50, 1.4, 4), 0, .5)) for k in range(3)]
@snd('fx', 1.)
def peck(): return [mix((P(g(i3('impactWood_heavy', k)), -1), 0, .9), (cut(g(W_ + f'varWood/log_drum/slitdrum1_ff_{k + 1}'), .3), 0, .4), (dec(g(i3('impactMining', k)), .12), 0, .4), (sw(.2, 150, 50, 1.4, 4), 0, .5)) for k in range(3)]


# 날개와 바람
@snd('fx', .9)
def flap(): return [mix((wh(d, ((0, 90), (.35, f), (1, 110)), ((0, 0), (.3, 1), (.5, .55), (1, 0)), .8, 1.3), 0, 1.), (lp(P(g('og/wing_flap-2'), -7 - k), 1400), .03, .45), (sw(.35, 60, 38, .8, 3), .05, .35)) for k, (d, f) in enumerate(((.55, 420), (.6, 360), (.5, 480), (.58, 390)))]
@snd('fx', 1.1)
def takeoff(): return [mix(*[(P(flap()[j % 4], -1 + j * .7), .30 * j, 1 - .1 * j) for j in range(4)], (wh(1.7, ((0, 200), (.4, 900), (1, 350)), ((0, 0), (.3, 1), (1, 0)), .7, 1.), .1, .5), (dec(lp(g('og/leaves-4'), 6000), .8), .1, .15))]
@snd('fx', 1.2)
def sweep(): return [mix((wh(d, ((0, 70), (.5, f), (1, 90)), ((0, 0), (.5, 1), (.7, .6), (1, 0)), .8, 1.4), 0, 1.), (wh(d, ((0, 260), (.5, f * 3), (1, 300)), ((0, 0), (.5, 1), (1, 0)), 1.1, .8), 0, .35), (rise(sw(d, 48, 34, .4, 1.4), d * .4), 0, .5)) for d, f in ((.85, 330), (.95, 280), (.78, 380))]
@snd('fx', 1.)
def rush(): return [mix((wh(1.9, ((0, 120), (.5, 700), (1, 200)), ((0, 0), (.4, 1), (.7, .8), (1, 0)), .7, 1.3), 0, .8), *[(P(tread()[j % 5], 1), .16 + .20 * j, .30 + .06 * min(j, 4)) for j in range(8)], (rise(dec(lp(g('sf/thrusterFire_000', 0, 2.), 260), .8, .7), .5), 0, .4)) for _ in range(2)]
@snd('fx', 1.)
def gust(): return [wh(d, ((0, 200), (.25, f), (.6, f * .7), (1, 220)), ((0, 0), (.15, 1), (.5, .7), (1, 0)), .7, 1.) for d, f in ((1.1, 1300), (1.3, 1000), (1., 1600))]
@snd('fx', 1.)
def blizz(): x = rd(BK + 'wind.ogg'); return [mix((fade(unit(x[int(2 * SR):int(6.5 * SR)]), .3, 1.4), 0, .7), (wh(4.4, ((0, 500), (.3, 1500), (.55, 900), (.8, 1700), (1, 600)), ((0, 0), (.15, 1), (.8, .9), (1, 0)), 3.5, .7), 0, .55), (fade(hp(g('fs/bee-4', 0, 4.4)[:int(4.4 * SR)], 6000), .4, 1.2), 0, .05), *[(nt('glo', int(m), .4, .4), float(t), .06) for m, t in zip(R.integers(86, 103, 14), np.sort(R.uniform(.2, 3.8, 14)))])]


# 재주와 물건
@snd('fx', .8)
def inhale(): return [mix((wh(1.35, ((0, 180), (.8, f), (1, f * 1.3)), ((0, 0), (.75, 1), (.9, .8), (1, 0)), 1.1, 1.), 0, .9), (rise(fade(sw(1.3, 44, 78, .3, .4), .3, .15), .9), 0, .35)) for f in (900, 1150)]
@snd('ui', .8)
def heart(): return [mix((lp(g(BM[3]), 220), 0, .8), (sw(.16, 74, 44, 1., 4), 0, .7), (lp(g(BM[2]), 180), .19, .55), (sw(.16, 66, 40, 1., 4), .19, .5))]
@snd('fx', .9)
def spit(): return [mix((P(g(f'og/squish-{k + 1}'), -4), 0, .6), (P(g(f'og/pop-{k + 1}'), -7), .02, .5), (wh(.35, ((0, 400), (.3, 1500), (1, 600)), ((0, 0), (.25, 1), (1, 0)), 1.2, .6), .02, .5), (lp(P(g(i3('impactSoft_medium', k)), -5), 1200), 0, .5)) for k in range(4)]
@snd('fx', .9)
def pop(): return [mix((P(g(f'og/pop-{k + 1}'), -4), 0, .5), (P(g(f'og/squish-{k + 1}'), -2), .0, .4), (lp(P(g(f'og/bubbles-{(2, 3, 5)[k % 3]}'), -5), 2500), .03, .45), (g(f'og/splash-{(2, 5)[k % 2]}', 0, .4), .02, .14)) for k in range(4)]
@snd('fx', 1.)
def ice(): return [mix((g(f'og/ice-{k + 1}'), 0, .6), (g(i3('impactGlass_medium', k)), .02, .5), (cut(hp(g(GB[k]), 1500), .7, .3), .03, .25), (dec(nt('glo', 91 + k * 2, .6, .5), .4), .02, .12), (lp(g(BM[k]), 500), 0, .5)) for k in range(4)]
@snd('fx', .8)
def jet(): return [mix((fade(lp(P(g('og/water_flow-3', .5 + k, 1.6 + k), -5), 2600), .08, .4), 0, .8), (fade(hp(g('og/spray-2', .2 * k, 1. + .2 * k), 1500), .06, .3), 0, .18), (fade(lp(g('sf/thrusterFire_000', k, k + .9), 200), .08, .4), 0, .5)) for k in range(4)]
@snd('fx', 1.)
def zap(): return [mix((dec(g('og/electric-1', a, a + 1.2), .45, .25), 0, .8), (dec(hp(noi(.3, 0.), 3000), .03), 0, .6), (cut(P(g(f'v/Miscellania Raw/Misc 1/zap{k}'), -4), .6), 0, .25), (sw(.3, 220, 60, 1., 4), 0, .4)) for k, a in ((3, 0.), (8, 1.4), (11, 2.8))]
@snd('fx', 1.1)
def trap(): return [mix((g('og/chain-3'), 0, .4), (P(g('og/spring-2'), -4), .02, .5), (bp(P(g(f'rp/creak{k + 1}'), -4), 150, 3500), .05, .6), (dec(g(f'og/leaves-{k + 1}'), .5), .05, .4), (P(g(i3('impactWood_heavy', k)), -5), 0, .7), (lp(g(BM[k]), 500), 0, .6)) for k in range(2)]
@snd('fx', 1.1)
def flash(): return [mix((dec(noi(.5, .3), .06), 0, .9), (dec(P(g('sf/explosionCrunch_000'), 4), .12), 0, .5), (dec(sw(2., 3100, 3000, 1., 2.) + .6 * sw(2., 4700, 4600, 1., 2.6), .7), .03, .12), (dec(g(W_ + 'varMetal/Cymbals/susp/susp_hit_hardmall_f'), .5), 0, .3), (sw(.3, 160, 45, 1.2, 4), 0, .5))]
@snd('fx', .9)
def splash(): return [mix((g(f'og/splash-{a}', 0, .9), 0, .6), (lp(P(g('og/splash-3', .2 * k, .2 * k + 1.), -3), 3000), 0, .45), (P(g(f'og/bubbles-{b}'), -3), .12, .18), (lp(P(g(i3('impactSoft_heavy', k)), -5), 700), 0, .4)) for k, (a, b) in enumerate(((2, 2), (5, 3), (2, 5), (5, 2)))]
@snd('fx', .9)
def sleep(): return [mix(*[(nt('glo', m, .5, 1.2), .20 * i, .4) for i, m in enumerate(('f#6', 'd6', 'a5'))], *[(nt('harp', m, .5, 1.3), .20 * i, .5) for i, m in enumerate(('f#5', 'd5', 'a4'))], (dec(hp(g(W_ + 'varMetal/various/windchimes_slowDesc1', 0, 2.), 1500), 1.), 0, .15))]
@snd('fx', .6)
def bee(): return [fade(P(cut(g(f'fs/bee-{k}', a, a + .9), .9, .2), -2), .06, .25) for k, a in ((1, .8), (2, .5), (1, 2.2))]
@snd('fx', .65)
def baa(): return [cut(P(g(n, a, b), s), 1.2, .15) for n, a, b, s in (('og/sheep-1', 0, None, 0), ('og/sheep-2', .3, None, 1), ('og/sheep-1', 0, None, 3), ('og/sheep-2', .3, None, -1))]
@snd('fx', .6)
def hop(): return [mix((cut(sw(.13, 300 + 60 * k, 620 + 90 * k, .5, 2.), .13), 0, .35), (g(f'og/pop-{k + 1}'), 0, .3), (lp(g(i3('footstep_grass', k)), 3000), .0, .5)) for k in range(3)]
@snd('fx', .8)
def beanhit(): return [mix((g(f'og/pop-{k + 1}'), 0, .5), (cut(P(g(i3('impactPunch_medium', k)), 5), .2), 0, .5), (cut(nt('flS', 'e6', .7, .2), .14), .03, .3), (cut(nt('flS', 'b5', .6, .2), .16), .12, .3)) for k in range(3)]
@snd('fx', .9)
def stun(): return [mix(*[(nt('glo', m, .5, .5), .085 * i, .4 - .02 * i) for i, m in enumerate((93, 97, 95, 98, 93, 97, 95, 98))], (g(W_ + 'varMetal/triangle/1/triangle1_roll', 0, .8), 0, .16), (lp(P(g(i3('impactWood_heavy', 2)), -3), 900), 0, .6))]
@snd('fx', .9)
def veil(): return [mix((fade(hp(g(W_ + 'varMetal/various/windchimes_random', 0, 2.2), 900), .1, 1.), 0, .4), (wh(2., ((0, 500), (.5, 2200), (1, 800)), ((0, 0), (.3, 1), (1, 0)), 2., .5), 0, .6), (dec(hp(g('og/magic-5'), 700), .9), 0, .12), *[(nt('harp', m, .5, 1.2), .12 * i, .26) for i, m in enumerate(('d5', 'e5', 'f#5', 'a5', 'b5', 'd6'))])]
@snd('fx', .9)
def print_(): return [mix((dec(g('v/Percussion/BellTree_Stroke1_v1_Sum', 0, 1.6), .7), 0, .25), (lp(P(g(GH[1]), -2), 700), 0, .7), (wh(.7, ((0, 300), (.4, 1500), (1, 500)), ((0, 0), (.25, 1), (1, 0)), 1.6, .6), 0, .5), (nt('harp', 'a4', .7, .8), 0, .35), (nt('harp', 'e5', .7, .8), .03, .3))]
@snd('fx', .9)
def anvil(): return [mix((dec(P(g(f'v/Percussion/Anvil_Hit1_v{v}_Sum'), s), .5), 0, .8), (cut(g(i3('impactMetal_heavy', k)), .25), 0, .3)) for k, (v, s) in enumerate(((3, 0), (2, .4), (3, -.5), (2, -.2)))]


# 발소리
def _st(f): return [cut(f(k), .34, .12) for k in range(5)]
@snd('fx', .45)
def st_grass(): return _st(lambda k: mix((g(i3('footstep_grass', k)), 0, .9), (lp(P(g(i3('impactSoft_medium', k)), -4), 700), 0, .35)))
@snd('fx', .45)
def st_dirt(): return _st(lambda k: mix((g(f'rp/footstep0{k}'), 0, .8), (lp(g(i3('footstep_grass', k)), 2500), 0, .3)))
@snd('fx', .5)
def st_snow(): return _st(lambda k: g(i3('footstep_snow', k)))
@snd('fx', .45)
def st_wood(): return _st(lambda k: g(i3('footstep_wood', k)))
@snd('fx', .45)
def st_stone(): return _st(lambda k: mix((g(i3('footstep_concrete', k)), 0, .9), (lp(g(i3('impactSoft_medium', k)), 600), 0, .2)))
@snd('fx', .45)
def st_sand(): return _st(lambda k: mix((lp(g(i3('footstep_snow', k)), 4200), 0, .6), (hp(g(i3('footstep_carpet', k)), 300), 0, .5)))
@snd('fx', .5)
def st_leaf(): return _st(lambda k: mix((g(i3('footstep_grass', k)), 0, .5), (cut(hp(g(f'og/leaves-{k % 5 + 1}', .1 * k, .1 * k + .4), 1200), .3, .2), 0, .55)))
@snd('fx', .5)
def st_cloud(): return _st(lambda k: mix((lp(g(i3('footstep_carpet', k)), 2200), 0, .8), (wh(.22, ((0, 900), (1, 400)), ((0, .6), (.2, 1), (1, 0)), 1., .6), 0, .25)))
@snd('fx', .5)
def st_water(): return [cut(P(g(f'og/splash-{a}', 0, .5), s), .38, .2) for a, s in ((2, 2), (5, 1), (2, 4), (5, 3), (5, 5))]


# ── 몬스터 목소리 ──
def voice(L, d, drive=2.2, rgh=None, sb=None, lo=60, hi_=7000, wet=.3, kind='big', tail=1.4, a=.05, r=.5):
    """동물 울음들을 겹쳐 하나의 큰 목소리로. L: (소리, 시작, 크기)"""
    x = mix(*L); x = x[:int(d * SR)] if d else x; x = fade(x, a, r); x = unit(x)
    if rgh: x = x * .45 + rough(x, *rgh) * .75
    x = sat(x, drive)
    if sb: x = x + sub(x, *sb[:2]) * sb[2]
    x = lp(hp(x, lo), hi_); return rev(x, wet, kind, tail)


COW, COW2, MOO = 'e/3-163727-A-3', 'e/1-202111-A-3', ['e/5-194899-D-3', 'e/5-194899-C-3', 'e/5-194899-B-3']
def cow(k=0): return g(COW, 0, 2.) if k == 0 else g(COW2, .7, 2.) if k == 1 else g(MOO[0], .5, 2.2) if k == 2 else g(MOO[1], .8, 2.5) if k == 3 else g(MOO[2], .1, 1.2) if k == 4 else g('og/cow-1')
def gurg(d, s=-10, sp=1.): x = P(g('og/bubbles-1', 0, d * 2 ** (s / 12) * sp + .2), s); return x[:int(d * SR)]
HOWL = lambda k: g(f'fs/wolf_howl-{k}', 0, 4.6)
PIG = lambda k: g('e/3-233151-A-2', 0, 1.6) if k == 0 else g('e/2-158746-A-2', 0, 2.1) if k == 1 else g('e/2-158746-B-2', 1.9, 2.9) if k == 2 else g('e/2-158746-A-2', 2.5, 3.7) if k == 3 else g('fs/pig-2')
CAW = lambda k: g('e/4-188287-A-9', .05 + .62 * k, .55 + .62 * k)
def tromb(s, a=0, b=None):
    f = sorted(glob.glob(VS + 'Brass/OldTrombone/*uzz*/*.wav') + glob.glob(VS + 'Brass/OldTrombone*/*uzz*.wav')); return P(unit(trim(rd(f[0])))[int(a * SR):None if b is None else int(b * SR)], s) if f else P(nt('tb', 'e2', .95, 2.), s)


@snd('snail', 1.5, .24)
def roar_snail(): return [voice([(P(cow(0), -7), 0, .8), (P(cow(2), -10), .12, .7), (gurg(2.6, -8), .1, .45), (P(g('og/frog-3'), -14), .0, .4), (tromb(-5, 0, 2.), .15, .25)], 2.9, 2.2, (24, .7, .25), (74, 52, .3), 55, 5200)]
@snd('snail', .9)
def growl_snail(): return [voice([(P(g(f'og/frog-{k + 1}'), -13), 0, .7), (gurg(1., -7 - k), 0, .7), (P(cow(4), -11), .05, .5)], 1.2, 1.8, (19, .8, .3), (60, 50, .3), 50, 4000, .15, 'open', .4) for k in range(3)]
@snd('snail', 1.1)
def cry_snail(): return [voice([(P(cow(4 + k % 2), -4 - k), 0, .9), (gurg(.8, -4), 0, .5), (P(g('og/squish-2'), -6), 0, .4)], .95, 2., None, (90, 60, .25), 70, 6000, .2, 'open', .6, .01) for k in range(3)]
@snd('snail', 1.4)
def dying_snail(): return [voice([(P(cow(1), -9), 0, .7), (P(cow(0), -12), .7, .7), (gurg(3.4, -10), .2, .5)], 3.9, 1.8, (15, .6, .3), (66, 38, .3), 45, 4200, .35, 'big', 1.6, .05, 1.5)]
@snd('turtle', 1.6, .24)
def roar_turtle(): return [voice([(P(cow(1), -9), 0, .8), (P(g('og/roar-2'), -2), 0, .7), (P(cow(3), -12), .15, .6), (tromb(-10, 0, 2.2), .1, .4)], 3.1, 2.8, (28, .75, .2), (62, 40, .45), 42, 4600)]
@snd('turtle', 1.)
def growl_turtle(): return [voice([(P(g(f'og/roar-{k + 3}'), -5), 0, .9), (P(cow(4), -14), 0, .5)], 1.4, 2.2, (22, .8, .3), (52, 40, .4), 40, 3000, .15, 'open', .4) for k in range(3)]
@snd('turtle', 1.2)
def cry_turtle(): return [voice([(P(cow((4, 5, 2)[k]), -8 - k), 0, .9), (P(g('og/roar-4'), -3), 0, .6)], 1.1, 2.6, (30, .5, .2), (75, 45, .4), 50, 5000, .2, 'open', .6, .01) for k in range(3)]
@snd('turtle', 1.5)
def dying_turtle(): return [voice([(P(cow(1), -12), 0, .8), (P(g('og/roar-3'), -6), .5, .8), (P(cow(0), -15), 1.2, .6)], 4.2, 2.2, (16, .7, .3), (54, 30, .45), 38, 3600, .35, 'big', 1.6, .05, 1.6)]
@snd('hedge', 1.4, .24)
def roar_hedge(): return [voice([(P(PIG(0), -9), 0, .8), (P(PIG(1), -8), .05, .6), (P(g('og/roar-4'), 1), 0, .6), (P(g('fs/monkey-1', .5, 2.), -10), .1, .4)], 2.2, 3., (38, .7, .25), (96, 60, .3), 70, 7000)]
@snd('hedge', .9)
def growl_hedge(): return [voice([(P(PIG((3, 2, 4)[k]), -9), 0, .8), (P(g('og/dog-1'), -8), .0, .4)], .8, 2.4, (33, .7, .3), (80, 60, .25), 65, 5200, .12, 'open', .3) for k in range(3)]
@snd('hedge', 1.1)
def cry_hedge(): return [voice([(P(PIG(k), -3 - k), 0, .9), (P(g('og/cat-1'), -8), 0, .25)], .8, 2.4, None, (110, 70, .2), 90, 8000, .2, 'open', .5, .005) for k in range(3)]
@snd('hedge', 1.3)
def dying_hedge(): return [voice([(P(PIG(1), -10), 0, .8), (P(PIG(0), -13), .6, .7), (P(g('og/roar-5'), -4), 1.6, .5)], 3.2, 2.2, (22, .6, .3), (84, 44, .3), 55, 5000, .32, 'big', 1.4, .04, 1.3)]
@snd('owl', 1.5, .24)
def roar_owl(): return [voice([(P(g('fs/owl-1', 0, 1.7), -9), 0, .55), (P(CAW(0), -10), .35, .9), (P(CAW(1), -13), .5, .7), (P(g('og/seagull-4'), -14), .4, .5), (P(g('og/roar-4'), 2), .35, .4), (wh(2.2, ((0, 300), (.4, 1500), (1, 500)), ((0, 0), (.3, 1), (1, 0)), 1.2, .8), .1, .25)], 2.6, 2.8, (44, .55, .3), (120, 70, .25), 90, 9000)]
@snd('owl', .9)
def growl_owl(): return [voice([(P(g(n, a, b), -10), 0, .9), (P(CAW(k), -18), 0, .3)], 1.3, 1.6, None, (100, 80, .25), 80, 4500, .25, 'big', .8) for k, (n, a, b) in enumerate((('fs/owl-2', 0, .8), ('fs/owl-3', .5, 1.6), ('fs/owl-2', 1.5, 2.6)))]
@snd('owl', 1.1)
def cry_owl(): return [voice([(P(CAW(k), -6 - k), 0, .9), (P(g('og/seagull-5'), -9), 0, .3)], .8, 2.4, (50, .4, .3), None, 150, 9500, .25, 'open', .6, .005) for k in range(3)]
@snd('owl', 1.3)
def dying_owl(): return [voice([(P(CAW(1), -9), 0, .7), (P(CAW(2), -13), .8, .7), (P(g('fs/owl-3', .5, 2.2), -12), 1.6, .8)], 3.6, 2., None, (95, 50, .25), 70, 7000, .38, 'big', 1.6, .02, 1.4)]


def sing(d, pts, seed=0):
    """고래의 노래: 미끄러지는 음과 배음, 물속 같은 울림"""
    r = np.random.default_rng(seed); t = np.linspace(0, 1, int(d * SR)); f = np.exp(crv(t, *[(a, np.log(b)) for a, b in pts])) * (1 + .012 * np.sin(2 * np.pi * 4.6 * t * d + 1) + .004 * np.interp(t, np.linspace(0, 1, 40), r.standard_normal(40))); ph = 2 * np.pi * np.cumsum(f) / SR; y = sum(np.sin(h * ph + h) * a for h, a in ((1, 1.), (2, .55), (3, .34), (4, .16), (5, .12), (6, .06), (7, .05))); return (y * np.sin(np.pi * np.clip(t * 1.02, 0, 1)) ** .6 * (.8 + .2 * np.sin(2 * np.pi * 7.3 * t * d))).astype(np.float32) * .4


SG = [(3.2, ((0, 150), (.25, 260), (.55, 210), (.8, 330), (1, 180))), (2.8, ((0, 320), (.3, 220), (.7, 270), (1, 140))), (3.6, ((0, 110), (.4, 190), (.6, 175), (.85, 290), (1, 240)))]
@snd('whale', 1.6, .24)
def roar_whale(): return [voice([(sing(3.4, ((0, 90), (.2, 150), (.6, 120), (1, 60)), 1), 0, .8), (sing(3., ((0, 200), (.3, 330), (.7, 260), (1, 130)), 2), .15, .45), (P(cow(1), -17), 0, .8), (P(HOWL(2), -14), .1, .5), (tromb(-12, 0, 2.2), .1, .35)], 4.4, 2.2, (18, .4, .3), (48, 30, .5), 34, 5200, .55, 'big', 2.)]
@snd('whale', 1.)
def growl_whale(): return [voice([(sing(1.6, ((0, 120 + 20 * k), (.5, 170 + 25 * k), (1, 95)), k), 0, .9), (P(cow(4), -19), 0, .4)], 2., 1.4, None, (52, 40, .4), 36, 3600, .5, 'big', 1.4) for k in range(3)]
@snd('whale', 1.2)
def cry_whale(): return [voice([(sing(1.1, ((0, 380 - 40 * k), (.25, 460 - 40 * k), (1, 150)), k + 5), 0, .9), (P(cow(5), -12), 0, .4)], 1.4, 2., None, (70, 45, .3), 50, 6500, .45, 'big', 1.2, .01) for k in range(3)]
@snd('whale', 1.5)
def dying_whale(): return [voice([(sing(4.6, ((0, 260), (.2, 300), (.5, 200), (.75, 150), (1, 55)), 8), 0, .9), (sing(3.8, ((0, 170), (.4, 140), (1, 45)), 9), .8, .6), (P(HOWL(1), -16), .4, .4)], 6., 1.6, None, (50, 26, .5), 30, 4600, .7, 'big', 2.6, .1, 2.2)]
@snd('whale', 1.4)
def whale(): return [voice([(sing(d, p, 20 + k), 0, .9), (sing(d * .9, [(a, b * 1.5) for a, b in p], 30 + k), .2, .28), (P(HOWL(1), -15), 0, .2)], d + .8, 1.3, None, (55, 45, .3), 40, 6000, .7, 'big', 2.4, .08, .8) for k, (d, p) in enumerate(SG)]


# ── 배경 소리 (되풀이) ──
def loopx(x, f=1.5):
    """끝을 처음에 겹쳐 이음매 없이"""
    n = int(f * SR); w = np.linspace(0, 1, n)[:, None]; y = x[:-n].copy(); y[:n] = x[:n] * np.sqrt(w) + x[-n:] * np.sqrt(1 - w); return y
def st(p, a, d, s=0):
    x = rd(p, 2)[int(a * SR):]; x = np.stack([P(x[:int((d + 2) * SR * 2 ** (s / 12)), c], s) for c in (0, 1)], 1) if s else x; n = int(d * SR)
    while len(x) < n: f = int(1.2 * SR); w = np.linspace(0, 1, f)[:, None]; x = np.concatenate([x[:-f], x[-f:] * np.sqrt(1 - w) + x[:f] * np.sqrt(w), x[f:]])
    x = x[:n]; return x / np.sqrt((x ** 2).mean()) * .1
def s2(x, f): return np.stack([f(x[:, c]) for c in (0, 1)], 1)
def dot(y, x, t, pan=0., a=1., wet=.35):
    x = rev(unit(x), wet, 'open', .5); i = int(t * SR) % len(y); n = min(len(x), len(y) - i); p = (pan + 1) * np.pi / 4; y[i:i + n] += np.stack([x[:n] * np.cos(p), x[:n] * np.sin(p)], 1) * a
def amb_wind(d, a=0, s=0, f=1500): return s2(st(BK + 'wind.ogg', a, d, s), lambda c: lp(c, f))


AMB = {}
def amb(lev):
    def w(f): AMB[f.__name__] = (lev, f); return f
    return w


@amb(-31)
def a_spring(): d = 42; y = st(BK + 'birds.ogg', 20, d) * .9 + st(BK + 'stream.ogg', 10, d) * .30 + amb_wind(d, 0, -3, 900) * .45; return y
@amb(-30)
def a_summer():
    d = 40; y = amb_wind(d, 0, -4, 700) * .5; W = [ES + n for n in ('4-182613-A-11.wav', '5-208810-B-11.wav', '4-204618-A-11.wav', '2-133863-A-11.wav', '5-208810-A-11.wav')]; t = 0.; k = 0
    while t < d - 1: x = unit(rd(W[k % 5])); x = fade(x, 1.6, 2.2); p = (-.5, .4, -.1, .6, -.3)[k % 5]; i = int(t * SR); n = min(len(x), len(y) - i); q = (p + 1) * np.pi / 4; y[i:i + n] += lp(np.stack([x[:n] * np.cos(q), x[:n] * np.sin(q)], 1).T, 6500).T * .16; t += 3.1; k += 1
    for j, (t, p) in enumerate(((3, -.6), (9.5, .5), (17, .1), (24.5, -.4), (31, .7))): dot(y, hp(g(f'og/seagull-{j % 5 + 1}'), 900), t, p, .10, .8)
    return y
@amb(-32)
def a_autumn():
    d = 40; y = amb_wind(d, 1, -2, 1300) * .7 + s2(st(BK + 'summer-night.ogg', 5, d), lambda c: hp(c, 2500)) * .28 + st(BK + 'birds.ogg', 70, d) * .22
    for j, (t, p) in enumerate(((2, -.5), (8, .6), (13, 0), (20, -.7), (27, .4), (34, .1))): dot(y, hp(g(f'og/leaves-{j % 5 + 1}'), 700), t, p, .16, .2)
    for t, p, k in ((11, .8, 0), (11.7, .8, 1), (29, -.8, 3)): dot(y, hp(CAW(k), 500), t, p, .05, 1.2)
    return y
@amb(-31)
def a_winter(): d = 40; y = amb_wind(d, 0, -5, 2600) * 1.0 + s2(st(BK + 'wind.ogg', 3, d, 3), lambda c: bp(c, 900, 5200)) * .35; [dot(y, nt('glo', m, .3, 1.), t, p, .02, .8) for m, t, p in ((93, 6, .5), (98, 6.3, .4), (90, 19, -.5), (95, 31, .2))]; return y
@amb(-31)
def a_sky(): d = 40; y = amb_wind(d, 0, -7, 1800) * 1.0 + s2(st(BK + 'wind.ogg', 5, d, 5), lambda c: bp(c, 1500, 7000)) * .22; [dot(y, hp(g(W_ + 'varMetal/various/windchimes_random', a, a + 2.5), 1200), t, p, .035, .9) for a, t, p in ((0, 4, -.5), (1, 18, .5), (2, 30, 0))]; return y
@amb(-31)
def a_village():
    d = 44; y = st(BK + 'birds.ogg', 64, d) * .75 + amb_wind(d, 2, -3, 800) * .4
    for j, (t, p, n) in enumerate(((6, -.7, 'fs/chicken-1'), (21, .6, 'fs/rooster-1'), (33, -.3, 'og/dog-3'))): dot(y, lp(hp(g(n), 300), 3500), t, p, .035, 1.4)
    return y
@amb(-27)
def l_fire(): return st(BK + 'fireplace.ogg', 1, 20)
@amb(-29)
def l_water(): return st(BK + 'stream.ogg', 60, 20)


def sprite(names, out, kbps=112):
    """한 묶음을 한 줄로 잇는다. 맨 앞의 딱 소리로 풀이 지연을 잰다"""
    y = [np.zeros(int(.05 * SR), np.float32), np.array([.9, -.9] * 12, np.float32), np.zeros(int(.25 * SR), np.float32)]; n = sum(map(len, y)); J = {}
    for k in names:
        grp, vol, lev, o, f = F[k]; J[k] = [vol, []]
        for x in f(): x = done(x, lev, r=o.get('r', .03)); J[k][1].append([round(n / SR, 4), round(len(x) / SR, 4)]); y += [x, np.zeros(int(.07 * SR), np.float32)]; n = sum(map(len, y)) if len(y) < 4 else n + len(x) + int(.07 * SR)
    y = np.concatenate(y); O.save(np.stack([y, y], 1), out, kbps, True); return J, y


if __name__ == '__main__':
    out = sys.argv[1]; only = sys.argv[2:]; os.makedirs(out, exist_ok=True); f = out + '/sfx.json'; J = json.load(open(f)) if os.path.exists(f) else {'fx': {}, 'amb': {}}
    for grp in dict.fromkeys(v[0] for v in F.values()):
        if only and grp not in only: continue
        J['fx'][grp], y = sprite([k for k, v in F.items() if v[0] == grp], f'{out}/s_{grp}.mp3'); np.save(O.CACHE + 's_' + grp + '.npy', y); print(grp, len(J['fx'][grp]), '가지', sum(len(v[1]) for v in J['fx'][grp].values()), '개', round(len(y) / SR, 1), '초', os.path.getsize(f'{out}/s_{grp}.mp3') // 1000, 'KB', flush=True)
    for k, (lev, fn) in AMB.items():
        if only and 'amb' not in only and k not in only: continue
        x = loopx(fn().astype(np.float32)); x = np.clip(x * 10 ** ((lev - O.lufs(x)) / 20), -.9, .9); L = len(x) / SR; m = int(.4 * SR); z = np.concatenate([x[-m:], x, x[:m]]); O.save(z, f'{out}/{k}.mp3', 112); J['amb'][k] = [round(m / SR, 4), round(m / SR + L, 4)]; np.save(O.CACHE + k + '.npy', z.astype(np.float16)); print(k, round(L, 1), '초', round(O.lufs(x), 1), 'LUFS', os.path.getsize(f'{out}/{k}.mp3') // 1000, 'KB', flush=True)
    json.dump(J, open(f, 'w'), separators=(',', ':'), ensure_ascii=False); json.dump(sorted(u.replace(DL, '') for u in USED), open(O.CACHE + 'used.json', 'w'), indent=0)
