const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const backend=fs.readFileSync(__dirname+'/code.gs','utf8');
let enabled=false,permission=true,session=true,audits=0;
const ctx={obtenerContextoUsuario_:()=>session?{ok:true,sesion:{usuario:'jefe'}}:{ok:false,error:'Sin sesión'},leerConfiguracionSistema_:()=>({printEnabled:enabled}),tienePermiso_:()=>permission,listarCertificadosRecaudo_:()=>({ok:true,rows:[{id:'CERT-1',estado:'APROBADO'},{id:'CERT-2',estado:'ANULADO'}]}),registrarAuditoria_:()=>audits++};
vm.createContext(ctx);vm.runInContext(backend.slice(backend.indexOf('function autorizarImpresionCertificado_')),ctx);
const authorize=id=>ctx.autorizarImpresionCertificado_({certificadoId:id});
assert.equal(authorize('CERT-1').ok,false);assert.equal(audits,0);
enabled=true;permission=false;assert.equal(authorize('CERT-1').ok,false);
permission=true;assert.equal(authorize('CERT-2').ok,false);assert.equal(authorize('OTRO-PEAJE').ok,false);
assert.equal(authorize('CERT-1').certificado.id,'CERT-1');assert.equal(audits,1);
enabled=false;assert.equal(authorize('CERT-1').ok,false);session=false;assert.equal(authorize('CERT-1').error,'Sin sesión');
for(const file of ['certificados-impresion.js','certificados-manual.js','certificados-historial.js','certificados-exportar.js','configuracion-sistema.js'])new vm.Script(fs.readFileSync(__dirname+'/'+file,'utf8'));
assert(backend.includes('printEnabled:false'));
assert.match(backend,/const writes=\[[^\]]*'autorizarimpresioncertificado'/);
const settings=fs.readFileSync(__dirname+'/configuracion-sistema.js','utf8');assert(settings.includes('printEnabled:form.elements.printEnabled.checked'));assert(settings.includes('form.elements.printEnabled.checked=c.printEnabled===true'));
for(const file of ['historial-certificados.html','certificacion-recaudo.html']){
 const html=fs.readFileSync(__dirname+'/'+file,'utf8');assert(html.includes('certificados-impresion.js'));assert(html.includes('recaudo-bancario.css'));assert(!html.includes('Descargar Excel</button>'));
}
console.log('Impresión bloqueada por defecto; habilitación global, revocación, permisos y certificados vigentes comprobados.');
const presentation=fs.readFileSync(__dirname+'/certificados-presentacion.css','utf8');
assert(!/@media\s+print\s*\{/.test(presentation),'La presentación de la aplicación no debe rediseñar el certificado impreso');
const exportSource=fs.readFileSync(__dirname+'/certificados-exportar.js','utf8');
assert(!exportSource.includes('Responsable de Certificación'),'Conservar el cargo de la firma original');
assert(exportSource.includes('Jefe de Recaudo.<br><strong>Zima Seguridad Ltda.</strong>'));
