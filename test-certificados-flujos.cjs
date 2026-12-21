const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
async function generation(downloadOk){
 const nodes={},calls=[];const $=id=>nodes[id]??={value:id==='peaje'?'Fragua':'2026-12-20',disabled:false};
 const ctx=vm.createContext({$,document:{addEventListener(){}},window:{ZimaDescargarExcel:async c=>{calls.push('excel '+c.id);return downloadOk}},certificadoActual:null,resumenSistema:{fila:{}},certificados:[],catalogoPeajes:[],setLoading(){},sonidoExito(){},aviso:msg=>calls.push(msg),apiPost:async()=>({ok:true,id:'CR-1',detalle:[],totalEntregado:100,totalIpRev:10,totalRecaudo:110})});
 vm.runInContext(fs.readFileSync(__dirname+'/certificados-manual.js','utf8'),ctx);
 ctx.actualizarResumen=()=>{};ctx.leerCorreccionesDetalle=()=>[];ctx.limpiarFormularioCertificado=async()=>calls.push('limpiar');
 await ctx.guardar();assert(calls.includes('excel CR-1'));assert.equal(calls.includes('limpiar'),downloadOk);assert.equal(ctx.certificados[0].id,'CR-1');
}
async function dialogs(){
 let listener,dialog,request,downloads=0,paints=0;
 const form={elements:{namedItem:name=>({value:name==='motivo'?'Error de valores':name==='abono0'?'2026-12-20':'100'})},reportValidity:()=>true},status={};
 const ctx=vm.createContext({certificados:[{id:'CR-1',estado:'APROBADO',peaje:'Fragua',fechaDesde:'2026-12-19',fechaHasta:'2026-12-19',detalle:[{peaje:'Fragua',fechaRecaudo:'2026-12-19',fechaAbono:'2026-12-20',totalEntregado:10,totalIpRev:2}]}],window:{ZimaDescargarExcel:async()=>{downloads++;return true}},document:{addEventListener:(name,fn)=>listener=fn,createElement:()=>dialog={setAttribute(){},querySelectorAll:()=>[],querySelector:q=>q==='form'?form:status,addEventListener(){},showModal(){},close(){},remove(){}},body:{append(){}}},ZimaAccess:{puede:()=>true,api:async(action,payload)=>{request={action,payload};return {ok:true,totalEntregado:100,totalIpRev:100,totalRecaudo:200}}},esc:String,fechaISO:String,pintarHistorial:()=>paints++,aviso(){}});
 vm.runInContext(fs.readFileSync(__dirname+'/certificados-dialogos.js','utf8'),ctx);
 listener({target:{closest:()=>({dataset:{editCertificate:'CR-1'}})}});
 assert(dialog.innerHTML.includes('value="10"'));
 await form.onsubmit({preventDefault(){},currentTarget:form,submitter:{value:'descargar'}});
 assert.equal(request.action,'guardarcertificadorecaudo');assert.equal(request.payload.certificadoId,'CR-1');assert.equal(request.payload.detalleCorregido[0].totalEntregado,'100');assert.equal(downloads,1);assert.equal(paints,1);
 ctx.window.ZimaCertDialog.anular('CR-1');
 await form.onsubmit({preventDefault(){},currentTarget:form,submitter:{value:'anular'}});
 assert.equal(request.action,'anularcertificadorecaudo');assert.equal(request.payload.motivo,'Error de valores');assert.equal(ctx.certificados[0].estado,'ANULADO');
}
(async()=>{await generation(true);await generation(false);await dialogs();console.log('OK: descarga automatica y limpieza; fallo de Excel conserva certificado; edicion y anulacion dentro del historial.');})().catch(e=>{console.error(e);process.exitCode=1});
