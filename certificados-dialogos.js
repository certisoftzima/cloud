(function(){
 'use strict';
 let dialog,busy=false,current=null,mode='';
 function close(){if(!busy){dialog.close();dialog.remove();dialog=null}}
 function open(id,operation){
  if(dialog)return;
  current=certificados.find(c=>String(c.id)===String(id));
  if(!current||current.estado==='ANULADO'||!ZimaAccess.puede('certificados'))return;
  mode=operation;
  dialog=document.createElement('dialog');dialog.className='certificate-dialog';
  dialog.setAttribute('aria-labelledby','certificateDialogTitle');
  const cancel=operation==='anular';
  dialog.innerHTML=`<form><header><div><span class="certificate-dialog-kicker">${cancel?'ANULACIÓN':'CORRECCIÓN'} DE CERTIFICADO</span><h2 id="certificateDialogTitle">${esc(current.id)}</h2><p>${esc(current.peaje)} · ${esc(current.fechaDesde)} al ${esc(current.fechaHasta)}</p></div><button type="button" data-close aria-label="Cerrar ventana">×</button></header><div class="certificate-dialog-body">${cancel?'<p class="certificate-dialog-warning">El certificado quedará anulado y dejará de sumar en los totales. El registro se conservará en el historial y no podrá editarse ni reactivarse.</p><label class="certificate-dialog-reason">Motivo de anulación <small>(opcional)</small><textarea name="motivo" maxlength="500" rows="3" placeholder="Describe el motivo de la anulación"></textarea></label>':`<p>Actualiza las fechas de abono y los valores. El consecutivo, los peajes y el periodo se conservan.</p><div class="certificate-dialog-rows">${(current.detalle||[]).map((d,i)=>`<fieldset data-detail-index="${i}"><legend>${esc(d.peaje||current.peaje)} · ${esc(d.fechaRecaudo)}</legend><label>Fecha de abono<input type="date" name="abono${i}" value="${esc(fechaISO(d.fechaAbono||current.fechaAbono))}" required></label><label>Entregado (COP)<input type="number" name="entregado${i}" min="0" step="1" value="${esc(d.totalEntregado??d.totalRecaudo??'')}" required></label><label>FOSEVI (COP)<input type="number" name="fosevi${i}" min="0" step="1" value="${esc(d.totalIpRev??'')}" required></label></fieldset>`).join('')}</div>`}<p data-dialog-status role="status" aria-live="polite"></p></div><footer><button type="button" data-close>Cancelar</button>${cancel?'<button type="submit" class="danger" value="anular">Confirmar anulación</button>':'<button type="submit" value="guardar">Guardar cambios</button><button type="submit" class="primary" value="descargar">Guardar y descargar Excel</button>'}</footer></form>`;
  document.body.append(dialog);
  dialog.querySelectorAll('[data-close]').forEach(b=>b.onclick=close);
  dialog.addEventListener('cancel',e=>{e.preventDefault();close()});
  dialog.querySelector('form').onsubmit=submit;
  dialog.showModal();
 }
 async function submit(event){
  event.preventDefault();if(busy)return;
  const form=event.currentTarget,status=dialog.querySelector('[data-dialog-status]'),download=event.submitter?.value==='descargar';
  if(!form.reportValidity())return;
  let payload,action;
  if(mode==='anular'){action='anularcertificadorecaudo';payload={certificadoId:current.id,motivo:form.elements.namedItem('motivo').value.trim()}}
  else{
   if(!current.detalle?.length){status.textContent='Este certificado no contiene detalle para corregir. Actualiza el historial.';return}
   const detalle=current.detalle.map((d,i)=>({...d,peaje:d.peaje||current.peaje,fechaRecaudo:fechaISO(d.fechaRecaudo),fechaAbono:form.elements.namedItem('abono'+i).value,totalEntregado:form.elements.namedItem('entregado'+i).value,totalIpRev:form.elements.namedItem('fosevi'+i).value}));
   if(detalle.some(d=>![d.totalEntregado,d.totalIpRev].every(v=>v!==''&&Number.isSafeInteger(Number(v))&&Number(v)>=0))){status.textContent='Ingresa valores enteros mayores o iguales a cero.';return}
   action='guardarcertificadorecaudo';payload={certificadoId:current.id,peaje:current.peaje,fechaDesde:current.fechaDesde,fechaHasta:current.fechaHasta,detalleCorregido:detalle};
  }
  busy=true;dialog.querySelectorAll('button').forEach(b=>b.disabled=true);status.textContent='Guardando…';
  try{
   const result=await ZimaAccess.api(action,payload,true);if(!result.ok)throw Error(result.error||'No se pudo guardar el cambio.');
   const saved=mode==='anular'?{...current,estado:'ANULADO'}:{...current,detalle:result.detalle||payload.detalleCorregido,totalEntregadoTransbank:result.totalEntregado,totalIpRevTransbank:result.totalIpRev,totalRecaudoTransbank:result.totalRecaudo};
   certificados=certificados.map(c=>String(c.id)===String(saved.id)?saved:c);current=saved;pintarHistorial();
   if(download&&!await window.ZimaDescargarExcel(saved)){
    status.textContent='Cambios guardados. No se pudo descargar el Excel; puedes volver a descargarlo desde el historial.';
    busy=false;dialog.querySelectorAll('button').forEach(b=>b.disabled=false);return;
   }
   const message=mode==='anular'?'Certificado anulado. El registro se conserva en el historial.':'Certificado actualizado.';
   busy=false;close();aviso(message);
  }catch(e){status.textContent=e.message}
  finally{busy=false;if(dialog)dialog.querySelectorAll('button').forEach(b=>b.disabled=false)}
 }
 document.addEventListener('click',e=>{const button=e.target.closest('[data-edit-certificate]');if(button)open(button.dataset.editCertificate,'editar')});
 window.ZimaCertDialog={anular:id=>open(id,'anular')};
})();
