'use strict';
/* 소리: 효과음과 음악을 모두 코드로 만든다. 곡은 이 게임을 위해 새로 지었다. */
const NOTE = (() => { const n = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 }; return t => { const m = /^([a-g])(#?)(\d)$/.exec(t); return m ? 440 * 2 ** ((n[m[1]] + (m[2] ? 1 : 0) + (+m[3] + 1) * 12 - 69) / 12) : 0; }; })();
const SONG = {
  village: {
    bpm: 104, lead: ['g4 c5 e5 - d5 c5 a4 -', 'f4 a4 c5 - b4 a4 g4 -', 'e4 g4 b4 c5 d5 - b4 -', 'a4 - g4 - . . . .', 'g4 c5 e5 g5 f5 e5 d5 -', 'c5 d5 f5 a5 g5 - e5 -', 'd5 c5 a4 c5 d5 f5 e5 d5', 'c5 - - - . . g4 .'],
    bass: ['c3 . g3 . c3 . e3 .', 'f2 . c3 . f2 . a2 .', 'e3 . b2 . e3 . g2 .', 'a2 . e3 . g2 . b2 .', 'c3 . g3 . c3 . e3 .', 'f2 . c3 . f2 . a2 .', 'd3 . a2 . g2 . b2 .', 'c3 . g2 . c3 . . .'],
    arp: ['e4 g4 c5 g4', 'f4 a4 c5 a4', 'e4 g4 b4 g4', 'e4 a4 d4 g4', 'e4 g4 c5 g4', 'f4 a4 c5 a4', 'f4 a4 d4 g4', 'e4 g4 c5 g4'], drum: 'k . h . s . h .', dv: .25,
  },
  calm: {
    bpm: 88, lead: ['d5 - - a4 - - f4 -', 'g4 - a4 - c5 - - -', 'e5 - d5 - - a4 c5 -', 'd5 - - - . . . .', 'f5 - - e5 - d5 a4 -', 'c5 - d5 - g4 - - -', 'a4 - c5 e5 - d5 b4 -', 'd5 - - - . . . .'],
    bass: ['d3 . . . a2 . . .', 'g2 . . . c3 . . .', 'a2 . . . e3 . . .', 'd3 . . . . . . .', 'f2 . . . c3 . . .', 'c3 . . . g2 . . .', 'a2 . . . g2 . . .', 'd3 . . . . . . .'],
    arp: ['d4 f4 a4 f4', 'd4 g4 b4 g4', 'e4 a4 c5 a4', 'd4 f4 a4 d5', 'f4 a4 c5 a4', 'e4 g4 c5 g4', 'e4 a4 d4 g4', 'd4 f4 a4 f4'], drum: '. . . . . . . .', dv: .1,
  },
  hunt: {
    bpm: 152, lead: ['a4 . a4 c5 . b4 a4 e4', 'f4 . f4 a4 . g4 f4 e4', 'd4 . f4 a4 . d5 c5 a4', 'b4 - - g#4 - - e4 -', 'a4 . e5 d5 . c5 b4 a4', 'c5 . g5 f5 . e5 d5 c5', 'f5 e5 d5 c5 d5 - b4 -', 'a4 - - - e4 g#4 a4 .'],
    bass: ['a2 a2 a3 a2 a2 a2 g3 a2', 'f2 f2 f3 f2 f2 f2 e3 f2', 'd2 d2 d3 d2 d2 d2 c3 d2', 'e2 e2 e3 e2 e2 g#2 b2 e3', 'a2 a2 a3 a2 a2 a2 g3 a2', 'c3 c3 c4 c3 f2 f2 f3 f2', 'd2 d2 d3 d2 e2 e2 e3 e2', 'a2 a2 a3 a2 e2 g#2 a2 .'],
    arp: ['a4 c5 e5 c5', 'a4 c5 f5 c5', 'a4 d5 f5 d5', 'g#4 b4 e5 b4', 'a4 c5 e5 c5', 'c5 e5 g5 e5', 'a4 d5 g#4 b4', 'a4 c5 e5 a5'], drum: 'k h s h k k s h', dv: .8,
  },
  whale: {
    bpm: 138, lead: ['e4 - b4 - a4 g4 b4 -', 'c5 - b4 - a4 - g4 -', 'a4 - e5 - d5 c5 e5 -', 'd5 - - b4 - - g4 -', 'e5 - g5 f#5 - e5 b4 -', 'c5 - e5 d5 - c5 g4 -', 'a4 b4 c5 e5 d5 - f#5 -', 'e5 - - - b4 d5 e5 .'],
    bass: ['e2 e2 b2 e2 e3 e2 b2 e2', 'c3 c3 g2 c3 c2 c3 g2 c3', 'a2 a2 e2 a2 a3 a2 e2 a2', 'g2 g2 d3 g2 b2 b2 f#2 b2', 'e2 e2 b2 e2 e3 e2 b2 e2', 'c3 c3 g2 c3 c2 c3 g2 c3', 'a2 a2 e2 a2 b2 b2 f#2 b2', 'e2 e2 b2 e2 e3 d3 b2 .'],
    arp: ['e4 g4 b4 g4', 'e4 g4 c5 g4', 'e4 a4 c5 a4', 'd4 g4 d#4 f#4', 'e5 g4 b4 g4', 'e4 g4 c5 e5', 'e4 a4 d#4 f#4', 'e4 g4 b4 e5'], drum: 'k . s h k k s .', dv: .8,
  },
};
const Snd = {
  c: null, song: '', next: 0, step: 0, bgm: .5, sfx: .8, last: {},
  init() {
    if (this.c) { if (this.c.state === 'suspended') this.c.resume().catch(() => { }); return; }
    try {
      const c = this.c = new (window.AudioContext || window.webkitAudioContext)(); this.out = c.createDynamicsCompressor(); this.out.connect(c.destination);
      this.mg = c.createGain(); this.sg = c.createGain(); this.mg.connect(this.out); this.sg.connect(this.out); this.set();
      const n = this.nb = c.createBuffer(1, c.sampleRate, c.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      setInterval(() => this.tick(), 60);
    } catch { this.c = null; }
  },
  set() { if (this.c) { this.mg.gain.value = this.bgm * .34; this.sg.gain.value = this.sfx * .75; } },
  tone(f0, f1, d, type = 'square', v = .2, at = 0, bus) {
    const c = this.c; if (!c) return; const t = Math.max(c.currentTime, at || c.currentTime), o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + d);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .006); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g); g.connect(bus || this.sg); o.start(t); o.stop(t + d + .02);
  },
  noise(d, f, v = .2, type = 'bandpass', at = 0, f1 = f, bus) {
    const c = this.c; if (!c) return; const t = Math.max(c.currentTime, at || c.currentTime), s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; b.type = type; b.frequency.setValueAtTime(f, t); if (f1 !== f) b.frequency.exponentialRampToValueAtTime(f1, t + d);
    g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); s.connect(b); b.connect(g); g.connect(bus || this.sg); s.start(t, Math.random() * .5); s.stop(t + d + .02);
  },
  play(n) {
    if (!this.c) return; const now = this.c.currentTime; if (now - (this.last[n] || 0) < .035) return; this.last[n] = now; const T = this.tone.bind(this), N = this.noise.bind(this), t = now;
    ({
      swing: () => N(.13, 900, .22, 'bandpass', 0, 2600), heavy: () => { N(.24, 400, .34, 'bandpass', 0, 1500); T(150, 70, .18, 'triangle', .2); },
      cut: () => { N(.09, 3800, .34, 'highpass'); T(520, 160, .09, 'square', .13); }, blunt: () => { T(170, 48, .17, 'triangle', .6); N(.08, 700, .36, 'lowpass'); }, pierce: () => { T(900, 320, .07, 'square', .12); N(.05, 3000, .22, 'highpass'); },
      big: () => { T(130, 34, .4, 'triangle', .8); N(.26, 520, .5, 'lowpass'); T(620, 150, .12, 'square', .12); }, ting: () => { T(2100, 1500, .13, 'square', .13); T(3100, 2600, .1, 'triangle', .1); },
      crit: () => { T(1200, 1800, .07, 'square', .1); T(1800, 2700, .09, 'square', .08, t + .05); }, roll: () => N(.17, 500, .2, 'bandpass', 0, 1100), step: () => N(.03, 700, .03, 'lowpass'),
      hurt: () => { T(330, 110, .2, 'square', .26); N(.12, 500, .3, 'lowpass'); }, guard: () => { T(640, 420, .1, 'triangle', .4); N(.07, 2200, .24); }, parry: () => { [1318, 1760, 2637].forEach((f, i) => T(f, f, .16, 'square', .14, t + i * .035)); N(.1, 5000, .3, 'highpass'); },
      dodge: () => [988, 1480, 1976].forEach((f, i) => T(f, f * 1.02, .14, 'triangle', .26, t + i * .045)), charge1: () => T(440, 660, .1, 'square', .12), charge2: () => T(587, 880, .12, 'square', .14), charge3: () => { T(784, 1175, .16, 'square', .16); T(1175, 1568, .16, 'triangle', .2, t + .06); },
      draw: () => N(.12, 1500, .08, 'bandpass', 0, 2200), shoot: () => { N(.1, 2600, .22, 'highpass'); T(720, 260, .08, 'triangle', .2); }, drink: () => [420, 520, 460, 600].forEach((f, i) => T(f, f * 1.3, .06, 'sine', .26, t + i * .08)), heal: () => [659, 784, 1047].forEach((f, i) => T(f, f, .16, 'triangle', .22, t + i * .07)),
      whet: () => N(.13, 4600, .16, 'bandpass', 0, 6800), sharp: () => { T(1760, 1760, .2, 'triangle', .22); T(2637, 2637, .3, 'triangle', .16, t + .07); }, pick: () => { T(784, 784, .06, 'square', .11); T(1175, 1175, .1, 'square', .11, t + .06); }, mine: () => { T(1400, 700, .06, 'square', .14); N(.06, 3000, .2); }, coin: () => { T(1319, 1319, .06, 'square', .12); T(1760, 1760, .18, 'square', .12, t + .06); },
      carve: () => { N(.07, 1500, .2, 'bandpass', 0, 3400); T(620, 880, .05, 'triangle', .14); },
      break: () => { N(.4, 5200, .5, 'highpass', 0, 1800); [2093, 1568, 2637, 1319].forEach((f, i) => T(f, f * .7, .18, 'triangle', .24, t + i * .04)); T(120, 40, .4, 'triangle', .6); }, cutoff: () => { N(.2, 4200, .5, 'highpass'); T(880, 90, .4, 'square', .24); }, boom: () => { T(110, 26, .7, 'triangle', 1); N(.6, 900, .8, 'lowpass', 0, 120); },
      roar: () => { T(190, 70, .95, 'sawtooth', .34); T(143, 60, 1, 'square', .2); N(.95, 420, .5, 'bandpass', 0, 160); }, growl: () => T(120, 74, .35, 'sawtooth', .18), land: () => { T(92, 32, .32, 'triangle', .8); N(.2, 320, .4, 'lowpass'); }, whoosh: () => N(.4, 300, .4, 'bandpass', 0, 1500), spit: () => { T(300, 720, .1, 'square', .15); N(.08, 1200, .14); },
      pop: () => { T(500, 1100, .07, 'square', .2); N(.06, 1700, .3); }, jet: () => N(.5, 1300, .24, 'bandpass', 0, 900), ice: () => [2349, 2794, 3136].forEach((f, i) => T(f, f * .9, .12, 'triangle', .13, t + i * .04)), zap: () => { for (let i = 0; i < 5; i++) T(rnd(500, 1900), 200, .06, 'sawtooth', .12, t + i * .05); }, trap: () => { N(.2, 900, .4); T(220, 90, .3, 'square', .26); }, bell: () => [1047, 1319, 1568].forEach((f, i) => T(f, f, .5, 'sine', .22, t + i * .09)),
      sleep: () => [784, 659, 523].forEach((f, i) => T(f, f * .97, .4, 'sine', .22, t + i * .18)), flash: () => { T(2000, 4000, .25, 'square', .12); N(.3, 7000, .3, 'highpass'); }, stun: () => [1568, 1976, 1568, 1976].forEach((f, i) => T(f, f, .09, 'square', .1, t + i * .1)), ride: () => [523, 659, 784, 1047].forEach((f, i) => T(f, f, .1, 'square', .16, t + i * .06)),
      ui: () => T(880, 880, .04, 'square', .08), ok: () => { T(659, 659, .06, 'square', .11); T(988, 988, .12, 'square', .11, t + .06); }, no: () => { T(220, 196, .14, 'square', .14); }, talk: () => T(rnd(420, 560), 440, .035, 'square', .06), gem: () => [1319, 1760, 2093, 2637].forEach((f, i) => T(f, f, .22, 'triangle', .18, t + i * .06)), forge: () => [0, .16, .32].forEach(d => { T(1900, 1250, .1, 'square', .16, t + d); N(.05, 3600, .26, 'highpass', t + d); }), hi: () => [880, 1175].forEach((f, i) => T(f, f, .1, 'triangle', .2, t + i * .08)),
      warn: () => [740, 740].forEach((f, i) => T(f, f, .08, 'square', .12, t + i * .13)), faint: () => [440, 392, 349, 262].forEach((f, i) => T(f, f * .98, .26, 'triangle', .3, t + i * .2)), win: () => { ['g4', 'c5', 'd5', 'e5', 'g5', 'f5', 'g5', 'a5', 'b5', 'c6'].forEach((k, i) => { const f = NOTE(k), d = [0, .12, .24, .36, .5, .78, .88, .98, 1.08, 1.2][i]; T(f, f, i > 8 ? .9 : .22, 'square', .17, t + d); T(f / 2, f / 2, i > 8 ? .9 : .22, 'triangle', .3, t + d); }); }, dying: () => { T(300, 60, 1.25, 'sawtooth', .3); T(226, 46, 1.3, 'square', .16); N(1.1, 700, .36, 'bandpass', 0, 140); }, fall: () => { T(98, 24, .6, 'triangle', 1); T(62, 20, .7, 'sine', .7); N(.36, 300, .7, 'lowpass', 0, 80); N(.5, 1500, .1, 'bandpass', t + .06, 500); },
      catch: () => { N(.2, 900, .3); [784, 988, 1175, 1568].forEach((f, i) => T(f, f, .24, 'triangle', .32, t + .05 + i * .08)); [784, 659, 523].forEach((f, i) => T(f, f * .97, .4, 'sine', .2, t + .5 + i * .18)); }, whale: () => { T(230, 520, 1.1, 'sine', .4); T(345, 690, 1.2, 'sine', .22, t + .1); }, }[n] || (() => { }))();
  },
  music(n) { if (this.song !== n) { this.song = n; this.step = 0; this.next = this.c ? this.c.currentTime + .15 : 0; } },
  tick() {
    const c = this.c, s = SONG[this.song]; if (!c || !s || c.state !== 'running') return; const sp = 60 / s.bpm / 2; if (this.next < c.currentTime - .5) this.next = c.currentTime + .05;
    while (this.next < c.currentTime + .22) {
      const bar = (this.step >> 3) % s.lead.length, i = this.step & 7, t = this.next, lead = s.lead[bar].split(' '), bass = s.bass[bar].split(' '), hold = (a, k) => { let n = 1; while (a[k + n] === '-') n++; return n; };
      if (this.bgm > 0) {
        const f = NOTE(lead[i]); if (f) { const d = hold(lead, i) * sp; this.tone(f, f, d * 1.05, 'square', .2, t, this.mg); this.tone(f * 1.004, f * 1.004, d, 'triangle', .22, t, this.mg); }
        const b = NOTE(bass[i]); if (b) this.tone(b, b, sp * 1.5, 'triangle', .62, t, this.mg); const a = s.arp[bar].split(' '); if (this.step % 2 === 0 || s.bpm > 120) { const q = NOTE(a[(s.bpm > 120 ? i : i >> 1) % 4]); this.tone(q, q, sp * .8, 'sine', .2, t, this.mg); }
        const d = s.drum.split(' ')[i]; if (d === 'k') this.tone(140, 40, .14, 'triangle', .9 * s.dv, t, this.mg); if (d === 's') this.noise(.11, 1800, .5 * s.dv, 'highpass', t, 1800, this.mg); if (d === 'h') this.noise(.035, 7000, .26 * s.dv, 'highpass', t, 7000, this.mg);
      }
      this.step++; this.next += sp;
    }
  },
};
