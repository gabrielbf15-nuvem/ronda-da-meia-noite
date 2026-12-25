# Arte pintada

O alvo do visual é a imagem de referência do Gabriel (24/12/2026): ilustração escura, traço a tinta, luar frio e lampião quente.

- `criatura-lobisomem.webp`: esculpido em `blender/lobisomem.py` (Blender, GPL; a licença não alcança a imagem gerada), pintado em duas passadas de `pintura/pintar.py` (forças 0,50 e 0,36, com a cor da primeira reduzida entre elas) e recortado com a transparência do render.
- `retrato-tomas.webp` e `retrato-inacio.webp`: recortados da imagem do Gabriel, que autorizou o uso; letreiro removido e nitidez aumentada com `pintura/nitidez.py` (Real-ESRGAN, BSD-3).
- `pintura-*.webp` (cerro, igreja, campo, estancia, campoDeBatalha, vila): cenários `lugar-*` entregues pela thread dos gráficos a partir da imagem do Gabriel, sem alteração. O jogo põe fogo, névoa, chuva e gente por cima, em `src/arte/cenas.ts`. Um arquivo `pintura-<lugar>.webp` novo toma sozinho o lugar do desenho antigo.
- `jogador/*.webp`: personagem do jogador em peças, pintado do zero com `arte/pintura/pintar_hd.py` e corrigido à mão. Cada peça tem uma máscara `-cor` (vermelho pele, verde cabelo, azul pano); `src/ui/criacao/pintado.ts` junta e pinta com as cores escolhidas, e `src/arte/jogador.json` guarda os encaixes. Classe sem corpo pintado usa o desenho de `figura.ts`.
- `pintura-menu.webp`, `pintura-acampamento.webp` e `sentado-*.webp`: pintados do zero com `pintura/pintar_hd.py`, sem recorte da imagem do Gabriel, que serviu só de guia de estilo. O campo segue a composição do acampamento da imagem; cada pessoa usou o próprio retrato como guia. Saíram separados, foram juntados e receberam a passada de detalhe em 2560x1440. Recorte das pessoas com BiRefNet.
- Licenças do que pinta: Stable Diffusion XL base 1.0 (CreativeML Open RAIL++-M), SDXL-Lightning (Open RAIL++), IP-Adapter (Apache-2.0), BiRefNet (MIT), Real-ESRGAN (BSD-3). Todas permitem uso comercial; as duas primeiras proíbem usos nocivos listados nelas.
- O restante de `public/arte` ainda é o desenho antigo, feito por `pintar.mjs`.

Rodar `blender/lobisomem.py criatura-lobisomem` grava por cima da versão pintada: use outro nome para gerar uma base nova.

## Roupa gaúcha de 1835 (dezembro de 2026)

Os personagens foram refeitos com poncho, pala, chiripá, ceroula com franja, bota de garrão e chapéu de aba curta. Os roteiros terminados em `8` em `arte/pintura` montam as peças a partir das pinturas de corpo inteiro: `poe8` (em pé e sentados), `corpos8` e `chapeus8` (personagem do jogador, com máscaras de cor), `veste8`, `tropa` e `mont8` (cavaleiros), `inimigos8` e `menu8`. Eles usam arquivos de trabalho que não ficam no repositório.
