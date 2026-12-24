const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict'),{createRequire}=require('node:module');
const {chromium}=createRequire('C:/Users/USUARIO/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/index.js')('playwright');
(async()=>{
 const root=path.resolve(__dirname,'../../certisoft'),errors=[];
 const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(root+path.sep)){res.writeHead(403);return res.end()}try{res.setHeader('Content-Type',p.endsWith('.js')?'text/javascript':p.endsWith('.css')?'text/css':p.endsWith('.svg')?'image/svg+xml':p.endsWith('.html')?'text/html':'application/octet-stream');res.end(fs.readFileSync(p))}catch{res.writeHead(404);res.end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({channel:'chrome',headless:true});const page=await browser.newPage({viewport:{width:1440,height:1000}});page.on('pageerror',e=>errors.push(e.message));
  let config={enabled:false,startDate:'2026-12-20',endDate:''},admin=true,saves=0,loginRequests=0;
  await page.addInitScript(()=>{const u={usuario:'admin',nombre:'Administrador',rol:'GRAN_ADMIN',granAdmin:true,token:'anniversary-test',permisos:['usuarios']};localStorage.setItem('ZIMA360_SESION',JSON.stringify(u));sessionStorage.setItem('ZIMA_WELCOME_SEEN_admin_'+u.token.slice(-16),'1')});
  await page.route('**/*',async route=>{
   const request=route.request(),url=new URL(request.url());if(url.hostname==='127.0.0.1')return route.continue();if(url.hostname!=='script.google.com')return route.abort();
   const payload=request.method()==='POST'?JSON.parse(request.postData()):Object.fromEntries(url.searchParams);
   let r={ok:true,usuario:admin?'admin':'jefe',nombre:'Administrador',rol:admin?'GRAN_ADMIN':'JEFE',granAdmin:admin,permisos:admin?['usuarios']:['reportesConfig'],rows:[],usuarios:[],peajes:[],serverNow:Date.now()};
   if(['temaaniversario','configuracionaniversario'].includes(payload.action))r={ok:true,config,serverNow:Date.now()};
   if(payload.action==='guardaraniversario'){config={enabled:payload.enabled,startDate:payload.startDate,endDate:payload.endDate};saves++;r={ok:true,config,serverNow:Date.now(),mensaje:'Guardada'}}
   if(payload.action==='login'){loginRequests++;await new Promise(resolve=>setTimeout(resolve,700));r={ok:false,mensaje:'Credenciales de prueba incorrectas'}}
   const cb=url.searchParams.get('callback');return route.fulfill({contentType:cb?'application/javascript':'application/json',body:cb?cb+'('+JSON.stringify(r)+')':JSON.stringify(r),headers:{'Access-Control-Allow-Origin':'*'}});
  });
  const base='http://127.0.0.1:'+server.address().port;
  await page.goto(base+'/login.html?vista=aniversario');await page.locator('.anniversary-affiliate').first().waitFor();
  assert(await page.locator('html').evaluate(el=>el.classList.contains('anniversary-active')));
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  assert.notEqual(await page.locator('#loginForm .field-icon.bi-person').evaluate(el=>getComputedStyle(el).maskImage),'none','Icons do not require the external font');
  await page.screenshot({path:path.join(__dirname,'login-desktop.png'),fullPage:true,animations:'disabled'});
  await page.locator('#anniversaryPreviewLoading').click();assert(await page.locator('#loginSuccessModal').isVisible());
  await page.screenshot({path:path.join(__dirname,'loading-desktop.png'),fullPage:false,animations:'disabled'});
  await page.keyboard.press('Escape');assert(!await page.locator('#loginSuccessModal').isVisible());
  await page.locator('#usuario').fill('prueba');await page.locator('#password').fill('PasswordDePrueba123');await page.locator('#loginButton').click();
  await page.locator('#loginSuccessModal.open').waitFor();await page.locator('#status').filter({hasText:'Credenciales de prueba incorrectas'}).waitFor();assert(!await page.locator('#loginSuccessModal').isVisible());assert.equal(loginRequests,1);assert.equal(saves,0);
  await page.setViewportSize({width:390,height:844});await page.screenshot({path:path.join(__dirname,'login-mobile.png'),fullPage:true,animations:'disabled'});
  await page.evaluate(()=>scrollTo(0,0));
  await page.waitForFunction(()=>document.querySelector('.anniversary-story .anniversary-wordmark').getBoundingClientRect().top>=document.querySelector('.anniversary-preview-bar').getBoundingClientRect().bottom);
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.locator('#anniversaryPreviewLoading').click();await page.screenshot({path:path.join(__dirname,'loading-mobile.png'),fullPage:false,animations:'disabled'});
  assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
  await page.goto(base+'/login.html');await page.waitForFunction(()=>!document.documentElement.classList.contains('anniversary-active'));
  await page.setViewportSize({width:1440,height:1000});await page.goto(base+'/usuarios.html');await page.locator('#anniversarySettings').waitFor();await page.locator('#anniversarySettings summary').click();await page.locator('#anniversaryStart:enabled').waitFor();
  assert.equal(await page.locator('#anniversaryStart').inputValue(),'2026-12-20');
  assert.equal(await page.locator('#anniversaryEnabled').isChecked(),false);
  await page.locator('#anniversaryEnabled').check();await page.locator('#anniversarySave').click();await page.waitForFunction(()=>document.querySelector('#anniversaryNotice').textContent==='Guardada');assert.equal(saves,1);assert(config.enabled);
  await page.screenshot({path:path.join(__dirname,'admin.png'),fullPage:true,animations:'disabled'});
  admin=false;await page.reload();await page.waitForFunction(()=>document.documentElement.classList.contains('cert-access-ready'));assert.equal(await page.locator('#anniversarySettings').count(),0);
  assert.deepEqual(errors,[]);console.log('OK browser: desktop/mobile login and loading, login error recovery, preview makes no changes, normal theme preserved, admin save and delegated account excluded.');
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
