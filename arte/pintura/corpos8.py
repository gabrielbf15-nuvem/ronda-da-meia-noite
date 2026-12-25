# corpos do jogador com a roupa aprovada: sem cabeça, lenço cobrindo a emenda, máscaras de pele e pano
import json,sys,os
from mao import *
from poe8 import limpa
from rap import x2
R='/home/user/ronda-da-meia-noite/';D=R+'public/arte/jogador/';FJ=R+'src/arte/jogador.json';K=1.28
OM=[(436,262),(478,266),(520,282),(580,330),(604,470),(614,640),(636,786),(636,826),(512,832),(494,640),(466,470),(440,390),(452,330)]
HE=[(262,552),(312,570),(304,612),(298,650),(284,650),(272,672),(256,664),(258,640),(270,600)];HE2=[(506,494),(554,522),(546,534),(514,550),(506,540)]
HD=[(560,490),(720,490),(720,610),(560,610)]
HV=[(284,508),(304,508),(334,526),(362,536),(384,556),(386,570),(372,582),(334,590),(318,580),(300,556),(266,540),(272,522)];HB=[(546,444),(578,448),(594,460),(592,482),(576,498),(540,506),(524,498),(538,466)]
HC=[(320,526),(348,520),(392,536),(398,550),(384,572),(348,590),(322,586),(314,560)];HP=[(326,540),(350,546),(378,562),(376,574),(362,574),(398,588),(420,564),(420,554),(460,548),(496,556),(496,590),(440,606),(390,608),(340,588),(322,568)]
HT=[(660,528),(680,526),(692,508),(712,520),(712,570),(694,590),(664,580)];HL=[(600,494),(664,494),(666,566),(640,574),(606,560),(598,530)]
HVm=[(276,506),(304,508),(334,524),(364,534),(382,552),(384,566),(370,582),(336,590),(312,576),(286,552),(262,542),(266,522)];HBm=[(546,440),(566,438),(582,458),(594,466),(592,486),(576,500),(552,500),(536,484),(536,462)]
HDm=[(256,550),(306,566),(298,612),(258,612)];HDm2=[(268,634),(294,638),(304,700),(296,790),(262,790),(270,700)];HRm=[(230,634),(268,636),(284,662),(262,694),(246,698),(226,672)];HRm2=[(520,630),(600,630),(600,710),(520,710)]
OMF=[(x+14 if x>=580 and y<800 else x,y) for x,y in OM]
HI=[(596,494),(662,494),(664,566),(640,574),(612,568),(596,540)]
C={'lanceiro-homem':('corpo-tomas','azul',[HT],None),'payador-homem':('corpo-cirilo',OM,[HV,HB],None),'domador-homem':('corpo-francisco',OMF,[HC],None),
'rastreador-homem':('corpo-sete',[(328,276),(506,276),(514,400),(512,540),(320,540),(318,400)],[HE,HE2],None),
'missioneiro-homem':('jog-missioneiro_h',[(230,236),(604,236),(604,696),(230,696)],[HI,[(300,903),(540,903),(540,1180),(300,1180)]],None),'benzedeira-homem':('jog-benzedeira_h','azul',[HP],None),
'lanceiro-mulher':('jog-lanceiro_m','azul',[HL],None),'payador-mulher':('jog-payador_m','azul',[HVm,HBm],None),'domador-mulher':('jog-domador_m','azul',[HDm,HDm2],None),'rastreador-mulher':('jog-rastreador_m','azul',[[(x+14,y+94) for x,y in HRm]],None),
'missioneiro-mulher':('jog-missioneiro_m','azul',[HI],None),'benzedeira-mulher':('corpo-sinha',[(230,250),(362,262),(374,300),(376,420),(330,560),(300,640),(230,640)],[HP],None)}
LU=np.array([.3,.59,.11],np.float32)
S=ab('corpo7-sete.png');L0=pol([(352,250),(374,250),(396,268),(416,276),(440,270),(462,250),(484,258),(486,300),(460,322),(470,392),(436,392),(418,330),(404,396),(370,396),(384,322),(354,302)],.8)[...,0]*np.clip((S[...,0]-S[...,1]-34)/14,0,1)*np.clip((S[...,0]-S[...,1]*1.75)/14,0,1);L0=nd.gaussian_filter(nd.grey_closing(L0,size=(9,9)),.7)
def faz(n):
    f,pano,maos,ex=C[n];r,al=limpa(Image.open(f'rec/{f}.png'));l=r@LU
    # corta cabeça, chapéu e cabelo acima da gola
    cab=pol([(300,40),(530,40),(530,232),(500,246),(470,256),(446,274),(416,284),(388,274),(362,256),(332,246),(300,232)],1)[...,0]
    if f=='jog-lanceiro_m':cab=pol([(300,40),(560,40),(560,232),(500,246),(470,256),(446,274),(416,284),(388,274),(362,256),(332,246),(300,232)],1)[...,0]
    al=al*(1-cab)
    esc=np.clip((44-l)/14,0,1)
    if ex=='cabelo' or n.endswith('mulher'):
        # ponta de cabelo que ficou no ombro vira pano
        m=pol([(318,230),(384,250),(384,345),(318,345)],2)[...,0]+pol([(450,250),(514,230),(514,345),(450,345)],2)[...,0];m=np.clip(m,0,1)*nd.gaussian_filter(np.clip((62-l)/16,0,1),1.5)
        if ex=='cabelo': t=r[352:372,330:500].reshape(-1,3).mean(0);r=r*(1-m[...,None])+t*.86*m[...,None]
    if f.startswith('jog') and n.endswith('mulher'):
        cl=nd.binary_dilation((r[...,2]>r[...,0]+22)&(l>34)|(l>95),iterations=2)
        fora=(Y<272)&((X<384)|(X>450))&~cl
        fora|=(Y<240);cheio=(al>.4)&~fora;cheio[:,:]=cheio;yy,xx=np.ogrid[-6:7,-6:7];ab_=nd.binary_opening(cheio,structure=(yy*yy+xx*xx<=36));fora|=(Y<274)&~nd.binary_dilation(ab_)
        if f=='jog-lanceiro_m': fora&=X<600
        if f=='jog-payador_m': fora&=X<540
        al=al*(1-nd.gaussian_filter(nd.binary_opening(fora,iterations=1).astype(np.float32),.7))
    # lenço
    topo=np.where(L0.max(0)>.5,(L0>.5).argmax(0),0)
    for x in range(338,500):
        y=topo[x] if topo[x] else 250
        al[:y+1,x]=0
    r=r*(1-L0[...,None])+S*L0[...,None];al=np.maximum(al,L0);l=r@LU
    if pano=='azul': az=np.clip((r[...,2]-r[...,0]-10)/16,0,1)*np.clip((Y-240)/4,0,1)*np.clip((905-Y)/20,0,1)
    if f=='corpo-tomas': az=nd.gaussian_filter(nd.grey_closing(np.clip((r[...,2]-r[...,0]*1.04-1)/5,0,1),size=(13,13)),1.5)*np.clip((905-Y)/20,0,1)*np.clip((Y-262)/12,0,1)
    if pano!='azul': az=pol(pano,1.2)[...,0]
    if n=='benzedeira-mulher': az=np.maximum(az,pol([(470,262),(600,250),(612,680),(560,612),(500,580),(476,430),(456,300)],1.2)[...,0])
    pe=np.zeros_like(l);pc=np.clip((r[...,0]-r[...,2]-16)/14,0,1)*np.clip((r[...,0]-r[...,1]*1.12)/8,0,1)
    for P in maos: pe=np.maximum(pe,pol(P,1.2)[...,0]*pc)
    pe=nd.gaussian_filter(nd.grey_closing(pe,size=(5,5)),.6)
    if n.startswith('payador'): # violão e corda não são pele
        pe*=np.clip((150-l)/14,0,1)
    az=az*(1-L0)*(1-pe)*(1-np.clip((r[...,0]-r[...,1]-26)/14,0,1)*(1 if pano=='azul' else 0));az=nd.gaussian_filter(az,.7)
    if n=='payador-homem': az*=1-pol([(430,520),(510,474),(590,434),(620,416),(700,375),(700,410),(620,450),(590,463),(510,498),(440,560)],1)[...,0]
    if n=='missioneiro-homem': az*=1-pol([(392,384),(440,384),(440,456),(404,456)],2)[...,0]*np.clip((90-l)/20,0,1)
    if n=='rastreador-homem': az*=np.clip((135-l)/20,0,1)
    az*=1-np.clip((r[...,1]-np.maximum(r[...,0],r[...,2])-6)/8,0,1)
    M=[pe*al,np.zeros_like(pe),np.clip(az,0,1)*np.clip(al*2,0,1)]
    ys,xs=np.where(al>.06);b=(xs.min(),ys.min(),xs.max()+1,ys.max()+1)
    def esc_(z): return np.asarray(Image.fromarray((np.clip(z,0,1)*255).astype(np.uint8)).crop(b).resize(sz,1)).astype(np.float32)/255
    sz=(round((b[2]-b[0])*K),round((b[3]-b[1])*K));g=x2(Image.fromarray(r.clip(0,255).astype(np.uint8))).crop([v*2 for v in b]).resize(sz,1);a2=esc_(al);M2=[esc_(m) for m in M]
    g.putalpha(Image.fromarray((a2*255).astype(np.uint8)));g.save(D+f'corpo-{n}.webp',quality=86,method=5);mc=Image.fromarray((np.dstack(M2)*255).astype(np.uint8));mc.putalpha(255);mc.save(D+f'corpo-{n}-cor.webp',quality=75,method=5)
    ll=np.asarray(g.convert('RGB')).astype(np.float32)@LU;med=lambda m:round(float(np.median(ll[(m>.6)&(a2>.8)])),1) if ((m>.6)&(a2>.8)).sum()>30 else 90
    pes=al[1090:1160,200:620].sum(0);px=200+(pes*np.arange(420)).sum()/pes.sum()
    J=json.load(open(FJ));J['corpos']['corpo-'+n]={'w':sz[0],'h':sz[1],'luz':[med(m) for m in M2],'x':round((416-b[0])*K),'y':round((291-b[1])*K),'pe':round(float((px-b[0])/(b[2]-b[0])),3),'altura':198,'cabeca':.76 if n.endswith('homem') else .85};open(FJ,'w').write(json.dumps(J,indent=1,ensure_ascii=False)+'\n');print(n,J['corpos']['corpo-'+n],flush=True)
    t=Image.new('RGB',(sz[0]*2,sz[1]),(96,102,110));t.paste(g,(0,0),g);t.paste(mc.convert('RGB'),(sz[0],0));t.save(f'/tmp/w/j-{n}.png');json.dump(J['corpos']['corpo-'+n],open(f'/tmp/w/j-{n}.json','w'))
if __name__=='__main__':
    for n in sys.argv[1:] or C: faz(n)
