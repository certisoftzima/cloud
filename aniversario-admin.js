(async function(){
 'use strict';
 if(!await ZimaAccess.ready||!ZimaAccess.usuario.granAdmin)return;
 const hub=document.querySelector('.settings-hub');if(!hub)return;
 const css=document.createElement('link');css.rel='stylesheet';css.href='aniversario-admin.css?v=20261216-anniversary1';document.head.appendChild(css);
 const section=document.createElement('details');section.className='anniversary-settings';section.id='anniversarySettings';
 section.innerHTML='<summary><span class="anniversary-settings-icon" aria-hidden="true">1</span><span><strong>Versión aniversario</strong><small>Diseño especial de SftSoftware y sus filiales</small></span><span aria-hidden="true">⌄</span></summary><div class="anniversary-settings-body"><div class="anniversary-settings-preview"><img src="img/sft-anniversary-wordmark.svg" alt="SftSoftware" width="620" height="125"><span>UN AÑO CRECIENDO JUNTOS</span></div><p>Activa el diseño aniversario del inicio de sesión y la pantalla de carga. La fecha se aplica a las 00:00, hora de Colombia.</p><form id="anniversaryForm"><fieldset disabled><label class="anniversary-switch"><input id="anniversaryEnabled" type="checkbox"> Habilitar versión aniversario</label><div class="anniversary-date-fields"><label>Activar a partir del<input id="anniversaryStart" type="date" min="2026-12-20" required></label><label>Volver al diseño habitual el <small>(opcional)</small><input id="anniversaryEnd" type="date"></label></div><p class="anniversary-config-state" id="anniversaryConfigState"></p><div class="anniversary-settings-actions"><a href="login.html?vista=aniversario" target="_blank" rel="noopener" id="anniversaryPreview">Vista previa del login y la carga ↗</a><button type="submit" id="anniversarySave">Guardar configuración</button></div></fieldset></form><p id="anniversaryNotice" role="status" aria-live="polite">Consultando configuración…</p><button type="button" id="anniversaryRetry" hidden>Reintentar consulta</button></div>';
 hub.appendChild(section);
 const $=id=>section.querySelector('#'+id),form=$('anniversaryForm'),fieldset=form.querySelector('fieldset');
 let offset=0,saving=false;
 function state(){
  const start=$('anniversaryStart').value,end=$('anniversaryEnd').value;
  const dateLabel=value=>value?new Intl.DateTimeFormat('es-CO',{dateStyle:'long',timeZone:'America/Bogota'}).format(new Date(value+'T12:00:00Z')):'';
  $('anniversaryEnd').min=start?new Date(Date.parse(start+'T12:00:00Z')+86400000).toISOString().slice(0,10):'2026-12-21';
  $('anniversaryConfigState').textContent=!$('anniversaryEnabled').checked?'Desactivada. Se mostrará el diseño habitual.':!start?'Selecciona una fecha de inicio.':Date.now()+offset<Date.parse(start+'T00:00:00-05:00')?'Programada para el '+dateLabel(start)+' · hora de Colombia.':end&&Date.now()+offset>=Date.parse(end+'T00:00:00-05:00')?'El periodo aniversario ha finalizado.':'Versión aniversario activa'+(end?' hasta el '+dateLabel(end):'. Permanecerá activa hasta que la desactives.');
 }
 function apply(r){offset=Number(r.serverNow)-Date.now();if(!Number.isFinite(offset))offset=0;$('anniversaryEnabled').checked=r.config.enabled;$('anniversaryStart').value=r.config.startDate;$('anniversaryEnd').value=r.config.endDate||'';state()}
 async function load(){fieldset.disabled=true;$('anniversaryRetry').hidden=true;try{const r=await ZimaAccess.api('configuracionaniversario');if(!r.ok)throw Error(r.error);apply(r);fieldset.disabled=false;$('anniversaryNotice').textContent='La vista previa no activa el diseño para los demás usuarios.'}catch(e){$('anniversaryNotice').textContent=e.message||'No fue posible consultar la configuración.';$('anniversaryRetry').hidden=false}}
 form.addEventListener('change',state);
 form.addEventListener('submit',async event=>{
  event.preventDefault();if(saving||!form.reportValidity())return;
  saving=true;fieldset.disabled=true;$('anniversaryNotice').textContent='Guardando configuración…';
  try{
   const r=await ZimaAccess.api('guardaraniversario',{enabled:$('anniversaryEnabled').checked,startDate:$('anniversaryStart').value,endDate:$('anniversaryEnd').value},true);
   if(!r.ok)throw Error(r.error);apply(r);localStorage.setItem('ZIMA_ANNIVERSARY_CONFIG',JSON.stringify({config:r.config}));$('anniversaryNotice').textContent=r.mensaje;
  }catch(e){$('anniversaryNotice').textContent=e.message||'No se pudo confirmar el guardado.'}finally{saving=false;fieldset.disabled=false}
 });
 $('anniversaryRetry').addEventListener('click',load);await load();
})();
