#!/usr/bin/env python3
"""As fotografias do site em versões para a web.

Lê media/fotos/*.jpg (os recortes 4:5 feitos a partir do Instagram da Carina) e escreve em .cache/imagens/ as versões
AVIF (quando o Pillow sabe) e WebP em 360, 720 e 1080 px de largura, mais um JPEG, e o manifesto
.cache/imagens/manifesto.json, que o src/build.mjs lê. Cada ficheiro leva no nome um resumo do original: só se refaz
o que mudou (a pasta fica entre publicações, na cache do GitHub Actions).

    python3 scripts/imagens.py
"""
import hashlib
import json
import os
import site
import sys

sys.path.append(site.getusersitepackages())
from PIL import Image, ImageOps, features  # noqa: E402

RAIZ = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
FOTOS = os.path.join(RAIZ, 'media', 'fotos')
CACHE = os.path.join(RAIZ, '.cache', 'imagens')

LARGURAS = [360, 720, 1080]
QUALIDADE_AVIF = 56
QUALIDADE_WEBP = 80
QUALIDADE_JPEG = 82
LARGURA_JPEG = 720
FORMATOS = ('avif', 'webp') if features.check('avif') else ('webp',)
VERSAO = f'v1-bba-{LARGURAS}-{QUALIDADE_AVIF}-{QUALIDADE_WEBP}-{QUALIDADE_JPEG}-{LARGURA_JPEG}'


def resumo(caminho):
    h = hashlib.sha256(VERSAO.encode())
    with open(caminho, 'rb') as f:
        h.update(f.read())
    return h.hexdigest()[:10]


def guardar(im, destino, formato):
    if os.path.exists(destino):
        return
    tmp = destino + '.tmp'
    if formato == 'avif':
        im.save(tmp, 'AVIF', quality=QUALIDADE_AVIF, speed=6)
    elif formato == 'webp':
        im.save(tmp, 'WEBP', quality=QUALIDADE_WEBP, method=6)
    else:
        im.save(tmp, 'JPEG', quality=QUALIDADE_JPEG, optimize=True, progressive=True)
    os.replace(tmp, destino)


def versoes(nome, origem):
    """AVIF + WebP nas larguras que a fotografia aguenta (nunca se aumenta) e um JPEG."""
    h = resumo(origem)
    with Image.open(origem) as cabeca:
        largura, altura = ImageOps.exif_transpose(cabeca).size
    larguras = [w for w in LARGURAS if w < largura] + [largura] if largura < LARGURAS[-1] else list(LARGURAS)
    jpg = min(LARGURA_JPEG, largura)
    precisa = [f'{nome}-{h}-{w}.{fmt}' for w in larguras for fmt in FORMATOS] + [f'{nome}-{h}-{jpg}.jpg']
    if not all(os.path.exists(os.path.join(CACHE, f)) for f in precisa):
        im = ImageOps.exif_transpose(Image.open(origem)).convert('RGB')
        for w in sorted(set(larguras + [jpg])):
            reduzida = im if w == im.width else im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
            if w in larguras:
                for fmt in FORMATOS:
                    guardar(reduzida, os.path.join(CACHE, f'{nome}-{h}-{w}.{fmt}'), fmt)
            if w == jpg:
                guardar(reduzida, os.path.join(CACHE, f'{nome}-{h}-{w}.jpg'), 'jpg')
    return {'largura': largura, 'altura': altura, 'resumo': h, 'larguras': larguras, 'formatos': list(FORMATOS), 'jpg': jpg}


def main():
    os.makedirs(CACHE, exist_ok=True)
    manifesto = {}
    for f in sorted(os.listdir(FOTOS)):
        if f.lower().endswith('.jpg'):
            manifesto[f[:-4]] = versoes(f[:-4], os.path.join(FOTOS, f))
    # o que já não é de nenhuma fotografia sai da cache
    vivos = {f'{n}-{m["resumo"]}' for n, m in manifesto.items()}
    for f in os.listdir(CACHE):
        if f != 'manifesto.json' and f.rsplit('-', 1)[0] not in vivos:
            os.remove(os.path.join(CACHE, f))
    with open(os.path.join(CACHE, 'manifesto.json'), 'w') as f:
        json.dump(manifesto, f, indent=1, sort_keys=True)
    print(f'{len(manifesto)} fotografias ({", ".join(FORMATOS)} + jpg) em .cache/imagens/')


if __name__ == '__main__':
    main()
