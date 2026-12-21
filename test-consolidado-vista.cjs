const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const core=require('./consolidado-core.js');
const rows=[{id:'CR-001',estado:'APROBADO',peaje:'Prueba',detalle:[{fechaRecaudo:'2026-12-15',totalEntregado:100,totalIpRev:10},{fechaRecaudo:'2026-11-30',totalEntregado:200,totalIpRev:20}]}];
class Clock extends Date{constructor(...args){super(...(args.length?args:['2026-12-15T12:00:00']))}}
async function run(periodo){
 const nodes={},table={setAttribute(){}};let apiCalls=0;
 const element=id=>nodes[id]||=({id,value:'',textContent:'',innerHTML:'',hidden:false,disabled:false,classList:{add(){},remove(){},toggle(){}},setAttribute(){},replaceChildren(){this.innerHTML=''},closest:()=>table,checkValidity(){return Boolean(this.value)&&(!this.min||Number(this.value)>=Number(this.min))&&(!this.max||Number(this.value)<=Number(this.max))}});
 const ctx=vm.createContext({Date:Clock,URLSearchParams,location:{search:'?periodo='+periodo},document:{getElementById:element,body:{dataset:{}}},ZimaUI:{escapeHtml:v=>String(v),confirmLogout(){}},ZimaAccess:{ready:Promise.resolve(true),api:async action=>{if(action==='peajes')return {ok:true,peajes:['Prueba']};apiCalls++;return {ok:false,error:'No disponible'}}},ConsolidadoCertificados:core,DiarioPlanilla:require('./diario-planilla.js')});ctx.window=ctx;ctx.ZimaConsolidadoInicial={ok:true,rows};
 await vm.runInContext(fs.readFileSync(__dirname+'/consolidado-certificados.js','utf8'),ctx);
 return {nodes,get calls(){return apiCalls}};
}
(async()=>{
 let r=await run('dia');assert.equal(r.calls,0,'reuse validated initial response');assert.equal(r.nodes.pdf.disabled,false);assert.equal(r.nodes.recordCount.textContent,'1 certificado');assert(r.nodes.rows.innerHTML.includes('CR-001'));assert(r.nodes.sumTotal.textContent.includes('110'));
 r.nodes.previousPeriod.onclick();assert.equal(r.nodes.period.value,'2026-12-14');assert.equal(r.nodes.pdf.disabled,false);assert.equal(r.nodes.recordCount.textContent,'0 certificados');
 r.nodes.nextPeriod.onclick();assert.equal(r.nodes.period.value,'2026-12-15');assert.equal(r.nodes.pdf.disabled,false);
 r.nodes.period.value='';r.nodes.period.onchange();assert.equal(r.nodes.sumTotal.textContent,'—');assert.equal(r.nodes.pdf.disabled,true);
 r=await run('mes');r.nodes.previousPeriod.onclick();assert.equal(r.nodes.period.value,'2026-11');assert(r.nodes.sumTotal.textContent.includes('220'));r.nodes.nextPeriod.onclick();r.nodes.nextPeriod.onclick();assert.equal(r.nodes.period.value,'2027-01');
 r=await run('anio');r.nodes.nextPeriod.onclick();assert.equal(r.nodes.period.value,'2027');r.nodes.previousPeriod.onclick();assert(r.nodes.sumTotal.textContent.includes('330'));
 await r.nodes.refresh.onclick();assert.equal(r.calls,1);assert.equal(r.nodes.sumTotal.textContent,'—');assert.equal(r.nodes.pdf.disabled,true);assert.equal(r.nodes.status.textContent,'No disponible');assert.equal(r.nodes.refresh.disabled,false);
 console.log('OK: initial data reused; date, month and year navigation; source totals; empty and invalid periods; refresh errors clear stale totals.');
})().catch(e=>{console.error(e);process.exitCode=1});
