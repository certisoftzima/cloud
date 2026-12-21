(async function(){
 'use strict';
 const $=id=>document.getElementById(id),esc=ZimaUI.escapeHtml,money=n=>new Intl.NumberFormat('es-CO',{style:'currency',currency:'COP',maximumFractionDigits:0}).format(n);
 const periodo=new URLSearchParams(location.search).get('periodo')||'dia',labels={dia:'Reporte diario',mes:'Reporte mensual',anio:'Reporte anual'};
 document.body.dataset.reportPeriod=periodo;
 let certificados=[],loaded=false,busy=false,consultado='';
 $('title').textContent=labels[periodo]||'Periodo no válido';document.title=$('title').textContent+' · CERTISOFZIMA';
 $('periodLabel').textContent=periodo==='anio'?'Año de recaudo':periodo==='mes'?'Mes de recaudo':'Fecha de recaudo';
 const now=new Date(),year=now.getFullYear(),month=String(now.getMonth()+1).padStart(2,'0'),day=String(now.getDate()).padStart(2,'0');
 $('period').type=periodo==='mes'?'month':periodo==='anio'?'number':'date';
 if(periodo==='anio'){$('period').min='2000';$('period').max='2200';$('period').step='1'}
 $('period').value=periodo==='anio'?year:periodo==='mes'?year+'-'+month:year+'-'+month+'-'+day;
 function feedback(text,error=false){$('status').textContent=text;$('status').classList.toggle('error',error)}
 function clearTotals(){['sumEntregado','sumFosevi','sumTotal'].forEach(id=>$(id).textContent='—');$('totals').replaceChildren();$('dailySheet').hidden=true;$('dailySheet').replaceChildren();$('pdf').disabled=true}
 function draw(){
  if(!loaded||busy)return;
  if(!$('period').value||!$('period').checkValidity()){clearTotals();feedback('Selecciona un periodo válido para consultar.',true);$('rows').innerHTML='<tr><td colspan="6" class="report-empty">Selecciona una fecha, un mes o un año válido.</td></tr>';$('recordCount').textContent='Sin periodo';return}
  const result=ConsolidadoCertificados.resumir(certificados,periodo,$('period').value,$('toll').value);
  $('rows').innerHTML=result.rows.map(r=>`<tr><td>${esc(r.periodo)}</td><td>${esc(r.peaje)}</td><td>${r.certificados.map(esc).join(', ')}</td><td class="numeric">${money(r.entregado)}</td><td class="numeric">${money(r.fosevi)}</td><td class="numeric"><strong>${money(r.total)}</strong></td></tr>`).join('')||'<tr><td colspan="6" class="report-empty">No hay certificados aprobados para este periodo y peaje.</td></tr>';
  const sum=key=>result.rows.reduce((s,r)=>s+r[key],0);$('sumEntregado').textContent=money(sum('entregado'));$('sumFosevi').textContent=money(sum('fosevi'));$('sumTotal').textContent=money(sum('total'));
  $('totals').innerHTML=`<tr><th colspan="3">Total del periodo</th><th>${money(sum('entregado'))}</th><th>${money(sum('fosevi'))}</th><th>${money(sum('total'))}</th></tr>`;
  $('warnings').hidden=!result.sinDetalle.length;$('warnings').textContent=result.sinDetalle.length?'Hay certificados con datos sin fecha o importe válido. Revisa: '+result.sinDetalle.join(', '):'';
  $('issued').textContent='Periodo: '+$('period').value+' · '+($('toll').value||'Todos los peajes autorizados')+' · Actualizado: '+consultado;
  const count=new Set(result.rows.flatMap(r=>r.certificados)).size;$('recordCount').textContent=count+' certificado'+(count===1?'':'s');$('pdf').disabled=false;
  if(periodo==='dia'){$('dailySheet').innerHTML=DiarioPlanilla.render(certificados,$('period').value,$('toll').value,{consultado,usuario:ZimaAccess.usuario?.nombre||ZimaAccess.usuario?.usuario||''});$('dailySheet').hidden=false;}
  feedback(result.rows.length?'Consolidado actualizado con los valores de origen.':'Consulta completada. No hay movimientos para los filtros seleccionados.');
 }
 function applyResponse(r,peajesCatalogo=[]){
  if(!r?.ok)throw Error(r?.error||'No fue posible consultar los certificados.');
  certificados=r.rows||[];loaded=true;consultado=new Date().toLocaleString('es-CO');
  const previous=$('toll').value,options=[...new Set([...peajesCatalogo.map(p=>typeof p==='string'?p:p?.nombre),...certificados.flatMap(c=>(c.detalle||[]).map(d=>d.peaje||c.peaje))].filter(Boolean))].sort((a,b)=>a.localeCompare(b,'es'));
  $('toll').innerHTML='<option value="">Todos los peajes autorizados</option>'+options.map(p=>`<option value="${esc(p)}">${esc(p)}</option>`).join('');$('toll').value=options.includes(previous)?previous:'';
 }
 async function load(initial){
  if(busy)return;busy=true;$('pdf').disabled=true;$('refresh').disabled=true;$('status').classList.add('is-loading');feedback('Consultando certificados…');$('rows').closest('table').setAttribute('aria-busy','true');
  try{
   const [response,catalogo]=await Promise.all([initial?Promise.resolve(initial):ZimaAccess.api('consolidadocertificados',{periodo}),ZimaAccess.api('peajes')]);
   if(!catalogo?.ok)throw Error(catalogo?.error||'No fue posible cargar los peajes autorizados.');
   applyResponse(response,catalogo.peajes||[]);
  }
  catch(e){loaded=false;certificados=[];clearTotals();$('rows').innerHTML='<tr><td colspan="6" class="report-empty">No se pudo completar la consulta. Pulsa Actualizar datos para reintentar.</td></tr>';$('recordCount').textContent='Sin conexión';$('warnings').hidden=true;feedback(e.message,true)}
  finally{busy=false;$('refresh').disabled=false;$('status').classList.remove('is-loading');$('rows').closest('table').setAttribute('aria-busy','false');if(loaded)draw()}
 }
 function movePeriod(direction){
  const value=$('period').value;if(!value||!$('period').checkValidity())return;
  if(periodo==='anio')$('period').value=String(Math.min(2200,Math.max(2000,Number(value)+direction)));
  else{const d=new Date(value+(periodo==='mes'?'-01':'')+'T12:00:00');if(periodo==='mes')d.setMonth(d.getMonth()+direction);else d.setDate(d.getDate()+direction);const date=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');$('period').value=periodo==='mes'?date.slice(0,7):date}
  draw();
 }
 if(!await ZimaAccess.ready)return;
 $('period').onchange=$('toll').onchange=draw;$('previousPeriod').onclick=()=>movePeriod(-1);$('nextPeriod').onclick=()=>movePeriod(1);
 $('refresh').onclick=()=>load();$('pdf').onclick=()=>window.print();$('logout').onclick=()=>ZimaUI.confirmLogout();
 const initial=window.ZimaConsolidadoInicial;delete window.ZimaConsolidadoInicial;await load(initial);
})();
