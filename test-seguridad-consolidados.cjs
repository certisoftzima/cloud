const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {resumir}=require('./consolidado-core.js');
const input=[{id:'CR-1',estado:'APROBADO',peaje:'A',detalle:[{fechaRecaudo:'2026-11-30',totalEntregado:100,totalIpRev:5},{fechaRecaudo:'2026-12-01',totalEntregado:200,totalIpRev:10}]},{id:'CR-2',estado:'ANULADO',detalle:[{fechaRecaudo:'2026-12-01',totalEntregado:999}]},{id:'CR-3',estado:'APROBADO',detalle:[]}];
assert.equal(resumir(input,'mes','2026-12').rows[0].total,210);
assert.equal(resumir(input,'anio','2026').rows[0].total,315);
assert.equal(resumir(input,'dia','2026-11-30').rows[0].total,105);
assert.equal(resumir(input,'mes','2026-12','B').rows.length,0);
assert.deepEqual(resumir(input,'anio','2026').sinDetalle,['CR-3']);
const props=new Map(),cache=new Map();let now=1000000;
class Clock extends Date{static now(){return now}}
const ctx=vm.createContext({Date:Clock,PropertiesService:{getScriptProperties:()=>({getProperty:k=>props.get(k)||null,setProperty:(k,v)=>props.set(k,v),deleteProperty:k=>props.delete(k)})},LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})},CacheService:{getScriptCache:()=>({get:k=>cache.get(k),put:(k,v)=>cache.set(k,v),remove:k=>cache.delete(k)})},Utilities:{getUuid:()=>String(Math.random())}});
vm.runInContext(fs.readFileSync(__dirname+'/code.gs','utf8'),ctx);
ctx.hashContrasena_=v=>'hash:'+v;ctx.buscarUsuario_=()=>({CONTRASENA:'correct'});ctx.verificarContrasena_=(p,h)=>p===h;ctx.cuentaHabilitada_=()=>true;ctx.autenticarUsuarioBase_=()=>({ok:true,usuarioData:{}});ctx.permisosEdicionReportes_=()=>[];
for(let i=0;i<4;i++)assert.match(ctx.autenticarUsuario('user','bad').mensaje,/incorrectos/);
assert.match(ctx.autenticarUsuario('USER','bad').mensaje,/30 minutos/);
assert.equal(ctx.autenticarUsuario('user','correct').ok,false);
now+=1800001;for(let i=0;i<5;i++)ctx.autenticarUsuario('user','bad');
assert.match(ctx.autenticarUsuario('user','correct').mensaje,/60 minutos/);
now+=3600001;assert.equal(ctx.autenticarUsuario('user','correct').ok,true);
// El gran administrador no se bloquea y sigue necesitando la contrase?a correcta.
const buscarNormal=ctx.buscarUsuario_;
ctx.buscarUsuario_=()=>({USUARIO:'granadmin',ROL:'GRAN_ADMIN',CONTRASENA:'correct'});
props.set('LOGIN_GUARD_hash:granadmin',JSON.stringify({until:now+3600000}));
for(let i=0;i<10;i++)assert.match(ctx.autenticarUsuario('granadmin','bad').mensaje,/incorrectos/);
assert.equal(props.has('LOGIN_GUARD_hash:granadmin'),false);
assert.equal(ctx.autenticarUsuario('granadmin','correct').ok,true);
ctx.buscarUsuario_=buscarNormal;
const token=ctx.crearSesion_({usuario:'user'});now+=299999;assert(ctx.obtenerSesion_(token));now+=300000;assert.equal(ctx.obtenerSesion_(token),null);assert.equal(ctx.obtenerSesion_(token),null);
const first=ctx.crearSesion_({usuario:'user'}),second=ctx.crearSesion_({usuario:'user'});assert.equal(ctx.obtenerSesion_(first),null);assert(ctx.obtenerSesion_(second));ctx.cerrarSesion_(second);assert.equal(ctx.obtenerSesion_(second),null);
assert.equal(ctx.tienePermiso_({rol:'JEFE',permisos:['auditoriaValores']},'auditoriaValores'),false);
assert.equal(ctx.tienePermiso_({rol:'ADMIN',permisos:['auditoriaValores']},'auditoriaValores'),true);
assert.equal(ctx.tienePermiso_({rol:'GRAN_ADMIN'},'auditoriaValores'),true);
for(let i=0;i<5;i++)ctx.comprobarCredenciales_('other','bad');
assert.throws(()=>ctx.renovarContrasena_({usuario:'other',passwordActual:'correct'}),/bloqueado/);
ctx.obtenerContextoUsuario_=()=>({ok:true,sesion:{rol:'JEFE',permisos:['reportes']}});ctx.leerConfiguracionEdicionReportes_=()=>['mes'];ctx.listarCertificadosRecaudo_=()=>({ok:true,rows:[]});
assert.equal(ctx.consolidadoCertificados_({periodo:'dia'}).ok,false);assert.equal(ctx.consolidadoCertificados_({periodo:'mes'}).ok,true);
ctx.obtenerContextoUsuario_=()=>({ok:false,error:'Sin sesión'});assert.equal(ctx.consolidadoCertificados_({periodo:'mes'}).ok,false);
ctx.jsonOutput_=v=>v;
assert.equal(ctx.doGet({parameter:{action:'login',usuario:'user',password:'correct'}}).ok,false);
for(const name of fs.readdirSync(__dirname).filter(n=>n.endsWith('.html'))){const html=fs.readFileSync(__dirname+'/'+name,'utf8');for(const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)){if(!/\bsrc\s*=/.test(match[1])&&!/application\//.test(match[1]))new vm.Script(match[2],{filename:name});}if(html.includes('certificados-accesos.js'))assert(html.includes('html:not(.cert-access-ready):not(.cert-shell-ready) body'));}
assert(!fs.readFileSync(__dirname+'/login.html','utf8').includes('loginJsonp'));
// Leer no debe volver a preparar columnas ni abrir repetidamente la misma base.
let opened=0,lookups=0;
const sheet={getLastRow:()=>2,getLastColumn:()=>2,getRange:r=>({getValues:()=>r===1?[['ID','ESTADO']]:[['CR-1','APROBADO']]})};
const perf=vm.createContext({PropertiesService:{getScriptProperties:()=>({getProperty:()=>{lookups++;return 'base'}})},SpreadsheetApp:{openById:()=>{opened++;return {getSheetByName:()=>sheet}}}});
vm.runInContext(fs.readFileSync(__dirname+'/code.gs','utf8'),perf);
perf.prepararHojaUsuarios_=perf.prepararHojaCertificadosRecaudo_=()=>{throw Error('A read must not prepare schema')};perf.obtenerUsuariosDesdeHoja_=()=>[{USUARIO:'test'}];
assert.equal(perf.buscarUsuario_('TEST').USUARIO,'test');assert.equal(perf.leerCertificadosRecaudo_()[0].ID,'CR-1');assert.equal(opened,1);assert.equal(lookups,1);
console.log('OK: consolidation preserves daily source amounts; lockout escalates; idle sessions expire; audit is admin only.');
