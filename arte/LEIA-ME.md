# Arte pintada

O alvo do visual é a imagem de referência do Gabriel (24/12/2026): ilustração escura, traço a tinta, luar frio e lampião quente.

- `criatura-lobisomem.webp`: esculpido em `blender/lobisomem.py` (Blender, GPL; a licença não alcança a imagem gerada), pintado em duas passadas de `pintura/pintar.py` (forças 0,50 e 0,36, com a cor da primeira reduzida entre elas) e recortado com a transparência do render.
- `retrato-tomas.webp` e `retrato-inacio.webp`: recortados da imagem do Gabriel, que autorizou o uso; letreiro removido e nitidez aumentada com `pintura/nitidez.py` (Real-ESRGAN, BSD-3).
- O restante de `public/arte` ainda é o desenho antigo, feito por `pintar.mjs`.

Rodar `blender/lobisomem.py criatura-lobisomem` grava por cima da versão pintada: use outro nome para gerar uma base nova.
