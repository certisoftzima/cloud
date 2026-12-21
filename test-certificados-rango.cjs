const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ctx=vm.createContext({console,PropertiesService:{getScriptProperties:()=>({getProperty:()=>null})}});
vm.runInContext(fs.readFileSync(__dirname+'/code.gs','utf8'),ctx);
ctx.getSpreadsheet_=()=>({getSheetByName:()=>null});
ctx.obtenerContextoUsuario_=()=>({ok:true,sesion:{usuario:'jefe',rol:'JEFE',permisos:['certificados'],peajesCertificados:['Fragua','Zaragoza']}});
let certificates=[],saved=0;
ctx.LockService={getScriptLock:()=>({waitLock(){},releaseLock(){}})};
const headers=['ID','ESTADO','DETALLE_JSON'];
ctx.getCertificadosRecaudoSheet_=()=>({getLastColumn:()=>headers.length,getRange:()=>({getValues:()=>[headers]}),appendRow:()=>saved++});
ctx.leerCertificadosRecaudo_=()=>certificates;ctx.siguienteConsecutivoRecaudo_=()=> 'CR-00000001';ctx.registrarAuditoria_=()=>{};
function input(from,to,stations=['Fragua','Zaragoza']){
 const detalleCorregido=[];
 for(const peaje of stations)for(let d=from;d<=to;d++)detalleCorregido.push({peaje,fechaRecaudo:'2026-12-'+String(d).padStart(2,'0'),fechaAbono:'2026-12-15',totalEntregado:100,totalIpRev:10});
 return {peaje:stations.join(' + '),fechaDesde:'2026-12-'+String(from).padStart(2,'0'),fechaHasta:'2026-12-'+String(to).padStart(2,'0'),detalleCorregido};
}
let r=ctx.guardarCertificadoRecaudo_(input(9,11));assert(r.ok);assert.equal(r.detalle.length,6);assert.equal(r.totalRecaudo,660);assert.equal(saved,1);
assert(!ctx.guardarCertificadoRecaudo_(input(9,12)).ok,'At most three consecutive days');
const missing=input(9,11);missing.detalleCorregido.pop();assert(!ctx.guardarCertificadoRecaudo_(missing).ok);
certificates=[{ID:'CR-OLD',PEAJE:'Zaragoza',ESTADO:'APROBADO',FECHA_DESDE:'2026-12-10',FECHA_HASTA:'2026-12-11'}];
assert(!ctx.guardarCertificadoRecaudo_(input(9,11)).ok,'Overlapping approved days cannot be issued twice');
assert(ctx.guardarCertificadoRecaudo_(input(9,11,['Fragua'])).ok,'Another station can use the same dates');
assert(ctx.guardarCertificadoRecaudo_(input(12,14)).ok,'Adjacent intervals are allowed');
certificates[0].ESTADO='ANULADO';assert(ctx.guardarCertificadoRecaudo_(input(9,11)).ok,'Annulled certificates do not block a new issue');
assert(!ctx.guardarCertificadoRecaudo_({...input(9,11),fechaDesde:'2026-02-30'}).ok);
console.log('OK: manual range, missing rows, three-day limit, overlapping approvals and annulments.');
