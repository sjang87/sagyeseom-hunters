'use strict';
/* 화면 위에 얹는 것들: 상태 표시, 알림, 대화, 지도, 첫 화면 */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pic = (u, c = '') => `<img class="ic ${c}" src="${u}" alt="" draggable="false">`;
const itemPic = (id, c) => pic(icon(...ITEM[id].i), c);
const clock = s => `${s / 60 | 0}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1) - 0xac00; return w + (c >= 0 && c < 11172 && c % 28 ? a : b); };
const isTouch = () => matchMedia('(pointer: coarse)').matches;
const oneTip = () => { const t = pick(TIPS); return isTouch() ? t : t.replace('행동 버튼을', 'E를'); };

/* 도트 테두리: 9조각으로 나눠 늘인다 */
function frame9(fill, hi, lo, edge = INK, dots) {
  const p = P(24, 24); p.rect(2, 0, 20, 24, edge).rect(0, 2, 24, 20, edge).rect(1, 1, 22, 22, edge).rect(2, 2, 20, 20, fill).rect(2, 2, 20, 1, hi).rect(2, 2, 1, 20, hi).rect(2, 21, 20, 1, lo).rect(21, 2, 1, 20, lo).set(2, 2, edge).set(21, 2, edge).set(2, 21, edge).set(21, 21, edge); if (dots) for (const [x, y] of [[4, 4], [19, 4], [4, 19], [19, 19]]) p.set(x, y, dots); return p.spr().toDataURL();
}
/* 그림을 통째로 이미지로 (도감, 의뢰판) */
const urlCache = {};
/* how: true면 아직 못 만난 그림자, 'dead'면 토벌한 모습, 'nap'이면 포획한 모습 */
function monUrl(kind, how) {
  const dark = how === true, nap = how === 'nap', k = kind + (how || ''), W = 300, H = 200; if (urlCache[k]) return urlCache[k]; const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), m = { kind, st: how === 'dead' ? 'dead' : nap ? 'sleep' : '', dk: 999, nc: how === 'dead' ? 1 : 0, sitK: nap ? 1 : 0, x: 170, y: 160, z: 0, face: 1, t: 40, walk: .6, eye: nap ? 'shut' : 'open', brk: {}, sev: false, p: newPose(), scale: 1, flash: 0, rage: 0, pois: 0, hard: 0, fade: 1 }; drawMonster(x, m, 0, 0); if (dark) { x.globalCompositeOperation = 'source-in'; x.fillStyle = '#4b3d63'; x.fillRect(0, 0, W, H); }
  const d = x.getImageData(0, 0, W, H).data; let a = W, b = 0, e = H, f = 0; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (d[(j * W + i) * 4 + 3]) { a = Math.min(a, i); b = Math.max(b, i); e = Math.min(e, j); f = Math.max(f, j); } const o = document.createElement('canvas'); o.width = b - a + 1; o.height = f - e + 1; o.getContext('2d').drawImage(c, -a, -e); return urlCache[k] = o.toDataURL();
}
function faceUrl(look, key, dir = 'down', full) { const k = 'f' + key + dir + (full ? 1 : 0); if (!urlCache[k]) { const s = hunterSheet(look, key)[dir][0], c = document.createElement('canvas'); c.width = full ? 28 : 24; c.height = full ? 34 : 22; c.getContext('2d').drawImage(s, full ? 0 : -2, 0); urlCache[k] = c.toDataURL(); } return urlCache[k]; }
const meFace = (full, s = SAVE) => faceUrl(playerLook(s), lookKey(s), 'down', full);
const npcFace = id => faceUrl(NPCLOOK[id], 'npc_' + id);
const TONE = { village: ['#e9862f', '#a34f17'], quest: ['#1f9e93', '#0f625d'], smith: ['#e0702c', '#93400f'], gem: ['#8657d6', '#4c2b8f'], cook: ['#e0648d', '#96305a'], shop: ['#5b7fd6', '#2c478f'], home: ['#4a9b58', '#25653a'], elder: ['#4a9b58', '#25653a'], net: ['#e0648d', '#96305a'], sys: ['#5f5a86', '#36325c'] };

const UI = {
  goal: null, openT: 0, tick: 0, hc: {}, fs: 16,
  size(dpr) {
    const T = clamp(Math.min(innerWidth / 60, innerHeight / 38), 15, 24); let b = null; for (const [f, u] of [['Galmuri11', 12], ['Galmuri14', 15]]) for (let n = 1; n < 12; n++) { const s = u * n / dpr; if (s < 14.4) continue; const d = Math.abs(s - T); if (!b || d < b.d) b = { d, f, s }; }
    const pn = Math.max(1, Math.round(b.s * dpr / 11)), r = document.documentElement.style; r.setProperty('--fs', b.s + 'px'); r.setProperty('--ff', b.f === 'Galmuri14' ? 'Galmuri14,Galmuri11' : 'Galmuri11,Galmuri14'); r.setProperty('--px', pn / dpr + 'px'); r.setProperty('--hx', Math.max(1.5, pn / dpr) + 'px'); [['--i1', 1.05], ['--i2', 1.9], ['--i3', 3.8], ['--i4', 3.2]].forEach(([k, m]) => r.setProperty(k, Math.max(1, Math.round(b.s * dpr / 16 * m)) / dpr + 'px')); this.fs = b.s; this.mapDirty = 1;
  },
  init() {
    const ico = $('link[rel=icon]'); if (ico) ico.href = S.bean[0][0].toDataURL(); const r = document.documentElement.style, F = { fr: frame9('#f4f8ee', '#ffffff', '#cddbc6', INK), 'fr-in': frame9('#e4eddd', '#cddbc6', '#ffffff', '#a9bca4'), 'fr-hud': frame9('#3a2a4d', '#5b4675', '#2f2140', INK), 'bt': frame9('#ffffff', '#ffffff', '#c3d2bd', INK), 'bt-hot': frame9('#ffb63d', '#ffe08a', '#d9822a', INK), 'bt-on': frame9('#ffe9a8', '#fffbe0', '#e0b04a', INK), 'bt-no': frame9('#d9dfd5', '#e6ebe2', '#c4ccbf', '#8d8896'), 'fr-gold': frame9('#fff3c9', '#ffffff', '#f0c45a', '#a3632a', '#ffb63d'), 'fr-say': frame9('#fffaf0', '#ffffff', '#ecd9bd', INK) };
    const tri = (a, b) => { const p = P(6, 11); for (let i = 0; i < 6; i++) p.rect(a + b * i, i, 1, 11 - i * 2, '#ffe98f'); return p.spr().toDataURL(); }; F.ar = tri(0, 1); F.al = tri(5, -1); F.ck = P(9, 8).line(1, 3, 3, 6, '#fff').line(2, 3, 3, 5, '#fff').line(3, 6, 7, 1, '#fff').line(4, 6, 8, 1, '#fff').spr().toDataURL();
    for (const k in F) r.setProperty('--' + k, `url(${F[k]})`);
    /* 누르기 시작한 단추와 뗀 단추가 같을 때만 눌린 것으로 친다. 손가락을 떼기 전에 새로 열린 창의 단추가 눌리는 일을 막는다 */
    addEventListener('pointerdown', e => { const t = e.target.closest ? e.target : null, b = t && t.closest('[data-a]'); this.dn = b ? b.dataset.a : ''; this.dnT = !!(t && t.closest('#talk')); }, true);
    $('#ui').addEventListener('click', e => { Snd.init(); const b = e.target.closest('[data-a]'); if (!b || b.disabled || (e.detail && (this.dn !== b.dataset.a || this.early())) || (b.classList.contains('scrim') && performance.now() - this.openT < 400)) return; const [a, ...x] = b.dataset.a.split('|'); if (!ACT[a]) return; ACT[a](...x); });
    const desc = e => { const b = e.target.closest && e.target.closest('[data-i]'); if (b) this.desc(b.dataset.i); }; $('#panel').addEventListener('pointerover', desc); $('#panel').addEventListener('focusin', desc); $('#panel').addEventListener('input', e => { const f = e.target.dataset.in; if (f && ACT[f]) ACT[f](e.target.value, e.target); }); $('#talk').addEventListener('click', e => { if (!e.target.closest('[data-a]') && (!e.detail || this.dnT)) this.next(); }); this.pad();
  },

  /* ── 알림 ── */
  clearToasts() { $('#toasts').textContent = ''; },
  toast(t, c = '', img) { if ($$('#toasts .toast:not(.out)').some(e => e.textContent === t)) return; const d = document.createElement('div'); d.className = 'toast ' + c; d.innerHTML = (img ? pic(img) : '') + `<span>${esc(t)}</span>`; const box = $('#toasts'); box.append(d); while (box.children.length > 4) box.firstChild.remove(); setTimeout(() => d.classList.add('out'), 4200); setTimeout(() => d.remove(), 4700); },
  got(id, n) { const box = $('#gots'), o = $(`[data-g="${id}"]`, box); if (o) { o.n += n; $('b', o).textContent = '×' + o.n; o.style.animation = 'none'; void o.offsetWidth; o.style.animation = ''; clearTimeout(o.x); o.x = setTimeout(() => o.remove(), 2600); return; } const d = document.createElement('div'); d.className = 'got' + (ITEM[id].r > 4 ? ' rare' : ''); d.dataset.g = id; d.n = n; d.innerHTML = `${itemPic(id)}<span>${ITEM[id].n}</span><b>×${n}</b>`; box.append(d); while (box.children.length > 5) box.firstChild.remove(); d.x = setTimeout(() => d.remove(), 2600); },
  /* 가운데를 가로지르는 띠. 의뢰가 끝나면(done, lost) 화면 전체가 함께 어두워진다 */
  banner(a, b, t = 150, c = '') {
    const d = $('#banner'), hop = c === 'done' ? pic(this.beanPic()) : ''; d.className = c; d.innerHTML = `<div class="band"><strong>${hop}<span>${c ? [...a].map((ch, i) => `<i style="--n:${i}">${ch === ' ' ? '&nbsp;' : esc(ch)}</i>`).join('') : esc(a)}</span>${hop}</strong>${b ? `<p>${esc(b)}</p>` : ''}</div>`; d.hidden = false; this.bandY = [d.firstChild.offsetTop, d.firstChild.offsetTop + d.firstChild.offsetHeight];
    clearTimeout(this.bt); this.bt = setTimeout(() => { d.classList.add('out'); this.bt = setTimeout(() => { d.hidden = true; this.bandY = null; }, 450); }, t * 1000 / 60);
  },
  noBanner() { clearTimeout(this.bt); this.bandY = null; $('#banner').hidden = true; },
  beanPic() { return faceUrl.bean || (faceUrl.bean = S.bean[0][0].toDataURL()); },
  fade(f, text = '') { const d = $('#fade'); d.firstChild.textContent = text; d.className = 'on'; clearTimeout(this.ft); this.ft = setTimeout(() => { try { f(); } finally { requestAnimationFrame(() => requestAnimationFrame(() => d.className = '')); } }, 340); },
  beastNote(k, kind) {
    const n = MON[kind] ? MON[kind].n : '', T = { move: [`${josa(n, '이', '가')} 다른 곳으로 떠나요. 홀씨를 따라가요!`], limp: [`${josa(n, '이', '가')} 다리를 절며 쉴 곳으로 도망쳐요!`, 'good'], nap: [`${josa(n, '이', '가')} 쉴 곳에서 잠들었어요. 살금살금 다가가요.`], weak: [`${n}의 힘이 거의 빠졌어요!`, 'good'], tired: [`${josa(n, '이', '가')} 지쳤어요. 지금이 기회!`, 'good'], stun: ['머리가 핑! 기절했어요!', 'good'], poison: ['독이 퍼졌어요!', 'good'], sleepy: ['꾸벅… 잠들었어요. 첫 공격은 두 배!', 'good'], strong: ['아직 힘이 남아서 포획할 수 없어요. 힘을 더 빼요!'], next: [`이번에는 ${josa(n, '이', '가')} 나타났어요!`, 'bad'], phase1: ['여름의 힘! 파도 사이 빈 길로 들어가요.', 'bad'], phase2: ['가을의 힘! 회오리를 피해 움직여요.', 'bad'], phase3: ['겨울의 힘! 고드름 그림자를 조심해요.', 'bad'] }[k]; if (T) this.toast(T[0], T[1], monUrl(kind)); if (k === 'limp' || k === 'weak') this.capTip();
  },
  /* 두 줄이 되는 글은 두 줄의 길이를 비슷하게 */
  even(p) { const h = p.offsetHeight; let a = p.offsetWidth * .4, b = p.offsetWidth; if (h < parseFloat(getComputedStyle(p).fontSize) * 2) return; while (b - a > 3) { const m = (a + b) / 2; p.style.width = m + 'px'; if (p.offsetHeight > h) a = m; else b = m; } p.style.width = Math.ceil(b) + 'px'; },
  /* 처음 한 번만 보여 주는 도움말. 앞의 것을 읽을 시간은 남겨 두고, 급한 것(now)은 바로 바꾼다 */
  tip(id, t, now) { if (!SAVE || SAVE.told['t_' + id] || ($('#tips').firstChild && !(now && !this.tipNow) && performance.now() - this.tipT < (now ? 3000 : 5000))) return; SAVE.told['t_' + id] = 1; this.tipT = performance.now(); this.tipNow = now; const d = document.createElement('div'); d.className = 'tipc'; d.innerHTML = `${pic(this.beanPic())}<p>${esc(t)}</p>`; $('#tips').replaceChildren(d); this.even($('p', d)); { const r = d.getBoundingClientRect(); this.tipR = [r.left, r.top, r.right, r.bottom]; } Snd.play('hi'); clearTimeout(this.tt); this.tt = setTimeout(() => d.remove(), 11000); },
  capTip() { this.tip('cap', '약해진 몬스터는 함정에 빠뜨리고 자장가 방울 2개를 던지면 포획할 수 있어요. 보상이 더 많아요.', 1); },
  autoTip() {
    const h = G.me, q = G.q; if (!q || G.mode !== 'field' || this.bandY || q.end > 0 || (G.over && !G.win)) return; const T = isTouch(), m = nearMon(h.x, h.y, 200);
    if (G.mons.some(carvable)) this.tip('carve', '쓰러진 몬스터 곁에서 ' + (T ? '행동 버튼을' : 'E를') + ' 누르면 세 번까지 갈무리할 수 있어요.');
    if (G.tails.some(t => t.n > 0 && t.t > 70)) this.tip('tail', '잘린 꼬리가 땅에 떨어졌어요! 꼬리 곁에서 ' + (T ? '행동 버튼을' : 'E를') + ' 누르면 두 번까지 갈무리할 수 있어요. 계속 남아 있으니 안전할 때 가도 괜찮아요.'); if (G.over) return;
    if (q.def.type === 'gather') this.tip('g0', '반짝이는 풀이나 벌집 옆에서 ' + (T ? '행동 버튼을' : 'E를') + ' 누르면 채집해요. 이번에는 약초를 모아요!'); else if (!m && q.tr < 3 && F0(200)) this.tip('tr', '연둣빛 흔적을 세 번 살피면, 민들레 홀씨가 몬스터에게 데려다줘요.');
    if (m && m.st === 'fight') this.tip('tele', '바닥의 붉은 표시가 가득 차면 공격이 와요. ' + (T ? '구르기 버튼으로' : 'Space로') + ' 굴러서 피해요!', 1); if (m && (m.st === 'down') && !m.rode) this.tip('ride', '넘어졌다! 곁에서 ' + (T ? '행동 버튼을' : 'E를') + ' 누르면 올라타서 마구 때릴 수 있어요.', 1); if (m && m.st === 'dizzy') this.tip('dizzy', '어지러워하고 있어요. 이럴 때 마음껏 때려요!');
    const it = curItem(), own = L => L.find(k => (G.carry[k] || 0) > 0), turn = T ? '‘다음’ 버튼으로 ' : 'Z와 X로 ', use = T ? '‘쓰기’ 버튼으로 ' : 'Q로 ', drug = own(['potion', 'hpotion', 'herb']);
    if (h.hp < G.stat.hp * .55 && drug) { const w = josa(ITEM[drug].n, '을 ', '를 '); this.tip('heal', (it === drug ? use + w : turn + w + '고르고 ' + use) + (drug === 'herb' ? '먹어요. 먹는' : '마셔요. 마시는') + ' 동안은 느려지니 거리를 벌리고요.', 1); }
    if (m && m.hp < m.max * .22 && m.st !== 'dead' && m.kind !== 'whale') { this.capTip(); if (['trap', 'zap'].includes(m.st)) { if (own(['lull'])) this.tip('lull', '지금이에요! ' + (it === 'lull' ? use + '자장가 방울을 ' : turn + '자장가 방울을 고르고 ' + use) + '두 번 던져요.', 1); } else if (SAVE.told.t_cap && own(['vtrap', 'ztrap'])) this.tip('trap', (it === 'vtrap' || it === 'ztrap' ? use + '함정을 ' : turn + '함정을 고르고 ' + use) + '발밑에 놓아요. 몬스터가 밟게 유인해요!'); }
    if (!m && G.t > 900 && pouch().length > 1) this.tip('belt', T ? '‘다음’ 버튼으로 아이템을 바꾸고 ‘쓰기’ 버튼으로 써요. 아이템 칸을 눌러도 돼요.' : 'Z와 X로 오른쪽 아래 아이템을 바꾸고, Q로 가운데 아이템을 써요.');
    if (h.wt !== 'bow' && sharpLv() < 2 && h.sharp < G.stat.sharpMax * .55) this.tip('whet', '무기 날이 무뎌졌어요. ' + (T ? '갈기 버튼으로' : 'R로') + ' 갈면 다시 세져요.');
  },

  /* ── 상태 표시 ── */
  mode() { this.noBanner(); const f = G.mode === 'field', v = G.mode === 'village'; $('#hud').hidden = !(f || v); $('#hud').className = G.mode; $('#title').hidden = G.mode !== 'title'; this.hc = {}; $('#pad').hidden = !(isTouch() && (f || v)); $('#tips').replaceChildren(); if (this.mapOn) this.toggleMap(false); this.hint(); this.net(); this.mapDirty = 1; if (G.me && SAVE) this.goalNow(); },
  hint() { const w = G.stat ? G.stat.w.t : 'sword', sp = { sword: '막기', hammer: '모으기', bow: '화살비' }[w]; $('#hint').hidden = isTouch() || !!this.mapOn || !!this.scr || G.talk || (!!SAVE && !SAVE.opt.keys); $('#hint').innerHTML = [['좌클릭', '공격'], ['우클릭', sp], ['Space', '구르기'], ['Shift', '달리기'], ['E', '행동'], ...(G.mode === 'field' ? [...(w === 'bow' ? [] : [['R', '갈기']]), ['M', '지도']] : []), ...(Net.on && Net.peers.size ? [['1~6', '인사']] : []), ['Esc', '메뉴']].map(([a, b]) => `<span><kbd>${a}</kbd>${b}</span>`).join(''); },
  set(k, v, f) { if (this.hc[k] !== v) { this.hc[k] = v; f(v); } },
  hud() {
    this.set('off', !!this.scr, v => { $('#tips').style.visibility = v ? 'hidden' : ''; });
    if (++this.tick % 2 || !G.me || (G.mode !== 'field' && G.mode !== 'village')) return; const h = G.me, st = G.stat, q = G.q, f = G.mode === 'field'; if (this.tick % 30 === 0) { this.goalNow(); if (f) this.autoTip(); }
    this.set('hp', Math.ceil(h.hp) + '/' + st.hp, () => { $('#hp').style.width = st.hp * .115 + 'em'; $('#hp .cur').style.width = h.hp / st.hp * 100 + '%'; $('#hp').classList.toggle('low', h.hp < st.hp * .3); }); this.set('red', Math.ceil(h.red), v => $('#hp .red').style.width = v / st.hp * 100 + '%'); this.set('sta', Math.round(h.sta) + '/' + Math.round(h.staMax), () => { $('#sta').style.width = st.sta * .115 + 'em'; $('#sta .cur').style.width = h.sta / st.sta * 100 + '%'; $('#sta .lost').style.width = (1 - h.staMax / st.sta) * 100 + '%'; $('#sta').classList.toggle('low', !!h.tired); });
    const lv = sharpLv(); this.set('wp', st.w.id, () => { $('#wp').src = weaponUrl(st.w.t, st.w.line); $('#sharp').hidden = st.w.t === 'bow'; }); if (st.w.t !== 'bow') { let left = h.sharp; for (let i = 0; i < lv; i++) left -= st.w.sharp[i]; this.set('sh', lv + ':' + Math.round(left / Math.max(1, st.w.sharp[lv]) * 12), () => { const e = $('#sharp i'); e.style.background = SHARP[lv].c; e.style.width = clamp(left / Math.max(1, st.w.sharp[lv]), 0, 1) * 100 + '%'; $('#sharp').classList.toggle('low', lv < 2 && st.w.sharp.some((v, i) => i > 1 && v)); }); }
    const B = [h.buff.atk && ['공격', 'up'], h.buff.def && ['방어', 'up'], h.zeal > 0 && ['아슬!', 'zeal'], h.ctr > 0 && ['반격!', 'zeal'], h.oil && [ELEM[h.oil.k][0] + ' ' + h.oil.n, 'up'], h.bad.pois && ['독', 'bad'], h.bad.wet && ['젖음', 'bad'], h.bad.cold && ['추위', 'bad'], h.bad.slow && ['끈적', 'bad']].filter(Boolean); this.set('bf', B.join(';'), () => $('#buffs').innerHTML = B.map(([t, c]) => `<span class="${c}">${t}</span>`).join(''));
    const go = this.goal || {}; this.set('goal', (go.t || '') + '|' + (go.s || ''), () => $('#goal').innerHTML = go.t ? `<b>${esc(go.t)}</b>${go.s ? `<span>${esc(go.s)}</span>` : ''}` : ''); this.set('coin', f ? '' : SAVE.coin, v => { $('#coin').hidden = v === ''; $('#coin b').textContent = v; });
    if (f) {
      if (q) { this.set('time', G.over ? 'x' + Math.ceil(q.clear / 60) : Math.ceil(q.left / 60), () => { const e = $('#time'); e.textContent = G.over ? `마을로 ${Math.ceil(q.clear / 60)}초` : clock(q.left / 60); e.classList.toggle('low', !G.over && q.left < 18000); }); this.set('ft', q.faints, v => $('#faint').innerHTML = [0, 1, 2].map(i => `<i class="${i < 3 - v ? 'on' : ''}"></i>`).join('')); }
      this.belt(); const fell = m => m.st !== 'dead' ? '' : m.cap ? 'nap' : (m.dk ?? 999) >= FALL[1] ? 'dead' : '', ms = G.mons.filter(m => !(m.st === 'dead' && (m.cap ? m.dk > 900 && !G.over : (m.cv ?? 3) <= 0)) && (G.q.tr >= 3 || m.met || (gdist(m, h) < 230 && (m.met = 1))));
      this.set('mn', ms.map(m => [m.uid, fell(m) || (m.hp < m.max * .22 ? 3 : m.rage ? 2 : m.tired ? 1 : 0), m.pois ? 1 : 0, SAVE.opt.hp ? Math.ceil(m.hp / m.max * 60) : 0, Object.keys(m.brk).length, m.sev]).join(), () => $('#mons').innerHTML = ms.map(m => { const e = fell(m), s = e ? [e === 'nap' ? '포획' : '토벌', 'ok'] : m.hp < m.max * .22 ? ['약해짐', 'weak'] : m.rage ? ['화남', 'mad'] : m.tired ? ['지침', 'tired'] : ['', '']; return `<div class="mn ${s[1]}">${pic(monUrl(m.kind, e))}<div><b>${m.hard ? '사나운 ' : ''}${MON[m.kind].n}</b>${s[0] ? `<em>${s[0]}</em>` : ''}${m.pois ? '<em class="po">독</em>' : ''}${SAVE.opt.hp && m.st !== 'dead' ? `<u><i style="width:${m.hp / m.max * 100}%"></i></u>` : ''}</div></div>`; }).join(''));
      this.set('cb', G.combo > 2 ? G.combo : 0, v => { const e = $('#combo'); e.hidden = !v; if (v) { e.innerHTML = `<b>${v}</b>연타`; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; } });
    }
    this.set('pl', [...G.pals.values()].map(p => [p.name, Math.ceil(p.hp), p.hpMax, p.map === h.map, p.down]).join(), () => $('#pals').innerHTML = [...G.pals.values()].map(p => `<div class="${p.down ? 'down' : ''}">${p.look ? pic(faceUrl(p.look, p.lk)) : ''}<div><b>${esc(p.name)}</b>${p.map === h.map ? `<u><i style="width:${clamp(p.hp / (p.hpMax || 100) * 100, 0, 100)}%"></i></u>` : `<span>${p.map ? (p.map === 'village' ? '마을에 있어요' : '사냥터에 있어요') : '준비 중'}</span>`}</div></div>`).join(''));
    if (this.tick % 6 === 0) this.minimap(); if (this.mapOn && this.tick % 10 === 0) this.bigmap(); this.set('inv', G.mode === 'village' && Net.on && !Net.host && Net.live && Net.quest ? Net.quest : '', v => { $('#invite').hidden = !v; if (v) $('#invite').innerHTML = `<span>지금 친구가 ‘${esc(QMAP[v].n)}’ 사냥 중이에요!</span><button class="bt hot" data-a="joinNow">합류하기</button>`; });
  },
  /* 아이템 칸: 가운데가 지금 쓸 아이템, 양옆이 앞뒤 아이템. Z와 X로 넘기고 Q로 쓴다 */
  belt() {
    const id = curItem(), P = pouch(), i = P.indexOf(id), at = d => P[(i + d + P.length) % P.length], cell = (k, c, a) => k ? `<button class="itc ${c}" tabindex="-1" aria-label="${ITEM[k].n}"${a ? ` data-a="${a}"` : ''}>${itemPic(k)}<b>${G.carry[k]}</b></button>` : `<i class="itc ${c}"></i>`, L = P.length > 1 ? at(-1) : '', R1 = P.length > 1 ? at(1) : '';
    this.set('it', [id, L, R1].map(k => k ? k + G.carry[k] : '').join(), () => {
      const e = $('#item'), was = this.itWas; this.itWas = id; e.innerHTML = id ? `<b class="itn">${ITEM[id].n}</b><div class="itb${was && was !== id && G.turned ? ' ' + (G.turned > 0 ? 'nx' : 'pv') : ''}">${cell(L, 'sd', 'belt|-1')}${cell(id, 'on', 'belt|0')}${cell(R1, 'sd', 'belt|1')}</div><div class="itk"><span class="${L ? '' : 'no'}"><kbd>Z</kbd><i class="al"></i></span><span><kbd>Q</kbd>${ITEM[id].vb || VERB[ITEM[id].use]}</span><span class="${R1 ? '' : 'no'}"><i class="ar"></i><kbd>X</kbd></span></div>` : '<span class="itn">가방이 비었어요</span>';
      if (was !== id && G.turned) this.itemNote(id); G.turned = 0;
    });
  },
  /* 아이템을 넘기면 무엇에 쓰는 것인지 잠깐 보여 준다 */
  itemNote(id) { const d = $('#itd'); d.textContent = ITEM[id].d; d.hidden = false; d.style.animation = 'none'; void d.offsetWidth; d.style.animation = ''; clearTimeout(this.idt); this.idt = setTimeout(() => d.hidden = true, 2800); },
  /* 행동 안내: 게임 속 위치를 따라다니는 작은 팻말 */
  prompt(p) {
    const d = $('#act'); if (!p) { if (!d.hidden) d.hidden = true; return; } if (d.hidden || d.t !== p[2]) { d.hidden = false; d.t = p[2]; $('span', d).textContent = p[2]; d.w = d.offsetWidth; d.h = d.offsetHeight; }
    const B = this.bandY, R = $('#tips').firstChild && this.tipR, x = clamp(p[0] - d.w / 2, 6, innerWidth - d.w - 6); let y = clamp(p[1] - d.h, 6, innerHeight - d.h - 6); if (B && y + d.h > B[0] - 4 && y < B[1]) y = B[1] + 6;
    if (R && x < R[2] + 4 && x + d.w > R[0] - 4 && y < R[3] + 4 && y + d.h > R[1] - 4) { const up = R[1] - d.h - 8, dn = R[3] + 8; y = (R[1] + R[3] > 2 * y + d.h ? up >= 6 : dn > innerHeight - d.h - 6) ? up : dn; } d.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
  },
  /* 아직 갈무리할 것이 남았는지 */
  leftover() { const b = G.mons.some(carvable), t = G.tails.some(t => t.n > 0); return b && t ? '몬스터와 잘린 꼬리를 갈무리해요' : b ? '몬스터를 갈무리해요' : t ? '잘린 꼬리를 갈무리해요' : ''; },
  goalNow() {
    const s = SAVE, at = id => { const n = NPCS.find(n => n.id === id) || SPOTS.find(n => n.id === id); return [n.x, n.y - (id === 'board' ? 66 : id === 'gate' ? 84 : 48)]; }, T = isTouch(); let g = null;
    if (G.mode === 'village') {
      if (!s.told[s.ch]) g = { t: '촌장 마루와 이야기하기', at: at('elder') }; else if (s.ch === 0 && !(s.tut & 4)) g = { t: '허수아비 때려 보기', s: T ? '공격 버튼' : '왼쪽 클릭 또는 J', at: [DUM.x, DUM.y - 50] }; else if (s.ch === 0 && !(s.tut & 2)) g = { t: '구르기 해 보기', s: T ? '구르기 버튼' : '움직이면서 Space', at: null };
      else if (!s.told.smith && s.ch > 0) g = { t: '대장장이 화로 만나기', s: '재료를 가져가면 장비를 만들어 줘요', at: at('smith') }; else if (!s.told.gem && s.ch > 1 && (have('raw1') || have('raw2'))) g = { t: '보석공 반디 만나기', s: '원석을 갈아 보석으로 바꿔요', at: at('gem') }; else if (Net.on && !Net.host) g = { t: '친구와 함께 준비하기', s: '방장이 의뢰를 고르면 같이 출발해요', at: null }; else { const k = QUEST.find(q => q.key && q.ch === s.ch); g = { t: k ? k.n : '사나운 의뢰에 도전하기', s: '의뢰판이나 남쪽 문에서 출발', at: at('board') }; } if (s.told[s.ch] && G.me.act === 'roll') s.tut |= 2;
    } else if (G.mode === 'field' && G.q) {
      const q = G.q, d = q.def; if (G.over) g = G.win ? { t: q.word || '의뢰 완료!', s: this.leftover() || (T ? '메뉴에서 바로 마을로 갈 수 있어요' : 'Enter를 누르면 바로 마을로 가요') } : { t: '마을로 돌아가는 중' }; else if (d.type === 'gather') g = { t: `${ITEM[d.need[0]].n} ${Math.min(q.n, d.need[1])}/${d.need[1]}`, s: '반짝이는 곳에서 채집해요' };
      else { const m = G.mons.find(m => m.st !== 'dead'), n = MON[d.mon[Math.min(q.idx, d.mon.length - 1)]].n; g = d.type === 'capture' ? { t: `${n} 포획`, s: !m || q.tr < 3 ? `흔적 ${Math.min(3, q.tr)}/3` : m.hp > m.max * .22 ? '먼저 때려서 힘을 빼요' : m.st === 'trap' || m.st === 'zap' ? '자장가 방울 2개를 던져요!' : '함정에 빠뜨려요!' } : { t: `${n} 토벌` + (d.mon.length > 1 ? ` ${q.idx + 1}/${d.mon.length}` : ''), s: q.tr < 3 && G.field.id !== 'sky' ? `흔적 ${q.tr}/3` : '홀씨를 따라가요' }; if (m && gdist(m, G.me) < 230) g.s = d.type === 'capture' ? g.s : ''; if (!m && G.mons.length) g.s = '잘했어요!'; }
    } this.goal = g; this.news = G.mode === 'village' ? { elder: !s.told[s.ch], smith: forgeList().some(id => !s.seen[id]) } : {};
  },
  minimap() {
    const F = G.field, c = $('#mini'), k = 16, h = G.me; if (F.id === 'village') { c.parentElement.hidden = true; return; } c.parentElement.hidden = false; const w = Math.ceil(F.W / k), H = Math.ceil(F.H / k); if (c.width !== w || c.height !== H || this.mapDirty) { c.width = w; c.height = H; c.style.width = `calc(${w} * var(--hx))`; this.mapDirty = 0; } const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.clearRect(0, 0, w, H); x.drawImage(F.map, 0, 0, F.map.width, F.map.height, 0, 0, F.map.width / 2, F.map.height / 2); this.dots(x, k, 1);
  },
  dots(x, k, s) {
    const F = G.field, h = G.me, D = (a, b, c, r) => { x.fillStyle = INK; x.fillRect(Math.round(a / k) * 1 - r - s, Math.round(b / k) - r - s, r * 2 + 1 + s * 2, r * 2 + 1 + s * 2); x.fillStyle = c; x.fillRect(Math.round(a / k) - r, Math.round(b / k) - r, r * 2 + 1, r * 2 + 1); }; D(F.camp.x, F.camp.y, '#ffb63d', 1); if (G.q && G.q.def.mon.length && G.q.tr < 3 && F.id !== 'sky' && !G.over) for (const t of F.traces) if (!t.got) D(t.x, t.y, '#f4ff8c', k < 10 ? 1 : 0); if (G.q && (G.q.tr >= 3 || F.id === 'sky')) for (const m of G.mons) if (m.st !== 'dead' || m.cap || carvable(m)) D(m.x, m.y, m.cap ? '#a9f0ea' : m.st === 'dead' ? '#ffe45e' : m.rage && (G.t >> 3) % 2 ? '#fff' : '#ff5a4a', 2); for (const t of G.tails) if (t.n > 0) D(t.x, t.y, '#ffe45e', 1); for (const p of G.pals.values()) if (p.map === h.map) D(p.x, p.y, '#ff9fc2', 1); D(h.x, h.y, '#ffffff', 1);
  },
  toggleMap(v) { this.mapOn = v ?? !this.mapOn; if (G.mode !== 'field') this.mapOn = false; $('#map').hidden = !this.mapOn; if (!G.talk) this.hint(); if (this.mapOn) { const F = G.field; $('#map').innerHTML = `<div class="pn" style="--mr:${(F.W / F.H).toFixed(3)}"><h2>${esc(F.def.n)}<button data-map aria-label="지도 닫기">${isTouch() ? '×' : '<kbd>M</kbd>닫기'}</button></h2><div class="mw"><canvas></canvas>${F.rooms.map(r => `<span style="left:${r.x / F.W * 100}%;top:${r.y / F.H * 100}%">${esc(r.n)}</span>`).join('')}</div><p class="leg">${[['#fff', '나'], ['#ffb63d', '캠프'], ['#f4ff8c', '흔적'], ['#ff5a4a', '몬스터'], ['#d08cff', '톡톡 열매'], (G.tails.some(t => t.n > 0) || G.mons.some(carvable)) && ['#ffe45e', '갈무리할 것'], G.mons.some(m => m.cap) && ['#a9f0ea', '포획한 몬스터'], G.pals.size && ['#ff9fc2', '친구']].filter(Boolean).map(([c, n]) => `<span><i style="background:${c}"></i>${n}</span>`).join(' ')}</p><p class="leg sm">작은 점은 채집할 수 있는 곳이에요</p></div>`; this.bigmap(); this.names(); } },
  /* 지도 이름표가 표시를 가리면 아래쪽으로 옮긴다 */
  names() {
    const F = G.field, c = $('#map canvas').getBoundingClientRect(), P = [F.camp, G.me, ...(G.q && G.q.tr < 3 && F.id !== 'sky' ? F.traces.filter(t => !t.got) : [])].map(t => [c.left + t.x / F.W * c.width, c.top + t.y / F.H * c.height]);
    for (const s of $$('#map .mw span')) { const n = () => { const b = s.getBoundingClientRect(); return P.filter(([x, y]) => x > b.left - 6 && x < b.right + 6 && y > b.top - 6 && y < b.bottom + 6).length; }, a = n(); if (a) { s.className = 'dn'; if (n() >= a) s.className = ''; } }
  },
  bigmap() { const F = G.field, c = $('#map canvas'); if (!c) return; if (c.width !== F.map.width) { c.width = F.map.width; c.height = F.map.height; } const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height); x.drawImage(F.map, 0, 0); for (const n of F.nodes) if (n.n > 0) { x.fillStyle = { herb: '#4fae57', hive: '#fac958', mush: '#6a9fec', ore: '#7d88a3', vine: '#2c6652', bone: '#fff', fruit: '#ee6a62', crop: '#e0b355', bug: '#a45cf0' }[n.t]; x.fillRect(n.x / 8 | 0, n.y / 8 | 0, 2, 2); } for (const o of G.objs) if (o.k === 'gim' && !o.dead) { x.fillStyle = INK; x.fillRect((o.x / 8 | 0) - 2, (o.y / 8 | 0) - 2, 5, 5); x.fillStyle = '#d08cff'; x.fillRect((o.x / 8 | 0) - 1, (o.y / 8 | 0) - 1, 3, 3); } this.dots(x, 8, 1); },

  /* ── 대화 ── */
  say(who, lines, done) { const n = NPCS.find(n => n.id === who); this.q = { who, name: n ? n.n : SAVE.name, lines: [...lines], i: 0, c: 0, done }; G.talk = true; $('#hint').hidden = true; clearIn(); const [a, b] = TONE[who] || TONE.elder; $('#talk').innerHTML = `<div class="saybox" style="--ac:${a};--ad:${b}">${pic(who === 'me' ? meFace() : npcFace(who), 'big')}<div class="nm">${esc(this.q.name)}</div><p></p><div class="more">${isTouch() ? '' : '<kbd>E</kbd>'}<i></i></div>${isTouch() || lines.length < 2 ? '' : '<div class="skip"><kbd>Esc</kbd>건너뛰기</div>'}</div>`; $('#talk').hidden = false; this.line(); },
  line() { const q = this.q, p = $('#talk p'), t = q.lines[q.i]; q.c = 0; p.textContent = ''; $('#talk .more').hidden = true; clearInterval(q.t); q.t = setInterval(() => { q.c++; p.textContent = t.slice(0, q.c); if (q.c % 3 === 0) Snd.play('talk'); if (q.c >= t.length) { clearInterval(q.t); $('#talk .more').hidden = false; } }, 26); },
  next() { const q = this.q; if (!q) return; const t = q.lines[q.i]; if (q.c < t.length) { q.c = t.length; clearInterval(q.t); $('#talk p').textContent = t; $('#talk .more').hidden = false; return; } Snd.play('ui'); if (++q.i < q.lines.length) { this.line(); return; } this.hush(); if (q.done) q.done(); },
  hush() { if (this.q) clearInterval(this.q.t); this.q = null; $('#talk').hidden = true; G.talk = false; this.hint(); for (const k in In.buf) In.buf[k] = 0; },
  story(ch) { SAVE.told[ch] = 1; save(); this.say('elder', STORY[ch], () => { if (ch === 0) this.tip('v0', isTouch() ? '왼쪽 원으로 움직이고, 오른쪽 버튼으로 공격해요. 화살표가 가리키는 곳으로 가 봐요!' : 'WASD나 방향키로 걷고, 화살표가 가리키는 곳으로 가 봐요!'); if (ch === 6) this.open('ending'); }); },
  npc(id) { if (id === 'elder') { if (!SAVE.told[SAVE.ch]) { this.story(SAVE.ch); return; } const k = QUEST.find(q => q.key && q.ch === SAVE.ch), T = oneTip(); this.say('elder', k ? [`지금은 ‘${k.n}’ 의뢰가 급해요. 의뢰판에서 받을 수 있답니다.`, '아참, 이것도 알아 둬요. ' + T] : ['계절이 다시 흐르니 좋네요. 천천히 쉬다 가요.', T]); return; } SAVE.told[id] = 1; this.open(id); },
  spot(id) { if (id === 'board' || id === 'gate') { this.open('board'); return; } if (id === 'home') { this.open('home'); return; } if (id === 'fire') { const h = G.me; h.start('emote', 60); h.say = { e: 'heart', t: 110 }; Snd.play('bell'); this.toast('모닥불이 따뜻해요. ' + oneTip()); } },
  camp() { this.open('camp'); },

  /* ── 첫 화면 ── */
  /* 3D판으로 가는 단추. 깃허브 주소에서는 바로 옆 폴더로, 클로드 페이지나 내려받은 파일에서는 웹 주소로 간다 */
  to3d() {
    const near = /(^|\.)github\.io$|^(localhost|127\.0\.0\.1)$/.test(location.hostname); let bring = near && SAVE;
    if (bring) try { bring = !localStorage.getItem('sagyeseom-3d-1'); } catch { bring = 0; }   // 3D판은 거기에 사냥꾼이 아직 없을 때만 2D판 사냥꾼을 데려오게 해 준다
    return `<a class="bt to3d" draggable="false" href="${near ? '3d/' : 'https://sjang87.github.io/sagyeseom-hunters/3d/'}"><b>3D판<i> 하러 가기</i></b><small>${bring ? '내 사냥꾼도 데려가요' : '실사로 만나는 사계섬'}</small></a>`;
  },
  title() {
    G.mode = 'title'; G.q = null; clearIn(); this.close(); this.mode(); if (G.view) G.view.up = undefined; Snd.music('calm'); const s = SAVE, hash = /^#join-([A-Z2-9]{5})$/i.exec(location.hash);
    const b = (c, k, w) => [...w].map((ch, i) => `<i style="--c:${c[i % c.length]};--k:${k[i % k.length]};--n:${i}">${ch}</i>`).join('');
    $('#title').innerHTML = `<div class="logo" role="img" aria-label="사계섬 사냥단"><div class="lw"><div class="l1">${b(['#ffb3cd', '#7fe0d8', '#ffbe5c'], ['#b04a80', '#1f6f92', '#a1351f'], '사계섬')}</div><div class="l2">${b(['#ffffff'], ['#5b7bb5'], '사냥단')}</div></div><p>멈춰 버린 계절을 깨우는 아기자기한 사냥</p></div><nav>${s ? `<button class="bt hot" data-a="play">이어하기 <small>${esc(s.name)} · ${s.ch > 5 ? '계절을 되찾은 사냥꾼' : s.ch + 1 + '번째 이야기'}</small></button>` : '<button class="bt hot" data-a="newgame">시작하기</button>'}<button class="bt" data-a="open|net">${hash ? '초대받은 방에 들어가기' : '친구와 같이 하기'}</button>${this.to3d()}<div class="row">${s ? '<button class="bt" data-a="newgame">처음부터</button>' : ''}<button class="bt" data-a="open|help">조작법</button><button class="bt" data-a="open|opt">설정</button>${isTouch() && canFull() ? '<button class="bt" data-a="full">전체 화면</button>' : ''}</div></nav><i class="ver">버전 ${NETVER}</i>`; setTimeout(() => { const f = $('#title .hot'); if (f && !isTouch()) f.focus({ preventScroll: true }); }, 60);
  },

  /* ── 함께하기 알림 ── */
  net() { this.hint(); const e = $('#netc'); if (!e) return; e.hidden = !Net.on; if (Net.on) e.innerHTML = `방 <b>${esc(Net.code)}</b> · ${1 + Net.peers.size}명`; this.hc.pl = null; if (this.scr && this.scr.id === 'net') this.render(); },
  joinHunt(q, name) { if (G.mode === 'field' && G.q && G.q.id === q && !G.over) return; if (G.mode === 'result' || (G.mode === 'field' && G.over)) { this.toast(`${name}님이 먼저 ‘${QMAP[q].n}’에 갔어요. 마을에서 합류할 수 있어요!`, 'good'); return; } if (G.mode === 'title' || G.mode === 'boot' || (this.scr && this.scr.id === 'make')) return; this.hush(); this.close(); Snd.play('ok'); this.fade(() => startHunt(q), `${name}님과 함께 ‘${QMAP[q].n}’`); },
  asked(q, name) { this.toast(`${name}님이 ‘${QMAP[q].n}’에 가고 싶대요!`, 'good'); this.want = q; Snd.play('hi'); if (!this.scr && !G.talk) this.open('board', q); else if (this.scr && this.scr.id === 'board') { this.scr.sel = q; this.render(); } },
  depart(q) { if (Net.on && !Net.host) { Net.ev(['ask', q]); this.toast('방장에게 이 의뢰에 가자고 했어요.', 'good'); this.close(); return; } save(); this.close(); Net.ev(['go', q]); Snd.play('ok'); this.fade(() => startHunt(q), `‘${QMAP[q].n}’`); },

  /* ── 손가락 조작 ── */
  pad() {
    $('#map').addEventListener('click', e => { if (e.target.closest('[data-map]')) this.toggleMap(false); });
    const st = $('#stick'), nub = $('i', st); let id = null, cx0 = 0, cy0 = 0; const mv = e => { const r = st.clientWidth / 2, dx = (e.clientX - cx0) / r, dy = (e.clientY - cy0) / r, l = Math.hypot(dx, dy) || 1, k = Math.min(1, l); In.ax = dx / l * k; In.ay = dy / l * k; if (k < .2) In.ax = In.ay = 0; nub.style.transform = `translate(${dx / l * k * r * .6}px,${dy / l * k * r * .6}px)`; };
    st.addEventListener('pointerdown', e => { e.preventDefault(); Snd.init(); In.touch = true; In.mouse = 0; id = e.pointerId; const b = st.getBoundingClientRect(); cx0 = b.left + b.width / 2; cy0 = b.top + b.height / 2; st.setPointerCapture(id); mv(e); }); st.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); }); const up = e => { if (e.pointerId !== id) return; id = null; In.ax = In.ay = 0; nub.style.transform = ''; }; st.addEventListener('pointerup', up); st.addEventListener('pointercancel', up);
    for (const b of $$('#pad [data-k]')) { const k = b.dataset.k; b.addEventListener('pointerdown', e => { e.preventDefault(); Snd.init(); In.touch = true; In.mouse = 0; b.classList.add('on'); try { b.setPointerCapture(e.pointerId); } catch { /* 괜찮다 */ } if (k === 'menu') { this.open('pause'); return; } if (k === 'next') { nextItem(1); return; } if (k === 'map') { this.toggleMap(); return; } In.hold[k] = 1; In.press(k); }); const off = () => { b.classList.remove('on'); In.hold[k] = 0; }; b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); }
  },

  /* ── 키보드로 메뉴 다루기 ── */
  /* 결과 창은 저절로 열리므로, 싸우던 손이 바로 닫아 버리지 않게 잠깐 기다린다 */
  early() { return !!this.scr && this.scr.id === 'result' && performance.now() - this.openT < 700; },
  key(e) {
    const c = e.code; if (this.early()) return true; if (G.talk) { if (['Space', 'Enter', 'KeyE', 'KeyF', 'KeyJ', 'NumpadEnter'].includes(c) && !e.repeat) this.next(); else if (c === 'Escape') { const q = this.q; this.hush(); if (q && q.done) q.done(); } return true; }
    if (this.scr || G.mode === 'title') {
      if (c === 'Escape' || (c === 'KeyI' && this.scr)) { if (this.scr) this.back(); return true; } const D = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] }[c]; if (D) { const a = document.activeElement; if (a && a.type === 'range' && D[0]) return false; this.move(D); return true; }
      if (c === 'KeyZ' || c === 'KeyX') { const t = $$('#panel .tabs [data-a]'), i = t.findIndex(b => b.getAttribute('aria-selected') === 'true'); if (t.length) t[(i + (c === 'KeyX' ? 1 : -1) + t.length) % t.length].click(); return true; } if (['Space', 'Enter', 'KeyE', 'KeyJ', 'NumpadEnter'].includes(c)) { const a = document.activeElement; if (a && a.matches('button,a[href],[data-a]') && !e.repeat) a.click(); return true; } return false;
    }
    if (this.mapOn && c === 'Escape') { this.toggleMap(false); return true; } if (c === 'Escape' || c === 'KeyI') { this.open('pause'); return true; } if ((c === 'KeyM' || c === 'Tab') && G.mode === 'field') { if (!e.repeat) this.toggleMap(); return true; } if (c === 'KeyH') { this.open('help'); return true; } if (c === 'KeyN') { SAVE.opt.bgm = Snd.bgm = SAVE.opt.bgm ? 0 : .5; Snd.set(); this.toast(SAVE.opt.bgm ? '음악을 켰어요.' : '음악을 껐어요.'); return true; } if (c === 'Enter' && G.mode === 'field' && G.over) { if (G.q.clear > 30 && !e.repeat) G.q.clear = 1; return true; } return false;
  },
  move([dx, dy]) {
    const box = this.scr ? $('#panel') : $('#title'), A = $$('button:not([disabled]),a[href],input,textarea,[tabindex="0"]', box).filter(b => b.offsetParent), a = document.activeElement; if (!A.length) return; if (!a || !box.contains(a)) { A[0].focus(); return; } const r = a.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; let b = null, bd = 1e9; for (const o of A) { if (o === a) continue; const q = o.getBoundingClientRect(), X = clamp(x, q.left, q.right), Y = clamp(y, q.top, q.bottom), gap = Math.max(0, dx < 0 ? r.left - q.right : dx ? q.left - r.right : dy < 0 ? r.top - q.bottom : q.top - r.bottom), ox = q.left + q.width / 2 - x, oy = q.top + q.height / 2 - y; if (dx ? ox * dx < 6 : oy * dy < 6) continue; const d = gap + (dx ? Math.abs(Y - y) * 3.2 : Math.abs(X - x) * 2.2) + (dx ? Math.abs(ox) : Math.abs(oy)) * .01; if (d < bd) { bd = d; b = o; } } if (b) { b.focus(); b.scrollIntoView({ block: 'nearest' }); Snd.play('ui'); }
  },
};
const F0 = n => G.t % 1e9 > n;
