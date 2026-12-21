const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(__dirname+'/certificados-accesos.js','utf8');
const guard=source.slice(source.indexOf(' function startSessionGuard(){'),source.lastIndexOf('})();'));
function fixture(){
 let now=1000000,clears=0,reloads=0,response={ok:true};
 const session={token:'original'},key='ZIMA_ACTIVITY_original',data=new Map([['ZIMA360_SESION',JSON.stringify(session)],[key,String(now)]]),localReasons=new Map(),events={},windowEvents={},calls=[],redirects=[],timers=[];
 function element(){return {children:[],style:{},hidden:false,textContent:'',events:{},setAttribute(){},append(...nodes){this.children.push(...nodes)},addEventListener(type,fn){this.events[type]=fn}}}
 const body=element(),document={hidden:false,body,documentElement:{classList:{remove(){}}},querySelectorAll:()=>[],createElement:element,addEventListener(type,fn,options){(events[type]||=[]).push({fn,options})}};
 class Clock extends Date{static now(){return now}}
 const localStorage={getItem:k=>data.get(k)||null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
 const ctx=vm.createContext({Date:Clock,document,session,localStorage,sessionStorage:{setItem:(k,v)=>localReasons.set(k,v)},ZimaUI:{clearSession(){clears++;data.delete('ZIMA360_SESION')}},location:{replace:url=>redirects.push(url),reload(){reloads++}},api:async action=>{calls.push(action);if(response instanceof Error)throw response;return response},setInterval:fn=>timers.push(fn),window:{addEventListener:(type,fn)=>windowEvents[type]=fn}});
 vm.runInContext(guard+'\nstartSessionGuard();',ctx);
 return {body,data,events,calls,redirects,localReasons,windowEvents,get clears(){return clears},get reloads(){return reloads},set response(value){response=value},advance:ms=>now+=ms,tick:()=>timers[0]?.(),async activity(type='pointermove'){for(const event of events[type]||[])event.fn({isTrusted:true});await Promise.resolve()},flush:()=>new Promise(resolve=>setImmediate(resolve))};
}
(async()=>{
 let f=fixture();
 for(const type of ['pointermove','input','scroll','wheel'])assert(f.events[type][0].options.capture,'Internal events are captured even when they do not bubble');
 for(let i=0;i<72;i++){f.advance(10000);await f.activity(['pointermove','input','scroll'][i%3]);f.tick();await f.flush()}
 assert.equal(f.redirects.length,0,'Working for 12 minutes must not trigger inactivity logout');assert(f.calls.filter(c=>c==='sesion').length>=10);
 f=fixture();f.advance(270000);f.tick();assert(f.body.children[0].children[0].textContent.includes('30 segundos'));
 f.body.children[0].children[1].events.click({isTrusted:true});await f.flush();assert(f.body.children[0].hidden);f.advance(299999);f.tick();assert.equal(f.redirects.length,0);f.advance(1);f.tick();assert.equal(f.redirects.length,1);assert(f.localReasons.get('ZIMA_LOGOUT_REASON').includes('5 minutos'));f.tick();assert.equal(f.clears,1);
 for(const failure of [{ok:false,error:'Servicio temporalmente no disponible'},new Error('Sin red')]){
  f=fixture();f.response=failure;f.advance(46000);await f.activity();await f.flush();assert.equal(f.redirects.length,0,'Network or generic service failure must not log out');assert.equal(f.clears,0);
  f.response={ok:true};f.advance(46000);await f.activity();await f.flush();assert(f.body.children[0].hidden,'Recovered connection clears the warning');
 }
 f=fixture();f.response={ok:false,error:'La sesión ha expirado. Inicie sesión nuevamente.'};f.advance(46000);await f.activity();await f.flush();assert.equal(f.redirects.length,1,'A confirmed invalid session is revoked');
 f=fixture();const next=JSON.stringify({token:'new-session'});f.data.set('ZIMA360_SESION',next);f.windowEvents.storage({key:'ZIMA360_SESION',newValue:next});assert.equal(f.reloads,1);assert.equal(f.clears,0);assert.equal(f.data.get('ZIMA360_SESION'),next);assert(!f.calls.includes('logout'));
 f=fixture();f.data.delete('ZIMA_ACTIVITY_original');f.tick();assert.equal(f.redirects.length,0,'Missing activity key alone is not a logout');
 console.log('OK: activity beyond five minutes, internal scroll/input, idle warning and continuation, network recovery, confirmed expiry and cross-tab session protection.');
})().catch(error=>{console.error(error);process.exitCode=1});
