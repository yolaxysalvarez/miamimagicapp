#!/usr/bin/env python3
"""Genera lugares.json y sitemap-lugares.xml a partir de los datos vivos de la app.

Abre index.html en un navegador sin ventana, lee la lista cruzada de lugares (mmCrossPool, que ya
trae las correcciones de sitios.json) y las fichas de los Cayos, y escribe un archivo que usa
/api/lugar.js para servir una página por lugar (/lugar/<slug> y /place/<slug>).

Uso:  python3 herramientas/gen_lugares.py     (desde la raíz del repositorio; requiere playwright)
Hay que volver a correrlo cuando se agregan o se quitan lugares en la app. Los cambios de horario,
texto o foto hechos en sitios.json NO lo necesitan: la página los aplica al momento.
"""
import json, re, sys, os, threading, http.server, functools, unicodedata, datetime
from playwright.sync_api import sync_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://www.miamimagicapp.com'
PORT = 8899

SEC = {  # tipo -> (clave de sección, es, en)
 'rest': ('restaurantes', 'Restaurantes', 'Restaurants'), 'hotel': ('hoteles', 'Hoteles', 'Hotels'),
 'night': ('noche', 'Vida nocturna', 'Nightlife'), 'beach': ('playas', 'Playas', 'Beaches'),
 'park': ('parques', 'Parques', 'Parks'), 'kids': ('familia', 'Niños y familia', 'Kids and family'),
 'museum': ('museos', 'Museos', 'Museums'), 'theater': ('teatros', 'Teatros', 'Theaters'),
 'cine': ('cines', 'Cines', 'Cinemas'), 'place': ('iconos', 'Lugares icónicos', 'Landmarks'),
 'shop': ('compras', 'Compras', 'Shopping'), 'coffee': ('cafes', 'Cafés', 'Coffee shops'),
 'daytrip': ('escapadas', 'Escapadas', 'Day trips'), 'gallery': ('arte', 'Arte y galerías', 'Art and galleries'),
 'stadium': ('estadios', 'Estadios', 'Stadiums'), 'keys': ('cayos', 'Los Cayos', 'The Keys'),
}
KEYS_FUERA = {'eventos', 'llegar', 'vivir'}  # no son lugares con ficha propia

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

def slugify(s):
    s = unicodedata.normalize('NFD', s or '').encode('ascii', 'ignore').decode()
    s = re.sub(r"['’`]", '', s.lower())
    return re.sub(r'[^a-z0-9]+', '-', s).strip('-')[:70]

def pair(o, a, b=None):
    """{es,en} tomando campo y campo_es (o los nombres dados)."""
    en = o.get(a); es = o.get(b or a + '_es')
    en = en if isinstance(en, str) else ''; es = es if isinstance(es, str) else ''
    if not en and not es: return None
    return {'es': (es or en).strip(), 'en': (en or es).strip()}

def web_ok(u):
    return isinstance(u, str) and u.startswith('http') and 'google.com/maps' not in u

def foto(u):
    if not isinstance(u, str) or not u or u.startswith('data:') or 'youtu' in u: return ''
    if u.startswith(SITE + '/'): u = u[len(SITE) + 1:]
    return u

def main():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', PORT), functools.partial(Q, directory=ROOT))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = p.chromium.launch(); pg = b.new_page(viewport={'width': 390, 'height': 844})
        pg.goto(f'http://127.0.0.1:{PORT}/index.html', wait_until='domcontentloaded'); pg.wait_for_timeout(7000)
        pool = pg.evaluate("()=>mmCrossPool().map(x=>({id:x.id,type:x.type,ll:x.latlng||null,o:x.obj}))")
        keys = pg.evaluate("()=>kyItems().filter(kyActive)")
        b.close()
    share = json.load(open(os.path.join(ROOT, 'fichas-share.json'), encoding='utf-8')).get('fichas', {})

    out, usados = [], {}
    def add(e):
        base = slugify(e['n']['en']) or slugify(e['id']); s = base
        if s in usados:
            extra = slugify(e.get('town') or e['sec'])
            s = (base + '-' + extra) if extra and (base + '-' + extra) not in usados else base + '-' + slugify(e['id'])
        usados[s] = 1; e['slug'] = s; out.append(e)

    for x in pool:
        o = x.get('o') or {}; t = x.get('type') or ''
        if t not in SEC or not o.get('name') or o.get('active') is False: continue
        sh = share.get(x['id'], {})
        gal = [foto(g) for g in (o.get('photos') or []) if foto(g)]
        cov = foto(sh.get('f')) or foto(o.get('photo')) or (gal[0] if gal else '') or foto(o.get('img')) or foto(o.get('photo_url'))
        e = {'id': x['id'], 'type': t, 'sec': SEC[t][0],
             'n': {'es': (o.get('name_es') or o['name']).strip(), 'en': o['name'].strip()},
             'k': pair(o, 'cat') or pair(o, 'vibe'),
             'd': pair(o, 'desc'), 'addr': (o.get('addr') or '').strip(), 'll': x.get('ll'),
             'hrs': pair(o, 'hrs'), 'price': pair(o, 'price') or pair(o, 'fee'),
             'note': pair(o, 'pnote'), 'tip': pair(o, 'tip'),
             'tags': [t_ for t_ in (o.get('tags') or []) if isinstance(t_, str)][:6],
             'web': o['link'] if web_ok(o.get('link')) else '', 'f': cov, 'g': [g for g in gal if g != cov][:8]}
        if o.get('city'): e['town'] = o['city']
        add({k: v for k, v in e.items() if v not in (None, '', [], {})})

    for o in keys:
        if o.get('cat') in KEYS_FUERA or not o.get('name'): continue
        gal = [foto(g) for g in (o.get('photos') or []) if foto(g)]
        cov = foto(o.get('photo')) or (gal[0] if gal else '')
        e = {'id': o['id'], 'type': 'keys', 'sec': 'cayos', 'keys': True,
             'n': {'es': (o.get('name_es') or o['name']).strip(), 'en': o['name'].strip()},
             'k': pair(o, 'type_en', 'type_es'), 'd': pair(o, 'desc_en', 'desc_es'),
             'addr': (o.get('addr') or '').strip(), 'town': o.get('town') or '', 'mm': str(o.get('mm') or ''),
             'hrs': pair(o, 'hrs_en', 'hrs_es'), 'price': pair(o, 'price'), 'note': pair(o, 'pnote'),
             'tip': pair(o, 'tip_en', 'tip_es'), 'web': o['web'] if web_ok(o.get('web')) else '',
             'phone': o.get('phone') or '', 'f': cov, 'g': [g for g in gal if g != cov][:8]}
        add({k: v for k, v in e.items() if v not in (None, '', [], {})})

    hoy = datetime.date.today().isoformat()
    data = {'_nota': 'Generado por herramientas/gen_lugares.py desde los datos de la app. Lo usa /api/lugar.js para las páginas /lugar/<slug> y /place/<slug>. No editar a mano: las correcciones van en sitios.json.',
            'updated': hoy,
            'secciones': [{'k': v[0], 'es': v[1], 'en': v[2]} for v in SEC.values()],
            'lugares': out}
    json.dump(data, open(os.path.join(ROOT, 'lugares.json'), 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))

    u = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">']
    def loc(es, en, pr):
        for me in (es, en):
            u.append(f'  <url><loc>{SITE}{me}</loc><xhtml:link rel="alternate" hreflang="es" href="{SITE}{es}"/><xhtml:link rel="alternate" hreflang="en" href="{SITE}{en}"/><lastmod>{hoy}</lastmod><priority>{pr}</priority></url>')
    loc('/lugares', '/places', '0.8')
    for e in out: loc('/lugar/' + e['slug'], '/place/' + e['slug'], '0.6')
    u.append('</urlset>')
    open(os.path.join(ROOT, 'sitemap-lugares.xml'), 'w', encoding='utf-8').write('\n'.join(u) + '\n')
    print(len(out), 'lugares ·', sum(1 for e in out if e.get('f')), 'con foto ·', sum(1 for e in out if not e.get('d')), 'sin descripción')

if __name__ == '__main__':
    main()
