#!/usr/bin/env python3
"""Miniaturas de fotos/ para que la web no baje la foto grande en cada tarjeta.
   fotos/NOMBRE.jpg -> fotos/s/NOMBRE.jpg.webp (480 px) y fotos/m/NOMBRE.jpg.webp (960 px).
   Solo crea las que faltan o están más viejas que su foto. Uso: python3 tools/miniaturas.py
   (el script mm-img.js elige el tamaño; si falta una miniatura, usa la foto original)."""
import os, sys
from PIL import Image, ImageOps
R = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fotos')
T = (('s', 480, 72), ('m', 960, 76))
n = 0
for f in sorted(os.listdir(R)):
    p = os.path.join(R, f)
    if not os.path.isfile(p) or not f.lower().endswith(('.jpg', '.jpeg', '.png')): continue
    for d, w, q in T:
        os.makedirs(os.path.join(R, d), exist_ok=True)
        o = os.path.join(R, d, f + '.webp')
        if os.path.exists(o) and os.path.getmtime(o) >= os.path.getmtime(p) and '--todo' not in sys.argv: continue
        try:
            im = ImageOps.exif_transpose(Image.open(p))
            im = im.convert('RGBA' if im.mode in ('RGBA', 'LA', 'P') else 'RGB')
            if im.width > w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
            im.save(o, 'WEBP', quality=q, method=6); n += 1
        except Exception as e: print('!!', f, e)
print('miniaturas nuevas:', n)
