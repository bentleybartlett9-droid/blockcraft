import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter as G, map_coordinates as mc
M='/home/user/blockcraft/cricket/models/'; S=1024
load=lambda f:np.asarray(Image.open(f).convert('RGB').resize((S,S),Image.LANCZOS),np.float32)/255
Y,X=np.mgrid[0:S,0:S].astype(np.float32); U=X/S; V=Y/S; R=np.random.default_rng(5)
def noise(sx,sy,seed):
    r=np.random.default_rng(seed).standard_normal((S,S)).astype(np.float32); g=G(r,(sy,sx),mode='wrap'); return g/g.std()
step=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def warp(h,ax,ay): return mc(h,[np.clip(Y+ay,0,S-1),np.clip(X+ax,0,S-1)],order=1)
for cut in ['fielder1','fielder2']:
    now=load(M+cut+'_normal.webp'); src=load(f'tga/{cut}_body_normal.tga'); mask=load(M+cut+'_mask.webp')
    shirt=G((mask[...,0]>.5).astype(np.float32),2); legs=(mask[...,1]>.5); torso=(np.abs(U-.5)<.16)
    # which way up is green?
    a,b=src[...,0]-.5,src[...,1]-.5; w=(shirt>.9); s=np.sign((G(np.gradient(a,axis=0),2)*G(np.gradient(b,axis=1),2))[w].mean()); print(cut,'green goes','down the picture' if s>0 else 'up the picture', 'shirt now vs source',np.abs(now-src)[w].mean())
    # trousers: h is the height of the cloth
    h=np.zeros((S,S),np.float32); thigh=(V<.2); knee=(V>=.2)&(V<.325); shin=(V>=.325)&(V<.56); L=np.where(U<.5,U,1-U)
    n1=noise(26,9,3); n2=noise(60,10,4); n3=noise(14,34,7); n4=noise(34,6,9); wob=noise(40,40,11)
    diag=warp(noise(70,11,21),0,(L-.13)*S*.55)          # pulled up towards the seat
    down=np.clip(V/.2,0,1); h=np.where(thigh,diag*(1.0-.55*down)*1.5+n3*.8*(1-down),h)
    k=(V-.2)/.125; h=np.where(knee,warp(n2,0,(np.abs(L-.137)-.06)*S*.5)*.95*np.exp(-((k-.45)/.4)**2)+n1*.5+n3*.4,h)
    a=np.clip((V-.325)/.21,0,1.2); slant=warp(noise(46,9,31),0,(np.abs(L-.137)-.06)*S*.7); h=np.where(shin,warp(n4,0,(L-.13)*S*.25)*(1.35*a**2.6)+slant*(.95-.25*a)+n3*.55,h)
    h=np.sign(h)*np.abs(h)**.85
    crease=sum(np.exp(-((L-c)*S/2.2)**2) for c in (.066,.205)); h+=crease*1.5*(np.where(shin,.8,1))
    for v in (.195,.322): h*=1-.8*np.exp(-((V-v)*S/7)**2)  # flat where one piece of the picture meets the next
    gy,gx=np.gradient(G(h,1.2)); kx=.72; tn=np.stack([-gx*kx,-gy*kx*s*1.0],-1) # same way round as the original's
    # check the sign on x with the same rule: for the original, curl free means a=-c*hx, b=-s*c*hy
    e=(now[...,:2]-.5)*2; e=np.where(shirt[...,None]>.5,(src[...,:2]-.5)*2,e); lm=G(legs.astype(np.float32),1.5)[...,None]
    e=e*(1-lm)+(e*.25+tn)*lm
    # made up details: the buttoned front below the collar, and hems
    d=np.zeros((S,S),np.float32); front=(V>.5)&(V<.585); fx=(U-.5)*S
    d-=np.where(front,np.exp(-((np.abs(fx)-9)/1.1)**2),0)*1.6; d+=np.where((V>.5)&(V<.585)&(np.abs(fx)<9),.9,0); d-=np.where(np.abs(fx)<9,np.exp(-((V-.585)*S/1.1)**2),0)*1.4
    for by in (.522,.548,.573): r=np.hypot(fx,(V-by)*S); d+=np.where(r<4.2,1.6,0)-np.exp(-((r-4.8)/.9)**2)*1.2
    ends=(.792,.123) if cut=='fielder1' else (.79,.127)
    for v in ends: d-=np.where(torso,np.exp(-((V-v)*S/1.0)**2),0)*1.0
    d=G(d,.7)*shirt; gy,gx=np.gradient(d); e=e+np.stack([-gx*.42,-gy*.42*s],-1)
    # the cloth's own hollows, dark; worked out from the slopes
    p,q=-e[...,0],-e[...,1]*s; sel=(shirt>.4)|legs; p=np.where(sel,p,0); q=np.where(sel,q,0)
    fx_=np.fft.fftfreq(S)*2*np.pi; wx,wy=np.meshgrid(fx_,fx_); den=wx**2+wy**2; den[0,0]=1; H=np.real(np.fft.ifft2((-1j*wx*np.fft.fft2(p)-1j*wy*np.fft.fft2(q))/den)); H=-H if False else H
    H=np.real(np.fft.ifft2((-1j)*(wx*np.fft.fft2(p)+wy*np.fft.fft2(q))/den)); c=G(H,1.2)-G(H,16); c/=c[sel].std(); c=np.where(legs,c*1.25,c);ao=np.clip(.80+.10*c-.05*np.clip(-c,0,3)**1.3,.38,1); ao=np.where(sel,ao,1.0); ao=G(ao,.8)
    e=np.clip(e,-.95,.95); out=np.stack([e[...,0]*.5+.5,e[...,1]*.5+.5,ao],-1); im=Image.fromarray((np.clip(out,0,1)*255+.5).astype('uint8')); im.save(f'out/{cut}_folds.webp',quality=90,method=6); im.save(f'folds_{cut}.png'); Image.fromarray((ao*255).astype('uint8')).save(f'ao_{cut}.png')
