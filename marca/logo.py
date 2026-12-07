"""O logótipo da Blue Butterfly Atelier, em SVG com as letras convertidas em traços (não precisa das letras instaladas).

    python3 marca/logo.py            → marca/saida/*.svg e marca/saida/previa.html

O símbolo: uma borboleta de asas em tecido (aplicação com pesponto, como as que a Carina borda), o corpo é uma
agulha e a linha que passa no buraco da agulha faz as antenas. O nome em Allura (a letra mais parecida com a que
ela já usa), «ATELIER» em Nunito Sans espaçada e «by Carina Duarte» com o coração rosa.
Letras: Allura e Nunito Sans, ambas com a licença SIL Open Font License (marca/letras/OFL-*.txt).
"""
import os
import re
import uharfbuzz as hb
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

AQUI = os.path.dirname(os.path.abspath(__file__))
LETRAS = os.path.join(AQUI, 'letras')
SAIDA = os.path.join(AQUI, 'saida')
ALLURA = os.path.join(LETRAS, 'Allura-Regular.ttf')
NUNITO = os.path.join(LETRAS, 'NunitoSans.ttf')

# As cores (medidas nas publicações dela: o azul-noite do nome, a borboleta azul, o coração rosa)
NOITE = '#2B3C5E'      # nome, agulha e linha
AZUL = '#4F83BF'       # asas de cima
CEU = '#A3C6E6'        # asas de baixo
ROSA = '#E39CA3'       # o coração
PESPONTO = '#FBF7F0'   # os pontos da costura nas asas


# ── Texto em traços (HarfBuzz para a forma, fontTools para os contornos) ──
class Texto:
    def __init__(self, fonte, texto, tamanho, espacamento=0.0, variacoes=None):
        self.fonte, self.texto, self.tamanho, self.espacamento, self.variacoes = fonte, texto, tamanho, espacamento, variacoes
        face = hb.Face(hb.Blob.from_file_path(fonte))
        f = hb.Font(face)
        if variacoes:
            f.set_variations(variacoes)
        buf = hb.Buffer()
        buf.add_str(texto)
        buf.guess_segment_properties()
        hb.shape(f, buf, {'kern': True, 'liga': True})
        self.upem = face.upem
        self.tt = TTFont(fonte)
        self.gs = self.tt.getGlyphSet(location=variacoes) if variacoes else self.tt.getGlyphSet()
        self.ordem = self.tt.getGlyphOrder()
        self.glifos = list(zip(buf.glyph_infos, buf.glyph_positions))
        self.escala = tamanho / self.upem

    def _desenhar(self, pen, x, y):
        e = self.escala
        cx = 0
        n = len(self.glifos)
        for i, (info, pos) in enumerate(self.glifos):
            nome = self.ordem[info.codepoint]
            t = TransformPen(pen, (e, 0, 0, -e, x + (cx + pos.x_offset) * e, y - pos.y_offset * e))
            self.gs[nome].draw(t)
            cx += pos.x_advance + (self.espacamento * self.upem if i < n - 1 else 0)
        return cx * e

    def limites(self, x=0, y=0):
        b = BoundsPen(self.gs)
        self._desenhar(b, x, y)
        return b.bounds   # (xmin, ymin, xmax, ymax) em coordenadas do SVG (y para baixo)

    def caminho(self, x, y):
        p = SVGPathPen(self.gs, ntos=lambda v: ('%.2f' % v).rstrip('0').rstrip('.'))
        self._desenhar(p, x, y)
        return p.getCommands()


def nunito(peso):
    return {'wght': peso, 'wdth': 100, 'opsz': 12, 'YTLC': 500}


# ── O símbolo (desenhado num quadrado de 120) ──
def fichas(d):
    return re.findall(r'[A-Za-z]|-?\d*\.?\d+', d)


def espelho(d):
    """Espelha um caminho de comandos absolutos em x (x → 120 − x)."""
    out, eixo = [], 0
    for t in fichas(d):
        if t.isalpha():
            out.append(t)
            eixo = 0
            continue
        v = float(t)
        if eixo % 2 == 0:
            v = 120 - v
        out.append(('%.2f' % v).rstrip('0').rstrip('.'))
        eixo += 1
    return ' '.join(out)


AGULHA = ('M60 14 C62.2 14 63.4 15.6 63.4 18.2 L63.4 34 C63.4 44 62.2 70 60.9 96 L60 110 L59.1 96 '
          'C57.8 70 56.6 44 56.6 34 L56.6 18.2 C56.6 15.6 57.8 14 60 14 Z '
          'M60 19.2 C61 19.2 61.3 20 61.3 21 L61.3 29.6 C61.3 30.6 60.8 31.2 60 31.2 '
          'C59.2 31.2 58.7 30.6 58.7 29.6 L58.7 21 C58.7 20 59 19.2 60 19.2 Z')
LINHA_ESQ = 'M60 25.5 C55 25.5 51 22 48.5 16.5 C46.5 12 43.5 8.5 40 9 C36.8 9.4 36.4 13.2 39.2 13.8'
ASA_CIMA = ('M54.2 39 C46 30 30 19.5 17 18.5 C9.5 18 6.5 24 8.2 31 C10 40 14.5 50.5 24 56 '
            'C33 61 46 61.5 54.2 58.5 C55.4 52 55.4 45.5 54.2 39 Z')
ASA_BAIXO = ('M54.2 63 C45 62.5 33 65.5 27.5 73 C22.5 80 24 90 31 93.5 C38.5 97 47.5 91 51.8 82 '
             'C54 77 55.2 70 54.2 63 Z')
# os limites do desenho dentro do quadrado de 120 (para encostar o símbolo ao texto sem folga a mais)
X_MIN, X_MAX, Y_MIN, Y_MAX = 6.9, 113.1, 8.0, 110.0


def encolher(d, cx, cy, f):
    """O mesmo caminho encolhido f vezes à volta de (cx, cy): a linha do pesponto dentro da asa."""
    out, eixo = [], 0
    for t in fichas(d):
        if t.isalpha():
            out.append(t)
            eixo = 0
            continue
        v = float(t)
        v = (cx + (v - cx) * f) if eixo % 2 == 0 else (cy + (v - cy) * f)
        out.append(('%.2f' % v).rstrip('0').rstrip('.'))
        eixo += 1
    return ' '.join(out)


def simbolo(cores=None, pesponto=True, antenas=True):
    c = {'noite': NOITE, 'azul': AZUL, 'ceu': CEU, 'pesponto': PESPONTO, **(cores or {})}
    partes = []
    for asa, cor, (cx, cy), f in ((ASA_CIMA, c['azul'], (31, 39), 0.72), (ASA_BAIXO, c['ceu'], (40, 79), 0.62)):
        for d in (asa, espelho(asa)):
            partes.append(f'<path d="{d}" fill="{cor}"/>')
        if pesponto:
            for d in (encolher(asa, cx, cy, f), espelho(encolher(asa, cx, cy, f))):
                partes.append(f'<path d="{d}" fill="none" stroke="{c["pesponto"]}" stroke-width="1.15" '
                              f'stroke-linecap="round" stroke-dasharray="2.6 2.3"/>')
    if antenas:
        for d in (LINHA_ESQ, espelho(LINHA_ESQ)):
            partes.append(f'<path d="{d}" fill="none" stroke="{c["noite"]}" stroke-width="1.9" stroke-linecap="round"/>')
    partes.append(f'<path d="{AGULHA}" fill="{c["noite"]}" fill-rule="evenodd"/>')
    return '\n  '.join(partes)


def coracao(x, y, t, cor):
    """Um coração de largura t com a ponta de cima ao meio em (x, y)."""
    s = t / 20
    d = (f'M{x} {y + 4.6 * s} C{x - 1.6 * s} {y + 1 * s} {x - 10 * s} {y + 0.4 * s} {x - 10 * s} {y + 6.6 * s} '
         f'C{x - 10 * s} {y + 11.6 * s} {x - 3.6 * s} {y + 15 * s} {x} {y + 18.4 * s} '
         f'C{x + 3.6 * s} {y + 15 * s} {x + 10 * s} {y + 11.6 * s} {x + 10 * s} {y + 6.6 * s} '
         f'C{x + 10 * s} {y + 0.4 * s} {x + 1.6 * s} {y + 1 * s} {x} {y + 4.6 * s} Z')
    return f'<path d="{d}" fill="{cor}"/>'


def svg(largura, altura, corpo, titulo='Blue Butterfly Atelier'):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {largura:.1f} {altura:.1f}" role="img" '
            f'aria-label="{titulo}">\n  <title>{titulo}</title>\n  {corpo}\n</svg>\n')


# ── As composições ──
def horizontal(branco=False, engrossar=1.7, com_atelier=True):
    """Símbolo à esquerda; «Blue Butterfly» e, centrado por baixo, «ATELIER». Para os cabeçalhos.
    Sem «ATELIER» (com_atelier=False) para os cabeçalhos estreitos do telemóvel."""
    cor = '#FFFFFF' if branco else NOITE
    nome = Texto(ALLURA, 'Blue Butterfly', 100)
    b = nome.limites()                       # (xmin, ymin, xmax, ymax) com a linha de base em y=0
    alt = 112                                # altura do quadrado do símbolo
    k = alt / 120
    folga = 14
    x0 = (X_MAX - X_MIN) * k + folga         # onde começa o texto
    xn = x0 - b[0]
    # o meio das maiúsculas do nome (do topo do «B» à linha de base) fica à altura do meio das asas
    meio_asas = 58 * k
    yb = meio_asas + (-b[1]) / 2 - 6
    partes = [f'<g transform="translate({-X_MIN * k:.2f} 0) scale({k:.4f})">\n  {simbolo({"noite": "#FFFFFF"} if branco else None)}\n  </g>',
              f'<path d="{nome.caminho(xn, yb)}" fill="{cor}" stroke="{cor}" stroke-width="{engrossar}" stroke-linejoin="round"/>']
    ln = nome.limites(xn, yb)
    larg = ln[2] + engrossar
    topo = min(ln[1] - engrossar, Y_MIN * k)
    fundo = max(ln[3] + engrossar, Y_MAX * k)
    if com_atelier:
        at = Texto(NUNITO, 'ATELIER', 19, espacamento=0.42, variacoes=nunito(700))
        ba = at.limites()
        xa = (ln[0] + ln[2]) / 2 - (ba[2] - ba[0]) / 2 - ba[0] + 6
        ya = yb + 25 - ba[1]
        partes.append(f'<path d="{at.caminho(xa, ya)}" fill="{cor}"/>')
        la = at.limites(xa, ya)
        fundo = max(fundo, la[3] + 2)
    corpo = f'<g transform="translate(0 {-topo:.2f})">\n  ' + '\n  '.join(partes) + '\n  </g>'
    return svg(larg, fundo - topo, corpo)


def vertical(branco=False, engrossar=1.4):
    """Símbolo em cima, o nome, «— ATELIER —» e «by Carina Duarte ♥». Para o rodapé, a partilha e as redes."""
    cor = '#FFFFFF' if branco else NOITE
    nome = Texto(ALLURA, 'Blue Butterfly', 100)
    b = nome.limites()
    larg_nome = b[2] - b[0]
    L = larg_nome + 24
    alt_simb = 150
    y = 0
    partes = [f'<g transform="translate({(L - alt_simb) / 2:.2f} 0) scale({alt_simb / 120:.4f})">\n  '
              f'{simbolo({"noite": "#FFFFFF"} if branco else None)}\n  </g>']
    y = alt_simb + 6
    xn = (L - larg_nome) / 2 - b[0]
    yn = y - b[1]
    partes.append(f'<path d="{nome.caminho(xn, yn)}" fill="{cor}" stroke="{cor}" stroke-width="{engrossar}" stroke-linejoin="round"/>')
    lim = nome.limites(xn, yn)
    y = lim[3] + 14
    at = Texto(NUNITO, 'ATELIER', 17, espacamento=0.5, variacoes=nunito(700))
    ba = at.limites()
    la = ba[2] - ba[0]
    xa = (L - la) / 2 - ba[0]
    ya = y - ba[1]
    partes.append(f'<path d="{at.caminho(xa, ya)}" fill="{cor}"/>')
    la_lim = at.limites(xa, ya)
    ymeio = (la_lim[1] + la_lim[3]) / 2
    traco = 54
    partes.append(f'<path d="M{la_lim[0] - 16 - traco:.1f} {ymeio:.1f}h{traco} M{la_lim[2] + 16:.1f} {ymeio:.1f}h{traco}" '
                  f'stroke="{cor}" stroke-width="1.6" stroke-linecap="round" opacity=".55"/>')
    y = la_lim[3] + 16
    por = Texto(ALLURA, 'by Carina Duarte', 44)
    bp = por.limites()
    lp = bp[2] - bp[0]
    tam_cor = 15
    xp = (L - lp - tam_cor - 8) / 2 - bp[0]
    yp = y - bp[1]
    partes.append(f'<path d="{por.caminho(xp, yp)}" fill="{cor}" stroke="{cor}" stroke-width=".8" stroke-linejoin="round"/>')
    lp_lim = por.limites(xp, yp)
    partes.append(coracao(lp_lim[2] + 8 + tam_cor / 2, (lp_lim[1] + lp_lim[3]) / 2 - tam_cor * 0.42, tam_cor, ROSA))
    H = lp_lim[3] + 4
    return svg(L, H, '\n  '.join(partes))


def assinatura(branco=False, engrossar=1.7):
    """As letras do vertical (o nome, «— ATELIER —» e «by Carina Duarte ♥») com o símbolo à esquerda, da altura
    delas. Para o rodapé em colunas, onde o vertical fica alto demais e o horizontal não tem a assinatura."""
    cor = '#FFFFFF' if branco else NOITE
    m = engrossar                            # a folga do traço que engrossa o nome
    nome = Texto(ALLURA, 'Blue Butterfly', 100)
    b = nome.limites()
    larg_nome = b[2] - b[0]
    cx = m + larg_nome / 2                   # o eixo das letras
    xn, yn = m - b[0], m - b[1]
    letras = [f'<path d="{nome.caminho(xn, yn)}" fill="{cor}" stroke="{cor}" stroke-width="{engrossar}" stroke-linejoin="round"/>']
    lim = nome.limites(xn, yn)
    at = Texto(NUNITO, 'ATELIER', 19, espacamento=0.5, variacoes=nunito(700))
    ba = at.limites()
    xa = cx - (ba[2] - ba[0]) / 2 - ba[0]
    ya = lim[3] + 10 - ba[1]
    letras.append(f'<path d="{at.caminho(xa, ya)}" fill="{cor}"/>')
    la = at.limites(xa, ya)
    ymeio = (la[1] + la[3]) / 2
    traco = 54
    letras.append(f'<path d="M{la[0] - 16 - traco:.1f} {ymeio:.1f}h{traco} M{la[2] + 16:.1f} {ymeio:.1f}h{traco}" '
                  f'stroke="{cor}" stroke-width="1.8" stroke-linecap="round" opacity=".55"/>')
    por = Texto(ALLURA, 'by Carina Duarte', 44)
    bp = por.limites()
    tam_cor = 15
    xp = cx - (bp[2] - bp[0] + 8 + tam_cor) / 2 - bp[0]
    yp = la[3] + 14 - bp[1]
    letras.append(f'<path d="{por.caminho(xp, yp)}" fill="{cor}" stroke="{cor}" stroke-width=".8" stroke-linejoin="round"/>')
    lp = por.limites(xp, yp)
    letras.append(coracao(lp[2] + 8 + tam_cor / 2, (lp[1] + lp[3]) / 2 - tam_cor * 0.42, tam_cor, ROSA))
    H = lp[3] + 4
    # o símbolo: o que se vê dele com 92 % da altura das letras, centrado na vertical
    alt = H * 0.92
    k = alt / (Y_MAX - Y_MIN)
    larg_simb = (X_MAX - X_MIN) * k
    folga = 22
    corpo = (f'<g transform="translate({-X_MIN * k:.2f} {(H - alt) / 2 - Y_MIN * k:.2f}) scale({k:.4f})">\n  '
             f'{simbolo({"noite": "#FFFFFF"} if branco else None)}\n  </g>\n  '
             f'<g transform="translate({larg_simb + folga:.2f} 0)">\n  ' + '\n  '.join(letras) + '\n  </g>')
    return svg(larg_simb + folga + larg_nome + 2 * m, H, corpo)


def so_simbolo(pesponto=True, antenas=True, fundo=None):
    corpo = simbolo(pesponto=pesponto, antenas=antenas)
    if fundo:
        corpo = f'<rect width="120" height="120" rx="26" fill="{fundo}"/>\n  ' + corpo
    return svg(120, 120, corpo)


if __name__ == '__main__':
    os.makedirs(SAIDA, exist_ok=True)
    ficheiros = {
        'simbolo.svg': so_simbolo(),
        'simbolo-simples.svg': so_simbolo(pesponto=False),
        'logo-horizontal.svg': horizontal(),
        'logo-horizontal-branco.svg': horizontal(branco=True),
        'logo-linha.svg': horizontal(com_atelier=False),
        'logo-linha-branco.svg': horizontal(branco=True, com_atelier=False),
        'logo-vertical.svg': vertical(),
        'logo-vertical-branco.svg': vertical(branco=True),
        'logo-assinatura.svg': assinatura(),
        'logo-assinatura-branco.svg': assinatura(branco=True),
    }
    for nome, conteudo in ficheiros.items():
        with open(os.path.join(SAIDA, nome), 'w') as f:
            f.write(conteudo)
        print('escrito', nome)
