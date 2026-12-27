(async function(){
 'use strict';
 const loading=document.getElementById('accountLoading');
 // La API valida el token y el rol en cada consulta. La sesión local solo anticipa la lectura.
 let initialRequest=ZimaAccess.usuario?.granAdmin===true
  ?ZimaAccess.api('usuarios').catch(error=>({ok:false,error:error.message}))
  :null;
 if(!await ZimaAccess.ready){
  loading.hidden=true;
  return;
 }
 document.querySelectorAll('[data-config-permission]').forEach(row=>{
  row.hidden=!ZimaAccess.puede(row.dataset.configPermission);
  const heading=row.querySelector('strong'),icon=document.createElement('span');
  icon.innerHTML=ZimaUI.icon({peajes:'signpost-split',sistemaConfig:'gear',tarifasFosevi:'cash-stack',ingresoTransbank:'cash-stack',auditoriaValores:'journal-check'}[row.dataset.configPermission]);
  heading?.prepend(icon);
 });
 const admin=ZimaAccess.usuario.granAdmin===true;
 document.getElementById('logout').onclick=()=>ZimaUI.confirmLogout();
 function setupTabs(container,preferred){
  const tabs=[...container.children].filter(tab=>{
   const panel=document.getElementById(tab.getAttribute('aria-controls'));
   const allowed=panel.id==='configuration'||admin||Boolean(panel.querySelector('[data-config-permission]:not([hidden])'));
   tab.hidden=!allowed;
   panel.setAttribute('role','tabpanel');
   panel.setAttribute('aria-labelledby',tab.id);
   return allowed;
  });
  function select(current){
   if(document.querySelector('.account-workspace.expanded'))expand(false);
   for(const tab of tabs){
    const selected=tab===current;
    tab.setAttribute('aria-selected',String(selected));
    tab.tabIndex=selected?0:-1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden=!selected;
   }
  }
  tabs.forEach((tab,i)=>{
   tab.onclick=()=>select(tab);
   tab.onkeydown=e=>{
    const target={ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1}[e.key];
    if(target==null)return;
    e.preventDefault();select(tabs[target]);tabs[target].focus();
   };
  });
  select(tabs.find(tab=>tab.id==='tab-'+preferred)||tabs[0]);
 }
 setupTabs(document.querySelector('.account-tabs'),'configuration');
 setupTabs(document.querySelector('.account-tabs.secondary'),'userAdministration');
 loading.hidden=true;
 document.querySelector('.account-workspace').hidden=false;
 if(!admin){initialRequest=null;return}
 const $=id=>document.getElementById(id),esc=ZimaUI.escapeHtml,labels={informesAuto:'Informes automáticos',peajesCrear:'Crear peajes',peajesEditar:'Corregir peajes',peajesEliminar:'Eliminar peajes',panel:'Panel',certificados:'Certificados',historial:'Historial',soporte:'Soporte',tarifasFosevi:'Ajuste FOSEVI',ingresoTransbank:'Ingreso Transbank',auditoriaValores:'Auditoría de valores'};
 const roles={JEFE:'Jefe de Recaudo',COORDINADOR_RECAUDO:'Coordinador de Recaudo',GRAN_ADMIN:'Gran Administrador',SOPORTE:'Soporte'};
 let users=[],peajes=[],editing=false,saving=false;

 let page=1;
 function filtered(){
  const query=$('userSearch').value.trim().toLocaleLowerCase('es'),role=$('roleFilter').value,access=$('accessFilter').value;
  return users.map((u,i)=>({u,i})).filter(({u})=>
   (!query||[u.NOMBRE,u.USUARIO].some(v=>String(v||'').toLocaleLowerCase('es').includes(query)))&&
   (!role||(u.granAdmin?'GRAN_ADMIN':u.ROL)===role)&&(!access||Boolean(u.habilitado)===(access==='enabled')));
 }
 function fields(u){
  return [u.USUARIO,u.NOMBRE||u.USUARIO,u.granAdmin?'Gran Administrador':roles[u.ROL]||u.ROL,
   u.habilitado?'Habilitado':'Sin acceso',u.granAdmin?'Todos':(u.peajesCertificados||[]).join(', ')||'Sin asignar',
   u.granAdmin?'Acceso completo':(u.permisos||[]).map(key=>labels[key]||key).join(', ')||'Sin espacios asignados'];
 }
 function renderUsers(){
  const shown=filtered(),size=Number($('pageSize').value),pages=Math.max(1,Math.ceil(shown.length/size));
  page=Math.max(1,Math.min(page,pages));
  const start=(page-1)*size;
  $('resultsCount').textContent=shown.length?(start+1)+'–'+Math.min(start+size,shown.length)+' de '+shown.length+' cuentas':'0 cuentas';
  $('previous').disabled=page===1;$('next').disabled=page===pages;
  $('pageNumber').textContent=page+' / '+pages;
  $('exportUsers').disabled=!shown.length;
  $('users').innerHTML=shown.slice(start,start+size).map(({u,i})=>{
   const [username,name,role,state,tolls,permissions]=fields(u).map(esc);
   const action=u.granAdmin?'<span class="fixed-account">Protegida</span>':'<button type="button" data-edit="'+i+'" aria-label="Editar permisos de '+username+'">Editar</button>';
   return '<tr><td>'+action+'</td><td><div class="account-login"><span class="user-avatar" data-user-avatar="'+i+'" aria-hidden="true"></span>'+username+'</div></td>'+
    '<td>'+name+'</td><td>'+role+'</td><td><span class="badge '+(u.habilitado?'on':'')+'">'+state+'</span></td><td>'+tolls+'</td><td>'+permissions+'</td></tr>';
  }).join('')||'<tr><td colspan="7" class="users-empty">'+(users.length?'No hay cuentas que coincidan con los filtros.':'Aún no hay usuarios registrados.')+'</td></tr>';
  $('users').querySelectorAll('[data-user-avatar]').forEach(avatar=>{const u=users[Number(avatar.dataset.userAvatar)];ZimaUI.renderAvatar(avatar,u?.FOTO||u?.foto||'')});
 }
 function resetPage(){page=1;renderUsers()}
 $('previous').onclick=()=>{page--;renderUsers()};
 $('next').onclick=()=>{page++;renderUsers()};
 $('pageSize').onchange=resetPage;
 $('exportUsers').onclick=()=>{
  const quote=value=>{
   let text=String(value??'');
   if(/^\s*[=+@-]/.test(text))text="'"+text;
   return '"'+text.replace(/"/g,'""')+'"';
  };
  const rows=[['Usuario','Nombre','Perfil','Estado','Peajes','Permisos'],...filtered().map(({u})=>fields(u))];
  const csv=rows.map(row=>row.map(quote).join(';')).join('\r\n');
  const link=document.createElement('a');
  link.href=URL.createObjectURL(new Blob(['\uFEFF',csv],{type:'text/csv;charset=utf-8'}));
  link.download='usuarios-y-permisos.csv';link.click();
  setTimeout(()=>URL.revokeObjectURL(link.href),1000);
 };
 function expand(active){
  document.querySelector('.account-workspace').classList.toggle('expanded',active);
  $('expandUsers').setAttribute('aria-pressed',String(active));
  $('expandUsers').querySelector('span').textContent=active?'Restaurar':'Expandir';
  const sidebar=document.querySelector('.sidebar');
  sidebar.inert=active||sidebar.getAttribute('aria-hidden')==='true';
 }
 $('expandUsers').onclick=()=>expand($('expandUsers').getAttribute('aria-pressed')!=='true');
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!document.querySelector('dialog[open]')&&document.querySelector('.account-workspace.expanded'))expand(false)});
 function updateRoleHelp(){
  const admin=$('role').value==='GRAN_ADMIN';
  $('roleHelp').textContent=admin?'El Gran Administrador tiene acceso completo y puede gestionar usuarios y permisos.':'Este perfil solo puede ingresar a los espacios que selecciones. El cargo no concede permisos adicionales.';
  document.querySelectorAll('[name=permission],[data-user-toll]').forEach(input=>input.disabled=admin);
  $('enabled').disabled=admin;if(admin)$('enabled').checked=true;
 }
 document.querySelectorAll('[data-show-users]').forEach(button=>{
  button.onclick=()=>{
   $('userSearch').value='';
   $('roleFilter').value='';
   $('accessFilter').value=button.dataset.showUsers;
   $('tab-userAdministration').click();
   $('tab-configuration').click();
   resetPage();
   $('userSearch').focus();
  };
 });
 $('refreshSummary').onclick=load;
 $('userSearch').addEventListener('input',resetPage);
 $('roleFilter').addEventListener('change',resetPage);
 $('accessFilter').addEventListener('change',resetPage);
 const auto=document.querySelector('[value="informesAuto"]'),cert=document.querySelector('[value="certificados"]');
 auto.addEventListener('change',()=>{if(auto.checked)cert.checked=true});
 cert.addEventListener('change',()=>{if(!cert.checked)auto.checked=false});
 $('role').addEventListener('change',updateRoleHelp);
 function pintarPeajes(items){$('tollRows').innerHTML=items.map(p=>`<div class="toll-row"><label>Peaje<input data-toll="nombre" value="${esc(p.nombre||'')}"></label><label>Concesión<input data-toll="concesion" value="${esc(p.concesion||'')}"></label><label>NIT<input data-toll="nit" value="${esc(p.nit||'')}"></label><label>Cuenta de ahorros<input data-toll="cuentaAhorro" inputmode="numeric" value="${esc(p.cuentaAhorro||'')}"></label><button type="button" data-remove-toll>Quitar</button></div>`).join('')}
 function datosPeajes(){return [...document.querySelectorAll('.toll-row')].map(row=>Object.fromEntries([...row.querySelectorAll('[data-toll]')].map(i=>[i.dataset.toll,i.value.trim()]))) }
 async function load(){
  const pending=initialRequest;
  initialRequest=null;
  $('refresh').disabled=$('refreshSummary').disabled=true;
  $('summaryStatus').textContent='Actualizando resumen…';
  $('notice').textContent='';
  $('users').setAttribute('aria-busy','true');
  if(!users.length)$('users').innerHTML='<tr><td colspan="7" class="account-loading">Cargando usuarios y permisos…</td></tr>';
  try{
   const r=await (pending||ZimaAccess.api('usuarios'));
   if(!r.ok||!Array.isArray(r.usuarios))throw Error(r.error||'No se pudo cargar la lista de usuarios.');
   users=r.usuarios;peajes=r.peajes||[];
   pintarPeajes(peajes);renderUsers();
   $('totalUsers').textContent=users.length;
   $('enabledUsers').textContent=users.filter(u=>u.habilitado).length;
   $('disabledUsers').textContent=users.filter(u=>!u.habilitado).length;
   $('totalTolls').textContent=peajes.length;
   $('summaryStatus').textContent='';
   return true;
  }catch(e){
   $('summaryStatus').textContent=$('notice').textContent=e.message;
   if(!users.length)$('users').innerHTML='<tr><td colspan="7" class="account-loading">No se pudo cargar la tabla. Pulsa Actualizar lista para reintentar.</td></tr>';
   return false;
  }finally{
   $('users').removeAttribute('aria-busy');
   $('refresh').disabled=$('refreshSummary').disabled=false;
  }
 }
 function open(u){editing=Boolean(u);$('formNotice').textContent='';$('userForm').reset();$('username').value=u?.USUARIO||'';$('username').readOnly=editing;$('name').value=u?.NOMBRE||'';$('role').value=roles[u?.ROL]?u.ROL:'JEFE';$('enabled').checked=Boolean(u?.habilitado);$('password').required=!editing;$('passwordHint').textContent=editing?'Dejar vacía para conservarla':'Mínimo 12 caracteres';$('editorTitle').textContent=editing?'Configurar accesos':'Nuevo usuario';document.querySelectorAll('[name=permission]').forEach(i=>i.checked=Boolean(u?.permisos?.includes(i.value)));const chosen=u?.peajesCertificados||[];$('userTolls').innerHTML=peajes.map(p=>{const key=String(p.nombre).trim().toUpperCase();return `<label class="check"><input type="checkbox" data-user-toll value="${esc(p.nombre)}" ${chosen.includes(key)||chosen.includes(p.nombre)?'checked':''}> ${esc(p.nombre)}</label>`}).join('')||'<small>Agrega peajes en esta página primero.</small>';updateRoleHelp();$('editor').showModal()}
 $('users').addEventListener('click',e=>{const b=e.target.closest('[data-edit]');if(b)open(users[Number(b.dataset.edit)])});$('create').onclick=()=>open();$('refresh').onclick=load;$('cancel').onclick=()=>{if(!saving)$('editor').close()};$('editor').addEventListener('cancel',e=>{if(saving)e.preventDefault()});
 $('userForm').onsubmit=async e=>{e.preventDefault();if(saving)return;const payload={usuario:$('username').value.trim(),nombre:$('name').value.trim(),rol:$('role').value,password:$('password').value,habilitado:$('enabled').checked,permisos:[...document.querySelectorAll('[name=permission]:checked')].map(i=>i.value),peajesCertificados:[...document.querySelectorAll('[data-user-toll]:checked')].map(i=>i.value)};if(payload.rol!=='GRAN_ADMIN'&&payload.habilitado&&!payload.permisos.length){$('formNotice').textContent='Marca al menos un espacio para habilitar el ingreso.';return}if(payload.rol!=='GRAN_ADMIN'&&payload.habilitado&&payload.permisos.includes('certificados')&&!payload.peajesCertificados.length){$('formNotice').textContent='Asigna al menos un peaje a quien puede generar certificados.';return}saving=true;$('save').disabled=true;$('save').textContent='Verificando guardado...';$('formNotice').textContent='';try{const r=await ZimaAccess.api(editing?'actualizarusuario':'crearusuario',payload,true);if(!r.ok)throw Error(r.error);$('editor').close();await load();$('notice').textContent=r.mensaje||'Usuario y permisos guardados.'}catch(error){$('formNotice').textContent=error.message}finally{saving=false;$('save').disabled=false;$('save').textContent='Guardar permisos'}};
 $('addToll').onclick=()=>{peajes.push({nombre:'',concesion:'',nit:'',cuentaAhorro:'',activo:true});pintarPeajes(peajes)};$('tollRows').addEventListener('click',e=>{const b=e.target.closest('[data-remove-toll]');if(b)b.closest('.toll-row').remove()});$('saveTolls').onclick=async()=>{const b=$('saveTolls');b.disabled=true;try{const r=await ZimaAccess.api('guardarpeajes',{peajes:datosPeajes()},true);if(!r.ok)throw Error(r.error);peajes=r.peajes;pintarPeajes(peajes);await load();$('notice').textContent=r.mensaje}catch(e){$('notice').textContent=e.message}finally{b.disabled=false}};
 await load();
})();
