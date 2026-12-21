(function(){
 'use strict';
 let enabled=false,printing=false,config=null,saving=false,adminControl=null,revisionConsulta=0;
 function syncAdmin(){
  if(!adminControl)return;
  const button=adminControl.querySelector('button'),state=adminControl.querySelector('[data-print-state]');
  const label=enabled?'Deshabilitar impresión':'Habilitar impresión';if(button.textContent!==label)button.textContent=label;
  const disabled=saving||!config;if(button.disabled!==disabled)button.disabled=disabled;
  const text=saving?'Guardando en la nube…':!config?'No se pudo consultar el permiso. Reintenta la consulta.':enabled?'Impresión habilitada para todos los usuarios.':'Impresión deshabilitada para todos los usuarios.';if(state.textContent!==text)state.textContent=text;
 }
 function sync(){
  document.querySelectorAll('[data-print-id],#printBtn').forEach(button=>{
   const record=button.dataset.printId?certificados.find(c=>String(c.id)===button.dataset.printId):certificadoActual;
   const disabled=!enabled||!record||String(record.estado).toUpperCase()==='ANULADO';
   if(button.disabled!==disabled)button.disabled=disabled;
   const title=enabled?'Imprimir certificado':'Impresión deshabilitada por el gran administrador';if(button.title!==title)button.title=title;
  });
  const admin=window.ZimaAccess?.usuario?.granAdmin===true;
  const note=document.getElementById('printPolicyNote'),message=!config?'Consultando el permiso de impresión. Si no se actualiza, pulsa Actualizar.':enabled?'Impresión habilitada por el gran administrador. También puedes descargar el certificado en Excel.':admin?'La impresión está deshabilitada. Puedes habilitarla desde el control de impresión del Historial de certificados.':'La impresión está deshabilitada. Puedes generar certificados y descargarlos en Excel. Solicita la habilitación al gran administrador.';if(note&&note.textContent!==message)note.textContent=message;
  if(!enabled){const output=document.getElementById('printDocument');if(output?.childNodes.length)output.replaceChildren()}
  syncAdmin();
 }
 async function refresh(){if(saving)return;const request=++revisionConsulta;try{const r=await ZimaAccess.api('configuracionsistema',{consulta:Date.now()});if(request!==revisionConsulta)return;config=r.ok&&r.config?r.config:null;enabled=config?.printEnabled===true}catch(e){if(request!==revisionConsulta)return;config=null;enabled=false}sync()}
 async function toggle(){
  if(saving||!config||ZimaAccess.usuario.granAdmin!==true)return;
  const next={...config,printEnabled:!enabled};saving=true;++revisionConsulta;syncAdmin();
  try{
   const r=await ZimaAccess.api('guardarconfiguracionsistema',{config:next,revision:config.updatedAt||''},true);
   if(!r.ok||!r.config)throw Error(r.error||'No se pudo confirmar el cambio de impresión.');
   config=r.config;enabled=config.printEnabled===true;aviso(enabled?'Impresión habilitada para todo el sistema. Cambio guardado en la nube.':'Impresión deshabilitada para todo el sistema. Cambio guardado en la nube.');
  }catch(e){config=null;enabled=false;aviso(e.message+' Reintenta la consulta antes de volver a guardar.',true)}finally{saving=false;sync()}
 }
 const original=descargarPDF;
 descargarPDF=async function(certificado){
  if(printing)return;
  if(!enabled){aviso('La impresión está deshabilitada por el gran administrador.',true);return}
  printing=true;
  try{const r=await ZimaAccess.api('autorizarimpresioncertificado',{certificadoId:certificado.id},true);if(!r.ok)throw Error(r.error||'No se autorizó la impresión.');original(r.certificado)}catch(e){aviso(e.message,true);await refresh()}finally{printing=false}
 };
 async function initialize(){
  if(!await ZimaAccess.ready)return;
  if(location.pathname.endsWith('historial-certificados.html')&&ZimaAccess.usuario.granAdmin===true){
   adminControl=document.createElement('section');adminControl.className='print-admin-control';adminControl.setAttribute('aria-label','Administración de impresión');
   adminControl.innerHTML='<div><span class="print-admin-label">GRAN ADMINISTRADOR</span><h2>Impresión de certificados</h2><p data-print-state role="status" aria-live="polite">Consultando permiso en la nube…</p><small>Este control se aplica a todo el sistema. Generar certificados y descargar Excel siguen disponibles.</small></div><div class="print-admin-actions"><button type="button" class="btn primary" disabled>Habilitar impresión</button><button type="button" class="btn" data-print-reload>Consultar estado</button></div>';
   document.getElementById('historyPanel').before(adminControl);
   adminControl.querySelector('button').addEventListener('click',toggle);
   adminControl.querySelector('[data-print-reload]').addEventListener('click',refresh);
  }
  if(location.pathname.endsWith('certificacion-recaudo.html'))document.body.classList.add('banking-recaudo');
  const actions=document.getElementById('printBtn')?.closest('.panel');
  if(actions){const note=document.createElement('p');note.id='printPolicyNote';note.className='print-policy-note';actions.append(note)}
  new MutationObserver(sync).observe(document.querySelector('.page'),{childList:true,subtree:true,attributes:true,attributeFilter:['disabled']});
  document.getElementById('refreshBtn')?.addEventListener('click',refresh);
  sync();refresh();setInterval(refresh,15000);
 }
 initialize();
 document.addEventListener('zima:system-config',event=>{++revisionConsulta;config=event.detail;enabled=config?.printEnabled===true;sync()});
 window.addEventListener('storage',event=>{if(event.key==='ZIMA_SYSTEM_CONFIG_CHANGED')refresh()});
 window.addEventListener('focus',()=>{if(window.ZimaAccess)refresh()});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&window.ZimaAccess)refresh()});
})();
