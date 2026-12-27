/* 조작: 마우스로 둘러보고 때리기, 자판, 손가락 */
import { G, UI, clamp } from './core.js';
const KEY = { KeyJ: 'atk', KeyK: 'sp', Space: 'roll', KeyL: 'roll', KeyE: 'act', KeyQ: 'item', KeyR: 'whet', KeyF: 'lock' };
export const isTouch = () => !!globalThis.matchMedia && matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches;
const typing = () => { const a = document.activeElement; return a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA'); };
export const In = {
  k: {}, buf: {}, hold: {}, dx: 0, dy: 0, ax: 0, ay: 0, lock: false, mouse: 0, touch: false, el: null, wh: 0,
  press(n) { if (!G.menu && !G.talk) this.buf[n] = 12; }, take(n) { if (this.buf[n] > 0) { this.buf[n] = 0; return true; } return false; }, has(n) { return this.buf[n] > 0; },
  down(n) { return !!this.hold[n] && !G.menu && !G.talk; }, tick() { for (const n in this.buf) if (this.buf[n] > 0) this.buf[n]--; if (this.mouse > 0) this.mouse--; },
  /* 오른쪽이 +x, 앞이 +y */
  move() { if (G.menu || G.talk) return [0, 0]; let x = this.ax, y = this.ay; const k = this.k; if (k.KeyA || k.ArrowLeft) x--; if (k.KeyD || k.ArrowRight) x++; if (k.KeyW || k.ArrowUp) y++; if (k.KeyS || k.ArrowDown) y--; const l = Math.hypot(x, y); return l > 1 ? [x / l, y / l] : [x, y]; },
  clear() { this.k = {}; this.hold = {}; this.buf = {}; this.ax = this.ay = 0; },
  /* 마우스를 화면에 붙잡아 끝없이 둘러볼 수 있게 한다. 안 되는 곳에서는 그냥 움직임만 읽는다 */
  grab(again) {
    if (this.lock || this.touch || !this.el?.requestPointerLock || G.menu || G.talk && G.talk !== 'cine') return;
    const ask = (o, no) => { try { this.el.requestPointerLock(o)?.catch?.(no); } catch { no(); } };
    /* Esc로 풀고 바로 돌아오면 브라우저가 잠깐 동안 다시 붙잡지 못하게 한다. 조금 뒤에 한 번 더 해 본다 */
    ask({ unadjustedMovement: true }, () => ask(undefined, () => { if (again) UI.unheld(); else setTimeout(() => this.grab(1), 1400); }));
  },
  free() { if (document.pointerLockElement) document.exitPointerLock(); },
  init(el) {
    this.el = el; const on = (t, n, f, o) => t.addEventListener(n, f, o);
    on(document, 'pointerlockchange', () => { const was = this.lock; this.lock = document.pointerLockElement === el; if (this.lock) this.can = 1; if (was && !this.lock) { this.hold = {}; UI.unlocked(); } });
    on(window, 'keydown', e => {
      if (typing()) { if (e.code === 'Escape') document.activeElement.blur(); return; } if (UI.key(e) === true) { e.preventDefault(); return; } if (e.ctrlKey || e.metaKey || e.altKey) return; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Tab', 'Quote', 'Slash'].includes(e.code)) e.preventDefault(); if (e.repeat) return;
      this.k[e.code] = 1; this.touch = false; const a = KEY[e.code]; if (e.code.startsWith('Shift')) this.hold.run = 1; if (a) { this.hold[a] = 1; this.press(a); if (a === 'atk' || a === 'sp') this.mouse = 0; }
      if (G.menu || G.talk || G.mode === 'title') return; if (e.code === 'KeyZ') UI.turn(-1); if (e.code === 'KeyX') UI.turn(1); if (/^Digit[1-6]$/.test(e.code)) UI.emote(+e.code[5] - 1);
    });
    on(window, 'keyup', e => { this.k[e.code] = 0; if (e.code.startsWith('Shift')) this.hold.run = 0; const a = KEY[e.code]; if (a) this.hold[a] = 0; });
    on(window, 'blur', () => this.clear()); on(el, 'contextmenu', e => e.preventDefault());
    on(el, 'mousedown', e => { this.touch = false; if (G.menu || G.talk) return; if (G.mode === 'field' || G.mode === 'village') { const was = this.lock; this.grab(); /* 풀려 있던 마우스를 다시 붙잡는 클릭으로는 휘두르지 않는다 */ if (!was && this.can && this.el.requestPointerLock) { e.preventDefault(); return; } } this.mouse = 240; const a = ['atk', 'lock', 'sp'][e.button]; if (a) { this.hold[a] = 1; this.press(a); } e.preventDefault(); });
    on(window, 'mouseup', e => { const a = ['atk', 'lock', 'sp'][e.button]; if (a) this.hold[a] = 0; });
    on(window, 'mousemove', e => { if (this.touch || G.menu || G.talk) return; const m = this.lock ? 1 : e.target === el ? .8 : 0; if (!m) return; this.dx += clamp(e.movementX, -240, 240) * m; this.dy += clamp(e.movementY, -240, 240) * m; if (this.lock) this.mouse = 240; });
    on(window, 'wheel', e => { if (G.menu || G.talk || G.mode !== 'field') return; const t = performance.now(); if (t - this.wh < 110 || Math.abs(e.deltaY) < 4) return; this.wh = t; UI.turn(e.deltaY > 0 ? 1 : -1); }, { passive: true });
  },
};
