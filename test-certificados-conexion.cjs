const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(__dirname+'/certificados-accesos.js','utf8');
class Element{
 constructor(tag='div'){this.tag=tag;this.children=[];this.dataset={};this.style={};this.attrs={};this.events={};this.className='';this.classList={add:(...names)=>{this.className=[...new Set([...this.className.split(' '),...names])].join(' ').trim()},remove:(...names)=>{this.className=this.className.split(' ').filter(n=>!names.includes(n)).join(' ')},toggle:(name,on)=>on?this.classList.add(name):this.classList.remove(name)};}
 append(...nodes){this.children.push(...nodes)}prepend(...nodes){this.children.unshift(...nodes)}replaceChildren(...nodes){this.children=nodes}remove(){}setAttribute(k,v){this.attrs[k]=v}getAttribute(k){return this.attrs[k]}addEventListener(k,fn){this.events[k]=fn}
}
const user={ok:true,usuario:'granadmin',rol:'GRAN_ADMIN',granAdmin:true,permisos:['panel','usuarios','reportes','reportesConfig'],permisosEdicionReportes:['dia','mes']};
async function run(fetchResponse,jsonpResponse,options={}){
 const stored=[],redirects=[],requests=[],data=new Map(),nav=new Element('nav');let scriptCount=0;
 const location={href:'https://example.test/'+(options.page||'dashboard.html'),pathname:'/'+(options.page||'dashboard.html').split('?')[0],search:(options.page||'').includes('?')?'?'+options.page.split('?')[1]:'',origin:'https://example.test',replace:url=>redirects.push(url),reload(){}};
 const document={readyState:'complete',createElement:tag=>new Element(tag),querySelectorAll:selector=>selector==='nav.main-nav'?[nav]:[],getElementById:()=>null,documentElement:new Element(),dispatchEvent(){},addEventListener(){},body:new Element('body'),head:{append(el){if(el.src){scriptCount++;queueMicrotask(()=>{if(options.failFirst&&scriptCount===1){el.onerror();return}if(jsonpResponse){const cb=new URL(el.src).searchParams.get('callback');c[cb](jsonpResponse)}else el.onload()})}}}};
 const c=vm.createContext({document,URL,URLSearchParams,AbortController,Event,setTimeout,clearTimeout,setInterval:()=>0,location,localStorage:{getItem:k=>data.get(k)||null,setItem:(k,v)=>{data.set(k,v);if(k==='ZIMA360_SESION')stored.push(JSON.parse(v))}},ZimaUI:{icon:name=>'<svg class="zima-icon"></svg>',apiUrl:options.cross?'https://server.test/exec':'https://example.test/exec',getSupportSession:()=>({usuario:'granadmin',token:'test-token'})},fetch:async(url,config)=>{requests.push(url);if(fetchResponse instanceof Error)throw fetchResponse;if(options.failWrites&&config.method==='POST')throw Error('Network');return {ok:true,json:async()=>fetchResponse}}});c.window=c;c.addEventListener=()=>{};vm.runInContext(source,c);
 const ready=await c.ZimaAccess.ready;return {ready,stored,redirects,requests,scriptCount,access:c.ZimaAccess,nav,body:document.body,initial:c.ZimaConsolidadoInicial};
}
const walk=node=>[node,...node.children.flatMap(walk)];
(async()=>{
 let r=await run(user);assert(r.ready);assert.equal(r.scriptCount,0);assert(r.access.puede('usuarios'));assert.equal(r.stored[0].token,'test-token');
 const groups=walk(r.nav).filter(n=>n.dataset.menu),reports=groups.find(n=>n.dataset.menu==='reportes'),panel=groups.find(n=>n.dataset.menu==='panel');
 assert.deepEqual(reports.children.map(n=>n.textContent),['Reporte diario','Reporte mensual']);assert.equal(reports.hidden,true);assert.equal(panel,undefined,'Panel has no administrative submenu');
 assert(!walk(r.nav).some(n=>n.href==='ajuste-fosevi.html'||n.href==='ingreso-transbank.html'||n.href==='configuracion-edicion-reportes.html'||n.href==='auditoria-valores.html'));
 const row=r.nav.children[r.nav.children.indexOf(reports)-1];assert.equal(row.children[0].href,'reportes.html');row.children[1].events.click({preventDefault(){},stopPropagation(){}});assert.equal(reports.hidden,false);row.children[1].events.click({preventDefault(){},stopPropagation(){}});assert.equal(reports.hidden,true);
 r=await run(new TypeError('CORS'),user);assert(r.ready);assert.equal(r.scriptCount,1);
 r=await run(null,user,{cross:true});assert(r.ready);assert.equal(r.requests.length,0);assert.equal(r.scriptCount,1,'cross-origin reads must not wait for a failed fetch');
 r=await run({ok:false,error:'Cuenta deshabilitada'});assert(!r.ready);assert.equal(r.scriptCount,0);assert(!r.access.puede('usuarios'));
 r=await run(new TypeError('CORS'));assert(!r.ready);assert.equal(r.scriptCount,2);assert.equal(r.body.children[0].tag,'section','connection failure is inline instead of replacing the page');
 r=await run(null,user,{cross:true,failFirst:true});assert(r.ready,'temporary read failure should recover automatically');assert.equal(r.scriptCount,2);
 r=await run(user,null,{failWrites:true});await assert.rejects(()=>r.access.api('guardarvalordiario',{},true),/confirmar/);assert.equal(r.requests.length,2,'one session read and one write, without replay');
 r=await run(user);await Promise.all([r.access.api('sesion'),r.access.api('sesion')]);assert.equal(r.requests.length,2,'one initial query and one shared concurrent query');
 r=await run({ok:true,usuario:'recaudo',granAdmin:false,permisos:['historial']});assert(!r.ready);assert.equal(r.redirects[0],'historial-certificados.html');
 r=await run({...user,rows:[{id:'CR-1'}] },null,{page:'consolidado-certificados.html?periodo=mes'});assert(r.ready);assert.equal(r.requests.length,1);assert(new URL(r.requests[0]).searchParams.get('action')==='consolidadocertificados');assert.equal(r.initial.rows.length,1);assert(!('rows' in r.stored[0]),'financial rows must not be copied into session storage');
 const active=walk(r.nav).find(n=>n.href==='consolidado-certificados.html?periodo=mes');assert.equal(active.attrs['aria-current'],'page');
 assert.equal(walk(r.nav).find(n=>n.dataset.menu==='reportes').hidden,true,'active page must not expand menu automatically');
 r=await run({ok:true,usuario:'operador',granAdmin:false,permisos:['ingresoTransbank']},null,{page:'usuarios.html'});assert(r.ready);assert(r.access.puede('usuarios'));assert(!r.access.puede('panel'));assert(!r.access.usuario.granAdmin);
 const bootstrap=fs.readFileSync(__dirname+'/acceso-inicial.js','utf8');
 function boot(token){const added=[],redirects=[];const c=vm.createContext({localStorage:{getItem:k=>k==='ZIMA360_SESION'?JSON.stringify({token}):null},sessionStorage:{getItem:()=>null},document:{documentElement:{classList:{add:v=>added.push(v)}}},location:{replace:v=>redirects.push(v)}});vm.runInContext(bootstrap,c);return {added,redirects}}
 assert.deepEqual(boot('').redirects,['login.html']);assert.deepEqual(boot('valid').added,['cert-shell-ready']);
 for(const file of fs.readdirSync(__dirname).filter(f=>f.endsWith('.html'))){const html=fs.readFileSync(__dirname+'/'+file,'utf8');assert(!html.includes('class="access-loading"'));}
 console.log('OK: submenus under Excel, independent toggles, enabled periods only, active item, one initial query, direct cross-origin read, denial and redirects.');
})().catch(e=>{console.error(e);process.exitCode=1});
