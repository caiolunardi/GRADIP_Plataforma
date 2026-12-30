// Observação do alcance dos pedidos (Chamados, etapa 1A; ESC-R01 a ESC-R10 e
// ARQ 13.3). Calcula o que a regra da 1B decidiria para uma operação que o
// portal já respondeu, e soma o resultado em ate_observacoes. Nada aqui
// recusa, filtra ou muda a resposta: roda depois dela, fora do batch, e uma
// falha só vira uma linha de log sem dado de pessoa.
//
// O que existe para decidir na 1A: conta, setor, menu, cargo com vigência e o
// destino configurado. O que ainda não existe: responsável gravado no pedido,
// parecer aberto e liberação de consulta. Esses fatores saem SEM_DADO, e o
// caso que depende deles vira SEM_DADOS, nunca recusa prevista.
import {primeira} from './d1.mjs';
import {ALCANCE,OBSERVADOS} from './alcance-declaracoes.mjs';
import {PESSOA_DA_CONTA,caminhoDaColuna,nivelPorRegra,emVigor,impedimentoDoCargo,exerceCargo,fatosDoDestinoSql,destinoPrevisto,abertoAoSetor,vinculoNoSetor} from './ate-regras.mjs';
import {mestreDaConta} from './portal-politica.mjs';
import {somarObservacao} from './modulos/ate.mjs';

// Quanto a resposta espera pela observação antes de seguir sem ela.
export const LIMITE_MS=1500;

// Onde está o pedido: de cada objeto, quando ele entrou e a solicitação dele.
const OBJETOS={
 SOLICITACAO:{desde:'(SELECT recebido_em FROM sol_solicitacoes WHERE id=$objeto)',solicitacao:'$objeto'},
 PROCESSO:{desde:'(SELECT criado_em FROM dip_processos WHERE id=$objeto)',solicitacao:'(SELECT solicitacao_id FROM dip_processos WHERE id=$objeto)'},
 VERSAO_COLACAO:{desde:'(SELECT s.recebido_em FROM col_versoes AS v JOIN sol_solicitacoes AS s ON s.id=v.solicitacao_id WHERE v.id=$objeto)',solicitacao:'(SELECT solicitacao_id FROM col_versoes WHERE id=$objeto)'},
};
// Um objeto por serviço: em DIP.PEDIDO.VINCULAR o processo e o pedido de
// colação são de donos diferentes.
const localDe=(d,servico)=>d.outroPedido?.servico===servico?d.outroPedido:d.localizar??null;
function fatosSql({declaracao:d,servico}){
 const t='$instante';const local=localDe(d,servico);
 const desde=local?OBJETOS[local.objeto].desde:null;
 const conta=`'mestre',${mestreDaConta},'conta_de_setor',EXISTS(SELECT 1 FROM ace_identidades WHERE id=$conta AND unidade_id IS NOT NULL),'pessoa',${PESSOA_DA_CONTA}`;
 if(!servico)return `SELECT json_object(${conta}) AS fatos`;
 const comChefia=`EXISTS(SELECT 1 FROM ate_chefias AS cx WHERE cx.unidade_id=v.unidade_id AND ${emVigor('cx',t)} AND ${impedimentoDoCargo('cx',t)} IS NULL)`;
 return `SELECT json_object(${conta},'setor',v.unidade_id,'nivel',${nivelPorRegra(PESSOA_DA_CONTA,caminhoDaColuna('s.menu_id'))},
  'cargo',CASE WHEN ${exerceCargo(PESSOA_DA_CONTA,'v.unidade_id','TITULAR',t)} THEN 'TITULAR' WHEN ${exerceCargo(PESSOA_DA_CONTA,'v.unidade_id','SUBSTITUTA',t)} THEN 'SUBSTITUTA' END,
  'setor_com_chefia',${comChefia},'no_setor',${vinculoNoSetor(PESSOA_DA_CONTA,'v.unidade_id')},'pedido_desde',${desde??'NULL'},
  'destino',json(${fatosDoDestinoSql({t,quando:desde?`coalesce(${desde},${t})`:t})})) AS fatos
  FROM ate_servicos AS s JOIN ate_vw_servico_setor AS v ON v.servico_codigo=s.codigo WHERE s.codigo=$servico`;
}

// As duas recusas de hoje para quem não tem o menu do serviço.
const SEM_MENU=new Set(['ACESSO_NAO_LIBERADO','PERFIL_SEM_OPERACAO']);
// Cada fator da ESC-R01, sozinho: SIM, NAO ou SEM_DADO.
export function fatoresDoAlcance(f){
 const previsto=f.setor?destinoPrevisto(f.destino):null;
 return {
  pessoa:f.pessoa?'SIM':'NAO',setor:f.setor?'SIM':'SEM_DADO',mestre:f.mestre?'SIM':'NAO',cargo:f.cargo??'NAO',
  // Nenhum pedido tem responsável gravado na 1A. O destino configurado no dia
  // em que ele entrou é a única indicação, e só quando aponta uma pessoa.
  responsavel:!previsto?.responsavel?'SEM_DADO':previsto.responsavel===f.pessoa?'SIM':'NAO',
  // Serviço aberto a qualquer pessoa do setor: vale o vínculo, não o responsável.
  equipe:!f.setor?'SEM_DADO':!abertoAoSetor(f.destino)?'NAO_SE_APLICA':f.no_setor?'SIM':'NAO',
  parecer:'SEM_DADO',consulta:'SEM_DADO',
 };
}
// A decisão, sem banco e sem relógio: dá para conferir caso a caso.
export function decidirAlcance({declaracao:d,servico,resposta,motivo},f){
 const papel=f.cargo??(f.mestre?'MESTRE':f.conta_de_setor?'CONTA_DE_SETOR':'SERVIDOR');
 const r=(decisao,porque)=>({decisao,motivo:porque,papel,fatores:fatoresDoAlcance(f)});
 // O que o portal já recusou continua recusado. O caso da chefia sem o menu
 // sai separado porque a 1B abriria esse acesso (seção 2.2): é ampliação a
 // conferir, não defeito.
 if(resposta==='NEGADO')return r('JA_NEGADO',f.cargo&&SEM_MENU.has(motivo)?'CHEFIA_SEM_MENU':motivo);
 if(f.conta_de_setor)return r('RECUSARIA','CONTA_DE_SETOR');
 if(f.cargo)return r('PERMITIRIA','CHEFIA');
 if(f.mestre)return r('PERMITIRIA','MESTRE');
 if(d.tipo==='MESTRE')return r('RECUSARIA','EXCLUSIVA_DO_MESTRE');
 if(!f.setor)return r('SEM_DADOS','SERVICO_SEM_SETOR');
 if(f.nivel===1)return r('RECUSARIA','SOMENTE_LEITURA');
 if(d.tipo==='CONFIGURACAO'||d.relatorio)return f.setor_com_chefia?r('RECUSARIA','EXIGE_CHEFIA'):r('SEM_DADOS','SETOR_SEM_CHEFIA');
 const equipe=fatoresDoAlcance(f).equipe;
 if(equipe==='SIM'&&(d.tipo==='CONJUNTO'||f.pedido_desde))return r('PERMITIRIA','FILA_DO_SETOR');
 if(d.tipo==='CONJUNTO')return r('FILTRARIA','SO_A_PROPRIA_FILA');
 if(d.cria===servico)return r('PERMITIRIA','PROCESSO_NOVO');
 if(!f.pedido_desde)return r('SEM_DADOS','PEDIDO_NAO_LOCALIZADO');
 if(equipe==='NAO')return r('RECUSARIA','FORA_DO_SETOR');
 const dono=fatoresDoAlcance(f).responsavel;
 return dono==='SIM'?r('PERMITIRIA','DESTINO_PREVISTO'):dono==='NAO'?r('RECUSARIA','DESTINO_DE_OUTRA_PESSOA'):r('SEM_DADOS','RESPONSAVEL_NAO_REGISTRADO');
}

// Só o que passou pela conferência de acesso de hoje: sucesso, conflito de
// estado ou recusa de acesso. Entrada inválida, repetição e falha não dizem
// nada sobre alcance.
const OBSERVAVEIS=new Set(['SUCESSO','CONFLITO','NEGADO']);
async function medir(db,{codigo,def,dados,conta,resposta,execucao,agora}){
 const declaracao=ALCANCE.get(codigo)??{tipo:'SEM_DECLARACAO',servicos:[]};
 let servicos=declaracao.servicos;
 if(declaracao.servicoPelaModalidade){
  const m=(await primeira(db,'SELECT servico_codigo FROM mix_pedidos WHERE solicitacao_id=$id',{id:dados[declaracao.localizar.campo]??null})).linha;
  if(m)servicos=[m.servico_codigo];
 }
 const instante=resposta.instante??agora;
 for(const servico of servicos.length?servicos:[null]){
  const local=localDe(declaracao,servico);
  const linha=(await primeira(db,fatosSql({declaracao,servico}),{conta,instante,...(servico?{servico}:{}),...(local?{objeto:dados[local.campo]??null}:{})})).linha;
  const f=linha?JSON.parse(linha.fatos):{};
  const d=declaracao.tipo==='SEM_DECLARACAO'?{decisao:'SEM_DADOS',motivo:'OPERACAO_SEM_DECLARACAO',papel:f.mestre?'MESTRE':f.conta_de_setor?'CONTA_DE_SETOR':'SERVIDOR'}:decidirAlcance({declaracao,servico,resposta:resposta.resposta,motivo:resposta.motivo},f);
  await somarObservacao(db,{operacao:def.codigo,servico:servico??'-',decisao:d.decisao,motivo:d.motivo,papel:d.papel,resposta:resposta.resposta,instante,execucao});
 }
}
// Chamada por servico.alterar com a chave ligada. Nunca rejeita.
export async function observarAlcance(db,{def,dados,identidade,resposta,execucao,agora},{limite=LIMITE_MS,medidor=medir}={}){
 const d=def&&ALCANCE.get(def.codigo);
 if(!def||def.exige!=='PERFIL'||(d&&!OBSERVADOS.has(d.tipo))||!OBSERVAVEIS.has(resposta?.resposta)||!identidade?.conta)return false;
 let relogio;
 try{
  await Promise.race([
   medidor(db,{codigo:def.codigo,def,dados,conta:identidade.conta,resposta,execucao,agora}),
   new Promise((_,recusar)=>{relogio=setTimeout(()=>recusar(new Error('LIMITE')),limite);}),
  ]);
  return true;
 }catch(e){
  // Só o código da operação e a classe do erro: o texto do banco poderia
  // trazer valor de coluna.
  console.error(JSON.stringify({falha:'OBSERVACAO_NAO_REGISTRADA',operacao:def.codigo,erro:e?.message==='LIMITE'?'LIMITE':'BANCO'}));
  return false;
 }finally{clearTimeout(relogio);}
}
