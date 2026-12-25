# veste o cavaleiro com o poncho pintado do Tomás, ceroula com franja e chapéu pequeno
import numpy as np,cv2
from PIL import Image,ImageDraw,ImageFilter
import scipy.ndimage as nd
a=np.asarray(Image.open('cm-tropa-velho.png').convert('RGBA')).astype(np.float32);H,W=a.shape[:2];Y,X=np.mgrid[0:H,0:W].astype(np.float32)
def pol(P,r=1):
    m=Image.new('L',(W*3,H*3));ImageDraw.Draw(m).polygon([(x*3,y*3) for x,y in P],fill=255);m=np.asarray(m.resize((W,H),1)).astype(np.float32)/255;return nd.gaussian_filter(m,r) if r else m
rgb,al=a[...,:3].copy(),a[...,3]/255;l=rgb@np.array([.3,.59,.11],np.float32)
def poe(c,m):
    global rgb,al
    m=m[...,None] if m.ndim==2 else m;o=m[...,0]+al*(1-m[...,0]);rgb=(c*m+rgb*al[...,None]*(1-m))/np.maximum(o,1e-3)[...,None];al=o
# pano azul de baixo vira pelego de lã
az=nd.gaussian_filter(nd.grey_closing(np.clip((rgb[...,2]-rgb[...,0]-2)/10,0,1),size=(9,9)),1.2)*pol([(642,395),(860,420),(908,470),(908,600),(880,628),(800,628),(760,612),(668,606),(644,560)],2)*np.clip((rgb[...,2]-rgb[...,0]+6)/8,0,1)*np.clip((l-6)/8,0,1)
rng=np.random.default_rng(3);la=nd.gaussian_filter(rng.normal(0,1,(H,W)),(3.2,1.1));la/=la.std()
pel=np.clip((l*.9+34)[...,None]*np.array([1.22,1.03,.78])+la[...,None]*9,0,190);rgb=rgb*(1-az[...,None])+pel*az[...,None]
# some a capa voando e o chapelão
al*=1-pol([(796,215),(1088,280),(1088,474),(1000,476),(940,474),(912,464),(872,454),(845,452),(800,440)],.8);al*=1-pol([(600,60),(830,60),(830,200),(772,196),(740,190),(700,189),(684,194),(600,194)],.6)
# ceroula por cima da bota
P=[(676,480),(772,470),(764,540),(746,580),(744,606),(692,606),(678,548)];k=pol(P,1.2);cr=np.clip(l*1.75+52,40,214)[...,None]*np.array([1.0,.92,.76]);rgb=rgb*(1-k[...,None])+cr*k[...,None]
al=np.maximum(al,k*(l>-1))
f=Image.new('RGBA',(W*3,H*3));d=ImageDraw.Draw(f)
for i,x in enumerate(np.arange(691,747,3.6)): y=620+(i*7%5);d.line((x*3,602*3,(x-1)*3,y*3),fill=(60,48,36,255),width=9);d.line((x*3,602*3,(x-1)*3,(y-1)*3),fill=(178+(i*13%20),166,140,255),width=6)
d.line((690*3,603*3,747*3,603*3),fill=(108,92,70,255),width=7);f=np.asarray(f.resize((W,H),1)).astype(np.float32);poe(f[...,:3],f[...,3]/255)
# poncho: metade lisa do poncho pintado, linha por linha
s=np.asarray(Image.open('corpo6-tomas.png').convert('RGB'))[...,::-1].copy();sa=np.asarray(Image.open('recs/sent-tomas.png'))[...,3]  # só para o tamanho
m=np.asarray(Image.open('rec/corpo-tomas.png').convert('RGBA'))[...,3]/255.
S=s[...,::-1].astype(np.float32)
fr=np.interp(Y[:,0],[232,262,300,336,352,376,400,450,500,540],[694,682,668,652,642,648,652,650,648,652]);tr=np.interp(Y[:,0],[226,240,262,300,350,400,450,500,540],[768,786,806,826,842,856,868,878,882]);t0,t1=232,548
fr=nd.gaussian_filter1d(fr,5);tr=nd.gaussian_filter1d(tr,5)
v=np.clip((Y-t0)/(t1-t0),0,1);sy=268+v*(806-268);xl=np.zeros(1216,np.float32)
for y in range(1216):
    z=np.where(m[y,150:420]>.6)[0];xl[y]=150+z[0] if len(z) else 340
xl=nd.gaussian_filter1d(xl,30);sl=np.interp(sy,np.arange(1216),xl);u=np.clip((X-fr[:,None])/(tr-fr)[:,None],0,1)
sx=396-(396-sl-3)*u**.92
C=cv2.remap(S,sx.astype(np.float32),sy.astype(np.float32),cv2.INTER_CUBIC)
bar=np.interp(X[0],[640,660,700,760,820,860,884],[498,512,530,544,540,528,508]);M=np.clip(X-fr[:,None]+.5,0,1)*np.clip(tr[:,None]-X+.5,0,1)*np.clip(bar[None]-Y+.5,0,1)*np.clip(Y-(234-6*np.sin((X-694)/76*3.14)),0,1);M=nd.gaussian_filter(M,.6)
# volume: frente e ombro na luz da lua, dobra do braço, barra escura
sh=np.ones((H,W),np.float32);sh*=1.12-.32*u;D=lambda P,r,q:q*nd.gaussian_filter(np.asarray(Image.fromarray((pol(P,0)*255).astype(np.uint8))).astype(np.float32)/255,r)
sh-=D([(654,384),(700,378),(760,352),(790,320),(796,340),(768,378),(712,402),(656,404)],5,.42);sh+=D([(652,344),(700,338),(752,312),(780,282),(770,276),(738,300),(694,322),(656,332)],5,.22)
ed=nd.gaussian_filter(M,5);sh*=np.clip((nd.gaussian_filter(M,2.2)-.5)*2.6+.12,.12,1)*np.clip((ed-.45)*1.6+.6,.5,1)
C=C*sh[...,None]*1.25;C=C*np.array([.92,1.0,1.06])
sob=np.clip(nd.gaussian_filter(np.roll(M,16,0),9),0,1)*(1-M);rgb*=(1-.6*sob)[...,None]
mao=pol([(616,338),(664,334),(652,352),(660,388),(618,386)],1)*(a[...,3]/255)
guard=rgb.copy();poe(C,M);rgb=rgb*(1-mao[...,None])+a[...,:3]*mao[...,None];al=np.maximum(al,mao)
# gola: rolo escuro no pescoço
g=pol([(692,232),(712,240),(740,230),(772,222),(782,232),(772,246),(738,254),(704,256),(690,246)],.8);poe(np.dstack([l*0+44,l*0+50,l*0+62])+(la*4)[...,None]+((238-Y)*1.2)[...,None],g*np.clip(al*2+1,0,1))
# rosto e barba por cima da gola
fc=pol([(684,192),(772,190),(766,214),(752,226),(728,228),(712,238),(700,250),(688,238)],.8)*(a[...,3]/255);poe(a[...,:3],fc)
# chapéu
h=Image.open('chapeu8.png');kk=.78
h=h.resize((int(196*kk),int(102*kk)),1).rotate(3,Image.BICUBIC,expand=True)
o=Image.fromarray(np.dstack([rgb,al*255]).clip(0,255).astype(np.uint8));hh=np.asarray(h).astype(np.float32);hh[...,:3]*=.8;h=Image.fromarray(hh.astype(np.uint8));o.alpha_composite(h,(724-h.width//2,196-h.height+6));o.save('cm-tropa.png')
z=Image.new('RGB',(W,H),(62,72,84));z.paste(o,(0,0),o);z.crop((400,90,1088,930)).save('/tmp/w/v.png')
