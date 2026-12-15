const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict'),{createRequire}=require('node:module');
const runtime=createRequire('C:/Users/USUARIO/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/index.js');
const {chromium}=runtime('playwright'),JSZip=runtime('jszip');
(async()=>{
 const input=process.argv[2];if(!input)throw Error('Indica la ruta del Excel de prueba.');
 const source=fs.readFileSync(input),zip=await JSZip.loadAsync(source),xml=await zip.file('xl/worksheets/sheet1.xml').async('string');
 const original=new Map([...xml.matchAll(/<c\b([^>]*?)(?<!\/)>(([\s\S]*?))<\/c>/g)].map(m=>{const address=m[1].match(/\br="([^"]+)"/)[1],value=m[2].match(/<v>([\s\S]*?)<\/v>/);return [address,{raw:value?.[1]??null,formula:/<f[\s>]/.test(m[2])}]}));
 const root=__dirname,server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(root+path.sep)){res.writeHead(403);res.end();return}try{res.setHeader('Content-Type',p.endsWith('.js')?'text/javascript':p.endsWith('.css')?'text/css':p.endsWith('.html')?'text/html':'application/octet-stream');res.end(fs.readFileSync(p))}catch{res.writeHead(404);res.end()}});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
 try{
  browser=await chromium.launch({headless:true,channel:'chrome'});const page=await browser.newPage({viewport:{width:1600,height:1100}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{localStorage.setItem('ZIMA360_SESION',JSON.stringify({usuario:'granadmin',token:'test',granAdmin:true,rol:'GRAN_ADMIN',nombre:'Gran Administrador'}));sessionStorage.setItem('ZIMA_WELCOME_SEEN_granadmin_test','1')});
  const savedReports=[];let dailyUnavailable=false,tollsUnavailable=false;
  await page.route('https://script.google.com/**',async route=>{
   const request=route.request(),payload=request.method()==='POST'?JSON.parse(request.postData()):Object.fromEntries(new URL(request.url()).searchParams);let response={ok:true,usuario:'granadmin',nombre:'Gran Administrador',granAdmin:true,permisos:[]};
   if(payload.action==='informesdiarios')response={ok:true,rows:savedReports.map(r=>r.informe),peajes:[{nombre:'Fragua'}]};
   if(payload.action==='informesdiarios'&&dailyUnavailable)response={ok:false,error:'Consulta de informes no disponible'};
   if(payload.action==='peajes')response=tollsUnavailable?{ok:false,error:'Catálogo temporalmente no disponible'}:{ok:true,peajes:[{nombre:'Fragua'}]};
   if(payload.action==='guardarinforme'){const informe={id:'informe-1',fecha:payload.fecha,peaje:payload.peaje,archivo:payload.archivo,hoja:payload.hoja,estado:'GUARDADO',celdas:payload.detalle.cells.length,creadoPor:'granadmin'};savedReports.push({informe,detalle:payload.detalle});response={ok:true,informe,mensaje:'Informe guardado.'}}
   if(payload.action==='detalleinforme')response={ok:true,...savedReports.find(r=>r.informe.id===payload.id)};
   await route.fulfill({headers:{'Access-Control-Allow-Origin':'*'},contentType:'application/json',body:JSON.stringify(response)});
  });
  const base='http://127.0.0.1:'+server.address().port;await page.goto(base+'/reportes.html');await page.waitForFunction(()=>document.querySelector('#reportFile')&&!document.querySelector('#reportFile').disabled&&window.ReportesExcel,{},{timeout:8000}).catch(async e=>{console.log(await page.locator('body').innerText(),errors);throw e});
  await page.locator('#reportFile').setInputFiles({name:path.basename(input),mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:source});
  await page.waitForFunction(()=>document.querySelector('#reportStatus').textContent.includes('Excel cargado'),{},{timeout:30000});
  const frame=page.frameLocator('#reportFrame');await frame.locator('[data-cell="K25"]').waitFor();
  assert.equal(await frame.locator('[data-cell="K25"]').innerText(),'$ 43.872.200');
  assert.equal(await frame.locator('[data-cell="C3"]').innerText(),'viernes, diciembre 11, 2026');
  assert.equal(await frame.locator('[data-cell="J8"]').innerText(),'0');
  assert.equal(await frame.locator('img').count(),3);
  const parsed=await page.evaluate(async bytes=>{const r=await ReportesExcel.read(new Uint8Array(bytes));return {...r,html:undefined}},Array.from(source));
  for(const cell of parsed.cells){assert.equal(cell.raw,original.get(cell.address).raw,'raw value '+cell.address);assert.equal(Boolean(cell.formula),original.get(cell.address).formula,'formula '+cell.address)}
  assert.equal(parsed.cells.length,217);assert.equal(parsed.formulaCount,50);assert.equal(parsed.missing.length,0);assert.equal(parsed.name,'RESUMEN_DIARIO');assert.deepEqual(parsed.warnings,[]);
  const output=path.resolve(root,'../tmp/reportes');fs.mkdirSync(output,{recursive:true});await page.screenshot({path:path.join(output,'reportes-desktop.png'),fullPage:true,animations:'disabled'});
  assert.equal(await page.locator('#reportDate').inputValue(),'2026-12-11');assert.equal(await page.locator('#reportToll').inputValue(),'Fragua');assert.equal(await page.locator('#printReport').count(),0);
  const viewerBox=await page.locator('.report-viewer').boundingBox();assert(viewerBox.width>1100,'Excel should use the available page width');
  await page.locator('#saveReport').click();await page.locator('#dailyDetail:not([hidden])').waitFor();assert.equal(savedReports.length,1);assert.deepEqual(savedReports[0].detalle.cells,parsed.cells);assert.equal(await page.locator('#dailyCells tr').count(),217);assert.equal(await page.locator('#dailyReports tr').count(),1);
  const organized=await page.locator('#organizedSummary [data-source]').evaluateAll(elements=>elements.map(e=>({address:e.dataset.source,text:e.textContent})));
  const displayed=new Map(organized.map(c=>[c.address,c.text]));for(const cell of parsed.cells)assert.equal(displayed.get(cell.address),cell.text,'organized source cell '+cell.address);
  assert.equal(await page.locator('.summary-metrics article').count(),4);assert.equal(await page.locator('.traffic-summary tbody tr').count(),19);assert(await page.locator('#sourceCellsPanel').isHidden());
  await page.locator('#toggleSourceData').click();assert(await page.locator('#sourceCellsPanel').isVisible());await page.locator('#toggleSourceData').click();
  await page.screenshot({path:path.join(output,'informes-diarios.png'),fullPage:false,animations:'disabled'});await page.locator('#dailyDate').fill('2026-12-12');await page.locator('#dailyDate').dispatchEvent('change');assert.match(await page.locator('#dailyReports').innerText(),/No hay informes/);assert(await page.locator('#dailyDetail').isHidden());await page.locator('#uploadTab').click();
  await page.locator('#reportFile').setInputFiles({name:path.basename(input),mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:source});await page.waitForFunction(()=>document.querySelector('#reportStatus').textContent.includes('ya estaba'));assert.equal(await page.locator('.report-entry').count(),1);
  await page.reload();await frame.locator('[data-cell="K25"]').waitFor();assert.equal(await page.locator('.report-entry').count(),1);
  const download=page.waitForEvent('download');await page.locator('#downloadOriginal').click();const originalDownload=await download;assert.deepEqual(fs.readFileSync(await originalDownload.path()),source);
  zip.file('xl/worksheets/sheet1.xml',xml.replace(/(<c\b[^>]*r="K25"[^>]*>[\s\S]*?)<v>[^<]*<\/v>/,'$1'));
  const noCache=await zip.generateAsync({type:'nodebuffer'});const missing=await page.evaluate(async bytes=>{const r=await ReportesExcel.read(new Uint8Array(bytes));return {missing:r.missing,cell:r.cells.find(c=>c.address==='K25'),warnings:r.warnings}},Array.from(noCache));assert(missing.missing.includes('K25'));assert.equal(missing.cell.text,'Sin resultado guardado');assert(missing.warnings.length);
  await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(output,'reportes-mobile.png'),fullPage:true,animations:'disabled'});assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth));
  await page.setViewportSize({width:1600,height:1100});const sheetHtml=await page.evaluate(()=>document.querySelector('#reportFrame').srcdoc);const print=await browser.newPage({viewport:{width:1123,height:794}});await print.setContent(sheetHtml);await print.emulateMedia({media:'print'});await print.screenshot({path:path.join(output,'reportes-print.png'),fullPage:true,animations:'disabled'});await print.close();
  dailyUnavailable=true;tollsUnavailable=true;await page.reload();await frame.locator('[data-cell="K25"]').waitFor();await page.waitForFunction(()=>document.querySelector('#tollStatus').textContent.includes('temporalmente'));
  assert(await page.locator('#saveReport').isDisabled());tollsUnavailable=false;await page.locator('#reloadTolls').click();await page.waitForFunction(()=>document.querySelector('#tollStatus').textContent.includes('disponibles'));
  assert.equal(await page.locator('#reportToll').inputValue(),'Fragua');assert(await page.locator('#saveReport').isEnabled());assert.match(await page.locator('#dailyStatus').innerText(),/Consulta de informes no disponible/);
  assert.deepEqual(errors,[]);console.log('OK: source data, save flow, daily queries, mobile layout and independent toll loading/retry when report queries fail.');
 }finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve))}
})().catch(e=>{console.error(e);process.exitCode=1});
