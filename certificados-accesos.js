(function(){
 'use strict';
 document.body.classList.add('jefe-menu-limpio');
 document.querySelectorAll('main').forEach(el=>el.inert=true);
 document.querySelectorAll('.sidebar').forEach(function(menu){menu.classList.add('cert-menu')});
 const routes={'peajes.html':'peajes','dashboard.html':'panel','ajuste-fosevi.html':'tarifasFosevi','ingreso-transbank.html':'ingresoTransbank','auditoria-valores.html':'auditoriaValores','certificacion-recaudo.html':'certificados','historial-certificados.html':'historial','soporte.html':'soporte','usuarios.html':'usuarios','perfil.html':'perfil'};
 routes['informes-diarios.html']='informesAdmin';
 routes['configuracion-sistema.html']='sistemaConfig';
 const labels={informesAdmin:'Informes diarios',peajes:'Gestionar peajes',sistemaConfig:'Configuraci\u00f3n de sistema',panel:'Panel',tarifasFosevi:'Ajuste FOSEVI',ingresoTransbank:'Ingreso Transbank',auditoriaValores:'Auditoría de valores',certificados:'Certificados',historial:'Historial',soporte:'Soporte',usuarios:'Usuarios y permisos',perfil:'Mi perfil'};
 const adminSections=['peajes','tarifasFosevi','ingresoTransbank','auditoriaValores'];

 const session=ZimaUI.getSupportSession();
 let current={...session,permisos:Array.isArray(session.permisos)?session.permisos:[],granAdmin:session.granAdmin===true};
 const style=document.createElement('style');style.textContent='';document.head.append(style);
 function puede(p){if(p==='peajes')return current.granAdmin||['peajesCrear','peajesEditar','peajesEliminar'].some(k=>current.permisos.includes(k));if(['reportes','reportesConfig'].includes(p))return false;if(p==='informesAdmin'||p==='sistemaConfig')return current.granAdmin===true;if(p==='auditoriaValores'&&!current.granAdmin&&!['ADMIN','ADMINISTRADOR','GRAN_ADMIN'].includes(String(current.rol||'').toUpperCase()))return false;if(p==='usuarios'&&current&&(adminSections.some(key=>current.permisos.includes(key))||['peajesCrear','peajesEditar','peajesEliminar'].some(key=>current.permisos.includes(key))))return true;return Boolean(current&&(p==='perfil'||current.granAdmin||current.permisos.includes(p)))}
 const pendingReads=new Map();
 function api(action,data={},write=false){
  if(write)return requestOnce(action,data,true).then(result=>{
   if(result?.ok){
    if(action==='guardarconfiguracionsistema'&&result.config){
     document.dispatchEvent(new CustomEvent('zima:system-config',{detail:result.config}));
     try{localStorage.setItem('ZIMA_SYSTEM_CONFIG_CHANGED',JSON.stringify({revision:result.config.updatedAt,nonce:Date.now()+Math.random()}))}catch(e){}
    }
    document.dispatchEvent(new Event('zima:change'));
   }
   return result;
  });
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
  const admin=current.granAdmin===true;
  const support=String(current.rol||'').trim().toUpperCase()==='SOPORTE';
  document.body.classList.toggle('cert-admin-orange',admin);
  document.body.classList.toggle('cert-team-brand',admin||support);
  const menuUser=current.nombre||session.nombre||session.usuario||'Usuario ZIMA';
  const now=new Intl.DateTimeFormat('es-CO',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}).format(new Date());
  document.querySelectorAll('nav.main-nav').forEach(nav=>{
   nav.classList.add('cert-menu-links');
   const permitidas=Object.entries(routes).filter(function(entry){return entry[0]!=='consolidado-certificados.html'&&adminSections.indexOf(entry[1])===-1&&puede(entry[1])});
   nav.replaceChildren();
   const heading=document.createElement('div');heading.className='cert-menu-heading';heading.textContent='MENÚ PRINCIPAL';nav.append(heading);
   for(const [href,p]of permitidas){
    const a=document.createElement('a');a.className='nav-item cert-menu-link'+(location.pathname.endsWith(href)?' active':'');a.href=href;
    const delegatedTolls=p==='usuarios'&&!current.granAdmin&&puede('peajes');
    if(delegatedTolls){a.href='peajes.html';a.classList.toggle('active',location.pathname.endsWith('peajes.html'))}
    if(p==='usuarios'&&adminSections.includes(routes[location.pathname.split('/').pop()]))a.classList.add('active');
    const icon=document.createElement('span');icon.className='nav-icon cert-menu-icon';icon.setAttribute('aria-hidden','true');icon.innerHTML=ZimaUI.icon({informesAdmin:'file-earmark-spreadsheet',peajes:'geo-alt',panel:'grid-1x2',reportes:'file-earmark-spreadsheet',certificados:'patch-check',historial:'clock-history',soporte:'headset',usuarios:'people',perfil:'person-circle'}[p]);
    const text=document.createElement('span');text.className='cert-menu-label';text.textContent=delegatedTolls?'Edici\u00f3n de datos de peajes':p==='usuarios'&&!current.granAdmin?'Configuraci\u00f3n':labels[p];
    const pages=[];
    const hasPanelSubmenu=pages.length>0;
    const arrow=hasPanelSubmenu?document.createElement('button'):document.createElement('span');arrow.className='cert-menu-arrow';arrow.setAttribute('aria-hidden',hasPanelSubmenu?'false':'true');arrow.innerHTML=ZimaUI.icon('chevron-down');
    a.append(icon,text);if(!hasPanelSubmenu)a.append(arrow);if(p==='perfil')a.classList.add('cert-menu-profile-link');
    if(hasPanelSubmenu){
     const row=document.createElement('div'),submenu=document.createElement('div');row.className='cert-menu-panel-row';submenu.className='cert-menu-submenu';submenu.dataset.menu=p;
     const matches=target=>{const url=new URL(target,location.href);return url.pathname===location.pathname&&(!url.search||url.search===location.search)};
     const activeSection=pages.some(page=>matches(page[0]));
     // Mantén visible el grupo de navegación al que pertenece la página activa.
     submenu.hidden=true;
     arrow.type='button';arrow.setAttribute('aria-label',(submenu.hidden?'Mostrar':'Ocultar')+' opciones de '+labels[p]);arrow.setAttribute('aria-expanded',String(!submenu.hidden));
     arrow.addEventListener('click',event=>{event.preventDefault();event.stopPropagation();submenu.hidden=!submenu.hidden;arrow.setAttribute('aria-expanded',String(!submenu.hidden));arrow.setAttribute('aria-label',(submenu.hidden?'Mostrar':'Ocultar')+' opciones de '+labels[p])});
     if(activeSection)a.classList.add('active');
     pages.forEach(page=>{const sub=document.createElement('a');sub.className='cert-menu-sub-link'+(matches(page[0])?' active':'');sub.href=page[0];sub.textContent=page[1];const subIcon=document.createElement('span');subIcon.className='cert-sub-icon';subIcon.innerHTML=ZimaUI.icon('calendar-clean');sub.prepend(subIcon);if(matches(page[0]))sub.setAttribute('aria-current','page');submenu.append(sub)});
     row.append(a,arrow);nav.append(row,submenu);
    }else nav.append(a);
   }
   const manual=document.createElement('a');manual.className='nav-item cert-menu-link';manual.href='manual-usuario.html';
   manual.addEventListener('click',event=>{
    event.preventDefault();
    let viewer=document.getElementById('zimaManualViewer');
    if(!viewer){
     viewer=document.createElement('dialog');viewer.id='zimaManualViewer';viewer.setAttribute('aria-label','Manual de uso');viewer.style.cssText='width:96vw;max-width:1400px;height:94vh;max-height:94vh;padding:0;border:1px solid #cdd9e4;border-radius:12px;background:#fff;color:#173858;';
     const layout=document.createElement('div');layout.style.cssText='display:flex;flex-direction:column;height:100%;min-height:0';
     const bar=document.createElement('div');bar.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:12px;padding:12px 18px;border-bottom:1px solid #cdd9e4;background:#f7f9fc';
     const title=document.createElement('strong');title.textContent='Manual de uso';
     const close=document.createElement('button');close.type='button';close.textContent='Volver al sistema';close.style.cssText='padding:10px 16px;border:1px solid #173858;border-radius:8px;background:#173858;color:white;cursor:pointer;font:inherit';close.addEventListener('click',()=>viewer.close());
     const frame=document.createElement('iframe');frame.title='Contenido del manual de uso';frame.src='manual-usuario.html';frame.style.cssText='width:100%;flex:1;min-height:0;border:0;background:#edf1f5';
     bar.append(title,close);layout.append(bar,frame);viewer.append(layout);document.body.append(viewer);
    }
    viewer.showModal();
   });
   const manualIcon=document.createElement('span');manualIcon.className='nav-icon cert-menu-icon';manualIcon.setAttribute('aria-hidden','true');manualIcon.innerHTML=ZimaUI.icon('journal-check');
   const manualLabel=document.createElement('span');manualLabel.className='cert-menu-label';manualLabel.textContent='Manual de uso';manual.append(manualIcon,manualLabel);nav.append(manual);
  });
  document.querySelectorAll('.sidebar').forEach(function(menu){
   let brand=menu.querySelector('.brand-block');
   if(!brand){const copy=menu.querySelector('.brand-copy');brand=document.createElement('div');brand.className='brand-block cert-menu-brand';const mark=document.createElement('div');mark.className='brand-mark';const logo=document.createElement('img');logo.className='zima-menu-logo';logo.src='img/logo-zima-menu.png';logo.alt='CERTISOFZIMA';mark.append(logo);if(copy){copy.parentNode.insertBefore(brand,copy);brand.append(mark,copy)}else{const name=document.createElement('div'),strong=document.createElement('strong'),caption=document.createElement('span');name.className='brand-copy';strong.textContent='CERTISOFZIMA';caption.textContent='GESTIÓN DE CERTIFICADOS';name.append(strong,caption);brand.append(mark,name);menu.prepend(brand)}}
   if(!brand.querySelector('img')){const mark=document.createElement('div');mark.className='brand-mark';const logo=document.createElement('img');logo.className='zima-menu-logo';logo.src='img/logo-zima-menu.png';logo.alt='CERTISOFZIMA';mark.append(logo);brand.prepend(mark)}
   const logout=menu.querySelector('#logout');if(logout){logout.classList.add('cert-menu-logout');logout.innerHTML=ZimaUI.icon('box-arrow-right')+'<span>Cerrar sesión</span>'}
   let profile=menu.querySelector('.cert-menu-profile');if(!profile){profile=document.createElement('section');profile.className='cert-menu-profile';const avatar=document.createElement('div');avatar.className='cert-menu-avatar';avatar.setAttribute('aria-hidden','true');avatar.innerHTML='<svg viewBox="0 0 48 48"><circle cx="24" cy="15" r="10"/><path d="M5 43c1-11 8-17 19-17s18 6 19 17c-5 3-12 4-19 4S10 46 5 43z"/></svg>';const name=document.createElement('strong');name.className='cert-menu-user';const access=document.createElement('small');access.className='cert-menu-access';profile.append(avatar,name,access);menu.prepend(profile)}
   profile.querySelector('.cert-menu-user').textContent=menuUser;profile.querySelector('.cert-menu-access').textContent='Acceso actual · '+now;
   const photo=Object.prototype.hasOwnProperty.call(current,'foto')?current.foto:session.foto;ZimaUI.renderAvatar(profile.querySelector('.cert-menu-avatar'),photo);
   let footer=menu.querySelector('.cert-menu-footer');if(!footer){footer=document.createElement('div');footer.className='cert-menu-footer';menu.append(footer)}
   footer.replaceChildren();const copyright=document.createElement('div');copyright.textContent='© '+new Date().getFullYear()+' CERTISOFZIMA · v4.1.0';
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
   if(page==='usuarios.html'&&!current.granAdmin&&puede('peajes')){location.replace('peajes.html');return false}
   if(!puede(routes[page])){
    const home=Object.keys(routes).find(href=>puede(routes[href]));
    if(home){location.replace(home);return false}throw Error('Tu cuenta no tiene accesos asignados. Contacta al gran administrador.');
   }
   if(document.readyState==='loading')await new Promise(resolve=>document.addEventListener('DOMContentLoaded',resolve,{once:true}));
   navigation();document.querySelectorAll('main').forEach(el=>el.inert=false);document.documentElement.classList.add('cert-access-ready');
   startSessionGuard();
   document.dispatchEvent(new Event('zima:ready'));return true;
  }catch(error){
   const expired=/sesi[oó]n.*expir/i.test(error.message||'');
   const main=document.createElement('section'),heading=document.createElement('h2'),p=document.createElement('p'),a=document.createElement('a');main.setAttribute('role','alert');main.style.cssText='position:fixed;right:24px;bottom:24px;z-index:9999;width:min(410px,calc(100vw - 32px));padding:22px 24px;border:1px solid #d8e3ee;border-radius:16px;background:linear-gradient(145deg,#fff,#f8fbff);box-shadow:0 16px 44px #18335424;font:14px/1.55 Arial,sans-serif;color:#183354';
   heading.textContent=expired?'Tu sesión terminó':'No pudimos conectar';heading.style.cssText='margin:0 0 7px;font-size:17px;line-height:1.3;color:#173858';
   p.textContent=expired?'Por seguridad, vuelve a ingresar para continuar.':'Revisa tu conexión e inténtalo de nuevo.';p.style.cssText='margin:0;color:#61758b';
   const retry=document.createElement('button');retry.type='button';retry.textContent='Intentar de nuevo';retry.style.cssText='display:block;margin:17px 0 14px;padding:10px 16px;border:0;border-radius:9px;background:#1765a6;color:#fff;font-weight:700;cursor:pointer;box-shadow:0 4px 10px #1765a633';retry.addEventListener('click',()=>location.reload());
   a.href='login.html';a.textContent='Volver al inicio de sesión';a.style.cssText='color:#1765a6;font-weight:650;text-underline-offset:3px';main.append(heading,p,retry,a);document.body.append(main);document.documentElement.classList.add('cert-access-ready');return false;
  }
 })();
 window.ZimaAccess={ready,puede,api,get usuario(){return current}};
 document.addEventListener('zima:periodos',event=>{current.permisosEdicionReportes=event.detail;navigation()});
 function startSessionGuard(){
  const key='ZIMA_ACTIVITY_'+session.token;
  const read=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
  const write=(k,v)=>{try{localStorage.setItem(k,String(v))}catch(e){}};
  let last=Number(read(key))||Date.now(),sent=Date.now(),written=last,ending=false,pinging=false,notice,noticeText,noticeButton,noticeKind='';
  function storedToken(){try{return JSON.parse(read('ZIMA360_SESION')||'null')?.token||null}catch(e){return null}}
  function switchSession(){
   if(ending)return true;
   const token=storedToken();if(!token||token===session.token)return false;
   // Una pestaña antigua nunca debe borrar la sesión recién creada en otra.
   ending=true;document.querySelectorAll('main').forEach(el=>el.inert=true);location.reload();return true;
  }
  function hideNotice(){if(notice)notice.hidden=true;noticeKind=''}
  function showNotice(kind,text){
   if(!notice){
    notice=document.createElement('section');notice.className='zima-session-notice no-print';notice.setAttribute('role','alert');
    notice.style.cssText='position:fixed;right:16px;bottom:20px;z-index:11000;width:min(390px,calc(100vw - 32px));padding:17px;border:1px solid #e0bb70;border-radius:13px;background:#fff9eb;color:#614617;box-shadow:0 10px 35px #18335424;font:13px/1.6 Arial,sans-serif';
    noticeText=document.createElement('p');noticeText.style.margin='0 0 10px';noticeButton=document.createElement('button');noticeButton.type='button';noticeButton.style.cssText='padding:8px 13px;border:1px solid #c6953a;border-radius:8px;background:#fff;color:#614617;font-weight:700;cursor:pointer';
    noticeButton.addEventListener('click',event=>{if(!event.isTrusted)return;activity(event,true);void heartbeat(true)});
    notice.append(noticeText,noticeButton);document.body.append(notice);
   }
   noticeKind=kind;notice.hidden=false;noticeText.textContent=text;noticeButton.textContent=kind==='idle'?'Seguir trabajando':'Reintentar conexión';
  }
  function expire(reason){
   if(ending||switchSession())return;ending=true;
   document.querySelectorAll('main').forEach(el=>el.inert=true);
   document.documentElement.classList.remove('cert-access-ready','cert-shell-ready');
   try{sessionStorage.setItem('ZIMA_LOGOUT_REASON',reason)}catch(e){}
   try{api('logout',{},true).catch(()=>{})}catch(e){}
   ZimaUI.clearSession();try{localStorage.removeItem(key)}catch(e){}location.replace('login.html');
  }
  async function heartbeat(force=false){
   const now=Date.now();if(ending||pinging||document.hidden||(!force&&(now-sent<45000||now-last>45000)))return;
   pinging=true;sent=now;
   try{
    const result=await api('sesion');
    if(switchSession()||ending)return;
    if(result.ok){if(noticeKind==='connection')hideNotice();return}
    const error=String(result.error||result.mensaje||'');
    if(['SESSION_EXPIRED','ACCOUNT_DISABLED','PASSWORD_CHANGED'].includes(result.code)||/sesi[oó]n.*expir|cuenta.*inactiva|sin acceso a Certificados|contrase[nñ]a cambi[oó]/i.test(error)){
     expire(error||'Tu sesión dejó de ser válida. Inicia sesión nuevamente.');return;
    }
    showNotice('connection','No pudimos verificar la conexión. Puedes reintentar; tu trabajo permanece en pantalla.');
   }catch(e){if(!ending)showNotice('connection','La conexión está tardando. Reintenta sin cerrar tu trabajo.')}
   finally{pinging=false}
  }
  function check(){
   if(ending||switchSession())return false;
   const shared=Number(read(key));if(Number.isFinite(shared)&&shared>last)last=shared;
   void heartbeat();return true;
  }
  function activity(event,fromNotice=false){
   if(!fromNotice&&event.target?.closest?.('.zima-session-notice'))return;
   if(!event.isTrusted||document.hidden||!check())return;
   const now=Date.now();last=now;
   // Capturar también scroll interno e input; limitar las escrituras por movimiento.
   if(now-written>=3000){write(key,now);written=now}
   if(noticeKind==='idle')hideNotice();void heartbeat();
  }
  if(!check())return;write(key,last);
  ['pointerdown','pointermove','keydown','input','scroll','wheel','touchstart','touchmove'].forEach(type=>document.addEventListener(type,activity,{passive:true,capture:true}));
  setInterval(check,1000);window.addEventListener('pageshow',check);document.addEventListener('visibilitychange',check);
  window.addEventListener('storage',event=>{
   if(ending)return;
   if(event.key==='ZIMA360_SESION'&&!event.newValue){expire('La sesión se cerró desde otra pestaña. Inicia sesión para continuar.');return}
   if(event.key===key||event.key==='ZIMA360_SESION')check();
  });
 }
})();
