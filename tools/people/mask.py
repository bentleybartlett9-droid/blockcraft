import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt as D, gaussian_filter as G
M='/home/user/blockcraft/cricket/models/'
import subprocess,io
for c in ['fielder1','fielder2']:
    b=subprocess.run(['git','-C','/home/user/blockcraft','show',f'HEAD:cricket/models/{c}_mask.webp'],capture_output=True).stdout
    m=np.asarray(Image.open(io.BytesIO(b)).convert('RGB'))>127; H,W,_=m.shape; V,U=np.mgrid[0:H,0:W]/H
    on=m.any(-1); d,(iy,ix)=D(~on,return_indices=True); sleeve=((U>.262)&(U<.42)|(U>.58)&(U<.738))&(V>.28)&(V<.64); hole=np.hypot((U-.5)*1.2,V-.468)<.075
    near=(~on)&(d<9)&~sleeve&~hole; m=m.copy(); m[near]=m[iy[near],ix[near]]
    f=np.stack([G(m[...,c].astype(np.float32),2.2) for c in range(3)],-1);Image.fromarray((f*255+.5).astype('uint8')).save(f'out/{c}_mask.webp',quality=92,method=6); print(c,near.sum())
