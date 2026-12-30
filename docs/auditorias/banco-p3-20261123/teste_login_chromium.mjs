// Chromium real; todos os destinos HTTPS interceptados, Google/API ficticios.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const {chromium}=await import(process.argv[2]?pathToFileURL(process.argv[2]).href:'playwright');
const browser=await chromium.launch({headless:true,executablePath:process.argv[3]||undefined,args:['--no-sandbox']});
try{
 const c=await browser.newContext(),page=await c.newPage();
 const origem='https://gradip-servidores-beta.gradip-usp.workers.dev',base='https://gradip-banco-homologacao.gradip-usp.workers.dev';
 const token='FICTICIO_GOOGLE_NAO_LOGAR',cookie='A'.repeat(43);let post=0,del=0,cookieRecebido=false;
 const logs=[];page.on('console',m=>logs.push(m.text()));
 await page.route('**/*',async route=>{
   const r=route.request(),url=r.url();
   if(url===origem+'/')return route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><html><head></head><body>Portal ficticio</body></html>'});
   if(url==='https://accounts.google.com/gsi/client')return route.fulfill({status:200,contentType:'text/javascript',body:`window.google={accounts:{id:{initialize(o){window.__callback=o.callback},renderButton(e){const b=document.createElement('button');b.textContent='Google ficticio';b.onclick=()=>window.__callback({credential:'${token}'});e.appendChild(b)}}}};`});
   assert.equal(url,base+'/api/sessao');
   const headers={'access-control-allow-origin':origem,'access-control-allow-credentials':'true','access-control-allow-methods':'POST, DELETE','access-control-allow-headers':'content-type,x-gradip-requisicao'};
   if(r.method()==='OPTIONS')return route.fulfill({status:204,headers});
   if(r.method()==='POST'){
     post++;assert.equal(JSON.parse(r.postData()).credencial,token);
     return route.fulfill({status:200,headers:{...headers,'content-type':'application/json','set-cookie':`__Host-gradip_sessao=${cookie}; Path=/; Secure; HttpOnly; SameSite=Strict`},body:JSON.stringify({resposta:'SUCESSO',portal:'EQUIPE',vinculacao:'MANUAL',vinculada:true,expira_em:'2026-11-23T23:00:00.000Z'})});
   }
   assert.equal(r.method(),'DELETE');del++;cookieRecebido=(await r.headerValue('cookie'))?.includes('__Host-gradip_sessao='+cookie)===true;
   return route.fulfill({status:cookieRecebido?200:401,headers:{...headers,'content-type':'application/json','set-cookie':'__Host-gradip_sessao=; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=0'},body:JSON.stringify(cookieRecebido?{resposta:'SUCESSO'}:{erro:'SESSAO_AUSENTE'})});
 });
 await page.goto(origem+'/');
 const script=readFileSync(new URL('./login_console_p3.js',import.meta.url),'utf8').replace('__CLIENTE_JSON__',JSON.stringify('123-clienteFicticio.apps.googleusercontent.com'));
 await page.evaluate(script);
 await page.getByRole('button',{name:'Google ficticio'}).click();
 await page.waitForFunction(()=>document.querySelector('textarea')?.value.includes('"login_p3":"OK"'));
 const resultado=JSON.parse(await page.locator('textarea').inputValue());
 assert.equal(resultado.login_p3,'OK');assert.equal(resultado.vinculacao,'MANUAL');assert.ok(cookieRecebido);assert.equal(post,1);assert.equal(del,1);
 assert.ok(!logs.join().includes(token));assert.ok(!logs.join().includes(cookie));
 assert.equal((await c.cookies(base)).filter(x=>x.name==='__Host-gradip_sessao').length,0);
 console.log(JSON.stringify({ensaio:'Chromium real com Google/API simulados',ok:true,login:'OK',vinculacao:'MANUAL',cookie_entre_origens:'ENVIADO',cookie_httpOnly:'REMOVIDO_NA_SAIDA',tokens_nos_logs:false,google_real:false,operacoes_remotas:0}));
}finally{await browser.close();}
