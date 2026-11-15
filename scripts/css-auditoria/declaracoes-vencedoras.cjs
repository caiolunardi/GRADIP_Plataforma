// Mede, pelo Chrome (CDP), quais declarações CSS vencem a cascata em algum
// elemento/pseudo-elemento, em todas as rotas, larguras, temas e estados.
// Saída: JSON com, por arquivo-fonte, as declarações que venceram ao menos uma vez
// e as que casaram mas nunca venceram.
const {chromium}=require('playwright');const fs=require('fs');
const BASE=process.argv[2]||'http://127.0.0.1:5199';
(async()=>{
 const {modulos,perfilDoModulo}=await import(require('path').resolve(__dirname,'../../src/modules/catalog.js'));
 const routes=modulos.filter(m=>m.id!=="inicio").map(m=>[perfilDoModulo(m.id),m.id]);
 const b=await chromium.launch();
 const won=new Set(),matched=new Map(),declText=new Map();
 const sheetFile={};
 async function analyze(p,cdp){
  const {root}=await cdp.send('DOM.getDocument',{depth:-1});
  const {nodeIds}=await cdp.send('DOM.querySelectorAll',{nodeId:root.nodeId,selector:'body, body *'});
  for(const nodeId of nodeIds){
   let r;try{r=await cdp.send('CSS.getMatchedStylesForNode',{nodeId});}catch{continue;}
   const groups=[{rules:r.matchedCSSRules||[],inline:r.inlineStyle}];
   for(const pe of r.pseudoElements||[])groups.push({rules:pe.matches||[],inline:null});
   for(const g of groups){
    // ordem crescente de prioridade (cascata normal), como o DevTools usa
    const decls=[];
    g.rules.forEach((m,ri)=>{
     const st=m.rule.style;if(!st.styleSheetId||!sheetFile[st.styleSheetId])return;
     const file=sheetFile[st.styleSheetId];
     for(const pr of st.cssProperties){
      if(!pr.range||pr.disabled||pr.parsedOk===false)continue;
      const key=file+':'+pr.range.startLine+':'+pr.range.startColumn;
      declText.set(key,pr.text);
      const longs=(pr.longhandProperties&&pr.longhandProperties.length)?pr.longhandProperties.map(l=>l.name):[pr.name];
      for(const ln of longs)decls.push({key,prop:ln,imp:!!pr.important,ri,layer:sheetFile[st.styleSheetId+'#layer']});
      if(!matched.has(key))matched.set(key,0);
     }
    });
    const inlineProps=new Set((g.inline?.cssProperties||[]).filter(x=>x.text).map(x=>x.name));
    const byProp={};for(const d of decls)(byProp[d.prop]=byProp[d.prop]||[]).push(d);
    for(const [prop,ds] of Object.entries(byProp)){
     if(inlineProps.has(prop))continue;
     const imps=ds.filter(d=>d.imp);
     let w;
     if(imps.length){const minL=Math.min(...imps.map(d=>d.layer));const c=imps.filter(d=>d.layer===minL);w=c[c.length-1];}
     else w=ds[ds.length-1];
     won.add(w.key);
    }
   }
  }
 }
 const LAYERS=['tema','base','modulos','componentes','paginas','v3','ajustes','estados'];
 async function page(w,t){
  const ctx=await b.newContext({viewport:{width:w,height:900},colorScheme:t});
  const p=await ctx.newPage();const cdp=await ctx.newCDPSession(p);
  cdp.on('CSS.styleSheetAdded',async e=>{});
  await cdp.send('DOM.enable');await cdp.send('CSS.enable');
  return {p,cdp,ctx};
 }
 async function mapSheets(p,cdp){
  // associa styleSheetId -> arquivo via data-vite-dev-id do <style>
  const {root}=await cdp.send('DOM.getDocument',{depth:-1});
  const sheets=await p.evaluate(()=>[...document.styleSheets].map((s,i)=>({i,id:s.ownerNode?.getAttribute?.('data-vite-dev-id')||null})));
  return sheets;
 }
 const states=[null,'prefs','ficha','erros','abas','ajuda','grade-modal'];
 let cases=0;
 const JOBS=JSON.parse(process.argv[3]||'[]');
 for(const [t,w] of JOBS){
  const ctx=await b.newContext({viewport:{width:w,height:900},colorScheme:t});
  const p=await ctx.newPage();const cdp=await ctx.newCDPSession(p);
  p.on('dialog',d=>d.accept().catch(()=>{}));
  const pending={};
  cdp.on('CSS.styleSheetAdded',e=>{pending[e.header.styleSheetId]=e.header;});
  await cdp.send('DOM.enable');await cdp.send('CSS.enable');
  const resolveSheets=async()=>{
   for(const [id,h] of Object.entries(pending)){
    if(sheetFile[id]!==undefined)continue;
    sheetFile[id]=null;
    if(h.ownerNode){try{const {node}=await cdp.send('DOM.describeNode',{backendNodeId:h.ownerNode});const a=node.attributes||[];const k=a.indexOf('data-vite-dev-id');if(k>=0){const f=a[k+1].replace(/^.*?\/src\//,'src/');sheetFile[id]=f;
      const txt=(await cdp.send('CSS.getStyleSheetText',{styleSheetId:id})).text;const m=txt.match(/@layer\s+([a-z0-9-]+)\s*\{/);sheetFile[id+'#layer']=m?LAYERS.indexOf(m[1]):-1;}}catch{}}
   }
  };
  for(const [aud,id] of routes){
   await p.goto(BASE+'/#/'+aud+'/'+id);await p.waitForTimeout(250);await resolveSheets();
   await analyze(p,cdp);cases++;
   if(id==='grade'||id==='grade-aluno'){
    for(const vis of ['Agenda','Mapa de calor']){const bt=p.getByRole('button',{name:vis,exact:true});if(await bt.count()){await bt.first().click();await p.waitForTimeout(150);await analyze(p,cdp);cases++;}}
   }
  }
  p.setDefaultTimeout(8000);
  try{
  // estados
  await p.goto(BASE+'/#/aluno/abertura-form');await p.waitForTimeout(250);
  await p.click('.prefs-menu > summary');await analyze(p,cdp);await p.keyboard.press('Escape');
  await p.click('[data-action="open-help"]');await p.waitForTimeout(100);await analyze(p,cdp);await p.keyboard.press('Escape');
  await p.click('[data-action="demo-submit"]');await p.waitForTimeout(150);await analyze(p,cdp);
  await p.goto(BASE+'/#/aluno/exclusao-form');await p.waitForTimeout(200);
  const add=p.locator('[data-action="add-discipline"]');if(await add.count()){await add.first().click();await p.waitForTimeout(100);await analyze(p,cdp);}
  await p.goto(BASE+'/#/servidor/pessoas');await p.waitForTimeout(250);
  await p.locator('[data-action="person"]').first().click();await p.waitForTimeout(100);await analyze(p,cdp);await p.keyboard.press('Escape');
  await p.locator('[data-filter-text]').first().fill('zzz-nada');await p.waitForTimeout(100);await analyze(p,cdp);
  await p.goto(BASE+'/#/servidor/grade');await p.waitForTimeout(250);
  const aula=p.locator('[data-action="grade-detail"]:visible');if(await aula.count()){await aula.first().click();await p.waitForTimeout(150);await analyze(p,cdp);await p.keyboard.press('Escape');}
  await p.goto(BASE+'/#/servidor/pessoas');await p.waitForTimeout(200);
  await p.click('.prefs-menu > summary');await p.click('[data-action="toggle-layout"]');await p.keyboard.press('Escape');await p.waitForTimeout(150);
  for(const [aud,id] of routes.filter(r=>r[0]==='servidor').slice(0,4)){await p.goto(BASE+'/#/'+aud+'/'+id);await p.waitForTimeout(200);await analyze(p,cdp);}
  await p.goto(BASE+'/#/aluno/abertura-form');await p.waitForTimeout(200);await analyze(p,cdp);
  await p.click('.prefs-menu > summary');await p.click('[data-action="toggle-layout"]');await p.keyboard.press('Escape');
  // tela de escolha (laboratório)
  await p.goto(BASE+'/#/inicio');await p.waitForTimeout(200);await analyze(p,cdp);
  for(const tab of ['concluidos','relatorios']){await p.goto(BASE+'/#/servidor/gerenciador-trancamento');await p.waitForTimeout(150);const tb=p.locator(`[data-tab="${tab}"]`);if(await tb.count()){await tb.first().click();await p.waitForTimeout(100);await analyze(p,cdp);}}
  for(const tab of ['historico','colacao','emissao']){await p.goto(BASE+'/#/servidor/diplomas');await p.waitForTimeout(150);const tb=p.locator(`[data-tab="${tab}"]`);if(await tb.count()){await tb.first().click();await p.waitForTimeout(100);await analyze(p,cdp);}}
  for(const tab of ['curriculos','importacoes','preparacao','auditoria']){await p.goto(BASE+'/#/servidor/estrutura');await p.waitForTimeout(150);const tb=p.locator(`[data-tab="${tab}"]`);if(await tb.count()){await tb.first().click();await p.waitForTimeout(100);await analyze(p,cdp);}}
  }catch(e){process.stderr.write('ESTADO FALHOU '+t+' '+w+': '+String(e.message).split('\n')[0]+'\n');}
  await ctx.close();
  process.stderr.write(`${t} ${w} ok (${won.size} vencedoras / ${matched.size} casadas)\n`);
 }
 await b.close();
 const out={};
 for(const k of matched.keys()){const i=k.indexOf(':');const f=k.slice(0,i);(out[f]=out[f]||{won:[],dead:[]})[won.has(k)?'won':'dead'].push([k.slice(i+1),declText.get(k)]);}
 fs.writeFileSync(process.argv[4],JSON.stringify({won:[...won],matched:[...matched.keys()],text:Object.fromEntries(declText)}));
 for(const [f,v] of Object.entries(out))console.log(f,'vencem',v.won.length,'nunca vencem',v.dead.length);
})();
