const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
function fixture(initial={}){
 const props={...initial},rows=[];let created=0,unlocked=0;
 const ss={getId:()=> 'nueva-base',getUrl:()=> 'https://docs.google.com/spreadsheets/d/nueva-base/edit'};
 const c=vm.createContext({console:{log(){}},PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k],setProperty:(k,v)=>props[k]=v,deleteProperty:k=>delete props[k]})},LockService:{getScriptLock:()=>({waitLock(){},releaseLock(){unlocked++}})},SpreadsheetApp:{getActiveSpreadsheet:()=>null,create:()=>{created++;return ss},flush(){}},Utilities:{getUuid:()=> 'uuid'}});
 vm.runInContext(fs.readFileSync(__dirname+'/code.gs','utf8'),c);
 const headers=vm.runInContext('ZIMA.USUARIOS_HEADERS',c);
 c.setupSistema=()=>({ok:true,spreadsheetUrl:ss.getUrl()});c.getSpreadsheet_=()=>ss;c.prepararHojaUsuarios_=()=>({getLastColumn:()=>headers.length,getRange:()=>({getValues:()=>[headers]}),appendRow:row=>rows.push(row)});
 c.obtenerUsuariosDesdeHoja_=()=>rows.map(row=>Object.fromEntries(headers.map((h,i)=>[h,row[i]])));c.hashContrasena_=p=>'hashed:'+p;
 return {c,props,rows,get created(){return created},get unlocked(){return unlocked}};
}
let f=fixture();assert.throws(()=>f.c.configurarPrimerGranAdmin(),/ZIMA_ADMIN_PASSWORD_INICIAL/);assert.equal(f.created,0);assert.equal(f.unlocked,1);
f=fixture({ZIMA_ADMIN_PASSWORD_INICIAL:'ContraseñaElegida123'});let r=f.c.configurarPrimerGranAdmin();assert(r.ok);assert.equal(r.usuario,'granadmin');assert.equal(f.rows.length,1);assert.equal(f.created,1);assert.equal(f.props.ZIMA_ADMIN_PASSWORD_INICIAL,undefined);assert.equal(f.props.ZIMA_GRAN_ADMIN_USUARIO,'granadmin');
const user=f.c.obtenerUsuariosDesdeHoja_()[0];assert.equal(user.ROL,'GRAN_ADMIN');assert(f.c.cuentaHabilitada_(user));assert.equal(f.c.permisosCertificados_(user).length,10);assert.equal(user.CONTRASENA,'hashed:ContraseñaElegida123');assert(!JSON.stringify(r).includes('ContraseñaElegida123'));
assert(f.c.configurarPrimerGranAdmin().ok);assert.equal(f.rows.length,1);
f=fixture({ZIMA_SPREADSHEET_ID:'existente',ZIMA_ADMIN_PASSWORD_INICIAL:'ContraseñaElegida123'});f.c.obtenerUsuariosDesdeHoja_=()=>[{USUARIO:'propietario',ROL:'GRAN_ADMIN'}];assert.throws(()=>f.c.configurarPrimerGranAdmin(),/Ya existe/);assert.equal(f.rows.length,0);assert.equal(f.created,0);
f=fixture({ZIMA_SPREADSHEET_ID:'existente',ZIMA_ADMIN_PASSWORD_INICIAL:'ContraseñaElegida123'});f.c.obtenerUsuariosDesdeHoja_=()=>[{USUARIO:'granadmin',ROL:'JEFE'}];assert.throws(()=>f.c.configurarPrimerGranAdmin(),/Ese usuario ya existe/);assert.equal(f.rows.length,0);
console.log('OK: primer gran administrador, base nueva, contraseña protegida, acceso completo y ejecución sin duplicados.');
