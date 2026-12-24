(() => {
 'use strict';
 const file=location.pathname.split('/').pop(),isMaintenance=file==='mantenimiento.html',isLogin=file==='login.html';
 const adminEntry=isLogin&&new URLSearchParams(location.search).get('acceso')==='administrador';
 const preview=isMaintenance&&new URLSearchParams(location.search).get('vista')==='previa';
 let timer,busy=false,offset=0,status;
 const token=()=>{try{return JSON.parse(localStorage.getItem('ZIMA360_SESION')||'{}').token||''}catch(e){return ''}};
 const apiUrl=()=>window.ZimaUI?.apiUrl||localStorage.getItem('ZIMA_API_URL')||'https://script.google.com/macros/s/AKfycbxFim-aVtqUTW-AkVCWFKkA9KYt5i38BBfV--xLh59UK13lMNKb86a8yG7QKFHCr8JbSg/exec';
 function read(){return new Promise((resolve,reject)=>{
  const cb='__maintenance_'+Date.now()+'_'+Math.random().toString(36).slice(2),script=document.createElement('script');
  const cleanup=()=>{clearTimeout(timeout);delete window[cb];script.remove()};
  const timeout=setTimeout(()=>{cleanup();reject(Error('No fue posible consultar el estado del sistema.'))},12000);
  window[cb]=data=>{cleanup();resolve(data)};script.onerror=()=>{cleanup();reject(Error('Revisa tu conexión a Internet.'))};
  script.src=apiUrl()+'?'+new URLSearchParams({action:'estadomantenimiento',token:token(),callback:cb});document.head.append(script);
 })}
 function route(){
  if(!status||preview)return;
  const now=Date.now()+offset;
  const active=status.mode==='off'?false:status.start&&status.end?now>=Date.parse(status.start)&&now<Date.parse(status.end):status.active;
  if(active&&!status.bypass&&!isMaintenance&&!adminEntry)location.replace('mantenimiento.html');
  if(!active&&isMaintenance)location.replace('login.html');
 }
 async function check(){
  if(busy)return;busy=true;
  try{const r=await read();if(!r.ok||typeof r.active!=='boolean')throw Error('Estado de mantenimiento no disponible.');status=r;offset=r.serverNow-Date.now();route();const el=document.getElementById('maintenanceConnection');if(el)el.textContent=r.active?'El mantenimiento está activo. Esta página comprobará cuándo puedes volver a ingresar.':'El sistema está disponible.';}
  catch(e){const el=document.getElementById('maintenanceConnection');if(el)el.textContent='No pudimos confirmar el estado. Revisa Internet y vuelve a consultar.';}
  finally{busy=false}
 }
 if(isMaintenance){
  const help=document.querySelector('.maintenance-help');
  if(help){
   help.replaceChildren();const button=document.createElement('button');button.type='button';button.textContent='¿Necesitas ayuda?';button.style.cssText='border:0;background:transparent;color:#24518b;text-decoration:underline;text-underline-offset:4px;font:600 12px Arial;cursor:pointer;padding:8px';help.append(button);
   const dialog=document.createElement('dialog');dialog.setAttribute('aria-labelledby','maintenanceHelpTitle');dialog.style.cssText='width:min(440px,calc(100% - 32px));padding:26px;border:1px solid #dce5f0;border-radius:18px;color:#183657;box-shadow:0 24px 70px #163b7030;font:14px/1.7 Arial';
   dialog.innerHTML='<h2 id="maintenanceHelpTitle" style="margin:0 0 15px;font-size:21px">Te ayudamos a continuar</h2><p><strong>Si hay mantenimiento:</strong> espera a que finalicen los ajustes. Esta página revisa el estado y te llevará al inicio cuando el sistema esté disponible.</p><p><strong>Si la página no responde:</strong> comprueba tu conexión a Internet. Intenta abrir otra página o cambiar de red y vuelve a consultar.</p><p>Si el problema continúa después del mantenimiento, contacta al administrador del sistema.</p><p id="maintenanceConnection" role="status" style="padding:12px;background:#f3f7fc;border-radius:9px;font-size:12px">Consultando estado del sistema…</p><div style="display:flex;gap:12px;flex-wrap:wrap"><button type="button" data-check>Consultar de nuevo</button><button type="button" data-close>Entendido</button></div>';
   dialog.querySelectorAll('button').forEach(b=>b.style.cssText='padding:10px 14px;border:1px solid #cbd8e9;border-radius:8px;background:#f4f8fd;color:#173f6e;font:inherit;cursor:pointer');
   dialog.querySelector('[data-close]').onclick=()=>dialog.close();dialog.querySelector('[data-check]').onclick=check;button.onclick=()=>dialog.showModal();document.body.append(dialog);
  }
  const admin=document.createElement('a');admin.href='login.html?acceso=administrador';admin.textContent='Acceso del Gran Administrador';admin.style.cssText='display:block;margin:14px auto 0;color:#64748b;font:10px Arial;text-align:center';document.querySelector('.maintenance-help')?.append(admin);
 }
 // La vista previa permite revisar el diseño sin activar el bloqueo global.
 if(preview)return;
 check();timer=setInterval(check,15000);setInterval(route,1000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
 window.addEventListener('pageshow',()=>check());
})();
