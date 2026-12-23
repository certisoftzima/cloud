const fs=require('node:fs'),path=require('node:path'),{createRequire}=require('node:module');
const runtime=createRequire('C:/Users/USUARIO/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/index.js');
const {chromium}=runtime('playwright');
(async()=>{
 const root=path.resolve('certisoft/certisoft');
 let html=fs.readFileSync(path.join(root,'certificacion-recaudo.html'),'utf8').replace(/<script\b[^>]*>[\s\S]*?<\/script>/g,'');
 html=html.replace(/<link\b[^>]*href="([^"]+\.css)(?:\?[^"]*)?"[^>]*>/g,(_,file)=>'<style>'+fs.readFileSync(path.join(root,file),'utf8')+'</style>');
 html=html.replace('</head>','<style>html body{visibility:visible!important}.sidebar{display:none!important}.main{margin-left:0!important;width:100%!important}</style></head>');
 const browser=await chromium.launch({channel:'chrome',headless:true});
 try{
  const page=await browser.newPage({viewport:{width:1440,height:1000}});await page.setContent(html);
  await page.evaluate(()=>{document.documentElement.classList.add('cert-access-ready');document.body.classList.add('banking-recaudo','cert-workspace');document.querySelectorAll('img').forEach(i=>i.remove());document.querySelector('#iprevDetalle').innerHTML=Array.from({length:3},(_,i)=>'<tr><td>2026-12-'+(18+i)+'</td><td>Fragua</td><td>69000005276</td><td><input type="date" value="2026-12-21" aria-label="Fecha de abono"></td><td><input value="49183200" aria-label="Entregado"></td><td><input value="2689239" aria-label="FOSEVI"></td><td>$ 51.872.439</td></tr>').join('')});
  for(const width of [1440,390]){await page.setViewportSize({width,height:1000});const view=await page.evaluate(()=>({width:innerWidth,content:document.documentElement.scrollWidth,title:document.querySelector('h1').textContent,background:getComputedStyle(document.querySelector('.hero')).backgroundColor}));if(view.content>width)throw Error('Desbordamiento: '+JSON.stringify(view));await page.screenshot({path:path.resolve('tmp/emision-sobria-'+width+'.png'),fullPage:true});console.log(JSON.stringify(view));}
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
