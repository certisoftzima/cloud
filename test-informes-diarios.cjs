const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({console,PropertiesService:{getScriptProperties:()=>({getProperty:()=>null})},Utilities:{getUuid:()=>String(++sequence)}});let sequence=0;
vm.runInContext(fs.readFileSync(__dirname+'/code.gs','utf8'),ctx);
const sheets=new Map();
class Sheet{
 constructor(){this.rows=[]}
 getLastRow(){return this.rows.length}
 getLastColumn(){return Math.max(0,...this.rows.map(r=>r.length))}
 getRange(row,col,height=1,width=1){const self=this;return {setNumberFormat(){return this},setValues(values){values.forEach((r,i)=>{self.rows[row+i-1]??=[];r.forEach((v,j)=>{self.rows[row+i-1][col+j-1]=v})});return this},getValues(){return Array.from({length:height},(_,i)=>Array.from({length:width},(_,j)=>self.rows[row+i-1]?.[col+j-1]??''))}}}
 getDataRange(){return this.getRange(1,1,this.getLastRow(),this.getLastColumn())}
 setFrozenRows(){}
 appendRow(row){this.rows.push([...row])}
}
ctx.getSpreadsheet_=()=>({getSheetByName:name=>sheets.get(name)||null,insertSheet:name=>{const sh=new Sheet();sheets.set(name,sh);return sh}});
ctx.LockService={getScriptLock:()=>({waitLock(){},releaseLock(){}})};
ctx.SpreadsheetApp={flush(){}};ctx.registrarAuditoria_=()=>{};
ctx.normalizeDateString_=v=>String(v);ctx.nombrePeajeCanonico_=v=>String(v);ctx.normalizarPeaje_=v=>String(v).toUpperCase();ctx.buscarConfigPeaje_=v=>v==='Fragua';ctx.leerCatalogoPeajes_=()=>[{nombre:'Fragua'}];
let permissions=['reportes'];ctx.obtenerContextoUsuario_=()=>({ok:true,sesion:{usuario:'recaudo',rol:'JEFE',permisos:permissions}});
const detalle={rowCount:3,columnCount:3,cells:[{address:'A1',text:'Título <script>',raw:'0',formula:null,type:'s'},{address:'B1',text:'0',raw:'0',formula:'SUM(C1:C2)',type:null},{address:'C3',text:'Sin resultado guardado',raw:null,formula:'SUM(C1:C2)',type:null}],warnings:['Falta resultado C3']};
const data={fecha:'2026-12-11',peaje:'Fragua',hash:'a'.repeat(64),archivo:'Origen.xlsx',hoja:'RESUMEN_DIARIO',detalle};
permissions=[];assert.equal(ctx.apiPost({action:'guardarinforme',...data}).ok,false);assert.equal(ctx.apiGet({action:'informesdiarios'}).ok,false);assert.equal(ctx.apiGet({action:'detalleinforme',id:'1'}).ok,false);permissions=['reportes'];
assert.equal(ctx.guardarInformeDiario_({...data,fecha:'2026-02-30'}).ok,false);
assert.equal(ctx.guardarInformeDiario_({...data,detalle:{...detalle,cells:[...detalle.cells,detalle.cells[0]]}}).ok,false);
let saved=ctx.apiPost({action:'guardarinforme',...data});assert.equal(saved.ok,true);assert.equal(saved.informe.estado,'GUARDADO');
const response=ctx.apiGet({action:'detalleinforme',id:saved.informe.id});assert(response.ok);assert.deepEqual(JSON.parse(JSON.stringify(response.detalle)),detalle);
assert.equal(ctx.guardarInformeDiario_(data).duplicado,true);assert.equal(ctx.guardarInformeDiario_({...data,fecha:'2026-12-12'}).ok,false);assert.equal(ctx.guardarInformeDiario_({...data,hash:'b'.repeat(64)}).ok,false);
assert.equal(ctx.listarInformesDiarios_({}).rows.length,1);
// Fragmentos múltiples, Unicode y texto que no debe ejecutarse como fórmula.
const large={...data,fecha:'2026-12-12',hash:'b'.repeat(64),detalle:{rowCount:3,columnCount:3,cells:[{address:'A1',text:'=IMPORTXML("x")'+'á🙂'.repeat(8000),raw:null,formula:null,type:'inlineStr'},{address:'A2',text:'Texto de origen'.repeat(2000),raw:null,formula:null,type:'inlineStr'}],warnings:[]}};
const second=ctx.guardarInformeDiario_(large);assert(second.ok);const roundtrip=ctx.obtenerDetalleInforme_({id:second.informe.id});assert(roundtrip.ok);assert.deepEqual(JSON.parse(JSON.stringify(roundtrip.detalle)),large.detalle);
const parts=sheets.get('INFORMES_DATOS').rows.filter(r=>r[0]===second.informe.id);assert(parts.length>1);assert(parts.every(r=>r[2].startsWith('"')&&r[2].length<50000));
const last=sheets.get('INFORMES_DATOS').rows.pop();assert.equal(ctx.obtenerDetalleInforme_({id:second.informe.id}).ok,false);sheets.get('INFORMES_DATOS').rows.push(last);
console.log('OK: permisos, guardado y consulta por día, valores cero y ausentes, duplicados, fragmentos íntegros y rechazo de datos parciales.');
