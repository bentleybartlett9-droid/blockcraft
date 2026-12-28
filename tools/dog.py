# The little terriers that get on at Orroroo, carved out of soft shapes: python tools/dog.py cricket/models/dog.bin
# (needs numpy, scikit-image, fast-simplification). One dog, 30 cm at the shoulder, standing square: x his left, y up, z the way he faces, in metres.
# The file: points, normals and shade; colours, bones and movement are in cricket/dogs.js.
import numpy as np, sys, struct
from skimage import measure
import fast_simplification as fs
def ell(p,c,r):
    q=(p-np.array(c))/np.array(r); k=np.linalg.norm(q,axis=-1); g=np.linalg.norm(q/np.array(r),axis=-1); return k*(k-1)/np.maximum(g,1e-6)
def cap(p,a,b,ra,rb):
    a=np.array(a);b=np.array(b);t=np.clip(((p-a)@(b-a))/((b-a)@(b-a)),0,1); return np.linalg.norm(p-(a+t[...,None]*(b-a)),axis=-1)-(ra+(rb-ra)*t)
def U(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def S(a,b,k): return -U(-a,b,k)
def dog(p):
    x=np.abs(p[...,0]); y,z=p[...,1],p[...,2]; q=np.stack([x,y,z],-1); flat=np.stack([x*1.18,y,z],-1)
    # trunk: a deep chest, a tucked-up belly, a level back
    d=ell(q,(0,.222,.082),(.052,.070,.088)); d=U(d,ell(q,(0,.232,.0),(.047,.056,.095)),.035); d=U(d,ell(q,(0,.240,-.082),(.044,.047,.070)),.035); d=U(d,ell(q,(0,.215,.135),(.036,.046,.036)),.025)
    d=U(d,ell(q,(.022,.243,-.105),(.030,.046,.050)),.02)
    # neck, arched and clean
    d=U(d,cap(q,(0,.252,.118),(0,.336,.176),.043,.030),.035)
    # head: a flat skull, a small step down to the muzzle, strong cheeks
    h=ell(q,(0,.360,.190),(.035,.032,.045)); h=U(h,ell(q,(.019,.349,.203),(.017,.020,.028)),.012); mz=cap(flat,(0,.349,.222),(0,.342,.272),.0215,.0140); h=U(h,mz,.014)
    h=U(h,ell(q,(.0125,.3665,.2145),(.011,.008,.012)),.008); h=U(h,cap(flat,(0,.3335,.215),(0,.3305,.262),.0125,.0085),.006)
    h=S(h,np.maximum(np.abs(y-(.3345-.05*(z-.262)))-.0007,np.maximum(.232-z,x-.05)),.0022)          # his mouth
    h=U(h,ell(q,(0,.3485,.2835),(.0078,.0062,.0062)),.003); h=S(h,ell(q,(.0042,.3478,.2895),(.0016,.0013,.003)),.001)
    h=S(h,ell(q,(.0205,.3645,.2255),(.0075,.0062,.0070)),.004)                                       # where the eyes go
    d=U(d,h,.018)
    # ears: set high, standing up and then tipping forward
    E=np.array([.0225,.385,.176]); up=np.array([.36,.915,-.12]); up/=np.linalg.norm(up); side=np.array([.90,-.36,-.22]); side-=up*(side@up); side/=np.linalg.norm(side); out=np.cross(up,side)
    r=q-E; Y=r@up; X=r@side; Z=r@out; L=.062; t=np.clip(Y/L,0,1); w=.0205*(1-t**1.7)+.0015; cup=.55*X*X/.02-.006*(1-t); fold=np.clip((t-.62)/.38,0,1); zz=Z-cup-.0*fold
    e=np.maximum(np.maximum(np.abs(X)-w,np.abs(Y-L*.45)-L*.55),np.abs(zz)-(.0036-.0014*t))
    d=U(d,e*.8,.007)
    # front leg: shoulder, elbow, a straight fine forearm, a neat round foot
    fl=ell(q,(.036,.222,.098),(.021,.048,.036)); fl=U(fl,cap(q,(.041,.192,.092),(.041,.150,.066),.022,.0165),.02); fl=U(fl,cap(q,(.041,.150,.066),(.040,.048,.074),.0150,.0098),.012); fl=U(fl,cap(q,(.040,.048,.074),(.040,.018,.080),.0102,.0102),.008)
    def foot(fx,fz,s): 
        f=ell(q,(fx,.0125,fz+.008*s),(.0145*s,.0125,.0185*s))
        for i,o in enumerate((-1.5,-.5,.5,1.5)): f=U(f,ell(q,(fx+o*.0066*s,.0088,fz+(.0215-.0022*o*o)*s),(.0046*s,.0086,.0090*s)),.0022)
        return f
    fl=U(fl,foot(.040,.084,1),.008); d=U(d,fl,.022)
    # back leg: a round thigh, the knee forward, the hock back
    bl=ell(q,(.034,.214,-.112),(.026,.056,.050)); bl=U(bl,cap(q,(.038,.205,-.108),(.041,.142,-.090),.036,.0215),.02); bl=U(bl,cap(q,(.041,.142,-.090),(.041,.074,-.146),.0195,.0098),.015); bl=U(bl,ell(q,(.041,.077,-.153),(.0085,.011,.0085)),.006); bl=U(bl,cap(q,(.041,.074,-.146),(.041,.018,-.136),.0098,.0098),.007)
    bl=U(bl,foot(.041,-.132,.96),.008); d=U(d,bl,.024)
    # tail, carried up
    tl=cap(q,(0,.272,-.140),(0,.306,-.176),.0125,.0088); tl=U(tl,cap(q,(0,.306,-.176),(0,.352,-.196),.0088,.0062),.006); tl=U(tl,cap(q,(0,.352,-.196),(0,.396,-.196),.0062,.0032),.005); d=U(d,tl,.018)
    return S(d,y-.0004,.002)
lo=np.array([-.085,-.006,-.225]); hi=np.array([.085,.462,.305]); h=.0020
n=((hi-lo)/h).astype(int); ax=[lo[i]+h*np.arange(n[i]) for i in range(3)]; D=np.empty(n,np.float32)
for i in range(0,n[0],8): D[i:i+8]=dog(np.stack(np.meshgrid(ax[0][i:i+8],ax[1],ax[2],indexing='ij'),-1))
V,F,_,_=measure.marching_cubes(D,0,spacing=(h,)*3); V+=lo
import scipy.sparse as sp, scipy.sparse.csgraph as cg
A=sp.coo_matrix((np.ones(len(F)*2),(np.r_[F[:,0],F[:,1]],np.r_[F[:,1],F[:,2]])),shape=(len(V),)*2); k,l=cg.connected_components(A,False); F=F[l[F[:,0]]==np.bincount(l).argmax()]
V,F=fs.simplify(V.astype(np.float32)*100,F.astype(np.int32),target_count=11000); V=V/100; u=np.unique(F); m=np.zeros(len(V),int); m[u]=np.arange(len(u)); V=V[u].astype(float); F=m[F]
def grad(p,e=.0012): return np.stack([dog(p+np.eye(3)[i]*e)-dog(p-np.eye(3)[i]*e) for i in range(3)],-1)
N=grad(V); N/=np.linalg.norm(N,axis=1,keepdims=True)
if (np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])*N[F].mean(1)).sum()<0: F=F[:,::-1]
ao=np.zeros(len(V)); w=0
for s in(.006,.014,.028,.05): c=.6**(s*60); ao+=c*np.clip(dog(V+N*s)/s,0,1); w+=c
ao=.35+.65*np.clip(ao/w*1.1,0,1)
a,b=V.min(0),V.max(0); q=np.round((V-a)/(b-a)*65535).astype('<u2'); nn=np.clip(np.round(N*127),-127,127).astype('i1'); s=np.round(ao*255).astype('u1')
with open(sys.argv[1],'wb') as f:
    f.write(struct.pack('<II6f',len(V),len(F),*a,*b)); f.write(np.c_[q,np.zeros(len(V),'<u2')].astype('<u2').tobytes()); f.write(np.c_[nn.view('u1'),s].tobytes()); f.write(F.astype('<u2').tobytes())
print(len(V),len(F),a,b)
