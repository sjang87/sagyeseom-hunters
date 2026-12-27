/* 게임 숫자와 글은 모두 여기에 모았다. 난이도를 바꾸고 싶으면 이 파일만 고치면 된다. */

/* ── 아이템과 재료 ── n 이름, i 그림, d 설명, max 가방 한도, buy 값, sell 되팔기, use 쓰는 법 */
export const VERB = { heal: '마시기', food: '먹기', cure: '마시기', buffAtk: '먹기', buffDef: '먹기', place: '놓기', throw: '던지기', oil: '바르기', smoke: '쓰기' };
export const ITEM = {
  herb: { n: '약초', i: ['leaf', '#80d065'], d: '체력을 조금 회복한다.', max: 10, sell: 2, use: 'heal', v: 20, vb: '먹기' },
  potion: { n: '약초물', i: ['jar', '#80d065'], d: '체력을 회복한다.', max: 10, buy: 12, sell: 4, use: 'heal', v: 45 },
  hpotion: { n: '꿀약초물', i: ['jar', '#fac958'], d: '체력을 많이 회복한다.', max: 8, sell: 12, use: 'heal', v: 90 },
  rice: { n: '주먹밥', i: ['rice', '#f0f2f7'], d: '줄어든 스태미나 최대치를 되돌린다.', max: 8, buy: 15, sell: 4, use: 'food', v: 60 },
  clear: { n: '맑은 물약', i: ['jar', '#5ccfd9'], d: '독, 젖음, 추위 같은 나쁜 상태를 없앤다.', max: 5, buy: 18, sell: 5, use: 'cure' },
  chili: { n: '매운 고추', i: ['chili', '#ee6a62'], d: '1분 동안 공격이 12% 오른다.', max: 3, buy: 40, sell: 8, use: 'buffAtk' },
  hbean: { n: '단단콩', i: ['bean', '#c08a53'], d: '1분 동안 받는 피해가 줄어든다.', max: 3, buy: 40, sell: 8, use: 'buffDef' },
  vtrap: { n: '덩굴 함정', i: ['trap', '#80d065'], d: '밟은 몬스터를 잠시 붙잡는다.', max: 1, sell: 20, use: 'place' },
  ztrap: { n: '찌릿 함정', i: ['trap', '#fac958'], d: '밟은 몬스터를 찌릿하게 멈춘다.', max: 1, sell: 20, use: 'place' },
  lull: { n: '자장가 방울', i: ['bell', '#a985e6'], d: '약해진 몬스터를 함정에 빠뜨린 뒤 2개를 던지면 포획한다.', max: 6, buy: 30, sell: 8, use: 'throw' },
  keg: { n: '통폭죽', i: ['keg', '#ee6a62'], d: '놓고 때리면 펑! 터진다.', max: 3, buy: 60, sell: 15, use: 'place' },
  bigkeg: { n: '큰 통폭죽', i: ['keg', '#f98a3d'], d: '아주 크게 터진다. 잠든 몬스터 옆에 놓아 보자.', max: 2, sell: 40, use: 'place' },
  flash: { n: '반짝 폭죽', i: ['star', '#fac958'], d: '몬스터의 눈을 부시게 한다. 날고 있으면 떨어진다.', max: 3, sell: 15, use: 'throw' },
  poil: { n: '독 기름', i: ['oil', '#bd74db'], d: '무기에 바른다. 다음 12번의 공격에 독이 실린다.', max: 3, sell: 12, use: 'oil' },
  soil: { n: '졸음 기름', i: ['oil', '#6a9fec'], d: '무기에 바른다. 다음 12번의 공격에 졸음이 실린다.', max: 3, sell: 12, use: 'oil' },
  smoke: { n: '귀환 연막', i: ['smoke', '#f0f2f7'], d: '바로 캠프로 돌아간다.', max: 1, buy: 25, sell: 6, use: 'smoke' },
  honey: { n: '꿀', i: ['honey', '#fac958'], d: '조합하면 약효가 좋아진다.', sell: 5 },
  mush: { n: '파랑버섯', i: ['mush', '#6a9fec'], d: '약초물의 재료.', sell: 3 },
  pmush: { n: '독버섯', i: ['mush', '#bd74db'], d: '독 기름의 재료. 먹으면 안 된다.', sell: 4 },
  zmush: { n: '꾸벅버섯', i: ['mush', '#f7a3c2'], d: '맡으면 졸린 버섯.', sell: 4 },
  vine: { n: '질긴 덩굴', i: ['vine', '#80d065'], d: '덩굴 함정의 재료.', sell: 4 },
  zbug: { n: '찌릿벌레', i: ['bug', '#fac958'], d: '찌릿 함정의 재료.', sell: 5 },
  fbug: { n: '반짝벌레', i: ['bug', '#f0f2f7'], d: '반짝 폭죽의 재료.', sell: 5 },
  bfruit: { n: '폭죽열매', i: ['nut', '#ee6a62'], d: '충격을 주면 터지는 열매.', sell: 5 },
  grain: { n: '벼이삭', i: ['feather', '#fac958'], d: '주먹밥의 재료.', sell: 3 },
  gear: { n: '톱니 태엽', i: ['gear', '#aeb9cc'], d: '함정의 재료. 잡화점에서 판다.', buy: 45, sell: 10 },
  iron: { n: '무쇠돌', i: ['ore', '#aeb9cc'], d: '무기와 방어구의 기본 재료.', sell: 8, r: 1 },
  sky: { n: '하늘쇠', i: ['ore', '#6a9fec'], d: '푸른빛이 도는 단단한 쇠.', sell: 18, r: 2 },
  embers: { n: '불씨돌', i: ['ore', '#f98a3d'], d: '늘 따뜻한 돌.', sell: 24, r: 3 },
  star: { n: '별쇠', i: ['ore', '#a985e6'], d: '밤하늘처럼 반짝이는 귀한 쇠.', sell: 40, r: 4 },
  bone: { n: '튼튼 뼈', i: ['bone', '#f0f2f7'], d: '오래되어 단단해진 뼈.', sell: 8, r: 1 },
  wool: { n: '뭉게솜', i: ['wool', '#f8ebf8'], d: '뭉게양이 떨어뜨린 폭신한 솜.', sell: 9, r: 1 },
  sting: { n: '벌침', i: ['sting', '#fac958'], d: '콕콕벌의 침.', sell: 9, r: 1 },
  dust: { n: '윤슬가루', i: ['dust', '#5ccfd9'], d: '방어구를 다듬어 튼튼하게 한다.', sell: 10, r: 2 },
  raw1: { n: '흐린 원석', i: ['raw', '#aab0bd'], d: '보석방에서 갈면 보석이 나온다.', sell: 30, r: 2 },
  raw2: { n: '맑은 원석', i: ['raw', '#5ccfd9'], d: '좋은 보석이 나올 확률이 높다.', sell: 80, r: 4 },
  gemdust: { n: '보석가루', i: ['dust', '#d08cff'], d: '원하는 보석을 만들 때 쓴다.', sell: 12, r: 3 },
  sn_shell: { n: '꽃껍데기 조각', i: ['shell', '#f7a3c2'], d: '꽃등팽이의 껍데기.', sell: 20, r: 2 },
  sn_slime: { n: '반짝 점액', i: ['slime', '#80d065'], d: '꽃향기가 난다.', sell: 16, r: 2 },
  sn_horn: { n: '말랑 더듬이', i: ['horn', '#fcd6b0'], d: '꽃등팽이 머리의 결정에서 나왔다.', sell: 32, r: 3 },
  sn_tail: { n: '새싹 꼬리', i: ['tail', '#80d065'], d: '잘라도 금방 다시 자란다.', sell: 36, r: 3 },
  sn_core: { n: '봄의 결정심', i: ['core', '#ffb3cd'], d: '봄기운이 응축된 심. 아주 드물다.', sell: 160, r: 5 },
  tt_rind: { n: '통박 껍질', i: ['shell', '#4db55a'], d: '두드리면 통통 소리가 난다.', sell: 28, r: 2 },
  tt_juice: { n: '시원한 과즙', i: ['slime', '#ee6a62'], d: '한여름에도 차갑다.', sell: 24, r: 2 },
  tt_claw: { n: '뭉툭 발톱', i: ['claw', '#fae3b9'], d: '통박거북의 앞발톱.', sell: 40, r: 3 },
  tt_vine: { n: '용수철 덩굴', i: ['vine', '#5fb263'], d: '통박거북의 꼬리. 잘 늘어난다.', sell: 44, r: 3 },
  tt_core: { n: '여름의 결정심', i: ['core', '#5ccfd9'], d: '한낮의 햇볕이 담긴 심. 아주 드물다.', sell: 200, r: 5 },
  hg_spine: { n: '밤가시', i: ['sting', '#b98a3e'], d: '따끔한 가시.', sell: 34, r: 3 },
  hg_nut: { n: '왕알밤', i: ['nut', '#b95c36'], d: '반질반질하고 돌처럼 단단하다.', sell: 32, r: 3 },
  hg_claw: { n: '굴착 발톱', i: ['claw', '#b95c36'], d: '땅을 잘 파는 발톱.', sell: 48, r: 4 },
  hg_leaf: { n: '단풍 꼬리잎', i: ['tail', '#f58a37'], d: '일 년 내내 붉은 꼬리잎.', sell: 54, r: 4 },
  hg_core: { n: '가을의 결정심', i: ['core', '#f58a37'], d: '노을빛이 담긴 심. 아주 드물다.', sell: 240, r: 5 },
  ow_down: { n: '솜눈 깃털', i: ['feather', '#e2edf9'], d: '눈송이처럼 가볍다.', sell: 42, r: 3 },
  ow_claw: { n: '서릿발톱', i: ['claw', '#b4d0ef'], d: '스치기만 해도 서리가 낀다.', sell: 44, r: 3 },
  ow_quill: { n: '긴 날개깃', i: ['feather', '#b4d0ef'], d: '소리 없이 바람을 가른다.', sell: 60, r: 4 },
  ow_tail: { n: '부채 꽁지깃', i: ['tail', '#b4d0ef'], d: '펼치면 눈보라가 인다.', sell: 66, r: 4 },
  ow_core: { n: '겨울의 결정심', i: ['core', '#b4d0ef'], d: '첫눈의 고요가 담긴 심. 아주 드물다.', sell: 280, r: 5 },
  wh_skin: { n: '별밤 가죽', i: ['shell', '#5670b8'], d: '밤하늘 무늬가 움직인다.', sell: 70, r: 4 },
  wh_fin: { n: '하늘 지느러미', i: ['feather', '#5670b8'], d: '바람을 타고 떠오른다.', sell: 80, r: 4 },
  wh_tail: { n: '노을 꼬리', i: ['tail', '#5670b8'], d: '사계절의 꽃이 피어 있다.', sell: 96, r: 5 },
  wh_horn: { n: '이마 결정뿔', i: ['horn', '#d08cff'], d: '계절을 멈추게 한 결정의 뿌리.', sell: 110, r: 5 },
  wh_song: { n: '노래 구슬', i: ['orb', '#a985e6'], d: '귀를 대면 고래의 노래가 들린다.', sell: 120, r: 5 },
};
export const RECIPE = [
  ['potion', { herb: 1, mush: 1 }], ['hpotion', { potion: 1, honey: 1 }], ['clear', { herb: 2 }], ['rice', { grain: 2 }],
  ['vtrap', { vine: 2, gear: 1 }], ['ztrap', { zbug: 2, gear: 1 }], ['lull', { zmush: 1, honey: 1 }, 2],
  ['keg', { bfruit: 3 }], ['bigkeg', { keg: 2, bfruit: 2 }], ['flash', { fbug: 1, bfruit: 1 }],
  ['poil', { pmush: 2 }], ['soil', { zmush: 2 }], ['smoke', { pmush: 1, bfruit: 1 }],
];
export const SHOP = ['potion', 'rice', 'clear', 'smoke', 'gear', 'lull', 'keg', 'chili', 'hbean'];

/* ── 스킬과 보석 ── max 최고 단계, s 보석 칸 크기, d(레벨) 설명 */
export const SKILL = {
  atk: { n: '힘 솟기', max: 5, s: 2, i: '#ee6a62', d: l => `공격력 +${l * 6}` },
  crit: { n: '급소 찌르기', max: 5, s: 2, i: '#fac958', d: l => `급소 확률 +${l * 6}%` },
  weak: { n: '약점 사냥', max: 3, s: 3, i: '#f98a3d', d: l => `무른 부위를 치면 급소 확률 +${l * 15}%` },
  def: { n: '탄탄한 몸', max: 5, s: 1, i: '#aeb9cc', d: l => `방어력 +${l * 8}` },
  hp: { n: '하트 주머니', max: 3, s: 1, i: '#f7a3c2', d: l => `최대 체력 +${l * 15}` },
  run: { n: '오래 달리기', max: 3, s: 1, i: '#80d065', d: l => `달리기와 모으기 스태미나 소모 -${l * 15}%` },
  roll: { n: '날랜 구르기', max: 3, s: 2, i: '#5ccfd9', d: l => `구르는 동안 안 맞는 시간 +${l * 3}, 소모 -${l * 10}%` },
  ear: { n: '솜 귀마개', max: 2, s: 2, i: '#f8ebf8', d: l => l > 1 ? '포효에 전혀 놀라지 않는다' : '포효에 놀라는 시간 절반' },
  keen: { n: '날 아끼기', max: 3, s: 2, i: '#6a9fec', d: l => `무기 날이 안 닳을 확률 ${l * 22}%` },
  whet: { n: '재빠른 숫돌질', max: 2, s: 1, i: '#aab0bd', d: l => `무기 가는 시간 -${l * 30}%` },
  gulp: { n: '꿀꺽 마시기', max: 2, s: 1, i: '#5fb263', d: l => `아이템 쓰는 시간 -${l * 25}%` },
  part: { n: '부수기 달인', max: 3, s: 2, i: '#b95c36', d: l => `부위에 주는 손상 +${l * 15}%` },
  charge: { n: '모으기 달인', max: 3, s: 3, i: '#a985e6', d: l => `모으는 시간 -${l * 12}%` },
  elem: { n: '속성 북돋기', max: 3, s: 2, i: '#f58a37', d: l => `속성 피해 +${l * 15}%` },
  stat: { n: '상태 북돋기', max: 3, s: 2, i: '#bd74db', d: l => `독, 졸음 쌓임 +${l * 20}%` },
  stun: { n: '기절 달인', max: 2, s: 1, i: '#f6d67c', d: l => `기절 쌓임 +${l * 25}%` },
  gather: { n: '채집꾼', max: 2, s: 1, i: '#cbe66d', d: l => `채집할 때 ${l * 35}% 확률로 하나 더` },
  luck: { n: '행운', max: 3, s: 3, i: '#ffb3cd', d: l => `의뢰 보상이 늘어날 확률 +${l * 20}%` },
  guts: { n: '오뚝이', max: 1, s: 3, i: '#f0f2f7', d: () => '체력이 절반 넘을 때 한 번은 쓰러지지 않는다' },
};
export const GEMNAME = { atk: '힘', crit: '급소', weak: '약점', def: '방패', hp: '하트', run: '달리기', roll: '바람', ear: '귀마개', keen: '날', whet: '숫돌', gulp: '꿀꺽', part: '부수기', charge: '모으기', elem: '속성', stat: '상태', stun: '기절', gather: '채집', luck: '행운', guts: '오뚝이' };
export const gemName = k => GEMNAME[k] + ' 보석';
export const GEMCOST = { 1: 4, 2: 9, 3: 18 };

/* ── 무기 ── */
export const WTYPE = {
  sword: { n: '검과 방패', d: '빠른 연속 베기. 특수: 막기. 맞기 직전에 막으면 반격할 수 있다.', kind: 'cut' },
  hammer: { n: '큰 망치', d: '느리지만 묵직하다. 특수: 모아치기. 머리를 때리면 기절시킨다.', kind: 'blunt' },
  bow: { n: '활', d: '누르고 있으면 당기고 떼면 쏜다. 특수: 화살비. 적당한 거리에서 가장 세다.', kind: 'pierce' },
};
export const ELEM = { fire: ['불', '#f98a3d'], water: ['물', '#5ccfd9'], ice: ['얼음', '#b4d0ef'], poison: ['독', '#bd74db'], sleep: ['졸음', '#f7a3c2'] };
/* id, 갈래, 앞 무기, 공격, 급소%, 속성, 날[무딤,보통,날카,예리,눈부심], 칸, 값, 재료 */
export const TREE = [
  ['w1', 'base', null, 80, 0, null, [25, 40, 15, 0, 0], [], 0, {}],
  ['w2', 'iron', 'w1', 98, 0, null, [20, 35, 35, 0, 0], [1], 120, { iron: 4, bone: 1 }],
  ['w3', 'steel', 'w2', 132, 0, null, [15, 30, 40, 20, 0], [2, 1], 420, { iron: 6, sky: 4, bone: 3 }],
  ['s1', 'snail', 'w1', 92, 0, ['sleep', 9], [20, 30, 35, 0, 0], [1], 150, { sn_shell: 3, sn_slime: 2 }],
  ['s2', 'snail', 's1', 148, 5, ['sleep', 13], [10, 25, 40, 30, 0], [2, 1], 900, { sn_shell: 6, sn_horn: 2, sn_tail: 1, sn_core: 1 }],
  ['t1', 'turtle', 'w2', 114, 0, ['water', 14], [15, 30, 40, 10, 0], [1], 280, { tt_rind: 4, tt_juice: 2 }],
  ['t2', 'turtle', 't1', 160, 0, ['water', 26], [10, 20, 45, 40, 0], [2, 1], 1200, { tt_rind: 6, tt_claw: 3, tt_vine: 1, tt_core: 1 }],
  ['h1', 'hedge', 'w2', 134, 10, ['poison', 10], [15, 25, 40, 20, 0], [1, 1], 480, { hg_spine: 5, hg_nut: 2 }],
  ['h2', 'hedge', 'h1', 172, 15, ['poison', 15], [10, 20, 35, 40, 10], [2, 2], 1500, { hg_spine: 7, hg_claw: 3, hg_leaf: 1, hg_core: 1 }],
  ['f1', 'ember', 'w3', 144, 0, ['fire', 18], [15, 25, 40, 25, 0], [1, 1], 560, { embers: 5, hg_nut: 2 }],
  ['f2', 'ember', 'f1', 178, 0, ['fire', 32], [10, 20, 35, 45, 5], [2, 2], 1600, { embers: 9, star: 3, hg_claw: 2 }],
  ['o1', 'owl', 'w3', 152, 5, ['ice', 18], [10, 20, 40, 35, 0], [2], 700, { ow_down: 5, ow_claw: 2 }],
  ['o2', 'owl', 'o1', 188, 10, ['ice', 30], [10, 10, 30, 50, 20], [3, 1], 1900, { ow_quill: 4, ow_tail: 1, star: 3, ow_core: 1 }],
  ['z1', 'whale', 'w3', 214, 10, null, [10, 10, 20, 45, 40], [3, 2, 1], 3200, { wh_horn: 2, wh_song: 2, wh_skin: 4, wh_tail: 1 }],
];
export const WNAME = {
  sword: { w1: '풋내기 검', w2: '무쇠 검', w3: '단단무쇠 검', s1: '꽃잎 검', s2: '만개 검', t1: '수박칼', t2: '한여름 수박칼', h1: '밤가시 검', h2: '늦가을 밤가시 검', f1: '불씨 검', f2: '모닥불 검', o1: '눈꽃 검', o2: '함박눈 검', z1: '온 철의 검' },
  hammer: { w1: '나무 망치', w2: '무쇠 망치', w3: '단단무쇠 망치', s1: '달팽이 망치', s2: '소용돌이 망치', t1: '통박 망치', t2: '왕통박 망치', h1: '밤송이 망치', h2: '왕밤송이 망치', f1: '화로 망치', f2: '큰화로 망치', o1: '눈사람 망치', o2: '큰눈사람 망치', z1: '온 철의 망치' },
  bow: { w1: '풋내기 활', w2: '무쇠 활', w3: '단단무쇠 활', s1: '덩굴꽃 활', s2: '꽃보라 활', t1: '수박줄기 활', t2: '소나기 활', h1: '가시 활', h2: '밤비 활', f1: '불티 활', f2: '불꽃놀이 활', o1: '깃털 활', o2: '눈보라 활', z1: '온 철의 활' },
};
export const WEAPON = {};
for (const t in WTYPE) for (const [id, line, from, atk, crit, el, sharp, slots, cost, mats] of TREE)
  WEAPON[t + '_' + id] = { id: t + '_' + id, t, line, node: id, n: WNAME[t][id], from: from && t + '_' + from, atk, crit, el, sharp, slots, cost, mats };
export const SHARP = [{ n: '무딤', c: '#9a7a6a', raw: .62, el: .4 }, { n: '보통', c: '#e0b25c', raw: .85, el: .75 }, { n: '날카로움', c: '#86d07a', raw: 1, el: 1 }, { n: '예리함', c: '#62c6e8', raw: 1.15, el: 1.1 }, { n: '눈부심', c: '#f6a3e0', raw: 1.28, el: 1.2 }];

/* ── 방어구 ── */
export const PART = { head: '모자', body: '옷', arm: '장갑', leg: '신발' };
export const SET = {
  start: { n: '새내기', def: 4, r: '#c18e5e', ramp2: '#f6d67c', p: { head: [{ gather: 1 }, []], body: [{ hp: 1 }, [1]], arm: [{ gulp: 1 }, []], leg: [{ run: 1 }, []] }, b2: null, b4: null },
  iron: { n: '무쇠', def: 8, r: '#aeb9cc', cost: 90, m: { head: { iron: 3, bone: 1 }, body: { iron: 4, wool: 2 }, arm: { iron: 3, sting: 1 }, leg: { iron: 3, wool: 1 } }, p: { head: [{ def: 1 }, [1]], body: [{ def: 1 }, [1]], arm: [{ keen: 1 }, [1]], leg: [{ def: 1 }, [1]] }, b2: '숫돌질이 빨라진다', b4: '방어력 +10' },
  snail: { n: '꽃등', def: 11, r: '#f7a3c2', cost: 160, m: { head: { sn_horn: 1, sn_slime: 2, wool: 1 }, body: { sn_shell: 4, sn_slime: 2 }, arm: { sn_slime: 3, sting: 2 }, leg: { sn_shell: 2, sn_tail: 1 } }, p: { head: [{ ear: 1 }, [1]], body: [{ hp: 1, stat: 1 }, [1]], arm: [{ gulp: 1, stat: 1 }, []], leg: [{ gather: 1, run: 1 }, [1]] }, b2: '콩이가 더 자주 치료해 준다', b4: '체력이 천천히 회복된다' },
  turtle: { n: '통박', def: 15, r: '#4db55a', cost: 300, m: { head: { tt_rind: 3, tt_juice: 2 }, body: { tt_rind: 5, sky: 2 }, arm: { tt_claw: 2, tt_juice: 2 }, leg: { tt_rind: 3, tt_vine: 1 } }, p: { head: [{ hp: 1, def: 1 }, [1]], body: [{ def: 2 }, [2]], arm: [{ keen: 1, charge: 1 }, [1]], leg: [{ def: 1, stun: 1 }, [1]] }, b2: '젖음과 추위에 걸리지 않는다', b4: '방어력 +18, 덜 밀려난다' },
  hedge: { n: '알밤', def: 19, r: '#b95c36', cost: 520, m: { head: { hg_spine: 4, hg_nut: 1 }, body: { hg_spine: 4, hg_nut: 3, sky: 2 }, arm: { hg_claw: 2, hg_spine: 2 }, leg: { hg_nut: 2, hg_leaf: 1 } }, p: { head: [{ crit: 1 }, [1, 1]], body: [{ atk: 1, part: 1 }, [2]], arm: [{ crit: 1, part: 1 }, [1]], leg: [{ roll: 1 }, [2]] }, b2: '독에 걸리지 않는다', b4: '구르기로 아슬하게 피하면 가시를 뿌린다' },
  owl: { n: '솜눈', def: 24, r: '#e2edf9', cost: 800, m: { head: { ow_down: 4, ow_claw: 1 }, body: { ow_down: 5, ow_quill: 2, star: 1 }, arm: { ow_claw: 3, ow_down: 2 }, leg: { ow_quill: 2, ow_tail: 1 } }, p: { head: [{ weak: 1, ear: 1 }, [1]], body: [{ elem: 1, crit: 1 }, [2, 1]], arm: [{ weak: 1 }, [2]], leg: [{ roll: 1, run: 1 }, [1, 1]] }, b2: '구른 뒤 3초 동안 공격 +8%', b4: '약점을 치면 날이 닳지 않는다' },
  whale: { n: '온철', def: 30, r: '#5670b8', cost: 1500, m: { head: { wh_horn: 1, wh_skin: 2, star: 2 }, body: { wh_skin: 4, wh_song: 1, star: 2 }, arm: { wh_fin: 2, wh_skin: 2 }, leg: { wh_fin: 2, wh_tail: 1 } }, p: { head: [{ atk: 1, weak: 1 }, [2, 1]], body: [{ atk: 1, hp: 1 }, [3, 1]], arm: [{ atk: 1, crit: 1 }, [2, 1]], leg: [{ weak: 1, roll: 1 }, [2, 1]] }, b2: '속성 피해 +15%', b4: '체력이 가득하면 공격 +12%' },
};
export const ARMOR = {};
for (const s in SET) for (const p in PART) ARMOR[s + '_' + p] = { id: s + '_' + p, set: s, part: p, n: SET[s].n + ' ' + PART[p], def: SET[s].def, skills: SET[s].p[p][0], slots: SET[s].p[p][1], mats: SET[s].m ? SET[s].m[p] : null, cost: SET[s].cost || 0 };
export const DEFMAX = 6, dustNeed = lv => 1 + lv;

/* ── 부적 ── */
export const CHARM = {
  c_def: { n: '탄탄 부적', k: 'def', r: '#aeb9cc', m: [{ iron: 5, wool: 3 }, { sky: 4, tt_rind: 3 }, { star: 3, tt_core: 1 }] },
  c_atk: { n: '힘 부적', k: 'atk', r: '#ee6a62', m: [{ bone: 5, sting: 3 }, { hg_nut: 4, sky: 4 }, { star: 3, hg_core: 1 }] },
  c_run: { n: '바람 부적', k: 'run', r: '#80d065', m: [{ wool: 4, sn_slime: 3 }, { tt_vine: 2, sn_tail: 2 }, { ow_quill: 3, sn_core: 1 }] },
  c_ear: { n: '귀마개 부적', k: 'ear', r: '#f8ebf8', m: [{ wool: 8, sn_slime: 2 }, { ow_down: 6, wool: 6 }] },
  c_luck: { n: '행운 부적', k: 'luck', r: '#ffb3cd', m: [{ sn_horn: 2, honey: 6 }, { hg_leaf: 2, sn_core: 1 }, { ow_tail: 2, ow_core: 1 }] },
};

/* ── 식사 ── */
export const MEAL = [
  { id: 'm1', n: '모닥불 꼬치', cost: 20, ch: 0, d: '최대 체력 +20', fx: { hp: 20 }, i: ['skewer', '#f98a3d'] },
  { id: 'm2', n: '주먹밥 도시락', cost: 30, ch: 0, d: '최대 체력 +10, 스태미나 +25', fx: { hp: 10, sta: 25 }, i: ['rice', '#f0f2f7'] },
  { id: 'm3', n: '꽃잎 비빔밥', cost: 60, ch: 1, d: '최대 체력 +20, 공격 +6%', fx: { hp: 20, atk: .06 }, i: ['bowl', '#f7a3c2'] },
  { id: 'm4', n: '수박 화채', cost: 80, ch: 2, d: '최대 체력 +25, 스태미나 +25, 방어 +12', fx: { hp: 25, sta: 25, def: 12 }, i: ['slice', '#ee6a62'] },
  { id: 'm5', n: '군밤 약밥', cost: 110, ch: 3, d: '최대 체력 +25, 공격 +10%', fx: { hp: 25, sta: 10, atk: .1 }, i: ['nut', '#b95c36'] },
  { id: 'm6', n: '눈꽃 전골', cost: 150, ch: 4, d: '최대 체력 +40, 스태미나 +30, 공격 +8%, 방어 +15', fx: { hp: 40, sta: 30, atk: .08, def: 15 }, i: ['pot', '#b4d0ef'] },
];

/* ── 몬스터 ── hz [베기, 치기, 찌르기], el 속성이 통하는 정도, brk 부위 내구(전체 체력 비율) */
export const MON = {
  snail: {
    n: '꽃등팽이', sub: '봄을 짊어진 달팽이', season: 'spring', hp: 3600, pow: 23, hhp: 24000, hpow: 58, rad: 17, trace: 'snail', spd: .62, size: 1,
    parts: {
      head: { n: '머리', hz: [68, 74, 66], brk: .15, drop: 'sn_horn' },
      shell: { n: '껍데기', hz: [27, 42, 26], hzb: [50, 60, 50], brk: .2, drop: 'sn_shell' },
      tail: { n: '꼬리', hz: [55, 40, 48], brk: .09, cut: 'sn_tail' },
      foot: { n: '배발', hz: [45, 45, 45] },
    },
    el: { fire: 1.4, water: .2, ice: .8 }, st: { poison: 1, sleep: .6 },
    carve: [['sn_shell', 40], ['sn_slime', 34], ['sn_horn', 14], ['sn_tail', 9], ['sn_core', 3]],
    reward: [['sn_shell', 36], ['sn_slime', 34], ['wool', 10], ['sn_horn', 12], ['dust', 8]],
    tip: '껍데기는 단단하지만 머리와 꼬리는 말랑하다. 굴러온 뒤 어지러워할 때가 기회. 불에 약하다.',
  },
  turtle: {
    n: '통박거북', sub: '여름을 짊어진 거북', season: 'summer', hp: 6600, pow: 30, hhp: 27000, hpow: 62, rad: 19, trace: 'turtle', spd: .7, size: 1,
    parts: {
      head: { n: '머리', hz: [66, 72, 68], brk: .14, drop: 'tt_juice' },
      shell: { n: '등딱지', hz: [24, 45, 24], hzb: [58, 64, 58], brk: .19, drop: 'tt_rind' },
      paw: { n: '앞발', hz: [50, 48, 46], brk: .12, drop: 'tt_claw' },
      tail: { n: '덩굴 꼬리', hz: [54, 38, 46], brk: .09, cut: 'tt_vine' },
    },
    el: { fire: .5, water: .1, ice: 1.4 }, st: { poison: 1, sleep: 1.3 },
    carve: [['tt_rind', 40], ['tt_juice', 30], ['tt_claw', 17], ['tt_vine', 10], ['tt_core', 3]],
    reward: [['tt_rind', 36], ['tt_juice', 32], ['sky', 12], ['tt_claw', 12], ['dust', 8]],
    tip: '등딱지를 깨면 속이 드러나 약점이 된다. 빙글빙글 돈 뒤에는 어지러워한다. 졸음과 얼음에 약하다.',
  },
  hedge: {
    n: '알밤도치', sub: '가을을 짊어진 고슴도치', season: 'autumn', hp: 12000, pow: 38, hhp: 30000, hpow: 66, rad: 17, trace: 'hedge', spd: 1.05, size: 1,
    parts: {
      head: { n: '머리', hz: [68, 72, 66], brk: .13, drop: 'hg_claw' },
      back: { n: '등가시', hz: [26, 40, 30], hzb: [52, 58, 54], brk: .18, drop: 'hg_spine' },
      paw: { n: '앞발', hz: [48, 46, 44], brk: .12, drop: 'hg_claw' },
      tail: { n: '단풍 꼬리', hz: [56, 38, 48], brk: .08, cut: 'hg_leaf' },
    },
    el: { fire: .7, water: 1.4, ice: .5 }, st: { poison: .4, sleep: .8 },
    carve: [['hg_spine', 38], ['hg_nut', 32], ['hg_claw', 17], ['hg_leaf', 10], ['hg_core', 3]],
    reward: [['hg_spine', 34], ['hg_nut', 32], ['embers', 14], ['hg_claw', 12], ['dust', 8]],
    tip: '빠르고 성질이 급하다. 세 번째로 튀어 오른 다음에는 꼭 엎어진다. 물에 약하다.',
  },
  owl: {
    n: '솜눈빼미', sub: '겨울을 짊어진 올빼미', season: 'winter', hp: 16000, pow: 46, hhp: 33000, hpow: 70, rad: 16, trace: 'owl', spd: 1, size: 1,
    parts: {
      head: { n: '얼굴', hz: [70, 74, 70], brk: .13, drop: 'ow_claw' },
      wing: { n: '날개', hz: [46, 40, 52], brk: .15, drop: 'ow_quill' },
      body: { n: '배', hz: [42, 44, 40] },
      claw: { n: '발톱', hz: [50, 50, 44], brk: .11, drop: 'ow_claw' },
      tail: { n: '꽁지깃', hz: [55, 36, 50], brk: .08, cut: 'ow_tail' },
    },
    el: { fire: 1.4, water: .5, ice: .1 }, st: { poison: 1.3, sleep: .7 },
    carve: [['ow_down', 38], ['ow_claw', 30], ['ow_quill', 18], ['ow_tail', 10], ['ow_core', 4]],
    reward: [['ow_down', 34], ['ow_claw', 32], ['star', 14], ['ow_quill', 12], ['dust', 8]],
    tip: '하늘에 있을 때 반짝 폭죽을 던지면 떨어진다. 그림자가 멈추면 바로 굴러라. 불과 독에 약하다.',
  },
  whale: {
    n: '온철고래', sub: '사계절을 삼킨 고래', season: 'sky', hp: 24000, pow: 49, hhp: 44000, hpow: 78, rad: 30, trace: 'owl', spd: .75, size: 1,
    parts: {
      horn: { n: '이마 결정뿔', hz: [58, 74, 60], brk: .14, drop: 'wh_horn' },
      head: { n: '머리', hz: [64, 62, 64] },
      belly: { n: '배', hz: [48, 46, 48] },
      fin: { n: '지느러미', hz: [52, 46, 54], brk: .13, drop: 'wh_fin' },
      tail: { n: '꼬리', hz: [56, 40, 52], brk: .1, cut: 'wh_tail' },
    },
    el: { fire: 1, water: .8, ice: 1 }, st: { poison: .8, sleep: .5 },
    carve: [['wh_skin', 38], ['wh_fin', 26], ['wh_song', 14], ['wh_horn', 12], ['wh_tail', 10]],
    reward: [['wh_skin', 34], ['wh_fin', 24], ['star', 18], ['wh_song', 14], ['raw2', 10]],
    tip: '체력이 줄 때마다 봄, 여름, 가을, 겨울의 힘을 차례로 쓴다. 둥근 파도는 타이밍 맞춰 굴러서 넘는다.',
  },
};

/* ── 맵 ── */
export const FIELD = {
  spring: {
    n: '벚꽃 숲', W: 1480, H: 1100, seed: 11, theme: 'spring',
    rooms: [['캠프', 190, 890, 88], ['꽃길 들판', 480, 800, 150], ['버찌 언덕', 900, 880, 150], ['이끼 샘터', 520, 420, 165], ['큰나무 그늘', 990, 470, 175], ['달팽이 쉼터', 1290, 700, 112]],
    links: [[0, 1], [1, 2], [1, 3], [2, 4], [3, 4], [4, 5], [2, 5]], holes: [[470, 370, 34], [1010, 420, 26], [930, 930, 20]], nest: 5,
    nodes: { herb: 7, hive: 3, mush: 5, ore: 4, vine: 4, bone: 3, crop: 3, bug: 4, fruit: 3 }, ore: [['iron', 78], ['sky', 14], ['dust', 8]],
    small: { sheep: 5, bee: 4 }, gim: 3,
  },
  summer: {
    n: '수박 해변', W: 1480, H: 1140, seed: 23, theme: 'summer',
    rooms: [['캠프', 750, 1010, 86], ['조개 모래밭', 750, 760, 155], ['산호 여울', 370, 640, 152], ['수박밭', 1120, 650, 165], ['파도 광장', 750, 370, 180], ['그늘 바위', 310, 270, 116]],
    links: [[0, 1], [1, 2], [1, 3], [2, 4], [3, 4], [2, 5], [4, 5]], holes: [[720, 330, 30], [1150, 700, 22]], nest: 5,
    nodes: { herb: 6, hive: 2, mush: 3, ore: 6, vine: 4, bone: 4, crop: 3, bug: 5, fruit: 5 }, ore: [['iron', 44], ['sky', 44], ['dust', 12]],
    small: { sheep: 4, bee: 5 }, gim: 3,
  },
  autumn: {
    n: '단풍 골짜기', W: 1480, H: 1020, seed: 37, theme: 'autumn',
    rooms: [['캠프', 180, 200, 84], ['낙엽 비탈', 430, 320, 145], ['버섯 두렁', 420, 700, 155], ['붉은 벼랑', 850, 270, 155], ['밤나무 터', 870, 700, 180], ['바스락 굴', 1270, 480, 120]],
    links: [[0, 1], [1, 2], [1, 3], [2, 4], [3, 4], [4, 5], [3, 5]], holes: [[830, 720, 30], [400, 740, 20], [880, 250, 20]], nest: 5,
    nodes: { herb: 5, hive: 3, mush: 7, ore: 6, vine: 3, bone: 4, crop: 4, bug: 4, fruit: 4 }, ore: [['iron', 24], ['sky', 36], ['embers', 30], ['dust', 10]],
    small: { sheep: 4, bee: 6 }, gim: 4,
  },
  winter: {
    n: '고요한 설원', W: 1480, H: 1100, seed: 53, theme: 'winter',
    rooms: [['캠프', 1300, 930, 84], ['눈꽃 들', 1050, 800, 150], ['얼음 거울', 610, 870, 155], ['은빛 능선', 1090, 380, 160], ['바람 고개', 580, 430, 182], ['솜눈 둥지', 210, 690, 118]],
    links: [[0, 1], [1, 2], [1, 3], [2, 4], [3, 4], [2, 5], [4, 5]], holes: [[610, 400, 28], [1120, 350, 22], [570, 920, 24]], nest: 5,
    nodes: { herb: 5, hive: 2, mush: 4, ore: 8, vine: 3, bone: 5, crop: 3, bug: 4, fruit: 4 }, ore: [['sky', 38], ['embers', 22], ['star', 28], ['dust', 12]],
    small: { sheep: 6, bee: 3 }, gim: 3,
  },
  sky: {
    n: '구름마당', W: 1160, H: 860, seed: 71, theme: 'sky',
    rooms: [['캠프', 170, 470, 78], ['구름마당', 680, 450, 268]], links: [[0, 1]], holes: [], nest: 1,
    nodes: { herb: 3, fruit: 2 }, ore: [['star', 80], ['dust', 20]], small: {}, gim: 4,
  },
};

/* ── 의뢰 ── ch: 이 장부터 보인다, key: 이야기 의뢰 */
export const TOWN = { n: '모닥마을', sub: '네 계절이 한자리에 모여 사는 곳' };
export const QUEST = [
  { id: 'q0', star: 1, ch: 0, key: 1, n: '첫걸음, 약초 배달', f: 'spring', type: 'gather', need: ['herb', 4], mon: [], t: 900, coin: 100, d: '캠프 근처에서 약초를 4개 모아 오자. 사냥터를 둘러보기 좋다.' },
  { id: 'q1', star: 1, ch: 1, key: 1, n: '꽃밭이 굴러온다', f: 'spring', type: 'hunt', mon: ['snail'], t: 1200, coin: 220, d: '꽃을 짊어진 달팽이가 숲길을 막고 구른다. 결정을 부수고 토벌하자.' },
  { id: 'q2', star: 2, ch: 2, n: '잘 자, 꽃등팽이', f: 'spring', type: 'capture', mon: ['snail'], t: 1200, coin: 320, d: '이번에는 산 채로 포획하자. 힘을 뺀 다음 함정과 자장가 방울로 재운다.' },
  { id: 'q3', star: 2, ch: 2, key: 1, n: '빙글빙글 수박밭', f: 'summer', type: 'hunt', mon: ['turtle'], t: 1500, coin: 420, d: '수박을 닮은 거북이 해변을 온통 헤집어 놓았다.' },
  { id: 'q4', star: 3, ch: 3, n: '봄과 여름 사이', f: 'summer', type: 'hunt', mon: ['snail', 'turtle'], t: 1800, coin: 640, d: '꽃등팽이가 해변까지 굴러왔다. 둘 다 토벌하자.' },
  { id: 'q5', star: 3, ch: 3, key: 1, n: '가시 돋친 골짜기', f: 'autumn', type: 'hunt', mon: ['hedge'], t: 1800, coin: 620, d: '밤송이만 한 가시가 날아다닌다. 빠르니 조심하자.' },
  { id: 'q6', star: 4, ch: 4, n: '낮잠이 필요한 도치', f: 'autumn', type: 'capture', mon: ['hedge'], t: 1800, coin: 760, d: '마을에서 결정을 조사하고 싶어 한다. 알밤도치를 산 채로 포획하자.' },
  { id: 'q7', star: 4, ch: 4, key: 1, n: '소리 없는 날개', f: 'winter', type: 'hunt', mon: ['owl'], t: 1800, coin: 860, d: '눈밭 위로 커다란 그림자가 지나간다. 날개 소리는 들리지 않는다.' },
  { id: 'q8', star: 5, ch: 5, key: 1, n: '사계절을 삼킨 고래', f: 'sky', type: 'hunt', mon: ['whale'], t: 1800, coin: 1600, d: '멈춤결정의 뿌리는 하늘에 있었다. 섬의 계절을 되돌리자.' },
  { id: 'r1', star: 6, ch: 6, n: '사나운 꽃밭', f: 'spring', type: 'hunt', mon: ['snail'], hard: 1, t: 1800, coin: 1100, d: '결정이 더 깊이 박힌 꽃등팽이. 훨씬 거칠다.' },
  { id: 'r2', star: 6, ch: 6, n: '사나운 수박밭', f: 'summer', type: 'hunt', mon: ['turtle'], hard: 1, t: 1800, coin: 1200, d: '결정이 더 깊이 박힌 통박거북. 훨씬 거칠다.' },
  { id: 'r3', star: 6, ch: 6, n: '사나운 골짜기', f: 'autumn', type: 'hunt', mon: ['hedge'], hard: 1, t: 1800, coin: 1300, d: '결정이 더 깊이 박힌 알밤도치. 훨씬 거칠다.' },
  { id: 'r4', star: 6, ch: 6, n: '사나운 눈보라', f: 'winter', type: 'hunt', mon: ['owl'], hard: 1, t: 1800, coin: 1400, d: '결정이 더 깊이 박힌 솜눈빼미. 훨씬 거칠다.' },
  { id: 'r5', star: 7, ch: 6, n: '사계절 대소동', f: 'autumn', type: 'hunt', mon: ['snail', 'turtle', 'hedge', 'owl'], mul: 1.6, t: 3000, coin: 2600, d: '네 마리가 한 골짜기에 모였다. 하나씩 차례로 나타난다.' },
  { id: 'r6', star: 7, ch: 6, n: '다시 울리는 노래', f: 'sky', type: 'hunt', mon: ['whale'], hard: 1, t: 2400, coin: 3000, d: '구름마당에 온철고래가 또 나타났다. 훨씬 크고 사납다. 가장 어려운 의뢰.' },
];
export const QMAP = Object.fromEntries(QUEST.map(q => [q.id, q]));
export const QTYPE = { gather: '채집', hunt: '토벌', capture: '포획' };

/* ── 이야기 ── 장마다 촌장 마루가 들려준다 */
export const STORY = {
  0: ['어서 와요. 여기는 네 계절이 한자리에 모여 사는 사계섬, 나는 촌장 마루예요.', '요즘 섬이 이상해요. 봄은 봄에서, 겨울은 겨울에서 멈춰 버렸답니다.', '커다란 몬스터들이 계절을 하나씩 빼앗아 짊어지고 다니거든요. 갇힌 계절은 굳어서 보랏빛 결정으로 자랐어요. 우리는 멈춤결정이라고 불러요.', '몬스터를 토벌하면 갇혀 있던 계절이 풀려나요. 힘을 뺀 다음 재워서 포획해도 되고요. 그 일을 하는 사람이 바로 사냥단이에요.', '먼저 허수아비로 몸을 풀고, 의뢰판에서 약초 배달부터 해 볼래요? 이 아이는 콩이, 당신의 짝꿍이에요.'],
  1: ['약초 고마워요! 답례로 무쇠돌을 조금 챙겨 뒀어요.', '방금 연락이 왔는데, 꽃등팽이가 숲길을 데굴데굴 구르고 있대요.', '떠나기 전에 대장장이 화로에게 들러 무쇠 무기를 만들어요. 나무 무기보다 훨씬 든든할 거예요.', '껍데기는 단단하니 말랑한 머리를 노려요. 구른 다음 어지러워할 때가 기회예요.'],
  2: ['꽃등팽이를 잡았군요! 갇혀 있던 봄바람이 다시 불기 시작했어요.', '모아 온 재료는 대장간에 가져가요. 화로가 멋진 장비를 만들어 줄 거예요.', '다음은 여름 해변이에요. 통박거북이 빙글빙글 도는 바람에 모래밭이 엉망이래요.'],
  3: ['해변에서 다시 파도 소리가 들려요. 수박 냄새도 나네요.', '원석을 얻었다면 보석방의 반디에게 가 봐요. 장비 칸에 끼우면 새 힘이 생겨요.', '이번에는 가을 골짜기예요. 알밤도치는 아주 빨라요. 튀어 오르는 횟수를 세어 봐요.'],
  4: ['골짜기에 단풍이 한 잎 떨어졌어요. 얼마 만인지 몰라요.', '마지막 계절은 겨울이에요. 솜눈빼미는 소리 없이 날아요.', '하늘에 있을 때 반짝 폭죽을 던지면 떨어진답니다. 그림자를 잘 보고요.'],
  5: ['네 계절이 모두 깨어났는데, 멈춤결정이 아직 사라지지 않아요.', '하늘을 봐요. 사계절을 통째로 삼킨 온철고래예요. 결정의 뿌리가 바로 저 이마에 있어요.', '준비를 단단히 하고, 구름마당으로 가 줘요. 섬의 시간이 당신에게 달렸어요.'],
  6: ['해냈어요! 온철고래가 삼켰던 사계절이 쏟아져 나와 다시 흐르고 있어요!', '벚꽃이 지고, 파도가 치고, 단풍이 물들고, 눈이 내려요. 전부 당신 덕분이에요.', '하지만 섬 곳곳에 더 사나운 몬스터가 남아 있어요. 사나운 의뢰에 도전해 봐요. 귀한 원석도 나온답니다.', '고마워요, 사냥단. 이 섬은 언제나 당신의 집이에요.'],
};
export const NPCSAY = {
  smith: ['쇠는 두드릴수록 좋아져. 재료만 가져와!', '몬스터 재료로는 그 녀석을 닮은 장비가 나오지.', '날이 무뎌지면 튕겨 나온다고. 틈날 때 갈아 줘.'],
  cook: ['빈속으로 사냥은 안 돼요! 한 그릇 뚝딱 하고 가요.', '새 계절을 되찾으면 새 메뉴가 생겨요.'],
  shop: ['톱니 태엽은 우리 가게에만 있답니다.', '함정 하나, 방울 두 개. 포획의 기본이죠.'],
  gem: ['원석을 갈아 볼까요? 무엇이 나올지 저도 두근거려요.', '작은 보석은 큰 칸에도 들어가요.'],
};
export const EMOTE = [['heart', '하트'], ['hi', '안녕!'], ['help', '도와줘!'], ['nice', '최고야!'], ['sorry', '미안해'], ['go', '가자!']];
export const TIPS = ['공격이 닿는 순간에 구르면 ‘아슬!’ 하고 힘이 솟아요.', '날이 무뎌지면 단단한 부위에서 튕겨요. 틈틈이 갈아 주세요.', '몬스터가 다리를 절면 포획할 수 있다는 신호예요.', '토벌하면 몸에서 세 번 갈무리하고, 포획하면 보상을 더 많이 받아요.', '잠든 몬스터는 첫 공격을 두 배로 받아요.', '톡톡 열매 옆으로 몬스터를 데려와 터뜨려 보세요.', '꼬리는 검이나 활로만 자를 수 있어요.', '잘린 꼬리는 그 자리에 남아요. 곁에 가서 갈무리해 보세요.', '넘어진 몬스터 곁에서 행동 버튼을 누르면 올라탈 수 있어요.', '식당에서 밥을 먹고 떠나면 한 번의 사냥 동안 든든해요.', '부위를 부수면 그 부위의 재료를 얻을 수 있어요.', '체력이 부족하면 캠프 천막에서 쉬어 가요.', '캠프에는 몬스터가 들어오지 못해요. 숨을 고르고 다시 나서세요.'];
