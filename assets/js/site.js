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
