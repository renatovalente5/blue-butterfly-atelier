// As páginas legais (o desenho veste-as com o seu HTML).
// Os dados de quem vende vêm de content/loja.json › empresa: o que a Carina ainda não deu aparece
// «[por confirmar: …]» (o site está em noindex até lá). Os textos da lei vêm da legal-comum.
// Regras do Renato: a identificação NÃO vai no rodapé (vai nos Termos e na Privacidade); o Livro de Reclamações só
// no rodapé, discreto; a morada e o «a lei obriga» não se pedem à cliente antes de ela pagar o site.
// A garantia vai sem a frase do «feito à mão» (dizia que as variações vêm descritas na ficha de cada peça, e não vêm).
import {
  LIVRE_RESOLUCAO, SEM_LIVRE_RESOLUCAO_PERSONALIZADO, FORMULARIO_LIVRE_RESOLUCAO, formularioLivreResolucao, COMO_SE_FAZ_A_ENCOMENDA,
  textoGarantia, ralHtml, destinatariosHtml, direitosHtml, LIVRO_URL, avisoDe, avisosPeloNome,
} from '../legal-comum/index.mjs';
import { LOJA, esc, url, FORA, porConfirmar, instagramDM, whatsappUrl, telefoneLegivel } from './util.mjs';

const valor = (v, falta) => (typeof v === 'string' && v.trim() ? esc(v.trim()) : porConfirmar(falta));
const paragrafos = (t) => t.split('\n\n').map((x) => `<p>${esc(x)}</p>`).join('');

// Espaços que não partem a linha, só no texto (nunca dentro das etiquetas): «5 000 €», «art. 18.º»,
// «n.º 24/2014», «14 dias»; e a lei inteira («Decreto-Lei n.º 24/2014») fica numa só linha.
const NB = '&nbsp;';
function inseparaveis(html) {
  return html.split(/(<[^>]*>)/).map((parte, i) => (i % 2 ? parte : parte
    .replace(/(\d) (?=\d{3}\b)/g, `$1${NB}`)
    .replace(/(\d) (?=€)/g, `$1${NB}`)
    .replace(/\b(arts?\.|n\.º) (?=\d)/g, `$1${NB}`)
    .replace(/(\d\.º) (a|e) (?=\d)/g, `$1${NB}$2${NB}`)
    .replace(/(\d) (?=(dias|meses|anos|mês)\b)/g, `$1${NB}`)
    .replace(/\b((?:Decreto-)?Lei) n\.º(?:&nbsp;| )(\d+\/\d+)/g, `<span class="sem-quebra">$1 n.º${NB}$2</span>`)
  )).join('');
}

// O email foi deduzido do nome do Instagram e a Carina ainda não o confirmou (loja.json › emailPorConfirmar):
// até lá não se publica (podia ser de outra pessoa) e aparece «[por confirmar: email]», como o NIF e a morada.
const emailDaLoja = () => (LOJA.emailPorConfirmar ? '' : (LOJA.empresa.email || LOJA.email));

// ——— O que a lei pede na ficha de cada peça, antes do pedido (27 dez 2026) ———
/** Quem faz a peça, com a morada e o email (enquanto não os há, a ligação para «Quem vende»). As peças de vestir, as
    toalhas e os guardanapos compram-se feitos e levam o bordado: «Bordado por». */
export function quemFaz(p) {
  const morada = LOJA.empresa.morada?.trim();
  const email = emailDaLoja();
  return {
    rotulo: /^(body|camisola|sweatshirt|t-shirt|toalhas?|fardas?|guardanapos?)\b/i.test(p.nome) ? 'Bordado por' : 'Feito por',
    html: [esc(LOJA.nome), morada && esc(morada), email ? `<a href="mailto:${esc(email)}">${esc(email)}</a>` : `<a href="${url('/termos/')}">Contactos</a>`].filter(Boolean).join(' · '),
  };
}
/** Os avisos de segurança que o nome ou a frase da peça pedem ('' se nenhum); uma peça nova no painel traz logo o seu. */
export function avisoDaPeca(p) {
  const chaves = avisosPeloNome([p.nome, p.frase || '']);
  if (/naninha/i.test(p.nome)) chaves.push('roupa-de-berco');
  return chaves.length ? avisoDe(chaves) : '';
}

export function paginasLegais() {
  const e = LOJA.empresa;
  const email = emailDaLoja();
  const formulario = e.nome && e.morada && email ? formularioLivreResolucao({ nome: e.nome, morada: e.morada, email }) : FORMULARIO_LIVRE_RESOLUCAO;
  const emailHtml = email ? `<a href="mailto:${esc(email)}">${esc(email)}</a>` : porConfirmar('email');
  // rótulo numa coluna e valor noutra: o valor longo (ou a nota do WhatsApp) não desce para debaixo do rótulo
  const linha = (rotulo, html) => `<li><span class="identificacao__rotulo">${rotulo}</span><span class="identificacao__valor">${html}</span></li>`;
  const identificacao = `<ul class="identificacao">
  ${linha('Nome', valor(e.nome, 'nome de quem vende'))}
  ${linha('NIF', valor(e.nif, 'NIF'))}
  ${linha('Morada', valor(e.morada, 'morada'))}
  ${linha('Email', emailHtml)}
  ${linha('WhatsApp', `<a href="${whatsappUrl()}" ${FORA}>${esc(telefoneLegivel())}</a> <small>(chamada para a rede móvel nacional)</small>`)}
</ul>`;
  const prazo = LOJA.prazo ? esc(LOJA.prazo) : porConfirmar('prazo habitual');
  const entrega = LOJA.entrega ? esc(LOJA.entrega) : porConfirmar('formas de entrega e portes');
  // Sem prazo nem entrega em loja.json, diz-se como funciona (vão no resumo que a Carina envia, como o preço),
  // em vez de lhos perguntar: o pedido segue pelo WhatsApp e é aí que ela os diz, peça a peça.
  const prazoEntrega = LOJA.prazo || LOJA.entrega
    ? `<p>Prazo: ${prazo}. Entrega: ${entrega}.</p>`
    : '<p>O prazo e a forma de entrega dependem da peça e estão no resumo que lhe envio antes de confirmar. Sem outra data combinada, entrego no máximo em 30 dias.</p>';

  return [
    {
      caminho: '/termos/', titulo: 'Termos e condições', frase: 'As condições das encomendas feitas pelo site.',
      descricao: 'Termos e condições das encomendas da Blue Butterfly Atelier.',
      html: `
<h2>1. Quem vende</h2>
${identificacao}
<h2>2. Como se faz a encomenda</h2>
${COMO_SE_FAZ_A_ENCOMENDA({ canal: 'whatsapp', urlTermos: url('/termos/'), arquivo: 'o tempo que a lei obriga' })}
<h2>3. Preços</h2>
<p>As peças são feitas por encomenda e o preço depende da personalização. O preço de cada peça, com os impostos incluídos, e os portes estão no resumo que lhe envio antes de confirmar.</p>
<h2>4. Peças personalizadas</h2>
<p>Cada peça é feita com o tecido, as cores e o texto que escolher. Os nomes e as frases são bordados exatamente como ficarem escritos no resumo da encomenda.</p>
<h2>5. Prazos e entrega</h2>
${prazoEntrega}
<h2>6. Direito de livre resolução</h2>
<p>${esc(LIVRE_RESOLUCAO)}</p>
<p>${esc(SEM_LIVRE_RESOLUCAO_PERSONALIZADO)}</p>
<details class="formulario-lr"><summary>Formulário de livre resolução</summary><pre>${esc(formulario)}</pre></details>
<h2>7. Garantia</h2>
${paragrafos(textoGarantia())}
<h2>8. Litígios e reclamações</h2>
${ralHtml({ ambito: 'nacional' })}
<p>Pode também usar o <a href="${LIVRO_URL}" ${FORA}>Livro de Reclamações Eletrónico</a>.</p>`,
    },
    {
      caminho: '/privacidade/', titulo: 'Política de privacidade', frase: 'Que dados recebo, para quê, e os seus direitos.',
      descricao: 'Política de privacidade da Blue Butterfly Atelier.',
      html: `
<h2>Quem trata os dados</h2>
${identificacao}
<h2>Que dados e para quê</h2>
<ul>
  <li><strong>Pedidos e mensagens:</strong> o que me escreve no WhatsApp, no Instagram ou por email (o seu nome, o contacto e o texto das peças), para responder, fazer a encomenda e faturá-la. As encomendas guardam-se o tempo que a lei obriga, e as faturas 10 anos; as mensagens sem encomenda, enquanto fizerem falta para responder.</li>
  <li><strong>A lista do pedido:</strong> as peças que junta ao pedido ficam guardadas só no seu browser (armazenamento local), para não as perder entre páginas. Só me chegam quando envia a mensagem. Não uso cookies.</li>
  <li><strong>Visitas:</strong> para saber quantas são, conto as páginas vistas no próprio site, sem guardar nada no seu browser nem o endereço IP: só a página, de onde veio a visita (por exemplo, do Google) e o país (interesse legítimo).</li>
</ul>
<h2>A quem os damos</h2>
${destinatariosHtml({ alojamento: 'cloudflare', dns: 'cloudflare', email: 'google', whatsapp: true, instagram: true, entregas: 'transportadora', faturas: true, manutencao: { nome: 'R-Digital' } }, { formato: 'lista' })}
<h2>Os seus direitos</h2>
${email ? direitosHtml({ email }) : direitosHtml({ email: 'por-confirmar@exemplo.invalid' }).replace(/<a href="mailto:por-confirmar@exemplo\.invalid">por-confirmar@exemplo\.invalid<\/a>/, porConfirmar('email'))}`,
    },
  ].map((pg) => ({ ...pg, html: inseparaveis(pg.html) }));
}

/** Os contactos (na página «Sobre» e no pedido). */
export const contactos = () => [
  { nome: 'WhatsApp', texto: telefoneLegivel(), href: whatsappUrl(), icone: 'whatsapp', nota: 'Chamada para a rede móvel nacional' },
  { nome: 'Instagram', texto: `@${LOJA.instagram}`, href: instagramDM(), icone: 'instagram' },
  { nome: 'Email', texto: LOJA.email, href: `mailto:${LOJA.email}`, icone: 'email' },
].filter((c) => !(c.nome === 'Email' && LOJA.emailPorConfirmar));
