// Una página por lugar, hecha en el servidor para que Google la lea completa:
//   /lugar/<slug> (español) · /place/<slug> (inglés) · /lugares y /places (el índice)
// Los datos salen de lugares.json (generado desde la app con herramientas/gen_lugares.py) y las
// correcciones de sitios.json se aplican encima al momento: un horario corregido allí cambia aquí solo.
const SITE = 'https://www.miamimagicapp.com';

const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
function foto(f, w) {
  f = String(f || '');
  if (!f) return '/og-share.jpg';
  if (/images\.unsplash\.com/.test(f)) return f.replace(/([?&])w=\d+/, '$1w=' + (w || 1200));
  return /^https?:/.test(f) ? f : '/' + f.replace(/^\/+/, '');
}
const abs = u => (/^https?:/.test(u) ? u : SITE + u);
function corto(s, n) {
  s = String(s || '').replace(/\s+/g, ' ').trim();
  if (s.length <= n) return s;
  const c = s.slice(0, n);
  return c.slice(0, Math.max(c.lastIndexOf(' '), n - 24)).replace(/[,;:·\-–\s]+$/, '') + '…';
}
function override(sitios, id) {
  if (!sitios) return null;
  for (const k of Object.keys(sitios)) {
    if (k.charAt(0) === '_') continue;
    const sec = sitios[k];
    if (sec && typeof sec === 'object' && !Array.isArray(sec) && sec[id] && typeof sec[id] === 'object') return sec[id];
  }
  return null;
}
function aplica(e, o) {
  if (!o) return e;
  e = JSON.parse(JSON.stringify(e));
  const par = (campo, en, es) => { if (o[en] || o[es]) { e[campo] = e[campo] || {}; if (o[en]) { e[campo].en = o[en]; if (!o[es] && !e[campo].es) e[campo].es = o[en]; } if (o[es]) e[campo].es = o[es]; } };
  par('n', 'name', 'name_es'); par('d', 'desc', 'desc_es'); par('hrs', 'hrs', 'hrs_es'); par('note', 'pnote', 'pnote_es'); par('price', 'price', 'price_es');
  if (o.addr) e.addr = o.addr;
  if (o.link && /^https?:/.test(o.link) && !/google\.com\/maps/.test(o.link)) e.web = o.link;
  if (o.photo) e.f = o.photo; else if (Array.isArray(o.photos) && o.photos[0] && !e.f) e.f = o.photos[0];
  if (o.ilus) e.ilus = true;
  if (o.active === false) e._off = true;
  return e;
}
function km(a, b) {
  const R = 6371, r = x => x * Math.PI / 180, dLa = r(b[0] - a[0]), dLo = r(b[1] - a[1]);
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(r(a[0])) * Math.cos(r(b[0])) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

const TIPO_LD = { rest: 'Restaurant', hotel: 'Hotel', night: 'BarOrPub', beach: 'Beach', park: 'Park', kids: 'TouristAttraction', museum: 'Museum', theater: 'PerformingArtsTheater', cine: 'MovieTheater', place: 'TouristAttraction', shop: 'ShoppingCenter', coffee: 'CafeOrCoffeeShop', daytrip: 'TouristAttraction', gallery: 'ArtGallery', stadium: 'StadiumOrArena', keys: 'TouristAttraction' };

const I = {
  pin: '<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.4"/>',
  reloj: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  precio: '<path d="M3.5 12.5V5.5a2 2 0 0 1 2-2h7l8 8-9 9z"/><circle cx="8" cy="8" r="1.3"/>',
  web: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.6 2.4 2.6 14.600 0 17M12 3.5c-2.600 2.4-2.600 14.600 0 17"/>',
  tel: '<path d="M6.500 3.500h3l1.500 4-2 1.500a11 11 0 0 0 6 6l1.500-2 4 1.500v3a2 2 0 0 1-2 2A16 16 0 0 1 4.500 5.500a2 2 0 0 1 2-2z"/>',
  milla: '<path d="M12 3.500l7 3v5.500c0 4.300-3 7.300-7 8.500-4-1.200-7-4.200-7-8.500V6.500z"/>'
};
const ico = k => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.700" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I[k] + '</svg>';

const CSS = `
:root{--bg:#FFFDF9;--paper:#FFF8EF;--card:#FFF2E2;--ink:#0E1B30;--ink2:#2B3A52;--mut:#4A5568;--line:rgba(14,27,48,.11);--coral:#FF4D35;--coral-d:#C93A25;--gold:#A8761A;--gold-l:#FFC24D;--keys:#10563C;--pf:'Playfair Display',Georgia,serif;--bb:'Bebas Neue',Impact,sans-serif;--dm:'DM Sans',system-ui,-apple-system,sans-serif}
*{box-sizing:border-box;margin:0;padding:0}html{-webkit-text-size-adjust:100%}
body{background:var(--bg);color:var(--ink);font-family:var(--dm);font-size:17px;line-height:1.55}
a{color:inherit;text-decoration:none}img{display:block;max-width:100%}
.w{max-width:1160px;margin:0 auto;padding:0 22px}
.top{position:sticky;top:0;z-index:20;background:rgba(255,253,249,.94);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);border-bottom:1px solid var(--line)}
.top .w{display:flex;align-items:center;justify-content:space-between;gap:12px;height:62px}
.brand{display:flex;align-items:center;gap:11px;min-width:0}
.brand img{width:38px;height:38px;border-radius:10px;flex:none}
.brand b{font-family:var(--pf);font-weight:900;font-size:22px;letter-spacing:-.01em;line-height:1;display:block;white-space:nowrap}
.brand i{display:block;font-family:var(--pf);font-style:italic;font-weight:700;font-size:13px;color:var(--ink2);margin-top:3px;white-space:nowrap}
.brand i em{color:var(--coral-d);font-style:italic}.brand i u{color:var(--keys);text-decoration:none}
.tools{display:flex;align-items:center;gap:14px;flex:none}
.tools .app{font-family:var(--bb);font-size:15.500px;letter-spacing:.14em;color:var(--coral-d);border-bottom:2px solid currentColor;padding-bottom:1px}
.lng{display:inline-flex;border:1px solid var(--line);border-radius:999px;padding:2px;background:#fff}
.lng a,.lng span{font-weight:700;font-size:13px;letter-spacing:.05em;min-width:36px;height:30px;display:inline-flex;align-items:center;justify-content:center;border-radius:999px}
.lng span{background:var(--coral-d);color:#fff}
.crumb{font-family:var(--bb);font-size:14.500px;letter-spacing:.16em;color:var(--mut);padding:16px 0 12px;display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.crumb a{color:var(--ink2);border-bottom:1px solid rgba(14,27,48,.25)}.crumb s{text-decoration:none;color:var(--gold)}
.hero{position:relative;overflow:hidden;border-radius:22px;background:#0E1B30;height:min(64vh,560px);min-height:360px}
.hero img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.hero::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,16,32,.06) 30%,rgba(8,16,32,.52) 62%,rgba(8,16,32,.9) 100%)}
.hero .ilus{position:absolute;left:14px;top:14px;z-index:2;font:700 11.5px var(--dm);letter-spacing:.1em;text-transform:uppercase;color:#fff;background:rgba(8,23,46,.6);padding:5px 9px;border-radius:4px}
.hero .tx{position:absolute;left:0;right:0;bottom:0;z-index:2;padding:30px 34px 30px;color:#fff}
.kick{font-family:var(--bb);font-size:17px;letter-spacing:.24em;color:var(--gold-l);display:flex;align-items:center;gap:12px}
.kick::before{content:"";width:34px;height:3px;border-radius:2px;background:var(--gold-l)}
.kick.ky{color:#9FE3C4}.kick.ky::before{background:#9FE3C4}
h1{font-family:var(--pf);font-weight:900;font-size:clamp(34px,6.200vw,66px);line-height:1.02;letter-spacing:-.015em;margin-top:10px;text-shadow:0 2px 22px rgba(0,0,0,.4);text-wrap:balance}
.zona{margin-top:12px;font-size:16px;font-weight:500;display:flex;align-items:center;gap:8px;color:rgba(255,255,255,.94)}
.zona svg{width:18px;height:18px;flex:none}
.grid{display:grid;grid-template-columns:minmax(0,1fr) 372px;gap:52px;padding:40px 0 10px;align-items:start}
.lead{font-family:var(--pf);font-style:italic;font-weight:700;font-size:25px;line-height:1.32;color:var(--ink);text-wrap:pretty}
.body{margin-top:16px;font-size:18px;line-height:1.68;color:var(--ink2)}
.box{margin-top:26px;background:var(--card);border-left:4px solid var(--gold-l);border-radius:0 16px 16px 0;padding:18px 22px 20px}
.box h2{font-family:var(--bb);font-weight:400;font-size:16px;letter-spacing:.2em;color:var(--coral-d)}
.box p{margin-top:6px;font-size:17px;line-height:1.6;color:var(--ink)}
.box.tip{background:#fff;border:1px solid var(--line);border-left:4px solid var(--coral)}
.tags{display:flex;flex-wrap:wrap;gap:8px;margin-top:24px}
.tags span{font-size:13.500px;font-weight:500;letter-spacing:.02em;border:1px solid rgba(14,27,48,.2);border-radius:999px;padding:5px 12px;color:var(--ink2);background:#fff}
.data{background:var(--paper);border:1px solid var(--line);border-radius:20px;padding:8px 22px 14px;position:sticky;top:84px}
.data h2{font-family:var(--bb);font-weight:400;font-size:16px;letter-spacing:.22em;color:var(--mut);padding:14px 0 6px}
.row{display:flex;gap:14px;padding:14px 0;border-top:1px solid var(--line);align-items:flex-start}
.row svg{width:21px;height:21px;color:var(--coral-d);flex:none;margin-top:2px}
.row small{display:block;font-family:var(--bb);font-size:14px;letter-spacing:.18em;color:var(--mut);line-height:1.2}
.row b{display:block;font-weight:500;font-size:16.500px;line-height:1.42;color:var(--ink);margin-top:3px;overflow-wrap:anywhere}
a.row:hover b{color:var(--coral-d)}.row b i{font-style:normal;color:var(--coral-d);margin-left:4px}
.row .num{color:var(--gold);font-weight:700}
.abre{display:flex;align-items:center;justify-content:space-between;gap:12px;margin-top:6px;padding:16px 0 4px;border-top:1px solid var(--line);font-family:var(--bb);font-size:17px;letter-spacing:.14em;color:var(--coral-d)}
.abre span:last-child{font-family:var(--dm);font-size:20px}
.sh{display:flex;align-items:baseline;justify-content:space-between;gap:14px;margin:52px 0 18px;border-bottom:1px solid var(--line);padding-bottom:12px}
.sh h2{font-family:var(--pf);font-weight:900;font-style:italic;font-size:30px;letter-spacing:-.01em}
.sh h2::after{content:".";color:var(--coral)}
.sh a{font-family:var(--bb);font-size:15.500px;letter-spacing:.16em;color:var(--coral-d);white-space:nowrap;border-bottom:2px solid currentColor}
.gal{display:flex;gap:14px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:10px;scrollbar-width:thin}
.gal img{flex:none;width:min(78vw,430px);aspect-ratio:4/3;object-fit:cover;border-radius:16px;scroll-snap-align:start;background:var(--card)}
.cards{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:20px}
.c{display:block}
.c .ph{position:relative;aspect-ratio:4/3;border-radius:16px;overflow:hidden;background:var(--card)}
.c .ph img{width:100%;height:100%;object-fit:cover;transition:transform .5s ease}
.c:hover .ph img{transform:scale(1.045)}
.c small{display:block;font-family:var(--bb);font-size:14px;letter-spacing:.18em;color:var(--coral-d);margin-top:11px;line-height:1.2}
.c small.ky{color:var(--keys)}
.c b{display:block;font-family:var(--pf);font-weight:700;font-size:19px;line-height:1.2;margin-top:3px}
.c span{display:block;font-size:14.500px;color:var(--mut);margin-top:3px;line-height:1.35}
.foot{margin-top:70px;background:#0E1B30;color:#fff;padding:38px 0 44px}
.foot .w{display:flex;flex-wrap:wrap;gap:22px 40px;align-items:flex-end;justify-content:space-between}
.foot b{font-family:var(--pf);font-weight:900;font-size:24px;display:block}
.foot i{font-family:var(--pf);font-style:italic;color:#FFD9A0;font-size:16px}
.foot nav{display:flex;flex-wrap:wrap;gap:8px 22px}
.foot nav a{font-family:var(--bb);font-size:15.500px;letter-spacing:.16em;color:rgba(255,255,255,.86);border-bottom:1px solid rgba(255,255,255,.3)}
.foot p{flex:1 0 100%;font-size:13.500px;color:rgba(255,255,255,.62)}
/* índice */
.hh{padding:34px 0 8px}.hh .kick{color:var(--coral-d)}.hh .kick::before{background:var(--gold-l)}
.hh h1{color:var(--ink);text-shadow:none;font-size:clamp(40px,7vw,76px)}.hh h1 em{color:var(--coral);font-style:italic}
.hh p{margin-top:14px;font-size:18px;color:var(--ink2);max-width:640px}.hh p b{color:var(--gold)}
.nav{position:sticky;top:62px;z-index:15;background:rgba(255,253,249,.96);border-bottom:1px solid var(--line);margin-top:22px}
.nav .w{display:flex;gap:8px;overflow-x:auto;padding-top:11px;padding-bottom:11px;scrollbar-width:none}.nav .w::-webkit-scrollbar{display:none}
.nav a{flex:none;font-family:var(--bb);font-size:15.500px;letter-spacing:.14em;border:1px solid rgba(14,27,48,.18);border-radius:999px;padding:7px 14px 5px;background:#fff;color:var(--ink)}
.nav a u{text-decoration:none;color:var(--gold);font-family:var(--dm);font-weight:700;font-size:13px;letter-spacing:0;margin-left:6px}
.nav a.ky{border-color:var(--keys);color:var(--keys)}
section[id]{scroll-margin-top:128px}
@media(max-width:960px){.grid{grid-template-columns:1fr;gap:30px;padding-top:28px}.data{position:static}.cards{grid-template-columns:repeat(2,minmax(0,1fr));gap:22px 14px}}
@media(max-width:640px){.w{padding:0 18px}.brand{gap:9px}.brand img{width:34px;height:34px}.brand i{display:none}.brand b{font-size:19px}.tools{gap:10px}.tools .app{font-size:14.500px;letter-spacing:.1em}.lng a,.lng span{min-width:32px}.hero{border-radius:0;margin:0 -18px;height:min(66vh,520px)}.hero .tx{padding:22px 20px 24px}.kick{font-size:15.500px}.lead{font-size:22px}.body{font-size:17.500px}.sh h2{font-size:26px}.c b{font-size:17px}.crumb{font-size:13.500px;padding:13px 0 11px}.foot{margin-top:54px}}
`;

function pagina(o) {
  return '<!DOCTYPE html>\n<html lang="' + o.L + '">\n<head>\n<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">\n'
    + '<title>' + esc(o.title) + '</title>\n<meta name="description" content="' + esc(o.desc) + '">\n'
    + '<link rel="canonical" href="' + SITE + o.canon + '">\n<link rel="alternate" hreflang="es" href="' + SITE + o.es + '">\n<link rel="alternate" hreflang="en" href="' + SITE + o.en + '">\n<link rel="alternate" hreflang="x-default" href="' + SITE + o.es + '">\n'
    + '<meta property="og:type" content="website">\n<meta property="og:site_name" content="Miami Magic">\n<meta property="og:title" content="' + esc(o.title) + '">\n<meta property="og:description" content="' + esc(o.desc) + '">\n<meta property="og:image" content="' + esc(abs(o.img)) + '">\n<meta property="og:url" content="' + SITE + o.canon + '">\n<meta name="twitter:card" content="summary_large_image">\n'
    + '<meta name="theme-color" content="#FFFDF9">\n<link rel="icon" href="/miami-magic-icon-192.png">\n<link rel="apple-touch-icon" href="/miami-magic-icon-180.png">\n'
    + '<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
    + '<link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,700&family=Playfair+Display:ital,wght@0,700;0,900;1,700;1,900&display=swap" rel="stylesheet">\n'
    + '<style>' + CSS + '</style>\n'
    + o.ld.map(j => '<script type="application/ld+json">' + JSON.stringify(j).replace(/</g, '\\u003c') + '</script>').join('\n') + '\n</head>\n<body>\n'
    + '<header class="top"><div class="w"><a class="brand" href="/"><img src="/miami-magic-icon-192.png" alt="Miami Magic"><span><b>Miami Magic</b><i>' + (o.L === 'en' ? 'What moves <em>Miami</em> and <u>the Keys</u>.' : 'Lo que mueve a <em>Miami</em> y <u>los Cayos</u>.') + '</i></span></a>'
    + '<div class="tools"><a class="app" href="' + esc(o.app) + '">' + (o.L === 'en' ? 'OPEN THE APP' : 'ABRIR LA APP') + '</a><span class="lng">' + (o.L === 'en' ? '<a href="' + o.es + '" hreflang="es" aria-label="Ver en español">ES</a><span>EN</span>' : '<span>ES</span><a href="' + o.en + '" hreflang="en" aria-label="See in English">EN</a>') + '</span></div></div></header>\n'
    + o.body
    + '\n<footer class="foot"><div class="w"><div><b>Miami Magic</b><i>' + (o.L === 'en' ? 'What moves Miami and the Keys.' : 'Lo que mueve a Miami y los Cayos.') + '</i></div><nav>'
    + '<a href="/">' + (o.L === 'en' ? 'THE APP' : 'LA APP') + '</a><a href="' + (o.L === 'en' ? '/places' : '/lugares') + '">' + (o.L === 'en' ? 'ALL PLACES' : 'TODOS LOS LUGARES') + '</a><a href="' + (o.L === 'en' ? '/events' : '/eventos') + '">' + (o.L === 'en' ? 'EVENTS THIS WEEK' : 'EVENTOS DE LA SEMANA') + '</a><a href="' + (o.L === 'en' ? '/news' : '/noticias') + '">MIAMI MAGIC NEWS</a></nav>'
    + '<p>© 2026 Miami Magic · YY Entertainment · contacto@miamimagicapp.com · ' + (o.L === 'en' ? 'Hours and prices can change: confirm them on the official site before you go.' : 'Los horarios y precios pueden cambiar: confírmalos en el sitio oficial antes de ir.') + '</p></div></footer>\n</body>\n</html>\n';
}

export default async function handler(req, res) {
  const q = req.query || {};
  const en = q.lang === 'en', L = en ? 'en' : 'es';
  const slug = String(q.slug || '').toLowerCase().replace(/[^a-z0-9\-]/g, '').slice(0, 90);
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || 'www.miamimagicapp.com');
  const base = (/^(127\.|localhost)/.test(host) ? 'http://' : 'https://') + host;
  const T = (es, e2) => (en ? e2 : es);
  const P = (o) => (o ? (en ? (o.en || o.es) : (o.es || o.en)) : '') || '';
  const hub = en ? '/places' : '/lugares';
  const url = e => (en ? '/place/' : '/lugar/') + e.slug;
  try {
    const [data, sitios] = await Promise.all([
      fetch(base + '/lugares.json').then(r => { if (!r.ok) throw new Error('lugares ' + r.status); return r.json(); }),
      fetch(base + '/sitios.json').then(r => (r.ok ? r.json() : null)).catch(() => null)
    ]);
    const todos = (data.lugares || []).map(e => aplica(e, override(sitios, e.id))).filter(e => !e._off);
    const secs = data.secciones || [];
    const secN = k => { const s = secs.find(x => x.k === k); return s ? (en ? s.en : s.es) : ''; };
    const kick = e => P(e.k) || secN(e.sec);
    const donde = e => (e.keys ? [e.town, e.mm ? T('milla ', 'mile marker ') + e.mm : ''].filter(Boolean).join(' · ') : (e.addr || '').split(',').slice(-1)[0].trim());
    const tarjeta = e => '<a class="c" href="' + url(e) + '"><span class="ph"><img src="' + esc(foto(e.f, 640)) + '" alt="' + esc(P(e.n)) + '" loading="lazy" decoding="async"></span><small' + (e.keys ? ' class="ky"' : '') + '>' + esc(kick(e).toUpperCase()) + '</small><b>' + esc(P(e.n)) + '</b><span>' + esc(donde(e)) + '</span></a>';

    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=900, stale-while-revalidate=86400');

    // ── Índice ──
    if (!slug) {
      const grupos = secs.map(s => ({ s, l: todos.filter(e => e.sec === s.k) })).filter(g => g.l.length);
      const ic = grupos.findIndex(g => g.s.k === 'cayos'); if (ic > 1) grupos.splice(1, 0, grupos.splice(ic, 1)[0]); // Miami y los Cayos, a la par
      const body = '<main><div class="w"><section class="hh"><div class="kick">' + T('MIAMI Y LOS CAYOS', 'MIAMI AND THE KEYS') + '</div><h1>' + T('Todos los <em>lugares</em>', 'Every <em>place</em>') + '</h1><p>'
        + T('<b>' + todos.length + '</b> lugares de Miami y los Cayos, cada uno con su dirección, su horario y lo que conviene saber antes de ir.', '<b>' + todos.length + '</b> places across Miami and the Florida Keys, each with its address, hours and what to know before you go.') + '</p></section></div>'
        + '<nav class="nav" aria-label="' + T('Secciones', 'Sections') + '"><div class="w">' + grupos.map(g => '<a href="#' + g.s.k + '"' + (g.s.k === 'cayos' ? ' class="ky"' : '') + '>' + esc((en ? g.s.en : g.s.es).toUpperCase()) + '<u>' + g.l.length + '</u></a>').join('') + '</div></nav><div class="w">'
        + grupos.map(g => '<section id="' + g.s.k + '"><div class="sh"><h2>' + esc(en ? g.s.en : g.s.es) + '</h2></div><div class="cards">' + g.l.map(tarjeta).join('') + '</div></section>').join('')
        + '</div></main>';
      const title = T('Lugares de Miami y los Cayos · Miami Magic', 'Places in Miami and the Florida Keys · Miami Magic');
      const desc = T('Restaurantes, hoteles, playas, parques, museos y más en Miami y los Cayos de Florida, con dirección, horario y lo que conviene saber antes de ir.', 'Restaurants, hotels, beaches, parks, museums and more in Miami and the Florida Keys, with addresses, hours and what to know before you go.');
      const ld = [{ '@context': 'https://schema.org', '@type': 'CollectionPage', name: title, description: desc, url: SITE + hub }];
      return res.status(200).send(pagina({ L, title, desc, canon: hub, es: '/lugares', en: '/places', img: '/og-share.jpg', app: '/', ld, body }));
    }

    // ── Un lugar ──
    const e = todos.find(x => x.slug === slug);
    if (!e) { res.setHeader('Cache-Control', 'no-store'); res.writeHead(302, { Location: hub }); return res.end(); }
    const nombre = P(e.n), k = kick(e), d = P(e.d), img = foto(e.f, 1400);
    const m = d.match(/^(.{40,220}?[.!?])\s+(.+)$/s);
    const lead = m ? m[1] : d, resto = m ? m[2] : '';
    const mapa = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(e.n.en + ' ' + (e.addr || e.town || ''));
    const dom = e.web ? e.web.replace(/^https?:\/\/(www\.)?/, '').split(/[/?#]/)[0] : '';
    const app = '/?item=' + encodeURIComponent(e.id) + '&type=' + encodeURIComponent(e.keys ? 'keys' : e.type);
    const filas = []
      .concat(e.addr ? ['<a class="row" href="' + esc(mapa) + '" target="_blank" rel="noopener">' + ico('pin') + '<span><small>' + T('DIRECCIÓN', 'ADDRESS') + '</small><b>' + esc(e.addr) + '<i>↗</i></b></span></a>'] : [])
      .concat(e.keys && e.mm ? ['<div class="row">' + ico('milla') + '<span><small>' + T('EN LA OVERSEAS HIGHWAY', 'ON THE OVERSEAS HIGHWAY') + '</small><b>' + esc(e.town || '') + ' · ' + T('milla ', 'mile marker ') + '<span class="num">' + esc(e.mm) + '</span></b></span></div>'] : [])
      .concat(P(e.hrs) ? ['<div class="row">' + ico('reloj') + '<span><small>' + T('HORARIO', 'HOURS') + '</small><b>' + esc(P(e.hrs)) + '</b></span></div>'] : [])
      .concat(P(e.price) && !/enlace|link|sitio oficial|official site/i.test(P(e.price)) ? ['<div class="row">' + ico('precio') + '<span><small>' + T('PRECIO', 'PRICE') + '</small><b><span class="num">' + esc(P(e.price)) + '</span></b></span></div>'] : [])
      .concat(e.phone ? ['<a class="row" href="tel:' + esc(e.phone.replace(/[^+\d]/g, '')) + '">' + ico('tel') + '<span><small>' + T('TELÉFONO', 'PHONE') + '</small><b>' + esc(e.phone) + '</b></span></a>'] : [])
      .concat(e.web ? ['<a class="row" href="' + esc(e.web) + '" target="_blank" rel="noopener">' + ico('web') + '<span><small>' + T('SITIO WEB', 'WEBSITE') + '</small><b>' + esc(dom) + '<i>↗</i></b></span></a>'] : []);
    // Parecidos: misma sección; primero los más cercanos cuando hay coordenadas
    let rel = todos.filter(x => x.sec === e.sec && x.id !== e.id);
    if (e.ll) rel = rel.map(x => [x.ll ? km(e.ll, x.ll) : 9999, x]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
    else { const i = todos.filter(x => x.sec === e.sec).findIndex(x => x.id === e.id); rel = rel.slice(i).concat(rel.slice(0, i)); }
    rel = rel.slice(0, 4);
    const body = '<main class="w">'
      + '<nav class="crumb" aria-label="' + T('Ruta', 'Breadcrumb') + '"><a href="/">MIAMI MAGIC</a><s>›</s><a href="' + hub + '">' + T('LUGARES', 'PLACES') + '</a><s>›</s><a href="' + hub + '#' + e.sec + '">' + esc(secN(e.sec).toUpperCase()) + '</a></nav>'
      + '<section class="hero"><img src="' + esc(img) + '" alt="' + esc(e.ilus ? T('Foto ilustrativa', 'Illustrative photo') + ' · ' + k : nombre) + '" fetchpriority="high">' + (e.ilus ? '<span class="ilus">' + T('Foto ilustrativa', 'Illustrative photo') + '</span>' : '') + '<div class="tx"><div class="kick' + (e.keys ? ' ky' : '') + '">' + esc(k.toUpperCase()) + '</div><h1>' + esc(nombre) + '</h1>'
      + (donde(e) ? '<div class="zona">' + ico('pin') + '<span>' + esc(donde(e)) + '</span></div>' : '') + '</div></section>'
      + '<div class="grid"><article><p class="lead">' + esc(lead) + '</p>' + (resto ? '<p class="body">' + esc(resto) + '</p>' : '')
      + (P(e.note) ? '<div class="box"><h2>' + T('LO QUE CONVIENE SABER', 'GOOD TO KNOW') + '</h2><p>' + esc(P(e.note)) + '</p></div>' : '')
      + (P(e.tip) ? '<div class="box tip"><h2>' + T('EL DATO', 'THE TIP') + '</h2><p>' + esc(P(e.tip)) + '</p></div>' : '')
      + (e.tags && e.tags.length ? '<div class="tags">' + e.tags.map(t => '<span>' + esc(t) + '</span>').join('') + '</div>' : '')
      + '</article><aside class="data"><h2>' + T('PARA IR', 'PLAN YOUR VISIT') + '</h2>' + filas.join('')
      + '<a class="abre" href="' + esc(app) + '"><span>' + T('VER LA FICHA EN LA APP', 'OPEN THE CARD IN THE APP') + '</span><span>→</span></a></aside></div>'
      + (e.g && e.g.length ? '<div class="sh"><h2>' + T('En fotos', 'In photos') + '</h2></div><div class="gal">' + e.g.map((g, i) => '<img src="' + esc(foto(g, 900)) + '" alt="' + esc(nombre + ' · ' + T('foto ', 'photo ') + (i + 2)) + '" loading="lazy" decoding="async">').join('') + '</div>' : '')
      + (rel.length ? '<div class="sh"><h2>' + esc(e.ll ? T('Cerca de aquí', 'Nearby') : T('También en ', 'More in ') + secN(e.sec)) + '</h2><a href="' + hub + '#' + e.sec + '">' + T('VER TODOS →', 'SEE ALL →') + '</a></div><div class="cards">' + rel.map(tarjeta).join('') + '</div>' : '')
      + '</main>';
    const title = corto(nombre + ' · ' + k + (donde(e) && !e.keys ? T(' en ', ' in ') + donde(e) : (e.town ? ' · ' + e.town : '')), 58) + ' · Miami Magic';
    const desc = corto(d, 158);
    const lugar = { '@context': 'https://schema.org', '@type': TIPO_LD[e.type] || 'TouristAttraction', name: nombre, description: d, image: abs(img), url: SITE + url(e) };
    if (e.ilus) delete lugar.image; // una foto ilustrativa no se le presenta a Google como la foto del lugar
    if (e.addr || e.town) lugar.address = { '@type': 'PostalAddress', streetAddress: e.addr || undefined, addressLocality: e.town || (e.keys ? 'Florida Keys' : 'Miami'), addressRegion: 'FL', addressCountry: 'US' };
    if (e.ll) lugar.geo = { '@type': 'GeoCoordinates', latitude: e.ll[0], longitude: e.ll[1] };
    if (e.web) lugar.sameAs = e.web;
    if (e.phone) lugar.telephone = e.phone;
    if (/^\$+$/.test(P(e.price)) && /Restaurant|Cafe|Bar|Hotel/.test(lugar['@type'])) lugar.priceRange = P(e.price);
    const migas = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Miami Magic', item: SITE + '/' },
      { '@type': 'ListItem', position: 2, name: T('Lugares', 'Places'), item: SITE + hub },
      { '@type': 'ListItem', position: 3, name: secN(e.sec), item: SITE + hub + '#' + e.sec },
      { '@type': 'ListItem', position: 4, name: nombre, item: SITE + url(e) }] };
    return res.status(200).send(pagina({ L, title, desc, canon: url(e), es: '/lugar/' + e.slug, en: '/place/' + e.slug, img, app, ld: [lugar, migas], body }));
  } catch (err) {
    res.setHeader('Cache-Control', 'no-store');
    res.writeHead(302, { Location: '/' });
    res.end();
  }
}
