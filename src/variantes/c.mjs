// Proposta C — «Retalho». Cabeçalho numa cápsula azul-noite que flutua por cima da página (logótipo de letras
// brancas), igual na capa e ao descer; capa com o vídeo da Carina a ecrã inteiro e o lema dela como título; categorias
// em quadrados com o nome escrito na fotografia; peças sobre retalhos de cor (céu e rosa, alternados); loja em
// quadrados; ficha com as fotografias em grelha e a informação num painel cor de céu; rodapé cor de céu.
// Letras: Baloo 2 (títulos) e Atkinson Hyperlegible Next (texto).
import {
  LOJA, CATEGORIAS, PECAS, esc, url, img, video, icone, logo, FORA, whatsappUrl, instagramUrl,
  urlPeca, urlCategoria, categoria, pecasDe, altDe,
} from '../util.mjs';
import { cabeca, atributosHtml, barraPropostas, catalogoJson } from '../comum.mjs';
import { contactos } from '../textos.mjs';
import { livroReclamacoes } from '../../legal-comum/index.mjs';

export const variante = {
  nome: 'Retalho',
  css: '/assets/css/c.css',
  fontes: ['/assets/fontes/baloo2.woff2', '/assets/fontes/atkinson-next.woff2'],
  cor: '#FFFCF8',
};

const ANO = 2026;
const NAV = [
  { caminho: '/pecas/', nome: 'Peças' },
  { caminho: '/sobre/', nome: 'Sobre' },
];

function cabecalho(pagina) {
  const atual = (c) => (pagina.caminho === c || (c === '/pecas/' && /^\/(pecas|peca)\//.test(pagina.caminho)) ? ' aria-current="page"' : '');
  return `<header class="cab" data-cabecalho>
  <div class="cab__capsula">
    <a class="cab__marca" href="${url('/')}" aria-label="Blue Butterfly Atelier, início">${logo('horizontal', { classe: 'cab__logo', branco: true, prioridade: true })}</a>
    <nav class="cab__nav" aria-label="Principal">
      ${NAV.map((n) => `<a href="${url(n.caminho)}"${atual(n.caminho)}>${n.nome}</a>`).join('')}
    </nav>
    <a class="cab__pedido" href="${url('/pedido/')}" data-pedido-rotulo aria-label="Pedido"${atual('/pedido/')}>${icone('saco')}<span class="cab__pedido-txt">Pedido</span><span class="conta" data-pedido-conta hidden></span></a>
    <button class="cab__menu" type="button" data-menu-abrir aria-expanded="false" aria-controls="menu">${icone('menu')}<span class="sr">Menu</span></button>
  </div>
  <div class="gaveta" id="menu" data-menu>
    <div class="gaveta__topo">${logo('horizontal', { classe: 'gaveta__logo', branco: true })}<button type="button" class="gaveta__fechar" data-menu-fechar>${icone('fechar')}<span class="sr">Fechar o menu</span></button></div>
    <nav class="gaveta__nav" aria-label="Menu">
      <a href="${url('/')}">Início${icone('dir')}</a>
      ${NAV.map((n) => `<a href="${url(n.caminho)}">${n.nome}${icone('dir')}</a>`).join('')}
      <a href="${url('/pedido/')}"><span>Pedido <span class="conta" data-pedido-conta hidden></span></span>${icone('dir')}</a>
    </nav>
    <p class="gaveta__rotulo">Categorias</p>
    <ul class="gaveta__cats">${CATEGORIAS.map((c) => `<li><a href="${urlCategoria(c)}">${esc(c.nome)}</a></li>`).join('')}</ul>
  </div>
</header>`;
}

function rodape() {
  return `<footer class="rod">
  <div class="rod__dentro">
    <div class="rod__marca">
      ${logo('horizontal', { classe: 'rod__logo' })}
      <p>${esc(LOJA.frase)}</p>
      <ul class="rod__redes">
        <li><a href="${instagramUrl()}" ${FORA}>${icone('instagram')}Instagram</a></li>
        <li><a href="${whatsappUrl()}" ${FORA}>${icone('whatsapp')}WhatsApp</a></li>
      </ul>
    </div>
    <nav class="rod__col" aria-label="Peças">
      <h2>Peças</h2>
      <ul>${CATEGORIAS.map((c) => `<li><a href="${urlCategoria(c)}">${esc(c.nome)}</a></li>`).join('')}</ul>
    </nav>
    <nav class="rod__col" aria-label="Atelier">
      <h2>Atelier</h2>
      <ul><li><a href="${url('/sobre/')}">Sobre mim</a></li><li><a href="${url('/pedido/')}">Como encomendar</a></li></ul>
    </nav>
  </div>
  <div class="rod__base" data-rodape-base>
    <span class="rod__copy">© ${ANO} ${esc(LOJA.nome)}</span>
    <span class="rod__legais"><a href="${url('/termos/')}">Termos</a><a href="${url('/privacidade/')}">Privacidade</a>${livroReclamacoes({ variante: 'discreto', icone: false, classe: 'rod__livro' })}</span>
  </div>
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
${barraPropostas(pagina.caminho)}
</body>
</html>`;
}

// ——— peças ———
const TAMANHOS_GRELHA = '(min-width: 1200px) 285px, (min-width: 700px) 31vw, 46vw';
function cartao(p) {
  return `<a class="cartao" href="${urlPeca(p)}">
  <span class="cartao__foto">${img(p.fotos[0], { alt: '', sizes: TAMANHOS_GRELHA })}</span>
  <span class="cartao__nome">${esc(p.nome)}</span>
</a>`;
}
// uma peça sobre um retalho de cor (os destaques do início)
const retalho = (p) => `<a class="retalho" href="${urlPeca(p)}">
  <span class="retalho__foto">${img(p.fotos[0], { alt: '', sizes: '(min-width: 1100px) 270px, (min-width: 700px) 30vw, 56vw' })}</span>
  <span class="retalho__nome">${esc(p.nome)}</span>
</a>`;

// o lema em duas linhas: «Tu imaginas,» / «eu personalizo.»
function lema() {
  const [a, ...resto] = LOJA.lema.split(', ');
  return resto.length ? `<span>${esc(a)},</span> <span class="capa__cor">${esc(resto.join(', '))}</span>` : esc(LOJA.lema);
}

export function inicio() {
  const destaques = PECAS.filter((p) => p.destaque);
  const t = LOJA.inicio;
  return {
    caminho: '/', titulo: LOJA.nome, descricao: LOJA.descricao, capa: 'capa-carina', classe: 'pg-inicio',
    corpo: `<section class="capa" aria-labelledby="capa-titulo">
  <div class="capa__media">${video('capa-carina', { classe: 'capa__video' })}</div>
  <div class="capa__veu" aria-hidden="true"></div>
  <div class="capa__texto">
    <p class="capa__sobre">${esc(LOJA.frase.replace(/\.$/, ''))}</p>
    <h1 id="capa-titulo">${lema()}</h1>
    <div class="capa__botoes">
      <a class="botao botao--rosa" href="${url('/pecas/')}">Ver as peças</a>
      <a class="botao botao--vidro" href="${whatsappUrl('Olá Carina! Gostava de encomendar uma peça.')}" ${FORA}>${icone('whatsapp')}WhatsApp</a>
    </div>
  </div>
</section>

<section class="seccao seccao--cats" aria-labelledby="cats-titulo">
  <div class="contentor">
    <div class="seccao__topo"><h2 id="cats-titulo">${esc(t.categorias)}</h2><a class="ligacao" href="${url('/pecas/')}">Todas as peças${icone('seta')}</a></div>
    <ul class="cats">${CATEGORIAS.map((c) => `<li><a class="cat" href="${urlCategoria(c)}">${img(c.foto, { alt: '', sizes: '(min-width: 1200px) 225px, (min-width: 700px) 19vw, 44vw' })}<span class="cat__nome">${esc(c.nome)}</span></a></li>`).join('')}</ul>
  </div>
</section>

<section class="seccao" aria-labelledby="dest-titulo">
  <div class="contentor">
    <div class="fila" data-fila>
      <div class="seccao__topo">
        <h2 id="dest-titulo">${esc(t.destaques)}</h2>
        <div class="fila__setas">
          <button class="fila__seta" type="button" data-fila-seta="esq" aria-label="Anteriores">${icone('esq')}</button>
          <button class="fila__seta" type="button" data-fila-seta="dir" aria-label="Seguintes">${icone('dir')}</button>
        </div>
      </div>
      <div class="fila__faixa" data-fila-faixa role="list" aria-label="${esc(t.destaques)}">${destaques.map((p) => `<div role="listitem">${retalho(p)}</div>`).join('')}</div>
    </div>
  </div>
</section>

<section class="seccao seccao--quem" aria-labelledby="quem-titulo">
  <div class="contentor quem">
    <div class="quem__foto">${img('carina-porta', { alt: 'A Carina Duarte no atelier, a sorrir', sizes: '(min-width: 800px) 400px, 78vw' })}</div>
    <div class="quem__texto">
      <h2 id="quem-titulo">Quem faz</h2>
      <blockquote><p>${esc(t.sobre)}</p></blockquote>
      <p class="quem__nome">${esc(LOJA.dona)}</p>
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
    caminho, titulo: cat ? cat.nome : 'Peças', classe: 'pg-pecas',
    descricao: cat ? `${cat.nome}: ${cat.frase}` : 'Todas as peças da Blue Butterfly Atelier: para bebé, criança, presentes e empresas, feitas por encomenda.',
    corpo: `<section class="topo-pagina">
  <div class="contentor">
    <h1 data-troca-titulo="titulo">${esc(cat ? cat.nome : 'Peças')}</h1>
    <p class="topo-pagina__frase" data-troca-titulo="frase">${esc(cat ? cat.frase : 'Tudo é feito por encomenda, com o nome, a frase ou as cores que escolher.')}</p>
    <nav class="pastilhas" data-separadores aria-label="Categorias">
      <a href="${urlCategoria(null)}"${cat ? '' : ' aria-current="page"'}>Todas</a>
      ${CATEGORIAS.map((c) => `<a href="${urlCategoria(c)}"${cat && cat.id === c.id ? ' aria-current="page"' : ''}>${esc(c.nome)}</a>`).join('')}
    </nav>
  </div>
</section>
<section class="seccao seccao--grelha">
  <div class="contentor" data-painel aria-live="polite">
    <ul class="grelha">${lista.map((p) => `<li>${cartao(p)}</li>`).join('')}</ul>
  </div>
</section>`,
  };
}

export function peca(p) {
  const c = categoria(p.categoria);
  const outras = pecasDe(p.categoria).filter((x) => x.id !== p.id).slice(0, 4);
  const pergunta = whatsappUrl(`Olá Carina! Tenho uma pergunta sobre a peça «${p.nome}».`);
  const n = p.fotos.length;
  return {
    caminho: `/peca/${p.id}/`, titulo: p.nome, descricao: `${p.nome}. ${p.texto}`, imagem: p.fotos[0], classe: 'pg-peca',
    corpo: `<div class="contentor">
  <a class="voltar" href="${urlCategoria(c)}">${icone('voltar')}${esc(c.nome)}</a>
  <article class="ficha">
    <div class="ficha__galeria${n > 1 ? ' ficha__galeria--varias' : ''}" data-galeria>
      <div class="galeria__faixa" data-galeria-faixa${n > 1 ? ' tabindex="0" aria-label="Fotografias"' : ''}>
        ${p.fotos.map((f, i) => `<figure class="galeria__slide" data-slide>${img(f, { alt: altDe(p, i), sizes: i === 0 || n === 2 ? '(min-width: 1200px) 640px, (min-width: 720px) 54vw, 92vw' : '(min-width: 1200px) 315px, (min-width: 720px) 27vw, 92vw', prioridade: i === 0 })}</figure>`).join('')}
      </div>
      ${n > 1 ? `<p class="galeria__conta" aria-hidden="true">${p.fotos.map((f, i) => `<span data-mostrar="${i}">${i + 1}/${n}</span>`).join('')}</p>` : ''}
    </div>
    <div class="ficha__info">
      <p class="ficha__cat"><a href="${urlCategoria(c)}">${esc(c.nome)}</a></p>
      <h1>${esc(p.nome)}</h1>
      <p class="ficha__texto">${esc(p.texto)}</p>
      ${p.personalizar?.length ? `<div class="ficha__pers"><h2>Pode escolher</h2><ul>${p.personalizar.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>` : ''}
      <div class="ficha__acoes">
        <button class="botao botao--escuro botao--largo" type="button" data-juntar="${esc(p.id)}" data-nome="${esc(p.nome)}" data-texto="Juntar ao pedido" data-texto-tem="Juntar mais uma">${icone('mais')}<span data-juntar-texto>Juntar ao pedido</span></button>
        <a class="botao botao--contorno botao--largo" href="${url('/pedido/')}" data-ver-pedido="${esc(p.id)}" hidden>${icone('certo')}Ver o pedido</a>
        <a class="ligacao" href="${pergunta}" ${FORA}>${icone('whatsapp')}Perguntar pelo WhatsApp</a>
      </div>
      <p class="ficha__nota">Feita por encomenda. O preço e o prazo dependem da personalização: respondo no WhatsApp.</p>
    </div>
  </article>
  ${outras.length ? `<section class="seccao seccao--outras" aria-labelledby="outras-titulo"><div class="seccao__topo"><h2 id="outras-titulo">Mais em ${esc(c.nome)}</h2><a class="ligacao" href="${urlCategoria(c)}">Ver todas${icone('seta')}</a></div>
  <ul class="grelha">${outras.map((x) => `<li>${cartao(x)}</li>`).join('')}</ul></section>` : ''}
</div>`,
  };
}

export function pedido() {
  const e = LOJA.encomendar;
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
      <a class="linha__foto" data-campo="link" tabindex="-1" aria-hidden="true"><img data-campo="foto" alt="" width="96" height="120"></a>
      <div class="linha__info">
        <a class="linha__nome" data-campo="link"><span data-campo="nome"></span></a>
        <label class="linha__rotulo" data-para-nota>Personalização</label>
        <textarea class="campo" data-campo="nota" rows="2" maxlength="500"></textarea>
      </div>
      <div class="linha__lado">
        <div class="qtd"><button type="button" data-acao="menos">${icone('menos')}</button><span data-campo="qtd" aria-live="polite"></span><button type="button" data-acao="mais">${icone('mais')}</button></div>
        <button type="button" class="linha__tirar" data-acao="tirar">${icone('lixo')}<span>Tirar</span></button>
      </div>
    </li></template>
    <label class="pedido-obs__rotulo" for="obs">Observações <span>(opcional)</span></label>
    <textarea class="campo" id="obs" data-pedido-obs rows="3" maxlength="1000" placeholder="Para quando precisa, cores preferidas, tamanhos…"></textarea>
    <div class="pedido-enviar">
      <button type="button" class="botao botao--escuro botao--largo" data-pedido-enviar>${icone('whatsapp')}Enviar pelo WhatsApp</button>
      <button type="button" class="botao botao--contorno botao--largo" data-pedido-instagram>${icone('instagram')}Enviar pelo Instagram</button>
      <a class="ligacao" data-pedido-ig-abrir hidden ${FORA}>Abrir a conversa no Instagram${icone('seta')}</a>
    </div>
    <p class="pedido-nota">${esc(e.passos[2])}</p>
    <p class="pedido-estado" data-pedido-estado role="status"></p>
  </div>
</div></section>
${catalogoJson()}`,
  };
}

export function sobre() {
  const s = LOJA.sobre;
  return {
    caminho: '/sobre/', titulo: 'Sobre mim', descricao: `${LOJA.dona}: ${s.paragrafos[0]}`, imagem: 'carina-sorriso', classe: 'pg-sobre',
    corpo: `<section class="seccao seccao--primeira"><div class="contentor sobre">
  <div class="sobre__texto">
    <h1>${esc(s.titulo)}</h1>
    ${s.paragrafos.map((p) => `<p>${esc(p)}</p>`).join('')}
    <p class="sobre__assinatura">${esc(s.assinatura)}</p>
  </div>
  <div class="sobre__foto">${img('carina-sorriso', { alt: 'A Carina Duarte, sentada numa manta ao ar livre, a sorrir', sizes: '(min-width: 900px) 420px, 80vw', prioridade: true })}</div>
</div></section>
<section class="seccao" aria-labelledby="contactos-titulo"><div class="contentor">
  <h2 class="sobre__h2" id="contactos-titulo">Contactos</h2>
  <ul class="contactos">${contactos().map((c) => `<li><a href="${esc(c.href)}"${c.href.startsWith('http') ? ` ${FORA}` : ''}>${icone(c.icone)}<span><strong>${esc(c.nome)}</strong>${esc(c.texto)}${c.nota ? `<small>${esc(c.nota)}</small>` : ''}</span></a></li>`).join('')}</ul>
</div></section>
<section class="seccao" aria-label="O atelier"><div class="contentor">
  <ul class="atelier">
    <li>${img('carina-maquina', { alt: 'A Carina na máquina de bordar', sizes: '(min-width: 900px) 380px, 70vw' })}</li>
    <li>${img('bordado-coelho', { alt: 'Um coelho acabado de bordar, ainda no bastidor', sizes: '(min-width: 900px) 380px, 70vw' })}</li>
    <li>${img('feira', { alt: 'A banca da Blue Butterfly numa feira', sizes: '(min-width: 900px) 380px, 70vw' })}</li>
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
