const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
(async()=>{
 const docEvents={},winEvents={},button={dataset:{printId:'C1'},disabled:true,title:''};
 let cloud=true,deferred=null;
 const ctx={console,certificados:[{id:'C1',estado:'APROBADO'}],certificadoActual:null,descargarPDF(){},aviso(){},location:{pathname:'/test.html'},setInterval(){},MutationObserver:class{observe(){}},ZimaAccess:{ready:Promise.resolve(true),usuario:{granAdmin:false},api:async()=>deferred?await deferred:{ok:true,config:{printEnabled:cloud}}},document:{hidden:false,addEventListener:(k,fn)=>{docEvents[k]=fn},querySelectorAll:()=>[button],getElementById:()=>null,querySelector:()=>({})},addEventListener:(k,fn)=>{winEvents[k]=fn}};
 ctx.window=ctx;vm.createContext(ctx);vm.runInContext(fs.readFileSync(__dirname+'/certificados-impresion.js','utf8'),ctx);
 const tick=()=>new Promise(resolve=>setImmediate(resolve));await tick();assert.equal(button.disabled,false,'La consulta inicial habilita el botón');
 docEvents['zima:system-config']({detail:{printEnabled:false}});assert.equal(button.disabled,true,'La revocación se aplica inmediatamente');
 docEvents['zima:system-config']({detail:{printEnabled:true}});assert.equal(button.disabled,false,'El guardado habilita sin recargar');
 let resolveOld;deferred=new Promise(resolve=>{resolveOld=resolve});winEvents.focus();docEvents['zima:system-config']({detail:{printEnabled:false}});resolveOld({ok:true,config:{printEnabled:true}});await tick();assert.equal(button.disabled,true,'Una lectura anterior no revierte el cambio nuevo');
 deferred=null;cloud=true;winEvents.storage({key:'ZIMA_SYSTEM_CONFIG_CHANGED'});await tick();assert.equal(button.disabled,false,'El cambio de otra pestaña se verifica con la nube');
 cloud=false;winEvents.focus();await tick();assert.equal(button.disabled,true,'Volver a la ventana consulta el estado actual');
 console.log('Sincronización inmediata, entre pestañas y protección contra respuestas antiguas correctas.');
})().catch(e=>{console.error(e);process.exitCode=1});
