(async function(){
 'use strict';
 if(!await ZimaAccess.ready||!ZimaAccess.usuario.granAdmin)return;
 const $=id=>document.getElementById(id),api=ZimaAccess.api;
 const money=n=>n.toLocaleString('es-CO',{style:'currency',currency:'COP',maximumFractionDigits:0});
 const status=text=>$('status').textContent=text;

 let reports=[];
 $('logout').onclick=()=>ZimaUI.confirmLogout();
 document.querySelectorAll('.tiles span').forEach((el,i)=>el.innerHTML=ZimaUI.icon(['file-earmark-spreadsheet','journal-check'][i]));
 function addRow(table,values){
  const row=$(table).insertRow();
  for(const value of values)row.insertCell().textContent=value;
  return row.lastElementChild;
 }
 let page=1;
 const sha256=async bytes=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 function encode(bytes){
  const blocks=[];
  for(let start=0;start<bytes.length;start+=24576)blocks.push(btoa(String.fromCharCode(...bytes.subarray(start,start+24576))));
  return blocks.join('');
 }
 function saveFile(bytes,name){
  const url=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  const a=document.createElement('a');
  a.href=url;a.download=name.replace(/[\\/]/g,'_');a.click();
  setTimeout(()=>URL.revokeObjectURL(url),60000);
 }
 async function download(r,button){
  button.disabled=true;
  const notice=$('downloadStatus');
  notice.textContent='Preparando '+r.archivo+'…';
  try{
   const result=await api(r.original?'descargarinforme':'detalleinforme',{id:r.id},Boolean(r.original));
   if(!result.ok)throw Error(result.error||'No se pudo consultar el informe.');
   if(r.original){
    const raw=atob(result.original),bytes=new Uint8Array(raw.length);
    for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
    if(await sha256(bytes)!==result.hash)throw Error('El archivo recibido está incompleto. Vuelve a intentar la descarga.');
    saveFile(bytes,result.archivo);
   }else{
    const book=new ExcelJS.Workbook(),sheet=book.addWorksheet(r.hoja||'Informe');
    for(const cell of result.detalle.cells){
     const numeric=['2','n'].includes(cell.type)&&cell.raw!=null&&cell.raw.trim()!==''&&Number.isFinite(Number(cell.raw));
     sheet.getCell(cell.address).value=numeric?Number(cell.raw):String(cell.text);
    }
    saveFile(await book.xlsx.writeBuffer(),r.archivo.replace(/\.xlsx$/i,'')+' - valores.xlsx');
   }
   notice.textContent='Descarga iniciada · '+r.archivo;
  }catch(e){notice.textContent=e.message}finally{button.disabled=false}
 }
 function filtered(){
  const query=($('search').value||'').trim().toLocaleLowerCase('es');
  return reports.filter(r=>(!$('date').value||r.fecha===$('date').value)&&(!$('station').value||r.peaje===$('station').value)&&
   [r.archivo,r.peaje,r.creadoPor,r.fecha].join(' ').toLocaleLowerCase('es').includes(query));
 }
 const columns=r=>[r.fecha,r.peaje,r.archivo,r.creadoPor,r.automatico?'Disponible':'Sin totales'];
 function render(){
  const rows=filtered(),size=Number($('size').value)||10;
  page=Math.min(Math.max(1,page),Math.ceil(rows.length/size)||1);
  const start=(page-1)*size;
  $('history').replaceChildren();
  for(const r of rows.slice(start,start+size)){
   const row=$('history').insertRow(),button=document.createElement('button');
   button.textContent=r.original?'Descargar Excel':'Descargar valores';
   button.setAttribute('aria-label',button.textContent+' · '+r.archivo);
   button.onclick=()=>download(r,button);
   row.insertCell().append(button);
   for(const value of columns(r))row.insertCell().textContent=value;
  }
  if(!rows.length)addRow('history',['Sin informes para estos filtros.']).colSpan=6;
  $('previous').disabled=page===1;
  $('next').disabled=start+size>=rows.length;
  $('exportList').disabled=!rows.length;
  $('legacyNote').hidden=!rows.some(r=>!r.original||!r.automatico);
  $('count').textContent=rows.length?(start+1)+'–'+Math.min(start+size,rows.length)+' de '+rows.length+' informes':'0 informes';
 }
 function reset(){page=1;render()}
 $('size').onchange=$('search').oninput=reset;
 $('previous').onclick=()=>{page--;render()};
 $('next').onclick=()=>{page++;render()};
 $('exportList').onclick=async()=>{
  try{
   const book=new ExcelJS.Workbook(),sheet=book.addWorksheet('Informes');
   sheet.addRow(['Fecha','Peaje','Archivo','Publicado por','Uso automático','Descarga']);
   sheet.addRows(filtered().map(r=>[...columns(r),r.original?'Original':'Valores']));
   sheet.getRow(1).font={bold:true};
   [16,24,48,24,20,16].forEach((width,i)=>sheet.getColumn(i+1).width=width);
   saveFile(await book.xlsx.writeBuffer(),'Informes por día.xlsx');
  }catch(e){$('downloadStatus').textContent=e.message}
 };
 function expand(active){
  for(const [folder,id] of [['consultar','expand'],['cargar','expandBatch']]){
   const on=active&&location.hash==='#'+folder;
   $(folder).classList.toggle('expanded',on);
   $(id).textContent=on?'Restaurar':'Expandir';
   $(id).setAttribute('aria-pressed',String(on));
  }
 }
 $('expand').onclick=()=>expand($('expand').getAttribute('aria-pressed')!=='true');
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]'))expand(false)});

 async function refresh(){
  $('refresh').disabled=true;status('Consultando informes…');
  try{
   const r=await api('informesdiarios');
   if(!r.ok)throw Error(r.error);
   reports=r.rows;
   const selected=$('station').value;
   $('station').replaceChildren(new Option('Todos',''));
   for(const name of new Set([...r.peajes.map(p=>p.nombre),...reports.map(p=>p.peaje)]))$('station').add(new Option(name,name,false,name===selected));
   render();status('');
  }catch(e){status(e.message)}finally{$('refresh').disabled=false}
 }
 function openFolder(){
  const active=['#consultar','#cargar'].includes(location.hash)?location.hash.slice(1):'home';
  expand(false);
  $('reportTabs').hidden=active==='home';
  document.querySelectorAll('#reportTabs a').forEach(a=>a.setAttribute('aria-current',a.hash===location.hash?'page':'false'));
  for(const folder of document.querySelectorAll('.folder'))folder.hidden=folder.id!==active;
  $(active).querySelector('h2')?.focus();
  status('');
  if(active==='consultar')refresh();
 }
 $('date').onchange=$('station').onchange=reset;
 $('refresh').onclick=refresh;
 window.addEventListener('hashchange',openFolder);
 openFolder();

 async function prepare(file){
  const {sheet}=await leerLibroComparacion(file);
  const info=identificarInforme(sheet),totals=extraerTotalesInforme(sheet);
  const bytes=new Uint8Array(await file.arrayBuffer());
  const hash=await sha256(bytes);
  const cells=[];
  sheet.eachRow(row=>row.eachCell(cell=>{
   if(cell.isMerged&&cell.master.address!==cell.address)return;
   const value=valorCeldaInforme(cell.value),text=value instanceof Date?value.toISOString():String(value);
   cells.push({address:cell.address,text,raw:text,type:String(cell.type),formula:cell.formula||null});
  }));
  return {...info,...totals,hash,archivo:file.name,hoja:sheet.name,detalle:{rowCount:sheet.rowCount,columnCount:sheet.columnCount,cells}};
 }
 // El lote de revisión solo vive en memoria mientras la página está abierta.
 const batch=[];
 window.addEventListener('pagehide',()=>{
  for(const item of batch){item.data=null;item.file=null}
  batch.length=0;
  reports=[];
  $('files').value='';
  $('preview').replaceChildren();
  $('history').replaceChildren();
 });
 window.addEventListener('pageshow',event=>{if(event.persisted)location.reload()});
 let busy=false;
 const message=text=>$('uploadStatus').textContent=text;
 // Mismos alias que normalizarPeaje_ en Apps Script.
 function dayKey({fecha,peaje}){
  const name=peaje.trim().replace(/\s+/g,' ').toUpperCase();
  const station=name.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/^PEAJES?\s+(?:DE\s+)?/,'').replace(/^LA FRAGUA$/,'FRAGUA');
  return fecha+'|'+(['FRAGUA','ZARAGOZA','SANTA ISABEL'].includes(station)?station:name);
 }
 function reviewBatch(){
  const counts=new Map();
  for(const item of batch)if(item.data)counts.set(item.key,(counts.get(item.key)||0)+1);
  for(const item of batch)if(item.data){
   item.conflict=counts.get(item.key)>1;
  }
  return batch.filter(item=>item.data&&!item.conflict);
 }
 function renderBatch(){
  const ready=reviewBatch();
  $('batchCount').textContent=batch.length;
  $('chooseFolder').disabled=$('folderFiles').disabled=$('choose').disabled=$('dropFiles').disabled=$('files').disabled=busy;
  $('clearBatch').disabled=busy||!batch.length;
  $('save').disabled=busy||!ready.length;
  $('save').textContent=ready.length&&ready.every(item=>item.state==='failed')?'Reintentar pendientes':'Publicar informes';
  $('preview').replaceChildren();
  if(!batch.length)addRow('preview',['Agrega archivos para revisar la fecha, el peaje y los importes.']).colSpan=7;
  for(const item of batch){
   const row=$('preview').insertRow(),action=row.insertCell();
   if(item.state==='published')action.textContent='—';
   else{
    const remove=document.createElement('button');
    remove.textContent='Quitar';
    remove.disabled=busy;
    remove.setAttribute('aria-label','Quitar '+item.name+' de la lista');
    remove.onclick=()=>{
     batch.splice(batch.indexOf(item),1);
     renderBatch();summary();
    };
    action.append(remove);
   }
   for(const value of item.values)row.insertCell().textContent=value;
   item.cell=row.insertCell();
   item.cell.className=item.conflict?'failed':item.state;
   item.cell.textContent=item.conflict?'Día y peaje repetidos. Deja un solo archivo.':item.label;
  }
 }
 function summary(){
  const conflicts=batch.filter(i=>i.conflict).length;
  message(batch.filter(i=>i.data&&!i.conflict).length+' listos para publicar'+(conflicts?' · '+conflicts+' en conflicto por día y peaje':''));
 }
 async function addFiles(files){
  if(busy||!files.length)return;
  busy=true;renderBatch();
  progress.max=files.length;
  for(const [index,entry] of files.entries()){
   progress.value=index;
   const path=entry.webkitRelativePath||entry.name;
   cloud('Revisando Excel '+(index+1)+' de '+files.length,path);
   try{
    const file=entry.handle?await entry.handle.getFile():entry;
    const data=await prepare(file);
    if(batch.some(item=>item.hash===data.hash))throw Error('Archivo repetido en la lista.');
    const key=dayKey(data);
    if(batch.some(i=>i.key===key&&i.state==='published'))throw Error('Día ya publicado para este peaje.');
    batch.push({data,file,key,hash:data.hash,name:file.name,state:'ready',label:data.avisoEspeciales||'Listo',values:[path,data.fecha,data.peaje,money(data.totalEntregado),money(data.totalIpRev)]});
   }catch(e){
    batch.push({name:entry.name,state:'failed',label:e.message,values:[path,'—','—','—','—']});
   }
  }
  dialog.close();
  busy=false;renderBatch();
  summary();
 }
 $('choose').onclick=()=>$('files').click();
 async function selectDays(entries){
  const files=await elegirCarpetasInforme(entries);
  if(!files)return;
  if(!files.length)return message('No hay archivos .xlsx en la carpeta ni en sus subcarpetas.');
  return addFiles(files);
 }
 $('folderFiles').onchange=()=>{
  const files=Array.from($('folderFiles').files);
  $('folderFiles').value='';
  return selectDays(files);
 };
 $('dropFiles').onclick=$('chooseFolder').onclick=async()=>{
  if(busy)return;
  if(!window.showDirectoryPicker)return $('folderFiles').click();
  const entries=[];
  async function scan(folder,path){
   for await(const handle of folder.values()){
    const relative=path+'/'+handle.name;
    if(handle.kind==='directory')await scan(handle,relative);
    else if(archivosExcelInforme([handle]).length){
     entries.push({handle,name:handle.name,webkitRelativePath:relative});
    }
   }
  }
  busy=true;renderBatch();
  try{
   const root=await window.showDirectoryPicker({mode:'read'});
   progress.removeAttribute('value');
   cloud('Buscando archivos Excel',root.name);
   await scan(root,root.name);
  }catch(e){
   if(e.name!=='AbortError')message('No se pudo leer la carpeta. Arrástrala al recuadro o usa Agregar archivos.');
   return;
  }finally{
   if(dialog.open)dialog.close();
   busy=false;renderBatch();
  }
  return selectDays(entries);
 };
 $('files').onchange=()=>{
  const files=Array.from($('files').files);
  $('files').value='';
  return addFiles(files);
 };
 $('dropFiles').ondragover=e=>{
  e.preventDefault();
  if(!busy)$('dropFiles').classList.add('dragging');
 };
 $('dropFiles').ondragleave=()=>$('dropFiles').classList.remove('dragging');
 $('dropFiles').ondrop=async e=>{
  e.preventDefault();$('dropFiles').classList.remove('dragging');
  if(busy)return;
  busy=true;renderBatch();message('Buscando informes…');
  try{
   const files=await informesArrastrados(e.dataTransfer);
   busy=false;
   if(files.length)return await addFiles(files);
   message('No se encontraron informes. Usa Agregar carpeta para buscar en subcarpetas.');
  }catch(e){message('No se pudo leer la carpeta. Usa Agregar carpeta para seleccionarla.')}
  finally{busy=false;renderBatch()}
 };
 $('clearBatch').onclick=()=>{
  batch.length=0;message('');renderBatch();
 };
 $('expandBatch').onclick=()=>expand($('expandBatch').getAttribute('aria-pressed')!=='true');
 renderBatch();
 const dialog=$('cloudUpload'),progress=$('cloudProgress');
 function cloud(title,detail,action){
  $('cloudTitle').textContent=title;
  $('cloudDetail').textContent=detail;
  $('cloudActions').hidden=!action;
  $('cloudCancel').hidden=action!=='Publicar';
  progress.hidden=Boolean(action);
  if(!dialog.open)dialog.showModal();
  dialog.oncancel=e=>e.preventDefault();
  if(!action)return;
  $('cloudAccept').textContent=action;
  return new Promise(resolve=>{
   const finish=ok=>{
    $('cloudCancel').onclick=$('cloudAccept').onclick=null;
    dialog.oncancel=e=>e.preventDefault();
    resolve(ok);
   };
   dialog.oncancel=e=>{e.preventDefault();finish(false)};
   $('cloudCancel').onclick=()=>finish(false);
   $('cloudAccept').onclick=()=>finish(true);
   $(action==='Publicar'?'cloudCancel':'cloudAccept').focus();
  });
 }
 $('save').onclick=async()=>{
  if(busy)return;
  const candidates=reviewBatch();
  if(!candidates.length)return;
  busy=true;renderBatch();
  try{
   progress.removeAttribute('value');
   cloud('Verificando informes','Consultando los días publicados en la nube…');
   const history=await api('informesdiarios');
   if(!history.ok||!Array.isArray(history.rows))throw Error(history.error||'No se pudieron verificar los días publicados.');
   // Los registros antiguos pueden completar el original o los totales con el mismo Excel.
   const existing=new Set(history.rows.filter(r=>r.original&&r.automatico).map(dayKey));
   const pending=[];
   for(const item of candidates){
    if(existing.has(item.key)){
     item.state='published';item.label='Ya existe un informe para este día y peaje.';
     item.data=null;item.file=null;
    }else pending.push(item);
   }
   renderBatch();
   const skipped=candidates.length-pending.length;
   const note=(skipped?' Se omitieron '+skipped+' por estar ya publicados.':'')+
    (batch.some(i=>i.conflict)?' Los días en conflicto quedan pendientes.':'');
   if(!pending.length){
    message('Sin informes nuevos.'+note);
    await cloud('Sin informes nuevos','No se subió ningún archivo.'+note,'Entendido');
    return;
   }
   if(!await cloud('¿Publicar en la nube?',(pending.length===1?'Se guardará 1 informe':'Se guardarán '+pending.length+' informes')+' en Informes por día.'+note,'Publicar'))return;
   progress.max=pending.length;
   progress.value=0;
   let done=0;
   for(const [index,item] of pending.entries()){
    if(!item.data)break;
    cloud('Subiendo '+(index+1)+' de '+pending.length,item.data.fecha+' · '+item.data.peaje+' · '+item.name);
    message('Publicando '+(index+1)+' de '+pending.length+'…');
    item.cell.textContent='Publicando…';
    try{
     // Codificar solo el archivo actual evita mantener todo el árbol de carpetas en memoria.
     const original=encode(new Uint8Array(await item.file.arrayBuffer()));
     const r=await api('guardarinforme',{...item.data,original},true);
     if(!r.ok){
      if(r.error==='No tienes permiso para guardar informes.')throw Error('El servidor usa la validación anterior. Actualiza la implementación de Apps Script y reintenta.');
      throw Error(r.error||'No se pudo publicar el informe.');
     }
     if(!r.informe?.original||!r.informe.id||r.originalVerificado!==true)throw Error('No se confirmó el original en Google Sheets. Actualiza Apps Script y reintenta con el mismo Excel.');
     item.label=r.duplicado?'Ya estaba en la nube':'Publicado en la nube';
     item.state='published';item.data=null;item.file=null;done++;
    }catch(e){item.state='failed';item.label=e.message}
    item.cell.textContent=item.label;
    item.cell.className=item.state;
    progress.value=index+1;
   }
   const result=done+' de '+pending.length+' disponibles en Informes por día.'+note;
   message(result);
   await cloud(done===pending.length?'Subida completada':'Revisa los informes pendientes',result,'Entendido');
  }catch(e){
   message(e.message);
   await cloud('No se pudo completar la publicación',e.message,'Entendido');
  }finally{
   dialog.close();busy=false;renderBatch();
  }
 };
})();
