// Grade horária (B11), recorte das disciplinas teóricas. Segue o guia
// docs/grade-horaria/FLUXO_E_CONTRATOS_GRADE_HORARIA.md, só nos pontos
// DECIDIDO pelo Caio (06/12/2026). Papéis e autorização (§8):
//   - docente: vínculo DOCENTE ativo; vê o próprio departamento e as 470;
//     edita só a ficha da turma em que é ministrante declarado (§9.7);
//   - secretaria: vínculo SERVIDOR ativo no departamento; confere, corrige,
//     registra ministrante e encaminha (§§3–4, 9.4); só ela dá o aval;
//   - Graduação: menu da consolidação; prepara, libera, prorroga e corrige.
// O menu do portal é necessário, mas não basta: cada operação confere no
// batch a pessoa e o objeto (escopo), e o departamento que já enviou fica
// somente para leitura (pré-condição), inclusive para os docentes (§4).
// Os horários são validados pelas mesmas regras puras da tela
// (shared/grade-horaria/regras.mjs), contra o retrato lido aqui; a
// pré-condição confere no batch que esse retrato ainda vale (versão da
// turma e revisão das obrigatórias, ou revisão do ciclo no envio).
import {MARCA,INSTANTE,ATOR} from '../unidade.mjs';
import {todas} from '../d1.mjs';
import {alteracao} from './aud.mjs';
import {ehUuid} from '../uuid.mjs';
import {sha256Hex} from '../impressao.mjs';
import {mestreDaConta} from '../portal-politica.mjs';
import {instrucoesPeriodo} from './ins.mjs';
import {retratoEstrutura} from './ec/base-estrutura.mjs';
import {efetivas} from './ec/estrutura.mjs';
import * as R from '../../../shared/grade-horaria/regras.mjs';
import {grade2027} from '../../../shared/grade-horaria/planilha-2027-1.js';
import {normalizarNome} from './pes.mjs';

export const MODULO='gh';
export const VAGAS_OBRIGATORIAS=70; // §6: número de ingressantes, definido pela Graduação.
const MENU_DOCENTE='fluxo-grade-docente',MENU_SECRETARIA='fluxo-grade',MENU_GRADUACAO='fluxo-grade-consolidacao';
const q=s=>"'"+String(s).replaceAll("'","''")+"'";
const parse=(_db,_id,leituras)=>leituras?.[0]?JSON.parse(leituras[0].dados):null;
const invalido=campo=>({motivo:'CAMPO_INVALIDO',...(campo?{campo}:{})});
const so=(d,campos)=>Object.keys(d).some(k=>!campos.includes(k));
const unidadeAtiva=u=>`EXISTS(SELECT 1 FROM ins_unidades AS u WHERE u.id=${u} AND u.encerrada_em IS NULL)`;
// Departamento do vínculo ativo (um por pessoa e tipo, pes_vinculos_ativo).
// "Ver como" (decisão de 07/12/2026): o mestre testa as telas do docente e
// da secretaria no lugar de uma pessoa ($como). As regras de escopo usam essa
// pessoa; a autoria das gravações continua sendo a do mestre (ATOR). Quem
// não é mestre e manda $como é recusado no batch pela precondição
// VER_COMO_SO_MESTRE, que vem antes de toda escrita e leitura (comVerComo);
// a consulta do mestre já resolve a pessoa no montar (pessoaEfetiva).
// (Repetir aqui a expressão do mestre estoura a profundidade do SQLite.)
export const PESSOA=`coalesce($como,${ATOR})`;
const depDo=tipo=>`(SELECT v.unidade_id FROM pes_vinculos AS v WHERE v.pessoa_id=${PESSOA} AND v.tipo_codigo='${tipo}' AND v.encerrado_em IS NULL AND ${unidadeAtiva('v.unidade_id')})`;
export const DEP_DOCENTE=depDo('DOCENTE'),DEP_SECRETARIA=depDo('SERVIDOR');
const TURMA='(SELECT ciclo_id FROM gh_turmas WHERE id=$entidade)';
const MINISTRANTE_DA_CONTA=`EXISTS(SELECT 1 FROM gh_ministrantes WHERE turma_id=$entidade AND pessoa_id=${PESSOA} AND retirado_em IS NULL)`;
const doDepartamento=dep=>`EXISTS(SELECT 1 FROM gh_turmas AS t WHERE t.id=$entidade AND (t.departamento_id=${dep} OR (t.grupo='INTER' AND EXISTS(SELECT 1 FROM gh_ministrantes AS m WHERE m.turma_id=t.id AND m.retirado_em IS NULL AND m.departamento_id=${dep}))))`;
// Escopos (A): a pessoa e o objeto.
export const ESCOPO={
 docente:`${DEP_DOCENTE} IS NOT NULL`,
 docenteNaTurma:`${DEP_DOCENTE} IS NOT NULL AND EXISTS(SELECT 1 FROM gh_turmas AS t WHERE t.id=$entidade AND (t.departamento_id=${DEP_DOCENTE} OR t.grupo='INTER'))`,
 ministrante:`${DEP_DOCENTE} IS NOT NULL AND ${MINISTRANTE_DA_CONTA}`,
 secretaria:`${DEP_SECRETARIA} IS NOT NULL`,
 secretariaNaTurma:`${DEP_SECRETARIA} IS NOT NULL AND ${doDepartamento(DEP_SECRETARIA)}`,
 secretariaComDocente:`${DEP_SECRETARIA} IS NOT NULL AND ${doDepartamento(DEP_SECRETARIA)} AND EXISTS(SELECT 1 FROM pes_vinculos AS v WHERE v.pessoa_id=$docente AND v.tipo_codigo='DOCENTE' AND v.encerrado_em IS NULL AND v.unidade_id=${DEP_SECRETARIA})`,
};
// Pré-condições (B) comuns.
const liberado=['ciclo_liberado','CICLO_NAO_LIBERADO',`EXISTS(SELECT 1 FROM gh_ciclos WHERE id=${TURMA} AND situacao='LIBERADO')`];
const naoEnviado=dep=>['departamento_sem_envio','ENTREGA_JA_ENVIADA',`NOT EXISTS(SELECT 1 FROM gh_entregas WHERE ciclo_id=${TURMA} AND departamento_id IS ${dep})`];
const teorica=['turma_teorica','TURMA_NAO_TEORICA',"EXISTS(SELECT 1 FROM gh_turmas WHERE id=$entidade AND modalidade='TEORICA')"];
const naoFechada=['turma_aberta_na_grade','TURMA_FECHADA','NOT EXISTS(SELECT 1 FROM gh_turmas WHERE id=$entidade AND fechada_em IS NOT NULL)'];
const publicadoSql=ciclo=>`EXISTS(SELECT 1 FROM gh_publicacoes WHERE ciclo_id=${ciclo} AND retirada_em IS NULL)`;
const versaoTurma=['versao','VERSAO_SUPERADA','EXISTS(SELECT 1 FROM gh_turmas WHERE id=$entidade AND versao=$versao)'];
const fixosIguais=['obrigatorias','GRADE_ALTERADA',`EXISTS(SELECT 1 FROM gh_ciclos WHERE id=${TURMA} AND revisao_fixos=$fixos)`];
const mesmoDep=(sql,nome)=>[nome,'GRADE_ALTERADA',`${sql} IS $dep`];
const condicao=(nome,motivo,ok)=>[nome,motivo,ok?'1':'0'];
// Conta sem vínculo do papel (inclusive o mestre, que passa pelo escopo)
// não escreve como docente nem como secretaria.
const comDepartamento=dep=>condicao('departamento_da_conta','SEM_DEPARTAMENTO',Boolean(dep));
// Turmas que a secretaria confere: as do departamento e as 470 em que um
// docente do departamento é ministrante (§9.10). Mesma regra de
// R.conferidaPor, em SQL, para a guarda do envio.
const conferidasSql=dep=>`SELECT t.id FROM gh_turmas AS t WHERE t.ciclo_id=$entidade AND t.modalidade='TEORICA' AND ((t.grupo<>'INTER' AND t.departamento_id=${dep}) OR (t.grupo='INTER' AND EXISTS(SELECT 1 FROM gh_ministrantes AS m WHERE m.turma_id=t.id AND m.retirado_em IS NULL AND m.departamento_id=${dep})))`;
// Assinatura do que a secretaria viu: revisão das obrigatórias e versões
// das turmas que ela confere. O envio só passa se for a mesma.
export async function assinaturaDoDepartamento(r,dep){
 const minhas=r.turmas.filter(t=>R.ehTeorica(t)&&R.conferidaPor(t,dep)).sort((a,b)=>a.id.localeCompare(b.id));
 const versoes=minhas.map(t=>({id:t.id,v:t.versao,vd:t.versao_departamental}));
 const texto=JSON.stringify([r.ciclo.revisao_fixos,versoes]);
 return {minhas,versoes,assinatura:await sha256Hex(new TextEncoder().encode(texto))};
}

// ---------- leitura do ciclo ----------
const linhas=async(db,sql,p={})=>(await todas(db,sql,p)).linhas;
export function turmaDe(l){
 return {id:l.id,ciclo_id:l.ciclo_id,disciplina_id:l.disciplina_id,numero:l.numero,codigo:l.codigo,nome:l.nome,grupo:l.grupo,departamento_id:l.departamento_id,departamento:l.departamento_sigla??null,
  modalidade:l.modalidade,tipo:l.tipo,periodo_ideal:l.periodo_ideal,tipo_psicologo:l.tipo_psicologo,periodo_psicologo:l.periodo_psicologo,creditos_aula:l.creditos_aula,
  oferta:l.oferta,justificativa:l.justificativa,encontros:JSON.parse(l.encontros_json||'[]'),
  vagas:{psicologia:l.vagas_psicologia,fora:l.vagas_fora,intercambistas:l.vagas_intercambistas,sessenta:l.vagas_sessenta},
  vagas_conforme_anterior:l.vagas_conforme_anterior===1,vagas_registradas_em:l.vagas_registradas_em,vagas_registradas_por:l.vagas_registradas_por??null,
  excecao_cg:l.excecao_cg===1,excecao_cg_registro:l.excecao_cg_registro,turma_aberta:l.turma_aberta===1,
  fechada_em:l.fechada_em??null,fechada_motivo:l.fechada_motivo??null,fechada_por:l.fechada_por??null,
  versao:l.versao,versao_departamental:l.versao_departamental,alterada_em:l.alterada_em,alterada_por:l.alterada_por??null,ministrantes:[]};
}
// Modalidade (09/12/2026): enquanto a grade está em preparação, a turma sem
// modalidade marcada na grade segue a da Estrutura Curricular, inclusive as
// correções feitas lá depois de criar o semestre. A liberação grava o valor.
// O que a Graduação marca na grade prevalece.
export function seguirEstrutura(ciclo,l){
 return ciclo.situacao==='PREPARACAO'&&!ciclo.historico&&!l.modalidade&&l.modalidade_estrutura?{...l,modalidade:l.modalidade_estrutura}:l;
}
export async function retratoCiclo(db,cicloId){
 const ciclo=(await linhas(db,'SELECT c.*,p.ano,p.semestre FROM gh_ciclos AS c JOIN ins_periodos_letivos AS p ON p.id=c.periodo_letivo_id WHERE c.id=$c',{c:cicloId}))[0]??null;
 if(!ciclo)return null;
 const turmas=(await linhas(db,`SELECT t.*,u.sigla AS departamento_sigla,pv.nome AS vagas_registradas_por,pa.nome AS alterada_por,pf.nome AS fechada_por,e.modalidade AS modalidade_estrutura FROM gh_turmas AS t LEFT JOIN ins_unidades AS u ON u.id=t.departamento_id
  LEFT JOIN ec_disciplinas AS e ON e.id=t.disciplina_id LEFT JOIN pes_pessoas AS pv ON pv.id=t.vagas_registradas_por_pessoa_id LEFT JOIN pes_pessoas AS pa ON pa.id=t.alterada_por_pessoa_id LEFT JOIN pes_pessoas AS pf ON pf.id=t.fechada_por_pessoa_id WHERE t.ciclo_id=$c ORDER BY t.grupo,t.codigo,t.numero`,{c:cicloId})).map(l=>turmaDe(seguirEstrutura(ciclo,l)));
 const porId=new Map(turmas.map(t=>[t.id,t]));
 for(const m of await linhas(db,`SELECT m.turma_id,m.pessoa_id,m.departamento_id,p.nome,u.sigla AS departamento FROM gh_ministrantes AS m JOIN gh_turmas AS t ON t.id=m.turma_id LEFT JOIN pes_pessoas AS p ON p.id=m.pessoa_id LEFT JOIN ins_unidades AS u ON u.id=m.departamento_id WHERE t.ciclo_id=$c AND m.retirado_em IS NULL ORDER BY p.nome`,{c:cicloId}))
  porId.get(m.turma_id)?.ministrantes.push({pessoa_id:m.pessoa_id,nome:m.nome,departamento_id:m.departamento_id,departamento:m.departamento});
 const avais=await linhas(db,'SELECT a.turma_id,a.departamento_id,a.versao_departamental,a.registrado_em,u.sigla AS departamento FROM gh_avais AS a JOIN gh_turmas AS t ON t.id=a.turma_id LEFT JOIN ins_unidades AS u ON u.id=a.departamento_id WHERE t.ciclo_id=$c',{c:cicloId});
 const entregas=await linhas(db,'SELECT e.departamento_id,e.enviada_em,e.turmas,u.sigla AS departamento,p.nome AS enviada_por FROM gh_entregas AS e LEFT JOIN ins_unidades AS u ON u.id=e.departamento_id LEFT JOIN pes_pessoas AS p ON p.id=e.enviada_por_pessoa_id WHERE e.ciclo_id=$c ORDER BY u.sigla',{c:cicloId});
 // §9.4: a partir do ano seguinte, o último oferecimento no mesmo semestre
 // (vagas e horário), mostrado e sugerido na ficha (07/12/2026).
 const anteriores=await linhas(db,`SELECT t.disciplina_id,c.periodo_letivo_id AS periodo,t.encontros_json,t.vagas_psicologia,t.vagas_fora,t.vagas_intercambistas,t.vagas_sessenta FROM gh_turmas AS t JOIN gh_ciclos AS c ON c.id=t.ciclo_id
  WHERE c.periodo_letivo_id<$p AND substr(c.periodo_letivo_id,5,1)=substr($p,5,1) AND t.oferta='OFERECIDA' AND t.fechada_em IS NULL AND t.vagas_conforme_anterior=0 ORDER BY c.periodo_letivo_id DESC`,{p:ciclo.periodo_letivo_id});
 for(const a of anteriores)for(const t of turmas)if(t.disciplina_id===a.disciplina_id&&!t.anterior)t.anterior={periodo:a.periodo,encontros:JSON.parse(a.encontros_json||'[]'),vagas:{psicologia:a.vagas_psicologia,fora:a.vagas_fora,intercambistas:a.vagas_intercambistas,sessenta:a.vagas_sessenta}};
 return {ciclo:{id:ciclo.id,periodo:ciclo.periodo_letivo_id,ano:ciclo.ano,semestre:ciclo.semestre,situacao:ciclo.situacao,historico:ciclo.historico===1,prazo_envio:ciclo.prazo_envio,liberado_em:ciclo.liberado_em,revisao:ciclo.revisao,revisao_fixos:ciclo.revisao_fixos,versao:ciclo.versao,horarios_de:ciclo.horarios_de_ciclo_id},turmas,avais,entregas};
}
const cicloAtual=async(db,cicloId,{liberado=false}={})=>cicloId??(await linhas(db,`SELECT id FROM gh_ciclos ${liberado?"WHERE situacao='LIBERADO' ":''}ORDER BY periodo_letivo_id DESC LIMIT 1`))[0]?.id??null;
const pessoaDaConta=async(db,conta)=>(await linhas(db,'SELECT pessoa_id FROM ace_identidades WHERE id=$conta',{conta}))[0]?.pessoa_id??null;
const ehMestre=async(db,conta)=>(await linhas(db,`SELECT 1 AS ok WHERE ${mestreDaConta}`,{conta})).length>0;
// Pessoa cujas regras valem nesta chamada: a do "ver como", só para o mestre.
const pessoaEfetiva=async(db,conta,como)=>como&&await ehMestre(db,conta)?como:pessoaDaConta(db,conta);
const depDaPessoa=async(db,pessoa,tipo)=>pessoa?(await linhas(db,`SELECT v.unidade_id AS id,u.sigla FROM pes_vinculos AS v JOIN ins_unidades AS u ON u.id=v.unidade_id WHERE v.pessoa_id=$pessoa AND v.tipo_codigo=$tipo AND v.encerrado_em IS NULL AND u.encerrada_em IS NULL`,{pessoa,tipo}))[0]??null:null;
const depDaConta=async(c,tipo)=>depDaPessoa(c.db,await pessoaEfetiva(c.db,c.p.conta,c.como),tipo);
// Quem o mestre pode escolher no "ver como": docentes e servidores dos
// departamentos (com o cargo, para achar a secretaria).
async function opcoesVerComo(db,conta,como){
 if(!await ehMestre(db,conta))return null;
 const pessoas=await linhas(db,`SELECT p.id AS pessoa_id,p.nome,v.tipo_codigo AS tipo,v.cargo,u.sigla AS departamento FROM pes_vinculos AS v JOIN pes_pessoas AS p ON p.id=v.pessoa_id JOIN ins_unidades AS u ON u.id=v.unidade_id
  WHERE v.tipo_codigo IN ('DOCENTE','SERVIDOR') AND v.encerrado_em IS NULL AND u.encerrada_em IS NULL AND u.ambito='IPUSP' AND u.tipo_codigo='DEPARTAMENTO' AND p.arquivada_em IS NULL AND p.incorporada_por_id IS NULL ORDER BY u.sigla,p.nome`);
 return {atual:como??null,docentes:pessoas.filter(x=>x.tipo==='DOCENTE'),servidores:pessoas.filter(x=>x.tipo==='SERVIDOR')};
}
// Quadro: tudo o que tem horário no ciclo, com o detalhe mínimo (§9.5).
// Vagas, ministrantes e justificativas de outros departamentos não entram.
const noQuadro=t=>({id:t.id,codigo:t.codigo,nome:t.nome,grupo:t.grupo,departamento:t.departamento,modalidade:t.modalidade,tipo:t.tipo,periodo_ideal:t.periodo_ideal,tipo_psicologo:t.tipo_psicologo,periodo_psicologo:t.periodo_psicologo,creditos_aula:t.creditos_aula,oferta:t.oferta,encontros:t.encontros});
const quadro=r=>r.turmas.filter(t=>!R.ehFechada(t)&&R.ehTeorica(t)&&t.oferta!=='NAO_OFERECIDA'&&t.encontros.length).map(noQuadro);
const enviado=(r,dep)=>r.entregas.some(e=>e.departamento_id===dep);
const comPendencias=(r,t)=>({...t,pendencias:R.pendenciasDaTurma(t,r.turmas),avisos:R.conflitosPosteriores(t,r.turmas).map(x=>x.mensagem+' O horário da obrigatória mudou depois; o conflito fica registrado e não impede o envio.'),situacao470:R.ehInter(t)?R.situacao470(t,r.avais):null});
const leituraJson='SELECT $resultado AS dados WHERE '+MARCA;
const vazioLeitura=(params,precondicao=[])=>({params:{...params},precondicao,escritas:[],leituras:[leituraJson]});

async function consultaDocente(c){
 const {db,p,dados}=c;
 const pessoa=await pessoaEfetiva(db,p.conta,c.como),dep=await depDaPessoa(db,pessoa,'DOCENTE');
 const id=await cicloAtual(db,dados.ciclo_id,{liberado:true}),r=id?await retratoCiclo(db,id):null;
 const base={papel:'DOCENTE',pessoa_id:pessoa,departamento:dep,ciclo:null,turmas:[],quadro:[],ver_como:await opcoesVerComo(db,p.conta,c.como)};
 if(!r||r.ciclo.situacao!=='LIBERADO')return vazioLeitura({resultado:JSON.stringify(base),dep:dep?.id??null},[mesmoDep(DEP_DOCENTE,'departamento')]);
 const turmas=r.turmas.filter(t=>t.grupo==='INTER'||(dep&&t.departamento_id===dep.id)).map(t=>({...comPendencias(r,t),ministro:t.ministrantes.some(m=>m.pessoa_id===pessoa)}));
 const res={...base,ciclo:r.ciclo,enviado:dep?enviado(r,dep.id):false,turmas,quadro:quadro(r)};
 return vazioLeitura({resultado:JSON.stringify(res),dep:dep?.id??null},[mesmoDep(DEP_DOCENTE,'departamento')]);
}
async function consultaSecretaria(c){
 const {db,p,dados}=c;
 const dep=await depDaConta(c,'SERVIDOR');
 const id=await cicloAtual(db,dados.ciclo_id,{liberado:true}),r=id?await retratoCiclo(db,id):null;
 const base={papel:'SECRETARIA',departamento:dep,ciclo:null,turmas:[],quadro:[],docentes:[],ver_como:await opcoesVerComo(db,p.conta,c.como)};
 if(!r||r.ciclo.situacao!=='LIBERADO')return vazioLeitura({resultado:JSON.stringify(base),dep:dep?.id??null},[mesmoDep(DEP_SECRETARIA,'departamento')]);
 const turmas=r.turmas.filter(t=>t.grupo==='INTER'||(dep&&t.departamento_id===dep.id)).map(t=>({...comPendencias(r,t),conferida_por_mim:R.conferidaPor(t,dep?.id)}));
 const docentes=dep?await linhas(db,`SELECT p.id AS pessoa_id,p.nome FROM pes_vinculos AS v JOIN pes_pessoas AS p ON p.id=v.pessoa_id WHERE v.tipo_codigo='DOCENTE' AND v.encerrado_em IS NULL AND v.unidade_id=$d AND p.arquivada_em IS NULL AND p.incorporada_por_id IS NULL ORDER BY p.nome`,{d:dep.id}):[];
 const pendentes=turmas.filter(t=>t.conferida_por_mim&&R.ehTeorica(t)&&t.pendencias.length).length;
 const assinatura=dep?(await assinaturaDoDepartamento(r,dep.id)).assinatura:null;
 const res={...base,ciclo:r.ciclo,entrega:dep?r.entregas.find(e=>e.departamento_id===dep.id)??null:null,turmas,quadro:quadro(r),docentes,pendentes,assinatura};
 return vazioLeitura({resultado:JSON.stringify(res),dep:dep?.id??null},[mesmoDep(DEP_SECRETARIA,'departamento')]);
}
export function pendenciasDaPreparacao(r){
 const p=[];
 for(const t of r.turmas){
  if(R.ehFechada(t))continue;
  if(!t.modalidade)p.push({turma_id:t.id,codigo:t.codigo,motivo:'Falta marcar se é teórica ou prática'});
  if(['PSA','PSC','PSE','PST'].includes(t.grupo)&&!t.departamento_id)p.push({turma_id:t.id,codigo:t.codigo,motivo:`O setor ${t.grupo} não está cadastrado como unidade do IP`});
  if(!R.ehTeorica(t)||!R.ehObrigatoria(t))continue;
  for(const x of R.problemasDoHorario(t,t.encontros,r.turmas,{excecaoCg:t.excecao_cg}))p.push({turma_id:t.id,codigo:t.codigo,motivo:x.codigo==='SEM_HORARIO'?'Obrigatória sem dia e horário':x.mensagem});
  if(t.vagas.psicologia===null)p.push({turma_id:t.id,codigo:t.codigo,motivo:'Obrigatória sem vagas definidas'});
 }
 for(const t of r.turmas)if(!R.ehFechada(t)&&R.ehTeorica(t)&&R.ehOptativa(t)&&!R.duracaoExigida(t))p.push({turma_id:t.id,codigo:t.codigo,motivo:'Optativa sem créditos-aula na Estrutura Curricular'});
 return p;
}
// Pendências da Graduação depois da liberação (§9.4, §9.10).
export function pendenciasDaGraduacao(r){
 const p=[];
 for(const t of r.turmas){
  if(!R.ehTeorica(t)||R.ehFechada(t))continue;
  if(R.ehInter(t)&&!t.ministrantes.length&&t.oferta!=='NAO_OFERECIDA')p.push({turma_id:t.id,codigo:t.codigo,tipo:'470_SEM_MINISTRANTE',motivo:'470 sem ministrante: não abre turma; tratar com o presidente da CG'});
  if(t.vagas_conforme_anterior)p.push({turma_id:t.id,codigo:t.codigo,tipo:'VAGAS_CONFORME_ANTERIOR',motivo:'Registrar as vagas conforme o oferecimento anterior'});
  for(const x of R.conflitosPosteriores(t,r.turmas))p.push({turma_id:t.id,codigo:t.codigo,tipo:'CONFLITO_APOS_MUDANCA',motivo:`Cruza a obrigatória ${x.obrigatoria.codigo} (${x.obrigatoria.horario}) depois da mudança do horário dela; fica como está, para conhecimento`});
 }
 return p;
}
// Disciplinas da Estrutura que a Graduação pode incluir na preparação: as
// marcadas para o semestre primeiro (podem ter ficado de fora da prévia
// da grade anterior), depois as demais.
async function incluiveis(db,r,publicada){
 if(r.ciclo.situacao!=='PREPARACAO'&&!publicada)return [];
 const na=new Set(r.turmas.map(t=>t.disciplina_id));
 return [...(await estruturaDoSemestre(db,{semestre:r.ciclo.semestre})).values()].filter(e=>e.situacao!=='FORA'&&!na.has(e.turma.disciplina_id))
  .map(e=>({disciplina_id:e.turma.disciplina_id,codigo:e.turma.codigo,nome:e.turma.nome,tipo:e.turma.tipo,marcada:e.situacao==='SEMESTRE',motivo:e.situacao==='SEMESTRE'?null:MOTIVO_FORA[e.situacao]}))
  .sort((a,b)=>Number(b.marcada)-Number(a.marcada)||(a.tipo==='OBRIGATORIA'?0:1)-(b.tipo==='OBRIGATORIA'?0:1)||a.codigo.localeCompare(b.codigo));
}
// ---------- grade publicada aos alunos (GH-R15) ----------
// O que os alunos veem (GH-R12): teóricas oferecidas, com horário, tipo e
// semestre ideal de 1 a 10. Sem vagas, justificativas nem identificadores.
export const turmasPublicaveis=r=>r.turmas.filter(t=>!R.ehFechada(t)&&R.ehTeorica(t)&&t.oferta==='OFERECIDA'&&t.tipo&&t.periodo_ideal>=1&&t.periodo_ideal<=10&&t.encontros.length)
 .map(t=>({codigo:t.codigo,nome:t.nome,tipo:t.tipo,semestre:t.periodo_ideal,grupo:t.grupo,creditos:t.creditos_aula,docentes:t.ministrantes.map(m=>m.nome).filter(Boolean),encontros:t.encontros}));
// O que mudou entre o retrato publicado e a grade de agora, por disciplina:
// a Graduação confere antes de publicar de novo (GH-R16).
export function mudancasDaPublicacao(publicadas,atuais){
 const chave=t=>t.codigo,antes=new Map(publicadas.map(t=>[chave(t),t])),agora=new Map(atuais.map(t=>[chave(t),t]));
 const resumo=t=>t?{encontros:t.encontros,docentes:t.docentes}:null;
 return [...new Set([...antes.keys(),...agora.keys()])].sort().flatMap(k=>{const a=antes.get(k),b=agora.get(k);
  return JSON.stringify(a)===JSON.stringify(b)?[]:[{codigo:k,nome:(b??a).nome,situacao:!a?'ENTRA':!b?'SAI':'MUDA',antes:resumo(a),agora:resumo(b)}];});
}
const VIGENTE='FROM gh_publicacoes AS p JOIN gh_ciclos AS c ON c.id=p.ciclo_id WHERE p.retirada_em IS NULL';
async function situacaoPublicacao(db,r){
 const p=(await linhas(db,`SELECT p.turmas_json,p.publicada_em,q.nome AS publicada_por FROM gh_publicacoes AS p LEFT JOIN pes_pessoas AS q ON q.id=p.publicada_por_pessoa_id WHERE p.ciclo_id=$c AND p.retirada_em IS NULL`,{c:r.ciclo.id}))[0];
 const atual=turmasPublicaveis(r);
 return {publicaveis:atual.length,vigente:p?{publicada_em:p.publicada_em,publicada_por:p.publicada_por,turmas:JSON.parse(p.turmas_json).length,desatualizada:p.turmas_json!==JSON.stringify(atual),mudancas:mudancasDaPublicacao(JSON.parse(p.turmas_json),atual)}:null};
}
// Leitura pública, sem conta (GET /api/catalogo/grade): só o publicado.
export async function gradesPublicadas(db){
 return {grades:(await linhas(db,`SELECT c.periodo_letivo_id AS periodo,p.publicada_em,p.turmas_json ${VIGENTE} ORDER BY c.periodo_letivo_id DESC`)).map(l=>({periodo:l.periodo.slice(0,4)+'/'+l.periodo.slice(4),publicada_em:l.publicada_em,turmas:JSON.parse(l.turmas_json)}))};
}
// ---------- grade preenchida pelos departamentos na planilha (GH-R17) ----------
// 2027/1 foi preenchida na planilha das secretarias, antes desta tela; o
// responsável a declarou oficial em 24/12/2026. A carga só completa: não troca
// horário, modalidade nem não oferta já registrados, e lista o que não entrou.
const PLANILHAS={20271:grade2027};
const DIA=Object.fromEntries(Object.entries(R.DIAS).map(([n,nome])=>[nome,Number(n)]));
const TIPO=Object.fromEntries(Object.entries(R.TIPOS).map(([k,nome])=>[nome.replace('Optativa ','').toUpperCase(),k]));
export async function cargaDaPlanilha(db,r,planilha=PLANILHAS[r.ciclo.periodo]){
 if(!planilha||r.ciclo.historico)return null;
 const docentes=new Map();
 for(const d of await linhas(db,"SELECT p.id,p.nome,v.unidade_id FROM pes_vinculos AS v JOIN pes_pessoas AS p ON p.id=v.pessoa_id WHERE v.tipo_codigo='DOCENTE' AND v.encerrado_em IS NULL AND p.arquivada_em IS NULL AND p.incorporada_por_id IS NULL")){
  const k=normalizarNome(d.nome);docentes.set(k,docentes.has(k)?null:d); // homônimos: a Graduação escolhe na ficha
 }
 const estrutura=new Map([...(await estruturaDoSemestre(db,{semestre:r.ciclo.semestre})).values()].map(e=>[e.turma.codigo,e]));
 const porCodigo=new Map(r.turmas.map(t=>[t.codigo,t]));
 const c={total:planilha.length,iguais:0,alterar:[],novas:[],ministrantes:[],fora:[],avisos:[]};
 for(const l of planilha){
  const e=estrutura.get(l.codigo),t=porCodigo.get(l.codigo),encontros=[{dia:DIA[l.dia],inicio:R.minutos(l.inicio),fim:R.minutos(l.fim)}];
  const nova=!t&&e&&e.situacao!=='FORA'?turmaNova(e.turma):null,alvo=t??nova;
  const fica=motivo=>c.fora.push({codigo:l.codigo,nome:l.nome,motivo});
  if(!alvo){fica('Não está na Estrutura Curricular');continue;}
  if(t&&R.ehFechada(t)){fica('A turma está fechada na grade');continue;}
  if(alvo.modalidade==='PRATICA'){fica('Está marcada como prática');continue;}
  if(t?.oferta==='NAO_OFERECIDA'){fica('Está marcada como não oferecida');continue;}
  if(t?.encontros.length&&JSON.stringify(t.encontros)!==JSON.stringify(encontros)){fica(`Já tem outro horário na grade (${t.encontros.map(R.horario).join(' e ')}); na planilha é ${R.horario(encontros[0])}`);continue;}
  const semCadastro=[],novos=[];
  for(const nome of l.docentes.split(',').map(x=>x.trim()).filter(Boolean)){
   const d=docentes.get(normalizarNome(nome));
   if(!d)semCadastro.push(nome);
   else if(!t?.ministrantes.some(m=>m.pessoa_id===d.id))novos.push({turma_id:alvo.id,pessoa_id:d.id,departamento_id:d.unidade_id});
  }
  if(semCadastro.length)c.avisos.push({codigo:l.codigo,nome:l.nome,motivo:`Docente não encontrado no cadastro: ${semCadastro.join(', ')}`});
  if(!alvo.tipo||!(alvo.periodo_ideal>=1&&alvo.periodo_ideal<=10))c.avisos.push({codigo:l.codigo,nome:l.nome,motivo:'Sem tipo ou semestre ideal na Estrutura; não aparece para os alunos'});
  else if(alvo.tipo!==TIPO[l.tipo.toUpperCase()]||alvo.periodo_ideal!==l.semestre)c.avisos.push({codigo:l.codigo,nome:l.nome,motivo:`Na planilha é ${l.tipo.toLowerCase()} do ${l.semestre}º semestre; vale a Estrutura: ${R.TIPOS[alvo.tipo].toLowerCase()} do ${alvo.periodo_ideal}º`});
  c.ministrantes.push(...novos);
  const encontros_json=JSON.stringify(encontros);
  if(nova)c.novas.push({...nova,modalidade:'TEORICA',oferta:'OFERECIDA',encontros_json});
  else if(!t.encontros.length||t.oferta!=='OFERECIDA'||t.modalidade!=='TEORICA')c.alterar.push({id:t.id,encontros_json,a_encontros_json:JSON.stringify(t.encontros),a_oferta:t.oferta,a_modalidade:t.modalidade});
  else if(!novos.length)c.iguais++;
 }
 c.aCarregar=c.total-c.iguais-c.fora.length;
 return c;
}
async function consultaGraduacao({db,dados}){
 const ciclos=await linhas(db,'SELECT c.id,c.periodo_letivo_id AS periodo,c.situacao,c.historico,c.prazo_envio FROM gh_ciclos AS c ORDER BY c.periodo_letivo_id DESC');
 const id=await cicloAtual(db,dados.ciclo_id),r=id?await retratoCiclo(db,id):null;
 if(!r)return vazioLeitura({resultado:JSON.stringify({papel:'GRADUACAO',ciclos,ciclo:null,turmas:[],quadro:[]})});
 const departamentos=new Map();
 for(const t of r.turmas){if(t.departamento_id)departamentos.set(t.departamento_id,t.departamento);for(const m of t.ministrantes)if(m.departamento_id)departamentos.set(m.departamento_id,m.departamento);}
 const turmas=r.turmas.map(t=>{const x=comPendencias(r,t);x.consolidavel=R.ehTeorica(t)&&(R.ehInter(t)?x.situacao470.pronta:t.departamento_id?enviado(r,t.departamento_id):false);return x;});
 const docentes=await linhas(db,`SELECT p.id AS pessoa_id,p.nome,u.sigla AS departamento FROM pes_vinculos AS v JOIN pes_pessoas AS p ON p.id=v.pessoa_id LEFT JOIN ins_unidades AS u ON u.id=v.unidade_id WHERE v.tipo_codigo='DOCENTE' AND v.encerrado_em IS NULL AND p.arquivada_em IS NULL AND p.incorporada_por_id IS NULL ORDER BY p.nome`);
 const publicacao=await situacaoPublicacao(db,r),carga=publicacao.vigente?null:await cargaDaPlanilha(db,r);
 const res={papel:'GRADUACAO',ciclos,ciclo:r.ciclo,turmas,quadro:quadro(r),entregas:r.entregas,avais:r.avais,
  departamentos:[...departamentos].map(([id,sigla])=>({id,sigla,entrega:r.entregas.find(e=>e.departamento_id===id)??null})).sort((a,b)=>String(a.sigla).localeCompare(String(b.sigla))),
  preparacao:pendenciasDaPreparacao(r),pendencias:pendenciasDaGraduacao(r),docentes,incluiveis:await incluiveis(db,r,Boolean(publicacao.vigente)),publicacao,
  carga:carga&&{total:carga.total,iguais:carga.iguais,aCarregar:carga.aCarregar,fora:carga.fora,avisos:carga.avisos}};
 return vazioLeitura({resultado:JSON.stringify(res)});
}

// ---------- validação da entrada ----------
const OFERTAS=['OFERECIDA','NAO_OFERECIDA'];
function validarFicha(d,extra=[]){
 if(so(d,['turma_id','versao','oferta','justificativa','encontros','vagas','vagas_conforme_anterior',...extra]))return invalido();
 if(!ehUuid(d.turma_id))return invalido('turma_id');
 if(!Number.isInteger(d.versao)||d.versao<1)return invalido('versao');
 if(d.oferta!==null&&d.oferta!==undefined&&!OFERTAS.includes(d.oferta))return invalido('oferta');
 if(d.justificativa!==undefined&&d.justificativa!==null&&!R.textoValido(d.justificativa,R.LIMITE_JUSTIFICATIVA))return invalido('justificativa');
 if(d.encontros!==undefined&&!R.lerEncontros(d.encontros))return invalido('encontros');
 if(d.vagas!==undefined&&!R.lerVagas(d.vagas))return invalido('vagas');
 if(d.vagas_conforme_anterior!==undefined&&typeof d.vagas_conforme_anterior!=='boolean')return invalido('vagas_conforme_anterior');
 return null;
}
// Normaliza a ficha como será gravada. Não oferta não guarda horário nem
// vagas (§9.6); a marcação de vagas trava os campos (§9.4).
function fichaNova(t,d,{graduacao=false}={}){
 // Obrigatória fora da Graduação: horário e as 70 vagas de Psicologia são
 // fixos; o docente (ou a secretaria) pode oferecer vagas dos demais públicos.
 if(!graduacao&&R.ehObrigatoria(t)){
  const v=d.vagas===undefined?t.vagas:R.lerVagas(d.vagas);
  return {oferta:'OFERECIDA',justificativa:null,encontros:t.encontros,vagas:{...v,psicologia:t.vagas.psicologia},conforme:false};
 }
 const oferta=R.ehObrigatoria(t)?'OFERECIDA':(d.oferta===undefined?t.oferta:d.oferta);
 const justificativa=oferta==='NAO_OFERECIDA'?(R.textoLimpo(d.justificativa===undefined?t.justificativa:d.justificativa)||null):null;
 let encontros=d.encontros===undefined?t.encontros:R.lerEncontros(d.encontros);
 let conforme=d.vagas_conforme_anterior===undefined?t.vagas_conforme_anterior:d.vagas_conforme_anterior;
 let vagas=d.vagas===undefined?t.vagas:R.lerVagas(d.vagas);
 if(oferta==='NAO_OFERECIDA'){encontros=[];vagas=R.lerVagas(null);conforme=false;}
 if(conforme)vagas=R.lerVagas(null);
 return {oferta,justificativa,encontros,vagas,conforme};
}
const CAMPOS_AUD=['oferta','justificativa','encontros_json','vagas_psicologia','vagas_fora','vagas_intercambistas','vagas_sessenta','vagas_conforme_anterior'];
function paramsFicha(t,n){
 const antes={oferta:t.oferta,justificativa:t.justificativa,encontros_json:JSON.stringify(t.encontros),vagas_psicologia:t.vagas.psicologia,vagas_fora:t.vagas.fora,vagas_intercambistas:t.vagas.intercambistas,vagas_sessenta:t.vagas.sessenta,vagas_conforme_anterior:t.vagas_conforme_anterior?1:0};
 const novo={oferta:n.oferta,justificativa:n.justificativa,encontros_json:JSON.stringify(n.encontros),vagas_psicologia:n.vagas.psicologia,vagas_fora:n.vagas.fora,vagas_intercambistas:n.vagas.intercambistas,vagas_sessenta:n.vagas.sessenta,vagas_conforme_anterior:n.conforme?1:0};
 return Object.fromEntries(CAMPOS_AUD.flatMap(k=>[['a_'+k,antes[k]],['n_'+k,novo[k]]]));
}
const auditar=(campos=CAMPOS_AUD)=>campos.map(k=>alteracao({tabela:'gh_turmas',registro:'$entidade',campo:k,anterior:'$a_'+k,novo:'$n_'+k,condicao:`$a_${k} IS NOT $n_${k}`}));
const gravarFicha=(departamental)=>`UPDATE gh_turmas SET oferta=$n_oferta,justificativa=$n_justificativa,encontros_json=$n_encontros_json,vagas_psicologia=$n_vagas_psicologia,vagas_fora=$n_vagas_fora,vagas_intercambistas=$n_vagas_intercambistas,vagas_sessenta=$n_vagas_sessenta,vagas_conforme_anterior=$n_vagas_conforme_anterior,
 versao=versao+1${departamental?',versao_departamental=versao_departamental+1':''},alterada_em=${INSTANTE},alterada_por_pessoa_id=${ATOR} WHERE id=$entidade AND ${MARCA}`;
const devolverTurma=`SELECT json_object('id',id,'versao',versao,'versao_departamental',versao_departamental) AS dados FROM gh_turmas WHERE id=$entidade AND ${MARCA}`;
// O horário salvo precisa ser válido inteiro (§9.1): o tentado não vira
// oferta provisória nem substitui o último válido. Sem horário é permitido
// (fica pendente).
function horarioAceito(t,n,r,{excecaoCg}){
 if(!n.encontros.length)return [];
 return R.problemasDoHorario(t,n.encontros,r.turmas,{excecaoCg,exigirDuracao:R.ehOptativa(t)});
}
async function carregarTurma(db,id){
 const c=(await linhas(db,'SELECT ciclo_id FROM gh_turmas WHERE id=$id',{id}))[0];
 if(!c)return {r:null,t:null};
 const r=await retratoCiclo(db,c.ciclo_id);
 return {r,t:r.turmas.find(x=>x.id===id)};
}
const turmaExiste=t=>condicao('turma','TURMA_INEXISTENTE',Boolean(t));
// Ficha da optativa teórica, pelo ministrante (docente) ou pela secretaria.
async function montarFicha(c,papel){
 const {db,dados:d}=c;
 const {r,t}=await carregarTurma(db,d.turma_id);
 const dep=await depDaConta(c,papel==='DOCENTE'?'DOCENTE':'SERVIDOR');
 const DEP=papel==='DOCENTE'?DEP_DOCENTE:DEP_SECRETARIA;
 const pre=[turmaExiste(t),comDepartamento(dep),liberado,naoFechada,teorica,naoEnviado(DEP),versaoTurma,fixosIguais,mesmoDep(DEP,'departamento')];
 if(!t)return {params:{versao:d.versao,fixos:0,dep:dep?.id??null},precondicao:pre,escritas:[]};
 pre.push(condicao('tipo','TURMA_OBRIGATORIA',R.ehOptativa(t)||R.ehObrigatoria(t)));
 const n=fichaNova(t,d);
 // Só o horário novo é validado aqui. Um horário já gravado que passou a
 // conflitar porque a obrigatória mudou fica como está (decisão de
 // 07/12/2026): vira aviso, não bloqueia o envio nem a correção das vagas.
 const mudouHorario=JSON.stringify(n.encontros)!==JSON.stringify(t.encontros);
 const problemas=mudouHorario?horarioAceito(t,n,r,{excecaoCg:t.excecao_cg}):[];
 // A exceção da CG é só da Graduação (§9.9): quem não é Graduação não
 // mexe no horário de uma turma com exceção.
 if(t.excecao_cg&&mudouHorario)pre.push(condicao('excecao','HORARIO_DA_GRADUACAO',false));
 if(problemas.length)pre.push(condicao('horario',problemas[0].codigo,false));
 return {params:{versao:d.versao,fixos:r.ciclo.revisao_fixos,dep:dep?.id??null,...paramsFicha(t,n)},precondicao:pre,escritas:[gravarFicha(true),...auditar()],leituras:[devolverTurma],detalheConflito:problemas.length?`'${JSON.stringify(problemas.map(x=>x.codigo)).replaceAll("'","''")}'`:undefined};
}
const BASE={natureza:'ALTERACAO',exige:'PERFIL',entidade:'gh_turmas',uuids:['turma_id'],entidadeId:d=>d.turma_id,resultado:parse};

const situacaoDaTurma=(codigo,fechar)=>({...BASE,codigo,menu:MENU_GRADUACAO,
 validar:d=>so(d,['turma_id','versao',...(fechar?['motivo']:[])])||!ehUuid(d.turma_id)||!Number.isInteger(d.versao)||d.versao<1?invalido():fechar&&(!R.textoLimpo(d.motivo)||!R.textoValido(d.motivo,R.LIMITE_MOTIVO))?invalido('motivo'):null,
 montar:async({db,dados:d})=>{
  const t=(await linhas(db,'SELECT tipo_psicologo FROM gh_turmas WHERE id=$id',{id:d.turma_id}))[0];
  return {params:{versao:d.versao,...(fechar?{motivo:R.textoLimpo(d.motivo)}:{})},
   precondicao:[turmaExiste(t),versaoTurma,...(fechar?[naoFechada,['oferecida','TURMA_NAO_OFERECIDA',"EXISTS(SELECT 1 FROM gh_turmas WHERE id=$entidade AND oferta='OFERECIDA')"]]
    :[['fechada','TURMA_NAO_FECHADA','EXISTS(SELECT 1 FROM gh_turmas WHERE id=$entidade AND fechada_em IS NOT NULL)']])],
   // A trilha lê o valor anterior antes da mudança.
   escritas:[alteracao({tabela:'gh_turmas',registro:'$entidade',campo:'fechada_em',...(fechar?{novo:INSTANTE}:{anterior:'(SELECT fechada_em FROM gh_turmas WHERE id=$entidade)'})}),
    `UPDATE gh_turmas SET fechada_em=${fechar?INSTANTE:'NULL'},fechada_por_pessoa_id=${fechar?ATOR:'NULL'},fechada_motivo=${fechar?'$motivo':'NULL'},versao=versao+1,alterada_em=${INSTANTE},alterada_por_pessoa_id=${ATOR} WHERE id=$entidade AND ${MARCA}`,
    ...(t?.tipo_psicologo==='OBRIGATORIA'?[`UPDATE gh_ciclos SET revisao_fixos=revisao_fixos+1 WHERE id=${TURMA} AND ${MARCA}`]:[])],
   leituras:[devolverTurma]};
 }});
const carregarPlanilha={codigo:'GH.GRADE.CARREGAR',natureza:'ALTERACAO',exige:'PERFIL',menu:MENU_GRADUACAO,entidade:'gh_ciclos',uuids:['ciclo_id'],entidadeId:d=>d.ciclo_id,resultado:parse,
 validar:d=>so(d,['ciclo_id','revisao'])||!ehUuid(d.ciclo_id)||!Number.isInteger(d.revisao)||d.revisao<1?invalido():null,
 montar:async({db,dados:d})=>{
  const r=await retratoCiclo(db,d.ciclo_id),c=r?await cargaDaPlanilha(db,r):null;
  const COLS=['id','disciplina_id','codigo','nome','grupo','departamento_id','modalidade','tipo','periodo_ideal','tipo_psicologo','periodo_psicologo','creditos_aula','oferta','encontros_json','vagas_psicologia'];
  const x=k=>`json_extract(x.value,'$.${k}')`,mudou=(campo,novo)=>alteracao({tabela:'gh_turmas',registro:x('id'),campo,anterior:x('a_'+campo),novo,de:'json_each($alterar) AS x',condicao:`${x('a_'+campo)} IS NOT ${novo}`});
  return {params:{revisao:d.revisao,alterar:JSON.stringify(c?.alterar??[]),novas:JSON.stringify(c?.novas??[]),ministrantes:JSON.stringify(c?.ministrantes??[]),n:c?.aCarregar??0},
   precondicao:[condicao('ciclo','CICLO_INEXISTENTE',Boolean(r)),condicao('planilha','SEM_PLANILHA',Boolean(c)),
    ['nao_publicada','GRADE_JA_PUBLICADA',`NOT ${publicadoSql('$entidade')}`],['revisao','GRADE_ALTERADA','EXISTS(SELECT 1 FROM gh_ciclos WHERE id=$entidade AND revisao=$revisao)'],condicao('a_carregar','NADA_A_CARREGAR',(c?.aCarregar??0)>0)],
   escritas:[
    `UPDATE gh_turmas SET encontros_json=(SELECT ${x('encontros_json')} FROM json_each($alterar) AS x WHERE ${x('id')}=gh_turmas.id),oferta='OFERECIDA',modalidade='TEORICA',versao=versao+1,alterada_em=${INSTANTE},alterada_por_pessoa_id=${ATOR} WHERE id IN (SELECT ${x('id')} FROM json_each($alterar) AS x) AND ${MARCA}`,
    `INSERT INTO gh_turmas(${COLS.join(',')},ciclo_id,alterada_em,alterada_por_pessoa_id) SELECT ${COLS.map(x).join(',')},$entidade,${INSTANTE},${ATOR} FROM json_each($novas) AS x WHERE ${MARCA}`,
    `INSERT INTO gh_ministrantes(turma_id,pessoa_id,departamento_id,declarado_em,declarado_por_pessoa_id) SELECT ${x('turma_id')},${x('pessoa_id')},${x('departamento_id')},${INSTANTE},${ATOR} FROM json_each($ministrantes) AS x WHERE ${MARCA}`,
    `UPDATE gh_ciclos SET revisao_fixos=revisao_fixos+1 WHERE id=$entidade AND ${MARCA}`,
    mudou('encontros_json',x('encontros_json')),mudou('oferta',"'OFERECIDA'"),mudou('modalidade',"'TEORICA'"),
    alteracao({tabela:'gh_turmas',registro:x('id'),campo:'encontros_json',operacao:'INCLUSAO',novo:x('encontros_json'),de:'json_each($novas) AS x'}),
    alteracao({tabela:'gh_ministrantes',registro:x('turma_id'),campo:'pessoa_id',operacao:'INCLUSAO',novo:x('pessoa_id'),de:'json_each($ministrantes) AS x'})],
   leituras:[`SELECT json_object('carregadas',$n) AS dados WHERE ${MARCA}`]};
 }};

const OPERACOES=[
 {codigo:'GH.DOCENTE.CONSULTAR',natureza:'LEITURA',exige:'PERFIL',menu:MENU_DOCENTE,entidade:'gh_ciclos',entidadeId:d=>d.ciclo_id??null,escopo:ESCOPO.docente,
  validar:d=>so(d,['ciclo_id'])||(d.ciclo_id!==undefined&&!ehUuid(d.ciclo_id))?invalido():null,montar:consultaDocente,resultado:parse},
 {codigo:'GH.DEPARTAMENTO.CONSULTAR',natureza:'LEITURA',exige:'PERFIL',menu:MENU_SECRETARIA,entidade:'gh_ciclos',entidadeId:d=>d.ciclo_id??null,escopo:ESCOPO.secretaria,
  validar:d=>so(d,['ciclo_id'])||(d.ciclo_id!==undefined&&!ehUuid(d.ciclo_id))?invalido():null,montar:consultaSecretaria,resultado:parse},
 {codigo:'GH.GRADUACAO.CONSULTAR',natureza:'LEITURA',exige:'PERFIL',menu:MENU_GRADUACAO,entidade:'gh_ciclos',entidadeId:d=>d.ciclo_id??null,
  validar:d=>so(d,['ciclo_id'])||(d.ciclo_id!==undefined&&!ehUuid(d.ciclo_id))?invalido():null,montar:consultaGraduacao,resultado:parse},

 // §9.7: o docente marca só a própria participação. Não marcar não é não
 // oferta e não mexe na resposta de outro docente.
 {...BASE,codigo:'GH.PARTICIPACAO.SALVAR',menu:MENU_DOCENTE,escopo:ESCOPO.docenteNaTurma,
  validar:d=>so(d,['turma_id','ministra'])||!ehUuid(d.turma_id)||typeof d.ministra!=='boolean'?invalido():null,
  montar:async c=>{
   const d=c.dados,dep=await depDaConta(c,'DOCENTE');
   return {params:{ministra:d.ministra?1:0,dep:dep?.id??null},precondicao:[comDepartamento(dep),liberado,naoFechada,teorica,naoEnviado(DEP_DOCENTE),mesmoDep(DEP_DOCENTE,'departamento')],
    escritas:[
     `UPDATE gh_ministrantes SET retirado_em=${INSTANTE},retirado_por_pessoa_id=${ATOR} WHERE turma_id=$entidade AND pessoa_id=${PESSOA} AND retirado_em IS NULL AND $ministra=0 AND ${MARCA}`,
     `INSERT INTO gh_ministrantes(turma_id,pessoa_id,departamento_id,declarado_em,declarado_por_pessoa_id) SELECT $entidade,${PESSOA},${DEP_DOCENTE},${INSTANTE},${ATOR} WHERE $ministra=1 AND NOT ${MINISTRANTE_DA_CONTA} AND ${MARCA}`,
     `UPDATE gh_turmas SET versao_departamental=versao_departamental+1,alterada_em=${INSTANTE},alterada_por_pessoa_id=${ATOR} WHERE id=$entidade AND ${MARCA}`,
     alteracao({tabela:'gh_ministrantes',registro:'$entidade',campo:'pessoa_id',operacao:d.ministra?'INCLUSAO':'EXCLUSAO',...(d.ministra?{novo:PESSOA}:{anterior:PESSOA})})],
    leituras:[devolverTurma]};
  }},
 {...BASE,codigo:'GH.FICHA.SALVAR',menu:MENU_DOCENTE,escopo:ESCOPO.ministrante,validar:d=>validarFicha(d),montar:c=>montarFicha(c,'DOCENTE')},
 {...BASE,codigo:'GH.CONFERENCIA.SALVAR',menu:MENU_SECRETARIA,escopo:ESCOPO.secretariaNaTurma,validar:d=>validarFicha(d),montar:c=>montarFicha(c,'SECRETARIA')},
 // A secretaria resolve a falta de ministrante (§3) com docentes do próprio
 // departamento, na turma do departamento ou na 470 em que ele já está.
 {...BASE,codigo:'GH.MINISTRANTE.SALVAR',menu:MENU_SECRETARIA,escopo:ESCOPO.secretariaComDocente,uuids:['turma_id','pessoa_id'],
  validar:d=>so(d,['turma_id','pessoa_id','ministra'])||!ehUuid(d.turma_id)||!ehUuid(d.pessoa_id)||typeof d.ministra!=='boolean'?invalido():null,
  montar:async c=>{
   const d=c.dados,dep=await depDaConta(c,'SERVIDOR');
   const vigente=`EXISTS(SELECT 1 FROM gh_ministrantes WHERE turma_id=$entidade AND pessoa_id=$docente AND retirado_em IS NULL)`;
   return {params:{docente:d.pessoa_id,ministra:d.ministra?1:0,dep:dep?.id??null},precondicao:[comDepartamento(dep),liberado,naoFechada,teorica,naoEnviado(DEP_SECRETARIA),mesmoDep(DEP_SECRETARIA,'departamento')],
    escritas:[
     `UPDATE gh_ministrantes SET retirado_em=${INSTANTE},retirado_por_pessoa_id=${ATOR} WHERE turma_id=$entidade AND pessoa_id=$docente AND retirado_em IS NULL AND $ministra=0 AND ${MARCA}`,
     `INSERT INTO gh_ministrantes(turma_id,pessoa_id,departamento_id,declarado_em,declarado_por_pessoa_id) SELECT $entidade,$docente,${DEP_SECRETARIA},${INSTANTE},${ATOR} WHERE $ministra=1 AND NOT ${vigente} AND ${MARCA}`,
     `UPDATE gh_turmas SET versao_departamental=versao_departamental+1,alterada_em=${INSTANTE},alterada_por_pessoa_id=${ATOR} WHERE id=$entidade AND ${MARCA}`,
     alteracao({tabela:'gh_ministrantes',registro:'$entidade',campo:'pessoa_id',operacao:d.ministra?'INCLUSAO':'EXCLUSAO',...(d.ministra?{novo:'$docente'}:{anterior:'$docente'})})],
    leituras:[devolverTurma]};
  }},
 // §§4, 5, 9.4 e 9.10: só a secretaria encaminha, no prazo, com tudo
 // completo; o servidor revalida e grava o aval das 470 representadas.
 {codigo:'GH.ENTREGA.ENVIAR',natureza:'ALTERACAO',exige:'PERFIL',menu:MENU_SECRETARIA,entidade:'gh_ciclos',uuids:['ciclo_id'],entidadeId:d=>d.ciclo_id,escopo:ESCOPO.secretaria,resultado:parse,
  validar:d=>so(d,['ciclo_id','assinatura'])||!ehUuid(d.ciclo_id)||typeof d.assinatura!=='string'||!/^[0-9a-f]{64}$/.test(d.assinatura)?invalido():null,
  montar:async c=>{
   const {db,dados:d}=c,r=await retratoCiclo(db,d.ciclo_id),dep=await depDaConta(c,'SERVIDOR');
   const a=r&&dep?await assinaturaDoDepartamento(r,dep.id):{minhas:[],versoes:[],assinatura:null};
   const pendentes=r?a.minhas.filter(t=>R.pendenciasDaTurma(t,r.turmas).length):[];
   const avais=a.minhas.filter(R.ehInter).map(t=>({turma_id:t.id,versao:t.versao_departamental}));
   return {params:{dep:dep?.id??null,fixos:r?.ciclo.revisao_fixos??0,versoes:JSON.stringify(a.versoes),avais:JSON.stringify(avais),n:a.minhas.length,pendentes:JSON.stringify(pendentes.map(t=>t.codigo))},
    precondicao:[condicao('ciclo','CICLO_INEXISTENTE',Boolean(r)),comDepartamento(dep),['ciclo_liberado','CICLO_NAO_LIBERADO',"EXISTS(SELECT 1 FROM gh_ciclos WHERE id=$entidade AND situacao='LIBERADO')"],
     ['prazo','PRAZO_ENCERRADO',`EXISTS(SELECT 1 FROM gh_ciclos WHERE id=$entidade AND ${INSTANTE}<=prazo_envio)`],
     ['departamento_sem_envio','ENTREGA_JA_ENVIADA',`NOT EXISTS(SELECT 1 FROM gh_entregas WHERE ciclo_id=$entidade AND departamento_id IS ${DEP_SECRETARIA})`],
     mesmoDep(DEP_SECRETARIA,'departamento'),condicao('vista','GRADE_ALTERADA',a.assinatura===d.assinatura),
     // O retrato de montar ainda vale no batch: mesmas turmas, mesmas versões, mesmas obrigatórias.
     ['obrigatorias','GRADE_ALTERADA','EXISTS(SELECT 1 FROM gh_ciclos WHERE id=$entidade AND revisao_fixos=$fixos)'],
     ['turmas','GRADE_ALTERADA',`(SELECT count(*) FROM (${conferidasSql(DEP_SECRETARIA)}))=$n AND (SELECT count(*) FROM gh_turmas AS t JOIN json_each($versoes) AS x ON t.id=json_extract(x.value,'$.id') AND t.versao=json_extract(x.value,'$.v') AND t.versao_departamental=json_extract(x.value,'$.vd') WHERE t.id IN (${conferidasSql(DEP_SECRETARIA)}))=$n`],
     condicao('com_turmas','DEPARTAMENTO_SEM_TURMAS',a.minhas.length>0),condicao('pendencias','PENDENCIAS_NO_DEPARTAMENTO',!pendentes.length)],
    escritas:[`INSERT INTO gh_entregas(ciclo_id,departamento_id,enviada_em,enviada_por_pessoa_id,revisao_ciclo,turmas) SELECT $entidade,${DEP_SECRETARIA},${INSTANTE},${ATOR},(SELECT revisao FROM gh_ciclos WHERE id=$entidade),$n WHERE ${MARCA}`,
     `INSERT INTO gh_avais(turma_id,departamento_id,versao_departamental,registrado_em,registrado_por_pessoa_id) SELECT json_extract(x.value,'$.turma_id'),${DEP_SECRETARIA},json_extract(x.value,'$.versao'),${INSTANTE},${ATOR} FROM json_each($avais) AS x WHERE ${MARCA}`,
     alteracao({tabela:'gh_entregas',registro:`$entidade||'|'||${DEP_SECRETARIA}`,campo:'enviada_em',operacao:'INCLUSAO',novo:INSTANTE})],
    leituras:[`SELECT json_object('enviada',1,'turmas',$n,'avais',json_array_length($avais)) AS dados WHERE ${MARCA}`],detalheConflito:pendentes.length?'$pendentes':undefined};
  }},

 // §6: o universo do ciclo é a Estrutura Curricular do semestre (ímpar →
 // 1º, par → 2º), uma turma por disciplina; obrigatórias com 70 vagas e,
 // havendo histórico, os horários fixos do mesmo semestre do ano anterior.
 // A primeira grade do semestre vem da Estrutura; as seguintes partem do que
 // foi ministrado no último ciclo do mesmo semestre (07/12/2026). historico:
 // grade já realizada, cadastrada pela Graduação para servir de prévia; não
 // é liberada aos departamentos.
 {codigo:'GH.CICLO.CRIAR',natureza:'ALTERACAO',exige:'PERFIL',menu:MENU_GRADUACAO,entidade:'gh_ciclos',uuids:['id'],entidadeId:d=>d.id,resultado:parse,
  validar:d=>so(d,['id','ano','semestre','historico'])||!ehUuid(d.id)||!Number.isInteger(d.ano)||d.ano<2000||d.ano>2200||![1,2].includes(d.semestre)||(d.historico!==undefined&&typeof d.historico!=='boolean')?invalido():null,
  montar:async({db,dados:d})=>{
   const periodo=String(d.ano)+d.semestre;
   const anterior=(await linhas(db,'SELECT id FROM gh_ciclos WHERE periodo_letivo_id<$p AND substr(periodo_letivo_id,5,1)=$s ORDER BY periodo_letivo_id DESC LIMIT 1',{p:periodo,s:String(d.semestre)}))[0]?.id??null;
   const {turmas,fora}=anterior?await turmasDaGradeAnterior(db,d,await retratoCiclo(db,anterior)):await turmasDaEstrutura(db,d);
   const COLS=['id','disciplina_id','codigo','nome','grupo','departamento_id','modalidade','tipo','periodo_ideal','tipo_psicologo','periodo_psicologo','creditos_aula','oferta','encontros_json','vagas_psicologia','vagas_fora','vagas_intercambistas','vagas_sessenta','excecao_cg','excecao_cg_registro'];
   const ministrantes=turmas.reduce((n,t)=>n+t.ministrantes.length,0);
   return {params:{periodo,ano:d.ano,semestre:d.semestre,anterior,historico:d.historico?1:0,turmas:JSON.stringify(turmas),n:turmas.length,fora:JSON.stringify(fora),m:ministrantes},
    precondicao:[['ciclo_novo','CICLO_JA_EXISTE','NOT EXISTS(SELECT 1 FROM gh_ciclos WHERE periodo_letivo_id=$periodo OR id=$entidade)'],condicao('turmas','ESTRUTURA_SEM_DISCIPLINAS',turmas.length>0),
     // A prévia foi montada sobre o ciclo anterior lido agora; outro ciclo do
     // mesmo semestre criado no meio do caminho muda a origem.
     ['origem','GRADE_ALTERADA',`$anterior IS (SELECT id FROM gh_ciclos WHERE periodo_letivo_id<$periodo AND substr(periodo_letivo_id,5,1)=substr($periodo,5,1) ORDER BY periodo_letivo_id DESC LIMIT 1)`]],
    escritas:[...instrucoesPeriodo(),
     `INSERT INTO gh_ciclos(id,periodo_letivo_id,situacao,horarios_de_ciclo_id,historico,criado_em,criado_por_pessoa_id) SELECT $entidade,$periodo,'PREPARACAO',$anterior,$historico,${INSTANTE},${ATOR} WHERE ${MARCA}`,
     `INSERT INTO gh_turmas(${COLS.join(',')},ciclo_id,alterada_em,alterada_por_pessoa_id)
      SELECT ${COLS.map(k=>`json_extract(x.value,'$.${k}')`).join(',')},$entidade,${INSTANTE},${ATOR} FROM json_each($turmas) AS x WHERE ${MARCA}`,
     `INSERT INTO gh_ministrantes(turma_id,pessoa_id,departamento_id,declarado_em,declarado_por_pessoa_id)
      SELECT json_extract(x.value,'$.id'),json_extract(m.value,'$.pessoa_id'),json_extract(m.value,'$.departamento_id'),${INSTANTE},${ATOR} FROM json_each($turmas) AS x,json_each(json_extract(x.value,'$.ministrantes')) AS m WHERE ${MARCA}`,
     alteracao({tabela:'gh_ciclos',registro:'$entidade',campo:'situacao',operacao:'INCLUSAO',novo:"'PREPARACAO'"})],
    leituras:[`SELECT json_object('id',$entidade,'periodo',$periodo,'turmas',$n,'ministrantes',$m,'horarios_de',$anterior,'historico',$historico,'fora',json($fora)) AS dados WHERE ${MARCA}`]};
  }},
 // Graduação inclui na preparação (ou na grade histórica) uma disciplina da
 // Estrutura que não veio na prévia (07/12/2026).
 {codigo:'GH.TURMA.INCLUIR',natureza:'ALTERACAO',exige:'PERFIL',menu:MENU_GRADUACAO,entidade:'gh_ciclos',uuids:['ciclo_id'],entidadeId:d=>d.ciclo_id,resultado:parse,
  validar:d=>so(d,['ciclo_id','disciplina_id'])||!ehUuid(d.ciclo_id)||typeof d.disciplina_id!=='string'||!/^[A-Za-z0-9_-]{1,64}$/.test(d.disciplina_id)?invalido():null,
  montar:async({db,dados:d})=>{
   const c=(await linhas(db,'SELECT substr(periodo_letivo_id,5,1) AS s FROM gh_ciclos WHERE id=$c',{c:d.ciclo_id}))[0];
   const e=c?(await estruturaDoSemestre(db,{semestre:Number(c.s)})).get(d.disciplina_id):null;
   const t=e&&e.situacao!=='FORA'?turmaNova(e.turma):null;
   const COLS=['id','disciplina_id','codigo','nome','grupo','departamento_id','modalidade','tipo','periodo_ideal','tipo_psicologo','periodo_psicologo','creditos_aula','oferta','vagas_psicologia'];
   return {params:{...Object.fromEntries(COLS.map(k=>['t_'+k,t?.[k]??null]))},
    precondicao:[condicao('ciclo','CICLO_INEXISTENTE',Boolean(c)),condicao('disciplina','DISCIPLINA_FORA_DA_ESTRUTURA',Boolean(t)),
     // Durante o semestre (grade publicada), a Graduação abre turma mesmo com o ciclo liberado (GH-R16).
     ['preparacao','CICLO_JA_LIBERADO',`(EXISTS(SELECT 1 FROM gh_ciclos WHERE id=$entidade AND situacao='PREPARACAO') OR ${publicadoSql('$entidade')})`],
     ['nova','DISCIPLINA_JA_NA_GRADE','NOT EXISTS(SELECT 1 FROM gh_turmas WHERE ciclo_id=$entidade AND disciplina_id=$t_disciplina_id)']],
    escritas:[`INSERT INTO gh_turmas(${COLS.join(',')},ciclo_id,alterada_em,alterada_por_pessoa_id) SELECT ${COLS.map(k=>'$t_'+k).join(',')},$entidade,${INSTANTE},${ATOR} WHERE ${MARCA}`,
     alteracao({tabela:'gh_turmas',registro:'$t_id',campo:'disciplina_id',operacao:'INCLUSAO',novo:'$t_disciplina_id'})],
    leituras:[`SELECT json_object('id',$t_id,'codigo',$t_codigo) AS dados WHERE ${MARCA}`]};
  }},
 // §§4–5: libera com prazo depois de conferir a preparação; prorrogar é
 // só estender o prazo, sem reabrir entrega já enviada.
 {codigo:'GH.CICLO.LIBERAR',natureza:'ALTERACAO',exige:'PERFIL',menu:MENU_GRADUACAO,entidade:'gh_ciclos',uuids:['ciclo_id'],entidadeId:d=>d.ciclo_id,resultado:parse,
  validar:d=>so(d,['ciclo_id','versao','prazo'])||!ehUuid(d.ciclo_id)||!Number.isInteger(d.versao)||!prazoValido(d.prazo)?invalido():null,
  montar:async({db,dados:d})=>{
   const r=await retratoCiclo(db,d.ciclo_id),prazo=prazoSaoPaulo(d.prazo);
   const pend=r?pendenciasDaPreparacao(r):[];
   const prorrogacao=r?.ciclo.situacao==='LIBERADO';
   return {params:{prazo,versao:d.versao,pendencias:JSON.stringify(pend.slice(0,50).map(x=>x.codigo))},
    precondicao:[condicao('ciclo','CICLO_INEXISTENTE',Boolean(r)),['versao','VERSAO_SUPERADA','EXISTS(SELECT 1 FROM gh_ciclos WHERE id=$entidade AND versao=$versao)'],
     ['nao_historico','CICLO_HISTORICO','EXISTS(SELECT 1 FROM gh_ciclos WHERE id=$entidade AND historico=0)'],
     ['prazo_futuro','PRAZO_NO_PASSADO',`$prazo>${INSTANTE}`],
     ...(prorrogacao?[['prorroga','PRAZO_NAO_PRORROGA',"EXISTS(SELECT 1 FROM gh_ciclos WHERE id=$entidade AND $prazo>prazo_envio)"]]:[condicao('preparacao','PREPARACAO_INCOMPLETA',!pend.length),
      ['modalidade','PREPARACAO_INCOMPLETA','NOT EXISTS(SELECT 1 FROM gh_turmas AS t LEFT JOIN ec_disciplinas AS e ON e.id=t.disciplina_id WHERE t.ciclo_id=$entidade AND t.modalidade IS NULL AND e.modalidade IS NULL)']])],
    escritas:[...(prorrogacao?[]:[`UPDATE gh_turmas SET modalidade=(SELECT e.modalidade FROM ec_disciplinas AS e WHERE e.id=gh_turmas.disciplina_id),versao=versao+1,alterada_em=${INSTANTE},alterada_por_pessoa_id=${ATOR} WHERE ciclo_id=$entidade AND modalidade IS NULL AND ${MARCA}`]),
     `UPDATE gh_ciclos SET situacao='LIBERADO',prazo_envio=$prazo,liberado_em=coalesce(liberado_em,${INSTANTE}),liberado_por_pessoa_id=coalesce(liberado_por_pessoa_id,${ATOR}),versao=versao+1 WHERE id=$entidade AND ${MARCA}`,
     alteracao({tabela:'gh_ciclos',registro:'$entidade',campo:'prazo_envio',anterior:r?.ciclo.prazo_envio?q(r.ciclo.prazo_envio):'NULL',novo:'$prazo'})],
    leituras:[`SELECT json_object('situacao',situacao,'prazo_envio',prazo_envio,'versao',versao) AS dados FROM gh_ciclos WHERE id=$entidade AND ${MARCA}`],detalheConflito:pend.length?'$pendencias':undefined};
  }},
 // GH-R15: os alunos só veem o que a Graduação publicou. O retrato é o da
 // grade que ela tem na tela (revisao); publicar de novo troca o anterior.
 {codigo:'GH.GRADE.PUBLICAR',natureza:'ALTERACAO',exige:'PERFIL',menu:MENU_GRADUACAO,entidade:'gh_ciclos',uuids:['ciclo_id'],entidadeId:d=>d.ciclo_id,resultado:parse,
  validar:d=>so(d,['ciclo_id','revisao'])||!ehUuid(d.ciclo_id)||!Number.isInteger(d.revisao)||d.revisao<1?invalido():null,
  montar:async({db,dados:d})=>{
   const r=await retratoCiclo(db,d.ciclo_id),turmas=r?turmasPublicaveis(r):[];
   return {params:{revisao:d.revisao,turmas:JSON.stringify(turmas),n:turmas.length},
    precondicao:[condicao('ciclo','CICLO_INEXISTENTE',Boolean(r)),['revisao','GRADE_ALTERADA','EXISTS(SELECT 1 FROM gh_ciclos WHERE id=$entidade AND revisao=$revisao)'],condicao('turmas','GRADE_SEM_HORARIOS',turmas.length>0)],
    escritas:[`UPDATE gh_publicacoes SET retirada_em=${INSTANTE},retirada_por_pessoa_id=${ATOR} WHERE ciclo_id=$entidade AND retirada_em IS NULL AND ${MARCA}`,
     `INSERT INTO gh_publicacoes(ciclo_id,turmas_json,publicada_em,publicada_por_pessoa_id) SELECT $entidade,$turmas,${INSTANTE},${ATOR} WHERE ${MARCA}`,
     alteracao({tabela:'gh_publicacoes',registro:'$entidade',campo:'publicada_em',operacao:'INCLUSAO',novo:INSTANTE})],
    leituras:[`SELECT json_object('turmas',$n) AS dados WHERE ${MARCA}`]};
  }},
 {codigo:'GH.GRADE.RETIRAR',natureza:'ALTERACAO',exige:'PERFIL',menu:MENU_GRADUACAO,entidade:'gh_ciclos',uuids:['ciclo_id'],entidadeId:d=>d.ciclo_id,resultado:parse,
  validar:d=>so(d,['ciclo_id'])||!ehUuid(d.ciclo_id)?invalido():null,
  montar:async()=>({params:{},precondicao:[['publicada','GRADE_NAO_PUBLICADA','EXISTS(SELECT 1 FROM gh_publicacoes WHERE ciclo_id=$entidade AND retirada_em IS NULL)']],
   escritas:[`UPDATE gh_publicacoes SET retirada_em=${INSTANTE},retirada_por_pessoa_id=${ATOR} WHERE ciclo_id=$entidade AND retirada_em IS NULL AND ${MARCA}`,
    alteracao({tabela:'gh_publicacoes',registro:'$entidade',campo:'retirada_em',novo:INSTANTE})],
   leituras:[`SELECT json_object('retirada',1) AS dados WHERE ${MARCA}`]})},
 // GH-R16: fechar tira a turma da grade e guarda a ficha; reabrir devolve
 // como estava. Os alunos só veem a mudança quando a Graduação publica.
 situacaoDaTurma('GH.TURMA.FECHAR',true),situacaoDaTurma('GH.TURMA.REABRIR',false),
 // GH-R17: leva a planilha dos departamentos ao ciclo, antes da 1ª publicação.
 carregarPlanilha,
 // Graduação: preparação e correções, inclusive depois do envio (§4),
 // sem contar como mudança departamental (o aval da 470 não muda).
 {...BASE,codigo:'GH.TURMA.SALVAR',menu:MENU_GRADUACAO,
  validar:d=>{
   const extra=['modalidade','excecao_cg','excecao_cg_registro','turma_aberta','ministrantes'];
   const e=validarFicha(d,extra);if(e)return e;
   if(d.modalidade!==undefined&&!['TEORICA','PRATICA'].includes(d.modalidade))return invalido('modalidade');
   for(const k of ['excecao_cg','turma_aberta'])if(d[k]!==undefined&&typeof d[k]!=='boolean')return invalido(k);
   if(d.excecao_cg_registro!==undefined&&d.excecao_cg_registro!==null&&!R.textoValido(d.excecao_cg_registro,300))return invalido('excecao_cg_registro');
   if(d.ministrantes!==undefined&&(!Array.isArray(d.ministrantes)||d.ministrantes.length>20||d.ministrantes.some(x=>!ehUuid(x))||new Set(d.ministrantes).size!==d.ministrantes.length))return invalido('ministrantes');
   return null;
  },
  montar:async({db,dados:d})=>{
   const {r,t}=await carregarTurma(db,d.turma_id);
   const pre=[turmaExiste(t),versaoTurma,naoFechada];
   if(!t)return {params:{versao:d.versao},precondicao:pre,escritas:[]};
   const tt={...t,modalidade:d.modalidade??t.modalidade};
   const n=fichaNova(tt,d,{graduacao:true});
   const excecao=d.excecao_cg??t.excecao_cg,registro=excecao?(R.textoLimpo(d.excecao_cg_registro===undefined?t.excecao_cg_registro:d.excecao_cg_registro)||null):null;
   const aberta=d.turma_aberta??t.turma_aberta;
   // Horário que não mudou fica como está: o que passou a cruzar uma
   // obrigatória alterada depois (07/12/2026) e o que veio da planilha dos
   // departamentos (24/12/2026). O resto da ficha pode ser corrigido.
   const mudou=JSON.stringify(n.encontros)!==JSON.stringify(t.encontros)||tt.modalidade!==t.modalidade||Boolean(excecao)!==Boolean(t.excecao_cg);
   // Grade histórica registra o que aconteceu: só a forma dos encontros vale.
   const problemas=mudou&&R.ehTeorica(tt)&&!r.ciclo.historico?horarioAceito(tt,n,r,{excecaoCg:excecao}):[];
   if(problemas.length)pre.push(condicao('horario',problemas[0].codigo,false));
   if(!R.ehTeorica(tt)&&n.encontros.length)pre.push(condicao('pratica','PRATICA_SEM_HORARIO',false)); // §9.2
   const comVagas=!n.conforme&&n.vagas.psicologia!==null; // demais públicos podem ficar em branco (07/12/2026)
   if(aberta&&!comVagas)pre.push(condicao('turma_aberta','VAGAS_NAO_REGISTRADAS',false)); // §9.4
   const fixos=t.tipo_psicologo==='OBRIGATORIA'&&(JSON.stringify(n.encontros)!==JSON.stringify(t.encontros)||tt.modalidade!==t.modalidade);
   const registrouVagas=t.vagas_conforme_anterior&&!n.conforme&&R.PUBLICOS.some(([k])=>n.vagas[k]!==null);
   const ministrantes=d.ministrantes;
   const escritas=[gravarFicha(false),
    `UPDATE gh_turmas SET modalidade=$modalidade,excecao_cg=$excecao,excecao_cg_registro=$registro,turma_aberta=$aberta,turma_aberta_em=CASE WHEN $aberta=1 THEN coalesce(turma_aberta_em,${INSTANTE}) END,turma_aberta_por_pessoa_id=CASE WHEN $aberta=1 THEN coalesce(turma_aberta_por_pessoa_id,${ATOR}) END${registrouVagas?`,vagas_registradas_em=${INSTANTE},vagas_registradas_por_pessoa_id=${ATOR}`:''} WHERE id=$entidade AND ${MARCA}`,
    ...(fixos?[`UPDATE gh_ciclos SET revisao_fixos=revisao_fixos+1 WHERE id=(SELECT ciclo_id FROM gh_turmas WHERE id=$entidade) AND ${MARCA}`]:[]),
    ...auditar(),...auditar(['modalidade','excecao_cg','turma_aberta'])];
   const params={versao:d.versao,modalidade:tt.modalidade,excecao:excecao?1:0,registro,aberta:aberta?1:0,...paramsFicha(t,n),
    a_modalidade:t.modalidade,n_modalidade:tt.modalidade,a_excecao_cg:t.excecao_cg?1:0,n_excecao_cg:excecao?1:0,a_turma_aberta:t.turma_aberta?1:0,n_turma_aberta:aberta?1:0};
   if(ministrantes){
    params.ministrantes=JSON.stringify(ministrantes);
    pre.push(['ministrantes_docentes','MINISTRANTE_SEM_VINCULO_DOCENTE',"NOT EXISTS(SELECT 1 FROM json_each($ministrantes) AS x WHERE NOT EXISTS(SELECT 1 FROM pes_vinculos AS v WHERE v.pessoa_id=x.value AND v.tipo_codigo='DOCENTE' AND v.encerrado_em IS NULL))"]);
    escritas.push(`UPDATE gh_ministrantes SET retirado_em=${INSTANTE},retirado_por_pessoa_id=${ATOR} WHERE turma_id=$entidade AND retirado_em IS NULL AND pessoa_id NOT IN (SELECT value FROM json_each($ministrantes)) AND ${MARCA}`,
     `INSERT INTO gh_ministrantes(turma_id,pessoa_id,departamento_id,declarado_em,declarado_por_pessoa_id) SELECT $entidade,x.value,(SELECT v.unidade_id FROM pes_vinculos AS v WHERE v.pessoa_id=x.value AND v.tipo_codigo='DOCENTE' AND v.encerrado_em IS NULL),${INSTANTE},${ATOR} FROM json_each($ministrantes) AS x WHERE NOT EXISTS(SELECT 1 FROM gh_ministrantes WHERE turma_id=$entidade AND pessoa_id=x.value AND retirado_em IS NULL) AND ${MARCA}`);
   }
   return {params,precondicao:pre,escritas,leituras:[devolverTurma]};
  }},
];

// Operações do docente e da secretaria aceitam "como" (pessoa) só do mestre:
// o batch recusa a chamada de qualquer outra conta (VER_COMO_SO_MESTRE).
const COM_VER_COMO=new Set(['GH.DOCENTE.CONSULTAR','GH.PARTICIPACAO.SALVAR','GH.FICHA.SALVAR','GH.DEPARTAMENTO.CONSULTAR','GH.CONFERENCIA.SALVAR','GH.MINISTRANTE.SALVAR','GH.ENTREGA.ENVIAR']);
function comVerComo(def){
 return {...def,
  validar:(d,ctx)=>{if(d?.como!==undefined&&d.como!==null&&!ehUuid(d.como))return invalido('como');const {como:_,...resto}=d??{};return def.validar(resto,ctx);},
  montar:async c=>{const como=c.dados.como??null,{como:_,...dados}=c.dados;const r=await def.montar({...c,dados,como});
   return {...r,params:{...r.params,como},precondicao:[['ver_como','VER_COMO_SO_MESTRE',`($como IS NULL OR ${mestreDaConta})`],
    // O mestre passa pela autorização sem escopo; no "ver como" vale o escopo
    // da pessoa escolhida (departamento, ministrante), conferido no batch.
    ['ver_como_escopo','FORA_DO_ESCOPO',`($como IS NULL OR (${def.escopo}))`],...(r.precondicao??[])]};}};
}
export const operacoes=OPERACOES.map(op=>COM_VER_COMO.has(op.codigo)?comVerComo(op):op);

// Prazo: dia e hora escolhidos pela Graduação, no horário de São Paulo
// (UTC−3, sem horário de verão desde 2019). Ex.: "2027-03-15T12:00" vale
// até 12h00 de 15/03. Só a data vale até 23h59 daquele dia.
const PRAZO=/^(\d{4}-\d{2}-\d{2})(?:T([01]\d|2[0-3]):([0-5]\d))?$/;
export const prazoValido=s=>{const m=typeof s==='string'?PRAZO.exec(s):null;return Boolean(m)&&new Date(m[1]+'T00:00:00Z').toISOString().slice(0,10)===m[1];};
export const prazoSaoPaulo=s=>{const m=PRAZO.exec(s);return new Date(Date.parse(m[1]+(m[2]?`T${m[2]}:${m[3]}:00.000`:'T23:59:59.999')+'-03:00')).toISOString();};

// Turmas do ciclo a partir da Estrutura Curricular (B10).
// Disciplinas da Estrutura Curricular atual, como turma do ciclo: código,
// nome, grupo, departamento, tipo, semestre ideal e créditos vêm sempre daqui
// (a Estrutura é atualizada no módulo dela). situacao diz se a disciplina
// entra no semestre pedido: 'SEMESTRE' (marcada para a grade e oferecida no
// semestre), 'NAO_MARCADA', 'OUTRO_SEMESTRE', 'SEM_SEMESTRE' ou 'FORA'
// (excluída, substituída ou externa).
export async function estruturaDoSemestre(db,{semestre}){
 const r=await retratoEstrutura(db);
 const sem=semestre===1?'PRIMEIRO':'SEGUNDO';
 const psicologo=new Set(r.ins_habilitacoes.filter(h=>h.ordem_principal===1).map(h=>h.id));
 const curriculo=new Map(r.ec_curriculos.map(c=>[c.codigo,c]));
 const unidades=new Map(r.ins_unidades.filter(u=>u.ambito==='IPUSP'&&!u.encerrada_em).map(u=>[u.sigla.toUpperCase(),u.id]));
 const mapa=new Map();
 for(const d of efetivas(r)){
  const situacao=['EXCLUIDA','SUBSTITUIDA'].includes(d.situacao)||d.universo==='EXTERNA'?'FORA':!d.selecionada_para_grade?'NAO_MARCADA':!d.semestre_efetivo?'SEM_SEMESTRE':d.semestre_efetivo!=='AMBOS'&&d.semestre_efetivo!==sem?'OUTRO_SEMESTRE':'SEMESTRE';
  const grupo=/^(PSA|PSC|PSE|PST)/.exec(d.codigo)?.[1]??(d.codigo.startsWith('470')?'INTER':'OUTRAS');
  const ps=d.oferta.ofertas.find(o=>psicologo.has(curriculo.get(o.curriculo_codigo)?.habilitacao_id));
  const tipo=d.universo==='IP_PARA_OUTRAS'?null:d.tipo_principal;
  mapa.set(d.id,{situacao,turma:{disciplina_id:d.id,codigo:d.codigo,nome:(d.nome+(d.observacao_grade?' – '+d.observacao_grade:'')).slice(0,400),grupo,
   departamento_id:['PSA','PSC','PSE','PST'].includes(grupo)?(d.departamento_id??unidades.get(String(d.departamento??'').toUpperCase())??unidades.get(grupo)??null):null,
   modalidade:d.modalidade??null,tipo,periodo_ideal:d.universo==='IP_PARA_OUTRAS'?null:d.periodo_ideal,tipo_psicologo:ps?.tipo??null,periodo_psicologo:ps?.periodo_ideal??null,
   creditos_aula:Number.isInteger(d.creditos_aula)?d.creditos_aula:null}});
 }
 return mapa;
}
const MOTIVO_FORA={FORA:'Excluída, substituída ou externa na Estrutura',NAO_MARCADA:'Não está marcada para a grade na Estrutura',OUTRO_SEMESTRE:'Na Estrutura atual é oferecida no outro semestre',SEM_SEMESTRE:'Sem semestre de oferecimento na Estrutura'};
// Turma nova a partir da Estrutura: obrigatória já oferecida, com 70 vagas.
const turmaNova=base=>({id:crypto.randomUUID(),...base,oferta:base.tipo==='OBRIGATORIA'?'OFERECIDA':null,encontros_json:'[]',vagas_psicologia:base.tipo==='OBRIGATORIA'?VAGAS_OBRIGATORIAS:null,
 vagas_fora:null,vagas_intercambistas:null,vagas_sessenta:null,excecao_cg:0,excecao_cg_registro:null,ministrantes:[]});
// Primeira grade do semestre: as disciplinas marcadas “Adicionada à grade
// horária” na Estrutura (B10), como a prévia EC.PREPARACAO.PREVIA.
export async function turmasDaEstrutura(db,{semestre}){
 const mapa=await estruturaDoSemestre(db,{semestre}),turmas=[],fora=[];
 for(const {situacao,turma} of mapa.values()){
  if(situacao==='SEMESTRE')turmas.push(turmaNova(turma));
  else if(situacao==='SEM_SEMESTRE')fora.push({codigo:turma.codigo,motivo:MOTIVO_FORA.SEM_SEMESTRE});
 }
 return {turmas:turmas.sort((a,b)=>a.codigo.localeCompare(b.codigo)),fora};
}
// Grades seguintes (decisão de 07/12/2026): prévia com tudo o que foi
// ministrado no último ciclo do mesmo semestre, com os ministrantes que ainda
// têm vínculo docente. Obrigatória vem com horário, vagas e exceção da CG;
// optativa vem em branco e o anterior é só sugestão na tela. Os dados da
// disciplina vêm da Estrutura atual. O que a Estrutura atual tirou do
// semestre fica fora, listado.
export async function turmasDaGradeAnterior(db,{semestre},anterior){
 const mapa=await estruturaDoSemestre(db,{semestre}),turmas=[],fora=[];
 const vinculos=new Map((await linhas(db,"SELECT pessoa_id,unidade_id FROM pes_vinculos WHERE tipo_codigo='DOCENTE' AND encerrado_em IS NULL")).map(v=>[v.pessoa_id,v.unidade_id]));
 for(const a of anterior.turmas){
  if(R.ehFechada(a)&&!R.ehObrigatoria(a))continue; // optativa fechada no semestre não foi ministrada (GH-R16)
  if(a.oferta!=='OFERECIDA'&&a.modalidade!=='PRATICA')continue; // ministrada: obrigatória, optativa oferecida ou prática
  const e=mapa.get(a.disciplina_id);
  if(!e||e.situacao!=='SEMESTRE'){fora.push({codigo:a.codigo,motivo:e?MOTIVO_FORA[e.situacao]:'Não está mais na Estrutura Curricular'});continue;}
  const t=turmaNova(e.turma);
  if(!t.modalidade)t.modalidade=a.modalidade;
  // Optativa (decisão de 07/12/2026): oferta, horário e vagas em branco; ao
  // marcar que será oferecida, a tela sugere os do oferecimento anterior
  // (retratoCiclo, "anterior") e o docente confirma. Só fica gravado o que
  // ele confirmou.
  if(R.ehObrigatoria(t)){
   if(R.ehTeorica(t)&&a.encontros.length)t.encontros_json=JSON.stringify(a.encontros);
   t.vagas_fora=a.vagas.fora;t.vagas_intercambistas=a.vagas.intercambistas;t.vagas_sessenta=a.vagas.sessenta;
   t.vagas_psicologia=a.vagas.psicologia??t.vagas_psicologia;
   if(a.excecao_cg){t.excecao_cg=1;t.excecao_cg_registro=a.excecao_cg_registro;}
  }
  t.ministrantes=a.ministrantes.filter(m=>vinculos.has(m.pessoa_id)).map(m=>({pessoa_id:m.pessoa_id,departamento_id:vinculos.get(m.pessoa_id)}));
  turmas.push(t);
 }
 return {turmas:turmas.sort((a,b)=>a.codigo.localeCompare(b.codigo)),fora};
}
