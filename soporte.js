(async function(){
  if (!await ZimaAccess.ready) return;
  'use strict';
  const API_URL='https://script.google.com/macros/s/AKfycbxZsSNICh01TRqQDfplRaEurKyUJLDjcdg2vVYFv8GK6xnXLeNZs246hEgAZ4OBDU_fBQ/exec';
  const $=id=>document.getElementById(id);
  const esc=ZimaUI.escapeHtml;
  const session=ZimaUI.getSupportSession();
  const supportEmail=/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(session.email||''))?String(session.email).trim():'';
  const esRioMagdalena=String(session.peaje||session.office||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().includes('santa isabel');
  document.body.classList.toggle('rio-magdalena-theme',esRioMagdalena);
  const logoConcesionaria=$('supportConcessionLogo');
  if(logoConcesionaria){logoConcesionaria.src=esRioMagdalena?'img/logo-autopista-rio-magdalena.svg':'img/logo-ani.png';logoConcesionaria.alt=esRioMagdalena?'Autopista R\u00edo Magdalena':'ANI';}
  const logoPair=logoConcesionaria&&logoConcesionaria.closest('.brand-logo-pair');
  const brandBlock=logoPair&&logoPair.closest('.brand-block');
  if(logoPair){logoPair.classList.toggle('rio-magdalena',esRioMagdalena);logoPair.setAttribute('aria-label',esRioMagdalena?'Logo de Autopista RÃ­o Magdalena':'Logos de CERTISOFZIMA y ANI');}
  if(brandBlock)brandBlock.classList.toggle('rio-magdalena',esRioMagdalena);
  if($('supportOffice'))$('supportOffice').textContent=session.peaje||session.office||'Peaje no asignado';
  $('sessionName').textContent=session.nombre||session.usuario||'Usuario ZIMA';
  ZimaUI.renderAvatar(document.querySelector('.profile .avatar'),session.foto,String(session.nombre||session.usuario||'U').trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase());
  $('supportRole').textContent=session.rol||'Peaje';
  $('supportLogout')?.addEventListener('click',()=>ZimaUI.confirmLogout({detail:(session.nombre||session.usuario||'Usuario ZIMA')+' · '+(session.peaje||session.office||'Soporte'),redirect:'login.html'}));
  const globalOffice=!session.peaje||['TODOS','ADMINISTRACION CENTRAL','ADMINISTRACIÃ“N CENTRAL'].includes(String(session.peaje).trim().toUpperCase());
  const adminLink=document.querySelector('.admin-only');
  if(adminLink)adminLink.hidden=!(['ADMIN','ADMINISTRADOR'].includes(String(session.rol).toUpperCase())&&globalOffice);
  if(new URLSearchParams(location.search).get('embed')==='1'){
    document.body.classList.add('embedded-support');
    if(/^(SOPORTE|ADMIN|ADMINISTRADOR)$/.test(String(session.rol).toUpperCase())){
      document.body.classList.add('control-ticket-inbox');
      const heroTitle=document.querySelector('.hero h1');
      const heroDescription=document.querySelector('.hero p');
      if(heroTitle)heroTitle.textContent='Bandeja de tickets';
      if(heroDescription)heroDescription.textContent='Consulta los casos, responde al equipo y actualiza su estado.';
    }
  }
  let tickets=[];
  let admin=false;
  let sending=false;
  let loading=false;
  const requestId=()=>window.crypto && crypto.randomUUID?crypto.randomUUID():Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);
  let submissionId=requestId();
  const labels={ABIERTO:'Abierto',EN_PROCESO:'En proceso',RESUELTO:'Resuelto'};
  function jsonp(payload){
    return new Promise((resolve,reject)=>{
      const callback='__zima_ticket_'+Date.now()+'_'+Math.random().toString(36).slice(2);
      const script=document.createElement('script');
      const cleanup=()=>{clearTimeout(timer);delete window[callback];script.remove();};
      const timer=setTimeout(()=>{cleanup();reject(Error('La consulta tardÃ³ demasiado. Intente actualizar.'));},20000);
      window[callback]=value=>{cleanup();resolve(value);};
      script.onerror=()=>{cleanup();reject(Error('No se pudo conectar con soporte.'));};
      script.src=API_URL+'?'+new URLSearchParams({...payload,callback});
      document.head.appendChild(script);
    });
  }
  async function api(action,data={},write=false){
    const payload={...data,action,token:session.token};
    if(window.google && google.script && google.script.run){
      return new Promise((resolve,reject)=>google.script.run.withSuccessHandler(resolve).withFailureHandler(reject)[write?'apiPost':'apiGet'](payload));
    }
    if(!write)return jsonp(payload);
    // Un envÃ­o no confirmado conserva requestId para que reintentar no duplique el caso.
    const controller=new AbortController();
    const timer=setTimeout(()=>controller.abort(),25000);
    try {
      const r=await fetch(API_URL,{method:'POST',redirect:'follow',signal:controller.signal,headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(payload)});
      if(!r.ok)throw Error('HTTP '+r.status);
      return await r.json();
    } catch(error) {
      if(error.name==='TypeError' || error.name==='AbortError')return jsonp(payload);
      throw error;
    } finally { clearTimeout(timer); }
  }
  function render(){
    $('listTitle').textContent=admin?'Bandeja de soporte':'Mis tickets';
    $('openCount').textContent=tickets.filter(t=>t.estado==='ABIERTO').length;
    $('progressCount').textContent=tickets.filter(t=>t.estado==='EN_PROCESO').length;
    $('resolvedCount').textContent=tickets.filter(t=>t.estado==='RESUELTO').length;
    const query=($('ticketSearch')?.value||'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    const rows=tickets.filter(t=>{
      const matchesStatus=!$('status').value || t.estado===$('status').value;
      const searchText=[t.id,t.titulo,t.categoria,t.peaje].join(' ').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
      return matchesStatus && (!query || searchText.includes(query));
    });
    $('tickets').innerHTML=rows.length?rows.map(t=>`<article class="ticket"><div class="ticket-top"><span class="ticket-id"><i class="bi bi-hash" aria-hidden="true"></i>${esc(t.id)}</span><span class="badge ${labels[t.estado]?t.estado:''}">${esc(labels[t.estado]||t.estado)}</span></div><h3>${esc(t.titulo)}</h3><div class="ticket-tags"><span>${esc(t.categoria)}</span><span class="priority-tag ${String(t.prioridad).toUpperCase()==='ALTA'?'priority-high':''}">${esc(t.prioridad)}</span>${t.peaje?`<span><i class="bi bi-geo-alt" aria-hidden="true"></i> ${esc(t.peaje)}</span>`:''}${admin?`<span>${esc(t.nombre||t.usuario)}</span>`:''}</div><button type="button" class="secondary conversation-button" data-ticket="${esc(t.id)}"><span>Ver conversaciÃ³n</span><i class="bi bi-arrow-up-right" aria-hidden="true"></i></button></article>`).join(''):'<div class="empty"><span class="empty-illustration" aria-hidden="true"><i class="bi bi-folder2-open"></i><i class="bi bi-search"></i></span><strong>No encontramos tickets</strong><span>Prueba con otro tÃ©rmino o cambia el filtro.</span></div>';
  }
  let currentTicketId='';
  let replyId=requestId();
  let replying=false;
  let requestedTicketOpened=false;
  function openTicket(id){
    if(replying || !tickets.some(ticket=>ticket.id===id))return;
    currentTicketId=id;replyId=requestId();
    $('replyForm').reset();$('conversationNotice').innerHTML='';
    paintConversation();$('ticketDialog').showModal();
    requestAnimationFrame(()=>{const list=$('conversationMessages');list.scrollTop=list.scrollHeight;});
  }
  function paintConversation(){
    const t=tickets.find(t=>t.id===currentTicketId);
    if(!t)return;
    $('conversationTitle').textContent=t.titulo;
    $('conversationId').textContent=t.id;
    const stateLabel=labels[t.estado]||t.estado||'Sin estado';
    $('conversationMeta').innerHTML='<span class="conversation-status '+esc(t.estado||'')+'"><i class="bi bi-circle-fill" aria-hidden="true"></i>'+esc(stateLabel)+'</span><span><i class="bi bi-tag" aria-hidden="true"></i>'+esc(t.categoria||'Consulta')+'</span><span><i class="bi bi-flag" aria-hidden="true"></i>Prioridad '+esc(t.prioridad||'Normal')+'</span>'+(t.peaje?'<span><i class="bi bi-geo-alt" aria-hidden="true"></i>'+esc(t.peaje)+'</span>':'');
    const messages=Array.isArray(t.conversacion)?t.conversacion:[];
    const history=messages.length?messages:(t.respuesta?[{usuario:'Soporte',rol:'ADMIN',mensaje:t.respuesta,fecha:t.updatedAt}]:[]);
    const dateLabel=value=>{const d=new Date(value);return Number.isNaN(d.getTime())?'':d.toLocaleString('es-CO',{timeZone:'America/Bogota',dateStyle:'medium',timeStyle:'short'});};
    $('conversationMessages').innerHTML='<article class="conversation-message initial-message"><div class="message-heading"><strong>'+esc(t.nombre||t.usuario)+' <span>· Solicitud inicial</span></strong><time>'+esc(dateLabel(t.createdAt||t.fecha||t.timestamp))+'</time></div><p>'+esc(t.mensaje||'Sin descripción.')+'</p></article>'+history.map(m=>{const fromSupport=['ADMIN','ADMINISTRADOR','SOPORTE'].includes(String(m.rol||'').toUpperCase());return '<article class="conversation-message '+(fromSupport?'support-message':'')+'"><div class="message-heading"><strong>'+esc(m.nombre||m.usuario)+(fromSupport?' <span>· Soporte</span>':' <span>· Peaje</span>')+'</strong><time>'+esc(dateLabel(m.fecha))+'</time></div><p>'+esc(m.mensaje)+'</p></article>';}).join('');
    $('replyStateField').hidden=!admin;
    $('replyState').value=t.estado;
    $('replyMessage').required=!admin;
    $('replyHint').textContent=admin?'Responde al usuario y actualiza el estado si corresponde.':'Escribe aquí para añadir información. Tu mensaje quedará guardado en este seguimiento.';
    $('sendReply').innerHTML=admin?'<i class="bi bi-send" aria-hidden="true"></i> Enviar respuesta':'<i class="bi bi-chat-left-text" aria-hidden="true"></i> Añadir al seguimiento';
  }
  $('tickets').addEventListener('click',event=>{
    const button=event.target.closest('[data-ticket]');
    if(!button || replying)return;
    openTicket(button.dataset.ticket);
  });
  $('closeConversation').addEventListener('click',()=>$('ticketDialog').close());
  $('ticketDialog').addEventListener('click',event=>{if(event.target===$('ticketDialog')){const r=event.target.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)event.target.close();}});

  async function load(){
    if(loading)return;
    loading=true;$('refresh').disabled=true;
    try{
      const r=await api('tickets');
      if(!r || !r.ok)throw Error(r && r.error || 'No fue posible consultar los tickets.');
      tickets=r.rows || [];admin=r.admin===true;render();if($('ticketDialog').open)paintConversation();
      const requested=new URLSearchParams(location.search).get('ticket');
      if(requested && !requestedTicketOpened){requestedTicketOpened=true;openTicket(requested);}
    }catch(e){ZimaUI.notice('notice',e.message,'error');}
    finally{loading=false;$('refresh').disabled=false;}
  }
  $('ticketForm').addEventListener('submit',async event=>{
    event.preventDefault();if(sending)return;
    sending=true;$('submitTicket').disabled=true;$('submitTicket').innerHTML='<i class="bi bi-arrow-repeat" aria-hidden="true"></i> Registrandoâ€¦';
    try{
      const r=await api('crearticket',{requestId:submissionId,titulo:$('subject').value.trim(),mensaje:$('description').value.trim(),email:$('email').value.trim(),categoria:$('category').value,prioridad:$('priority').value},true);
      if(!r || !r.ok)throw Error(r && r.error || 'No se confirmÃ³ el registro. Reintente con el mismo formulario.');
      submissionId=requestId();$('ticketForm').reset();$('email').value=supportEmail;
      const message=r.correoEnviado===false?r.mensaje:r.yaRegistrado?'Su ticket ya estaba registrado. Puede consultar su estado en esta pÃ¡gina.':'Su caso quedÃ³ registrado y se enviÃ³ el aviso por correo a soporte. Puede consultar los avances en esta pÃ¡gina.';
      ZimaUI.notice('notice','Ticket '+r.id+'. '+message,r.correoEnviado===false?'error':'success');
      await load();
      $('ticketSuccessCode').textContent=r.id;
      $('ticketSuccessMessage').textContent=message;
      $('ticketSuccessDialog').showModal();
    }catch(e){ZimaUI.notice('notice',e.message==='Failed to fetch'?'No se pudo confirmar el envÃ­o. Pulse Crear ZimaTicket para reintentar; se conservarÃ¡ la identificaciÃ³n del caso.':e.message,'error');}
    finally{sending=false;$('submitTicket').disabled=false;$('submitTicket').innerHTML='<i class="bi bi-send" aria-hidden="true"></i> Enviar solicitud';}
  });
  $('closeTicketSuccess').addEventListener('click',()=>$('ticketSuccessDialog').close());
  $('ticketSuccessDialog').addEventListener('click',event=>{if(event.target===$('ticketSuccessDialog')){const r=event.target.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)event.target.close();}});
  $('viewNewTicket').addEventListener('click',()=>{const id=$('ticketSuccessCode').textContent;$('ticketSuccessDialog').close();openTicket(id);});
  $('replyForm').addEventListener('submit',async event=>{
    event.preventDefault();if(replying)return;
    replying=true;
    const ticketId=currentTicketId;
    const text=$('replyMessage').value.trim();
    const state=$('replyState').value;
    $('sendReply').disabled=true;$('replyMessage').disabled=true;$('replyState').disabled=true;
    try{
      const r=await api('responderticket',{id:ticketId,requestId:replyId,estado:state,respuesta:text},true);
      if(!r || !r.ok)throw Error(r && r.error || 'No se pudo enviar la respuesta.');
      replyId=requestId();$('replyMessage').value='';
      ZimaUI.notice('conversationNotice','Respuesta guardada correctamente.','success');
      await load();
    }catch(e){ZimaUI.notice('conversationNotice',e.message,'error');}
    finally{replying=false;$('sendReply').disabled=false;$('replyMessage').disabled=false;$('replyState').disabled=false;}
  });
  $('refresh').addEventListener('click',load);$('status').addEventListener('change',render);$('ticketSearch').addEventListener('input',render);
  $('email').value=supportEmail;$('email').defaultValue=supportEmail;
  if(!session.token){$('submitTicket').disabled=true;ZimaUI.notice('notice','Inicie sesiÃ³n para registrar y consultar sus tickets.','error');$('tickets').innerHTML='<p class="empty"><a href="login.html">Iniciar sesiÃ³n</a></p>';}
  else void load();
})();
