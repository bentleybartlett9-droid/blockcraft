# Louis's head, carved out of soft shapes. python tools/louis.py 0.018 32000 cricket/models/louis.bin
# python tools/louis.py 0.007 16000 cricket/models/louis_body.bin body (needs numpy, scikit-image, fast-simplification)
# Units: half the width of his face. x: his left, y up, z forward, the middle of his eyes at 0.
import numpy as np, sys
from skimage import measure
import fast_simplification as fs
def ell(p,c,r):
    q=(p-np.array(c))/np.array(r); k=np.linalg.norm(q,axis=-1); g=np.linalg.norm(q/np.array(r),axis=-1); return k*(k-1)/np.maximum(g,1e-6)
def cap(p,a,b,ra,rb):
    a=np.array(a);b=np.array(b);t=np.clip(((p-a)@(b-a))/((b-a)@(b-a)),0,1); return np.linalg.norm(p-(a+t[...,None]*(b-a)),axis=-1)-(ra+(rb-ra)*t)
def U(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b*(1-h)+a*h-k*h*(1-h)
def S(a,b,k): return -U(-a,b,k) # a with b cut out
def st(a,b,v): t=np.clip((v-a)/(b-a),0,1); return t*t*(3-2*t)
def G(v,c,w): return np.exp(-((v-c)/w)**2)
def ear(p):
    x,y,z=p[...,0],p[...,1],p[...,2]; q=np.stack([x-.76,y-.52,z+.10],-1)/.90
    a=.26;q=np.stack([q[...,0]*np.cos(a)-q[...,1]*np.sin(a),q[...,0]*np.sin(a)+q[...,1]*np.cos(a),q[...,2]],-1)   # leans out
    b=.42;q=np.stack([q[...,0]*np.cos(b)-q[...,2]*np.sin(b),q[...,1],q[...,0]*np.sin(b)+q[...,2]*np.cos(b)],-1)  # turned out a little
    X,Y,Z=q[...,0],q[...,1],q[...,2]; Z=Z+.10*(Y-.2)
    t=np.clip((Y+.35)/1.62,0,1); w=.415*np.clip(1-np.clip((t-.42)/.58,0,1)**2.5,0,1)**.5; w=np.where(t<.42,.415-.17*np.clip((.42-t)/.42,0,1)**1.6,w); X=X+.10*np.clip((.42-t)/.42,0,1)**1.4
    cup=.42*np.clip(np.abs(X),0,.5)**2/.16*(1-.35*t); mid=-.10+cup-.04*np.where(X<0,1,0)*0
    th=.040+.07*(1-t)**2; dw=np.abs(X)-w; dy=np.maximum(Y-1.265,-.35-Y); dz=np.abs(Z-mid)*.72-th
    r=.05; a_=np.maximum(dw*.85+r,0);b_=np.maximum(dy+r,0);c_=np.maximum(dz+r,0)
    d=np.minimum(np.maximum(np.maximum(dw*.85+r,dy+r),dz+r),0)+np.sqrt(a_*a_+b_*b_+c_*c_)-r
    return d*.9,X,Y,Z-mid,t
def head(p):
    s=np.sign(p[...,0]); x=np.abs(p[...,0]); y,z=p[...,1],p[...,2]; q=np.stack([x,y,z],-1)
    d=ell(q,(0,.18,-.28),(.97,.66,.94))
    d=U(d,ell(q,(.50,-.36,-.02),(.47,.56,.62)),.22)           # cheeks
    d=U(d,ell(q,(.42,.34,.52),(.40,.24,.26)),.16)             # brow
    d=U(d,ell(q,(0,.30,.50),(.42,.40,.30)),.2)
    d=U(d,ell(q,(0,-.34,.58),(.50,.36,.44)),.14)              # bridge
    d=U(d,ell(q,(.29,-.66,.66),(.45,.43,.46)),.09)           # flews
    d=U(d,ell(q,(.53,-.84,.48),(.26,.32,.36)),.12)            # hanging corners
    jaw=ell(q,(0,-.97,.50),(.40,.23,.46)); 
    # mouth: a groove shaped like an upside down U
    lip=-.70-.95*np.clip(x,0,.6)**1.55
    d=S(d,np.maximum(np.maximum(ell(q,(0,-1.05,.95),(.37,.36,.5)),y-lip),-(.55-z)*0-9),.05)
    d=U(d,jaw,.035)
    d=U(d,cap(q,(0,-.35,-.42),(0,-1.75,-.34),.70,.60),.3)     # neck
    d=U(d,ell(q,(0,-.25,1.02),(.24,.165,.14)),.05)            # nose
    d=S(d,ell(q,(.105,-.255,1.15),(.052,.045,.10)),.03); d=S(d,ell(q,(.185,-.225,1.10),(.060,.018,.08)),.03)
    d=S(d,cap(q,(0,-.22,1.19),(0,-.68,1.14),.008,.018),.035)  # the line down from his nose
    # the big fold over his nose, and the folds running round his jowls
    r=np.hypot(x*.92,(y+.30)*1.0); ang=np.arctan2(x,-(y+.30)); f=st(.25,.45,z)
    up=st(1.25,1.75,ang); d-=f*up*.060*G(r,.335,.055); d+=f*st(1.0,1.6,ang)*.055*G(r,.425,.028)
    side_=st(.35,.7,ang)*st(2.3,1.6,ang); wob=.018*np.sin(ang*5)
    for rr,a in((.31,.024),(.385,.030),(.465,.034),(.55,.034)): d+=f*side_*a*G(r+wob,rr,.018)
    for rr,a in((.348,.012),(.425,.014),(.508,.016)): d-=f*side_*a*G(r+wob,rr,.022)
    # forehead: worry lines
    f=st(.0,.35,z)*st(.22,.38,y)*st(1.0,.8,y)
    d+=f*.050*G(x,.0,.035)*st(.95,.5,y); 
    for x0,k,a in((.17,.10,.030),(.30,.22,.022)): d+=f*a*G(x-(x0+k*(y-.4)+.015*np.sin(y*22)),0,.022)
    for x0,k,a in((.09,.05,.016),(.24,.16,.014)): d-=f*a*G(x-(x0+k*(y-.4)),0,.035)
    d+=st(.0,.3,z)*.026*G(y-(.62+.10*np.cos(x*7)),0,.022)*st(.75,.5,x)
    # eyes
    e=(.585,.0,.545); d=U(d,ell(q,(.600,.0,.52),(.27,.235,.235)),.07); d=S(d,np.maximum(ell(q,(.625,-.005,.70),(.165,.150,.20)),y-(.125-.12*(x-.60))),.025)
    E,_,_,_,_=ear(q); d=U(d,E,.16); return d
def eyes(): return (.585,.0,.545),.205
HU,HV,HN,HO=(np.array(v) for v in((.543,-.784,.301),(-.171,.247,.953),(-.821,-.569,0.),(.588,1.046,.081)))  # his front paw: along it, across it, out of the pad side, and the wrist
BODY=len(sys.argv)>4 and sys.argv[4]=='body'
def body(p):   # metres, standing with his arms held a little out, the way the skeleton rests
    x=np.abs(p[...,0]);y,z=p[...,1],p[...,2]; q=np.stack([x,y,z],-1)
    d=ell(q,(0,1.265,-.012),(.196,.235,.165)); d=U(d,ell(q,(.072,1.315,.075),(.105,.125,.085)),.05)  # ribs and a deep chest
    d=U(d,ell(q,(0,1.045,.004),(.156,.20,.137)),.10); d=U(d,ell(q,(0,.925,-.012),(.158,.135,.132)),.08)
    d=U(d,cap(q,(0,1.40,-.03),(0,1.56,.004),.125,.104),.07)                                               # hardly any neck
    d=U(d,cap(q,(.10,1.425,-.03),(.205,1.415,-.026),.085,.084),.05)
    arm=U(cap(q,(.205,1.42,-.026),(.405,1.235,-.02),.082,.062),cap(q,(.416,1.23,-.02),(.572,1.063,.066),.058,.043),.03); arm=U(arm,ell(q,(.36,1.255,-.045),(.07,.07,.055)),.04)
    h=np.stack([(q-HO)@HU,(q-HO)@HV,(q-HO)@HN],-1); fp=ell(h,(.052,0,.012),(.074,.049,.041))
    for i in range(4):
        o=i-1.5; fp=U(fp,ell(h,(.112-.0075*o*o,o*.0275,.022),(.036,.0175,.026)),.006)
    fp=U(fp,ell(h,(.062,0,.044),(.024,.027,.012)),.008); arm=U(arm,fp,.025); d=U(d,arm,.035)
    leg=cap(q,(.090,.87,-.004),(.108,.52,.014),.100,.066); leg=U(leg,ell(q,(.10,.79,-.055),(.078,.16,.082)),.05); leg=U(leg,ell(q,(.108,.50,.026),(.060,.075,.056)),.03) # haunches, knees
    leg=U(leg,cap(q,(.109,.49,.012),(.115,.12,-.012),.058,.041),.03); leg=U(leg,ell(q,(.116,.105,-.036),(.034,.05,.032)),.03)
    a=.17; f=np.stack([(x-.117)*np.cos(a)-(z-0)*np.sin(a),y,(x-.117)*np.sin(a)+z*np.cos(a)],-1)              # paws, turned out
    paw=ell(f,(0,.048,.047),(.060,.050,.092)); paw=U(paw,ell(f,(0,.052,.103),(.068,.040,.052)),.03)
    for i in range(4):
        o=i-1.5; paw=U(paw,ell(f,(o*.0335,.032,.150-.0085*o*o),(.0212,.031,.040)),.006)
    leg=U(leg,paw,.03); leg=S(leg,y-.003,.006); d=U(d,leg,.03)
    d+=.012*G(x,0,.018)*st(1.12,1.28,y)*st(1.46,1.36,y)*st(.03,.09,z)                                       # the line down his chest
    d+=.004*np.sin(z*190+x*60)*G(x,.155,.05)*G(y,1.13,.05)*0+.003*np.sin(y*120+x*40)*st(1.36,1.44,y)*st(-.02,.05,z)*st(.2,.1,x) # loose skin under his throat
    return d
F0=head
if BODY: head=body
lo=np.array([-1.62,-1.70,-1.45]);hi=np.array([1.62,2.12,1.35])
if BODY: lo=np.array([-.76,-.02,-.24]);hi=np.array([.76,1.68,.28])
h=float(sys.argv[1]) if len(sys.argv)>1 else .022
n=((hi-lo)/h).astype(int); ax=[lo[i]+h*np.arange(n[i]) for i in range(3)]
D=np.empty(n,np.float32)
for i in range(0,n[0],16):
    g=np.stack(np.meshgrid(ax[0][i:i+16],ax[1],ax[2],indexing='ij'),-1); D[i:i+16]=head(g)
V,F,_,_=measure.marching_cubes(D,0,spacing=(h,)*3); V+=lo; F=F[:,::-1]
# drop crumbs
import scipy.sparse as sp, scipy.sparse.csgraph as cg
A=sp.coo_matrix((np.ones(len(F)*2),(np.r_[F[:,0],F[:,1]],np.r_[F[:,1],F[:,2]])),shape=(len(V),)*2); k,l=cg.connected_components(A,False); big=np.bincount(l).argmax(); F=F[l[F[:,0]]==big]
F=F[(V[F][:,:,1].min(1)>-1.66)] if not BODY else F
T=int(sys.argv[2]) if len(sys.argv)>2 else 24000
V,F=fs.simplify(V.astype(np.float32),F.astype(np.int32),target_count=T); used=np.unique(F); m=np.zeros(len(V),int); m[used]=np.arange(len(used)); V=V[used].astype(float); F=m[F]
def grad(p,e=.004 if BODY else .012): return np.stack([head(p+np.eye(3)[i]*e)-head(p-np.eye(3)[i]*e) for i in range(3)],-1)
N=grad(V); N/=np.linalg.norm(N,axis=1,keepdims=True)
if (np.cross(V[F[:,1]]-V[F[:,0]],V[F[:,2]]-V[F[:,0]])*N[F].mean(1)).sum()<0: F=F[:,::-1]
ao=np.zeros(len(V)); w=0
for s in(.03,.07,.14,.25):
    s*=.25 if BODY else 1; c=.6**(s*8*(4 if BODY else 1)); ao+=c*np.clip(head(V+N*s)/s,0,1); w+=c
ao=ao/w; ao=.30+.70*np.clip(ao*1.12,0,1)**1.3
# ---- his colours ----
c=lambda h:np.array([int(h[i:i+2],16) for i in(1,3,5)])/255.
rng=np.random.default_rng(3); P=V; x=np.abs(P[:,0]);y,z=P[:,1],P[:,2]
def noise(p,f,s):
    r=np.random.default_rng(s); o=np.zeros(len(p))
    for _ in range(7): k=r.normal(size=3)*f; o+=np.sin(p@k+r.uniform(0,6.28))
    return o/7
nz=noise(P,9,1)*.05+noise(P,28,2)*.02
C=np.tile(c('#4b3d36'),(len(V),1)); C*=(1+noise(P,3,5)*.10)[:,None]
def lay(col,k): 
    global C; k=np.clip(k,0,1)[:,None]; C=C*(1-k)+c(col)*k
if not BODY:
    top=st(.5,1.1,y); 
    lay('#5f4947',.75*st(.35,.7,z)*st(.02,-.2,y)*st(.75,.5,x))                                 # muzzle
    lay('#836a5e',.5*st(.3,.6,z)*st(.0,-.15,y)*st(.16,.3,x)*st(.62,.5,x)*st(-1.0,-.7,y))        # paler over the folds
    lay('#c9a878',st(.05,-.04,np.sqrt(((x-.31)/1.05)**2+((y-.33)/.9)**2)-.125+nz)*st(.2,.5,z)) # the dots over his eyes
    lay('#e0c597',.7*st(.03,-.05,np.sqrt(((x-.31)/1.05)**2+((y-.33)/.9)**2)-.085+nz)*st(.2,.5,z))
    ch=np.sqrt(((x-.83)/.34)**2+((y+.62)/.50)**2+((z-.12)/.44)**2)-1+nz*3; lay('#ae9068',st(.24,-.20,ch)); lay('#cdb38a',.6*st(-.05,-.5,ch)); lay('#5a463a',.8*st(.075,.045,np.sqrt((y+.60)**2+(z-.16)**2))) # cheeks
    lay('#c9ab7d',st(-.98,-1.16,y+nz)*st(.62,.35,x)*st(-.25,.1,z)*st(.72,.5,z)); lay('#e2d2b4',.8*st(-1.16,-1.36,y+nz)*st(.5,.2,x)*st(-.35,.05,z)) # throat
    lay('#6b473f',.7*st(-.66,-.80,y)*st(.33,.2,x)*st(.8,1.0,z))                                   # lower lip
    nose=st(.035,-.01,ell(np.stack([x,y,z],-1),(0,-.25,1.02),(.24,.165,.14))); lay('#6a4d50',nose); 
    rim=st(.245,.17,np.hypot((x-.615)/1.05,(y-.0)/.95))*st(.3,.5,z); lay('#37231d',.85*rim)
    Ed,X,Y,Zm,t=ear(np.stack([x,y,z],-1)); on=st(.06,.0,Ed)*st(-.12,.18,Y); inner=on*st(.0,.035,Zm)*st(.36,.26,np.abs(X)/np.where(t>.4,np.sqrt(np.clip(1-((t-.4)/.6)**2,.05,1)),1)); lay('#94695f',inner*.95); lay('#cf9f92',inner*.6*st(.25,.05,np.abs(X))*st(.95,.5,t)); lay('#c2a175',.6*on*st(.14,-.04,Y-.10+nz)*st(-.02,.05,Zm)*st(.25,.05,X))
    lay('#6a4f45',.5*on*st(.0,-.05,Zm)); lay('#b08f63',.7*st(.10,.02,Ed)*st(.0,-.04,Zm)*st(.10,-.12,Y+nz))
else:
    w=noise(P,40,1)*.012+noise(P,110,2)*.008; front=st(.03,.07,z); nose=np.zeros(len(V)); sole=st(.010,.005,y)
    e=np.sqrt(((x-.088)/.066)**2+((y-1.315-(x-.088)*.45)/.040)**2)-1+w*9; lay('#c3a67c',st(.22,-.18,e)*front); lay('#e2d3b6',.75*st(-.1,-.6,e)*front)      # chest patches
    lay('#c8ad82',.9*st(.055,.030,x+w)*st(1.40,1.45,y+w)*front); lay('#7d6350',.5*st(.04,.0,x+w)*front*st(1.0,1.1,y)*st(1.3,1.2,y))
    t=np.clip((x-.416)/.17,0,1); arm_=st(.30,.33,x)*st(.9,1.0,y); lay('#ab8c60',arm_*st(.40,.50,x+w*2)); lay('#d3bd96',arm_*st(.50,.585,x+w))
    leg_=st(.88,.80,y)*st(.3,.28,x); lay('#ab8c60',leg_*st(.44,.29,y+w*3-np.maximum(z-.02,0)*.9)); lay('#d8c49e',leg_*st(.24,.06,y+w))
    lay('#d9c7a5',.9*st(.02,-.03,z)*st(.075,.035,x+w)*st(.70,.78,y)*st(.955,.90,y+w)); lay('#b99c72',.8*leg_*st(.070,.040,x+w)*st(.45,.6,y)*st(.88,.8,y))        # his bum, and inside his legs
    a=.17; fx=(x-.117)*np.cos(a)-z*np.sin(a); fz=(x-.117)*np.sin(a)+z*np.cos(a); gap=lambda u:st(.20,.05,np.abs((u%1)-0.))+st(.80,.95,u%1)
    lay('#4a372b',.7*st(.055,.04,y)*st(.10,.13,fz)*gap(fx/.0335)*(np.abs(fx)<.045)); lay('#2a201c',sole)
    h=np.stack([(np.stack([x,y,z],-1)-HO)@k for k in(HU,HV,HN)],-1); lay('#4a372b',.7*st(.085,.105,h[:,0])*gap(h[:,1]/.0275)*(np.abs(h[:,1])<.037)*st(.55,.57,x))
    lay('#4b3631',st(.55,.57,x)*np.maximum(st(.046,.051,h[:,2])*st(.095,.08,h[:,0]),st(.038,.043,h[:,2])*st(.095,.105,h[:,0])))   # pads
lin=np.where(C<=.04045,C/12.92,((C+.055)/1.055)**2.4)*ao[:,None]*(1+noise(P,60*(6 if BODY else 1),9)*.10)[:,None]
sheen=nose+.0
print(len(V),len(F)); q=np.round((V-lo)/(hi-lo)*65535).astype('<u2'); nn=np.round(N*127).astype('i1'); col=np.round(np.sqrt(np.clip(lin,0,1))*255).astype('u1'); a=np.round(np.clip(sheen,0,1)*255).astype('u1')
import struct; open(sys.argv[3] if len(sys.argv)>3 else 'louis.bin','wb').write(struct.pack('<II6f',len(V),len(F),*lo,*hi)+np.c_[q,np.zeros(len(q),'<u2')].astype('<u2').tobytes()+np.c_[nn,np.zeros(len(nn),'i1')].tobytes()+np.c_[col,a].tobytes()+F.astype('<u2').tobytes())
