// Ponto de partida das filas (Chamados, etapa 1B): o cenário da 1A com a chave
// da 1B ligada, a chefia da Graduação e a da Contabilidade em exercício e o
// portal do aluno pronto para enviar pedidos de verdade. Tudo sintético.
import {cenario1A,ENV_1A,SETOR,PESSOA,CONTA,SESSAO,EDITA_TUDO,em,sql,um,uuid,AGORA,S,P} from './ate.mjs';
import {criarServico} from '../../../worker/banco/servico.mjs';
import {DECLARACAO} from '../../../worker/banco/modulos/trt.mjs';

export const ENV_1B=Object.freeze({...ENV_1A,CHAMADOS_1B:'ligada',TRT_LIBERADO:'1',COL_LIBERADO:'1',BUSP_LIBERADO:'1',EXC_LIBERADO:'1',TRP_LIBERADO:'1',HAB_LIBERADO:'1',MIX_LIBERADO:'1',INTERCAMBIO_LIBERADO:'1'});
export const ok=(r,m)=>{if(r.resposta!=='SUCESSO')throw new Error((m??'')+' '+JSON.stringify(r));return r.resultado;};
export const recusa=(r)=>[r.resposta,r.motivo];
export async function cenario1B(t,{env=ENV_1B,chefias=true,virada=true}={}){
 const c=await cenario1A(t,{env});
 const aluno=c.novo();
 await c.db.batch([
  c.db.prepare("UPDATE ace_sessoes SET portal=CASE WHEN id IN (?1,?2,?3) THEN 'ALUNO' ELSE 'EQUIPE' END").bind(S.ALUNO,S.SEM,S.DUP),
  c.db.prepare("INSERT INTO pes_vinculos(id,pessoa_id,tipo_codigo,origem,registrado_em) VALUES(?1,?2,'ALUNO','EQUIPE',?3)").bind(aluno,P.ALUNO,AGORA),
  c.db.prepare('INSERT INTO pes_vinculos_aluno(vinculo_id,ingresso_ano,ingresso_semestre) VALUES(?1,2021,1)').bind(aluno),
  c.db.prepare("UPDATE ins_servicos SET ativo=1,regime='CONTINUO' WHERE codigo IN ('COL','BUSP','TRT')"),
  c.db.prepare("INSERT INTO ins_servicos(codigo,nome,regime,modulo_codigo,ativo,criado_em) SELECT 'TRT_SERVICO','Trancamento total','CONTINUO','trt',1,?1 WHERE NOT EXISTS(SELECT 1 FROM ins_servicos WHERE modulo_codigo='trt')").bind(AGORA),
  c.db.prepare("UPDATE col_configuracao SET periodo_letivo_id='20271' WHERE id=1"),
  c.db.prepare("UPDATE busp_configuracao SET email_financeiro='contabilidade@exemplo.invalid' WHERE id=1"),
 ]);
 // O Worker do aluno não tem a chave da 1B: só a virada gravada no banco vale.
 let n=950000;
 const doAluno=criarServico({env:{...env,CHAMADOS_1A:undefined,CHAMADOS_1B:undefined},db:c.db,agora:()=>AGORA,novoUuid:()=>uuid(++n)});
 c.aluno=(codigo,dados,exec=c.novo())=>doAluno.alterar(codigo,{identidade:c.quem.aluno,execucao_id:exec,dados});
 // Pedido enviado pelo formulário de verdade.
 c.trt=async(extra={})=>{const id=c.novo();ok(await c.aluno('TRT.PEDIDO.ENVIAR',{id,chave_envio:c.novo(),nome_informado:'Pessoa Ficticia Um',numero_usp_informado:'1000001',ingresso_ano:2021,divergencia:false,email_contato:'um@exemplo.invalid',justificativa:'TEXTO_RESTRITO_FICTICIO',confirmou:true,ciente_pendente:true,declaracao_versao:DECLARACAO,...extra}),'TRT');return id;};
 c.busp=async(extra={})=>{const id=c.novo();ok(await c.aluno('BUSP.PEDIDO.ENVIAR',{id,chave_envio:c.novo(),nome_informado:'Pessoa Ficticia Um',numero_usp_informado:'1000001',cpf:'529.982.247-25',observacoes:'Pedido fictício.',caso:'PERDA_EXTRAVIO',anexos:[],...extra}),'BUSP');return id;};
 // Pedidos em volume, direto na tabela, como os que já existiam antes da virada.
 c.semearTrt=async(quantos,{estado='PENDENTE',recebido='2026-06-01T12:00:00.000Z',origem='PORTAL'}={})=>{const ids=Array.from({length:quantos},()=>c.novo());
  for(let i=0;i<ids.length;i+=25)await c.db.batch(ids.slice(i,i+25).flatMap(id=>[
   c.db.prepare("INSERT INTO sol_solicitacoes(id,tipo_codigo,identidade_id,solicitante_pessoa_id,nome_informado,numero_usp_informado,email_envio,estado_codigo,identificacao_estado,origem,chave_envio,recebido_em,estado_alterado_em,encerrado_em) SELECT ?1,'TRT',i.id,i.pessoa_id,'Pessoa Ficticia Um','1000001','um@exemplo.invalid',?2,'CONFIRMADA',?5,?3,?4,?4,CASE WHEN e.classe='ENCERRADA' THEN ?4 END FROM ace_identidades i JOIN sol_estados e ON e.tipo_codigo='TRT' AND e.codigo=?2 WHERE i.pessoa_id=?6").bind(id,estado,c.novo(),recebido,origem,P.ALUNO),
   c.db.prepare("INSERT INTO trt_pedidos(solicitacao_id,ingresso_ano_informado,email_contato,confirmou_trancamento) VALUES(?1,2021,'um@exemplo.invalid',1)").bind(id)]));
  return ids;};
 c.versao=async id=>(await um(c.db,'SELECT versao FROM sol_solicitacoes WHERE id=?1',id)).versao;
 c.item=(id,servico='TRT',origem='SOL')=>um(c.db,'SELECT responsavel_pessoa_id AS pessoa,unidade_id AS setor,versao FROM ate_itens WHERE origem=?1 AND origem_id=?2 AND servico_codigo=?3',origem,id,servico);
 c.movimentos=(id,servico='TRT',origem='SOL')=>sql(c.db,'SELECT * FROM ate_movimentos WHERE origem=?1 AND origem_id=?2 AND servico_codigo=?3 ORDER BY versao',origem,id,servico);
 c.conclusoes=(id,servico='TRT',origem='SOL')=>sql(c.db,'SELECT * FROM ate_vw_conclusoes WHERE origem=?1 AND origem_id=?2 AND servico_codigo=?3 ORDER BY evento_seq',origem,id,servico);
 c.evento=exec=>um(c.db,'SELECT seq,resultado,motivo_codigo,ator_pessoa_id,detalhe_json FROM aud_eventos WHERE execucao_id=?1',exec).then(e=>e&&{...e,detalhe:JSON.parse(e.detalhe_json??'null')});
 c.virar=async(ligada=true,quem='MESTRE',exec=c.novo())=>{const v=(await um(c.db,'SELECT coalesce(max(versao),0) AS v FROM ate_viradas')).v;return c.op('ATE.VIRADA.GRAVAR',quem,{ligada,versao:v},exec);};
 c.atribuir=async(id,pessoa,quem='TITULAR',{servico='TRT',origem='SOL',exec=c.novo(),versao,recado}={})=>c.op('ATE.ITEM.ATRIBUIR',quem,{origem,id,servico,versao:versao??(await c.item(id,servico,origem))?.versao??0,pessoa_id:PESSOA[pessoa]??pessoa,...(recado===undefined?{}:{recado})},exec);
 c.destino=async(servico,modo,pessoa=null,{quem='TITULAR',setor=SETOR.GRAD}={})=>{const l=await um(c.db,'SELECT versao FROM ate_destinos WHERE unidade_id=?1 AND servico_codigo=?2 AND fim_em IS NULL',setor,servico);return c.op('ATE.DESTINO.GRAVAR',quem,{unidade_id:setor,itens:[{id:c.novo(),versao:l?.versao??0,servico,modo,pessoa_id:pessoa?PESSOA[pessoa]:null}]});};
 // Os serviços financeiros são da Contabilidade fictícia.
 if(chefias){
  ok((await c.chefia()).r,'chefia');ok((await c.chefia('CONTADORA',SETOR.CONT)).r,'chefia da Contabilidade');
  ok(await c.op('ATE.SERVICO.SETOR','MESTRE',{servico:'BUSP.FINANCEIRO',unidade_id:SETOR.CONT,id:c.novo(),versao:0}),'setor do Financeiro');
 }
 if(virada)ok(await c.virar(),'virada');
 return c;
}
export {SETOR,PESSOA,CONTA,SESSAO,EDITA_TUDO,em,sql,um,uuid,AGORA,S,P,ENV_1A};
