const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(__dirname+'/code.gs','utf8');
function fixture(saved,active){
 const props={ZIMA_SPREADSHEET_ID:saved};let opened='',prepared=0;
 const ss={getId:()=> 'base-existente',getUrl:()=> 'https://docs.google.com/spreadsheets/d/base-existente/edit'};
 const c=vm.createContext({PropertiesService:{getScriptProperties:()=>({getProperty:k=>props[k],setProperty:(k,v)=>props[k]=v})},SpreadsheetApp:{getActiveSpreadsheet:()=>active?ss:null,openById:id=>{opened=id;if(id==='invalida')throw Error('Sin acceso');return ss}}});vm.runInContext(source,c);
 for(const name of ['prepararHojaUsuarios_','prepararHojaCertificadosRecaudo_','prepararHojaAuditoria_','prepararHojaSoporte_','hojaTickets_','prepararHojaTarifasFosevi_','prepararHojaValoresDiarios_'])c[name]=()=>{assert.equal(props.ZIMA_SPREADSHEET_ID,'base-existente');prepared++};
 return {c,props,get opened(){return opened},get prepared(){return prepared}};
}
let f=fixture('',true);assert(f.c.setupSistema().ok);assert.equal(f.props.ZIMA_SPREADSHEET_ID,'base-existente');assert.equal(f.prepared,7);
f=fixture('base-configurada',true);assert(f.c.setupSistema().ok);assert.equal(f.opened,'base-configurada');
f=fixture('',false);assert.throws(()=>f.c.setupSistema(),/ZIMA_SPREADSHEET_ID/);assert.equal(f.prepared,0);
f=fixture('invalida',true);assert.throws(()=>f.c.setupSistema(),/No se cambió la base/);assert.equal(f.props.ZIMA_SPREADSHEET_ID,'invalida');assert.equal(f.prepared,0);
f=fixture('',false);assert(f.c.setupSistema('https://docs.google.com/spreadsheets/d/base-existente/edit').ok);assert.equal(f.opened,'base-existente');
console.log('OK: configuración inicial, hoja vinculada, ID existente, enlace y errores sin cambiar de base.');
