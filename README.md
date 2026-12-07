# Blue Butterfly Atelier — site

Costura criativa e bordados por encomenda. Desenho «Bastidor» (a proposta B, escolhida a 7 dez 2026); as propostas
A «Linha» e C «Retalho» ficaram no histórico (commit 45c9d3a).

- Conteúdo: `content/` (loja, categorias, peças, vídeos). Fotografias de origem em `media/fotos/` (recortadas das
  publicações da marca); as versões AVIF/WebP/JPEG saem de `python3 scripts/imagens.py` para `.cache/imagens/`.
- Gerador sem dependências: `src/build.mjs` (+ o desenho em `src/variantes/b.mjs` e `assets/css/b.css`), textos legais com `legal-comum/`.
- Pedido: guardado no navegador e enviado pelo WhatsApp (ou copiado para o Instagram). Sem preços, sem pagamentos e
  sem dados pessoais recolhidos no site.
- Logótipo: `marca/logo.py` → `marca/saida/*.svg`; `node scripts/marca.mjs` faz os ícones e a imagem de partilha.

## Trabalhar

    python3 scripts/imagens.py
    sh scripts/construir.sh
    node scripts/servir.mjs 8986 _site          # http://127.0.0.1:8986/
    node scripts/capturas.mjs                   # capturas e verificações (Playwright do ~/Websites/carimbo)

Cada envio para a `main` publica no GitHub Pages (`.github/workflows/publicar.yml`), com `noindex`.

## Por confirmar com a marca

Preços, prazos, nome/NIF/morada de quem vende (Termos e Privacidade mostram «[por confirmar]»), o email e
a autorização para usar as fotografias e vídeos das publicações.
