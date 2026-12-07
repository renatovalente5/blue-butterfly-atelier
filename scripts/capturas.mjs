// Capturas e verificações de uma proposta, no Chrome (o vídeo H.264 só toca no Chrome verdadeiro).
// Uso: node scripts/capturas.mjs <a|b|c> [origem=http://127.0.0.1:8986] [pasta=_cliente/capturas]
// O Playwright vem de $WEBSITES_DIR/carimbo (por omissão ~/Websites/carimbo).
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';

const WEBSITES = process.env.WEBSITES_DIR || path.join(os.homedir(), 'Websites');
const { chromium } = await import(path.join(WEBSITES, 'carimbo/node_modules/playwright/index.mjs'));

const variante = process.argv[2] || 'a';
const origem = process.argv[3] || 'http://127.0.0.1:8986';
const pasta = process.argv[4] || '_cliente/capturas';
const base = variante === 'a' ? '/' : `/propostas/${variante}/`;
fs.mkdirSync(pasta, { recursive: true });

const PAGINAS = {
  inicio: '',
  pecas: 'pecas/',
  categoria: 'pecas/bebe/',
  peca: 'peca/estojo-raposa/',
  pedido: 'pedido/',
  sobre: 'sobre/',
  termos: 'termos/',
  erro: 'nao-existe/',
};
const PEDIDO = JSON.stringify({ v: 1, linhas: [{ id: 'estojo-raposa', qtd: 1, nota: 'Nome: Inês' }, { id: 'porta-moedas', qtd: 2, nota: '' }], obs: '' });

const browser = await chromium.launch({ channel: 'chrome' });
const problemas = [];
const nota = (onde, o) => problemas.push(`${onde}: ${o}`);

async function contexto(largura, altura, telemovel, reduzido) {
  const ctx = await browser.newContext({
    viewport: { width: largura, height: altura },
    deviceScaleFactor: 2,
    isMobile: telemovel,
    hasTouch: telemovel,
    reducedMotion: reduzido ? 'reduce' : 'no-preference',
    locale: 'pt-PT',
  });
  await ctx.addInitScript((pedido) => { if (!sessionStorage.getItem('feito')) { localStorage.setItem('bba:pedido', pedido); sessionStorage.setItem('feito', '1'); } }, PEDIDO);
  return ctx;
}

async function abrir(ctx, nome, espera = 400) {
  const page = await ctx.newPage();
  const erros = [];
  page.on('console', (m) => { if (m.type() === 'error') erros.push(m.text()); });
  page.on('pageerror', (e) => erros.push(String(e)));
  await page.goto(origem + base + PAGINAS[nome], { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(espera);
  return { page, erros };
}

// verificações que não dependem da imagem
async function verificar(page, onde) {
  const r = await page.evaluate(() => {
    const fora = [];
    const L = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth > L) {
      for (const el of document.querySelectorAll('body *')) {
        const b = el.getBoundingClientRect();
        if (b.width && (b.right > L + 1 || b.left < -1)) {
          // ignora o que está dentro de uma faixa que rola
          let p = el.parentElement, rola = false;
          while (p) { const s = getComputedStyle(p); if (/(auto|scroll|hidden)/.test(s.overflowX)) { rola = true; break; } p = p.parentElement; }
          if (!rola) fora.push(`${el.tagName.toLowerCase()}.${[...el.classList].join('.')} ${Math.round(b.left)}–${Math.round(b.right)}`);
        }
      }
    }
    const pequenas = new Set();
    for (const el of document.querySelectorAll('body *')) {
      if (!el.childNodes.length) continue;
      const temTexto = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim());
      if (!temTexto) continue;
      const s = getComputedStyle(el);
      if (s.visibility === 'hidden' || s.display === 'none' || el.closest('.sr,[hidden]')) continue;
      if (parseFloat(s.fontSize) < 12) pequenas.add(`${el.tagName.toLowerCase()}.${[...el.classList].join('.')} ${s.fontSize}`);
    }
    const alvos = [];
    for (const a of document.querySelectorAll('a[href], button')) {
      const s = getComputedStyle(a);
      if (s.display === 'none' || s.visibility === 'hidden' || a.closest('[hidden], .sr, .texto, .ficha__texto, .pedido-nota, .ficha__nota')) continue;
      const b = a.getBoundingClientRect();
      if (!b.width) continue;
      if (b.height < 24 || b.width < 24) alvos.push(`${a.tagName.toLowerCase()}.${[...a.classList].join('.')} «${a.textContent.trim().slice(0, 30)}» ${Math.round(b.width)}×${Math.round(b.height)}`);
    }
    const campos = [...document.querySelectorAll('input, textarea, select')].filter((c) => parseFloat(getComputedStyle(c).fontSize) < 16).map((c) => c.id || c.name || c.className);
    // nada depois do rodapé
    const rod = document.querySelector('footer');
    const fimRod = rod ? rod.getBoundingClientRect().bottom + scrollY : 0;
    const altura = document.documentElement.scrollHeight;
    return { fora, pequenas: [...pequenas], alvos, campos, depoisDoRodape: Math.round(altura - fimRod), altura };
  });
  if (r.fora.length) nota(onde, 'transborda → ' + r.fora.slice(0, 6).join(' | '));
  if (r.pequenas.length) nota(onde, 'letra < 12 px → ' + r.pequenas.slice(0, 6).join(' | '));
  if (r.alvos.length) nota(onde, 'alvo < 24 px → ' + r.alvos.slice(0, 6).join(' | '));
  if (r.campos.length) nota(onde, 'campo < 16 px → ' + r.campos.join(', '));
  if (Math.abs(r.depoisDoRodape) > 1) nota(onde, `${r.depoisDoRodape} px depois do rodapé`);
  return r;
}


// para a captura inteira: as imagens «lazy» só carregam ao rolar; aqui carregam todas antes
async function carregarImagens(page) {
  await page.evaluate(async () => {
    for (const i of document.querySelectorAll('img[loading="lazy"]')) i.loading = 'eager';
    await Promise.all([...document.images].map((i) => i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; })));
    await Promise.all([...document.images].map((i) => i.decode().catch(() => null)));
  });
  await page.waitForTimeout(600);
}

const alturas = {};

// 1. telemóvel: primeiro ecrã (com movimento, vídeo a tocar) e páginas inteiras (movimento reduzido)
{
  const ctx = await contexto(390, 844, true, false);
  const { page, erros } = await abrir(ctx, 'inicio', 3500);
  const v = await page.evaluate(() => { const v = document.querySelector('video'); return v ? { tocar: !v.paused, t: v.currentTime.toFixed(1), src: v.currentSrc.split('/').pop() } : null; });
  if (v && !v.tocar) nota('telemóvel início', 'o vídeo não está a tocar');
  const capa = await page.evaluate(() => { const t = document.querySelector('.capa__botoes, [class*="capa"] .botao'); return t ? Math.round(t.getBoundingClientRect().bottom) : null; });
  if (capa && capa > 844) nota('telemóvel início', `os botões da capa acabam a ${capa} px (o ecrã tem 844)`);
  console.log('vídeo no telemóvel:', JSON.stringify(v), '· fim dos botões da capa:', capa);
  await page.screenshot({ path: `${pasta}/${variante}-telemovel-1-capa.png` });
  // menu aberto
  const menu = page.locator('[data-menu-abrir]');
  if (await menu.count()) { await menu.first().click(); await page.waitForTimeout(400); await page.screenshot({ path: `${pasta}/${variante}-telemovel-2-menu.png` }); }
  if (erros.length) nota('telemóvel início', 'consola: ' + erros.join(' | '));
  await ctx.close();
}
{
  const ctx = await contexto(390, 844, true, true);
  for (const nome of Object.keys(PAGINAS)) {
    const { page, erros } = await abrir(ctx, nome);
    const r = await verificar(page, `telemóvel ${nome}`);
    alturas[`telemóvel ${nome}`] = r.altura;
    if (erros.length && nome !== 'erro') nota(`telemóvel ${nome}`, 'consola: ' + erros.join(' | '));
    if (['inicio', 'pecas', 'peca', 'pedido', 'sobre'].includes(nome)) { await carregarImagens(page); await page.screenshot({ path: `${pasta}/${variante}-telemovel-${nome}.png`, fullPage: true }); }
    await page.close();
  }
  await ctx.close();
}
// larguras estreitas: só transbordos
for (const largura of [320, 375, 414]) {
  const ctx = await contexto(largura, 800, true, true);
  for (const nome of Object.keys(PAGINAS)) {
    const { page } = await abrir(ctx, nome, 150);
    const fora = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (fora > 0) { await verificar(page, `${largura} px ${nome}`); nota(`${largura} px ${nome}`, `scrollWidth +${fora}`); }
    await page.close();
  }
  await ctx.close();
}
// 2. computador
{
  const ctx = await contexto(1440, 900, false, false);
  const { page, erros } = await abrir(ctx, 'inicio', 3500);
  await page.screenshot({ path: `${pasta}/${variante}-computador-1-capa.png` });
  if (erros.length) nota('computador início', 'consola: ' + erros.join(' | '));
  await ctx.close();
}
{
  const ctx = await contexto(1440, 900, false, true);
  for (const nome of Object.keys(PAGINAS)) {
    const { page, erros } = await abrir(ctx, nome);
    const r = await verificar(page, `computador ${nome}`);
    alturas[`computador ${nome}`] = r.altura;
    if (erros.length && nome !== 'erro') nota(`computador ${nome}`, 'consola: ' + erros.join(' | '));
    if (['inicio', 'pecas', 'peca', 'pedido', 'sobre'].includes(nome)) { await carregarImagens(page); await page.screenshot({ path: `${pasta}/${variante}-computador-${nome}.png`, fullPage: true }); }
    await page.close();
  }
  await ctx.close();
}
await browser.close();
console.log('alturas:', JSON.stringify(alturas));
console.log(problemas.length ? 'PROBLEMAS:\n' + problemas.join('\n') : 'sem problemas');
