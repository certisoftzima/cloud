/* Manual certificate entry: no operational records or file uploads. */
function normalizarPeajeLocal(value){return String(value||'').split(' + ').map(ZimaCertificados.station).sort().join(' + ')}
function nombrePeajeLocal(value){return String(value||'').split(' + ').map(p=>ZimaCertificados.station(p)==='FRAGUA'?'Fragua':'Zaragoza').join(' + ')}
function leerCorreccionesDetalle(){return [...document.querySelectorAll('[data-manual-row]')].map(row=>({fechaRecaudo:row.dataset.fecha,peaje:row.dataset.peaje,cuentaAhorro:'69000005276',fechaAbono:row.querySelector('[data-campo="abono"]').value,totalEntregado:row.querySelector('[data-campo="entregado"]').value,totalIpRev:row.querySelector('[data-campo="iprev"]').value}))}
function actualizarResumen(){
 const detalle=leerCorreccionesDetalle();
 const valido=detalle.length>0&&detalle.every(d=>/^\d{4}-\d{2}-\d{2}$/.test(d.fechaAbono)&&[d.totalEntregado,d.totalIpRev].every(v=>v!==''&&Number.isSafeInteger(Number(v))&&Number(v)>=0));
 const entregado=detalle.reduce((s,d)=>s+Number(d.totalEntregado||0),0),fosevi=detalle.reduce((s,d)=>s+Number(d.totalIpRev||0),0);
 $('mRecaudo').textContent=money(entregado);$('mIpRev').textContent=money(fosevi);$('mNeto').textContent=money(entregado+fosevi);
 $('mEstado').textContent=certificadoActual?'APROBADO':valido?'Listo para generar':'Completa los valores';
 $('mCertificados').textContent=certificados.filter(c=>c.estado==='APROBADO').length;
 $('saveBtn').disabled=!valido||Boolean(certificadoActual);
 $('saveBtn').textContent=resumenSistema?.fila?.certificado?'Guardar corrección':'Generar certificado';
 document.querySelectorAll('[data-manual-row]').forEach(row=>{const d=detalle.find(d=>d.fechaRecaudo===row.dataset.fecha&&d.peaje===row.dataset.peaje);row.querySelector('[data-total]').textContent=money(Number(d.totalEntregado||0)+Number(d.totalIpRev||0));});
}
function invalidarActual(){certificadoActual=null;$('printBtn').disabled=true;actualizarResumen()}
async function cargarResumenSistema(){
 const previous=leerCorreccionesDetalle(),desde=$('fechaDesde').value,hasta=$('fechaHasta').value,peajes=$('peaje').value.split(' + ').filter(Boolean);
 certificadoActual=null;$('printBtn').disabled=true;resumenSistema={fila:{}};
 const dias=(Date.parse(hasta+'T00:00:00Z')-Date.parse(desde+'T00:00:00Z'))/86400000;
 if(!desde||!hasta||!peajes.length||!Number.isInteger(dias)||dias<0||dias>2){$('iprevDetalle').innerHTML='<tr><td colspan="7" class="empty">Selecciona uno o dos peajes y un período de hasta tres días.</td></tr>';actualizarResumen();return;}
 const rows=[];
 for(const peaje of peajes)for(let i=0;i<=dias;i++){
  const fecha=new Date(Date.parse(desde+'T00:00:00Z')+i*86400000).toISOString().slice(0,10);
  const old=previous.find(d=>d.fechaRecaudo===fecha&&d.peaje===peaje)||{};
  rows.push(`<tr data-manual-row data-fecha="${fecha}" data-peaje="${esc(peaje)}"><td>${fecha}</td><td>${esc(peaje)}</td><td>69000005276</td><td><input type="date" data-campo="abono" aria-label="Fecha de abono ${peaje} ${fecha}" value="${esc(old.fechaAbono||'')}"></td><td><input type="number" min="0" step="1" data-campo="entregado" aria-label="Entregado por transportadora ${peaje} ${fecha}" placeholder="Digita el valor" value="${esc(old.totalEntregado??'')}"></td><td><input type="number" min="0" step="1" data-campo="iprev" aria-label="FOSEVI ${peaje} ${fecha}" placeholder="Digita el valor" value="${esc(old.totalIpRev??'')}"></td><td class="money" data-total>$ 0</td></tr>`);
 }
 $('iprevDetalle').innerHTML=rows.join('');$('iprevDetalleResumen').textContent=rows.length+' filas · valores ingresados manualmente';
 document.querySelectorAll('[data-manual-row] input').forEach(input=>input.addEventListener('input',()=>{certificadoActual=null;$('printBtn').disabled=true;actualizarResumen()}));
 actualizarResumen();
}
async function cargar(){
 limpiarAviso();ZimaUI.busy('refreshBtn',true,'Cargando…');
 try{const result=await apiGet('certificadosrecaudo',{soloCertificados:'true'});if(!result.ok)throw Error(result.error||'No se pudo cargar el historial.');certificados=result.rows||[];actualizarResumen();}
 catch(e){aviso(e.message,true)}finally{ZimaUI.busy('refreshBtn',false)}
}
function pintarHistorial(){actualizarResumen()}
async function editarGuardado(id){
 const c=certificados.find(c=>String(c.id)===String(id));if(!c)return;
 if(c.peaje.toLowerCase().includes('santa')){aviso('Santa Isabel no está habilitado para certificar.',true);return;}
 $('fechaDesde').value=c.fechaDesde;$('fechaHasta').value=c.fechaHasta;$('peaje').value=nombrePeajeLocal(c.peaje);
 await cargarResumenSistema();
 for(const row of document.querySelectorAll('[data-manual-row]')){const d=(c.detalle||[]).find(d=>d.fechaRecaudo===row.dataset.fecha&&ZimaCertificados.station(d.peaje||c.peaje)===ZimaCertificados.station(row.dataset.peaje));if(d){row.querySelector('[data-campo="abono"]').value=d.fechaAbono||'';row.querySelector('[data-campo="entregado"]').value=d.totalEntregado??d.totalRecaudo;row.querySelector('[data-campo="iprev"]').value=d.totalIpRev;}}
 resumenSistema.fila.certificado={id:c.id};actualizarResumen();aviso('Edita los importes y guarda la corrección del certificado.');
}
async function guardar(){
 actualizarResumen();if($('saveBtn').disabled)return;
 const payload={fechaDesde:$('fechaDesde').value,fechaHasta:$('fechaHasta').value,peaje:$('peaje').value,certificadoId:resumenSistema?.fila?.certificado?.id||'',detalleCorregido:leerCorreccionesDetalle()};
 $('saveBtn').disabled=true;setLoading(true,'Guardando certificado…');
 try{
  const r=await apiPost('guardarcertificadorecaudo',payload);if(!r.ok)throw Error(r.error||'No se pudo generar el certificado.');
  certificadoActual={...payload,id:r.id,estado:'APROBADO',detalle:r.detalle,cuentaAhorro:'69000005276',totalEntregadoTransbank:r.totalEntregado,totalIpRevTransbank:r.totalIpRev,totalRecaudoTransbank:r.totalRecaudo,creadoEn:new Date().toISOString()};
  certificados=certificados.filter(c=>c.id!==r.id);certificados.unshift(certificadoActual);resumenSistema.fila.certificado={id:r.id};$('printBtn').disabled=false;sonidoExito();aviso('Certificado guardado. Ya puedes descargarlo en Excel o imprimirlo / guardarlo en PDF.');
 }catch(e){aviso(e.message,true)}finally{setLoading(false);actualizarResumen()}
}
document.addEventListener('zima:ready',()=>{
 if(!SESSION.token||!autorizado())return;
 $('peaje').innerHTML='<option value="">Selecciona peajes</option><option>Fragua</option><option>Zaragoza</option><option>Fragua + Zaragoza</option>';
 const group=document.createElement('fieldset');group.className='cert-station-options';group.innerHTML='<legend>Peajes a certificar</legend><label><input type="checkbox" value="Fragua"> Fragua</label><label><input type="checkbox" value="Zaragoza"> Zaragoza</label>';
 $('peaje').closest('label').hidden=true;$('peaje').closest('label').after(group);
 group.addEventListener('change',()=>{$('peaje').value=[...group.querySelectorAll('input:checked')].map(i=>i.value).join(' + ');cargarResumenSistema()});
 const originalEditar=editarGuardado;editarGuardado=async function(id){await originalEditar(id);group.querySelectorAll('input').forEach(i=>i.checked=$('peaje').value.split(' + ').includes(i.value))};
 cargarResumenSistema();
});
