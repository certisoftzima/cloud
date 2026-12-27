const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(__dirname+'/usuarios.js','utf8');
const html=fs.readFileSync(__dirname+'/usuarios.html','utf8');
assert(html.includes('id="accountLoading" role="status"'));
assert(html.includes('class="account-workspace" hidden'));
async function check(cachedAdmin,confirmedAdmin){
 const nodes={},calls=[];
 const node=id=>nodes[id]??={children:[],value:id==='pageSize'?'10':'',hidden:id==='.account-workspace',
  addEventListener(){},querySelectorAll(){return []},querySelector(){return null},setAttribute(){},removeAttribute(){}};
 const document={getElementById:node,querySelector:q=>q.endsWith(".expanded")?null:node(q),querySelectorAll:()=>[],addEventListener(){}};
 let authorize;
 const access={usuario:{granAdmin:cachedAdmin},ready:new Promise(resolve=>authorize=resolve),
  api:async action=>{calls.push(action);return {ok:true,usuarios:[{USUARIO:'prueba',NOMBRE:'Prueba',ROL:'JEFE'}]}}};
 const pending=vm.runInNewContext(source,{document,ZimaAccess:access,ZimaUI:{escapeHtml:String}});
 await Promise.resolve();
 assert.equal(node('accountLoading').hidden,false);
 assert.equal(node('.account-workspace').hidden,true);
 assert.equal(node('users').innerHTML,undefined);
 assert.equal(calls.length,cachedAdmin?1:0);
 access.usuario.granAdmin=confirmedAdmin;
 authorize(true);await pending;
 assert.equal(node('accountLoading').hidden,true);
 if(confirmedAdmin){
  assert.match(node('users').innerHTML,/prueba/);
  assert.deepEqual(calls,['usuarios']);
  await node('refresh').onclick();
  assert.deepEqual(calls,['usuarios','usuarios']);
 }else assert.equal(node('users').innerHTML,undefined);
}
(async()=>{
 for(const cached of [true,false])for(const current of [true,false])await check(cached,current);
 console.log('OK: carga anticipada, datos ocultos hasta confirmar acceso, permisos revocados y actualización.');
})().catch(e=>{console.error(e);process.exitCode=1});