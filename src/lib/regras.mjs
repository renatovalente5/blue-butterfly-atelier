/* AS REGRAS DO SITE DA BLUE BUTTERFLY ATELIER, NUM SÓ SÍTIO.
 *
 * Quem as lê: o gerador (src/build.mjs) e o PAINEL (backoffice.bluebutterflyatelier.pt), que usa uma cópia byte a
 * byte deste ficheiro (estatico/js/regras.js): os mesmos problemas e o ecrã do painel onde cada um se corrige
 * (ecraDe). Por isso é um ES module puro: nenhum import, nada de node:*.
 *
 * Uma peça (content/produtos/<id>.json; o id é o nome do ficheiro, o endereço /peca/<id>/, e não muda):
 *   nome, categoria, ordem (número; o site junta as peças por categoria e ordena-as por ela), frase (o texto da ficha),
 *   personalizar [o que o cliente escolhe: «Nome», «Cores»…], fotos [nomes de media/fotos/, sem .jpg],
 *   publicado? (false = fora do site; o painel nunca apaga peças)
 *
 * O resto do conteúdo, que o painel também edita:
 *   content/catalogo.json                 { categorias: [{ id, nome, frase, foto, foco, zoom }] } (a ordem é a do site)
 *   content/inicio.json                   capa { sobretitulo, titulo, frase }, categorias { titulo },
 *                                         destaques { titulo, pecas [ids] }, atelier { frase, foto, foco, zoom }
 *   content/paginas/sobre.json            titulo, paragrafos [], foto, foco, zoom, fotos [as do fim]
 *   content/paginas/como-encomendar.json  frase (o topo da página do pedido), nota (por baixo dos botões)
 *   content/fotos.json                    { <nome>: { alt } } (a descrição; sem ela, o site usa o nome da peça)
 *   content/loja.json                     nome, dona, descricao, frase, lema, whatsapp, telefone, instagram, email,
 *                                         emailPorConfirmar, empresa { nome, nif, morada, email }, prazo, entrega
 *
 * O ENQUADRAMENTO de uma fotografia num círculo (as categorias, «O atelier» e «Sobre mim»): «foco» é o ponto da
 * fotografia que fica à vista ("X% Y%", como o object-position) e «zoom» aproxima à volta dele (de 1 a 3). Vive ao
 * lado da fotografia, onde ela é usada: a mesma fotografia aparece inteira (4:5) nos cartões.
 *
 * As classes dos problemas: «bloqueia» pára a publicação (o painel não deixa gravar um problema NOVO destes),
 * «neutraliza» tira do site o que não se pode mostrar (uma peça sem fotografias) e «avisa» só avisa.
 */

export const FICHEIROS = Object.freeze({
  loja: 'content/loja.json', catalogo: 'content/catalogo.json', fotos: 'content/fotos.json', inicio: 'content/inicio.json',
  sobre: 'content/paginas/sobre.json', como: 'content/paginas/como-encomendar.json',
});
export const PASTAS = Object.freeze({ produtos: 'content/produtos', fotos: 'media/fotos' });

/** O identificador de uma peça (e o nome do ficheiro dela): letras minúsculas, algarismos e hífenes. */
export const ID_PECA = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** O nome de uma fotografia em media/fotos/ (sem o .jpg). */
export const NOME_FOTO = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const FOCO = /^(\d{1,3})% (\d{1,3})%$/;
export const ZOOM = Object.freeze([1, 3]);
export const LIMITES = Object.freeze({ nome: 60, frase: 400, personalizar: 8, opcao: 30, fotos: 12, destaques: 12, sobreFotos: 6 });

/* O ecrã do painel onde se corrige cada problema (pelo princípio da chave). */
export const ECRAS = Object.freeze({
  loja: 'Dados da loja', catalogo: 'Categorias', categoria: 'Categorias', inicio: 'Página inicial', sobre: 'Sobre mim',
  como: 'Como encomendar', produto: 'Peças', foto: 'Peças',
});
export const ecraDe = (chave) => ECRAS[String(chave ?? '').split(':')[0]] ?? '';

const eObjecto = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const texto = (v) => typeof v === 'string' && v.trim().length > 0;

export const noSite = (p) => eObjecto(p) && p.publicado !== false;

/** Um enquadramento («foco» e «zoom») que o site sabe desenhar. Os dois podem faltar: o centro e sem zoom. */
export function enquadramentoValido(o) {
  if (!eObjecto(o)) return false;
  const foco = o.foco ?? '50% 50%';
  const m = typeof foco === 'string' ? FOCO.exec(foco) : null;
  if (!m || Number(m[1]) > 100 || Number(m[2]) > 100) return false;
  const zoom = o.zoom ?? 1;
  return typeof zoom === 'number' && Number.isFinite(zoom) && zoom >= ZOOM[0] && zoom <= ZOOM[1];
}

/** «351912345678» (o número do WhatsApp, com o indicativo, só algarismos). */
export const whatsappValido = (v) => typeof v === 'string' && /^[1-9]\d{8,14}$/.test(v);
/** O telefone português de 9 algarismos (o que o site mostra). */
export const telefoneValido = (v) => typeof v === 'string' && /^[29]\d{8}$/.test(v);
/** O utilizador do Instagram (sem @ nem endereço). */
export const instagramValido = (v) => typeof v === 'string' && /^[A-Za-z0-9._]{1,30}$/.test(v);
export const emailValido = (v) => typeof v === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

/* O QUE A LEI PEDE EM PRODUÇÃO (quando o site deixar de ser pré-visualização): a identificação de quem vende. Fora de
   produção, o que falta aparece no site «[por confirmar: …]». */
export function problemasDeProducao(loja) {
  const out = [];
  const falta = ['nome', 'nif', 'morada', 'email'].filter((k) => !texto(loja?.empresa?.[k]));
  if (falta.length) out.push({ classe: 'bloqueia', chave: 'loja:legal', mensagem: `Dados da loja: faltam os dados legais (${falta.join(', ')}).`, ecra: ecraDe('loja') });
  if (loja?.emailPorConfirmar) out.push({ classe: 'bloqueia', chave: 'loja:email', mensagem: 'Dados da loja: o email tem de estar confirmado.', ecra: ecraDe('loja') });
  return out;
}

/* ── Problemas do conteúdo ──
 * `ficheiros` (opcional; o gerador e o painel dão-no) é o que há nas pastas de media/: { fotos: [nomes de
 * media/fotos/, sem .jpg] }. Sem ele, não se confere se as fotografias existem. */
export function problemas({ loja, catalogo, produtos, fotos, inicio, sobre, como, ficheiros = null }) {
  const lista = [];
  const add = (classe, chave, mensagem) => lista.push({ classe, chave, mensagem, ecra: ecraDe(chave) });
  const naPasta = eObjecto(ficheiros) && Array.isArray(ficheiros.fotos) ? new Set(ficheiros.fotos) : null;
  const temFoto = (f) => typeof f === 'string' && NOME_FOTO.test(f) && (!naPasta || naPasta.has(f));

  // ── os dados da loja ──
  if (!eObjecto(loja) || !texto(loja.nome)) add('bloqueia', 'loja', 'Falta o nome da loja.');
  if (eObjecto(loja)) {
    if (!whatsappValido(loja.whatsapp)) add('bloqueia', 'loja:whatsapp', 'Dados da loja: o WhatsApp tem de ser o número com o indicativo, só algarismos (ex.: 351912345678).');
    if (!telefoneValido(loja.telefone)) add('bloqueia', 'loja:telefone', 'Dados da loja: o telefone tem de ter 9 algarismos.');
    if (!instagramValido(loja.instagram)) add('bloqueia', 'loja:instagram', 'Dados da loja: o Instagram é o nome da conta, sem @ nem endereço.');
    if (loja.email && !emailValido(loja.email)) add('bloqueia', 'loja:email', 'Dados da loja: o email não é válido.');
    if (loja.empresa?.email && !emailValido(loja.empresa.email)) add('bloqueia', 'loja:empresa:email', 'Dados da loja: o email dos dados legais não é válido.');
    if (loja.empresa?.nif && !/^\d{9}$/.test(String(loja.empresa.nif))) add('bloqueia', 'loja:empresa:nif', 'Dados da loja: o NIF tem 9 algarismos.');
    if (!texto(loja.frase)) add('avisa', 'loja:frase', 'Dados da loja: falta a frase (aparece no rodapé).');
  }
  if (eObjecto(fotos)) for (const [n, f] of Object.entries(fotos)) {
    if (!eObjecto(f) || (f.alt != null && typeof f.alt !== 'string')) add('bloqueia', `foto:${n}:alt`, `A descrição da fotografia «${n}» não se lê.`);
  } else add('bloqueia', 'foto', 'As descrições das fotografias (content/fotos.json) não se leem.');

  // ── as categorias ──
  const cats = Array.isArray(catalogo?.categorias) ? catalogo.categorias : null;
  if (!cats || !cats.length) add('bloqueia', 'catalogo', 'O catálogo não tem categorias.');
  const vistas = new Set();
  for (const c of cats || []) {
    if (!eObjecto(c) || !ID_PECA.test(String(c.id || ''))) { add('bloqueia', 'catalogo:id', 'Uma categoria não tem identificador.'); continue; }
    if (vistas.has(c.id)) add('bloqueia', `categoria:${c.id}:repetida`, `A categoria «${c.id}» aparece duas vezes.`);
    vistas.add(c.id);
    if (!texto(c.nome)) add('bloqueia', `categoria:${c.id}:nome`, `Uma categoria (${c.id}) não tem nome.`);
    if (!temFoto(c.foto)) add('bloqueia', `categoria:${c.id}:foto`, `A categoria «${c.nome || c.id}» não tem fotografia.`);
    if (!enquadramentoValido(c)) add('bloqueia', `categoria:${c.id}:enquadramento`, `A categoria «${c.nome || c.id}»: o enquadramento da fotografia não é válido.`);
  }

  // ── as peças ──
  for (const [id, p] of Object.entries(produtos || {})) {
    if (!ID_PECA.test(id)) { add('bloqueia', `produto:${id}:id`, `A peça «${id}» tem um nome de ficheiro que não serve de endereço.`); continue; }
    if (!eObjecto(p)) { add('bloqueia', `produto:${id}`, `A peça «${id}» não se lê.`); continue; }
    if (typeof p.ordem !== 'number' || !Number.isFinite(p.ordem)) add('bloqueia', `produto:${id}:ordem`, `«${p.nome || id}» não tem lugar na lista (a ordem).`);
    if (p.personalizar != null && !(Array.isArray(p.personalizar) && p.personalizar.every(texto))) add('bloqueia', `produto:${id}:personalizar`, `«${p.nome || id}»: o que se personaliza tem de ser uma lista de palavras.`);
    if (p.publicado != null && typeof p.publicado !== 'boolean') add('bloqueia', `produto:${id}:publicado`, `«${p.nome || id}»: «no site» tem de ser sim ou não.`);
    if (!noSite(p)) continue;   // fora do site: o resto não conta
    if (!texto(p.nome)) add('neutraliza', `produto:${id}:nome`, `A peça «${id}» não tem nome.`);
    if (!vistas.has(p.categoria)) add('neutraliza', `produto:${id}:categoria`, `«${p.nome || id}» está numa categoria que não existe (${p.categoria}).`);
    if (!Array.isArray(p.fotos) || !p.fotos.length) add('neutraliza', `produto:${id}:fotos`, `«${p.nome || id}» não tem fotografias.`);
    for (const f of Array.isArray(p.fotos) ? p.fotos : []) if (!temFoto(f)) add('neutraliza', `produto:${id}:foto`, `«${p.nome || id}» usa a fotografia «${f}», que não existe.`);
    if (!texto(p.frase)) add('avisa', `produto:${id}:frase`, `«${p.nome || id}» não tem texto.`);
  }

  // ── a página inicial ──
  if (!eObjecto(inicio)) add('bloqueia', 'inicio', 'A página inicial não se lê.');
  else {
    if (!texto(inicio.capa?.titulo)) add('bloqueia', 'inicio:capa:titulo', 'Página inicial: falta o título da capa.');
    if (!texto(inicio.categorias?.titulo)) add('bloqueia', 'inicio:categorias:titulo', 'Página inicial: falta o título das categorias.');
    if (!texto(inicio.destaques?.titulo)) add('bloqueia', 'inicio:destaques:titulo', 'Página inicial: falta o título das peças em destaque.');
    if (!Array.isArray(inicio.destaques?.pecas)) add('bloqueia', 'inicio:destaques', 'Página inicial: a lista das peças em destaque não se lê.');
    else {
      if (!inicio.destaques.pecas.length) add('avisa', 'inicio:destaques:vazia', 'Página inicial: não há peças em destaque.');
      for (const id of inicio.destaques.pecas) if (!noSite(produtos?.[id])) add('avisa', `inicio:destaques:${id}`, `Página inicial: «${produtos?.[id]?.nome || id}» está nos destaques, mas não está no site.`);
    }
    if (!temFoto(inicio.atelier?.foto)) add('bloqueia', 'inicio:atelier:foto', 'Página inicial: falta a fotografia de «O atelier».');
    if (!enquadramentoValido(inicio.atelier)) add('bloqueia', 'inicio:atelier:enquadramento', 'Página inicial: o enquadramento da fotografia de «O atelier» não é válido.');
    if (!texto(inicio.atelier?.frase)) add('avisa', 'inicio:atelier:frase', 'Página inicial: falta a frase de «O atelier».');
  }

  // ── Sobre mim ──
  if (!eObjecto(sobre)) add('bloqueia', 'sobre', '«Sobre mim» não se lê.');
  else {
    if (!texto(sobre.titulo)) add('bloqueia', 'sobre:titulo', 'Sobre mim: falta o título.');
    if (!Array.isArray(sobre.paragrafos) || !sobre.paragrafos.some(texto)) add('bloqueia', 'sobre:paragrafos', 'Sobre mim: falta o texto.');
    if (!temFoto(sobre.foto)) add('bloqueia', 'sobre:foto', 'Sobre mim: falta a fotografia.');
    if (!enquadramentoValido(sobre)) add('bloqueia', 'sobre:enquadramento', 'Sobre mim: o enquadramento da fotografia não é válido.');
    if (sobre.fotos != null && !Array.isArray(sobre.fotos)) add('bloqueia', 'sobre:fotos', 'Sobre mim: a lista das fotografias do fim não se lê.');
    for (const f of Array.isArray(sobre.fotos) ? sobre.fotos : []) if (!temFoto(f)) add('avisa', `sobre:fotos:${f}`, `Sobre mim: a fotografia «${f}» não existe e não aparece.`);
  }

  // ── Como encomendar (a página do pedido) ──
  if (!eObjecto(como)) add('bloqueia', 'como', '«Como encomendar» não se lê.');
  else {
    if (!texto(como.frase)) add('avisa', 'como:frase', 'Como encomendar: falta a frase do topo da página do pedido.');
    if (!texto(como.nota)) add('avisa', 'como:nota', 'Como encomendar: falta a nota por baixo dos botões.');
  }
  return lista;
}
