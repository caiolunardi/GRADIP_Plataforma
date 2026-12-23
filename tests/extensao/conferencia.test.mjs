// GRADIP Bridge: pacote, leitura do PDF e conferência, com histórico e regras
// fictícios. O pacote montado é o mesmo que o navegador carrega.
import {test,before,after} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtempSync,readFileSync,readdirSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import {montar,LEITOR} from '../../extensao/montar.mjs';
import {BRIDGE_ID,BRIDGE_ROTAS} from '../../shared/bridge.mjs';
import {URLS} from '../../laboratorio/pessoas-reais/portais.mjs';
import {alunoFicticio,pdfDe,regraFicticia} from './apoio/historico-ficticio.mjs';

const RAIZ=fileURLToPath(new URL('../..',import.meta.url));let dir,L,C,P,Q;
before(async()=>{dir=mkdtempSync(join(tmpdir(),'gradip-bridge-'));montar(dir);const m=f=>import(pathToFileURL(join(dir,f)).href);[L,C,P,Q]=[await m('leitura.js'),await m('conferencia.js'),await m('portal.js'),await m('consulta.js')];});
after(()=>rmSync(dir,{recursive:true,force:true}));
const ler=async(...h)=>{const r=await L.lerPdf(pdfDe(...h),pdfjs);assert.equal(r.erro,undefined);return r.historicos;};
const conferir=async(aluno,regras=[regraFicticia()])=>C.conferir((await ler(alunoFicticio(aluno)))[0],regras);
const requisito=(r,c)=>r.requisitos.find(x=>x.criterio===c);

test('Pacote: permissões mínimas, identificador do portal, leitor idêntico e nenhum código de fora',()=>{
 const m=JSON.parse(readFileSync(join(dir,'manifest.json'),'utf8'));
 assert.equal(m.incognito,'split','na janela privada, usa a sessão da janela privada');
 assert.deepEqual(m.permissions,['scripting','storage']);
 assert.deepEqual(m.host_permissions,['https://uspdigital.usp.br/jupiterweb/*',URLS.EQUIPE+'/*']);
 for(const k of ['content_scripts','externally_connectable','side_panel','optional_host_permissions'])assert.equal(m[k],undefined,k);
 // Só a janela flutuante pode ser posta em página, e só nos dois endereços.
 assert.deepEqual(m.web_accessible_resources,[{resources:['painel.html'],matches:['https://uspdigital.usp.br/*',URLS.EQUIPE+'/*']}]);
 const id=[...createHash('sha256').update(Buffer.from(m.key,'base64')).digest('hex').slice(0,32)].map(c=>String.fromCharCode(97+parseInt(c,16))).join('');
 assert.equal(id,BRIDGE_ID);assert.equal(P.PORTAL,URLS.EQUIPE);assert.ok(!/unsafe|\*/.test(m.content_security_policy.extension_pages));
 for(const f of LEITOR)assert.deepEqual(readFileSync(join(dir,'historico',f)),readFileSync(join(RAIZ,'shared/historico',f)),f);
 const fontes=readdirSync(join(RAIZ,'extensao/bridge')).filter(f=>/\.(js|html)$/.test(f)).map(f=>[f,readFileSync(join(RAIZ,'extensao/bridge',f),'utf8')]);
 for(const [f,t] of fontes){assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|\beval\(|new Function|localStorage|chrome\.storage\.(?!session\b)|chrome\.cookies|console\./.test(t),f);assert.ok(!/<script(?![^>]*src="(?:painel|aviso)\.js")/.test(t),f);}
 // Só as rotas que o portal aceita, e nenhum clique ou envio no Júpiter.
 const portal=fontes.find(([f])=>f==='portal.js')[1];assert.deepEqual([...portal.matchAll(/pedir\('([^']+)'/g)].map(x=>x[1]),[...BRIDGE_ROTAS]);
 assert.ok(!/\.click\(|\.submit\(|requestSubmit|dispatchEvent|\.value\s*=|method:/.test(fontes.find(([f])=>f==='captura.js')[1]));
 // EXT-06: os únicos comandos do DWR são o da consulta e o que abre a conversa.
 const consulta=fontes.find(([f])=>f==='consulta.js')[1];
 assert.ok(!/\.click\(|\.submit\(|requestSubmit|dispatchEvent|\.value\s*=/.test(consulta));
 assert.deepEqual([...consulta.matchAll(/c0-(?:scriptName|methodName)=(\w+)/g)].map(x=>x[1]),['__System','generateId','DadosProgramaControleDWR','dadosPrograma']);
 assert.deepEqual([...consulta.matchAll(/method:'(\w+)'/g)].length,1);assert.deepEqual([...consulta.matchAll(/fetch\(([^,]+),/g)].map(x=>x[1]),["'/jupiterweb/dwr/call/plaincall/'+comando+'.dwr'",'TELA',"'/jupiterweb/historicoescolarListarGrupo?'+consulta"]);
 for(const [f,t] of fontes)if(f!=='consulta.js')assert.ok(!/ControleAutorizado|\.dwr|ControleDWR/.test(t),f);
 // A moldura não lê a página: nem texto, nem campos, nem pedidos à rede.
 assert.ok(!/innerText|textContent|\.value|fetch\(|cookie/.test(fontes.find(([f])=>f==='janela.js')[1]));
});
test('Consulta: lê a resposta do Júpiter como dado, sem executar nada',()=>{
 const de=t=>Q.lerResposta(`throw 'x';\n(function(){\nvar r=window.dwr._[0];\nr.handleCallback("1","0",${t});\n})();`);
 assert.deepEqual(JSON.parse(JSON.stringify(de(`[{codpgm:3,nompes:"Ana \\u00C1 \\"x\\"",'a b':null,dtaini:new Date(0),n:-1.5,ok:true,l:[]}]`))),[{codpgm:3,nompes:'Ana Á "x"','a b':null,dtaini:'1970-01-01T00:00:00.000Z',n:-1.5,ok:true,l:[]}]);
 assert.deepEqual(de('[]'),[]);assert.deepEqual(Q.lerResposta('dwr.engine.remote.handleCallback("4","0",[{a:1}]);').map(x=>x.a),[1]);
 for(const ruim of ['[alert(1)]','{a:document.cookie}','[1','"abc','s0','[1]+alert(1)','new Date(alert(1))'])assert.throws(()=>de(ruim),/formato que a extensão não conhece/,ruim);
 assert.throws(()=>Q.lerResposta('dwr.engine.remote.handleException("1","0",{message:"x"});'),/não conseguiu fazer esta consulta/);
});
test('Consulta: só programas do IP e habilitações sem data de fim; endereço em ISO-8859-1; confere o que voltou',()=>{
 const p=Q.programasDoIP([{codpgm:1,nomabvclg:'IP',stapgm:'E'},{codpgm:2,nomabvclg:'EP',stapgm:'A'},{codpgm:4,nomabvclg:'IP',stapgm:'T'}]);assert.deepEqual(p,[{numero:'4',situacao:'trancado'},{numero:'1',situacao:'encerrado'}]);
 const h=Q.habilitacoesAbertas([{codcur:47012,codhab:0,nomcur:'Psicologia',nomhab:'Psicologia',inicio:'01/02/2022',dtafim:''},{codcur:47012,codhab:200,nomhab:'Licenciatura',dtafim:'01/01/2025'},{codcur:47012,codhab:'0100',nomhab:'Bacharelado',inicio:new Date('2025-07-01T03:00:00Z'),dtafim:null},{codcur:3010,codhab:0,dtafim:''}],p[0]);
 assert.deepEqual(h.map(x=>[x.nome,x.curso,x.codigo,x.inicio,x.programa]),[['Bacharelado','47012','100','01/07/2025','4'],['Psicólogo','47012','0','01/02/2022','4']]);
 assert.match(Q.enderecoDoHistorico({nusp:'00000000',nome:"João D'Ávila & Cia"},h[1]),/Gnompes_1=Jo%E3o\+D%27%C1vila\+%26\+Cia&/);
 const doc=(nusp,curso,hab)=>({documento:{nusp,cursoCodigoDocumento:curso,habilitacaoCodigoDocumento:hab}}),a={nusp:'00000000'};
 assert.equal(Q.ehOPedido(doc('00000000','47012','0'),a,h[1]),true);for(const d of [doc('00000001','47012','0'),doc('00000000','47012','100'),doc('00000000','47011','0'),doc(null,'47012','0'),{}])assert.equal(Q.ehOPedido(d,a,h[1]),false);
 assert.throws(()=>Q.programasDoIP(null),/formato/);
});
test('Conferência: diz o que falta, separa o que está em curso e avisa o possível concluinte',async()=>{
 const r=await conferir({emCurso:true});
 assert.equal(r.resultado,'NAO_APTO',JSON.stringify(r.motivos));assert.deepEqual(r.aluno,{nome:'Aluna Fictícia da Silva',nusp:'00000000',curso:'47012/100',habilitacao:'Bacharelado'});
 const e=requisito(r,'ELETIVAS_AULA');assert.deepEqual([e.obtido,e.exigido,e.falta,e.emCurso,e.somaDasDisciplinas],[8,12,4,4,8]);
 const x=requisito(r,'EXT');assert.deepEqual([x.obtido,x.falta,x.emCurso,x.somaDasDisciplinas],[60,30,40,60]);
 assert.equal(requisito(r,'OBRIGATORIAS_AULA').somaDasDisciplinas,56);assert.equal(requisito(r,'ESTAGIO').somaDasDisciplinas,200);
 assert.equal(r.pendencias,2);assert.match(r.concluinte,/em curso cobre/);
 const n=C.abrirNumero(r,{tipo:'eletivas'});assert.deepEqual([n.obtidas,n.emCurso,n.outras].map(l=>l.map(d=>d.sigla)),[['PSX2001','PSX2002'],['PSX2003'],['PSX2004']]);
 assert.deepEqual(C.abrirNumero(r,{tipo:'livres'}).obtidas.map(d=>d.sigla),['MAC9001']);
 assert.deepEqual(C.abrirNumero(r,{coluna:'ext'}).obtidas.map(d=>d.sigla),['AEX9001']);
});
test('Conferência: sem nada em curso, o penúltimo semestre ainda indica possível concluinte; no começo do curso, não',async()=>{
 const r=await conferir({});assert.equal(r.resultado,'NAO_APTO');assert.match(r.concluinte,/8 semestres; o mínimo é 8/);assert.equal(requisito(r,'ELETIVAS_AULA').emCurso,0);
 assert.equal((await conferir({},[regraFicticia({semestres_minimos:10})])).concluinte,null);
});
test('Conferência: APTO com tudo cumprido e a sobra de eletivas cobrindo livres só quando a regra permite',async()=>{
 const r=await conferir({completo:true});assert.equal(r.resultado,'APTO',JSON.stringify(r.motivos));assert.equal(r.pendencias,0);assert.equal(r.concluinte,null);
 const livres=v=>regraFicticia({excedente_eletivas_compensa_livres:v,requisitos:regraFicticia().requisitos.map(q=>q.criterio==='LIVRES_AULA'?{...q,valor:6}:q.criterio==='ELETIVAS_AULA'?{...q,valor:10}:q)});
 const com=await conferir({completo:true},[livres(1)]);assert.equal(com.resultado,'APTO');assert.deepEqual([requisito(com,'LIVRES_AULA').considerado,requisito(com,'LIVRES_AULA').compensado],[6,2]);
 const sem=await conferir({completo:true},[livres(0)]);assert.equal(sem.resultado,'NAO_APTO');assert.equal(requisito(sem,'LIVRES_AULA').falta,2);
});
test('Conferência: na dúvida é CONFERIR, nunca APTO',async()=>{
 const semRegra=await conferir({completo:true},[]);assert.equal(semRegra.resultado,'CONFERIR');assert.match(semRegra.motivos[0],/Não há conjunto de regras ativo/);assert.equal(semRegra.aluno.nome,'Aluna Fictícia da Silva');
 assert.equal((await conferir({completo:true},[regraFicticia(),regraFicticia({id:'outra'})])).resultado,'CONFERIR');
 assert.equal((await conferir({completo:true,curso:'47011'})).resultado,'CONFERIR');
 assert.match((await conferir({completo:true,habilitacao:'900'})).motivos[0],/Não há regra/);
 const [h]=await ler(alunoFicticio({completo:true}));h.totais.creditosObtidos.aula+=3;const r=C.conferir(h,[regraFicticia()]);assert.equal(r.resultado,'CONFERIR');assert.match(r.motivos[0],/somam 72, mas o total impresso é 75/);
});
test('Conferência: Licenciatura usa a regra do portal na extensão e segue manual no Gerenciador de Diplomas',async()=>{
 const regra=regraFicticia({id:'lic',habilitacao_codigo:'0200'}),aluno={completo:true,habilitacao:'200',nomeHabilitacao:'Psicologia - Licenciatura'};
 const r=await conferir(aluno,[regra]);assert.equal(r.resultado,'APTO',JSON.stringify(r.motivos));assert.equal(r.aluno.habilitacao,'Licenciatura');
 const {analisarComConjuntos}=await import('../../shared/historico/regras.mjs');const [h]=await ler(alunoFicticio(aluno));
 assert.equal(analisarComConjuntos({chaveHabilitacao:'lic',nuspRegistro:'00000000',dadosExtraidos:h},[regra]).motivos[0].tipo,'NAO_IMPLEMENTADO');
});
test('Leitura: vários históricos no mesmo PDF não se misturam; arquivo errado tem motivo claro',async()=>{
 const l=await ler(alunoFicticio({emCurso:true}),alunoFicticio({completo:true,nusp:'00000001',nome:'Aluno Fictício de Souza',habilitacao:'0',nomeHabilitacao:'Psicologia'}));
 assert.deepEqual(l.map(h=>[h.documento.nusp,h.documento.habilitacaoCodigoDocumento,h.totais.cargaHorariaEXT]),[['00000000','100',60],['00000001','0',100]]);
 assert.match((await L.lerPdf(new Uint8Array([1,2,3]),pdfjs)).erro,/Não consegui ler/);
 assert.match((await L.lerPdf(pdfDe(['BT /F1 8 Tf 40 700 Td (Outro documento) Tj ET']),pdfjs)).erro,/não parece ser um histórico/);
});
test('Progresso: conta créditos por tipo, sem sobra esconder falta, e só o APTO chega a 100%',async()=>{
 const a=C.progresso(await conferir({emCurso:true}));// exigidos 80: 52+12+12+4; faltam 4 eletivos, em curso
 assert.deepEqual([a.pct,a.emCurso,a.falta],[95,5,'faltam 4 créditos']);
 assert.deepEqual(a.regioes.map(x=>[x.chave,x.pct,x.emCurso,x.texto]),[['obrigatorias',100,0,'cumprido'],['eletivas',66,33,'faltam 4'],['livres',100,0,'cumprido'],['estagio',100,0,'cumprido'],['ext',66,33,'faltam 30 h'],['aac',100,0,'cumprido']]);
 const apto=C.progresso(await conferir({completo:true}));assert.deepEqual([apto.pct,apto.falta],[100,'nada falta']);
 const regra=regraFicticia();regra.requisitos=regra.requisitos.map(q=>q.criterio==='AAC'?{...q,valor:500}:q);
 const so=C.progresso(await conferir({completo:true},[regra]));assert.deepEqual([so.pct,so.falta,so.regioes.at(-1).texto],[99,'créditos completos','faltam 436 h']);
 regra.requisitos=regra.requisitos.filter(q=>q.criterio!=='AAC');assert.equal(C.progresso(await conferir({completo:true},[regra])).regioes.some(x=>x.chave==='aac'),false);
 const falho=await conferir({completo:true});for(const q of falho.requisitos)if(q.criterio==='AAC')Object.assign(q,{obtido:null,considerado:null,cumprido:false,conferir:true});falho.resultado='CONFERIR';
 const lido=C.progresso(falho);assert.deepEqual([lido.pct,lido.regioes.at(-1).naoLido,lido.regioes.at(-1).texto],[99,true,'não achei no histórico'],'não lido não é zero');
 assert.equal(C.progresso(await conferir({completo:true},[])),null);assert.equal(C.progresso({erro:'x'}),null);
});
test('Setor: vem do cadastro, prefere o vínculo de servidor e nunca é fixo',()=>{
 const v=(tipo,setor_nome)=>({tipo,setor_nome});
 assert.equal(P.setorDaConta({vinculos:[v('DOCENTE','Departamento de Psicologia Clínica'),v('SERVIDOR','Serviço de Graduação')]}),'Serviço de Graduação do IPUSP');
 assert.equal(P.setorDaConta({vinculos:[v('DOCENTE','Diretoria do IPUSP')]}),'Diretoria do IPUSP');assert.equal(P.setorDaConta({vinculos:[v('SERVIDOR',null)]}),'IPUSP');assert.equal(P.setorDaConta(null),'IPUSP');
});
