// O lado da equipe (Chamados, etapa 2; CHA, seções 4 e 6; arquitetura, 11.3).
// O alcance é o das filas: só o responsável, a chefia em exercício, a equipe
// quando o assunto está aberto a ela, e o mestre. Quem tem só consulta lê. Para
// os demais, o chamado não existe.
import {INSTANTE,MARCA,ATOR,SEQ_DO_EVENTO} from '../../unidade.mjs';
import {emailUsp} from '../../pessoas-regras.mjs';
import {diaDe,ehDiaUtil,somarDiasUteis,parametroDoSetor,setorDoServico,VENCE,PREVISAO,PARADO,ATRASADO,PROXIMA_COBRANCA} from '../../ate-prazos.mjs';
import {ASSUNTOS,responsavelDe,cargoNoServico} from '../ate/alcance.mjs';
import {atendimentoNaFila,criacaoNaFila,mudarDeAssunto,recebeNoAssunto} from '../ate/movimentos.mjs';
import {abrirCiclo,pausar,retomar,encerrarCiclo,primeiraResposta,informarPrevisao} from '../ate/ciclos.mjs';
import {avisar,cancelarAvisos,SEM_AVISO_RECENTE} from './avisos.mjs';
import {arquivosDaMensagem} from './arquivos.mjs';
import {emitirLeitura} from '../doc/doc-leitura.mjs';
import {novoProtocolo,PROTOCOLO,eventoDeEntrada,incluido} from './pedido.mjs';
import {FILAS,ENTRADA_LIGADA,ALCANCE,AUTORIDADE,CARGO,ITEM,O_CHAMADO,ASSUNTO_DELE,ABERTO,VISTA,VERSAO,ESTADO,estadoAtual,FUNCAO_PUBLICA,
 doChamado,naSituacao,gravarMensagem,gravarEvento,mudarChamado,marcarVisto,daEquipe,
 primeiro,exige,soAsChaves,linhaValida,mensagemValida,textoValido,inteiro,uuidDe,diaValido,assuntoValido,lista,nomeDe,siglaDe,juntar,parse} from './pecas.mjs';

export const operacoes=[];
const CHA="'CHA'",HOJE=diaDe(INSTANTE);
const LIGADO=[FILAS,ENTRADA_LIGADA];
const AQUI=`ate_alcances_em_curso AS al WHERE al.execucao_id=$exec AND al.servico_codigo=c.assunto_codigo`;

// ---- Ler o chamado inteiro ----
// Só quem atende marca como lido: consulta liberada e "Ver como" não apagam o
// aviso de que chegou mensagem nova. O que estava por ler é lido antes, para a
// tela poder destacar.
const QUEM_ATENDE=`EXISTS(SELECT 1 FROM ${O_CHAMADO} AND EXISTS(SELECT 1 FROM ${AQUI} AND al.autoridade IN ('RESPONSAVEL','CHEFIA','EQUIPE')))`;
const PRAZO=`(SELECT json_object('data',${VENCE('k')},'prometida',k.prazo_em,'dias',k.prazo_dias,'original',k.prazo_original,'parado',${PARADO('k')},'atrasado',${ATRASADO('k',INSTANTE)},'primeira_resposta_em',k.primeira_resposta_em,'cobrar_em',${PROXIMA_COBRANCA('k')},'cobrancas',(SELECT json_group_array(cb.registrada_em) FROM ate_cobrancas AS cb WHERE cb.origem='CHA' AND cb.origem_id=c.id AND cb.ciclo=k.numero),'nova_data',(SELECT json_object('data',${PREVISAO('k')},'frase',${PREVISAO('k','frase')},'em',${PREVISAO('k','registrada_em')}) WHERE ${PREVISAO('k','motivo')}='INFORMADA'),'desfecho',(SELECT d.nome FROM ate_desfechos AS d WHERE d.codigo=k.desfecho_codigo),'reabrir_ate',k.reabrir_ate) FROM ate_ciclos AS k WHERE k.origem='CHA' AND k.origem_id=c.id AND k.numero=c.ciclo)`;
const SOLICITANTE=`json_object('pessoa_id',c.solicitante_pessoa_id,'nome',coalesce(${nomeDe('c.solicitante_pessoa_id')},c.nome_informado),'numero_usp',(SELECT p.numero_usp FROM pes_pessoas AS p WHERE p.id=c.solicitante_pessoa_id),'email',CASE WHEN c.solicitante_pessoa_id IS NOT NULL THEN ${emailUsp('c.solicitante_pessoa_id')} ELSE c.email_contato END,'conta',(SELECT ia.email_login FROM ace_identidades AS ia WHERE ia.id=c.identidade_id),'avisa',CASE WHEN c.identidade_id IS NOT NULL OR (c.solicitante_pessoa_id IS NOT NULL AND ${emailUsp('c.solicitante_pessoa_id')} IS NOT NULL) THEN 1 ELSE 0 END)`;
const LIGADOS=lista("json_object('id',r.id,'protocolo',r.protocolo,'tipo',r.tipo)",`FROM (SELECT rc.id AS id,rc.protocolo AS protocolo,'SOBRE' AS tipo,rc.recebido_em AS em FROM cha_chamados AS rc WHERE c.relacionado_origem='CHA' AND rc.id=c.relacionado_id UNION ALL SELECT rs.id,coalesce(rs.protocolo,(SELECT t.nome FROM sol_tipos AS t WHERE t.codigo=rs.tipo_codigo)),'FORMULARIO',rs.recebido_em FROM sol_solicitacoes AS rs WHERE c.relacionado_origem='SOL' AND rs.id=c.relacionado_id UNION ALL SELECT rd.id,rd.protocolo,'DEPOIS',rd.recebido_em FROM cha_chamados AS rd WHERE rd.relacionado_origem='CHA' AND rd.relacionado_id=c.id UNION ALL SELECT rp.id,rp.protocolo,'PRINCIPAL',rp.recebido_em FROM cha_chamados AS rp WHERE rp.id=c.principal_id UNION ALL SELECT ru.id,ru.protocolo,'DUPLICADO',ru.recebido_em FROM cha_chamados AS ru WHERE ru.principal_id=c.id) AS r ORDER BY r.em`);
// Os e-mails deste pedido, com a situação de cada um (AVI, 10.8). O conteúdo
// não precisa vir: é sempre o texto padrão.
const EMAILS=lista("json_object('id',m.id,'finalidade',n.finalidade,'estado',m.estado,'criado_em',n.criada_em,'enviado_em',m.enviada_em,'espera',CASE WHEN m.estado='PRONTA' AND t.disponivel_em<strftime('%Y-%m-%dT%H:%M:%fZ',"+INSTANTE+",'-30 minutes') THEN 1 ELSE 0 END,'pode_reenviar',CASE WHEN m.estado IN ('FALHOU','ENVIO_INCERTO') AND t.estado='FALHA_DEFINITIVA' THEN 1 ELSE 0 END)","FROM cha_notificacoes AS n JOIN int_mensagens AS m ON m.id=n.mensagem_id LEFT JOIN int_tarefas AS t ON t.id=m.tarefa_id WHERE n.chamado_id=c.id AND m.estado<>'CANCELADA' ORDER BY n.criada_em,m.id");
const HISTORICO=lista(`json_object('em',ev.ocorrido_em,'texto',et.nome,'quem',CASE WHEN ev.autoridade='SOLICITANTE' THEN 'Quem pediu' WHEN ev.autoridade='SISTEMA' THEN 'O sistema' ELSE ${nomeDe('ev.ator_pessoa_id')} END,'cargo',ev.cargo,'mestre',ev.autoridade='MESTRE','detalhe',ev.detalhe,'assunto',(SELECT s.nome FROM ate_servicos AS s WHERE s.codigo=ev.assunto_codigo),'ciclo',ev.ciclo)`,'FROM cha_eventos AS ev JOIN cha_eventos_tipos AS et ON et.codigo=ev.tipo_codigo WHERE ev.chamado_id=c.id ORDER BY ev.id');
const MENSAGENS=lista(`json_object('id',m.id,'numero',m.numero,'ciclo',m.ciclo,'de',m.autor_tipo,'autor',CASE m.autor_tipo WHEN 'SISTEMA' THEN 'Mensagem automática' ELSE coalesce(${nomeDe('m.autor_pessoa_id')},'Quem pediu') END,'natureza',m.natureza_codigo,'texto',m.texto,'enviada_em',m.enviada_em,'nova',CASE WHEN m.autor_tipo='SOLICITANTE' AND m.numero>$visto THEN 1 ELSE 0 END,'arquivos',${arquivosDaMensagem('m.id')},'prontas',json((SELECT json_group_array(pr.titulo) FROM cha_mensagem_prontas AS mp JOIN cha_prontas AS pr ON pr.id=mp.pronta_id WHERE mp.mensagem_id=m.id)))`,'FROM cha_mensagens AS m WHERE m.chamado_id=c.id ORDER BY m.numero');
const NOTAS=lista(`json_object('id',nt.id,'autor',${nomeDe('nt.autor_pessoa_id')},'texto',nt.texto,'em',nt.registrada_em)`,'FROM cha_notas_internas AS nt WHERE nt.chamado_id=c.id ORDER BY nt.registrada_em,nt.id');
// Os outros chamados da mesma pessoa, para apontar o principal de um duplicado.
// Só os que quem atende alcança: a chefia, os do setor; o responsável, os dele.
const MESMA_PESSOA="((c.solicitante_pessoa_id IS NOT NULL AND oc.solicitante_pessoa_id=c.solicitante_pessoa_id) OR (c.identidade_id IS NOT NULL AND oc.identidade_id=c.identidade_id))";
const ALCANCA_O_OUTRO=`EXISTS(SELECT 1 FROM ${AQUI} AND (al.autoridade='MESTRE' OR (al.cargo IS NOT NULL AND ${setorDoServico('oc.assunto_codigo')}=al.unidade_id) OR ${responsavelDe(CHA,'oc.id','oc.assunto_codigo')}=al.pessoa_id))`;
const OUTROS=lista("json_object('id',oc.id,'protocolo',oc.protocolo,'resumo',oc.resumo,'situacao',oc.situacao,'recebido_em',oc.recebido_em)",`FROM cha_chamados AS oc WHERE oc.id<>c.id AND oc.principal_id IS NULL AND ${MESMA_PESSOA} AND ${ALCANCA_O_OUTRO} ORDER BY oc.recebido_em DESC LIMIT 20`);
const DO_SETOR=setorDoServico('c.assunto_codigo');
const PRONTAS=lista("json_object('id',pr.id,'titulo',pr.titulo,'texto',pr.texto,'versao',pr.versao,'do_assunto',pr.assunto_codigo IS NOT NULL)",`FROM cha_prontas AS pr WHERE pr.ativa=1 AND pr.unidade_id=${DO_SETOR} AND (pr.assunto_codigo IS NULL OR pr.assunto_codigo=c.assunto_codigo) ORDER BY pr.assunto_codigo IS NULL,pr.titulo COLLATE NOCASE`);
const ASSUNTOS_ATIVOS=lista(`json_object('codigo',a.codigo,'nome',s.nome,'setor',${siglaDe('v.unidade_id')},'restrito',a.restrito)`,'FROM cha_assuntos AS a JOIN ate_servicos AS s ON s.codigo=a.codigo JOIN ate_vw_servico_setor AS v ON v.servico_codigo=a.codigo WHERE a.ativo=1 AND v.unidade_id IS NOT NULL ORDER BY a.fixo,s.ordem,s.nome');
const EDITA=`CASE WHEN EXISTS(SELECT 1 FROM ${AQUI} AND al.autoridade IN ('RESPONSAVEL','CHEFIA','EQUIPE','MESTRE')) THEN 1 ELSE 0 END`;
const ATENDIMENTO=`(SELECT json_object('servico',al.servico_codigo,'setor',al.unidade_id,'autoridade',al.autoridade,'cargo',al.cargo,'versao',coalesce(it.versao,0),'desde',it.desde_em,'responsavel',CASE WHEN it.responsavel_pessoa_id IS NOT NULL THEN json_object('id',it.responsavel_pessoa_id,'nome',${nomeDe('it.responsavel_pessoa_id')},'eu',CASE WHEN it.responsavel_pessoa_id=al.pessoa_id THEN 1 ELSE 0 END) END) FROM ate_alcances_em_curso AS al LEFT JOIN ate_itens AS it ON it.origem='CHA' AND it.origem_id=c.id AND it.servico_codigo=al.servico_codigo WHERE al.execucao_id=$exec AND al.servico_codigo=c.assunto_codigo)`;
operacoes.push(daEquipe('CHA.CHAMADO.CONSULTAR',{natureza:'LEITURA',validar:d=>soAsChaves(d,['id']),
 async montar({db,p,dados:d}){
  const visto=(await db.prepare('SELECT ultima_mensagem FROM cha_vistos WHERE chamado_id=?1').bind(d.id).first())?.ultima_mensagem??0;
  return {params:{visto},precondicao:LIGADO,escritas:p.ver_como?[]:[marcarVisto(QUEM_ATENDE)],leituras:[
   `SELECT json_object('id',c.id,'protocolo',c.protocolo,'versao',c.versao,'vista',c.ultima_mensagem,'agora',${INSTANTE},'editar',${p.ver_como?'0':EDITA},'atendimento',${ATENDIMENTO},'assunto',json_object('codigo',c.assunto_codigo,'nome',(SELECT s.nome FROM ate_servicos AS s WHERE s.codigo=c.assunto_codigo),'restrito',(SELECT a.restrito FROM cha_assuntos AS a WHERE a.codigo=c.assunto_codigo),'setor',${siglaDe(DO_SETOR)}),'resumo',c.resumo,'situacao',c.situacao,'area',c.area_aguardada,'lembrete',c.lembrete_em,'desde',c.aguardando_desde,'ciclo',c.ciclo,'recebido_em',c.recebido_em,'encerrado_em',c.encerrado_em,'origem',c.origem_codigo,'canal',(SELECT cn.nome FROM cha_canais AS cn WHERE cn.codigo=c.canal_codigo),'registrado_por',${nomeDe('c.registrado_por_pessoa_id')},'solicitante',${SOLICITANTE},'prazo',${PRAZO},'ligados',${LIGADOS},'emails',${EMAILS}) AS dados FROM ${O_CHAMADO} AND ${MARCA}`,
   `SELECT json_object('mensagens',${MENSAGENS},'notas',${NOTAS},'historico',${HISTORICO}) AS dados FROM ${O_CHAMADO} AND ${MARCA}`,
   `SELECT json_object('outros',${OUTROS},'prontas',${PRONTAS},'assuntos',${ASSUNTOS_ATIVOS},'desfechos',${lista("json_object('codigo',d.codigo,'nome',d.nome)",'FROM ate_desfechos AS d WHERE d.equipe_escolhe=1 ORDER BY d.rowid')},'lembrete_padrao',${somarDiasUteis(HOJE,parametroDoSetor('LEMBRETE_AREA',DO_SETOR,INSTANTE))}) AS dados FROM ${O_CHAMADO} AND ${MARCA}`]};
 },resultado:juntar}));

// ---- Escrever ----
const escrita=(codigo,def)=>operacoes.push(daEquipe(codigo,{resultado:estadoAtual,...def}));
const gravacao=(params,precondicao,escritas)=>({params,precondicao:[...LIGADO,...precondicao],escritas,leituras:[ESTADO]});
const TODOS_OS_AVISOS=['COM_A_EQUIPE','PERGUNTA','RESPOSTA','PREVISAO','TRANSFERIDO'];
const concluir=({desfecho,mensagem='NULL',mais='',env,mensagemNova=false})=>{
 const aviso=avisar('CONCLUIDO',{env,chave:"c.id||':'||c.ciclo"});
 return {params:aviso.params,escritas:[gravarEvento({tipo:'CONCLUIDO',nova:"'ENCERRADO'",mensagem,detalhe:`(SELECT d.nome FROM ate_desfechos AS d WHERE d.codigo=${desfecho})`}),...primeiraResposta(CHA,'$entidade').filter(()=>mensagemNova),...encerrarCiclo(CHA,'$entidade',ASSUNTO_DELE,desfecho),
  ...mudarChamado({situacao:'ENCERRADO',mensagem:mensagemNova,mais}),marcarVisto(),...cancelarAvisos(...TODOS_OS_AVISOS),...aviso.escritas]};
};
// Responder, com três saídas: só enviar, enviar e aguardar a resposta, ou
// enviar e concluir. Quem escreve viu a última mensagem (CHA-R09).
export const DEPOIS=['NADA','AGUARDAR','CONCLUIR'];
const prontasValidas=v=>v===undefined?null:exige(Array.isArray(v)&&v.length<=20,'prontas')??primeiro(...v.map(x=>uuidDe(x,'prontas')))??exige(new Set(v).size===v.length,'prontas');
escrita('CHA.CHAMADO.RESPONDER',{validar:d=>soAsChaves(d,['id','versao','vista','texto','prontas','depois'])??primeiro(inteiro(d.versao,'versao',1),inteiro(d.vista,'vista'),mensagemValida(d.texto),exige(DEPOIS.includes(d.depois),'depois'),prontasValidas(d.prontas)),
 montar({dados:d,env}){
  const params={versao:d.versao,vista:d.vista,mensagem:crypto.randomUUID(),texto:d.texto.trim(),prontas:JSON.stringify(d.prontas??[])};
  const PRONTA=`cha_prontas AS pr WHERE pr.id IN (SELECT value FROM json_each($prontas)) AND pr.unidade_id=${setorDoServico(ASSUNTO_DELE)}`;
  const inicio=[...atendimentoNaFila(ITEM),...gravarMensagem({autor:'EQUIPE',natureza:d.depois==='AGUARDAR'?'PERGUNTA':'RESPOSTA'}),
   // Registro automático de quais respostas prontas entraram no texto (D-69).
   `INSERT INTO cha_mensagem_prontas(mensagem_id,pronta_id,pronta_versao) SELECT $mensagem,pr.id,pr.versao FROM ${PRONTA} AND ${MARCA}`];
  const condicoes=[ABERTO,VISTA,VERSAO,['prontas','RESPOSTA_PRONTA_INEXISTENTE',`(SELECT count(*) FROM ${PRONTA})=json_array_length($prontas)`]];
  if(d.depois==='CONCLUIR'){const c=concluir({desfecho:"'ATENDIDO'",mensagem:'$mensagem',env,mensagemNova:true});return gravacao({...params,...c.params},condicoes,[...inicio,...c.escritas]);}
  if(d.depois==='AGUARDAR'){
   const aviso=avisar('PERGUNTA',{env,chave:'$mensagem'});
   return gravacao({...params,...aviso.params},condicoes,[...inicio,gravarEvento({tipo:'PERGUNTADO',nova:"'AGUARDANDO_SOLICITANTE'",mensagem:'$mensagem'}),...primeiraResposta(CHA,'$entidade'),...pausar(CHA,'$entidade'),...mudarChamado({situacao:'AGUARDANDO_SOLICITANTE',mensagem:true}),marcarVisto(),...cancelarAvisos('COM_A_EQUIPE','RESPOSTA'),...aviso.escritas]);
  }
  // Resposta pública não muda a situação: quem espera outra área continua
  // esperando, e a pergunta em aberto continua em aberto (4.4).
  const aviso=avisar('RESPOSTA',{env,chave:'$mensagem',condicao:SEM_AVISO_RECENTE('RESPOSTA')});
  return gravacao({...params,...aviso.params},condicoes,[...inicio,gravarEvento({tipo:'RESPONDIDO',mensagem:'$mensagem'}),...primeiraResposta(CHA,'$entidade'),...mudarChamado({mensagem:true}),marcarVisto(),...cancelarAvisos('COM_A_EQUIPE'),...aviso.escritas]);
 }});

// Nova data e uma frase (PRZ-R14). A data prometida não se apaga, e o atraso
// interno continua contado por ela.
escrita('CHA.CHAMADO.PREVISAO',{validar:d=>soAsChaves(d,['id','versao','data','frase'])??primeiro(inteiro(d.versao,'versao',1),diaValido(d.data,'data'),linhaValida(d.frase,'frase',3,500)),
 montar({dados:d,env}){const aviso=avisar('PREVISAO',{env,chave:'$exec'});
  return gravacao({versao:d.versao,data:d.data,frase:d.frase.trim(),...aviso.params},[ABERTO,VERSAO,['data_util','DATA_NAO_SERVE',`($data>${HOJE} AND $data<=date(${HOJE},'+366 days') AND ${ehDiaUtil('$data')})`]],
   [...atendimentoNaFila(ITEM),gravarEvento({tipo:'PREVISAO',detalhe:'$data'}),...informarPrevisao(CHA,'$entidade','$data','$frase'),...mudarChamado({}),...cancelarAvisos('PREVISAO','COM_A_EQUIPE'),...aviso.escritas]);}});

// Nota interna (CHA-R07): operação própria, que quem pediu não tem. Não muda a
// versão, para não tirar o texto de quem está respondendo, nem a situação.
escrita('CHA.CHAMADO.ANOTAR',{validar:d=>soAsChaves(d,['id','texto'])??mensagemValida(d.texto),
 montar:({dados:d})=>gravacao({nota:crypto.randomUUID(),texto:d.texto.trim()},[],[`INSERT INTO cha_notas_internas(id,chamado_id,autor_pessoa_id,texto,registrada_em,execucao_id) SELECT $nota,$entidade,${ATOR},$texto,${INSTANTE},$exec WHERE ${MARCA}`,gravarEvento({tipo:'ANOTADO',somar:0})])});

// Esperar outra área: o prazo continua contando, com um dia para lembrar.
escrita('CHA.CHAMADO.AGUARDAR_AREA',{validar:d=>soAsChaves(d,['id','versao','area','lembrete'])??primeiro(inteiro(d.versao,'versao',1),d.area===null?null:linhaValida(d.area,'area',2,120),d.lembrete===null?null:diaValido(d.lembrete,'lembrete')),
 montar:({dados:d})=>{const dia=`coalesce($lembrete,${somarDiasUteis(HOJE,parametroDoSetor('LEMBRETE_AREA',setorDoServico(ASSUNTO_DELE),INSTANTE))})`;
  return gravacao({versao:d.versao,area:d.area?.trim()??null,lembrete:d.lembrete},[ABERTO,VERSAO,['sem_pergunta','HA_PERGUNTA',naSituacao('ABERTO','AGUARDANDO_AREA')],['lembrete','DATA_NAO_SERVE',`($lembrete IS NULL OR ($lembrete>${HOJE} AND $lembrete<=date(${HOJE},'+366 days')))`]],
   [...atendimentoNaFila(ITEM),gravarEvento({tipo:'AGUARDA_AREA',nova:"'AGUARDANDO_AREA'",detalhe:'$area'}),...mudarChamado({situacao:'AGUARDANDO_AREA',mais:`area_aguardada=$area,lembrete_em=${dia}`})]);}});
escrita('CHA.CHAMADO.RETOMAR',{validar:d=>soAsChaves(d,['id','versao'])??inteiro(d.versao,'versao',1),
 montar:({dados:d})=>gravacao({versao:d.versao},[ABERTO,VERSAO,['em_espera','NAO_ESTA_EM_ESPERA',naSituacao('AGUARDANDO_SOLICITANTE','AGUARDANDO_AREA')]],
  [...atendimentoNaFila(ITEM),gravarEvento({tipo:'RETOMADO',nova:"'ABERTO'"}),...retomar(CHA,'$entidade'),...mudarChamado({situacao:'ABERTO'}),...cancelarAvisos('PERGUNTA')])});

// Concluir de outra forma (4.3): o que cada desfecho pede é conferido aqui.
const DA_EQUIPE="cha_mensagens AS me WHERE me.chamado_id=$entidade AND me.autor_tipo<>'SOLICITANTE' AND me.natureza_codigo<>'ABERTURA'";
const PRINCIPAL=`($desfecho<>'DUPLICADO' AND $principal IS NULL) OR ($desfecho='DUPLICADO' AND EXISTS(SELECT 1 FROM cha_chamados AS c JOIN cha_chamados AS oc ON oc.id=$principal WHERE c.id=$entidade AND oc.id<>c.id AND oc.principal_id IS NULL AND ${MESMA_PESSOA} AND ${ALCANCA_O_OUTRO}))`;
escrita('CHA.CHAMADO.ENCERRAR',{uuids:['id','principal_id'],validar:d=>soAsChaves(d,['id','versao','vista','desfecho','principal_id'])??primeiro(inteiro(d.versao,'versao',1),inteiro(d.vista,'vista'),exige(typeof d.desfecho==='string'&&/^[A-Z_]{3,30}$/.test(d.desfecho),'desfecho')),
 montar({dados:d,env}){const c=concluir({desfecho:'$desfecho',env,mais:'principal_id=$principal'});
  return gravacao({versao:d.versao,vista:d.vista,desfecho:d.desfecho,principal:d.principal_id??null,...c.params},[ABERTO,VISTA,VERSAO,
   ['desfecho','DESFECHO_INEXISTENTE','EXISTS(SELECT 1 FROM ate_desfechos WHERE codigo=$desfecho AND equipe_escolhe=1)'],
   ['orientado','FALTA_O_LINK',`($desfecho<>'ORIENTADO' OR EXISTS(SELECT 1 FROM ${DA_EQUIPE} AND (me.texto LIKE '%https://%' OR me.texto LIKE '%http://%' OR me.texto LIKE '%www.%')))`],
   ['nao_atendido','FALTA_EXPLICAR',`($desfecho<>'NAO_ATENDIDO' OR EXISTS(SELECT 1 FROM ${DA_EQUIPE}))`],
   ['principal','PRINCIPAL_INVALIDO',`(${PRINCIPAL})`]],[...atendimentoNaFila(ITEM),...c.escritas]);}});
escrita('CHA.CHAMADO.REABRIR',{validar:d=>soAsChaves(d,['id','versao'])??inteiro(d.versao,'versao',1),
 montar:({dados:d})=>gravacao({versao:d.versao},[['encerrado','CHAMADO_ABERTO',naSituacao('ENCERRADO')],VERSAO],
  [gravarEvento({tipo:'REABERTO_EQUIPE',nova:"'ABERTO'",ciclo:'c.ciclo+1'}),...abrirCiclo(CHA,'$entidade',ASSUNTO_DELE),...mudarChamado({situacao:'ABERTO',mais:'ciclo=ciclo+1,principal_id=NULL'}),...atendimentoNaFila(ITEM),...cancelarAvisos('CONCLUIDO')])});

// Mudar o assunto (CHA-R06, DIS-R08): opcional, não muda a data nem a situação.
escrita('CHA.CHAMADO.MUDAR_ASSUNTO',{uuids:['id','pessoa_id'],validar:d=>soAsChaves(d,['id','versao','assunto','pessoa_id'])??primeiro(inteiro(d.versao,'versao',1),assuntoValido(d.assunto)),
 montar:({dados:d})=>gravacao({versao:d.versao,assunto:d.assunto,pessoa:d.pessoa_id??null},[ABERTO,VERSAO,
  ['outro','ASSUNTO_IGUAL',`${ASSUNTO_DELE}<>$assunto`],['assunto','ASSUNTO_INDISPONIVEL','EXISTS(SELECT 1 FROM cha_assuntos AS a JOIN ate_servicos AS s ON s.codigo=a.codigo JOIN ate_vw_servico_setor AS v ON v.servico_codigo=a.codigo WHERE a.codigo=$assunto AND a.ativo=1 AND s.ativo=1 AND v.unidade_id IS NOT NULL)'],
  ['pessoa','PESSOA_SEM_ACESSO',`($pessoa IS NULL OR ${recebeNoAssunto('$pessoa')})`]],
  [`INSERT INTO cha_classificacoes(chamado_id,assunto_anterior,assunto_novo,autor_pessoa_id,ocorrido_em,execucao_id,evento_seq) SELECT c.id,c.assunto_codigo,$assunto,${ATOR},${INSTANTE},$exec,${SEQ_DO_EVENTO} FROM ${O_CHAMADO} AND ${MARCA}`,
   gravarEvento({tipo:'ASSUNTO',assunto:'$assunto'}),...mudarDeAssunto(),...mudarChamado({mais:'assunto_codigo=$assunto'})]),
 // Quem mudou pode ter perdido o pedido de vista: a resposta diz só o que ele fez.
 });

// ---- Registrar em nome de alguém (DIS-R07; SRV) ----
// Balcão, telefone ou WhatsApp: quem pediu e o que pediu. Fica com quem
// registrou, e a autoria fica gravada. Quem digitou nunca é quem pediu (S-18).
const doRegistro=d=>({grupos:[{servicos:[d.assunto??'CHA.OUTRO'],modo:'CRIACAO'}],repeticao:true});
operacoes.push({...daEquipe('CHA.CHAMADO.REGISTRAR',{alcance:doRegistro}),uuids:['id','solicitante.pessoa_id'],
 validar:d=>soAsChaves(d,['id','solicitante','assunto','resumo','mensagem','canal'])??primeiro(exige(d.solicitante&&typeof d.solicitante==='object'&&!Array.isArray(d.solicitante),'solicitante')??soAsChaves(d.solicitante,['pessoa_id','nome','email']),
   d.solicitante?.pessoa_id?exige(d.solicitante.nome===undefined&&d.solicitante.email===undefined,'solicitante'):linhaValida(d.solicitante?.nome,'solicitante.nome',2,200)??(d.solicitante.email==null?null:exige(typeof d.solicitante.email==='string'&&d.solicitante.email.length<=254&&/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(d.solicitante.email),'solicitante.email')),
   d.assunto==null?null:assuntoValido(d.assunto),linhaValida(d.resumo,'resumo',3,120),mensagemValida(d.mensagem,'mensagem'),d.canal==null?null:exige(/^[A-Z]{3,20}$/.test(d.canal),'canal')),
 montar({dados:d,env}){
  // O recibo só vai para quem tem como entrar no portal (AVI-R06).
  const recibo=avisar('RECIBO',{env,chave:'c.id'});
  return {params:{assunto:d.assunto??'CHA.OUTRO',pessoa_pediu:d.solicitante.pessoa_id??null,nome:d.solicitante.nome?.trim()??null,email:d.solicitante.email?.trim().toLowerCase()??null,resumo:d.resumo.trim(),texto:d.mensagem.trim(),canal:d.canal??null,mensagem:crypto.randomUUID(),...recibo.params},
   precondicao:[...LIGADO,['pedido_novo','PEDIDO_EXISTENTE','NOT EXISTS(SELECT 1 FROM cha_chamados WHERE id=$entidade)'],
    ['assunto','ASSUNTO_INDISPONIVEL','EXISTS(SELECT 1 FROM cha_assuntos AS a JOIN ate_servicos AS s ON s.codigo=a.codigo WHERE a.codigo=$assunto AND a.ativo=1 AND s.ativo=1)'],
    ['quem_pediu','PESSOA_INEXISTENTE','($pessoa_pediu IS NULL OR EXISTS(SELECT 1 FROM pes_pessoas AS p WHERE p.id=$pessoa_pediu AND p.incorporada_por_id IS NULL AND p.arquivada_em IS NULL))'],
    ['nao_e_quem_digita','PEDIDO_PROPRIO',`$pessoa_pediu IS NOT ${ATOR}`],['canal','CAMPO_INVALIDO','($canal IS NULL OR EXISTS(SELECT 1 FROM cha_canais WHERE codigo=$canal))']],
   escritas:[...novoProtocolo(),
    `INSERT INTO cha_chamados(id,protocolo,chave_envio,envio_impressao,origem_codigo,canal_codigo,solicitante_pessoa_id,nome_informado,email_contato,registrado_por_pessoa_id,assunto_codigo,resumo,situacao,ultima_mensagem,recebido_em,situacao_alterada_em) SELECT $entidade,${PROTOCOLO},$exec,(SELECT impressao FROM sis_execucoes_em_curso WHERE execucao_id=$exec),'EQUIPE',$canal,$pessoa_pediu,$nome,$email,${ATOR},$assunto,$resumo,'ABERTO',1,${INSTANTE},${INSTANTE} WHERE ${MARCA}`,
    incluido(),
    `INSERT INTO cha_mensagens(id,chamado_id,numero,ciclo,autor_tipo,autor_pessoa_id,funcao_publica,natureza_codigo,texto,enviada_em,execucao_id) SELECT $mensagem,$entidade,1,1,'EQUIPE',${ATOR},'${FUNCAO_PUBLICA}','ABERTURA',$texto,${INSTANTE},$exec WHERE ${MARCA}`,
    eventoDeEntrada('REGISTRADO',{autoridade:`coalesce(${AUTORIDADE.replaceAll(ASSUNTO_DELE,'$assunto')},'EQUIPE')`,cargo:CARGO.replaceAll(ASSUNTO_DELE,'$assunto')}),...abrirCiclo(CHA,'$entidade','$assunto'),...criacaoNaFila('CHA','REGISTRO'),marcarVisto(),...recibo.escritas],leituras:[ESTADO]};
 },resultado:estadoAtual});
// O que a tela de registro mostra: os assuntos, os canais e a busca de quem
// pediu. Só nome e número USP, a partir de três letras, no máximo dez.
operacoes.push({codigo:'CHA.REGISTRO.CONSULTAR',natureza:'LEITURA',exige:'PERFIL',autoridade:'EQUIPE',entidade:'cha_chamados',entidadeId:()=>null,ligada:daEquipe('X',{}).ligada,alcance:()=>({grupos:[{servicos:[ASSUNTOS],modo:'CRIACAO'}],leitura:true}),
 validar:d=>soAsChaves(d,['termo'])??(d.termo===undefined?null:linhaValida(d.termo,'termo',3,100)),
 montar:({dados:d})=>{const t=(d.termo??'').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[\\%_]/g,x=>'\\'+x);
  return {params:{busca:'%'+t+'%',numero:/^\d{3,15}$/.test(t)?t+'%':null},escritas:[],precondicao:LIGADO,leituras:[d.termo
   ?`SELECT json_object('pessoas',${lista(`json_object('id',p.id,'nome',p.nome,'numero_usp',p.numero_usp,'avisa',CASE WHEN ${emailUsp('p.id')} IS NOT NULL THEN 1 ELSE 0 END)`,"FROM pes_pessoas AS p WHERE p.incorporada_por_id IS NULL AND p.arquivada_em IS NULL AND (p.nome_normalizado LIKE $busca ESCAPE '\\' OR ($numero IS NOT NULL AND p.numero_usp LIKE $numero)) ORDER BY p.nome_normalizado,p.id LIMIT 10")}) AS dados WHERE ${MARCA}`
   :`SELECT json_object('assuntos',${ASSUNTOS_ATIVOS},'canais',${lista("json_object('codigo',cn.codigo,'nome',cn.nome)",'FROM cha_canais AS cn ORDER BY cn.ordem')}) AS dados WHERE ${MARCA}`]};},resultado:parse});

// Quem estava com o chamado e o perdeu no meio da resposta lê para quem ele foi
// (SRV-10.2). Só quem já foi o responsável, só o nome, e só no mesmo setor: de
// outro setor, a tela diz que mudou de setor. Os demais recebem vazio, como num
// chamado que não existe.
const A_PASSAGEM=`FROM ate_movimentos AS m JOIN cha_chamados AS c ON c.id=m.origem_id LEFT JOIN ate_itens AS it ON it.origem='CHA' AND it.origem_id=c.id AND it.servico_codigo=c.assunto_codigo WHERE m.origem='CHA' AND m.origem_id=$entidade AND m.de_pessoa_id=(SELECT al.pessoa_id FROM ate_alcances_em_curso AS al WHERE al.execucao_id=$exec LIMIT 1) ORDER BY m.id DESC LIMIT 1`;
operacoes.push(daEquipe('CHA.CHAMADO.DESTINO',{natureza:'LEITURA',alcance:()=>({grupos:[{servicos:[ASSUNTOS],modo:'CONJUNTO'}],leitura:true}),validar:d=>soAsChaves(d,['id']),
 montar:()=>({params:{},escritas:[],precondicao:LIGADO,leituras:[`SELECT json_object('passou',json((SELECT json_object('outro_setor',it.unidade_id IS NOT m.unidade_origem_id,'nome',CASE WHEN it.unidade_id=m.unidade_origem_id THEN ${nomeDe('it.responsavel_pessoa_id')} END) ${A_PASSAGEM}))) AS dados WHERE ${MARCA}`]}),resultado:parse}));

// O arquivo de uma mensagem, por bilhete de uso único (8.3): quem abre alcança
// o chamado agora, e a entrega confere de novo.
operacoes.push(daEquipe('CHA.ANEXO.ABRIR',{natureza:'LEITURA',uuids:['id','documento_id'],validar:d=>soAsChaves(d,['id','documento_id']),
 async montar({dados:d}){const r=await emitirLeitura('$doc','CHA.ANEXO.ABRIR');return {...r,params:{...r.params,doc:d.documento_id},
  precondicao:[...LIGADO,['documento_do_pedido','DOCUMENTO_INDISPONIVEL',`EXISTS(SELECT 1 FROM cha_mensagem_documentos AS md JOIN cha_mensagens AS mg ON mg.id=md.mensagem_id JOIN doc_documentos AS d ON d.id=md.documento_id WHERE mg.chamado_id=$entidade AND d.id=$doc AND d.estado='NO_DRIVE')`]],
  leituras:[`SELECT json_object('documento_id',id,'versao',versao,'sha256',sha256,'formato',formato,'nome_arquivo',nome_arquivo,'tamanho_bytes',tamanho_bytes) AS dados FROM doc_documentos WHERE id=$doc AND ${MARCA}`]};},resultado:parse}));
