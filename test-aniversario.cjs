const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const theme=require('./aniversario.js'),defaults=theme.defaults;
const instant=Date.parse('2026-12-20T05:00:00Z');
assert(!theme.isActive(defaults,instant-1));assert(theme.isActive(defaults,instant));
assert(!theme.isActive({...defaults,enabled:false},instant));
assert(!theme.isActive({...defaults,startDate:'2026-12-19'},instant));
assert(!theme.isActive({...defaults,endDate:'2027-01-01'},Date.parse('2027-01-01T05:00:00Z')));
assert(theme.isActive(defaults,Date.parse('2027-02-01T05:00:00Z')),'No automatic end without an administrator decision');
const props=new Map();let user={usuario:'admin',rol:'ADMIN'},logs=0;
const ctx=vm.createContext({console,PropertiesService:{getScriptProperties:()=>({getProperty:k=>props.get(k)||null,setProperty:(k,v)=>props.set(k,v)})},LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})}});
vm.runInContext(fs.readFileSync(__dirname+'/code.gs','utf8'),ctx);
ctx.obtenerContextoUsuario_=()=>({ok:true,sesion:user});ctx.registrarAuditoria_=()=>logs++;
assert(ctx.apiGet({action:'temaaniversario'}).config.enabled);
let r=ctx.apiPost({action:'guardaraniversario',enabled:false,startDate:'2026-12-20',endDate:''});assert(r.ok);assert(!ctx.apiGet({action:'temaaniversario'}).config.enabled);assert.equal(logs,1);
for(const payload of [{startDate:'2026-12-19'},{startDate:'2026-02-30'},{endDate:'2026-12-20'},{enabled:'true'}])assert(!ctx.guardarTemaAniversario_({enabled:true,startDate:'2026-12-20',endDate:'',...payload}).ok);
user={usuario:'jefe',rol:'JEFE',permisos:['usuarios']};assert(!ctx.apiGet({action:'configuracionaniversario'}).ok);assert(!ctx.guardarTemaAniversario_({enabled:true,startDate:'2026-12-20'}).ok);
ctx.obtenerContextoUsuario_=()=>({ok:false,error:'Sin sesión'});assert(!ctx.guardarTemaAniversario_({}).ok);assert(ctx.apiGet({action:'temaaniversario'}).ok,'Public theme endpoint contains no account information');
const html=fs.readFileSync(__dirname+'/login.html','utf8');assert(html.includes('aniversario.js'));assert(html.includes('anniversaryPreviewLoading'));assert(html.includes('loginForm'));assert(html.includes('passwordChangeForm'));assert(html.trimEnd().endsWith('</html>'));
for(const backend of [__dirname+'/code.gs',__dirname+'/../../code.gs']){
 const mirror=vm.createContext({PropertiesService:{getScriptProperties:()=>({getProperty:()=>null,setProperty(){}})},LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){}})}});
 vm.runInContext(fs.readFileSync(backend,'utf8'),mirror);mirror.obtenerContextoUsuario_=()=>({ok:true,sesion:{rol:'GRAN_ADMIN'}});mirror.registrarAuditoria_=()=>{};mirror.jsonOutput_=r=>r;
 assert(mirror.apiGet({action:'temaaniversario'}).ok);assert(mirror.apiPost({action:'guardaraniversario',enabled:true,startDate:'2026-12-20',endDate:''}).ok);
 assert(!mirror.doGet({parameter:{action:'guardaraniversario',enabled:true,startDate:'2026-12-20'}}).ok,'Theme writes always require POST in both backends');
}
console.log('OK: Colombia activation boundary, disabled theme, end date, persistence, admin-only writes and public presentation config.');
