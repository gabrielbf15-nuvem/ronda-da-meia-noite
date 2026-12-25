import json,numpy as np
from PIL import Image,ImageDraw,ImageFilter
import scipy.ndimage as nd
R='/home/user/ronda-da-meia-noite/';F=R+'src/arte/figuras.json';J=json.load(open(F))
c=Image.open('/tmp/w/cac.png').convert('RGBA');m=json.load(open('/tmp/w/cac.json'));k=1250/c.height;c=c.resize((round(c.width*k),1250),1)
A=np.asarray(c).astype(np.float32).copy();A[...,:3]*=.86;Image.fromarray(A.astype(np.uint8)).save(R+'public/arte/criatura-cacador.webp',quality=88,method=5);J['criatura-cacador']={'w':c.width,'h':1250,'pe':m['pe'],'escala':round(m['escala']*k*.95,3)}
p=R+'public/arte/criatura-transformado.webp';a=np.asarray(Image.open(p).convert('RGBA')).astype(np.float32).copy();H,W=a.shape[:2];Y,X=np.mgrid[0:H,0:W];l=a[...,:3]@np.array([.3,.59,.11],np.float32)
def pol(P,r=1.5):
    q=Image.new('L',(W,H));ImageDraw.Draw(q).polygon(P,fill=255);return nd.gaussian_filter(np.asarray(q).astype(np.float32)/255,r)
az=nd.gaussian_filter(nd.grey_closing(np.clip((a[...,2]-a[...,0]-6)/12,0,1),size=(5,5)),1)*pol([(240,330),(380,245),(470,290),(512,510),(505,590),(420,600),(424,830),(326,840),(326,590),(244,590)])
ca=pol([(244,580),(326,580),(328,836),(424,820),(425,960),(400,1036),(308,1040),(298,860),(286,760),(276,800),(238,780),(236,900),(214,1020),(196,1048),(112,1040),(112,900),(140,810),(205,800),(212,740),(240,700)])*np.clip((18-(a[...,0]-a[...,2]))/10,0,1)*(1-az)
for M,cor,g,o in((az,(1.0,.93,.80),1.55,18),(ca,(1.0,.92,.77),1.9,22)):
    n=np.clip(l*g+o,0,205)[...,None]*np.array(cor);a[...,:3]=a[...,:3]*(1-M[...,None])+n*M[...,None]
Image.fromarray(a.clip(0,255).astype(np.uint8)).save(p,quality=90,method=5)
open(F,'w').write(json.dumps(J,indent=1,ensure_ascii=False)+'\n')
s=Image.new('RGB',(1200,1250),(96,102,110));s.paste(c,(0,0),c);t=Image.open(p).convert('RGBA');s.paste(t,(600,0),t);s.save('/tmp/w/t.png')
