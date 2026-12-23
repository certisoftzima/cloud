const fs=require('fs');
for(const name of ['certificados-exportar.js','certificados-excel.js']){
 const file='certisoft/certisoft/'+name;let s=fs.readFileSync(file,'utf8');
 const replacements=[
 ["'RECAUDO','FOSEVI','VALOR TOTAL'","'RECAUDO TOTAL','IP/REV','EFECTIVO'"],
 ['${money(d.totalEntregado)}</td><td>${money(d.totalIpRev)}</td><td>${money(d.totalEntregado+d.totalIpRev)}','${money(d.totalEntregado+d.totalIpRev)}</td><td>${money(d.totalIpRev)}</td><td>${money(d.totalEntregado)}'],
 ["${money(total('totalEntregado'))}</td><td>${money(total('totalIpRev'))}</td><td>${money(total('totalEntregado')+total('totalIpRev'))}","${money(total('totalEntregado')+total('totalIpRev'))}</td><td>${money(total('totalIpRev'))}</td><td>${money(total('totalEntregado'))}"]];
 for(const [before,after] of replacements){if(!s.includes(before))throw Error('No se encontró el fragmento en '+name);s=s.replace(before,after)}
 fs.writeFileSync(file,s);
}
for(const name of ['certificacion-recaudo.html','historial-certificados.html']){
 const file='certisoft/certisoft/'+name;let s=fs.readFileSync(file,'utf8');
 s=s.replaceAll('certificados-plantilla.js?v=20261222-formato-original1','certificados-plantilla.js?v=20261222-formato-unificado1').replaceAll('certificados-exportar.js?v=20261222-formato-original2','certificados-exportar.js?v=20261222-formato-unificado1');fs.writeFileSync(file,s);
}
