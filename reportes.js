(async function(){
 'use strict';
 if(!await ZimaAccess.ready)return;
 const $=id=>document.getElementById(id),esc=ReportesExcel.escape,user=String(ZimaAccess.usuario.usuario||ZimaUI.getSupportSession().usuario||'').trim().toLowerCase();
 let db=null,records=[],active=null,preview=null,opening=0,busy=false,dailyRows=[],tolls=[];
 const status=(message,error=false)=>{$('reportStatus').textContent=message;$('reportStatus').classList.toggle('error',error)};
 const sessionFiles=new Map();
 function openDatabase(){return Promise.resolve(true)}
 function storage(mode,operation){return Promise.resolve(operation({getAll:()=>[...sessionFiles.values()],put:record=>sessionFiles.set(record.id,record),delete:id=>sessionFiles.delete(id)}))}
 function clearPreview(){
  ++opening;active=null;preview=null;
  $('reportFrame').srcdoc='';$('reportFrame').hidden=true;$('documentEmpty').hidden=false;
  $('importWarnings').hidden=true;$('importWarnings').innerHTML='';$('viewerTitle').textContent='Vista de la primera hoja';$('reportMeta').textContent='Selecciona un archivo para comenzar.';$('sourceSheet').textContent='';
  $('reportDate').value='';$('reportToll').value='';$('reportFile').value='';
  ['downloadOriginal','saveReport','reportDate','reportToll','reportZoom'].forEach(id=>$(id).disabled=true);
 }
 async function refresh(){records=(await storage('readonly',s=>s.getAll())).filter(r=>r.owner===user).sort((a,b)=>b.createdAt.localeCompare(a.createdAt));drawList()}
 function drawList(){
  $('reportCount').textContent=records.length;
  $('reportList').innerHTML=records.length?records.map(r=>'<article class="report-entry '+(r.id===active?.id?'active':'')+'" data-record="'+esc(r.id)+'"><button type="button" class="report-open" data-open="'+esc(r.id)+'"><strong>'+esc(r.name)+'</strong><small>'+esc(r.sheetName)+' · Primera hoja</small></button><div class="report-entry-footer"><span>'+new Date(r.createdAt).toLocaleDateString('es-CO')+' · '+Math.ceil(r.size/1024)+' KB</span><button type="button" class="report-delete" data-delete="'+esc(r.id)+'">Quitar</button></div></article>').join(''):'<p class="empty-state">Todavía no has cargado informes.</p>';
 }
 function zoom(){
  if(!preview)return;const frame=$('reportFrame'),paper=frame.contentDocument?.querySelector('.sheet-paper');if(!paper)return;
  const selected=$('reportZoom').value,scale=selected==='fit'?Math.min(1,(frame.clientWidth-32)/preview.width):Number(selected);
  paper.style.zoom=Math.max(.1,scale);
  const available=Math.max(420,Math.min(820,window.innerHeight-240));
  frame.style.height=Math.round(Math.min(available,Math.max(360,preview.height*scale+36)))+'px';
 }
 function show(record,result){
  active=record;preview=result;$('viewerTitle').textContent=result.name;
  $('reportMeta').textContent=record.name+' · '+result.rowCount+' filas × '+result.columnCount+' columnas · '+result.cellCount+' celdas con contenido';
  $('sourceSheet').textContent='Hoja 1 de '+result.sheetCount+' · Solo lectura';
  $('importWarnings').hidden=!result.warnings.length;$('importWarnings').innerHTML=result.warnings.length?'<strong>Revisa estos avisos del archivo</strong><ul>'+result.warnings.map(w=>'<li>'+esc(w)+'</li>').join('')+'</ul>':'';
  $('documentEmpty').hidden=true;$('reportFrame').hidden=false;$('reportFrame').onload=zoom;$('reportFrame').srcdoc=result.html;
  $('downloadOriginal').disabled=false;$('saveReport').disabled=!tolls.length;$('reportDate').disabled=false;$('reportToll').disabled=!tolls.length;suggestSource();$('reportZoom').disabled=false;drawList();
 }
 async function openRecord(id){
  if(busy)return;const record=records.find(r=>r.id===id);if(!record)return;
  const request=++opening;status('Abriendo primera hoja…');try{const result=await ReportesExcel.read(await record.file.arrayBuffer());if(request!==opening)return;show(record,result);status(result.warnings.length?'Informe abierto con avisos. Revisa los detalles sobre el documento.':'Informe abierto. Se muestran los datos del archivo original.')}catch(e){if(request===opening)status(e.message,true)}
 }
 $('reportFile').addEventListener('change',async event=>{
  const file=event.target.files[0];if(!file||busy)return;clearPreview();section('upload');
  if(!/\.xlsx$/i.test(file.name)){status('Selecciona un archivo Excel .xlsx. No se cargó el archivo.',true);event.target.value='';return}
  if(file.size>20*1024*1024){status('El archivo supera el límite de 20 MB. No se cargó parcialmente.',true);event.target.value='';return}
  busy=true;const uploadRequest=++opening;event.target.disabled=true;status('Leyendo y verificando la primera hoja del Excel…');
  try{
   const buffer=await file.arrayBuffer(),result=await ReportesExcel.read(buffer);
   // La huella identifica el archivo exacto; no se modifica ni se vuelve a generar.
   const digest=await crypto.subtle.digest('SHA-256',buffer),hash=Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join(''),id=user+':'+hash;
   if(uploadRequest!==opening)return;
   const previous=records.find(r=>r.id===id),record=previous||{id,owner:user,name:file.name,size:file.size,createdAt:new Date().toISOString(),sheetName:result.name,file:new Blob([buffer],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),sha256:hash};
   if(!previous)await storage('readwrite',store=>store.put(record));
   await refresh();show(record,result);status(previous?'Este archivo ya estaba cargado. Se abrió su primera hoja.':result.warnings.length?'Archivo cargado con avisos. Revisa los detalles antes de usarlo.':'Excel cargado. La primera hoja está lista para revisar y guardar sus datos.');
  }catch(error){status('No se cargó el archivo: '+error.message,true)}finally{busy=false;event.target.disabled=!db;event.target.value=''}
 });
 $('reportList').addEventListener('click',async event=>{
  const open=event.target.closest('[data-open]');if(open){openRecord(open.dataset.open);return}
  const remove=event.target.closest('[data-delete]');if(remove&&!busy){const entry=remove.closest('.report-entry');if(entry.querySelector('.delete-confirm'))return;const confirm=document.createElement('div');confirm.className='delete-confirm';const note=document.createElement('span');note.textContent='¿Quitar este archivo del navegador?';const yes=document.createElement('button'),no=document.createElement('button');yes.type=no.type='button';yes.textContent='Quitar archivo';no.textContent='Cancelar';no.onclick=()=>confirm.remove();yes.onclick=async()=>{if(busy)return;yes.disabled=true;try{await storage('readwrite',store=>store.delete(remove.dataset.delete));if(active?.id===remove.dataset.delete){++opening;active=null;preview=null;$('reportFrame').srcdoc='';$('reportFrame').hidden=true;$('documentEmpty').hidden=false;$('importWarnings').hidden=true;$('viewerTitle').textContent='Vista de la primera hoja';$('reportMeta').textContent='Selecciona un archivo para comenzar.';$('sourceSheet').textContent='';['downloadOriginal','saveReport','reportDate','reportToll','reportZoom'].forEach(id=>$(id).disabled=true)}await refresh();status('Archivo retirado de este navegador.')}catch(e){status(e.message,true);yes.disabled=false}};confirm.append(note,yes,no);entry.append(confirm)}
 });
 $('downloadOriginal').onclick=()=>{if(!active)return;const url=URL.createObjectURL(active.file),a=document.createElement('a');a.href=url;a.download=active.name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)};
 $('reportZoom').addEventListener('change',zoom);new ResizeObserver(zoom).observe($('reportFrame'));window.addEventListener('resize',zoom);

 function section(name){const daily=name==='daily';$('uploadSection').hidden=daily;$('dailySection').hidden=!daily;$('dailyTab').toggleAttribute('aria-current',daily);$('uploadTab').toggleAttribute('aria-current',!daily);if(daily)$('dailyTab').setAttribute('aria-current','page');else{$('uploadTab').setAttribute('aria-current','page');requestAnimationFrame(zoom)}}
 $('uploadTab').onclick=()=>section('upload');$('dailyTab').onclick=()=>section('daily');
 const normalized=value=>String(value||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toUpperCase().trim();
 function suggestSource(){
  if(!preview)return;const dates=preview.cells.filter(c=>c.dateValue),unique=[...new Set(dates.map(c=>c.dateValue))];
  $('reportDate').value=unique.length===1?unique[0]:'';
  const title=normalized(preview.cells.find(c=>c.address==='B2')?.text);
  const toll=tolls.find(t=>title.includes('PEAJE '+normalized(t.nombre)+' -'));
  $('reportToll').value=toll?.nombre||'';
  $('sourceDateHint').textContent=(unique.length===1?'Fecha leída de '+dates[0].address+'. Confirma fecha y peaje antes de guardar.':'Selecciona la fecha y el peaje del informe; no se asignan datos que no estén identificados en la hoja.');
 }
 function renderDaily(){
  $('dailyDetail').hidden=true;
  const selectedDate=$('dailyDate').value,selectedToll=$('dailyToll').value,shown=dailyRows.filter(r=>(!selectedDate||r.fecha===selectedDate)&&(!selectedToll||normalized(r.peaje)===normalized(selectedToll)));
  $('dailyReports').innerHTML=shown.length?shown.map(r=>'<tr><td>'+esc(r.fecha)+'</td><td>'+esc(r.peaje)+'</td><td>'+esc(r.archivo)+'<br><small>'+esc(r.hoja)+'</small></td><td><span class="saved-badge">Guardado</span></td><td>'+esc(r.celdas)+'</td><td>'+esc(r.creadoPor)+'</td><td><button type="button" data-daily-id="'+esc(r.id)+'">Ver datos</button></td></tr>').join(''):'<tr><td colspan="7">No hay informes guardados para esta selección.</td></tr>';
 }

 function paintTolls(items){
  tolls=items.map(item=>typeof item==='string'?{nombre:item}:item).filter(t=>t&&typeof t.nombre==='string'&&t.nombre.trim());
  const selected=$('reportToll').value,filter=$('dailyToll').value,options=tolls.map(t=>'<option value="'+esc(t.nombre)+'">'+esc(t.nombre)+'</option>').join('');
  $('reportToll').innerHTML='<option value="">'+(tolls.length?'Selecciona un peaje':'No hay peajes configurados')+'</option>'+options;
  $('dailyToll').innerHTML='<option value="">Todos los peajes</option>'+options;$('reportToll').value=selected;$('dailyToll').value=filter;
  $('reportToll').disabled=!preview||!tolls.length;$('saveReport').disabled=busy||!preview||!tolls.length;
  $('tollStatus').textContent=tolls.length?tolls.length+' peajes disponibles.':'El Gran Administrador debe agregar peajes en Usuarios y permisos.';$('tollStatus').classList.toggle('error',!tolls.length);
  if(preview&&!selected)suggestSource();
 }
 async function loadTolls(){
  $('reloadTolls').disabled=true;
  try{const result=await ZimaAccess.api('peajes');if(!result.ok)throw Error(result.error||'No se pudo consultar el catálogo.');if(!Array.isArray(result.peajes))throw Error('El servidor no devolvió el catálogo de peajes.');paintTolls(result.peajes)}
  catch(e){if(!tolls.length){$('reportToll').innerHTML='<option value="">No se pudieron cargar los peajes</option>';$('reportToll').disabled=true;$('saveReport').disabled=true;$('tollStatus').textContent=e.message+' Pulsa Recargar peajes. Si persiste, actualiza la implementación de Apps Script.';$('tollStatus').classList.add('error')}}
  finally{$('reloadTolls').disabled=false}
 }
 $('reloadTolls').onclick=loadTolls;$('configureTolls').hidden=!ZimaAccess.usuario.granAdmin;

 async function loadDaily(){
  $('refreshDaily').disabled=true;try{
   const response=await ZimaAccess.api('informesdiarios');if(!response.ok)throw Error(response.error||'No se pudieron consultar los informes.');dailyRows=response.rows||[];
   if(Array.isArray(response.peajes)&&response.peajes.length)paintTolls(response.peajes);
   renderDaily();$('dailyStatus').textContent=dailyRows.length+' informes guardados en el sistema.';$('dailyStatus').classList.remove('error');return true;
  }catch(e){$('dailyStatus').textContent=e.message+' Si acabas de actualizar el proyecto, publica la nueva versión de Apps Script.';$('dailyStatus').classList.add('error');return false}finally{$('refreshDaily').disabled=false}
 }
 async function openDaily(id){
  $('dailyStatus').textContent='Consultando datos del informe...';try{const response=await ZimaAccess.api('detalleinforme',{id});if(!response.ok)throw Error(response.error);const r=response.informe;
   $('dailyDetailTitle').textContent=r.fecha+' · '+r.peaje+' · '+r.hoja;
   $('organizedSummary').innerHTML=ReportesResumen.render(r,response.detalle);$('sourceCellsPanel').hidden=true;$('toggleSourceData').setAttribute('aria-pressed','false');$('toggleSourceData').textContent='Ver referencias de origen';
   $('dailyCells').innerHTML=response.detalle.cells.map(c=>{const raw=['s','inlineStr','str'].includes(c.type)?c.text:c.raw===null?'Sin valor guardado':c.raw;return '<tr><td>'+esc(c.address)+'</td><td>'+esc(c.text)+'</td><td class="source-audit">'+esc(raw)+'</td><td class="source-audit">'+esc(c.formula===null?'':('='+c.formula))+'</td></tr>'}).join('');
   $('dailyDetail').hidden=false;$('dailyStatus').textContent='Datos consultados desde el informe guardado.';$('dailyStatus').classList.remove('error');
  }catch(e){$('dailyStatus').textContent=e.message;$('dailyStatus').classList.add('error')}
 }
 $('toggleSourceData').onclick=()=>{const show=$('toggleSourceData').getAttribute('aria-pressed')!=='true';$('toggleSourceData').setAttribute('aria-pressed',String(show));$('savedCellsTable').classList.toggle('show-source',show);$('sourceCellsPanel').hidden=!show;$('toggleSourceData').textContent=show?'Ocultar referencias de origen':'Ver referencias de origen'};
 $('dailyReports').addEventListener('click',event=>{const button=event.target.closest('[data-daily-id]');if(button)openDaily(button.dataset.dailyId)});
 $('refreshDaily').onclick=loadDaily;$('dailyDate').onchange=$('dailyToll').onchange=renderDaily;
 $('clearDailyFilters').onclick=()=>{$('dailyDate').value='';$('dailyToll').value='';renderDaily()};$('closeDailyDetail').onclick=()=>{$('dailyDetail').hidden=true};
 $('saveReportForm').onsubmit=async event=>{
  event.preventDefault();if(!preview||!active||busy)return;busy=true;$('saveReport').disabled=true;$('reportFile').disabled=true;status('Guardando los datos del informe en el sistema...');
  const record=active,source=preview;
  try{
   const response=await ZimaAccess.api('guardarinforme',{fecha:$('reportDate').value,peaje:$('reportToll').value,hash:record.sha256,archivo:record.name,hoja:source.name,detalle:{rowCount:source.rowCount,columnCount:source.columnCount,cells:source.cells,warnings:source.warnings}},true);
   if(!response.ok){
    if(response.error==='Acción no disponible o sin permiso en Certificados.')throw Error('La implementación de Apps Script todavía no reconoce Guardar informe. Copia el code.gs versión 3.3.0 y actualiza la implementación seleccionando Nueva versión. Los datos del Excel siguen disponibles para reintentar.');
    throw Error(response.error||'No fue posible guardar el informe.');
   }
   await storage('readwrite',store=>store.delete(record.id));clearPreview();await refresh();status(response.mensaje);await loadDaily();$('dailyDate').value=response.informe.fecha;$('dailyToll').value=response.informe.peaje;renderDaily();section('daily');await openDaily(response.informe.id);
  }catch(e){status(e.message,true)}finally{busy=false;$('saveReport').disabled=!preview||!tolls.length;$('reportFile').disabled=!db}
 };

 window.addEventListener('pagehide',()=>{sessionFiles.clear();records=[];clearPreview();drawList()});
 $('logout').onclick=()=>ZimaUI.confirmLogout();
 loadTolls();loadDaily();
 try{db=await openDatabase();await refresh();clearPreview()}catch(e){$('reportFile').disabled=true;status(e.message,true)}
})();
