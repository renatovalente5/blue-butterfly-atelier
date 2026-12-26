// Ajudas do gerador: endereços, imagens, vídeos, ícones e contactos.
// O build.mjs chama configurar() antes de gerar: `raiz` é onde estão os assets e `base` é onde ficam as páginas
// (as duas iguais: a raiz do site no domínio da loja, ou /blue-butterfly-atelier no GitHub Pages sem domínio).
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as R from './lib/regras.mjs';

export const RAIZ_PROJETO = join(dirname(fileURLToPath(import.meta.url)), '..');
const ler = (f) => JSON.parse(readFileSync(join(RAIZ_PROJETO, f), 'utf8'));

// O conteúdo (o painel edita-o; os nomes dos ficheiros e as regras estão em src/lib/regras.mjs).
export const LOJA = ler(R.FICHEIROS.loja);
export const CATALOGO = ler(R.FICHEIROS.catalogo);
export const CATEGORIAS = Array.isArray(CATALOGO.categorias) ? CATALOGO.categorias : [];
export const INICIO = ler(R.FICHEIROS.inicio);
export const SOBRE = ler(R.FICHEIROS.sobre);
export const COMO = ler(R.FICHEIROS.como);
export const FOTOS = ler(R.FICHEIROS.fotos);
export const VIDEOS = ler('content/videos.json');
/** Todas as peças (content/produtos/<id>.json; o id é o nome do ficheiro), também as que estão fora do site. */
export const PRODUTOS = Object.fromEntries(readdirSync(join(RAIZ_PROJETO, R.PASTAS.produtos)).filter((f) => f.endsWith('.json')).sort()
  .map((f) => [f.slice(0, -5), ler(`${R.PASTAS.produtos}/${f}`)]));
// As peças no site: juntas por categoria (pela ordem das categorias) e, dentro de cada uma, pela «ordem».
const ORDEM_CAT = new Map(CATEGORIAS.map((c, i) => [c.id, i]));
export const PECAS = Object.entries(PRODUTOS).filter(([, p]) => R.noSite(p)).map(([id, p]) => ({ ...p, id }))
  .sort((a, b) => (ORDEM_CAT.get(a.categoria) ?? 1e3) - (ORDEM_CAT.get(b.categoria) ?? 1e3) || a.ordem - b.ordem || a.id.localeCompare(b.id));
/** Tira do site as peças que as regras neutralizam (sem fotografias, sem nome…): o build.mjs chama-a antes de gerar. */
export function esconderPecas(ids) {
  for (let i = PECAS.length - 1; i >= 0; i--) if (ids.has(PECAS[i].id)) PECAS.splice(i, 1);
}
const MANIFESTO = join(RAIZ_PROJETO, '.cache/imagens/manifesto.json');
if (!existsSync(MANIFESTO)) throw new Error('Falta .cache/imagens/manifesto.json: corre primeiro python3 scripts/imagens.py');
export const IMAGENS = JSON.parse(readFileSync(MANIFESTO, 'utf8'));
/** Se há a fotografia em media/fotos/ (as do fim do «Sobre mim» que faltem não aparecem; as regras avisam). */
export const existeFoto = (nome) => Object.hasOwn(IMAGENS, nome);

export const CFG = { raiz: '', base: '', site: '', variante: 'a', versoes: {} };
export function configurar(c) { Object.assign(CFG, c); }

export const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/** Endereço de uma página desta proposta («/pecas/» → «/base/pecas/»). */
export const url = (caminho = '/') => `${CFG.base}${caminho}`;
/** Endereço de um ficheiro comum (CSS, JS, letras, marca, vídeos), com a versão do conteúdo no fim. */
export function asset(caminho) {
  const f = join(RAIZ_PROJETO, caminho);
  let v = CFG.versoes[caminho];
  if (!v && existsSync(f)) v = CFG.versoes[caminho] = createHash('sha256').update(readFileSync(f)).digest('hex').slice(0, 8);
  return `${CFG.raiz}${caminho}${v ? `?v=${v}` : ''}`;
}
export const absoluto = (endereco) => (/^https?:/.test(endereco) ? endereco : `${CFG.site}${endereco}`);

// ——— peças e categorias ———
export const categoria = (id) => CATEGORIAS.find((c) => c.id === id);
export const pecasDe = (id) => PECAS.filter((p) => p.categoria === id);
// As categorias que se mostram nos círculos, no menu e nos separadores: as que têm alguma peça no site (a Carina pode
// tirar todas as de uma) e a da página aberta («aqui»). A página de cada uma continua no seu endereço.
export const comPecas = (aqui = null) => (PECAS.length ? CATEGORIAS.filter((c) => c.id === aqui || pecasDe(c.id).length) : CATEGORIAS);
// Um texto para o Google com o que há: sem a frase, fica o nome («Presentes», e não «Presentes: »).
export const juntarTextos = (separador, ...textos) => textos.filter((t) => typeof t === 'string' && t.trim()).join(separador);
export const urlPeca = (p) => url(`/peca/${p.id}/`);
export const urlCategoria = (c) => url(c ? `/pecas/${c.id || c}/` : '/pecas/');
/**
 * O enquadramento de uma fotografia num círculo (as categorias, «O atelier» da página inicial e «Sobre mim»): «foco» é
 * o ponto da fotografia que fica à vista ("X% Y%", como o object-position) e «zoom» aproxima à volta desse ponto (de 1
 * a 3). Estão ao lado da fotografia, onde ela é usada (o painel mexe-lhes); um valor estragado pára o build.
 * @param {{ foco?: string, zoom?: number }} o
 * @param {string} onde quem usa a fotografia (para a mensagem de erro)
 */
export function enquadramento(o, onde = o.id) {
  const foco = o.foco ?? '50% 50%';
  const m = /^(\d{1,3})% (\d{1,3})%$/.exec(foco);
  if (!m || Number(m[1]) > 100 || Number(m[2]) > 100) throw new Error(`${onde}: o «foco» tem de ser «X% Y%», de 0 a 100`);
  const zoom = o.zoom ?? 1;
  if (typeof zoom !== 'number' || !(zoom >= 1 && zoom <= 3)) throw new Error(`${onde}: o «zoom» tem de ser um número de 1 a 3`);
  return { zoom, estilo: `style="object-position: ${foco}${zoom > 1 ? `; transform: scale(${zoom}); transform-origin: ${foco}` : ''}"` };
}
/** A descrição de uma fotografia (content/fotos.json), ou vazio. */
export const altFoto = (nome) => FOTOS[nome]?.alt || '';
/** O texto alternativo de uma fotografia de uma peça: a descrição dela ou o nome da peça (e o número, quando há várias). */
export function altDe(p, i = 0) {
  return altFoto(p.fotos[i]) || (p.fotos.length > 1 && i > 0 ? `${p.nome}, fotografia ${i + 1}` : p.nome);
}

// ——— imagens (feitas pelo scripts/imagens.py) ———
const ficheiroImg = (nome, m, w, fmt) => `${CFG.raiz}/img/${nome}-${m.resumo}-${w}.${fmt}`;
/**
 * Uma fotografia: <picture> com AVIF e WebP em várias larguras e um JPEG de recurso.
 * @param {string} nome o nome em media/fotos/ (sem .jpg)
 * @param {{ alt?: string, sizes?: string, classe?: string, prioridade?: boolean, atributos?: string }} [o]
 */
export function img(nome, { alt = '', sizes = '(min-width: 1100px) 360px, 50vw', classe = '', prioridade = false, atributos = '' } = {}) {
  const m = IMAGENS[nome];
  if (!m) throw new Error(`Fotografia desconhecida: ${nome}`);
  const srcset = (fmt) => m.larguras.map((w) => `${ficheiroImg(nome, m, w, fmt)} ${w}w`).join(', ');
  const fontes = m.formatos.map((fmt) => `<source type="image/${fmt}" srcset="${srcset(fmt)}" sizes="${sizes}">`).join('');
  const carga = prioridade ? ' fetchpriority="high"' : ' loading="lazy"';
  return `<picture${classe ? ` class="${classe}"` : ''}>${fontes}<img src="${ficheiroImg(nome, m, m.jpg, 'jpg')}" width="${m.largura}" height="${m.altura}" alt="${esc(alt)}"${carga} decoding="async"${atributos ? ' ' + atributos : ''}></picture>`;
}
/** O endereço de uma versão (para o catálogo do pedido e as imagens de partilha). */
export function imgUrl(nome, largura = 360, fmt = 'webp') {
  const m = IMAGENS[nome];
  const w = m.larguras.find((x) => x >= largura) || m.larguras.at(-1);
  return fmt === 'jpg' ? ficheiroImg(nome, m, m.jpg, 'jpg') : ficheiroImg(nome, m, w, fmt);
}
/** Todos os ficheiros de imagem que o site usa (o build copia-os de .cache/imagens/ para img/). */
export function ficheirosDeImagem() {
  const fs = [];
  for (const [nome, m] of Object.entries(IMAGENS)) {
    for (const w of m.larguras) for (const fmt of m.formatos) fs.push(`${nome}-${m.resumo}-${w}.${fmt}`);
    fs.push(`${nome}-${m.resumo}-${m.jpg}.jpg`);
  }
  return fs;
}

// ——— vídeos (scripts/videos.py): a capa, a ficha de uma peça e o fim do «Sobre mim» ———
export const DEITADO = '(min-aspect-ratio: 1/1)';
export const posterUrl = (nome, paisagem = false) => asset(`/assets/video/${nome}${paisagem ? '-paisagem' : ''}-poster.webp`);
/**
 * Um vídeo do site: mudo, em ciclo, sem controlos (o site.js só o liga depois do «load», só à vista, e não o liga com
 * «reduzir movimento»). No ecrã deitado vai a versão «-paisagem», quando há (recortada dos reels, nítida no
 * computador); o poster vai num <picture> por trás, porque o atributo «poster» não muda com a forma do ecrã.
 * `prioridade`: o poster carrega logo (a capa, a ficha) ou só perto do ecrã (o fim do «Sobre mim»). O «alt» de
 * content/videos.json vai num texto escondido, para quem não vê (o <video> fica fora da leitura de ecrã).
 */
export function video(nome, { classe = '', prioridade = true } = {}) {
  const v = VIDEOS[nome];
  if (!v) throw new Error(`Vídeo desconhecido: ${nome}`);
  const p = v.paisagem;
  const carga = prioridade ? ' fetchpriority="high"' : ' loading="lazy" decoding="async"';
  const poster = p
    ? `<picture class="video-poster"><source media="${DEITADO}" srcset="${posterUrl(nome, true)}" width="${p.w}" height="${p.h}"><img src="${posterUrl(nome)}" width="${v.w}" height="${v.h}" alt=""${carga}></picture>`
    : `<picture class="video-poster"><img src="${posterUrl(nome)}" width="${v.w}" height="${v.h}" alt=""${carga}></picture>`;
  const fontes = (p ? `<source media="${DEITADO}" src="${asset(`/assets/video/${nome}-paisagem.mp4`)}" type="video/mp4">` : '')
    + `<source src="${asset(`/assets/video/${nome}.mp4`)}" type="video/mp4">`;
  const descricao = v.alt ? `<span class="sr">${esc(v.alt)}</span>` : '';
  return `${descricao}${poster}<video${classe ? ` class="${classe}"` : ''} muted loop playsinline preload="none" width="${v.w}" height="${v.h}" aria-hidden="true" data-video>${fontes}</video>`;
}
/** As ligações «preload» do poster (uma para cada forma de ecrã). */
export function preloadPoster(nome) {
  const v = VIDEOS[nome];
  return v.paisagem
    ? `<link rel="preload" as="image" href="${posterUrl(nome, true)}" media="${DEITADO}" fetchpriority="high">\n<link rel="preload" as="image" href="${posterUrl(nome)}" media="not all and ${DEITADO}" fetchpriority="high">`
    : `<link rel="preload" as="image" href="${posterUrl(nome)}" fetchpriority="high">`;
}

// ——— contactos ———
export const FORA = 'target="_blank" rel="noopener"';
export const whatsappUrl = (texto = '') => `https://wa.me/${LOJA.whatsapp}${texto ? `?text=${encodeURIComponent(texto)}` : ''}`;
export const instagramUrl = () => `https://www.instagram.com/${LOJA.instagram}/`;
export const instagramDM = () => `https://ig.me/m/${LOJA.instagram}`;
export const telefoneLegivel = () => LOJA.telefone.replace(/(\d{3})(\d{3})(\d{3})/, '$1 $2 $3');
/** O texto ainda por dar pela Carina, à vista na pré-visualização. */
export const porConfirmar = (o) => `<span class="por-confirmar">[por confirmar: ${esc(o)}]</span>`;

// ——— ícones (traço de 1,8 px, na cor do texto) ———
const I = {
  whatsapp: '<path d="M12 3.2a8.8 8.8 0 0 0-7.6 13.2L3.3 20.7l4.4-1.1A8.8 8.8 0 1 0 12 3.2Z"/><path d="M9.1 8.3c.2-.4.4-.4.7-.4h.5c.2 0 .4 0 .5.4l.7 1.7c.1.2 0 .4-.1.6l-.5.6c-.1.1-.2.3 0 .5.4.7 1 1.3 1.6 1.8.6.4 1 .6 1.3.7.2.1.4 0 .5-.1l.6-.8c.1-.2.3-.2.5-.1l1.6.8c.2.1.4.2.4.4 0 .5-.2 1.2-.7 1.5-.5.4-1.3.6-2.3.3-1.1-.3-2.4-1-3.6-2.2-1.2-1.2-1.9-2.4-2.1-3.3-.2-.9.1-1.6.4-2.3Z" fill="currentColor" stroke="none"/>',
  instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none"/>',
  email: '<rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="m3.8 7 8.2 6 8.2-6"/>',
  seta: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  voltar: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  mais: '<path d="M12 5v14M5 12h14"/>',
  menos: '<path d="M5 12h14"/>',
  certo: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  fechar: '<path d="M6 6l12 12M18 6 6 18"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
  lixo: '<path d="M4 7h16M10 11v6M14 11v6M5.5 7l1 12.2a1 1 0 0 0 1 .8h9a1 1 0 0 0 1-.8l1-12.2M9 7V4.5h6V7"/>',
  saco: '<path d="M6 8h12l-1 12H7L6 8Z"/><path d="M9 8V6.5a3 3 0 0 1 6 0V8"/>',
  linha: '<path d="M4 18c3-6 6-9 9-9 2 0 3 1.5 3 3s-1 3-3 3-3-1.5-3-3c0-3 3-7 10-8"/>',
  esq: '<path d="m15 5-7 7 7 7"/>',
  dir: '<path d="m9 5 7 7-7 7"/>',
};
export function icone(nome, classe = 'icone') {
  if (!I[nome]) throw new Error(`Ícone desconhecido: ${nome}`);
  return `<svg class="${classe}" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${I[nome]}</svg>`;
}

/** O logótipo como imagem (as SVG de assets/marca/). */
export function logo(qual = 'horizontal', { classe = '', branco = false, largura, altura, prioridade = false } = {}) {
  const f = `/assets/marca/logo-${qual}${branco ? '-branco' : ''}.svg`;
  const medidas = { horizontal: [619, 111], linha: [619, 109], vertical: [529, 342], assinatura: [705, 183] }[qual] || [];
  const [w, h] = [largura || medidas[0], altura || medidas[1]];
  return `<img${classe ? ` class="${classe}"` : ''} src="${asset(f)}" alt="Blue Butterfly Atelier" width="${w}" height="${h}"${prioridade ? ' fetchpriority="high"' : ''} decoding="async">`;
}
