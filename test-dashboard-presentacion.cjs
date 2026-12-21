const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(__dirname+'/dashboard-certificados.js','utf8');
async function run(failure=false){
 const nodes={},removed=[];let calls=0,authorize;
 const ready=new Promise(resolve=>authorize=resolve);
 function node(id){if(nodes[id])return nodes[id];let html='',value='';return nodes[id]={textContent:'',options:[],get value(){return String(value)},set value(v){value=v},get innerHTML(){return html},set innerHTML(v){html=v;this.options=[...v.matchAll(/<option(?: value="([^"]*)")?>([^<]*)<\/option>/g)].map(m=>({value:m[1]??m[2]}));if(this.options.length)value=this.options[0].value},addEventListener(){},querySelectorAll:()=>[]}}
 node('chart').innerHTML='RESUMEN INICIAL';node('total');node('peaje').innerHTML='<option value="">Todos los peajes</option>';
 const ctx=vm.createContext({document:{getElementById:node,body:{classList:{remove:v=>removed.push(v)}},addEventListener(){}},ZimaAccess:{ready,api:async()=>{calls++;if(failure)throw Error('network');return {ok:true,rows:[]}}},ZimaUI:{getSupportSession:()=>({token:'test',usuario:'demo',nombre:'Prueba',rol:'JEFE'}),renderAvatar(){},confirmLogout(){}},DashboardCertificados:require('./dashboard-certificados-core.js'),location:{replace(){}},setInterval:()=>0});ctx.window=ctx;ctx.addEventListener=()=>{};
 const done=vm.runInContext(source,ctx);
 assert(node('year').innerHTML.includes('<option>'));assert(node('month').innerHTML.includes('Enero'));assert.equal(calls,0,'no protected data before authentication');assert(node('chart').innerHTML.includes('stats-loading'));
 authorize(true);await done;await new Promise(resolve=>setImmediate(resolve));
 return {nodes,calls,removed};
}
(async()=>{
 let r=await run();assert.equal(r.calls,1);assert(r.removed.includes('dashboard-pending'));assert(r.nodes.chart.innerHTML.includes('no hay certificados'));assert(r.nodes.total.textContent.includes('0'),'zero appears only after a confirmed empty response');
 r=await run(true);assert.equal(r.calls,1);assert(r.nodes.notice.innerHTML.includes('Reintentar'));assert.equal(r.nodes.sync.textContent,'Consulta pendiente');assert(!/\d/.test(r.nodes.total.textContent),'do not invent amounts after failure');assert.equal(typeof r.nodes.retryDashboard.onclick,'function');
 const html=fs.readFileSync(__dirname+'/dashboard.html','utf8');assert(!html.includes('Cargando información del panel'));assert(!html.includes('dashboard-intro'));assert(html.includes('<div id="chart" class="chart-wrap"><div class="stats-loading"'));assert(html.includes('defer src="https://unpkg.com/lucide@latest"'));
 console.log('OK: filters ready before data, protected read waits for authentication, no giant loading panel, empty and offline states, retry control.');
})().catch(error=>{console.error(error);process.exitCode=1});
