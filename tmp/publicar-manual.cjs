const fs=require('fs');
const dir='certisoft/certisoft';
fs.mkdirSync(dir+'/assets/manual',{recursive:true});
fs.copyFileSync('output/manual/Manual-de-uso-CERTISOFZIMA.pdf',dir+'/assets/manual/Manual-de-uso-CERTISOFZIMA.pdf');
let html=fs.readFileSync('output/manual/Manual-de-uso-CERTISOFZIMA.html','utf8');
html=html.replace('<button onclick="print()">','<p><a href="assets/manual/Manual-de-uso-CERTISOFZIMA.pdf" download>Descargar manual en PDF</a></p><button onclick="print()">');
fs.writeFileSync(dir+'/manual-usuario.html',html);
html=html.replace(/<\/body>/i,'<script src="mantenimiento-sistema.js?v=20261223-control1"></script></body>');
if(!html.includes('mantenimiento-sistema.js'))html=html.replace(/<\/html>/i,'<script src="mantenimiento-sistema.js?v=20261223-control1"></script></html>');
fs.writeFileSync(dir+'/manual-usuario.html',html);
for(const file of fs.readdirSync(dir).filter(f=>f.endsWith('.html')&&f!=='manual-usuario.html')){
 const p=dir+'/'+file,s=fs.readFileSync(p,'utf8');
 const next=s.replace(/certificados-accesos.js\?v=[^"']+/g,'certificados-accesos.js?v=20261223-manual2');
 if(next!==s)fs.writeFileSync(p,next);
}
