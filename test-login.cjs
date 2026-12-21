const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(__dirname+'/login.js','utf8');
function fixture(){
 const nodes={},storage=new Map(),timers=[];let resolveRequest,requests=[];
 const node=id=>nodes[id]||=( {value:'',textContent:'',hidden:false,type:'password',attrs:{},classes:new Set(),setAttribute(k,v){this.attrs[k]=v},classList:{toggle(k,on){on?node(id).classes.add(k):node(id).classes.delete(k)},add(...keys){keys.forEach(k=>node(id).classes.add(k))},remove(k){node(id).classes.delete(k)}},addEventListener(k,fn){this[k]=fn},reportValidity:()=>true,focus(){},reset(){}} );
 node('usuario').value='prueba';node('password').value='PasswordActual123';
 const location={search:'',href:''};
 const ctx=vm.createContext({document:{getElementById:node},ZimaUI:{apiUrl:'https://example.test/exec'},localStorage:{setItem:(k,v)=>storage.set(k,v)},sessionStorage:{setItem(){}},location,URLSearchParams,AbortController,setTimeout:(fn,ms)=>{timers.push({fn,ms});return timers.length},clearTimeout(){},fetch:async(url,config)=>{requests.push(JSON.parse(config.body));return new Promise(resolve=>resolveRequest=r=>resolve({ok:true,json:async()=>r}))}});
 vm.runInContext(source,ctx);
 return {node,location,storage,timers,requests,respond:r=>resolveRequest(r),submit:()=>node('loginForm').submit({preventDefault(){}})};
}
(async()=>{
 let f=fixture(),pending=f.submit();
 assert(f.node('loginSuccessModal').classes.has('open'),'Loading opens immediately for every login');
 assert(f.node('loginForm').inert);assert(f.node('loginButton').disabled);
 await f.submit();assert.equal(f.requests.length,1,'No duplicate login while busy');
 f.respond({ok:true,usuario:'prueba',nombre:'Prueba',token:'valid',permisos:['historial']});await pending;
 assert(f.node('loginSuccessModal').classes.has('is-complete'));
 assert(f.node('loginSuccessModal').classes.has('open'));
 assert.equal(f.node('loginLoadingStatus').textContent,'Acceso confirmado');
 assert.equal(JSON.parse(f.storage.get('ZIMA360_SESION')).token,'valid');
 assert.equal(f.node('password').value,'');
 f.timers.find(t=>t.ms===900).fn();assert.equal(f.location.href,'historial-certificados.html');
 f=fixture();pending=f.submit();f.respond({ok:false,mensaje:'Credenciales incorrectas'});await pending;
 assert(!f.node('loginSuccessModal').classes.has('open'));assert(!f.node('loginForm').inert);assert(!f.node('loginButton').disabled);assert.equal(f.node('status').textContent,'Credenciales incorrectas');assert.equal(f.storage.size,1);
 f=fixture();pending=f.submit();f.respond({ok:true,usuario:'prueba'});await pending;
 assert(!f.node('loginSuccessModal').classes.has('open'));assert(!f.storage.has('ZIMA360_SESION'),'Missing token never creates a session');
 f=fixture();pending=f.submit();f.respond({ok:false,requiereCambioContrasena:true,usuario:'prueba'});await pending;
 assert(f.node('loginForm').hidden);assert.equal(f.node('passwordChangeForm').hidden,false);assert(!f.node('loginSuccessModal').classes.has('open'));
 f.node('newPassword').value='NuevaPassword123';f.node('confirmPassword').value='NuevaPassword123';
 pending=f.node('passwordChangeForm').submit({preventDefault(){}});
 assert.equal(f.requests[1].action,'renovarcontrasena');assert.equal(f.requests[1].passwordActual,'PasswordActual123');
 f.respond({ok:true});await pending;assert(!f.node('loginForm').hidden);assert(f.node('passwordChangeForm').hidden);assert(!f.node('savePasswordButton').disabled);
 const html=fs.readFileSync(__dirname+'/login.html','utf8');assert(html.includes('src="login.js?'));assert(html.trimEnd().endsWith('</html>'));
 console.log('OK: loading, confirmed access, errors, duplicate prevention, token persistence and password renewal.');
})().catch(error=>{console.error(error);process.exitCode=1});
