import numpy as np
from PIL import Image,ImageDraw
from scipy import ndimage as nd
L=np.array([.3,.59,.11],np.float32)
ab=lambda f:np.asarray(Image.open(f).convert('RGB')).astype(np.float32)
def pol(P,b=2,s=(1216,832)):
    m=Image.new('L',(s[1],s[0]));ImageDraw.Draw(m).polygon([tuple(p) for p in P],fill=255);return nd.gaussian_filter(np.asarray(m).astype(np.float32)/255,b)[...,None]
def cor(A,m,c,g=1.,e=0): # troca a cor e guarda luz e dobra
    l=(A@L)[...,None];return A*(1-m)+(l*g+e)*np.array(c,np.float32)/(np.array(c)@L)*m
sv=lambda A,n:Image.fromarray(A.clip(0,255).astype(np.uint8)).save(n)
Y,X=np.mgrid[0:1216,0:832]
def clona(A,P,dx,dy=0,b=2):
    m=pol(P,b);return A*(1-m)+np.roll(A,(dy,dx),(0,1))*m
def verm(A,P,c,g=1.,e=0,t=18):
    m=pol(P,1)[...,0]*nd.gaussian_filter(np.clip((A[...,0]-A[...,1]-t)/18,0,1),.8);return cor(A,m[...,None],c,g,e)
def tinta(A,P,c,b=1.2,g=0): m=pol(P,b);return A*(1-m)+np.array(c,np.float32)*m
def canto(A,P=((720,1160),(832,1160),(832,1216),(720,1216))): m=pol(P,12);return A*(1-m)+nd.gaussian_filter(A,(12,12,0))*m
