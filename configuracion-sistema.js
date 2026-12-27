async function iniciarSistemaAdmin(root,onSaved){
 'use strict';
 if(!await ZimaAccess.ready||!ZimaAccess.usuario.granAdmin)return;
 const form=root.getElementById('systemSettingsForm'),fields=root.getElementById('systemSettingsFields'),notice=root.getElementById('settingsNotice'),retry=root.getElementById('settingsRetry'),preview=root.getElementById('settingsPreview'),fileInput=root.getElementById('systemLogoFile'),logoStatus=root.getElementById('systemLogoStatus');
 let revision='',saving=false,processing=false,logoUrl='';
 const defaults={name:'CERTISOFZIMA',version:'4.1.0',description:'GESTIÓN DE CERTIFICADOS',font:'original',textScale:100,printEnabled:false,logoUrl:'',updatedAt:''};
 const values=()=>({...Object.fromEntries(['name','version','description','font','textScale'].map(key=>[key,form.elements[key].value])),logoUrl,printEnabled:form.elements.printEnabled.checked});
 function showPreview(){const c=values();preview.querySelector('strong').textContent=c.name+' · v'+c.version;preview.querySelector('span').textContent=c.description;preview.style.fontFamily=c.font==='original'?'':c.font;preview.style.fontSize=c.textScale+'%';const img=preview.querySelector('img');img.hidden=false;img.src=logoUrl||'img/logo-zima-menu.png'}
 function fill(config){const c={...defaults,...config};if(['3.1.0','3.3.0','3.3.1'].includes(String(c.version)))c.version=defaults.version;for(const key of ['name','version','description','font','textScale'])form.elements[key].value=c[key];form.elements.printEnabled.checked=c.printEnabled===true;logoUrl=c.logoUrl||'';revision=c.updatedAt||'';fileInput.value='';logoStatus.textContent=logoUrl?'Logo guardado en la nube.':'Logo original del sistema.';showPreview()}
 async function load(){fields.disabled=true;retry.hidden=true;notice.classList.remove('error');try{const r=await ZimaAccess.api('configuracionsistema');if(!r.ok||!r.config)throw Error(r.error||'El servidor necesita la actualización de configuración de sistema.');fields.disabled=false;fill(r.config);notice.textContent='Estos son los valores actuales del sistema. Puedes modificarlos y guardar los cambios en la nube.'}catch(e){notice.textContent=e.message;notice.classList.add('error');retry.hidden=false}}
 async function prepareLogo(file){
  if(!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('Selecciona una imagen PNG, JPG o WebP.');
  if(file.size>10*1024*1024)throw Error('La imagen debe pesar como máximo 10 MB.');
  const url=URL.createObjectURL(file);
  try{
   const img=new Image();img.src=url;await img.decode();
   const canvas=document.createElement('canvas');
   for(const size of [512,384,256,192,128]){
    const ratio=Math.min(1,size/Math.max(img.naturalWidth,img.naturalHeight));canvas.width=Math.max(1,Math.round(img.naturalWidth*ratio));canvas.height=Math.max(1,Math.round(img.naturalHeight*ratio));
    canvas.getContext('2d').drawImage(img,0,0,canvas.width,canvas.height);
    const png=canvas.toDataURL('image/png');if(png.length<=40000)return png;
    const webp=canvas.toDataURL('image/webp',0.85);if(webp.length<=40000)return webp;
   }
   throw Error('No fue posible ajustar esta imagen. Selecciona otra más sencilla.');
  }finally{URL.revokeObjectURL(url)}
 }
 fileInput.addEventListener('change',async()=>{const file=fileInput.files[0];if(!file)return;processing=true;fields.disabled=true;logoStatus.textContent='Preparando imagen…';try{logoUrl=await prepareLogo(file);logoStatus.textContent='Imagen lista. Pulsa Guardar en la nube para aplicarla.'}catch(e){logoStatus.textContent=e.message;fileInput.value=''}finally{processing=false;fields.disabled=false;showPreview()}});
 root.getElementById('systemLogoReset').addEventListener('click',()=>{logoUrl='';fileInput.value='';logoStatus.textContent='Logo original seleccionado. Guarda para aplicar el cambio.';showPreview()});
 form.addEventListener('input',showPreview);retry.addEventListener('click',load);
 form.addEventListener('submit',async event=>{event.preventDefault();if(saving||processing||!form.reportValidity())return;const config=values();saving=true;fields.disabled=true;notice.textContent='Guardando en la nube…';notice.classList.remove('error');try{const r=await ZimaAccess.api('guardarconfiguracionsistema',{config,revision},true);if(!r.ok)throw Error(r.error);fields.disabled=false;fill(r.config);window.ZimaSystemSettings?.apply(r.config);onSaved?.();notice.textContent='Configuración y logo guardados en la nube.'}catch(e){notice.textContent=e.message+' Consulta nuevamente la nube antes de reintentar.';notice.classList.add('error');fields.disabled=true;retry.hidden=false}finally{saving=false}});
 if(root===document)root.getElementById('logout').addEventListener('click',()=>ZimaUI.confirmLogout());fill(defaults);await load();
}
if(!document.currentScript?.hasAttribute('data-inline'))iniciarSistemaAdmin(document);
