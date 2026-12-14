/* Reads the uploaded report's actual PDF text into a positioned Excel sheet. */
(function(){
 'use strict';
 const input=document.getElementById('certAttachmentFile'),status=document.getElementById('certAttachmentStatus');
 if(!input||!status)return;
 window.ZimaAnexoInforme=null;
 function setStatus(message,state){status.textContent=message;status.dataset.state=state||''}
 async function readPdf(file){
  if(!file||(!/\.pdf$/i.test(file.name)&&file.type!=='application/pdf'))throw Error('Selecciona un archivo PDF.');
  if(file.size>10*1024*1024)throw Error('El PDF debe pesar 10 MB o menos.');
  pdfjsLib.GlobalWorkerOptions.workerSrc='assets/vendor/pdf.worker.min.js';
  const doc=await pdfjsLib.getDocument({data:await file.arrayBuffer(),isEvalSupported:false}).promise;
  if(doc.numPages>10){await doc.destroy();throw Error('El informe admite hasta 10 páginas.');}
  const pages=[];
  try{
   for(let number=1;number<=doc.numPages;number++){
    setStatus(`Leyendo texto de la página ${number} de ${doc.numPages}…`,'loading');
    const page=await doc.getPage(number),viewport=page.getViewport({scale:1}),content=await page.getTextContent();
    const items=content.items.filter(item=>String(item.str||'').trim()).map(item=>({text:String(item.str),x:Number(item.transform[4]),y:Number(item.transform[5]),width:Number(item.width)||0,height:Number(item.height)||0}));
    if(!items.length)throw Error(`La página ${number} no contiene texto seleccionable. No se convirtió a imágenes para evitar un Excel pesado.`);
    pages.push({width:viewport.width,height:viewport.height,items});page.cleanup();
   }
  }catch(error){await doc.destroy();throw error}
  await doc.destroy();
  return {fileName:file.name,pages,certificadoId:null};
 }
 input.addEventListener('change',async()=>{
  const file=input.files&&input.files[0];if(!file)return;
  input.disabled=true;window.ZimaAnexoInforme=null;
  try{
   const attachment=await readPdf(file);
   try{if(typeof certificadoActual!=='undefined'&&certificadoActual)attachment.certificadoId=String(certificadoActual.id)}catch(_){}
   window.ZimaAnexoInforme=attachment;
   setStatus(`${file.name} · ${attachment.pages.length} página(s) leídas como datos de Excel.`,'ready');
  }catch(error){input.value='';setStatus(error.message||'No se pudo leer el texto del PDF.','error')}
  finally{input.disabled=false}
 });
 window.ZimaAnexoExcel={appendToCertificate(workbook,certificate){
  const attachment=window.ZimaAnexoInforme;
  if(!attachment||!attachment.certificadoId||String(attachment.certificadoId)!==String(certificate.id))return 0;
  const sheet=workbook.worksheets[0];let row=24;
  attachment.pages.forEach((page,pageIndex)=>{
   if(pageIndex)row++;
   const lines=[];
   page.items.forEach(item=>{
    let line=lines.find(candidate=>Math.abs(candidate.y-item.y)<=1.5);
    if(!line){line={y:item.y,cells:new Map()};lines.push(line)}
    const col=Math.max(2,Math.min(8,Math.floor(item.x/page.width*7)+2)),prior=line.cells.get(col);
    line.cells.set(col,prior?prior+' '+item.text:item.text);
   });
   lines.sort((a,b)=>b.y-a.y).forEach(line=>{
    line.cells.forEach((value,col)=>{
     const cell=sheet.getCell(row,col);cell.value=value;cell.font={name:'Arial',size:7,color:{argb:'FF111827'}};cell.alignment={vertical:'middle',wrapText:false};
    });
    sheet.getRow(row).height=10;row++;
   });
  });
  sheet.pageSetup={...sheet.pageSetup,orientation:'portrait',paperSize:9,fitToPage:true,fitToWidth:1,fitToHeight:0,printArea:`B2:H${row-1}`};
  sheet.views=[{showGridLines:false}];
  return row-24;
 }};
})();
