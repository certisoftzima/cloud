(async function(){
 if(!await ZimaAccess.ready)return;
 const $=id=>document.getElementById(id),esc=ZimaUI.escapeHtml,labels={panel:'Panel',certificados:'Certificados',historial:'Historial',soporte:'Soporte',usuarios:'Usuarios'};let users=[],editing=false,saving=false;
 async function load(){
  $('refresh').disabled=true;$('notice').textContent='';
  try{const r=await ZimaAccess.api('usuarios');if(!r.ok)throw Error(r.error);users=r.usuarios;
   $('users').innerHTML=users.map((u,i)=>`<article class="user-card"><div><h2>${esc(u.NOMBRE||u.USUARIO)}</h2><p>${esc(u.USUARIO)} · ${u.granAdmin?'Gran administrador':esc(u.ROL)}</p><span class="badge ${u.habilitado?'on':''}">${u.habilitado?'Ingreso habilitado':'Sin acceso'}</span><p>${u.granAdmin?'Acceso completo':(u.permisos||[]).map(p=>labels[p]).join(' · ')||'Sin espacios asignados'}</p></div>${u.granAdmin?'<strong>Acceso completo</strong>':`<button data-edit="${i}">Configurar accesos</button>`}</article>`).join('');
  }catch(e){$('notice').textContent=e.message}finally{$('refresh').disabled=false}
 }
 function open(u){editing=Boolean(u);$('formNotice').textContent='';$('userForm').reset();$('username').value=u?.USUARIO||'';$('username').readOnly=editing;$('name').value=u?.NOMBRE||'';$('role').value=u?.ROL==='SOPORTE'?'SOPORTE':'JEFE';$('enabled').checked=Boolean(u?.habilitado);$('password').required=!editing;$('passwordHint').textContent=editing?'Dejar vacía para conservarla':'Mínimo 6 caracteres';$('editorTitle').textContent=editing?'Configurar accesos':'Nuevo usuario';document.querySelectorAll('[name=permission]').forEach(i=>i.checked=Boolean(u?.permisos?.includes(i.value)));$('editor').showModal()}
 $('users').addEventListener('click',e=>{const b=e.target.closest('[data-edit]');if(b)open(users[Number(b.dataset.edit)])});$('create').onclick=()=>open();$('refresh').onclick=load;$('cancel').onclick=()=>{if(!saving)$('editor').close()};$('logout').onclick=()=>ZimaUI.confirmLogout();
 $('editor').addEventListener('cancel',e=>{if(saving)e.preventDefault()});
 $('userForm').onsubmit=async e=>{
  e.preventDefault();if(saving)return;
  const payload={usuario:$('username').value.trim(),nombre:$('name').value.trim(),rol:$('role').value,password:$('password').value,habilitado:$('enabled').checked,permisos:[...document.querySelectorAll('[name=permission]:checked')].map(i=>i.value)};
  if(payload.habilitado&&!payload.permisos.length){$('formNotice').textContent='Marca al menos un espacio para habilitar el ingreso.';return}
  saving=true;$('save').disabled=true;$('formNotice').textContent='';
  try{const r=await ZimaAccess.api(editing?'actualizarusuario':'crearusuario',payload,true);if(!r.ok)throw Error(r.error);$('editor').close();await load()}catch(error){$('formNotice').textContent=error.message}finally{saving=false;$('save').disabled=false}
 };
 await load();
})();
