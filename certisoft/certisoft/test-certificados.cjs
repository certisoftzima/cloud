const fs=require('node:fs'), vm=require('node:vm'), assert=require('node:assert/strict');
const source=fs.readFileSync(__dirname+'/code.gs','utf8');
new vm.Script(source);
for(const name of ['certificacion-recaudo.html','historial-certificados.html']) {
  const html=fs.readFileSync(__dirname+'/'+name,'utf8');
  for(const m of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))new vm.Script(m[1]);
  assert(html.includes('assets/vendor/pdf.min.js'));
}
const ctx=vm.createContext({console});vm.runInContext(source,ctx);
vm.runInContext(`
esUsuarioGlobal_=s=>!s.peaje||s.peaje==='TODOS';
esUsuarioAdministrador_=s=>['ADMIN','ADMINISTRADOR'].includes(s.rol);
`,ctx);
for(const [rol,peaje,expected] of [['JEFE','',true],['SOPORTE','',true],['ADMIN','TODOS',true],['ADMIN','Zaragoza',false],['PEAJE','',false],['INTERVENTORIA','',false]])assert.equal(ctx.puedeCertificarRecaudo_({rol,peaje}),expected);
assert.equal(ctx.obtenerResumenCertificacionRecaudo_({}).ok,false,'Requires session');
ctx.obtenerSesion_=token=>token==='valid'?{usuario:'u',rol:'ADMIN',peaje:'TODOS'}:null;
ctx.buscarUsuario_=()=>({USUARIO:'u',ROL:'PEAJE',PEAJE:'Fragua',ESTADO:'ACTIVO'});
assert.equal(ctx.listarCertificadosRecaudo_({token:'valid',rol:'ADMIN',peaje:'TODOS'}).ok,false,'Browser role cannot override current account role');
ctx.buscarUsuario_=()=>({USUARIO:'u',ROL:'JEFE',PEAJE:'',ESTADO:'INACTIVO'});
assert.equal(ctx.obtenerResumenCertificacionRecaudo_({token:'valid'}).ok,false,'Inactive chief cannot access');
vm.runInContext(`
let counter='0';PropertiesService={getScriptProperties:()=>({getProperty:()=>counter,setProperty:(k,v)=>counter=v})};
`,ctx);
assert.equal(ctx.siguienteConsecutivoRecaudo_([{ID:'CR-00000007'},{ID:'CR-UUID'}]),'CR-00000008');
assert.equal(ctx.siguienteConsecutivoRecaudo_([]),'CR-00000009');
vm.runInContext(`
obtenerResumenCertificacionIndividual_=()=>({ok:true,rows:[{peaje:'A',detalleDiario:[{peaje:'A'}],totalEntregado:100,totalIpRev:10,cantidadPlanillas:1,ipRevCompleto:true},{peaje:'B',detalleDiario:[{peaje:'B'}],totalEntregado:200,totalIpRev:20,cantidadPlanillas:1,ipRevCompleto:true}]});
leerCertificadosRecaudo_=()=>[];
`,ctx);
const combined=ctx.obtenerResumenCertificacionRecaudo_({peaje:'A + B'});
assert.equal(combined.rows[0].valorTotal,330);assert.equal(combined.rows[0].detalleDiario.length,2);
assert.equal(ctx.obtenerResumenCertificacionRecaudo_({peaje:'A + A'}).ok,false);
assert.equal(ctx.obtenerResumenCertificacionRecaudo_({peaje:'A + C'}).ok,false);
ctx.obtenerContextoUsuario_=()=>({ok:true,sesion:{rol:'ADMIN',peaje:'TODOS'}});
ctx.getPlanillasSheet_=()=>({});
ctx.readAllRows_=()=>[{peaje:'Fragua'},{peaje:'SOPORTE SISTEMA'},{peaje:'SOPORTE SIMA'},{peaje:'Santa Isabel'}];
ctx.listarUsuariosInterno_=()=>[{ROL:'SOPORTE',PEAJE:'SOPORTE SISTEMA'},{ROL:'ADMIN',PEAJE:'Armando'},{ROL:'JEFE',PEAJE:'Jefe de Recaudo'},{ROL:'PEAJE',PEAJE:'Zaragoza'},{ROL:'PEAJE',PEAJE:'SOPORTE SIMA'}];
assert.deepEqual(Array.from(ctx.listarPeajes_({}).peajes),['Fragua','Santa Isabel','Zaragoza']);
ctx.obtenerContextoUsuario_=()=>({ok:true,sesion:{rol:'PEAJE',peaje:'Fragua'}});
assert.deepEqual(Array.from(ctx.listarPeajes_({}).peajes),['Fragua']);
console.log('OK: roles, session, sequence, both stations, and station catalog excludes support and user accounts.');
