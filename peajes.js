(async function(){
 'use strict';
 if(!await ZimaAccess.ready)return;
 const $=id=>document.getElementById(id),esc=ZimaUI.escapeHtml,form=$('tollForm');
 let peajes=[],original=null,saving=false;
 const can=operation=>ZimaAccess.puede({crear:'peajesCrear',editar:'peajesEditar',eliminar:'peajesEliminar'}[operation]);
 $('newToll').hidden=!can('crear');
 if(!ZimaAccess.usuario.granAdmin){$('tollBack').href='dashboard.html';$('tollBack').textContent='← Volver al inicio'}
 function render(){
  $('tolls').innerHTML=peajes.map((p,i)=>`<article class="admin-card"><h2>${esc(p.nombre)}</h2><dl class="toll-data"><div class="toll-concession"><dt>Concesi&#243;n</dt><dd>${esc(p.concesion)}</dd></div><div><dt>NIT</dt><dd>${esc(p.nit||'Sin registrar')}</dd></div><div><dt>Cuenta de ahorros</dt><dd>${esc(p.cuentaAhorro)}</dd></div></dl><div class="toll-actions">${can('editar')?`<button class="admin-button secondary" type="button" data-edit="${i}">Corregir datos</button>`:''} ${can('eliminar')?`<button class="admin-button danger" type="button" data-delete="${i}">Eliminar peaje</button>`:''}</div></article>`).join('');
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
   peajes=r.peajes;render();$('tollEditor').hidden=true;$('tollDirectory').hidden=false;$('status').textContent=r.mensaje||'Peajes actualizados.';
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
 $('logout').onclick=()=>ZimaUI.confirmLogout();
 try{await load()}catch(e){$('status').textContent=e.message}
})();
