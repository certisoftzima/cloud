const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({console,PropertiesService:{getScriptProperties:()=>({getProperty:()=>null})}});vm.runInContext(fs.readFileSync(__dirname+'/code.gs','utf8'),ctx);ctx.getSpreadsheet_=()=>({getSheetByName:()=>null});
const data={fechaDesde:'2026-12-01',fechaHasta:'2026-12-02',peaje:'Fragua + Zaragoza',detalleCorregido:[]};
for(const peaje of ['Fragua','Zaragoza'])for(const fechaRecaudo of ['2026-12-01','2026-12-02'])data.detalleCorregido.push({peaje,fechaRecaudo,fechaAbono:'2026-12-03',totalEntregado:'100',totalIpRev:'20'});
assert.equal(ctx.prepararDetalleCertificadoManual_(data).detalle.length,4);
assert.equal(ctx.prepararDetalleCertificadoManual_({...data,peaje:'Santa Isabel'}).ok,false);
assert.equal(ctx.prepararDetalleCertificadoManual_({...data,detalleCorregido:data.detalleCorregido.slice(1)}).ok,false);
for(const bad of ['',null,-1,1.5,'abc']){const copy=JSON.parse(JSON.stringify(data));copy.detalleCorregido[0].totalEntregado=bad;assert.equal(ctx.prepararDetalleCertificadoManual_(copy).ok,false);}
const duplicate=JSON.parse(JSON.stringify(data));duplicate.detalleCorregido[1]=duplicate.detalleCorregido[0];assert.equal(ctx.prepararDetalleCertificadoManual_(duplicate).ok,false);
const headers=['ID','ESTADO','DETALLE_JSON','TOTAL_RECAUDO_TRANSBANK','TOTAL_IPREV_TRANSBANK'];let saved;
ctx.obtenerContextoUsuario_=()=>({ok:true,sesion:{usuario:'jefe',nombre:'Jefe',rol:'JEFE'}});
ctx.puedeCertificarRecaudo_=()=>true;
ctx.LockService={getScriptLock:()=>({waitLock(){},releaseLock(){}})};
ctx.getCertificadosRecaudoSheet_=()=>({getLastColumn:()=>headers.length,getRange:()=>({getValues:()=>[headers]}),appendRow:row=>saved=row});
ctx.leerCertificadosRecaudo_=()=>[];ctx.siguienteConsecutivoRecaudo_=()=> 'CR-00000001';ctx.registrarAuditoria_=()=>{};
ctx.obtenerResumenCertificacionRecaudo_=()=>{throw Error('No debe consultar planillas')};ctx.leerRegistrosIpRev_=()=>{throw Error('No debe consultar IPREV')};
const result=ctx.guardarCertificadoRecaudo_(data);assert.equal(result.ok,true);assert.equal(result.totalEntregado,400);assert.equal(result.totalIpRev,80);assert.equal(result.totalRecaudo,480);assert.equal(result.totalPlanillas,0);assert(saved);assert.equal(result.detalle[0].origen,'MANUAL');
ctx.obtenerContextoUsuario_=()=>({ok:false,error:'Sesión requerida'});assert.equal(ctx.guardarCertificadoRecaudo_(data).ok,false);
for(const name of ['certificacion-recaudo.html','historial-certificados.html']){const html=fs.readFileSync(__dirname+'/'+name,'utf8');for(const m of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);assert(!html.includes('src="certificados-excel.js'));}
for(const name of ['certificados-manual.js','certificados-historial.js','certificados-exportar.js'])new vm.Script(fs.readFileSync(__dirname+'/'+name,'utf8'));
console.log('OK: guardado manual sin planillas/IPREV, dos peajes, importes, fechas, duplicados, sesión y sintaxis.');
