const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
for(const file of fs.readdirSync(__dirname).filter(f=>f.endsWith('.html'))){
 const html=fs.readFileSync(__dirname+'/'+file,'utf8');
 for(const match of html.matchAll(/src="(zima-ui\.js[^"]*)"/g))assert.equal(match[1],'zima-ui.js?v=20261222-api-impresion3',file);
}
for(const file of ['certificacion-recaudo.html','historial-certificados.html']){
 const html=fs.readFileSync(__dirname+'/'+file,'utf8');
 assert(html.includes('const API_URL=ZimaUI.apiUrl;'),file+' debe usar el servidor del login');
 assert(html.includes('const RAW=ZimaUI.getSupportSession(),SESSION='),file+' debe usar la misma sesión');
 for(const match of html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g))new vm.Script(match[1]);
}
console.log('OK: conexión, sesión y versión del cliente compartidas entre ingreso e historial.');
