// Os avisos que esperam (Chamados, etapa 2; seções 7.1 a 7.3): a rotina de
// cinco minutos prepara, dez minutos depois do fato e só se ele ainda vale, o
// e-mail a quem recebeu um pedido de outra pessoa, a quem pediu e a quem
// começou a substituir ou a cobrir; e, uma vez por dia útil, o resumo que a
// chefia ligou. Preparar depois, e não na hora com data futura, é o que deixa
// o aviso de fora quando a pessoa já agiu ou a transferência foi desfeita.
// Também aqui, o reenvio do e-mail que não saiu.
import {INSTANTE,MARCA} from '../../unidade.mjs';
import {emVigor,impedimentoDoCargo} from '../../ate-regras.mjs';
import {emailUsp} from '../../pessoas-regras.mjs';
import {diaDe,ehDiaUtil,diasUteisEntre} from '../../ate-prazos.mjs';
import {avisoNoBanco,dataPorExtenso} from '../../avisos-portal.mjs';
import {ehUuid} from '../../uuid.mjs';
import {primeira} from '../../d1.mjs';
import {mensagensDe,porDeNovoNaFila,REENVIO_CONFIRMADO} from '../int.mjs';
import {avisar} from '../cha/avisos.mjs';
import {VIRADA_EM_VIGOR,CHAMADOS_LIGADOS,chamados1bLigada} from './alcance.mjs';
import {MODO_DA_TRANSFERENCIA,RESUMO_LIGADO} from './avisos-setor.mjs';
import {ORIGENS} from './filas.mjs';
import {exige,invalido,nomeDe,parse,primeiro,semDados} from './pecas.mjs';

export const operacoes=[];
const FILA='/servidor/central-notificacoes?ver=minha',PAINEL='/servidor/central-notificacoes?ver=painel';
export const AVISOS_DA_EQUIPE={
 COLEGA:{portal:'EQUIPE',caminho:FILA,assunto:'Um pedido passou para você',linhas:['Há um pedido novo na sua fila, transferido por outra pessoa da equipe. A data prometida ao solicitante não mudou.'],botao:'Abrir a minha fila'},
 COLEGA_VARIOS:{portal:'EQUIPE',caminho:FILA,assunto:'{quantos} pedidos passaram para você',linhas:['Há {quantos} pedidos novos na sua fila, transferidos por outra pessoa da equipe. As datas prometidas a quem pediu não mudaram.'],botao:'Abrir a minha fila'},
 SUBSTITUICAO:{portal:'EQUIPE',caminho:PAINEL,assunto:'Você substitui a chefia a partir de hoje',linhas:['De {inicio} a {fim}, você distribui os pedidos do setor. O acesso termina sozinho no fim do período.'],botao:'Abrir o painel'},
 COBERTURA:{portal:'EQUIPE',caminho:FILA,assunto:'Você cobre um colega a partir de hoje',linhas:['De {inicio} a {fim}, os pedidos novos de {colega} entram na sua fila.'],botao:'Abrir a minha fila'},
 RESUMO:{portal:'EQUIPE',caminho:PAINEL,assunto:'Há pedidos sem responsável',linhas:['{quantidade} pedidos do seu setor estão sem responsável há mais de um dia útil.'],botao:'Abrir o painel'},
 RESUMO_UM:{portal:'EQUIPE',caminho:PAINEL,assunto:'Há um pedido sem responsável',linhas:['Um pedido do seu setor está sem responsável há mais de um dia útil.'],botao:'Abrir o painel'},
};
const mais=(t,quanto)=>`strftime('%Y-%m-%dT%H:%M:%fZ',${t},'${quanto}')`;
const LIGADO=`(${VIRADA_EM_VIGOR} AND ${CHAMADOS_LIGADOS})`;

// ---- O que mudou de mãos há dez minutos ou mais, e continua assim ----
// Só o último dia: um aviso velho não ajuda ninguém, e a rotina que ficou
// parada não manda uma avalanche quando volta.
const RECENTES=t=>`ate_movimentos AS m JOIN ate_itens AS i ON i.origem=m.origem AND i.origem_id=m.origem_id AND i.servico_codigo=m.servico_codigo AND i.versao=m.versao WHERE m.ocorrido_em<=${mais(t,'-10 minutes')} AND m.ocorrido_em>${mais(t,'-1 day')} AND m.para_pessoa_id IS NOT NULL`;
const OUTRA_PESSOA="m.tipo_codigo IN ('TRANSFERENCIA','REDISTRIBUICAO','MUDANCA_DE_ASSUNTO') AND m.de_pessoa_id IS NOT NULL AND m.de_pessoa_id<>m.para_pessoa_id";
// Agir é qualquer coisa que a pessoa fez com aquele pedido depois de receber:
// abrir a ficha já basta. E um aviso dado depois da espera já contou com este.
const NAO_AGIU="NOT EXISTS(SELECT 1 FROM aud_eventos AS ev WHERE ev.ator_pessoa_id=m.para_pessoa_id AND ev.ocorrido_em>m.ocorrido_em AND ev.entidade_id=m.origem_id)";
const NAO_AVISADA=`NOT EXISTS(SELECT 1 FROM ate_avisos AS aj WHERE aj.pessoa_id=m.para_pessoa_id AND aj.criado_em>=${mais('m.ocorrido_em','+10 minutes')})`;
const ABERTO="EXISTS(SELECT 1 FROM ate_vw_fila AS f WHERE f.origem=m.origem AND f.origem_id=m.origem_id AND f.servico_codigo=m.servico_codigo AND f.situacao<>'CONCLUIDO')";
// Um e-mail por pessoa, mesmo quando recebeu um lote.
const COLEGAS=t=>`(SELECT m.para_pessoa_id AS pessoa,max(m.id) AS ultimo,count(*) AS quantos FROM ${RECENTES(t)} AND ${OUTRA_PESSOA} AND m.autor_pessoa_id IS NOT m.para_pessoa_id AND ${NAO_AVISADA} AND ${NAO_AGIU} AND ${ABERTO} GROUP BY m.para_pessoa_id)`;

// ---- Quem pediu ----
const AINDA_NAO=nome=>`NOT EXISTS(SELECT 1 FROM cha_notificacoes AS nn WHERE nn.chamado_id=c.id AND nn.finalidade='${nome}')`;
const SEM_MENSAGEM_DA_EQUIPE="NOT EXISTS(SELECT 1 FROM cha_mensagens AS me WHERE me.chamado_id=c.id AND me.autor_tipo<>'SOLICITANTE' AND me.natureza_codigo<>'ABERTURA')";
// Nasceu sem responsável e ganhou um: uma vez só, e não se a equipe já falou.
const COM_A_EQUIPE=t=>`${RECENTES(t)} AND m.origem='CHA' AND m.de_pessoa_id IS NULL AND EXISTS(SELECT 1 FROM ate_movimentos AS m1 WHERE m1.origem='CHA' AND m1.origem_id=m.origem_id AND m1.tipo_codigo='ENTRADA' AND m1.para_pessoa_id IS NULL)`;
const VEZ_DO_COM_A_EQUIPE=`c.situacao<>'ENCERRADO' AND ${AINDA_NAO('COM_A_EQUIPE')} AND ${SEM_MENSAGEM_DA_EQUIPE}`;
// A passagem para outra pessoa, só no setor que escolheu avisar (7.2).
const TRANSFERIDOS=t=>`${RECENTES(t)} AND m.origem='CHA' AND ${OUTRA_PESSOA} AND ${MODO_DA_TRANSFERENCIA('m.unidade_destino_id','m.ocorrido_em')}='VE_E_EMAIL'`;
const doMovimento=(quais,condicao)=>`cha_chamados AS c JOIN (SELECT m.id AS movimento,m.origem_id AS chamado FROM ${quais}) AS mv ON mv.chamado=c.id WHERE ${condicao}`;
const COM_EQUIPE_DE=t=>doMovimento(COM_A_EQUIPE(t),VEZ_DO_COM_A_EQUIPE);
const TRANSFERIDO_DE=t=>doMovimento(TRANSFERIDOS(t),"c.situacao<>'ENCERRADO'");
// Já preparado? Só quem pergunta se há trabalho usa: na gravação, a própria
// chave da tarefa impede a segunda, e filtrar aqui esconderia a tarefa que
// acabou de entrar da mensagem que ainda vai entrar.
const SEM_TAREFA=chave=>` AND NOT EXISTS(SELECT 1 FROM int_tarefas AS jt WHERE jt.chave_deduplicacao=${chave})`;

// ---- Substituição e cobertura que começaram ----
const COMECOU=(a,t)=>`${emVigor(a,t)} AND ${a}.inicio_em>${mais(t,'-1 day')}`;
const SUBSTITUICOES=t=>`ate_chefias AS cs WHERE cs.papel='SUBSTITUTA' AND cs.fim_em IS NOT NULL AND ${COMECOU('cs',t)} AND ${impedimentoDoCargo('cs',t)} IS NULL`;
const COBERTURAS=t=>`ate_afastamentos AS af WHERE af.cobertura_pessoa_id IS NOT NULL AND ${COMECOU('af',t)}`;
const CHAVE_DA_SUBSTITUICAO="'ATE.SUBSTITUICAO:'||cs.id||':'||cs.inicio_em",CHAVE_DA_COBERTURA="'ATE.COBERTURA:'||af.id||':'||af.cobertura_pessoa_id||':'||af.inicio_em";
const DIA_BR=x=>dataPorExtenso(diaDe(x));

// Os e-mails da equipe não têm chamado: só os de pedido ganham a ligação em
// ate_avisos, que é o que os cancela se o pedido muda de mãos.
function daEquipe(nome,{env,de,chave,pessoa,trocas,ligar=null}){
 const t=avisoNoBanco('av_'+nome.toLowerCase(),AVISOS_DA_EQUIPE[nome],env,trocas);
 return {params:t.params,escritas:mensagensDe({modulo:'ate',finalidade:'ATE.'+nome.replace(/_(VARIOS|UM)$/,''),ligar,de:`SELECT ${chave} AS chave,${emailUsp(pessoa)} AS endereco,${pessoa} AS pessoa_id,${ligar?'z.ultimo AS movimento,':''}${t.colunas} FROM ${de}`})};
}
const ligarAoPedido=de=>`INSERT INTO ate_avisos(mensagem_id,origem,origem_id,servico_codigo,pessoa_id,criado_em) SELECT t.entidade_id,mz.origem,mz.origem_id,mz.servico_codigo,l.pessoa_id,${INSTANTE} FROM ${de} JOIN ate_movimentos AS mz ON mz.id=l.movimento WHERE ${MARCA}`;
const juntarAvisos=xs=>({params:Object.assign({},...xs.map(x=>x.params)),escritas:xs.flatMap(x=>x.escritas)});
operacoes.push({codigo:'ATE.ROTINA.AVISAR',exige:'SISTEMA',natureza:'ALTERACAO',entidade:'ate_avisos',entidadeId:()=>null,validar:semDados,
 montar:({env})=>{
  const t=INSTANTE,colega=(nome,quantos)=>daEquipe(nome,{env,de:`${COLEGAS(t)} AS z WHERE z.quantos${quantos}`,chave:"'ATE.COLEGA:'||z.pessoa||':'||z.ultimo",pessoa:'z.pessoa',trocas:{quantos:'z.quantos'},ligar:ligarAoPedido});
  const x=juntarAvisos([
   avisar('COM_A_EQUIPE',{env,chave:'c.id',de:COM_EQUIPE_DE(t)}),
   avisar('TRANSFERIDO',{env,chave:'mv.movimento',de:TRANSFERIDO_DE(t)}),
   // O de vários vai antes: depois do primeiro, quem foi avisado sai da conta.
   colega('COLEGA_VARIOS','>1'),colega('COLEGA','=1'),
   daEquipe('SUBSTITUICAO',{env,de:SUBSTITUICOES(t),chave:CHAVE_DA_SUBSTITUICAO,pessoa:'cs.pessoa_id',trocas:{inicio:DIA_BR('cs.inicio_em'),fim:DIA_BR('cs.fim_em')}}),
   daEquipe('COBERTURA',{env,de:COBERTURAS(t),chave:CHAVE_DA_COBERTURA,pessoa:'af.cobertura_pessoa_id',trocas:{inicio:DIA_BR('af.inicio_em'),fim:DIA_BR('af.fim_em'),colega:nomeDe('af.pessoa_id')}}),
  ]);
  return {params:x.params,precondicao:[['filas_e_chamados','CHAMADOS_DESLIGADOS',LIGADO]],escritas:x.escritas,leituras:[`SELECT json_object('mensagens',count(*)) AS dados FROM int_tarefas AS tk WHERE tk.criada_em=${INSTANTE} AND tk.modulo_codigo IN ('cha','ate') AND ${MARCA}`]};
 },resultado:parse});
// Antes de chamar a operação: há algo a preparar? Quase sempre não há.
export const haAvisosAPreparar=async(db,agora)=>{const t='$agora';return (await primeira(db,`SELECT ${LIGADO} AND (EXISTS(SELECT 1 FROM ${COLEGAS(t)}) OR EXISTS(SELECT 1 FROM ${COM_EQUIPE_DE(t)}) OR EXISTS(SELECT 1 FROM ${TRANSFERIDO_DE(t)}${SEM_TAREFA("'CHA.TRANSFERIDO:'||mv.movimento")}) OR EXISTS(SELECT 1 FROM ${SUBSTITUICOES(t)}${SEM_TAREFA(CHAVE_DA_SUBSTITUICAO)}) OR EXISTS(SELECT 1 FROM ${COBERTURAS(t)}${SEM_TAREFA(CHAVE_DA_COBERTURA)})) AS ha`,{agora})).linha?.ha===1;};

// ---- Resumo diário da chefia (AVI-R13, N-07) ----
// Desligado por padrão. Um por dia útil, só se houver pedido sem responsável
// parado há mais de um dia útil; leva o número e o link, e nada do pedido.
const PARADOS=t=>`(SELECT v.unidade_id AS setor,count(*) AS quantidade FROM ate_vw_servico_setor AS v JOIN ate_vw_fila AS f ON f.servico_codigo=v.servico_codigo LEFT JOIN ate_itens AS i ON i.origem=f.origem AND i.origem_id=f.origem_id AND i.servico_codigo=f.servico_codigo WHERE v.unidade_id IS NOT NULL AND ${RESUMO_LIGADO('v.unidade_id',t)} AND f.classe='ABERTA' AND f.situacao='FAZER' AND i.responsavel_pessoa_id IS NULL AND ${diasUteisEntre(diaDe('coalesce(i.desde_em,f.recebido_em)'),diaDe(t))}>1 GROUP BY v.unidade_id)`;
const RESUMIR=t=>`${PARADOS(t)} AS z WHERE ${ehDiaUtil(diaDe(t))} AND NOT EXISTS(SELECT 1 FROM ate_resumos AS rj WHERE rj.unidade_id=z.setor AND rj.dia=${diaDe(t)})`;
operacoes.push({codigo:'ATE.ROTINA.RESUMIR',exige:'SISTEMA',natureza:'ALTERACAO',entidade:'ate_resumos',entidadeId:()=>null,validar:semDados,
 montar:({env})=>{
  const hoje=diaDe(INSTANTE),de=condicao=>`ate_resumos AS rs JOIN ate_chefias AS ch ON ch.unidade_id=rs.unidade_id AND ${emVigor('ch',INSTANTE)} AND ${impedimentoDoCargo('ch',INSTANTE)} IS NULL WHERE rs.execucao_id=$exec AND rs.quantidade${condicao}`;
  const chave=`'ATE.RESUMO:'||rs.unidade_id||':'||rs.dia||':'||ch.pessoa_id`;
  const x=juntarAvisos([daEquipe('RESUMO',{env,de:de('>1'),chave,pessoa:'ch.pessoa_id',trocas:{quantidade:'rs.quantidade'}}),daEquipe('RESUMO_UM',{env,de:de('=1'),chave,pessoa:'ch.pessoa_id'})]);
  return {params:x.params,precondicao:[['filas_e_chamados','CHAMADOS_DESLIGADOS',LIGADO]],
   escritas:[`INSERT INTO ate_resumos(unidade_id,dia,quantidade,registrado_em,execucao_id) SELECT z.setor,${hoje},z.quantidade,${INSTANTE},$exec FROM ${RESUMIR(INSTANTE)} AND ${MARCA}`,...x.escritas],
   leituras:[`SELECT json_object('setores',count(*)) AS dados FROM ate_resumos AS rs WHERE rs.execucao_id=$exec AND ${MARCA}`]};
 },resultado:parse});
export const haResumos=async(db,agora)=>(await primeira(db,`SELECT ${LIGADO} AND EXISTS(SELECT 1 FROM ${RESUMIR('$agora')}) AS ha`,{agora})).linha?.ha===1;

// ---- Enviar de novo o que não saiu (10.8) ----
// Só quem atende o pedido, e só a mensagem dele. O texto e o destino são os
// mesmos: nada é escrito aqui.
const DO_PEDIDO={SOL:'SELECT n.mensagem_id FROM sol_notificacoes AS n WHERE n.solicitacao_id=$entidade AND n.mensagem_id=$mensagem',DIP:'SELECT n.mensagem_id FROM dip_comunicacoes AS n WHERE n.processo_id=$entidade AND n.mensagem_id=$mensagem',CHA:'SELECT n.mensagem_id FROM cha_notificacoes AS n WHERE n.chamado_id=$entidade AND n.mensagem_id=$mensagem'};
const TAREFA='(SELECT g.tarefa_id FROM int_mensagens AS g WHERE g.id=$mensagem)';
operacoes.push({codigo:'ATE.NOTIFICACAO.REENVIAR',natureza:'ALTERACAO',exige:'PERFIL',autoridade:'EQUIPE',ligada:chamados1bLigada,entidade:'ate_itens',uuids:['id','mensagem_id'],entidadeId:d=>d.id,
 alcance:d=>({grupos:[{servicos:[d.servico],objeto:{origem:d.origem,id:'$entidade'},modo:'PEDIDO'}],repeticao:true}),
 validar:d=>{const sobra=Object.keys(d).find(k=>!['origem','id','servico','mensagem_id','confirmar'].includes(k));return sobra?invalido(sobra):primeiro(exige(ORIGENS.includes(d.origem),'origem'),exige(ehUuid(d.id),'id'),exige(typeof d.servico==='string'&&/^[A-Z][A-Z._]{1,39}$/.test(d.servico),'servico'),exige(ehUuid(d.mensagem_id),'mensagem_id'),exige(d.confirmar===undefined||typeof d.confirmar==='boolean','confirmar'));},
 montar:({dados:d})=>({params:{mensagem:d.mensagem_id,confirmar:d.confirmar?1:0},
  precondicao:[['filas_ligadas','FILAS_DESLIGADAS',VIRADA_EM_VIGOR],['do_pedido','MENSAGEM_INEXISTENTE',`EXISTS(${DO_PEDIDO[d.origem]})`],
   ['nao_saiu','AVISO_NAO_FALHOU',`EXISTS(SELECT 1 FROM int_tarefas AS tf JOIN int_mensagens AS g ON g.tarefa_id=tf.id WHERE g.id=$mensagem AND tf.estado IN ('FALHA_DEFINITIVA','FALHA_REPROCESSAVEL') AND g.estado IN ('FALHOU','ENVIO_INCERTO'))`],REENVIO_CONFIRMADO(TAREFA)],
  escritas:porDeNovoNaFila(TAREFA),leituras:[`SELECT json_object('mensagem_id',g.id,'estado',g.estado) AS dados FROM int_mensagens AS g WHERE g.id=$mensagem AND ${MARCA}`]}),
 resultado:(db,id,l,{repetida,p}={})=>repetida?{mensagem_id:p.mensagem,estado:'PRONTA'}:parse(db,id,l)});
