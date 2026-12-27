/* Certificate entry, batch report imports and review. */
function normalizarPeajeLocal(value){return String(value||'').split(' + ').map(ZimaCertificados.station).sort().join(' + ')}
function nombrePeajeLocal(value){return String(value||'').split(' + ').map(p=>{const key=ZimaCertificados.station(p);return (catalogoPeajes||[]).find(x=>ZimaCertificados.station(x.nombre)===key)?.nombre||p.trim()}).join(' + ')}
function leerCorreccionesDetalle(){return [...document.querySelectorAll('[data-manual-row]')].map(row=>({fechaRecaudo:row.dataset.fecha,peaje:row.dataset.peaje,cuentaAhorro:row.dataset.cuenta,fechaAbono:row.querySelector('[data-campo="abono"]').value,totalEntregado:row.querySelector('[data-campo="entregado"]').value,totalIpRev:row.querySelector('[data-campo="iprev"]').value}))}
function establecerPeajesSeleccionados(values){const selected=values.filter(Boolean),value=selected.join(' + '),select=$('peaje');if(value&&![...select.options].some(o=>o.value===value)){const option=document.createElement('option');option.value=value;option.textContent=value;select.append(option)}select.value=value;const label=document.querySelector('[data-peajes-label]'),trigger=document.querySelector('.cert-station-trigger');if(label)label.textContent=selected.length?`${selected.length} peaje${selected.length===1?'':'s'} seleccionado${selected.length===1?'':'s'}`:'Selecciona peajes';if(trigger){trigger.title=selected.join(', ');trigger.setAttribute('aria-label',selected.length?'Peajes seleccionados: '+selected.join(', '):'Selecciona peajes')}}
function actualizarResumen(){
 const detalle=leerCorreccionesDetalle();
 const valido=detalle.length>0&&detalle.every(d=>/^\d{4}-\d{2}-\d{2}$/.test(d.fechaAbono)&&[d.totalEntregado,d.totalIpRev].every(v=>v!==''&&Number.isSafeInteger(Number(v))&&Number(v)>=0));
 const pendientesFecha=detalle.filter(d=>!/^\d{4}-\d{2}-\d{2}$/.test(d.fechaAbono)).length,pendientesImporte=detalle.filter(d=>[d.totalEntregado,d.totalIpRev].some(v=>v===''||!Number.isSafeInteger(Number(v))||Number(v)<0)).length;
 const entregado=detalle.reduce((s,d)=>s+Number(d.totalEntregado||0),0),fosevi=detalle.reduce((s,d)=>s+Number(d.totalIpRev||0),0);
 $('mRecaudo').textContent=money(entregado);$('mIpRev').textContent=money(fosevi);$('mNeto').textContent=money(entregado+fosevi);
 $('mEstado').textContent=certificadoActual?'APROBADO':valido?'Listo para generar':!detalle.length?'Selecciona peajes y fechas':`Faltan ${pendientesFecha} fechas de abono y ${pendientesImporte} filas de importes`;
 $('mCertificados').textContent=certificados.filter(c=>c.estado==='APROBADO').length;
 $('saveBtn').disabled=!valido||Boolean(certificadoActual)||cargandoInformes;
 $('saveBtn').title=valido?'Generar el certificado':`Completa las ${detalle.length} filas: fecha de abono, entregado y IP/REV en cada peaje y día.`;
 $('saveBtn').textContent=resumenSistema?.fila?.certificado?'Guardar corrección':'Generar certificado';
 document.querySelectorAll('[data-manual-row]').forEach(row=>{const d=detalle.find(d=>d.fechaRecaudo===row.dataset.fecha&&d.peaje===row.dataset.peaje);row.querySelector('[data-total]').textContent=money(Number(d.totalEntregado||0)+Number(d.totalIpRev||0));});
}
function invalidarActual(){certificadoActual=null;$('excelBtn').disabled=true;$('printBtn').disabled=true;actualizarResumen()}
let revisionCargaDetalle=0;
let informesCargados=new Map();
let cargandoInformes=false;
function combinarInformes(actuales,nuevos){
 const combined=new Map(actuales);
 for(const item of nuevos){
  const key=ZimaCertificados.station(item.peaje)+'|'+item.fecha;
  if(combined.has(key))throw Error('Ya hay un informe para '+item.peaje+' / '+item.fecha+'. Quita el lote para reemplazarlo.');
  combined.set(key,item);
 }
 const dates=[...combined.values()].map(r=>r.fecha).sort();
 if(dates.length&&(Date.parse(dates[dates.length-1])-Date.parse(dates[0]))/86400000>2)throw Error('Cada certificado admite hasta tres dias consecutivos. Carga los otros informes en un nuevo certificado.');
 return combined;
}
async function cargarTotalesInforme(event){
 const input=event?.target||$('informePeajeFile'),folder=input.id==='carpetaInformes';
 const files=folder?await elegirCarpetasInforme(input.files,true):Array.from(input.files||[]);
 if(folder)input.value='';
 if(!files)return;
 if(!files.length){if(folder)avisoComparacion('No hay archivos .xlsx en la carpeta seleccionada.',true);return}
 if(cargandoInformes)return;
 const controls=[$('informePeajeFile'),$('elegirCarpeta'),$('quitarLoteInformes')];
 cargandoInformes=true;controls.forEach(control=>control.disabled=true);$('saveBtn').disabled=true;
 try{
  const nuevos=[],omitidos=[];
  for(const [index,file] of files.entries()){
   setLoading(true,'Revisando Excel '+(index+1)+' de '+files.length,file.name,index,files.length);
   let datos,totales;
   try{const parsed=await leerLibroComparacion(file);totales=extraerTotalesInforme(parsed.sheet);datos=identificarInforme(parsed.sheet)}catch(e){if(folder){omitidos.push(file.name+': '+e.message);continue}throw Error(file.name+': '+e.message)}
   const peaje=catalogoPeajes.find(p=>ZimaCertificados.station(p.nombre)===ZimaCertificados.station(datos.peaje));
   if(!peaje&&folder){omitidos.push(file.name+': peaje no autorizado');continue}
   if(!peaje)throw Error(file.name+': peaje no autorizado: '+datos.peaje);
   nuevos.push({...datos,...totales,peaje:peaje.nombre,archivo:file.name});
  }
  if(!nuevos.length)throw Error('No se encontraron informes válidos. '+(omitidos[0]||''));
  if(folder){
   const fechas=nuevos.map(r=>r.fecha).sort();
   if(Date.parse(fechas[fechas.length-1])-Date.parse(fechas[0])>2*86400000){
    const desde=$('fechaDesde').value,hasta=$('fechaHasta').value;
    for(let i=nuevos.length-1;i>=0;i--){
     if(!desde||!hasta||nuevos[i].fecha<desde||nuevos[i].fecha>hasta){
      omitidos.push(nuevos[i].archivo+' fuera del período');nuevos.splice(i,1);
     }
    }
    if(!nuevos.length)throw Error('La carpeta abarca más de tres días. Selecciona las fechas que quieres certificar y vuelve a cargarla.');
   }
  }
  const combined=combinarInformes(informesCargados,nuevos),items=[...combined.values()],dates=items.map(r=>r.fecha).sort();
  const selected=$('peaje').value.split(' + ').filter(Boolean);
  const complete=ZimaAccess.puede('informesAuto')&&document.querySelector('[data-manual-row]')&&selected.length&&nuevos.every(r=>r.fecha>=$('fechaDesde').value&&r.fecha<=$('fechaHasta').value&&selected.includes(r.peaje));
  const peajes=complete?selected:[...new Set(items.map(r=>r.peaje))];
  informesCargados=combined;
  if(!complete){$('fechaDesde').value=dates[0];$('fechaHasta').value=dates[dates.length-1]}
  document.querySelectorAll('.cert-station-option input').forEach(i=>i.checked=peajes.includes(i.value));
  establecerPeajesSeleccionados(peajes);
  await cargarResumenSistema();
  invalidarActual();pintarInformesCargados();
  const avisos=items.filter(item=>item.avisoEspeciales).map(item=>item.archivo+' · '+item.avisoEspeciales);
  avisoComparacion((items.length===1?'1 informe cargado':items.length+' informes cargados')+'. Revisa las filas y completa las fechas de abono. '+avisos.join(' ')+(omitidos.length?' Se omitieron '+omitidos.length+' archivos. '+omitidos[0]:''));
 }catch(e){avisoComparacion(e.message,true)}finally{setLoading(false);cargandoInformes=false;controls.forEach(control=>control.disabled=false);input.value='';actualizarResumen()}
}
function pintarInformesCargados(){
 const list=$('informesCargados');if(!list)return;
 list.innerHTML=[...informesCargados.values()].map(r=>'<tr><td>'+esc(r.archivo)+'</td><td>'+esc(r.fecha)+'</td><td>'+esc(r.peaje)+'</td><td>'+money(r.totalEntregado)+'</td><td>'+money(r.totalIpRev)+'</td></tr>').join('')||'<tr><td class="empty" colspan="5">Carga informes Excel para ver sus datos aquí.</td></tr>';
}
function avisoComparacion(message,error=false){const el=$('comparacionAviso');el.textContent=message;el.classList.add('show');el.classList.toggle('error',error)}
function paresHoja(source,valueCol,dateCol,tollCol){if(!source)return[];const out=[];source.rows.eachRow((row,n)=>{if(n===1)return;const value=importeInforme(valorCeldaInforme(row.getCell(Number(valueCol)).value));if(value!==null){const cell=tollCol?row.getCell(Number(tollCol)):null;const rawToll=valorCeldaInforme(cell?.value);out.push({fila:n,valor:value,fecha:fechaCelda(valorCeldaInforme(row.getCell(Number(dateCol)).value)),peaje:String(rawToll??'').trim()})}});return out}
async function completarDesdeInformes(desde,hasta,peajes,revision){
 const state=$('estadoAutomatico');
 state.hidden=false;state.classList.add('show');
 state.textContent='Consultando informes diarios…';
 try{
  const result=await ZimaAccess.api('totalesinformes',{desde,hasta,peaje:peajes.join(' + ')});
  if(revision!==revisionCargaDetalle||certificadoActual||resumenSistema?.fila?.certificado)return;
  if(!result.ok||!Array.isArray(result.rows))throw Error('Consulta fallida');
  const key=(p,f)=>ZimaCertificados.station(p)+'|'+f;
  const available=new Map(result.rows.map(r=>[key(r.peaje,r.fecha),r]));
  let count=0,missing=0;
  for(const row of document.querySelectorAll('[data-manual-row]')){
   const id=key(row.dataset.peaje,row.dataset.fecha),report=available.get(id);
   if(informesCargados.has(id))continue;
   const cash=row.querySelector('[data-campo="entregado"]'),rev=row.querySelector('[data-campo="iprev"]');
   if(!report){missing++;continue}
   if(cash.value===''&&rev.value===''){
    cash.value=report.totalEntregado;rev.value=report.totalIpRev;
   }
   if(cash.value===String(report.totalEntregado)&&rev.value===String(report.totalIpRev)){
    row.cells[1].append(document.createElement('br'),Object.assign(document.createElement('small'),{textContent:'Informe diario'}));
    count++;
   }
  }
  state.textContent=count+' filas con informe diario.'+(missing?' Sin informe en '+missing+' filas. Puedes cargar tu Excel o completar los importes.':'');
  actualizarResumen();
 }catch(e){
  if(revision===revisionCargaDetalle)state.textContent='No fue posible consultar los informes diarios. Puedes cargar tu Excel o digitar los valores.';
 }
}
async function cargarResumenSistema(editar=false){
 $('estadoAutomatico').hidden=true;$('estadoAutomatico').classList.remove('show');
 const revision=++revisionCargaDetalle;
 const previous=leerCorreccionesDetalle(),desde=$('fechaDesde').value,hasta=$('fechaHasta').value,peajes=$('peaje').value.split(' + ').filter(Boolean);
 certificadoActual=null;$('excelBtn').disabled=true;$('printBtn').disabled=true;resumenSistema={fila:{}};
 const dias=(Date.parse(hasta+'T00:00:00Z')-Date.parse(desde+'T00:00:00Z'))/86400000;
 if(desde&&hasta&&peajes.length&&Number.isInteger(dias)&&dias>=0&&dias<=2){$('iprevDetalle').innerHTML='<tr><td colspan="7"><div class="cert-load-state cert-load-compact"><span class="zima-spinner" aria-hidden="true"></span><span>Preparando filas...</span></div></td></tr>';await new Promise(resolve=>requestAnimationFrame(resolve));if(revision!==revisionCargaDetalle)return;}
 if(!desde||!hasta||!peajes.length||!Number.isInteger(dias)||dias<0||dias>2){$('iprevDetalle').innerHTML='<tr><td colspan="7" class="empty">Selecciona peajes y un período de hasta tres días.</td></tr>';actualizarResumen();return;}
 const rows=[];
 for(const peaje of peajes)for(let i=0;i<=dias;i++){
  const fecha=new Date(Date.parse(desde+'T00:00:00Z')+i*86400000).toISOString().slice(0,10);
  const old=previous.find(d=>d.fechaRecaudo===fecha&&d.peaje===peaje)||{};
  const imported=informesCargados.get(ZimaCertificados.station(peaje)+'|'+fecha);
  if(imported){old.totalEntregado=imported.totalEntregado;old.totalIpRev=imported.totalIpRev;}
  const cfg=catalogoPeajes.find(p=>ZimaCertificados.station(p.nombre)===ZimaCertificados.station(peaje));
  rows.push(`<tr data-manual-row data-fecha="${fecha}" data-peaje="${esc(peaje)}" data-cuenta="${esc(cfg?.cuentaAhorro||'')}"><td>${fecha}</td><td>${esc(peaje)}</td><td>${esc(cfg?.cuentaAhorro||'')}</td><td><input type="date" data-campo="abono" aria-label="Fecha de abono ${peaje} ${fecha}" value="${esc(old.fechaAbono||'')}"></td><td><input type="number" min="0" step="1" data-campo="entregado" aria-label="Entregado por transportadora ${peaje} ${fecha}" placeholder="Digita el valor" value="${esc(old.totalEntregado??'')}"></td><td><input type="number" min="0" step="1" data-campo="iprev" aria-label="IP/REV ${peaje} ${fecha}" placeholder="Digita el valor" value="${esc(old.totalIpRev??'')}"></td><td class="money" data-total>$ 0</td></tr>`);
 }
 $('iprevDetalle').innerHTML=rows.join('');$('iprevDetalleResumen').textContent=rows.length+' filas para '+peajes.length+' peaje'+(peajes.length===1?'':'s')+'. Completa fecha de abono, entregado y IP/REV en cada fila.';
 document.querySelectorAll('[data-manual-row] input').forEach(input=>input.addEventListener('input',()=>{certificadoActual=null;$('excelBtn').disabled=true;$('printBtn').disabled=true;actualizarResumen()}));
 actualizarResumen();
 if(!editar&&ZimaAccess.puede('informesAuto'))await completarDesdeInformes(desde,hasta,peajes,revision);
}
async function cargar(){
 limpiarAviso();ZimaUI.busy('refreshBtn',true,'Consultando historial...');
 try{const result=await apiGet('certificadosrecaudo',{soloCertificados:'true'});if(!result.ok)throw Error(result.error||'No se pudo cargar el historial.');certificados=result.rows||[];actualizarResumen();}
 catch(e){aviso(e.message,true)}finally{ZimaUI.busy('refreshBtn',false)}
}
function pintarHistorial(){actualizarResumen()}
async function editarGuardado(id){
 const c=certificados.find(c=>String(c.id)===String(id));if(!c){aviso('No se encontró el certificado que deseas editar. Actualiza el historial e inténtalo nuevamente.',true);return;}
 
 $('fechaDesde').value=c.fechaDesde;$('fechaHasta').value=c.fechaHasta;establecerPeajesSeleccionados(nombrePeajeLocal(c.peaje).split(' + '));
 await cargarResumenSistema(true);
 for(const row of document.querySelectorAll('[data-manual-row]')){const d=(c.detalle||[]).find(d=>d.fechaRecaudo===row.dataset.fecha&&ZimaCertificados.station(d.peaje||c.peaje)===ZimaCertificados.station(row.dataset.peaje));if(d){row.querySelector('[data-campo="abono"]').value=d.fechaAbono||'';row.querySelector('[data-campo="entregado"]').value=d.totalEntregado??d.totalRecaudo;row.querySelector('[data-campo="iprev"]').value=d.totalIpRev;}}
 resumenSistema.fila.certificado={id:c.id};actualizarResumen();aviso('Edita los importes y guarda la corrección del certificado.');
}
async function limpiarFormularioCertificado(){
 certificadoActual=null;resumenSistema={fila:{}};
 informesCargados.clear();pintarInformesCargados();
 $('fechaDesde').value='';$('fechaHasta').value='';
 document.querySelectorAll('.cert-station-option input').forEach(input=>input.checked=false);
 establecerPeajesSeleccionados([]);
 $('iprevDetalle').innerHTML='';$('iprevDetalleResumen').textContent='';
 await cargarResumenSistema();
}
async function guardar(){
 actualizarResumen();if($('saveBtn').disabled)return;
 const payload={fechaDesde:$('fechaDesde').value,fechaHasta:$('fechaHasta').value,peaje:$('peaje').value,certificadoId:resumenSistema?.fila?.certificado?.id||'',detalleCorregido:leerCorreccionesDetalle()};
 $('saveBtn').disabled=true;setLoading(true,'Guardando el certificado','Se está registrando en el historial.');
 try{
  const r=await apiPost('guardarcertificadorecaudo',payload);if(!r.ok)throw Error(r.error||'No se pudo generar el certificado.');
  certificadoActual={...payload,id:r.id,estado:'APROBADO',detalle:r.detalle,cuentaAhorro:[...new Set((r.detalle||[]).map(d=>d.cuentaAhorro).filter(Boolean))].join(' / '),totalEntregadoTransbank:r.totalEntregado,totalIpRevTransbank:r.totalIpRev,totalRecaudoTransbank:r.totalRecaudo,creadoEn:new Date().toISOString()};
  certificados=certificados.filter(c=>c.id!==r.id);certificados.unshift(certificadoActual);resumenSistema.fila.certificado={id:r.id};$('excelBtn').disabled=false;$('printBtn').disabled=true;sonidoExito();setLoading(true,'Preparando el Excel','La descarga comenzará automáticamente.');const descargado=await window.ZimaDescargarExcel(certificadoActual);if(descargado){await limpiarFormularioCertificado();aviso('Certificado guardado. Se inició la descarga del Excel. Puedes crear uno nuevo o descargarlo nuevamente desde el historial.')}else{aviso('El certificado quedó guardado, pero no se pudo preparar el Excel. Descárgalo desde el historial.',true)}
 }catch(e){aviso(e.message,true)}finally{setLoading(false);actualizarResumen()}
}
document.addEventListener('zima:ready',async()=>{
 if(!SESSION.token||!autorizado())return;
 if(ZimaAccess.puede('informesAuto'))$('refreshBtn').addEventListener('click',()=>{if(!resumenSistema?.fila?.certificado&&!certificadoActual)cargarResumenSistema()});
 $('informePeajeFile').addEventListener('change',cargarTotalesInforme);
 $('elegirCarpeta').onclick=()=>$('carpetaInformes').click();
 $('carpetaInformes').addEventListener('change',cargarTotalesInforme);
 $('quitarLoteInformes').addEventListener('click',async()=>{informesCargados.clear();pintarInformesCargados();await limpiarFormularioCertificado();avisoComparacion('Lote retirado. Puedes cargar otros informes.');});
 const result=await apiGet('peajes');if(!result.ok){aviso((result.error||'No se pudo cargar la configuración de peajes.')+' Verifica que Apps Script tenga el code.gs actualizado y publicado.',true);return}catalogoPeajes=result.peajes||[];window.ZimaPeajesCatalogo=catalogoPeajes;
 if(!catalogoPeajes.length){aviso('Tu usuario no tiene peajes asignados para certificar. El gran administrador debe asignarlos en Usuarios y permisos → Configurar accesos.',true);return}
 $('peaje').innerHTML='<option value="">Selecciona peajes</option>'+catalogoPeajes.map(p=>`<option>${esc(p.nombre)}</option>`).join('');
 const group=document.createElement('div');group.className='cert-station-picker';group.innerHTML='<button type="button" class="cert-station-trigger" aria-expanded="false"><span data-peajes-label>Selecciona peajes</span><span class="cert-station-chevron" aria-hidden="true"></span></button><div class="cert-station-menu" hidden><label class="cert-station-search"><span>Buscar peaje</span><input type="search" placeholder="Escribe para filtrar" autocomplete="off"></label><div class="cert-station-options">'+catalogoPeajes.map(p=>`<label class="cert-station-option"><input type="checkbox" value="${esc(p.nombre)}"><span>${esc(p.nombre)}</span></label>`).join('')+'</div></div>';
 $('peaje').closest('label').hidden=true;$('peaje').closest('label').after(group);
 const office=String(SESSION.office||'').trim(),first=catalogoPeajes.length===1?catalogoPeajes[0].nombre:office;group.querySelectorAll('.cert-station-option input').forEach(i=>i.checked=ZimaCertificados.station(i.value)===ZimaCertificados.station(first));establecerPeajesSeleccionados([...group.querySelectorAll('.cert-station-option input:checked')].map(i=>i.value));
 const trigger=group.querySelector('.cert-station-trigger'),menu=group.querySelector('.cert-station-menu'),search=group.querySelector('.cert-station-search input');
 trigger.addEventListener('click',()=>{const open=menu.hidden;menu.hidden=!open;trigger.setAttribute('aria-expanded',String(open));if(open)search.focus()});
 search.addEventListener('input',()=>{const query=search.value.trim().toLocaleLowerCase();group.querySelectorAll('.cert-station-option').forEach(option=>{option.hidden=!option.textContent.toLocaleLowerCase().includes(query)})});
 group.addEventListener('change',e=>{if(!e.target.matches('.cert-station-option input'))return;limpiarAviso();establecerPeajesSeleccionados([...group.querySelectorAll('.cert-station-option input:checked')].map(i=>i.value));cargarResumenSistema()});
 document.addEventListener('click',e=>{if(group.contains(e.target))return;menu.hidden=true;trigger.setAttribute('aria-expanded','false')});
 group.addEventListener('keydown',e=>{if(e.key==='Escape'){menu.hidden=true;trigger.setAttribute('aria-expanded','false');trigger.focus()}});
 const originalEditar=editarGuardado;editarGuardado=async function(id){await originalEditar(id);group.querySelectorAll('.cert-station-option input').forEach(i=>i.checked=$('peaje').value.split(' + ').includes(i.value));establecerPeajesSeleccionados([...group.querySelectorAll('.cert-station-option input:checked')].map(i=>i.value))};
 // El selector debe estar listo antes de cargar los datos guardados.
 try{
  await cargar();
  const id=new URLSearchParams(location.search).get('editar');
  if(id)await editarGuardado(id);
  else await cargarResumenSistema();
 }catch(e){aviso(e.message||'No se pudo cargar el certificado para editar.',true)}
});
