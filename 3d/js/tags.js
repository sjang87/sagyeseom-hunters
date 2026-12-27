/* 머리 위에 뜨는 것: 친구의 이름과 인사말 풍선. 화면 위 글자로 그려서 멀리서도 또렷하다 */
import { G, UI, V, clamp, smooth } from './core.js'; import { esc } from './ui.js';
const L = new Map(), p = V(), o = {}, HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21S3 15.2 3 8.9C3 5.8 5.3 3.8 7.8 3.8c1.8 0 3.3 1 4.2 2.6.9-1.6 2.4-2.6 4.2-2.6C18.7 3.8 21 5.8 21 8.9 21 15.2 12 21 12 21z"/></svg>';
UI.tags = () => {
  const box = document.getElementById('words'), h = G.me; if (!box || !G.cam) return; const on = (G.mode === 'field' || G.mode === 'village' || G.mode === 'pose') && !document.body.classList.contains('cine') && h?.map;
  for (const [q, t] of L) if (!on || q !== h && G.pals.get(q.id) !== q) { t.e.remove(); L.delete(q); } if (!on) return;
  for (const q of [h, ...G.pals.values()]) {
    const pal = q !== h, say = q.say, show = q.map === h.map && q.body && (pal || say) && !(G.menu && G.mode === 'village'); let t = L.get(q); if (!show) { if (t) { t.e.remove(); L.delete(q); } continue; }
    if (!t) { t = { e: document.createElement('div'), k: '', s: null }; t.e.className = 'tag'; box.append(t.e); L.set(q, t); } const k = [pal ? q.name : '', q.down ? 1 : 0].join(); if (k !== t.k || say !== t.s) { t.k = k; t.s = say; t.e.innerHTML = (say ? `<p class="${say.k || ''}" style="--c:${say.c || '#fff'}">${say.k === 'heart' ? HEART : esc(say.n)}</p>` : '') + (pal ? `<b class="${q.down ? 'down' : ''}">${esc(q.name)}${q.down ? ' · 일으켜 주세요!' : ''}</b>` : ''); }
    p.copy(q.body.root.position); p.y += (q.act === 'down' || q.act === 'lie' ? .9 : q.act === 'sit' ? 1.55 : 2.08) + (q.up || 0) * 0; G.cam.scr(p, o); const d = p.distanceTo(G.cam.cam.position), a = o.back || q.down && pal && h.act !== 'down' && Math.hypot(q.x - h.x, q.z - h.z) < 2.3 ? 0 : pal ? 1 - smooth(48, 62, d) * (q.down ? 0 : 1) : 1; /* 바로 곁이면 '일으키기' 안내가 대신 나온다 */ t.e.style.opacity = a.toFixed(2); t.e.style.transform = `translate(${(clamp(o.x, .02, .98) * innerWidth).toFixed(1)}px,${(clamp(o.y, .06, .95) * innerHeight).toFixed(1)}px) scale(${clamp(1.15 - d * .012, .72, 1.05).toFixed(3)})`;
  }
};
