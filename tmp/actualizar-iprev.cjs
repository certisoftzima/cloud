const fs=require('fs');
for(const file of ['certificacion-recaudo.html','certificados-manual.js']){
 const p='certisoft/certisoft/'+file;let s=fs.readFileSync(p,'utf8').replaceAll('FOSEVI','IP/REV');
 s=s.replace('certificados-manual.js?v=20261222-multiple4','certificados-manual.js?v=20261223-rev1');fs.writeFileSync(p,s);
}
const p='manual-documento.cjs';let s=fs.readFileSync(p,'utf8');
s=s.replace('junto con Total efectivo entregado a la transportadora de valores y Fondo de Seguridad Vial.','junto con Total efectivo entregado a la transportadora de valores y los importes de la columna Total de REV y Especiales REV. IP/REV es la suma de REV y Especiales REV; Fondo de Seguridad Vial no se incorpora.');fs.writeFileSync(p,s);
const b='manual-build.cjs';s=fs.readFileSync(b,'utf8');s=s.replace("sheet.mergeCells('A26:J26');sheet.getCell('A26').value='Fondo de Seguridad Vial';sheet.getCell('K26').value=fosevi;","sheet.getCell('K5').value='Total';sheet.getCell('B12').value='REV';sheet.getCell('K12').value=fosevi;sheet.getCell('B13').value='Especiales REV';sheet.getCell('K13').value=0;\n  sheet.mergeCells('A26:J26');sheet.getCell('A26').value='Fondo de Seguridad Vial';sheet.getCell('K26').value=999;");fs.writeFileSync(b,s);
