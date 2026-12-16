(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory(require('./consolidado-core.js'));else root.DiarioPlanilla=factory(root.ConsolidadoCertificados)})(typeof globalThis!=='undefined'?globalThis:this,function(core){
 'use strict';
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const money=v=>new Intl.NumberFormat('es-CO',{style:'currency',currency:'COP',maximumFractionDigits:0}).format(v);
 const date=v=>/^\d{4}-\d{2}-\d{2}$/.test(String(v||'').slice(0,10))?String(v).slice(0,10).split('-').reverse().join('/'):'—';
 function render(certificados,fecha,peaje='',meta={}){
  const summary=core.resumir(certificados,'dia',fecha,peaje),detail=[];
  for(const c of certificados){
   if(String(c.estado).toUpperCase()!=='APROBADO')continue;
   for(const d of c.detalle||[]){
    const toll=d.peaje||c.peaje,day=String(d.fechaRecaudo||'').slice(0,10);
    if(day!==fecha||(peaje&&toll!==peaje))continue;
    const entregado=Number(d.totalEntregado==null?d.totalRecaudo:d.totalEntregado),fosevi=Number(d.totalIpRev||0);
    if(!Number.isFinite(entregado)||!Number.isFinite(fosevi))continue;
    detail.push({id:c.id,peaje:toll,fecha:day,abono:d.fechaAbono||c.fechaAbono,cuenta:d.cuentaAhorro||c.cuentaAhorro,entregado,fosevi,total:entregado+fosevi});
   }
  }
  detail.sort((a,b)=>String(a.peaje).localeCompare(String(b.peaje))||String(a.id).localeCompare(String(b.id)));
  const sum=k=>summary.rows.reduce((s,r)=>s+r[k],0),totals=`<td class="amount">${money(sum('entregado'))}</td><td class="amount">${money(sum('fosevi'))}</td><td class="amount total-value">${money(sum('total'))}</td>`;
  const lines=detail.map(r=>`<tr><td>${date(r.fecha)}</td><td>${esc(r.id)}</td><td>${esc(r.peaje)}</td><td>${esc(r.cuenta||'—')}</td><td>${date(r.abono)}</td><td class="amount">${money(r.entregado)}</td><td class="amount">${money(r.fosevi)}</td><td class="amount total-value">${money(r.total)}</td></tr>`).join('');
  const empty=Array.from({length:5},()=>'<tr class="blank-row">'+Array.from({length:8},()=>'<td>&nbsp;</td>').join('')+'</tr>').join('');
  return `<article class="daily-sheet"><header class="daily-sheet-head"><div class="daily-logo"><img src="img/logo-zima.png" alt="ZIMA Seguridad Ltda."><strong>ZIMA SEGURIDAD LTDA.</strong><span>NIT 900464667-8</span></div><div class="daily-sheet-title"><span>CONTROL DE RECAUDO</span><h2>REPORTE DIARIO DE RECAUDO</h2><p>Desglose de valores y consolidado por peaje</p></div><div class="daily-doc-info"><strong>CERTISOFZIMA</strong><span>Fecha de recaudo</span><b>${date(fecha)}</b><small>Valores en pesos colombianos</small></div></header>
  <div class="daily-identification"><div><span>ESTACIÓN DE RECAUDO</span><strong>${esc(peaje||'Todos los peajes autorizados')}</strong></div><div><span>CERTIFICADOS DE ORIGEN</span><strong>${new Set(detail.map(r=>r.id)).size}</strong></div><div><span>FECHA DE CONSULTA</span><strong>${esc(meta.consultado||'—')}</strong></div></div>
  <section class="daily-block"><h3>01 · DETALLE DE INGRESOS CERTIFICADOS</h3><div class="daily-table-scroll"><table class="daily-sheet-table"><thead><tr><th>Fecha de recaudo</th><th>Certificado</th><th>Peaje</th><th>Cuenta de ahorros</th><th>Fecha de abono</th><th>Entregado a Transbank</th><th>FOSEVI / IPREV</th><th>Total recaudado</th></tr></thead><tbody>${lines||empty}</tbody><tfoot><tr><th colspan="5">TOTAL DE INGRESOS DEL DÍA</th>${totals}</tr></tfoot></table></div>${detail.length?'':'<p class="daily-empty-note">Sin certificados aprobados para la fecha y el peaje seleccionados.</p>'}</section>
  <section class="daily-block"><h3>02 · CONSOLIDADO POR PEAJE</h3><div class="daily-table-scroll"><table class="daily-sheet-table daily-summary"><thead><tr><th>Estación de recaudo</th><th>Certificados</th><th>Entregado a Transbank</th><th>FOSEVI / IPREV</th><th>Total recaudado</th></tr></thead><tbody>${summary.rows.map(r=>`<tr><td>${esc(r.peaje)}</td><td class="center">${r.certificados.length}</td><td class="amount">${money(r.entregado)}</td><td class="amount">${money(r.fosevi)}</td><td class="amount total-value">${money(r.total)}</td></tr>`).join('')||'<tr><td colspan="5" class="center">Sin movimientos certificados</td></tr>'}</tbody><tfoot><tr><th colspan="2">TOTAL GENERAL CONSOLIDADO</th>${totals}</tr></tfoot></table></div></section>
  <div class="daily-grand-total"><span>TOTAL RECAUDADO DEL DÍA</span><strong>${money(sum('total'))}</strong></div>
  ${summary.sinDetalle.length?'<p class="daily-observation">Revisar certificados con detalle incompleto: '+summary.sinDetalle.map(esc).join(', ')+'. Sus datos no válidos no se incluyen en los totales.</p>':''}
  <footer class="daily-sheet-footer"><p><strong>Fuente:</strong> detalle por fecha de recaudo de los certificados aprobados. Los certificados anulados no se incluyen. Total recaudado = entregado a Transbank + FOSEVI/IPREV.</p><div><span>Consultado por: <strong>${esc(meta.usuario||'—')}</strong></span><span>CERTISOFZIMA · Reporte de consulta</span></div></footer></article>`;
 }
 return {render};
});
