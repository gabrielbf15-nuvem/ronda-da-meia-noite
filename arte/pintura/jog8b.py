# acertos nos corpos pintados: lança do Bento, listra vinho, tigela com as duas mãos
import cv2
from mao import *
def L(n): return np.asarray(Image.open(f'rec/{n}.png').convert('RGBA')).astype(np.float32)
def G(a,n): Image.fromarray(a.clip(0,255).astype(np.uint8)).save(f'rec/{n}.png')
B=L('corpo-bento');a=L('jog-lanceiro_m')
m=pol([(604,0),(831,0),(831,1215),(617,1215),(617,600),(604,492)],1)[...,0]*(1-pol([(596,494),(664,492),(668,568),(640,576),(604,562)],1)[...,0]);lb=pol([(622,0),(831,0),(831,1215),(622,1215)],1)[...,0]
q=(m*lb)[...,None];a=a*(1-m[...,None])+B*q;G(a,'jog-lanceiro_m')
for n in('jog-payador_m','jog-domador_m'):
    a=L(n);r,g,b=a[...,0],a[...,1],a[...,2];k=np.clip((r-np.maximum(g,b)*1.6-20)/20,0,1)*np.clip((X-470)/6,0,1)*np.clip((840-Y)/9,0,1);k=nd.gaussian_filter(k,.8)[...,None]
    a[...,:3]=a[...,:3]*(1-k)+(a[...,:3]*np.array([.66,.9,.95],np.float32)+np.array([4,6,8]))*k
    k=(np.clip((a[...,2]-a[...,0]-4)/10,0,1)*np.clip((452-X)/6,0,1)*np.clip((Y-262)/4,0,1)*np.clip((536-Y)/4,0,1))[...,None];a[...,:3]=a[...,:3]*(1-k)+(a[...,:3].max(-1,keepdims=True)*np.array([.94,.92,.86],np.float32)+12)*k;G(a,n)
a=L('jog-benzedeira_h');s=L('corpo-sinha')
u=a[...,:3].clip(0,255).astype(np.uint8).copy();mk=(pol([(280,400),(460,400),(450,590),(330,590),(284,480)],0)[...,0]>.5).astype(np.uint8);r,g,b=[a[...,i] for i in range(3)];mk&=((b<np.maximum(r,g)+6)).astype(np.uint8);mk=cv2.dilate(mk*255,np.ones((9,9),np.uint8));u=cv2.inpaint(u,mk,5,cv2.INPAINT_TELEA);a[...,:3]=u
h=pol([(326,540),(350,546),(362,530),(352,480),(380,440),(420,428),(460,446),(478,490),(470,530),(474,548),(496,556),(496,590),(440,608),(390,610),(340,590),(322,568)],1.2)[...,0]
v=s[...,1]-np.maximum(s[...,0],s[...,2]);folha=np.clip((v+2)/12,0,1);al=np.where(Y<532,nd.grey_closing(folha,size=(9,9)),1)*h
som=nd.gaussian_filter(np.roll(al,14,0),9)*.55;a[...,:3]*=(1-som*(1-al))[...,None]
a[...,:3]=a[...,:3]*(1-al[...,None])+s[...,:3]*al[...,None]
# dobra do poncho sobre os pulsos
for P in([(300,520),(336,532),(344,560),(332,590),(300,600)],[(520,530),(490,546),(484,570),(494,596),(524,604)]):
    k=pol(P,1.5)[...,0][...,None];t=a[620:640,300:330,:3].reshape(-1,3).mean(0);a[...,:3]=a[...,:3]*(1-k*.0)+0
    a[...,:3]=a[...,:3]*(1-k)+np.roll(u.astype(np.float32),-60,0)*k*.8
G(a,'jog-benzedeira_h')
