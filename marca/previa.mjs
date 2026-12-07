// Folha de prova do logótipo: node marca/previa.mjs [saida.png]
// Mostra o símbolo e as composições aos tamanhos em que se vão usar (favicon, cabeçalho no telemóvel e no
// computador, rodapé) em fundo claro e escuro. Usa o Playwright do projeto do carimbo (PLAYWRIGHT=… para outro).
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const WEBSITES = process.env.WEBSITES_DIR || join(process.env.HOME, 'Websites');
const PW = process.env.PLAYWRIGHT || join(WEBSITES, 'carimbo/node_modules/playwright/index.mjs');
const { chromium } = await import(PW);
const s = (f) => readFileSync(join(AQUI, 'saida', f), 'utf8');
const em = (f, estilo) => `<div class="c" style="${estilo}">${s(f)}</div>`;

const html = `<!doctype html><meta charset="utf-8"><style>
body{margin:0;font:14px system-ui;background:#fff;color:#555}
.f{display:flex;gap:28px;align-items:center;padding:22px 28px;border-bottom:1px solid #eee;flex-wrap:wrap}
.c svg{display:block;width:100%;height:100%}
.creme{background:#FAF6F0}.noite{background:#2B3C5E}.branco{background:#fff}
small{display:block;font-size:11px;color:#999;margin-top:4px}
</style>
<div class="f creme">
  ${em('simbolo.svg', 'width:300px;height:300px')}
  ${em('simbolo.svg', 'width:96px;height:96px')}
  ${em('simbolo-simples.svg', 'width:48px;height:48px')}
  ${em('simbolo-simples.svg', 'width:32px;height:32px')}
  ${em('simbolo-simples.svg', 'width:16px;height:16px')}
  ${em('logo-vertical.svg', 'width:340px')}
</div>
<div class="f branco">
  <div>${em('logo-horizontal.svg', 'height:56px;width:max-content')}<small>cabeçalho computador (56 px)</small></div>
  <div>${em('logo-horizontal.svg', 'height:40px;width:max-content')}<small>cabeçalho telemóvel (40 px)</small></div>
  <div>${em('logo-linha.svg', 'height:40px;width:max-content')}<small>telemóvel, só o nome (40 px)</small></div>
  <div>${em('logo-linha.svg', 'height:34px;width:max-content')}<small>34 px</small></div>
</div>
<div class="f noite">
  ${em('logo-horizontal-branco.svg', 'height:56px;width:max-content')}
  ${em('logo-vertical-branco.svg', 'width:260px')}
  <div>${em('logo-assinatura-branco.svg', 'height:76px;width:max-content')}<small style="color:#D5DDEA">rodapé (76 px)</small></div>
</div>`;
writeFileSync(join(AQUI, 'saida/previa.html'), html);
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1400, height: 400 }, deviceScaleFactor: 2 });
await p.setContent(html);
await p.screenshot({ path: process.argv[2] || join(AQUI, 'saida/previa.png'), fullPage: true });
await b.close();
console.log('previa escrita');
