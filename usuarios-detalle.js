(async function(){
 'use strict';
 if(!await ZimaAccess.ready)return;
 const modules={
  'peajes.html':root=>iniciarPeajesAdmin(root,()=>document.getElementById('refresh').click()),
  'ajuste-fosevi.html':root=>iniciarValoresAdmin(root,'tarifas'),
  'ingreso-transbank.html':root=>iniciarValoresAdmin(root,'diario'),
  'auditoria-valores.html':root=>iniciarValoresAdmin(root,'auditoria'),
  'configuracion-sistema.html':root=>Promise.all([iniciarSistemaAdmin(root,()=>document.querySelector('#adminPrintSettings [data-retry]')?.click()),iniciarMantenimientoAdmin(root)])
 };
 document.querySelectorAll('[data-config-permission] a, #overview a.row-link').forEach(link=>{
  const file=link.getAttribute('href');
  const permission=link.closest('tr').dataset.configPermission||'peajes';
  const template=document.getElementById('inline-'+file.replace(/\.html$/,''));
  if(!template||!modules[file]||!ZimaAccess.puede(permission))return;
  const button=document.createElement('button');
  button.type='button';button.className='row-link';button.textContent=link.textContent;
  button.setAttribute('aria-label',link.getAttribute('aria-label')||link.textContent);
  button.setAttribute('aria-haspopup','dialog');
  link.replaceWith(button);
  button.addEventListener('click',async()=>{
   const dialog=document.createElement('dialog');
   dialog.className='settings-dialog';
   dialog.setAttribute('aria-labelledby','settingsHeading');
   dialog.innerHTML='<header class="detail-heading"><h2 id="settingsHeading"></h2><form method="dialog"><button type="submit" autofocus>Cerrar <span aria-hidden="true">×</span></button></form></header><div class="detail-scroll"><p role="status">Cargando datos…</p><div class="detail-content"></div></div>';
   const status=dialog.querySelector('[role="status"]');
   dialog.querySelector('h2').textContent=button.closest('tr').querySelector('th').textContent.trim();
   const root=dialog.querySelector('.detail-content').attachShadow({mode:'open'});
   root.append(template.content.cloneNode(true));
   root.host.inert=true;
   dialog.addEventListener('close',()=>dialog.remove(),{once:true});
   document.querySelector('.accounts').append(dialog);
   dialog.showModal();
   try{
    await modules[file](root);
    status.hidden=true;
   }catch(error){
    status.textContent=error.message||'No fue posible cargar los datos. Cierra y vuelve a abrir para reintentar.';
   }finally{root.host.inert=false}
  });
 });
})();
