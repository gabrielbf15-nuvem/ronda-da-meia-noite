# pintura do menu: o acampamento com quatro da Ronda em volta do fogo
import json,numpy as np
from PIL import Image,ImageDraw,ImageFilter
import scipy.ndimage as nd
R='/home/user/ronda-da-meia-noite/public/arte/';J=json.load(open('/home/user/ronda-da-meia-noite/src/arte/figuras.json'))
velho=Image.open(R+'pintura-menu.webp');B=Image.open(R+'pintura-acampamento.webp').convert('RGB');W,H=B.size;q=W/1920;b=np.asarray(B).astype(np.float32);print(velho.size,B.size)
fx,fy=1165*q,800*q
for n,x,y,s,vira in(('sinha',985,790,1.75,0),('bento',1430,800,1.75,0),('cirilo',850,975,2.3,1),('tomas',1560,965,2.3,0)):
    m=J['sentado-'+n];a=Image.open(R+f'sentado-{n}.webp').convert('RGBA');k=s*q/6.7;a=a.resize((round(a.width*k),round(a.height*k)),1);pe=m['pe']
    if vira:a=a.transpose(Image.FLIP_LEFT_RIGHT);pe=1-pe
    x0,y0=int(x*q-a.width*pe),int(y*q-a.height);A=np.asarray(a).astype(np.float32);al=A[...,3:]/255;h,w=al.shape[:2]
    yy,xx=np.mgrid[0:h,0:w];gx,gy=xx+x0,yy+y0
    # chão: sombra para longe do fogo
    S=Image.new('L',(W,H));cx=x*q+(1 if x>1165 else -1)*w*.12;ImageDraw.Draw(S).ellipse((cx-w*.6,y*q-h*.09,cx+w*.6,y*q+h*.05),fill=200);S=np.asarray(S.filter(ImageFilter.GaussianBlur(16*q))).astype(np.float32)[...,None]/255;b*=1-.75*S
    d=np.hypot(gx-fx,(gy-fy))/(620*q);lado=np.clip(((fx-gx)*np.sign(fx-x*q)>0)*1.,0,1)
    u=(xx/w) if x>1165 else 1-xx/w;borda=np.clip(al[...,0]-np.roll(al[...,0],int((9 if x>1165 else -9)*q),1),0,1);borda=nd.gaussian_filter(borda,2.2*q)
    luz=np.exp(-d*1.5)*(1.15-.75*u);noite=np.array([.50,.54,.64]);fogo=np.array([1.05,.62,.30])
    C=A[...,:3]*(noite+luz[...,None]*fogo*1.25)+borda[...,None]*np.array([190,98,34])*np.exp(-d)[...,None]
    C*=1-.35*np.clip((yy/h-.8)/.2,0,1)[...,None]
    t=b[y0:y0+h,x0:x0+w];b[y0:y0+h,x0:x0+w]=t*(1-al)+C.clip(0,250)*al
o=Image.fromarray(b.clip(0,255).astype(np.uint8));o.save(R+'pintura-menu.webp',quality=88,method=5);o.resize((1920,1080),1).save('/tmp/w/t.png')
