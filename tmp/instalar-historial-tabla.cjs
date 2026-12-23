const fs=require('fs'),p='certisoft/certisoft/';
let js=fs.readFileSync(p+'certificados-historial.js','utf8');
const start=js.indexOf(" $('history').innerHTML=rows.length?"),end=js.indexOf('\n}',start);
if(start<0||end<0)throw Error('Render no encontrado');
js=js.slice(0,start)+' ZimaHistorialTabla.render(certificados);'+js.slice(end);
fs.writeFileSync(p+'certificados-historial.js',js);
let html=fs.readFileSync(p+'historial-certificados.html','utf8');
html=html.replace('<script src="certificados-historial.js?v=20261220-dialogos1"></script>','<script src="historial-tabla.js?v=20261222-tabla1"></script><script src="certificados-historial.js?v=20261222-tabla1"></script>').replace('historial-sobrio.css?v=20261222-sobrio1','historial-sobrio.css?v=20261222-tabla1');
fs.writeFileSync(p+'historial-certificados.html',html);
