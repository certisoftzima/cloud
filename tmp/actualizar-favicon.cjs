const fs=require('fs');
const root='certisoft/certisoft';
const icon='<link rel="icon" type="image/png" href="assets/templates/logo-certificado.png?v=20261223-zima1">';
let count=0;
for(const file of fs.readdirSync(root).filter(f=>f.endsWith('.html'))){
 const p=root+'/'+file,s=fs.readFileSync(p,'utf8');
 if(!/<head(?:\s[^>]*)?>/i.test(s))continue;
 const next=s.replace(/<link\b[^>]*\brel=["'](?:shortcut\s+)?icon["'][^>]*>/gi,'').replace(/<head(?:\s[^>]*)?>/i,match=>match+'\n'+icon);
 if(next!==s){fs.writeFileSync(p,next);count++;}
}
if(!fs.existsSync(root+'/assets/templates/logo-certificado.png'))throw Error('Falta logo');
console.log('Favicon actualizado en '+count+' páginas.');
