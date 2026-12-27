/* 그림판: 3D 모형을 사진처럼 찍어 묶어 둔 것에서 한 칸씩 꺼내 쓴다 */
import { BASE, VER } from './load.js';
let A = {};
export async function loadPics() {
  const r = await fetch(BASE + 'ui/index.json' + VER); A = await r.json(); const s = document.createElement('style'); s.textContent = Object.entries(A).filter(([, o]) => o.k).map(([n, o]) => `.pc.${n}{background-image:url(${BASE}ui/${n}.webp${VER});background-size:${o.w * 100}% ${o.h * 100}%}`).join('\n'); document.head.append(s);
  await Promise.all(Object.keys(A).filter(n => A[n].k).map(n => { const i = new Image(); i.src = `${BASE}ui/${n}.webp${VER}`; return i.decode().catch(() => 0); }));
}
const cell = (sheet, key, c = '') => { const s = A[sheet], i = s?.k?.[key]; if (i === undefined) return `<i class="pc none ${c}"></i>`; const x = i % s.w, y = i / s.w | 0; return `<i class="pc ${sheet} ${c}" style="background-position:${s.w > 1 ? x / (s.w - 1) * 100 : 0}% ${s.h > 1 ? y / (s.h - 1) * 100 : 0}%"></i>`; };
export const itemPic = (id, c) => cell('items', id, c), gemPic = (k, c) => cell('items', 'gem_' + k, c), charmPic = (id, c) => cell('items', id, c), mealPic = (id, c) => cell('items', id, c), wepPic = (id, c) => cell('weps', id, 'w ' + (c || '')), armPic = (id, c) => cell('arms', id, c);
/* how: '' 살아 있는 모습, 'dead' 토벌한 모습, 'nap' 포획한 모습, 'who' 아직 못 만난 그림자 */
export const monPic = (kind, how = '', c = '') => how === 'who' ? `<i class="wh ${c}">${cell('mons', kind, 'mo')}<b>?</b></i>` : cell('mons', kind + (how ? '_' + how : ''), 'mo ' + c);
/* 큰 그림: 사냥터와 의뢰 */
export const bigPic = n => A.big?.includes(n) ? `${BASE}ui/${n}.webp${VER}` : '';
/* 네 꽃잎: 이 게임의 표식. 봄 여름 가을 겨울이 한 장씩 */
const PET = 'M0-1.6C-4.6-4.2-5.4-9.2 0-13.4 5.4-9.2 4.6-4.2 0-1.6Z';
export const ORN = (c = '', col) => `<svg class="orn ${c}" viewBox="-14 -14 28 28" aria-hidden="true">${[0, 90, 180, 270].map((a, i) => `<path d="${PET}" transform="rotate(${a})"${col ? ` style="fill:${['#ffb4cd', '#8fe0c0', '#ffb067', '#bcdcff'][i]}"` : ''}/>`).join('')}<circle r="1.5"/></svg>`;
/* 선으로 그린 작은 그림 */
const GL = {
  sword: '<path d="M4 20l2.6-2.6M3.8 17.2l3 3M7 17L18.5 5.5 20 4l-1.5 1.5M8.4 18.4L20 6.8V4h-2.8L5.6 15.6z"/>', hammer: '<path d="M4 20L14.2 9.8M12.4 5.2l6.4 6.4M10.9 6.7l3.4-3.4 6.4 6.4-3.4 3.4z"/>', bow: '<path d="M5 4c9 0 15 6 15 15M5 4l15 15M4 20L15 9m0 0l-3.6.4M15 9l-.4 3.6"/>', armor: '<path d="M8 4l4 2 4-2 4 3-2 4v9H6v-9L4 7zM12 6v14"/>',
  bag: '<path d="M6 9h12l1 11H5zM9 9V7a3 3 0 016 0v2"/>', book: '<path d="M5 5h6a2 2 0 011 1v14a2 2 0 00-1-1H5zM19 5h-6a2 2 0 00-1 1v14a2 2 0 011-1h6z"/>', net: '<circle cx="8" cy="8.5" r="3"/><circle cx="16.5" cy="9.5" r="2.4"/><path d="M3 19c0-3.4 2.2-5.4 5-5.4s5 2 5 5.4M14.4 14.6c3.4-1 6.6 1 6.6 4.4"/>', key: '<rect x="3" y="7" width="18" height="11" rx="1.6"/><path d="M6.5 10.5h.01M10 10.5h.01M13.500 10.5h.01M17 10.5h.01M7.500 14.500h9"/>', opt: '<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/>', exit: '<path d="M13 5H6v14h7M10 12h10M16.500 8.500L20 12l-3.500 3.500"/>', play: '<path d="M8 5l11 7-11 7z"/>', home: '<path d="M4 11l8-7 8 7M6.500 9.500V20h11V9.500M10 20v-6h4v6"/>', craft: '<path d="M9 4h6M10 4v5l-5 9a1.500 1.500 0 001.300 2h11.400a1.500 1.500 0 001.300-2l-5-9V4M8 14h8"/>', look: '<circle cx="12" cy="8" r="4"/><path d="M5 20c0-4 3-6.500 7-6.500s7 2.500 7 6.500"/>', fire: '<path d="M12 3c1 4 5 6 5 11a5 5 0 01-10 0c0-2 1-3 2-4 .3 1.500 1 2 1.600 2C10 9 11 6 12 3z"/>', box: '<path d="M4 9l2-4h12l2 4v10H4zM4 9h16M10 9v3h4V9"/>', gem: '<path d="M7 5h10l4 5-9 10L3 10zM3 10h18M9 10l3 10 3-10-2-5M9 10l2-5"/>', cut: '<circle cx="6" cy="17" r="2.500"/><circle cx="6" cy="7" r="2.500"/><path d="M8 8.500L20 17M8 15.500L20 7"/>', up: '<path d="M12 19V6M6.500 11L12 5.500 17.500 11"/>', time: '<circle cx="12" cy="13" r="7"/><path d="M12 9v4l2.500 2M10 3h4"/>', skull: '<path d="M6 17c-1.500-1-2-3-2-5a8 8 0 0116 0c0 2-.5 4-2 5v3H6zM9 12h.01M15 12h.01M10 20v-2M14 20v-2"/>', map: '<path d="M4 6l5-2 6 2 5-2v14l-5 2-6-2-5 2zM9 4v14M15 6v14"/>', check: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="1.500"/><path d="M8 11V8a4 4 0 018 0v3"/>',
};
export const glyph = (n, c = '') => `<svg class="gl ${c}" viewBox="0 0 24 24" aria-hidden="true">${GL[n] || ''}</svg>`;
