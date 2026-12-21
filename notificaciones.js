(function(root,factory){
 if(typeof module==='object'&&module.exports)module.exports=factory();
 else factory().install(root);
})(typeof window==='undefined'?globalThis:window,function(){
 'use strict';
 function vigentes(rows,now){return rows.filter(r=>Number.isFinite(r.createdAt)&&Number.isFinite(r.expiresAt)&&r.createdAt<=now&&r.expiresAt>now&&r.expiresAt-r.createdAt<=900000).sort((a,b)=>b.createdAt-a.createdAt)}
 function install(win){
  const doc=win.document;
  let started=false;
  async function start(){
   if(started||!win.ZimaAccess||!await win.ZimaAccess.ready)return;
   if(started)return;
   const header=doc.querySelector('.topbar,.zima-mobile-nav-bar');if(!header)return;
   started=true;
   const css=doc.createElement('link');css.rel='stylesheet';css.href='notificaciones.css?v=20261216-15min1';doc.head.appendChild(css);
   const holder=doc.createElement('div');holder.className='zima-notifications no-print';
   holder.innerHTML='<button type="button" class="zima-notification-bell" aria-label="Notificaciones" aria-expanded="false" aria-controls="zimaNotificationPanel"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4"/></svg><span class="zima-notification-count" hidden></span></button><section id="zimaNotificationPanel" class="zima-notification-panel" aria-labelledby="zimaNotificationTitle" hidden><header><div><h2 id="zimaNotificationTitle">Notificaciones</h2><p>Actividad de los últimos 15 minutos</p></div><button type="button" class="zima-notification-close" aria-label="Cerrar notificaciones">×</button></header><div class="zima-notification-list"></div><footer><span class="zima-notification-status" role="status">Consultando actividad…</span><button type="button" class="zima-notification-retry">Actualizar</button></footer></section>';
   const area=header.querySelector('.user-area,.topbar-right'),profile=header.querySelector('.zima-mobile-user');
   if(area)area.prepend(holder);else if(profile)profile.before(holder);else header.appendChild(holder);
   const bell=holder.querySelector('.zima-notification-bell'),panel=holder.querySelector('section'),badge=holder.querySelector('.zima-notification-count'),list=holder.querySelector('.zima-notification-list'),status=holder.querySelector('.zima-notification-status'),retry=holder.querySelector('.zima-notification-retry');
   let rows=[],offset=0,expiryTimer,busy=false,failed=false;
   const esc=win.ZimaUI.escapeHtml,now=()=>Date.now()+offset;
   function draw(){
    clearTimeout(expiryTimer);rows=vigentes(rows,now());
    badge.textContent=rows.length>99?'99+':String(rows.length);badge.hidden=!rows.length;
    bell.setAttribute('aria-label','Notificaciones'+(rows.length?': '+rows.length+' recientes':''));
    list.innerHTML=rows.map(r=>'<article><span class="zima-notification-mark" aria-hidden="true">✓</span><div><h3>'+esc(r.title)+'</h3><p>'+esc([r.usuario,r.peaje,r.referencia].filter(Boolean).join(' · '))+'</p><time datetime="'+new Date(r.createdAt).toISOString()+'">'+new Date(r.createdAt).toLocaleTimeString('es-CO',{hour:'2-digit',minute:'2-digit'})+'</time></div></article>').join('')||'<div class="zima-notification-empty">'+(failed?'No pudimos consultar las notificaciones.':'Todo al día. No hay cambios recientes.')+'</div>';
    if(rows.length)expiryTimer=setTimeout(draw,Math.max(1,Math.min(...rows.map(r=>r.expiresAt))-now()));
   }
   function open(show,focus=false){panel.hidden=!show;bell.setAttribute('aria-expanded',String(show));if(show){draw();if(focus)holder.querySelector('.zima-notification-close').focus();void refresh()}else if(focus)bell.focus()}
   async function refresh(){
    if(busy||doc.hidden)return;busy=true;retry.disabled=true;
    try{
     const result=await win.ZimaAccess.api('notificaciones');
     if(!result?.ok)throw Error(result?.error||'No disponible');
     offset=Number(result.serverNow)-Date.now();if(!Number.isFinite(offset))offset=0;
     rows=Array.isArray(result.rows)?result.rows:[];failed=false;status.textContent='Los avisos se retiran automáticamente a los 15 minutos.';
    }catch(e){rows=[];failed=true;status.textContent='No se pudo actualizar. Pulsa Actualizar para reintentar.'}
    finally{busy=false;retry.disabled=false;draw()}
   }
   bell.addEventListener('click',()=>open(panel.hidden));
   holder.querySelector('.zima-notification-close').addEventListener('click',()=>open(false,true));
   retry.addEventListener('click',refresh);
   doc.addEventListener('click',event=>{if(!holder.contains(event.target))open(false)});
   doc.addEventListener('keydown',event=>{if(event.key==='Escape'&&!panel.hidden)open(false,true)});
   doc.addEventListener('zima:change',refresh);
   doc.addEventListener('visibilitychange',()=>{draw();if(!doc.hidden)void refresh()});
   win.addEventListener('focus',()=>{draw();void refresh()});
   win.setInterval(refresh,60000);void refresh();
  }
  doc.addEventListener('zima:ready',start);void start();
 }
 return {vigentes,install};
});
