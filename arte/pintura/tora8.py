# tora inteira atrás de cada sentado
import numpy as np, glob
from PIL import Image
import scipy.ndimage as nd
s=np.asarray(Image.open('recs/sent-sinha.png').convert('RGBA')).astype(np.float32)
pe=s[:,60:166];pd=s[:,688:790];m=s[:,90:166];q=s[:,688:760]
def tora(L):
    n=L-pe.shape[1]-pd.shape[1];h=n//2;E=np.concatenate([m[:,::-1],m]*4,1)[:,:h];D=np.concatenate([q,q[:,::-1]]*4,1)[:,-(n-h):];t=np.concatenate([pe,E,D,pd],1);k=np.zeros_like(t);k[632:896]=t[632:896]
    k[...,:3]*=(.62+.38*np.abs(np.linspace(-1,1,L))**1.5)[None,:,None]
    return k
for f in sorted(glob.glob('recs/sent-*.png')):
    n=f[10:-4] if False else f.split('sent-')[1][:-4];a=np.asarray(Image.open(f).convert('RGBA')).astype(np.float32);al=a[...,3]/255
    if n not in('sinha','firmina'):
        c=al[930:1100].sum(0);cx=int((c*np.arange(832)).sum()/c.sum()) if n!='tomas' else 410
        c=al[660:780].sum(0)>60;xs=np.where(c)[0];cx=410
        L=690;t=np.zeros_like(a);x0=max(0,cx-L//2);t[:,x0:x0+L]=tora(L)[:,:832-x0]
        if n=='gumercindo': a[632:896,:225,3]*=np.clip((np.abs(a[632:896,:225,0]-a[632:896,:225,1]*1.0)>70),0,1)
        al=a[...,3:]/255;som=np.clip(nd.gaussian_filter(np.roll(al[...,0],14,0),12),0,1)[...,None]*.5
        tb=t[...,3:]/255;rgb=a[...,:3]*al+t[...,:3]*(1-som)*tb*(1-al);oa=al+tb*(1-al);a=np.dstack([rgb/np.maximum(oa,1e-3),oa*255])
    Image.fromarray(a.clip(0,255).astype(np.uint8)).save(f'rec/sent-{n}.png')
s=Image.new('RGB',(2000,730),(96,102,110))
for i,n in enumerate(['tomas','bento','francisco','cirilo','sete','rosa','inacio','gumercindo']):
    g=Image.open(f'rec/sent-{n}.png').resize((250,365));s.paste(g,(i*250,0),g)
for i,n in enumerate(['gumercindo','bento']):
    g=Image.open(f'rec/sent-{n}.png').resize((250,365));s.paste(g,(i*250,365),g)
s.save('/tmp/w/t.png')
