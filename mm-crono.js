/* Miami Magic News · Cronología de cobertura (pieza reutilizable)
   ---------------------------------------------------------------
   Se enciende desde noticias.json, sin tocar código:

   "cobertura": {
     "tema":   "cuba",                       // el 'tema' que llevan las notas de la cobertura
     "desde":  "2026-12-28",                 // primer día
     "hasta":  "2027-01-05",                 // (opcional) día de cierre: sale de la portada y queda de archivo al pie de sus notas
     "nombre": {"es":"Cuba","en":"Cuba"},    // (opcional) si falta, usa la etiqueta de la nota más reciente
     "ritmo":  "hora",                       // (opcional) "hora" = hora a hora · "dia" = día a día
     "color":  "miami",                      // (opcional) "miami" = coral · "cayos" = verde
     "recogida": true                        // (opcional) portada recogida: solo la nota más reciente; debajo va Lo último
   }

   Para guardar coberturas anteriores, 'cobertura' puede ser una lista: [ {la actual}, {una cerrada, con "hasta"} ].
   Cada nota entra sola en la cronología por su 'tema' y su fecha. Orden: 'hecho' (hora en que pasó) o, si falta, 'publicada'.
   'hecho_txt': {"es":"Noche","en":"Evening"} sustituye la hora por un texto.

   Tres vistas, un solo diseño:
     MMCrono.portada(o)  columna de la portada de News
     MMCrono.franja(o)   franja fina dentro de la nota
     MMCrono.pie(o)      cronología completa al pie de la nota
*/
(function(){
'use strict';
var CSS=''
+'.mmcr{--cra:var(--coral,#FF4D35);--crd:var(--coral-d,#C93A25);--crg:#8A6420;--crl:rgba(14,27,48,.12);color:var(--ink,#0E1B30);text-align:left}'
+'.mmcr.ky{--cra:#1E8A63;--crd:var(--keys,#10563C)}'
/* cabecera */
+'.mmcr-h{position:relative;padding:0 0 15px;margin:0 0 16px}'
+'.mmcr-h:after{content:"";position:absolute;left:0;right:0;bottom:0;height:1px;background:linear-gradient(90deg,var(--cra) 0,var(--cra) 46px,rgba(201,150,60,.55) 46px,rgba(201,150,60,.12) 100%)}'
+'.mmcr-k{display:flex;align-items:center;justify-content:space-between;gap:12px;font-family:var(--bb,"Bebas Neue",sans-serif);font-size:14.5px;letter-spacing:.2em;line-height:1.2;color:var(--crg)}'
+'.mmcr-k span{display:inline-flex;align-items:center;gap:9px}'
+'.mmcr-k u{flex:none;width:7px;height:7px;border-radius:50%;background:var(--cra);text-decoration:none;box-shadow:0 0 0 0 rgba(255,77,53,.45);animation:mmcrp 2.4s ease-out infinite}'
+'.mmcr.fin .mmcr-k u{animation:none;background:var(--crg)}'
+'.mmcr-k em{font-style:normal;white-space:nowrap}.mmcr-k em strong{font-weight:400;color:var(--crd)}'
+'.mmcr-t{margin:9px 0 0;font-family:var(--pf,"Playfair Display",Georgia,serif);font-weight:900;font-size:29px;line-height:1.08;letter-spacing:-.005em;color:var(--ink,#0E1B30);text-transform:none}'
+'.mmcr-t em{font-style:italic;font-weight:700;color:var(--crd)}'
+'@keyframes mmcrp{0%{box-shadow:0 0 0 0 rgba(255,77,53,.45)}70%,100%{box-shadow:0 0 0 9px rgba(255,77,53,0)}}'
+'@media(prefers-reduced-motion:reduce){.mmcr-k u{animation:none}}'
/* lo último */
/* días y filas */
+'.mmcr-d{display:flex;align-items:center;gap:12px;margin:20px 0 4px;font-family:var(--bb,"Bebas Neue",sans-serif);font-size:15px;letter-spacing:.18em;line-height:1.2;color:var(--ink,#0E1B30)}'
+'.mmcr-d strong{font-weight:400;color:var(--crg)}'
+'.mmcr-d:after{content:"";flex:1;height:1px;background:var(--crl)}'
+'.mmcr-l{list-style:none;margin:0;padding:0;position:relative}'
+'.mmcr-l:before{content:"";position:absolute;left:var(--crx,82px);top:14px;bottom:14px;width:1px;background:var(--crl)}'
+'.mmcr-l li{margin:0;padding:0;list-style:none}'
+'.mmcr .mmcr-l a.mmcr-r,.mmcr .mmcr-l div.mmcr-r{display:grid!important;grid-template-columns:var(--crt,70px) minmax(0,1fr);gap:0 25px;align-items:baseline;position:relative;padding:9px 0!important;background:none!important;border:0;text-decoration:none;color:inherit}'
+'.mmcr-r:before{content:"";position:absolute;left:calc(var(--crx,82px) - 3px);top:17px;width:7px;height:7px;border-radius:50%;background:var(--bg,#FFFDF9);box-shadow:inset 0 0 0 1.5px var(--gold,#C9963C);transition:background .18s,box-shadow .18s}'
+'.mmcr-r time{font-family:var(--dm,"DM Sans",sans-serif);font-weight:700;font-size:14.5px;line-height:1.5;letter-spacing:0;font-variant-numeric:tabular-nums;color:var(--crg);text-align:right;white-space:nowrap}'
+'.mmcr-r time small{display:block;margin-top:-2px;font-family:var(--dm,"DM Sans",sans-serif);font-weight:400;font-style:italic;font-size:12.5px;letter-spacing:0;line-height:1.2;color:var(--crg);opacity:.7}'
+'.mmcr-r time.tx{font-family:var(--bb,"Bebas Neue",sans-serif);font-weight:400;font-size:15px;letter-spacing:.14em}'
+'.mmcr-r .mmcr-x{display:block;font-family:var(--pf,"Playfair Display",Georgia,serif);font-weight:700;font-size:16.5px;line-height:1.3;color:var(--ink,#0E1B30);transition:color .18s}'
+'.mmcr a:hover{text-decoration:none}'
+'.mmcr a.mmcr-r:hover .mmcr-x{color:var(--crd)}'
+'.mmcr a.mmcr-r:hover:before{background:var(--cra);box-shadow:inset 0 0 0 1.5px var(--cra)}'
+'.mmcr-r.on:before{background:var(--cra);box-shadow:inset 0 0 0 1.5px var(--cra),0 0 0 4px rgba(255,77,53,.16)}'
+'.mmcr-r.on .mmcr-x{font-weight:900}'
+'.mmcr-r .mmcr-y{display:block;margin-bottom:2px;font-family:var(--bb,"Bebas Neue",sans-serif);font-size:14px;letter-spacing:.18em;line-height:1.2;color:var(--crd)}'
/* pie de la columna */
/* vista completa, al pie de la nota */
+'.mmcr.por{padding-top:16px}'
/* última actualización, bajo el título */
+'.mmcr-a{display:flex;align-items:baseline;gap:8px;margin:9px 0 0;font-family:var(--bb,"Bebas Neue",sans-serif);font-size:14.5px;letter-spacing:.18em;line-height:1.2;color:var(--ink2,#2B3A52)}'
+'.mmcr-a time{font-family:var(--dm,"DM Sans",sans-serif);font-weight:700;font-size:14.5px;letter-spacing:0;font-variant-numeric:tabular-nums;color:var(--crg)}'
/* tarjeta con foto: lo más reciente que no está ya en la portada */
+'.mmcr a.mmcr-v{display:block!important;margin:0 0 4px;padding:0!important;border:0;background:none!important;text-decoration:none;color:inherit}'
+'.mmcr-v .mmcr-p{display:block;position:relative;aspect-ratio:16/9;border-radius:14px;overflow:hidden;background:#EADFCF}'
+'.mmcr-v .mmcr-p .ph{position:absolute;inset:0;border-radius:0;height:100%}'
+'.mmcr-v .mmcr-p img{width:100%;height:100%;object-fit:cover;transition:transform .9s cubic-bezier(.2,.7,.2,1)}'
+'.mmcr a.mmcr-v:hover .mmcr-p img{transform:scale(1.045)}'
+'.mmcr-v .mmcr-w{display:flex;align-items:baseline;flex-wrap:wrap;gap:3px 10px;margin-top:12px;font-family:var(--bb,"Bebas Neue",sans-serif);font-size:14.5px;letter-spacing:.18em;line-height:1.2;color:var(--crd)}'
+'.mmcr-v .mmcr-w time{font-family:var(--dm,"DM Sans",sans-serif);font-weight:700;font-size:14.5px;letter-spacing:0;font-variant-numeric:tabular-nums;color:var(--crg)}'
+'.mmcr-v .mmcr-x{display:block;margin-top:5px;font-family:var(--pf,"Playfair Display",Georgia,serif);font-weight:700;font-size:20px;line-height:1.22;color:var(--ink,#0E1B30);transition:color .18s}'
+'.mmcr a.mmcr-v:hover .mmcr-x{color:var(--crd)}'
/* el resto de la cronología se abre en el sitio */
+'.mmcr-g{display:grid;grid-template-rows:0fr;transition:grid-template-rows .5s cubic-bezier(.2,.7,.2,1)}'
+'.mmcr-g>div{overflow:hidden;min-height:0}'
+'.mmcr.ab .mmcr-g{grid-template-rows:1fr}'
/* en teléfono la portada enseña menos notas; el resto se abre con el mismo botón */
+'@media(max-width:820px){.mmcr.por:not(.ab) .mv{display:none}}'
+'.mmcr button.mmcr-m{display:flex;width:100%;align-items:center;justify-content:space-between;gap:12px;margin-top:14px;padding:13px 0 2px;border:0;border-top:1px solid var(--crl);background:none;cursor:pointer;font-family:var(--bb,"Bebas Neue",sans-serif);font-size:16px;letter-spacing:.16em;line-height:1.2;color:var(--crd);text-align:left}'
+'@media(min-width:821px){.mmcr button.mmcr-m.sm{display:none}}'
+'.mmcr button.mmcr-m svg{flex:none;width:16px;height:16px;transition:transform .35s}'
+'.mmcr.ab button.mmcr-m svg{transform:rotate(180deg)}'
+'.mmcr button.mmcr-m .c{display:none}.mmcr.ab button.mmcr-m .a{display:none}.mmcr.ab button.mmcr-m .c{display:inline}'
/* movimiento: la línea se dibuja y las notas entran una tras otra al llegar a la vista */
+'.mmcr.an .mmcr-l:before{transform:scaleY(0);transform-origin:top;transition:transform 1.1s cubic-bezier(.2,.7,.2,1) .15s}'
+'.mmcr.an .mmcr-r,.mmcr.an .mmcr-v,.mmcr.an .mmcr-d{opacity:0;transform:translateY(10px);transition:opacity .55s ease,transform .55s cubic-bezier(.2,.7,.2,1);transition-delay:calc(var(--i,0)*70ms + 80ms)}'
+'.mmcr.an .mmcr-r:before{transform:scale(0);transition:transform .4s cubic-bezier(.3,1.6,.5,1),background .18s,box-shadow .18s;transition-delay:calc(var(--i,0)*70ms + 260ms),0s,0s}'
+'.mmcr.an.in .mmcr-l:before{transform:scaleY(1)}'
+'.mmcr.an.in .mmcr-r,.mmcr.an.in .mmcr-v,.mmcr.an.in .mmcr-d{opacity:1;transform:none}'
+'.mmcr.an.in .mmcr-r:before{transform:scale(1)}'
+'.mmcr-r .mmcr-x{will-change:auto}'
+'@media(hover:hover){.mmcr a.mmcr-r>span{transition:transform .25s cubic-bezier(.2,.7,.2,1)}.mmcr a.mmcr-r:hover>span{transform:translateX(4px)}}'
+'@media(prefers-reduced-motion:reduce){.mmcr.an .mmcr-l:before,.mmcr.an .mmcr-r,.mmcr.an .mmcr-v,.mmcr.an .mmcr-d,.mmcr.an .mmcr-r:before{opacity:1;transform:none;transition:none}.mmcr-g{transition:none}}'
+'.mmcr.pie{margin:40px 0 12px;padding:24px 18px 14px;background:var(--paper,#FFF8EF);border-radius:18px;box-shadow:inset 0 0 0 1px rgba(201,150,60,.28)}'
+'.mmcr.pie .mmcr-l{--crt:68px;--crx:80px}'
+'.mmcr.pie .mmcr-r:before{background:var(--paper,#FFF8EF)}'
+'.mmcr.pie .mmcr-r.on:before{background:var(--cra)}'
+'.mmcr.pie .mmcr-r .mmcr-x{font-size:17px}'
+'.mmcr.pie .mmcr-d:first-of-type{margin-top:4px}'
+'@media(min-width:700px){.mmcr.pie{padding:30px 32px 20px}.mmcr.pie .mmcr-t{font-size:32px}.mmcr.pie .mmcr-l{--crt:84px;--crx:100px}.mmcr.pie .mmcr-l .mmcr-r{gap:0 32px}.mmcr.pie .mmcr-r .mmcr-x{font-size:18.5px}}'
+'@media(max-width:380px){.mmcr-l{--crt:66px;--crx:76px}.mmcr.pie{padding:22px 16px 12px}.mmcr.pie .mmcr-l{--crt:66px;--crx:76px}.mmcr .mmcr-l .mmcr-r{gap:0 20px}}';

function css(){try{if(document.getElementById('mmcr-css'))return;var s=document.createElement('style');s.id='mmcr-css';s.textContent=CSS;document.head.appendChild(s)}catch(e){}}
function esc(s){return String(s==null?'':s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
function hT(n){return n.hecho||n.publicada}
function hF(n){return n.hecho?n.hecho.slice(0,10):n.fecha}
function conHora(n){return /T\d\d:\d\d/.test(n.publicada||'')}
function lista(c){return !c?[]:(Object.prototype.toString.call(c)==='[object Array]'?c:[c]).filter(function(x){return x&&x.tema&&x.desde})}
function abierta(c,hoy){return !c.hasta||c.hasta>=hoy}

/* la cobertura abierta que va en portada */
function enPortada(cobertura,hoy){var l=lista(cobertura);for(var i=0;i<l.length;i++)if(abierta(l[i],hoy))return l[i];return null}
/* la cobertura (abierta o de archivo) a la que pertenece una nota */
function deNota(cobertura,n){var l=lista(cobertura);for(var i=0;i<l.length;i++){var c=l[i];if(c.tema===n.tema&&n.fecha>=c.desde&&(!c.hasta||n.fecha<=c.hasta))return c}return null}

/* notas de la serie, de lo más reciente a lo más antiguo, por la hora del hecho.
   Con cobertura: todas sus notas. Sin cobertura: las del mismo tema y el mismo día (o.dia). */
function serie(o){var c=o.cob,T=o.T;var xs=(o.notas||[]).filter(function(n){
    if(n.tema!==(c?c.tema:o.tema)||!conHora(n)||n.fecha>o.hoy)return false;
    if(c){if(n.fecha<c.desde||(c.hasta&&n.fecha>c.hasta))return false}else if(n.fecha!==o.dia)return false;
    var t=T(n);return !!(t&&t.titulo)});
  xs.sort(function(a,b){return Date.parse(hT(b))-Date.parse(hT(a))});return xs}

/* la hora que se enseña es la del hecho. 'hecho_aprox': hora aproximada (se marca «aprox.»);
   'hecho_sin_hora': se sabe el día pero no la hora (se enseña la fecha); 'hecho_txt': texto libre */
function hora(n,L){try{if(n.hecho_sin_hora)return{t:'',sin:1};if(n.hecho_txt)return{t:n.hecho_txt[L]||n.hecho_txt.es||'',tx:1};
  var p=new Date(hT(n)).toLocaleTimeString('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit'}).split(' ');
  return{t:p[0]+(L==='en'?' '+p[1]:(p[1]==='AM'?' a.m.':' p.m.')),ap:!!(n.hecho&&n.hecho_aprox)}}catch(e){return{t:''}}}
function apx(L){return L==='en'?'approx.':'aprox.'}
function horaH(n,L){var h=hora(n,L);if(h.sin)return '<time class="tx">'+esc(diaC(n,L))+'</time>';return '<time'+(h.tx?' class="tx"':'')+'>'+esc(h.t)+(h.ap?'<small>'+apx(L)+'</small>':'')+'</time>'}
/* fecha y hora en una línea (franja y «Actualizado») */
function horaL(n,L,conDia){var h=hora(n,L),d=diaC(n,L);return h.sin?d:((conDia?d+' · ':'')+h.t+(h.ap?' '+apx(L):''))}
var DS={es:['domingo','lunes','martes','miércoles','jueves','viernes','sábado'],en:['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday']},
    MS={es:['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'],en:['January','February','March','April','May','June','July','August','September','October','November','December']};
function dia(n,L){var d=new Date(hF(n)+'T12:00:00'),k=L==='en'?'en':'es';return L==='en'?esc(DS[k][d.getDay()])+', '+esc(MS[k][d.getMonth()])+' <strong>'+d.getDate()+'</strong>':esc(DS[k][d.getDay()])+' <strong>'+d.getDate()+'</strong> de '+esc(MS[k][d.getMonth()])}
function diaC(n,L){var d=new Date(hF(n)+'T12:00:00'),m=MS[L==='en'?'en':'es'][d.getMonth()].slice(0,3);return L==='en'?m+' '+d.getDate():d.getDate()+' '+m}

function vivo(){try{var els=document.querySelectorAll('.mmcr.an:not(.in):not([data-v])');if(!els.length)return;
  var on=function(el){el.classList.add('in')};
  if(!('IntersectionObserver' in window)){[].forEach.call(els,on);return}
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){on(e.target);io.unobserve(e.target)}})},{threshold:.08});
  [].forEach.call(els,function(el){el.setAttribute('data-v','1');io.observe(el)})}catch(e){try{[].forEach.call(document.querySelectorAll('.mmcr.an'),function(el){el.classList.add('in')})}catch(x){}}}
try{document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('button.mmcr-m');if(!b)return;var r=b.closest('.mmcr');if(!r)return;var ab=r.classList.toggle('ab');b.setAttribute('aria-expanded',ab?'true':'false');
  if(!ab){try{var y=r.getBoundingClientRect().top;if(y<0)window.scrollBy({top:y-90,behavior:'smooth'})}catch(x){}}})}catch(e){}
function prep(o){css();try{setTimeout(vivo,40)}catch(e){}var L=o.L==='en'?'en':'es',c=o.cob||null,xs=serie(o);if(xs.length<3)return null;
  var multi=xs.some(function(n){return hF(n)!==hF(xs[0])}),
      nomC=(c&&c.nombre&&(c.nombre[L]||c.nombre.es))||'',nomE=String((o.T(xs[0]).etiqueta)||(c?c.tema:o.tema)||''),nom=nomC||(nomE.charAt(0).toUpperCase()+nomE.slice(1).toLowerCase()),
      rit=(c&&c.ritmo==='dia')?(L==='en'?'day by day':'día a día'):(L==='en'?'hour by hour':'hora a hora'),
      fin=!!(c&&c.hasta&&c.hasta<o.hoy);
  return{L:L,c:c,xs:xs,multi:multi,nom:nom,rit:rit,fin:fin,ky:!!(c&&c.color==='cayos'),
    n:xs.length,nt:xs.length+(L==='en'?(xs.length===1?' story':' stories'):(xs.length===1?' nota':' notas'))}}
function cab(p,tag,extra){var L=p.L,k=p.fin?(L==='en'?'TIMELINE':'CRONOLOGÍA'):(p.c?(L==='en'?'ONGOING COVERAGE':'COBERTURA EN CURSO'):(L==='en'?'TODAY':'HOY'));
  return '<div class="mmcr-h"><div class="mmcr-k"><span><u></u>'+k+'</span><em><strong>'+p.n+'</strong>'+esc(p.nt.replace(/^\d+/,''))+'</em></div><'+tag+' class="mmcr-t">'+esc(p.nom)+', <em>'+p.rit+'</em></'+tag+'>'+(extra||'')+'</div>'}
function cls(p,x){return 'mmcr'+(p.ky?' ky':'')+(p.fin?' fin':'')+(x?' '+x:'')}
function filas(p,xs,o,act,k0,prev,i0,mv){var L=p.L,h='',ab=false,ix=i0||0;
  xs.forEach(function(n,k){var t=o.T(n),ti=t.corto&&o.corto?t.corto:t.titulo,on=act&&n.id===act;
    if(p.multi&&((k===0&&(!prev||hF(prev)!==hF(n)))||(k>0&&hF(xs[k-1])!==hF(n)))){if(ab)h+='</ol>';h+='<div class="mmcr-d'+(mv&&k>=mv?' mv':'')+'" style="--i:'+(ix++)+'"><span>'+dia(n,L)+'</span></div><ol class="mmcr-l">';ab=true}
    else if(!ab){h+='<ol class="mmcr-l">';ab=true}
    var mk=on?'<span class="mmcr-y">'+(L==='en'?'READING':'LEYENDO')+'</span>':((k0&&k===0)?'<span class="mmcr-y">'+(L==='en'?'LATEST':'LO ÚLTIMO')+'</span>':''),
        inn=horaH(n,L)+'<span>'+mk+'<span class="mmcr-x">'+esc(ti)+'</span></span>';
    h+='<li'+(mv&&k>=mv?' class="mv"':'')+'>'+(on?'<div class="mmcr-r on" aria-current="true" style="--i:'+(ix++)+'">'+inn+'</div>':'<a class="mmcr-r" style="--i:'+(ix++)+'" href="'+o.href(n)+'">'+inn+'</a>')+'</li>'});
  return h+(ab?'</ol>':'')}

/* PORTADA: no repite la nota principal (o.omit). Abre con la más reciente de las demás, con su foto;
   siguen las otras por día y el resto se despliega en el sitio. */
var FL='<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6l5 5 5-5"/></svg>';
function portada(o){var p=prep(o);if(!p)return '';var L=p.L,max=o.max||5,n0=p.xs[0],h0=hora(n0,L),
    xs=p.xs.filter(function(n){return n.id!==o.omit}),q={L:L,multi:p.multi},ix=0,
    fh=function(n){try{return o.fotoH?o.fotoH(n):''}catch(e){return ''}},v=xs[0]&&fh(xs[0])?xs[0]:null,rest=v?xs.slice(1):xs,vis=rest.slice(0,max-(v?1:0)),mas=rest.slice(vis.length);
  var h='<section class="'+cls(p,'por an')+'" aria-label="'+esc(p.nom)+'">'+cab(p,'h3','<p class="mmcr-a">'+(L==='en'?'UPDATED':'ACTUALIZADO')+' <time>'+esc(horaL(n0,L,p.multi))+'</time></p>');
  if(v){var hv=hora(v,L);h+='<a class="mmcr-v" style="--i:'+(ix++)+'" href="'+o.href(v)+'"><span class="mmcr-p">'+fh(v)+'</span><span class="mmcr-w"><time>'+esc(horaL(v,L,p.multi))+'</time></span><span class="mmcr-x">'+esc(o.T(v).titulo)+'</span></a>'}
  h+=filas(q,vis,o,null,false,null,ix,o.movil||4);
  if(mas.length||vis.length>(o.movil||4)){h+=(mas.length?'<div class="mmcr-g"><div>'+filas(q,mas,o,null,false,vis[vis.length-1]||null,0)+'</div></div>':'')
    +'<button class="mmcr-m'+(mas.length?'':' sm')+'" type="button" aria-expanded="false"><span class="a">'+(L==='en'?'Full timeline · '+p.nt:'Toda la cronología · '+p.nt)+'</span><span class="c">'+(L==='en'?'Show less':'Ver menos')+'</span>'+FL+'</button>'}
  return h+'</section>'}

/* PIE DE LA NOTA: la cronología completa, con la nota que se lee marcada */
function pie(o){var p=prep(o);if(!p)return '';
  return '<nav class="'+cls(p,'pie an')+'" id="crn" aria-label="'+esc(p.nom)+'">'+cab(p,'h5')+filas(p,p.xs,{T:o.T,href:o.href,corto:1},o.actual,true)+'</nav>'}

/* FRANJA: una línea fina dentro de la nota; lleva a la cronología del pie */
function franja(o){var p=prep(o);if(!p)return '';var L=p.L;
  return '<nav class="crt'+(p.ky?' ky':'')+'" aria-label="'+esc(p.nom)+'"><a class="crt-h" href="#crn"><i></i>'+esc(p.nom)+', '+p.rit+' <small>'+p.nt+'</small></a><div class="crt-r">'
    +p.xs.map(function(n){var t=o.T(n),ti=t.corto||t.titulo,on=n.id===o.actual,hh=hora(n,L),inn='<time>'+((p.multi||hh.sin)?'<s'+(hh.sin?' style="border:0;padding:0"':'')+'>'+esc(diaC(n,L))+'</s>':'')+esc(hh.t+(hh.ap?' '+apx(L):''))+'</time><span>'+esc(ti)+'</span>';
      return on?'<div class="crt-i on">'+inn+'</div>':'<a class="crt-i" href="'+o.href(n)+'">'+inn+'</a>'}).join('')+'</div></nav>'}

window.MMCrono={portada:portada,pie:pie,franja:franja,vivo:vivo,serie:serie,enPortada:enPortada,deNota:deNota};
})();
