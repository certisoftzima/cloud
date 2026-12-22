const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),{createRequire}=require('node:module');
const runtime=createRequire('C:/Users/USUARIO/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/index.js');
const {chromium}=runtime('playwright');
(async()=>{
 const root=path.resolve('certisoft/certisoft'),output=path.resolve('output/certificado-diseno.png');
 const ctx=vm.createContext({ZimaPlantillaCertificado:require(path.join(root,'certificados-plantilla.js')),ZimaCertificados:require(path.join(root,'certificados-core.js')),pintarHistorial(){},htmlCertificado(){},esc:v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),money:v=>'$ '+Number(v).toLocaleString('es-CO'),document:{addEventListener(){}}});ctx.window=ctx;
 vm.runInContext(fs.readFileSync(path.join(root,'certificados-exportar.js'),'utf8'),ctx);
 const cert={id:'VISTA PREVIA',estado:'APROBADO',peaje:'Fragua',detalle:[{fechaRecaudo:'2026-12-18',fechaAbono:'2026-12-21',peaje:'Fragua',cuentaAhorro:'69000005276',totalEntregado:49183200,totalIpRev:2689239}]};
 let html=ctx.htmlCertificado(cert);html=html.replace('assets/templates/logo-certificado.png','data:image/png;base64,'+fs.readFileSync(path.join(root,'assets/templates/logo-certificado.png')).toString('base64'));
 const css=fs.readFileSync(path.join(root,'certificados.css'),'utf8')+'\n'+fs.readFileSync(path.join(root,'certificados-presentacion.css'),'utf8');
 const browser=await chromium.launch({headless:true,channel:'chrome'});
 try{const page=await browser.newPage({viewport:{width:900,height:1180},deviceScaleFactor:1.5});await page.emulateMedia({media:'print'});await page.setContent('<!doctype html><html><head><meta charset="utf-8"><style>'+css+'\nhtml,body{margin:0;padding:0}body>.print-document{padding:36px!important;width:900px!important;box-sizing:border-box}.cert-template table{width:100%;border-collapse:collapse}.cert-template{box-sizing:border-box}</style></head><body><main class="print-document">'+html+'</main></body></html>');await page.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(img=>img.decode())));fs.mkdirSync(path.dirname(output),{recursive:true});await page.locator('.print-document').screenshot({path:output});console.log(output)}finally{await browser.close()}
})().catch(e=>{console.error(e.message);process.exitCode=1});
