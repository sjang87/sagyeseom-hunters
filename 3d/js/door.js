/* 숫자 잠금: 깃허브 주소로 열 때만 네 자리 비밀번호를 묻는다. 맞게 누른 기기는 기억하고, 도트판과 같은 열쇠를 쓴다.
   화면 앞에 세운 문이라서, 공개 저장소에 있는 파일까지 숨겨 주지는 못한다. */
const WANT = '5a9730f301f4fd33c567574f8ec4accdcdf3678b368f15bf331ed16c494dd5d6', SALT = 'sagyeseom-hunters', ITER = 600000, KEEP = 'sagye.door', MISS = 'sagye.door.miss';
const get = k => { try { return localStorage.getItem(k); } catch { return null; } }, put = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* 저장이 막힌 브라우저 */ } };
const enc = s => new TextEncoder().encode(s), hash = async pin => { const k = await crypto.subtle.importKey('raw', enc(pin), 'PBKDF2', false, ['deriveBits']), b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc(SALT), iterations: ITER }, k, 256); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); };
/* 네 자리를 누를 때마다 봄, 여름, 가을, 겨울 꽃잎이 한 장씩 켜진다 */
const PET = 'M0-1.600C-4.600-4.200-5.400-9.200 0-13.400 5.400-9.200 4.600-4.200 0-1.600Z', COL = ['#ffb4cd', '#8fe0c0', '#ffb067', '#bcdcff'];
const CSS = `
#door { position: fixed; inset: 0; z-index: 60; display: grid; place-items: center; overflow: auto; padding: 1.2em; background: radial-gradient(120% 90% at 50% 0, #27323f 0, #131a22 46%, #0a0e13 100%); }
#door form { width: min(21em, 100%); display: grid; justify-items: center; gap: .7em; text-align: center; }
#door h1 { font: 700 2em/1.2 Ham, Pre, serif; letter-spacing: .02em; }
#door svg { width: 6.6em; height: 6.6em; overflow: visible; }
#door path { fill: rgba(244, 239, 228, .10); stroke: rgba(244, 239, 228, .42); stroke-width: .35; transition: fill .25s, stroke .25s, filter .25s; }
#door path.on { fill: var(--c); stroke: #fff; filter: drop-shadow(0 0 2.2px var(--c)); }
#door p { min-height: 3em; display: grid; place-items: center; color: var(--iv2); }
#door p.bad { color: var(--bad); }
#door .keys { display: grid; grid-template-columns: repeat(3, 1fr); gap: .55em; width: 100%; }
#door .keys button { min-height: 2.9em; font-weight: 700; font-size: 1.16em; border: 1px solid var(--hl); background: linear-gradient(rgba(255, 255, 255, .12), rgba(255, 255, 255, .05)); border-radius: .3em; touch-action: manipulation; transition: background .15s, border-color .15s; }
#door .keys button:hover:not(:disabled) { background: rgba(233, 194, 122, .22); border-color: var(--gold); }
#door .keys button:active:not(:disabled) { background: rgba(233, 194, 122, .42); }
#door .keys button:disabled { opacity: .4; cursor: default; }
#door .keys .del { font-size: .95em; } #door .keys :nth-child(10) { grid-column: 2; }
#door label { display: inline-flex; align-items: center; gap: .55em; min-height: 2.2em; color: var(--iv2); cursor: pointer; } #door input { width: 1.25em; height: 1.25em; accent-color: var(--gold); }
#door :focus-visible { outline: 2px solid var(--gold); outline-offset: 2px; }
@media (max-height: 560px) { #door svg { width: 3.4em; height: 3.4em; } #door p { min-height: 1.6em; } #door form { gap: .35em; } #door .keys button { min-height: 2.1em; } }
@media (prefers-reduced-motion: no-preference) { #door .no { animation: doorno .32s; } @keyframes doorno { 20%, 60% { transform: translateX(-.5em); } 40%, 80% { transform: translateX(.5em); } } }`;
export function door() {
  if (!/(^|\.)github\.io$/.test(location.hostname) || get(KEEP) === WANT) return Promise.resolve(true);
  if (!(window.crypto && crypto.subtle) && location.protocol === 'http:') { location.protocol = 'https:'; return new Promise(() => { }); }
  return new Promise(open => {
    const css = document.createElement('style'), el = document.createElement('div'); el.id = 'door'; css.textContent = CSS;
    el.innerHTML = `<form role="dialog" aria-modal="true" aria-labelledby="door-t"><svg viewBox="-14 -14 28 28" aria-hidden="true">${COL.map((c, i) => `<path d="${PET}" transform="rotate(${i * 90})" style="--c:${c}"/>`).join('')}</svg><h1 id="door-t">사계섬 사냥단</h1><p role="status"></p><div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(n => `<button type="button" data-n="${n}">${n}</button>`).join('')}<button type="button" class="del" aria-label="한 글자 지우기">지우기</button></div><label><input type="checkbox" checked>이 기기에서는 다시 묻지 않기</label></form>`;
    const msg = el.querySelector('p'), pet = [...el.querySelectorAll('path')], svg = el.querySelector('svg'), keys = [...el.querySelectorAll('.keys button')], ask = '비밀번호 네 자리를 눌러 주세요'; let pin = '', busy = false, timer = 0;
    const say = (t, bad) => { msg.textContent = t; msg.className = bad ? 'bad' : ''; }, draw = () => pet.forEach((s, i) => s.classList.toggle('on', i < pin.length)), off = v => keys.forEach(k => { k.disabled = v; });
    const miss = () => { try { return JSON.parse(get(MISS)) || { n: 0, to: 0 }; } catch { return { n: 0, to: 0 }; } }, left = () => Math.ceil((miss().to - Date.now()) / 1000);
    const rest = () => { if (left() <= 0) return false; clearInterval(timer); off(true); const tick = () => { const s = left(); if (s > 0) return say(`여러 번 틀려서 잠깐 쉬어요. ${s > 60 ? Math.ceil(s / 60) + '분' : s + '초'} 뒤에 다시 눌러 주세요`, true); clearInterval(timer); off(false); say(ask); }; tick(); timer = setInterval(tick, 500); return true; };
    const add = async n => {
      if (busy || pin.length > 3 || keys[0].disabled) return; pin += n; draw(); if (pin.length < 4) { if (pin.length === 1) say(ask); return; }
      busy = true; say('확인하는 중이에요'); let ok = false; try { ok = await hash(pin) === WANT; } catch { busy = false; pin = ''; draw(); say('이 브라우저에서는 열 수 없어요. 크롬이나 엣지로 열어 주세요', true); return; }
      busy = false; if (ok) { put(MISS, null); if (el.querySelector('input').checked) put(KEEP, WANT); removeEventListener('keydown', key, true); clearInterval(timer); el.remove(); css.remove(); open(true); return; }
      const m = miss(); m.n++; if (m.n % 5 === 0) m.to = Date.now() + Math.min(600, 30 * 2 ** (m.n / 5 - 1)) * 1000; put(MISS, JSON.stringify(m)); pin = ''; draw(); svg.classList.remove('no'); void svg.getBoundingClientRect(); svg.classList.add('no'); if (!rest()) say('번호가 달라요. 다시 눌러 주세요', true);
    }, back = () => { if (!busy) { pin = pin.slice(0, -1); draw(); } };
    const key = e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (/^\d$/.test(e.key)) { e.preventDefault(); if (!e.repeat) add(e.key); } else if (e.key === 'Backspace') { e.preventDefault(); back(); } e.stopImmediatePropagation(); };
    el.querySelector('form').addEventListener('submit', e => e.preventDefault()); el.addEventListener('click', e => { const b = e.target.closest('.keys button'); if (b && !b.disabled) b.dataset.n ? add(b.dataset.n) : back(); }); addEventListener('keydown', key, true); document.head.append(css); document.body.append(el); say(ask); rest();
  });
}
