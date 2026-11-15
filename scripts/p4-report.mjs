import { readFileSync,writeFileSync,mkdirSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname } from "node:path";

const inFile="reports/p4/results.json",outFile="reports/p4/RESUMO.md";
let data;
try{data=JSON.parse(readFileSync(inFile,"utf8"));}
catch(error){
 console.error("P4: nenhum resultado JSON legível. Execute npm run test:p4:all antes de gerar o relatório.");
 process.exitCode=2;
}
if(data){
 const rows=[];
 function walk(suite,parents=[]){
  const location=[...parents,suite.title].filter(Boolean).join(" / ");
  for(const spec of suite.specs||[]){
   for(const item of spec.tests||[]){
    const results=item.results||[];
    const last=results[results.length-1];
    rows.push({
     title:spec.title,location,status:last?.status||item.status||"skipped",
     project:item.projectName||"chromium",
     duration:results.reduce((sum,r)=>sum+(Number(r.duration)||0),0)
    });
   }
  }
  for(const child of suite.suites||[])walk(child,[...parents,suite.title]);
 }
 for(const suite of data.suites||[])walk(suite);
 let sha="NAO_VERIFICADO";
 try{sha=execFileSync("git",["rev-parse","HEAD"],{encoding:"utf8"}).trim();}
 catch{}
 const matrix=rows.filter(r=>r.title.includes("[P4-M]"));
 const smoke=rows.filter(r=>/^P4-S\d+/.test(r.title));
 const perf=rows.filter(r=>/^P4-P\d+/.test(r.title));
 const fix=rows.filter(r=>/^P4-F\d+/.test(r.title));
 const p6=rows.filter(r=>/^P6-J\d+/.test(r.title));
 const tally=status=>rows.filter(r=>r.status===status).length;
 const failed=rows.filter(r=>r.status!=="passed");
 const lines=[
 "# GRADIP — Resumo automático P4 (Playwright / axe)",
 "",
 "Gerado em: "+new Date().toISOString(),
 "SHA Git local: `"+sha+"`",
 "Executor: Playwright Chromium local; dev servers aluno (5187) e servidores (5188).",
 "Evidência: `reports/p4/results.json` e `reports/p4/html` — artefatos locais, não versionar.",
 "",
 "## Cobertura",
 "",
 "| Categoria | Executados | Esperados |",
 "|---|---:|---:|",
 "| Matriz 19 rotas × 7 larguras × 2 temas (+ axe) | "+matrix.length+" | 266 |",
 "| Jornadas sintéticas | "+smoke.length+" | >= 13 |",
 "| Benchmark DOM sintético | "+perf.length+" | 1 |",
 "| Regressões direcionadas P4-F01–F06 | "+fix.length+" | 6 |",
 "| Conteúdo e hierarquia P6-J01–J03 | "+p6.length+" | 4 |",
 "| Total | "+rows.length+" | 290 |",
 "",
 "## Resultados",
 "",
 "- PASS: **"+tally("passed")+"**",
 "- FAIL: **"+tally("failed")+"**",
 "- SKIP: **"+tally("skipped")+"**",
 "- INTERRUPTED/TIMEDOUT/OUTROS: **"+rows.filter(r=>!["passed","failed","skipped"].includes(r.status)).length+"**",
 "- Cobertura matriz completa: **"+(matrix.length===266?"sim":"NÃO")+"**",
 "- Duração somada de casos: **"+(rows.reduce((sum,r)=>sum+r.duration,0)/1000).toFixed(1)+" s** (não mede performance da aplicação)",
 "",
 "## Falhas / casos não aprovados",
 "",
 ...(failed.length?failed.map(x=>"- "+x.status+": "+x.title):["Nenhuma no arquivo JSON lido."]),
 "",
 "## Gates manuais que o resultado NÃO cobre",
 "",
 "- NVDA/Firefox, VoiceOver/Safari e validação por pessoas representativas.",
 "- Zoom real 200%/400%, espaçamento de texto, navegação em teclado físico e alvos de toque.",
 "- Autorização institucional de divulgação do snapshot 2027/1 (CFUX-015).",
 "- Operações acadêmicas reais, backend/autenticação, auditoria transacional ou certificação WCAG.",
 "- CWV em campo (LCP/INP/CLS p75) e desempenho do algoritmo real sob 500/5000 disciplinas.",
 "",
 "## Parecer automático",
 "",
 matrix.length===266&&smoke.length===13&&perf.length===1&&fix.length===6&&p6.length===4&&failed.length===0&&rows.length===290?
 "**BATERIA AUTOMÁTICA CONCLUÍDA SEM FALHAS NO ARQUIVO LOCAL**. Não equivale a homologação P4 integral.":
 "**BATERIA INCOMPLETA OU COM FALHAS. Não homologar P4; analisar anexos/screenshot locais e corrigir em PR.**",
 ""
 ];
 mkdirSync(dirname(outFile),{recursive:true});
 writeFileSync(outFile,lines.join("\n"),"utf8");
 console.log("P4: relatório "+outFile+" ("+rows.length+" casos, "+tally("passed")+" pass, "+failed.length+" pendentes).");
}
