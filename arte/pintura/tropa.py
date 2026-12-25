import sys
# cavaleiro pintado que anda: recorta as pernas do cavalo, dobra em dois ossos e monta 8 quadros de passo
from inimigos import *
from PIL import ImageOps
W0,H0=1088,960
def pega(a,P,r=1.0):
    b=a.copy();b.putalpha(ImageChops.multiply(a.getchannel('A'),Image.fromarray((msk(a,[P],r)[...,0]*255).astype(np.uint8))));return b
def ang(p,q):return np.degrees(np.arctan2(q[1]-p[1],q[0]-p[0]))
def osso(z,peca,p0,q0,p,q):
    """leva a peça do osso p0-q0 para p-q"""
    g=-(ang(p,q)-ang(p0,q0));r=peca.rotate(g,Image.BICUBIC,center=p0,translate=(p[0]-p0[0],p[1]-p0[1]));z.alpha_composite(r)
def joelho(s,f,l1,l2,lado):
    d=np.array(f,float)-s;D=min(np.hypot(*d),l1+l2-.5);a=np.arctan2(d[1],d[0]);b=np.arccos(np.clip((l1*l1+D*D-l2*l2)/(2*l1*D),-1,1))*lado
    k=(s[0]+np.cos(a+b)*l1,s[1]+np.sin(a+b)*l1);e=(s[0]+np.cos(a)*D,s[1]+np.sin(a)*D);return k,e
def passo(f):
    """x e altura do casco no passo; anda para a esquerda"""
    f%=1
    if f<.62:return -52+f/.62*104,0
    t=(f-.62)/.38;return 52-104*(t*t*(3-2*t)),-np.sin(t*np.pi)*34
a=None
def pecas():
    global a
    a=Image.open('cm-tropa.png')
    FU=pega(a,[(612,628),(664,628),(668,668),(656,712),(652,764),(642,786),(622,786),(612,764),(612,700)],1.5)
    FL=pega(a,[(612,752),(630,742),(652,752),(652,775),(646,800),(646,830),(650,858),(640,876),(642,890),(636,904),(572,906),(576,893),(604,868),(620,848),(624,800)])
    TU=pega(a,[(832,600),(905,590),(912,640),(905,690),(926,722),(926,752),(914,766),(894,760),(888,738),(868,706),(846,684),(836,650)],2)
    TL=pega(a,[(888,738),(908,730),(926,742),(924,790),(922,820),(924,836),(914,852),(918,876),(908,888),(868,890),(872,878),(888,852),(896,832),(900,800),(898,762)])
    corpo=some(a,[[(440,590),(512,606),(530,618),(552,640),(552,680),(440,680)],[(500,664),(540,646),(556,640),(580,648),(610,654),(616,640),(662,640),(666,664),(700,690),(745,682),(772,672),(800,662),(826,644),(842,664),(850,682),(870,694),(905,690),(912,700),(930,700),(925,650),(960,740),(960,960),(480,960),(480,664)]])
    return FU,FL,TU,TL,corpo
def escura(b,k=.5):
    A=np.asarray(b).astype(np.float32).copy();A[...,:3]*=k;return Image.fromarray(A.astype(np.uint8))
def quadros(P,n=8):
    FU,FL,TU,TL,corpo=P;eF,eFL=escura(FU),escura(FL);eT,eTL=escura(TU),escura(TL);R=[]
    S,K,C=(640,632),(634,768),(608,898);H,J,D=(872,632),(908,742),(892,884)
    l=lambda p,q:np.hypot(p[0]-q[0],p[1]-q[1])
    for i in range(n):
        f=i/n;z=Image.new('RGBA',(W0,H0),(0,0,0,0));bob=abs(np.sin(f*2*np.pi))*5
        def perna(s0,k0,c0,u,b,fase,dx,lado):
            x,y=passo(f+fase);s=(s0[0]+dx,s0[1]-bob);k,e=joelho(np.array(s),(c0[0]+dx+x,c0[1]+y),l(s0,k0),l(k0,c0),lado)
            osso(z,b,k0,c0,k,e);osso(z,u,s0,k0,s,k)
        perna(S,K,C,eF,eFL,.75,-42,-1);perna(H,J,D,eT,eTL,.5,-58,1 if 0 else -1)
        z2=Image.new('RGBA',z.size,(0,0,0,0));z2.alpha_composite(z);z=z2
        perna(H,J,D,TU,TL,0,0,-1)
        z.alpha_composite(corpo.transform(corpo.size,Image.AFFINE,(1,0,0,0,1,bob),Image.BICUBIC))
        perna(S,K,C,FU,FL,.25,0,-1)
        R.append(z)
    return R
QW,QH,ES=480,534,.57
CAB=[(630,120),(800,120),(800,222),(772,226),(752,222),(728,228),(712,236),(694,247),(680,250),(640,230)]
def pinta_pano(b,cor,calca=(.95,.90,.80),pele=None):
    """troca o azul da capa e da camisa; a calça fica crua"""
    A=np.asarray(b).astype(np.float32).copy();l=(A[...,:3]@np.array([.3,.59,.11]))[...,None]
    t=np.clip((A[...,2:3]-A[...,:1]-4)/18,0,1);c=s=np.zeros_like(l)
    q=l*np.array(cor);q=q*(1-c)+l*np.array(calca)*1.25*c;q=q*(1-s)+l*np.array([1.12,1.05,.92])*1.1*s;A[...,:3]=A[...,:3]*(1-t)+q*t
    if pele:
        f=msk(b,[[(684,192),(742,190),(742,236),(690,240)],[(620,345),(662,338),(664,384),(622,384)]],2)[...,:1]*np.clip((A[...,:1]-A[...,2:3]-10)/20,0,1);A[...,:3]=A[...,:3]*(1-f)+l*np.array(pele)*f
    return Image.fromarray(A.clip(0,255).astype(np.uint8))
def pelo(b,k):
    """muda o pelo do cavalo: k multiplica vermelho, verde e azul onde o marrom é do cavalo"""
    A=np.asarray(b).astype(np.float32).copy();cav=1-msk(b,[[(640,120),(800,120),(840,300),(884,470),(884,530),(908,560),(908,610),(760,618),(750,690),(664,690),(655,560),(650,400),(618,380),(620,340)]],2)[...,:1]
    A[...,:3]=A[...,:3]*(1-cav)+A[...,:3]*np.array(k)*cav;return Image.fromarray(A.clip(0,255).astype(np.uint8))
def lanca():
    k=4;z=Image.new('RGBA',(W0*2,H0*2),(0,0,0,0));d=ImageDraw.Draw(z);T=lambda L:[(x*2,y*2) for x,y in L]
    d.line(T([(662,650),(624,70)]),fill=(28,18,12,255),width=18);d.line(T([(662,650),(624,70)]),fill=(112,76,46,255),width=11);d.line(T([(660.5,650),(622.5,70)]),fill=(158,116,74,255),width=4)
    d.polygon(T([(620,6),(632,48),(628,74),(619,74),(612,49)]),fill=(18,20,26,255));d.polygon(T([(620,12),(628.5,48),(626,71),(621,71),(615,49)]),fill=(122,134,148,255));d.polygon(T([(620,12),(621.5,48),(622,71),(621,71),(615,49)]),fill=(176,188,200,255))
    F=[(626,84),(660,92),(690,84),(722,96),(700,112),(726,132),(694,130),(662,136),(630,130)];d.polygon(T(F),fill=(46,10,10,255));d.polygon(T([(x+(1.5 if x<650 else -2.5),y+(2 if y<100 else -2)) for x,y in F]),fill=(150,32,28,255));d.polygon(T([(628,86),(660,95),(688,88),(716,97),(690,104),(660,108),(629,104)]),fill=(188,48,38,255));d.line(T([(662,94),(660,134)]),fill=(96,18,18,255),width=5);d.line(T([(690,90),(690,128)]),fill=(112,22,20,255),width=4)
    return z.resize((W0,H0),1)
def lampiao():
    l=Image.open(R+'public/arte/lampiao.webp').convert('RGBA');h=104;l=l.resize((int(l.width*h/l.height),h),1);z=Image.new('RGBA',(W0,H0),(0,0,0,0));z.alpha_composite(l,(622-l.width//2,372))
    yy,xx=np.mgrid[0:H0,0:W0];g=np.exp(-(np.hypot(xx-622,yy-430)/120)**2);return z,g
def monta_folha(P,amb=(1,1,1),g=None):
    o=Image.new('RGBA',(QW*8,QH),(0,0,0,0))
    for i,z in enumerate(quadros(P)):
        A=np.asarray(z).astype(np.float32).copy();q=np.array(amb)[None,None]
        if g is not None:q=q+g[...,None]*np.array([.85,.50,.16])
        A[...,:3]*=q;A=A[:,::-1].clip(0,255);al=A[...,3:]/255;B=np.dstack([A[...,:3]*al,A[...,3]])  # reduz com a cor já multiplicada, sem franja
        w,h=int(W0*ES),int(H0*ES);B=np.dstack([np.asarray(Image.fromarray(B[...,c]).resize((w,h),1)) for c in range(4)]);v=np.clip(B[...,3:],1e-3,255);B[...,:3]=B[...,:3]/v*255
        z=Image.fromarray(B.clip(0,255).astype(np.uint8));o.paste(z.crop((X0,Y0,X0+QW,Y0+QH)),(i*QW,0))
    return o
X0=int((W0-752)*ES)-QW//2;Y0=int(898*ES)-int(QH*.95)
MAO=[(616,338),(664,334),(668,386),(618,386)]
def com_lanca(b,l=None):
    z=Image.new('RGBA',(W0,H0),(0,0,0,0));z.alpha_composite(b);z.alpha_composite(l or lanca());z.alpha_composite(pega(b,MAO,1.5));z.alpha_composite(pega(b,[(664,400),(790,400),(790,700),(664,700)],1.5));return z
def folha(nome,cor,pelagem=(1,1,1),pele=None,extra=None,amb=(.80,.84,.95)):
    P=list(pecas());P[4]=pinta_pano(P[4],cor,pele=pele);P=[pelo(p,pelagem) for p in P];g=None
    if extra=='lanca':P[4]=com_lanca(P[4])
    if extra=='lampiao':l,g=lampiao();z=P[4].copy();z.alpha_composite(l);z.alpha_composite(pega(P[4],MAO,1.5));P[4]=z
    o=monta_folha(P,amb,g);o.save(R+f'public/arte/{nome}.webp',quality=86,method=5);return o
def jogador():
    """o mesmo cavaleiro sem cabeça, com máscara de cor: a cabeça que o jogador montou entra no jogo"""
    P=list(pecas());b=some(P[4],[[(630,110),(812,110),(812,226),(774,224),(755,222),(738,226),(722,232),(708,243),(703,251),(694,251),(688,240),(676,250),(630,250)]])
    A=np.asarray(b).astype(np.float32);t=np.clip((A[...,2]-A[...,0]-4)/18,0,1)
    c=s=np.zeros_like(t)
    pano=t*(1-c)*(1-s);mao=msk(b,[[(620,345),(662,338),(664,384),(622,384)]],2)[...,0]*np.clip((A[...,0]-A[...,2]-10)/20,0,1)
    b=pinta_pano(b,(1.2,1.2,1.2));cav=1-msk(b,[[(640,120),(800,120),(840,300),(884,470),(884,530),(908,560),(908,610),(760,618),(750,690),(664,690),(655,560),(650,400),(618,380),(620,340)]],2)[...,0];M=np.dstack([mao*255,cav*(1-pano)*(1-mao)*255,pano*255*(1-cav),A[...,3]]).clip(0,255).astype(np.uint8);M=Image.fromarray(M)
    pr=lambda p,v=0:Image.merge('RGBA',[Image.new('L',p.size,x) for x in (0,v,0)]+[p.getchannel('A')]);J2=json.load(open(FJ));J2['montado']={}
    P=[pelo(p,(.92,.92,.95)) for p in P[:4]]+[pelo(b,(.92,.92,.95))]
    for n,l in(('montado',0),('montado-lanca',1)):
        Q=P[:4]+[com_lanca(P[4]) if l else P[4]];N=[pr(p,255) for p in P[:4]]+[com_lanca(M,pr(lanca())) if l else M]
        o=monta_folha(Q);m=monta_folha(N);o.save(D+n+'.webp',quality=86,method=5);k=Image.new('RGB',m.size,0);k.paste(m,(0,0),m);k.save(D+n+'-cor.webp',quality=70,method=5)
        B=np.asarray(o).astype(np.float32)[:,:QW];K=np.asarray(k).astype(np.float32)[:,:QW]/255;L=B[...,:3]@np.array([.3,.59,.11]);med=lambda w:round(float(np.average(L[w>.6],weights=w[w>.6])),1) if (w>.6).sum()>20 else 90
        J2['montado'][n]={'w':QW*8,'h':QH,'luz':[med(K[...,0]*(B[...,3]>200)),med(K[...,1]*(B[...,3]>200)),med(K[...,2]*(B[...,3]>200))],'x':round((W0-722)*ES-X0),'y':round(238*ES-Y0)}
    J2['montado']['sobe']=[round(abs(np.sin(i/8*2*np.pi))*5*ES,1) for i in range(8)];open(FJ,'w').write(json.dumps(J2,indent=1,ensure_ascii=False)+'\n');print(J2['montado'])
TROPAS={'tropa-verde':dict(cor=(.62,.82,.52),pelagem=(.62,.62,.68)),'tropa-lanca':dict(cor=(1.75,.42,.34),pele=(.80,.52,.38),extra='lanca'),'tropa-lampiao':dict(cor=(1.45,1.02,.60),pelagem=(1.25,1.12,.95),extra='lampiao')}
if __name__=='__main__':
    jogador();sys.exit() if 'jogador' in sys.argv else 0
    v=Image.new('RGB',(1960,1640),(62,72,84))
    for j,(n,k) in enumerate(TROPAS.items()):
        o=folha(n,**k)
        for i,q in enumerate((0,2,4,6)):c=o.crop((q*QW,0,q*QW+QW,QH));v.paste(c,(i*490,j*545),c)
    v.save('/tmp/w/in.png')
