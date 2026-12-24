(function(){
 'use strict';
 let current=null;
 const baseTitle=document.title;
 function apply(c){
  if(!c||typeof c.name!=='string')return;
  if(['3.1.0','3.3.0','3.3.1'].includes(String(c.version)))c={...c,version:'4.1.0'};
  current=c;
  document.title=baseTitle.replace(/CERTISOFZIMA|CERTISOF|ZIMA 360/g,()=>c.name);
  document.querySelectorAll('.brand-copy strong,.anniversary-product,.login-loading-brand,.logo-container h1').forEach(el=>el.textContent=c.name);
  document.querySelectorAll('.brand-copy span').forEach(el=>el.textContent=c.description);
  document.querySelectorAll('.menu-version').forEach(el=>el.textContent='v'+c.version);
  document.querySelectorAll('.cert-menu-footer>div:first-child').forEach(el=>el.textContent='© '+new Date().getFullYear()+' '+c.name+' · v'+c.version);
  document.querySelectorAll('.sidebar.cert-menu').forEach(menu=>{let brand=menu.querySelector('.brand-block');if(!brand)return;let img=brand.querySelector('.brand-mark img,.brand-symbol img,.zima-menu-logo');if(!img){const mark=document.createElement('div');mark.className='brand-mark';img=document.createElement('img');img.className='zima-menu-logo';mark.append(img);brand.prepend(mark)}if(!img.dataset.systemOriginal)img.dataset.systemOriginal=img.getAttribute('src')||'img/logo-zima-menu.png';img.src=c.logoUrl||img.dataset.systemOriginal;img.alt=c.name});
  document.querySelectorAll('.brand-mark img,.logo-container img.logo,.login-loading-logo,.zima-welcome-logo').forEach(el=>{if(!el.dataset.systemOriginal)el.dataset.systemOriginal=el.getAttribute('src');el.src=c.logoUrl||el.dataset.systemOriginal;el.alt=c.name});
  let style=document.getElementById('systemTypography');if(!style){style=document.createElement('style');style.id='systemTypography';document.head.append(style)}
  const fonts=['Arial','Segoe UI','Verdana','Georgia'];
  style.textContent=(fonts.includes(c.font)?'body,body :is(h1,h2,h3,p,span,a,label,input,select,textarea,button,td,th,strong,small){font-family:"'+c.font+'",sans-serif!important}':'')+([110,120].includes(Number(c.textScale))?'@media screen{body{zoom:'+Number(c.textScale)/100+'}}':'');
 }
 window.ZimaSystemSettings={apply};
 async function refresh(){try{if(window.ZimaAccess){if(!await ZimaAccess.ready)return;const r=await ZimaAccess.api('configuracionsistema');if(r.ok)apply(r.config)}else{const cb='__systemConfig'+Date.now(),script=document.createElement('script');const timer=setTimeout(cleanup,15000);function cleanup(){clearTimeout(timer);script.remove();delete window[cb]}window[cb]=r=>{cleanup();if(r.ok)apply(r.config)};script.onerror=cleanup;script.src=ZimaUI.apiUrl+'?'+new URLSearchParams({action:'identidadsistema',callback:cb});document.head.append(script)}}catch(e){/* La siguiente consulta vuelve a intentar con la nube. */}}
 document.addEventListener('zima:ready',()=>{if(current)apply(current)});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()});
 refresh();setInterval(refresh,60000);
})();
