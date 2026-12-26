/* Blue Butterfly Atelier — o comportamento das páginas (liga-se ao HTML por atributos data-*). */
/* As visitas do site: a página e de onde se veio, sem cookies nem nada guardado no browser. Recarregar ou voltar atrás não é outra visita. */
try { if (!navigator.webdriver) navigator.sendBeacon('/visita', JSON.stringify({ c: location.pathname, o: /^(reload|back_forward)$/.test((performance.getEntriesByType('navigation')[0] || {}).type) ? location.hostname : document.referrer ? new URL(document.referrer).hostname : '' })); } catch (e) { /* contar nunca estraga a página */ }

(function () {
  'use strict';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var menos = window.matchMedia('(prefers-reduced-motion: reduce)');
  document.documentElement.classList.add('js');

  // ——— o cabeçalho por cima da capa: transparente no topo, sólido ao descer ———
  var raiz = document.documentElement;
  function rolou() { raiz.classList.toggle('rolou', window.scrollY > 24); }
  rolou();
  window.addEventListener('scroll', rolou, { passive: true });

  // ——— o menu do telemóvel ———
  var botaoMenu = $('[data-menu-abrir]');
  var menu = $('[data-menu]');
  function fecharMenu(focar) {
    if (!menu || !botaoMenu) return;
    raiz.classList.remove('menu-aberto');
    botaoMenu.setAttribute('aria-expanded', 'false');
    if (focar) botaoMenu.focus();
  }
  if (botaoMenu && menu) {
    botaoMenu.addEventListener('click', function () {
      var abrir = botaoMenu.getAttribute('aria-expanded') !== 'true';
      raiz.classList.toggle('menu-aberto', abrir);
      botaoMenu.setAttribute('aria-expanded', String(abrir));
      if (abrir) { var a = $('a, button', menu); if (a) a.focus(); }
    });
    $$('[data-menu-fechar]').forEach(function (b) { b.addEventListener('click', function () { fecharMenu(true); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && raiz.classList.contains('menu-aberto')) fecharMenu(true); });
    window.matchMedia('(min-width: 900px)').addEventListener('change', function () { fecharMenu(false); });
  }

  // ——— os vídeos das capas: só depois do «load», só à vista, nunca com «reduzir movimento» ———
  function ligarVideos() {
    if (menos.matches) return;
    $$('video[data-video]').forEach(function (v) {
      v.muted = true;
      v.addEventListener('playing', function () { v.classList.add('a-tocar'); });
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) {
          if (e.isIntersecting) {
            if (v.preload === 'none') v.preload = 'auto';
            var p = v.play(); if (p && p.catch) p.catch(function () {});
          } else if (!v.paused) v.pause();
        });
      }, { threshold: 0.05 });
      io.observe(v);
    });
  }
  if (document.readyState === 'complete') setTimeout(ligarVideos, 150);
  else window.addEventListener('load', function () { setTimeout(ligarVideos, 150); });

  // ——— filas que deslizam, com setas no computador ———
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-fila-seta]');
    if (!b) return;
    var fila = b.closest('[data-fila]');
    var faixa = fila && $('[data-fila-faixa]', fila);
    if (!faixa) return;
    faixa.scrollBy({ left: (b.getAttribute('data-fila-seta') === 'esq' ? -1 : 1) * faixa.clientWidth * 0.8, behavior: menos.matches ? 'auto' : 'smooth' });
  });
  function setas() {
    $$('[data-fila]').forEach(function (fila) {
      var faixa = $('[data-fila-faixa]', fila);
      if (!faixa) return;
      var esq = $('[data-fila-seta="esq"]', fila), dir = $('[data-fila-seta="dir"]', fila);
      var max = faixa.scrollWidth - faixa.clientWidth;
      if (esq) esq.disabled = faixa.scrollLeft <= 2;
      if (dir) dir.disabled = faixa.scrollLeft >= max - 2;
      fila.classList.toggle('sem-setas', max <= 2);
    });
  }
  $$('[data-fila-faixa]').forEach(function (f) { f.addEventListener('scroll', setas, { passive: true }); });
  window.addEventListener('resize', setas);
  setas();

  // ——— a galeria da peça: faixa com «scroll-snap»; as miniaturas e os pontos levam à fotografia ———
  $$('[data-galeria]').forEach(function (g) {
    var faixa = $('[data-galeria-faixa]', g);
    var botoes = $$('[data-mostrar]', g);
    if (!faixa) return;
    var slides = $$('[data-slide]', faixa);
    function marcar(i) {
      botoes.forEach(function (b) {
        var sim = Number(b.getAttribute('data-mostrar')) === i;
        b.classList.toggle('atual', sim);
        if (sim) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
      });
    }
    botoes.forEach(function (b) {
      b.addEventListener('click', function () {
        var i = Number(b.getAttribute('data-mostrar'));
        var s = slides[i];
        if (!s) return;
        if (faixa.scrollWidth > faixa.clientWidth + 2) faixa.scrollTo({ left: s.offsetLeft - faixa.offsetLeft, behavior: menos.matches ? 'auto' : 'smooth' });
        else s.scrollIntoView({ block: 'nearest', behavior: menos.matches ? 'auto' : 'smooth' });
        marcar(i);
      });
    });
    if ('IntersectionObserver' in window && slides.length > 1) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting && e.intersectionRatio > 0.6) marcar(slides.indexOf(e.target)); });
      }, { root: faixa.scrollWidth > faixa.clientWidth + 2 ? faixa : null, threshold: [0.6] });
      slides.forEach(function (s) { io.observe(s); });
    }
    marcar(0);
  });

  // ——— os separadores das categorias: trocam só o painel, sem saltar para o topo ———
  var painel = $('[data-painel]');
  // o separador da categoria aberta fica à vista (no telemóvel a fila corre para o lado e «Empresas» ficava fora do ecrã)
  function separadorAVista(suave) {
    var fila = $('[data-separadores]');
    var a = fila && $('[aria-current="page"]', fila);
    if (!a || fila.scrollWidth <= fila.clientWidth + 1) return;
    var alvo = Math.max(0, a.offsetLeft - (fila.clientWidth - a.offsetWidth) / 2);
    if (fila.scrollTo) fila.scrollTo({ left: alvo, behavior: suave && !menos.matches ? 'smooth' : 'auto' });
    else fila.scrollLeft = alvo;
  }
  separadorAVista(false);
  function trocar(endereco, empurrar) {
    if (!painel) { location.href = endereco; return; }
    painel.setAttribute('aria-busy', 'true');
    fetch(endereco, { credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.text();
    }).then(function (html) {
      var doc = new DOMParser().parseFromString(html, 'text/html');
      var novo = doc.querySelector('[data-painel]');
      var seps = doc.querySelector('[data-separadores]');
      if (!novo) throw new Error('sem painel');
      painel.innerHTML = novo.innerHTML;
      var atuais = $('[data-separadores]');
      if (seps && atuais) { atuais.innerHTML = seps.innerHTML; separadorAVista(true); }
      $$('[data-troca-titulo]').forEach(function (el) {
        var igual = doc.querySelector('[data-troca-titulo="' + el.getAttribute('data-troca-titulo') + '"]');
        if (igual) el.innerHTML = igual.innerHTML;
      });
      document.title = doc.title;
      if (empurrar) history.pushState({ painel: true }, '', endereco);
      painel.removeAttribute('aria-busy');
      document.dispatchEvent(new CustomEvent('painel-trocado'));
    }).catch(function () { location.href = endereco; });
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-separadores] a');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
    e.preventDefault();
    trocar(a.href, true);
  });
  window.addEventListener('popstate', function () { if (painel) trocar(location.href, false); });
})();

/* ——— assinatura-r-digital 1.3.1: vem de ~/Websites/_ferramentas/assinatura-r-digital; atualiza-se com o instalar.mjs de lá ——— */
/* No iPhone, por trás da barra do Safari via-se a cor da página, e a faixa parecia cortada. O Safari pinta essa zona com a cor do que estiver fixo no
   fundo do ecrã, mas não a lê enquanto a página ressalta no fim: por isso a cor entra mal o rodapé lá chega, numa tira de 12 px, e já está certa quando
   a faixa aparece. Por baixo da faixa vai mais um bocado da mesma cor, que só se vê no ressalto. Noutros programas do iPhone, sem essa zona, a tira só
   entra quando a faixa a tapa. O fundo da página não se muda, porque o Safari usa-o também na faixa da hora. Num rodapé em cartão não faz nada.
   Em todos os aparelhos, o <html> tem a classe assinatura-rd-rodape enquanto o rodapé está no ecrã, e assinatura-rd-vista enquanto está a faixa: com a
   primeira sai a barra de compra, com a segunda desviam-se os botões. O ponto e vírgula do princípio separa-o do que o site tiver antes. */
;(function () {
  var html = document.documentElement, faixa = document.querySelector('.assinatura-rd'), rodape, cedo, tira, cauda, fechada = false, posta = false, pressa = 0, toques, dedo, onde = 0, quando = 0, impulso = 0, largou = 0, calma;
  if (!faixa || !window.IntersectionObserver) return;
  rodape = faixa.closest('footer') || faixa;
  function diz(quem, classe) { new IntersectionObserver(function (es) { html.classList.toggle(classe, es[es.length - 1].isIntersecting); }).observe(quem); }
  diz(rodape, 'assinatura-rd-rodape'); diz(faixa, 'assinatura-rd-vista');
  if (!window.CSS || !CSS.supports('-webkit-touch-callout', 'none')) return;
  cedo = /iPhone.+Version\/(2[6-9]|[3-9]\d)\./.test(navigator.userAgent); // o Safari com a barra por cima da página: desde o iOS 26
  // a cor da faixa tal como se vê: o véu dela por cima do que tiver atrás
  function cor() {
    var soma = [0, 0, 0], falta = 1, e, c, n, k, i;
    for (e = faixa; falta > .001; e = e && e.parentElement) {
      c = e ? getComputedStyle(e).backgroundColor : 'rgb(255, 255, 255)';
      n = (c.match(/[\d.]+(?:e-?\d+)?/g) || []).map(Number); k = /^rgb/.test(c) ? 1 : /^color\(srgb /.test(c) ? 255 : 0;
      if (!k || n.length < 3) return '';
      if (n.length < 4) n[3] = 1;
      for (i = 0; i < 3; i++) soma[i] += n[i] * k * n[3] * falta;
      falta *= 1 - n[3];
    }
    return 'rgb(' + soma.map(Math.round).join(', ') + ')';
  }
  // entra na página e sai dela (display), e não só da vista: o Safari só torna a ler quando uma peça fixa entra ou sai
  function por(c) { tira.style.backgroundColor = c; tira.style.display = c ? 'block' : 'none'; }
  function ver() {
    // a faixa tem de fechar a página, de lado a lado. No Safari a tira entra já com 48 px de rodapé: com menos, via-se por baixo dos cantos redondos
    var f = faixa.getBoundingClientRect(), chao = rodape.getBoundingClientRect().top, c,
      fecha = f.bottom + scrollY >= html.scrollHeight - 1 && f.width >= html.clientWidth - 1,
      quer = fecha && (posta && pressa > 0 || (cedo ? chao - pressa * 120 : f.top) <= innerHeight - (cedo ? 48 : 12) + .5); // depois de entrar, fica enquanto a página descer: há notícias mal medidas, e a cor piscava
    if (fecha === fechada && quer === posta) return;
    c = fecha ? cor() : '';
    cauda.style.color = c; cauda.style.display = c ? 'block' : 'none'; // a cauda está sempre posta: a meio de um impulso, o Safari já não a mostrava a tempo
    if (quer !== posta) {
      html.classList.toggle('assinatura-rd-rodape', quer || chao < innerHeight); // já, e não quando o observador avisar: a barra de compra tem de largar o sítio antes de o Safari ler
      por(quer ? c : '');
    }
    fechada = fecha; posta = quer;
  }
  function peca(nome) { var e = document.createElement('i'); e.className = 'assinatura-rd__' + nome; e.setAttribute('aria-hidden', 'true'); return faixa.appendChild(e); }
  tira = peca('tira'); cauda = peca('cauda'); por(''); cauda.style.display = 'none';
  new IntersectionObserver(ver, { threshold: [0, .1, .2, .3, .4, .5, .6, .7, .8, .9, 1] }).observe(rodape);
  addEventListener('resize', ver);
  // Enquanto encolhe a barra dele, o Safari só diz por onde vai a página de 100 em 100 ms. Num rodapé curto, com um impulso forte, a primeira notícia já
  // vinha do ressalto, tarde demais para ele ler. Por isso conta-se com a pressa do dedo, em px por ms: se o rodapé lá chega antes da notícia seguinte,
  // a cor entra já. Se afinal a página parar antes, sai. Logo depois de levantar o dedo vale a pressa dele: as primeiras notícias ainda vêm atrasadas
  function corre(v) { pressa = Math.max(0, Math.min(v, 12)); ver(); clearTimeout(calma); calma = setTimeout(function () { pressa = 0; if (!toques) dedo = false; ver(); }, 200); }
  addEventListener('scroll', function () {
    var t = performance.now(), v = (scrollY - onde) / Math.max(16, Math.min(t - quando, 100));
    onde = scrollY; quando = t;
    if (dedo && v) corre(t - largou < 200 ? Math.max(v, impulso) : v); else ver();
  }, { passive: true });
  if (cedo) ['touchstart', 'touchmove', 'touchend', 'touchcancel'].forEach(function (nome, i) {
    addEventListener(nome, function (e) {
      var a;
      if (i < 1) { toques = []; dedo = true; impulso = 0; }
      if (i < 2) { toques = (toques || []).concat([[e.timeStamp, e.touches[0].screenY]]).slice(-4); return; }
      a = toques; toques = null; largou = performance.now();
      if (i < 3 && a && a[1]) impulso = (a[0][1] - a[a.length - 1][1]) / Math.max(16, e.timeStamp - a[0][0]);
      dedo = impulso > .3; // um toque num link não é impulso: o salto que se segue é da própria página
      if (dedo) corre(impulso);
    }, { passive: true });
  });
  // acabou de sair o que estava fixo por cima (a barra de compra, o aviso dos cookies): a tira torna a entrar, para o Safari a ler
  addEventListener('transitionend', function (e) {
    if (posta && e.target.nodeType === 1 && getComputedStyle(e.target).position === 'fixed') { por(''); tira.getBoundingClientRect(); por(cor()); }
  });
})();
/* ——— fim da assinatura-r-digital ——— */
