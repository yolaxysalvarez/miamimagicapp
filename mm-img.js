/* Miami Magic · fotos livianas.
   Cada <img> de /fotos/ pide la miniatura que le toca según el tamaño al que se muestra:
   /fotos/s/NOMBRE.webp (480 px) o /fotos/m/NOMBRE.webp (960 px); la original solo si hace falta.
   Si una miniatura no existe, vuelve sola a la foto original. Las miniaturas se crean con
   tools/miniaturas.py. Para forzar la original en un <img>: data-full="1". */
(function(){
  if(window.__mmImg||!window.MutationObserver)return;window.__mmImg=1;
  var RE=/^(.*\/)?fotos\/(?:(s|m)\/)?([^\/?#]+\.(?:jpe?g|png))(\.webp)?(?:[?#].*)?$/i;
  var DPR=Math.min(window.devicePixelRatio||1,2);
  function pick(im){
    if(im.getAttribute('data-full')==='1')return;
    var raw=im.getAttribute('src');if(!raw||raw.indexOf('fotos/')<0||raw===im.__mmSet)return;
    var m=RE.exec(raw);if(!m)return;
    if((m[2]&&!m[4])||(!m[2]&&m[4]))return;
    var base=(m[1]||'')+'fotos/',name=m[3],orig=base+name;
    if(im.__mmBad===orig)return;
    var w=0;try{w=im.getBoundingClientRect().width||(im.parentElement?im.parentElement.getBoundingClientRect().width:0)}catch(e){}
    var need=w*DPR,sz;
    if(/\bfitbg\b/.test(im.className))sz='s';
    else if(!w)sz='m';
    else sz=need<=560?'s':need<=1100?'m':'';
    var url=sz?base+sz+'/'+name+'.webp':orig;
    im.__mmOrig=orig;
    im.__mmTier=sz==='s'?1:sz==='m'?2:3;if(RO&&!im.__mmRO){im.__mmRO=1;RO.observe(im)}
    if(url===raw){im.__mmSet=raw;return}
    if(sz&&!im.__mmErr){im.__mmErr=1;im.addEventListener('error',function(){
      var o=im.__mmOrig;if(!o||im.__mmBad===o)return;im.__mmBad=o;im.__mmSet=o;im.setAttribute('src',o)})}
    im.__mmSet=url;im.setAttribute('src',url);
  }
  /* si la foto crece en pantalla (se abre en grande), pide una mejor */
  var RO=window.ResizeObserver?new ResizeObserver(function(es){
    for(var i=0;i<es.length;i++){var im=es[i].target,w=es[i].contentRect.width*DPR;
      if(!im.__mmOrig||im.__mmBad===im.__mmOrig||/\bfitbg\b/.test(im.className))continue;
      var t=w<=560?1:w<=1100?2:3;
      if(t>(im.__mmTier||3)){im.__mmTier=t;var u=t===2?im.__mmOrig.replace(/fotos\//,'fotos/m/')+'.webp':im.__mmOrig;im.__mmSet=u;im.setAttribute('src',u)}
    }}):null;
  function scan(n){
    if(!n||n.nodeType!==1)return;
    if(n.tagName==='IMG')pick(n);
    else if(n.querySelectorAll){var l=n.querySelectorAll('img'),i;for(i=0;i<l.length;i++)pick(l[i])}
  }
  new MutationObserver(function(ms){
    for(var i=0;i<ms.length;i++){var m=ms[i];
      if(m.type==='attributes'){if(m.target.tagName==='IMG')pick(m.target)}
      else for(var j=0;j<m.addedNodes.length;j++)scan(m.addedNodes[j]);
    }
  }).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['src']});
  scan(document.documentElement);
  /* la foto original de un <img>, para compartir o abrir en grande */
  window.mmImgFull=function(im){return (im&&im.__mmOrig)||(im&&im.src)||''};
})();
