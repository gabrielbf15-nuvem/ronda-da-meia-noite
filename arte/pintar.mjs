// Pinta os cenarios e figuras do jogo e grava em public/arte.
// Uso: npx -y -p playwright@latest npm run arte [-- nome1 nome2]   (precisa de um Chromium do Playwright)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const aqui = import.meta.dirname, saida = path.join(aqui, '../public/arte');
const b = await chromium.launch(), p = await b.newPage();
p.on('pageerror', e => { console.error('ERRO', e.message); process.exitCode = 1; });
await p.setContent('<body></body>');
for (const f of ['lib', 'figs', 'cenarios', 'mapa', 'retratos', 'figuras'])
  await p.addScriptTag({ content: fs.readFileSync(path.join(aqui, f + '.js'), 'utf8') });
fs.mkdirSync(saida, { recursive: true });
const quais = process.argv.slice(2).length ? process.argv.slice(2) : await p.evaluate(() => Object.keys(CAMADAS));
const indice = path.join(aqui, '../src/arte/figuras.json');
const medidas = fs.existsSync(indice) ? JSON.parse(fs.readFileSync(indice)) : {};
for (const n of quais) {
  const r = await p.evaluate(n => { const c = CAMADAS[n](); return { u: c.canvas.toDataURL('image/webp', .88), w: c.canvas.width, h: c.canvas.height, pe: c.pe, s: c.escala }; }, n);
  fs.writeFileSync(path.join(saida, n + '.webp'), Buffer.from(r.u.split(',')[1], 'base64'));
  if (r.pe) medidas[n] = { w: r.w, h: r.h, pe: +r.pe.toFixed(3), escala: r.s };
  console.log(n, r.w + 'x' + r.h, (r.u.length * .75 / 1024 | 0) + ' KB');
}
fs.writeFileSync(indice, JSON.stringify(medidas, null, 1) + '\n');
await b.close();
