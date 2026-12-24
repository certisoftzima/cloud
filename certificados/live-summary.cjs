const fs=require('node:fs');const file='zima360-main/code.gs';let s=fs.readFileSync(file,'utf8');
const a=s.indexOf('    if (group.aprobado) {',s.indexOf('function obtenerResumenCertificacionIndividual_'));
const b=s.indexOf('    return group;',a);
if(a<0||b<0)throw Error('Snapshot block not found');
s=s.slice(0,a)+'    // The filter always displays current planillas. Approved copies remain in the history.\n'+s.slice(b);
const c=s.indexOf("    combinado.detalleDiario=JSON.parse(cert.DETALLE_JSON || '[]');");
const d=s.indexOf('\n  }',c);
if(c<0||d<0)throw Error('Combined snapshot not found');
s=s.slice(0,c)+s.slice(d);fs.writeFileSync(file,s);
