const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
let counter='0';
const ctx=vm.createContext({console,PropertiesService:{getScriptProperties:()=>({getProperty:k=>k==='CERTIFICADO_RECAUDO_CONSECUTIVO'?counter:null,setProperty:(k,v)=>counter=v})}});
vm.runInContext(fs.readFileSync(__dirname+'/code.gs','utf8'),ctx);
ctx.getSpreadsheet_=()=>({getSheetByName:()=>null});
for(const [account,expected] of [
 [{usuario:'admin',rol:'ADMIN'},true],
 [{rol:'JEFE',permisos:['certificados']},true],
 [{rol:'SOPORTE',permisos:['soporte']},false],
 [{rol:'JEFE',permisos:['historial']},false],
 [{rol:'PEAJE',permisos:[]},false]
])assert.equal(ctx.puedeCertificarRecaudo_(account),expected);
ctx.obtenerSesion_=()=>null;assert(!ctx.listarCertificadosRecaudo_({}).ok);
ctx.obtenerSesion_=()=>({usuario:'u',rol:'ADMIN',permisos:['certificados']});
ctx.buscarUsuario_=()=>({USUARIO:'u',ROL:'PEAJE',ESTADO:'ACTIVO'});
assert(!ctx.listarCertificadosRecaudo_({token:'valid',rol:'GRAN_ADMIN'}).ok,'Browser roles cannot override account access');
ctx.buscarUsuario_=()=>({USUARIO:'u',ROL:'JEFE',ESTADO:'INACTIVO',HABILITADO_CERTIFICADOS:'SI'});
assert(!ctx.listarCertificadosRecaudo_({token:'valid'}).ok);
assert.equal(ctx.siguienteConsecutivoRecaudo_([{ID:'CR-00000007'},{ID:'CR-UUID'}]),'CR-00000008');
assert.equal(ctx.siguienteConsecutivoRecaudo_([]),'CR-00000009');
ctx.obtenerContextoUsuario_=()=>({ok:true,sesion:{rol:'JEFE',usuario:'jefe',permisos:['historial'],peajesCertificados:['Fragua']}});
ctx.leerCertificadosRecaudo_=()=>[
 {ID:'A',PEAJE:'Fragua',DETALLE_JSON:'[]'},
 {ID:'B',PEAJE:'Zaragoza',DETALLE_JSON:'[]'},
 {ID:'C',PEAJE:'Fragua + Zaragoza',DETALLE_JSON:'[]'}
];
assert.deepEqual(Array.from(ctx.listarCertificadosRecaudo_({}).rows,r=>r.id),['A'],'Only authorized stations are visible');
console.log('OK: permissions, session, inactive account, sequence and station isolation.');
