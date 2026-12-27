/* Blue Butterfly Atelier — o pedido.
   Não há pagamentos no site: o pedido junta as peças (com a personalização de cada uma) e, no fim, abre o WhatsApp
   com a mensagem escrita; a Carina responde com o preço, o prazo e a entrega. Nada sai do aparelho da pessoa até ela
   enviar a mensagem. No armazenamento local fica só a lista (peças, quantidades, personalização e observações) — a
   política de privacidade promete isto. Liga-se por atributos data-* (cada proposta tem o seu HTML). */
(function () {
  'use strict';
  var CHAVE = 'bba:pedido';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var raiz = document.documentElement;
  var WHATSAPP = raiz.getAttribute('data-whatsapp') || '';
  var INSTAGRAM = raiz.getAttribute('data-instagram') || '';

  function ler() {
    try {
      var e = JSON.parse(localStorage.getItem(CHAVE) || 'null');
      if (e && e.v === 1 && Array.isArray(e.linhas)) return e;
    } catch (_) { /* nada guardado, ou guardado por outra versão */ }
    return { v: 1, linhas: [], obs: '' };
  }
  var estado = ler();
  function guardar() {
    try { localStorage.setItem(CHAVE, JSON.stringify(estado)); } catch (_) { /* modo privado: vive só nesta página */ }
    contar();
  }
  // outra aba mudou o pedido
  window.addEventListener('storage', function (e) { if (e.key === CHAVE) { estado = ler(); contar(); desenhar(); marcarBotoes(); } });

  function total() { return estado.linhas.reduce(function (s, l) { return s + (l.qtd || 1); }, 0); }
  function contar() {
    var n = total();
    $$('[data-pedido-conta]').forEach(function (el) {
      el.textContent = n ? String(n) : '';
      el.hidden = !n;
    });
    $$('[data-pedido-rotulo]').forEach(function (el) {
      el.setAttribute('aria-label', n ? 'Pedido, ' + n + (n === 1 ? ' peça' : ' peças') : 'Pedido, vazio');
    });
  }

  // ——— «Juntar ao pedido» nas fichas: com a peça no pedido, o botão dá lugar a «− N no pedido +» ———
  // O «−» pára no 1 (tirar a peça faz-se na página do pedido, onde está a personalização) e o «+» no 20.
  var aviso = $('[data-pedido-aviso]');
  function linhaDe(id) { return estado.linhas.find(function (l) { return l.id === id; }); }
  function marcarBotoes() {
    $$('[data-passo]').forEach(function (g) {
      var id = g.getAttribute('data-passo');
      var l = linhaDe(id);
      var n = l ? (l.qtd || 1) : 0;
      g.hidden = !l;
      $$('[data-juntar]').forEach(function (b) { if (b.getAttribute('data-juntar') === id) b.hidden = !!l; });
      var conta = $('[data-passo-n]', g);
      if (conta) conta.textContent = String(n);
      var menos = $('[data-passo-acao="menos"]', g);
      if (menos) menos.disabled = n <= 1;
      var mais = $('[data-passo-acao="mais"]', g);
      if (mais) mais.disabled = n >= 20;
    });
    $$('[data-ver-pedido]').forEach(function (a) { a.hidden = !linhaDe(a.getAttribute('data-ver-pedido')); });
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-juntar], [data-passo-acao]');
    if (!b || b.disabled) return;
    var g = b.closest('[data-passo]');
    var id = b.getAttribute('data-juntar') || (g && g.getAttribute('data-passo'));
    if (!id) return;
    var menos = b.getAttribute('data-passo-acao') === 'menos';
    var l = linhaDe(id);
    if (l) l.qtd = menos ? Math.max(1, (l.qtd || 1) - 1) : Math.min(20, (l.qtd || 1) + 1);
    else if (menos) return;
    else { l = { id: id, qtd: 1, nota: '' }; estado.linhas.push(l); }
    var tinhaFoco = document.activeElement === b;
    guardar();
    marcarBotoes();
    // o botão que se escondeu (o «Juntar») ou se desligou (no 1 ou no 20) perde o foco: passa para o outro
    if (tinhaFoco && (b.hidden || b.disabled)) {
      var grupo = g || $$('[data-passo]').filter(function (x) { return x.getAttribute('data-passo') === id; })[0];
      var alvo = grupo && ($('[data-passo-acao="mais"]:not(:disabled)', grupo) || $('[data-passo-acao="menos"]:not(:disabled)', grupo));
      if (alvo) alvo.focus();
    }
    if (aviso) {
      var nome = b.getAttribute('data-nome') || (g && g.getAttribute('data-nome')) || 'A peça';
      var n = l.qtd || 1;
      aviso.textContent = '';
      setTimeout(function () { aviso.textContent = nome + ': ' + n + ' no pedido.'; }, 30);
    }
  });

  // ——— a página do pedido ———
  var caixa = $('[data-pedido]');
  var catalogo = {};
  var cat = $('#catalogo-pecas');
  if (cat) { try { catalogo = JSON.parse(cat.textContent); } catch (_) { catalogo = {}; } }
  var lista = caixa && $('[data-pedido-lista]', caixa);
  var molde = caixa && $('template[data-pedido-linha]', caixa);
  var vazio = caixa && $('[data-pedido-vazio]', caixa);
  var cheio = caixa && $('[data-pedido-cheio]', caixa);
  var obs = caixa && $('[data-pedido-obs]', caixa);
  var estadoTxt = caixa && $('[data-pedido-estado]', caixa);

  function desenhar() {
    if (!caixa || !lista || !molde) return;
    estado.linhas = estado.linhas.filter(function (l) { return catalogo[l.id]; });
    lista.innerHTML = '';
    estado.linhas.forEach(function (l, i) {
      var p = catalogo[l.id];
      var no = molde.content.firstElementChild.cloneNode(true);
      no.setAttribute('data-id', l.id);
      $$('[data-campo="link"]', no).forEach(function (a) { a.href = p.url; });
      $$('[data-campo="nome"]', no).forEach(function (s) { s.textContent = p.nome; });
      $$('[data-campo="categoria"]', no).forEach(function (s) { s.textContent = p.categoria; });
      $$('[data-campo="personalizar"]', no).forEach(function (s) { s.textContent = p.personalizar ? 'Personalizar: ' + p.personalizar : ''; });
      var f = $('[data-campo="foto"]', no);
      if (f) { f.src = p.foto; f.alt = ''; }
      var q = $('[data-campo="qtd"]', no);
      if (q) q.textContent = String(l.qtd || 1);
      var menosB = $('[data-acao="menos"]', no);
      if (menosB) { menosB.disabled = (l.qtd || 1) <= 1; menosB.setAttribute('aria-label', 'Menos uma: ' + p.nome); }
      var maisB = $('[data-acao="mais"]', no);
      if (maisB) maisB.setAttribute('aria-label', 'Mais uma: ' + p.nome);
      var tirar = $('[data-acao="tirar"]', no);
      if (tirar) tirar.setAttribute('aria-label', 'Tirar do pedido: ' + p.nome);
      var nota = $('[data-campo="nota"]', no);
      if (nota) {
        nota.id = 'nota-' + i;
        nota.value = l.nota || '';
        if (p.personalizar) nota.placeholder = p.personalizar;
        var rot = $('label[data-para-nota]', no);
        if (rot) rot.htmlFor = nota.id;
      }
      lista.appendChild(no);
    });
    var tem = estado.linhas.length > 0;
    if (vazio) vazio.hidden = tem;
    if (cheio) cheio.hidden = !tem;
    if (obs && document.activeElement !== obs) obs.value = estado.obs || '';
  }
  if (lista) {
    lista.addEventListener('click', function (e) {
      var b = e.target.closest('[data-acao]');
      if (!b) return;
      var li = b.closest('[data-id]');
      var id = li && li.getAttribute('data-id');
      var l = estado.linhas.find(function (x) { return x.id === id; });
      if (!l) return;
      var acao = b.getAttribute('data-acao');
      if (acao === 'mais') l.qtd = Math.min(20, (l.qtd || 1) + 1);
      if (acao === 'menos') l.qtd = Math.max(1, (l.qtd || 1) - 1);
      if (acao === 'tirar') estado.linhas = estado.linhas.filter(function (x) { return x !== l; });
      guardar();
      desenhar();
      if (acao !== 'tirar') { var igual = $('[data-id="' + id + '"] [data-acao="' + acao + '"]', lista); if (igual && !igual.disabled) igual.focus(); }
      else { var t = $('h1'); if (t) { t.tabIndex = -1; t.focus(); } }
      if (estadoTxt) estadoTxt.textContent = acao === 'tirar' ? 'Peça tirada do pedido.' : '';
    });
    lista.addEventListener('input', function (e) {
      if (!e.target.matches('[data-campo="nota"]')) return;
      var id = e.target.closest('[data-id]').getAttribute('data-id');
      var l = estado.linhas.find(function (x) { return x.id === id; });
      if (l) { l.nota = e.target.value.slice(0, 500); guardar(); }
    });
  }
  if (obs) obs.addEventListener('input', function () { estado.obs = obs.value.slice(0, 1000); guardar(); });

  function mensagem() {
    var linhas = ['Olá Carina! Gostava de encomendar:', ''];
    estado.linhas.forEach(function (l) {
      var p = catalogo[l.id];
      linhas.push('• ' + p.nome + ((l.qtd || 1) > 1 ? ' (×' + l.qtd + ')' : ''));
      if (l.nota && l.nota.trim()) linhas.push('   Personalização: ' + l.nota.trim().replace(/\s+/g, ' '));
      linhas.push('   ' + p.link);
    });
    if (estado.obs && estado.obs.trim()) { linhas.push(''); linhas.push('Observações: ' + estado.obs.trim()); }
    var termos = $('[data-termos]', caixa); // as condições seguem com o pedido: é o que os Termos dizem
    if (termos) linhas.push('', 'Condições: ' + termos.href);
    return linhas.join('\n');
  }
  // No telemóvel, a própria página segue para o wa.me (abre logo a aplicação); no computador, um separador novo.
  var telemovel = window.matchMedia('(hover: none) and (pointer: coarse)');
  function abrir(endereco) {
    if (telemovel.matches) { location.href = endereco; return; }
    var j = window.open(endereco, '_blank');
    if (j) { try { j.opener = null; } catch (_) { /* outra origem */ } } else location.href = endereco;
  }
  var enviar = caixa && $('[data-pedido-enviar]', caixa);
  if (enviar) enviar.addEventListener('click', function () {
    if (!estado.linhas.length) return;
    abrir('https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(mensagem()));
    if (estadoTxt) estadoTxt.textContent = 'Abri o WhatsApp com o pedido escrito. Falta carregar em enviar.';
  });
  // Instagram: o pedido vai para a área de transferência e aparece a ligação para a conversa (um toque a seguir,
  // sem janelas bloqueadas por terem aberto depois de uma espera).
  var ig = caixa && $('[data-pedido-instagram]', caixa);
  var igAbrir = caixa && $('[data-pedido-ig-abrir]', caixa);
  if (igAbrir) igAbrir.href = 'https://ig.me/m/' + INSTAGRAM;
  if (ig) ig.addEventListener('click', function () {
    if (!estado.linhas.length) return;
    var feito = function (ok) {
      if (estadoTxt) estadoTxt.textContent = ok ? 'Pedido copiado. Abra a conversa no Instagram e cole a mensagem.' : 'Não consegui copiar: abra a conversa no Instagram e escreva lá as peças.';
      if (igAbrir) { igAbrir.hidden = false; igAbrir.focus(); }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(mensagem()).then(function () { feito(true); }, function () { feito(false); });
    else feito(false);
  });

  contar();
  marcarBotoes();
  desenhar();
  document.addEventListener('painel-trocado', marcarBotoes);
})();
