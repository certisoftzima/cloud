const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ExcelJS=require('./assets/vendor/exceljs.min.js');
const nodes={},$=id=>nodes[id]??={classList:{add(){},toggle(){}},setAttribute(){},replaceChildren(){},querySelector(){},insertRow(){return {insertCell(){return this.lastElementChild={append(){}}}}}};
const rows=[];
const ctx=vm.createContext({
 ExcelJS,Date,btoa,atob,crypto:require('node:crypto').webcrypto,location:{hash:'#cargar'},window:{addEventListener(){}},
 document:{addEventListener(){},getElementById:$,createElement:()=>({setAttribute(){}}),querySelectorAll:sel=>sel==='[data-manual-row]'?rows:[]},
 $,ZimaCertificados:require('./certificados-core.js'),certificadoActual:null,resumenSistema:{fila:{}},
 ZimaAccess:{ready:Promise.resolve(true),usuario:{granAdmin:true}}
});
const run=f=>vm.runInContext(fs.readFileSync(__dirname+'/'+f+'.js','utf8'),ctx);
(async()=>{
 run('informes-excel');run('certificados-manual');
 let saved,attempt=0,history=[],cancel=false;
 Object.assign($('cloudUpload'),{showModal(){this.open=true},close(){this.open=false}});
 $('cloudProgress').removeAttribute=()=>{};
 $('cloudCancel').focus=()=>queueMicrotask(() => $(cancel?'cloudCancel':'cloudAccept').onclick());
 $('cloudAccept').focus=()=>queueMicrotask(()=>$('cloudAccept').onclick());
 ctx.ZimaAccess.api=async(action,data,post)=>{
  if(action==='informesdiarios')return {ok:true,rows:history};
  assert.equal($('cloudProgress').hidden,false);
  assert.equal(action,'guardarinforme');assert(post);if(++attempt===1)return {ok:false,error:'No tienes permiso para guardar informes.'};saved=data;if(attempt===2)return {ok:true,informe:{id:'1',original:true}};return {ok:true,originalVerificado:true,informe:{id:'1',original:true}};
 };
 await run('informes-diarios');
 const book=new ExcelJS.Workbook(),sheet=book.addWorksheet('Resumen');
 const cells={A1:'PEAJE FRAGUA - RECAUDO DIARIO',B2:'2026-12-18',C4:'Total',A5:'REV',C5:0,A6:'Especiales REV',C6:0,A7:'Total efectivo entregado a la transportadora de valores',C7:123};
 for(const [address,value] of Object.entries(cells))sheet.getCell(address).value=value;
 const bytes=await book.xlsx.writeBuffer();
 $('folderFiles').files=[{name:'nota.txt'},{name:'Fragua.xlsx',webkitRelativePath:'Peajes/Diciembre/Fragua.xlsx',size:bytes.length,arrayBuffer:async()=>bytes}];
 await $('folderFiles').onchange();assert.equal($('batchCount').textContent,1);assert.equal($('save').disabled,false);
 cancel=true;await $('save').onclick();assert.equal(attempt,0);assert.equal($('cloudUpload').open,false);
 cancel=false;
 await $('save').onclick();
 assert.equal($('save').disabled,false);
 assert.equal($('save').textContent,'Reintentar pendientes');

 await $('save').onclick();assert.equal($('save').disabled,false,'Sin confirmación de la nube se mantiene pendiente');
 await $('save').onclick();assert.equal($('save').disabled,true);assert.equal(saved.totalIpRev,0);assert.equal(saved.totalEntregado,123);
 assert.deepEqual(Buffer.from(saved.original,'base64'),Buffer.from(bytes));assert.equal(saved.hash.length,64);assert.equal(saved.detalle.cells.length,9);
 const firstSaved=saved;
 $('clearBatch').onclick();
 let reads=0;
 const folder=(name,children)=>({name,kind:'directory',async *values(){yield* children}});
 const entry=name=>({name,kind:'file',getFile:async()=>{reads++;return $('folderFiles').files[1]}});
 ctx.window.showDirectoryPicker=async options=>{
  assert.equal(options.mode,'read');
  return folder('Diciembre',[folder('DIA 18',[entry('Fragua.xlsx'),entry('~$Temporal.xlsx'),entry('otro.pdf')])]);
 };
 await $('chooseFolder').onclick();
 assert.equal(reads,1);assert.equal($('batchCount').textContent,1);
 assert.equal(attempt,3);assert.equal($('cloudUpload').open,false);
 ctx.window.showDirectoryPicker=async()=>{throw {name:'AbortError'}};
 await $('dropFiles').onclick();
 assert.equal($('chooseFolder').disabled,false);assert.equal($('batchCount').textContent,1);
 const original=$('folderFiles').files[1];
 const loadBatch=async files=>{$('clearBatch').onclick();$('files').files=files;await $('files').onchange()};
 sheet.getCell('C7').value=987;
 const second={...original,name:'Otra versi?n.xlsx',arrayBuffer:()=>book.xlsx.writeBuffer()};
 await loadBatch([original,second]);
 assert.equal($('save').disabled,true,'Dos versiones del mismo d?a quedan bloqueadas');
 history=[{fecha:saved.fecha,peaje:'La Fragua',original:true,automatico:true}];
 await loadBatch([second]);await $('save').onclick();
 assert.equal(attempt,3,'Un d?a publicado no se env?a de nuevo');
 assert.equal($('save').disabled,true);
 sheet.getCell('A1').value='PEAJE ZARAGOZA - RECAUDO DIARIO';
 await loadBatch([original,second]);await $('save').onclick();
 assert.equal(attempt,4,'Misma fecha con otro peaje permitida');
 assert.equal(saved.peaje,'ZARAGOZA');
 saved=firstSaved;
 ctx.actualizarResumen=()=>{};
 function row(fecha){
  const cash={value:''},rev={value:''};
  const r={dataset:{peaje:'Fragua',fecha},cash,rev,cells:[null,{append(){}}],querySelector:s=>s.includes('entregado')?cash:rev};
  rows.push(r);return r;
 }
 const auto=row(saved.fecha),manual=row('2026-12-19'),missing=row('2026-12-20');
 manual.cash.value='77';manual.rev.value='10';
 vm.runInContext("informesCargados.set('FRAGUA|2026-12-19',{})",ctx);
 ctx.ZimaAccess.api=async()=>({ok:true,rows:[saved,{...saved,fecha:manual.dataset.fecha}]});
 const load=()=>ctx.completarDesdeInformes(saved.fecha,missing.dataset.fecha,['Fragua'],0);
 await load();assert.equal(auto.cash.value,123);assert.equal(auto.rev.value,0);
 assert.equal(manual.cash.value,'77');assert.equal(missing.cash.value,'');
 assert.match($('estadoAutomatico').textContent,/Sin informe en 1/);
 auto.cash.value='55';await load();assert.equal(auto.cash.value,'55');
 ctx.ZimaAccess.api=async()=>({ok:false});await load();
 assert.match($('estadoAutomatico').textContent,/cargar tu Excel/);
 console.log('OK: publicación XLSX, informe automático, archivo propio, día sin informe, edición y fallo de consulta.');
})().catch(e=>{console.error(e);process.exitCode=1});