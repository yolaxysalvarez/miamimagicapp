// Página de eventos de la semana, hecha en el servidor para que Google la lea completa:
//   /eventos → español · /events → inglés
// Sale sola de eventos.json ("semana"): lo que está en curso o empieza en los próximos 7 días,
// Miami y los Cayos a la par. Cada evento abre su ficha en la app (/?ev=ID).
// El diseño es el de «Aparta la fecha» (toma su hoja de estilos de /proximos.html).
const SITE = 'https://www.miamimagicapp.com';

function esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function hoyNY(mas) {
  const d = new Date(Date.now() + (mas || 0) * 86400000);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/New_York', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}
function fecha(s) { const p = s.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2], 12)); }

const MES = { es: ['ENE', 'FEB', 'MAR', 'ABR', 'MAY', 'JUN', 'JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC'], en: ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC'] };
const DIA = { es: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'], en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] };

const CSS_RESPALDO = 'body{font-family:system-ui,sans-serif;background:#FBF5EA;color:#0E1B30;margin:0}.wrap{max-width:760px;margin:0 auto;padding:0 20px}.ev{background:#fff;border-radius:22px;padding:18px;margin:16px 0}.name{font-size:23px;margin:2px 0}';
const CSS_EXTRA = [
  '.lang{display:inline-flex;align-items:center;justify-content:center;text-decoration:none}',
  'h2.name{font-weight:700}',
  '.sec{font-family:"Bebas Neue",sans-serif;letter-spacing:.24em;font-size:17px;color:var(--coral);margin:26px 0 0;display:flex;align-items:center;gap:10px}',
  '.sec::before{content:"";width:26px;height:3px;background:var(--gold);border-radius:2px}',
  '.list{padding-top:14px}',
  '.when b{color:var(--gold);font-weight:700}',
  '.cur{color:var(--mut);font-size:13px;font-weight:700;letter-spacing:.04em}',
  '.nota{color:var(--mut);font-size:14px;padding:0 0 26px}'
].join('');

export default async function handler(req, res) {
  const en = (req.query && req.query.lang) === 'en';
  const L = en ? 'en' : 'es';
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'www.miamimagicapp.com');
  const base = (/^(127\.|localhost)/.test(host) ? 'http://' : 'https://') + host;
  const T = (es, e2) => (en ? e2 : es);
  const F = (o, k) => (en ? (o[k] || o[k + '_es']) : (o[k + '_es'] || o[k])) || '';

  let css = CSS_RESPALDO, evs = [], quitar = [];
  try {
    const [pr, er] = await Promise.all([fetch(base + '/proximos.html'), fetch(base + '/eventos.json')]);
    if (pr.ok) { const m = (await pr.text()).match(/<style>([\s\S]*?)<\/style>/); if (m) css = m[1]; }
    if (er.ok) { const d = await er.json(); evs = d.semana || []; quitar = d.quitar_semana || []; }
  } catch (e) { /* página vacía antes que un error */ }

  const hoy = hoyNY(0), tope = hoyNY(7);
  const vistos = {};
  const lista = evs.filter(e => {
    if (!e || !e.id || !e.d || !(e.name || e.name_es) || quitar.indexOf(e.id) > -1 || vistos[e.id]) return false;
    if (e.id === 'realestate-semana') return false;
    const fin = e.d2 || e.d;
    if (fin < hoy || e.d > tope) return false;
    vistos[e.id] = 1; return true;
  });
  // Primero lo que empieza estos días, por fecha; lo largo que ya venía en curso, al final.
  const enCurso = e => e.d < hoy;
  lista.sort((a, b) => (enCurso(a) - enCurso(b)) || (enCurso(a) ? (a.d2 || a.d).localeCompare(b.d2 || b.d) : a.d.localeCompare(b.d)) || String(a.name).localeCompare(String(b.name)));
  const esCayos = e => e.scope === 'keys' || e.zone === 'keys';
  const mia = lista.filter(e => !esCayos(e)), kys = lista.filter(esCayos);

  const corta = s => { const d = fecha(s); return d.getUTCDate() + ' ' + MES[L][d.getUTCMonth()].toLowerCase(); };
  function card(e) {
    const cur = enCurso(e), ref = cur ? hoy : e.d, d = fecha(ref), ac = esCayos(e) ? '#10563C' : '#FF4D35';
    const rango = e.d2 && e.d2 !== e.d ? (T('Del ', '') + corta(e.d) + T(' al ', ' – ') + corta(e.d2)) : '';
    const precio = F(e, 'price');
    return '<article class="ev" style="--ac:' + ac + '" id="' + esc(e.id) + '">'
      + '<div class="dt"><span class="m">' + MES[L][d.getUTCMonth()] + '</span><span class="d">' + d.getUTCDate() + '</span><span class="w">' + (cur ? T('en curso', 'ongoing') : DIA[L][d.getUTCDay()]) + '</span></div>'
      + '<div><div class="type">' + esc(F(e, 'type')) + '</div>'
      + '<h2 class="name">' + esc(F(e, 'name')) + '</h2>'
      + '<div class="venue">' + esc(F(e, 'venue')) + '</div>'
      + (F(e, 'desc') ? '<p class="desc">' + esc(F(e, 'desc')) + '</p>' : '')
      + '<div class="when">' + (F(e, 'time') ? '<span>' + esc(F(e, 'time')) + '</span>' : '') + (rango ? '<span class="cur">' + esc(rango) + '</span>' : '') + (precio ? '<b>' + esc(precio) + '</b>' : '') + '</div>'
      + '<div class="rows"><a class="row" href="/?ev=' + encodeURIComponent(e.id) + '"><span class="lw"><span>' + T('Ver la ficha en Miami Magic', 'Open in Miami Magic') + '</span></span><span>→</span></a></div>'
      + '</div></article>';
  }
  const ld = lista.slice(0, 60).map((e, i) => {
    const o = {
      '@type': 'Event', name: F(e, 'name'), startDate: e.d, endDate: e.d2 || e.d,
      eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode', eventStatus: 'https://schema.org/EventScheduled',
      location: { '@type': 'Place', name: F(e, 'venue'), address: { '@type': 'PostalAddress', addressLocality: esCayos(e) ? 'Florida Keys' : 'Miami', addressRegion: 'FL', addressCountry: 'US' } },
      url: SITE + '/?ev=' + encodeURIComponent(e.id)
    };
    if (F(e, 'desc')) o.description = F(e, 'desc');
    if (e.free) o.isAccessibleForFree = true;
    if (e.photo && /^https?:/.test(e.photo)) o.image = e.photo;
    return { '@type': 'ListItem', position: i + 1, item: o };
  });

  const dh = fecha(hoy), dt = fecha(tope);
  const kick = dh.getUTCDate() + (dh.getUTCMonth() !== dt.getUTCMonth() ? ' ' + MES[L][dh.getUTCMonth()] : '') + '–' + dt.getUTCDate() + ' ' + MES[L][dt.getUTCMonth()];
  const titulo = T('Eventos en Miami y los Cayos esta semana · Miami Magic', 'Events in Miami and the Florida Keys this week · Miami Magic');
  const desc = T('Qué hacer esta semana en Miami y los Cayos de Florida: conciertos, festivales, deportes y planes en familia, con fecha, lugar y horario.', 'What to do this week in Miami and the Florida Keys: concerts, festivals, sports and family plans, with dates, venues and times.');
  const canon = SITE + (en ? '/events' : '/eventos');

  const html = '<!DOCTYPE html>\n<html lang="' + L + '">\n<head>\n<meta charset="UTF-8">\n'
    + '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
    + '<title>' + esc(titulo) + '</title>\n<meta name="description" content="' + esc(desc) + '">\n'
    + '<link rel="canonical" href="' + canon + '">\n'
    + '<link rel="alternate" hreflang="es" href="' + SITE + '/eventos">\n<link rel="alternate" hreflang="en" href="' + SITE + '/events">\n<link rel="alternate" hreflang="x-default" href="' + SITE + '/eventos">\n'
    + '<meta property="og:title" content="' + esc(titulo) + '">\n<meta property="og:description" content="' + esc(desc) + '">\n'
    + '<meta property="og:image" content="' + SITE + '/og-share.jpg">\n<meta property="og:url" content="' + canon + '">\n<meta property="og:type" content="website">\n'
    + '<meta name="twitter:card" content="summary_large_image">\n<meta name="theme-color" content="#FBF5EA">\n<link rel="icon" href="/miami-magic-icon-192.png">\n'
    + '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
    + '<link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700&family=Playfair+Display:ital,wght@0,700;0,900;1,600;1,700&display=swap" rel="stylesheet">\n'
    + '<style>' + css + CSS_EXTRA + '</style>\n'
    + '<script type="application/ld+json">' + JSON.stringify({ '@context': 'https://schema.org', '@type': 'ItemList', name: titulo, itemListElement: ld }).replace(/</g, '\\u003c') + '</script>\n'
    + '</head>\n<body>\n<header class="top"><div class="wrap">\n'
    + '  <a class="brand" href="/"><img src="/miami-magic-icon-192.png" alt=""><b>Miami Magic</b></a>\n'
    + '  <div class="tools"><a class="lang" href="' + (en ? '/eventos' : '/events') + '" hreflang="' + (en ? 'es' : 'en') + '" aria-label="' + (en ? 'Ver en español' : 'See in English') + '">' + (en ? 'ES' : 'EN') + '</a></div>\n'
    + '</div></header>\n<main class="wrap">\n  <section class="hero">\n'
    + '    <div class="kick">' + esc(kick) + '</div>\n'
    + '    <h1>' + T('Eventos de<br><em>esta semana</em>', 'Events<br><em>this week</em>') + '</h1>\n'
    + '    <p class="sub">' + T('Lo que pasa en Miami y los Cayos en los próximos siete días, con fecha, lugar y horario. Cada evento abre su ficha en la app.', 'What is on in Miami and the Florida Keys over the next seven days, with dates, venues and times. Each event opens its card in the app.') + '</p>\n'
    + '  </section>\n'
    + (lista.length ? '' : '  <p class="empty">' + T('Pronto, la cartelera de la semana.', 'This week\'s lineup, coming soon.') + '</p>\n')
    + (mia.length ? '  <div class="sec">MIAMI</div>\n  <section class="list">' + mia.map(card).join('') + '</section>\n' : '')
    + (kys.length ? '  <div class="keyshead"><span class="mm">MM 0–106</span><div><div class="kk">' + T('Y EN LOS CAYOS', 'AND IN THE KEYS') + '</div><div class="kt">' + T('De Key Largo a Key West', 'From Key Largo to Key West') + '</div></div></div>\n  <section class="list">' + kys.map(card).join('') + '</section>\n' : '')
    + '  <p class="nota">' + T('Los horarios y precios pueden cambiar: confírmalos en la ficha de cada evento. Más noticias de la ciudad en ', 'Times and prices can change: confirm them on each event\'s card. More city news at ') + '<a href="' + (en ? '/news' : '/noticias') + '">Miami Magic News</a>.</p>\n'
    + '  <footer class="foot"><b>Miami Magic</b> · miamimagicapp.com<i>' + T('Lo que mueve a Miami y los Cayos.', 'What moves Miami and the Keys.') + '</i></footer>\n'
    + '</main>\n</body>\n</html>\n';

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=3600');
  res.status(200).send(html);
}
