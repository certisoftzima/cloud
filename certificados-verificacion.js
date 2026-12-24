/* Compare the current certificate's cash amounts with the transport PDF. */
(function(){
 'use strict';
 let report=null,loading=false,tieneDiferencias=false,confirmando=false;
 function instalarPestanas(){
  const tabs=[...document.querySelectorAll('.results-tabs [role="tab"]')];if(!tabs.length)return;
  function activate(index,focus){tabs.forEach((tab,i)=>{const selected=i===index;tab.setAttribute('aria-selected',String(selected));tab.tabIndex=selected?0:-1;$(tab.getAttribute('aria-controls')).hidden=!selected});if(focus)tabs[index].focus()}
  tabs.forEach((tab,index)=>{tab.addEventListener('click',()=>activate(index,false));tab.addEventListener('keydown',event=>{let next=index;if(event.key==='ArrowRight')next=(index+1)%tabs.length;else if(event.key==='ArrowLeft')next=(index+tabs.length-1)%tabs.length;else if(event.key==='Home')next=0;else if(event.key==='End')next=tabs.length-1;else return;event.preventDefault();activate(next,true)})});
 }
 function detalleNumerico(){return leerCorreccionesDetalle().map(d=>({...d,totalEntregado:d.totalEntregado===''?NaN:Number(d.totalEntregado),totalIpRev:d.totalIpRev===''?NaN:Number(d.totalIpRev)}))}
 function verificar(){
  const status=$('verificacionEstado');if(!status)return false;
  let valid=false,comparable=false;tieneDiferencias=false;
  $('verificacionFilas').innerHTML=loading?'<tr><td class="empty" colspan="4">Leyendo el PDF…</td></tr>':!report?'<tr><td class="empty" colspan="4">Carga el PDF de Transbank para consultar la comparación.</td></tr>':'';$('verificacionTotales').innerHTML='';
  if(loading)status.textContent='Leyendo el certificado PDF...';
  else if(!report)status.textContent='';
  else {
   const totals=new Map();
   for(const row of report.rows){const peaje=ZimaCertificados.station(row.peaje);totals.set(peaje,(totals.get(peaje)||0)+row.total)}
   let rows=[...totals].map(([peaje,transport])=>({peaje,transport,system:null,difference:null}));
   let systemTotal=null;
   try{
    const days=detalleNumerico(),result=ZimaCertificados.compare(report,days,'efectivo');
    rows=result.rows;systemTotal=days.reduce((sum,d)=>sum+d.totalEntregado,0);
    valid=result.errors.length===0;comparable=true;tieneDiferencias=!valid;
    status.textContent=report.fileName+' - '+(valid?'Los valores de efectivo coinciden.':rows.some(r=>r.difference!==0)?'Advertencia: hay diferencias. Puedes generar el certificado despues de revisarlas.':'Advertencia: las fechas del PDF no corresponden al periodo seleccionado. Puedes generar con esta advertencia.');
   }catch(e){status.textContent=report.fileName+' - Totales certificados leidos. Completa los recaudos para comparar.'}
   $('verificacionFilas').innerHTML=rows.map(r=>{const match=r.difference===0,kind=r.difference==null?'verification-neutral':match?'verification-match':'verification-mismatch',label=r.difference==null?'Sin comparar':match?'Coincide · '+money(r.difference):'Diferencia · '+money(r.difference);return '<tr class="'+kind+'"><td>'+esc(r.peaje)+'</td><td>'+(r.system==null?'Sin dato':money(r.system))+'</td><td>'+(r.transport==null?'Sin dato':money(r.transport))+'</td><td><span class="verification-result">'+label+'</span></td></tr>'}).join('');
   const totalDifference=systemTotal==null?null:report.total-systemTotal,totalKind=totalDifference==null?'verification-neutral':totalDifference===0?'verification-match':'verification-mismatch',totalLabel=totalDifference==null?'Sin comparar':totalDifference===0?'Coincide · '+money(totalDifference):'Diferencia · '+money(totalDifference);
   $('verificacionTotales').innerHTML='<tr class="'+totalKind+'"><th>Total general</th><th>'+(systemTotal==null?'Sin dato':money(systemTotal))+'</th><th>'+money(report.total)+'</th><th><span class="verification-result">'+totalLabel+'</span></th></tr>';
  }
  status.classList.toggle('verification-info',loading);
  status.classList.toggle('verification-warning',tieneDiferencias);
  status.classList.toggle('verification-success',valid);
  status.hidden=!loading&&!report;
  if(comparable&&!$('saveBtn').disabled){$('saveBtn').textContent=tieneDiferencias?'Generar con diferencias':(resumenSistema?.fila?.certificado?'Guardar correccion':'Generar certificado');$('saveBtn').title=tieneDiferencias?'Hay diferencias con Transbank. Se mostrara una advertencia antes de generar.':'Generar el certificado';}
  if(!comparable){$('saveBtn').disabled=true;$('saveBtn').title='Carga un PDF de Transbank y completa los valores antes de generar.';}
  return comparable;
 }
 const originalResumen=actualizarResumen;
 actualizarResumen=function(){originalResumen();verificar()};
 const originalGuardar=guardar;
 guardar=async function(){
  if(confirmando)return;
  actualizarResumen();if(!verificar()||$('saveBtn').disabled)return;
  if(tieneDiferencias){
   const snapshot=JSON.stringify(leerCorreccionesDetalle()),source=report;
   const total=detalleNumerico().reduce((sum,d)=>sum+d.totalEntregado,0);
   confirmando=true;
   let accepted=false;
   try{accepted=await ZimaUI.confirm({
    tone:'warning',danger:false,
    title:'Hay diferencias por revisar',
    message:'El efectivo a certificar presenta diferencias de valores, peajes o fechas frente al PDF de Transbank. Si continúas, se usarán los valores de la tabla de recaudos.',
    detail:'Efectivo a certificar: '+money(total)+'\nCertificado Transbank: '+money(report.total)+'\nDiferencia total (PDF - recaudos): '+money(report.total-total),
    confirmText:'Generar con diferencias',cancelText:'Volver a revisar'
   })}finally{confirmando=false}
   if(!accepted)return;
   if(source!==report||snapshot!==JSON.stringify(leerCorreccionesDetalle())){avisoComparacion('Los datos cambiaron durante la revisión. Comprueba los valores y vuelve a generar.',true);return;}
   actualizarResumen();if(!verificar()||$('saveBtn').disabled)return;
  }
  return originalGuardar();
 };
 const originalLimpiar=limpiarFormularioCertificado;
 limpiarFormularioCertificado=async function(){report=null;$('verificarPdf').value='';return originalLimpiar()};
 document.addEventListener('zima:ready',()=>{
  if(!SESSION.token||!autorizado())return;
  instalarPestanas();
  $('verificarPdf').addEventListener('change',async()=>{
   const input=$('verificarPdf'),file=input.files?.[0];if(!file)return;
   report=null;loading=true;input.disabled=true;actualizarResumen();
   let doc=null;
   try{
    if(!/\.pdf$/i.test(file.name))throw Error('Selecciona un archivo PDF.');
    if(file.size>10*1024*1024)throw Error('El PDF debe pesar 10 MB o menos.');
    pdfjsLib.GlobalWorkerOptions.workerSrc='assets/vendor/pdf.worker.min.js';
    doc=await pdfjsLib.getDocument({data:await file.arrayBuffer(),isEvalSupported:false}).promise;
    if(doc.numPages>30)throw Error('El PDF admite hasta 30 paginas.');
    const pages=[];
    for(let i=1;i<=doc.numPages;i++){
     const page=await doc.getPage(i),text=await page.getTextContent();
     if(!text.items.some(item=>String(item.str||'').trim()))throw Error('El PDF no contiene texto seleccionable en la pagina '+i+'.');
     pages.push(text);page.cleanup();
    }
    report={...ZimaCertificados.parseTransportPages(pages),fileName:file.name};
   }catch(e){avisoComparacion('No se pudo verificar el PDF: '+e.message,true)}
   finally{if(doc)await doc.destroy();loading=false;input.disabled=false;input.value='';actualizarResumen()}
  });
  actualizarResumen();
 });
})();
