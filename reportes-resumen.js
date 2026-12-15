/* Presentación de celdas guardadas. No calcula ni modifica importes. */
(function(){
 'use strict';
 function render(informe,detalle){
  const esc=ReportesExcel.escape,cells=new Map(detalle.cells.map(c=>[c.address,c])),used=new Set();
  const text=address=>cells.get(address)?.text||'';
  function value(address){used.add(address);const c=cells.get(address);return c?'<span data-source="'+esc(address)+'" title="'+esc(informe.hoja+'!'+address)+'">'+esc(c.text)+'</span>':''}
  const familiar=['I','II','III','IV','V','VI','VII'].every((v,i)=>text(String.fromCharCode(67+i)+'5')===v)&&text('J5')&&text('K5')&&text('B2').includes('PEAJE');
  function grid(items){
   const rows=new Map();for(const cell of items){const m=/^([A-Z]+)(\d+)$/.exec(cell.address);if(!m)continue;const row=Number(m[2]);if(!rows.has(row))rows.set(row,[]);rows.get(row).push(cell)}
   const columns=[...new Set(items.map(c=>c.address.replace(/\d/g,'')))].sort((a,b)=>a.length-b.length||a.localeCompare(b));
   return '<div class="summary-table-scroll"><table class="summary-grid"><thead><tr>'+columns.map(c=>'<th>'+esc(c)+'</th>').join('')+'</tr></thead><tbody>'+[...rows].sort((a,b)=>a[0]-b[0]).map(([row])=>'<tr>'+columns.map(col=>'<td>'+value(col+row)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
  }
  if(!familiar)return '<section class="organized-summary"><header class="summary-document-header"><p class="eyebrow">INFORME GUARDADO</p><h3>'+esc(informe.peaje)+'</h3><p>'+esc(informe.fecha)+' · '+esc(informe.hoja)+'</p></header>'+grid(detalle.cells)+'</section>';
  let html='<section class="organized-summary"><header class="summary-document-header"><p class="eyebrow">'+value('B1')+'</p><h3>'+value('B2')+'</h3><p>'+value('B3')+' <strong>'+value('C3')+'</strong></p></header>';
  html+='<div class="summary-metrics">'+[['A25','K25'],['B20','K20'],['B21','J21'],['H26','K26']].map(([label,amount])=>'<article><p>'+value(label)+'</p><strong>'+value(amount)+'</strong></article>').join('')+'</div>';
  html+='<section class="summary-block"><div class="summary-block-heading"><h4>Detalle de tráfico y recaudo</h4><span>Valores del Excel original</span></div><div class="summary-table-scroll"><table class="traffic-summary"><thead><tr>'+Array.from({length:11},(_,i)=>'<th>'+value(String.fromCharCode(65+i)+'5')+'</th>').join('')+'</tr></thead><tbody>';
  for(let row=6;row<=24;row++){
   html+='<tr class="'+(row>=19&&row<=21?'summary-total-row':'')+'">';
   for(let col=1;col<=11;col++)html+='<td'+(col>=3?' class="summary-number"':'')+'>'+value(String.fromCharCode(64+col)+row)+'</td>';
   html+='</tr>';
  }
  html+='</tbody></table></div></section><div class="summary-bottom"><section class="summary-block"><div class="summary-block-heading"><h4>'+value('A27')+'</h4></div><table class="rate-summary"><thead><tr><th>Categoría</th><th>Tarifa</th></tr></thead><tbody>';
  for(let row=28;row<=36;row++)html+='<tr><td>'+value('A'+row)+'</td><td class="summary-number">'+value('B'+row)+'</td></tr>';
  html+='</tbody></table></section><section class="summary-block summary-notes"><div class="summary-block-heading"><h4>Observaciones y responsables</h4></div><div class="summary-notes-content">'+value('D29')+'</div><div class="summary-signatures">'+[['D35','D36'],['G35','G36'],['J35','J36']].map(([name,label])=>'<div><strong>'+value(name)+'</strong><p>'+value(label)+'</p></div>').join('')+'</div></section></div>';
  const remaining=detalle.cells.filter(c=>!used.has(c.address));
  if(remaining.length)html+='<section class="summary-block"><div class="summary-block-heading"><h4>Otros datos de la hoja</h4></div>'+grid(remaining)+'</section>';
  if(detalle.warnings?.length)html+='<div class="summary-source-warnings"><strong>Avisos del archivo</strong><ul>'+detalle.warnings.map(w=>'<li>'+esc(w)+'</li>').join('')+'</ul></div>';
  return html+'</section>';
 }
 window.ReportesResumen={render};
})();
