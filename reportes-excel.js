/* Visor de origen: no evalúa fórmulas ni transforma datos de negocio. */
(function(root){
 'use strict';
 const escape = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const nodes=(element,name)=>Array.from(element.getElementsByTagNameNS('*',name));
 const direct=(element,name)=>Array.from(element.children).find(e=>e.localName===name);
 function parseXml(text){
  const xml=new DOMParser().parseFromString(text,'application/xml');
  if(xml.getElementsByTagName('parsererror').length)throw Error('El archivo contiene XML no válido.');
  return xml;
 }
 function resolvePart(base,target){
  if(/^[a-z]+:/i.test(target)||target.startsWith('//'))throw Error('No se permiten referencias externas para la hoja.');
  const parts=(target.startsWith('/')?target.slice(1):base.slice(0,base.lastIndexOf('/')+1)+target).split('/'),out=[];
  for(const p of parts){if(p==='..')out.pop();else if(p&&p!=='.')out.push(p)}return out.join('/');
 }
 function coord(address){const m=/^\$?([A-Z]+)\$?(\d+)$/.exec(address);if(!m)throw Error('Referencia de celda no válida.');return {row:Number(m[2]),col:[...m[1]].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0)}}
 function letters(col){let s='';for(;col;col=Math.floor((col-1)/26))s=String.fromCharCode(65+(col-1)%26)+s;return s}
 function color(value,fallback){return value?.argb&&/^[0-9a-f]{8}$/i.test(value.argb)?'#'+value.argb.slice(2):value?.indexed===64?'#000000':fallback}
 function numericText(raw,format,warnings,address){
  const fmt=(format||'General').replace(/\[\$([^\]-]*)-[^\]]+\]/g,'$1').trim();
  if(!fmt||/^general$/i.test(fmt)||fmt==='@')return raw;
  const sections=fmt.split(';'),value=Number(raw),selected=(value<0?sections[1]:value===0?sections[2]:sections[0])||sections[0];
  const withoutLiterals=selected.replace(/"[^"]*"|\\./g,'');
  if(/\[[^\]]+\]|[a-z]/i.test(withoutLiterals)||/[Ee][+-]|\//.test(withoutLiterals)){
   warnings.add('Hay formatos numéricos no compatibles: se muestra el valor original sin modificar ('+address+').');return raw;
  }
  if(!/[0#?]/.test(withoutLiterals))return selected.replace(/"([^"]*)"/g,'$1').replace(/\\(.)/g,'$1');
  const pattern=withoutLiterals.match(/[0#?,]+(?:\.[0#?]+)?/);
  if(!pattern){warnings.add('Formato no compatible en '+address+': se muestra el valor original.');return raw}
  const decimals=(pattern[0].split('.')[1]||''),percent=selected.includes('%');
  const digits=raw.replace(/[^0-9]/g,'').replace(/^0+/,'').length;
  if(digits>15){warnings.add('Se conserva el número original de alta precisión en '+address+'.');return raw}
  const magnitude=Math.abs(value)*(percent?100:1);
  let text=new Intl.NumberFormat('es-CO',{useGrouping:pattern[0].includes(','),minimumFractionDigits:(decimals.match(/0/g)||[]).length,maximumFractionDigits:decimals.length}).format(magnitude);
  const visible=selected.replace(/"([^"]*)"/g,'$1').replace(/\\(.)/g,'$1').replace(/_[^ ]|\*./g,'');
  const match=visible.match(/[0#?,]+(?:\.[0#?]+)?/);
  if(match)text=visible.slice(0,match.index)+text+visible.slice(match.index+match[0].length);
  if(value===0&&sections[2]&&/"[^\"]*-/.test(sections[2]))text=sections[2].replace(/[0#?]/g,'').replace(/"/g,'');
  return value<0&&!sections[1]?'-'+text:text;
 }
 function dateText(date,format,warnings,address){
  const fmt=(format||'').replace(/\[[^\]]*\]/g,'');
  if(/h|s|am\/pm/i.test(fmt)){warnings.add('Fecha u hora con formato no compatible en '+address+': se muestra en formato ISO.');return date.toISOString()}
  const parts={yyyy:date.getUTCFullYear(),yy:String(date.getUTCFullYear()).slice(-2),mmmm:new Intl.DateTimeFormat('es-CO',{month:'long',timeZone:'UTC'}).format(date),mmm:new Intl.DateTimeFormat('es-CO',{month:'short',timeZone:'UTC'}).format(date),mm:String(date.getUTCMonth()+1).padStart(2,'0'),m:date.getUTCMonth()+1,dddd:new Intl.DateTimeFormat('es-CO',{weekday:'long',timeZone:'UTC'}).format(date),ddd:new Intl.DateTimeFormat('es-CO',{weekday:'short',timeZone:'UTC'}).format(date),dd:String(date.getUTCDate()).padStart(2,'0'),d:date.getUTCDate()};
  return fmt.replace(/"([^"]*)"|\\(.)|yyyy|mmmm|dddd|mmm|ddd|yy|mm|dd|m|d/g,(token,literal,escaped)=>literal??escaped??parts[token]);
 }
 function cellStyle(td,cell,numeric){
  const font=cell.font||{},a=cell.alignment||{},b=cell.border||{},style=td.style;
  style.fontFamily=font.name||'Calibri, Arial, sans-serif';style.fontSize=(font.size||11)+'pt';style.fontWeight=font.bold?'700':'400';style.fontStyle=font.italic?'italic':'normal';style.color=color(font.color,'#000000');
  if(font.underline)style.textDecoration='underline';if(font.strike)style.textDecoration='line-through';
  style.textAlign=({center:'center',centerContinuous:'center',right:'right',left:'left',justify:'justify',distributed:'justify'})[a.horizontal]||(numeric?'right':'left');
  style.verticalAlign=({middle:'middle',top:'top',bottom:'bottom'})[a.vertical]||'bottom';
  style.whiteSpace=a.wrapText?'pre-wrap':'pre';if(a.indent)style.paddingLeft=(a.indent*10+2)+'px';
  if(cell.fill?.pattern==='solid')style.backgroundColor=color(cell.fill.fgColor,'#fff');
  for(const edge of ['left','top','right','bottom'])if(b[edge]?.style){const line=b[edge];style['border'+edge[0].toUpperCase()+edge.slice(1)]=(line.style==='thick'?3:line.style==='medium'?2:1)+'px '+(line.style==='double'?'double':/dash/i.test(line.style)?'dashed':line.style==='dotted'?'dotted':'solid')+' '+color(line.color,'#000')}
 }
 async function read(buffer){
  if(!root.JSZip||!root.ExcelJS)throw Error('No se pudieron cargar los lectores de Excel. Recarga la página.');
  const zip=await root.JSZip.loadAsync(buffer);
  async function xmlPart(name,required=true){const file=zip.file(name);if(!file){if(required)throw Error('El Excel no contiene '+name+'.');return null}const text=await file.async('string');if(text.length>15000000)throw Error('La hoja supera el tamaño admitido para esta vista.');return parseXml(text)}
  const workbookXml=await xmlPart('xl/workbook.xml'),first=nodes(workbookXml,'sheet')[0];
  if(!first)throw Error('El archivo no contiene hojas.');
  const rels=await xmlPart('xl/_rels/workbook.xml.rels'),relId=first.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id');
  const rel=nodes(rels,'Relationship').find(r=>r.getAttribute('Id')===relId);
  if(!rel||rel.getAttribute('TargetMode')==='External')throw Error('No se encontró la primera hoja dentro del Excel.');
  const sheetPath=resolvePart('xl/workbook.xml',rel.getAttribute('Target')),sheetXml=await xmlPart(sheetPath);
  const rawCells=new Map(),warnings=new Set();let maxRow=1,maxCol=1;
  for(const c of nodes(sheetXml,'c')){
   const address=c.getAttribute('r'),pos=coord(address),v=direct(c,'v'),f=direct(c,'f');
   rawCells.set(address,{type:c.getAttribute('t'),raw:v?.textContent??null,formula:f?f.textContent:null,hasFormula:Boolean(f)});maxRow=Math.max(maxRow,pos.row);maxCol=Math.max(maxCol,pos.col);
  }
  if(maxRow>2000||maxCol>100||maxRow*maxCol>100000)throw Error('La primera hoja es demasiado grande para este visor. No se importó parcialmente.');
  const workbook=new root.ExcelJS.Workbook();await workbook.xlsx.load(buffer);
  const sheet=workbook.worksheets.find(s=>s.name===first.getAttribute('name'));
  if(!sheet)throw Error('No fue posible leer la primera hoja.');
  const merges=new Map(),covered=new Set();
  for(const range of sheet.model.merges||[]){const [start,end]=range.split(':'),a=coord(start),b=coord(end||start);if(b.row>2000||b.col>100)throw Error('El área combinada de la hoja supera el límite del visor.');maxRow=Math.max(maxRow,b.row);maxCol=Math.max(maxCol,b.col);merges.set(start,{rows:b.row-a.row+1,cols:b.col-a.col+1});for(let r=a.row;r<=b.row;r++)for(let c=a.col;c<=b.col;c++)if(r!==a.row||c!==a.col)covered.add(letters(c)+r)}
  if(maxRow*maxCol>100000)throw Error('La primera hoja supera el límite del visor.');
  const doc=document.implementation.createHTMLDocument(sheet.name),paper=doc.createElement('div'),table=doc.createElement('table'),colgroup=doc.createElement('colgroup'),body=doc.createElement('tbody');
  paper.className='sheet-paper';table.className='source-sheet';
  const widths=[0],heights=[0],measure=document.createElement('canvas').getContext('2d');let cellCount=0,formulaCount=0;const missing=[],cells=[];
  for(let c=1;c<=maxCol;c++){const column=sheet.getColumn(c),width=Math.max(5,Math.round((column.width||sheet.properties.defaultColWidth||8.43)*7+5));widths.push(widths[c-1]+width);const col=doc.createElement('col');col.style.width=width+'px';colgroup.append(col);if(column.hidden)warnings.add('La hoja tiene columnas ocultas; se muestran para no excluir datos.')}
  table.append(colgroup,body);
  for(let r=1;r<=maxRow;r++){
   const row=sheet.getRow(r),height=(row.height||sheet.properties.defaultRowHeight||15)*96/72;heights.push(heights[r-1]+height);
   const tr=doc.createElement('tr');tr.style.height=height+'px';body.append(tr);if(row.hidden)warnings.add('La hoja tiene filas ocultas; se muestran para no excluir datos.');
   for(let c=1;c<=maxCol;c++){
    const address=letters(c)+r;if(covered.has(address))continue;
    const cell=sheet.getCell(address),source=rawCells.get(address),td=doc.createElement('td'),span=merges.get(address),value=cell.value;let text='',numeric=false;
    if(span){td.rowSpan=span.rows;td.colSpan=span.cols}
    const formula=source?.hasFormula?(cell.formula||source.formula):null;
    if(source?.hasFormula){formulaCount++;if(source.raw===null||source.raw===''){missing.push(address);text='Sin resultado guardado';td.className='missing-result'}else if(source.type==='e'){text=source.raw;warnings.add('El archivo contiene errores de Excel; se muestran tal como están.')}else if(source.type==='str'){text=source.raw}else if(source.type==='b'){text=source.raw==='1'?'TRUE':'FALSE'}else{numeric=true;text=numericText(source.raw,cell.numFmt,warnings,address)}}
    else if(value instanceof Date){text=dateText(value,cell.numFmt,warnings,address)}
    else if(source&&source.raw!==null&&source.type!=='s'&&source.type!=='str'&&source.type!=='inlineStr'&&source.type!=='e'&&source.type!=='b'&&source.type!=='d'){numeric=true;text=numericText(source.raw,cell.numFmt,warnings,address)}
    else if(value&&typeof value==='object'&&value.richText){text=value.richText.map(p=>p.text).join('')}
    else if(value&&typeof value==='object'&&value.text!==undefined){text=value.text}
    else if(value&&typeof value==='object'&&value.error){text=value.error;warnings.add('El archivo contiene errores de Excel; se muestran tal como están.')}
    else if(typeof value==='boolean'){text=value?'TRUE':'FALSE'}
    else if(value!==null&&value!==undefined){text=String(value)}
    if(source&&(text!==''||source.hasFormula)){cellCount++;cells.push({address,raw:source.raw,text,formula,type:source.type,...(value instanceof Date?{dateValue:value.toISOString().slice(0,10)}:{})})}
    td.dataset.cell=address;td.textContent=text;td.title=sheet.name+'!'+address+(formula?' · Fórmula: ='+formula:'')+(source?.raw!==null&&numeric?' · Valor original: '+source.raw:'');cellStyle(td,cell,numeric);
    // Ajusta únicamente el tamaño del texto cuando un importe no cabe; nunca corta sus dígitos.
    if(numeric&&text&&measure){measure.font=(cell.font?.bold?'bold ':'')+(cell.font?.size||11)+'pt '+(cell.font?.name||'Calibri');const available=widths[Math.min(maxCol,c+(span?.cols||1)-1)]-widths[c-1]-6,needed=measure.measureText(text).width;if(needed>available)td.style.fontSize=((cell.font?.size||11)*available/needed*.98)+'pt'}
    tr.append(td);
   }
  }
  const width=widths[maxCol];paper.style.width=width+'px';table.style.width=width+'px';paper.append(table);
  const offset=(anchor,axis)=>{const index=axis==='col'?anchor.col:anchor.row,positions=axis==='col'?widths:heights,n=Math.floor(index);return (positions[Math.min(n,positions.length-1)]||0)+(index-n)*((positions[n+1]||positions[n])-(positions[n]||0))};
  for(const image of sheet.getImages()){
   const data=workbook.getImage(image.imageId),range=image.range;if(!data||!range.tl){warnings.add('Una imagen del archivo no pudo representarse.');continue}
   const ext=String(data.extension||'').toLowerCase();if(!['png','jpeg','jpg','gif'].includes(ext)){warnings.add('Una imagen usa un formato no compatible y no se muestra.');continue}
   const img=doc.createElement('img'),left=offset(range.tl,'col'),top=offset(range.tl,'row');
   let encoded=data.base64;if(encoded?.startsWith('data:'))encoded=encoded.slice(encoded.indexOf(',')+1);
   if(!encoded&&data.buffer){let binary='';const bytes=new Uint8Array(data.buffer);for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));encoded=btoa(binary)}
   if(!encoded||!/^[A-Za-z0-9+/=\s]+$/.test(encoded)){warnings.add('Una imagen del archivo no pudo leerse.');continue}
   img.src='data:image/'+(ext==='jpg'?'jpeg':ext)+';base64,'+encoded;img.alt='Imagen original del informe';img.style.cssText='position:absolute;object-fit:fill;pointer-events:none;';img.style.left=left+'px';img.style.top=top+'px';img.style.width=(range.ext?.width||(range.br?offset(range.br,'col')-left:100))+'px';img.style.height=(range.ext?.height||(range.br?offset(range.br,'row')-top:60))+'px';paper.append(img);
  }
  if(missing.length)warnings.add('Faltan resultados guardados en '+missing.join(', ')+'. No se calcularon ni se sustituyeron por cero. Abre y guarda el archivo desde Excel para incluirlos.');
  if(nodes(sheetXml,'conditionalFormatting').length)warnings.add('La hoja contiene formato condicional; esta vista conserva el formato base de sus celdas.');
  if(nodes(sheetXml,'legacyDrawing').length)warnings.add('El archivo contiene objetos antiguos de Excel que pueden no aparecer en la vista.');
  const drawing=direct(sheetXml.documentElement,'drawing');if(drawing){const parts=sheetPath.split('/'),name=parts.pop(),drawingRels=await xmlPart(parts.join('/')+'/_rels/'+name+'.rels',false);const id=drawing.getAttributeNS('http://schemas.openxmlformats.org/officeDocument/2006/relationships','id'),link=drawingRels&&nodes(drawingRels,'Relationship').find(r=>r.getAttribute('Id')===id);if(link&&link.getAttribute('TargetMode')!=='External'){const drawingXml=await xmlPart(resolvePart(sheetPath,link.getAttribute('Target')),false);if(drawingXml&&['graphicFrame','sp','grpSp','cxnSp'].some(n=>nodes(drawingXml,n).length))warnings.add('La hoja incluye gráficos o formas que no se reproducen en esta vista; consulta el Excel original.')}}
  const landscape=sheet.pageSetup.orientation!=='portrait',printWidth=landscape?1062:733,printHeight=landscape?733:1062,printScale=Math.min(1,printWidth/width,printHeight/heights[maxRow]);
  const style=doc.createElement('style');style.textContent='*{box-sizing:border-box}html,body{margin:0;padding:0}body{background:#e9edf2;padding:22px;overflow:auto}.sheet-paper{position:relative;background:#fff;margin:0 auto;box-shadow:0 3px 14px #182c4422;min-height:'+heights[maxRow]+'px}.source-sheet{table-layout:fixed;border-collapse:collapse;border-spacing:0;color:#000}.source-sheet td{padding:1px 2px;line-height:1.1;overflow:hidden;border:0}.source-sheet td.missing-result{background:#fff3d6!important;color:#8a5600!important;font-size:9pt!important}.print-warning{font:11px Arial;color:#8a5600;padding:8px;background:#fff3d6;max-width:'+width+'px;margin:0 auto}.print-warning:empty{display:none}@page{size:A4 '+(landscape?'landscape':'portrait')+';margin:8mm}@media print{body{background:white;padding:0;print-color-adjust:exact;-webkit-print-color-adjust:exact}.sheet-paper{box-shadow:none;margin:0 auto;zoom:'+printScale+'}.print-warning{margin:0;font-size:9px}}';doc.head.append(style);
  const warning=doc.createElement('p');warning.className='print-warning';warning.textContent=warnings.size?'Avisos del archivo: '+[...warnings].join(' '):'';doc.body.append(paper,warning);
  return {name:sheet.name,sheetCount:workbook.worksheets.length,rowCount:maxRow,columnCount:maxCol,cellCount,formulaCount,missing,warnings:[...warnings],cells,width,height:heights[maxRow],html:'<!doctype html>'+doc.documentElement.outerHTML};
 }
 root.ReportesExcel={read,escape};
})(window);
