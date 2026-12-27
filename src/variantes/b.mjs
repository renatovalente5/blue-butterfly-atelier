// Proposta B — «Bastidor». Capa com o vídeo da costura a ecrã inteiro e o texto ao centro, em baixo; cabeçalho com o
// logótipo ao centro (menu à esquerda, pedido à direita; no computador «Peças · Sobre» à esquerda); categorias em
// círculos com um pesponto cor-de-rosa à volta, como bastidores; peças em fotografias inteiras (4:5); loja com as
// categorias numa coluna à esquerda; ficha com as miniaturas ao lado (com a peça no pedido, o botão de juntar dá
// lugar a «− N no pedido +», o número no círculo rosa do cesto); rodapé azul-noite com o logótipo vertical (a
// borboleta em cima e «by Carina Duarte») e a frase à esquerda e as colunas «Atelier» e «Contactos» ao lado.
// Letras: Literata (títulos) e Cabin (texto).
import {
  LOJA, PECAS, INICIO, SOBRE, COMO, VIDEOS, existeFoto, esc, url, img, video, posterUrl, icone, logo, FORA, whatsappUrl, instagramUrl,
  urlPeca, urlCategoria, categoria, pecasDe, comPecas, juntarTextos, altDe, altFoto, enquadramento,
} from '../util.mjs';
import { cabeca, atributosHtml, catalogoJson } from '../comum.mjs';
import { avisoDaPeca, contactos, quemFaz } from '../textos.mjs';
import { livroReclamacoes } from '../../legal-comum/index.mjs';
import { assinatura } from '../assinatura-r-digital.mjs';

export const variante = {
  nome: 'Bastidor',
  css: '/assets/css/b.css',
  fontes: ['/assets/fontes/literata.woff2', '/assets/fontes/cabin.woff2'],
  cor: '#F5EFE5',
};

const ANO = 2026;
const NAV = [
  { caminho: '/pecas/', nome: 'Peças' },
  { caminho: '/sobre/', nome: 'Sobre' },
];

function cabecalho(pagina) {
  const sobreCapa = Boolean(pagina.capa);
  const atual = (c) => (pagina.caminho === c || (c === '/pecas/' && /^\/(pecas|peca)\//.test(pagina.caminho)) ? ' aria-current="page"' : '');
  return `<header class="cab" data-cabecalho>
  <div class="cab__dentro">
    <div class="cab__esq">
      <button class="cab__menu" type="button" data-menu-abrir aria-expanded="false" aria-controls="menu">${icone('menu')}<span>Menu</span></button>
      <nav class="cab__nav" aria-label="Principal">${NAV.map((n) => `<a href="${url(n.caminho)}"${atual(n.caminho)}>${n.nome}</a>`).join('')}</nav>
    </div>
    <a class="cab__marca" href="${url('/')}" aria-label="Blue Butterfly Atelier, início">
      ${sobreCapa ? logo('horizontal', { classe: 'cab__logo cab__logo--branco', branco: true, prioridade: true }) : ''}
      ${logo('horizontal', { classe: 'cab__logo cab__logo--cor', prioridade: !sobreCapa })}
    </a>
    <div class="cab__dir">
      <a class="cab__pedido" href="${url('/pedido/')}" data-pedido-rotulo aria-label="Pedido"${atual('/pedido/')}><span class="cab__cesto">${icone('saco')}<span class="conta" data-pedido-conta hidden></span></span><span class="cab__pedido-txt">Pedido</span></a>
    </div>
  </div>
  <div class="gaveta" id="menu" data-menu>
    <div class="gaveta__topo">
      <button type="button" class="gaveta__fechar" data-menu-fechar>${icone('fechar')}<span class="sr">Fechar o menu</span></button>
      ${logo('horizontal', { classe: 'gaveta__logo' })}
    </div>
    <nav class="gaveta__nav" aria-label="Menu">
      <a href="${url('/')}">Início</a>
      <a href="${url('/pecas/')}">Peças</a>
      <a href="${url('/sobre/')}">Sobre mim</a>
      <a href="${url('/pedido/')}">Pedido <span class="conta" data-pedido-conta hidden></span></a>
    </nav>
    <ul class="gaveta__cats" aria-label="Categorias">${comPecas().map((c) => `<li><a href="${urlCategoria(c)}">${esc(c.nome)}</a></li>`).join('')}</ul>
    <a class="ligacao gaveta__wa" href="${whatsappUrl()}" ${FORA}>${icone('whatsapp')}Falar no WhatsApp</a>
  </div>
</header>`;
}

function rodape() {
  return `<footer class="rod">
  <div class="rod__dentro">
    <div class="rod__marca-col">
      <a class="rod__marca" href="${url('/')}" aria-label="Blue Butterfly Atelier, início">${logo('vertical', { classe: 'rod__logo', branco: true })}</a>
      <p class="rod__frase">${esc(LOJA.frase)}</p>
    </div>
    <nav class="rod__col rod__col--nav" aria-labelledby="rod-atelier">
      <h2 class="rod__titulo" id="rod-atelier">Atelier</h2>
      <a href="${url('/pecas/')}">Peças</a><a href="${url('/sobre/')}">Sobre mim</a>
    </nav>
    <div class="rod__col rod__col--redes">
      <h2 class="rod__titulo">Contactos</h2>
      <a href="${instagramUrl()}" ${FORA}>${icone('instagram')}<span>Instagram</span></a>
      <a href="${whatsappUrl()}" ${FORA}>${icone('whatsapp')}<span>WhatsApp</span></a>
    </div>
  </div>
  <div class="rod__base">
    <span class="rod__copy">© ${ANO} ${esc(LOJA.nome)}</span>
    <span class="rod__legais"><a href="${url('/termos/')}">Termos</a><a href="${url('/privacidade/')}">Privacidade</a>${livroReclamacoes({ variante: 'discreto', icone: false, classe: 'rod__livro' })}</span>
  </div>
  ${assinatura({ tom: 'escuro' })}
</footer>`;
}

export function documento(pagina) {
  return `<!doctype html>
<html ${atributosHtml(pagina.capa ? 'tem-capa' : '')}>
<head>
${cabeca(pagina, variante)}
</head>
<body class="${pagina.classe || ''}">
<a class="saltar" href="#conteudo">Saltar para o conteúdo</a>
${cabecalho(pagina)}
<main id="conteudo">
${pagina.corpo}
</main>
${rodape()}
<p class="sr" data-pedido-aviso role="status" aria-live="polite"></p>
</body>
</html>`;
}

// ——— categorias: o aro (fotografia redonda) com o enquadramento de content/catalogo.json ———
function aro(c) {
  const { zoom, estilo } = enquadramento(c, `Categoria ${c.id}`);
  // com zoom, a fotografia mostra-se maior: pede-se a versão à medida para não ficar desfocada
  const sizes = `(min-width: 700px) ${Math.round(160 * zoom)}px, ${Math.round(28 * zoom)}vw`;
  return `<li><a class="aro" href="${urlCategoria(c)}"><span class="aro__foto">${img(c.foto, { alt: '', sizes, atributos: estilo })}</span><span class="aro__nome">${esc(c.nome)}</span></a></li>`;
}

// ——— peças ———
// comCat: o nome da categoria por baixo do nome da peça, só nas listas que misturam categorias
// (numa página de categoria, ou em «Mais em Bebé», seria a mesma palavra repetida em todos os cartões)
function cartao(p, { sizes = '(min-width: 1100px) 280px, (min-width: 700px) 30vw, 46vw', comCat = true } = {}) {
  return `<a class="cartao" href="${urlPeca(p)}">
  <span class="cartao__foto">${img(p.fotos[0], { alt: '', sizes })}</span>
  <span class="cartao__nome">${esc(p.nome)}</span>
  ${comCat ? `<span class="cartao__cat">${esc(categoria(p.categoria).nome)}</span>` : ''}
</a>`;
}

export function inicio() {
  const t = INICIO;
  const destaques = t.destaques.pecas.map((id) => PECAS.find((p) => p.id === id)).filter(Boolean);
  const atelier = enquadramento(t.atelier, 'Página inicial, «O atelier»');
  return {
    caminho: '/', titulo: LOJA.nome, descricao: LOJA.descricao, capa: 'capa-costura', classe: 'pg-inicio',
    corpo: `<section class="capa" aria-labelledby="capa-titulo">
  <div class="capa__media">${video('capa-costura', { classe: 'capa__video' })}</div>
  <div class="capa__veu" aria-hidden="true"></div>
  <div class="capa__texto">
    ${t.capa.sobretitulo?.trim() ? `<p class="capa__sobre">${esc(t.capa.sobretitulo)}</p>` : ''}
    <h1 id="capa-titulo">${esc(t.capa.titulo)}</h1>
    ${t.capa.frase?.trim() ? `<p class="capa__frase">${esc(t.capa.frase)}</p>` : ''}
    <div class="capa__acoes">
      <a class="botao botao--claro" href="${url('/pecas/')}">Ver as peças</a>
      <a class="capa__wa" href="${whatsappUrl('Olá Carina! Gostava de encomendar uma peça.')}" ${FORA}>Falar no WhatsApp${icone('seta')}</a>
    </div>
  </div>
</section>

<section class="seccao seccao--cats" aria-labelledby="cats-titulo">
  <div class="contentor">
    <h2 class="seccao__titulo" id="cats-titulo">${esc(t.categorias.titulo)}</h2>
    <ul class="aros">${comPecas().map((c) => aro(c)).join('')}</ul>
  </div>
</section>

${destaques.length ? `<section class="seccao seccao--destaques" aria-labelledby="dest-titulo">
  <div class="contentor fila" data-fila>
    <div class="fila__topo">
      <h2 class="seccao__titulo" id="dest-titulo">${esc(t.destaques.titulo)}</h2>
      <div class="fila__controlos">
        <a class="ligacao" href="${url('/pecas/')}">Ver todas</a>
        <button class="fila__seta" type="button" data-fila-seta="esq" aria-label="Anteriores">${icone('voltar')}</button>
        <button class="fila__seta" type="button" data-fila-seta="dir" aria-label="Seguintes">${icone('seta')}</button>
      </div>
    </div>
    <div class="fila__faixa" data-fila-faixa role="list" aria-label="${esc(t.destaques.titulo)}">${destaques.map((p) => `<div role="listitem">${cartao(p, { sizes: '(min-width: 1100px) 270px, (min-width: 700px) 30vw, 64vw' })}</div>`).join('')}</div>
  </div>
</section>` : ''}

<section class="seccao seccao--atelier" aria-labelledby="atelier-titulo">
  <div class="contentor atelier-curto">
    <div class="atelier-curto__foto">${img(t.atelier.foto, { alt: altFoto(t.atelier.foto), sizes: `(min-width: 800px) ${Math.round(360 * atelier.zoom)}px, ${Math.round(72 * atelier.zoom)}vw`, atributos: atelier.estilo })}</div>
    <div class="atelier-curto__texto">
      <h2 class="sr" id="atelier-titulo">O atelier</h2>
      ${t.atelier.frase?.trim() ? `<blockquote><p>${esc(t.atelier.frase)}</p></blockquote>` : ''}
      <p class="atelier-curto__quem">${esc(LOJA.dona)}</p>
      <a class="ligacao" href="${url('/sobre/')}">Conhecer o atelier${icone('seta')}</a>
    </div>
  </div>
</section>`,
  };
}

export function pecas(cat) {
  const lista = cat ? pecasDe(cat.id) : PECAS;
  const caminho = cat ? `/pecas/${cat.id}/` : '/pecas/';
  return {
    caminho, titulo: cat ? cat.nome : 'Peças', classe: 'pg-pecas', imagem: cat ? cat.foto : undefined,
    descricao: cat ? juntarTextos(': ', cat.nome, cat.frase) : 'Todas as peças da Blue Butterfly Atelier: para bebé, criança, presentes e empresas, feitas por encomenda.',
    corpo: `<div class="contentor loja">
  <div class="loja__topo">
    <h1 data-troca-titulo="titulo">${esc(cat ? cat.nome : 'Peças')}</h1>
    <p class="loja__frase" data-troca-titulo="frase">${esc(cat ? cat.frase : 'Tudo é feito por encomenda, com o nome, a frase ou as cores que escolher.')}</p>
  </div>
  <div class="loja__lado">
    <p class="loja__rotulo" aria-hidden="true">Categorias</p>
    <nav class="loja__cats" data-separadores aria-label="Categorias">
      <a href="${urlCategoria(null)}"${cat ? '' : ' aria-current="page"'}>Todas</a>
      ${comPecas(cat?.id).map((c) => `<a href="${urlCategoria(c)}"${cat && cat.id === c.id ? ' aria-current="page"' : ''}>${esc(c.nome)}</a>`).join('')}
    </nav>
  </div>
  <div class="loja__painel" data-painel aria-live="polite">
    <ul class="grelha">${lista.map((p) => `<li>${cartao(p, { comCat: !cat })}</li>`).join('')}</ul>
  </div>
</div>`,
  };
}

export function peca(p) {
  const c = categoria(p.categoria);
  const outras = pecasDe(p.categoria).filter((x) => x.id !== p.id).slice(0, 4);
  const pergunta = whatsappUrl(`Olá Carina! Tenho uma pergunta sobre a peça «${p.nome}».`);
  // A galeria: o vídeo da peça («video» no ficheiro dela; o painel não lhe mexe) à frente das fotografias. O cartão e
  // a imagem de partilha continuam a ser a 1.ª fotografia.
  const quem = quemFaz(p);
  const aviso = avisoDaPeca(p);
  const media = [...(p.video ? [{ video: p.video }] : []), ...p.fotos.map((foto, i) => ({ foto, i }))];
  const varias = media.length > 1;
  const slide = (m, k) => (m.video
    ? `<figure class="galeria__slide media-video" data-slide>${video(m.video)}</figure>`
    : `<figure class="galeria__slide" data-slide>${img(m.foto, { alt: altDe(p, m.i), sizes: '(min-width: 1100px) 540px, (min-width: 720px) 48vw, 100vw', prioridade: k === 0 })}</figure>`);
  const mini = (m, k) => (m.video
    ? `<button type="button" class="galeria__mini galeria__mini--video" data-mostrar="${k}" aria-label="Vídeo"><picture><img src="${posterUrl(m.video)}" width="${VIDEOS[m.video].w}" height="${VIDEOS[m.video].h}" alt="" loading="lazy" decoding="async"></picture></button>`
    : `<button type="button" class="galeria__mini" data-mostrar="${k}" aria-label="Fotografia ${m.i + 1} de ${p.fotos.length}">${img(m.foto, { alt: '', sizes: '72px' })}</button>`);
  return {
    caminho: `/peca/${p.id}/`, titulo: p.nome, descricao: juntarTextos('. ', p.nome, p.frase), imagem: p.fotos[0], classe: 'pg-peca',
    corpo: `<div class="contentor">
  <nav class="migalhas" aria-label="Estou em"><a href="${url('/pecas/')}">Peças</a><span aria-hidden="true">·</span><a href="${urlCategoria(c)}">${esc(c.nome)}</a></nav>
  <article class="ficha">
    <div class="ficha__galeria${varias ? ' ficha__galeria--varias' : ''}" data-galeria>
      <div class="galeria__faixa" data-galeria-faixa${varias ? ` tabindex="0" aria-label="${p.video ? 'Vídeo e fotografias' : 'Fotografias'}"` : ''}>
        ${media.map(slide).join('')}
      </div>
      ${varias ? `<div class="galeria__minis">${media.map(mini).join('')}</div>` : ''}
    </div>
    <div class="ficha__info">
      <p class="ficha__cat"><a href="${urlCategoria(c)}">${esc(c.nome)}</a></p>
      <h1>${esc(p.nome)}</h1>
      <p class="ficha__texto">${esc(p.frase)}</p>
      ${p.personalizar?.length ? `<div class="ficha__pers"><h2>Pode escolher</h2><ul>${p.personalizar.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      <div class="ficha__acoes">
        <button class="botao botao--escuro botao--largo" type="button" data-juntar="${esc(p.id)}" data-nome="${esc(p.nome)}">${icone('mais')}Juntar ao pedido</button>
        <div class="passo" data-passo="${esc(p.id)}" data-nome="${esc(p.nome)}" role="group" aria-label="${esc(p.nome)} no pedido" hidden>
          <button type="button" data-passo-acao="menos" aria-label="Menos uma">${icone('menos')}</button>
          <span class="passo__conta"><span class="passo__n" data-passo-n></span> no pedido</span>
          <button type="button" data-passo-acao="mais" aria-label="Mais uma">${icone('mais')}</button>
        </div>
        <a class="botao botao--contorno botao--largo" href="${url('/pedido/')}" data-ver-pedido="${esc(p.id)}" hidden>${icone('certo')}Ver o pedido</a>
        <a class="ligacao" href="${pergunta}" ${FORA}>${icone('whatsapp')}Perguntar pelo WhatsApp</a>
      </div>
      <p class="ficha__nota">Feita por encomenda. O preço e o prazo dependem da personalização: respondo no WhatsApp.</p>
      <p class="ficha__nota">Feita à sua escolha, não tem os 14 dias para desistir. <a href="${url('/termos/')}">Saber mais</a></p>
      <p class="ficha__nota">${quem.rotulo}: ${quem.html}</p>
      ${aviso ? `<p class="ficha__nota"><strong>Atenção:</strong> ${esc(aviso)}</p>` : ''}
    </div>
  </article>
  ${outras.length ? `<section class="seccao seccao--outras" aria-labelledby="outras-titulo"><div class="outras__topo"><h2 class="seccao__titulo" id="outras-titulo">Mais em ${esc(c.nome)}</h2><a class="ligacao" href="${urlCategoria(c)}">Ver todas${icone('seta')}</a></div>
  <ul class="grelha grelha--4">${outras.map((x) => `<li>${cartao(x, { comCat: false })}</li>`).join('')}</ul></section>` : ''}
</div>`,
  };
}

export function pedido() {
  const e = COMO;
  return {
    caminho: '/pedido/', titulo: 'Pedido', descricao: 'O seu pedido: as peças que escolheu, para enviar pelo WhatsApp.', classe: 'pg-pedido',
    corpo: `<section class="topo-pagina"><div class="contentor contentor--estreito">
  <h1>O seu pedido</h1>
  <p class="topo-pagina__frase">${esc(e.frase)}</p>
</div></section>
<section class="seccao seccao--pedido"><div class="contentor contentor--estreito" data-pedido>
  <div class="pedido-vazio" data-pedido-vazio>
    <p>Ainda não juntou nenhuma peça.</p>
    <a class="botao botao--escuro" href="${url('/pecas/')}">Ver as peças</a>
  </div>
  <div data-pedido-cheio hidden>
    <ul class="pedido-lista" data-pedido-lista aria-label="Peças do pedido"></ul>
    <template data-pedido-linha><li class="linha">
      <a class="linha__foto" data-campo="link" tabindex="-1" aria-hidden="true"><img data-campo="foto" alt="" width="104" height="130"></a>
      <div class="linha__info">
        <a class="linha__nome" data-campo="link"><span data-campo="nome"></span></a>
        <span class="linha__cat" data-campo="categoria"></span>
        <label class="linha__rotulo" data-para-nota>Personalização</label>
        <textarea class="campo" data-campo="nota" rows="2" maxlength="500"></textarea>
        <div class="linha__lado">
          <div class="qtd"><button type="button" data-acao="menos">${icone('menos')}</button><span data-campo="qtd" aria-live="polite"></span><button type="button" data-acao="mais">${icone('mais')}</button></div>
          <button type="button" class="linha__tirar" data-acao="tirar">${icone('lixo')}<span>Tirar</span></button>
        </div>
      </div>
    </li></template>
    <label class="pedido-obs__rotulo" for="obs">Observações <span>(opcional)</span></label>
    <textarea class="campo" id="obs" data-pedido-obs rows="3" maxlength="1000" placeholder="Para quando precisa, cores preferidas, tamanhos…"></textarea>
    <div class="pedido-enviar">
      <button type="button" class="botao botao--escuro botao--largo" data-pedido-enviar>${icone('whatsapp')}Enviar pelo WhatsApp</button>
      <button type="button" class="botao botao--contorno botao--largo" data-pedido-instagram>${icone('instagram')}Enviar pelo Instagram</button>
      <a class="ligacao" data-pedido-ig-abrir hidden ${FORA}>Abrir a conversa no Instagram${icone('seta')}</a>
    </div>
    <p class="pedido-nota">${esc(e.nota)}</p>
    <p class="pedido-nota">As peças são feitas à sua escolha e não têm os 14 dias para desistir. <a href="${url('/termos/')}" data-termos>Termos e condições</a></p>
    <p class="pedido-estado" data-pedido-estado role="status"></p>
  </div>
</div></section>
${catalogoJson()}`,
  };
}

/* A descrição da «Sobre mim» (Google e partilhas): o começo do texto, parágrafo a parágrafo, até ter corpo. O 1.º
   parágrafo dela é só «Olá, sou a Carina!» (8 dez). */
const descricaoDoSobre = (ps) => (Array.isArray(ps) ? ps : []).map((p) => String(p ?? '').replace(/\s+/g, ' ').trim()).filter(Boolean)
  .reduce((d, p) => (d.length >= 80 ? d : `${d} ${p}`.trim()), '');

export function sobre() {
  const s = SOBRE;
  const foto = enquadramento(s, '«Sobre mim»');
  // A fila do fim: as fotografias (o painel edita-as) e, em 2.º lugar, o vídeo («video» no sobre.json; o painel não
  // lhe mexe), a passar sozinho como o da capa.
  const fim = (s.fotos || []).filter(existeFoto).map((f) => `<li>${img(f, { alt: altFoto(f), sizes: '(min-width: 900px) 360px, 64vw' })}</li>`);
  if (s.video) fim.splice(Math.min(1, fim.length), 0, `<li class="media-video">${video(s.video, { prioridade: false })}</li>`);
  return {
    caminho: '/sobre/', titulo: 'Sobre mim', descricao: descricaoDoSobre(s.paragrafos), classe: 'pg-sobre',
    corpo: `<section class="seccao seccao--primeira"><div class="contentor sobre">
  <div class="sobre__foto">${img(s.foto, { alt: altFoto(s.foto), sizes: `(min-width: 900px) ${Math.round(380 * foto.zoom)}px, ${Math.round(76 * foto.zoom)}vw`, prioridade: true, atributos: foto.estilo })}</div>
  <div class="sobre__texto">
    <h1>${esc(s.titulo)}</h1>
    ${s.paragrafos.map((p) => `<p>${esc(p)}</p>`).join('')}
    <p class="sobre__lema">${esc(LOJA.lema)}</p>
    <h2>Contactos</h2>
    <ul class="contactos">${contactos().map((c) => `<li><a href="${esc(c.href)}"${c.href.startsWith('http') ? ` ${FORA}` : ''}>${icone(c.icone)}<span><strong>${esc(c.nome)}</strong>${esc(c.texto)}${c.nota ? `<small>${esc(c.nota)}</small>` : ''}</span></a></li>`).join('')}</ul>
  </div>
</div></section>
<section class="seccao"><div class="contentor">
  <ul class="atelier">
    ${fim.join('\n    ')}
  </ul>
</div></section>`,
  };
}

export function texto(t) {
  return {
    caminho: t.caminho, titulo: t.titulo, descricao: t.descricao, classe: 'pg-texto',
    corpo: `<section class="topo-pagina"><div class="contentor contentor--estreito"><h1>${esc(t.titulo)}</h1><p class="topo-pagina__frase">${esc(t.frase)}</p></div></section>
<section class="seccao seccao--texto"><div class="contentor contentor--estreito"><div class="texto">${t.html}</div></div></section>`,
  };
}

export function erro() {
  return {
    caminho: '/404.html', titulo: 'Página não encontrada', descricao: 'Esta página não existe.', classe: 'pg-erro',
    corpo: `<section class="topo-pagina topo-pagina--erro"><div class="contentor contentor--estreito">
  <h1>Esta página não existe</h1>
  <p class="topo-pagina__frase">Pode ter mudado de sítio. As peças estão todas aqui:</p>
  <a class="botao botao--escuro" href="${url('/pecas/')}">Ver as peças</a>
</div></section>`,
  };
}
