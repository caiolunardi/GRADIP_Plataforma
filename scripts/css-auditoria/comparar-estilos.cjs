// Todas as propriedades computadas, todos os elementos (inclusive ::before/::after), todas as rotas.
const {chromium}=require('playwright');
(async()=>{
 const {modulos,perfilDoModulo}=await import(require('path').resolve(__dirname,'../../src/modules/catalog.js'));
 const routes=modulos.filter(m=>m.id!=="inicio").map(m=>[perfilDoModulo(m.id),m.id]);
 const b=await chromium.launch();const seen={};
 const get=async(u,aud,id,w,t,st)=>{const p=await b.newPage({viewport:{width:w,height:900},colorScheme:t});await p.goto(u+'/#/'+aud+'/'+id);await p.waitForTimeout(200);
  if(st==='prefs')await p.click('.prefs-menu > summary');
  if(st==='ficha'){await p.locator('[data-action="person"]').first().click();await p.waitForTimeout(100);}
  if(st==='erros'){await p.click('[data-action="demo-submit"]');await p.waitForTimeout(100);}
  if(st==='abas'){await p.click('.prefs-menu > summary');await p.click('[data-action="toggle-layout"]');await p.keyboard.press('Escape');}
  await p.waitForTimeout(500);
  const r=await p.evaluate(()=>{const out=[];for(const el of document.querySelectorAll("body *"))for(const ps of [null,'::before','::after']){const c=getComputedStyle(el,ps);if(ps&&c.content==='none')continue;const o={};for(const k of c)o[k]=c.getPropertyValue(k);out.push([el.tagName+'.'+(typeof el.className==='string'?el.className:'')+(ps||''),o]);}return out;});
  await p.close();return r;};
 const cases=[];
 for(const [a,i] of routes)for(const w of [360,768,1440])for(const t of ['light','dark'])cases.push([a,i,w,t,'']);
 for(const w of [360,1440])for(const t of ['light','dark'])for(const [a,i,st] of [['aluno','abertura-form','prefs'],['servidor','pessoas','ficha'],['aluno','abertura-form','erros'],['servidor','pessoas','abas'],['aluno','grade-aluno','abas']])cases.push([a,i,w,t,st]);
 for(const [a,i,w,t,st] of cases){
  const x=await get(process.argv[2],a,i,w,t,st),y=await get(process.argv[3],a,i,w,t,st);
  if(x.length!==y.length){console.log('NUM',a,i,w,t,st,x.length,y.length);continue;}
  x.forEach((e,j)=>{for(const k in e[1])if(e[1][k]!==y[j][1][k]){const s=e[0]+' | '+k+': '+e[1][k]+' → '+y[j][1][k];(seen[s]=seen[s]||[]).length<3&&seen[s].push(i+'@'+w+t[0]+st);}});
 }
 await b.close();
 const keys=Object.keys(seen);require('fs').writeFileSync(process.argv[4]||'estilos-diferencas.txt',keys.map(k=>k+' ['+seen[k].join(' ')+']').join('\n'));console.log(keys.length,'diferenças em',cases.length,'casos');
})();
