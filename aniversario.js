(function(root,factory){
 const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else{root.ZimaAnniversary=api;api.bootstrap(root)}
})(typeof window==='undefined'?globalThis:window,function(){
 'use strict';
 const defaults={enabled:true,startDate:'2026-12-20',endDate:''};
 function isActive(config,now=Date.now()){
  if(config?.enabled!==true)return false;
  const start=Date.parse(config.startDate+'T00:00:00-05:00'),end=config.endDate?Date.parse(config.endDate+'T00:00:00-05:00'):Infinity;
  return Number.isFinite(start)&&start>=Date.parse('2026-12-20T00:00:00-05:00')&&now>=start&&now<end;
 }
 function bootstrap(win){
  const doc=win.document,preview=new URLSearchParams(win.location.search).get('vista')==='aniversario';
  let config={...defaults},offset=0,timer;
  function affiliates(){
   const icons={cloud:'M7 17H6a4 4 0 1 1 1-8 6 6 0 0 1 11-1 5 5 0 1 1 0 9h-1M12 11v8m-4-4h8',cart:'M2 3h3l3 13h11l3-10H6M9 21h1m7 0h1',pill:'m9 5-5 6a5 5 0 0 0 7 7l7-8a5 5 0 0 0-7-7ZM7 8l8 7',shield:'m12 2 9 4v6c0 6-9 10-9 10S3 18 3 12V6ZM8 12l3 3 5-6',camera:'M3 7h5l2-3h4l2 3h5v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0'};
   const brands=[['NubeFarma','POS','cloud'],['NubeTienda','POS','cart'],['Farma POS','','pill'],['Zima360','','camera'],['Certisoft','','shield']];
   doc.querySelectorAll('[data-anniversary-affiliates]').forEach(el=>{el.innerHTML=brands.map(([name,sub,icon])=>'<span class="anniversary-affiliate"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[icon]+'"/></svg><span>'+name+(sub?'<small>'+sub+'</small>':'')+'</span></span>').join('')});
   if(preview){
    const login=doc.getElementById('anniversaryPreviewLogin'),loading=doc.getElementById('anniversaryPreviewLoading'),modal=doc.getElementById('loginSuccessModal');
    function showLoading(show){modal.classList.toggle('open',show);modal.classList.remove('is-complete');modal.setAttribute('aria-hidden',String(!show));login.setAttribute('aria-pressed',String(!show));loading.setAttribute('aria-pressed',String(show));if(show){doc.getElementById('loginLoadingTitle').textContent='Cargando tu experiencia…';doc.getElementById('loginSuccessText').textContent='Un año, con la ayuda de Dios, seguimos creciendo juntos.';doc.getElementById('loginLoadingStatus').textContent='Vista previa de la pantalla de carga'}}
    login?.addEventListener('click',()=>showLoading(false));loading?.addEventListener('click',()=>showLoading(true));
    doc.addEventListener('keydown',event=>{if(event.key==='Escape'){showLoading(false);loading?.focus()}});
   }
  }
  if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',affiliates,{once:true});else affiliates();
  try{const saved=JSON.parse(win.localStorage.getItem('ZIMA_ANNIVERSARY_CONFIG')||'null');if(saved?.config)config=saved.config}catch(e){}
  function apply(){
   clearTimeout(timer);doc.documentElement.classList.toggle('anniversary-active',preview||isActive(config,Date.now()+offset));
   doc.documentElement.classList.toggle('anniversary-preview',preview);
   const boundaries=[Date.parse(config.startDate+'T00:00:00-05:00'),config.endDate?Date.parse(config.endDate+'T00:00:00-05:00'):Infinity].filter(t=>t>Date.now()+offset);
   if(boundaries.length)timer=setTimeout(apply,Math.min(2147483647,Math.min(...boundaries)-Date.now()-offset+1));
  }
  apply();
  if(preview)return;
  const callback='__zimaAnniversaryConfig',script=doc.createElement('script');
  const timeout=setTimeout(cleanup,12000);
  function cleanup(){clearTimeout(timeout);delete win[callback];script.remove()}
  win[callback]=result=>{
   if(result?.ok&&result.config){config=result.config;offset=Number(result.serverNow)-Date.now();if(!Number.isFinite(offset))offset=0;try{win.localStorage.setItem('ZIMA_ANNIVERSARY_CONFIG',JSON.stringify({config}))}catch(e){}apply()}
   cleanup();
  };
  script.onerror=cleanup;
  script.src='https://script.google.com/macros/s/AKfycbxUzp6L4mSFG_hA4COENAvRZq6xXVtUlfOLTBdSP8H8q0YT6OesOXb2LJ2AvaY8pBP83Q/exec?action=temaaniversario&callback='+callback;
  doc.head.appendChild(script);
 }
 return {defaults,isActive,bootstrap};
});
