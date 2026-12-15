(function(){
 'use strict';
 document.body.classList.add('jefe-menu-limpio');
 document.querySelectorAll('.sidebar').forEach(function(menu){menu.classList.add('cert-menu')});
 const routes={'dashboard.html':'panel','reportes.html':'reportes','configuracion-edicion-reportes.html':'reportesConfig','ajuste-fosevi.html':'tarifasFosevi','ingreso-transbank.html':'ingresoTransbank','auditoria-valores.html':'auditoriaValores','certificacion-recaudo.html':'certificados','historial-certificados.html':'historial','soporte.html':'soporte','usuarios.html':'usuarios','perfil.html':'perfil'};
 const labels={panel:'Panel',reportes:'Reportes Excel',reportesConfig:'Edición de reportes',tarifasFosevi:'Ajuste FOSEVI',ingresoTransbank:'Ingreso Transbank',auditoriaValores:'Auditoría de valores',certificados:'Certificados',historial:'Historial',soporte:'Soporte',usuarios:'Usuarios y permisos',perfil:'Mi perfil'};
 const panelSections=['reportesConfig','tarifasFosevi','ingresoTransbank','auditoriaValores'];
 const session=ZimaUI.getSupportSession();
 let current={permisos:Array.isArray(session.permisos)?session.permisos:[],granAdmin:session.granAdmin===true};
 const style=document.createElement('style');style.textContent='';document.head.append(style);
 function puede(p){if(p==='panel'&&current&&panelSections.some(key=>current.permisos.includes(key)))return true;return Boolean(current&&(p==='perfil'||current.granAdmin||current.permisos.includes(p)))}
 async function api(action,data={},write=false){
  const payload={...data,action,token:session.token};
  if(window.google&&google.script&&google.script.run)return new Promise((resolve,reject)=>google.script.run.withSuccessHandler(resolve).withFailureHandler(reject)[write?'apiPost':'apiGet'](payload));
  const controller=new AbortController();
  const requestTimer=setTimeout(()=>controller.abort(),write?25000:12000);
  try{
   const url=write?ZimaUI.apiUrl:ZimaUI.apiUrl+'?'+new URLSearchParams(payload);
   const options=write?{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(payload)}:{cache:'no-store'};
   const response=await fetch(url,{...options,redirect:'follow',signal:controller.signal});
   if(!response.ok)throw Error('No se pudo conectar con el servidor ('+response.status+').');
   const result=await response.json();
   if(!result||typeof result.ok!=='boolean')throw Error('El servidor no devolvió una respuesta válida.');
   return result;
  }catch(error){
   if(write)throw Error('No se pudo confirmar el guardado. Actualiza la lista antes de volver a intentarlo.');
   // Algunos navegadores bloquean la lectura de la respuesta entre dominios.
   // Solo las consultas de lectura se reintentan mediante JSONP.
  }finally{clearTimeout(requestTimer)}
  return new Promise((resolve,reject)=>{
   const cb='__certAccess_'+Date.now()+'_'+Math.random().toString(36).slice(2),script=document.createElement('script');
   const cleanup=()=>{clearTimeout(timer);delete window[cb];script.remove()};
   const timer=setTimeout(()=>{cleanup();reject(Error('El servidor no respondió a la verificación de acceso. Vuelve a intentar la conexión.'))},30000);
   window[cb]=r=>{cleanup();resolve(r)};script.onerror=()=>{cleanup();reject(Error('No se pudo conectar.'))};
   script.onload=()=>{if(window[cb]){cleanup();reject(Error('La implementación de Apps Script no respondió a la consulta. Revisa que esté publicada y permita el acceso a la aplicación.'))}};
   script.src=ZimaUI.apiUrl+'?'+new URLSearchParams({...payload,callback:cb});document.head.append(script);
  });
 }
 function navigation(){
  const menuUser=current.nombre||session.nombre||session.usuario||'Usuario ZIMA';
  const now=new Intl.DateTimeFormat('es-CO',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date());
  document.querySelectorAll('nav.main-nav').forEach(nav=>{
   nav.classList.add('cert-menu-links');
   const permitidas=Object.entries(routes).filter(function(entry){return panelSections.indexOf(entry[1])===-1&&puede(entry[1])});
   const actuales=Array.from(nav.querySelectorAll('a.cert-menu-link')).map(function(a){return a.getAttribute('href')});
   const mismas=actuales.length===permitidas.length&&permitidas.every(function(entry){return actuales.indexOf(entry[0])!==-1});
   if(mismas&&!permitidas.some(entry=>entry[1]==='panel')){nav.querySelectorAll('a.cert-menu-link,a.cert-menu-sub-link').forEach(function(a){a.classList.toggle('active',location.pathname.endsWith(a.getAttribute('href')))});return}
   nav.replaceChildren();
   const heading=document.createElement('div');heading.className='cert-menu-heading';heading.textContent='MENÚ PRINCIPAL';nav.append(heading);
   for(const [href,p]of permitidas){
    const a=document.createElement('a');a.className='nav-item cert-menu-link'+(location.pathname.endsWith(href)?' active':'');a.href=href;
    const icon=document.createElement('span');icon.className='nav-icon cert-menu-icon';icon.setAttribute('aria-hidden','true');icon.innerHTML={reportes:'<svg viewBox="0 0 24 24"><path d="M5 3h9l5 5v13H5zM14 3v6h5M8 13h8M8 17h8"/></svg>',panel:'<svg viewBox="0 0 24 24"><rect x="3" y="3" width="8" height="8" rx="1"/><rect x="13" y="3" width="8" height="8" rx="1"/><rect x="3" y="13" width="8" height="8" rx="1"/><rect x="13" y="13" width="8" height="8" rx="1"/></svg>',certificados:'<svg viewBox="0 0 24 24"><path d="M12 3l2.4 1.4 2.8-.1 1.2 2.6 2.3 1.5-.6 2.8.6 2.8-2.3 1.5-1.2 2.6-2.8-.1L12 20l-2.4-1.4-2.8.1-1.2-2.6-2.3-1.5.6-2.8-.6-2.8 2.3-1.5 1.2-2.6 2.8.1z"/><path d="m8.5 11.8 2.3 2.3 4.8-4.8"/></svg>',historial:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2M4 5v4h4"/></svg>',soporte:'<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="m5.6 5.6 4.3 4.3m4.2 4.2 4.3 4.3m0-12.8-4.3 4.3m-4.2 4.2-4.3 4.3"/></svg>',usuarios:'<svg viewBox="0 0 24 24"><circle cx="9" cy="8" r="3"/><path d="M3 20v-1a6 6 0 0 1 12 0v1M16 5.5a3 3 0 0 1 0 5.8M18 14a5 5 0 0 1 3 4.6V20"/></svg>',perfil:'<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg>'}[p];
    const text=document.createElement('span');text.className='cert-menu-label';text.textContent=labels[p];
    const hasPanelSubmenu=p==='panel'&&panelSections.some(key=>puede(key));
    const arrow=hasPanelSubmenu?document.createElement('button'):document.createElement('span');arrow.className='cert-menu-arrow';arrow.setAttribute('aria-hidden',hasPanelSubmenu?'false':'true');arrow.innerHTML='<svg viewBox="0 0 16 16"><path d="m4 6 4 4 4-4"/></svg>';
    a.append(icon,text);if(!hasPanelSubmenu)a.append(arrow);if(p==='perfil')a.classList.add('cert-menu-profile-link');
    if(hasPanelSubmenu){const row=document.createElement('div');row.className='cert-menu-panel-row';arrow.type='button';arrow.setAttribute('aria-label','Mostrar opciones del Panel');const activeSection=location.pathname.endsWith('configuracion-edicion-reportes.html')||location.pathname.endsWith('ajuste-fosevi.html')||location.pathname.endsWith('ingreso-transbank.html')||location.pathname.endsWith('auditoria-valores.html');arrow.setAttribute('aria-expanded',String(activeSection));arrow.addEventListener('click',function(event){event.preventDefault();event.stopPropagation();const submenu=nav.querySelector('.cert-menu-submenu');const open=submenu.hidden;submenu.hidden=!open;arrow.setAttribute('aria-expanded',String(open))});row.append(a,arrow);nav.append(row);const submenu=document.createElement('div');submenu.className='cert-menu-submenu';submenu.hidden=!activeSection;const pages=[['configuracion-edicion-reportes.html','reportesConfig'],['ajuste-fosevi.html','tarifasFosevi'],['ingreso-transbank.html','ingresoTransbank'],['auditoria-valores.html','auditoriaValores']];pages.filter(page=>puede(page[1])).forEach(function(page){const sub=document.createElement('a');sub.className='cert-menu-sub-link'+(location.pathname.endsWith(page[0])?' active':'');sub.href=page[0];sub.textContent=labels[page[1]];submenu.append(sub)});nav.append(submenu)}else nav.append(a);
   }
  });
  document.querySelectorAll('.sidebar').forEach(function(menu){
   let profile=menu.querySelector('.cert-menu-profile');if(!profile){profile=document.createElement('section');profile.className='cert-menu-profile';const avatar=document.createElement('div');avatar.className='cert-menu-avatar';avatar.setAttribute('aria-hidden','true');avatar.innerHTML='<svg viewBox="0 0 48 48"><circle cx="24" cy="15" r="10"/><path d="M5 43c1-11 8-17 19-17s18 6 19 17c-5 3-12 4-19 4S10 46 5 43z"/></svg>';const name=document.createElement('strong');name.className='cert-menu-user';const access=document.createElement('small');access.className='cert-menu-access';profile.append(avatar,name,access);menu.prepend(profile)}
   profile.querySelector('.cert-menu-user').textContent=menuUser;profile.querySelector('.cert-menu-access').textContent='Acceso actual · '+now;
   const photo=session.foto||'';let photoEl=profile.querySelector('.cert-menu-avatar img');if(photo){if(!photoEl){photoEl=document.createElement('img');photoEl.alt='Foto de perfil';profile.querySelector('.cert-menu-avatar').replaceChildren(photoEl)}photoEl.src=photo}else if(photoEl){photoEl.remove();if(!profile.querySelector('.cert-menu-avatar svg'))profile.querySelector('.cert-menu-avatar').innerHTML='<svg viewBox="0 0 48 48"><circle cx="24" cy="15" r="10"/><path d="M5 43c1-11 8-17 19-17s18 6 19 17c-5 3-12 4-19 4S10 46 5 43z"/></svg>'}
   let footer=menu.querySelector('.cert-menu-footer');if(!footer){footer=document.createElement('div');footer.className='cert-menu-footer';menu.append(footer)}
   footer.replaceChildren();const copyright=document.createElement('div');copyright.textContent='© '+new Date().getFullYear()+' CERTISOFZIMA · v3.1.0';
   const credit=document.createElement('div');credit.className='cert-menu-credit';const flag=document.createElementNS('http://www.w3.org/2000/svg','svg');flag.setAttribute('viewBox','0 0 30 20');flag.setAttribute('role','img');flag.setAttribute('aria-label','Bandera de Colombia');
   [['rect',{width:'30',height:'10',fill:'#FCD116'}],['rect',{y:'10',width:'30',height:'5',fill:'#003893'}],['rect',{y:'15',width:'30',height:'5',fill:'#CE1126'}]].forEach(([tag,attrs])=>{const shape=document.createElementNS('http://www.w3.org/2000/svg',tag);Object.keys(attrs).forEach(key=>shape.setAttribute(key,attrs[key]));flag.appendChild(shape)});
   const creditText=document.createElement('span');creditText.textContent='Desarrollado por Ing. Alvarez';credit.append(flag,creditText);footer.append(copyright,credit);
  });
  document.querySelectorAll('a[href]').forEach(a=>{const file=a.getAttribute('href').split('?')[0];if(routes[file]&&!puede(routes[file]))a.remove()});
  document.querySelectorAll('.jefe-ticket').forEach(a=>a.classList.remove('jefe-ticket'));
  document.querySelectorAll('.brand-copy span').forEach(el=>el.textContent='GESTIÓN DE CERTIFICADOS');
  if(!puede('soporte'))document.getElementById('zimaSupportLauncher')?.remove();
  document.body.classList.remove('cert-menu-pending');
 }
 // Si el almacenamiento local aún no tiene permisos, conserva los enlaces del
 // HTML hasta que responda el servidor; no vacíes el menú durante la consulta.
 if(current.granAdmin||current.permisos.length)navigation();
 const ready=(async()=>{
  try{
   if(!session.token){location.replace('login.html');return false}
   const r=await api('sesion');if(!r.ok)throw Error(r.error||'Sesión no válida.');
   current={...r,permisos:Array.isArray(r.permisos)?r.permisos:[]};
   localStorage.setItem('ZIMA360_SESION',JSON.stringify({...session,...current,token:session.token}));
   const page=location.pathname.split('/').pop()||'dashboard.html';
   if(!puede(routes[page])){
    const home=Object.keys(routes).find(href=>puede(routes[href]));
    if(home){location.replace(home);return false}throw Error('Tu cuenta no tiene accesos asignados. Contacta al gran administrador.');
   }
   if(document.readyState==='loading')await new Promise(resolve=>document.addEventListener('DOMContentLoaded',resolve,{once:true}));
   navigation();document.documentElement.classList.add('cert-access-ready');
   document.dispatchEvent(new Event('zima:ready'));return true;
  }catch(error){
   const main=document.createElement('main'),p=document.createElement('p'),a=document.createElement('a');main.style.cssText='max-width:600px;margin:15vh auto;padding:32px;font:16px Arial;color:#183354';
   const retry=document.createElement('button');retry.type='button';retry.textContent='Reintentar conexión';retry.style.cssText='display:block;margin:18px 0;padding:10px 16px;cursor:pointer';retry.addEventListener('click',()=>location.reload());
   p.textContent=error.message;a.href='login.html';a.textContent='Volver al ingreso';main.append(p,retry,a);document.body.replaceChildren(main);document.body.classList.remove('cert-menu-pending');document.documentElement.classList.add('cert-access-ready');return false;
  }
 })();
 window.ZimaAccess={ready,puede,api,get usuario(){return current}};
})();
