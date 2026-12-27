/* 저장과 능력치 계산: 2D판과 같은 규칙 */
import { S, G, clamp } from './core.js';
import { ITEM, PART, WEAPON, ARMOR, SKILL, CHARM, MEAL, SHARP } from './data.js';
/* 겉모습 고르기: 살빛, 머리 색, 물들인 천 색 (빛 계산에 쓰는 값) */
export const SKIN = { 1: { n: '밝은', c: '#f3c9ab', t: [1.08, 1.05, 1.02] }, 2: { n: '보통', c: '#dda57c', t: [.86, .77, .70] }, 3: { n: '짙은', c: '#94603f', t: [.46, .34, .27] } };
export const HAIR = { 밤색: ['#5b3a28', [.050, .028, .016]], 검정: ['#1d1a20', [.010, .009, .010]], 금색: ['#d9ae5f', [.42, .26, .095]], 분홍: ['#e79ab4', [.50, .17, .22]], 하늘: ['#7fb1dc', [.12, .24, .42]], 은색: ['#c3c8d2', [.40, .42, .46]], 빨강: ['#a8402a', [.24, .045, .018]], 초록: ['#5f8f5a', [.06, .13, .055]] };
export const DYE = { 빨강: ['#b8322b', [.42, .030, .024]], 파랑: ['#2f5fb0', [.030, .095, .36]], 초록: ['#3f7a42', [.040, .16, .050]], 노랑: ['#d6a02c', [.55, .30, .030]], 보라: ['#6d489f', [.13, .050, .28]], 하양: ['#dfdcd2', [.62, .60, .54]] };
export const STYLE = { f: ['ponytail01', 'toigo_blunt_bob_with_bangs', 'long01', 'elvs_double_mh_braid', 'bob01', 'toigo_curled_under_bob_with_bangs', 'elvs_french_braid_variation', 'toigo_inverted_bob', 'culturalibre_hair_01'], m: ['short02', 'short01', 'short03', 'short04', 'ponytail01', 'bob01'] };
export const KEY3 = 'sagyeseom-3d-1';
export const newSave = () => ({
  v: 3, at: 0, name: '사냥꾼', look: { body: 'f', skin: 1, hair: '밤색', style: 0, scarf: '빨강' }, coin: 200, ch: 0, done: {}, inv: { potion: 6, rice: 3, keg: 1 }, gems: {}, weps: ['sword_w1', 'hammer_w1', 'bow_w1'], arms: Object.keys(PART).map(p => 'start_' + p), charms: {},
  equip: { w: 'sword_w1', head: 'start_head', body: 'start_body', arm: 'start_arm', leg: 'start_leg', charm: null }, slots: {}, lv: {}, meal: null, log: {}, told: {}, tut: 0, fresh: {}, seen: {},
  opt: { bgm: .5, sfx: .8, vox: .8, shake: 1, easy: 0, keys: 1, sens: 1, inv: 0, q: -1, hat: 1, tele: 1, hp: 0 },
});
export const have = id => S.v.inv[id] || 0;
export const gain = (id, n = 1) => { S.v.inv[id] = have(id) + n; if (S.v.inv[id] <= 0) delete S.v.inv[id]; };
export function calcStat(s = S.v) {
  const w = WEAPON[s.equip.w], sk = {}, sets = {}, add = (k, l) => sk[k] = (sk[k] || 0) + l; let def = 0;
  for (const p in PART) { const a = s.equip[p], A = ARMOR[a]; if (!A) continue; def += A.def + (s.lv[a] || 0) * 2; sets[A.set] = (sets[A.set] || 0) + 1; for (const k in A.skills) add(k, A.skills[k]); }
  for (const id of [w.id, ...Object.keys(PART).map(p => s.equip[p])]) (s.slots[id] || []).forEach(g => g && add(g, 1));
  if (s.equip.charm && CHARM[s.equip.charm]) add(CHARM[s.equip.charm].k, s.charms[s.equip.charm] || 1);
  for (const k in sk) sk[k] = Math.min(sk[k], SKILL[k].max); const S0 = k => sk[k] || 0, has = (n, c) => (sets[n] || 0) >= c, m = MEAL.find(x => x.id === s.meal)?.fx || {}, o = { w, sk, sets, has, S: S0 };
  o.atk = Math.round((w.atk + S0('atk') * 6) * (1 + (m.atk || 0))); o.crit = (w.crit + S0('crit') * 6) / 100; o.def = def + S0('def') * 8 + (has('iron', 4) ? 10 : 0) + (has('turtle', 4) ? 18 : 0) + (m.def || 0);
  o.hp = 100 + S0('hp') * 15 + (m.hp || 0); o.sta = 100 + (m.sta || 0); o.el = w.el; o.sharpMax = w.sharp.reduce((a, b) => a + b, 0); return o;
}
export const sharpLv = (cur = G.me.sharp, w = G.stat.w) => { if (w.t === 'bow') return 2; let s = 0; for (let i = 0; i < 5; i++) { s += w.sharp[i]; if (cur <= s) return i; } return 4; };
/* 같은 몸이라도 사람마다 목소리 높이가 조금씩 다르다 */
export const tone = h => { let k = 7; for (const c of h.name || '') k = (k * 31 + c.charCodeAt(0)) % 997; return .95 + k / 997 * .11; };
export const cleanName = n => [...String(n || '').replace(/[\u0000-\u001f<>&"'`\\\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').trim()].slice(0, 8).join('') || '사냥꾼';
export function fixSave(s) {
  if (!s || typeof s !== 'object') return null; const d = newSave(), o = { ...d, ...s, v: 3, look: { ...d.look, ...s.look }, equip: { ...d.equip, ...s.equip }, opt: { ...d.opt, ...s.opt } }; o.name = cleanName(o.name); const L = o.look; if (!STYLE[L.body]) L.body = 'f'; if (!HAIR[L.hair]) L.hair = '밤색'; if (!SKIN[L.skin]) L.skin = 1; if (!DYE[L.scarf]) L.scarf = '빨강'; L.style = clamp(L.style | 0, 0, STYLE[L.body].length - 1);
  for (const k of ['inv', 'gems', 'charms', 'slots', 'lv', 'log', 'done', 'told', 'fresh', 'seen']) if (!o[k] || typeof o[k] !== 'object') o[k] = {}; for (const k in o.inv) if (!ITEM[k] || !(o.inv[k] > 0)) delete o.inv[k]; o.weps = (Array.isArray(o.weps) ? o.weps : []).filter(w => WEAPON[w]); if (!o.weps.length) o.weps = d.weps; o.arms = (Array.isArray(o.arms) ? o.arms : []).filter(a => ARMOR[a]); if (!o.arms.length) o.arms = d.arms; if (!o.weps.includes(o.equip.w)) o.equip.w = o.weps[0]; for (const p in PART) if (!ARMOR[o.equip[p]]) o.equip[p] = 'start_' + p; if (o.equip.charm && !CHARM[o.equip.charm]) o.equip.charm = null; o.coin = Math.max(0, +o.coin || 0); o.ch = clamp(o.ch | 0, 0, 6); return o;
}
export function loadLocal() { try { return fixSave(JSON.parse(localStorage.getItem(KEY3))); } catch { return null; } }
/* 2D판에서 하던 것이 있으면 가져올 수 있게 읽어 준다 */
export function load2D() { try { const s = JSON.parse(localStorage.getItem('sagyeseom-save-1')); if (!s || s.v !== 1) return null; const l = s.look || {}; return fixSave({ ...s, look: { body: 'f', skin: l.skin, hair: l.hair, style: 0, scarf: l.scarf }, opt: undefined, tut: 0 }); } catch { return null; } }
export function save() { if (!S.v) return; S.v.at = Date.now(); try { localStorage.setItem(KEY3, JSON.stringify(S.v)); } catch { /* 저장할 수 없는 화면 */ } }
export { SHARP };
