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

const RAIZ=fileURLToPath(new URL('../..',import.meta.url));let dir,L,C,P;
before(async()=>{dir=mkdtempSync(join(tmpdir(),'gradip-bridge-'));montar(dir);const m=f=>import(pathToFileURL(join(dir,f)).href);[L,C,P]=[await m('leitura.js'),await m('conferencia.js'),await m('portal.js')];});
after(()=>rmSync(dir,{recursive:true,force:true}));
const ler=async(...h)=>{const r=await L.lerPdf(pdfDe(...h),pdfjs);assert.equal(r.erro,undefined);return r.historicos;};
const conferir=async(aluno,regras=[regraFicticia()])=>C.conferir((await ler(alunoFicticio(aluno)))[0],regras);
const requisito=(r,c)=>r.requisitos.find(x=>x.criterio===c);

test('Pacote: permissões mínimas, identificador do portal, leitor idêntico e nenhum código de fora',()=>{
 const m=JSON.parse(readFileSync(join(dir,'manifest.json'),'utf8'));
 assert.equal(m.incognito,'split','na janela privada, usa a sessão da janela privada');
 assert.deepEqual(m.permissions,['scripting','sidePanel']);
 assert.deepEqual(m.host_permissions,['https://uspdigital.usp.br/jupiterweb/*',URLS.EQUIPE+'/*']);
 for(const k of ['content_scripts','externally_connectable','web_accessible_resources','optional_host_permissions'])assert.equal(m[k],undefined,k);
 const id=[...createHash('sha256').update(Buffer.from(m.key,'base64')).digest('hex').slice(0,32)].map(c=>String.fromCharCode(97+parseInt(c,16))).join('');
 assert.equal(id,BRIDGE_ID);assert.equal(P.PORTAL,URLS.EQUIPE);assert.ok(!/unsafe|\*/.test(m.content_security_policy.extension_pages));
 for(const f of LEITOR)assert.deepEqual(readFileSync(join(dir,'historico',f)),readFileSync(join(RAIZ,'shared/historico',f)),f);
 const fontes=readdirSync(join(RAIZ,'extensao/bridge')).filter(f=>/\.(js|html)$/.test(f)).map(f=>[f,readFileSync(join(RAIZ,'extensao/bridge',f),'utf8')]);
 for(const [f,t] of fontes){assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|\beval\(|new Function|localStorage|chrome\.storage|chrome\.cookies|console\./.test(t),f);assert.ok(!/<script(?![^>]*src="painel\.js")/.test(t),f);}
 // Só as rotas que o portal aceita, e nenhum clique ou envio no Júpiter.
 const portal=fontes.find(([f])=>f==='portal.js')[1];assert.deepEqual([...portal.matchAll(/pedir\('([^']+)'/g)].map(x=>x[1]),[...BRIDGE_ROTAS]);
 assert.ok(!/\.click\(|\.submit\(|requestSubmit|dispatchEvent|\.value\s*=|method:/.test(fontes.find(([f])=>f==='captura.js')[1]));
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
test('Setor: vem do cadastro, prefere o vínculo de servidor e nunca é fixo',()=>{
 const v=(tipo,setor_nome)=>({tipo,setor_nome});
 assert.equal(P.setorDaConta({vinculos:[v('DOCENTE','Departamento de Psicologia Clínica'),v('SERVIDOR','Serviço de Graduação')]}),'Serviço de Graduação do IPUSP');
 assert.equal(P.setorDaConta({vinculos:[v('DOCENTE','Diretoria do IPUSP')]}),'Diretoria do IPUSP');assert.equal(P.setorDaConta({vinculos:[v('SERVIDOR',null)]}),'IPUSP');assert.equal(P.setorDaConta(null),'IPUSP');
});
