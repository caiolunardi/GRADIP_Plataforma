// Ponto de partida das filas (Chamados, etapa 1B): o cenário da 1A com a chave
// da 1B ligada, a chefia da Graduação e a da Contabilidade em exercício e o
// portal do aluno pronto para enviar pedidos de verdade. Tudo sintético.
import {cenario1A,ENV_1A,SETOR,PESSOA,CONTA,SESSAO,EDITA_TUDO,em,sql,um,uuid,AGORA,S,P} from './ate.mjs';
import {criarServico} from '../../../worker/banco/servico.mjs';
import {DECLARACAO} from '../../../worker/banco/modulos/trt.mjs';

export const ENV_1B=Object.freeze({...ENV_1A,CHAMADOS_1B:'ligada',TRT_LIBERADO:'1',COL_LIBERADO:'1',BUSP_LIBERADO:'1',EXC_LIBERADO:'1',TRP_LIBERADO:'1',HAB_LIBERADO:'1',MIX_LIBERADO:'1',INTERCAMBIO_LIBERADO:'1'});
export const ok=(r,m)=>{if(r.resposta!=='SUCESSO')throw new Error((m??'')+' '+JSON.stringify(r));return r.resultado;};
export const recusa=(r)=>[r.resposta,r.motivo];
// Um pedido de cada serviço, direto nas tabelas, com um aluno fictício próprio
// (nome, e-mail e número diferentes) para dar para conferir quem aparece.
export function criarSemeador({db,novo,titular,agora=AGORA}){
 let ordem=0;
 return async(servico,{estado,email,nome,recebido='2027-02-10T12:00:00.000Z',item=true,caso='PERDA_EXTRAVIO',mesma=null}={})=>{
  const id=novo(),n=String(++ordem).padStart(3,'0'),pessoa=mesma??novo(),tipo=servico.startsWith('MIX')?'MIX':servico.split('.')[0]==='SOL'?'COL':servico.split('.')[0];
  const usp='77'+n+'00',correio=email??`aluno${n}@exemplo.invalid`,quem=nome??`Estudante Fictício ${n}`;
  const l=[];
  if(!mesma)l.push(db.prepare("INSERT INTO pes_pessoas(id,nome,nome_normalizado,numero_usp,origem,criada_em,atualizada_em) VALUES(?1,?2,?3,?4,'EQUIPE',?5,?5)").bind(pessoa,quem,quem.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),usp,agora));
  if(tipo==='DIP'){
   l.push(db.prepare("INSERT INTO dip_processos(id,pessoa_id,colacao_periodo_id,origem,criado_em,atualizado_em) VALUES(?1,?2,'20271','EQUIPE',?3,?3)").bind(id,pessoa,recebido));
   await db.batch(l);return {id,origem:'DIP',servico,pessoa,nome:quem,usp,email:correio};
  }
  const pendente=servico==='SOL.IDENTIFICACAO',e=estado??{TRT:'PENDENTE',TRP:'PENDENTE',EXC:'PENDENTE',HAB:'PENDENTE',MIX:'PENDENTE',COL:pendente?'AGUARDANDO_IDENTIFICACAO':'RECEBIDO',BUSP:servico==='BUSP'?'PENDENTE_EMISSAO':'AGUARDANDO_FINANCEIRO'}[tipo];
  l.push(db.prepare("INSERT INTO sol_solicitacoes(id,tipo_codigo,solicitante_pessoa_id,identidade_id,nome_informado,numero_usp_informado,email_envio,estado_codigo,identificacao_estado,identificacao_motivo_codigo,origem,chave_envio,recebido_em,estado_alterado_em,encerrado_em) SELECT ?1,?2,CASE WHEN ?6=1 THEN NULL ELSE ?3 END,i.id,?4,?5,?7,?8,CASE WHEN ?6=1 THEN 'PENDENTE' ELSE 'CONFIRMADA' END,CASE WHEN ?6=1 THEN 'SEM_CADASTRO' END,'PORTAL',?9,?10,?10,CASE WHEN s.classe='ENCERRADA' THEN ?10 END FROM ace_identidades i JOIN sol_estados s ON s.tipo_codigo=?2 AND s.codigo=?8 WHERE i.pessoa_id=?11").bind(id,tipo,pessoa,quem,usp,pendente?1:0,correio,e,novo(),recebido,titular));
  const mais={
   TRT:["INSERT INTO trt_pedidos(solicitacao_id,ingresso_ano_informado,email_contato,confirmou_trancamento) VALUES(?1,2021,'um@exemplo.invalid',1)"],
   HAB:["INSERT INTO hab_pedidos(solicitacao_id,ingresso_ano_informado,realizou_trancamento_total,declarou_ciencia) VALUES(?1,2021,0,1)","INSERT INTO hab_pedido_programas(solicitacao_id,programa_codigo) SELECT ?1,min(codigo) FROM hab_programas"],
   EXC:["INSERT INTO exc_pedidos(solicitacao_id,ingresso_ano_informado,concluira_curso_no_semestre,declarou_ciencia) VALUES(?1,2021,0,1)","INSERT INTO exc_itens(solicitacao_id,ordem,codigo_no_envio,nome_no_envio) VALUES(?1,1,'PSA9001','Disciplina Fictícia')"],
   TRP:["INSERT INTO trp_pedidos(solicitacao_id,creditos_matriculados,ficara_abaixo_minimo_creditos,concluira_curso_no_semestre,declarou_ciencia) VALUES(?1,20,0,0,1)","INSERT INTO trp_itens(solicitacao_id,ordem,codigo_no_envio,nome_no_envio) VALUES(?1,1,'PSA9001','Disciplina Fictícia')"],
   MIX:[`INSERT INTO mix_pedidos(solicitacao_id,modalidade,servico_codigo) VALUES(?1,'${servico==='MIX_EXC'?'EXCLUSAO':'INCLUSAO'}','${servico==='MIX_EXC'?'MIX_EXC':'MIX_INC'}')`,`INSERT INTO mix_itens(solicitacao_id,ordem,codigo_informado,chave,turma,situacao${e==='CONCLUIDO'?',decidida_em':''}) VALUES(?1,1,'PSA9001','PSA9001|A','A','${e==='CONCLUIDO'?"DEFERIDO','"+recebido+"'":"PENDENTE'"})`],
   BUSP:[`INSERT INTO busp_pedidos(solicitacao_id,caso) VALUES(?1,'${caso}')`],
   COL:["INSERT INTO col_pedidos(solicitacao_id,colacao_periodo_id) VALUES(?1,'20271')",`INSERT INTO col_versoes(solicitacao_id,versao,envio_impressao,conteudo_impressao,chave_envio,enviada_em,email_sessao,rg_numero,telefone_celular,email_alternativo) VALUES(?1,1,'${'a'.repeat(64)}','${'b'.repeat(64)}','${'v-'+id}','${recebido}','${correio}','RG-FICTICIO','11999999999','contato@exemplo.invalid')`],
  }[tipo];
  l.push(...mais.map(x=>db.prepare(x).bind(id)));await db.batch(l);
  return {id,origem:'SOL',servico,pessoa,nome:quem,usp,email:correio};};
}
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
 c.semear=criarSemeador({db:c.db,novo:c.novo,titular:P.ALUNO});
 // Um documento guardado no Drive, ligado a um pedido ou processo.
 c.arquivo=async(p,tipo=p.servico==='DIP'||p.servico==='COL'||p.servico==='SOL.IDENTIFICACAO'?'RG':'BUSP_RECIBO')=>{const id=c.novo(),db=c.db;
  const lig=p.origem==='DIP'?["INSERT INTO dip_processo_documentos(processo_id,documento_id,origem,vinculado_em) VALUES(?1,?2,'EQUIPE',?3)"]:p.servico.startsWith('BUSP')?['INSERT INTO doc_solicitacao_documentos(solicitacao_id,documento_id,ordem,ligado_em) VALUES(?1,?2,1,?3)']:['INSERT INTO doc_solicitacao_documentos(solicitacao_id,documento_id,ordem,ligado_em) VALUES(?1,?2,1,?3)',"INSERT INTO col_documentos(solicitacao_id,versao,tipo_codigo,documento_id,origem) SELECT ?1,1,tipo_codigo,?2,'ENVIADO' FROM doc_documentos WHERE id=?2 AND ?3<>''"];
  await db.batch([db.prepare("INSERT INTO doc_documentos(id,tipo_codigo,pessoa_id,origem,nome_arquivo,formato,tamanho_bytes,sha256,estado,drive_arquivo_id,recebido_em,transferido_em) VALUES(?1,?2,?3,'ENVIO_TITULAR','Arquivo fictício.pdf','PDF',100,?4,'NO_DRIVE',?5,?6,?6)").bind(id,tipo,p.servico==='SOL.IDENTIFICACAO'?null:p.pessoa,'c'.repeat(64),'DRIVE_FICTICIO_'+id,AGORA),...lig.map(x=>db.prepare(x).bind(p.id,id,AGORA))]);
  return id;};
 // Um aviso ao aluno, na fila de envio ou já com falha.
 c.aviso=async(p,{estado='FALHA_DEFINITIVA',para=p.email,pessoa=null,criada=AGORA}={})=>{const m=c.novo(),tk=c.novo(),mod=p.origem==='DIP'?'dip':p.servico.split(/[._]/)[0].toLowerCase(),db=c.db,falhou=estado==='FALHA_DEFINITIVA';
  await db.batch([db.prepare("INSERT INTO int_tarefas(id,tipo_codigo,modulo_codigo,entidade_tabela,entidade_id,chave_deduplicacao,estado,disponivel_em,criada_em,concluida_em,erro_codigo) VALUES(?1,'GMAIL.MENSAGEM.ENVIAR',?2,?3,?4,'mensagem-'||?5,?6,?7,?7,CASE WHEN ?8=1 THEN ?7 END,CASE WHEN ?8=1 THEN 'ENVIO_RECUSADO' END)").bind(tk,mod,p.origem==='DIP'?'dip_processos':'sol_solicitacoes',p.id,m,estado,criada,falhou?1:0),
   db.prepare("INSERT INTO int_mensagens(id,modulo_codigo,finalidade,estado,assunto,corpo_texto,tarefa_id,criada_em) VALUES(?1,?2,?3,?4,'Assunto fictício','Corpo fictício',?5,?6)").bind(m,mod,mod.toUpperCase()+'.AVISO',falhou?'FALHOU':'PRONTA',tk,criada),
   db.prepare("INSERT INTO int_mensagem_destinatarios(mensagem_id,endereco,papel,pessoa_id) VALUES(?1,?2,'PARA',?3)").bind(m,para,pessoa),
   p.origem==='DIP'?db.prepare("INSERT INTO dip_comunicacoes(processo_id,finalidade,mensagem_id,registrada_em,origem) VALUES(?1,'COLACAO',?2,?3,'EQUIPE')").bind(p.id,m,criada):db.prepare("INSERT INTO sol_notificacoes(solicitacao_id,mensagem_id,finalidade,criada_em) VALUES(?1,?2,'AVISO',?3)").bind(p.id,m,criada)]);
  return {mensagem:m,tarefa:tk};};
 // A 2ª via do BUSP exige permissão pessoal: a do setor mostra o menu, mas não
 // dá o perfil (PERFIL_SEM_OPERACAO, pendência conhecida da 1A).
 c.comBusp=async()=>{for(const k of ['SERVIDORA','SERVIDOR'])ok(await c.regras({pessoa:PESSOA[k]},EDITA_TUDO),k);for(const k of ['CONTADORA','FINANCEIRO'])ok(await c.regras({pessoa:PESSOA[k]},{'painel-financeiro':2}),k);};
 c.preparar=(codigo,quem,dados)=>c.servico.preparar(codigo,{identidade:c.conta[quem],execucao_id:c.novo(),dados});
 c.versao=async id=>(await um(c.db,'SELECT versao FROM sol_solicitacoes WHERE id=?1',id)).versao;
 c.item=(id,servico='TRT',origem='SOL')=>um(c.db,'SELECT responsavel_pessoa_id AS pessoa,unidade_id AS setor,versao FROM ate_itens WHERE origem=?1 AND origem_id=?2 AND servico_codigo=?3',origem,id,servico);
 c.movimentos=(id,servico='TRT',origem='SOL')=>sql(c.db,'SELECT * FROM ate_movimentos WHERE origem=?1 AND origem_id=?2 AND servico_codigo=?3 ORDER BY versao',origem,id,servico);
 c.conclusoes=(id,servico='TRT',origem='SOL')=>sql(c.db,'SELECT * FROM ate_vw_conclusoes WHERE origem=?1 AND origem_id=?2 AND servico_codigo=?3 ORDER BY evento_seq',origem,id,servico);
 c.evento=exec=>um(c.db,'SELECT seq,resultado,motivo_codigo,ator_pessoa_id,detalhe_json FROM aud_eventos WHERE execucao_id=?1',exec).then(e=>e&&{...e,detalhe:JSON.parse(e.detalhe_json??'null')});
 c.virar=async(ligada=true,quem='MESTRE',exec=c.novo())=>{const v=(await um(c.db,'SELECT coalesce(max(versao),0) AS v FROM ate_viradas')).v;return c.op('ATE.VIRADA.GRAVAR',quem,{ligada,versao:v},exec);};
 c.atribuir=async(id,pessoa,quem='TITULAR',{servico='TRT',origem='SOL',exec=c.novo(),versao,recado}={})=>c.op('ATE.ITEM.ATRIBUIR',quem,{origem,id,servico,versao:versao??(await c.item(id,servico,origem))?.versao??0,pessoa_id:PESSOA[pessoa]??pessoa,...(recado===undefined?{}:{recado})},exec);
 c.transferir=async(id,pessoa,quem='TITULAR',{servico='TRT',origem='SOL',exec=c.novo(),versao,recado}={})=>c.op('ATE.ITEM.TRANSFERIR',quem,{origem,id,servico,versao:versao??(await c.item(id,servico,origem))?.versao??0,pessoa_id:PESSOA[pessoa]??pessoa,...(recado===undefined?{}:{recado})},exec);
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
