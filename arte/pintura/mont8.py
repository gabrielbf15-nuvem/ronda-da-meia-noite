# rostos dos companheiros a cavalo, lanceiro montado da batalha, peça do mapa e vulto do lanceiro
from tropa import *
from rap import x2
FG=R+'src/arte/figuras.json'
P=[(300,40),(530,40),(530,185),(505,236),(458,250),(452,272),(440,280),(392,280),(382,272),(376,250),(336,236),(304,185)]
def cabeca8(n,Q=P):
    c=Image.open(f'rec/corpo-{n}.png').convert('RGBA');m=Image.new('L',c.size);ImageDraw.Draw(m).polygon(Q,fill=255);c.putalpha(ImageChops.multiply(c.getchannel('A'),m.filter(ImageFilter.GaussianBlur(1))));return c
J2=json.load(open(FJ));V=J2['companheiros']
for cl,n,pano in (('lanceiro','bento','#7d2c26'),('domador','firmina',None),('tropeiro','francisco',None),('mascate','gumercindo',None),('missioneiro','inacio',None),('rastreador','sete',None),('benzedeira','sinha',None),('payador','cirilo',None),('guerrilheiro','rosa',None)):
    c=cabeca8(n);b=c.getchannel('A').point(lambda v:255*(v>8)).getbbox();A=np.asarray(c.crop(b)).astype(np.float32).copy();A[...,:3]*=.8;c=Image.fromarray(A.astype(np.uint8));c.save(D+f'rosto-{cl}.webp',quality=88,method=5)
    V[cl].update(w=c.width,h=c.height,x=416-b[0],y=266-b[1],k=.4)
    if pano:V[cl]['pano']=pano
open(FJ,'w').write(json.dumps(J2,indent=1,ensure_ascii=False)+'\n')
# lanceiro montado: o Bento de poncho, no cavalo preto
def cavaleiro(cor,pelagem,pele=None,rosto=None):
    b=pinta_pano(Image.open('cm-tropa.png'),cor,pele=pele);b=pelo(b,pelagem)
    if rosto:
        b=some(b,[[(630,60),(812,60),(812,226),(774,224),(755,222),(738,226),(722,232),(708,243),(703,251),(694,251),(688,240),(676,250),(630,250)]])
        c=cabeca8(rosto).transpose(Image.FLIP_LEFT_RIGHT);k=.72;c=c.resize((int(832*k),int(1216*k)),1);z=Image.new('RGBA',(W0,H0));z.alpha_composite(c,(728-c.width//2,240-int(276*k)));z.alpha_composite(b);
        g=z.copy();b=g
    return com_lanca(b)
def exporta(b,nome,h,escala=None,luz=1):
    b=b.transpose(Image.FLIP_LEFT_RIGHT);bb=b.getchannel('A').point(lambda v:255*(v>10)).getbbox();A=np.asarray(b).astype(np.float32);al=A[...,3:]/255;f=nd.gaussian_filter(al[...,0],2)>.1
    b=b.crop(bb);g=x2(b.convert('RGB') if 0 else Image.fromarray((A[...,:3]*(al>.02)).clip(0,255).astype(np.uint8)).crop(bb));w=round(b.width*h/b.height);g=g.resize((w,h),1);G=np.asarray(g).astype(np.float32)*luz;m=np.asarray(b.getchannel('A').resize((w,h),1))
    o=Image.fromarray(np.dstack([G.clip(0,255).astype(np.uint8),m]));o.save(R+f'public/arte/{nome}.webp',quality=88,method=5);return o,bb
b=cavaleiro((1.5,.36,.30),(.34,.36,.44),(.62,.40,.29),'bento')
o,bb=exporta(b,'classe-lanceiro-montado',1240);F=json.load(open(FG));z=F['classe-lanceiro-montado'];K=1240/(bb[3]-bb[1]);z.update(w=o.width,h=o.height,pe=round(((W0-745)-bb[0])*K/o.width,3),escala=round(4.365*757*K/905,3));print(z)
q,_=exporta(cavaleiro((1.5,.36,.30),(.9,.85,.85)),'peca-ronda',640,luz=1.35);F['peca-ronda']={**F.get('peca-ronda',{}),'w':q.width,'h':640}
print(F.get('lanceiro-negro'),F['peca-ronda']);json.dump(F,open(FG,'w'),indent=1,ensure_ascii=False);open(FG,'a').write('\n')
v=Image.new('RGB',(1500,1000),(82,92,104));o.thumbnail((900,980));v.paste(o,(0,0),o);v.paste(q,(900,300),q);v.save('/tmp/w/t.png')
q,bb=exporta(cavaleiro((1.5,.36,.30),(.55,.56,.66),(.62,.40,.29)),'lanceiro-negro',638);F['lanceiro-negro'].update(w=q.width,h=638,pe=round(((W0-745)-bb[0])*638/(bb[3]-bb[1])/q.width,3));json.dump(F,open(FG,'w'),indent=1,ensure_ascii=False);open(FG,'a').write('\n')
