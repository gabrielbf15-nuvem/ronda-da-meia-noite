# chapéu pequeno de aba curta nas cabeças do jogador
import json,numpy as np
from PIL import Image,ImageDraw,ImageFilter
from rap import x2
import scipy.ndimage as nd
R='/home/user/ronda-da-meia-noite/';D=R+'public/arte/jogador/';FJ=R+'src/arte/jogador.json'
B=(318,64,514,166);src=Image.open('rec/corpo-cirilo.png').convert('RGBA').crop(B);W,H=src.size;S=4
m=Image.new('L',(W*S,H*S));q=ImageDraw.Draw(m)
P=[(324,142),(340,136),(364,132),(366,112),(372,98),(384,82),(400,74),(414,78),(434,76),(446,82),(460,100),(466,120),(468,130),(490,136),(507,142),(490,147),(466,151),(442,156),(416,159),(390,156),(366,150),(344,147)]
q.polygon([((x-B[0])*S,(y-B[1])*S) for x,y in P],fill=255);m=np.asarray(m.filter(ImageFilter.GaussianBlur(S*.6)).resize((W,H),1)).astype(np.float32)/255
al=np.asarray(src)[...,3].astype(np.float32)/255*m
g=x2(src.convert('RGB'));g=g.resize((W*2,H*2),1);g.putalpha(Image.fromarray((al*255).astype(np.uint8)).resize(g.size,1))
T={'homem-curto':(108,107,.93),'homem-longo':(116,99,.93),'homem-tranca':(124,98,.93),'mulher-curto':(112,96,.93),'mulher-longo':(114,86,.88),'mulher-tranca':(100,91,.88)}
J=json.load(open(FJ));folha=Image.new('RGB',(2400,460),(96,102,110))
for i,(n,(cx,fy,k)) in enumerate(T.items()):
    a=Image.open(D+f'cabeca-{n}-nada.webp').convert('RGBA');c=Image.open(D+f'cabeca-{n}-nada-cor.webp').convert('RGBA');me=J['cabecas'][f'cabeca-{n}-nada']
    h=g.resize((round(g.width*k),round(g.height*k)),1).rotate(-4,Image.BICUBIC,expand=True)
    # ponto da aba na testa: (416,159) no desenho
    ex=h.width/2+((416-B[0])-W/2)*2*k*.998-((159-B[1])-H/2)*2*k*.07;ey=h.height/2+((159-B[1])-H/2)*2*k+((416-B[0])-W/2)*2*k*.07
    ox,oy=round(cx-ex),round(fy-ey);px,py=max(0,-ox),max(0,-oy);WW=max(a.width,ox+h.width)+px;HH=a.height+py
    A=Image.new('RGBA',(WW,HH));A.paste(a,(px,py));C=Image.new('RGBA',(WW,HH),(0,0,0,255));C.paste(c,(px,py));HT=Image.new('RGBA',(WW,HH));HT.paste(h,(px+ox,py+oy))
    A=np.asarray(A).astype(np.float32);C=np.asarray(C).astype(np.float32);HT=np.asarray(HT).astype(np.float32);ha=HT[...,3:]/255
    # tudo acima da linha de baixo da aba some
    alto=np.zeros((HH,WW),bool)
    for x in range(WW):
        y=np.where(ha[:,x,0]>.5)[0]
        if len(y): alto[:y.max()-2,x]=True
        else: alto[:py+fy-22,x]=True
    aa=A[...,3]*(1-nd.gaussian_filter(alto.astype(np.float32),.8))
    # sombra da aba na testa
    so=nd.gaussian_filter(np.roll(ha[...,0],16,0),7);A[...,:3]*=(1-.55*so)[...,None]
    hr=HT[...,:3]*.86
    out=A[...,:3]*(1-ha)+hr*ha;oa=np.maximum(aa,ha[...,0]*255)
    C[...,:3]*=(1-ha)
    im=Image.fromarray(np.dstack([out,oa]).clip(0,255).astype(np.uint8));bb=im.getchannel('A').point(lambda v:255 if v>10 else 0).getbbox();im=im.crop(bb);cm=Image.fromarray(C.clip(0,255).astype(np.uint8)).crop(bb)
    N=f'cabeca-{n}-chapeu';im.save(D+N+'.webp',quality=88,method=5);cm.save(D+N+'-cor.webp',lossless=True)
    v=dict(me);v['w'],v['h']=im.size;v['x']=me['x']+px-bb[0];v['y']=me['y']+py-bb[1]
    if 'boca' in me: v['boca']={'x':me['boca']['x']+px-bb[0],'y':me['boca']['y']+py-bb[1]}
    J['cabecas'][N]=v;folha.paste(im,(i*400,0),im)
open(FJ,'w').write(json.dumps(J,indent=1,ensure_ascii=False)+'\n');folha.save('/tmp/w/v.png')
