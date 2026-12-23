const fs=require('fs'),path=require('path'),http=require('http'),{createRequire}=require('module');
const runtime=createRequire('C:/Users/USUARIO/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/index.js');
const {chromium}=runtime('playwright');
const ExcelJS=require('./certisoft/certisoft/assets/vendor/exceljs.min.js');
const root=path.resolve('certisoft/certisoft'),out=path.resolve('output/manual');fs.mkdirSync(out,{recursive:true});fs.mkdirSync(path.join(out,'capturas'),{recursive:true});
const permisos=['panel','certificados','historial','soporte','usuarios','tarifasFosevi','ingresoTransbank','auditoriaValores','peajesCrear','peajesEditar','peajesEliminar'];
const identity={usuario:'demo.manual',nombre:'Usuario de demostraciÃ³n',rol:'GRAN_ADMIN',peaje:'TODOS',token:'demostracion-local',granAdmin:true,permisos,email:'demostracion@example.com'};
const peajes=[{nombre:'Fragua',concesion:'ConcesiÃ³n de demostraciÃ³n',nit:'900000000-0',cuentaAhorro:'00000000001',activo:true},{nombre:'Zaragoza',concesion:'ConcesiÃ³n de demostraciÃ³n',nit:'900000000-0',cuentaAhorro:'00000000002',activo:true}];
const detalle=[{fechaRecaudo:'2026-12-18',fechaAbono:'2026-12-21',peaje:'Fragua',cuentaAhorro:'00000000001',totalEntregado:1000000,totalIpRev:10000}];
const cert={id:'DEMO-001',peaje:'Fragua',fechaDesde:'2026-12-18',fechaHasta:'2026-12-18',estado:'APROBADO',detalle,totalEntregadoTransbank:1000000,totalIpRevTransbank:10000,totalRecaudoTransbank:1010000,creadoEn:'2026-12-21T12:00:00Z'};
const config={name:'CERTISOFZIMA',version:'3.3.0',description:'GESTIÃ“N DE CERTIFICADOS',logoUrl:'',font:'original',textScale:100,printEnabled:false,updatedAt:'demo'};
function response(q){switch(q.action){case'sesion':return{ok:true,...identity};case'peajes':case'catalogopeajes':return{ok:true,peajes};case'certificadosrecaudo':return{ok:true,rows:[cert]};case'usuarios':return{ok:true,usuarios:[{...identity,habilitado:true,estado:'ACTIVO',peajesCertificados:['Fragua']}],peajes};case'configuracionsistema':case'obtenerconfiguracionsistema':return{ok:true,config};case'tarifasfosevi':return{ok:true,rows:[{anio:2026,valorPorVehiculo:100,actualizadoPor:'demo.manual',actualizadoEn:'2026-12-21T12:00:00Z'}]};case'valoresdiarios':return{ok:true,rows:[],tarifas:[{anio:2026,valorPorVehiculo:100}],peajes};case'auditoriavalores':return{ok:true,rows:[{fecha:'2026-12-21T12:00:00Z',accion:'CERTIFICADO_RECAUDO',usuario:'demo.manual',id:'DEMO-001',detalle:'Certificado de demostraciÃ³n'}]};case'tickets':return{ok:true,tickets:[],rows:[]};default:return{ok:true,config,rows:[],peajes}}}
const server=http.createServer((req,res)=>{const file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));if(!file.startsWith(root+path.sep)){res.writeHead(403);return res.end()}try{res.setHeader('Content-Type',file.endsWith('.html')?'text/html; charset=utf-8':file.endsWith('.js')?'text/javascript; charset=utf-8':file.endsWith('.css')?'text/css; charset=utf-8':'application/octet-stream');res.end(fs.readFileSync(file))}catch{res.writeHead(404);res.end()}});
(async()=>{await new Promise(r=>server.listen(0,'127.0.0.1',r));const browser=await chromium.launch({channel:'chrome',headless:true});try{const context=await browser.newContext({viewport:{width:1440,height:1000},deviceScaleFactor:1});
await context.route('**/*',async route=>{const url=new URL(route.request().url());if(url.hostname==='127.0.0.1')return route.continue();if(url.hostname==='script.google.com'||url.hostname==='script.googleusercontent.com'){let q=Object.fromEntries(url.searchParams);if(route.request().method()==='POST')try{q=JSON.parse(route.request().postData())}catch{}const r=response(q);return route.fulfill({contentType:q.callback?'text/javascript':'application/json',body:q.callback?`${q.callback}(${JSON.stringify(r)});`:JSON.stringify(r)})}return route.fulfill({contentType:'text/javascript',body:url.hostname==='unpkg.com'?'window.lucide={createIcons(){}};':''})});
await context.addInitScript(identity=>{localStorage.setItem('ZIMA360_SESION',JSON.stringify(identity));localStorage.setItem('ZIMA_SESSION_TOKEN',identity.token)},identity);
const page=await context.newPage();const captures=[];async function snap(name){await page.screenshot({path:path.join(out,'capturas',name+'.png'),fullPage:true});captures.push({name,url:page.url()});console.log('Captura '+name)}
for(const [file,name]of [['login','01-ingreso'],['dashboard','02-panel'],['certificacion-recaudo','03-certificado'],['historial-certificados','04-historial'],['usuarios','07-usuarios'],['ajuste-fosevi','09-fosevi'],['ingreso-transbank','10-transbank'],['peajes','11-peajes'],['configuracion-sistema','12-configuracion'],['soporte','13-soporte'],['perfil','14-perfil'],['auditoria-valores','15-auditoria']]){await page.goto(`http://127.0.0.1:${server.address().port}/${file}.html`);await page.waitForTimeout(1000);if(await page.locator('.zima-welcome-close').isVisible())await page.locator('.zima-welcome-close').click();if(file==='certificacion-recaudo'){
 await page.locator('#informePeajeFile').waitFor();await snap(name);
 const files=[];
 for(const [day,cash,fosevi] of [[18,1000000,10000],[19,1200000,12000]]){
  const wb=new ExcelJS.Workbook(),sheet=wb.addWorksheet('RESUMEN_DIARIO');
  sheet.mergeCells('A1:J1');sheet.getCell('A1').value='AUTOPISTAS DEL NORDESTE';
  sheet.mergeCells('A2:J2');sheet.getCell('A2').value='PEAJE FRAGUA - RECAUDO DIARIO';
  sheet.getCell('C3').value='2026-12-'+day;
  sheet.mergeCells('A25:J25');sheet.getCell('A25').value='Total efectivo entregado a la transportadora de valores';sheet.getCell('K25').value=cash;
  sheet.getCell('K5').value='Total';sheet.getCell('B12').value='REV';sheet.getCell('K12').value=fosevi;sheet.getCell('B13').value='Especiales REV';sheet.getCell('K13').value=0;
  sheet.mergeCells('A26:J26');sheet.getCell('A26').value='Fondo de Seguridad Vial';sheet.getCell('K26').value=999;
  files.push({name:'Informe-Fragua-'+day+'-demo.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:Buffer.from(await wb.xlsx.writeBuffer())});
 }
 await page.locator('#informePeajeFile').setInputFiles(files);
 await page.waitForFunction(()=>document.querySelectorAll('#informesCargados tr').length===2);
 for(const input of await page.locator('[data-campo=abono]').all())await input.fill('2026-12-21');
 await page.locator('.archivo-detalle').evaluate(e=>e.open=true);await snap('03a-informes');await page.locator('.archivo-detalle').evaluate(e=>e.open=false);
 const pdfPage=await context.newPage();
 const lines=['CENTRO DE EFECTIVO Fecha: 22/12/2026','INFORME ENTRADAS DIARIAS POR CLIENTE','BANCOLOMBIA S A','AUTOPISTAS DEL NORDESTE SAS','A: 21/12/2026','ENTRADAS Planillas del : 21/12/2026','317800931 PEAJE FRAGUA 0 0 0 0 0 0 0 0 0 0 2.100.000','TOTALES 2.100.000'];
 await pdfPage.setContent('<html><body style="font:11px Arial">'+lines.map(text=>'<p>'+text+'</p>').join('')+'</body></html>');
 const pdfBuffer=await pdfPage.pdf({format:'A4'});await pdfPage.close();
 await page.locator('#verificarPdf').setInputFiles({name:'Transbank-demostracion.pdf',mimeType:'application/pdf',buffer:pdfBuffer});
 await page.waitForFunction(()=>document.querySelector('#verificacionFilas').textContent.includes('FRAGUA'));
 await snap('03b-verificacion');
 await page.locator('#saveBtn').click();await page.locator('[role=alertdialog]').waitFor();await page.locator('.zima-confirm-card').screenshot({path:path.join(out,'capturas','03c-advertencia.png')});captures.push({name:'03c-advertencia',url:page.url()});
 await page.locator('[data-zima-confirm=cancel]').click();continue;
}
await snap(name);if(file==='historial-certificados'){await page.locator('[data-edit-certificate]').click();await snap('05-corregir');await page.locator('dialog [data-close]').first().click();await page.locator('[data-void-id]').click();await snap('06-anular')}
if(file==='usuarios'){await page.locator('#create').click();await snap('08-permisos')}}
fs.writeFileSync(path.join(out,'capturas-manifiesto.json'),JSON.stringify(captures,null,2));
}finally{await browser.close();server.close()}})().catch(e=>{console.error(e);process.exitCode=1;server.close()});

