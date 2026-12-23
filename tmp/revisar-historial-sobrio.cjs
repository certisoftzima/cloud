const fs=require('node:fs'),path=require('node:path'),{createRequire}=require('node:module');
const runtime=createRequire('C:/Users/USUARIO/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/index.js');
const {chromium}=runtime('playwright');
(async()=>{
 const root=path.resolve('certisoft/certisoft');
 let html=fs.readFileSync(path.join(root,'historial-certificados.html'),'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'');
 html=html.replace(/<link\b[^>]*href="([^"]+\.css)(?:\?[^"]*)?"[^>]*>/g,(_,file)=>'<style>'+fs.readFileSync(path.join(root,file),'utf8')+'</style>');
 html=html.replace('</head>','<style>html body{visibility:visible!important}.sidebar{display:none!important}html body.jefe-menu-limpio .main{margin-left:0!important;width:100%!important}</style></head>');
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:950}});
  await page.setContent(html);
  await page.evaluate(()=>{document.documentElement.classList.add('cert-access-ready');document.body.classList.add('historial-page');document.querySelectorAll('img').forEach(i=>i.remove());});
  await page.addScriptTag({content:fs.readFileSync(path.join(root,'historial-tabla.js'),'utf8')});
  await page.addScriptTag({content:fs.readFileSync(path.join(root,'certificados-historial.js'),'utf8')});
  await page.evaluate(()=>{
   window.$=id=>document.getElementById(id);window.num=Number;window.money=n=>'$ '+n.toLocaleString('es-CO');window.esc=String;
   window.ZimaUI={icon:()=>'<svg viewBox="0 0 24 24"><path d="M3 5h18v2H3zm4 5h10v2H7zm3 5h4v2h-4z"/></svg>'};
   window.ZimaAccess={puede:()=>true};window.imprimirGuardado=id=>{window.printedId=id};window.certificados=Array.from({length:23},(_,i)=>({id:'CR-'+String(i+1).padStart(4,'0'),estado:i===22?'ANULADO':'APROBADO',peaje:i%2?'Zaragoza':'Fragua',fechaDesde:'2026-12-18',fechaHasta:'2026-12-20',totalEntregadoTransbank:158159700,totalIpRevTransbank:8638413,totalRecaudoTransbank:166798113}));pintarHistorial();
  });
  if(await page.locator('.ledger-table tbody tr').count()!==10)throw Error('Paginación inicial');
  await page.getByRole('button',{name:'Página siguiente',exact:true}).click();
  if(!await page.locator('.ledger-table tbody').textContent().then(t=>t.includes('CR-0011')))throw Error('Página siguiente');
  await page.locator('#ledgerSearch').fill('CR-0023');
  if(await page.locator('.ledger-table tbody tr').count()!==1)throw Error('Búsqueda');
  if(await page.locator('[data-void-id]').count()!==0)throw Error('No anular anulados');
  await page.locator('#ledgerSearch').fill('');
  await page.locator('#ledgerFilter').click();
  await page.locator('#ledgerStation').selectOption('Zaragoza');
  if(!await page.locator('#ledgerResults').textContent().then(t=>t.includes('de 11')))throw Error('Filtro peaje');
  await page.locator('#ledgerClear').click();
  await page.locator('#ledgerFilter').click();
  await page.evaluate(()=>{document.querySelector('[data-print-id]').disabled=false});
  await page.locator('[data-print-id]').first().click();
  if(await page.evaluate(()=>window.printedId)!=='CR-0001')throw Error('Acción imprimir');
  const csvDownload=page.waitForEvent('download');await page.locator('#ledgerCsv').click();
  if((await csvDownload).suggestedFilename()!=='Historial-certificados.csv')throw Error('CSV');
  console.log('OK: búsqueda, paginación, filtros, estado anulado, acción imprimir y descarga CSV.');
  await page.evaluate(()=>{
   ZimaUI.busy=()=>{};window.limpiarAviso=()=>{};window.aviso=message=>{window.lastError=message};
   window.historyRequests={};window.apiGet=action=>new Promise(resolve=>{window.historyRequests[action]=resolve});
   window.historyLoad=cargar();
  });
  if(!await page.locator('#ledgerSearch').isVisible())throw Error('Buscador oculto durante la carga');
  if(!await page.locator('#ledgerLoading').isVisible())throw Error('Indicador de carga ausente');
  if(await page.locator('.ledger-table tbody tr').count()!==10)throw Error('Datos eliminados al actualizar');
  await page.evaluate(async()=>{historyRequests.peajes({ok:true,peajes:[]});historyRequests.certificadosrecaudo({ok:false,error:'Error de prueba'});await historyLoad});
  if(await page.locator('.ledger-table tbody tr').count()!==10)throw Error('Datos eliminados ante error');
  if(!await page.locator('#ledgerRefresh').isEnabled())throw Error('Actualizar no se recuperó');
  console.log('OK: tabla y buscador visibles durante la consulta; datos conservados ante error.');
  for(const width of [1440,390]){
   await page.setViewportSize({width,height:950});
   const metrics=await page.evaluate(()=>({width:innerWidth,content:document.documentElement.scrollWidth,tableVisible:!!document.querySelector('.ledger-table')}));
   if(metrics.content>width)throw Error('Desbordamiento horizontal: '+JSON.stringify(metrics));
   await page.screenshot({path:path.resolve('tmp/historial-sobrio-'+width+'.png'),fullPage:true});console.log(JSON.stringify(metrics));
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
