const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const ctx = vm.createContext({PropertiesService:{getScriptProperties:()=>({getProperty:()=>null})}});
vm.runInContext(fs.readFileSync(__dirname+'/code.gs','utf8'),ctx);
let permissions=[];
ctx.obtenerContextoUsuario_=()=>({ok:true,sesion:{usuario:'recaudo',rol:'JEFE',permisos:permissions}});
ctx.getSpreadsheet_=()=>({getSheetByName:()=>null});
ctx.prepararHojaTarifasFosevi_=()=>null;
ctx.prepararHojaValoresDiarios_=()=>null;
ctx.leerCatalogoPeajes_=()=>[];
ctx.leerConfiguracionEdicionReportes_=()=>[];
const reads={reportesConfig:'obtenerConfiguracionEdicionReportes_',tarifasFosevi:'listarTarifasFosevi_',ingresoTransbank:'listarValoresDiarios_',auditoriaValores:'listarAuditoriaValores_'};
for(const [permission,name]of Object.entries(reads)){
 permissions=[];assert.equal(ctx[name]({}).ok,false,name+' must reject unassigned access');
 permissions=[permission];assert.equal(ctx[name]({}).ok,true,name+' must accept assigned access');
 for(const [other,otherName]of Object.entries(reads))if(other!==permission)assert.equal(ctx[otherName]({}).ok,false,'permissions must remain independent');
 assert.equal(ctx.tienePermiso_({rol:'JEFE',permisos:[permission,'usuarios']},'usuarios'),false);
}
const writes={reportesConfig:'guardarConfiguracionEdicionReportes_',tarifasFosevi:'guardarTarifaFosevi_',ingresoTransbank:'guardarValorDiario_'};
for(const [permission,name]of Object.entries(writes)){
 permissions=[];assert.match(ctx[name]({}).error,/permiso/);
 permissions=[permission];assert.doesNotMatch(ctx[name]({}).error,/permiso/);
}
assert.equal(ctx.permisosCertificados_({ROL:'GRAN_ADMIN'}).length,10);
assert.deepEqual(Array.from(ctx.permisosCertificados_({ROL:'JEFE',PERMISOS_CERTIFICADOS:'["reportes"]'})),['reportes']);
for(const role of ['JEFE','COORDINADOR_RECAUDO','SOPORTE']){
 const user={ROL:role,HABILITADO_CERTIFICADOS:'SI',PERMISOS_CERTIFICADOS:'["historial"]'};
 assert(ctx.cuentaHabilitada_(user));
 assert.deepEqual(Array.from(ctx.permisosCertificados_(user)),['historial']);
 assert(!ctx.cuentaHabilitada_({...user,HABILITADO_CERTIFICADOS:'NO'}));
}
const headers=['ID','USUARIO','CONTRASENA','NOMBRE','ROL','ESTADO','HABILITADO_CERTIFICADOS','PERMISOS_CERTIFICADOS','PEAJES_CERTIFICADOS'];
let saved;
ctx.obtenerContextoUsuario_=()=>({ok:true,sesion:{rol:'GRAN_ADMIN',usuario:'owner'}});
ctx.LockService={getScriptLock:()=>({waitLock(){},releaseLock(){}})};
ctx.prepararHojaUsuarios_=()=>({getDataRange:()=>({getValues:()=>[headers,['1','recaudo','existing-hash','Recaudo','JEFE','ACTIVO','SI','["historial"]','[]']]}),getRange:()=>({setValues:values=>{saved=values[0]}})});
ctx.buscarUsuario_=()=>({ID:'1',USUARIO:'recaudo',CONTRASENA:'existing-hash',ROL:'JEFE'});
ctx.registrarAuditoria_=()=>{};
for(const role of ['JEFE','COORDINADOR_RECAUDO','SOPORTE','GRAN_ADMIN']){
 const result=ctx.gestionarAccesos_('actualizarusuario',{usuario:'recaudo',nombre:'Recaudo',rol:role,habilitado:true,permisos:['historial'],peajesCertificados:[]});
 assert.equal(result.ok,true);
 assert.equal(saved[headers.indexOf('ROL')],role);
 assert.equal(saved[headers.indexOf('CONTRASENA')],'existing-hash');
}
assert.equal(ctx.gestionarAccesos_('actualizarusuario',{usuario:'recaudo',nombre:'Recaudo',rol:'JEFE',habilitado:true,permisos:['reportes'],peajesCertificados:[]}).ok,true);
assert.equal(saved[headers.indexOf('PERMISOS_CERTIFICADOS')],'["reportes"]');
ctx.obtenerContextoUsuario_=()=>({ok:true,sesion:{rol:'COORDINADOR_RECAUDO',permisos:['historial']}});
assert.equal(ctx.gestionarAccesos_('actualizarusuario',{rol:'GRAN_ADMIN'}).ok,false);
for(const file of ['usuarios.js','certificados-accesos.js'])new vm.Script(fs.readFileSync(__dirname+'/'+file,'utf8'));
console.log('OK: assigned permissions grant each adjustment independently; unassigned reads and writes are rejected; user administration stays restricted.');
