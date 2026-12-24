"""Aumenta uma pintura em 4x com o Real-ESRGAN (BSD-3), rodando no processador pelo ncnn.

Uso: python arte/pintura/nitidez.py entrada.png saida.png
Precisa de: pip install ncnn numpy pillow, e da variavel MODELO_ESRGAN com o caminho de
realesrgan-x4plus.param (vem, com o .bin, no pacote realesrgan-ncnn-py 2.0.0 do PyPI).
"""
import os, sys
import ncnn
import numpy as np
from PIL import Image

_rede = None
def rede():
    global _rede
    if _rede is None:
        param = os.environ['MODELO_ESRGAN']
        _rede = ncnn.Net(); _rede.load_param(param); _rede.load_model(param[:-5] + 'bin')
    return _rede

def aumentar(im, peca=128, folga=10):
    a = np.asarray(im.convert('RGB')).astype(np.float32) / 255
    alt, larg = a.shape[:2]
    saida = np.zeros((alt * 4, larg * 4, 3), np.float32)
    b = np.pad(a, ((folga, folga), (folga, folga), (0, 0)), 'reflect')
    for y in range(0, alt, peca):
        for x in range(0, larg, peca):
            h, w = min(peca, alt - y), min(peca, larg - x)
            t = np.ascontiguousarray(b[y:y + h + 2 * folga, x:x + w + 2 * folga].transpose(2, 0, 1))
            e = rede().create_extractor(); e.input('data', ncnn.Mat(t).clone())
            r = np.array(e.extract('output')[1]).transpose(1, 2, 0)
            saida[y * 4:(y + h) * 4, x * 4:(x + w) * 4] = r[folga * 4:(folga + h) * 4, folga * 4:(folga + w) * 4]
    return Image.fromarray((saida.clip(0, 1) * 255 + .5).astype('uint8'))

if __name__ == '__main__':
    aumentar(Image.open(sys.argv[1])).save(sys.argv[2])
