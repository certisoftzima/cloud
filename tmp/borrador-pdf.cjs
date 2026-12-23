const fs=require('fs');
const {createRequire}=require('module');
const {chromium}=createRequire('C:/Users/USUARIO/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/index.js')('playwright');
(async()=>{
fs.mkdirSync('output/pdf',{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
try {const page=await browser.newPage({viewport:{width:794,height:1123},deviceScaleFactor:1});
await page.setContent(`<!doctype html><html lang="es"><meta charset="utf-8"><style>
@page{size:A4;margin:0}*{box-sizing:border-box}body{margin:0;padding:60px 52px;font:14px Arial;color:#203047}header{border-bottom:3px solid #294761;padding-bottom:22px;display:flex;justify-content:space-between;align-items:center}.brand{font-size:23px;font-weight:bold}.sub{font-size:11px;color:#637184;margin-top:7px}.tag{border:1px solid #b6c2cc;padding:8px 12px;font-size:11px;letter-spacing:1px}h1{font-size:23px;margin:35px 0 9px}p{line-height:1.6}.intro{color:#637184;margin-top:0}.info{background:#f3f6f8;padding:20px;margin:27px 0;line-height:1.9}table{border-collapse:collapse;width:100%;font-size:12px}th{background:#294761;color:white;text-align:right;padding:15px 10px}th:first-child,td:first-child{text-align:left}td{padding:16px 10px;text-align:right;border-bottom:1px solid #dce3e8}tfoot td{background:#edf2f6;font-weight:bold;border-top:2px solid #294761}.formula{font-size:12px;color:#526478;margin-top:16px}.sign{margin-top:60px;line-height:1.7}.note{margin-top:58px;padding-top:15px;border-top:1px solid #dce3e8;font-size:11px;color:#68788a}footer{position:absolute;bottom:42px;left:52px;right:52px;font-size:10px;color:#7d8996;display:flex;justify-content:space-between}
</style><header><div><div class="brand">ZIMA SEGURIDAD LTDA.</div><div class="sub">NIT 900464667-8</div></div><div class="tag">BORRADOR</div></header>
<h1>CERTIFICACIÓN DE RECAUDO</h1><p class="intro">Formato unificado para todas las concesiones</p>
<div class="info"><b>Concesión:</b> [Nombre de la concesión]<br><b>NIT:</b> [NIT de la concesión]<br><b>Periodo:</b> Del 1 al 3 de diciembre de 2026<br><b>Peaje:</b> [Nombre del peaje]</div>
<table><thead><tr><th>Fecha de recaudo</th><th>Recaudo total</th><th>IP/REV</th><th>Efectivo</th></tr></thead><tbody><tr><td>01/12/2026</td><td>$10.000.000</td><td>$2.000.000</td><td>$8.000.000</td></tr><tr><td>02/12/2026</td><td>$12.000.000</td><td>$3.000.000</td><td>$9.000.000</td></tr><tr><td>03/12/2026</td><td>$11.000.000</td><td>$1.500.000</td><td>$9.500.000</td></tr></tbody><tfoot><tr><td>TOTAL</td><td>$33.000.000</td><td>$6.500.000</td><td>$26.500.000</td></tr></tfoot></table>
<p class="formula">Recaudo total = IP/REV + Efectivo. Valores en pesos colombianos.</p><p>Se certifican los valores relacionados para el periodo indicado.</p>
<div class="sign">Atentamente,<br><br><b>[Nombre del responsable]</b><br>Jefe de Recaudo<br>ZIMA Seguridad Ltda.</div>
<div class="note">Documento de ejemplo para revisión del formato. Los valores son ilustrativos y no corresponden a una certificación emitida.</div><footer><span>CERTISOFZIMA · Propuesta de formato</span><span>Página 1 de 1</span></footer></html>`);
await page.pdf({path:'output/pdf/borrador-certificacion-recaudo.pdf',format:'A4',printBackground:true});
await page.screenshot({path:'tmp/borrador-certificacion.png',fullPage:true});
console.log('PDF generado');}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
