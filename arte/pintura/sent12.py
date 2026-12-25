# junta o tronco aprovado com as pernas dobradas; saída zf-<nome>.png com fundo escuro, para recortar
import sys
from sent11 import *
import json
def P(pts,b=1.5):
    im=Image.new('L',(W,H));ImageDraw.Draw(im).polygon([tuple(p) for p in pts],fill=255);return nd.gaussian_filter(np.asarray(im).astype(np.float32)/255.,b)
def limpa_chi():
    a=np.asarray(Image.open('s11-chi-0.png').convert('RGB')).astype(np.float32).copy()
    # terceira perna: some no tronco
    t=np.roll(a,150,1);m=P([(478,752),(520,722),(566,700),(576,760),(566,880),(478,880)],2)[...,None]*np.clip((872-Y)/6,0,1)[...,None]
    t[...]=t*1.0;a=a*(1-m)+t*m
    fora=1-np.maximum.reduce([P([(84,745),(140,640),(560,626),(690,628),(738,668),(750,740),(742,820),(712,858),(560,872),(100,900)],1),P([(110,580),(330,570),(330,980),(326,1064),(180,1064),(186,1020),(84,1020),(84,960),(140,940)],1),P([(110,560),(530,560),(586,740),(400,775),(110,700)],1)])
    return a
FONTE={}
def tom(a,k=.80,s=.86):
    l=(a@np.array([.3,.59,.11],np.float32))[...,None];return (l+(a-l)*s)*k
def pano(a,cor,reg):
    """troca o vermelho do chiripá por outra cor"""
    q=np.clip((a[...,0]-np.maximum(a[...,1],a[...,2])*1.45-10)/18,0,1)*reg;q=nd.gaussian_filter(nd.grey_closing(q,size=(5,5)),.8)[...,None];l=(a@np.array([.3,.59,.11],np.float32))[...,None];return a*(1-q)+np.clip(l*np.array(cor)+3,0,220)*q
LU=np.array([.3,.59,.11],np.float32)
def capa(a,P0,lim=26,cres=2):
    """camada: dentro do polígono folgado, onde há tinta, com o contorno preto junto"""
    m=(P(P0,0)>.5)&(a@LU>lim);m=nd.binary_closing(m,iterations=7);m=nd.binary_fill_holes(m);m=nd.binary_opening(m,iterations=3);lab,n=nd.label(m)
    if n>1: m=lab==1+np.argmax(nd.sum(m,lab,range(1,n+1)))
    return nd.gaussian_filter(nd.binary_dilation(m,iterations=cres).astype(np.float32),.9)
class C:
    def __init__(s): s.rgb=np.zeros((H,W,3),np.float32);s.a=np.zeros((H,W),np.float32)
    def poe(s,c,m,som=0):
        if som: k=nd.gaussian_filter(np.roll(m,14,0),10)*som*(1-m);s.rgb*=(1-k)[...,None]
        q=m+s.a*(1-m);s.rgb=(c*m[...,None]+s.rgb*(s.a*(1-m))[...,None])/np.maximum(q,1e-3)[...,None];s.a=q
    def img(s): return Image.fromarray(np.dstack([s.rgb,s.a*255]).clip(0,255).astype(np.uint8))
def rec(n):
    r=np.asarray(Image.open(f'rec/corpo-{n}.png').convert('RGBA')).astype(np.float32);return r[...,:3],r[...,3]/255
LOG=[(150,740),(300,710),(520,680),(556,627),(620,625),(690,632),(722,655),(744,700),(747,775),(736,826),(712,856),(690,860),(640,867),(560,873),(330,878),(200,902),(140,914),(100,882),(82,832),(84,790),(110,752)]
LEG=[(118,680),(230,700),(320,736),(323,800),(329,988),(320,998),(323,1030),(317,1054),(250,1061),(200,1053),(189,1034),(200,1012),(240,994),(240,950),(231,945),(214,952),(215,1000),(206,1012),(140,1017),(100,1011),(89,992),(100,975),(150,957),(141,945),(147,904)]
CH=[(180,588),(310,571),(520,571),(548,594),(566,640),(583,725),(579,742),(560,748),(545,706),(470,743),(390,769),(240,769),(215,745),(185,705),(130,686),(117,655),(128,620)]
def liso(L,n=6):
    from scipy.interpolate import interp1d
    Q=np.array(L+L[:1],float);t=np.r_[0,np.cumsum(np.hypot(*np.diff(Q,axis=0).T))];u=np.arange(0,t[-1],3.);z=np.stack([np.interp(u,t,Q[:,k]) for k in(0,1)],1);return nd.gaussian_filter1d(z,n/3,axis=0,mode='wrap')
def baixo(cha=None,nu=None,sem=False):
    a=tom(limpa_chi());fr=np.clip((a[...,0]-a[...,2]-34)/20,0,1)*P([(130,900),(240,900),(340,935),(340,995),(230,995),(130,955)],2);a=a*(1-fr[...,None])+(a@LU)[...,None]*np.array([1.22,1.1,.88])*fr[...,None];c=C();c.poe(pano(a,(1.35,1.02,.8),np.ones((H,W),np.float32)),P(liso(LOG),.9));a=a*(1+.45*np.clip((Y-990)/12,0,1))[...,None]
    if nu is None: c.poe(a,P(liso(LEG,3),.9),.5)
    if cha is not None and not sem:
        m=P(liso(CH),.9);b=pano(a,cha,np.ones((H,W),np.float32));c.poe(b,m,.6)
    return c
VER=(1.75,.42,.36);MAR=(1.5,1.12,.86);OLI=(1.35,1.15,.85)
MAOS=dict(bento=[[(240,520),(306,520),(308,570),(302,640),(298,716),(240,716)]],gumercindo=[[(230,520),(312,520),(306,640),(230,664)]],sete=[[(230,520),(306,520),(298,640),(286,700),(286,910),(150,910),(150,700)]],francisco=[[(500,540),(660,540),(660,850),(520,850)],[(250,560),(330,560),(338,744),(250,744)]],cirilo=[[(236,480),(440,480),(430,590),(330,660),(230,650)],[(500,540),(640,540),(640,840),(516,840)]])
def homem(n):
    c=baixo(dict(bento=VER,gumercindo=VER,cirilo=MAR,francisco=MAR,sete=OLI)[n]);r,al=rec(n);co=dict(bento=590,gumercindo=590,cirilo=590,francisco=588,sete=590)[n]
    m=np.clip((co-Y)/3+.5,0,1)
    for p in MAOS[n]: m=np.maximum(m,P(p,1))
    if n=='bento': m=np.maximum(m,np.clip((X-612)/2,0,1)*np.clip((1078-Y)/2,0,1))
    c.poe(r,al*m,.45);return c
PON=[(338,272),(352,262),(480,262),(500,270),(538,298),(578,366),(600,470),(620,570),(632,680),(630,720),(604,752),(560,782),(520,803),(440,808),(340,804),(250,803),(236,782),(226,798),(190,790),(140,762),(118,728),(107,690),(118,652),(160,618),(204,584),(226,520),(236,430),(262,350),(296,298)]
def poncho(n):
    c=baixo(sem=True);r,al=rec(n);p=np.asarray(Image.open('s11-pon-0.png').convert('RGB')).astype(np.float32);l=(p@LU)[...,None]
    # mão e lança ou arma entram por trás do pano
    x0={'tomas':596,'rosa':560}[n];m=np.clip((X-x0)/2,0,1)*np.clip((Y-(506 if n=='tomas' else 2000))/2,0,1)*np.clip((640-Y)/3,0,1);arma=np.clip((X-{'tomas':628,'rosa':566}[n])/2,0,1)*np.clip((1078-Y)/2,0,1)
    if n=='tomas': arma*=1-P([(600,170),(654,170),(652,500),(600,500)],.6)
    if n=='tomas': c.poe(r,al*np.maximum(m,arma),.4)
    cor=np.array((.86,1.02,1.62) if n=='tomas' else (2.1,.62,.52));q=np.clip(l*cor*.92+(3 if n=='tomas' else 2),0,200);g=P([(322,258),(510,258),(512,300),(470,326),(400,326),(330,312)],3)[...,None];q=q*(1-g)+np.minimum(q,cor*46)*g;c.poe(q,P(liso(PON),.9),.55)
    if n=='tomas':
        cab=P([(300,40),(530,40),(530,236),(500,250),(520,290),(470,322),(430,350),(406,350),(364,322),(316,290),(338,250),(300,236)],1.2)
        c.poe(r,al*cab,.4)
        m=P([(652,500),(720,500),(720,600),(652,600)],1);c.poe(r,al*m)
    else:
        cab=P([(290,40),(540,40),(540,232),(504,250),(486,262),(474,300),(460,350),(432,360),(418,352),(396,360),(368,350),(364,300),(346,262),(326,250),(290,232)],1.2);c.poe(r,al*cab,.4)
        m=np.maximum(P([(592,90),(644,90),(640,420),(630,600),(604,740),(598,800),(600,830),(612,960),(608,1152),(536,1152),(544,900),(566,740),(584,600),(596,480)],1),P([(566,482),(644,478),(646,566),(572,566)],1)*nd.gaussian_filter(nd.grey_opening(nd.grey_closing(np.clip((r[...,1]-r[...,0]*.40)/12,0,1),size=(7,7)),size=(7,7)),.7))*al;sh=lambda z:np.roll(np.roll(z,-84,0),32,1);c.poe(sh(r),sh(m),.4)
    return c
def inacio():
    c=C();b=tom(np.asarray(Image.open('s11-nu-0.png').convert('RGB')).astype(np.float32),.8,.9)
    c.poe(b,P(liso([(300,700),(560,640),(606,633),(660,631),(706,640),(735,662),(746,702),(747,775),(736,828),(718,850),(690,856),(560,867),(430,869),(360,870),(300,862)]),.9))
    for L in([(146,730),(216,760),(214,900),(222,925),(228,1005),(180,1016),(110,1014),(88,993),(100,978),(160,945),(158,850)],[(228,775),(306,780),(312,900),(318,1010),(323,1045),(305,1054),(215,1057),(189,1040),(192,1018),(256,990),(252,860)]): c.poe(b,P(liso(L,3),.9),.4)
    l=(b@LU);l=np.minimum(l,96+(l-96)*.2)[...,None];c.poe(l*np.array([1.22,.98,.70])*.8,P(liso([(232,620),(600,640),(586,690),(562,760),(520,788),(300,792),(232,782),(160,740),(126,700),(138,664),(184,640)]),.9),.5)
    r,al=rec('inacio');m=np.clip((700-Y)/2,0,1);m=np.maximum(m,np.clip((X-616)/2,0,1)*np.clip((1076-Y)/2,0,1));c.poe(r,al*m,.55);return c
def saia(n):
    c=C();nu=tom(np.asarray(Image.open('s11-nu-0.png').convert('RGB')).astype(np.float32),.8,.9);b=np.asarray(Image.open('s11-sai-0.png').convert('RGB')).astype(np.float32)
    c.poe(nu,P(liso([(300,720),(570,700),(604,650),(616,634),(660,631),(706,640),(735,662),(746,702),(747,775),(736,828),(718,850),(690,856),(560,867),(430,869),(360,870),(300,862)]),.9))
    l=(b@LU)[...,None];bo=tom(limpa_chi())*1.4;bm=P(liso([(189,1034),(200,1012),(240,990),(318,990),(323,1030),(317,1054),(250,1061),(200,1053)],3),.9);sh=lambda z:np.roll(np.roll(z,36,0),-88,1);c.poe(sh(bo),sh(bm))
    c.poe(np.clip(l*np.array((1.1,.92,.74) if n=='firmina' else (.95,.72,.62)),0,190),P(liso([(390,575),(524,570),(560,592),(590,640),(602,760),(608,900),(615,1020),(596,1044),(520,1049),(400,1049),(306,1053),(290,1090),(250,1103),(208,1094),(176,1058),(142,1032),(130,960),(114,860),(108,800),(118,740),(122,690),(152,648),(230,611),(310,590)]),.9),.5)
    r,al=rec(n)
    if n=='firmina':
        m=np.maximum(np.clip((588-Y)/2,0,1),P([(230,560),(312,560),(317,640),(319,745),(300,800),(230,800)],1));r,al,m=[z[:, ::-1] for z in(r,al,m)]
    else: m=np.maximum.reduce([np.clip((592-Y)/2,0,1),P([(318,530),(500,530),(500,596),(440,612),(390,614),(330,594)],1),P([(484,560),(650,560),(650,810),(604,810),(566,700),(520,620)],1),P([(180,560),(340,560),(322,612),(288,650),(262,740),(180,740)],1)])
    c.poe(r,al*m,.5);return c
def exporta():
    from rap import x2
    R='/home/user/ronda-da-meia-noite/';F=R+'src/arte/figuras.json';J=json.load(open(F));K=1.1
    for n in('tomas','rosa','bento','cirilo','francisco','gumercindo','sete','inacio','firmina','sinha'):
        g=Image.open(f's12-{n}.png');a=g.getchannel('A');b=a.point(lambda v:255*(v>12)).getbbox();w,h=round((b[2]-b[0])*K),round((b[3]-b[1])*K);z=x2(g.convert('RGB'));z=z.crop([v*z.width//W for v in b]).resize((w,h),1);z.putalpha(a.crop(b).resize((w,h),1));z.save(R+f'public/arte/sentado-{n}.webp',quality=88,method=5);J['sentado-'+n]={'w':w,'h':h,'pe':round((400-b[0])/(b[2]-b[0]),3),'escala':6.7}
    open(F,'w').write(json.dumps(J,indent=1,ensure_ascii=False)+'\n')
if __name__=='__main__' and 'e' in sys.argv: exporta();sys.exit()
if __name__=='__main__':
    S=Image.new('RGB',(2000,1170),(96,102,110))
    for i,n in enumerate(['gumercindo','bento','cirilo','francisco','sete']):
        if 'h' not in sys.argv: break
        g=homem(n).img();g.save(f's12-{n}.png');g=g.resize((400,584));S.paste(g,(i*400,0),g)
    if 'p' in sys.argv:
        for i,n in enumerate(['tomas','rosa']): g=poncho(n).img();g.save(f's12-{n}.png');S.paste(g.resize((800,1170)),(i*800,0),g.resize((800,1170)))
    if 's' in sys.argv:
        for i,n in enumerate(['firmina','sinha']): g=saia(n).img();g.save(f's12-{n}.png');S.paste(g.resize((800,1170)),(i*800,0),g.resize((800,1170)))
    if 'i' in sys.argv: g=inacio().img();g.save('s12-inacio.png');S.paste(g.resize((800,1170)),(0,0),g.resize((800,1170)))
    S.save('/tmp/w/t.png')
