(function(){
 'use strict';
 const state={query:'',peaje:'',estado:'',page:1,size:10,filters:false,loading:false};
 function setLoading(loading){
  state.loading=loading;
  $('history').setAttribute('aria-busy',String(loading));
  let status=$('ledgerLoading');
  if(!status){status=document.createElement('div');status.id='ledgerLoading';status.className='ledger-loading';status.setAttribute('role','status');$('history').querySelector('.ledger-table-wrap')?.before(status)}
  status.hidden=!loading;
  status.textContent=loading?'Consultando certificados…':'';
  const refresh=$('ledgerRefresh');if(refresh){refresh.disabled=loading;refresh.textContent=loading?'Actualizando…':'Actualizar'}
 }
 const normalize=v=>String(v??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 function filtered(records){return records.filter(c=>['APROBADO','ANULADO'].includes(c.estado)).filter(c=>(!state.query||normalize([c.id,c.peaje,c.fechaDesde,c.fechaHasta,c.creadoPorNombre].join(' ')).includes(normalize(state.query)))&&(!state.peaje||c.peaje===state.peaje)&&(!state.estado||c.estado===state.estado));}
 function render(records){
  const rows=filtered(records),pages=Math.max(1,Math.ceil(rows.length/state.size));state.page=Math.min(state.page,pages);
  const start=(state.page-1)*state.size,visible=rows.slice(start,start+state.size),stations=[...new Set(records.map(c=>c.peaje).filter(Boolean))].sort();
  const focus=document.activeElement?.id,position=document.activeElement?.selectionStart;
  $('history').innerHTML=`<div class="ledger-toolbar"><div><h2>Historial de certificados</h2><p>Consulta y gestión de certificados de recaudo</p></div><button type="button" id="ledgerFilter" class="ledger-filter" aria-label="Mostrar filtros" aria-expanded="${state.filters}">${ZimaUI.icon('funnel')}</button></div>
   <div class="ledger-tools"><button type="button" class="small-btn ledger-export" id="ledgerCsv">Exportar CSV</button><a class="small-btn" href="certificacion-recaudo.html">Generar certificado</a><button type="button" class="small-btn" id="ledgerRefresh">Actualizar</button><label class="ledger-search"><span class="sr-only">Buscar certificados</span><input id="ledgerSearch" type="search" placeholder="Buscar por consecutivo, peaje o fecha" value="${esc(state.query)}"></label></div>
   <div class="ledger-filters" ${state.filters?'':'hidden'}><label>Peaje<select id="ledgerStation"><option value="">Todos los peajes</option>${stations.map(p=>`<option ${state.peaje===p?'selected':''} value="${esc(p)}">${esc(p)}</option>`).join('')}</select></label><label>Estado<select id="ledgerState"><option value="">Todos los estados</option><option value="APROBADO" ${state.estado==='APROBADO'?'selected':''}>Aprobado</option><option value="ANULADO" ${state.estado==='ANULADO'?'selected':''}>Anulado</option></select></label><button class="small-btn" type="button" id="ledgerClear">Limpiar filtros</button></div>
   <div class="ledger-table-wrap" role="region" aria-label="Certificados guardados" tabindex="0"><table class="ledger-table"><thead><tr>${['Consecutivo','Peaje','Desde','Hasta','Entregado','FOSEVI','Valor total','Estado','Acciones'].map(t=>`<th scope="col">${t}</th>`).join('')}</tr></thead><tbody>${visible.length?visible.map(c=>`<tr><td><strong>${esc(c.id)}</strong></td><td>${esc(c.peaje)}</td><td>${esc(c.fechaDesde)}</td><td>${esc(c.fechaHasta)}</td><td class="ledger-money">${money(c.totalEntregadoTransbank)}</td><td class="ledger-money">${money(c.totalIpRevTransbank)}</td><td class="ledger-money"><strong>${money(c.totalRecaudoTransbank)}</strong></td><td><span class="ledger-status ${c.estado==='ANULADO'?'void':''}">${c.estado==='ANULADO'?'Anulado':'Aprobado'}</span></td><td class="ledger-actions">${c.estado!=='ANULADO'&&ZimaAccess.puede('certificados')?`<button type="button" class="small-btn" data-edit-certificate="${esc(c.id)}">Editar</button><button type="button" class="small-btn danger" data-void-id="${esc(c.id)}">Anular</button>`:''}${ZimaAccess.usuario?.granAdmin?`<button type="button" class="small-btn danger permanent-delete" data-delete-certificate="${esc(c.id)}">Eliminar</button>`:''}<button type="button" class="small-btn" data-print-id="${esc(c.id)}" disabled>Imprimir PDF</button></td></tr>`).join(''):`<tr><td colspan="9" class="empty">${records.length?'No hay certificados que coincidan con la búsqueda.':'Todavía no hay certificados guardados.'}</td></tr>`}</tbody></table></div>
   <div class="ledger-pagination"><span id="ledgerResults" role="status">${rows.length?start+1:0}-${Math.min(start+state.size,rows.length)} de ${rows.length}</span><label>Registros por página <select id="ledgerSize">${[10,25,50].map(n=>`<option ${n===state.size?'selected':''}>${n}</option>`).join('')}</select></label>${[['first','Primera página','«'],['prev','Página anterior','‹'],['next','Página siguiente','›'],['last','Última página','»']].map(([id,label,text])=>`<button type="button" class="ledger-page" data-page="${id}" aria-label="${label}" ${(id==='first'||id==='prev'?state.page===1:state.page===pages)?'disabled':''}>${text}</button>`).join('')}</div>`;
  $('ledgerSearch').oninput=e=>{state.query=e.target.value;state.page=1;pintarHistorial()};
  $('ledgerFilter').onclick=()=>{state.filters=!state.filters;pintarHistorial();$('ledgerFilter').focus()};
  for(const [id,key]of [['ledgerStation','peaje'],['ledgerState','estado'],['ledgerSize','size']])$(id).onchange=e=>{state[key]=key==='size'?Number(e.target.value):e.target.value;state.page=1;pintarHistorial()};
  $('ledgerClear').onclick=()=>{Object.assign(state,{query:'',peaje:'',estado:'',page:1});pintarHistorial()};
  $('ledgerRefresh').onclick=()=>cargar();
  document.querySelectorAll('[data-page]').forEach(b=>b.onclick=()=>{state.page=({first:1,prev:state.page-1,next:state.page+1,last:pages})[b.dataset.page];pintarHistorial()});
  $('ledgerCsv').disabled=!rows.length;$('ledgerCsv').onclick=()=>{
   const cell=v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"';
   const csv=[['Consecutivo','Peaje','Desde','Hasta','Entregado','FOSEVI','Total','Estado'],...rows.map(c=>[c.id,c.peaje,c.fechaDesde,c.fechaHasta,c.totalEntregadoTransbank,c.totalIpRevTransbank,c.totalRecaudoTransbank,c.estado])].map(r=>r.map(cell).join(';')).join('\r\n');
   const url=URL.createObjectURL(new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download='Historial-certificados.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
  };
  document.querySelectorAll('[data-print-id]').forEach(b=>b.onclick=()=>imprimirGuardado(b.dataset.printId));
  document.querySelectorAll('[data-void-id]').forEach(b=>b.onclick=()=>anular(b.dataset.voidId,b));
  document.querySelectorAll('[data-delete-certificate]').forEach(b=>b.onclick=()=>window.ZimaCertDialog.eliminar(b.dataset.deleteCertificate));
  setLoading(state.loading);
  if(focus&&$(focus)){ $(focus).focus();if(typeof position==='number'&&$(focus).type==='search')$(focus).setSelectionRange(position,position); }
 }
 window.ZimaHistorialTabla={render,state,filtered,setLoading};
})();
