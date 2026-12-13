// Vista previa propia para los eventos compartidos (?ev=ID), en News y en la app:
// título del evento, lugar y fecha, y su foto, para WhatsApp, Facebook, X y demás.
// La persona recibe una página mínima que la pasa enseguida a la página de siempre, que abre el evento.
const SITE = 'https://www.miamimagicapp.com';

function esc(s) {
  return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function corto(s, n) {
  s = String(s || '').replace(/\s+/g, ' ').trim();
  if (s.length <= n) return s;
  const c = s.slice(0, n);
  return c.slice(0, Math.max(c.lastIndexOf(' '), n - 20)).replace(/[,;:·\-–\s]+$/, '') + '…';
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
  const id = String(q.ev || q.id || '').slice(0, 120);
  const app = q.page === 'app';
  const en = q.lang === 'en';
  const base = 'https://' + (req.headers['x-forwarded-host'] || req.headers.host || 'www.miamimagicapp.com');
  const vuelta = conParametros(app ? '/index.html' : '/noticias.html', Object.assign({}, q, { ev: id }), {});
  try {
    const er = await fetch(base + '/eventos.json');
    let e = null;
    if (er.ok && id) {
      const d = await er.json();
      for (const k of ['semana', 'mes', 'proximos', 'anuales']) {
        e = (d[k] || []).find(x => x && x.id === id);
        if (e) break;
      }
    }
    const inicio = SITE + (app ? '/' : (en ? '/news' : '/noticias'));
    let o = { title: app ? 'Miami Magic · Miami y los Cayos' : 'Miami Magic News', desc: 'Miami Magic · Lo que mueve a Miami y los Cayos', img: SITE + '/og-share.jpg', url: inicio };
    if (e) {
      const nm = (en ? e.name : (e.name_es || e.name)) || 'Miami Magic';
      const ve = (en ? e.venue : (e.venue_es || e.venue)) || '';
      const tm = (en ? e.time : (e.time_es || e.time)) || '';
      const ds = (en ? e.desc : (e.desc_es || e.desc)) || '';
      const f = e.photo || '';
      o = {
        title: nm + (app ? ' · Miami Magic' : ' · Miami Magic News'), ogt: nm,
        desc: corto([ve, tm].filter(Boolean).join(' · ') + (ds ? '. ' + ds : ''), 190),
        img: f ? (/^https?:/.test(f) ? f : SITE + '/' + f.replace(/^\/+/, '')) : SITE + '/og-share.jpg',
        url: inicio + '?ev=' + encodeURIComponent(id)
      };
    }
    o.go = vuelta; o.lang = en ? 'en' : 'es';
    const html = minima(o);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400');
    res.status(200).send(html);
  } catch (err) {
    res.setHeader('Cache-Control', 'no-store');
    res.writeHead(302, { Location: vuelta });
    res.end();
  }
}
