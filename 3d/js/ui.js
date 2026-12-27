/* 화면 위에 얹는 것들: 상태 표시, 알림, 대화, 지도, 불러오는 화면, 손가락 조작 */
import { G, S, UI, SND, NET, V, PI, TAU, clamp, gdist, pick } from './core.js';
import { ITEM, MON, QMAP, QTYPE, QUEST, SHARP, ELEM, VERB, TIPS, STORY, FIELD, NPCSAY } from './data.js';
import { In, isTouch } from './input.js'; import { sharpLv, have, save } from './rules.js'; import { curItem, nextItem, pouch, target, carvable, nearMon } from './fight.js'; import { FALL } from './foe.js'; import { PLAN } from './gather.js';
import { prog } from './load.js'; import { itemPic, wepPic, monPic, bigPic, ORN, glyph } from './pic.js'; import { mark, markSvg, markName, spread } from './marks.js';
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const clock = s => `${s / 60 | 0}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
export const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
export const oneTip = () => { const t = pick(TIPS); return isTouch() ? t : t.replace('행동 버튼을', 'E를'); };
/* 화면의 형편. UI 는 빈 함수를 돌려주는 묶음이라 값은 여기에 따로 둔다 */
export const X = { scr: null, stack: [], hc: {}, tick: 0, openT: 0, mapOn: false, band: 0, talk: null, goal: null, news: {}, mp: null, itWas: '', want: '' };
const el = {}, body = document.body.classList, set = (k, v, f) => { if (X.hc[k] !== v) { X.hc[k] = v; f(v); } }, again = e => { e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; };
const onField = () => G.mode === 'field', onMap = () => G.mode === 'field' || G.mode === 'village';

/* ── 상태 표시 ── */
const P = V(), o3 = {}; let tg = null;
const at3 = (x, y, z) => G.cam.scr(P.set(x, y, z), o3);
/* 캐거나 갈무리하느라 손이 바쁜 동안. 손에 넣은 뒤에는 이어서 할 수 있으니 안내를 다시 보여 준다 */
const hands = h => h.act === 'near' || (h.act === 'gather' || h.act === 'carve' || h.act === 'revive') && h.at < (PLAN[h.gt]?.out ?? 0);
/* 눈앞에 띄우는 그림: 가까운 채집 자리와 흔적, 잘린 꼬리와 갈무리할 몸 위에 지도와 같은 그림을 띄운다 */
const UP = { herb: .95, mush: .8, ore: 1.45, bone: 1.05, hive: 1.4, vine: 1.45, fruit: 1.25, crop: 1.45, bug: 1.05, trace: .8, tail: 1.5 }, pins = [];
/* 지금 띄울 것 일곱 개까지. 의뢰로 모으는 것과 갈무리할 것은 멀리서도 보이고, 싸우는 동안에는 모두 숨긴다 */
function pinned(h) {
  const q = G.q, F = G.area, L = [], add = (o, k, r, up = UP[k] || 1) => { const d = Math.hypot(o.x - h.x, o.z - h.z); if (d < r) L.push({ o, k, r, up, d: r > 20 ? d - 100 : d }); };
  if (G.mons.some(m => m.st !== 'dead' && m.met && m.st !== 'calm' && gdist(m, h) < 34)) return L;
  const want = q && !G.over && q.def.type === 'gather' ? q.def.need[0] : ''; for (const n of F.nodes) if (n.n > 0) add(n, n.t, n.t === want ? 48 : 12);
  if (q && !G.over && q.def.mon.length) for (const t of F.traces || []) if (!t.got) add(t, 'trace', 30);
  for (const t of G.tails) if (t.n > 0 && t.t > 70) add(t, 'tail', 90); for (const m of G.mons) if (carvable(m)) add(m, 'carve', 90, (m.topY || 3) * .7);
  return L.sort((a, b) => a.d - b.d).slice(0, 7);
}
function near(quiet) {
  const h = G.me, box = el.near; if (!pins.length) for (let i = 0; i < 7; i++) { const e = document.createElement('i'); box.append(e); pins.push({ e, o: null, k: '' }); }
  if (quiet || X.tick % 8 === 0) {
    const L = quiet || !onField() ? [] : pinned(h); for (const p of pins) if (p.o && !L.some(n => n.o === p.o)) p.o = null;
    /* 이미 떠 있던 것은 제자리를 지킨다 */
    for (const n of L) { const p = pins.find(p => p.o === n.o) || pins.find(p => !p.o); if (p.k !== n.k) p.e.innerHTML = markSvg(n.k); p.o = n.o; p.k = n.k; p.r = n.r; p.up = n.up; }
  }
  const on = pins.some(p => p.o); set('nr', on, v => box.hidden = !v); if (!on) return;
  for (const p of pins) {
    const o = p.o; let a = 0;
    if (o && !(tg && tg.o === o) && !hands(h) && h.act !== 'gather') {
      /* 멀수록 조금 높이 띄워 사냥꾼 몸에 가리지 않게 한다 */
      const d = Math.hypot(o.x - h.x, o.z - h.z), s = at3(o.x, o.y + p.up + clamp((d - 2.2) * .13, 0, .62) + clamp((d - 12) * .05, 0, 1.5), o.z); a = s.back ? 0 : clamp((p.r - d) / 3) * .92;
      if (a > .01) p.e.style.transform = `translate(${(s.x * innerWidth).toFixed(1)}px,${(s.y * innerHeight).toFixed(1)}px) scale(${Math.max(p.r > 20 ? 1.1 : .78, 1.12 - d * .035).toFixed(3)})`;
    }
    const v = a.toFixed(2); if (p.a !== v) { p.a = v; p.e.style.opacity = v; }
  }
}
/* 행동 안내 앞에 붙는 그림: 지도에 나오는 것과 같은 그림 */
const iconOf = t => ({ node: t.o?.t, npc: t.o?.id, spot: t.o?.id, trace: 'trace', tail: 'tail', carve: 'carve', box: 'box' })[t.k] || '';
/* 게임 속 자리를 따라다니는 것들: 행동 안내, 겨눈 표시, 길잡이. 매 장면 옮긴다 */
function follow() {
  const h = G.me, w = innerWidth, H = innerHeight, quiet = G.talk || G.menu || !onMap(); if (quiet) tg = null; else if (X.tick % 5 === 0) tg = target(h); if (tg && (tg.k === 'five' && G.over || hands(h))) tg = null; near(quiet);
  set('act', tg ? tg.n : '', v => { el.act.hidden = !v; if (v) { el.act.lastChild.innerHTML = (iconOf(tg) ? markSvg(iconOf(tg)) : '') + esc(v); again(el.act); el.act.w = el.act.offsetWidth; el.act.h = el.act.offsetHeight; } });
  if (tg) { at3(tg.x, tg.y, tg.z); const x = clamp(o3.x * w + 18, 8, w - el.act.w - 8), y = clamp((o3.back ? .6 : o3.y) * H - el.act.h / 2, 8, H - el.act.h - 8); el.act.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; }
  const L = quiet ? null : G.cam.lock; let on = false; if (L?.aimPt) { L.aimPt(P); const q = G.cam.scr(P, o3); on = !q.back && q.on; if (on) el.lock.style.transform = `translate(${(q.x * w).toFixed(1)}px,${(q.y * H).toFixed(1)}px)`; } set('lk', on, v => el.lock.hidden = !v);
  const a = quiet ? null : X.goal?.at; set('wy', a ? X.goal.at.n : '', v => { el.way.hidden = !v; if (v) el.way.lastChild.textContent = v; });
  if (a) { const m = 64, q = at3(a.x, a.y, a.z); let x = q.x * w, y = q.y * H, e = 0; if (q.back) { x = w - x; y = H - y; } if (q.back || x < m || x > w - m || y < m || y > H - m * 1.6) { const dx = x - w / 2, dy = (q.back ? Math.abs(y - H / 2) + H * .2 : y - H / 2), k = Math.min((w / 2 - m) / Math.max(1, Math.abs(dx)), (H / 2 - m * 1.6) / Math.max(1, Math.abs(dy))); e = 1; el.way.style.setProperty('--r', Math.atan2(dx, -dy) + 'rad'); x = w / 2 + dx * k; y = H / 2 + dy * k; } el.way.style.setProperty('--e', e); el.way.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; /* 코앞에 오면 'E' 안내가 대신 나온다 */ el.way.style.opacity = clamp((Math.hypot(a.x - G.me.x, a.z - G.me.z) - 3) / 2).toFixed(2); }
}
function hud() {
  const h = G.me; X.tick++; if (!h || !G.stat || !onMap() || !h.body) return; follow(); if (X.tick % 2) { if (!G.menu) mini(); return; } const st = G.stat, q = G.q, f = onField(); if (X.tick % 6 === 0) goalNow(); if (f && X.tick % 30 === 0) autoTip();
  set('hp', Math.ceil(h.hp) + '/' + st.hp, () => { el.hpB.style.width = st.hp * .165 + 'em'; el.hpC.style.width = h.hp / st.hp * 100 + '%'; el.hp.classList.toggle('low', h.hp < st.hp * .3); }); set('red', Math.ceil(h.red), v => el.hpR.style.width = v / st.hp * 100 + '%');
  set('sta', Math.round(h.sta) + '/' + Math.round(h.staMax), () => { el.stB.style.width = st.sta * .165 + 'em'; el.stC.style.width = h.sta / st.sta * 100 + '%'; el.stL.style.width = (1 - h.staMax / st.sta) * 100 + '%'; el.sta.classList.toggle('low', !!h.tired); });
  const lv = sharpLv(); set('wp', st.w.id, () => { el.wp.firstChild.outerHTML = wepPic(st.w.id); el.wp.classList.toggle('bow', st.w.t === 'bow'); }); if (st.w.t !== 'bow') { let left = h.sharp; for (let i = 0; i < lv; i++) left -= st.w.sharp[i]; const p = clamp(left / Math.max(1, st.w.sharp[lv])); set('sh', lv + ':' + Math.round(p * 60), () => { el.wp.style.setProperty('--p', p.toFixed(3)); el.wp.style.setProperty('--c', SHARP[lv].c); el.wp.lastChild.textContent = SHARP[lv].n; el.wp.classList.toggle('low', lv < 2 && st.w.sharp.some((v, i) => i > 1 && v)); }); }
  const B = [h.buff.atk && ['공격 오름', ''], h.buff.def && ['방어 오름', ''], h.zeal > 0 && ['아슬!', 'zeal'], h.ctr > 0 && ['반격!', 'zeal'], h.oil && [ELEM[h.oil.k][0] + ' 바름 ' + h.oil.n, ''], h.bad.pois && ['독', 'bad'], h.bad.wet && ['젖음', 'bad'], h.bad.cold && ['추위', 'bad'], h.bad.slow && ['끈적', 'bad']].filter(Boolean); set('bf', B.join(';'), () => el.buffs.innerHTML = B.map(([t, c]) => `<span class="${c}">${t}</span>`).join(''));
  const go = X.goal || {}; set('goal', (go.t || '') + '|' + (go.s || ''), () => el.goal.innerHTML = go.t ? `<b>${esc(go.t)}</b>${go.s ? `<span>${esc(go.s)}</span>` : ''}` : ''); set('coin', f ? '' : S.v.coin, v => { el.coin.hidden = v === ''; el.coin.textContent = v; });
  set('clk', f, v => el.clock.hidden = !v); if (f) {
    if (q) { set('time', G.over ? 'x' + Math.ceil(q.clear / 60) : Math.ceil(q.left / 60), () => { el.time.textContent = G.over ? `마을로 ${Math.ceil(q.clear / 60)}초` : clock(q.left / 60); el.time.classList.toggle('low', !G.over && q.left < 18000); }); set('ft', q.faints, v => el.faint.innerHTML = [0, 1, 2].map(i => ORN(i < 3 - v ? '' : 'off')).join('')); }
    belt(); const fell = m => m.st !== 'dead' ? '' : m.cap ? 'nap' : (m.dk ?? 999) >= FALL[1] ? 'dead' : '', ms = G.mons.filter(m => !(m.st === 'dead' && (m.cap ? m.dk > 900 && !G.over : (m.cv ?? 3) <= 0)) && (q?.tr >= 3 || m.met || gdist(m, h) < 18));
    set('mn', ms.map(m => [m.uid, fell(m) || (m.hp < m.max * .22 ? 3 : m.rage ? 2 : m.tired ? 1 : 0), m.pois ? 1 : 0, S.v.opt.hp ? Math.ceil(m.hp / m.max * 90) : 0]).join(), () => el.mons.innerHTML = ms.map(m => { const e = fell(m), s = e ? [e === 'nap' ? '포획' : '토벌', 'ok'] : m.hp < m.max * .22 ? ['약해짐', 'weak'] : m.rage ? ['화남', 'mad'] : m.tired ? ['지침', 'tired'] : ['', '']; return `<div class="mn ${s[1]}">${monPic(m.kind, e)}<div><b>${m.hard ? '사나운 ' : ''}${MON[m.kind].n}</b>${s[0] ? `<em>${s[0]}</em>` : ''}${m.pois ? '<em class="po">독</em>' : ''}${S.v.opt.hp && m.st !== 'dead' ? `<u><i style="width:${m.hp / m.max * 100}%"></i></u>` : ''}</div></div>`; }).join(''));
    set('cb', G.combo > 2 ? G.combo : 0, v => { el.combo.hidden = !v; if (v) el.combo.innerHTML = `<b>${v}</b><span>연타</span><u></u>`; }); if (G.combo > 2) el.combo.lastChild.style.width = clamp(G.comboT / 130) * 7 + 'em';
    { const p = h.act === 'ride' ? h.rp : '', on = p === 's' || p === 'w'; set('rd', on ? p : '', v => { el.ride.hidden = !v; el.ride.className = v === 'w' ? 'go' : ''; if (v) { el.ride.querySelector('kbd').textContent = isTouch() ? '공격' : '좌클릭'; el.ride.querySelector('b').textContent = v === 'w' ? '마무리 한 방!' : '마구 눌러 찌르기!'; } }); if (on) { set('rg', Math.round(h.rg * 100), v => el.rideB.style.width = v + '%'); set('rh', h.at - h.rb < 9, v => el.ride.classList.toggle('hit', v)); } }
  } else { set('mn', '', () => el.mons.innerHTML = ''); set('cb', 0, () => el.combo.hidden = true); set('rd', '', () => el.ride.hidden = true); }
  set('pl', [...G.pals.values()].map(p => [p.name, Math.ceil(p.hp), p.hpMax, p.map === h.map, p.down]).join(), () => el.pals.innerHTML = [...G.pals.values()].map(p => `<div class="${p.down ? 'down' : ''}"><b>${esc(p.name)}</b>${p.map === h.map ? `<u><i style="width:${clamp(p.hp / (p.hpMax || 100) * 100, 0, 100)}%"></i></u>` : `<small>${p.map ? (p.map === 'village' ? '마을에 있어요' : '사냥터에 있어요') : '준비 중'}</small>`}</div>`).join(''));
  set('it?', f, v => el.item.hidden = !v); if (X.tick % 20 === 0) { const F = G.area, i = F?.roomAt ? F.roomAt(h.x, h.z) : -1; set('rm', F ? (f ? F.rooms[i]?.n || F.def.n : F.def.n) : '', v => el.mini.lastChild.textContent = v); } if (X.mapOn && X.tick % 10 === 0) bigDots();
  set('inv', G.mode === 'village' && NET.on && !NET.host && NET.live && NET.quest ? NET.quest : '', v => { el.invite.hidden = !v; if (v) el.invite.innerHTML = `<span>지금 친구가 ‘${esc(QMAP[v].n)}’ 사냥 중이에요!</span><button class="bt hot" data-a="joinNow">합류하기</button>`; });
}
/* 아이템 칸: 가운데가 지금 쓸 아이템, 양옆이 앞뒤 아이템. Z와 X로 넘기고 Q로 쓴다 */
function belt() {
  const id = curItem(), L = pouch(), i = L.indexOf(id), at = d => L[(i + d + L.length) % L.length], cell = (k, c, a) => k ? `<button class="itc ${c}" tabindex="-1" aria-label="${ITEM[k].n}" data-a="belt|${a}">${itemPic(k)}<b>${G.carry[k]}</b></button>` : `<i class="itc ${c}"></i>`, A = L.length > 1 ? at(-1) : '', B = L.length > 1 ? at(1) : '';
  set('it', [id, A, B].map(k => k ? k + G.carry[k] : '').join(), () => {
    const was = X.itWas, e = el.item, note = $('.itd', e); X.itWas = id; e.innerHTML = id ? `<b class="itn">${ITEM[id].n}</b><div class="itb${was && was !== id && G.turned ? ' ' + (G.turned > 0 ? 'nx' : 'pv') : ''}">${cell(A, 'sd', -1)}${cell(id, 'on', 0)}${cell(B, 'sd', 1)}</div><div class="itk"><span class="${A ? '' : 'no'}"><kbd>Z</kbd><i class="al"></i></span><span><kbd>Q</kbd>${ITEM[id].vb || VERB[ITEM[id].use]}</span><span class="${B ? '' : 'no'}"><i class="ar"></i><kbd>X</kbd></span></div>` : '<b class="itn">가방이 비었어요</b>';
    if (was !== id && G.turned && id) { const d = document.createElement('div'); d.className = 'itd'; d.textContent = ITEM[id].d; e.append(d); setTimeout(() => d.remove(), 2800); } else if (note) e.append(note); G.turned = 0;
  });
}
export function hint() {
  const w = G.stat ? G.stat.w.t : 'sword', sp = { sword: '막기', hammer: '모으기', bow: '화살비' }[w], f = onField(); el.hint.hidden = isTouch() || !S.v?.opt.keys;
  el.hint.innerHTML = [['좌클릭', w === 'bow' ? '당겨서 쏘기' : '공격'], ['우클릭', sp], ['Space', '구르기'], ['Shift', '달리기'], ['E', '행동'], ...(f ? [['F', '시선 고정'], ...(w === 'bow' ? [] : [['R', '무기 갈기']])] : []), ['M', '지도'], ...(NET.on && NET.peers.size ? [['1~6', '인사']] : []), ['Esc', '메뉴']].map(([a, b]) => `<span>${b}<kbd>${a}</kbd></span>`).join('');
}
function mode() {
  noBanner(); const m = onMap(); el.hud.hidden = !m; el.hud.className = G.mode; el.title.hidden = G.mode !== 'title'; X.hc = {}; el.pad.hidden = !(isTouch() && m); if (!el.pad.hidden) X.rest?.(); $('#tips').replaceChildren(); $('#gots').replaceChildren(); map(false); hint(); if (m && G.area) { X.mp = null; base(); } if (G.me && S.v) goalNow(); body.toggle('lo', document.documentElement.hasAttribute('data-lo'));
}

/* ── 할 일 ── */
export const leftover = () => { const b = G.mons.some(carvable), t = G.tails.some(t => t.n > 0); return b && t ? '몬스터와 잘린 꼬리를 갈무리해요' : b ? '몬스터를 갈무리해요' : t ? '잘린 꼬리를 갈무리해요' : ''; };
export function goalNow() {
  const s = S.v, T = isTouch(), at = id => { const n = G.npcs?.find(n => n.id === id) || G.spots?.find(n => n.id === id); return n ? { x: n.x, y: n.y + (n.hy || 2.35), z: n.z, n: n.n } : null; }; let g = null;
  if (G.mode === 'village') {
    if (!s.told[s.ch]) g = { t: '촌장 마루와 이야기하기', at: at('elder') }; else if (s.ch === 0 && !(s.tut & 4)) g = { t: '허수아비 때려 보기', s: T ? '공격 버튼' : '마우스 왼쪽 버튼', at: at('dummy') }; else if (s.ch === 0 && !(s.tut & 2)) g = { t: '구르기 해 보기', s: T ? '구르기 버튼' : '움직이면서 Space' };
    else if (!s.told.smith && s.ch > 0) g = { t: '대장장이 화로 만나기', s: '재료를 가져가면 장비를 만들어 줘요', at: at('smith') }; else if (!s.told.gem && s.ch > 1 && (have('raw1') || have('raw2'))) g = { t: '보석공 반디 만나기', s: '원석을 갈아 보석으로 바꿔요', at: at('gem') }; else if (NET.on && !NET.host) g = { t: '친구와 함께 준비하기', s: '방장이 의뢰를 고르면 같이 출발해요' }; else { const k = QUEST.find(q => q.key && q.ch === s.ch); g = { t: k ? k.n : '사나운 의뢰에 도전하기', s: '의뢰판이나 남쪽 문에서 출발', at: at('board') }; } if (s.told[s.ch] && G.me.act === 'roll') s.tut |= 2;
  } else if (onField() && G.q) {
    const q = G.q, d = q.def; if (G.over) g = G.win ? { t: q.word || '의뢰 완료', s: leftover() || (T ? '메뉴에서 바로 마을로 갈 수 있어요' : 'Enter를 누르면 바로 마을로 가요') } : { t: '마을로 돌아가는 중' }; else if (d.type === 'gather') g = { t: `${ITEM[d.need[0]].n} ${Math.min(q.n, d.need[1])}/${d.need[1]}`, s: '잎사귀 그림이 뜬 곳으로 가요' };
    else { const m = G.mons.find(m => m.st !== 'dead'), n = MON[d.mon[Math.min(q.idx, d.mon.length - 1)]].n; g = d.type === 'capture' ? { t: `${n} 포획`, s: !m || q.tr < 3 ? `흔적 ${Math.min(3, q.tr)}/3` : m.hp > m.max * .22 ? '먼저 때려서 힘을 빼요' : m.st === 'trap' || m.st === 'zap' ? '자장가 방울 2개를 던져요!' : '함정에 빠뜨려요!' } : { t: `${n} 토벌` + (d.mon.length > 1 ? ` ${q.idx + 1}/${d.mon.length}` : ''), s: q.tr < 3 && G.area.id !== 'sky' ? `흔적 ${q.tr}/3` : '홀씨를 따라가요' }; if (m && gdist(m, G.me) < 18.4) g.s = d.type === 'capture' ? g.s : ''; if (!m && G.mons.length) g.s = '잘했어요!'; }
  } X.goal = g;
}

/* ── 알림 ── */
export function toast(t, c = '', img) { if ($$('#toasts .toast:not(.out)').some(e => e.textContent === t)) return; const d = document.createElement('div'); d.className = 'toast ' + c; d.innerHTML = (img || '') + `<span>${esc(t)}</span>`; const box = $('#toasts'); box.append(d); while (box.children.length > 4) box.firstChild.remove(); setTimeout(() => d.classList.add('out'), 4400); setTimeout(() => d.remove(), 4900); }
function got(id, n) { const box = $('#gots'), o = $(`[data-g="${id}"]`, box), end = d => setTimeout(() => d.remove(), 2600); if (o) { o.n += n; $('b', o).textContent = '×' + o.n; again(o); clearTimeout(o.x); o.x = end(o); return; } const d = document.createElement('div'); d.className = 'got' + (ITEM[id].r > 4 ? ' rare' : ''); d.dataset.g = id; d.n = n; d.innerHTML = `<span>${ITEM[id].n}</span><b>×${n}</b>${itemPic(id)}`; box.append(d); while (box.children.length > 5) box.firstChild.remove(); d.x = end(d); }
let bt = 0, ft = 0, tt = 0, tipT = -1e9, tipNow = 0, mt = 0;
function banner(a, b, t = 150) { const d = $('#banner'); d.className = ''; d.innerHTML = `<div>${ORN()}<strong>${esc(a)}</strong><hr>${b ? `<p>${esc(b)}</p>` : ''}</div>`; d.hidden = false; X.band = 1; clearTimeout(bt); bt = setTimeout(() => { d.className = 'out'; bt = setTimeout(() => { d.hidden = true; X.band = 0; }, 600); }, t * 1000 / 60); }
/* 의뢰가 끝난 순간: 화면 전체가 함께 어두워지고 글자가 하나씩 내려앉는다 */
function finish(win, word, sub) { goalNow(); noBanner(); map(false); const d = $('#finish'); d.className = win ? '' : 'lost'; d.innerHTML = `${ORN('', 1)}<strong>${[...word].map((c, i) => `<i style="--n:${i}">${c === ' ' ? '&nbsp;' : esc(c)}</i>`).join('')}</strong><hr><p>${esc(sub)}</p>`; d.hidden = false; X.band = 1; bt = setTimeout(() => { d.classList.add('out'); bt = setTimeout(() => { d.hidden = true; X.band = 0; }, 900); }, win ? 3600 : 3900); }
export function noBanner() { clearTimeout(bt); X.band = 0; $('#banner').hidden = $('#finish').hidden = true; }
/* 몬스터와 처음 마주쳤을 때 이름을 크게 */
function title(n, sub, hard) { const d = $('#mtitle'); d.className = ''; d.innerHTML = `<p>${esc(sub)}</p><strong>${hard ? '<em>사나운</em>' : ''}${esc(n)}</strong><hr>`; d.hidden = false; clearTimeout(mt); mt = setTimeout(() => { d.className = 'out'; mt = setTimeout(() => d.hidden = true, 600); }, 2900); }
export function fade(f, text = '') { const d = $('#fade'); d.textContent = text; d.className = 'on'; clearTimeout(ft); ft = setTimeout(async () => { try { await f(); } finally { setTimeout(() => d.className = '', 70); } }, 350); }
function cine(on) { body.toggle('cine', !!on); if (on) map(false); else { In.clear(); if (onMap()) In.grab(); } }
function beastNote(k, kind) {
  const n = MON[kind] ? MON[kind].n : '', T = { move: [`${josa(n, '이', '가')} 다른 곳으로 떠나요. 홀씨를 따라가요!`], limp: [`${josa(n, '이', '가')} 다리를 절며 쉴 곳으로 도망쳐요!`, 'good'], nap: [`${josa(n, '이', '가')} 쉴 곳에서 잠들었어요. 살금살금 다가가요.`], weak: [`${n}의 힘이 거의 빠졌어요!`, 'good'], tired: [`${josa(n, '이', '가')} 지쳤어요. 지금이 기회!`, 'good'], stun: ['머리가 핑! 기절했어요!', 'good'], poison: ['독이 퍼졌어요!', 'good'], sleepy: ['꾸벅… 잠들었어요. 첫 공격은 두 배!', 'good'], strong: ['아직 힘이 남아서 포획할 수 없어요. 힘을 더 빼요!'], next: [`이번에는 ${josa(n, '이', '가')} 나타났어요!`, 'bad'], phase1: ['여름의 힘! 파도 사이 빈 길로 들어가요.', 'bad'], phase2: ['가을의 힘! 회오리를 피해 움직여요.', 'bad'], phase3: ['겨울의 힘! 고드름 그림자를 조심해요.', 'bad'] }[k]; if (T) toast(T[0], T[1], monPic(kind)); if (k === 'limp' || k === 'weak') capTip(kind);
}
/* 처음 한 번만 보여 주는 도움말. 앞의 것을 읽을 시간은 남겨 두고, 급한 것(now)은 바로 바꾼다 */
export function tip(id, t, now) { const s = S.v; if (!s || s.told['t_' + id] || G.talk || G.menu || ($('#tips').firstChild && !(now && !tipNow) && performance.now() - tipT < (now ? 3000 : 5000))) return; s.told['t_' + id] = 1; tipT = performance.now(); tipNow = now; const d = document.createElement('div'); d.className = 'tipc'; d.innerHTML = `${ORN()}<p>${esc(t)}</p>`; $('#tips').replaceChildren(d); SND.play('hi'); clearTimeout(tt); tt = setTimeout(() => d.remove(), 11000); }
const capTip = kind => { if (kind !== 'whale') tip('cap', '약해진 몬스터는 함정에 빠뜨리고 자장가 방울 2개를 던지면 포획할 수 있어요. 보상이 더 많아요.', 1); };
function autoTip() {
  const h = G.me, q = G.q; if (!q || !onField() || X.band || G.talk || q.end > 0 || (G.over && !G.win)) return; const T = isTouch(), m = nearMon(h.x, h.z, 16), E = T ? '행동 버튼을' : 'E를';
  if (G.mons.some(carvable)) tip('carve', `쓰러진 몬스터 곁에서 ${E} 누르면 세 번까지 갈무리할 수 있어요.`); if (G.tails.some(t => t.n > 0 && t.t > 70)) tip('tail', `잘린 꼬리가 땅에 떨어졌어요! 꼬리 곁에서 ${E} 누르면 두 번까지 갈무리할 수 있어요. 계속 남아 있으니 안전할 때 가도 괜찮아요.`); if (G.over) return;
  if (G.t > 200) tip('look', T ? '화면 오른쪽을 밀면 둘러볼 수 있어요. 왼쪽을 누르고 밀면 걸어요.' : '마우스로 둘러보고 WASD로 움직여요. Shift를 누르면 달려요.'); if (q.def.type === 'gather') tip('g0', `반짝이는 풀이나 벌집 옆에서 ${E} 누르면 채집해요. 이번에는 약초를 모아요!`); else if (!m && q.tr < 3 && G.t > 700) tip('tr', '연둣빛으로 반짝이는 흔적을 세 번 살피면, 민들레 홀씨가 몬스터에게 데려다줘요.');
  if (m && m.st === 'fight') { tip('tele', `바닥의 붉은 표시가 가득 차면 공격이 와요. ${T ? '구르기 버튼으로' : 'Space로'} 굴러서 피해요!`, 1); if (G.t > 1200) tip('lock', T ? '‘시선’ 버튼을 누르면 몬스터를 계속 바라봐요.' : 'F를 누르면 몬스터를 계속 바라봐요. 다시 누르면 풀려요.'); } if (m && m.st === 'down' && !m.rode) tip('ride', `넘어졌다! 곁에서 ${E} 누르면 올라타서 마구 때릴 수 있어요.`, 1); if (m && m.st === 'dizzy') tip('dizzy', '어지러워하고 있어요. 이럴 때 마음껏 때려요!');
  const it = curItem(), own = L => L.find(k => (G.carry[k] || 0) > 0), turn = T ? '아이템 칸을 넘겨 ' : 'Z와 X로 ', use = T ? '‘쓰기’ 버튼으로 ' : 'Q로 ', drug = own(['potion', 'hpotion', 'herb']);
  if (h.hp < G.stat.hp * .55 && drug) { const w = josa(ITEM[drug].n, '을 ', '를 '); tip('heal', (it === drug ? use + w : turn + w + '고르고 ' + use) + (drug === 'herb' ? '먹어요. 먹는' : '마셔요. 마시는') + ' 동안은 느려지니 거리를 벌리고요.', 1); }
  if (m && m.hp < m.max * .22 && m.st !== 'dead' && m.kind !== 'whale') { capTip(m.kind); if (['trap', 'zap'].includes(m.st)) { if (own(['lull'])) tip('lull', '지금이에요! ' + (it === 'lull' ? use + '자장가 방울을 ' : turn + '자장가 방울을 고르고 ' + use) + '두 번 던져요.', 1); } else if (S.v.told.t_cap && own(['vtrap', 'ztrap'])) tip('trap', (it === 'vtrap' || it === 'ztrap' ? use + '함정을 ' : turn + '함정을 고르고 ' + use) + '발밑에 놓아요. 몬스터가 밟게 유인해요!'); }
  if (!m && G.t > 1500 && pouch().length > 1) tip('belt', T ? '아이템 칸 양옆을 누르면 아이템을 바꾸고, ‘쓰기’ 버튼으로 써요.' : 'Z와 X로 오른쪽 아래 아이템을 바꾸고, Q로 가운데 아이템을 써요.'); if (h.wt !== 'bow' && sharpLv() < 2 && h.sharp < G.stat.sharpMax * .55) tip('whet', `무기 날이 무뎌졌어요. ${T ? '갈기 버튼으로' : 'R로'} 갈면 다시 세져요.`);
}

/* ── 지도 ── 사냥터의 높낮이로 그린다. 작은 지도와 큰 지도가 같은 그림을 쓴다 */
const TINT = { spring: [[126, 132, 108], [226, 208, 184]], summer: [[122, 142, 116], [236, 222, 178]], autumn: [[134, 116, 88], [234, 200, 148]], winter: [[128, 140, 158], [232, 238, 244]], sky: [[104, 108, 150], [222, 208, 236]], village: [[132, 132, 104], [234, 218, 186]] };
function base() {
  const F = G.area, L = G.land; if (!F || !L) return null; if (X.mp?.id === F.id) return X.mp; const n = 160; let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = L.x0 + (i + .5) / n * L.size, z = L.x0 + (j + .5) / n * L.size; if (L.d(x, z) < 0) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); } }
  x0 -= 7; z0 -= 7; x1 += 7; z1 += 7; const w = x1 - x0, h = z1 - z0, k = Math.min(3.2, 900 / Math.max(w, h)), W = Math.ceil(w * k), H = Math.ceil(h * k), c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), im = x.createImageData(W, H), D = im.data, hs = new Float32Array(W * H), [A, B] = TINT[F.def.theme || F.id] || TINT.spring; let lo = 1e9, hi = -1e9;
  for (let j = 0, i = 0; j < H; j++) for (let q = 0; q < W; q++, i++) { const X0 = x0 + q / k, Z0 = z0 + j / k; hs[i] = L.h(X0, Z0); if (L.d(X0, Z0) < 0) { lo = Math.min(lo, hs[i]); hi = Math.max(hi, hs[i]); } }
  for (let j = 0, i = 0; j < H; j++) for (let q = 0; q < W; q++, i++) { const d = L.d(x0 + q / k, z0 + j / k), a = clamp(.5 - d * k * .5); if (a <= 0) continue; const y = hs[i], gx = (hs[i + (q < W - 1 ? 1 : 0)] - hs[i - (q ? 1 : 0)]) * k * .5, gz = (hs[i + (j < H - 1 ? W : 0)] - hs[i - (j ? W : 0)]) * k * .5, t = clamp((y - lo) / Math.max(3, hi - lo)), sh = clamp(.93 - gx * .55 - gz * .45, .55, 1.25), g = Math.hypot(gx, gz), ct = Math.abs(((y / 2.5 + 1e3) % 1) - .5) * 2.5, cl = clamp(1 - (ct - 1.25 + g * .9 / k + .02) * -40, 0, 1), wet = L.water > -50 ? clamp((L.water - y) * 4 + .3) : 0, e = clamp(1.6 + d * .75, 0, 1); for (let u = 0; u < 3; u++) { let v = (A[u] + (B[u] - A[u]) * t) * sh; v *= 1 - .26 * (1 - clamp(Math.abs(ct - 1.25) / Math.max(.02, g * .9 / k))) * (g > .015 ? 1 : 0); v += ([92, 158, 178][u] - v) * wet * .85; v += ([255, 250, 236][u] - v) * e * .55; D[i * 4 + u] = v; } D[i * 4 + 3] = a * 235; void cl; }
  x.putImageData(im, 0, 0); return X.mp = { id: F.id, c, x0, z0, w, h, k };
}
const arrow = (x, X0, Y, r, a, c) => { x.save(); x.translate(X0, Y); x.rotate(a); x.beginPath(); x.moveTo(0, -r * 1.25); x.lineTo(r * .86, r); x.lineTo(0, r * .5); x.lineTo(-r * .86, r); x.closePath(); x.fillStyle = c; x.fill(); x.stroke(); x.restore(); };
/* 지금 지도에 있어야 할 것들. big: 큰 지도 (좁은 간격으로도 겹치지 않는다) */
function things(big) {
  const k = big ? 'mkB' : 'mkS'; if (X[k] && X[k].id === G.area.id && X.tick - X[k].t < 12 && X.tick >= X[k].t) return X[k]; const F = G.area, q = G.q, L = [], M = [];
  if (onField()) { for (const n of F.nodes) if (n.n > 0) L.push({ k: n.t, x: n.x, z: n.z }); for (const o of G.objs) if (!o.dead && (o.k === 'gim' || o.k === 'vtrap' || o.k === 'ztrap' || o.k === 'keg' || o.k === 'bigkeg')) L.push({ k: o.k === 'bigkeg' ? 'keg' : o.k, x: o.x, z: o.z }); if (F.box) L.push({ k: 'box', x: F.box.x, z: F.box.z }); L.push({ k: 'camp', x: F.camp.x, z: F.camp.z }); if (q?.def.mon.length && q.tr < 3 && F.id !== 'sky' && !G.over) for (const t of F.traces) if (!t.got) M.push({ k: 'trace', x: t.x, z: t.z }); }
  else { for (const n of G.npcs || []) L.push({ k: n.id, x: n.x, z: n.z }); for (const p of G.spots || []) L.push({ k: p.id, x: p.x, z: p.z }); } return X[k] = { id: F.id, t: X.tick, L: spread(L, big ? base().w * .021 : 5.8, big ? Math.min(7, base().w * .034) : 6.7), M };
}
/* 갈무리할 몬스터와 잘린 꼬리, 살아 있는 몬스터: [그림, 자리, 모습] */
const known = m => { const q = G.q, sky = G.area.id === 'sky'; return q && (q.tr >= 3 || sky || m.met && gdist(m, G.me) < 50) && (m.st !== 'dead' || m.cap || carvable(m)); };
/* at(x,z,끝에 붙이기) → 화면 자리. s 크기, ang 화살표 방향 */
function icons(x, at, s, ang, big) {
  const F = G.area, h = G.me, q = G.q, f = onField(), T = things(big), put = (p, k, d, how) => { if (p) x.drawImage(mark(k, d * (p[2] ? .84 : 1), how), Math.round(p[0] - d * (p[2] ? .42 : .5)), Math.round(p[1] - d * (p[2] ? .42 : .5))); }, S1 = s * 2.6, S2 = s * 3.1, S3 = s * 3.9, beatA = .5 + .5 * Math.sin(G.t * .09), ring = (p, r) => { if (!p) return; x.globalAlpha = .45 + .55 * beatA; x.strokeStyle = '#ffe7ac'; x.lineWidth = s * .42; x.beginPath(); x.arc(p[0], p[1], r * (1.08 + .10 * beatA), 0, TAU); x.stroke(); x.globalAlpha = 1; };
  const need = f && !G.over && q?.def.type === 'gather' ? q.def.need[0] : ''; let nt = null, nd = 1e9; for (const t of T.M) { const d = Math.hypot(t.x - h.x, t.z - h.z); if (d < nd) { nd = d; nt = t; } } for (const n of T.L) { const p = at(n.x, n.z, n.k === 'camp'); if (n.k === need) ring(p, S1 / 2); put(p, n.k, n.k === 'camp' ? S2 : f && n.k !== 'box' ? S1 : S2 * .92); }
  /* 작은 지도 밖의 흔적은 가장 가까운 것 하나만 가장자리에 보여 준다 */ for (const t of T.M) put(at(t.x, t.z, t === nt), 'trace', S1 * 1.12); for (const t of G.tails) if (t.n > 0) put(at(t.x, t.z, 1), 'tail', S1 * 1.12);
  for (const m of G.mons) if (known(m)) put(at(m.x, m.z, 1), m.kind, S3 * (m.rage && m.st !== 'dead' && (G.t >> 3) % 2 ? 1.14 : 1), m.cap ? 'nap' : m.st === 'dead' ? 'dead' : m.rage ? 'rage' : '');
  const g = f ? null : X.goal?.at; if (g) { const p = at(g.x, g.z, 1); ring(p, S2 * .56); if (p) put([p[0], p[1] - (p[2] ? 0 : S2 * .86)], 'goal', S1 * 1.05); }
  x.strokeStyle = 'rgba(10,12,16,.85)'; x.lineWidth = s * .28; x.lineJoin = 'round'; for (const p of G.pals.values()) if (p.map === h.map) { const a = at(p.x, p.z, 1); arrow(x, a[0], a[1], s * 1.2, ang(p.ry), '#ff9fc2'); } const m = at(h.x, h.z); arrow(x, m[0], m[1], s * 1.25, ang(h.ry), '#fff');
}
/* 작은 지도: 보는 쪽이 늘 위 */
function mini() {
  const M = base(), c = el.miniC, h = G.me; if (!M || !c.clientWidth) return; const n = Math.round(c.clientWidth * Math.min(devicePixelRatio || 1, 2)); if (c.width !== n) c.width = c.height = n; const x = c.getContext('2d'), R = n / 2, r = R * .93, k = r / 40, yaw = G.cam.yaw, cs = Math.cos(yaw), sn = Math.sin(yaw), px = h.x, pz = h.z; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, n, n); x.save(); x.beginPath(); x.arc(R, R, r, 0, TAU); x.clip(); x.fillStyle = 'rgba(13,16,21,.62)'; x.fillRect(0, 0, n, n); x.imageSmoothingQuality = 'high';
  x.setTransform(-cs * k, -sn * k, sn * k, -cs * k, R, R); x.globalAlpha = .92; x.drawImage(M.c, M.x0 - px, M.z0 - pz, M.w, M.h); x.globalAlpha = 1; x.setTransform(1, 0, 0, 1, 0, 0); const g = x.createRadialGradient(R, R, 0, R, R, r * .8); g.addColorStop(0, 'rgba(255,250,230,.34)'); g.addColorStop(1, 'rgba(255,250,230,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(R, R); x.arc(R, R, r, -PI / 2 - .52, -PI / 2 + .52); x.closePath(); x.fill(); const v = x.createRadialGradient(R, R, r * .72, R, R, r); v.addColorStop(0, 'rgba(8,10,14,0)'); v.addColorStop(1, 'rgba(8,10,14,.5)'); x.fillStyle = v; x.fillRect(0, 0, n, n); x.restore();
  x.lineWidth = Math.max(1, n * .007); x.strokeStyle = 'rgba(244,239,228,.78)'; x.beginPath(); x.arc(R, R, r, 0, TAU); x.stroke(); x.save(); x.translate(R - sn * r, R + cs * r); x.rotate(Math.atan2(-sn, -cs)); x.fillStyle = '#e9c27a'; x.beginPath(); x.moveTo(0, -n * .038); x.lineTo(n * .027, n * .02); x.lineTo(-n * .027, n * .02); x.fill(); x.restore();
  icons(x, (a, b, cl) => { const dx = a - px, dz = b - pz, X0 = (-dx * cs + dz * sn) * k, Y = -(dx * sn + dz * cs) * k, d = Math.hypot(X0, Y), m = r - n * .042; if (d > m) { if (!cl) return null; return [R + X0 / d * m, R + Y / d * m, 1]; } return [R + X0, R + Y]; }, n * .039, a => yaw - a);
}
function map(v) {
  X.mapOn = v ?? !X.mapOn; if (!onMap() || G.talk || G.menu) X.mapOn = false; const e = $('#map'); e.hidden = !X.mapOn; if (!X.mapOn) return; const F = G.area, M = base(); SND.play('ui');
  /* 지도에 있는 것마다 그림과 이름, 남은 수 */
  const f = onField(), T = things(1), n = {}, leg = [], add = (k, how, c, name) => leg.push(`<span>${markSvg(k, how)}${name || markName(k)}${c > 1 ? `<b>${c}</b>` : ''}</span>`), tri = (c, t) => leg.push(`<span><svg class="mk" viewBox="0 0 32 32" aria-hidden="true"><path d="M16 3L26 27L16 21L6 27Z" fill="${c}" stroke="#12151b" stroke-width="2"/></svg>${t}</span>`); tri('#fff', '나'); if (G.pals.size) tri('#ff9fc2', '친구');
  if (f) { add('camp'); for (const o of [...F.nodes.filter(o => o.n > 0).map(o => o.t), ...T.L.filter(o => !F.nodes.some(q => q.t === o.k)).map(o => o.k), ...T.M.map(o => o.k)]) n[o] = (n[o] || 0) + 1; for (const m of G.mons) if (known(m)) add(m.kind, m.cap ? 'nap' : m.st === 'dead' ? 'dead' : '', 0, m.cap ? '포획한 몬스터' : m.st === 'dead' ? '갈무리할 것' : ''); if (n.trace) add('trace', '', n.trace); if (G.tails.some(t => t.n > 0)) add('tail'); for (const k of ['herb', 'mush', 'hive', 'bug', 'fruit', 'crop', 'vine', 'ore', 'bone', 'gim', 'box', 'vtrap', 'ztrap', 'keg']) if (n[k]) add(k, '', n[k]); }
  const names = f ? F.rooms.map(r => [r.x, r.z, r.n, '']) : T.L.map(o => [o.x, o.z, markName(o.k), 'at']); if (!f && X.goal?.at) add('goal');
  e.innerHTML = `<div class="mapb" style="--r:${(M.w / M.h).toFixed(3)}"><h2>${esc(F.def.n)}<span>${isTouch() ? '<button data-map>닫기</button>' : '<kbd>M</kbd> 닫기'}</span></h2><div class="mapw"><canvas></canvas>${names.map(([x, z, t, c]) => `<span class="${c}" style="left:${((x - M.x0) / M.w * 100).toFixed(1)}%;top:${((z - M.z0) / M.h * 100).toFixed(1)}%">${esc(t)}</span>`).join('')}</div><p class="leg">${leg.join('')}</p></div>`; bigDots(); if (f) clear();
}
/* 장소 이름이 그림을 가리지 않게, 방 안에서 가장 빈 자리로 옮긴다 */
function clear() {
  const M = base(), F = G.area, w = $('#map .mapw'), W = w.clientWidth, H = w.clientHeight, k = W / M.w, T = things(1), r = Math.max(W * .0125, H * .02) * 1.45, pts = [...T.L, ...T.M, ...G.tails, G.me, ...G.mons.filter(known).map(m => ({ x: m.x, z: m.z, R: 1.5 }))].map(o => [(o.x - M.x0) * k, (o.z - M.z0) * k, r * (o.R || 1)]), done = [];
  F.rooms.forEach((R, i) => { const s = w.querySelectorAll('span')[i], a = s.offsetWidth / 2, b = s.offsetHeight / 2, cx = (R.x - M.x0) * k, cy = (R.z - M.z0) * k; let bx = cx, by = cy, best = 1e9; const far = Math.max(b * 1.7, R.r * k * .86); for (let v = -12; v <= 12; v++) for (let u = -12; u <= 12; u++) { const x = cx + u * b * .6, y = cy + v * b * .6, o = Math.hypot(x - cx, y - cy); if (o > far) continue; let c = o / b * .20; for (const [px, py, q] of pts) { const dx = Math.max(0, Math.abs(px - x) - a), dy = Math.max(0, Math.abs(py - y) - b), d = q - Math.hypot(dx, dy); if (d > 0) c += 1.2 + d / q * 3; } for (const [px, py, pa, pb] of done) if (Math.abs(px - x) < a + pa + 4 && Math.abs(py - y) < b + pb + 3) c += 8; for (const e of [-1, 0, 1]) if (G.land.d(M.x0 + (x + e * a) / k, M.z0 + y / k) > -1) c += 1.6; if (c < best) { best = c; bx = x; by = y; } } done.push([bx, by, a, b]); s.style.left = (bx / W * 100).toFixed(1) + '%'; s.style.top = (by / H * 100).toFixed(1) + '%'; });
}
function bigDots() { const M = base(), c = $('#map canvas'); if (!c || !M) return; const w = Math.round(c.clientWidth * Math.min(devicePixelRatio || 1, 2)); if (!w) return; const H = Math.round(w * M.h / M.w); if (c.width !== w) { c.width = w; c.height = H; } const x = c.getContext('2d'), k = w / M.w; x.clearRect(0, 0, w, H); x.imageSmoothingQuality = 'high'; x.drawImage(M.c, 0, 0, w, H); icons(x, (a, b) => [(a - M.x0) * k, (b - M.z0) * k], Math.max(w * .0125, H * .02), a => PI - a, 1); }

/* ── 대화 ── */
export function say(who, lines, done) {
  const n = G.npcs?.find(n => n.id === who), T = isTouch(); X.talk = { who, lines: [...lines], i: 0, c: 0, done }; G.talk = true; In.clear(); body.add('talk'); map(false); UI.face(who, 1);
  $('#talk').innerHTML = `<div class="say"><h4>${ORN()}${esc(n ? n.n : S.v.name)}</h4>${T || lines.length < 2 ? '' : '<span class="skip"><kbd>Esc</kbd> 건너뛰기</span>'}<hr><p></p><div class="more" hidden>${T ? '화면을 눌러 계속' : '<kbd>E</kbd> 계속'}</div></div>`; $('#talk').hidden = false; line();
}
/* 말소리를 아직 못 불러왔을 때 대신 내는 소리의 높이 */
const VOX = { elder: .80, smith: .70, cook: 1.02, shop: 1.22, gem: 1.12, bean: 1.6 };
function line() { const q = X.talk, p = $('#talk p'), t = q.lines[q.i], v = SND.say(q.who, t); q.c = 0; p.textContent = ''; $('#talk .more').hidden = true; clearInterval(q.t); q.t = setInterval(() => { q.c++; p.textContent = t.slice(0, q.c); if (!v && q.c % 3 === 0 && /[가-힣]/.test(t[q.c - 1])) SND.play('talk', { rate: VOX[q.who] || 1 }); if (q.c >= t.length) lineEnd(); }, 26); UI.gesture(q.who, t); }
const lineEnd = () => { const q = X.talk; clearInterval(q.t); q.c = q.lines[q.i].length; $('#talk p').textContent = q.lines[q.i]; const m = $('#talk .more'); m.hidden = false; m.classList.add('go'); };
export function next() { const q = X.talk; if (!q) return; if (q.c < q.lines[q.i].length) { lineEnd(); return; } SND.play('ui'); if (++q.i < q.lines.length) { line(); return; } hush(); q.done?.(); if (!G.menu && !G.talk) In.grab(); }
export function hush() { const q = X.talk; if (!q) return; clearInterval(q.t); SND.unsay(q.who); X.talk = null; $('#talk').hidden = true; G.talk = false; body.remove('talk'); UI.face(q.who, 0); In.clear(); }
export function story(ch) { S.v.told[ch] = 1; save(); say('elder', STORY[ch], () => { if (ch === 0) tip('v0', isTouch() ? '화면 왼쪽을 누르고 밀어 움직이고, 오른쪽 버튼으로 공격해요. 꽃잎 표시가 있는 곳으로 가 봐요!' : 'WASD로 걷고 마우스로 둘러봐요. 꽃잎 표시가 있는 곳으로 가 봐요!'); /* 초대 링크로 처음 온 사람: 첫 이야기가 끝나면 바로 친구의 방으로 */ if (ch === 0 && !NET.on && /^#join-[A-Z2-9]{5}$/i.test(location.hash)) UI.invited(); if (ch === 6) UI.open('ending'); }); }
function npc(id) {
  if (id === 'elder') { if (!S.v.told[S.v.ch]) { story(S.v.ch); return; } const k = QUEST.find(q => q.key && q.ch === S.v.ch), T = oneTip(); say('elder', k ? [`지금은 ‘${k.n}’ 의뢰가 급해요. 의뢰판에서 받을 수 있답니다.`, '아참, 이것도 알아 둬요. ' + T] : ['계절이 다시 흐르니 좋네요. 천천히 쉬다 가요.', T]); return; } S.v.told[id] = 1; UI.open(id);
}
function spot(id) { if (id === 'board' || id === 'gate') UI.open('board'); else if (id === 'home') UI.open('home'); else if (id === 'fire') UI.rest(); }

/* ── 불러오는 동안 ── */
let done0 = [0, 0], shown = 0, ot = 0;
const bar = () => { const [d, n] = done0, k = prog.n > n ? (prog.d - d) / (prog.n - n) : 0; shown = Math.max(shown, k * .74 + prog.p * .24); const i = $('#load .pg i'); if (i) i.style.width = shown * 100 + '%'; };
function load(on, def) {
  const e = $('#load'); clearTimeout(ot); if (!on) { const i = $('.pg i', e); if (i) i.style.width = '100%'; e.classList.add('out'); ot = setTimeout(() => { e.hidden = true; e.replaceChildren(); }, 560); prog.on = null; if (onMap()) In.grab(); return; }
  noBanner(); $('#mtitle').hidden = true; cine(false); map(false); const p = bigPic('f_' + def.f); e.style.backgroundImage = p ? `url(${p})` : ''; e.innerHTML = `<div class="lt"><p>${esc(def.type ? FIELD[def.f].n + ' · ' + QTYPE[def.type] : def.sub || '')}</p><h2>${esc(def.n)}</h2><p class="tip">${esc(def.tip || oneTip())}</p></div>${ORN('', 1)}<div class="pg"><i></i></div>`; e.hidden = false; e.classList.remove('out'); done0 = [prog.d, prog.n]; shown = prog.p = 0; prog.on = bar;
}
function fatal(e) {
  const d = $('#oops'), m = String(e?.message || e), [h, t] = m === 'lost' ? ['그래픽 장치가 잠깐 멈췄어요', '저장한 내용은 그대로 있어요. 다시 열면 화면 품질을 한 단계 낮춰서 이어 갈게요.'] : /webgl|context/i.test(m) ? ['이 브라우저에서는 3D를 그릴 수 없어요', '크롬이나 엣지 최신판에서 열어 주세요. 그래도 안 되면 브라우저 설정에서 ‘하드웨어 가속’을 켜 주세요.'] : ['불러오다가 멈췄어요', '인터넷 연결을 확인하고 다시 열어 주세요. 저장한 내용은 그대로 있어요.'];
  d.innerHTML = `${ORN('', 1)}<h2 class="serif">${h}</h2><p>${t}</p><button class="bt hot big">다시 열기</button>`; d.hidden = false; $('button', d).onclick = () => location.reload();
}

/* ── 손가락 조작 ── 왼쪽은 걷기, 오른쪽은 둘러보기와 단추 */
const PADS = [['atk', '공격', 1.6, 2.2, 6.2], ['roll', '구르기', 8.2, 1.4, 4.6], ['sp', '특수', 7.2, 6.4, 4.4], ['act', '행동', 2.4, 9.2, 4.4], ['item', '쓰기', 12.8, 4.2, 4], ['whet', '갈기', 11.6, 8.6, 3.6], ['lock', '시선', 7.2, 11.4, 3.6], ['map', '지도', 11.4, 24, 3.2], ['menu', '메뉴', 1.4, 24, 3.4]];
function pad() {
  el.pad.innerHTML = `<div id="look"></div><div id="stick"><i></i><u></u></div>${PADS.map(([k, n, x, y, w]) => `<button data-k="${k}" class="${k}" style="--x:${x}em;--y:${y}em;--w:${w}em">${n}</button>`).join('')}`; const st = $('#stick'), ring = $('i', st), nub = $('u', st), lk = $('#look'); let id = null, cx = 0, cy = 0, li = null, lx = 0, ly = 0; const to = (e, x, y) => e.style.transform = `translate(${x}px,${y}px)`, rest = () => { const b = st.getBoundingClientRect(); to(ring, b.width * .42, b.height - b.width * .42); to(nub, b.width * .42, b.height - b.width * .42); };
  st.addEventListener('pointerdown', e => { e.preventDefault(); SND.init(); In.touch = true; id = e.pointerId; const b = st.getBoundingClientRect(); cx = e.clientX; cy = e.clientY; to(ring, cx - b.left, cy - b.top); to(nub, cx - b.left, cy - b.top); st.setPointerCapture(id); }); st.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const b = st.getBoundingClientRect(), r = ring.offsetWidth / 2, dx = (e.clientX - cx) / r, dy = (e.clientY - cy) / r, l = Math.hypot(dx, dy) || 1, k = Math.min(1, l); In.ax = k < .18 ? 0 : dx / l * k; In.ay = k < .18 ? 0 : -dy / l * k; In.hold.run = l > 1.25 ? 1 : 0; to(nub, cx - b.left + dx / l * k * r, cy - b.top + dy / l * k * r); }); const up = e => { if (e.pointerId !== id) return; id = null; In.ax = In.ay = 0; In.hold.run = 0; rest(); }; st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up); X.rest = rest; /* 장면이 끝나 조작판이 다시 나타날 때도 제자리로 */ new ResizeObserver(() => { if (id === null) rest(); }).observe(st);
  lk.addEventListener('pointerdown', e => { e.preventDefault(); SND.init(); In.touch = true; li = e.pointerId; lx = e.clientX; ly = e.clientY; lk.setPointerCapture(li); }); lk.addEventListener('pointermove', e => { if (e.pointerId !== li) return; In.dx += (e.clientX - lx) * 2.2; In.dy += (e.clientY - ly) * 2; lx = e.clientX; ly = e.clientY; }); const un = e => { if (e.pointerId === li) li = null; }; lk.addEventListener('pointerup', un); lk.addEventListener('pointercancel', un);
  for (const b of $$('button', el.pad)) { const k = b.dataset.k; b.addEventListener('pointerdown', e => { e.preventDefault(); SND.init(); In.touch = true; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch { /* 괜찮다 */ } if (k === 'menu') { UI.open('pause'); return; } if (k === 'map') { map(); return; } In.hold[k] = 1; In.press(k); }); const off = () => { b.classList.remove('on'); In.hold[k] = 0; }; b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); }
}

/* ── 자판으로 다루기 ── */
/* 결과 창은 저절로 열리므로, 싸우던 손이 바로 닫아 버리지 않게 잠깐 기다린다 */
export const early = () => X.scr?.id === 'result' && performance.now() - X.openT < 700;
function key(e) {
  const c = e.code; if (e.ctrlKey || e.metaKey || e.altKey) return false; if (early()) return true; if (G.talk === 'cine') { if (['Space', 'Enter', 'KeyE', 'Escape'].includes(c)) { if (!e.repeat) G.cam.skip = 1; return true; } return false; } if (G.talk) { if (['Space', 'Enter', 'KeyE', 'KeyF', 'KeyJ', 'NumpadEnter'].includes(c)) { if (!e.repeat) next(); } else if (c === 'Escape') { const q = X.talk; hush(); q?.done?.(); } return true; }
  if (X.scr || G.mode === 'title') {
    if (c === 'Escape' || c === 'KeyI' && X.scr) { if (X.scr && !e.repeat) UI.back(); return true; } const D = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] }[c]; if (D) { const a = document.activeElement; if (a?.type === 'range' && D[0]) return false; move(D); return true; }
    if (c === 'KeyZ' || c === 'KeyX') { const t = $$('#panel .tabs [data-a]'), i = t.findIndex(b => b.getAttribute('aria-selected') === 'true'); if (t.length) t[(i + (c === 'KeyX' ? 1 : -1) + t.length) % t.length].click(); return true; } if (['Space', 'Enter', 'KeyE', 'KeyJ', 'NumpadEnter'].includes(c)) { const a = document.activeElement; if (a?.matches('button,[data-a]') && !e.repeat) a.click(); return true; } return false;
  }
  if (!onMap()) return c === 'Tab'; if (X.mapOn && c === 'Escape') { map(false); return true; } if (c === 'Escape' || c === 'KeyI') { UI.open('pause'); return true; } if (c === 'KeyM' || c === 'Tab') { if (!e.repeat) map(); return true; } if (c === 'KeyH') { UI.open('help'); return true; } if (c === 'KeyN') { if (!e.repeat) { const o = S.v.opt; o.bgm = o.bgm ? 0 : .5; SND.set(); toast(o.bgm ? '음악을 켰어요.' : '음악을 껐어요.'); } return true; } if (c === 'Enter' && onField() && G.over) { if (G.q.clear > 30 && !e.repeat) G.q.clear = 1; return true; } return false;
}
function move([dx, dy]) {
  const box = X.scr ? $('#panel') : $('#title'), A = $$('button:not([disabled]),input,textarea,[tabindex="0"]', box).filter(b => b.offsetParent && b.tabIndex >= 0), a = document.activeElement; if (!A.length) return; if (!a || !box.contains(a)) { A[0].focus(); return; } const r = a.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; let b = null, bd = 1e9;
  for (const o of A) { if (o === a) continue; const q = o.getBoundingClientRect(), X0 = clamp(x, q.left, q.right), Y = clamp(y, q.top, q.bottom), ox = q.left + q.width / 2 - x, oy = q.top + q.height / 2 - y; if (dx ? ox * dx < 6 : oy * dy < 6) continue; const d = dx ? Math.abs(X0 - x) + Math.abs(Y - y) * 3.2 : Math.abs(Y - y) + Math.abs(X0 - x) * 2.2; if (d < bd) { bd = d; b = o; } } if (b) { b.focus(); b.scrollIntoView({ block: 'nearest' }); SND.play('ui'); }
}
/* 마우스가 풀렸다: Esc 를 눌렀거나 다른 창으로 갔다 */
const unheld = () => { if (X.unheld || !onMap() || G.menu || isTouch()) return; X.unheld = 1; toast('화면을 한 번 클릭하면 마우스로 둘러볼 수 있어요.'); };
const unlocked = () => { if (!onMap() || G.menu) return; if (G.talk === 'cine') { G.cam.skip = 1; return; } if (!G.talk) UI.open('pause'); };

export function initUI(ACT) {
  for (const [k, s] of Object.entries({ hud: '#hud', vit: '#vit', wp: '#wp', hp: '#hp', hpB: '#hp>div', hpR: '#hp .red', hpC: '#hp .cur', sta: '#sta', stB: '#sta>div', stC: '#sta .cur', stL: '#sta .lost', buffs: '#buffs', pals: '#pals', clock: '#clock', time: '#time', faint: '#faint', coin: '#coin', goal: '#goal', hint: '#hint', mons: '#mons', mini: '#mini', miniC: '#mini canvas', item: '#item', combo: '#combo', ride: '#ride', rideB: '#ride i', lock: '#lock', act: '#act', way: '#way', near: '#near', invite: '#invite', title: '#title', pad: '#pad' })) el[k] = $(s);
  el.hpB.style.setProperty('--u', '.165em'); $('#way').insertAdjacentHTML('afterbegin', ORN()); body.toggle('touch', isTouch()); pad();
  /* 누르기 시작한 단추와 뗀 단추가 같을 때만 눌린 것으로 친다. 손가락을 떼기 전에 새로 열린 창의 단추가 눌리는 일을 막는다 */
  let dn = '', dnT = false; addEventListener('pointerdown', e => { const t = e.target.closest ? e.target : null, b = t?.closest('[data-a]'); dn = b ? b.dataset.a : ''; dnT = !!t?.closest('#talk'); }, true);
  document.addEventListener('click', e => { SND.init(); const b = e.target.closest?.('[data-a]'); if (!b || b.disabled || (e.detail && (dn !== b.dataset.a || early())) || (b.classList.contains('scrim') && performance.now() - X.openT < 400)) return; const [a, ...x] = b.dataset.a.split('|'); ACT[a]?.(...x); });
  const desc = e => { const b = e.target.closest?.('[data-i]'); if (b) UI.desc(b.dataset.i); }, pn = $('#panel'); pn.addEventListener('pointerover', desc); pn.addEventListener('focusin', desc); pn.addEventListener('input', e => { const f = e.target.dataset.in; if (f && ACT[f]) ACT[f](e.target.value, e.target); });
  $('#talk').addEventListener('click', e => { if (!e.detail || dnT) next(); }); $('#lbx').addEventListener('click', () => { if (G.talk === 'cine') G.cam.skip = 1; }); $('#map').addEventListener('click', e => { if (e.target.closest('[data-map]')) map(false); });
  Object.assign(UI, { hud, mode, hint, toast, got, banner, finish, title, fade, cine, beastNote, load, fatal, key, unlocked, unheld, say, hush, npc, spot, camp: () => UI.open('camp'), turn: d => nextItem(d), clearToasts: () => $('#toasts').replaceChildren(), base, map });
}
void NPCSAY; void glyph;
