'use strict';
/* 숫자 잠금: 깃허브 주소로 열 때만 네 자리 비밀번호를 묻는다. 맞게 누른 기기는 기억한다.
   화면 앞에 세운 문이라서, 공개 저장소에 있는 파일까지 숨겨 주지는 못한다. */
window.LOCK = (() => {
  const WANT = '5a9730f301f4fd33c567574f8ec4accdcdf3678b368f15bf331ed16c494dd5d6', SALT = 'sagyeseom-hunters', ITER = 600000, KEEP = 'sagye.door', MISS = 'sagye.door.miss';
  if (!/(^|\.)github\.io$/.test(location.hostname)) return Promise.resolve(true);
  const get = k => { try { return localStorage.getItem(k); } catch { return null; } }, put = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* 저장이 막힌 브라우저 */ } };
  if (get(KEEP) === WANT) return Promise.resolve(true);
  if (!(window.crypto && crypto.subtle) && location.protocol === 'http:') { location.protocol = 'https:'; return new Promise(() => { }); }
  const enc = s => new TextEncoder().encode(s), hash = async pin => { const k = await crypto.subtle.importKey('raw', enc(pin), 'PBKDF2', false, ['deriveBits']), b = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc(SALT), iterations: ITER }, k, 256); return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''); };
  return new Promise(open => {
    const css = document.createElement('style'), el = document.createElement('div'), ui = document.getElementById('ui'); el.id = 'door';
    css.textContent = `
#door { position: fixed; inset: 0; z-index: 99; display: grid; place-items: center; overflow: auto; padding: 16px; font: 16px/1.5 Galmuri11, sans-serif; color: #2b1d33; background: radial-gradient(circle at 50% 120%, #7a4f9e 0, #3d3787 38%, #2b2a6e 62%, #1d1c50 100%); }
#door form { width: min(320px, 100%); padding: 22px 20px 18px; background: #f4f8ee; text-align: center; box-shadow: 0 -4px 0 #2b1d33, 0 4px 0 #2b1d33, -4px 0 0 #2b1d33, 4px 0 0 #2b1d33, inset 0 -4px 0 #d3dcc8, 0 14px 0 4px #0003; }
#door h1 { font: 24px/1.3 Galmuri14, Galmuri11, sans-serif; }
#door p { min-height: 3em; margin: 6px 0 10px; display: grid; place-items: center; color: #5f5670; }
#door p.bad { color: #b8323f; }
#door .slots { display: flex; justify-content: center; gap: 12px; margin-bottom: 18px; }
#door .slots i { width: 40px; height: 40px; background: #fff; box-shadow: 0 -4px 0 #2b1d33, 0 4px 0 #2b1d33, -4px 0 0 #2b1d33, 4px 0 0 #2b1d33; }
#door .slots i.on:nth-child(1) { background: #f5a3bf; } #door .slots i.on:nth-child(2) { background: #55c2a2; } #door .slots i.on:nth-child(3) { background: #f0913a; } #door .slots i.on:nth-child(4) { background: #8fc7ee; }
#door .keys { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; }
#door .keys button { min-height: 48px; font: 20px/1 Galmuri14, Galmuri11, sans-serif; background: #fff; box-shadow: 0 -4px 0 #2b1d33, 0 4px 0 #2b1d33, -4px 0 0 #2b1d33, 4px 0 0 #2b1d33, inset 0 -4px 0 #d9d3e3; touch-action: manipulation; }
#door .keys button:hover:not(:disabled) { background: #fff6d8; } #door .keys button:active:not(:disabled) { background: #ffe39a; box-shadow: 0 -4px 0 #2b1d33, 0 4px 0 #2b1d33, -4px 0 0 #2b1d33, 4px 0 0 #2b1d33; }
#door .keys button:disabled { color: #6d6878; background: #e4e2ea; cursor: default; } #door .keys .del { font-size: 16px; } #door .keys :nth-child(10) { grid-column: 2; }
#door label { display: inline-flex; align-items: center; gap: 8px; margin-top: 18px; min-height: 28px; cursor: pointer; } #door input { width: 20px; height: 20px; accent-color: #2c7a3c; }
#door :focus-visible { outline: 4px solid #ff8a1f; outline-offset: 4px; }
@media (max-height: 520px) { #door form { padding-block: 12px; } #door .keys { gap: 10px; } #door .keys button { min-height: 36px; } #door .slots { margin-bottom: 12px; } #door .slots i { height: 26px; } #door p { min-height: 1.5em; margin: 2px 0 8px; } #door label { margin-top: 10px; } }
@media (prefers-reduced-motion: no-preference) { #door .no { animation: doorno .32s steps(6); } @keyframes doorno { 20%, 60% { transform: translateX(-8px); } 40%, 80% { transform: translateX(8px); } } }`;
    el.innerHTML = `<form role="dialog" aria-modal="true" aria-labelledby="door-t"><h1 id="door-t">사계섬 사냥단</h1><p role="status"></p><div class="slots" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(n => `<button type="button" data-n="${n}">${n}</button>`).join('')}<button type="button" class="del" aria-label="한 글자 지우기">지우기</button></div><label><input type="checkbox" checked>이 기기에서는 다시 묻지 않기</label></form>`;
    const msg = el.querySelector('p'), slots = el.querySelector('.slots'), keys = [...el.querySelectorAll('.keys button')], ask = '비밀번호 네 자리를 눌러 주세요'; let pin = '', busy = false, timer = 0;
    const say = (t, bad) => { msg.textContent = t; msg.className = bad ? 'bad' : ''; }, draw = () => [...slots.children].forEach((s, i) => { s.className = i < pin.length ? 'on' : ''; }), off = v => keys.forEach(k => { k.disabled = v; });
    const miss = () => { try { return JSON.parse(get(MISS)) || { n: 0, to: 0 }; } catch { return { n: 0, to: 0 }; } };
    const rest = () => { const s = Math.ceil((miss().to - Date.now()) / 1000); if (s <= 0) return false; clearInterval(timer); off(true); const tick = () => { const s = Math.ceil((miss().to - Date.now()) / 1000); if (s > 0) return say(`여러 번 틀려서 잠깐 쉬어요. ${s > 60 ? Math.ceil(s / 60) + '분' : s + '초'} 뒤에 다시 눌러 주세요`, true); clearInterval(timer); off(false); say(ask); }; tick(); timer = setInterval(tick, 500); return true; };
    const add = async n => {
      if (busy || pin.length > 3 || keys[0].disabled) return; pin += n; draw(); if (pin.length < 4) { if (pin.length === 1) say(ask); return; }
      busy = true; say('확인하는 중이에요'); let ok = false; try { ok = await hash(pin) === WANT; } catch { busy = false; pin = ''; draw(); return say('이 브라우저에서는 열 수 없어요. 크롬이나 엣지로 열어 주세요', true); }
      busy = false; if (ok) { put(MISS, null); if (el.querySelector('input').checked) put(KEEP, WANT); removeEventListener('keydown', key, true); clearInterval(timer); el.remove(); css.remove(); if (ui) ui.inert = false; return open(true); }
      const m = miss(); m.n++; if (m.n % 5 === 0) m.to = Date.now() + Math.min(600, 30 * 2 ** (m.n / 5 - 1)) * 1000; put(MISS, JSON.stringify(m)); pin = ''; draw(); slots.classList.remove('no'); void slots.offsetWidth; slots.classList.add('no'); if (!rest()) say('번호가 달라요. 다시 눌러 주세요', true);
    }, back = () => { if (!busy) { pin = pin.slice(0, -1); draw(); } };
    const key = e => { if (e.ctrlKey || e.metaKey || e.altKey) return; if (/^\d$/.test(e.key)) { e.preventDefault(); if (!e.repeat) add(e.key); } else if (e.key === 'Backspace') { e.preventDefault(); back(); } e.stopImmediatePropagation(); };
    el.querySelector('form').addEventListener('submit', e => e.preventDefault()); el.addEventListener('click', e => { const b = e.target.closest('.keys button'); if (b && !b.disabled) b.dataset.n ? add(b.dataset.n) : back(); }); addEventListener('keydown', key, true);
    if (ui) ui.inert = true; document.head.append(css); document.body.append(el); say(ask); rest();
  });
})();
