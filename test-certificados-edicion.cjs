const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(__dirname+'/certificados-manual.js','utf8');
async function check(edit){
 let ready,release;const calls=[];
 const nodes={};const node=()=>({value:'',options:[],hidden:false,textContent:'',setAttribute(){},addEventListener(){},focus(){},contains(){return false},closest(){return {hidden:false,after(){}}}});
 const group=node();group.querySelectorAll=()=>[];group.querySelector=key=>nodes[key]??=(node());
 const ctx=vm.createContext({console,ZimaAccess:{puede:()=>false},URLSearchParams,location:{search:edit?'?editar=CR-1':''},SESSION:{token:'session'},autorizado:()=>true,document:{addEventListener:(name,fn)=>{if(name==='zima:ready')ready=fn},createElement:()=>group,querySelector:()=>null},window:{},$:id=>nodes[id]??=node(),apiGet:()=>new Promise(resolve=>release=resolve),ZimaCertificados:{station:s=>s},esc:s=>s,aviso:msg=>calls.push(msg)});
 vm.runInContext(source,ctx);
 ctx.cargar=async()=>{calls.push('historial')};
 ctx.cargarResumenSistema=async()=>{calls.push('filas nuevas')};
 ctx.editarGuardado=async id=>{calls.push('editar '+id)};
 const pending=ready();assert.deepEqual(calls,[]);
 release({ok:true,peajes:[{nombre:'Fragua'}]});await pending;
 assert.deepEqual(calls,edit?['historial','editar CR-1']:['historial','filas nuevas']);
}
(async()=>{await check(true);await check(false);console.log('OK: la edicion espera los peajes y no reconstruye filas vacias despues de cargar el certificado.');})().catch(e=>{console.error(e);process.exitCode=1});
