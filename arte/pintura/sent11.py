# sentados de três quartos: coxa deitada, joelho dobrado, pés no chão. Joelhos para a esquerda; saia sai espelhada depois
import json,cv2,numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage as nd
from esboco6 import Q,curva,esc,W,H
CER=(176,164,142);Y,X=np.mgrid[0:H,0:W].astype(np.float32)
def tora(q):
    d=q.d;d.polygon(curva([(300,650),(500,640),(700,646),(738,690),(742,790),(706,850),(500,862),(300,858),(262,800),(258,700)]),fill=(66,46,34));d.ellipse((676,646,748,852),fill=(100,74,52));d.ellipse((694,690,732,808),fill=(66,46,34))
    for y,k in((700,.6),(750,1.35),(800,.6)): d.line(curva([(280,y),(480,y+8),(680,y-4)],False),fill=esc((66,46,34),k),width=9)
def perna(q,kx,ky,fx,fy,bota,nu=None):
    """canela do joelho ao pé; ponta do pé para a esquerda"""
    c=nu or CER
    q.pano([(kx-46,ky-20),(kx+40,ky-30),(kx+56,ky+40),(fx+44,fy-130),(fx+40,fy-92),(fx-40,fy-92),(fx-46,fy-140),(kx-58,ky+50)] if not nu else [(kx-36,ky),(kx+36,ky),(fx+32,fy-120),(fx+22,fy-50),(fx-22,fy-50),(fx-30,fy-130)],c,[[(kx-14,ky+50),(fx-16,fy-150),(fx-14,fy-105)],[(kx+22,ky+40),(fx+18,fy-150),(fx+16,fy-105)]] if not nu else [],False,9)
    b=nu or bota;q.d.polygon(curva([(fx-26,fy-96),(fx+28,fy-96),(fx+32,fy-40),(fx+36,fy-4),(fx-20,fy),(fx-88,fy),(fx-98,fy-22),(fx-62,fy-44),(fx-30,fy-58)]),fill=b)
    if not nu:
        for k in range(-42,44,7): q.d.line((fx+k,fy-96,fx+k+(k%3-1),fy-64),fill=(196,186,166),width=3)
def coxas(q,c):
    # coxa de trás e coxa da frente, com o chiripá caindo pelo lado
    q.pano([(330,570),(400,560),(420,640),(330,690),(200,700),(140,690),(118,650),(140,610),(230,590)],esc(c,.72),[[(360,600),(260,625),(160,650)]],larg=12)
    q.pano([(350,580),(500,560),(556,610),(574,690),(550,760),(470,776),(380,770),(290,768),(224,752),(206,700),(226,654),(290,630)],c,[[(480,590),(360,640),(240,690)],[(520,620),(410,680),(270,730)],[(540,670),(470,730),(390,755)],[(430,590),(330,632),(250,664)]],larg=14)
def base(t):
    q=Q();tora(q);b=(84,54,38);p=(150,96,66) if t=='nu' else None
    perna(q,176,680,188,1010,b,p);perna(q,262,716,284,1050,b,p)
    if t=='chi': coxas(q,(104,32,30))
    if t=='pon':
        q.pano([(416,262),(500,272),(566,330),(604,470),(622,620),(626,740),(560,800),(470,806),(380,800),(300,806),(214,800),(150,770),(112,716),(118,650),(180,612),(230,590),(236,470),(270,330),(334,272)],(36,46,74),[[(390,290),(330,440),(250,600),(160,690)],[(430,290),(400,470),(320,630),(222,760)],[(460,290),(470,480),(420,660),(340,780)],[(490,290),(540,480),(540,660),(500,786)],[(360,290),(290,420),(262,560)],[(530,320),(584,500),(596,740)]],larg=17)
        q.d.polygon(curva([(350,262),(416,246),(486,262),(500,292),(416,312),(334,292)]),fill=(62,56,54))
    if t=='nu':
        q.pano([(330,580),(500,560),(560,620),(574,700),(540,776),(420,784),(300,790),(210,780),(140,740),(130,670),(210,620)],(108,84,58),[[(480,600),(350,650),(210,720)],[(530,650),(430,730),(330,775)]],larg=14)
        q.pano([(416,262),(500,272),(566,330),(600,470),(606,600),(590,680),(500,700),(400,704),(300,690),(236,660),(222,600),(236,470),(270,330),(334,272)],(170,146,106),[[(400,290),(350,460),(300,660)],[(440,290),(430,480),(410,680)],[(480,290),(530,480),(530,670)],[(350,300),(290,440),(256,620)]],larg=16)
    if t=='sai':
        q.pano([(334,560),(500,556),(566,620),(594,720),(610,900),(600,1030),(480,1046),(360,1050),(240,1052),(150,1040),(128,900),(118,740),(136,660),(210,612)],(82,62,48),[[(480,590),(340,640),(190,700),(180,1020)],[(500,600),(390,680),(270,780),(262,1030)],[(520,620),(460,740),(380,860),(370,1030)],[(540,640),(540,800),(500,1030)],[(420,590),(280,630),(150,680)]],larg=18)
        for x in(150,250): q.d.polygon(curva([(x-60,1080),(x-20,1044),(x+40,1040),(x+44,1084)]),fill=(66,44,34))
    return q
QUEM=dict(chi='gumercindo',pon='tomas',nu='inacio',sai='firmina')
def corpo(n): return np.asarray(Image.open(f"corpo{6 if n in('tomas','francisco') else 7}-{n}.png").convert('RGB')).astype(np.float32)
D='white linen drawers with fringe, brown leather boots'
T=dict(chi='bearded man, dark red cloth wrapped around hips and thighs, '+D,pon='bearded man with hat, long dark navy wool poncho draped over his thighs and knees, '+D,nu='guarani man, raw beige wool poncho, brown cloth skirt over thighs, bare legs, barefoot',sai='woman, long brown wool skirt over her knees, falling to the ankles')
if __name__=='__main__':
    S=Image.new('RGB',(1664,1216));i=900
    for j,t in enumerate(QUEM):
        a=np.asarray(base(t).im.filter(ImageFilter.GaussianBlur(1.8))).astype(np.float32);C=corpo(QUEM[t]);co={'chi':580,'sai':580,'pon':262,'nu':262}[t];m=np.clip((co-Y)/12,0,1)[...,None]
        if t=='sai': m=m[:, ::-1];C=C[:, ::-1]
        im=Image.fromarray((a*(1-m)+C*m).clip(0,255).astype(np.uint8));im.save(f'zs11-{t}.png');Image.fromarray(cv2.Canny(np.asarray(im.filter(ImageFilter.GaussianBlur(1.4))),30,80)).save(f'zcs11-{t}.png');S.paste(im.resize((416,608)),(j*416,0))
        for k,(s,cs) in enumerate(((1.0,.6),(.88,.5))): json.dump({"in":f"zs11-{t}.png","ref":f"corpo{6 if t=='pon' else 7}-{QUEM[t]}.png","s":s,"n":10 if s<1 else 8,"ip":.35,"seed":5,"cn":f"zcs11-{t}.png","cs":cs,"ce":.65,"p":"sitting on a fallen log, knees bent, thighs forward, three-quarter view, "+T[t]+", full body, plain dark background, realistic painted illustration, black ink contour lines, muted colors","out":f"s11-{t}-{k}.png"},open(f'fila/{900+k*10+j}.json','w'))
    S.crop((0,0,1664,608)).save('/tmp/w/t.png')
