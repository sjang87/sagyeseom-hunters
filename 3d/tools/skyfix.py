import sys, json, numpy as np, cv2
from PIL import Image
k=sys.argv[1]; z=np.load(f'w/S_{k}.npz'); a=z['img'].astype(np.float32); c=np.sqrt(np.clip(a/4,0,1)).astype(np.float32)
def clean(c, it=2):
    for i in range(it):
        m=np.dstack([cv2.medianBlur(np.ascontiguousarray(np.pad(c[...,j],((0,0),(4,4)),'wrap')),5)[:,4:-4] for j in range(3)])
        d=np.abs(c-m).max(2); g=cv2.GaussianBlur(d,(0,0),2.0); w=np.clip((np.maximum(d*.9,g*2.2)-.012)/.03,0,1)[...,None]
        s=np.dstack([cv2.GaussianBlur(m[...,j],(0,0),.8) for j in range(3)]); c=c*(1-w)+s*w
    return c
o=clean(c); 
if len(sys.argv)>2 and sys.argv[2]=='view':
    x,y=int(sys.argv[3]),int(sys.argv[4]); A=np.hstack([c[y:y+420,x:x+700],o[y:y+420,x:x+700]]); Image.fromarray(np.clip(A*255,0,255).astype(np.uint8)).save('w/v1.jpg',quality=92)
else:
    rng=np.random.default_rng(1); q=o*255+(rng.random(o.shape)-.5)*.9; out=f'/home/user/sagyeseom-hunters/3d/assets/sky/{k}'; Image.fromarray(np.clip(q,0,255).astype(np.uint8)).save(out+'.webp',quality=90,method=6); import os; print(k,os.path.getsize(out+'.webp')//1024,'KB')
