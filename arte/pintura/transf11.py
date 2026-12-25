# transformado: cabeça e pés de lobo no corpo do tropeiro, com pala e ceroula rasgados
import json
from mao import *
from rap import x2
W,H=832,1216;R='/home/user/ronda-da-meia-noite/'
def L(p): return np.asarray(Image.open(p).convert('RGBA')).astype(np.float32)
b=L('rec/corpo-francisco.png');lo=Image.open('/tmp/w/lobo.webp').convert('RGBA')
def poe(o,c,m):
    al=o[...,3]/255;q=m+al*(1-m);o[...,:3]=(c*m[...,None]+o[...,:3]*(al*(1-m))[...,None])/np.maximum(q,1e-3)[...,None];o[...,3]=q*255
def pega(P,de,para,k):
    m=Image.new('L',lo.size);ImageDraw.Draw(m).polygon(P,fill=255);m=nd.gaussian_filter(np.asarray(m)/255.,1);z=np.asarray(lo).astype(np.float32).copy();z[...,3]*=m;z=Image.fromarray(z.astype(np.uint8)).resize((round(lo.width*k),round(lo.height*k)),1);o=Image.new('RGBA',(W,H));o.paste(z,(round(para[0]-de[0]*k),round(para[1]-de[1]*k)));return np.asarray(o).astype(np.float32)
# tira cabeça e botas
b[...,3]*=1-pol([(300,40),(530,40),(530,236),(500,248),(462,262),(446,280),(388,280),(370,262),(330,246),(300,236)],1)[...,0]
b[...,3]*=np.clip((1006-Y)/2,0,1)
# mão vira pata cinza
l=b[...,:3]@np.array([.3,.59,.11],np.float32);mao=pol([(314,522),(348,514),(394,532),(400,552),(386,574),(348,594),(318,590),(308,560)],1.2)[...,0]*np.clip((b[...,0]-b[...,2]-14)/12,0,1)*np.clip((b[...,1]-34)/14,0,1)
b[...,:3]=b[...,:3]*(1-mao[...,None])+(l*.95)[...,None]*np.array([.98,.98,1.02])*mao[...,None]
# rasgos e sujeira
r=np.random.default_rng(4);n=nd.gaussian_filter1d(r.normal(0,1,W),3.5);n/=n.std();n2=nd.gaussian_filter1d(r.normal(0,1,W),1.4);n2/=n2.std()
pala=pol([(536,560),(660,560),(660,850),(546,850)],1)[...,0];hem=768+n*30+n2*7;b[...,3]*=1-pala*np.clip((Y-hem[None])/2+.5,0,1)
hc=950+n*24+n2*9;b[...,3]*=1-np.clip((Y-hc[None])/2+.5,0,1)*(Y>880)
s=nd.gaussian_filter(r.normal(0,1,(H,W)),9);s/=s.std();s2=nd.gaussian_filter(r.normal(0,1,(H,W)),2.5);s2/=s2.std();suj=np.clip((s+s2*.35-.55)/.7,0,1)*np.clip((Y-560)/330,.12,1);b[...,:3]*=(1-.5*suj)[...,None]
b[...,:3]*=np.array([.80,.80,.84])
o=np.zeros_like(b)
for c in(pega([(110,850),(236,850),(222,1000),(204,1040),(250,1250),(100,1250)],(158,1240),(348,1166),.86),pega([(300,850),(415,850),(425,940),(400,1040),(512,1130),(512,1250),(300,1250)],(350,1232),(476,1160),.86)): poe(o,c[...,:3],c[...,3]/255)
poe(o,b[...,:3],b[...,3]/255)
c=pega([(196,190),(228,110),(252,95),(290,0),(330,60),(445,10),(436,190),(392,262),(384,296),(346,352),(348,470),(300,496),(284,470),(282,370),(258,330),(240,300),(196,240)],(300,290),(414,292),.94);som=nd.gaussian_filter(np.roll(c[...,3]/255,12,0),7)*.5;o[...,:3]*=(1-som)[...,None];poe(o,c[...,:3],c[...,3]/255)
ys,xs=np.where(o[...,3]>12);B=(xs.min(),ys.min(),xs.max()+1,ys.max()+1);k=1250/(B[3]-B[1]);w=round((B[2]-B[0])*k)
g=x2(Image.fromarray(o[...,:3].clip(0,255).astype(np.uint8)).crop(B)).resize((w,1250),1);g.putalpha(Image.fromarray(o[...,3].clip(0,255).astype(np.uint8)).crop(B).resize((w,1250),1));g.save(R+'public/arte/criatura-transformado.webp',quality=88,method=5)
F=R+'src/arte/figuras.json';J=json.load(open(F));J['criatura-transformado'].update(w=w,h=1250,pe=round((414-B[0])/(B[2]-B[0]),3));open(F,'w').write(json.dumps(J,indent=1,ensure_ascii=False)+'\n')
t=Image.new('RGB',(w+40,1250),(96,102,110));t.paste(g,(20,0),g);t.save('/tmp/w/t.png');print(J['criatura-transformado'])
