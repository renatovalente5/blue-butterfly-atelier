// Gera o site da Blue Butterfly Atelier em _site/, com o desenho «Bastidor» (a proposta B, escolhida pelo Renato a
// 7 dez 2026; a A «Linha» e a C «Retalho» ficaram no histórico do git, commit 45c9d3a).
//   node src/build.mjs [--raiz=/blue-butterfly-atelier] [--site=https://renatovalente5.github.io] [--saida=_site]
// Antes: python3 scripts/imagens.py (as fotografias) e python3 scripts/videos.py (o vídeo da capa).
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { procurarFrasesProibidas } from '../legal-comum/index.mjs';
import { RAIZ_PROJETO, CATEGORIAS, PECAS, configurar, ficheirosDeImagem } from './util.mjs';
import { paginasLegais } from './textos.mjs';

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, ...v] = a.replace(/^--/, '').split('='); return [k, v.join('=')]; }));
const raiz = (args.raiz || '').replace(/\/$/, '');
const site = (args.site || 'http://127.0.0.1:8986').replace(/\/$/, '');
const saida = join(RAIZ_PROJETO, args.saida || '_site');

rmSync(saida, { recursive: true, force: true });
mkdirSync(saida, { recursive: true });
cpSync(join(RAIZ_PROJETO, 'assets'), join(saida, 'assets'), { recursive: true });
mkdirSync(join(saida, 'img'));
for (const f of ficheirosDeImagem()) cpSync(join(RAIZ_PROJETO, '.cache/imagens', f), join(saida, 'img', f));

const escrever = (caminho, html) => {
  const f = join(saida, caminho.endsWith('.html') ? caminho : join(caminho, 'index.html'));
  mkdirSync(dirname(f), { recursive: true });
  writeFileSync(f, html);
};
const problemas = [];
let paginas = 0;
configurar({ raiz, base: raiz, site, variante: 'b', versoes: {} });
const m = await import('./variantes/b.mjs');
const lista = [m.inicio(), m.pecas(null), ...CATEGORIAS.map((c) => m.pecas(c)), ...PECAS.map((p) => m.peca(p)), m.pedido(), m.sobre(),
  ...paginasLegais().map((t) => m.texto(t))];
for (const pg of lista) {
  const html = m.documento(pg);
  const texto = html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ');
  for (const p of procurarFrasesProibidas(texto)) problemas.push(`${pg.caminho}: frase proibida «${p.frase || p}»`);
  escrever(pg.caminho, html);
  paginas++;
}
escrever('/404.html', m.documento(m.erro()));
writeFileSync(join(saida, '.nojekyll'), '');
writeFileSync(join(saida, 'robots.txt'), 'User-agent: *\nDisallow: /\n');

// As ligações e os ficheiros que as páginas pedem têm de existir.
function html(d) { return readdirSync(d).flatMap((f) => { const c = join(d, f); return statSync(c).isDirectory() ? html(c) : f.endsWith('.html') ? [c] : []; }); }
for (const f of html(saida)) {
  const t = readFileSync(f, 'utf8');
  for (const [, a] of t.matchAll(/(?:href|src|srcset)="([^"]+)"/g)) {
    for (const parte of a.split(',')) {
      const e = parte.trim().split(/\s+/)[0];
      if (!e.startsWith('/') || e.startsWith('//')) continue;
      if (raiz && !e.startsWith(raiz + '/')) { problemas.push(`${f.slice(saida.length)}: fora da raiz ${e}`); continue; }
      const c = decodeURI(e.slice(raiz.length).split(/[?#]/)[0]);
      const alvo = join(saida, c);
      if (!(existsSync(alvo) && (statSync(alvo).isFile() || existsSync(join(alvo, 'index.html'))))) problemas.push(`${f.slice(saida.length)}: não existe ${e}`);
    }
  }
}
if (problemas.length) {
  console.error([...new Set(problemas)].slice(0, 40).join('\n'));
  process.exit(1);
}
console.log(`${paginas} páginas em ${saida.slice(RAIZ_PROJETO.length + 1)}/ (raiz «${raiz}», ${site})`);
