const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),core=require('./certificados-core.js');
const lines=['CENTRO DE EFECTIVO Fecha: 22/12/2026','INFORME ENTRADAS DIARIAS POR CLIENTE','BANCOLOMBIA S A','AUTOPISTAS DEL NORDESTE SAS','A: 21/12/2026','ENTRADAS Planillas del : 21/12/2026','317800931 PEAJE FRAGUA 0 0 0 0 0 0 0 0 0 0 100','TOTALES 100','Novedad Informativa: DIVERGENCIA EN CIERRE','Sucursal : PEAJE FRAGUA'];
const report=core.parseTransportPages([lines]);
const days=[{fechaRecaudo:'2026-12-18',peaje:'Fragua',totalEntregado:40,totalIpRev:7},{fechaRecaudo:'2026-12-19',peaje:'Fragua',totalEntregado:60,totalIpRev:9}];
assert.equal(core.compare(report,days,'efectivo').errors.length,0);assert(core.compare(report,days).errors.length);
assert(core.compare(report,[...days,{...days[0],peaje:'Zaragoza'}],'efectivo').errors.length);
const nodes={};function node(id){return nodes[id]||=({disabled:false,value:'',innerHTML:'',textContent:'',classList:{toggle(){},remove(){},add(){}},addEventListener(type,fn){this[type]=fn}})}
let approved=false;let saved=0,current=days.map(d=>({...d,fechaAbono:'2026-12-22'})),ready;
const ctx=vm.createContext({resumenSistema:{fila:{}},ZimaCertificados:core,$:node,esc:String,money:n=>String(n),leerCorreccionesDetalle:()=>current,actualizarResumen:()=>{node('saveBtn').disabled=false},guardar:async()=>saved++,limpiarFormularioCertificado:async()=>{},SESSION:{token:'test'},autorizado:()=>true,document:{querySelectorAll:()=>[],addEventListener:(event,fn)=>ready=fn},avisoComparacion:()=>{},pdfjsLib:{GlobalWorkerOptions:{},getDocument:()=>({promise:Promise.resolve({numPages:1,getPage:async()=>({getTextContent:async()=>({items:lines.map((str,i)=>({str,transform:[1,0,0,1,0,100-i*5]}))}),cleanup(){}}),destroy:async()=>{}})})}});
let clouds=0;
Object.assign(node('cloudUpload'),{showModal(){this.open=true;clouds++},close(){this.open=false}});
node('cloudProgress').removeAttribute=()=>{};
node('reviewRows').replaceChildren=()=>{};
node('reviewRows').insertRow=()=>({insertCell:()=>({})});
let changeDuringReview=false;
node('certReview').showModal=function(){
 assert(node('reviewPdf').textContent.includes('Diferencia total'));
 if(changeDuringReview)current[0].totalEntregado++;
 this.returnValue=approved?'issue':'back';
 this.onclose();
};
vm.runInContext(fs.readFileSync(__dirname+'/certificados-verificacion.js','utf8'),ctx);
(async()=>{
 ready();assert(node('saveBtn').disabled);await ctx.guardar();assert.equal(saved,0);
 node('verificarPdf').files=[{name:'transbank.pdf',size:10,arrayBuffer:async()=>new ArrayBuffer(1)}];await node('verificarPdf').change();assert.equal(clouds,1);assert.equal(node('cloudUpload').open,false);assert.equal(node('saveBtn').disabled,false);assert(node('verificacionFilas').innerHTML.includes('FRAGUA'));assert(node('verificacionTotales').innerHTML.includes('100'));assert(!node('verificacionEstado').textContent.includes('NOVEDADES'));assert(!node('verificacionFilas').innerHTML.includes('DIVERGENCIA'));await ctx.guardar();assert.equal(saved,0);assert.equal(node('reviewTotal').textContent,'116');
 approved=true;changeDuringReview=true;await ctx.guardar();assert.equal(saved,0);
 changeDuringReview=false;current[0].totalEntregado=40;await ctx.guardar();assert.equal(saved,1);approved=false;
 current[0].totalEntregado=41;ctx.actualizarResumen();assert.equal(node('saveBtn').disabled,false);assert(node('saveBtn').textContent.includes('diferencias'));await ctx.guardar();assert.equal(saved,1);approved=true;await ctx.guardar();assert.equal(saved,2);
 current[0].totalEntregado=40;current[0].totalIpRev=999;ctx.actualizarResumen();assert.equal(node('saveBtn').disabled,false);
 current=[];ctx.actualizarResumen();assert(node('saveBtn').disabled);assert(node('verificacionFilas').innerHTML.includes('FRAGUA'));assert(node('verificacionTotales').innerHTML.includes('100'));
 await ctx.limpiarFormularioCertificado();ctx.actualizarResumen();assert(node('saveBtn').disabled);
 console.log('OK: PDF real parser, cash-only aggregation, missing PDF, mismatches, extra stations, changed values, generation blocking and reset.');
})().catch(e=>{console.error(e);process.exitCode=1});
