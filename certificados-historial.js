function pintarHistorial(){
 const rows=certificados.filter(c=>['APROBADO','ANULADO'].includes(String(c.estado||'').toUpperCase()));
 const active=rows.filter(c=>String(c.estado).toUpperCase()==='APROBADO');
 $('ledgerCount').textContent=active.length;
 $('ledgerDelivered').textContent=money(active.reduce((sum,c)=>sum+num(c.totalEntregadoTransbank),0));
 $('ledgerTotal').textContent=money(active.reduce((sum,c)=>sum+num(c.totalRecaudoTransbank),0));
 $('history').innerHTML=rows.length?rows.map(c=>{const anulado=String(c.estado).toUpperCase()==='ANULADO';return `<div class="manual-history-row${anulado?' is-void':''}"><div><strong>${esc(c.id)}</strong><small>${esc(c.peaje)}</small>${anulado?'<span class="void-badge">ANULADO</span>':''}</div><div>${esc(c.fechaDesde)} a ${esc(c.fechaHasta)}</div><div><small>Entregado</small>${money(c.totalEntregadoTransbank)}</div><div><small>FOSEVI</small>${money(c.totalIpRevTransbank)}</div><div><small>${anulado?'Importe excluido':'Total certificado'}</small><strong>${money(c.totalRecaudoTransbank)}</strong></div><div>${!anulado&&ZimaAccess.puede('certificados')?`<a class="small-btn" href="certificacion-recaudo.html?editar=${encodeURIComponent(c.id)}">Editar</a> <button class="small-btn danger" data-void-id="${esc(c.id)}">Anular</button>`:''} <button class="small-btn" data-print-id="${esc(c.id)}" disabled>Imprimir certificado</button></div></div>`}).join(''):'<div class="empty">Todavía no hay certificados para los peajes asignados.</div>';
 document.querySelectorAll('[data-print-id]').forEach(b=>b.addEventListener('click',()=>imprimirGuardado(b.dataset.printId)));
 document.querySelectorAll('[data-void-id]').forEach(b=>b.addEventListener('click',()=>anular(b.dataset.voidId,b)));
}
async function anular(id,button){
 const motivo=prompt('Motivo de anulación (opcional):');if(motivo===null)return;
 if(!confirm('¿Anular el certificado '+id+'? Se conservará en el historial, pero dejará de sumar en los informes.'))return;
 button.disabled=true;
 try{const result=await apiPost('anularcertificadorecaudo',{certificadoId:id,motivo:motivo.trim()});if(!result.ok)throw Error(result.error||'No se pudo anular el certificado.');aviso('Certificado '+id+' anulado. Se conserva el registro y queda excluido de los totales.',false);await cargar()}catch(e){aviso(e.message,true);button.disabled=false}
}
async function cargar(){
 ZimaUI.busy('refreshBtn',true,'Consultando historial…');limpiarAviso();
 $('history').innerHTML='<div class="cert-load-state"><span class="zima-spinner" aria-hidden="true"></span><span>Consultando historial de certificados…</span></div>';
 try{const config=await apiGet('peajes');if(config.ok)window.ZimaPeajesCatalogo=config.peajes||[];const r=await apiGet('certificadosrecaudo',{soloCertificados:'true'});if(!r.ok)throw Error(r.error||'No se pudo cargar el historial.');certificados=r.rows||[];pintarHistorial()}catch(e){aviso(e.message,true);$('history').innerHTML='<div class="cert-load-state cert-load-error">No se pudo consultar el historial.</div>'}finally{ZimaUI.busy('refreshBtn',false)}
}
document.addEventListener('zima:ready',()=>{
 if(!SESSION.token){location.replace('login.html');return}if(!autorizado()){aviso('No tienes permiso para consultar certificados.',true);return}
 document.body.classList.add('jefe-certificados','jefe-menu-limpio','historial-page');
 $('userName').textContent=SESSION.name;
 const foto=RAW.foto||RAW.FOTO||RAW.photo||ZimaUI.getSupportSession().foto||'';
 const iniciales=SESSION.name.trim().split(/\s+/).slice(0,2).map(parte=>parte[0]||'').join('').toUpperCase()||'ZU';
 ZimaUI.renderAvatar($('avatar'),foto,iniciales);
 const avatarImg=$('avatar').querySelector('img');if(avatarImg)avatarImg.addEventListener('error',()=>ZimaUI.renderAvatar($('avatar'),'',iniciales),{once:true});
 const logout=document.querySelector('.zima-logout-button');if(logout)logout.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 17l5-5-5-5M15 12H3m9-8h6a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-6"/></svg>';
 $('officeName').textContent=SESSION.office||'Administración central';$('refreshBtn').addEventListener('click',cargar);cargar();
});
