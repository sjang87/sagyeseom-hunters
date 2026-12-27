/* 몬스터마다 다른 재질과 눈 */
import * as THREE from '../lib/three.module.js';
import { skinMat, furMat, partMat, texMat, cryMat, lidMat } from './beast.js';
import { std } from './mat.js';
/* 깃털 결: 가운데 깃대, 비스듬한 깃가지, 해진 가장자리, 짙은 줄무늬 */
export const FEATHER = `{float k=floor(vT.x*.5),u=vT.x-2.*k,v=vT.y,e=abs(u-.5)*2.,q=v*78.-e*20.,lo=smoothstep(.5,1.5,fwidth(q));float bb=mix(n3(vec3(u*5.,q,vA.b*40.)),.5,lo);float fr=n3(vec3(v*30.-e*8.,vA.r*60.,k*3.));float tip=smoothstep(.80,1.,v+e*e*.16);if(e+(fr-.5)*.5>1.04-tip*.45||v+(fr-.5)*.10+e*e*.12>1.01)discard;
diffuseColor.rgb*=.74+.44*bb;diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.5,smoothstep(.09,.03,e)*.7);float b=smoothstep(.55,.78,sin(v*15.+fr*.9+e*1.5+.6)*.5+.5)*smoothstep(.10,.28,v)*k/3.;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.040,.052,.085),b*.88);}`;
/* 몸의 솜털깃: 깃대가 비치지 않고 끝이 보송하게 풀어진다. 겹친 안쪽은 어둡다 */
const DOWN = `{float k=floor(vT.x*.5),u=vT.x-2.*k,v=vT.y,e=abs(u-.5)*2.,q=v*34.-e*24.,lo=smoothstep(.5,1.5,fwidth(q));float bb=mix(n3(vec3(u*7.,q,vA.b*40.)),.5,lo),f2=n3(vec3(u*16.,v*5.,vA.r*70.));float fr=n3(vec3(v*20.-e*9.,vA.r*60.,k*3.))*.6+f2*.4;float tip=smoothstep(.60,1.,v+e*e*.2);if(e+(fr-.5)*.8>1.04-tip*.5||v+(f2-.5)*.34+e*e*.2>1.0)discard;
diffuseColor.rgb*=(.84+.26*bb)*mix(.62,1.12,smoothstep(.10,.95,v+(f2-.5)*.25));diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*.8,smoothstep(.10,.0,e)*.35*(1.-lo));float b=smoothstep(.50,.90,sin(v*12.5+fr*1.6+e*1.8+1.)*.5+.5)*smoothstep(.12,.35,v)*k/3.;diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.045,.055,.085),b*.85);}`;
/* 작은 깃털(옷·무기용): 결이 굵고 가장자리가 덜 해졌다 */
export const PLUME = FEATHER.replace('v*78.-e*20.', 'v*30.-e*10.').replace('(fr-.5)*.5>', '(fr-.5)*.16>').replace('.74+.44*bb', '.86+.22*bb');
/* 고래 살갗의 별: 구운 별자리 + 반짝이는 잔별 */
const STARS = `{float g=kM.b;vec3 q=vB*2.6;vec3 id=floor(q),f=fract(q)-.5;float h=h3(id+3.1);vec3 o=(vec3(h3(id+7.),h3(id+11.),h3(id+17.))-.5)*.7;float s=smoothstep(.10,.0,length(f-o))*step(.72,h)*(.4+.6*sin(uClk*(1.+h*2.)+h*40.))*smoothstep(.30,.06,kC.r)*(1.-smoothstep(0.,.05,kC.a));float tw=.75+.25*sin(uClk*1.3+vB.z*1.7+vB.y*2.);gl_FragColor.rgb+=uLit*(vec3(.35,.72,1.)*g*g*1.9*tw+vec3(.75,.9,1.)*max(0.,s)*1.6);}`;
const NOR = { srgb: 0 }, REP = { rep: 1 };
export const LOOKS = {
  /* 짝꿍 콩이: 콩깍지처럼 보송한 살갗, 촉촉한 까만 눈, 비치는 떡잎 */
  bean: {
    small: 1,
    sets: ['scarf'],
    eye: { iris: 1.42, pupil: .70, slit: 1, c1: [.012, .006, .003], c2: [.20, .075, .014], white: [.06, .04, .03], limb: .12 },
    eyes: [1, -1].map(s => ({ bone: 'chest', c: [.0510 * s, .3012, .1070], r: .0315, dir: [.20 * s, .05, 1] })), lid: [-.98, 1.24, .42, .42],
    mats: b => ({
      body: skinMat(b.t, { key: 'bn', hit: b.hit, coat: .35, coatR: .28, trans: [.75, 1, .28, 2.4], thin: 'kM.b*(.10+.9*vA.g)', micro: 420, bump: .30, bfar: 2.5 }),
      fur: furMat(b.t, { key: 'bn', hit: b.hit, len: .0065, rep: 13, droop: .25, tip: [1.16, 1.14, 1.05], trans: [.8, 1, .4, 3] }),
      scarf: skinMat(b.ts.scarf, { key: 'bs', hit: b.hit, tint: b.dye || [.62, .055, .045], trans: [1, .5, .4, 3], thin: '.18', micro: 900, bump: .55, bfar: 2.5, fMap: 'diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.86,.78,.62)*dot(kC.rgb,vec3(.34)),kC.a);' }),
      eyelid: lidMat([.24, .37, .10], [.40, .55, .17], 0, .7, b.hit),
    }),
  },
  /* 뭉게양: 구름 털옷(wool)은 깎이면 벗겨진다 */
  sheep: {
    small: 1,
    sets: ['wool'],
    eye: { iris: 1.12, pupil: .50, slit: .52, c1: [.16, .070, .012], c2: [.62, .36, .08], white: [.05, .035, .025], limb: .14 },
    eyes: [1, -1].map(s => ({ bone: 'head', c: [.0685 * s, .7160, .4905], r: .0262, dir: [.80 * s, .08, .60] })), lid: [-.70, 1.02, .52, .52],
    mats: b => { const sh = { uni: { uShr: b.shr ||= { value: 0 } }, vPars: 'uniform float uShr;', vPos: 'transformed-=normalize(normal)*uShr;' }; return {
      body: skinMat(b.t, { key: 'sh', hit: b.hit, coat: .4, coatR: .25, trans: [1, .55, .45, 2.4], thin: 'kM.b*.5', micro: 260, bump: .3, bfar: 4 }),
      fur: furMat(b.t, { key: 'sh', hit: b.hit, len: .012, rep: 12, droop: .5, tip: [1.25, 1.2, 1.15], trans: [1, .85, .75, 3] }),
      wool: skinMat(b.ts.wool, { key: 'sw', ...sh, hit: b.hit, trans: [1, .90, .86, 2.2], thin: '.30', micro: 300, bump: .5, bfar: 4 }),
      fur_wool: furMat(b.ts.wool, { key: 'sw', ...sh, hit: b.hit, len: .017, rep: 13, droop: .10, root: .86, in: .78, vary: .08, tip: [1.06, 1.05, 1.04], trans: [1, .95, .93, 1.6] }),
      eyelid: lidMat([.10, .065, .045], [.26, .18, .13], 2, .7, b.hit),
    }; },
  },
  /* 콕콕벌: 날개는 결이 비치는 막 */
  bee: {
    small: 1,
    mats: b => ({
      body: skinMat(b.t, { key: 'be', hit: b.hit, coat: .9, coatR: .10, trans: [1, .65, .2, 2.4], thin: 'kM.b*.4', micro: 420, bump: .3, bfar: 3 }),
      fur: furMat(b.t, { key: 'be', hit: b.hit, len: .024, rep: 10, droop: .15, root: .45, in: .5, tip: [1.25, 1.22, 1.15], trans: [1, .9, .55, 3] }),
    }),
  },
  snail: { big: 1,
    tex: { bc: ['tree/bark_c.webp', REP], bn: ['tree/bark_n.jpg', { ...REP, ...NOR }], lc: ['tree/cherry_c.webp', {}], ln: ['tree/cherry_n.jpg', NOR] },
    eye: { iris: .80, pupil: .46, slit: .82, c1: [.60, .22, .02], c2: [1, .66, .12], white: [.50, .34, .24], limb: .1 },
    eyes: [1, -1].map(s => ({ bone: s > 0 ? 'eyeCL' : 'eyeCR', c: [.76 * s, 3.50, 3.80], r: .25, dir: [.36 * s, .02, 1] })), lid: [-.78, 1.10, .55, .55], sole: [-3.40, 3.20, -.035],
    mats: b => ({
      sole: partMat({ key: 'sole', uni: { uClk: b.clk }, fPars: 'uniform float uClk;', hit: b.hit, rough: .34, coat: .7, coatR: .22, trans: [1, .45, .36, 2.5], tk: '.25', sway: '0.', side: THREE.DoubleSide, fMap: `{float a=abs(vT.x),w=.5+.5*sin(vT.y*66.+a*a*5.-uClk*2.2+n3(vB*2.4)*2.);float d=n3(vB*13.)*.6+n3(vB*37.)*.4;vec3 c=mix(vec3(.40,.17,.12),vec3(.60,.36,.24),w*.7+.3*d);c=mix(c,vec3(.36,.09,.07),smoothstep(.62,1.,a));c*=mix(.72,1.12,d)*mix(.8,1.,w);diffuseColor.rgb=c*.8;}`, fNor: `{float a=abs(vT.x),h=vT.y*66.+a*a*5.-uClk*2.2+n3(vB*2.4)*2.;vec3 T=normalize(dFdy(vViewPosition)*dFdx(vT.y)-dFdx(vViewPosition)*dFdy(vT.y)+1e-6);normal=normalize(normal+T*cos(h)*.28+vec3(n3(vB*22.)-.5,n3(vB*22.+7.)-.5,n3(vB*22.+13.)-.5)*.35);}` }),
      body: skinMat(b.t, { key: 'sn', hit: b.hit, coat: .9, coatR: .15, trans: [1, .50, .40, 2.2], thin: 'kM.b*(.14+.9*vA.g)', micro: 62, bump: .5 }),
      fur: furMat(b.t, { key: 'sn', hit: b.hit, len: .085, rep: 34, droop: .25, tip: [1.5, 1.45, 1.05], trans: [.75, 1, .3, 3] }),
      eyelid: lidMat([.24, .13, .085], [.46, .30, .20], 0, .32, b.hit),
      flora: partMat({ key: 'fl', hit: b.hit, rough: .6, sway: '.035', trans: [1, .9, .7, 3] }),
      cr_shell: cryMat({ hit: b.hit }), cr_head: cryMat({ hit: b.hit }), cr_tail: cryMat({ hit: b.hit }),
      bark: texMat(b.tex.bc, b.tex.bn, { key: 'bk', hit: b.hit, tint: [.62, .54, .50], fMap: 'float ms=smoothstep(.35,.75,n3(vB*3.1)*.7+n3(vB*9.)*.3);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.07,.10,.02)*(.6+n3(vB*60.)),ms*.65);' }),
      blossom: texMat(b.tex.lc, b.tex.ln, { key: 'bl', hit: b.hit, cut: 1, rough: .7, ns: .7, trans: [1, .82, .88, 3] }),
    }),
  },
  turtle: { big: 1,
    sets: ['lid'],
    eye: { iris: .86, pupil: .36, slit: 1, c1: [.24, .10, .02], c2: [.78, .42, .08], white: [.30, .25, .18], limb: .12 },
    eyes: [1, -1].map(s => ({ bone: 'head', c: [.505 * s, 2.70, 3.93], r: .168, dir: [.80 * s, .08, .60] })), lid: [-.34, .92, .60, .60],
    mats: b => { const sh = { hit: b.hit, coat: .95, coatR: .10, trans: [1, .12, .08, 2], thin: 'kM.b*step(.75,kC.r*2.2-kC.g*1.2)*.8', micro: 48, bump: .22 }; return {
      body: skinMat(b.t, { key: 'tt', ...sh }), lid: skinMat(b.ts.lid, { key: 'tt', ...sh }),
      flora: partMat({ key: 'fl', hit: b.hit, rough: .55, sway: '.03', trans: [.9, 1, .4, 3] }), tleaf: partMat({ key: 'fl', hit: b.hit, rough: .55, sway: '.03', trans: [.9, 1, .4, 3] }),
      cr_shell: cryMat({ hit: b.hit }), cr_head: cryMat({ hit: b.hit }), cr_paw: cryMat({ hit: b.hit }), eyelid: lidMat([.075, .075, .035], [.27, .23, .13], 1, .6, b.hit),
    }; },
  },
  hedge: { big: 1,
    eye: { iris: 1.32, pupil: .52, slit: 1, c1: [.018, .008, .004], c2: [.20, .075, .015], white: [.05, .03, .02], limb: .16 },
    eyes: [1, -1].map(s => ({ bone: 'head', c: [.395 * s, 1.55, 2.80], r: .142, dir: [.74 * s, .10, .66] })), lid: [-.62, .98, .60, .60],
    mats: b => ({
      body: skinMat(b.t, { key: 'hg', hit: b.hit, coat: .5, coatR: .22, trans: [1, .55, .16, 2.4], thin: 'kM.b*max(.12,vA.g)', micro: 90, bump: .35 }),
      fur: furMat(b.t, { key: 'hg', hit: b.hit, len: .135, rep: 58, droop: .55, tip: [1.45, 1.38, 1.28], trans: [1, .75, .5, 3] }),
      quill: partMat({ key: 'qu', hit: b.hit, rough: .42, side: THREE.FrontSide, sway: '.01', trans: [1, .7, .35, 4], tk: '.35' }), quill_b: partMat({ key: 'qu', hit: b.hit, rough: .42, side: THREE.FrontSide, sway: '.01', trans: [1, .7, .35, 4], tk: '.35' }),
      nuts: partMat({ key: 'nut', hit: b.hit, rough: .26, side: THREE.FrontSide, coat: 1, coatR: .10, tk: '0.', sway: '0.' }), flora: partMat({ key: 'fl', hit: b.hit, rough: .5, sway: '.02', trans: [1, .8, .3, 3] }),
      cr_back: cryMat({ hit: b.hit }), cr_head: cryMat({ hit: b.hit }), cr_paw: cryMat({ hit: b.hit }), eyelid: lidMat([.035, .019, .011], [.17, .10, .05], 2, .8, b.hit),
    }),
  },
  owl: { big: 1,
    eye: { iris: 1.06, pupil: .50, slit: 1, c1: [.80, .34, .01], c2: [1, .74, .05], white: [.03, .03, .03], limb: .06 },
    eyes: [1, -1].map(s => ({ bone: 'head', c: [.43 * s, 5.03, 1.095], r: .268, dir: [.22 * s, .0, 1] })), lid: [-.60, 1.05, .45, .45],
    mats: b => { const fe = (o = {}) => partMat({ key: 'fe', hit: b.hit, rough: .78, sway: '.03', trans: [.9, .95, 1, 3], tk: '.55', fMap: FEATHER, ...o }); return {
      body: skinMat(b.t, { key: 'ow', hit: b.hit, coat: .4, coatR: .25, trans: [.8, .9, 1, 3], thin: '.10', micro: 90, bump: .3 }),
      fur: furMat(b.t, { key: 'ow', hit: b.hit, len: .12, rep: 46, droop: .35, tip: [1.25, 1.25, 1.26], trans: [.9, .95, 1, 3] }),
      feath: fe({ key: 'fd', fMap: DOWN }), prim: fe(), cov: fe(), tail: fe(), cr_head: cryMat({ hit: b.hit }), cr_wing: cryMat({ hit: b.hit }), cr_claw: cryMat({ hit: b.hit }), eyelid: lidMat([.075, .080, .095], [.25, .26, .30], 3, .9, b.hit),
    }; },
  },
  whale: { big: 1,
    tex: { bc: ['tree/bark_c.webp', REP], bn: ['tree/bark_n.jpg', { ...REP, ...NOR }], lc: ['tree/cherry_c.webp', {}], ln: ['tree/cherry_n.jpg', NOR] },
    eye: { iris: .92, pupil: .46, slit: 1, c1: [.02, .10, .30], c2: [.20, .62, .95], white: [.35, .36, .42], limb: .10, glow: .25 },
    eyes: [1, -1].map(s => ({ bone: 'head', c: [2.33 * s, 3.36, 5.62], r: .30, dir: [.92 * s, .02, .40] })), lid: [-.60, .95, .50, .50],
    mats: b => ({
      body: skinMat(b.t, { key: 'wh', uni: { uClk: b.clk, uLit: b.lit }, fPars: 'uniform float uClk,uLit;', hit: b.hit, coat: .85, coatR: .14, coatK: 'smoothstep(.72,.5,kM.g)', trans: [.5, .7, 1, 2.5], thin: '0.', micro: 26, bump: .30, fEnd: STARS }),
      fur: furMat(b.t, { key: 'wh', hit: b.hit, len: .13, rep: 90, droop: .15, tip: [1.5, 1.45, 1.1], trans: [.8, 1, .4, 3] }),
      flora: partMat({ key: 'fl', hit: b.hit, rough: .6, sway: '.05', trans: [1, .95, .7, 3] }), maple: partMat({ key: 'fl', hit: b.hit, rough: .5, sway: '.05', trans: [1, .8, .3, 3] }),
      bark: texMat(b.tex.bc, b.tex.bn, { key: 'bk', hit: b.hit, tint: [.62, .54, .50] }), blossom: texMat(b.tex.lc, b.tex.ln, { key: 'bl', hit: b.hit, cut: 1, rough: .7, ns: .7, trans: [1, .82, .88, 3] }),
      cr_horn: cryMat({ hit: b.hit, glow: 1.8, s: 1.7 }), cr_fin: cryMat({ hit: b.hit, s: 3.6 }), cr_belly: cryMat({ hit: b.hit, s: 3.6 }), eyelid: lidMat([.012, .030, .080], [.050, .100, .200], 0, .35, b.hit),
    }),
  },
};
