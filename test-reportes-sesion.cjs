const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),{webcrypto}=require('node:crypto');
async function run(){
 const nodes={},events={};let reads=0,saves=0;
 function node(id){return nodes[id]||=({value:'',textContent:'',innerHTML:'',hidden:false,disabled:false,style:{},events:{},classList:{add(){},remove(){},toggle(){}},addEventListener(type,fn){this.events[type]=fn},setAttribute(){},toggleAttribute(){},getAttribute(){return 'false'}})}
 const result={name:'Hoja 1',rowCount:1,columnCount:1,cellCount:1,sheetCount:1,warnings:[],cells:[{address:'A1',text:'123',raw:'123',formula:null,type:'n'}],html:'<p>MI EXCEL</p>'};
 const ctx=vm.createContext({document:{getElementById:node},ZimaAccess:{ready:Promise.resolve(true),usuario:{usuario:'demo'},api:async action=>{if(action==='peajes')return {ok:true,peajes:[{nombre:'Prueba'}]};if(action==='guardarinforme'){saves++;return {ok:true,mensaje:'Guardado',informe:{id:'1',fecha:'2026-12-15',peaje:'Prueba'}}}if(action==='detalleinforme')return {ok:true,informe:{fecha:'2026-12-15',peaje:'Prueba',hoja:'Hoja 1'},detalle:result};return {ok:true,rows:[]}}},ZimaUI:{getSupportSession:()=>({usuario:'demo'}),confirmLogout(){}},ReportesExcel:{escape:v=>String(v),read:async()=>{reads++;return result}},ReportesResumen:{render:()=>''},ResizeObserver:class{observe(){}},requestAnimationFrame(){},crypto:webcrypto,Blob,URL,setTimeout,indexedDB:{open(){throw Error('Must not restore files from IndexedDB')}}});ctx.window=ctx;ctx.innerHeight=900;ctx.addEventListener=(name,fn)=>events[name]=fn;
 await vm.runInContext(fs.readFileSync(__dirname+'/reportes.js','utf8'),ctx);
 return {nodes,events,get reads(){return reads},get saves(){return saves},async upload(){const target=node('reportFile');target.files=[{name:'nuevo.xlsx',size:3,arrayBuffer:async()=>new Uint8Array([1,2,3]).buffer}];await target.events.change({target})}};
}
(async()=>{
 const r=await run();assert.equal(r.reads,0);assert.equal(r.nodes.reportFrame.srcdoc,'');assert.equal(r.nodes.reportFrame.hidden,true);
 await r.upload();assert.equal(r.reads,1);assert(r.nodes.reportFrame.srcdoc.includes('MI EXCEL'));assert.equal(r.nodes.reportFrame.hidden,false);
 r.nodes.reportDate.value='2026-12-15';r.nodes.reportToll.value='Prueba';await r.nodes.saveReportForm.onsubmit({preventDefault(){}});assert.equal(r.saves,1);assert.equal(r.nodes.reportFrame.srcdoc,'');assert.equal(r.nodes.reportFrame.hidden,true);assert.equal(r.nodes.reportCount.textContent,0);
 await r.upload();r.events.pagehide();assert.equal(r.nodes.reportFrame.srcdoc,'');assert.equal(r.nodes.reportCount.textContent,0);
 const fresh=await run();assert.equal(fresh.reads,0);assert.equal(fresh.nodes.reportFrame.srcdoc,'');
 console.log('OK: no restored Excel; preview opens only after upload, clears after save and leaving; saved reports remain on server.');
})().catch(e=>{console.error(e);process.exitCode=1});
