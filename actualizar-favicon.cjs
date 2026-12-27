const fs=require('node:fs');
const path=require('node:path');
let count=0;
for(const dir of ['', 'certisoft/certisoft']){
 const root=path.join(__dirname,dir);
 if(!fs.existsSync(root))continue;
 const icon=size=>(dir?'../../':'')+'certisof-cf-'+size+'.png';
 for(const size of [32,180,192,512]){
  const bytes=fs.readFileSync(path.join(root,icon(size)));
  if(bytes.readUInt32BE(16)!==size||bytes.readUInt32BE(20)!==size)throw Error('Tamaño incorrecto para '+icon(size));
 }
 const links='<link rel="icon" type="image/png" sizes="32x32" href="'+icon(32)+'">\n<link rel="apple-touch-icon" sizes="180x180" href="'+icon(180)+'">';
 for(const file of fs.readdirSync(root).filter(f=>f.endsWith('.html'))){
  const p=path.join(root,file),s=fs.readFileSync(p,'utf8');
  const clean=s.replace(/<link\b[^>]*\brel=["'](?:(?:shortcut\s+)?icon|apple-touch-icon)["'][^>]*>\s*/gi,'');
  const next=clean.replace(/<meta\s+charset=[^>]+>\s*/i,m=>m.trimEnd()+'\n'+links+'\n');
  if(!next.includes(links))throw Error('Falta meta charset en '+file);
  if(next!==s){fs.writeFileSync(p,next);count++}
 }
 const manifestPath=path.join(root,'manifest.webmanifest');
 const manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'));
 manifest.icons=[192,512].map(size=>({src:icon(size),sizes:size+'x'+size,type:'image/png',purpose:'any'}));
 fs.writeFileSync(manifestPath,JSON.stringify(manifest,null,2)+'\n');
 const sw=path.join(root,'service-worker.js');
 const shell=['./login.html','./manifest.webmanifest',...[32,180,192,512].map(icon)];
 const content=fs.readFileSync(sw,'utf8').replace(/^const APP_SHELL = .*$/m,'const APP_SHELL = '+JSON.stringify(shell)+';');
 fs.writeFileSync(sw,content);
}
console.log('Favicon actualizado en '+count+' páginas.');
