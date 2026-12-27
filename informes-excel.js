const importeInforme=value=>{if(typeof value==='number')return Number.isFinite(value)?Math.round(value):null;let s=String(value??'').trim();if(!s)return null;s=s.replace(/[^\d,.-]/g,'');if(s.includes(',')&&s.includes('.'))s=s.lastIndexOf(',')>s.lastIndexOf('.')?s.replace(/\./g,'').replace(',','.'):s.replace(/,/g,'');else if(s.includes(','))s=s.replace(',','.');const n=Number(s);return Number.isSafeInteger(Math.round(n))?Math.round(n):null};
// Read values directly: ExcelJS cell.text throws for a merged cell with an empty master.
function valorCeldaInforme(value){
 if(value==null)return '';
 if(typeof value!=='object'||value instanceof Date)return value;
 if('formula' in value||'sharedFormula' in value)return valorCeldaInforme(value.result);
 if(Array.isArray(value.richText))return value.richText.map(part=>String(part.text??'')).join('');
 if('text' in value)return valorCeldaInforme(value.text);
 return '';
}
async function leerLibroComparacion(file){if(!file||!file.name.toLowerCase().endsWith('.xlsx'))throw Error('Selecciona un archivo Excel .xlsx.');if(file.size>20*1024*1024)throw Error('Cada archivo debe pesar 20 MB o menos.');const wb=new ExcelJS.Workbook();await wb.xlsx.load(await file.arrayBuffer());const sheet=wb.worksheets[0];if(!sheet)throw Error('El archivo no contiene hojas.');const headers=[];sheet.getRow(1).eachCell({includeEmpty:false},(cell,col)=>{const label=valorCeldaInforme(cell?.value);headers.push({col,label:String(label||('Columna '+col)).trim()})});if(!headers.length)throw Error('La primera fila debe contener los nombres de las columnas.');return{sheet,headers}}
function archivosExcelInforme(files){
 return Array.from(files||[]).filter(file=>/\.xlsx$/i.test(file.name)&&!file.name.startsWith('~$'));
}
async function informesArrastrados(transfer){
 const entries=Array.from(transfer.items||[],item=>item.webkitGetAsEntry?.()).filter(Boolean);
 if(!entries.some(entry=>entry.isDirectory))return Array.from(transfer.files);
 const files=[];
 async function visit(entry){
  if(entry.isFile){
   if(archivosExcelInforme([entry]).length)files.push(await new Promise((resolve,reject)=>entry.file(resolve,reject)));
   return;
  }
  if(!entry.isDirectory)return;
  const reader=entry.createReader();
  while(true){
   const children=await new Promise((resolve,reject)=>reader.readEntries(resolve,reject));
   if(!children.length)break;
   for(const child of children)await visit(child);
  }
 }
 for(const entry of entries)await visit(entry);
 return files;
}
function extraerTotalesInforme(sheet){
 const formulasSinResultado=[];
 const found={entregado:[],rev:[],especialesRev:[]};
 const normalize=value=>String(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim().toUpperCase();
 const totalColumns=new Set();
 sheet.eachRow(row=>row.eachCell(cell=>{if((!cell.isMerged||cell.master.address===cell.address)&&normalize(valorCeldaInforme(cell.value))==='TOTAL')totalColumns.add(cell.col)}));
 sheet.eachRow(row=>row.eachCell(cell=>{
  if(cell.isMerged&&cell.master.address!==cell.address)return;
  const label=normalize(valorCeldaInforme(cell.value));
  const key=/^TOTAL EFECTIVO ENTREGADO A LA TRANSPORTADORA DE VALORES[:.]?$/.test(label)?'entregado':/^REV[:.]?$/.test(label)?'rev':/^ESPECIALES REV[:.]?$/.test(label)?'especialesRev':null;
  if(!key)return;
  const candidates=[];
  let blank=true,formula=false;
  row.eachCell((next,col)=>{
   if(col<=cell.col||(next.isMerged&&next.master.address!==next.address))return;
   if(key!=='entregado'){
    if(totalColumns.size!==1)throw Error('No se pudo identificar una columna Total unica para REV y Especiales REV.');
    if(!totalColumns.has(col))return;
   }
   const raw=valorCeldaInforme(next.value);
   if(key!=='entregado'){
    formula=Boolean(next.value?.formula||next.value?.sharedFormula);
    blank=/^(?:\$?\s*[-–—]?)$/.test(String(raw).trim());
   }
   if(typeof raw!=='number'&&!/^\s*\$?\s*\d[\d.,\s]*$/.test(String(raw)))return;
   const value=importeInforme(typeof raw==='string'&&/^\s*\$?\s*\d{1,3}(?:\.\d{3})+(?:,00)?\s*$/.test(raw)?raw.replace(/\./g,''):raw);
   if(value!==null&&value>=0)candidates.push(value);
  });
  if(key!=='entregado'&&!candidates.length&&blank){
   if(formula)formulasSinResultado.push(label);
   found[key].push(null);
   return;
  }
  if(candidates.length!==1)throw Error('No se encontro un importe unico guardado para '+label+'. Abre y guarda el archivo en Excel si contiene formulas.');
  found[key].push(candidates[0]);
 }));
 if(found.entregado.length!==1||found.rev.length>1||found.especialesRev.length>1)throw Error('Se requiere una sola fila de efectivo entregado. REV y Especiales REV son opcionales y no deben repetirse.');
 const rev=found.rev[0],especiales=found.especialesRev[0];
 const totalIpRev=(rev??0)+(especiales??0);
 let avisoEspeciales='';
 if(rev==null&&especiales==null)avisoEspeciales='IP/REV en $0. No se encontraron importes de REV ni de Especiales REV.';
 else if(rev==null)avisoEspeciales='Solo Especiales REV. No hay importe de REV.';
 else if(especiales==null)avisoEspeciales='Solo REV. No hay importe de Especiales REV.';
 if(formulasSinResultado.length)avisoEspeciales+=' Revisa las fórmulas sin resultado guardado de '+formulasSinResultado.join(' y ')+'.';
 if(!Number.isSafeInteger(totalIpRev))throw Error('La suma de REV y Especiales REV no es un importe valido.');
 return {totalEntregado:found.entregado[0],totalIpRev,avisoEspeciales};
}
function identificarInforme(sheet){
 const fechas=new Set(),peajes=new Set(),meses=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
 sheet.eachRow((row,n)=>{if(n>10)return;row.eachCell(cell=>{
  if(cell.isMerged&&cell.master.address!==cell.address)return;
  const value=valorCeldaInforme(cell.value),text=String(value).trim();
  const peaje=text.match(/^PEAJE\s+(.+?)\s*[-\u2013\u2014]\s*RECAUDO DIARIO/i);if(peaje)peajes.add(peaje[1].trim());
  let fecha=value instanceof Date?fechaCelda(value):'';
  const match=text.toLowerCase().match(/(\d{1,2}) de ([a-z]+) de (\d{4})/);
  if(match&&meses.includes(match[2]))fecha=match[3]+'-'+String(meses.indexOf(match[2])+1).padStart(2,'0')+'-'+match[1].padStart(2,'0');
  if(!fecha&&/^\d{4}-\d{2}-\d{2}$|^\d{1,2}[/-]\d{1,2}[/-]\d{2,4}$/.test(text))fecha=fechaCelda(text);
  if(fecha)fechas.add(fecha);
 })});
 if(fechas.size!==1||peajes.size!==1)throw Error('No se pudo identificar una fecha y un peaje unicos en el encabezado del informe.');
 const fecha=[...fechas][0],peaje=[...peajes][0];
 if(Number.isNaN(Date.parse(fecha+'T00:00:00Z'))||new Date(fecha+'T00:00:00Z').toISOString().slice(0,10)!==fecha)throw Error('La fecha del informe no es valida.');
 return {fecha,peaje};
}
function fechaCelda(value){if(value instanceof Date)return value.toISOString().slice(0,10);if(typeof value==='number'){const d=new Date(Date.UTC(1899,11,30)+value*86400000);return d.toISOString().slice(0,10)}const s=String(value?.text??value??'').trim();if(/^\d{4}-\d{2}-\d{2}/.test(s))return s.slice(0,10);const m=s.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})$/);return m?`${m[3].length===2?'20'+m[3]:m[3]}-${m[2].padStart(2,'0')}-${m[1].padStart(2,'0')}`:''}

// Solo se leen los Excel de las carpetas marcadas. Las rutas quedan en el navegador.
function agruparCarpetasInforme(files){
 const grupos=new Map();
 for(const file of archivosExcelInforme(files)){
  const partes=(file.webkitRelativePath||file.name).split('/');
  partes.pop();
  const dia=partes.findIndex(p=>/^d[ií]a[ _-]*\d{1,2}(?:\D|$)/i.test(p));
  const ruta=partes.slice(0,dia<0?2:dia+1).join('/')||'Carpeta principal';
  if(!grupos.has(ruta))grupos.set(ruta,[]);
  grupos.get(ruta).push(file);
 }
 return [...grupos.entries()].sort(([a],[b])=>a.localeCompare(b,'es',{numeric:true}));
}
async function elegirCarpetasInforme(files,certificado=false){
 const grupos=agruparCarpetasInforme(files);
 if(grupos.length<2)return grupos[0]?.[1]||[];
 const modal=document.createElement('dialog');
 modal.className='folder-picker';
 modal.setAttribute('aria-labelledby','foldersTitle');
 modal.innerHTML=`<form method="dialog">
  <header><h2 id="foldersTitle">Selecciona las carpetas</h2><p></p></header>
  <label class="pick-all"><input type="checkbox"> Todas las carpetas</label>
  <div class="pick-grid"></div>
  <footer><span role="status"></span><button type="button">Cancelar</button><button type="submit" value="ok" disabled>Cargar selección</button></footer>
 </form>`;
 const cloudIcon=document.querySelector('#cloudUpload svg')?.cloneNode(true);
 if(cloudIcon){
  cloudIcon.querySelector('linearGradient').id='folderSky';
  cloudIcon.querySelector('path').setAttribute('fill','url(#folderSky)');
  modal.querySelector('header').prepend(cloudIcon);
  modal.querySelector('header p').setAttribute('aria-live','polite');
  modal.querySelector('[type=submit]').textContent='Revisar Excel';
 }
 const grid=modal.querySelector('.pick-grid'),all=modal.querySelector('.pick-all input');
 const submit=modal.querySelector('[type=submit]');
 const base=grupos[0][0].split('/')[0];
 const common=grupos.every(([path])=>path.startsWith(base+'/'));
 modal.querySelector('header p').textContent=(common?base+' · ':'')+grupos.length+' carpetas con Excel.'+(certificado?' Para certificar, elige hasta tres días consecutivos.':' Se incluirán los Excel de las subcarpetas.');
 const checks=grupos.map(([path,items])=>{
  const label=document.createElement('label'),input=document.createElement('input'),name=document.createElement('span'),count=document.createElement('small');
  input.type='checkbox';
  name.textContent=common?path.slice(base.length+1):path;
  count.textContent=items.length+' Excel';
  label.title=path;label.append(input,name,count);grid.append(label);
  return input;
 });
 function update(){
  const n=checks.filter(c=>c.checked).length;
  const total=checks.reduce((s,c,i)=>s+(c.checked?grupos[i][1].length:0),0);
  all.indeterminate=n>0&&n<checks.length;
  all.checked=n===checks.length;submit.disabled=!n;
  modal.querySelector('[role=status]').textContent=n+' de '+checks.length+' carpetas · '+total+' Excel';
 }
 all.onchange=()=>{checks.forEach(c=>c.checked=all.checked);update()};
 grid.onchange=update;
 modal.querySelector('[type=button]').onclick=()=>modal.close();
 update();
 document.body.append(modal);
 const result=new Promise(resolve=>modal.addEventListener('close',()=>{
  modal.remove();
  resolve(modal.returnValue==='ok'?grupos.flatMap(([,items],i)=>checks[i].checked?items:[]):null);
 },{once:true}));
 modal.showModal();
 return result;
}

