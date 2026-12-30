# A closed eye shows the bit of the picture between the lids: give it the colour of the lid, not the dark of the socket
import numpy as np,sys
from PIL import Image
from scipy.ndimage import label, binary_dilation as dil, gaussian_filter as G
for k in sys.argv[1:]:
    a=np.asarray(Image.open(f'raw/{k}_head.webp').convert('RGB')).astype(np.float32);H,W,_=a.shape;o=a.copy();n=[]
    for side in (0,1):
        x0,x1=[(int(W*.39),int(W*.485)),(int(W*.515),int(W*.61))][side];y0,y1=int(H*.235),int(H*.30);b=a[y0:y1,x0:x1]
        g=G(b.sum(-1)/3,1.2);r=(b[...,0]>b[...,1]*1.45)&(np.abs(b[...,1]-b[...,2])<14)&(g<np.percentile(g,45));l,c=label(r)
        if not c: n.append(0);continue
        s=[(l==i).sum() for i in range(1,c+1)];m=dil(l==1+int(np.argmax(s)),iterations=1);n.append(int(m.sum()))
        yy,xx=np.nonzero(m);cx=int(xx.mean());top=yy.min();skin=np.median(b[max(0,top-9):max(1,top-4),max(0,cx-14):cx+14].reshape(-1,3),0)
        t=(np.arange(y1-y0)-top)/max(1,yy.max()-top);col=skin[None,None]*1.14*(1-.16*np.clip(t,0,1))[:,None,None]
        w=G(m.astype(np.float32),.8)[...,None];o[y0:y1,x0:x1]=b*(1-w)+col*w
    Image.fromarray(o.clip(0,255).astype('uint8')).save(f'out/{k}_head.webp',quality=90,method=6);print(k,n)
