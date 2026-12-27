const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({console,PropertiesService:{getScriptProperties:()=>({getProperty:()=>null})},Utilities:{getUuid:()=>String(++sequence)}});let sequence=0;
vm.runInContext(fs.readFileSync(__dirname+'/code.gs','utf8'),ctx);
const sheets=new Map();
class Sheet{
 constructor(){this.rows=[]}
 getMaxRows(){return 1000}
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
let admin=false,permissions=[],role='GRAN_ADMIN',cargo='';
ctx.obtenerSesion_=()=>({usuario:'recaudo',rol:'JEFE',loginAt:'2026-12-01T00:00:00Z'});
ctx.obtenerFotoUsuarioPersistente_=()=>'';
ctx.buscarUsuario_=()=>({USUARIO:'recaudo',ESTADO:'ACTIVO',HABILITADO_CERTIFICADOS:'SI',
 ROL:admin?role:'JEFE',CARGO:cargo,PERMISOS_CERTIFICADOS:JSON.stringify(permissions),PEAJES_CERTIFICADOS:'["Fragua"]'});
const detalle={rowCount:3,columnCount:3,cells:[{address:'A1',text:'Título <script>',raw:'0',formula:null,type:'s'},{address:'B1',text:'0',raw:'0',formula:'SUM(C1:C2)',type:null},{address:'C3',text:'Sin resultado guardado',raw:null,formula:'SUM(C1:C2)',type:null}],warnings:['Falta resultado C3']};
const data={totalEntregado:0,totalIpRev:123,fecha:'2026-12-11',peaje:'Fragua',hash:'a'.repeat(64),archivo:'Origen.xlsx',hoja:'RESUMEN_DIARIO',detalle};
permissions=[];assert.equal(ctx.apiPost({action:'guardarinforme',...data}).ok,false);assert.equal(ctx.apiGet({action:'informesdiarios'}).ok,false);assert.equal(ctx.apiGet({action:'detalleinforme',id:'1'}).ok,false);admin=true;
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

const metadata=sheets.get('INFORMES_DIARIOS').rows;
metadata.forEach(row=>row.splice(11));
assert.equal(ctx.guardarInformeDiario_(data).informe.automatico,true);
assert.equal(metadata.length,3);
const query={action:'totalesinformes',desde:data.fecha,hasta:data.fecha,peaje:'Fragua'};
assert.equal(ctx.guardarInformeDiario_({...data,totalIpRev:-1}).ok,false);
admin=false;permissions=['certificados'];
assert.equal(ctx.apiGet(query).ok,false);
permissions.push('informesAuto');
assert.equal(ctx.apiGet({action:'informesdiarios'}).ok,false);
assert.equal(ctx.apiPost({action:'guardarinforme',...data}).ok,false);
assert.deepEqual(JSON.parse(JSON.stringify(ctx.apiGet(query).rows)),[{fecha:data.fecha,peaje:data.peaje,totalEntregado:0,totalIpRev:123}]);
assert.equal(ctx.apiGet({...query,hasta:'2026-12-16'}).ok,false);
ctx.peajesPermitidosUsuario_=()=>['OTRO'];
assert.equal(ctx.apiGet(query).rows.length,0);

// El cargo se consulta en la hoja aunque no esté en la sesión en caché.
admin=true;role='ADMIN';cargo='Gran Administrador';
assert.equal(ctx.apiGet({action:'sesion'}).granAdmin,true);
const published=ctx.apiPost({action:'guardarinforme',...data,fecha:'2026-12-13',hash:'c'.repeat(64)});
assert.equal(published.ok,true,published.error);
assert.equal(ctx.apiGet({action:'informesdiarios'}).rows.length,3);
assert.equal(ctx.apiGet({action:'detalleinforme',id:published.informe.id}).ok,true);
admin=false;
ctx.obtenerSesion_=()=>({usuario:'recaudo',rol:'GRAN_ADMIN',granAdmin:true,cargo:'Gran Administrador'});
assert.equal(ctx.apiPost({action:'guardarinforme',...data,granAdmin:true,rol:'GRAN_ADMIN'}).ok,false);
console.log('OK: publicación por cargo vigente y rechazo de permisos revocados.');

const crypto=require('node:crypto');
ctx.Utilities.DigestAlgorithm={SHA_256:'sha256'};
ctx.Utilities.base64Decode=s=>Buffer.from(s,'base64');
ctx.Utilities.computeDigest=(alg,bytes)=>Array.from(crypto.createHash(alg).update(bytes).digest());
admin=true;
const bytes=Buffer.concat([Buffer.from([80,75,3,4]),crypto.randomBytes(78000)]);
const original=bytes.toString('base64'),hash=crypto.createHash('sha256').update(bytes).digest('hex');
const upload={...data,action:'guardarinforme',fecha:'2026-12-14',original,hash};
assert.equal(ctx.apiPost({...upload,hash:'0'.repeat(64)}).ok,false);
const file=ctx.apiPost(upload);
assert(file.ok&&file.informe.original&&file.originalVerificado);
const request={action:'descargarinforme',id:file.informe.id};
const result=ctx.apiPost(request);
assert(result.ok);assert.deepEqual(Buffer.from(result.original,'base64'),bytes);
assert.equal(ctx.apiPost(upload).duplicado,true);
const chunks=sheets.get('INFORMES_XLSX').rows;
assert.equal(chunks.length,4);
admin=false;assert.equal(ctx.apiPost(request).ok,false);admin=true;
assert.equal(ctx.apiPost({...request,id:'missing'}).ok,false);
const chunk=chunks[1][2];
chunks[1][2]=JSON.stringify('incompleto');
assert.equal(ctx.apiPost(upload).ok,false);
chunks[1][2]=chunk;
assert.equal(ctx.apiPost(upload).originalVerificado,true);
chunks[1][0]='other';assert.equal(ctx.apiPost(request).ok,false);
const old={...upload,fecha:'2026-12-15',original:undefined,hash:'d'.repeat(64)};
const oldFile=ctx.apiPost(old);assert.equal(oldFile.informe.original,false);
const oldRow=metadata.find(r=>r[0]===oldFile.informe.id);
oldRow[5]=hash;metadata.find(r=>r[0]===file.informe.id)[5]='e'.repeat(64);
const upgraded=ctx.apiPost({...upload,fecha:old.fecha});
assert(upgraded.duplicado&&upgraded.informe.original);
assert.equal(ctx.apiPost({...request,id:oldFile.informe.id}).original,original);
console.log('OK: conservación exacta por fragmentos, autorización, integridad y recuperación de originales antiguos.');
