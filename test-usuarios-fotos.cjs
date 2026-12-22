const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(__dirname+'/zima-ui.js','utf8'),start=source.indexOf('  function renderAvatar('),end=source.indexOf('  function fixMojibake(',start),images=[];
const ctx=vm.createContext({document:{createElement:()=>{const img={style:{}};images.push(img);return img}}});
vm.runInContext('function byId(x){return x}'+source.slice(start,end),ctx);
function target(){let html='';return {children:[],get innerHTML(){return html},set innerHTML(v){html=v;this.children=[]},replaceChildren(...nodes){this.children=nodes;html=''}}}
const avatar=target();ctx.renderAvatar(avatar,'');assert(avatar.innerHTML.includes('fill:#111'));assert.equal(images.length,0);
ctx.renderAvatar(avatar,'data:image/jpeg;base64,YQ==');const valid=images.at(-1);valid.onload();assert.equal(avatar.children[0],valid);
ctx.renderAvatar(avatar,'https://example.test/photo.png');images.at(-1).onerror();assert(avatar.innerHTML.includes('<svg'));
ctx.renderAvatar(avatar,'javascript:alert(1)');assert(avatar.innerHTML.includes('<svg'));assert.equal(images.length,2);
ctx.renderAvatar(avatar,'https://example.test/old.jpg');const stale=images.at(-1);ctx.renderAvatar(avatar,'');stale.onload();assert(avatar.innerHTML.includes('<svg'),'a late image must not restore a removed photo');
const backend=vm.createContext({});vm.runInContext(fs.readFileSync(__dirname+'/code.gs','utf8'),backend);
backend.getSpreadsheet_=()=>({});backend.prepararHojaUsuarios_=()=>({});backend.obtenerUsuariosDesdeHoja_=()=>[{USUARIO:'with-sheet',FOTO:'data:image/jpeg;base64,YQ==',CONTRASENA:'secret'},{USUARIO:'with-backup',FOTO:'',CONTRASENA:'secret'},{USUARIO:'without',FOTO:''}];
backend.PropertiesService={getScriptProperties:()=>({getProperty:key=>key==='ZIMA_FOTO_with-backup'?'data:image/png;base64,Yg==':null})};
const users=backend.listarUsuariosInterno_();assert.equal(users[0].FOTO,'data:image/jpeg;base64,YQ==');assert.equal(users[1].FOTO,'data:image/png;base64,Yg==');assert.equal(users[2].FOTO,'');assert(users.every(u=>!('CONTRASENA' in u)));
console.log('OK: saved and backed-up photos, black silhouette, failed/invalid images and stale requests, no password exposure.');

// The header must use the server profile, including an explicitly removed photo.
const page=fs.readFileSync(__dirname+'/certificacion-recaudo.html','utf8');
const profileContext=vm.createContext({window:{ZimaAccess:{usuario:{foto:'https://example.test/saved.png'}}},SESSION:{foto:'https://example.test/old.png'}});
const profileFunction=page.match(/function fotoPerfilActual\(\)\{[^\n]+\}/)[0];
vm.runInContext(profileFunction,profileContext);
assert.equal(profileContext.fotoPerfilActual(),'https://example.test/saved.png');
profileContext.window.ZimaAccess.usuario.foto='';assert.equal(profileContext.fotoPerfilActual(),'');
profileContext.window.ZimaAccess.usuario={};assert.equal(profileContext.fotoPerfilActual(),'https://example.test/old.png');
assert(page.includes("foto:RAW.foto??''"));assert(page.includes("renderAvatar($('avatar'),fotoPerfilActual()"));
console.log('OK: certificate header displays the saved server photo, respects removal and falls back to its own session.');
