const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict'),{createRequire}=require('node:module');
const {chromium}=createRequire('C:/Users/USUARIO/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/index.js')('playwright');
(async()=>{
 const root=path.resolve(__dirname,'../../certisoft');
 const server=http.createServer((req,res)=>{
  const p=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
  if(!p.startsWith(root+path.sep)){res.writeHead(403);return res.end()}
  try{res.setHeader('Content-Type',p.endsWith('.js')?'text/javascript':p.endsWith('.css')?'text/css':p.endsWith('.svg')?'image/svg+xml':p.endsWith('.html')?'text/html':'application/octet-stream');res.end(fs.readFileSync(p))}catch{res.writeHead(404);res.end()}
 });
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({channel:'chrome',headless:true});
  const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   const u={usuario:'admin',nombre:'Administrador',rol:'GRAN_ADMIN',granAdmin:true,token:'test-notifications',permisos:['panel','historial','usuarios']};
   localStorage.setItem('ZIMA360_SESION',JSON.stringify(u));
   sessionStorage.setItem('ZIMA_WELCOME_SEEN_admin_'+u.token.slice(-16),'1');
  });
  let expiry;
  await page.route('**/*',async route=>{
   const url=new URL(route.request().url());if(url.hostname==='127.0.0.1')return route.continue();
   if(url.hostname!=='script.google.com')return route.abort();
   let r={ok:true,usuario:'admin',nombre:'Administrador',rol:'GRAN_ADMIN',granAdmin:true,permisos:['panel','historial','usuarios'],rows:[],usuarios:[],peajes:[]};
   if(url.searchParams.get('action')==='notificaciones'){
    expiry??=Date.now()+4000;
    r={ok:true,serverNow:Date.now(),rows:[{id:'audit-2',title:'Certificado creado',usuario:'Recaudo',peaje:'Fragua',referencia:'CR-001',createdAt:expiry-900000,expiresAt:expiry}]};
   }
   const cb=url.searchParams.get('callback');return route.fulfill({contentType:cb?'application/javascript':'application/json',body:cb?cb+'('+JSON.stringify(r)+')':JSON.stringify(r)});
  });
  const base='http://127.0.0.1:'+server.address().port;
  await page.goto(base+'/dashboard.html');
  await page.waitForFunction(()=>document.querySelector('.zima-notification-count')?.textContent==='1');
  const bell=await page.locator('.zima-notification-bell').boundingBox(),avatar=await page.locator('#avatar').boundingBox();assert(bell.x<avatar.x);
  await page.locator('.zima-notification-bell').click();assert(await page.locator('#zimaNotificationPanel').isVisible());
  assert.notEqual(await page.locator('#zimaNotificationTitle').evaluate(el=>getComputedStyle(el).color),'rgb(255, 255, 255)');
  await page.screenshot({path:path.join(__dirname,'desktop.png')});
  await page.waitForFunction(()=>document.querySelector('.zima-notification-count').hidden,{},{timeout:6000});
  await page.keyboard.press('Escape');assert(!await page.locator('#zimaNotificationPanel').isVisible());
  assert(await page.locator('.zima-notification-bell').evaluate(el=>el===document.activeElement));
  await page.goto(base+'/usuarios.html');await page.locator('.zima-notification-bell').waitFor({state:'visible'});
  await page.setViewportSize({width:390,height:844});await page.locator('.zima-notification-bell').click();
  const box=await page.locator('#zimaNotificationPanel').boundingBox();assert(box.x>=0&&box.x+box.width<=390);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.screenshot({path:path.join(__dirname,'mobile.png')});
  assert.deepEqual(errors,[]);
  console.log('OK browser: profile placement, automatic expiration, Escape, focus restoration, desktop Users and mobile layout.');
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
