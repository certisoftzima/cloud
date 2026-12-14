const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(__dirname+'/certificados-accesos.js','utf8');
async function run(fetchResponse,jsonpResponse){
 const scripts=[],stored=[],redirects=[];let scriptCount=0;
 const user={ok:true,usuario:'granadmin',rol:'GRAN_ADMIN',granAdmin:true,permisos:['panel','usuarios']};
 const element=()=>({style:{},append(){},remove(){},addEventListener(){},classList:{add(){},remove(){}}});
 const document={readyState:'complete',createElement:element,querySelectorAll:()=>[],getElementById:()=>null,documentElement:{classList:{add(){}}},dispatchEvent(){},body:{replaceChildren(){}},head:{append(el){if(el.src){scriptCount++;scripts.push(el);queueMicrotask(()=>{if(jsonpResponse){const cb=new URL(el.src).searchParams.get('callback');c[cb](jsonpResponse)}else el.onload()})}}}};
 const c=vm.createContext({document,URLSearchParams,AbortController,Event,setTimeout,clearTimeout,location:{pathname:'/dashboard.html',replace:url=>redirects.push(url),reload(){}},localStorage:{setItem:(k,v)=>stored.push(JSON.parse(v))},ZimaUI:{apiUrl:'https://example.test/exec',getSupportSession:()=>({usuario:'granadmin',token:'test-token'})},fetch:async()=>{if(fetchResponse instanceof Error)throw fetchResponse;return {ok:true,json:async()=>fetchResponse}}});c.window=c;vm.runInContext(source,c);
 const ready=await c.ZimaAccess.ready;return {ready,stored,redirects,scriptCount,access:c.ZimaAccess,user};
}
(async()=>{
 const user={ok:true,usuario:'granadmin',rol:'GRAN_ADMIN',granAdmin:true,permisos:['panel','usuarios']};
 let r=await run(user);assert(r.ready);assert.equal(r.scriptCount,0);assert(r.access.puede('usuarios'));assert.equal(r.stored[0].token,'test-token');
 r=await run(new TypeError('CORS'),user);assert(r.ready);assert.equal(r.scriptCount,1);
 r=await run({ok:false,error:'Cuenta deshabilitada'});assert(!r.ready);assert.equal(r.scriptCount,0);assert(!r.access.puede('usuarios'));
 r=await run(new TypeError('CORS'));assert(!r.ready);assert.equal(r.scriptCount,1);
 r=await run({ok:true,usuario:'recaudo',granAdmin:false,permisos:['historial']});assert(!r.ready);assert.equal(r.redirects[0],'historial-certificados.html');
 console.log('OK: acceso por consulta directa, respaldo JSONP, rechazo del servidor, respuesta inválida y navegación por permisos.');
})().catch(e=>{console.error(e);process.exitCode=1});
