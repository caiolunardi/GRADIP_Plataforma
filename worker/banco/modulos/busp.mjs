// 2ª via do BUSP (B8). O aluno pede roubo/furto ou perda/extravio. A
// Contabilidade confirma o recolhimento. A Graduação registra a emissão
// feita no Júpiter e avisa a retirada. Defeito não gera pedido.
import {seloPsiSql} from '../selo-psi.mjs';
import {MARCA,INSTANTE,ATOR} from '../unidade.mjs';
import {recebimento,validarRecebimento,pedidoGravado,mudancaDeEstado,notificacaoDoPedido,avancarVersaoDoPedido} from './sol.mjs';
import {alteracao} from './aud.mjs';
import {servicoAberto} from './ins.mjs';
import {anexosNoEnvio,validarAnexos,anexoDaEquipe,novoBilhete,resumoDoBilhete} from './doc.mjs';
import {emitirLeitura} from './doc/doc-leitura.mjs';
import {instrucoesDeMensagem} from './int.mjs';
import {ehUuid} from '../uuid.mjs';
import {todas} from '../d1.mjs';
import {podeSolicitarSql} from '../trt-modo.mjs';
import {cpfValido,formatarCpf,textoSeguro,saudacaoBrasilia} from '../../../shared/busp.mjs';

export const MODULO='busp';
const ALUNO="EXISTS (SELECT 1 FROM ace_sessoes WHERE id = $sessao AND portal = 'ALUNO')";
const EQUIPE="EXISTS (SELECT 1 FROM ace_sessoes WHERE id = $sessao AND portal = 'EQUIPE')";
const modo=env=>env?.PORTAL_REAL==='1'?(env.BUSP_LIBERADO==='1'?'LIBERADO':'ENSAIO'):'P3';
const emEnsaio=env=>modo(env)==='ENSAIO';
const parse=(_db,_id,leituras)=>leituras?.[0]?JSON.parse(leituras[0].dados):null;
const CAMPOS=new Set(['id','chave_envio','nome_informado','numero_usp_informado','caso','cpf','observacoes','anexos','divergencia']);
const LISTAS={
 PENDENTE_ANALISE:"s.estado_codigo='PENDENTE_ANALISE'",
 AGUARDANDO_FINANCEIRO:"s.estado_codigo='AGUARDANDO_FINANCEIRO'",
 PENDENTE_EMISSAO:"s.estado_codigo='PENDENTE_EMISSAO'",
 AGUARDANDO_AVISO:"s.estado_codigo='EMITIDO' AND b.aviso_retirada_em IS NULL",
 AVISADOS:"s.estado_codigo='EMITIDO' AND b.aviso_retirada_em IS NOT NULL",
 CANCELADO:"s.estado_codigo='CANCELADO'",
};
const ORDEM={
 PENDENTE_ANALISE:'s.recebido_em ASC, s.id ASC',
 AGUARDANDO_FINANCEIRO:'s.recebido_em ASC, s.id ASC',
 PENDENTE_EMISSAO:'s.recebido_em ASC, s.id ASC',
 AGUARDANDO_AVISO:'s.recebido_em DESC, s.id DESC',
 AVISADOS:'b.aviso_retirada_em DESC, s.id DESC',
 CANCELADO:'coalesce(b.cancelado_em,s.estado_alterado_em) DESC, s.id DESC',
};
const PROTO=`coalesce((SELECT protocolo FROM sol_solicitacoes WHERE id=$entidade), substr($entidade,1,8))`;
const NOME_PESSOA=`(SELECT nome FROM pes_pessoas WHERE id=(SELECT solicitante_pessoa_id FROM sol_solicitacoes WHERE id=$entidade))`;
const PRIMEIRO=`(SELECT CASE WHEN instr(nome,' ')>1 THEN substr(nome,1,instr(nome,' ')-1) ELSE nome END FROM pes_pessoas WHERE id=(SELECT solicitante_pessoa_id FROM sol_solicitacoes WHERE id=$entidade))`;
const ABERTO=`NOT (s.estado_codigo='CANCELADO' OR (s.estado_codigo='EMITIDO' AND b.aviso_retirada_em IS NOT NULL))`;

export function validarEnvioBusp(d){
 if(!d||typeof d!=='object'||Array.isArray(d))return {motivo:'CAMPO_INVALIDO'};
 const extra=Object.keys(d).find(k=>!CAMPOS.has(k));
 if(extra)return {motivo:'CAMPO_INVALIDO',campo:extra};
 if(d.caso==='DEFEITO')return {motivo:'ATENDIMENTO_PRESENCIAL',campo:'caso'};
 if(!['ROUBO_FURTO','PERDA_EXTRAVIO'].includes(d.caso))return {motivo:'CAMPO_INVALIDO',campo:'caso'};
 if(d.divergencia===true)return {motivo:'CADASTRO_DIVERGENTE',campo:'divergencia'};
 // CPF só na perda/extravio (Pix da Contabilidade). Roubo/furto anexa só o B.O. (decisão de 07/12/2026).
 const comCpf=d.caso==='PERDA_EXTRAVIO';
 if(comCpf&&!cpfValido(d.cpf))return {motivo:'CPF_INVALIDO',campo:'cpf'};
 if(!comCpf&&d.cpf!=null&&d.cpf!=='')return {motivo:'CAMPO_INVALIDO',campo:'cpf'};
 if(d.observacoes!=null&&d.observacoes!==''&&textoSeguro(d.observacoes,1000)===null)return {motivo:'CAMPO_INVALIDO',campo:'observacoes'};
 const anexos=d.caso==='ROUBO_FURTO'?validarAnexos(d.anexos,{BUSP_BO:{obrigatorio:true,maximo:1}}):(Array.isArray(d.anexos)&&d.anexos.length?{motivo:'CAMPO_INVALIDO',campo:'anexos'}:null);
 if(anexos)return anexos;
 const textos=comCpf?{CPF:formatarCpf(d.cpf)}:{};
 if(textoSeguro(d.observacoes,1000))textos.OBSERVACOES=textoSeguro(d.observacoes,1000);
 return validarRecebimento({...d,divergencia:false,textos},{CPF:14,OBSERVACOES:1000});
}

function filaEmail({tarefa,mensagem,finalidade,assunto,corpo,destinatario,responder='NULL',condicao='1'}){
 return [...instrucoesDeMensagem({modulo:'busp',finalidade,destinatario,assunto,corpo,tarefa,mensagem,responder,condicao}),...notificacaoDoPedido(mensagem,`'${finalidade}'`,condicao)];
}

// O Worker do aluno só conhece a própria origem; o endereço do portal da
// equipe vem de PAINEL_EQUIPE_URL (portais.mjs).
function linkDoPainel(env){
 const painel=String(env?.PAINEL_EQUIPE_URL??'').trim();
 if(/^https:\/\/[A-Za-z0-9.-]+(?::[0-9]+)?$/.test(painel))return `${painel}/#/servidor/painel-financeiro`;
 for(const item of String(env?.ORIGENS??'').split(',')){
  const [origem,portal]=item.split('=').map(s=>s?.trim());
  if(portal==='EQUIPE'&&/^https:\/\/[A-Za-z0-9.-]+(?::[0-9]+)?$/.test(origem??''))return `${origem}/#/servidor/painel-financeiro`;
 }
 return '';
}
// Avisos ao Serviço Técnico de Apoio Financeiro (AVI-R14, Frente B): sem CPF,
// que fica na ficha do pedido, no painel. A resposta volta ao aluno quando o
// e-mail do pedido é da USP; fora dela vai para a Graduação, porque o adaptador
// recusa Reply-To de outro domínio (RESPOSTA_USP em Nucleo.js) e o aviso não
// sairia. email_envio já é gravado em minúsculas (CHECK da 0008).
const LINHA_PAINEL=`CASE WHEN length($link)>0 THEN char(10) || 'Painel: ' || $link ELSE '' END`;
const EMAIL_DA_USP=`EXISTS (SELECT 1 FROM sol_solicitacoes WHERE id=$entidade AND (email_envio GLOB '*@usp.br' OR email_envio GLOB '*@*.usp.br'))`;
const RESPOSTA_DO_FINANCEIRO=`CASE WHEN ${EMAIL_DA_USP} THEN (SELECT email_envio FROM sol_solicitacoes WHERE id=$entidade) ELSE 'gradip@usp.br' END`;
function emailsDoEnvio(caso,ensaio){
 if(ensaio)return [];
 const protocolo=`'Protocolo: ' || ${PROTO}`;
 const aluno=caso==='ROUBO_FURTO'
  ? `'Seu pedido foi registrado. A equipe do Serviço de Graduação vai analisar o seu B.O. e, estando tudo certo, emitir a 2ª via. Você vai receber um e-mail quando o cartão estiver disponível para retirada.' || char(10) || ${protocolo}`
  : `'Seu pedido foi registrado. O Serviço Técnico de Apoio Financeiro vai gerar um QR Code/código Pix e enviar para o seu e-mail para pagamento.' || char(10) || ${protocolo}`;
 const saida=filaEmail({tarefa:'$tarefa',mensagem:'$mensagem',finalidade:'RECIBO',assunto:`'2ª via do BUSP — pedido registrado'`,corpo:aluno,destinatario:`SELECT email_login AS endereco, pessoa_id FROM ace_identidades WHERE id=$conta`});
 if(caso!=='PERDA_EXTRAVIO')return saida;
 const corpo=`$saudacao || '.' || char(10) || char(10) || 'Segue solicitação de Bilhete Único USP para geração de recibo e recolhimento:' || char(10) || 'Nome: ' || ${NOME_PESSOA} || char(10) || 'N.USP: ' || (SELECT numero_usp FROM pes_pessoas WHERE id=(SELECT solicitante_pessoa_id FROM sol_solicitacoes WHERE id=$entidade)) || char(10) || 'E-mail: ' || (SELECT email_envio FROM sol_solicitacoes WHERE id=$entidade) || char(10) || ${protocolo} || ${LINHA_PAINEL} || char(10) || char(10) || 'O CPF está na ficha do pedido, no Painel do BUSP.' || CASE WHEN ${EMAIL_DA_USP} THEN '' ELSE ' O e-mail do aluno não é da USP: para falar com ele, escreva para o endereço acima. A resposta a esta mensagem vai para o Serviço de Graduação.' END || char(10) || char(10) || 'Pedimos por favor que, assim que o recibo e o recolhimento sejam feitos, acessem o Painel do BUSP (Contabilidade) para anexar os documentos e confirmar o processamento.' || char(10) || char(10) || 'Atenciosamente,' || char(10) || 'Equipe do Serviço de Graduação.'`;
 saida.push(...filaEmail({tarefa:'$tarefa_fin',mensagem:'$mensagem_fin',finalidade:'AVISO',assunto:`'Solicitação de 2ª via BUSP — Recolhimento e Recibo'`,corpo,destinatario:`SELECT email_financeiro AS endereco, NULL AS pessoa_id FROM busp_configuracao WHERE id=1 AND email_financeiro IS NOT NULL`,responder:RESPOSTA_DO_FINANCEIRO,condicao:`EXISTS (SELECT 1 FROM busp_configuracao WHERE id=1 AND email_financeiro IS NOT NULL)`}));
 return saida;
}

const ABRE=`(SELECT jn.abre_em FROM ins_janelas AS jn JOIN ins_servicos AS sv ON sv.codigo=jn.servico_codigo WHERE sv.modulo_codigo='busp' AND sv.ativo=1 AND jn.abre_em<=${INSTANTE} AND ${INSTANTE}<=jn.fecha_em ORDER BY jn.abre_em DESC LIMIT 1)`;
const FECHA=`(SELECT jn.fecha_em FROM ins_janelas AS jn JOIN ins_servicos AS sv ON sv.codigo=jn.servico_codigo WHERE sv.modulo_codigo='busp' AND sv.ativo=1 AND jn.abre_em<=${INSTANTE} AND ${INSTANTE}<=jn.fecha_em ORDER BY jn.abre_em DESC LIMIT 1)`;

export const operacoes=[
 {codigo:'BUSP.FORMULARIO.CONSULTAR',natureza:'LEITURA',exige:'CONTA_INSTITUCIONAL',entidade:'busp_pedidos',titular:ALUNO,entidadeId:()=>null,
  validar:d=>Object.keys(d).length?{motivo:'CAMPO_INVALIDO'}:null,
  montar:({env})=>({escritas:[],leituras:[`SELECT json_object('aberto',${servicoAberto("'busp'")},'abre_em',${ABRE},'encerra_em',${FECHA},'ensaio',${emEnsaio(env)?1:0},'email',i.email_login,'nome',p.nome,'numero_usp',p.numero_usp,
    'taxa',c.taxa_texto,'local',c.local_texto,'horario',c.horario_texto,'prazo',c.prazo_texto,'dica',c.dica_catraca_texto,
    'pedidos',json((SELECT json_group_array(json_object('id',s.id,'protocolo',substr(s.id,1,8),'situacao',e.rotulo_publico,'estado',s.estado_codigo,'caso',b.caso,'versao',s.versao,'recebido_em',s.recebido_em,'aviso_retirada_em',b.aviso_retirada_em)) FROM sol_solicitacoes AS s JOIN busp_pedidos AS b ON b.solicitacao_id=s.id JOIN sol_estados AS e ON e.tipo_codigo=s.tipo_codigo AND e.codigo=s.estado_codigo WHERE s.tipo_codigo='BUSP' AND (s.identidade_id=$conta OR s.solicitante_pessoa_id=i.pessoa_id) ORDER BY s.recebido_em DESC LIMIT 20))) AS dados
    FROM ace_identidades AS i LEFT JOIN pes_pessoas AS p ON p.id=i.pessoa_id LEFT JOIN busp_configuracao AS c ON c.id=1 WHERE i.id=$conta AND ${MARCA}`]}),
  resultado:parse},
 {codigo:'BUSP.PEDIDO.ENVIAR',natureza:'ALTERACAO',exige:'CONTA_INSTITUCIONAL',entidade:'sol_solicitacoes',envio:true,titular:ALUNO,uuids:['id'],entidadeId:d=>d.id,validar:validarEnvioBusp,
  montar:({dados,env})=>{
   const ensaio=emEnsaio(env),caso=dados.caso,textos=caso==='PERDA_EXTRAVIO'?{CPF:formatarCpf(dados.cpf)}:{};
   const obs=textoSeguro(dados.observacoes,1000);if(obs)textos.OBSERVACOES=obs;
   const r=recebimento({tipo:'BUSP',modulo:'busp',estadoPendente:'PENDENTE_ANALISE',estadoConfirmado:caso==='ROUBO_FURTO'?'PENDENTE_ANALISE':'AGUARDANDO_FINANCEIRO',dados:{...dados,divergencia:false,textos},emitirRecibo:false});
   Object.assign(r.params,{caso,ensaio:ensaio?1:0,saudacao:saudacaoBrasilia(new Date().toISOString()),link:linkDoPainel(env),tarefa_fin:crypto.randomUUID(),mensagem_fin:crypto.randomUUID()});
   r.precondicao.push(
    ['cadastro_com_nusp','NUMERO_USP_AUSENTE',`EXISTS (SELECT 1 FROM ace_identidades AS i JOIN pes_pessoas AS p ON p.id=i.pessoa_id WHERE i.id=$conta AND p.numero_usp IS NOT NULL)`],
    ['cadastro_confere','CADASTRO_DIVERGENTE',`EXISTS (SELECT 1 FROM ace_identidades AS i JOIN pes_pessoas AS p ON p.id=i.pessoa_id WHERE i.id=$conta AND p.nome=$nome_informado AND p.numero_usp=$numero_usp_informado)`],
    ['um_pedido_aberto','PEDIDO_EM_ABERTO',`NOT EXISTS (SELECT 1 FROM sol_solicitacoes AS s JOIN busp_pedidos AS b ON b.solicitacao_id=s.id WHERE s.tipo_codigo='BUSP' AND s.solicitante_pessoa_id=${ATOR} AND ${ABERTO})`],
   );
   if(modo(env)!=='P3')r.precondicao.push(['pode_solicitar','CONTA_NAO_ADMITIDA',podeSolicitarSql(modo(env))]);
   r.escritas.push(`INSERT INTO busp_pedidos (solicitacao_id, tipo_codigo, caso, ensaio) SELECT $entidade, 'BUSP', $caso, $ensaio WHERE ${MARCA}`);
   if(caso==='ROUBO_FURTO')anexosNoEnvio(r,dados.anexos);
   r.escritas.push(...emailsDoEnvio(caso,ensaio));
   return r;
  },resultado:async(db,id)=>{const p=await pedidoGravado(db,id);return p?{...p,protocolo_curto:String(id).slice(0,8)}:null}},
 {codigo:'BUSP.PEDIDOS.LISTAR',natureza:'LEITURA',exige:'PERFIL',entidade:'busp_pedidos',escopo:EQUIPE,menu:'gerenciador-busp',
  validar(d){if(d.resumo===true)return Object.keys(d).length===1?null:{motivo:'CAMPO_INVALIDO'};if(!LISTAS[d.lista])return {motivo:'CAMPO_INVALIDO',campo:'lista'};if(d.termo!=null&&(typeof d.termo!=='string'||d.termo.length>100))return {motivo:'CAMPO_INVALIDO',campo:'termo'};if(d.pagina!=null&&(!Number.isInteger(d.pagina)||d.pagina<0||d.pagina>10000))return {motivo:'CAMPO_INVALIDO',campo:'pagina'};return null;},
  montar:({dados})=>({params:{lista:dados.lista??'',termo:(dados.termo??'').trim().toLowerCase(),padrao:'%'+(dados.termo??'').trim().toLowerCase().replace(/[\\%_]/g,x=>'\\'+x)+'%',offset:(dados.pagina??0)*50},escritas:[],leituras:[dados.resumo?`SELECT json_object('analise',(SELECT count(*) FROM sol_solicitacoes WHERE tipo_codigo='BUSP' AND estado_codigo='PENDENTE_ANALISE'),'emissao',(SELECT count(*) FROM sol_solicitacoes WHERE tipo_codigo='BUSP' AND estado_codigo='PENDENTE_EMISSAO'),'financeiro',(SELECT count(*) FROM sol_solicitacoes WHERE tipo_codigo='BUSP' AND estado_codigo='AGUARDANDO_FINANCEIRO'),'sem_aviso',(SELECT count(*) FROM sol_solicitacoes AS s JOIN busp_pedidos AS b ON b.solicitacao_id=s.id WHERE s.estado_codigo='EMITIDO' AND b.aviso_retirada_em IS NULL),'mais_antigo_em',(SELECT min(recebido_em) FROM sol_solicitacoes WHERE tipo_codigo='BUSP' AND estado_codigo='PENDENTE_ANALISE')) AS dados WHERE ${MARCA}`
   :`SELECT json_object('total',(SELECT count(*) FROM sol_solicitacoes AS s JOIN busp_pedidos AS b ON b.solicitacao_id=s.id LEFT JOIN pes_pessoas AS p ON p.id=s.solicitante_pessoa_id WHERE s.tipo_codigo='BUSP' AND ${LISTAS[dados.lista]} AND ($termo='' OR lower(p.nome) LIKE $padrao ESCAPE '\\' OR p.numero_usp=$termo OR lower(substr(s.id,1,8))=$termo)),'pedidos',json((SELECT json_group_array(json_object('id',s.id,'protocolo',substr(s.id,1,8),'nome',coalesce(p.nome,s.nome_informado),'numero_usp',coalesce(p.numero_usp,s.numero_usp_informado),'email',s.email_envio,'caso',b.caso,'estado',s.estado_codigo,'recebido_em',s.recebido_em,'aviso_retirada_em',b.aviso_retirada_em,'versao',s.versao,'selo_psi',${seloPsiSql('s.solicitante_pessoa_id')})) FROM sol_solicitacoes AS s JOIN busp_pedidos AS b ON b.solicitacao_id=s.id LEFT JOIN pes_pessoas AS p ON p.id=s.solicitante_pessoa_id WHERE s.tipo_codigo='BUSP' AND ${LISTAS[dados.lista]} AND ($termo='' OR lower(p.nome) LIKE $padrao ESCAPE '\\' OR p.numero_usp=$termo OR lower(substr(s.id,1,8))=$termo) ORDER BY ${ORDEM[dados.lista]} LIMIT 50 OFFSET $offset))) AS dados WHERE ${MARCA}`]}),
  resultado:parse},
 {codigo:'BUSP.PEDIDO.ABRIR',natureza:'LEITURA',exige:'PERFIL',entidade:'sol_solicitacoes',escopo:EQUIPE,menu:'gerenciador-busp',uuids:['id'],entidadeId:d=>d.id,
  validar:d=>Object.keys(d).some(k=>k!=='id')||!ehUuid(d.id)?{motivo:'CAMPO_INVALIDO',campo:'id'}:null,
  montar:()=>({precondicao:[['pedido','PEDIDO_INEXISTENTE',`EXISTS (SELECT 1 FROM busp_pedidos WHERE solicitacao_id=$entidade)`]],escritas:[],leituras:[`SELECT json_object('id',s.id,'protocolo',substr(s.id,1,8),'nome',coalesce(p.nome,s.nome_informado),'numero_usp',coalesce(p.numero_usp,s.numero_usp_informado),'email',s.email_envio,'caso',b.caso,'estado',s.estado_codigo,'situacao',e.rotulo,'versao',s.versao,'recebido_em',s.recebido_em,'cpf',(SELECT texto FROM sol_textos_restritos WHERE solicitacao_id=s.id AND campo='CPF' ORDER BY revisao DESC LIMIT 1),'observacoes',(SELECT texto FROM sol_textos_restritos WHERE solicitacao_id=s.id AND campo='OBSERVACOES' ORDER BY revisao DESC LIMIT 1),'motivo_cancelamento',b.motivo_cancelamento,'emitido_em',b.emitido_em,'aviso_emissao_em',b.aviso_emissao_em,'aviso_retirada_em',b.aviso_retirada_em,'aviso_reenvios',b.aviso_reenvios,'confirmado_em',b.confirmado_em,'aviso_financeiro',CASE WHEN b.caso<>'PERDA_EXTRAVIO' THEN NULL WHEN EXISTS(SELECT 1 FROM sol_notificacoes AS n JOIN int_mensagens AS m ON m.id=n.mensagem_id WHERE n.solicitacao_id=s.id AND m.assunto LIKE '%Recolhimento e Recibo%') THEN 1 ELSE 0 END,'anexos',json((SELECT json_group_array(json_object('id',d.id,'campo',t.nome,'nome_arquivo',d.nome_arquivo,'estado',d.estado,'formato',d.formato,'tamanho_bytes',d.tamanho_bytes,'recebido_em',d.recebido_em,'drive_arquivo_id',d.drive_arquivo_id,'substituido',EXISTS(SELECT 1 FROM doc_documentos sub WHERE sub.substitui_documento_id=d.id),'troca',d.substitui_documento_id IS NOT NULL)) FROM doc_solicitacao_documentos AS l JOIN doc_documentos AS d ON d.id=l.documento_id JOIN doc_tipos AS t ON t.codigo=d.tipo_codigo WHERE l.solicitacao_id=s.id ORDER BY l.ordem))) AS dados FROM busp_pedidos AS b JOIN sol_solicitacoes AS s ON s.id=b.solicitacao_id JOIN sol_estados AS e ON e.tipo_codigo=s.tipo_codigo AND e.codigo=s.estado_codigo LEFT JOIN pes_pessoas AS p ON p.id=s.solicitante_pessoa_id WHERE s.id=$entidade AND ${MARCA}`]}),
  resultado:parse},
 {codigo:'BUSP.PEDIDO.EMITIR',natureza:'ALTERACAO',exige:'PERFIL',entidade:'sol_solicitacoes',escopo:EQUIPE,menu:'gerenciador-busp',uuids:['id'],entidadeId:d=>d.id,
  validar(d){if(Object.keys(d).some(k=>!['id','versao','avisar'].includes(k))||!ehUuid(d.id)||!Number.isInteger(d.versao)||d.versao<1||typeof d.avisar!=='boolean')return {motivo:'CAMPO_INVALIDO'};return null;},
  montar:({dados})=>{const m=mudancaDeEstado({tipo:'BUSP',de:['PENDENTE_ANALISE','PENDENTE_EMISSAO'],para:'EMITIDO'});m.params={...m.params,versao:dados.versao,avisar:dados.avisar?1:0,saudacao:saudacaoBrasilia(new Date().toISOString()),tarefa:crypto.randomUUID(),mensagem:crypto.randomUUID()};
   m.precondicao.push(['par_caso','ESTADO_NAO_PERMITE',`EXISTS (SELECT 1 FROM busp_pedidos AS b JOIN sol_solicitacoes AS s ON s.id=b.solicitacao_id WHERE s.id=$entidade AND ((b.caso='ROUBO_FURTO' AND s.estado_codigo='PENDENTE_ANALISE') OR (b.caso='PERDA_EXTRAVIO' AND s.estado_codigo='PENDENTE_EMISSAO')))`]);
   m.escritas.push(`UPDATE busp_pedidos SET emitido_em=${INSTANTE}, emitido_por_pessoa_id=${ATOR}, aviso_emissao_em=CASE WHEN $avisar=1 THEN ${INSTANTE} ELSE NULL END WHERE solicitacao_id=$entidade AND ${MARCA}`);
   m.escritas.push(...filaEmail({tarefa:'$tarefa',mensagem:'$mensagem',finalidade:'AVISO',assunto:`'2ª via BUSP — Emissão concluída'`,corpo:`$saudacao || ', ' || ${PRIMEIRO} || '.' || char(10) || char(10) || 'Informamos que seu Bilhete Único USP - BUSP foi emitido com sucesso e você receberá um aviso assim que ele estiver disponível na Unidade para ser retirado.' || char(10) || char(10) || 'Atenciosamente,' || char(10) || 'Equipe do Serviço de Graduação.'`,destinatario:`SELECT email_envio AS endereco, solicitante_pessoa_id AS pessoa_id FROM sol_solicitacoes WHERE id=$entidade`,responder:`'gradip@usp.br'`,condicao:'$avisar=1'}));
   return m;},resultado:pedidoGravado},
 {codigo:'BUSP.PEDIDO.CANCELAR',natureza:'ALTERACAO',exige:'PERFIL',entidade:'sol_solicitacoes',escopo:EQUIPE,menu:'gerenciador-busp',uuids:['id'],entidadeId:d=>d.id,
  validar(d){if(Object.keys(d).some(k=>!['id','versao','motivo','avisar'].includes(k))||!ehUuid(d.id)||!Number.isInteger(d.versao)||d.versao<1||(d.avisar!==undefined&&typeof d.avisar!=='boolean')||!textoSeguro(d.motivo,1000))return {motivo:'CAMPO_INVALIDO',campo:'motivo'};return null;},
  montar:({dados})=>{const m=mudancaDeEstado({tipo:'BUSP',de:['PENDENTE_ANALISE','AGUARDANDO_FINANCEIRO','PENDENTE_EMISSAO'],para:'CANCELADO'});const motivo=textoSeguro(dados.motivo,1000);m.params={...m.params,versao:dados.versao,motivo,avisar:dados.avisar?1:0,saudacao:saudacaoBrasilia(new Date().toISOString()),tarefa:crypto.randomUUID(),mensagem:crypto.randomUUID()};m.escritas.push(alteracao({tabela:'busp_pedidos',registro:'$entidade',campo:'motivo_cancelamento',novo:'$motivo',de:'busp_pedidos',condicao:'solicitacao_id=$entidade'}),`UPDATE busp_pedidos SET cancelado_em=${INSTANTE}, cancelado_por_pessoa_id=${ATOR}, motivo_cancelamento=$motivo WHERE solicitacao_id=$entidade AND ${MARCA}`,
    ...filaEmail({tarefa:'$tarefa',mensagem:'$mensagem',finalidade:'AVISO',assunto:`'2ª via BUSP — Pedido não atendido'`,corpo:`$saudacao || ', ' || ${PRIMEIRO} || '.' || char(10) || char(10) || 'Seu pedido de 2ª via do BUSP foi encerrado sem emissão.' || char(10) || 'Motivo: ' || $motivo || char(10) || 'Protocolo: ' || ${PROTO} || char(10) || char(10) || 'Se precisar, você pode enviar um novo pedido pelo portal ou responder a este e-mail.' || char(10) || char(10) || 'Atenciosamente,' || char(10) || 'Equipe do Serviço de Graduação.'`,destinatario:`SELECT email_envio AS endereco, solicitante_pessoa_id AS pessoa_id FROM sol_solicitacoes WHERE id=$entidade`,responder:`'gradip@usp.br'`,condicao:`$avisar=1 AND EXISTS (SELECT 1 FROM busp_pedidos WHERE solicitacao_id=$entidade AND ensaio=0)`}));return m;},resultado:pedidoGravado},
 {codigo:'BUSP.ALUNO.CANCELAR',natureza:'ALTERACAO',exige:'CONTA_INSTITUCIONAL',entidade:'sol_solicitacoes',titular:`${ALUNO} AND EXISTS (SELECT 1 FROM sol_solicitacoes AS s JOIN ace_identidades AS i ON i.id=$conta WHERE s.id=$entidade AND s.tipo_codigo='BUSP' AND s.solicitante_pessoa_id=i.pessoa_id)`,uuids:['id'],entidadeId:d=>d.id,
  validar(d){if(!d||Object.keys(d).some(k=>!['id','versao','declaracao'].includes(k))||!ehUuid(d.id)||!Number.isInteger(d.versao)||d.versao<1||(d.declaracao!==undefined&&typeof d.declaracao!=='boolean'))return {motivo:'CAMPO_INVALIDO'};return null;},
  montar:({dados,env})=>{const m=mudancaDeEstado({tipo:'BUSP',de:['PENDENTE_ANALISE','AGUARDANDO_FINANCEIRO'],para:'CANCELADO'});
   m.params={...m.params,versao:dados.versao,declaracao:dados.declaracao?1:0,link:linkDoPainel(env),saudacao:saudacaoBrasilia(new Date().toISOString()),tarefa:crypto.randomUUID(),mensagem:crypto.randomUUID()};
   m.precondicao.push(
    ['janela','ESTADO_NAO_PERMITE',`EXISTS (SELECT 1 FROM busp_pedidos AS b JOIN sol_solicitacoes AS s ON s.id=b.solicitacao_id WHERE s.id=$entidade AND ((b.caso='ROUBO_FURTO' AND s.estado_codigo='PENDENTE_ANALISE') OR (b.caso='PERDA_EXTRAVIO' AND s.estado_codigo='AGUARDANDO_FINANCEIRO')))`],
    ['declaracao','DECLARACAO_AUSENTE',`($declaracao=1 OR NOT EXISTS (SELECT 1 FROM busp_pedidos WHERE solicitacao_id=$entidade AND caso='PERDA_EXTRAVIO'))`],
   );
   m.escritas.push(`UPDATE busp_pedidos SET cancelado_em=${INSTANTE}, cancelado_por_pessoa_id=${ATOR}, motivo_cancelamento=CASE WHEN caso='PERDA_EXTRAVIO' THEN 'O aluno declarou que não realizou o pagamento (Pix).' ELSE 'Cancelado pelo aluno durante a análise.' END WHERE solicitacao_id=$entidade AND ${MARCA}`);
   m.escritas.push(...filaEmail({tarefa:'$tarefa',mensagem:'$mensagem',finalidade:'AVISO',assunto:`'2ª via BUSP — pedido cancelado pelo aluno'`,corpo:`'Pedido cancelado pelo aluno — não gerar / desconsiderar o QR Code.' || char(10) || 'Nome: ' || ${NOME_PESSOA} || char(10) || 'N.USP: ' || (SELECT numero_usp FROM pes_pessoas WHERE id=(SELECT solicitante_pessoa_id FROM sol_solicitacoes WHERE id=$entidade)) || char(10) || 'Protocolo: ' || ${PROTO} || ${LINHA_PAINEL}`,responder:RESPOSTA_DO_FINANCEIRO,destinatario:`SELECT email_financeiro AS endereco, NULL AS pessoa_id FROM busp_configuracao WHERE id=1 AND email_financeiro IS NOT NULL`,condicao:`EXISTS (SELECT 1 FROM busp_pedidos AS b JOIN busp_configuracao AS c ON c.id=1 WHERE b.solicitacao_id=$entidade AND b.caso='PERDA_EXTRAVIO' AND c.email_financeiro IS NOT NULL)`}));
   return m;},resultado:pedidoGravado},
 {codigo:'BUSP.PEDIDO.AVISAR',natureza:'ALTERACAO',exige:'PERFIL',entidade:'sol_solicitacoes',escopo:EQUIPE,menu:'gerenciador-busp',uuids:['id'],entidadeId:d=>d.id,
  validar(d){if(Object.keys(d).some(k=>!['id','versao','reenviar'].includes(k))||!ehUuid(d.id)||!Number.isInteger(d.versao)||d.versao<1||typeof d.reenviar!=='boolean')return {motivo:'CAMPO_INVALIDO'};return null;},
  montar:({dados})=>({params:{versao:dados.versao,reenviar:dados.reenviar?1:0,saudacao:saudacaoBrasilia(new Date().toISOString()),tarefa:crypto.randomUUID(),mensagem:crypto.randomUUID()},
   precondicao:[['pedido_na_versao','VERSAO_SUPERADA',`EXISTS (SELECT 1 FROM sol_solicitacoes WHERE id=$entidade AND tipo_codigo='BUSP' AND versao=$versao)`],['emitido','ESTADO_NAO_PERMITE',`EXISTS (SELECT 1 FROM sol_solicitacoes WHERE id=$entidade AND estado_codigo='EMITIDO')`],['reenvio','REENVIO_NECESSARIO',`($reenviar=1 OR EXISTS (SELECT 1 FROM busp_pedidos WHERE solicitacao_id=$entidade AND aviso_retirada_em IS NULL))`],['tem_email','SEM_EMAIL',`EXISTS (SELECT 1 FROM sol_solicitacoes WHERE id=$entidade AND length(email_envio)>5)`]],
   escritas:[alteracao({tabela:'busp_pedidos',registro:'$entidade',campo:'aviso_retirada_em',anterior:'aviso_retirada_em',novo:INSTANTE,de:'busp_pedidos',condicao:'solicitacao_id=$entidade'}),`UPDATE busp_pedidos SET aviso_retirada_em=${INSTANTE}, aviso_retirada_por_pessoa_id=${ATOR}, aviso_reenvios=aviso_reenvios+CASE WHEN aviso_retirada_em IS NULL THEN 0 ELSE 1 END WHERE solicitacao_id=$entidade AND ${MARCA}`,...avancarVersaoDoPedido(),...filaEmail({tarefa:'$tarefa',mensagem:'$mensagem',finalidade:'AVISO',assunto:`'2ª via BUSP — Disponível para retirada'`,corpo:`$saudacao || ', ' || ${PRIMEIRO} || '.' || char(10) || char(10) || 'Informamos que seu BUSP já se encontra disponível na Unidade para retirada.' || char(10) || char(10) || 'Atenciosamente,' || char(10) || 'Equipe do Serviço de Graduação.'`,destinatario:`SELECT email_envio AS endereco, solicitante_pessoa_id AS pessoa_id FROM sol_solicitacoes WHERE id=$entidade`,responder:`'gradip@usp.br'`})]}),
  resultado:pedidoGravado},
 {codigo:'BUSP.PAINEL.RESUMO',natureza:'LEITURA',exige:'PERFIL',entidade:'busp_pedidos',escopo:EQUIPE,menu:'gerenciador-busp',entidadeId:()=>null,
  validar:d=>Object.keys(d).length?{motivo:'CAMPO_INVALIDO'}:null,
  montar:()=>({escritas:[],leituras:[`SELECT json_object('analise',(SELECT count(*) FROM sol_solicitacoes WHERE tipo_codigo='BUSP' AND estado_codigo='PENDENTE_ANALISE'),'emissao',(SELECT count(*) FROM sol_solicitacoes WHERE tipo_codigo='BUSP' AND estado_codigo='PENDENTE_EMISSAO'),'financeiro',(SELECT count(*) FROM sol_solicitacoes WHERE tipo_codigo='BUSP' AND estado_codigo='AGUARDANDO_FINANCEIRO'),'sem_aviso',(SELECT count(*) FROM sol_solicitacoes AS s JOIN busp_pedidos AS b ON b.solicitacao_id=s.id WHERE s.estado_codigo='EMITIDO' AND b.aviso_retirada_em IS NULL)) AS dados WHERE ${MARCA}`]}),
  resultado:parse},
 {codigo:'BUSP.CONFIGURACAO.CONSULTAR',natureza:'LEITURA',exige:'PERFIL',entidade:'busp_configuracao',escopo:EQUIPE,menu:'gerenciador-busp',entidadeId:()=>null,
  validar:d=>Object.keys(d).length?{motivo:'CAMPO_INVALIDO'}:null,
  montar:()=>({escritas:[],leituras:[`SELECT json_object('email_financeiro',email_financeiro,'taxa',taxa_texto,'local',local_texto,'horario',horario_texto,'prazo',prazo_texto,'dica',dica_catraca_texto,'versao',versao) AS dados FROM busp_configuracao WHERE id=1 AND ${MARCA}`]}),
  resultado:parse},
 {codigo:'BUSP.CONFIGURACAO.SALVAR',natureza:'ALTERACAO',exige:'PERFIL',entidade:'busp_configuracao',escopo:EQUIPE,menu:'gerenciador-busp',entidadeId:()=>1,
  validar(d){if(Object.keys(d).some(k=>!['versao','email_financeiro','taxa','local','horario','prazo','dica'].includes(k))||!Number.isInteger(d.versao)||d.versao<1)return {motivo:'CAMPO_INVALIDO'};for(const [k,n] of [['taxa',200],['local',300],['horario',200],['prazo',200],['dica',500]])if(d[k]!=null&&d[k]!==''&&textoSeguro(d[k],n)===null)return {motivo:'CAMPO_INVALIDO',campo:k};if(d.email_financeiro!=null&&d.email_financeiro!==''&&(typeof d.email_financeiro!=='string'||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email_financeiro)||d.email_financeiro.length>254))return {motivo:'EMAIL_INVALIDO',campo:'email_financeiro'};return null;},
  montar:({dados})=>({params:{versao:dados.versao,email:dados.email_financeiro?.trim().toLowerCase()||null,taxa:textoSeguro(dados.taxa,200)||null,local:textoSeguro(dados.local,300)||null,horario:textoSeguro(dados.horario,200)||null,prazo:textoSeguro(dados.prazo,200)||null,dica:textoSeguro(dados.dica,500)||null},
   precondicao:[['versao','VERSAO_SUPERADA','EXISTS (SELECT 1 FROM busp_configuracao WHERE id=1 AND versao=$versao)']],
   escritas:[`UPDATE busp_configuracao SET email_financeiro=$email, taxa_texto=$taxa, local_texto=$local, horario_texto=$horario, prazo_texto=$prazo, dica_catraca_texto=$dica, versao=versao+1, atualizada_em=${INSTANTE}, atualizada_por_pessoa_id=${ATOR} WHERE id=1 AND ${MARCA}`],
   leituras:[`SELECT json_object('email_financeiro',email_financeiro,'taxa',taxa_texto,'local',local_texto,'horario',horario_texto,'prazo',prazo_texto,'dica',dica_catraca_texto,'versao',versao) AS dados FROM busp_configuracao WHERE id=1 AND ${MARCA}`]}),
  resultado:parse},
 {codigo:'BUSP.FINANCEIRO.LISTAR',natureza:'LEITURA',exige:'PERFIL',entidade:'busp_pedidos',escopo:EQUIPE,menu:'painel-financeiro',
  validar(d){if(d.aba!=null&&!['pendentes','processados'].includes(d.aba))return {motivo:'CAMPO_INVALIDO',campo:'aba'};return null;},
  montar:({dados})=>({params:{aba:dados.aba??'pendentes'},escritas:[],leituras:[`SELECT json_object('aba',$aba,'total',(SELECT count(*) FROM sol_solicitacoes AS s JOIN busp_pedidos AS b ON b.solicitacao_id=s.id WHERE b.caso='PERDA_EXTRAVIO' AND (($aba='pendentes' AND (s.estado_codigo='AGUARDANDO_FINANCEIRO' OR (s.estado_codigo='CANCELADO' AND b.cancelado_por_pessoa_id=s.solicitante_pessoa_id AND b.confirmado_em IS NULL))) OR ($aba='processados' AND b.confirmado_em IS NOT NULL))),'pedidos',json((SELECT json_group_array(json_object('id',s.id,'protocolo',substr(s.id,1,8),'nome',coalesce(p.nome,s.nome_informado),'numero_usp',coalesce(p.numero_usp,s.numero_usp_informado),'estado',s.estado_codigo,'cancelado_pelo_aluno',CASE WHEN s.estado_codigo='CANCELADO' AND b.cancelado_por_pessoa_id=s.solicitante_pessoa_id THEN 1 ELSE 0 END,'recebido_em',s.recebido_em,'confirmado_em',b.confirmado_em,'versao',s.versao)) FROM sol_solicitacoes AS s JOIN busp_pedidos AS b ON b.solicitacao_id=s.id LEFT JOIN pes_pessoas AS p ON p.id=s.solicitante_pessoa_id WHERE b.caso='PERDA_EXTRAVIO' AND (($aba='pendentes' AND (s.estado_codigo='AGUARDANDO_FINANCEIRO' OR (s.estado_codigo='CANCELADO' AND b.cancelado_por_pessoa_id=s.solicitante_pessoa_id AND b.confirmado_em IS NULL))) OR ($aba='processados' AND b.confirmado_em IS NOT NULL)) ORDER BY CASE WHEN $aba='pendentes' THEN s.recebido_em ELSE b.confirmado_em END ${dados.aba==='processados'?'DESC':'ASC'}, s.id LIMIT 50))) AS dados WHERE ${MARCA}`]}),
  resultado:parse},
 {codigo:'BUSP.FINANCEIRO.ABRIR',natureza:'LEITURA',exige:'PERFIL',entidade:'sol_solicitacoes',escopo:EQUIPE,menu:'painel-financeiro',uuids:['id'],entidadeId:d=>d.id,
  validar:d=>Object.keys(d).some(k=>k!=='id')||!ehUuid(d.id)?{motivo:'CAMPO_INVALIDO',campo:'id'}:null,
  montar:()=>({precondicao:[['perda','PEDIDO_INEXISTENTE',`EXISTS (SELECT 1 FROM busp_pedidos WHERE solicitacao_id=$entidade AND caso='PERDA_EXTRAVIO')`]],escritas:[],leituras:[`SELECT json_object('id',s.id,'protocolo',substr(s.id,1,8),'nome',coalesce(p.nome,s.nome_informado),'numero_usp',coalesce(p.numero_usp,s.numero_usp_informado),'email',s.email_envio,'estado',s.estado_codigo,'cancelado_pelo_aluno',CASE WHEN s.estado_codigo='CANCELADO' AND b.cancelado_por_pessoa_id=s.solicitante_pessoa_id THEN 1 ELSE 0 END,'versao',s.versao,'recebido_em',s.recebido_em,'confirmado_em',b.confirmado_em,'cpf',(SELECT texto FROM sol_textos_restritos WHERE solicitacao_id=s.id AND campo='CPF' ORDER BY revisao DESC LIMIT 1),'observacoes',(SELECT texto FROM sol_textos_restritos WHERE solicitacao_id=s.id AND campo='OBSERVACOES' ORDER BY revisao DESC LIMIT 1),'anexos',json((SELECT json_group_array(json_object('id',d.id,'campo',t.nome,'nome_arquivo',d.nome_arquivo,'estado',d.estado,'formato',d.formato,'drive_arquivo_id',d.drive_arquivo_id)) FROM doc_solicitacao_documentos AS l JOIN doc_documentos AS d ON d.id=l.documento_id JOIN doc_tipos AS t ON t.codigo=d.tipo_codigo WHERE l.solicitacao_id=s.id AND d.tipo_codigo IN ('BUSP_RECIBO','BUSP_RECOLHIMENTO') ORDER BY l.ordem))) AS dados FROM busp_pedidos AS b JOIN sol_solicitacoes AS s ON s.id=b.solicitacao_id LEFT JOIN pes_pessoas AS p ON p.id=s.solicitante_pessoa_id WHERE s.id=$entidade AND ${MARCA}`]}),
  resultado:parse},
 {codigo:'BUSP.FINANCEIRO.CONFIRMAR',natureza:'ALTERACAO',exige:'PERFIL',entidade:'sol_solicitacoes',escopo:EQUIPE,menu:'painel-financeiro',uuids:['id'],entidadeId:d=>d.id,
  validar(d){if(Object.keys(d).some(k=>!['id','versao','recibo','recolhimento'].includes(k))||!ehUuid(d.id)||!Number.isInteger(d.versao)||d.versao<1)return {motivo:'CAMPO_INVALIDO'};const a=validarAnexos([d.recibo,d.recolhimento],{BUSP_RECIBO:{obrigatorio:true,maximo:1},BUSP_RECOLHIMENTO:{obrigatorio:true,maximo:1}});return a;},
  montar:async({dados})=>{const m=mudancaDeEstado({tipo:'BUSP',de:['AGUARDANDO_FINANCEIRO','CANCELADO'],para:'PENDENTE_EMISSAO'});const recibo=await bilheteDe(dados.recibo,'Recibo'),rec=await bilheteDe(dados.recolhimento,'Recolhimento');
   m.params={...m.params,...recibo.params,...rec.params,versao:dados.versao,saudacao:saudacaoBrasilia(new Date().toISOString()),tarefa:crypto.randomUUID(),mensagem:crypto.randomUUID()};
   m.precondicao.push(['perda','ESTADO_NAO_PERMITE',`EXISTS (SELECT 1 FROM busp_pedidos AS b JOIN sol_solicitacoes AS s ON s.id=b.solicitacao_id WHERE s.id=$entidade AND b.caso='PERDA_EXTRAVIO' AND (s.estado_codigo='AGUARDANDO_FINANCEIRO' OR (s.estado_codigo='CANCELADO' AND b.cancelado_por_pessoa_id=s.solicitante_pessoa_id)))`],...recibo.pre,...rec.pre);
   m.escritas.push(...recibo.sql,...rec.sql,`UPDATE busp_pedidos SET confirmado_em=${INSTANTE}, confirmado_por_pessoa_id=${ATOR} WHERE solicitacao_id=$entidade AND ${MARCA}`,...filaEmail({tarefa:'$tarefa',mensagem:'$mensagem',finalidade:'AVISO',assunto:`'2ª via BUSP — Recolhimento confirmado'`,corpo:`$saudacao || ', ' || ${PRIMEIRO} || '.' || char(10) || char(10) || 'Informamos que o Serviço Técnico de Apoio Financeiro já fez o recolhimento da sua taxa do BUSP. O andamento do seu pedido agora é:' || char(10) || char(10) || '- Em emissão pelo Serviço de Graduação' || char(10) || char(10) || 'O recibo e o recolhimento ficam registrados no seu pedido.' || char(10) || char(10) || 'Atenciosamente,' || char(10) || 'Equipe do Serviço de Graduação.'`,destinatario:`SELECT email_envio AS endereco, solicitante_pessoa_id AS pessoa_id FROM sol_solicitacoes WHERE id=$entidade`,responder:`'gradip@usp.br'`}));
   m.devolver={bilhetes:{recibo:recibo.token,recolhimento:rec.token}};return m;},
  resultado:pedidoGravado},
];
// A equipe abre o anexo dentro do portal (08/12/2026): a prévia do Drive num
// iframe pedia login do Google (o navegador barra o cookie do Drive dentro do
// portal). Agora é como no Licita e na Colação: bilhete de leitura, o
// adaptador lê no Drive e a página confere o SHA-256 antes de mostrar.
// A Contabilidade só abre anexos de perda ou extravio (DOC-R09).
const abrirAnexo=(codigo,menu,extra='')=>({codigo,natureza:'LEITURA',exige:'PERFIL',entidade:'sol_solicitacoes',escopo:EQUIPE,menu,uuids:['id','documento_id'],entidadeId:d=>d.id,
 validar:d=>!d||!ehUuid(d.id)||!ehUuid(d.documento_id)||Object.keys(d).some(k=>!['id','documento_id'].includes(k))?{motivo:'CAMPO_INVALIDO'}:null,
 montar:async({dados:d})=>{const r=await emitirLeitura('$doc',codigo);return {...r,params:{...r.params,doc:d.documento_id},
  precondicao:[['documento_do_pedido','DOCUMENTO_INDISPONIVEL',`EXISTS(SELECT 1 FROM doc_solicitacao_documentos AS l JOIN doc_documentos AS d ON d.id=l.documento_id JOIN busp_pedidos AS b ON b.solicitacao_id=l.solicitacao_id WHERE l.solicitacao_id=$entidade AND d.id=$doc AND d.estado='NO_DRIVE'${extra})`]],
  leituras:[`SELECT json_object('documento_id',id,'versao',versao,'sha256',sha256,'formato',formato,'nome_arquivo',nome_arquivo,'tamanho_bytes',tamanho_bytes) dados FROM doc_documentos WHERE id=$doc AND ${MARCA}`]};},
 resultado:parse});
operacoes.push(abrirAnexo('BUSP.DOCUMENTO.ABRIR','gerenciador-busp'),abrirAnexo('BUSP.FINANCEIRO.DOCUMENTO_ABRIR','painel-financeiro'," AND b.caso='PERDA_EXTRAVIO'"));

async function bilheteDe(arquivo,rotulo){
 const token=novoBilhete(),prefixo=rotulo==='Recibo'?'recibo':'recolhimento';
 return {token,params:{[prefixo]:arquivo.id,[prefixo+'_tipo']:arquivo.tipo_codigo,[prefixo+'_formato']:arquivo.formato,[prefixo+'_tamanho']:arquivo.tamanho_bytes,[prefixo+'_sha']:arquivo.sha256,[prefixo+'_ext']:arquivo.formato==='JPEG'?'jpg':arquivo.formato.toLowerCase(),[prefixo+'_bilhete']:crypto.randomUUID(),[prefixo+'_hash']:await resumoDoBilhete(token)},
  pre:[[prefixo+'_novo','DOCUMENTO_EXISTENTE',`NOT EXISTS (SELECT 1 FROM doc_documentos WHERE id=$${prefixo})`],[prefixo+'_tipo','FORMATO_NAO_ACEITO_PELO_TIPO',`EXISTS (SELECT 1 FROM doc_tipo_formatos WHERE tipo_codigo=$${prefixo}_tipo AND formato_codigo=$${prefixo}_formato)`]],
  sql:anexoDaEquipe({prefixo,rotulo,ordem:rotulo==='Recibo'?1:2})};
}
