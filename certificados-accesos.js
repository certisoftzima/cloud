(function(){
 'use strict';
 document.body.classList.add('jefe-menu-limpio');
 document.querySelectorAll('main').forEach(el=>el.inert=true);
 document.querySelectorAll('.sidebar').forEach(function(menu){menu.classList.add('cert-menu')});
 const routes={'dashboard.html':'panel','reportes.html':'reportes','configuracion-edicion-reportes.html':'reportesConfig','ajuste-fosevi.html':'tarifasFosevi','ingreso-transbank.html':'ingresoTransbank','auditoria-valores.html':'auditoriaValores','certificacion-recaudo.html':'certificados','historial-certificados.html':'historial','soporte.html':'soporte','usuarios.html':'usuarios','perfil.html':'perfil'};
 const labels={panel:'Panel',reportes:'Reportes Excel',reportesConfig:'Edición de reportes',tarifasFosevi:'Ajuste FOSEVI',ingresoTransbank:'Ingreso Transbank',auditoriaValores:'Auditoría de valores',certificados:'Certificados',historial:'Historial',soporte:'Soporte',usuarios:'Usuarios y permisos',perfil:'Mi perfil'};
 const adminSections=['reportesConfig','tarifasFosevi','ingresoTransbank','auditoriaValores'];
 routes['consolidado-certificados.html']='reportes';
 const session=ZimaUI.getSupportSession();
 let current={...session,permisos:Array.isArray(session.permisos)?session.permisos:[],granAdmin:session.granAdmin===true};
 const style=document.createElement('style');style.textContent='';document.head.append(style);
 function puede(p){if(p==='auditoriaValores'&&!current.granAdmin&&!['ADMIN','ADMINISTRADOR','GRAN_ADMIN'].includes(String(current.rol||'').toUpperCase()))return false;if(p==='usuarios'&&current&&adminSections.some(key=>current.permisos.includes(key)))return true;return Boolean(current&&(p==='perfil'||current.granAdmin||current.permisos.includes(p)))}
 const pendingReads=new Map();
 function api(action,data={},write=false){
  if(write)return requestOnce(action,data,true);
  const key=JSON.stringify([action,data]);
  if(pendingReads.has(key))return pendingReads.get(key);
  const pending=(async()=>{
   for(let attempt=0;attempt<2;attempt++){
    try{return await requestOnce(action,data,false)}catch(error){if(attempt===1)throw error}
   }
  })().finally(()=>pendingReads.delete(key));
  pendingReads.set(key,pending);return pending;
 }
 async function requestOnce(action,data={},write=false){
  const payload={...data,action,token:session.token};
  if(window.google&&google.script&&google.script.run)return new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('No se pudo completar la conexión. Revisa tu conexión e intenta nuevamente.')),write?45000:25000);
   google.script.run.withSuccessHandler(r=>{clearTimeout(timer);resolve(r)}).withFailureHandler(e=>{clearTimeout(timer);reject(e)})[write?'apiPost':'apiGet'](payload);
  });
  const controller=new AbortController();
  const crossOrigin=new URL(ZimaUI.apiUrl,location.href).origin!==location.origin;
  if(!write&&crossOrigin)return jsonp(payload);
  const requestTimer=setTimeout(()=>controller.abort(),write?45000:10000);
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
  return jsonp(payload);
 }
 function jsonp(payload){return new Promise((resolve,reject)=>{
   const cb='__certAccess_'+Date.now()+'_'+Math.random().toString(36).slice(2),script=document.createElement('script');
   const cleanup=()=>{clearTimeout(timer);delete window[cb];script.remove()};
   const timer=setTimeout(()=>{cleanup();reject(Error('No se pudo completar la conexión después del reintento automático. Revisa tu conexión y vuelve a intentar.'))},25000);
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
   const permitidas=Object.entries(routes).filter(function(entry){return entry[0]!=='consolidado-certificados.html'&&adminSections.indexOf(entry[1])===-1&&puede(entry[1])});
   nav.replaceChildren();
   const heading=document.createElement('div');heading.className='cert-menu-heading';heading.textContent='MENÚ PRINCIPAL';nav.append(heading);
   for(const [href,p]of permitidas){
    const a=document.createElement('a');a.className='nav-item cert-menu-link'+(location.pathname.endsWith(href)?' active':'');a.href=href;
    if(p==='usuarios'&&adminSections.includes(routes[location.pathname.split('/').pop()]))a.classList.add('active');
    const icon=document.createElement('span');icon.className='nav-icon cert-menu-icon';icon.setAttribute('aria-hidden','true');icon.innerHTML=ZimaUI.icon({panel:'grid-1x2',reportes:'file-earmark-spreadsheet',certificados:'patch-check',historial:'clock-history',soporte:'headset',usuarios:'people',perfil:'person-circle'}[p]);
    const text=document.createElement('span');text.className='cert-menu-label';text.textContent=labels[p];
    const periodNames={dia:'Reporte diario',mes:'Reporte mensual',anio:'Reporte anual'};
    const pages=p==='reportes'?(current.permisosEdicionReportes||[]).filter(period=>periodNames[period]).map(period=>['consolidado-certificados.html?periodo='+period,periodNames[period]]):[];
    const hasPanelSubmenu=pages.length>0;
    const arrow=hasPanelSubmenu?document.createElement('button'):document.createElement('span');arrow.className='cert-menu-arrow';arrow.setAttribute('aria-hidden',hasPanelSubmenu?'false':'true');arrow.innerHTML=ZimaUI.icon('chevron-down');
    a.append(icon,text);if(!hasPanelSubmenu)a.append(arrow);if(p==='perfil')a.classList.add('cert-menu-profile-link');
    if(hasPanelSubmenu){
     const row=document.createElement('div'),submenu=document.createElement('div');row.className='cert-menu-panel-row';submenu.className='cert-menu-submenu';submenu.dataset.menu=p;
     const matches=target=>{const url=new URL(target,location.href);return url.pathname===location.pathname&&(!url.search||url.search===location.search)};
     const activeSection=pages.some(page=>matches(page[0]));
     // Cada grupo se abre únicamente al pulsar su desplegable.
     submenu.hidden=true;
     arrow.type='button';arrow.setAttribute('aria-label','Mostrar opciones de '+labels[p]);arrow.setAttribute('aria-expanded',String(!submenu.hidden));
     arrow.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();submenu.hidden=!submenu.hidden;arrow.setAttribute('aria-expanded',String(!submenu.hidden))});
     if(activeSection)a.classList.add('active');
     pages.forEach(page=>{const sub=document.createElement('a');sub.className='cert-menu-sub-link'+(matches(page[0])?' active':'');sub.href=page[0];sub.textContent=page[1];const subIcon=document.createElement('span');subIcon.className='cert-sub-icon';subIcon.innerHTML=ZimaUI.icon('calendar-clean');sub.prepend(subIcon);if(matches(page[0]))sub.setAttribute('aria-current','page');submenu.append(sub)});
     row.append(a,arrow);nav.append(row,submenu);
    }else nav.append(a);
   }
  });
  document.querySelectorAll('.sidebar').forEach(function(menu){
   const logout=menu.querySelector('#logout');if(logout){logout.classList.add('cert-menu-logout');logout.innerHTML=ZimaUI.icon('box-arrow-right')+'<span>Cerrar sesión</span>'}
   let profile=menu.querySelector('.cert-menu-profile');if(!profile){profile=document.createElement('section');profile.className='cert-menu-profile';const avatar=document.createElement('div');avatar.className='cert-menu-avatar';avatar.setAttribute('aria-hidden','true');avatar.innerHTML='<svg viewBox="0 0 48 48"><circle cx="24" cy="15" r="10"/><path d="M5 43c1-11 8-17 19-17s18 6 19 17c-5 3-12 4-19 4S10 46 5 43z"/></svg>';const name=document.createElement('strong');name.className='cert-menu-user';const access=document.createElement('small');access.className='cert-menu-access';profile.append(avatar,name,access);menu.prepend(profile)}
   profile.querySelector('.cert-menu-user').textContent=menuUser;profile.querySelector('.cert-menu-access').textContent='Acceso actual · '+now;
   const photo=Object.prototype.hasOwnProperty.call(current,'foto')?current.foto:session.foto;ZimaUI.renderAvatar(profile.querySelector('.cert-menu-avatar'),photo);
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
 // El menú puede mostrarse con los permisos de la última sesión; los datos y
 // las acciones siguen esperando la confirmación actual del servidor.
 if(session.token&&(current.granAdmin||current.permisos.length))navigation();
 // Si el almacenamiento local aún no tiene permisos, conserva los enlaces del
 // HTML hasta que responda el servidor; no vacíes el menú durante la consulta.
 // El servidor debe confirmar la sesión antes de mostrar contenido o menús.
 const ready=(async()=>{
  try{
   if(!session.token){location.replace('login.html');return false}
   const isConsolidado=location.pathname.endsWith('consolidado-certificados.html');
   const r=await api(isConsolidado?'consolidadocertificados':'sesion',isConsolidado?{periodo:new URLSearchParams(location.search).get('periodo')||'dia'}:{});if(!r.ok)throw Error(r.error||'Sesión no válida.');
   if(isConsolidado)window.ZimaConsolidadoInicial=r;
   const {rows,...identity}=r;
   current={...identity,permisos:Array.isArray(r.permisos)?r.permisos:[]};
   localStorage.setItem('ZIMA360_SESION',JSON.stringify({...session,...current,token:session.token}));
   const page=location.pathname.split('/').pop()||'dashboard.html';
   if(!puede(routes[page])){
    const home=Object.keys(routes).find(href=>puede(routes[href]));
    if(home){location.replace(home);return false}throw Error('Tu cuenta no tiene accesos asignados. Contacta al gran administrador.');
   }
   if(document.readyState==='loading')await new Promise(resolve=>document.addEventListener('DOMContentLoaded',resolve,{once:true}));
   navigation();document.querySelectorAll('main').forEach(el=>el.inert=false);document.documentElement.classList.add('cert-access-ready');
   startSessionGuard();
   document.dispatchEvent(new Event('zima:ready'));return true;
  }catch(error){
   const main=document.createElement('section'),p=document.createElement('p'),a=document.createElement('a');main.setAttribute('role','alert');main.style.cssText='position:fixed;right:24px;bottom:24px;z-index:9999;max-width:410px;padding:20px;border:1px solid #d7e2ec;border-radius:12px;background:#fff;box-shadow:0 8px 32px #18335425;font:14px/1.5 Arial;color:#183354';
   const retry=document.createElement('button');retry.type='button';retry.textContent='Reintentar conexión';retry.style.cssText='display:block;margin:18px 0;padding:10px 16px;cursor:pointer';retry.addEventListener('click',()=>location.reload());
   p.textContent=error.message;a.href='login.html';a.textContent='Volver al ingreso';main.append(p,retry,a);document.body.append(main);document.documentElement.classList.add('cert-access-ready');return false;
  }
 })();
 window.ZimaAccess={ready,puede,api,get usuario(){return current}};
 document.addEventListener('zima:periodos',event=>{current.permisosEdicionReportes=event.detail;navigation()});
 function startSessionGuard(){
  const key='ZIMA_ACTIVITY_'+session.token,limit=300000;
  let last=Number(localStorage.getItem(key))||Date.now(),sent=Date.now(),ending=false;
  if(Date.now()-last>=limit){expire();return}
  localStorage.setItem(key,String(last));
  async function expire(){if(ending)return;ending=true;document.documentElement.classList.remove('cert-access-ready','cert-shell-ready');try{api('logout',{},true).catch(()=>{})}catch(e){}ZimaUI.clearSession();localStorage.removeItem(key);location.replace('login.html')}
  function check(){const shared=Number(localStorage.getItem(key));if(!shared||Date.now()-shared>=limit){expire();return false}last=shared;return true}
  async function activity(event){if(!event.isTrusted||!check()||document.hidden)return;const now=Date.now();last=now;localStorage.setItem(key,String(now));if(now-sent>60000){sent=now;try{const r=await api('sesion');if(!r.ok)expire()}catch(e){/* La validación obligatoria continúa en cada operación. */}}}
  ['pointerdown','keydown','scroll','touchstart'].forEach(type=>document.addEventListener(type,activity,{passive:true}));
  setInterval(check,1000);window.addEventListener('pageshow',check);document.addEventListener('visibilitychange',check);
  window.addEventListener('storage',e=>{if(e.key===key||e.key==='ZIMA360_SESION')check()});
 }
})();
