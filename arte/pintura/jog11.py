# rastreadora de poncho aberto embaixo; missioneiro com ombro inteiro
import cv2
from mao import *
W,H=832,1216
def L(p): return np.asarray(Image.open(p).convert('RGBA')).astype(np.float32)
def G(a,n): Image.fromarray(a.clip(0,255).astype(np.uint8)).save(f'rec/{n}.png')
a=L('/tmp/w/jog-lanceiro_m.png');r=L('/tmp/w/jog-rastreador_m.png')
sk=np.clip((a[...,0]-a[...,2]-8)/16,0,1);tira=np.maximum(pol([(611,0),(831,0),(831,1215),(618,1215),(618,760),(611,600)],.8)[...,0],pol([(594,480),(660,480),(660,590),(606,590),(598,540)],1)[...,0]*np.maximum(sk,pol([(604,480),(660,480),(660,590),(612,590)],.8)[...,0]))
a[...,3]*=1-tira
m=pol([(226,640),(250,634),(280,648),(286,662),(270,686),(260,700),(248,700),(230,690),(224,664)],.8)[...,0]
def linha(P,w):
    im=Image.new('L',(W*3,H*3));ImageDraw.Draw(im).line([(x*3,y*3) for x,y in P],fill=255,width=w*3);return np.asarray(im.resize((W,H),1)).astype(np.float32)/255
for P in([(250,690),(222,780),(197,862)],[(252,690),(241,790),(234,902)],[(255,690),(258,780),(262,842)]): m=np.maximum(m,linha(P,6))
for x,y,q in((188,880,23),(227,919,23),(262,859,21)): m=np.maximum(m,np.clip(q+.8-np.hypot(X-x,Y-y),0,1))
m*=r[...,3]/255;D=(14,94);sh=lambda z:np.roll(np.roll(z,D[1],0),D[0],1);m2=sh(m);c=sh(r[...,:3]);azul=np.clip((a[...,2]-a[...,0]-4)/10,0,1)*np.clip((775-Y)/3,0,1)*(a[...,3]/255);m2=m2*(1-nd.gaussian_filter(nd.grey_closing(azul,size=(7,7)),.6))
al=a[...,3]/255;o=m2+al*(1-m2);a[...,:3]=(c*m2[...,None]+a[...,:3]*(al*(1-m2))[...,None])/np.maximum(o,1e-3)[...,None];a[...,3]=o*255;G(a,'jog-rastreador_m')
b=L('rec/corpo-inacio.png');l=b[...,:3]@np.array([.3,.59,.11],np.float32)
rg=pol([(318,235),(388,235),(390,350),(318,350)],0)[...,0]+pol([(446,235),(512,235),(512,350),(446,350)],0)[...,0]
mk=((rg>.5)&(l<92)).astype(np.uint8)*255;mk=cv2.dilate(mk,np.ones((7,7),np.uint8));mk[(b[...,3]<235)&(Y<420)]=255;mk[:252]=255;mk[(Y<300)&(X>384)&(X<450)]=255
u=cv2.inpaint(b[...,:3].clip(0,255).astype(np.uint8),mk,7,cv2.INPAINT_TELEA).astype(np.float32);k=nd.gaussian_filter(mk/255.,1)[...,None];b[...,:3]=b[...,:3]*(1-k)+u*k
om=pol([(300,304),(318,288),(340,270),(364,260),(384,254),(450,254),(468,260),(494,270),(518,288),(540,304),(560,420),(280,420)],.8)[...,0];z=np.clip((400-Y),0,1)*np.clip(X-298,0,1)*np.clip(538-X,0,1);b[...,3]=b[...,3]*(1-z)+255*om*z;b[...,:3]=np.where((l<40)[...,None]&(Y<300)[...,None]&(b[...,3:]>0),b[...,:3],b[...,:3])
G(b,'jog-missioneiro_h')
