"""Pinta uma base (render do Blender, esboco ou recorte) no estilo do jogo, com Stable Diffusion XL.

Uso: python arte/pintura/pintar.py base.png saida.png "descricao em ingles" [forca 0.3 a 0.6] [semente]
Precisa de: pip install torch diffusers transformers accelerate safetensors pillow, e da variavel MODELO_SDXL
com a pasta do Stable Diffusion XL base 1.0 (licenca CreativeML Open RAIL++-M: permite uso comercial, com
restricoes de uso). Sem placa de video leva de 2 a 3 minutos por imagem de 1024x1024.
Forca baixa preserva a base; perto de 0.5 ela vira pintura e muda detalhes. Pose e luz vem da base.
"""
import os, sys
import torch
from diffusers import DPMSolverMultistepScheduler, StableDiffusionXLImg2ImgPipeline
from PIL import Image

ESTILO = (', dark fantasy graphic novel illustration, painted, bold black ink outlines, detailed ink hatching, '
          'cold moonlight, warm lantern glow, muted earthy colors, night, pampas grassland')
EVITAR = ('photo, 3d render, blurry, text, letters, watermark, signature, deformed, extra fingers, cartoon, anime, '
          'bright daylight, lowres')

base, saida, descricao = sys.argv[1:4]
forca = float(sys.argv[4]) if len(sys.argv) > 4 else .5
semente = int(sys.argv[5]) if len(sys.argv) > 5 else 1
p = StableDiffusionXLImg2ImgPipeline.from_pretrained(os.environ['MODELO_SDXL'], torch_dtype=torch.bfloat16)
p.scheduler = DPMSolverMultistepScheduler.from_config(p.scheduler.config, use_karras_sigmas=True)
p.vae.to(torch.float32); p.vae.enable_tiling(); p.unet.to(memory_format=torch.channels_last)
if torch.cuda.is_available(): p.to('cuda')
p(prompt=descricao + ESTILO, negative_prompt=EVITAR, image=Image.open(base).convert('RGB'), strength=forca,
  num_inference_steps=26, guidance_scale=6, generator=torch.Generator().manual_seed(semente)).images[0].save(saida)
