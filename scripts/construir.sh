#!/bin/sh
# Constrói as três propostas (A na raiz, B em /propostas/b/, C em /propostas/c/) em _site/.
#   sh scripts/construir.sh                                                          pré-visualização local (http://127.0.0.1:8986)
#   sh scripts/construir.sh /blue-butterfly-atelier https://renatovalente5.github.io  o GitHub Pages (o publicar.yml)
set -e
node src/build.mjs --raiz="${1:-}" --site="${2:-http://127.0.0.1:8986}" --saida=_site
