const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
for(const file of [path.resolve(__dirname,'../../code.gs'),path.join(__dirname,'code.gs')]){
 const ctx=vm.createContext({console});
 vm.runInContext(fs.readFileSync(file,'utf8'),ctx);
 let audits=0;
 ctx.obtenerContextoUsuario_=data=>(data?.token||data?.sessionToken||data?.sesion)==='sesion-valida'?{ok:true,sesion:{usuario:'jefe'}}:{ok:false,error:'La sesión ha expirado. Inicie sesión nuevamente.'};
 ctx.leerConfiguracionSistema_=()=>({printEnabled:true});
 ctx.tienePermiso_=()=>true;
 ctx.peajesPermitidosUsuario_=()=>['FRAGUA'];
 ctx.leerCertificadosRecaudo_=()=>[
  {ID:'CR-0001',PEAJE:'Fragua',ESTADO:'APROBADO',DETALLE_JSON:'[]'},
  {ID:'CR-0002',PEAJE:'Fragua',ESTADO:'ANULADO',DETALLE_JSON:'[]'},
  {ID:'CR-0003',PEAJE:'Zaragoza',ESTADO:'APROBADO',DETALLE_JSON:'[]'}
 ];
 ctx.registrarAuditoria_=()=>audits++;
 for(const key of ['token','sessionToken','sesion']){
  const result=ctx.autorizarImpresionCertificado_({certificadoId:'CR-0001',[key]:'sesion-valida'});
  assert.equal(result.ok,true,file+': '+key);
  assert.equal(result.certificado.id,'CR-0001');
 }
 assert.equal(ctx.autorizarImpresionCertificado_({certificadoId:'CR-0001',token:'invalida'}).ok,false);
 for(const id of ['CR-0002','CR-0003','inexistente'])assert.equal(ctx.autorizarImpresionCertificado_({certificadoId:id,token:'sesion-valida'}).ok,false);
 assert.equal(audits,3);
 console.log('OK: autorización y consulta real de certificados con sesión en '+path.relative(process.cwd(),file));
}
