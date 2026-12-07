// O que as três propostas partilham no HTML: o <head>, a barra das propostas e o catálogo do pedido.
import { LOJA, CATEGORIAS, PECAS, CFG, esc, url, asset, absoluto, imgUrl, urlPeca, categoria, preloadPoster } from './util.mjs';

export const PROPOSTAS = [
  { id: 'a', nome: 'A' },
  { id: 'b', nome: 'B' },
  { id: 'c', nome: 'C' },
];

/**
 * O <head> de uma página.
 * @param {{ titulo: string, descricao: string, caminho: string, imagem?: string, capa?: string }} pagina
 * @param {{ css: string, fontes: string[], cor?: string }} variante  css: '/assets/css/a.css'; fontes: '/assets/fontes/…'
 */
export function cabeca(pagina, variante) {
  const titulo = pagina.caminho === '/' ? `${LOJA.nome} · ${LOJA.frase.replace(/\.$/, '')}` : `${pagina.titulo} · ${LOJA.nome}`;
  const imagem = pagina.imagem ? absoluto(imgUrl(pagina.imagem, 1080, 'jpg')) : absoluto(asset('/assets/marca/partilha.png').replace(/\?.*/, ''));
  const canonico = absoluto(url(pagina.caminho));
  return `<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="color-scheme" content="light dark">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(pagina.descricao)}">
<meta name="robots" content="noindex, nofollow">
<link rel="canonical" href="${esc(canonico)}">
<meta property="og:type" content="website">
<meta property="og:locale" content="pt_PT">
<meta property="og:site_name" content="${esc(LOJA.nome)}">
<meta property="og:title" content="${esc(pagina.titulo || LOJA.nome)}">
<meta property="og:description" content="${esc(pagina.descricao)}">
<meta property="og:url" content="${esc(canonico)}">
<meta property="og:image" content="${esc(imagem)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="${variante.cor || '#FBF7F0'}">
<link rel="icon" href="${asset('/assets/marca/favicon.svg')}" type="image/svg+xml">
<link rel="icon" href="${asset('/assets/marca/favicon-32.png')}" sizes="32x32" type="image/png">
<link rel="apple-touch-icon" href="${asset('/assets/marca/apple-touch-icon.png')}">
<link rel="manifest" href="${asset('/assets/marca/site.webmanifest')}">
${variante.fontes.map((f) => `<link rel="preload" href="${asset(f)}" as="font" type="font/woff2" crossorigin>`).join('\n')}
${pagina.capa ? preloadPoster(pagina.capa) : ''}
<link rel="stylesheet" href="${asset(variante.css)}">
<script src="${asset('/assets/js/site.js')}" defer></script>
<script src="${asset('/assets/js/pedido.js')}" defer></script>`;
}

/** Os atributos do <html> (o pedido.js lê daqui o WhatsApp e o Instagram). */
export const atributosHtml = (classe = '') => `lang="pt-PT" class="v-${CFG.variante}${classe ? ' ' + classe : ''}" data-whatsapp="${esc(LOJA.whatsapp)}" data-instagram="${esc(LOJA.instagram)}"`;

/** A barra das propostas (só na pré-visualização): leva à MESMA página nas outras propostas. */
export function barraPropostas(caminho) {
  if (caminho.endsWith('.html')) caminho = '/';
  const links = PROPOSTAS.map((p) => {
    const destino = `${CFG.raiz}${p.id === 'a' ? '' : `/propostas/${p.id}`}${caminho}`;
    return p.id === CFG.variante
      ? `<a href="${esc(destino)}" aria-current="page">${p.nome}</a>`
      : `<a href="${esc(destino)}">${p.nome}</a>`;
  }).join('');
  return `<nav class="propostas" data-propostas aria-label="Propostas de site"><span>Proposta</span>${links}</nav>`;
}

/** O catálogo que a página do pedido usa para desenhar a lista (nome, fotografia, ligação). */
export function catalogoJson() {
  const c = {};
  for (const p of PECAS) {
    c[p.id] = {
      nome: p.nome,
      categoria: categoria(p.categoria).nome,
      personalizar: (p.personalizar || []).join(', '),
      foto: imgUrl(p.fotos[0], 360),
      url: urlPeca(p),
      link: absoluto(urlPeca(p)),
    };
  }
  return `<script type="application/json" id="catalogo-pecas">${JSON.stringify(c).replace(/</g, '\\u003c')}</script>`;
}

export { CATEGORIAS, PECAS, LOJA };
