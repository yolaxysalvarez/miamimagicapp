// Página de eventos de la semana para Google y para compartir:
//   /eventos → español · /events → inglés
// Es la Agenda de Miami Magic News (mismo diseño y filtros: esta semana, lo que viene,
// los Cayos y los días), servida con su propio título, descripción y datos estructurados
// de cada evento, que salen solos de eventos.json. noticias.html abre directo en la Agenda
// cuando la dirección es /eventos o /events.
const SITE = 'https://www.miamimagicapp.com';

function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function hoyNY(mas) {
  const d = new Date(Date.now() + (mas || 0) * 86400000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}
function setTag(html, re, tag) {
  return re.test(html) ? html.replace(re, tag) : html.replace('</head>', tag + '\n</head>');
}

export default async function handler(req, res) {
  const en = (req.query && req.query.lang) === 'en';
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'www.miamimagicapp.com');
  const base = (/^(127\.|localhost)/.test(host) ? 'http://' : 'https://') + host;
  const T = (es, e2) => (en ? e2 : es);
  const F = (o, k) => (en ? (o[k] || o[k + '_es']) : (o[k + '_es'] || o[k])) || '';
  try {
    const [hr, er] = await Promise.all([fetch(base + '/noticias.html'), fetch(base + '/eventos.json')]);
    if (!hr.ok) throw new Error('html ' + hr.status);
    let html = await hr.text();
    let evs = [], quitar = [];
    if (er.ok) { const d = await er.json(); evs = d.semana || []; quitar = d.quitar_semana || []; }

    // En curso o que empieza en los próximos 7 días; primero lo que empieza, por fecha.
    const hoy = hoyNY(0), tope = hoyNY(7), vistos = {};
    const lista = evs.filter(e => {
      if (!e || !e.id || !e.d || !(e.name || e.name_es) || quitar.indexOf(e.id) > -1 || vistos[e.id] || e.id === 'realestate-semana') return false;
      if ((e.d2 || e.d) < hoy || e.d > tope) return false;
      vistos[e.id] = 1; return true;
    });
    const enCurso = e => (e.d < hoy ? 1 : 0);
    lista.sort((a, b) => (enCurso(a) - enCurso(b)) || (enCurso(a) ? (a.d2 || a.d).localeCompare(b.d2 || b.d) : a.d.localeCompare(b.d)) || String(a.name).localeCompare(String(b.name)));
    const esCayos = e => e.scope === 'keys' || e.zone === 'keys';
    const url = e => SITE + (en ? '/news' : '/noticias') + '?ev=' + encodeURIComponent(e.id);

    const titulo = T('Eventos en Miami y los Cayos esta semana · Miami Magic', 'Events in Miami and the Florida Keys this week · Miami Magic');
    const desc = T('Qué hacer esta semana en Miami y los Cayos de Florida: conciertos, festivales, arte, deportes y planes en familia, con fecha, lugar y horario.', 'What to do this week in Miami and the Florida Keys: concerts, festivals, art, sports and family plans, with dates, venues and times.');
    const canon = SITE + (en ? '/events' : '/eventos');

    html = html.replace(/<html lang="[a-z]+">/i, '<html lang="' + (en ? 'en' : 'es') + '">');
    html = html.replace(/<title>[^<]*<\/title>/i, '<title>' + esc(titulo) + '</title>');
    html = setTag(html, /<meta name="description" content="[^"]*">/i, '<meta name="description" content="' + esc(desc) + '">');
    html = setTag(html, /<link rel="canonical" href="[^"]*">/i, '<link rel="canonical" href="' + canon + '">');
    html = setTag(html, /<link rel="alternate" hreflang="es" href="[^"]*">/i, '<link rel="alternate" hreflang="es" href="' + SITE + '/eventos">');
    html = setTag(html, /<link rel="alternate" hreflang="en" href="[^"]*">/i, '<link rel="alternate" hreflang="en" href="' + SITE + '/events">');
    html = setTag(html, /<meta property="og:title" content="[^"]*">/i, '<meta property="og:title" content="' + esc(titulo) + '">');
    html = setTag(html, /<meta property="og:description" content="[^"]*">/i, '<meta property="og:description" content="' + esc(desc) + '">');
    html = setTag(html, /<meta property="og:url" content="[^"]*">/i, '<meta property="og:url" content="' + canon + '">');

    const ld = {
      '@context': 'https://schema.org', '@type': 'ItemList', name: titulo,
      itemListElement: lista.slice(0, 60).map((e, i) => {
        const o = {
          '@type': 'Event', name: F(e, 'name'), startDate: e.d, endDate: e.d2 || e.d,
          eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode', eventStatus: 'https://schema.org/EventScheduled',
          location: { '@type': 'Place', name: F(e, 'venue'), address: { '@type': 'PostalAddress', addressLocality: esCayos(e) ? 'Florida Keys' : 'Miami', addressRegion: 'FL', addressCountry: 'US' } },
          url: url(e)
        };
        if (F(e, 'desc')) o.description = F(e, 'desc');
        if (e.free) o.isAccessibleForFree = true;
        if (e.photo) o.image = /^https?:/.test(e.photo) ? e.photo : SITE + '/' + String(e.photo).replace(/^\//, '');
        return { '@type': 'ListItem', position: i + 1, item: o };
      })
    };
    html = html.replace('</head>', '<script type="application/ld+json">' + JSON.stringify(ld).replace(/</g, '\\u003c') + '</script>\n</head>');

    // La misma lista en texto, para quien lea la página sin ejecutar el código (la Agenda la reemplaza al cargar).
    const texto = '<noscript><h1>' + T('Eventos de esta semana en Miami y los Cayos', 'Events this week in Miami and the Florida Keys') + '</h1><ul>'
      + lista.map(e => '<li><a href="' + esc(url(e)) + '"><b>' + esc(F(e, 'name')) + '</b></a> · ' + esc(e.d + (e.d2 && e.d2 !== e.d ? ' – ' + e.d2 : '')) + ' · ' + esc(F(e, 'venue')) + (F(e, 'time') ? ' · ' + esc(F(e, 'time')) : '') + (F(e, 'desc') ? '<br>' + esc(F(e, 'desc')) : '') + '</li>').join('')
      + '</ul></noscript>';
    html = html.replace('<div class="ag-l" id="agL"></div>', '<div class="ag-l" id="agL">' + texto + '</div>');

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=3600');
    res.status(200).send(html);
  } catch (e) {
    res.setHeader('Location', (en ? '/news' : '/noticias') + '#ag');
    res.status(302).end();
  }
}
