const fs=require('fs'),path=require('path'),vm=require('vm'),{createRequire}=require('module');
const {chromium}=createRequire('C:/Users/USUARIO/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/index.js')('playwright');
(async()=>{
const root=path.resolve('certisoft/certisoft');
const plantilla=require(path.join(root,'certificados-plantilla.js'));
const ctx=vm.createContext({ZimaPlantillaCertificado:{orderedDays:c=>c.detalle,metadata:c=>({concesion:c.concesion,nit:c.nit})},ZimaCertificados:require(path.join(root,'certificados-core.js')),pintarHistorial(){},htmlCertificado(){},esc:v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),money:v=>'$ '+Number(v).toLocaleString('es-CO'),document:{addEventListener(){}}});ctx.window=ctx;
let source=fs.readFileSync(path.join(root,'certificados-exportar.js'),'utf8');
source=source.replace("'RECAUDO','FOSEVI','VALOR TOTAL'","'RECAUDO TOTAL','IP/REV','EFECTIVO'")
.replace('${money(d.totalEntregado)}</td><td>${money(d.totalIpRev)}</td><td>${money(d.totalEntregado+d.totalIpRev)}','${money(d.totalEntregado+d.totalIpRev)}</td><td>${money(d.totalIpRev)}</td><td>${money(d.totalEntregado)}')
.replace("${money(total('totalEntregado'))}</td><td>${money(total('totalIpRev'))}</td><td>${money(total('totalEntregado')+total('totalIpRev'))}","${money(total('totalEntregado')+total('totalIpRev'))}</td><td>${money(total('totalIpRev'))}</td><td>${money(total('totalEntregado'))}");
vm.runInContext(source,ctx);
const row=(peaje,cuentaAhorro,totalEntregado,totalIpRev)=>({peaje,cuentaAhorro,fechaRecaudo:'2026-12-01',fechaAbono:'2026-12-02',totalEntregado,totalIpRev});
const certs=[{concesion:'AUTOPISTA DEL NORDESTE S.A.S.',nit:'900793991-0',detalle:[row('FRAGUA','69000005276',8000000,2000000),row('ZARAGOZA','69000005276',9000000,3000000)]},{concesion:'AUTOPISTA R\u00cdO MAGDALENA S.A.S.',nit:'Pendiente de confirmar',detalle:[row('SANTA ISABEL','Por confirmar',9500000,1500000)]}];
const logo='data:image/png;base64,'+fs.readFileSync(path.join(root,'assets/templates/logo-certificado.png')).toString('base64');
const html=certs.map(c=>'<section class="sample">'+ctx.htmlCertificado({...c,id:'BORRADOR - VALORES DE EJEMPLO'}).replace('assets/templates/logo-certificado.png',logo).replace('PEAJE SANTA ISABEL','PEAJE SANTA<br>ISABEL')+'</section>').join('');
const css=fs.readFileSync(path.join(root,'certificados.css'),'utf8')+fs.readFileSync(path.join(root,'certificados-presentacion.css'),'utf8');
const browser=await chromium.launch({channel:'chrome',headless:true});try{const page=await browser.newPage({viewport:{width:674,height:970},deviceScaleFactor:1.5});await page.emulateMedia({media:'print'});await page.setContent('<!doctype html><meta charset="utf-8"><style>'+css+'\nhtml,body{margin:0;padding:0}.sample{break-after:page}.sample:last-child{break-after:auto}.print-document{display:block!important}.cert-template table{width:100%;border-collapse:collapse}</style><main class="print-document">'+html+'</main>');await page.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(i=>i.decode())));await page.pdf({path:'output/pdf/borrador-certificado-formato-original.pdf',preferCSSPageSize:true,printBackground:true});for(let i=0;i<2;i++)await page.locator('.sample').nth(i).screenshot({path:`tmp/borrador-original-${i+1}.png`});console.log('PDF original generado: 2 concesiones');}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});

