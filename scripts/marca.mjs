// Os ficheiros da marca para o site, a partir de marca/saida/ (o logótipo desenhado em marca/logo.py):
// as SVG em assets/marca/ e, pelo Chromium do Playwright, os ícones (favicon, ecrã principal) e a imagem de partilha.
//   WEBSITES_DIR=… node scripts/marca.mjs     (usa o Playwright do projeto do carimbo; PLAYWRIGHT=… para outro)
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const ORIGEM = join(RAIZ, 'marca', 'saida');
const DESTINO = join(RAIZ, 'assets', 'marca');
const WEBSITES = process.env.WEBSITES_DIR || join(process.env.HOME, 'Websites');
const { chromium } = await import(process.env.PLAYWRIGHT || join(WEBSITES, 'carimbo/node_modules/playwright/index.mjs'));

for (const f of ['simbolo.svg', 'simbolo-simples.svg', 'logo-horizontal.svg', 'logo-horizontal-branco.svg', 'logo-linha.svg',
  'logo-linha-branco.svg', 'logo-vertical.svg', 'logo-vertical-branco.svg', 'logo-assinatura.svg', 'logo-assinatura-branco.svg',
]) copyFileSync(join(ORIGEM, f), join(DESTINO, f));
// o favicon em SVG: o símbolo simples (sem pesponto, que a 16 px é ruído)
copyFileSync(join(ORIGEM, 'simbolo-simples.svg'), join(DESTINO, 'favicon.svg'));

const svg = (f) => readFileSync(join(ORIGEM, f), 'utf8');
const CREME = '#FBF7F0';
const navegador = await chromium.launch();
const pagina = await navegador.newPage({ deviceScaleFactor: 1 });
async function png(nome, w, h, corpo) {
  await pagina.setViewportSize({ width: w, height: h });
  await pagina.setContent(`<!doctype html><meta charset="utf-8"><style>html,body{margin:0;width:${w}px;height:${h}px;overflow:hidden}
  .c{display:grid;place-items:center;width:100%;height:100%}.c svg{display:block;width:100%;height:100%}</style>${corpo}`);
  await pagina.screenshot({ path: join(DESTINO, nome), omitBackground: false });
  console.log(nome);
}
const icone = (lado, folga, fundo = CREME) => `<div class="c" style="background:${fundo}"><div style="width:${lado - 2 * folga}px;height:${lado - 2 * folga}px">${svg('simbolo.svg')}</div></div>`;
await png('icone-512.png', 512, 512, icone(512, 64));
await png('icone-192.png', 192, 192, icone(192, 24));
await png('apple-touch-icon.png', 180, 180, icone(180, 22));
await png('favicon-32.png', 32, 32, `<div class="c" style="background:transparent">${svg('simbolo-simples.svg')}</div>`);
await png('partilha.png', 1200, 630, `<div class="c" style="background:${CREME}"><div style="width:760px;height:auto">${svg('logo-vertical.svg').replace('<svg', '<svg style="height:auto"')}</div></div>`);
await navegador.close();
writeFileSync(join(DESTINO, 'site.webmanifest'), JSON.stringify({
  name: 'Blue Butterfly Atelier', short_name: 'Blue Butterfly', theme_color: CREME, background_color: CREME, display: 'browser',
  icons: [{ src: 'icone-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icone-512.png', sizes: '512x512', type: 'image/png' }],
}, null, 1));
