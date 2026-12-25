# figuras prontas no jogo: em pé (batalha) e sentadas (acampamento)
import json,sys,numpy as np
from PIL import Image
from scipy import ndimage as nd
from rap import x2
R='/home/user/ronda-da-meia-noite/';FJ=R+'src/arte/figuras.json';J=json.load(open(FJ))
CL=dict(bento='lanceiro',sinha='benzedeira',cirilo='payador',firmina='domador',sete='rastreador',inacio='missioneiro',gumercindo='mascate',rosa='guerrilheiro',francisco='tropeiro')
U=198/1090 # unidades do jogo por ponto da pintura
def limpa(a):
    al=np.asarray(a.getchannel('A')).astype(np.float32)/255;al=np.clip((al-.12)/.76,0,1);lb,n=nd.label(al>.3);k=nd.sum(al>.3,lb,range(1,n+1));fica=np.isin(lb,[i+1 for i in range(n) if k[i]>900]);al*=nd.binary_dilation(fica,iterations=3)
    r=np.asarray(a.convert('RGB')).astype(np.float32)
    # a borda pega a cor de dentro, sem o azul do fundo
    d=nd.binary_erosion(al>.9,iterations=2);i=nd.distance_transform_edt(~d,return_distances=False,return_indices=True);b=np.clip((.97-al)/.3,0,1)[...,None];r=r*(1-b)+r[i[0],i[1]]*b
    return r,al
def grava(nome,r,al,K,corte=None,U=U):
    rgb=x2(Image.fromarray(r.clip(0,255).astype(np.uint8)));A=Image.fromarray((al*255).astype(np.uint8)).resize(rgb.size,3);rgb.putalpha(A)
    b=Image.fromarray(((al>.06)*255).astype(np.uint8)).getbbox();ys=np.arange(al.shape[0]);
    pes=al[b[3]-60:b[3]-8,200:620];pe=200+(pes.sum(0)*np.arange(420)).sum()/pes.sum()
    im=rgb.crop([v*2 for v in b]).resize((round((b[2]-b[0])*K),round((b[3]-b[1])*K)),1)
    im.save(R+f'public/arte/{nome}.webp',quality=88,method=5);J[nome]={'w':im.width,'h':im.height,'pe':round((pe-b[0])/(b[2]-b[0]),3),'escala':round(K/U,3)};print(nome,J[nome],flush=True)
def senta(r,al):
    # visto de frente, da cintura ao pé a perna encurta
    H=al.shape[0];y=np.arange(H,dtype=np.float32);o=np.where(y<590,y,590+(y-590)/.8);f=lambda z:nd.map_coordinates(z,np.meshgrid(o,np.arange(z.shape[1]),indexing='ij'),order=1,mode='constant');return np.stack([f(r[...,i]) for i in range(3)],-1),f(al)
if __name__=='__main__':
    for n in sys.argv[2:]:
        r,al=limpa(Image.open(f'rec/{"corpo" if sys.argv[1]=="pe" else "sent"}-{n}.png'))
        if sys.argv[1]=='pe': grava('classe-'+CL[n],r,al,1.2)
        else: r,al=senta(r,al);grava('sentado-'+n,r,al,1.1)
        J2=json.load(open(FJ));k=('classe-'+CL.get(n,'')) if sys.argv[1]=='pe' else 'sentado-'+n;J2[k]=J[k];open(FJ,'w').write(json.dumps(J2,indent=1,ensure_ascii=False)+'\n')
