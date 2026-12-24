"""Pinta as artes do jogo do zero, no estilo da imagem do Gabriel, e refaz o detalhe em tamanho grande.

Uso: python arte/pintura/pintar_hd.py pedidos.json
Cada pedido: in (base), ref (imagem que da o estilo), p (descricao em ingles, ate 77 tokens), s (forca, 1 = do zero),
n (passos), ip (peso do estilo), seed, out, e hd: [largura, altura] com sd (forca do detalhe) para a passada em ladrilhos.

Precisa de: pip install torch diffusers transformers accelerate safetensors pillow realesrgan-ncnn-py, e da pasta
MODELOS com: m/ (SDXL base 1.0), ip/ip.safetensors (IP-Adapter Plus SDXL ViT-H), ip/enc (codificador ViT-H),
ip/light8.safetensors (SDXL-Lightning, 8 passos). Licencas em arte/LEIA-ME.md. Usa uns 9 GB de memoria.
Para corpo inteiro: base lisa e escura, ref que mostre uma figura inteira, ip perto de 0.2.
"""
import glob,os,ncnn,realesrgan_ncnn_py,torch,sys,time,json,numpy as np
from diffusers import StableDiffusionXLImg2ImgPipeline, EulerDiscreteScheduler
from transformers import CLIPVisionModelWithProjection
from PIL import Image
MODELOS=os.environ['MODELOS']
P=glob.glob(os.path.dirname(realesrgan_ncnn_py.__file__)+'/**/realesr-animevideov3-x2.param',recursive=True)[0]
net=ncnn.Net();net.load_param(P);net.load_model(P[:-5]+'bin')
def x2(im,T=256,pad=10):
    a=np.asarray(im.convert('RGB')).astype(np.float32)/255;H,W=a.shape[:2];o=np.zeros((H*2,W*2,3),np.uint8);b=np.pad(a,((pad,pad),(pad,pad),(0,0)),'reflect')
    for y in range(0,H,T):
        for x in range(0,W,T):
            h,w=min(T,H-y),min(T,W-x);t=np.ascontiguousarray(b[y:y+h+2*pad,x:x+w+2*pad].transpose(2,0,1))
            e=net.create_extractor();e.input('data',ncnn.Mat(t).clone());_,r=e.extract('output');r=np.array(r).transpose(1,2,0)
            o[y*2:(y+h)*2,x*2:(x+w)*2]=(r[pad*2:(pad+h)*2,pad*2:(pad+w)*2].clip(0,1)*255+.5).astype(np.uint8)
    return Image.fromarray(o)
enc=CLIPVisionModelWithProjection.from_pretrained(MODELOS+'/ip/enc',torch_dtype=torch.bfloat16)
p=StableDiffusionXLImg2ImgPipeline.from_pretrained(MODELOS+'/m',image_encoder=enc,torch_dtype=torch.bfloat16)
p.load_lora_weights(MODELOS+'/ip/light8.safetensors');p.fuse_lora();p.unload_lora_weights()
p.scheduler=EulerDiscreteScheduler.from_config(p.scheduler.config,timestep_spacing='trailing')
p.load_ip_adapter(MODELOS+'/ip',subfolder='',weight_name='ip.safetensors',image_encoder_folder=None)
p.vae.to(torch.float32);p.vae.enable_tiling();p.unet.to(memory_format=torch.channels_last);p.set_progress_bar_config(disable=True)
S=', dark realistic fantasy illustration, detailed digital painting, fine black ink contour lines, cold blue moonlight, warm lantern light'
def pinta(im,ref,prompt,s,n,k,seed=1):
    p.set_ip_adapter_scale(k)
    return p(prompt=prompt+S,image=im,ip_adapter_image=ref,strength=s,num_inference_steps=n,guidance_scale=0,generator=torch.Generator().manual_seed(seed)).images[0]
def detalhe(im,W,H,prompt,s=.3,k=.5,T=1024,ov=160,seed=1):
    g=(im if im.size==(W,H) else x2(im).resize((W,H),1));a=np.zeros((H,W,3),np.float32);w=np.zeros((H,W,1),np.float32)
    def pos(L):
        n=max(1,int(np.ceil((L-ov)/(T-ov))));return [round(i*(L-T)/max(1,n-1)) for i in range(n)]
    for y in pos(H):
        for x in pos(W):
            t=g.crop((x,y,x+T,y+T));o=np.asarray(pinta(t,t,prompt,s,10,k,seed)).astype(np.float32)
            r=lambda L,c:np.minimum(1,np.minimum((np.arange(T)+1)/ov if c>0 else 1,(T-np.arange(T))/ov if c+T<L else 1))*np.ones(T)
            m=(r(H,y)[:,None]*r(W,x)[None])[...,None].astype(np.float32);a[y:y+T,x:x+T]+=o*m;w[y:y+T,x:x+T]+=m
    return Image.fromarray((a/w).clip(0,255).astype(np.uint8))
if __name__=='__main__':
    for j in json.load(open(sys.argv[1])):
        im=Image.open(j['in']).convert('RGB')
        if 's' in j: im=pinta(im,Image.open(j['ref']).convert('RGB'),j['p'],j['s'],j.get('n',8),j.get('ip',.5),j.get('seed',1))
        if 'hd' in j: im=detalhe(im,*j['hd'],j['p'],j.get('sd',.3))
        im.save(j['out']);print(j['out'],im.size,flush=True)
