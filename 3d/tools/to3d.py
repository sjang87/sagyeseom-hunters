"""2D판 첫 화면의 '3D판 하러 가기' 단추 그림을 만든다: 왼쪽은 도트, 오른쪽으로 갈수록 3D판 그림이 된다.

    python to3d.py            # 3d/assets/ui/hero.webp → css/to3d.webp
"""
import os
import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
W, H, B = 150, 36, 6                     # 도트 수(가로, 세로)와 도트 하나의 크기
BOX = (-346, 60, 1580, 522)              # 첫 그림에서 고래가 있는 곳. 왼쪽 밖은 하늘을 거울처럼 이어 붙인다
BAYER = np.array([[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]]) / 16 + 1 / 32
SKY = np.array([[47, 48, 118], [58, 64, 140], [74, 88, 168], [104, 124, 198], [152, 172, 224], [214, 226, 246.]])   # 도트 하늘 색


def main():
    hero = np.asarray(Image.open(os.path.join(ROOT, '3d/assets/ui/hero.webp')).convert('RGB'))
    src = Image.fromarray(np.pad(hero, ((0, 0), (-BOX[0], 0), (0, 0)), 'reflect')).crop((0, BOX[1], BOX[2] - BOX[0], BOX[3]))
    real = np.asarray(src.resize((W * B, H * B), Image.LANCZOS)).astype(float)
    # 도트 쪽: 하늘과 구름의 밝기만 남겨 여섯 가지 색으로 다시 칠하고, 첫 화면 하늘처럼 점무늬로 잇는다
    lum = np.asarray(src.resize((W, H), Image.BOX).convert('L')).astype(float)
    tile = np.tile(BAYER, (H // 4 + 1, W // 4 + 1))[:H, :W]
    x = np.linspace(0, 1, W)[None, :]
    lo, hi = np.percentile(lum[:, :W * 2 // 5], [2, 99])
    v = np.clip((lum - lo) / (hi - lo), 0, 1) * 3.4 + np.clip(x / .5, 0, 1) * 1.5       # 글자가 놓이는 왼쪽은 어둡게
    k = np.clip(np.floor(v + (tile - .5) * .55 + .5), 0, len(SKY) - 1).astype(int)
    big = SKY[k].repeat(B, 0).repeat(B, 1)
    # 도트에서 실사로 넘어가는 곳: 도트 하나하나가 차례로 바뀐다
    turn = np.clip((x - .33) / .19, 0, 1) > tile
    turn = turn.repeat(B, 0).repeat(B, 1)[:, :, None]
    out = np.where(turn, real, big).clip(0, 255).astype(np.uint8)
    p = os.path.join(ROOT, 'css/to3d.webp')
    Image.fromarray(out).save(p, quality=88, method=6)
    print(p, os.path.getsize(p) // 1024, 'KB', out.shape[1], 'x', out.shape[0])


main()
