// Versión liviana de noticias.json para el Home de la app.
// El Home solo necesita títulos, etiquetas y fotos; el cuerpo, los puntos de
// "Lo que te toca" y las fuentes se quedan en noticias.json (que sigue siendo
// la única fuente: aquí no se escribe nada a mano).
// Pasa de ~450 KB comprimidos a ~65 KB, y Vercel la guarda en caché 1 minuto.
const DROP_NOTA = ['fuentes', 'galeria'];
const DROP_TEXTO = ['cuerpo', 'toca'];

function limpiaTexto(o) {
  if (!o || typeof o !== 'object') return;
  DROP_TEXTO.forEach(function (k) { delete o[k]; });
}

export default async function handler(req, res) {
  const base = 'https://' + (req.headers['x-forwarded-host'] || req.headers.host || 'www.miamimagicapp.com');
  res.setHeader('Access-Control-Allow-Origin', '*');
  try {
    const r = await fetch(base + '/noticias.json?t=' + Date.now());
    if (!r.ok) throw new Error('json ' + r.status);
    const j = await r.json();
    (j.notas || []).forEach(function (n) {
      DROP_NOTA.forEach(function (k) { delete n[k]; });
      limpiaTexto(n.es); limpiaTexto(n.en);
      (n.versiones || []).forEach(function (p) { limpiaTexto(p.es); limpiaTexto(p.en); });
    });
    delete j._como_usar;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=600');
    res.status(200).send(JSON.stringify(j));
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(502).json({ error: 'lite' });
  }
}
