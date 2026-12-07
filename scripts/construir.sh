#!/bin/sh
# Constrói o site (o desenho «Bastidor») em _site/.
#   sh scripts/construir.sh                                       pré-visualização local (http://127.0.0.1:8986)
#   sh scripts/construir.sh "" https://bluebutterflyatelier.pt     o domínio da loja (o publicar.yml, com a SITE_URL)
#   sh scripts/construir.sh /blue-butterfly-atelier https://renatovalente5.github.io   o GitHub Pages sem domínio
set -e
node src/build.mjs --raiz="${1:-}" --site="${2:-http://127.0.0.1:8986}" --saida=_site
