(function(root){
 'use strict';
 function resumir(certificados,periodo,seleccion,peaje=''){
  const grupos=new Map(),sinDetalle=[];
  for(const c of certificados){
   if(String(c.estado).toUpperCase()!=='APROBADO')continue;
   if(!Array.isArray(c.detalle)||!c.detalle.length){sinDetalle.push(c.id);continue}
   for(const d of c.detalle){
    const fecha=String(d.fechaRecaudo||'').slice(0,10),toll=d.peaje||c.peaje;
    if(!/^\d{4}-\d{2}-\d{2}$/.test(fecha)){sinDetalle.push(c.id);continue}
    if(peaje&&toll!==peaje)continue;
    const key=fecha.slice(0,periodo==='dia'?10:periodo==='mes'?7:4);
    if(seleccion&&key!==seleccion)continue;
    const entregado=Number(d.totalEntregado==null?d.totalRecaudo:d.totalEntregado),fosevi=Number(d.totalIpRev||0);
    if(!Number.isFinite(entregado)||!Number.isFinite(fosevi)){sinDetalle.push(c.id);continue}
    const groupKey=key+'|'+toll;
    if(!grupos.has(groupKey))grupos.set(groupKey,{periodo:key,peaje:toll,entregado:0,fosevi:0,total:0,certificados:new Set()});
    const g=grupos.get(groupKey);g.entregado+=entregado;g.fosevi+=fosevi;g.total+=entregado+fosevi;g.certificados.add(c.id);
   }
  }
  return {rows:[...grupos.values()].sort((a,b)=>(a.periodo+'|'+a.peaje).localeCompare(b.periodo+'|'+b.peaje)).map(g=>({...g,certificados:[...g.certificados]})),sinDetalle:[...new Set(sinDetalle)]};
 }
 const api={resumir};if(typeof module!=='undefined')module.exports=api;else root.ConsolidadoCertificados=api;
})(typeof window==='undefined'?globalThis:window);
