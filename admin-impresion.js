(async function(){
 'use strict';
 if(!await ZimaAccess.ready||ZimaAccess.usuario.granAdmin!==true)return;
 const panel=document.getElementById('adminPrintSettings');if(!panel)return;
 panel.hidden=false;
 const status=panel.querySelector('[data-status]'),toggle=panel.querySelector('[data-toggle]'),retry=panel.querySelector('[data-retry]');
 let config=null,saving=false;
 function render(){toggle.disabled=!config||saving;toggle.textContent=config?.printEnabled===true?'Deshabilitar impresión':'Habilitar impresión'}
 async function load(){toggle.disabled=true;status.textContent='Consultando permiso en la nube…';try{const r=await ZimaAccess.api('configuracionsistema');if(!r.ok||!r.config)throw Error(r.error||'El servidor no devolvió la configuración.');config=r.config;status.textContent=config.printEnabled===true?'Estado actual: impresión habilitada para todo el sistema.':'Estado actual: impresión deshabilitada para todo el sistema.'}catch(e){config=null;status.textContent=e.message}render()}
 toggle.addEventListener('click',async()=>{
  if(!config||saving)return;saving=true;retry.disabled=true;render();status.textContent='Guardando cambio en la nube…';
  try{const r=await ZimaAccess.api('guardarconfiguracionsistema',{config:{...config,printEnabled:config.printEnabled!==true},revision:config.updatedAt||''},true);if(!r.ok||!r.config)throw Error(r.error||'No se pudo confirmar el guardado.');config=r.config;status.textContent=config.printEnabled===true?'Guardado en la nube: impresión habilitada para todo el sistema.':'Guardado en la nube: impresión deshabilitada para todo el sistema.'}catch(e){config=null;status.textContent=e.message+' Pulsa Consultar estado antes de reintentar.'}finally{saving=false;retry.disabled=false;render()}
 });
 retry.addEventListener('click',load);await load();
})();
