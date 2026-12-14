function pintarHistorial(){
 const rows=certificados.filter(c=>c.estado==='APROBADO');
 $('history').innerHTML=rows.length?rows.map(c=>`<div class="manual-history-row"><div><strong>${esc(c.id)}</strong><small>${esc(c.peaje)}</small></div><div>${esc(c.fechaDesde)} a ${esc(c.fechaHasta)}</div><div><small>Entregado</small>${money(c.totalEntregadoTransbank)}</div><div><small>FOSEVI</small>${money(c.totalIpRevTransbank)}</div><div><small>Total certificado</small><strong>${money(c.totalRecaudoTransbank)}</strong></div><div>${ZimaAccess.puede("certificados")?`<a class="small-btn" href="certificacion-recaudo.html?editar=${encodeURIComponent(c.id)}">Editar</a>`:""} <button class="small-btn" data-print-id="${esc(c.id)}">PDF / imprimir</button></div></div>`).join(''):'<div class="empty">Todavía no hay certificados aprobados para los peajes asignados.</div>';
 document.querySelectorAll('[data-print-id]').forEach(b=>b.addEventListener('click',()=>imprimirGuardado(b.dataset.printId)));
}
async function cargar(){
 ZimaUI.busy('refreshBtn',true,'Consultando historial…');limpiarAviso();
 $('history').innerHTML='<div class="cert-load-state"><span class="zima-spinner" aria-hidden="true"></span><span>Consultando historial de certificados…</span></div>';
 try{const config=await apiGet('peajes');if(config.ok)window.ZimaPeajesCatalogo=config.peajes||[];const r=await apiGet('certificadosrecaudo',{soloCertificados:'true'});if(!r.ok)throw Error(r.error||'No se pudo cargar el historial.');certificados=r.rows||[];pintarHistorial()}catch(e){aviso(e.message,true);$('history').innerHTML='<div class="cert-load-state cert-load-error">No se pudo consultar el historial.</div>'}finally{ZimaUI.busy('refreshBtn',false)}
}
document.addEventListener('zima:ready',()=>{
 if(!SESSION.token){location.replace('login.html');return}if(!autorizado()){aviso('No tienes permiso para consultar certificados.',true);return}
 document.body.classList.add('jefe-certificados','jefe-menu-limpio');
 $('userName').textContent=SESSION.name;$('officeName').textContent=SESSION.office||'Administración central';$('refreshBtn').addEventListener('click',cargar);cargar();
});
