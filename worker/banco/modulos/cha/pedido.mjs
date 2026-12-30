// O lado de quem pede (Chamados, etapa 2; CHA, CMP e PRZ; arquitetura, 11.1).
// A pessoa abre, acompanha, responde, acrescenta, cobra, cancela e reabre. Vê
// só o que é dela e só a conversa pública, sem o nome de quem atende (AVI-R12).
import {INSTANTE,MARCA,ATOR,SEQ_DO_EVENTO} from '../../unidade.mjs';
import {alteracao} from '../aud.mjs';
import {diaDe,VENCE,PREVISAO,PARADO,PROXIMA_COBRANCA,PODE_COBRAR} from '../../ate-prazos.mjs';
import {abrirCiclo,retomar,encerrarCiclo,cobrar} from '../ate/ciclos.mjs';
import {responsavelDe} from '../ate/alcance.mjs';
import {validarAnexos,anexosDoChamado} from '../doc.mjs';
import {avisar,cancelarAvisos} from './avisos.mjs';
import {ligarArquivos,arquivosDaMensagem} from './arquivos.mjs';
import {CONVITE_ABERTO,avaliacaoDoCiclo} from '../ate/avaliacoes.mjs';
import {TRANSFERENCIA_VISIVEL} from '../ate/avisos-setor.mjs';
import {ENTRADA_ABERTA,ENTRADA_LIGADA,POSICAO,DELE,TITULAR,O_CHAMADO,ASSUNTO_DELE,ABERTO,VISTA,PELO_TITULAR,ESTADO,estadoAtual,
 doChamado,naSituacao,gravarMensagem,gravarEvento,mudarChamado,doTitular,
 primeiro,exige,soAsChaves,linhaValida,mensagemValida,inteiro,uuidDe,assuntoValido,lista,parse} from './pecas.mjs';

export const operacoes=[];
const CHA="'CHA'",HOJE=diaDe(INSTANTE);
const CICLO='ate_ciclos AS k WHERE k.origem=\'CHA\' AND k.origem_id=c.id AND k.numero=c.ciclo';

// ---- Os assuntos que a pessoa pode escolher (CHA-R04, CHA-R05) ----
const OFERECIDO=a=>`${a}.ativo=1 AND ${a}.publico IN ('CADASTRO','TODOS') AND EXISTS(SELECT 1 FROM ate_servicos AS so JOIN ate_vw_servico_setor AS vo ON vo.servico_codigo=so.codigo WHERE so.codigo=${a}.codigo AND so.ativo=1 AND vo.unidade_id IS NOT NULL)`;
operacoes.push({codigo:'CHA.FORMULARIO.CONSULTAR',natureza:'LEITURA',exige:'CONTA_INSTITUCIONAL',entidade:'cha_assuntos',entidadeId:()=>null,validar:d=>soAsChaves(d,[]),
 montar:()=>({escritas:[],leituras:[`SELECT json_object('posicao',${POSICAO},'cadastro',${ATOR} IS NOT NULL,'assuntos',CASE WHEN ${POSICAO}='ABERTA' THEN ${lista("json_object('codigo',a.codigo,'nome',s.nome,'orientacao',a.orientacao,'formularios',json((SELECT json_group_array(fo.servico_codigo) FROM cha_assunto_formularios AS fo WHERE fo.assunto_codigo=a.codigo)))",`FROM cha_assuntos AS a JOIN ate_servicos AS s ON s.codigo=a.codigo WHERE ${OFERECIDO('a')} ORDER BY a.fixo,s.ordem,s.nome`)} ELSE json('[]') END) AS dados WHERE ${MARCA}`]}),
 resultado:parse});

// ---- Ritmo (CMP-R09) ----
// Nunca recusa pedido legítimo: acima de dez envios em uma hora, ou de 200 MB
// em um dia, no mesmo chamado, quem envia espera no máximo dez minutos desde o
// último envio, com o texto e os arquivos guardados na tela. Passada a espera,
// a contagem recomeça.
export const RITMO={envios:10,bytes:200*1024*1024,espera:10};
const DESDE=horas=>`max(strftime('%Y-%m-%dT%H:%M:%fZ',${INSTANTE},'-${horas} hours'),coalesce((SELECT max(ve.verificada_em) FROM cha_verificacoes AS ve WHERE ve.chamado_id=$entidade),''))`;
const DELA="cha_mensagens AS mr WHERE mr.chamado_id=$entidade AND mr.autor_tipo='SOLICITANTE'";
const EXCEDEU=`((SELECT count(*) FROM ${DELA} AND mr.enviada_em>=${DESDE(1)})>=${RITMO.envios} OR ($bytes>0 AND $bytes+coalesce((SELECT sum(dr.tamanho_bytes) FROM cha_mensagem_documentos AS lr JOIN doc_documentos AS dr ON dr.id=lr.documento_id WHERE lr.mensagem_id IN (SELECT mr.id FROM ${DELA} AND mr.enviada_em>=${DESDE(24)})),0)>${RITMO.bytes}))`;
const NO_RITMO=['ritmo','VERIFICACAO_NECESSARIA',`(NOT ${EXCEDEU} OR (SELECT max(mr.enviada_em) FROM ${DELA})<=strftime('%Y-%m-%dT%H:%M:%fZ',${INSTANTE},'-${RITMO.espera} minutes'))`];
const recomecarContagem=()=>`INSERT INTO cha_verificacoes(chamado_id,verificada_em,execucao_id) SELECT $entidade,${INSTANTE},$exec WHERE ${EXCEDEU} AND ${MARCA}`;

// ---- Arquivos ----
const ARQUIVOS={DOCUMENTO_ALUNO:{maximo:5}};
const arquivosValidos=d=>validarAnexos(d.anexos,ARQUIVOS);
function comArquivos(r,anexos=[]){
 if(!anexos.length)return r;
 const a=anexosDoChamado(anexos);
 Object.assign(r.params,a.params);r.precondicao.push(...a.precondicao);r.escritas.push(...a.escritas,...ligarArquivos(anexos));
 return r;
}

// ---- Abrir (CHA-R01, CHA-R02) ----
// O semestre do protocolo é o da data de Brasília.
export const SEMESTRE=`(strftime('%Y',${HOJE})||CASE WHEN CAST(strftime('%m',${HOJE}) AS INTEGER)<=6 THEN '1' ELSE '2' END)`;
export const novoProtocolo=()=>[
 `INSERT INTO cha_sequencias_protocolo(periodo_chave,ultimo_numero) SELECT ${SEMESTRE},0 WHERE ${MARCA} ON CONFLICT(periodo_chave) DO NOTHING`,
 `UPDATE cha_sequencias_protocolo SET ultimo_numero=ultimo_numero+1 WHERE periodo_chave=${SEMESTRE} AND ${MARCA}`];
export const PROTOCOLO=`(SELECT 'CHA-'||q.periodo_chave||'-'||substr('00000'||q.ultimo_numero,-5) FROM cha_sequencias_protocolo AS q WHERE q.periodo_chave=${SEMESTRE})`;
export const eventoDeEntrada=(tipo,{autoridade,cargo='NULL'})=>`INSERT INTO cha_eventos(chamado_id,tipo_codigo,situacao_anterior,situacao_nova,assunto_codigo,ciclo,versao,mensagem_id,ator_pessoa_id,cargo,autoridade,ocorrido_em,execucao_id,evento_seq) SELECT c.id,'${tipo}',NULL,'ABERTO',c.assunto_codigo,1,1,$mensagem,${ATOR},${cargo},${autoridade},${INSTANTE},$exec,${SEQ_DO_EVENTO} FROM ${O_CHAMADO} AND ${MARCA}`;
export const incluido=()=>alteracao({tabela:'cha_chamados',registro:'$entidade',campo:'situacao',operacao:'INCLUSAO',novo:"'ABERTO'"});
// A pergunta sobre um pedido já decidido, ou o novo pedido depois do prazo de
// reabertura (PRZ-R16; seção 3.7). Só sobre pedido da própria pessoa.
const RELACIONADO=`($rel_id IS NULL OR ($rel_origem='CHA' AND EXISTS(SELECT 1 FROM cha_chamados AS rc WHERE rc.id=$rel_id AND rc.situacao='ENCERRADO' AND ${DELE('rc')})) OR ($rel_origem='SOL' AND EXISTS(SELECT 1 FROM sol_solicitacoes AS rs JOIN sol_estados AS re ON re.tipo_codigo=rs.tipo_codigo AND re.codigo=rs.estado_codigo WHERE rs.id=$rel_id AND re.classe='ENCERRADA' AND ${DELE('rs')})))`;
const relacionadoValido=r=>r===null||r===undefined?null:primeiro(soAsChaves(r,['origem','id']),exige(['SOL','CHA'].includes(r.origem),'relacionado.origem'),uuidDe(r.id,'relacionado.id'));
operacoes.push({codigo:'CHA.PEDIDO.ENVIAR',natureza:'ALTERACAO',exige:'CONTA_INSTITUCIONAL',entidade:'cha_chamados',envio:true,registroEnvio:'CHA',uuids:['id','chave_envio'],entidadeId:d=>d.id,
 validar:d=>soAsChaves(d,['id','chave_envio','assunto','resumo','mensagem','anexos','relacionado'])??primeiro(assuntoValido(d.assunto),linhaValida(d.resumo,'resumo',3,120),mensagemValida(d.mensagem,'mensagem'),relacionadoValido(d.relacionado))??arquivosValidos(d),
 montar:({dados:d,env})=>{
  const recibo=avisar('RECIBO',{env,chave:'c.id'});
  const r=comArquivos({
   params:{chave:d.chave_envio,assunto:d.assunto,resumo:d.resumo.trim(),mensagem:crypto.randomUUID(),texto:d.mensagem.trim(),rel_origem:d.relacionado?.origem??null,rel_id:d.relacionado?.id??null,...recibo.params},
   precondicao:[ENTRADA_ABERTA,['cadastro','CADASTRO_NECESSARIO',`${ATOR} IS NOT NULL`],['pedido_novo','PEDIDO_EXISTENTE','NOT EXISTS(SELECT 1 FROM cha_chamados WHERE id=$entidade)'],
    ['assunto','ASSUNTO_INDISPONIVEL',`EXISTS(SELECT 1 FROM cha_assuntos AS a WHERE a.codigo=$assunto AND ${OFERECIDO('a')})`],['relacionado','PEDIDO_RELACIONADO_INVALIDO',RELACIONADO]],
   escritas:[...novoProtocolo(),
    `INSERT INTO cha_chamados(id,protocolo,chave_envio,envio_impressao,origem_codigo,solicitante_pessoa_id,identidade_id,assunto_codigo,resumo,situacao,ultima_mensagem,relacionado_origem,relacionado_id,recebido_em,situacao_alterada_em) SELECT $entidade,${PROTOCOLO},$chave,(SELECT impressao FROM sis_execucoes_em_curso WHERE execucao_id=$exec),'PORTAL_INTERNO',${ATOR},$conta,$assunto,$resumo,'ABERTO',1,$rel_origem,$rel_id,${INSTANTE},${INSTANTE} WHERE ${MARCA}`,
    incluido(),
    `INSERT INTO cha_mensagens(id,chamado_id,numero,ciclo,autor_tipo,autor_pessoa_id,natureza_codigo,texto,enviada_em,execucao_id) SELECT $mensagem,$entidade,1,1,'SOLICITANTE',${ATOR},'ABERTURA',$texto,${INSTANTE},$exec WHERE ${MARCA}`],
  },d.anexos);
  r.escritas.push(eventoDeEntrada('ABERTO',{autoridade:"'SOLICITANTE'"}),...abrirCiclo(CHA,'$entidade','$assunto'),...recibo.escritas);
  return {...r,detalheSucesso:"json_object('assunto',$assunto)"};
 },
 resultado:async(db,id)=>(await db.prepare(`SELECT c.id,c.protocolo,c.recebido_em,k.prazo_em AS resposta_ate FROM cha_chamados AS c LEFT JOIN ate_ciclos AS k ON k.origem='CHA' AND k.origem_id=c.id AND k.numero=1 WHERE c.id=?1`).bind(id).first())??null});

// ---- Acompanhar (PRZ-R10, PRZ-R11) ----
// A palavra que quem pediu lê (4.1). Não diz que existe nota, nem com quem está.
const RESPONDIDO="EXISTS(SELECT 1 FROM cha_mensagens AS me WHERE me.chamado_id=c.id AND me.autor_tipo<>'SOLICITANTE' AND me.natureza_codigo<>'ABERTURA')";
const DESFECHO=`(SELECT k.desfecho_codigo FROM ${CICLO})`;
export const SITUACAO_PUBLICA=`CASE c.situacao WHEN 'ENCERRADO' THEN CASE WHEN ${DESFECHO}='CANCELADO' THEN 'Cancelado' ELSE 'Concluído' END WHEN 'AGUARDANDO_SOLICITANTE' THEN 'Precisamos de você' WHEN 'AGUARDANDO_AREA' THEN 'Em atendimento' ELSE CASE WHEN ${RESPONDIDO} THEN 'Em atendimento' WHEN ${responsavelDe(CHA,'c.id','c.assunto_codigo')} IS NOT NULL THEN 'Com a equipe' ELSE 'Recebido' END END`;
const REABRE=`(c.situacao='ENCERRADO' AND EXISTS(SELECT 1 FROM ${CICLO} AND ${HOJE}<=k.reabrir_ate))`;
const PRAZO=`(SELECT json_object('data',${VENCE('k')},'prometida',k.prazo_em,'parado',${PARADO('k')},'vencido',CASE WHEN k.encerrado_em IS NULL AND NOT ${PARADO('k')} AND ${HOJE}>${VENCE('k')} THEN 1 ELSE 0 END,'cobrou_em',(SELECT max(cb.registrada_em) FROM ate_cobrancas AS cb WHERE cb.origem='CHA' AND cb.origem_id=c.id AND cb.ciclo=k.numero),'cobrar_de',${PROXIMA_COBRANCA('k')},'nova_data',(SELECT json_object('data',${PREVISAO('k')},'frase',${PREVISAO('k','frase')},'em',${PREVISAO('k','registrada_em')}) WHERE ${PREVISAO('k','motivo')}='INFORMADA'),'reabrir_ate',k.reabrir_ate) FROM ${CICLO})`;
const PODE=`json_object('responder',c.situacao='AGUARDANDO_SOLICITANTE','complementar',c.situacao IN ('ABERTO','AGUARDANDO_AREA'),'cobrar',coalesce((SELECT ${PODE_COBRAR('k',INSTANTE)} FROM ${CICLO}),0),'cancelar',c.situacao<>'ENCERRADO','reabrir',${REABRE},'novo_sobre',c.situacao='ENCERRADO' AND NOT ${REABRE} AND ${POSICAO}='ABERTA','avaliar',${CONVITE_ABERTO(CHA,'c.id','c.ciclo')})`;
// Assunto que só a equipe usa para classificar não aparece para quem pediu (CHA-R19).
const DO_PUBLICO=campo=>`(SELECT ${campo} FROM cha_assuntos AS ap JOIN ate_servicos AS s ON s.codigo=ap.codigo WHERE ap.codigo=c.assunto_codigo AND ap.publico<>'EQUIPE')`;
const NOME_DO_ASSUNTO=`coalesce(${DO_PUBLICO('s.nome')},'Outros assuntos')`;
const RESUMO=`'id',c.id,'protocolo',c.protocolo,'assunto',${NOME_DO_ASSUNTO},'resumo',c.resumo,'situacao',c.situacao,'situacao_publica',${SITUACAO_PUBLICA},'recebido_em',c.recebido_em,'encerrado_em',c.encerrado_em,'prazo',json(${PRAZO}),'pode',json(${PODE})`;
// A linha do tempo: os fatos que quem pediu pode ler, com a passagem para outra
// pessoa só se o setor configurou assim (AVI-R12). Conferida na leitura.
const PASSAGENS=`SELECT m.ocorrido_em AS em,'Seu pedido passou para outra pessoa da equipe' AS texto,m.id AS n FROM ate_movimentos AS m WHERE m.origem='CHA' AND m.origem_id=c.id AND m.de_pessoa_id IS NOT NULL AND m.para_pessoa_id IS NOT NULL AND m.de_pessoa_id<>m.para_pessoa_id AND ${TRANSFERENCIA_VISIVEL('m.unidade_destino_id','m.ocorrido_em')}`;
const LINHA_DO_TEMPO=lista("json_object('em',h.em,'texto',h.texto)",`FROM (SELECT ev.ocorrido_em AS em,t.nome_publico AS texto,ev.id AS n FROM cha_eventos AS ev JOIN cha_eventos_tipos AS t ON t.codigo=ev.tipo_codigo WHERE ev.chamado_id=c.id AND t.nome_publico IS NOT NULL UNION ALL ${PASSAGENS}) AS h ORDER BY h.em,h.n`);
const CONVERSA=lista(`json_object('id',m.id,'numero',m.numero,'ciclo',m.ciclo,'de',CASE m.autor_tipo WHEN 'SOLICITANTE' THEN 'VOCE' ELSE m.autor_tipo END,'autor',CASE WHEN m.autor_tipo='SOLICITANTE' THEN 'Você' ELSE coalesce(m.funcao_publica,'Mensagem automática') END,'natureza',m.natureza_codigo,'texto',m.texto,'enviada_em',m.enviada_em,'arquivos',${arquivosDaMensagem('m.id')})`,'FROM cha_mensagens AS m WHERE m.chamado_id=c.id ORDER BY m.numero');
operacoes.push({codigo:'CHA.PEDIDO.CONSULTAR',natureza:'LEITURA',exige:'CONTA_INSTITUCIONAL',entidade:'cha_chamados',uuids:[],entidadeId:d=>d.id??null,titular:`($entidade IS NULL OR ${TITULAR})`,
 validar:d=>soAsChaves(d,['id'])??(d.id===undefined?null:uuidDe(d.id,'id')),
 montar:({dados:d})=>({escritas:[],leituras:[d.id
  ?`SELECT json_object(${RESUMO},'vista',c.ultima_mensagem,'assunto_codigo',${DO_PUBLICO('ap.codigo')},'registrado',c.origem_codigo='EQUIPE','desfecho',(SELECT de.nome_publico FROM ate_desfechos AS de WHERE de.codigo=${DESFECHO}),'relacionado',(SELECT json_object('origem',c.relacionado_origem,'id',c.relacionado_id) WHERE c.relacionado_id IS NOT NULL),'avaliacao',${avaliacaoDoCiclo(CHA,'c.id','c.ciclo')},'mensagens',${CONVERSA},'linha_do_tempo',${LINHA_DO_TEMPO}) AS dados FROM ${O_CHAMADO} AND ${MARCA}`
  :`SELECT json_object('posicao',${POSICAO},'pedidos',${lista(`json_object(${RESUMO})`,`FROM cha_chamados AS c WHERE ${DELE('c')} ORDER BY c.recebido_em DESC,c.id LIMIT 200`)}) AS dados WHERE ${MARCA}`]}),
 resultado:parse});

// ---- Responder a uma pergunta ou reabrir (CMP-R06, PRZ-R07, PRZ-R15) ----
const ESPERAS={
 PERGUNTA:{estado:['pergunta_aberta','PERGUNTA_JA_RESPONDIDA',naSituacao('AGUARDANDO_SOLICITANTE')],natureza:'RESPOSTA',evento:'RESPOSTA_RECEBIDA',ciclo:'c.ciclo',prazo:()=>retomar(CHA,'$entidade'),mais:''},
 REABERTURA:{estado:['reabertura','REABERTURA_ENCERRADA',`EXISTS(SELECT 1 FROM ${O_CHAMADO} AND ${REABRE})`],natureza:'REABERTURA',evento:'REABERTO',ciclo:'c.ciclo+1',prazo:()=>abrirCiclo(CHA,'$entidade',ASSUNTO_DELE),mais:'ciclo=ciclo+1,principal_id=NULL'},
};
const escrever=(d,x)=>{
 const r=comArquivos({params:{mensagem:crypto.randomUUID(),texto:d.texto.trim(),bytes:(d.anexos??[]).reduce((n,a)=>n+a.tamanho_bytes,0)},precondicao:[ENTRADA_LIGADA,...x.estados,NO_RITMO],
  escritas:[recomecarContagem(),...gravarMensagem({autor:'SOLICITANTE',natureza:x.natureza,ciclo:x.ciclo==='c.ciclo+1'?`${doChamado('ciclo')}+1`:undefined})]},d.anexos);
 r.escritas.push(gravarEvento({tipo:x.evento,nova:x.nova??'c.situacao',mensagem:'$mensagem',ciclo:x.ciclo,...PELO_TITULAR}),...(x.prazo?.()??[]),...mudarChamado({situacao:x.situacao??null,mensagem:true,mais:x.mais??''}));
 return {...r,leituras:[ESTADO]};
};
operacoes.push(doTitular('CHA.PEDIDO.RESPONDER',{validar:d=>soAsChaves(d,['id','texto','anexos','espera'])??primeiro(exige(Object.hasOwn(ESPERAS,d.espera),'espera'),mensagemValida(d.texto))??arquivosValidos(d),
 montar:({dados:d})=>{const e=ESPERAS[d.espera];return escrever(d,{...e,estados:[e.estado],nova:"'ABERTO'",situacao:'ABERTO'});},resultado:estadoAtual}));
operacoes.push(doTitular('CHA.PEDIDO.COMPLEMENTAR',{validar:d=>soAsChaves(d,['id','texto','anexos'])??mensagemValida(d.texto)??arquivosValidos(d),
 montar:({dados:d})=>escrever(d,{estados:[ABERTO,['sem_pergunta','HA_PERGUNTA',naSituacao('ABERTO','AGUARDANDO_AREA')]],natureza:'COMPLEMENTO',evento:'COMPLEMENTADO',ciclo:'c.ciclo'}),resultado:estadoAtual}));

// ---- Cobrar (PRZ-R13): um clique, sem texto ----
// Não muda a versão do pedido: quem está respondendo não perde o texto.
operacoes.push(doTitular('CHA.PEDIDO.COBRAR',{validar:d=>soAsChaves(d,['id','vista'])??inteiro(d.vista,'vista'),
 montar:({dados:d})=>({params:{vista:d.vista},precondicao:[ENTRADA_LIGADA,VISTA,['pode_cobrar','COBRANCA_INDISPONIVEL',`EXISTS(SELECT 1 FROM cha_chamados AS c JOIN ate_ciclos AS k ON k.origem='CHA' AND k.origem_id=c.id AND k.numero=c.ciclo WHERE c.id=$entidade AND ${PODE_COBRAR('k',INSTANTE)})`]],
  escritas:[gravarEvento({tipo:'COBRADO',somar:0,...PELO_TITULAR}),...cobrar(CHA,'$entidade',ASSUNTO_DELE)],leituras:[ESTADO]}),resultado:estadoAtual}));

// ---- Cancelar: nada é apagado (PRZ-R18) ----
operacoes.push(doTitular('CHA.PEDIDO.CANCELAR',{validar:d=>soAsChaves(d,['id','vista'])??inteiro(d.vista,'vista'),
 montar:({dados:d})=>({params:{vista:d.vista},precondicao:[ENTRADA_LIGADA,ABERTO,VISTA],
  escritas:[gravarEvento({tipo:'CANCELADO',nova:"'ENCERRADO'",...PELO_TITULAR}),...encerrarCiclo(CHA,'$entidade',ASSUNTO_DELE,"'CANCELADO'"),...mudarChamado({situacao:'ENCERRADO'}),...cancelarAvisos('COM_A_EQUIPE','PERGUNTA','RESPOSTA','PREVISAO')],leituras:[ESTADO]}),resultado:estadoAtual}));
