function pintarHistorial(){
 ZimaHistorialTabla.render(certificados);
}

async function anular(id,button){window.ZimaCertDialog.anular(id)}
let historialConsultando=false;
async function cargar(){
 if(historialConsultando)return;
 historialConsultando=true;
 ZimaUI.busy('refreshBtn',true,'Consultando historial…');limpiarAviso();
 if(!$('ledgerSearch'))pintarHistorial();
 ZimaHistorialTabla.setLoading(true);
 try{
  const [config,r]=await Promise.all([apiGet('peajes').catch(()=>null),apiGet('certificadosrecaudo',{soloCertificados:'true'})]);
  if(config?.ok)window.ZimaPeajesCatalogo=config.peajes||[];
  if(!r.ok)throw Error(r.error||'No se pudo cargar el historial.');
  certificados=r.rows||[];pintarHistorial();
 }catch(e){aviso(e.message,true)}
 finally{historialConsultando=false;ZimaHistorialTabla.setLoading(false);ZimaUI.busy('refreshBtn',false)}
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
