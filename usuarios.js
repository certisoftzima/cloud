(async function(){
 'use strict';
 if(!await ZimaAccess.ready)return;
 document.querySelectorAll('[data-config-permission]').forEach(link=>{
  link.hidden=!ZimaAccess.puede(link.dataset.configPermission);
  const heading=link.querySelector('strong'),icon=document.createElement('span');
  icon.innerHTML=ZimaUI.icon({peajes:'geo-alt',sistemaConfig:'gear',tarifasFosevi:'cash-stack',ingresoTransbank:'cash-stack',auditoriaValores:'journal-check'}[link.dataset.configPermission]);
  heading?.prepend(icon);
 });
 document.querySelectorAll('.settings-group').forEach(group=>{group.hidden=!Array.from(group.querySelectorAll('[data-config-permission]')).some(link=>!link.hidden)});
 // Los accesos delegados no conceden administración de cuentas.
 if(!ZimaAccess.usuario.granAdmin)return;
 document.getElementById('userAdministration').hidden=false;
 document.getElementById('create').hidden=false;
 const $=id=>document.getElementById(id),esc=ZimaUI.escapeHtml,labels={peajesCrear:'Crear peajes',peajesEditar:'Corregir peajes',peajesEliminar:'Eliminar peajes',panel:'Panel',certificados:'Certificados',historial:'Historial',soporte:'Soporte',tarifasFosevi:'Ajuste FOSEVI',ingresoTransbank:'Ingreso Transbank',auditoriaValores:'Auditoría de valores'};
 const roles={JEFE:'Jefe de Recaudo',COORDINADOR_RECAUDO:'Coordinador de Recaudo',GRAN_ADMIN:'Gran Administrador',SOPORTE:'Soporte'};
 let users=[],peajes=[],editing=false,saving=false;

 function renderUsers(){
  const query=$('userSearch').value.trim().toLocaleLowerCase('es'),role=$('roleFilter').value,access=$('accessFilter').value;
  const shown=users.map((u,i)=>({u,i})).filter(({u})=>(!query||[u.NOMBRE,u.USUARIO].some(v=>String(v||'').toLocaleLowerCase('es').includes(query)))&&(!role||(u.granAdmin?'GRAN_ADMIN':u.ROL)===role)&&(!access||Boolean(u.habilitado)===(access==='enabled')));
  $('resultsCount').textContent=shown.length+' de '+users.length+' cuentas';
  $('users').innerHTML=shown.length?shown.map(({u,i})=>{
   const name=u.NOMBRE||u.USUARIO;
   const chips=u.granAdmin?'<span class="access-chip full">Acceso completo al sistema</span>':(u.permisos||[]).map(key=>'<span class="access-chip">'+esc(labels[key]||key)+'</span>').join('')||'<span class="access-chip">Sin espacios asignados</span>';
   return '<article class="user-card"><div class="user-avatar" data-user-avatar="'+i+'" aria-hidden="true"></div><div><div class="user-identity"><h2>'+esc(name)+'</h2><span class="badge '+(u.habilitado?'on':'')+'">'+(u.habilitado?'Habilitado':'Sin acceso')+'</span></div><p class="user-meta">@'+esc(u.USUARIO)+' &middot; '+esc(u.granAdmin?'Gran Administrador':roles[u.ROL]||u.ROL)+'</p><div class="access-chips">'+chips+'</div><p class="user-tolls"><strong>Peajes:</strong> '+(u.granAdmin?'Todos':(u.peajesCertificados||[]).map(esc).join(', ')||'Sin asignar')+'</p></div>'+(u.granAdmin?'<span class="admin-fixed">Cuenta con acceso completo</span>':'<button type="button" data-edit="'+i+'">Configurar accesos</button>')+'</article>';
  }).join(''):'<p class="users-empty">'+(users.length?'No hay cuentas que coincidan con los filtros.':'Aún no hay usuarios registrados. Crea la primera cuenta del equipo.')+'</p>';
  $('users').querySelectorAll('[data-user-avatar]').forEach(avatar=>{const u=users[Number(avatar.dataset.userAvatar)];ZimaUI.renderAvatar(avatar,u?.FOTO||u?.foto||'')});
 }
 function updateRoleHelp(){
  const admin=$('role').value==='GRAN_ADMIN';
  $('roleHelp').textContent=admin?'El Gran Administrador tiene acceso completo y puede gestionar usuarios y permisos.':'Este perfil solo puede ingresar a los espacios que selecciones. El cargo no concede permisos adicionales.';
  document.querySelectorAll('[name=permission],[data-user-toll]').forEach(input=>input.disabled=admin);
  $('enabled').disabled=admin;if(admin)$('enabled').checked=true;
 }
 $('userSearch').addEventListener('input',renderUsers);
 $('roleFilter').addEventListener('change',renderUsers);
 $('accessFilter').addEventListener('change',renderUsers);
 $('role').addEventListener('change',updateRoleHelp);
 function pintarPeajes(items){$('tollRows').innerHTML=items.map(p=>`<div class="toll-row"><label>Peaje<input data-toll="nombre" value="${esc(p.nombre||'')}"></label><label>Concesión<input data-toll="concesion" value="${esc(p.concesion||'')}"></label><label>NIT<input data-toll="nit" value="${esc(p.nit||'')}"></label><label>Cuenta de ahorros<input data-toll="cuentaAhorro" inputmode="numeric" value="${esc(p.cuentaAhorro||'')}"></label><button type="button" data-remove-toll>Quitar</button></div>`).join('')}
 function datosPeajes(){return [...document.querySelectorAll('.toll-row')].map(row=>Object.fromEntries([...row.querySelectorAll('[data-toll]')].map(i=>[i.dataset.toll,i.value.trim()]))) }
 async function load(){ $('refresh').disabled=true;$('notice').textContent='';try{const r=await ZimaAccess.api('usuarios');if(!r.ok)throw Error(r.error);users=r.usuarios;peajes=r.peajes||[];pintarPeajes(peajes);renderUsers();$('totalUsers').textContent=users.length;$('enabledUsers').textContent=users.filter(u=>u.habilitado).length;$('disabledUsers').textContent=users.filter(u=>!u.habilitado).length;$('totalTolls').textContent=peajes.length;return true;}catch(e){$('notice').textContent=e.message;return false}finally{$('refresh').disabled=false}}
 function open(u){editing=Boolean(u);$('formNotice').textContent='';$('userForm').reset();$('username').value=u?.USUARIO||'';$('username').readOnly=editing;$('name').value=u?.NOMBRE||'';$('role').value=roles[u?.ROL]?u.ROL:'JEFE';$('enabled').checked=Boolean(u?.habilitado);$('password').required=!editing;$('passwordHint').textContent=editing?'Dejar vacía para conservarla':'Mínimo 12 caracteres';$('editorTitle').textContent=editing?'Configurar accesos':'Nuevo usuario';document.querySelectorAll('[name=permission]').forEach(i=>i.checked=Boolean(u?.permisos?.includes(i.value)));const chosen=u?.peajesCertificados||[];$('userTolls').innerHTML=peajes.map(p=>{const key=String(p.nombre).trim().toUpperCase();return `<label class="check"><input type="checkbox" data-user-toll value="${esc(p.nombre)}" ${chosen.includes(key)||chosen.includes(p.nombre)?'checked':''}> ${esc(p.nombre)}</label>`}).join('')||'<small>Agrega peajes en esta página primero.</small>';updateRoleHelp();$('editor').showModal()}
 $('users').addEventListener('click',e=>{const b=e.target.closest('[data-edit]');if(b)open(users[Number(b.dataset.edit)])});$('create').onclick=()=>open();$('refresh').onclick=load;$('cancel').onclick=()=>{if(!saving)$('editor').close()};$('logout').onclick=()=>ZimaUI.confirmLogout();$('editor').addEventListener('cancel',e=>{if(saving)e.preventDefault()});
 $('userForm').onsubmit=async e=>{e.preventDefault();if(saving)return;const payload={usuario:$('username').value.trim(),nombre:$('name').value.trim(),rol:$('role').value,password:$('password').value,habilitado:$('enabled').checked,permisos:[...document.querySelectorAll('[name=permission]:checked')].map(i=>i.value),peajesCertificados:[...document.querySelectorAll('[data-user-toll]:checked')].map(i=>i.value)};if(payload.rol!=='GRAN_ADMIN'&&payload.habilitado&&!payload.permisos.length){$('formNotice').textContent='Marca al menos un espacio para habilitar el ingreso.';return}if(payload.rol!=='GRAN_ADMIN'&&payload.habilitado&&payload.permisos.includes('certificados')&&!payload.peajesCertificados.length){$('formNotice').textContent='Asigna al menos un peaje a quien puede generar certificados.';return}saving=true;$('save').disabled=true;$('save').textContent='Verificando guardado...';$('formNotice').textContent='';try{const r=await ZimaAccess.api(editing?'actualizarusuario':'crearusuario',payload,true);if(!r.ok)throw Error(r.error);$('editor').close();await load();$('notice').textContent=r.mensaje||'Usuario y permisos guardados.'}catch(error){$('formNotice').textContent=error.message}finally{saving=false;$('save').disabled=false;$('save').textContent='Guardar permisos'}};
 $('addToll').onclick=()=>{peajes.push({nombre:'',concesion:'',nit:'',cuentaAhorro:'',activo:true});pintarPeajes(peajes)};$('tollRows').addEventListener('click',e=>{const b=e.target.closest('[data-remove-toll]');if(b)b.closest('.toll-row').remove()});$('saveTolls').onclick=async()=>{const b=$('saveTolls');b.disabled=true;try{const r=await ZimaAccess.api('guardarpeajes',{peajes:datosPeajes()},true);if(!r.ok)throw Error(r.error);peajes=r.peajes;pintarPeajes(peajes);await load();$('notice').textContent=r.mensaje}catch(e){$('notice').textContent=e.message}finally{b.disabled=false}};
 await load();
})();
