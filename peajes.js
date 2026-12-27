async function iniciarPeajesAdmin(root,onSaved){
 'use strict';
 if(!await ZimaAccess.ready)return;
 const $=id=>root.getElementById(id),esc=ZimaUI.escapeHtml,form=$('tollForm');
 let peajes=[],original=null,saving=false;
 const can=operation=>ZimaAccess.puede({crear:'peajesCrear',editar:'peajesEditar',eliminar:'peajesEliminar'}[operation]);
 $('newToll').hidden=!can('crear');
 if(!ZimaAccess.usuario.granAdmin&&$('tollBack')){$('tollBack').href='dashboard.html';$('tollBack').textContent='← Volver al inicio'}
 const icon='<svg viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10h26L26 5H6L3 10Zm4 0v16m18-16v16M4 26h24M11 26V13h10v13M11 20h10M16 13v7M5 7.5h22"/></svg>';
 function render(){
  $('tollCount').textContent=peajes.length;
  $('tolls').innerHTML=peajes.map((p,i)=>`
   <details class="toll-card">
    <summary>
     <span class="toll-icon">${icon}</span>
     <span class="toll-caption"><strong>${esc(p.nombre)}</strong><span>${esc(p.concesion||'Concesión sin registrar')}</span></span>
     <svg class="toll-chevron" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4"/></svg>
    </summary>
    <dl class="toll-data">
     <div><dt>NIT</dt><dd>${esc(p.nit||'Sin registrar')}</dd></div>
     <div><dt>Cuenta de ahorros</dt><dd>${esc(p.cuentaAhorro||'Sin registrar')}</dd></div>
    </dl>
    <div class="toll-actions">
     ${can('editar')?`<button class="admin-button secondary" type="button" data-edit="${i}">Corregir datos</button>`:''}
     ${can('eliminar')?`<button class="admin-button danger" type="button" data-delete="${i}">Eliminar peaje</button>`:''}
    </div>
   </details>`).join('')||'<p class="toll-empty">Aún no hay peajes registrados.</p>';
 }
 async function load(){
  const r=await ZimaAccess.api('catalogopeajes');if(!r.ok)throw Error(r.error||'No se pudo consultar los peajes.');
  peajes=r.peajes||[];render();
 }
 function edit(p){
  original=p||null;form.reset();
  for(const key of ['nombre','concesion','nit','cuentaAhorro'])form.elements.namedItem(key).value=p?.[key]||'';
  $('editorTitle').textContent=p?'Corregir datos: '+p.nombre:'Ingresar peaje';$('tollDirectory').hidden=true;$('tollEditor').hidden=false;form.elements.namedItem('nombre').focus();
 }
 async function write(payload){
  if(saving)return;saving=true;$('saveToll').disabled=true;$('status').textContent='Guardando…';
  try{
   const r=await ZimaAccess.api('gestionarpeaje',payload,true);if(!r.ok)throw Error(r.error||'No se pudo guardar.');
   peajes=r.peajes;render();onSaved?.();$('tollEditor').hidden=true;$('tollDirectory').hidden=false;$('status').textContent=r.mensaje||'Peajes actualizados.';
  }catch(e){$('status').textContent=e.message}finally{saving=false;$('saveToll').disabled=false}
 }
 $('newToll').onclick=()=>{if(!saving&&can('crear'))edit(null)};
 $('cancelToll').onclick=()=>{if(!saving){$('tollEditor').hidden=true;$('tollDirectory').hidden=false}};
 $('refreshTolls').onclick=()=>{if(!saving)load().catch(e=>$('status').textContent=e.message)};
 $('tolls').addEventListener('click',e=>{
  if(saving)return;const button=e.target.closest('button');if(!button)return;
  if(button.dataset.edit!==undefined&&can('editar'))edit(peajes[Number(button.dataset.edit)]);
  if(button.dataset.delete!==undefined&&can('eliminar')){
   const p=peajes[Number(button.dataset.delete)];
   if(confirm('¿Eliminar el peaje '+p.nombre+' del catálogo? Los certificados guardados se conservarán.'))write({operacion:'eliminar',nombreOriginal:p.nombre,original:p});
  }
 });
 form.onsubmit=e=>{
  e.preventDefault();if(saving||!can(original?'editar':'crear'))return;
  const peaje=Object.fromEntries(['nombre','concesion','nit','cuentaAhorro'].map(key=>[key,form.elements.namedItem(key).value.trim()]));
  write({operacion:original?'editar':'crear',nombreOriginal:original?.nombre||'',original,peaje});
 };
 if(root===document)$('logout').onclick=()=>ZimaUI.confirmLogout();
 try{await load()}catch(e){$('status').textContent=e.message}
}
if(!document.currentScript?.hasAttribute('data-inline'))iniciarPeajesAdmin(document);
