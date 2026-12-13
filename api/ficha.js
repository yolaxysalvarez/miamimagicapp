// Vista previa propia para las fichas compartidas (/?item=ID&type=TIPO):
// nombre del lugar, su descripción y su foto, para WhatsApp, Facebook, X y demás.
// Antes salía siempre la foto general de la app, porque esas redes no ejecutan
// el código de la página: solo leen las etiquetas og: del HTML que reciben.
// La persona recibe una página mínima que la pasa enseguida a la app, que abre la ficha.
const SITE = 'https://www.miamimagicapp.com';

function esc(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function setMeta(html, attr, key, val) {
  const re = new RegExp('<meta ' + attr + '="' + key + '" content="[^"]*"\\s*/?>', 'i');
  const tag = '<meta ' + attr + '="' + key + '" content="' + esc(val) + '">';
  return re.test(html) ? html.replace(re, tag) : html.replace('</head>', tag + '\n</head>');
}
function corto(s, n) {
  s = String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  if (s.length <= n) return s;
  const c = s.slice(0, n);
  return c.slice(0, Math.max(c.lastIndexOf(' '), n - 20)).replace(/[,;:·\-–\s]+$/, '') + '…';
}
function abs(f) {
  f = String(f || '');
  if (!f || /^data:/.test(f) || /youtu/.test(f)) return '';
  // Las fotos de Unsplash vienen pedidas pequeñas (500 px) para la app; la vista previa necesita más
  if (/images\.unsplash\.com/.test(f)) f = f.replace(/([?&])w=\d+/, '$1w=1200');
  return /^https?:/.test(f) ? f : SITE + '/' + f.replace(/^\/+/, '');
}
function override(sitios, id) {
  // sitios.json corrige fichas sin pasar por Apple: se busca el id en todas sus secciones
  if (!sitios) return null;
  for (const k of Object.keys(sitios)) {
    if (k.charAt(0) === '_') continue;
    const sec = sitios[k];
    if (sec && typeof sec === 'object' && !Array.isArray(sec) && sec[id] && typeof sec[id] === 'object') return sec[id];
  }
  return null;
}

// Página mínima (1–2 KB) con las etiquetas de vista previa. Antes se devolvía la app
// entera (casi 3 MB) por cada enlace compartido, y eso agotó el cupo de Vercel
// ("Fast Origin Transfer"). Las redes solo leen estas etiquetas; a la persona se la
// pasa enseguida a la app de siempre, que ya sabe abrir la ficha con ?item= / ?ev=.
function minima(o) {
  const m = (a, k, v) => '<meta ' + a + '="' + k + '" content="' + esc(v) + '">\n';
  return '<!doctype html>\n<html lang="' + (o.lang || 'es') + '">\n<head>\n<meta charset="utf-8">\n'
    + '<meta name="viewport" content="width=device-width, initial-scale=1">\n'
    + '<title>' + esc(o.title) + '</title>\n'
    + m('name', 'description', o.desc)
    + m('property', 'og:site_name', 'Miami Magic') + m('property', 'og:type', 'website')
    + m('property', 'og:title', o.ogt || o.title) + m('property', 'og:description', o.desc)
    + m('property', 'og:image', o.img) + m('property', 'og:url', o.url)
    + m('name', 'twitter:card', 'summary_large_image') + m('name', 'twitter:title', o.ogt || o.title)
    + m('name', 'twitter:description', o.desc) + m('name', 'twitter:image', o.img)
    + '<link rel="canonical" href="' + esc(o.url) + '">\n'
    + '<link rel="icon" href="/miami-magic-icon-192.png">\n'
    + '<script>location.replace(' + JSON.stringify(o.go).replace(/</g, '\\u003c') + ');</script>\n'
    + '<style>body{margin:0;background:#0E1B30;color:#fff;font:16px/1.5 system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;text-align:center}a{color:#FFD166}</style>\n'
    + '</head>\n<body>\n<p><a href="' + esc(o.go) + '">' + esc(o.ogt || o.title) + '<br>Miami Magic →</a></p>\n</body>\n</html>\n';
}
// La dirección de la app con los mismos parámetros que traía el enlace (item, type, back, ev…)
function conParametros(ruta, q, extra) {
  const p = [];
  for (const k of Object.keys(q || {})) {
    if (k === 'page' || (extra && k in extra)) continue;
    const v = Array.isArray(q[k]) ? q[k][0] : q[k];
    p.push(encodeURIComponent(k.slice(0, 30)) + '=' + encodeURIComponent(String(v == null ? '' : v).slice(0, 120)));
  }
  for (const k of Object.keys(extra || {})) p.push(k + '=' + encodeURIComponent(extra[k]));
  return ruta + (p.length ? '?' + p.join('&') : '');
}

export default async function handler(req, res) {
  const q = req.query || {};
  const id = String(q.item || '').slice(0, 80);
  const type = String(q.type || '').slice(0, 30);
  const base = 'https://' + (req.headers['x-forwarded-host'] || req.headers.host || 'www.miamimagicapp.com');
  const vuelta = conParametros('/index.html', q);
  try {
    const [fr, sr] = await Promise.all([
      fetch(base + '/fichas-share.json'),
      fetch(base + '/sitios.json').catch(() => null)
    ]);
    let f = null;
    if (fr.ok && id) {
      const d = await fr.json();
      f = (d.fichas || {})[id] ? Object.assign({}, d.fichas[id]) : null;
    }
    let s = null;
    try { if (sr && sr.ok) s = await sr.json(); } catch (e) {}
    const o = override(s, id);
    if (o) {
      f = f || {};
      if (o.active === false) f = null;
      else {
        if (o.name) f.n = o.name;
        if (o.name_es) f.ne = o.name_es;
        if (o.desc) f.d = o.desc;
        if (o.desc_es) f.de = o.desc_es;
        if (o.photo) f.f = o.photo;
        else if (Array.isArray(o.photos) && o.photos[0]) f.f = o.photos[0];
      }
    }
    const url = SITE + '/?item=' + encodeURIComponent(id) + (type ? '&type=' + encodeURIComponent(type) : '');
    // La vista previa sale en español, que es el público principal; el nombre propio no cambia
    const nm = f && f.n ? (f.ne || f.n) : '';
    const html = minima({
      title: nm ? nm + ' · Miami Magic' : 'Miami Magic · Miami y los Cayos',
      desc: (f && corto(f.de || f.d || '', 190)) || 'Miami Magic · Lo que mueve a Miami y los Cayos',
      img: (f && abs(f.f)) || SITE + '/og-share.jpg',
      url: nm ? url : SITE + '/', go: vuelta
    });
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    res.status(200).send(html);
  } catch (err) {
    res.setHeader('Cache-Control', 'no-store');
    res.writeHead(302, { Location: vuelta });
    res.end();
  }
}
