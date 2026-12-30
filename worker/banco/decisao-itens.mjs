// Decisão de várias disciplinas numa operação (revisão de UX de 16/12/2026),
// para a Exclusão de disciplinas e o Trancamento parcial. A equipe marca a
// decisão de cada disciplina, escolhe se avisa o aluno e clica em Salvar,
// como no gerenciador da Abertura de Habilitações. Tudo num batch: as
// decisões, a conclusão do pedido quando não sobra pendente (EXC-R05,
// TRP-R05) e, se pedido, o aviso com o resultado.
//
// A forma antiga ({ordem, decisao, motivo}) continua aceita pela operação e
// é tratada no módulo; aqui fica só a forma {decisoes:[...], avisar}.
import {MARCA,INSTANTE,ATOR} from './unidade.mjs';
import {eventoInterno,mudancaCondicional} from './modulos/sol.mjs';
import {alteracao} from './modulos/aud.mjs';
import {ehUuid} from './uuid.mjs';
import {todas} from './d1.mjs';

export const emLote=d=>Boolean(d&&Object.hasOwn(d,'decisoes'));

export function validarDecisoesEmLote(d,{decisoes:validas,limite}){
 if(Object.keys(d).some(k=>!['id','versao','decisoes','avisar'].includes(k))||!ehUuid(d.id)||!Number.isInteger(d.versao)||d.versao<1)return {motivo:'CAMPO_INVALIDO',campo:'versao'};
 if(d.avisar!==undefined&&typeof d.avisar!=='boolean')return {motivo:'CAMPO_INVALIDO',campo:'avisar'};
 if(!Array.isArray(d.decisoes)||!d.decisoes.length||d.decisoes.length>limite)return {motivo:'CAMPO_INVALIDO',campo:'decisoes'};
 for(const x of d.decisoes){
  if(!x||typeof x!=='object'||Array.isArray(x)||Object.keys(x).some(k=>!['ordem','decisao','motivo'].includes(k)))return {motivo:'CAMPO_INVALIDO',campo:'decisoes'};
  if(!Number.isInteger(x.ordem)||x.ordem<1||x.ordem>limite)return {motivo:'CAMPO_INVALIDO',campo:'ordem'};
  if(!validas.includes(x.decisao))return {motivo:'CAMPO_INVALIDO',campo:'decisao'};
  if(x.decisao==='INDEFERIDA'){if(typeof x.motivo!=='string'||x.motivo.trim().length<10)return {motivo:'CAMPO_INVALIDO',campo:'motivo'};if(x.motivo.trim().length>2000)return {motivo:'TEXTO_LONGO_DEMAIS',campo:'motivo'};}
  else if(x.motivo!==undefined)return {motivo:'CAMPO_INVALIDO',campo:'motivo'};
 }
 if(new Set(d.decisoes.map(x=>x.ordem)).size!==d.decisoes.length)return {motivo:'CAMPO_INVALIDO',campo:'decisoes'};
 return null;
}

// tabela: exc_itens ou trp_itens; pedidos: exc_pedidos ou trp_pedidos;
// rotulos: detalhe do evento interno por decisão; base: precondições do
// pedido (existência, versão, identificação); mensagem: aviso com o
// resultado ({params, precondicao, escritas}).
export async function montarDecisoesEmLote({dados,env,db},{tabela,pedidos,rotulos,base,mensagem}){
 const params={versao:dados.versao,quantas:dados.decisoes.length},precondicao=[...base],escritas=[];
 dados.decisoes.forEach((x,i)=>{
  const n=i+1,item=`solicitacao_id=$entidade AND ordem=$ordem_${n}`;
  Object.assign(params,{[`ordem_${n}`]:x.ordem,[`decisao_${n}`]:x.decisao,[`motivo_${n}`]:x.decisao==='INDEFERIDA'?x.motivo.trim():null});
  precondicao.push([`item_existe_${n}`,'ITEM_INEXISTENTE',`EXISTS (SELECT 1 FROM ${tabela} WHERE ${item})`],
   [`item_pendente_${n}`,'ITEM_JA_DECIDIDO',`EXISTS (SELECT 1 FROM ${tabela} WHERE ${item} AND situacao='PENDENTE')`]);
  escritas.push(
   alteracao({tabela,registro:`$entidade||'|'||$ordem_${n}`,campo:'situacao',anterior:'situacao',novo:`$decisao_${n}`,de:tabela,condicao:item}),
   alteracao({tabela,registro:`$entidade||'|'||$ordem_${n}`,campo:'motivo',anterior:'motivo',novo:`$motivo_${n}`,de:tabela,condicao:`${item} AND $motivo_${n} IS NOT NULL`}),
   `UPDATE ${tabela} SET situacao=$decisao_${n}, decidida_em=${INSTANTE}, decidida_por_pessoa_id=${ATOR}, motivo=$motivo_${n}, versao=versao+1 WHERE ${item} AND ${MARCA}`,
   eventoInterno(`(SELECT codigo_no_envio FROM ${tabela} WHERE ${item})||CASE $decisao_${n} ${Object.entries(rotulos).map(([k,v])=>`WHEN '${k}' THEN '${v}'`).join(' ')} END`),
  );
 });
 escritas.push(...mudancaCondicional({de:'PENDENTE',para:'CONCLUIDO',condicao:`NOT EXISTS (SELECT 1 FROM ${tabela} WHERE solicitacao_id=$entidade AND situacao='PENDENTE')`}));
 const ensaio=(await todas(db,`SELECT ensaio FROM ${pedidos} WHERE solicitacao_id = $id`,{id:dados.id})).linhas[0]?.ensaio===1;
 const r={params,precondicao,escritas,detalheSucesso:"json_object('decisoes',$quantas,'avisar',$avisar)"};
 params.avisar=0;
 if(dados.avisar!==true||ensaio)return r;
 // O aviso traz o resultado de todas as disciplinas: só vai quando esta
 // operação decide todas as que faltavam (o pedido conclui no mesmo batch).
 const m=mensagem({env});params.avisar=1;
 return {...r,params:{...params,...m.params},precondicao:[...precondicao,['todas_decididas','ITEM_PENDENTE',`(SELECT count(*) FROM ${tabela} WHERE solicitacao_id=$entidade AND situacao='PENDENTE')=$quantas`],...m.precondicao],escritas:[...escritas,...m.escritas]};
}
