const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const {vigentes}=require('./notificaciones.js');
const now=Date.now(),ttl=900000;
assert.deepEqual(vigentes([{id:'expired',createdAt:now-ttl,expiresAt:now},{id:'valid',createdAt:now-1,expiresAt:now+ttl-1},{id:'future',createdAt:now+1,expiresAt:now+ttl},{id:'too-long',createdAt:now-1,expiresAt:now+ttl}],now).map(r=>r.id),['valid']);
class Clock extends Date{static now(){return now}}
let user={usuario:'jefe',rol:'JEFE',permisos:['historial']},data=[];
const ctx=vm.createContext({Date:Clock,console,PropertiesService:{getScriptProperties:()=>({getProperty:()=>null})}});
vm.runInContext(fs.readFileSync(__dirname+'/code.gs','utf8'),ctx);
ctx.obtenerContextoUsuario_=()=>({ok:true,sesion:user});ctx.peajesPermitidosUsuario_=()=>['FRAGUA'];
ctx.getSpreadsheet_=()=>({getSheetByName:()=>({getLastRow:()=>data.length+1,getRange:(start,col,count)=>({getValues:()=>data.slice(start-2,start-2+count)})})});
const row=(type,peaje,time=now-1000)=>[new Date(time),type,'CR-1','','operador','Detalle privado','email privado',JSON.stringify({peaje})];
data=[row('CERTIFICADO_RECAUDO','Fragua',now-ttl),row('CERTIFICADO_RECAUDO','Fragua'),row('CERTIFICADO_RECAUDO','Zaragoza'),row('USER_CREATED',''),row('FOSEVI_RATE','')];
let result=ctx.apiGet({action:'notificaciones'});assert(result.ok);assert.equal(result.rows.length,1);assert.equal(result.rows[0].title,'Certificado creado');assert.equal(result.rows[0].expiresAt,now-1000+ttl);assert(!JSON.stringify(result).includes('privado'));
user={usuario:'admin',rol:'ADMIN'};assert.equal(ctx.listarNotificaciones_({}).rows.length,4);
user={usuario:'otro',rol:'JEFE',permisos:[]};assert.equal(ctx.listarNotificaciones_({}).rows.length,0);
user={usuario:'jefe',rol:'JEFE',permisos:['historial']};data=Array.from({length:450},()=>row('CERTIFICADO_RECAUDO','Fragua'));assert.equal(ctx.listarNotificaciones_({}).rows.length,450,'More than one block is read within the time window');
ctx.obtenerContextoUsuario_=()=>({ok:false,error:'Sin sesión'});assert(!ctx.listarNotificaciones_({}).ok);
console.log('OK: expiration at 15 minutes, permissions, authorized stations, private data omitted, pagination and session.');
