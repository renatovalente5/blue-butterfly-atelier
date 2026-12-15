# Blue Butterfly Atelier — site

Costura criativa e bordados por encomenda. Desenho «Bastidor» (a proposta B, escolhida a 7 dez 2026); as propostas
A «Linha» e C «Retalho» ficaram no histórico (commit 45c9d3a).

- Conteúdo: `content/`, no formato dos painéis — `loja.json` (os dados da loja), `catalogo.json` (as categorias),
  `produtos/<id>.json` (uma peça por ficheiro: o id é o endereço `/peca/<id>/`; `publicado: false` tira-a do site),
  `inicio.json`, `paginas/sobre.json`, `paginas/como-encomendar.json` (os textos da página do pedido), `fotos.json` (a
  descrição de cada fotografia; sem ela, o nome da peça) e `videos.json`. Fotografias de origem em `media/fotos/`
  (recortadas das publicações da marca); as versões AVIF/WebP/JPEG saem de `python3 scripts/imagens.py` para
  `.cache/imagens/`.
- Vídeos: as montagens em `media/videos/` (fora do git) → `python3 scripts/videos.py` → `assets/video/` (vídeo e
  poster) e `content/videos.json` (medidas e `alt`, a descrição, escrita à mão). Usam-nos a capa, a ficha de uma peça
  (`"video"` no ficheiro dela, à frente das fotografias: os guardanapos) e o fim do «Sobre mim» (`"video"` no
  `sobre.json`, em 2.º lugar na fila). O backoffice não mexe nos vídeos.
- As peças mostram a fotografia inteira (4:5). Os três círculos (as categorias, «O atelier» da página inicial e a
  fotografia de «Sobre mim») enquadram-na com dois campos ao lado da fotografia: `foco` («X% Y%», o ponto que fica à
  vista) e `zoom` (de 1 a 3, à volta desse ponto). O backoffice deixa ajustá-los com a pré-visualização do círculo.
- Gerador sem dependências: `src/build.mjs` (+ o desenho em `src/variantes/b.mjs` e `assets/css/b.css`), textos legais com `legal-comum/`.
- Regras do conteúdo: `src/lib/regras.mjs`, as mesmas no gerador e no backoffice (que usa uma cópia byte a byte). Um
  problema que «bloqueia» pára a publicação (o site fica como estava), um que «neutraliza» tira do site só aquela peça
  (sem fotografias, sem nome, numa categoria que não existe) e um que «avisa» só se escreve. `node scripts/testar.mjs`
  confere o conteúdo de hoje e as regras; corre antes de cada publicação.
- Pedido: guardado no navegador e enviado pelo WhatsApp (ou copiado para o Instagram). Sem preços, sem pagamentos e
  sem dados pessoais recolhidos no site.
- Logótipo: `marca/logo.py` → `marca/saida/*.svg`; `node scripts/marca.mjs` faz os ícones e a imagem de partilha.

## Trabalhar

    python3 scripts/imagens.py
    node scripts/testar.mjs
    sh scripts/construir.sh
    node scripts/servir.mjs 8986 _site          # http://127.0.0.1:8986/
    node scripts/capturas.mjs                   # capturas e verificações (Playwright do ~/Websites/carimbo)

Cada envio para a `main` publica num Worker da Cloudflare só de ficheiros, `blue-butterfly-atelier-site`, na rota
`bluebutterflyatelier.pt/*` (`.github/workflows/publicar.yml`), com `noindex`. Desde 14 dez 2026; antes o GitHub Pages.

## Por confirmar com a marca

Preços, prazos, nome/NIF/morada de quem vende (Termos e Privacidade mostram «[por confirmar]»), o email e
a autorização para usar as fotografias e vídeos das publicações.
