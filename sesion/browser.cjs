const fs=require('node:fs'),http=require('node:http'),path=require('node:path'),assert=require('node:assert/strict'),{createRequire}=require('node:module');
const {chromium}=createRequire('C:/Users/USUARIO/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/index.js')('playwright');
(async()=>{
 const root=path.resolve(__dirname,'../../certisoft');
 const server=http.createServer((req,res)=>{const p=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);if(!p.startsWith(root+path.sep)){res.writeHead(403);return res.end()}try{res.setHeader('Content-Type',p.endsWith('.js')?'text/javascript':p.endsWith('.css')?'text/css':p.endsWith('.svg')?'image/svg+xml':p.endsWith('.html')?'text/html':'application/octet-stream');res.end(fs.readFileSync(p))}catch{res.writeHead(404);res.end()}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
 try{
  browser=await chromium.launch({channel:'chrome',headless:true});const page=await browser.newPage({viewport:{width:1440,height:1000}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{
   const actualNow=Date.now;window.__sessionTestOffset=0;Date.now=()=>actualNow()+window.__sessionTestOffset;
   const u={usuario:'admin',nombre:'Administrador',rol:'GRAN_ADMIN',granAdmin:true,token:'session-test',permisos:['panel']};localStorage.setItem('ZIMA360_SESION',JSON.stringify(u));sessionStorage.setItem('ZIMA_WELCOME_SEEN_admin_'+u.token.slice(-16),'1');
  });
  let temporaryFailure=false,sessionReads=0;
  await page.route('**/*',async route=>{
   const request=route.request(),url=new URL(request.url());if(url.hostname==='127.0.0.1')return route.continue();if(url.hostname!=='script.google.com')return route.abort();
   const payload=request.method()==='POST'?JSON.parse(request.postData()):Object.fromEntries(url.searchParams);
   let r={ok:true,usuario:'admin',nombre:'Administrador',rol:'GRAN_ADMIN',granAdmin:true,permisos:['panel'],rows:[],serverNow:Date.now()};
   if(payload.action==='sesion'){sessionReads++;if(temporaryFailure)r={ok:false,error:'Servidor temporalmente ocupado'}}
   if(payload.action==='temaaniversario')r={ok:true,config:{enabled:false,startDate:'2026-12-20',endDate:''},serverNow:Date.now()};
   const cb=url.searchParams.get('callback');return route.fulfill({contentType:cb?'application/javascript':'application/json',body:cb?cb+'('+JSON.stringify(r)+')':JSON.stringify(r)});
  });
  const base='http://127.0.0.1:'+server.address().port;await page.goto(base+'/dashboard.html');await page.waitForFunction(()=>document.documentElement.classList.contains('cert-access-ready'));
  for(let i=0;i<7;i++){
   await page.evaluate(()=>window.__sessionTestOffset+=60000);await page.mouse.move(400+i*7,300+i*3);
   await page.waitForFunction(()=>Date.now()-Number(localStorage.getItem('ZIMA_ACTIVITY_session-test'))<5000);
  }
  assert(page.url().endsWith('/dashboard.html'));assert(sessionReads>=5,'Active mouse movement keeps the server session validated');
  temporaryFailure=true;await page.evaluate(()=>window.__sessionTestOffset+=46000);await page.mouse.move(540,340);
  await page.locator('.zima-session-notice').filter({hasText:'No pudimos verificar'}).waitFor();assert(page.url().endsWith('/dashboard.html'));
  temporaryFailure=false;await page.evaluate(()=>window.__sessionTestOffset+=46000);await page.mouse.move(550,350);await page.waitForFunction(()=>document.querySelector('.zima-session-notice').hidden);
  await page.evaluate(()=>window.__sessionTestOffset+=270000);await page.locator('.zima-session-notice').filter({hasText:'inactividad'}).waitFor();
  await page.screenshot({path:path.join(__dirname,'aviso-inactividad.png'),animations:'disabled'});
  await page.getByRole('button',{name:'Seguir trabajando'}).click();await page.waitForFunction(()=>document.querySelector('.zima-session-notice').hidden);assert(page.url().endsWith('/dashboard.html'));
  await page.evaluate(()=>window.__sessionTestOffset+=300100);await page.waitForURL('**/login.html');assert(await page.locator('#status').innerText().then(text=>text.includes('5 minutos')));
  assert.deepEqual(errors,[]);console.log('OK browser: more than five simulated minutes working, heartbeat, temporary failure recovery, idle warning, continue button and explained expiration.');
 }finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
})().catch(e=>{console.error(e);process.exitCode=1});
