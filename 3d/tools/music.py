"""사계섬의 음악. 이 게임을 위해 새로 지은 곡들을 관현악 연주기(orch.py)로 연주한다.

쓰는 법: python music.py ../assets/snd village title …   (이름이 없으면 전부)
가락은 '음:길이' 로 적고, | 로 마디를 나눈다. 마을 노래(THEME)가 온 섬의 노래라서 고래 싸움의 끝에서도 다시 울린다.
"""
import sys, os, json, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import numpy as np
import orch as O
from orch import Score, loop, render, master, save, lufs, SR

# ── 온 섬의 노래 (다장조로 적고 옮겨서 쓴다. 한 박 = 두 칸) ──
A1 = 'g4:1 c5:1 e5:2 d5:1 c5:1 a4:2 | f4:1 a4:1 c5:2 b4:1 a4:1 g4:2 | e4:1 g4:1 b4:1 c5:1 d5:2 b4:2 | a4:2 g4:6'
A2 = 'g4:1 c5:1 e5:1 g5:1 f5:1 e5:1 d5:2 | c5:1 d5:1 f5:1 a5:1 g5:2 e5:2 | d5:1 c5:1 a4:1 c5:1 d5:1 f5:1 e5:1 d5:1 | c5:6 r:2'
B1 = 'a4:2 c5:2 e5:3 d5:1 | b4:2 g4:2 e4:4 | f4:2 a4:2 c5:3 d5:1 | e5:3 d5:1 c5:4'
B2 = 'd5:2 f5:2 a5:3 g5:1 | g5:2 e5:2 b4:4 | f5:2 e5:1 d5:1 b4:2 d5:2 | c5:6 g4:2'
C1 = 'c5:4 e5:4 | f5:4 e5:2 d5:2 | g5:6 d5:2 | c5:2 e5:2 d5:4'
C2 = 'g4:4 a4:4 | a4:6 c5:2 | f4:4 g4:4 | e5:2 d5:2 e5:4'


def slow(s, k=2, bar=8):
    """가락을 k 배 느리게 늘여 마디를 다시 나눈다"""
    L, n = O.mel(s, bar); N = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b']; seq = []; t = 0
    for a, d, m, _ in L:
        if a > t + 1e-6: seq.append(('r', (a - t) * k))
        seq.append((N[m % 12] + str(m // 12 - 1), d * k)); t = a + d
    if n > t + 1e-6: seq.append(('r', (n - t) * k))
    out = []; c = 0
    for q, d in seq:
        while d > 1e-6:
            r = bar - c % bar; e = min(r, d); out.append(f'{q}:{e:g}'); c += e; d -= e
            if abs(c % bar) < 1e-6: out.append('|')
            if d > 1e-6 and q != 'r': q = q # 이어지는 음은 다시 울린다
    return ' '.join(out).rstrip('| ')


def village():
    s = Score(92, 4, 11); D = 'D G F#m Bm*.5 A*.5 D G*.75 D/F#*.25 Em*.5 A*.5 D'; B = 'Bm F#m G D Em F#m G*.5 A*.5 D*.75 A7*.25'; I = 'D Gadd9 D Asus4*.5 A*.5'; ar = '0 2 3 4 5 4 3 2'
    for b in (0, 36): s.arp('harp', b, I, ar, .52, 45, 2); s.pad('vla', b, I, .26, 50, 69, 2, sw='arc'); s.pad('vc', b, I, .24, 38, 55, 1, sw='arc')
    s.line('glo', 1, 'r:4 a5:2 d6:2', .30); s.line('glo', 37, 'r:4 a5:2 d6:2', .28); s.line('flE', 36, 'g4:1 c5:1 e5:6 | r:8 | e4:1 g4:1 d5:2 c5:4 | r:8', .42, trans=2, sw='arc'); s.line('cl', 2, 'e4:1 g4:1 c5:2 a4:4 | g4:8', .30, trans=2, sw='arc')
    s.line('fl', 4, A1 + '|' + A2, .56, trans=2); s.arp('harp', 4, D, ar, .44, 45, 2); s.bass('cbP', 4, D, '1...5...', .50, 31); s.bass('vcP', 4, D, '..8...3.', .34, 38); s.pad('vla', 4, D, .24, 52, 71, 2, sw='arc'); s.pad('vl2', 8, 'D G*.75 D/F#*.25 Em*.5 A*.5 D', .20, 59, 76, 1, sw='arc')
    s.line('vln', 12, A1 + '|' + A2, .58, trans=2, sw='arc'); s.line('ob', 12, C1 + '|' + C2, .40, trans=2, sw='arc'); s.arp('harp', 12, D, ar, .38, 45, 2); s.bass('cbP', 12, D, '1...5.3.', .56, 31); s.bass('vcP', 12, D, '..8.8.3.', .40, 38); s.pad('hn', 12, D, .24, 50, 66, 2, sw='arc'); s.pad('vla', 12, D, .28, 52, 69, 2)
    s.beat_(12, 8, {'shk': 'x.o.x.o.x.o.x.oo', 'tam': '....o.......x...', 'cnL': 'x.....o.x.......', 'cnH': '......x.....x.x.'}, .30)
    s.line('cl', 20, B1, .48, trans=2, sw='arc'); s.line('vc', 20, B1, .50, trans=-10, sw='arc'); s.pad('vlaT', 20, 'Bm F#m G D', .16, 54, 71, 2); s.pad('vl2', 20, 'Bm F#m G D', .22, 62, 78, 1, sw='arc'); s.arp('harp', 20, B, '0 . 2 . 3 . 4 .', .34, 45, 2); s.bass('cb', 20, B, '1-------', .34, 31)
    s.line(['vln', 'fl'], 24, B2, .56, trans=2, sw='arc'); s.line('vc', 24, 'd4:4 f4:4 | e4:4 g4:4 | a4:4 g4:4 | e4:4 f4:4', .42, trans=2, sw='arc'); s.pad('hn', 24, 'Em F#m G*.5 A*.5 D*.75 A*.25', .28, 50, 66, 2, sw='up'); s.pad('vla', 24, 'Em F#m G*.5 A*.5 D*.75 A*.25', .30, 52, 69, 2, sw='up'); s.hit('swl', 28, 0, .34, peak=1); s.add('timR', s.T(27), s.T(1), 45, .34, sw='up')
    s.line('vln', 28, A1 + '|' + A2, .70, trans=2, sw='arc'); s.line('vl2', 28, A1 + '|' + A2, .5, trans=-10, sw='arc'); s.line('fl', 28, A1 + '|' + A2, .5, trans=14); s.line('hn', 28, C1 + '|' + C2, .46, trans=-10, sw='arc'); s.line('glo', 28, 'g5:4 e5:4 | c5:4 g5:4 | b5:4 d5:4 | c5:4 b5:4 | e5:4 d5:4 | c5:4 a4:2 e5:2 | f5:4 d5:4 | c5:8', .32, trans=2)
    s.arp('harp', 28, D, '0 2 3 4 5 6 5 4', .42, 45, 2); s.bass('cb', 28, D, '1---5---', .46, 31); s.bass('vcP', 28, D, '1.8.5.8.', .46, 38); s.pad('vla', 28, D, .34, 52, 71, 2); s.pad('bn', 28, D, .28, 43, 60, 1); s.timp(28, 'd3:8 | g2:8 | r:8 | r:4 a2:4 | d3:8 | g2:8 | r:4 a2:2 a2:2 | d3:8', .40)
    s.beat_(28, 8, {'shk': 'x.o.x.o.x.o.x.oo', 'tam': '....x.......x..o', 'cnL': 'x.....o.x.....x.', 'cnH': '....x.x.....x.x.', 'tri': 'x...............'}, .34); s.hit('cym', 28, 0, .22)
    return s, 0, 40, dict(target=-17.5, comp=1.35, warm=.6)


def title():
    s = Score(76, 4, 5); I = 'Dadd9 Gmaj7/D Dadd9 Asus4*.5 A*.5'; F1 = 'D Bm G A F#m*2 Bm*.5 D/A*.5 A'; ar = '0 2 3 4 5 4 3 2'
    s.pad('vc', 0, 'D*3 A', .30, 38, 50, 1, sw='arc'); s.pad('vla', 0, I, .28, 54, 69, 2, sw='arc'); s.pad('vl2', 0, I, .26, 62, 78, 2, sw='arc'); s.arp('harp', 0, I, ar, .42, 45, 2); s.hit('chm', 0, 0, .3); s.line('flE', 1, 'r:4 f#5:2 a5:2 | b5:4 a5:4', .34, sw='arc'); s.line('glo', 2, 'd6:4 a5:4', .26)
    s.line('hn', 4, slow(A1), .56, trans=2, sw='arc', leg=1.0); s.pad('vla', 4, F1, .28, 54, 69, 2, sw='arc'); s.pad('vc', 4, F1, .34, 38, 54, 1, sw='arc'); s.bass('cb', 4, F1, '1-------', .34, 31); s.arp('harp', 4, F1, ar, .36, 45, 2); s.pad('vl2', 8, 'F#m*2 Bm A', .24, 62, 78, 2, sw='up')
    s.hit('swl', 12, 0, .42, peak=1); s.add('timR', s.T(11), s.T(1), 45, .5, sw='up'); s.hit('cym', 12, 0, .34); s.hit('bd', 12, 0, .5)
    s.line('vln', 12, slow(A2), .78, trans=2, sw='arc', leg=1.0); s.line('vl2', 12, slow(A2), .60, trans=-10, sw='arc', leg=1.0); s.line('fl', 12, slow(A2), .5, trans=14, sw='arc', leg=1.0); K = 'D G/D*.25 D*.25 A*.5 G D/F#*.5 Bm*.5 Em A D*2'; s.line('hn', 12, 'd4:4 a4:4 | b4:2 a4:2 c#5:4 | b4:4 d5:4 | a4:4 b4:4 | g4:4 b4:4 | c#5:4 a4:4 | a4:4 b4:4 | a4:8', .55, sw='arc')
    s.pad('vla', 12, K, .42, 54, 71, 2, sw='arc'); s.pad('vc', 12, K, .50, 38, 57, 1); s.bass('cb', 12, K, '1-------', .50, 31); s.pad('tb', 12, K, .34, 45, 62, 2, sw='arc'); s.pad('tu', 12, K, .34, 33, 45, 1); s.arp('harp', 12, K, '0 2 3 4 5 6 7 6 5 4 3 2 3 4 5 6', .44, 45, 4); s.timp(12, 'd3:8 | r:8 | g2:8 | r:4 g2:2 g2:2 | r:8 | a2:4 a2:2 a2:2 | d3:8 | r:8', .5); s.hit('scy', 16, 0, .3)
    Q = 'Bm*2 F#m*2 G*2 D Asus4*.5 A*.5'; s.line('ob', 20, slow(B1[:-4] + 'c5:2 b4:2'), .48, trans=2, sw='arc', leg=1.0); s.line('vc', 20, 'b2:8 | d3:8 | a2:8 | c#3:8 | b2:8 | d3:4 b2:4 | a2:8 | a2:8', .36, sw='arc'); s.pad('vla', 20, Q, .28, 54, 69, 2, sw='arc'); s.pad('vl2', 20, Q, .22, 62, 76, 1, sw='arc'); s.arp('harp', 20, Q, ar, .36, 45, 2); s.bass('cb', 20, Q, '1-------', .28, 31); s.line('cl', 24, 'g4:4 b4:4 | d5:8 | f#4:8 | e4:4 c#5:4', .30, sw='arc')
    return s, 0, 28, dict(target=-17., comp=1.3, warm=.5)


# ── 사냥터를 걸을 때 ──
def c_spring():
    s = Score(80, 4, 21); P = 'Gadd9*2 Em7*2 Cmaj9*2 Dsus4 D Gadd9*2 Bm7*2 Cmaj9*2 Dsus4*2 Em7*2 Cmaj9*2 G/B*2 Am7 D7sus4'
    s.pad('vl2', 0, P, .24, 60, 77, 2, sw='arc'); s.pad('vla', 0, P, .24, 52, 67, 2, sw='arc'); s.pad('vc', 0, P, .26, 38, 52, 1, sw='arc'); s.arp('harp', 0, P, '0 2 3 5 . 4 . 3 0 2 4 5 . . . .', .40, 43, 2, ring=2.4); s.bass('cbP', 0, P, '1.......', .40, 31)
    s.line('fl', 1, 'r:4 d5:2 g5:1 a5:1 | b5:6 a5:2 | g5:4 e5:4 | d5:6 r:2 | e5:2 g5:2 b5:4 | a5:6 g5:2 | a5:4 d5:4', .46, sw='arc'); s.line('fl', 9, 'd5:2 g5:2 a5:2 b5:2 | d6:6 b5:2 | a5:4 f#5:4 | e5:2 g5:2 b5:4 | b5:2 a5:2 g5:4 | a5:8 | r:8', .44, sw='arc')
    s.line('ob', 16, 'g4:2 b4:2 d5:3 e5:1 | d5:4 b4:4 | c5:2 e5:2 g5:3 a5:1 | g5:4 e5:4 | d5:3 b4:1 g4:4 | b4:4 d5:4 | c5:4 e5:2 g5:2 | a5:8', .40, sw='arc'); s.line('glo', 0, 'r:4 d6:2 b5:2 | r:8 | r:8 | r:4 g5:2 b5:2 | r:8 | r:6 e6:2 | r:8 | r:4 a5:4', .24); s.line('glo', 12, 'r:4 g5:2 b5:2 | r:8 | r:4 d6:4 | r:8', .24); s.line('cl', 18, 'e4:4 g4:4 | c5:8 | b4:8 | g4:8 | a4:4 c5:4 | c5:8', .28, sw='arc'); s.hit('chm', 7, 2, .22); s.hit('chm', 23, 0, .2)
    return s, 0, 24, dict(target=-20.5, comp=1.25, warm=.6)


def c_summer():
    s = Score(108, 4, 22); P = 'D C G D D C G A7sus4 Bm G D C Em G A7sus4*2'; P2 = P + ' ' + P
    s.arp('mar', 0, P2, '0 3 2 4 3 5 4 3', .46, 50, 2, ring=1.); s.bass('cbP', 0, P2, '1..5..8.', .52, 31); s.bass('vcP', 0, P2, '..3...5.', .36, 43); s.beat_(0, 32, {'shk': 'x.o.x.o.x.o.x.oo', 'cnL': 'x..o..x...o.x...', 'cnH': '..x..x...x..x.x.', 'cab': '....x.......x...'}, .30); s.beat_(8, 24, {'wood': 'x.....x...x.....', 'tam': '....o.......o...'}, .22)
    s.line('cl', 2, 'r:4 a4:1 b4:1 d5:2 | f#5:3 e5:1 d5:2 a4:2 | b4:3 a4:1 f#4:4 | r:2 g4:2 c5:2 e5:2 | d5:3 b4:1 g4:4 | e4:2 g4:2 a4:4', .48, sw='arc'); s.line('fl', 8, 'f#5:2 d5:1 b4:1 d5:4 | d5:2 b4:1 g4:1 b4:4 | a4:1 d5:1 f#5:2 a5:4 | g5:3 e5:1 c5:4 | b4:1 e5:1 g5:2 b5:4 | b5:2 a5:1 g5:1 d5:4 | e5:4 d5:4 | e5:8', .46, sw='arc')
    s.line(['clS', 'xyl'], 16, 'a4:1 r:1 f#5:1 e5:1 d5:1 r:1 a4:2 | g4:1 r:1 e5:1 d5:1 c5:1 r:1 g4:2 | b4:1 r:1 d5:1 g5:1 d5:1 r:1 b4:2 | a4:1 b4:1 d5:1 f#5:1 a5:2 r:2 | a4:1 r:1 f#5:1 e5:1 d5:1 r:1 a4:2 | g4:1 r:1 e5:1 d5:1 c5:1 r:1 g4:2 | b4:1 d5:1 g5:1 b5:1 a5:1 g5:1 d5:2 | e5:1 d5:1 a4:1 d5:1 e5:2 r:2', .40); s.line('vln', 24, 'f#5:4 b5:4 | d5:4 g5:4 | f#5:4 a5:4 | g5:4 e5:4 | g5:4 e5:4 | b5:4 g5:4 | a5:8 | a5:4 g5:2 e5:2', .36, sw='arc'); s.pad('vla', 8, 'Bm G D C Em G A7sus4*2', .20, 54, 71, 2, sw='arc'); s.pad('vla', 24, 'Bm G D C Em G A7sus4*2', .24, 54, 71, 2, sw='arc'); s.line('fl', 26, 'r:4 a5:1 b5:1 d6:2 | c6:4 g5:4 | r:8 | r:4 d6:2 b5:2 | a5:8 | r:8', .34, sw='arc')
    return s, 0, 32, dict(target=-19.5, comp=1.25)


def c_autumn():
    s = Score(76, 3, 23); P = 'Em7*2 A7*2 Dmaj7*2 Bm*2 Em7*2 F#m7*2 G D/F# A7sus4 A G*2 F#m*2 Em7*2 Bm*2 G*2 A*2 Bm*2 Bm*2'
    s.arp('harp', 0, P, '0 2 3 4 3 2', .40, 40, 2, ring=2.4); s.pad('vla', 0, P, .22, 52, 69, 2, sw='arc'); s.pad('vl2', 16, 'G*2 F#m*2 Em7*2 Bm*2 G*2 A*2 Bm*4', .22, 62, 77, 1, sw='arc'); s.pad('vc', 0, P, .24, 38, 52, 1, sw='arc'); s.bass('cbP', 0, P, '1.....', .42, 28)
    s.line('ob', 2, 'r:2 e4:1 g4:1 a4:1 b4:1 | c#5:4 b4:2 | a4:4 f#4:2 | d5:4 c#5:2 | b4:6 | r:2 d5:2 e5:2', .46, sw='arc'); s.line('ob', 8, 'g5:4 f#5:1 e5:1 | d5:4 b4:2 | c#5:3 b4:1 a4:2 | f#4:4 a4:2 | b4:3 d5:1 g5:2 | f#5:4 d5:2 | e5:6 | c#5:4 e5:2', .46, sw='arc')
    s.line('vc', 16, 'b3:3 a3:1 g3:2 | d4:4 b3:2 | c#4:3 b3:1 a3:2 | f#3:4 a3:2 | g3:3 a3:1 b3:2 | e4:4 d4:2 | b3:6 | f#3:4 a3:2 | b3:3 c#4:1 d4:2 | g4:4 f#4:2 | e4:3 d4:1 c#4:2 | e4:4 c#4:2 | b3:6 | d4:4 c#4:2 | b3:6 | r:6', .52, sw='arc'); s.line('cl', 24, 'd5:6 | b4:6 | c#5:6 | a4:6 | f#4:3 a4:1 d5:2 | f#5:4 e5:2 | d5:6', .30, sw='arc'); s.line('glo', 6, 'r:2 f#5:2 b5:2 | r:6', .20); s.line('glo', 30, 'r:2 d6:2 b5:2 | f#5:6', .22); s.beat_(16, 16, {'shk': 'o...o.o.o...', 'tri': 'x' + '.' * 47}, .20)
    return s, 0, 32, dict(target=-20.5, comp=1.25, warm=.6)


def c_winter():
    s = Score(66, 4, 24); P = 'F#m7*2 Dmaj9*2 A/C#*2 Esus4 E Bm7*2 F#m*2 Dmaj7*2 Esus4 E F#m7*2 Dmaj9*2'
    s.arp('pno', 0, P, '0 3 4 6 5 4 3 2', .34, 42, 2, ring=3.); s.pad('vlnT', 0, P, .13, 69, 86, 2, sw='arc'); s.pad('vla', 0, P, .22, 54, 69, 2, sw='arc'); s.pad('vc', 0, P, .22, 38, 52, 1, sw='arc'); s.bass('cb', 0, P, '1-------', .22, 28)
    s.line('sv', 2, 'r:4 a5:2 c#6:2 | c#6:6 a5:2 | b5:2 a5:2 e5:4 | a5:8 | b5:3 a5:1 b5:4 | g#5:8 | d5:2 f#5:2 a5:3 b5:1 | b5:4 f#5:4 | a5:6 c#6:2 | c#5:8 | f#5:2 a5:2 c#6:4 | e6:3 c#6:1 a5:4 | b5:6 a5:2 | g#5:8', .40, sw='arc'); s.line('glo', 0, 'r:2 c#6:1 g#5:1 r:4 | r:6 e6:2 | r:8 | r:2 f#6:1 c#6:1 a5:4 | r:8 | r:6 e6:2 | r:4 b5:4 | r:8 | r:2 d6:1 a5:1 r:4 | r:8 | r:4 c#6:4 | r:8 | r:2 f#6:1 c#6:1 r:4 | r:8 | r:6 b5:2 | r:8 | r:2 c#6:1 g#5:1 r:4 | r:8 | r:2 a5:1 e5:1 f#5:4 | r:8', .24); s.line('fl', 16, 'c#5:4 e5:4 | a5:6 f#5:2 | a5:4 f#5:4 | e5:8', .30, sw='arc'); s.hit('chm', 6, 0, .18); s.hit('slb', 0, 0, .12)
    return s, 0, 20, dict(target=-21., comp=1.2, warm=.4)


def c_sky():
    s = Score(60, 4, 25); P = 'Dadd9*2 E/D*2 Dadd9*2 Bm7*2 Gmaj9*2 A*2 E/G#*2'
    s.pad('vln', 0, P, .22, 69, 88, 2, sw='arc'); s.pad('vl2', 0, P, .24, 60, 76, 2, sw='arc'); s.pad('vla', 0, P, .26, 52, 66, 1, sw='arc'); s.pad('vc', 0, P, .28, 38, 50, 1, sw='arc'); s.bass('cb', 0, 'D*6 B*2 G*2 A*2 G#*2'.replace('G#*2', 'E*2'), '1-------', .24, 28); s.arp('harp', 0, P, '0 2 4 5 7 5 4 2', .32, 50, 2, ring=3.)
    s.line('hn', 2, 'r:4 e4:2 g#4:2 | b4:8 | a4:4 f#4:4 | d4:8 | d4:2 f#4:2 a4:4 | b4:8 | b4:4 d5:4 | f#5:4 e5:4 | c#5:8 | e4:4 a4:4 | b4:8 | g#4:8', .34, sw='arc'); s.line('glo', 0, 'r:4 a5:2 e6:2 | r:8 | r:4 b5:4 | r:8 | r:4 d6:4 | r:8 | r:2 f#6:2 r:4 | r:8 | r:4 a5:4 | r:8 | r:8 | r:4 c#6:4 | r:8 | r:4 b5:4', .22); s.hit('chm', 0, 0, .2); s.hit('gong', 0, 0, .10)
    return s, 0, 14, dict(target=-20.5, comp=1.25, warm=.5)


# ── 싸움 ──
def fill(s, b, v=.75):
    s.beat_(b, 1, {'big': 'X.x.X.x.X.xxXxXX', 'tomL': '..x...x...x.x.xx', 'tomH': '....x...x..x..x.', 'snr': '........o.xoxxXX'}, v)


def b_snail():
    """꽃등팽이: 라단조, 힘차게. 2D 사냥 노래를 관현악으로"""
    s = Score(146, 4, 31); K = 'Dm Bb Gm A Dm F*.5 Bb*.5 Gm*.5 A*.5 Dm'
    T = 'a4:2 a4:1 c5:2 b4:1 a4:1 e4:1 | f4:2 f4:1 a4:2 g4:1 f4:1 e4:1 | d4:2 f4:1 a4:2 d5:1 c5:1 a4:1 | b4:3 g#4:3 e4:2 | a4:2 e5:1 d5:2 c5:1 b4:1 a4:1 | c5:2 g5:1 f5:2 e5:1 d5:1 c5:1 | f5:1 e5:1 d5:1 c5:1 d5:2 b4:2 | a4:4 e4:1 g#4:1 a4:2'
    OS = 'AA8A11B1'
    # 앞머리 4마디
    s.hit('gong', 0, 0, .55); s.hit('bd', 0, 0, .9); s.hit('big', 0, 0, .9); s.pad(['tb'][0], 0, 'Dm*2 A*2', .62, 45, 62, 3, sw='fp'); s.bass('tu', 0, 'Dm*2 A*2', '1-------', .6, 26, sw='fp'); s.bass('vcS', 0, 'Dm*2 A*2', '11811181', .5, 38); s.bass('cbS', 0, 'Dm*2 A*2', '11111111', .5, 26); s.pad('vlnT', 0, 'Dm*2 A*2', .4, 69, 86, 2, sw='up'); s.add('timR', s.T(2), s.T(2), 45, .7, sw='up'); s.beat_(2, 1, {'big': 'x...x...x...x...', 'tomL': '..x...x...x...x.'}, .5); fill(s, 3); s.hit('swl', 4, 0, .5, peak=1)
    def drv(b, n, v=.62):
        s.beat_(b, n, {'big': 'X..x..x.X..x..x.', 'bd': 'X.......X.....x.', 'stk': '..x.x.x...x.x.xo', 'tomL': '....x......x....', 'snr': '....x..o....x.oo', 'shk': 'x.x.x.x.x.x.x.x.'}, v)
        for k in range(3, n, 4): s.beat_(b + k, 1, {'tomH': '........x.x.xxxx', 'big': '............X.X.'}, v)
    def low(b, ch, v=.62): s.bass('vcS', b, ch, OS, v, 38, damp=1); s.bass('cbS', b, ch, OS, v * .95, 26, damp=1)
    a = 4
    for r in (0, 1):
        b = a + r * 8; low(b, K); drv(b, 8); s.line(['tp', 'vln'], b, T, .72 + r * .06, trans=5, leg=.92); s.line('vl2', b, T, .5, trans=-7, leg=.95); s.pad('hn', b, K, .46, 50, 67, 3, sw='fp'); s.pad('tb', b, K, .44, 41, 58, 2, sw='fp'); s.bass('tu', b, K, '1---5---', .44, 26); s.arp('vlaS', b, K, '0 2 3 2 1 2 3 2', .34, 57, 4, ring=.4); s.timp(b, 'd3:2 r:2 a2:2 r:2 | a#2:2 r:6 | g2:2 r:6 | a2:2 r:2 a2:1 a2:1 a2:2 | d3:2 r:6 | f3:2 r:6 | g2:4 a2:4 | d3:2 r:2 a2:1 a2:1 d3:2', .55); s.hit('cym', b, 0, .55 if r else .7)
        if r: s.line('fl', b, 'd6:4 f6:4 | d6:4 bb5:4 | g5:2 bb5:2 d6:4 | c#6:4 e6:4 | d6:4 a5:4 | c6:4 bb5:4 | bb5:4 a5:4 | d6:6 r:2', .44); s.line('hn', b, 'd4:3 a4:3 a4:2 | bb4:3 f4:3 d4:2 | g4:3 d5:3 bb4:2 | a4:4 c#5:4 | d5:3 a4:3 f4:2 | c5:4 bb4:2 f4:2 | bb4:4 e4:4 | d4:8', .60, leg=.95)
    # 호른의 노래
    b = 20; H = 'Dm*2 Bb C Dm Gm Asus4 A'; low(b, H, .58); drv(b, 8, .56); s.line('hn', b, 'd4:3 a4:3 a4:2 | g4:1 f4:1 e4:1 f4:3 d4:2 | d4:3 bb4:3 bb4:2 | a4:1 g4:1 f4:1 g4:3 c4:2 | d4:3 a4:3 d5:2 | c5:1 bb4:1 a4:1 bb4:3 g4:2 | a4:3 e4:1 d5:4 | c#5:8', .80, leg=.98); s.line('tb', b, 'd3:3 a3:3 a3:2 | d3:3 f3:3 d3:2 | bb2:3 f3:3 d3:2 | c3:3 g3:3 e3:2 | d3:3 a3:3 f3:2 | g3:3 d3:3 bb2:2 | a2:4 d3:4 | e3:8', .58, leg=.95)
    s.arp('vlnS', b, H, '0 1 2 3 4 3 2 1 2 3 4 5 4 3 2 1', .42, 69, 4, ring=.35); s.arp('vlaS', b, H, '2 1 0 1 2 3 2 1', .34, 57, 4, ring=.35); s.timp(b, 'd3:2 r:6 | r:4 d3:1 d3:1 d3:2 | a#2:2 r:6 | c3:2 r:6 | d3:2 r:6 | g2:2 r:6 | a2:2 r:6 | a2:1 a2:1 a2:1 a2:1 a2:1 a2:1 a2:2', .55); s.hit('cym', b, 0, .6); s.add('timR', s.T(27), s.T(1), 45, .55, sw='up'); s.hit('swl', 28, 0, .45, peak=1)
    # 현의 노래
    b = 28; S = 'Bb F Gm Dm Eb Bb A7*2'; s.line(['vln', 'fl'], b, 'f5:4 d5:2 f5:2 | a5:6 g5:1 f5:1 | g5:4 d5:2 g5:2 | f5:6 e5:1 d5:1 | eb5:4 g5:4 | f5:3 d5:1 bb4:4 | c#5:4 e5:2 g5:2 | a5:8', .70, sw='arc'); s.line('vl2', b, 'd5:4 bb4:4 | c5:6 bb4:1 a4:1 | bb4:4 g4:2 bb4:2 | a4:6 g4:1 f4:1 | g4:4 bb4:4 | bb4:3 bb4:1 f4:4 | e4:4 g4:4 | c#5:8', .5, sw='arc'); s.line('vc', b, 'bb3:4 d4:4 | c4:4 f4:4 | d4:4 bb3:4 | a3:4 d4:4 | bb3:4 eb4:4 | d4:4 f4:4 | e4:4 c#4:4 | e4:8', .55, sw='arc')
    s.bass('cbS', b, S, '1.1.1.11', .55, 26, damp=1); s.bass('vcP', b, S, '1.8.5.8.', .4, 38); s.arp('vlaS', b, S, '0 2 3 2 1 2 3 2', .36, 57, 4, ring=.35); s.pad('hn', b, S, .40, 50, 67, 2, sw='arc'); s.beat_(b, 8, {'big': 'x..o..x...o.x...', 'tomL': '....o..o....o.o.', 'shk': 'x.x.x.x.x.x.x.x.', 'tam': '....x.......x...'}, .48); s.add('timR', s.T(b + 6), s.T(2), 45, .7, sw='up'); fill(s, b + 7, .62); s.hit('swl', b + 8, 0, .55, peak=1)
    # 꼭대기
    b = 36; Z = 'Dm C Bb A Dm F Gm A'; low(b, Z, .68); drv(b, 8, .70); s.line(['vln', 'tp'], b, 'a5:4 f5:2 d5:2 | g5:4 e5:2 c5:2 | f5:3 g5:1 f5:2 d5:2 | e5:6 c#5:2 | d5:2 e5:2 f5:2 a5:2 | c6:4 a5:4 | bb5:3 a5:1 g5:2 bb5:2 | a5:8', .84, sw='arc'); s.line('vl2', b, 'f5:4 d5:2 a4:2 | e5:4 c5:2 g4:2 | d5:3 d5:1 d5:2 bb4:2 | c#5:6 a4:2 | a4:2 c5:2 d5:2 f5:2 | a5:4 f5:4 | g5:3 f5:1 d5:2 g5:2 | e5:8', .6, sw='arc'); s.line('hn', b, 'd4:3 a4:3 f4:2 | c4:3 g4:3 e4:2 | bb3:3 f4:3 d4:2 | a3:3 e4:3 c#4:2 | d4:3 a4:3 d5:2 | c5:3 a4:3 c5:2 | bb4:3 d5:3 g4:2 | a4:4 c#5:4', .74, leg=.96); s.pad('tb', b, Z, .56, 41, 60, 3, sw='fp'); s.bass('tu', b, Z, '1---1---', .56, 26); s.line('pic', b, 'r:4 a6:4 | r:4 g6:4 | r:4 f6:4 | r:4 e6:4 | r:8 | c7:8 | bb6:8 | a6:8', .30); s.timp(b, 'd3:2 r:1 d3:1 a2:2 d3:2 | c3:2 r:1 c3:1 g2:2 c3:2 | a#2:2 r:1 a#2:1 f3:2 a#2:2 | a2:2 r:1 a2:1 e3:2 a2:2 | d3:2 r:1 d3:1 a2:2 d3:2 | f3:2 r:1 f3:1 c3:2 f3:2 | g2:2 r:1 g2:1 d3:2 g2:2 | a2:1 a2:1 a2:1 a2:1 a2:1 a2:1 a2:1 a2:1', .62); s.hit('cym', b, 0, .85); s.hit('cym', b + 4, 0, .6); s.arp('vlaS', b, Z, '0 2 3 2 1 2 3 2', .40, 57, 4, ring=.35)
    # 숨 고르기: 북과 낮은 현
    b = 44; low(b, 'Dm*3 A', .6); s.beat_(b, 3, {'big': 'X..x..X...x.X...', 'stk': '..x...x.x...x.xx', 'tomL': '....x..x....x..x', 'tomH': '......x...x...x.', 'wood': 'x...x.x...x.x...'}, .6); fill(s, b + 3); s.pad('tb', b, 'Dm*2 Bb A', .5, 41, 58, 3, sw='fp'); s.pad('vlnT', b, 'Dm*2 Bb A', .32, 69, 86, 2, sw='up'); s.line('ob', b, 'r:8 | r:4 d5:1 f5:1 e5:1 d5:1 | f5:4 d5:4 | c#5:8', .4, sw='arc'); s.add('timR', s.T(b + 2), s.T(2), 45, .6, sw='up'); s.hit('swl', b + 4, 0, .5, peak=1)
    return s, 4, 44, dict(target=-14.2, comp=1.7, warm=-.3, air=2.)


def b_turtle():
    """수박거북: 마단조, 여덟분의 열둘. 크고 무거운 걸음. 가운데는 장난스러운 물놀이"""
    s = Score(106, 4, 32); D3 = dict(div=3)
    T = 'e3:3 g3:2 a3:1 b3:6 | c4:3 b3:2 a3:1 g3:6 | a3:3 c4:2 d4:1 e4:6 | d#4:3 f#4:2 e4:1 d#4:6 | e4:3 d4:2 b3:1 g3:6 | c4:3 e4:2 g4:1 e4:6 | a4:3 g4:2 f#4:1 d#4:3 b3:3 | e4:9 r:3'; K = 'Em C Am B G C F#m7b5*.5 B7*.5 Em'
    OS = 'A.11.1A.15.5'
    def low(b, ch, v=.66): s.bass('vcS', b, ch, OS, v, 38, 3, damp=1); s.bass('cbS', b, ch, 'A.1..1A.1..1', v, 28, 3, damp=1); s.bass('tuS', b, ch, 'A.....A..1.1', v * .85, 28, 3)
    def drv(b, n, v=.64):
        s.beat_(b, n, {'big': 'X..x.xX..x.x', 'bd': 'X.....X.....', 'stk': '..x..x..x.xx', 'tomL': '...x..x..x..', 'snr': 'x.oxoox.oxox', 'anv': '......x.....'}, v, 3)
        for k in range(3, n, 4): s.beat_(b + k, 1, {'tomH': '......xxxxxx', 'tomL': '......x..x..', 'big': '.........X.X'}, v, 3)
    def tims(b, ch, v=.6): s.bass('tim', b, ch, 'A..1..5..1.1', v, 40, 3)
    # 앞머리
    s.hit('gong', 0, 0, .75); s.hit('bd', 0, 0, .95); s.hit('big', 0, 0, .95); s.pad('tb', 0, 'Em C', .66, 40, 59, 3, sw='fp'); s.pad('hn', 0, 'Em C', .5, 52, 67, 2, sw='fp'); s.bass('tu', 0, 'Em C', '1-----------', .7, 28, 3, sw='fp'); low(0, 'Em C', .52); s.pad('vlnT', 0, 'Em C', .42, 71, 88, 2, sw='up'); s.beat_(0, 1, {'big': '......x..x..'}, .6, 3); s.beat_(1, 1, {'big': 'X..x..X.xXxX', 'tomL': '..x..x.xx.xx', 'tomH': '......x.xxxx', 'snr': '......oxoxxX'}, .74, 3); s.add('timR', s.T(1), s.T(1), 47, .7, sw='up'); s.hit('swl', 2, 0, .5, peak=1)
    for r in (0, 1):
        b = 2 + r * 8; low(b, K); drv(b, 8, .62 + .04 * r); tims(b, K, .58); s.line(['tb', 'hn'], b, T, .74, 3, leg=.96); s.line('tb', b, T, .5, 3, trans=-12 + 5 if 0 else 0, leg=.96); s.hit('cym', b, 0, .7)
        s.arp('vlaS', b, K, '0 1 2 3 2 1', .42, 57, 3, ring=.4); s.pad('vl2', b, K, .34, 64, 79, 2, sw='fp')
        if r: s.line(['vln', 'tp'], b, 'r:6 b4:2 e5:1 g5:3 | e5:6 r:3 c5:2 d5:1 | e5:3 a5:2 g5:1 e5:6 | f#5:6 r:3 b4:2 c5:1 | d5:3 g5:2 f#5:1 d5:6 | e5:3 g5:2 e5:1 c5:6 | c5:3 e5:2 c5:1 b4:3 d#5:3 | e5:9 r:3', .66, 3, leg=.95); s.line('fl', b, 'r:6 e6:1 d6:1 b5:1 g5:1 b5:1 e6:1 | r:6 e6:1 d6:1 c6:1 g5:1 c6:1 e6:1 | r:6 e6:1 c6:1 a5:1 e5:1 a5:1 c6:1 | r:6 d#6:1 b5:1 f#5:1 d#5:1 f#5:1 b5:1 | r:12 | r:6 e6:1 d6:1 c6:1 g5:1 c6:1 e6:1 | r:12 | r:6 b5:1 e6:1 g6:1 b6:3', .36, 3)
    # 물놀이: 사장조
    b = 18; P = 'G*.5 D*.5 G C*.5 G*.5 D7 G*.5 C*.5 Bm*.5 Em*.5 Am*.75 B7*.25 B7'; s.line(['cl', 'bn'], b, 'd4:2 g4:1 b4:2 d5:1 c5:2 b4:1 a4:3 | b4:2 d5:1 e5:2 d5:1 b4:6 | c5:2 e5:1 g5:2 e5:1 d5:2 c5:1 b4:3 | a4:2 b4:1 c5:2 a4:1 f#4:6 | d4:2 g4:1 b4:2 d5:1 e5:2 d5:1 g5:3 | f#5:2 e5:1 d5:2 c5:1 b4:3 g4:3 | a4:2 c5:1 e5:2 d5:1 c5:2 a4:1 b4:2 d#5:1 | b4:3 a4:2 f#4:1 d#4:6', .62, 3, leg=.9); s.line('xyl', b, 'd5:2 g5:1 b5:2 d6:1 c6:2 b5:1 a5:3 | b5:2 d6:1 e6:2 d6:1 b5:6 | c6:2 e6:1 g6:2 e6:1 d6:2 c6:1 b5:3 | a5:2 b5:1 c6:2 a5:1 f#5:6 | d5:2 g5:1 b5:2 d6:1 e6:2 d6:1 g6:3 | f#6:2 e6:1 d6:2 c6:1 b5:3 g5:3 | a5:2 c6:1 e6:2 d6:1 c6:2 a5:1 b5:2 d#6:1 | b5:3 a5:2 f#5:1 d#5:6', .36, 3)
    s.bass('cbP', b, P, '1..5..1..5..', .6, 28, 3); s.bass('vcP', b, P, '..8..3..8..3', .44, 43, 3); s.arp('vlaP', b, P, '. 1 2', .4, 57, 3, ring=.5); s.beat_(b, 8, {'wood': 'x..x.xx..x.x', 'cnL': 'x..x..x..x..', 'cnH': '..x..x..x.xx', 'tam': '...x.....x..', 'shk': 'x.xx.xx.xx.x'}, .5, 3); s.pad('hn', b + 4, 'G*.5 C*.5 Bm*.5 Em*.5 Am*.75 B7*.25 B7', .34, 52, 67, 2, sw='arc'); s.line('fl', b + 4, 'r:9 b5:1 d6:1 g6:1 | f#6:6 r:6 | r:6 e6:2 c6:1 a5:3 | b5:9 r:3', .4, 3); s.add('timR', s.T(b + 7), s.T(1), 47, .6, sw='up'); s.beat_(b + 7, 1, {'big': '......X.xXxX', 'tomL': '......xxx.xx'}, .66, 3); s.hit('swl', b + 8, 0, .5, peak=1)
    # 꼭대기
    b = 26; Z = 'Em D C B Em D C B'; low(b, Z, .72); drv(b, 8, .72); tims(b, Z, .66); C = 'b4:6 g4:3 e5:3 | d5:6 a4:3 d5:3 | c5:6 g4:3 c5:3 | b4:9 b4:1 c5:1 d#5:1 | e5:6 b4:3 g5:3 | f#5:6 d5:3 a5:3 | g5:6 e5:3 c5:3 | b4:6 d#5:6'; s.line(['tp', 'vln'], b, C, .84, 3, leg=.98); s.line('vln', b, C, .62, 3, trans=12, sw='arc'); s.line('hn', b, 'e4:3 g4:2 a4:1 b4:6 | d4:3 f#4:2 g4:1 a4:6 | c4:3 e4:2 f#4:1 g4:6 | b3:3 d#4:2 e4:1 f#4:6 | e4:3 g4:2 a4:1 b4:6 | d4:3 f#4:2 g4:1 a4:6 | c4:3 e4:2 f#4:1 g4:6 | b3:3 f#4:3 a4:6', .76, 3, leg=.95); s.pad('tb', b, Z, .60, 40, 59, 3, sw='fp'); s.bass('tu', b, Z, '1-----1-----', .6, 28, 3); s.arp('vlaS', b, Z, '0 1 2 3 2 1', .46, 57, 3, ring=.4); s.hit('cym', b, 0, .9); s.hit('cym', b + 4, 0, .75); s.hit('gong', b, 0, .4)
    # 껍질 속: 북과 낮은 금관
    b = 34; s.beat_(b, 4, {'big': 'X..x.xX.xx.x', 'stk': '..xx.x..x.xx', 'tomL': '....x..x..x.', 'tomH': '.....x..x..x', 'wooL': 'x..x..x..x..', 'anv': 'x.....x.....'}, .62, 3); s.bass('vcS', b, 'Em*2 F Em', OS, .6, 38, 3, damp=1); s.bass('cbS', b, 'Em*2 F Em', 'A.1..1A.1..1', .6, 28, 3, damp=1); s.line(['tb', 'bn'], b, 'e3:3 e3:2 f3:1 e3:6 | e3:3 g3:2 f3:1 e3:6 | f3:3 a3:2 g3:1 f3:6 | e3:3 d#3:3 e3:6', .62, 3, leg=.9); s.pad('vlaT', b, 'Em*2 F Em', .34, 59, 76, 2, sw='up'); s.line('pic', b, 'r:12 | r:6 b6:1 a#6:1 b6:4 | r:12 | r:6 e6:1 d#6:1 e6:4', .26, 3); s.add('timR', s.T(b + 3), s.T(1), 40, .66, sw='up'); s.hit('swl', b + 4, 0, .5, peak=1)
    return s, 2, 36, dict(target=-14.2, comp=1.7, warm=-.2, air=2.)


def b_hedge():
    """밤송이: 가단조, 아주 빠르게. 데굴데굴 굴러다니는 춤"""
    s = Score(168, 4, 33); K = 'Am Am/C F E Am C*.5 G*.5 Am*.5 E7*.5 Am'
    T = 'a4:1 r:1 c5:1 b4:1 a4:1 r:1 e4:2 | a4:1 b4:1 c5:1 d5:1 e5:2 e5:2 | f5:1 r:1 e5:1 d5:1 c5:1 r:1 a4:2 | b4:1 c5:1 b4:1 a4:1 g#4:2 e4:2 | a4:1 r:1 c5:1 b4:1 a4:1 r:1 e5:2 | g5:1 f5:1 e5:1 d5:1 d5:1 e5:1 d5:1 b4:1 | c5:1 b4:1 a4:1 c5:1 d5:1 c5:1 b4:1 g#4:1 | a4:2 e4:1 g#4:1 a4:2 r:2'
    def low(b, ch, v=.6): s.bass('vcS', b, ch, 'A.1.A.15', v, 38, damp=1); s.bass('cbS', b, ch, 'A...1...', v, 28, damp=1); s.bass('cbP', b, ch, 'A...5...', v * .8, 28)
    def roll(b, ch, v=.36): s.arp('vlaS', b, ch, '0 1 2 1 3 2 1 2', v, 57, 4, ring=.25)
    def drv(b, n, v=.58):
        s.beat_(b, n, {'big': 'X.....x.X...x...', 'stk': '....x..x....x.xx', 'wood': 'x.x.x..xx.x.x.x.', 'tomH': '......x.......x.', 'snr': '..o.x.oo..o.x.xo', 'shk': 'xoxoxoxoxoxoxoxo', 'tam': '....x.......x...'}, v)
        for k in range(3, n, 4): s.beat_(b + k, 1, {'wooL': '........x.xxx.x.', 'big': '............X.X.', 'tomL': '........x..x..x.'}, v)
    s.hit('clap', 0, 0, .8); s.hit('big', 0, 0, .85); s.hit('cym', 0, 0, .5); s.arp('vlaS', 0, 'Am*4', '0 1 2 1 3 2 1 2', .30, 57, 4, ring=.25); s.arp('vlnS', 2, 'Am E', '0 1 2 1 3 2 1 2', .40, 69, 4, ring=.25); low(1, 'Am*2 E', .5); s.pad('vlnT', 2, 'Am E', .34, 69, 86, 2, sw='up'); s.beat_(0, 4, {'wood': 'x..x..x.x..x..x.', 'wooL': '..x...x...x...x.'}, .46); fill(s, 3, .6); s.add('timR', s.T(2), s.T(2), 45, .55, sw='up'); s.hit('swl', 4, 0, .45, peak=1)
    for r in (0, 1):
        b = 4 + r * 8; low(b, K); drv(b, 8); roll(b, K); s.line(['clS', 'xyl'] if not r else ['vlnS', 'xyl', 'obS'], b, T, .74 if r else .7, trans=0 if not r else 12, leg=.8); s.line('vlnS', b, T, .62, trans=0, leg=.8); s.pad('hn', b, K, .38, 52, 67, 2, sw='fp'); s.bass('tbS', b, K, '....1..5', .5, 40); s.bass('tim', b, K, 'A...5...', .5, 40); s.hit('cym', b, 0, .5)
        if r: s.line('tpS', b, 'r:4 e5:1 e5:1 e5:2 | r:4 a5:1 a5:1 a5:2 | r:4 f5:1 f5:1 f5:2 | r:4 e5:1 e5:1 e5:2 | r:4 e5:1 e5:1 e5:2 | r:4 g5:1 g5:1 d5:2 | r:4 e5:1 e5:1 e5:2 | a5:1 a5:1 a5:1 r:1 a5:2 r:2', .62)
    b = 20; H = 'Am F*2 C Dm*2 E*2'; low(b, H, .58); drv(b, 8, .54); roll(b, H, .34); s.arp('vlnS', b, H, '3 2 1 2 4 3 2 3', .34, 69, 4, ring=.25); s.line('hn', b, 'e4:6 d4:2 | c4:6 b3:2 | a3:4 c4:4 | e4:8 | f4:6 e4:2 | d4:6 f4:2 | e4:4 g#4:4 | b4:8', .82, leg=.99); s.line('tb', b, 'a3:8 | a3:8 | f3:4 a3:4 | g3:8 | a3:8 | a3:8 | g#3:4 b3:4 | d4:8', .52, sw='arc'); s.line('hn', b, 'c4:6 a3:2 | a3:8 | f3:4 a3:4 | c4:8 | a3:8 | a3:6 a3:2 | b3:8 | g#4:8', .5, sw='arc'); s.hit('cym', b, 0, .6); s.line('xyl', b, 'r:8 | r:4 a5:1 c6:1 f6:1 c6:1 | r:8 | r:4 g5:1 c6:1 e6:1 g6:1 | r:8 | r:4 a5:1 d6:1 f6:1 d6:1 | r:8 | e6:1 b5:1 g#5:1 b5:1 e6:1 b5:1 g#5:1 e5:1', .36); s.bass('tim', b, H, 'A...5...', .5, 40); fill(s, b + 7, .6)
    b = 28; S = 'C G G/B Am F Dm Am E'; low(b, S, .58); s.beat_(b, 8, {'big': 'X.....x.x...x...', 'stk': '....x.......x..x', 'shk': 'xoxoxoxoxoxoxoxo', 'tam': '....x.......x.x.', 'cnL': 'x.....x.x.......', 'cnH': '..x.x.....x.x.x.'}, .52); roll(b, S, .32); s.line(['vln', 'fl'], b, 'g5:3 c6:3 e6:2 | d6:6 c6:2 | b5:3 d6:3 g6:2 | e6:8 | f6:3 e6:1 d6:2 c6:2 | a5:4 d6:4 | c6:3 b5:1 c6:2 a5:2 | g#5:4 b5:4', .72, sw='arc'); s.line('vl2', b, 'g4:3 c5:3 e5:2 | d5:6 c5:2 | b4:3 d5:3 g5:2 | e5:8 | f5:3 e5:1 d5:2 c5:2 | a4:4 d5:4 | c5:3 b4:1 c5:2 a4:2 | g#4:4 b4:4', .62, sw='arc'); s.line('vc', b, 'e4:4 g4:4 | g4:4 d4:4 | d4:4 g4:4 | c4:4 e4:4 | a3:4 c4:4 | f4:4 d4:4 | e4:4 c4:4 | b3:8', .5, sw='arc'); s.pad('hn', b, S, .4, 52, 67, 2, sw='arc'); s.hit('cym', b, 0, .55); s.add('timR', s.T(b + 7), s.T(1), 40, .55, sw='up')
    # 데굴데굴: 낮은 데서 굴러 올라온다
    b = 36; s.beat_(b, 4, {'wood': 'x.xx.xx.x.xx.xx.', 'wooL': '..x..x.x..x..x.x', 'big': 'x.......x.....x.', 'shk': 'xoxoxoxoxoxoxoxo'}, .5); s.beat_(b + 4, 4, {'big': 'X..x..x.X..x..x.', 'wood': 'x.xx.xx.x.xx.xx.', 'stk': '..x.x.x...x.x.xx', 'tomL': '....x..x....x..x', 'snr': 'o.o.o.o.x.o.x.xx'}, .6); s.bass('bnS', b, 'Am Bb Am Bb', '1.18.1.5', .6, 45); s.bass('cbP', b, 'Am Bb Am Bb', '1...1...', .6, 28); s.arp('vcS', b, 'Am Bb Am Bb', '0 1 2 1 3 2 1 2', .4, 45, 4, ring=.25); s.arp('vlaS', b + 4, 'B C C#dim E7', '0 1 2 1 3 2 1 2', .46, 57, 4, ring=.25); s.arp('vlnS', b + 4, 'B C C#dim E7', '0 1 2 1 3 2 1 2', .46, 66, 4, ring=.25); s.bass('cbS', b + 4, 'B C C#dim E7', 'A.1.A.11', .62, 28, damp=1); s.bass('vcS', b + 4, 'B C C#dim E7', 'A.1.A.15', .62, 38, damp=1); s.pad('tb', b + 4, 'B C C#dim E7', .52, 45, 62, 3, sw='up'); s.pad('hn', b + 4, 'B C C#dim E7', .5, 52, 69, 2, sw='up'); s.line('clS', b, 'r:4 a4:1 g#4:1 a4:2 | r:4 bb4:1 a4:1 bb4:2 | r:4 c5:1 b4:1 c5:2 | r:4 d5:1 c#5:1 d5:2', .56); s.add('timR', s.T(b + 6), s.T(2), 40, .72, sw='up'); fill(s, b + 7, .74); s.hit('swl', b + 8, 0, .55, peak=1)
    b = 44; low(b, K, .68); drv(b, 8, .68); roll(b, K, .42); s.line(['tp', 'vln'], b, T, .84, trans=0, leg=.85); s.line(['vlnS', 'xyl', 'pic'], b, T, .55, trans=12, leg=.8); s.line('hn', b, 'e4:6 d4:2 | c4:4 e4:4 | f4:6 e4:2 | e4:4 g#4:4 | a4:6 g4:2 | e4:4 d4:4 | c4:4 b3:4 | a3:8', .76, leg=.97); s.pad('tb', b, K, .56, 40, 59, 3, sw='fp'); s.bass('tu', b, K, '1---1---', .56, 28); s.bass('tim', b, K, 'A.1.5.1.', .6, 40); s.hit('cym', b, 0, .85); s.hit('cym', b + 4, 0, .6)
    return s, 4, 48, dict(target=-14.2, comp=1.65, warm=0, air=2.)


def b_owl():
    """눈부엉이: 다단조. 차고 넓은 밤하늘"""
    s = Score(126, 4, 34); K = 'Cm Eb Bbsus4*.5 Bb*.5 Ab Ab Eb Fm*.5 G*.5 G'; OP = '4 2 3 2 5 2 4 2'
    def ost(b, n, v=.5, ch=None):
        for k in range(n): s.line('pno', b + k, 'c5:1 g4:1 ab4:1 g4:1 eb5:1 g4:1 d5:1 g4:1' if ch is None else ch, v * (1 if k % 2 == 0 else .88), leg=2.)
    def low(b, ch, v=.62): s.bass('vcS', b, ch, 'A1181181', v, 38, damp=1); s.bass('cbS', b, ch, 'A..1..1.', v, 28, damp=1); s.bass('cbT', b, ch, '1-------', v * .5, 28)
    def drv(b, n, v=.62):
        s.beat_(b, n, {'big': 'X.....x...x.x...', 'bd': 'X.........x.....', 'tomL': '...x..x..x..x.xx', 'stk': '........x.....x.', 'tomH': '......x.......x.', 'slb': 'x.......x.......'}, v)
        for k in range(3, n, 4): s.beat_(b + k, 1, {'tomH': '........x.x.x.xx', 'big': '..........X.X.X.', 'snr': '........ooxxxxXX'}, v)
    ost(0, 4, .42); s.hit('gong', 0, 0, .35); s.pad('vlnT', 0, 'Cm*4', .26, 72, 87, 2, sw='up'); s.line('glo', 0, 'g6:8 | r:4 eb6:4 | g6:8 | r:8', .3); s.hit('chm', 0, 0, .3); s.bass('cbT', 0, 'Cm*4', '1-------', .4, 28, sw='up'); s.add('timR', s.T(2), s.T(2), 48, .6, sw='up'); s.beat_(2, 1, {'big': 'x.......x...x...'}, .5); fill(s, 3, .62); s.hit('swl', 4, 0, .5, peak=1); s.line('fl', 3, 'r:4 g5:.5 ab5:.5 bb5:.5 b5:.5 c6:.5 d6:.5 eb6:.5 f6:.5', .5)
    V = 'c4:3 d4:1 eb4:4 | g4:6 f4:2 | eb4:3 f4:1 d4:4 | c4:8 | ab4:3 g4:1 eb4:4 | g4:6 bb4:2 | ab4:3 f4:1 d4:4 | g4:8'
    for r in (0, 1):
        b = 4 + r * 8; low(b, K); drv(b, 8, .58 + r * .04); s.arp('pno', b, K, OP, .46, 58, 2, ring=1.4); s.arp('harp', b, K, '0 2 3 4 5 4 3 2', .3, 48, 4, ring=.8); s.pad('vlaT', b, K, .30, 58, 74, 2, sw='arc'); s.line('hn', b, V, .74, leg=.99); s.bass('tim', b, K, 'A.....1.', .55, 41); s.hit('cym', b, 0, .5)
        if r: s.line(['vln', 'sv'], b, V, .70, trans=12, sw='arc'); s.line('tb', b, V, .52, sw='arc'); s.pad('vl2', b, K, .34, 65, 80, 2, sw='arc'); s.line('fl', b, 'r:4 g5:.5 c6:.5 d6:.5 eb6:.5 g6:2 | r:8 | r:4 bb5:.5 d6:.5 eb6:.5 f6:.5 bb6:2 | r:8 | r:4 ab5:.5 c6:.5 d6:.5 eb6:.5 ab6:2 | r:8 | r:4 b5:.5 d6:.5 f6:.5 g6:.5 b6:2 | r:8', .4)
    b = 20; Q = 'Cm Cm/Bb Fm Bb Ab Fm*.5 Eb*.5 Dm7b5*.5 G7*.5 G'; s.line('sv', b, 'eb5:6 d5:2 | c5:4 g5:4 | f5:6 eb5:2 | d5:8 | c5:6 eb5:2 | ab5:4 g5:4 | f5:3 eb5:1 d5:4 | g5:8', .62, sw='arc'); s.line('cl', b, 'g4:8 | eb4:8 | ab4:8 | f4:8 | eb4:8 | f4:4 eb4:4 | c4:4 b3:4 | d4:8', .36, sw='arc'); s.arp('pno', b, Q, '0 2 3 4 5 4 3 2', .40, 48, 2, ring=2.); s.pad('vlaT', b, Q, .22, 55, 72, 2, sw='arc'); s.pad('vlnT', b, Q, .16, 72, 88, 1, sw='arc'); s.bass('cbP', b, Q, '1.....5.', .5, 28); s.bass('vcP', b, Q, '..8...3.', .36, 41); s.line('glo', b, 'g6:4 eb6:4 | r:8 | c6:4 f6:4 | r:8 | eb6:4 ab6:4 | r:8 | f6:4 d6:4 | b5:8', .26); s.beat_(b, 8, {'big': 'x.........x.....', 'slb': 'x...x...x...x...', 'tomL': '......o.......o.'}, .42); s.add('timR', s.T(b + 6), s.T(2), 43, .72, sw='up'); s.beat_(b + 7, 1, {'big': 'x...x...x.x.xxXX', 'tomL': '..x...x...x...xx', 'snr': '........oooxxxXX'}, .62); s.hit('swl', b + 8, 0, .6, peak=1)
    b = 28; Z = 'Cm Eb Bbsus4*.5 Bb*.5 Ab Fm Cm Ab*.5 Fm*.5 G'; low(b, Z, .7); drv(b, 8, .7); s.beat_(b, 8, {'snr': '..o.x.o...o.x.oo', 'stk': '....x.......x..x'}, .6); W = 'c5:3 d5:1 eb5:4 | g5:6 f5:2 | eb5:3 f5:1 d5:4 | c5:6 eb5:2 | ab5:3 g5:1 f5:4 | g5:6 eb5:2 | c5:2 eb5:2 ab5:2 c6:2 | b5:8'; s.line(['tp', 'vln'], b, W, .86, leg=.99); s.line('vln', b, W, .6, trans=12, sw='arc'); s.line('hn', b, 'g4:3 a4:1 bb4:4 | bb4:6 ab4:2 | f4:3 g4:1 f4:4 | eb4:6 ab4:2 | f4:3 eb4:1 c4:4 | eb4:6 g4:2 | ab4:4 f4:4 | d4:4 g4:4'.replace('a4:1 bb4:4', 'bb4:1 g4:4', 1), .74, leg=.97); s.pad('tb', b, Z, .58, 41, 60, 3, sw='fp'); s.bass('tu', b, Z, '1---1---', .56, 28); s.arp('vlaS', b, Z, '0 1 2 3 2 1 2 1', .42, 57, 4, ring=.3); s.arp('pno', b, Z, OP, .5, 58, 2, ring=1.); s.bass('tim', b, Z, 'A.1.5.11', .62, 41); s.hit('cym', b, 0, .85); s.hit('cym', b + 4, 0, .6); s.hit('gong', b, 0, .3)
    # 날갯짓
    b = 36; ost(b, 2, .54); ost(b + 2, 1, .54, 'c5:1 ab4:1 bb4:1 ab4:1 eb5:1 ab4:1 c5:1 ab4:1'); ost(b + 3, 1, .54, 'b4:1 g4:1 ab4:1 g4:1 d5:1 g4:1 f5:1 g4:1'); s.beat_(b, 4, {'big': 'X...x...X...x.x.', 'tomL': '..x...x...x...xx', 'tomH': '......x.......x.', 'slb': 'x...x...x...x...'}, .56); s.bass('cbS', b, 'Cm*2 Ab G', 'A..1..1.', .6, 28, damp=1); s.bass('vcS', b, 'Cm*2 Ab G', 'A1181181', .56, 38, damp=1); s.pad('vlnT', b, 'Cm*2 Ab G', .36, 70, 87, 2, sw='up'); s.line('fl', b, 'c6:.5 d6:.5 eb6:.5 f6:.5 g6:4 r:2 | r:8 | ab5:.5 bb5:.5 c6:.5 d6:.5 eb6:4 r:2 | g5:.5 ab5:.5 bb5:.5 b5:.5 c6:.5 d6:.5 eb6:.5 f6:.5 g6:4', .5); s.line('hn', b, 'r:4 g4:4 | f4:4 eb4:4 | c4:4 eb4:4 | d4:8', .56, sw='arc'); s.add('timR', s.T(b + 3), s.T(1), 43, .6, sw='up'); s.hit('swl', b + 4, 0, .5, peak=1)
    return s, 4, 36, dict(target=-14.4, comp=1.65, warm=0, air=2.4)


def b_whale():
    """사계고래: 마단조로 시작해, 마지막에는 온 섬의 노래가 마장조로 울려 퍼진다"""
    s = Score(134, 4, 35); K = 'Em C Am G*.5 B*.5 Em C Am*.5 B*.5 Em'
    T = 'e4:2 b4:2 a4:1 g4:1 b4:2 | c5:2 b4:2 a4:2 g4:2 | a4:2 e5:2 d5:1 c5:1 e5:2 | d5:3 b4:3 f#4:2 | e5:2 g5:1 f#5:2 e5:1 b4:2 | c5:2 e5:1 d5:2 c5:1 g4:2 | a4:1 b4:1 c5:1 e5:1 d#5:2 f#5:2 | e5:4 b4:1 d5:1 e5:2'
    def low(b, ch, v=.62): s.bass('vcS', b, ch, 'AA5AB151', v, 38, damp=1); s.bass('cbS', b, ch, 'A1.1A1.1', v, 28, damp=1)
    def drv(b, n, v=.62):
        s.beat_(b, n, {'big': 'X..x....X.x.x...', 'bd': 'X.......X.......', 'stk': '....x..x....x.xx', 'tomL': '......x.....x..x', 'tomH': '..x.......x.....', 'snr': '....x.oo....x.xo', 'shk': 'x.x.x.x.x.x.x.x.'}, v)
        for k in range(3, n, 4): s.beat_(b + k, 1, {'tomL': '........xxx.x.x.', 'tomH': '.........x.xxxxx', 'big': '..........X.X.X.'}, v)
    # 바다처럼 부풀어 오른다
    s.hit('gong', 0, 0, .8); s.hit('bd', 0, 0, .9); s.bass('cb', 0, 'Em*4 Am B', '1---------------', .6, 28, sw='up'); s.pad('vlnT', 0, 'Em*2 C*2 Am B', .36, 71, 88, 2, sw='up'); s.pad('vlaT', 0, 'Em*2 C*2 Am B', .36, 57, 73, 2, sw='up'); s.line('hn', 0, 'e4:4 b4:4 | a4:2 g4:2 b4:4 | c5:4 g4:4 | e4:4 g4:4 | a4:4 c5:4 | b4:4 d#5:4', .72, sw='arc'); s.arp('harp', 0, 'Em*2 C*2 Am B', '0 2 3 4 5 6 7 6 5 4 3 2 1 2 3 4', .5, 40, 4); s.pad('tb', 2, 'C*2 Am B', .5, 43, 62, 3, sw='up'); s.bass('tu', 2, 'C*2 Am B', '1-------', .5, 28); s.beat_(3, 2, {'big': 'x.....x.x...x...', 'tomL': '....x.......x.x.'}, .54); fill(s, 5, .78); s.add('timR', s.T(4), s.T(2), 47, .8, sw='up'); s.hit('swl', 6, 0, .65, peak=1); s.hit('swl', 3, 0, .4, peak=1)
    for r in (0, 1):
        b = 6 + r * 8; low(b, K); drv(b, 8, .62 + r * .03); s.line(['vln', 'tp'] if r else ['vln', 'hn'], b, T, .76, trans=0, leg=.96); s.line('vl2', b, T, .56, trans=0 if r else 12, leg=.96); s.arp('vlaS', b, K, '0 1 2 3 2 1 2 1', .38, 57, 4, ring=.3); s.pad('tb', b, K, .48, 40, 59, 2, sw='fp'); s.pad('hn', b, K, .42, 52, 69, 2, sw='fp'); s.bass('tu', b, K, '1---5---', .46, 28); s.bass('tim', b, K, 'A...5.1.', .56, 40); s.hit('cym', b, 0, .75)
        if r: s.line(['fl', 'pic'], b, 'r:4 e6:1 g6:1 f#6:1 e6:1 | r:4 c6:1 e6:1 d6:1 c6:1 | r:4 e6:1 a6:1 g6:1 e6:1 | r:4 d6:1 f#6:1 b6:2 | r:4 e6:1 g6:1 f#6:1 e6:1 | r:4 c6:1 e6:1 g6:2 | r:4 f#6:1 d#6:1 b5:2 | e6:4 r:4', .42); s.line('hn', b, 'e4:4 g4:4 | g4:4 e4:4 | c4:4 e4:4 | d4:4 d#4:4 | b4:4 g4:4 | g4:4 c5:4 | a4:4 b4:4 | b4:8', .62, sw='arc')
    # 하늘의 노래 (사계가 바뀌는 자리)
    b = 22; Q = 'C D Em Bm C D G*.5 D/F#*.5 Em'; s.line(['vln', 'fl'], b, 'g5:4 e5:2 g5:2 | a5:6 f#5:2 | b5:4 g5:2 e5:2 | f#5:6 d5:2 | e5:4 g5:2 c6:2 | a5:4 f#5:2 a5:2 | b5:3 a5:1 a5:2 f#5:2 | g5:4 e5:4', .72, sw='arc'); s.line('vc', b, 'e4:4 c4:4 | d4:4 f#4:4 | g4:4 e4:4 | d4:4 b3:4 | c4:4 e4:4 | f#4:4 d4:4 | d4:4 d4:4 | b3:8', .56, sw='arc'); s.pad('hn', b, Q, .48, 52, 69, 3, sw='arc'); s.pad('vla', b, Q, .42, 55, 72, 2, sw='arc'); s.pad('vl2', b, Q, .40, 64, 79, 1, sw='arc'); s.arp('harp', b, Q, '0 2 3 4 5 6 5 4', .44, 45, 4, ring=1.); s.line('glo', b, 'g5:2 c6:2 e6:4 | r:8 | b5:2 e6:2 g6:4 | r:8 | e6:2 g6:2 c7:4 | r:8 | d6:4 a5:4 | b5:8', .3); s.bass('cb', b, Q, '1-------', .5, 28); s.bass('vcP', b, Q, '1.5.8.5.', .5, 38); s.beat_(b, 8, {'big': 'x.....x...x.....', 'tomL': '....o.....o.o...', 'shk': 'x.x.x.x.x.x.x.x.'}, .46); s.bass('tim', b, Q, 'A.......', .5, 40)
    b = 30; X = 'C D B/D# B7'; low(b, X, .58); s.pad('hn', b, X, .5, 54, 71, 3, sw='up'); s.pad('tb', b, X, .5, 43, 62, 3, sw='up'); s.pad('vlnT', b, X, .4, 71, 88, 2, sw='up'); s.arp('vlaS', b, X, '0 1 2 3 2 1 2 1', .4, 57, 4, ring=.3); s.line('vln', b, 'e5:8 | f#5:8 | f#5:4 a5:4 | b5:8', .62, sw='up'); s.beat_(b, 3, {'big': 'X..x....X.x.x...', 'tomL': '....x..x....x..x', 'snr': 'o.o.o.o.o.o.o.o.'}, .56); fill(s, b + 3, .82); s.add('timR', s.T(b + 1), s.T(3), 47, .85, sw='up'); s.hit('swl', b + 4, 0, .7, peak=1)
    # 온 섬의 노래, 마장조
    b = 34; M_ = 'E A G#m C#m*.5 B*.5 E A*.75 E/G#*.25 F#m*.5 B*.5 E'; low(b, M_, .68); drv(b, 8, .7); s.line(['vln', 'tp'], b, A1 + '|' + A2, .86, trans=4, leg=1.0); s.line('vl2', b, A1 + '|' + A2, .64, trans=16, sw='arc'); s.line('hn', b, C1 + '|' + C2, .78, trans=-8, sw='arc'); s.pad('tb', b, M_, .58, 40, 59, 3, sw='arc'); s.bass('tu', b, M_, '1---1---', .58, 28); s.arp('vlaS', b, M_, '0 1 2 3 2 1 2 1', .4, 57, 4, ring=.3); s.arp('harp', b, M_, '0 2 3 4 5 6 5 4', .46, 40, 4, ring=.8); s.line('glo', b, 'g5:4 e5:4 | c5:4 g5:4 | b5:4 d5:4 | c5:4 b5:4 | e5:4 d5:4 | c5:4 a4:2 e5:2 | f5:4 d5:4 | c5:8', .4, trans=16); s.bass('tim', b, M_, 'A...5.1.', .64, 40); s.hit('cym', b, 0, .95); s.hit('cym', b + 4, 0, .75); s.line(['fl', 'pic'], b + 4, A2, .46, trans=16)
    b = 42; Y = 'C D Em Em'; low(b, Y, .62); drv(b, 4, .6); s.pad('hn', b, Y, .56, 52, 69, 3, sw='fp'); s.pad('tb', b, Y, .56, 40, 60, 3, sw='fp'); s.bass('tu', b, Y, '1-------', .52, 28); s.pad('vlnT', b, Y, .36, 71, 88, 2, sw='up'); s.line(['vln', 'tp'], b, 'g5:4 e5:4 | a5:4 f#5:4 | b5:6 g5:2 | e5:8', .74, sw='arc'); s.add('timR', s.T(b + 2), s.T(2), 40, .72, sw='up'); s.hit('swl', b + 4, 0, .55, peak=1)
    return s, 6, 40, dict(target=-14., comp=1.7, warm=-.1, air=2.)


# ── 짧은 곡 ──
def win():
    """토벌 완료"""
    s = Score(120, 4, 41); s.line(['tp', 'hn'], 0, 'a4:1 a4:1 a4:1 b4:1 d5:2 e5:2 | f#5:3 e5:1 d5:1 e5:1 f#5:1 a5:1 | b5:3 a5:1 a5:4 | a5:8', .84, leg=.97); s.line('vln', 0, 'a5:1 a5:1 a5:1 b5:1 d6:2 e6:2 | f#6:3 e6:1 d6:1 e6:1 f#6:1 a6:1 | b6:3 a6:1 a6:4 | a6:8', .62, leg=.97); K = 'D*.5 G*.5 D*.5 Bm*.5 G*.5 A*.5 D'; s.pad('tb', 0, K, .66, 42, 60, 3); s.bass('tu', 0, K, '1---', .62, 31); s.bass('cb', 0, K, '1---', .6, 31); s.pad('vla', 0, K, .5, 54, 71, 2); s.arp('vlnS', 0, 'D*.5 G*.5 D*.5 Bm*.5 G*.5 A*.5 D*.5', '0 1 2 3 4 3 2 1', .4, 69, 4, ring=.3); s.pad('hn', 2, 'G*.5 A*.5 D', .7, 52, 69, 3); s.timp(0, 'd3:1 d3:1 d3:1 d3:1 g2:2 a2:2 | d3:2 a2:2 b2:4 | g2:2 g2:2 a2:1 a2:1 a2:1 a2:1 | d3:1 d3:1 d3:1 d3:1 d3:4', .7); s.add('timR', s.T(3, .5), 1.6, 50, .7, sw='down')
    for a, v in ((0, .7), (1, .7), (3, 1.)): s.hit('cym', a, 0, v); s.hit('bd', a, 0, .8)
    s.beat_(0, 3, {'snr': 'x.xxx.x.x.xxx.xx', 'big': 'X...x...X...x...'}, .6); s.hit('swl', 3, 0, .6, peak=1); s.line('glo', 3, 'd6:1 f#6:1 a6:1 d7:5', .5); s.arp('harp', 3, 'D*.5', '0 1 2 3 4 5 6 7', .6, 50, 4); s.hit('gong', 3, 0, .35); return s, 0, 4, dict(target=-14.5, comp=1.5, air=2.)


def nap():
    """포획 완료: 자장가"""
    s = Score(72, 3, 42); s.line('fl', 0, 'f#5:2 a5:1 d6:3 | c#6:2 b5:1 a5:3 | g5:2 f#5:1 e5:2 a5:1 | f#5:6', .56, trans=0, sw='arc'); s.line('cl', 0, 'd5:3 f#5:3 | e5:3 e5:3 | b4:3 c#5:3 | d5:6', .38, sw='arc'); K = 'D A/C# G*.5 A*.5 D'; s.arp('harp', 0, K, '0 2 3 4 3 2', .5, 45, 2, ring=2.); s.pad('vla', 0, K, .3, 54, 69, 2, sw='arc'); s.pad('vc', 0, K, .3, 38, 52, 1, sw='arc'); s.line('glo', 0, 'r:4 a6:2 | r:4 e6:2 | r:6 | d6:1 f#6:1 a6:4', .32); s.hit('chm', 3, 0, .3); return s, 0, 4, dict(target=-17., comp=1.3, warm=.5)


def fail():
    s = Score(76, 4, 43); K = 'Dm Bbmaj7*.5 Gm*.5 Asus4*.5 A*.5 Dm'.replace('Bbmaj7', 'Bb'); s.line(['vc', 'hn'], 0, 'a3:2 d4:2 f4:3 e4:1 | d4:4 bb3:4 | a3:4 c#4:4 | d4:8', .56, sw='arc'); s.pad('vla', 0, K, .4, 53, 70, 2, sw='arc'); s.pad('vl2', 0, K, .34, 62, 77, 1, sw='arc'); s.bass('cb', 0, K, '1-------', .45, 26); s.line('ob', 1, 'r:4 d5:2 f5:2 | e5:8 | d5:8', .42, sw='arc'); s.hit('gong', 0, 0, .25); s.add('timR', s.T(2), s.T(1), 45, .4, sw='arc'); s.hit('bd', 3, 0, .4); return s, 0, 4, dict(target=-17.5, comp=1.3, warm=.4)


ALL = {k: v for k, v in list(globals().items()) if callable(v) and k in ('village', 'title', 'c_spring', 'c_summer', 'c_autumn', 'c_winter', 'c_sky', 'b_snail', 'b_turtle', 'b_hedge', 'b_owl', 'b_whale', 'win', 'nap', 'fail')}


ONCE = {'win', 'nap', 'fail'}


def make(name, out):
    t = time.time(); s, intro, body, o = ALL[name](); n = len(s.E); one = name in ONCE
    if one: L, a, b = s.T(body) + 2.2, 0, 0
    else: L, a, b = loop(s, intro, body)
    x = render(s, L); x = x[:int((L + .3) * SR)]
    if one: k = int(2.2 * SR); x[-k:] *= np.linspace(1, 0, k)[:, None] ** 1.5
    x = master(x, **o)
    if not one: f = int(.06 * SR); i, j = int(round(a * SR)), int(round(b * SR)); w = np.linspace(0, 1, f)[:, None]; x[j - f:j] = x[j - f:j] * (1 - w) + x[i - f:i] * w # 되돌아가는 자리를 겹쳐 튀지 않게
    k = int(.02 * SR); x[:k] *= np.linspace(0, 1, k)[:, None]; save(x, f'{out}/{name}.mp3', 160); np.save(O.CACHE + name + '.npy', x.astype(np.float16)); print(f'{name}: 음 {n}개, {L:.1f}초, 되풀이 {a:.3f}~{b:.3f}, {lufs(x):.1f} LUFS, 꼭대기 {np.abs(x).max():.2f}, {os.path.getsize(f"{out}/{name}.mp3") / 1e6:.2f}MB, {time.time() - t:.0f}초', flush=True); return [round(a, 5), round(b, 5)]


if __name__ == '__main__':
    out = sys.argv[1]; names = sys.argv[2:] or list(ALL); f = out + '/music.json'; J = json.load(open(f)) if os.path.exists(f) else {}
    for n in names: J[n] = make(n, out)
    json.dump(J, open(f, 'w'), separators=(',', ':'))
