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

/* ——— assinatura-r-digital 1.2.0: vem de ~/Websites/_ferramentas/assinatura-r-digital; atualiza-se com o instalar.mjs de lá ——— */
/* No iPhone, por trás da barra do Safari via-se a cor da página, e a faixa parecia cortada. O Safari pinta essa zona com a cor do que estiver fixo no
   fundo do ecrã: quando a faixa lá chega, aparece dentro dela uma tira de 8 px da mesma cor, por baixo das letras, que não se nota, e a faixa segue
   até ao fim. O fundo da página não se muda, porque o Safari usa-o também na faixa da hora. Num rodapé em cartão, com margem aos lados, não faz nada.
   Em todos os aparelhos, o <html> tem a classe assinatura-rd-vista enquanto a faixa está no ecrã: o que o site tiver preso ao fundo (WhatsApp, voltar ao
   topo) desvia-se dela com uma regra na folha dele. O ponto e vírgula do princípio separa-o do que o site tiver antes. */
;(function () {
  var faixa = document.querySelector('.assinatura-rd'), tira, espera = false;
  if (!faixa || !window.IntersectionObserver) return;
  new IntersectionObserver(function (es) { document.documentElement.classList.toggle('assinatura-rd-vista', es[es.length - 1].isIntersecting); }).observe(faixa);
  if (!window.CSS || !CSS.supports('-webkit-touch-callout', 'none')) return;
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
  // o que está fixo no ecrã e a esbater-se: a barrinha das propostas, o aviso dos cookies, o botão do WhatsApp
  function aSair() {
    return (document.getAnimations ? document.getAnimations() : []).filter(function (a) {
      return a.transitionProperty && a.playState === 'running' && a.effect && a.effect.target && getComputedStyle(a.effect.target).position === 'fixed';
    });
  }
  function entrar() {
    var saem = aSair();
    if (!saem.length) { espera = false; ver(true); return; }
    Promise.all(saem.map(function (a) { return a.finished.catch(function () {}); })).then(function () { requestAnimationFrame(entrar); });
  }
  function ver(agora) {
    // a faixa cobre a tira e fecha a página. Não se pergunta se ela chega ao fundo do ecrã: no regresso do ressalto ainda não chegou, e a cor piscava
    var f = faixa.getBoundingClientRect(), t = tira.getBoundingClientRect(),
      quer = f.top <= t.top + .5 && f.bottom + scrollY >= document.documentElement.scrollHeight - 1 && f.width >= t.width - 1;
    if (quer === (tira.style.visibility === 'visible')) return;
    // para entrar, espera dois desenhos do ecrã e que saia o que se está a esbater: com a sombra dele por cima, o Safari ficava na cor da página e não relia
    if (quer && agora !== true) { if (!espera) { espera = true; requestAnimationFrame(function () { requestAnimationFrame(entrar); }); } return; }
    if (quer) tira.style.backgroundColor = cor();
    tira.style.visibility = quer ? 'visible' : '';
  }
  tira = document.createElement('i'); tira.className = 'assinatura-rd__tira'; tira.setAttribute('aria-hidden', 'true'); faixa.appendChild(tira);
  new IntersectionObserver(ver, { threshold: [0, .2, .4, .6, .8, 1] }).observe(faixa);
  addEventListener('scroll', ver, { passive: true }); addEventListener('resize', ver);
})();
/* ——— fim da assinatura-r-digital ——— */
