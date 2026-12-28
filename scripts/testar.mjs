// Testes rápidos do conteúdo e das regras (correm antes de cada publicação):  node scripts/testar.mjs
//
// O CONTEÚDO MUDA NO PAINEL (backoffice.bluebutterflyatelier.pt): as peças, as categorias, os textos e os dados da
// loja são da Carina. No conteúdo de hoje confere-se só o que pararia ou estragaria o site (o que bloqueia, e uma peça
// no site que o gerador tiraria); um aviso, ou uma peça fora do site, não pára nada. As regras conferem-se em casos
// feitos aqui. No GitHub Actions, cada falha vai também como anotação (::error), como as do gerador: é o que o painel
// lê para dizer porque é que a publicação parou.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import * as R from '../src/lib/regras.mjs';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));
const ler = (f) => JSON.parse(readFileSync(RAIZ + f, 'utf8'));
const conteudo = {
  loja: ler(R.FICHEIROS.loja), catalogo: ler(R.FICHEIROS.catalogo), fotos: ler(R.FICHEIROS.fotos), inicio: ler(R.FICHEIROS.inicio),
  sobre: ler(R.FICHEIROS.sobre), como: ler(R.FICHEIROS.como),
  produtos: Object.fromEntries(readdirSync(RAIZ + R.PASTAS.produtos).filter((f) => f.endsWith('.json')).map((f) => [f.slice(0, -5), ler(`${R.PASTAS.produtos}/${f}`)])),
};
const ficheiros = { fotos: readdirSync(RAIZ + R.PASTAS.fotos).filter((f) => /\.jpg$/i.test(f)).map((f) => f.replace(/\.jpg$/i, '')) };

let ok = 0;
const falhas = [];
const conferir = (cond, msg) => (cond ? ok++ : falhas.push(msg));
const copia = (o) => structuredClone(o);

// 1. O conteúdo de hoje: nada que bloqueie, e nenhuma peça no site escondida (também com o que há em media/fotos/,
//    como o gerador). Os avisos e as peças fora do site não contam: o painel deixa gravá-los, e o gerador segue.
const paramOSite = (lista) => lista.filter((p) => p.classe === 'bloqueia' || (p.classe === 'neutraliza' && R.noSite(conteudo.produtos[String(p.chave).split(':')[1]])));
const doConteudo = [];
for (const [lista, oQue] of [[R.problemas(conteudo), 'problemas no conteúdo'], [R.problemas({ ...conteudo, ficheiros }), 'problemas com os ficheiros']]) {
  const maus = paramOSite(lista);
  doConteudo.push(...maus);
  conferir(!maus.length, `${oQue}: ${maus.map((p) => p.mensagem).join(' | ')}`);
}
conferir(Object.keys(conteudo.produtos).length > 0, 'há peças em content/produtos/');

// 2. O ficheiro das regras é um ES module puro: o painel usa uma cópia byte a byte dele no browser e no Worker.
const fonte = readFileSync(RAIZ + 'src/lib/regras.mjs', 'utf8');
conferir(!/^\s*import\b|^\s*export\s+(\*|\{[^}]*\})\s+from\b|\brequire\(|\bimport\(/m.test(fonte), 'as regras não importam nada (o painel copia-as tal e qual)');

// 3. As regras, em casos feitos aqui.
const chaves = (c) => R.problemas(c).map((p) => `${p.classe} ${p.chave}`);
const tem = (c, linha) => chaves(c).includes(linha);
const base = copia(conteudo);
// uma peça no site (se a Carina as tirar todas, a primeira, posta no site só aqui)
const umaPeca = Object.keys(base.produtos).find((id) => R.noSite(base.produtos[id])) ?? Object.keys(base.produtos)[0];
base.produtos[umaPeca] = { ...base.produtos[umaPeca], publicado: true };
const umaCat = base.catalogo.categorias[0].id;

// o enquadramento de uma fotografia num círculo
conferir(R.enquadramentoValido({}) && R.enquadramentoValido({ foco: '0% 100%', zoom: 3 }) && R.enquadramentoValido({ foco: '45% 0%', zoom: 1.3 }), 'enquadramento: o centro por omissão, os extremos e um caso normal servem');
conferir(![{ foco: '101% 0%' }, { foco: '50%' }, { foco: '50% 50% ' }, { foco: 50 }, { zoom: 0.9 }, { zoom: 3.01 }, { zoom: '2' }, { zoom: Number.NaN }, null].some(R.enquadramentoValido),
  'enquadramento: fora de 0–100 %, só um número, texto a mais, zoom abaixo de 1 ou acima de 3, ou em texto, não servem');
{ const c = copia(base); c.catalogo.categorias[0].zoom = 4; conferir(tem(c, `bloqueia categoria:${umaCat}:enquadramento`), 'uma categoria com o zoom estragado pára a publicação'); }
{ const c = copia(base); c.inicio.atelier.foco = 'cima'; conferir(tem(c, 'bloqueia inicio:atelier:enquadramento'), '«O atelier» com o foco estragado pára a publicação'); }
{ const c = copia(base); c.sobre.zoom = 0; conferir(tem(c, 'bloqueia sobre:enquadramento'), '«Sobre mim» com o zoom estragado pára a publicação'); }

// as peças
{ const c = copia(base); c.produtos[umaPeca].fotos = []; conferir(tem(c, `neutraliza produto:${umaPeca}:fotos`), 'uma peça sem fotografias sai do site'); }
{ const c = copia(base); c.produtos[umaPeca].fotos = []; c.produtos[umaPeca].publicado = false; conferir(!chaves(c).some((l) => l.includes(`produto:${umaPeca}:`)), 'uma peça fora do site não dá problemas'); }
{ const c = copia(base); c.produtos[umaPeca].categoria = 'nao-existe'; conferir(tem(c, `neutraliza produto:${umaPeca}:categoria`), 'uma peça numa categoria que não existe sai do site'); }
{ const c = copia(base); c.produtos[umaPeca].nome = ' '; conferir(tem(c, `neutraliza produto:${umaPeca}:nome`), 'uma peça sem nome sai do site'); }
{ const c = copia(base); c.produtos[umaPeca].fotos = ['nao-existe']; conferir(tem({ ...c, ficheiros }, `neutraliza produto:${umaPeca}:foto`), 'uma peça com uma fotografia que não está em media/fotos/ sai do site'); }
{ const c = copia(base); c.produtos[umaPeca].ordem = '3'; conferir(tem(c, `bloqueia produto:${umaPeca}:ordem`), 'a ordem de uma peça tem de ser um número'); }
{ const c = copia(base); c.produtos[umaPeca].personalizar = ['Nome', '']; conferir(tem(c, `bloqueia produto:${umaPeca}:personalizar`), 'o que se personaliza é uma lista de palavras'); }
{ const c = copia(base); c.produtos[umaPeca].publicado = 'sim'; conferir(tem(c, `bloqueia produto:${umaPeca}:publicado`), '«no site» é sim ou não'); }
{ const c = copia(base); c.produtos['Peça Nova'] = copia(base.produtos[umaPeca]); conferir(tem(c, 'bloqueia produto:Peça Nova:id'), 'o nome do ficheiro de uma peça serve de endereço'); }
{ const c = copia(base); c.produtos[umaPeca].frase = ''; conferir(tem(c, `avisa produto:${umaPeca}:frase`) && !tem(c, `neutraliza produto:${umaPeca}:frase`), 'uma peça sem texto só avisa'); }

// as categorias, a página inicial, «Sobre mim», «Como encomendar» e os dados da loja
{ const c = copia(base); c.catalogo.categorias.push(copia(c.catalogo.categorias[0])); conferir(tem(c, `bloqueia categoria:${umaCat}:repetida`), 'uma categoria repetida pára a publicação'); }
{ const c = copia(base); c.catalogo.categorias = []; conferir(tem(c, 'bloqueia catalogo'), 'sem categorias, a publicação pára'); }
{ const c = copia(base); c.catalogo.categorias[0].foto = 'nao-existe'; conferir(tem({ ...c, ficheiros }, `bloqueia categoria:${umaCat}:foto`), 'uma categoria com uma fotografia que não existe pára a publicação'); }
{ const c = copia(base); c.inicio.destaques.pecas = [umaPeca]; c.produtos[umaPeca].publicado = false; conferir(tem(c, `avisa inicio:destaques:${umaPeca}`), 'um destaque fora do site só avisa'); }
{ const c = copia(base); c.sobre.fotos = ['nao-existe']; conferir(tem({ ...c, ficheiros }, 'avisa sobre:fotos:nao-existe'), 'uma fotografia do fim do «Sobre mim» que não existe só avisa'); }
{ const c = copia(base); c.como.nota = ''; conferir(tem(c, 'avisa como:nota'), 'sem a nota do pedido, só avisa'); }
{ const c = copia(base); c.loja.whatsapp = '+351 912 852 578'; conferir(tem(c, 'bloqueia loja:whatsapp'), 'o WhatsApp é só algarismos, com o indicativo'); }
{ const c = copia(base); c.loja.telefone = '12345'; conferir(tem(c, 'bloqueia loja:telefone'), 'o telefone tem 9 algarismos'); }
{ const c = copia(base); c.loja.instagram = '@bluebutterflyatelier'; conferir(tem(c, 'bloqueia loja:instagram'), 'o Instagram vai sem @'); }
{ const c = copia(base); c.loja.empresa.nif = '1234'; conferir(tem(c, 'bloqueia loja:empresa:nif'), 'o NIF tem 9 algarismos'); }
// o que a lei pede em produção, em casos feitos aqui (os dados legais de hoje mudam no painel)
{
  const sem = { ...copia(base.loja), empresa: { nome: '', nif: '', morada: '', email: '' } };
  const com = { ...copia(base.loja), empresa: { nome: 'Nome', nif: '123456789', morada: 'Rua, 1', email: 'a@exemplo.pt' }, emailPorConfirmar: false };
  conferir(R.problemasDeProducao(sem).some((p) => p.chave === 'loja:legal') && R.problemasDeProducao({ ...com, emailPorConfirmar: true }).some((p) => p.chave === 'loja:email')
    && !R.problemasDeProducao(com).length, 'em produção, sem os dados legais ou com o email por confirmar, a publicação pára; com eles, não');
}

// cada problema diz o ecrã do painel onde se corrige
{
  const c = copia(base);
  c.loja = {}; c.catalogo.categorias[0].zoom = 9; c.inicio = { destaques: { pecas: ['x'] } }; c.sobre = { fotos: ['x'] }; c.como = {}; c.fotos = { a: 1 };
  c.produtos[umaPeca] = { nome: '', fotos: [], categoria: 'x' };
  const lista = R.problemas({ ...c, ficheiros });
  const semEcra = lista.filter((p) => !Object.values(R.ECRAS).includes(p.ecra));
  conferir(lista.length > 10 && !semEcra.length, `cada problema leva o ecrã do painel (${semEcra.map((p) => p.chave).join(', ')})`);
}

// 9. O que a lei pede antes do pedido (27 dez 2026): quem faz cada peça, o aviso dos prende-chupetas e da naninha (também numa
//    peça nova), e nada prometido que ninguém faz (o site não manda emails) nem que não seja verdade.
{
  const { avisoDaPeca, quemFaz, paginasLegais } = await import('../src/textos.mjs');
  const semHtml = (h) => h.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ');
  conferir(quemFaz({ nome: 'Lancheira nova' }).rotulo === 'Feito por' && quemFaz({ nome: 'T-shirt nova' }).rotulo === 'Bordado por' && quemFaz({ nome: 'Toalhas com nome' }).rotulo === 'Bordado por', 'quem faz a peça, e quem só a borda');
  conferir(Object.values(conteudo.produtos).filter(R.noSite).every((p) => semHtml(quemFaz(p).html).startsWith(conteudo.loja.nome)), 'cada ficha diz quem faz a peça');
  conferir(avisoDaPeca({ nome: 'Porta-chuchas' }).includes('primeiro sinal de dano') && avisoDaPeca({ nome: 'Conjunto', frase: 'Do cesto ao prende-chupeta.' }).includes('primeiro sinal de dano'), 'um prende-chupeta leva o aviso, também dentro de um conjunto');
  conferir(avisoDaPeca({ nome: 'Naninha' }).includes('12 meses') && avisoDaPeca({ nome: 'Lancheira' }) === '', 'a naninha leva aviso; uma lancheira não');
  const legais = Object.fromEntries(paginasLegais().map((p) => [p.caminho, semHtml(p.html)]));
  conferir(!/em anexo|aviso de receção por email/.test(legais['/termos/']) && legais['/termos/'].includes('ficam na conversa do WhatsApp'), 'os Termos só prometem o que se faz');
  // (com o prazo ou a entrega escritos no painel, os Termos dizem-nos em vez desta: o que se grava lá nunca pára a publicação)
  conferir(conteudo.loja.prazo || conteudo.loja.entrega || legais['/termos/'].includes('no máximo em 30 dias'), 'sem prazo escrito, os Termos dizem a data-limite da entrega');
  conferir(['transportadora que faz a entrega', 'Autoridade Tributária', 'R-Digital'].every((n) => legais['/privacidade/'].includes(n)), 'a privacidade diz a quem se dão os dados');
  conferir(readFileSync(RAIZ + 'assets/js/pedido.js', 'utf8').includes("'Condições: ' + termos.href") && /data-termos/.test(readFileSync(RAIZ + 'src/variantes/b.mjs', 'utf8')), 'a mensagem do pedido leva a ligação para as condições');
}

console.log(`${ok} testes certos${falhas.length ? `, ${falhas.length} falhas:\n - ` + falhas.join('\n - ') : ''}`);
// As anotações (no GitHub Actions): os problemas do conteúdo com o ecrã no título, como as do gerador; o resto, com
// «(Só o Renato pode corrigir.)».
if (falhas.length && process.env.GITHUB_ACTIONS === 'true') {
  const dados = (t) => String(t).replace(/%/g, '%25').replace(/\r/g, '%0D').replace(/\n/g, '%0A');
  const propriedade = (t) => dados(t).replace(/:/g, '%3A').replace(/,/g, '%2C');
  const anotar = ({ ecra, mensagem }) => {
    const resto = ecra && mensagem.startsWith(`${ecra}: `) ? mensagem.slice(ecra.length + 2) : mensagem;
    console.log(ecra ? `::error title=${propriedade(ecra)}::${dados(resto)}` : `::error::${dados(mensagem)}`);
  };
  const doConteudoSo = [...new Map(doConteudo.map((p) => [p.chave, p])).values()];
  for (const p of doConteudoSo.slice(0, 10)) anotar(p);
  const outras = falhas.filter((f) => !/^problemas (no conteúdo|com os ficheiros): /.test(f));
  for (const f of outras.slice(0, Math.max(0, 10 - doConteudoSo.length))) anotar({ mensagem: `${f} (Só o Renato pode corrigir.)` });
}
process.exit(falhas.length ? 1 : 0);
