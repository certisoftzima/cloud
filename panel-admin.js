async function iniciarValoresAdmin(root,page){
 'use strict';
 if(!await ZimaAccess.ready)return;
 const $=id=>root.getElementById(id),esc=ZimaUI.escapeHtml;
 const money=value=>new Intl.NumberFormat('es-CO',{style:'currency',currency:'COP',maximumFractionDigits:0}).format(Number(value)||0);
 const show=(message,error=false)=>{$('status').textContent=message;$('status').classList.toggle('error',error)};
 const api=(action,data={},write=false)=>ZimaAccess.api(action,data,write);
 const logout=$('logout');if(logout)logout.addEventListener('click',()=>ZimaUI.confirmLogout());

 if(page==='tarifas'){
  const form=$('rateForm');
  async function load(){const r=await api('tarifasfosevi');if(!r.ok)throw Error(r.error);$('rateRows').innerHTML=r.rows.length?r.rows.map(x=>`<tr><td>${x.anio}</td><td class="numeric">${money(x.valorPorVehiculo)}</td><td>${esc(x.actualizadoPor||'—')}</td><td>${x.actualizadoEn?new Date(x.actualizadoEn).toLocaleString('es-CO'):'—'}</td><td><button class="edit-row" type="button" data-edit="${x.anio}" data-value="${x.valorPorVehiculo}">Editar</button></td></tr>`).join(''):'<tr><td class="admin-empty" colspan="5">Aún no hay tarifas registradas.</td></tr>'}
  try{await load()}catch(e){show(e.message,true)}
  $('rateRows').addEventListener('click',e=>{const b=e.target.closest('[data-edit]');if(b){$('year').value=b.dataset.edit;$('rate').value=b.dataset.value;form.scrollIntoView({behavior:'smooth',block:'center'})}});
  form.addEventListener('submit',async e=>{e.preventDefault();const b=$('saveRate');b.disabled=true;show('Guardando tarifa…');try{const r=await api('guardartarifafosevi',{anio:$('year').value,valorPorVehiculo:$('rate').value},true);if(!r.ok)throw Error(r.error);show(r.mensaje);form.reset();await load()}catch(x){show(x.message,true)}finally{b.disabled=false}});
 }
 if(page==='diario'){
  let rows=[],rates=[];
  const form=$('dailyForm');
  function showPreview(){const year=Number(($('date').value||'').slice(0,4)),rate=rates.find(r=>r.anio===year);const count=Number($('vehicles').value||0);$('foseviPreview').textContent=rate?`${count.toLocaleString('es-CO')} vehículos × ${money(rate.valorPorVehiculo)} = ${money(count*rate.valorPorVehiculo)} FOSEVI`:'Define primero la tarifa FOSEVI para el año seleccionado.'}
  function draw(){const filter=$('yearFilter').value;const shown=rows.filter(r=>!filter||String(r.anio)===filter);$('dailyRows').innerHTML=shown.length?shown.map((r,i)=>`<tr><td>${esc(r.fecha)}</td><td>${esc(r.peaje)}</td><td class="numeric">${Number(r.vehiculos).toLocaleString('es-CO')}</td><td class="numeric">${money(r.tarifaFosevi)}</td><td class="numeric">${money(r.totalFosevi)}</td><td class="numeric">${money(r.valorTransbank)}</td><td><button class="edit-row" type="button" data-index="${rows.indexOf(r)}">Editar</button></td></tr>`).join(''):'<tr><td class="admin-empty" colspan="7">No hay valores registrados para este periodo.</td></tr>'}
  async function load(){const r=await api('valoresdiarios');if(!r.ok)throw Error(r.error);rows=r.rows||[];rates=r.tarifas||[];$('toll').innerHTML='<option value="">Selecciona un peaje</option>'+(r.peajes||[]).map(p=>`<option value="${esc(p.nombre)}">${esc(p.nombre)}</option>`).join('');const years=[...new Set(rows.map(x=>x.anio).concat(rates.map(x=>x.anio)))].sort((a,b)=>b-a);$('yearFilter').innerHTML='<option value="">Todos los años</option>'+years.map(y=>`<option value="${y}">${y}</option>`).join('');draw()}
  try{await load()}catch(e){show(e.message,true)}
  $('date').addEventListener('change',showPreview);$('vehicles').addEventListener('input',showPreview);$('yearFilter').addEventListener('change',draw);
  $('dailyRows').addEventListener('click',e=>{const b=e.target.closest('[data-index]');if(!b)return;const r=rows[Number(b.dataset.index)];$('date').value=r.fecha;$('toll').value=r.peaje;$('vehicles').value=r.vehiculos;$('transbank').value=r.valorTransbank;showPreview();form.scrollIntoView({behavior:'smooth',block:'center'})});
  form.addEventListener('submit',async e=>{e.preventDefault();const b=$('saveDaily');b.disabled=true;show('Guardando valores…');try{const r=await api('guardarvalordiario',{fecha:$('date').value,peaje:$('toll').value,vehiculos:$('vehicles').value,valorTransbank:$('transbank').value},true);if(!r.ok)throw Error(r.error);show(r.mensaje+` FOSEVI calculado: ${money(r.row.totalFosevi)}.`);form.reset();showPreview();await load()}catch(x){show(x.message,true)}finally{b.disabled=false}});
 }
 if(page==='auditoria'){
  const printAudit=$('printAudit'),auditIssued=$('auditIssued');
  printAudit.onclick=()=>window.print();auditIssued.textContent='CERTISOFZIMA · Auditoría administrativa · Consultado: '+new Date().toLocaleString('es-CO');
  try{const r=await api('auditoriavalores');if(!r.ok)throw Error(r.error);$('auditRows').innerHTML=r.rows.length?r.rows.map(x=>`<tr><td>${x.fecha?new Date(x.fecha).toLocaleString('es-CO'):'—'}</td><td>${esc(({FOSEVI_RATE:'Tarifa FOSEVI',DAILY_VALUES:'Valores diarios',CERTIFICADO_RECAUDO:'Certificado emitido',CERTIFICADO_RECAUDO_CORREGIDO:'Certificado corregido',CERTIFICADO_RECAUDO_ANULADO:'Certificado anulado',INFORME_DIARIO:'Informe Excel guardado'})[x.accion]||x.accion)}</td><td>${esc(x.usuario||'—')}</td><td>${esc(x.periodo||x.id||'—')}</td><td>${esc(x.detalle||'')}</td></tr>`).join(''):'<tr><td class="admin-empty" colspan="5">Aún no hay ajustes o ingresos para mostrar.</td></tr>'}catch(e){show(e.message,true)}
 }
}
if(!document.currentScript?.hasAttribute('data-inline'))iniciarValoresAdmin(document,document.body.dataset.page);
