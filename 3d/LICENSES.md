# 3D판에서 가져다 쓴 것들

몬스터, 콩이, 옷과 갑옷, 무기, 건물, 소품, 지형, 그림, 음악, 이야기, 게임 코드는 이 게임을 위해 새로 만들었습니다. 만드는 데 쓴 도구 프로그램은 `tools/`에 있습니다.
아래는 다른 사람이 만들어 나눠 준 것들입니다. 고맙습니다.

## 게임 안에 들어 있는 프로그램

| 이름 | 어디에 | 사용 허가 |
| --- | --- | --- |
| [three.js](https://github.com/mrdoob/three.js) r188 | `lib/three.*.js`, `lib/SunLight*.js` | MIT, Copyright 2010-2026 Three.js Authors ([전문](lib/three.LICENSE.txt)) |
| [PeerJS](https://github.com/peers/peerjs) 1.5.5 | `lib/peerjs.min.js` | MIT (안에 함께 든 도구까지 [전문](../LICENSES.md)) |

## 글꼴

| 이름 | 어디에 | 사용 허가 |
| --- | --- | --- |
| [Pretendard](https://github.com/orioncactus/pretendard) | `assets/font/pre*.woff2` | SIL OFL 1.1, Copyright (c) 2021 Kil Hyung-jin ([전문](assets/font/OFL-Pretendard.txt)) |
| [Hahmlet](https://github.com/hyper-type/hahmlet) | `assets/font/ham*.woff2` | SIL OFL 1.1, Copyright 2020 The Hahmlet Project Authors ([전문](assets/font/OFL-Hahmlet.txt)) |

게임에 나오는 글자만 남긴 줄임판이라, 파일 안의 이름은 `Sagye Sans`, `Sagye Serif`로 바꿨습니다.

## 사람의 몸과 움직임

| 이름 | 쓴 것 | 사용 허가 |
| --- | --- | --- |
| [MakeHuman](http://www.makehumancommunity.org/) | 얼굴, 목, 손의 바탕 모양과 피부, 머리카락 바탕, 눈썹 | CC0 1.0 |
| [Mesh2Motion](https://github.com/Mesh2Motion/mesh2motion-app) | 걷기, 달리기, 구르기, 휘두르기 같은 사람의 기본 동작 | CC0 1.0 |

## 질감과 나무

| 이름 | 쓴 것 | 사용 허가 |
| --- | --- | --- |
| [Poly Haven](https://polyhaven.com/), [ambientCG](https://ambientcg.com/) | 흙, 모래, 바위, 나무껍질, 벽과 지붕의 질감, 하늘빛 | CC0 1.0 |
| [EZ-Tree](https://github.com/dgreenheck/ez-tree) | 나뭇가지가 뻗는 방식을 정하는 계산(미리 만들 때만 사용) | MIT, Copyright (c) 2024 Daniel Greenheck |

## 소리

음악은 이 게임을 위해 새로 짓고, 아래의 공개 악기 녹음으로 연주했습니다. 효과음은 아래 녹음을 다듬고 겹쳐서 만들었습니다.

- 악기: [VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) (CC0) — Versilian Studios, Sam Gossner, Simon Dalzell, Elan Hickler
- [Kenney](https://kenney.nl/) (CC0): Impact Sounds, Interface Sounds, RPG Audio, Casino Audio, Sci-fi Sounds
- [OpenGameArt](https://opengameart.org/) (CC0): 100 CC0 SFX 1·2, 80 CC0 RPG SFX, 80 CC0 creature SFX 1·2, 40 CC0 water splash slime SFX, 202 more sound effects, 150 combat sound effects, 20 rustles dry leaves, tiny naval battle (qubodup), monster or beast sounds, magic spell sfx, pop·squish·frog croaks·seagull·baby animals·sheep baa·dog·bubble sounds, chimey UI sounds, monster RPG 2 sound effects, tinysized sfx, spell sounds
- [Freesound](https://freesound.org/) (CC0): higginsdj 94920, bajko 328398, peachmaster 201613, JarredGibb 233093·233171·233151, sethlind 332724, howebzar 415153, Anthousai 398734, nigelcoop 72718, jsbarrett 200339, Kingcornz 378334, taure 380156, felix.blume 158746·202111·163727, lolamadeus 194899, pepv 188287, vhlam 133863, Carlvus 182613, jareilly 204618, monotraum 208810
- 자연의 소리: kvgarlic(새), gluckose(시냇물), felix.blume(바람) CC0, ezwa(모닥불), Lisa Redfern(여름밤) 퍼블릭 도메인
- 나머지 짧은 녹음(망치, 흙 파기, 나뭇가지, 종이, 손뼉, 숨소리, 먹거리 써는 소리 등): [game-sound-effects](https://www.npmjs.com/package/game-sound-effects) 묶음 — Kenney, OpenGameArt, [FSD50K](https://zenodo.org/records/4060432) 가운데 CC0로 표시된 것
- 말소리: 지어낸 섬말을 공개 음성 모델 [Kokoro-82M](https://github.com/hexgrad/kokoro) (Apache-2.0)로 미리 읽혀 녹음하고 다듬었습니다. 모델은 게임에 들어 있지 않습니다. (`tools/vox.py`)
