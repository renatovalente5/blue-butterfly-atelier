// Gera o site da Blue Butterfly Atelier em _site/, com o desenho «Bastidor» (a proposta B, escolhida pelo Renato a
// 7 dez 2026; a A «Linha» e a C «Retalho» ficaram no histórico do git, commit 45c9d3a).
//   node src/build.mjs [--raiz=/blue-butterfly-atelier] [--site=https://bluebutterflyatelier.pt] [--saida=_site]
// Antes: python3 scripts/imagens.py (as fotografias) e python3 scripts/videos.py (o vídeo da capa).
// O conteúdo está em content/ (o painel, backoffice.bluebutterflyatelier.pt, edita-o) e as regras em src/lib/regras.mjs:
// um problema que «bloqueia» pára o build; um que «neutraliza» tira do site só aquela peça; um que «avisa» só se escreve.
// No GitHub Actions, cada problema vai também como anotação (::error / ::warning), com o ecrã do painel no título: é o
// que o painel lê para dizer porque é que a publicação parou e onde se corrige (o site publicado fica como estava).
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { procurarFrasesProibidas } from '../legal-comum/index.mjs';
import * as R from './lib/regras.mjs';
import { RAIZ_PROJETO, LOJA, CATALOGO, CATEGORIAS, INICIO, SOBRE, COMO, FOTOS, PRODUTOS, PECAS, IMAGENS, esconderPecas, configurar, ficheirosDeImagem } from './util.mjs';
import { paginasLegais } from './textos.mjs';

const args = Object.fromEntries(process.argv.slice(2).map((a) => { const [k, ...v] = a.replace(/^--/, '').split('='); return [k, v.join('=')]; }));
const raiz = (args.raiz || '').replace(/\/$/, '');
const site = (args.site || 'http://127.0.0.1:8986').replace(/\/$/, '');
const saida = join(RAIZ_PROJETO, args.saida || '_site');

// ── As regras ──
const NO_CI = process.env.GITHUB_ACTIONS === 'true';
const escaparDados = (v) => String(v).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
const escaparPropriedade = (v) => escaparDados(v).replace(/:/g, '%3A').replace(/,/g, '%2C');
/** Uma anotação do GitHub Actions: o título é o ecrã do painel onde se corrige («Dados da loja», «Peças»…). */
function anotar(nivel, { ecra, mensagem }) {
  if (!NO_CI) return;
  const resto = ecra && mensagem.startsWith(`${ecra}: `) ? mensagem.slice(ecra.length + 2) : mensagem;
  console.log(ecra ? `::${nivel} title=${escaparPropriedade(ecra)}::${escaparDados(resto)}` : `::${nivel}::${escaparDados(mensagem)}`);
}
// Com o que há em media/fotos/: as regras conferem também que cada fotografia usada existe.
const ficheiros = { fotos: readdirSync(join(RAIZ_PROJETO, R.PASTAS.fotos)).filter((f) => /\.jpg$/i.test(f)).map((f) => f.replace(/\.jpg$/i, '')) };
const regras = R.problemas({ loja: LOJA, catalogo: CATALOGO, produtos: PRODUTOS, fotos: FOTOS, inicio: INICIO, sobre: SOBRE, como: COMO, ficheiros });
for (const p of regras) console.log(`  ${p.classe === 'avisa' ? '!' : '×'} ${p.mensagem}`);
const bloqueiam = regras.filter((p) => p.classe === 'bloqueia');
if (bloqueiam.length) {
  console.error(`A publicação parou: ${bloqueiam.length === 1 ? 'um problema' : `${bloqueiam.length} problemas`} no conteúdo.`);
  for (const p of bloqueiam.slice(0, 10)) anotar('error', p);
  process.exit(1);
}
for (const p of regras.filter((x) => x.classe !== 'bloqueia').slice(0, 10)) anotar('warning', p);
esconderPecas(new Set(regras.filter((p) => p.classe === 'neutraliza').map((p) => p.chave.split(':')[1])));

rmSync(saida, { recursive: true, force: true });
mkdirSync(saida, { recursive: true });
cpSync(join(RAIZ_PROJETO, 'assets'), join(saida, 'assets'), { recursive: true });
mkdirSync(join(saida, 'img'));
for (const f of ficheirosDeImagem()) cpSync(join(RAIZ_PROJETO, '.cache/imagens', f), join(saida, 'img', f));
// As miniaturas do painel (backoffice.bluebutterflyatelier.pt), com nomes que não mudam (nenhuma página as usa):
//   assets/painel/fotos/<nome>.webp      a fotografia pequena (a primeira largura, 360 px)
//   assets/painel/grandes/<nome>.webp    a do meio (720 px: a janela de cada fotografia e o enquadramento dos círculos)
for (const pasta of ['fotos', 'grandes']) mkdirSync(join(saida, 'assets/painel', pasta), { recursive: true });
for (const [nome, m] of Object.entries(IMAGENS)) {
  const w = m.larguras;
  cpSync(join(RAIZ_PROJETO, '.cache/imagens', `${nome}-${m.resumo}-${w[0]}.webp`), join(saida, 'assets/painel/fotos', `${nome}.webp`));
  cpSync(join(RAIZ_PROJETO, '.cache/imagens', `${nome}-${m.resumo}-${w[Math.min(1, w.length - 1)]}.webp`), join(saida, 'assets/painel/grandes', `${nome}.webp`));
}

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
// Estes já não são do conteúdo (uma ligação partida, uma frase que a lei não deixa): o painel mostra-os com a frase
// «(Só o Renato pode corrigir.)», que é o que ele procura para não mandar a Carina corrigir o que não é dela.
if (problemas.length) {
  const unicos = [...new Set(problemas)];
  console.error(unicos.slice(0, 40).join('\n'));
  for (const p of unicos.slice(0, 10)) anotar('error', { mensagem: `${p} (Só o Renato pode corrigir.)` });
  process.exit(1);
}
console.log(`${paginas} páginas em ${saida.slice(RAIZ_PROJETO.length + 1)}/ (raiz «${raiz}», ${site})`);
