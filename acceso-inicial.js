(function(){
 'use strict';
 // Muestra la estructura estática, sin consultar ni revelar datos protegidos.
 // Los scripts de datos y las acciones esperan la validación de ZimaAccess.ready.
 let token='';
 try{
  for(const storage of [localStorage,sessionStorage]){
   for(const key of ['ZIMA360_SESION','ZIMA_SESION','ZIMA_SESSION']){
    try{const value=JSON.parse(storage.getItem(key)||'{}');token=token||value.token||value.sessionToken||''}catch(e){}
   }
   token=token||storage.getItem('ZIMA360_SESSION_TOKEN')||storage.getItem('ZIMA_SESSION_TOKEN')||storage.getItem('ZIMA_TOKEN')||'';
  }
 }catch(e){}
 if(!token){location.replace('login.html');return}
 document.documentElement.classList.add('cert-shell-ready');
})();
