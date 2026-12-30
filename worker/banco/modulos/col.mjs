// B7: recebimento e correções da Colação. Protocolo, identidade, auditoria
// e autorização são os do núcleo. Conferência e emissão pertencem a dip.
import {MARCA,INSTANTE,ATOR,IMPRESSAO} from '../unidade.mjs';
import {todas} from '../d1.mjs';
import {impressao} from '../impressao.mjs';
import {ehUuid} from '../uuid.mjs';
import {nivelMenuSql} from '../portal-politica.mjs';
import {chamados1bLigada,VIRADA_EM_VIGOR,visivelSql} from './ate/alcance.mjs';
import {REFERENCIA_COLACAO as REFERENCIA,recebimentoColacaoAberto,janelaDaColacao} from '../col-calendario.mjs';
import {podeProtocolarCol,ensaioCol} from '../col-modo.mjs';
import {recebimento,registrarCorrecao,ingressoDeclarado,registrarTextoDaVersao} from './sol.mjs';
import {podeAlterarColacao,anexoDoAlunoColacaoSql} from '../col-titularidade.mjs';
import {validarAnexos,anexosNoEnvio} from './doc.mjs';
import {validarDadosColacao,dadosNormalizados,CAMPOS_COLACAO} from '../../../shared/colacao.mjs';
import {emitirLeitura} from './doc/doc-leitura.mjs';
import {reacoesDe} from '../catalogo.mjs';
import {dadosDoPeriodoColacao} from '../../../shared/colacao-recebimento.mjs';
import {operacoesConfiguracaoColacao} from './col/col-configuracao.mjs';

export const MODULO='col';
const EQUIPE="EXISTS(SELECT 1 FROM ace_sessoes WHERE id=$sessao AND portal='EQUIPE')";
const parse=(_db,_id,l)=>l?.[0]?JSON.parse(l[0].dados):null;
const encaminhamentoAtual=(pedido,campo)=>`(SELECT ${campo} FROM dip_encaminhamentos WHERE solicitacao_id=${pedido} AND versao=(SELECT versao_conteudo_atual FROM col_pedidos WHERE solicitacao_id=${pedido}) ORDER BY id DESC LIMIT 1)`;
const documentoDaPessoa=id=>`EXISTS(SELECT 1 FROM doc_documentos WHERE id=${id} AND pessoa_id=${ATOR} AND ${ATOR} IS NOT NULL AND estado='NO_DRIVE')`;
const HABS="SELECT h.id,h.codigo_jupiter FROM ins_habilitacoes h JOIN ins_cursos c ON c.id=h.curso_id WHERE c.codigo_jupiter='47012' AND h.ativa=1";
const habId=c=>`(SELECT id FROM (${HABS}) WHERE codigo_jupiter=${c})`;
const conteudoVersao=(s,v)=>`(SELECT json_object('nome_informado',nome_informado,'numero_usp_informado',numero_usp_informado,'ingresso_ano_informado',ingresso_ano_informado,'rg_numero',rg_numero,'telefone_celular',telefone_celular,'email_alternativo',email_alternativo,'por_procuracao',por_procuracao,'procurador_nome',procurador_nome,'procurador_documento',procurador_documento,'colacao_antecipada',colacao_antecipada,'permanecera_matriculado',permanecera_matriculado,
 'observacoes',coalesce(observacoes,''),'divergencia',divergencia,'divergencia_apontada',coalesce((SELECT texto FROM sol_textos_restritos WHERE solicitacao_id=${s} AND campo='DIVERGENCIA_APONTADA' AND revisao=${v}),''),
 'habilitacoes',json((SELECT json_group_array(json_object('codigo',h.codigo_jupiter,'situacao',x.situacao_declarada,'ano',x.ano_conclusao)) FROM col_versao_habilitacoes x JOIN ins_habilitacoes h ON h.id=x.habilitacao_id WHERE x.solicitacao_id=${s} AND x.versao=${v}))) FROM col_versoes WHERE solicitacao_id=${s} AND versao=${v})`;
export const documentosDaVersao=(s,v,equipe=false)=>`json((SELECT json_group_array(json_object('id',d.id,'tipo_codigo',d.tipo_codigo,'campo',t.nome,'nome_arquivo',d.nome_arquivo,'formato',d.formato,'tamanho_bytes',d.tamanho_bytes,'sha256',d.sha256,'estado',d.estado,'origem',c.origem,'conferido',d.conferido_em IS NOT NULL${equipe?",'drive_arquivo_id',d.drive_arquivo_id":''}))
 FROM col_documentos c JOIN doc_documentos d ON d.id=c.documento_id JOIN doc_tipos t ON t.codigo=d.tipo_codigo WHERE c.solicitacao_id=${s} AND c.versao=${v}${equipe?'':` AND ${anexoDoAlunoColacaoSql()}`}))`;
const retornoPedido=(s,equipe=false)=>`(SELECT json_object('id',s.id,'protocolo',s.protocolo,'recebido_em',s.recebido_em,'periodo',c.colacao_periodo_id,'ensaio',c.ensaio,'estado',s.estado_codigo,'situacao',e.rotulo_publico,'versao',s.versao,'versao_conteudo',c.versao_conteudo_atual,'identificacao',s.identificacao_estado,'conferencia_iniciada',c.conferencia_iniciada_em IS NOT NULL,
 'encaminhamento',${encaminhamentoAtual('s.id','resultado')},'motivo_encaminhamento',${encaminhamentoAtual('s.id','motivo_codigo')},
 'dados',json(${conteudoVersao('s.id','c.versao_conteudo_atual')}),'anexos',${documentosDaVersao('s.id','c.versao_conteudo_atual',equipe)},
 'processo_id',(SELECT id FROM dip_processos WHERE solicitacao_id=s.id AND cancelado_em IS NULL),
 'motivo_rejeicao',(SELECT motivo FROM sol_decisoes_identificacao WHERE solicitacao_id=s.id AND decisao='REJEITADA' ORDER BY decidida_em DESC LIMIT 1))
 FROM sol_solicitacoes s JOIN col_pedidos c ON c.solicitacao_id=s.id JOIN sol_estados e ON e.tipo_codigo=s.tipo_codigo AND e.codigo=s.estado_codigo WHERE s.id=${s})`;

// A reação roda depois do recebimento (DP-19). Relê também o resultado da
// versão atual, sem chamar de aplicada uma correção apenas protocolada.
async function pedidoColacaoGravado(db,id){return (await todas(db,`SELECT s.id,s.tipo_codigo,s.protocolo,s.identificacao_estado,s.estado_codigo,s.recebido_em,s.janela_id,s.versao,c.versao_conteudo_atual AS versao_conteudo,
 ${encaminhamentoAtual('s.id','resultado')} AS encaminhamento,${encaminhamentoAtual('s.id','motivo_codigo')} AS motivo_encaminhamento
 FROM sol_solicitacoes s JOIN col_pedidos c ON c.solicitacao_id=s.id WHERE s.id=$id`,{id})).linhas[0]??null;}

function validarEnvio(d,corrigir=false){
 const campos=['id','chave_envio','periodo','dados','anexos','reutilizados',...(corrigir?['versao']:[])];
 const extra=Object.keys(d).find(k=>!campos.includes(k));if(extra)return {motivo:'CAMPO_INVALIDO',campo:extra};
 if(!ehUuid(d.id)||typeof d.chave_envio!=='string'||d.chave_envio.length<8||d.chave_envio.length>64||!/^\d{4}[12]$/.test(d.periodo??''))return {motivo:'CAMPO_INVALIDO'};
 if(corrigir&&(!Number.isInteger(d.versao)||d.versao<1))return {motivo:'CAMPO_INVALIDO',campo:'versao'};
 const err=validarDadosColacao(dadosDoPeriodoColacao(d.dados,d.periodo));if(err)return err;
 const an=validarAnexos(d.anexos,CAMPOS_COLACAO);if(an)return an;
 if((d.anexos??[]).length>5)return {motivo:'ARQUIVOS_DEMAIS',campo:'anexos'};
 if(!Array.isArray(d.reutilizados)||d.reutilizados.length>7||d.reutilizados.some(x=>!x||Object.keys(x).some(k=>!['documento_id','tipo_codigo'].includes(k))||!ehUuid(x.documento_id)||!Object.hasOwn(CAMPOS_COLACAO,x.tipo_codigo)))return {motivo:'CAMPO_INVALIDO',campo:'reutilizados'};
 const ids=[...(d.anexos??[]).map(a=>a.id),...d.reutilizados.map(x=>x.documento_id)];if(new Set(ids).size!==ids.length)return {motivo:'DOCUMENTO_REPETIDO'};
 const tipos=[...(d.anexos??[]).map(a=>a.tipo_codigo),...d.reutilizados.map(x=>x.tipo_codigo)];
 for(const t of ['RG','CERTIDAO'])if(!tipos.includes(t))return {motivo:'ANEXO_OBRIGATORIO',campo:t};
 for(const [t,c] of Object.entries(CAMPOS_COLACAO))if(tipos.filter(x=>x===t).length>c.maximo)return {motivo:'ARQUIVOS_DEMAIS',campo:t};
 return null;
}

async function montarEnvio(ctx,corrigir){
 const {dados:d,env,db,p,extras}=ctx;
 const v=dadosNormalizados(dadosDoPeriodoColacao(d.dados,d.periodo));
 const pessoa=(await todas(db,"SELECT p.id,p.nome,p.numero_usp,EXISTS(SELECT 1 FROM pes_vinculos WHERE pessoa_id=p.id AND tipo_codigo='ALUNO' AND encerrado_em IS NULL) aluno FROM pes_pessoas p JOIN ace_identidades i ON i.pessoa_id=p.id WHERE i.id=$c",{c:p.conta})).linhas[0];
 // Divergência nunca confirma identidade pelo número digitado.
 const divergencia=v.divergencia||!!(pessoa&&(!pessoa.aluno||pessoa.numero_usp!==v.numero_usp_informado));
 const base=recebimento({tipo:'COL',modulo:'col',estadoPendente:'AGUARDANDO_IDENTIFICACAO',emitirRecibo:!ensaioCol(env),dados:{chave_envio:d.chave_envio,periodo:d.periodo,nome_informado:v.nome_informado,numero_usp_informado:v.numero_usp_informado,divergencia,textos:v.observacoes?{OBSERVACOES:v.observacoes}:{}}});
 if(corrigir){base.escritas=registrarCorrecao();base.precondicao=[];}
 const reutilizados=(await todas(db,'SELECT id,sha256 FROM doc_documentos WHERE id IN(SELECT value FROM json_each($ids))',{ids:JSON.stringify(d.reutilizados.map(x=>x.documento_id))})).linhas;
 const refs=[...(d.anexos??[]).map(a=>({tipo:a.tipo_codigo,sha:a.sha256})),...d.reutilizados.map(x=>({tipo:x.tipo_codigo,sha:reutilizados.find(a=>a.id===x.documento_id)?.sha256??x.documento_id}))].sort((a,b)=>(a.tipo+a.sha).localeCompare(b.tipo+b.sha));
 const hash=await impressao(env.IMPRESSAO_CHAVE,'COL.CONTEUDO',{dados:v,documentos:refs});
 Object.assign(base.params,{ensaio:ensaioCol(env)?1:0,chave:d.chave_envio,periodo:d.periodo,versao:d.versao??0,conteudo_hash:hash,declaracoes:JSON.stringify(v),reutilizados:JSON.stringify(d.reutilizados),ingresso:v.ingresso_ano_informado,nome_informado:v.nome_informado,numero_usp_informado:v.numero_usp_informado,observacoes:v.observacoes,divergencia_apontada:v.divergencia_apontada??''});
 base.precondicao.push(
  ['pode_protocolar','COL_ENSAIO_RESTRITO',podeProtocolarCol(env)],
  ['servico_aberto','SERVICO_FECHADO',recebimentoColacaoAberto()],
  ['referencia_atual','COLACAO_ALTERADA',`${REFERENCIA}=$periodo`],
  ['janela_da_colacao','JANELA_DE_OUTRA_COLACAO',`EXISTS(SELECT 1 FROM ins_servicos WHERE modulo_codigo='col' AND (regime='CONTINUO' OR EXISTS(SELECT 1 FROM ins_janelas WHERE id=${janelaDaColacao()} AND periodo_letivo_id=$periodo)))`],
  ['anos_de_conclusao','ANO_CONCLUSAO_INVALIDO',`NOT EXISTS(SELECT 1 FROM json_each(json_extract($declaracoes,'$.habilitacoes')) x WHERE json_extract(x.value,'$.situacao')='CONCLUIDA' AND json_extract(x.value,'$.ano')>CAST(strftime('%Y',${INSTANTE},'-3 hours') AS INTEGER)+1)`],
  ['ano_de_ingresso','ANO_INGRESSO_INVALIDO',`$ingresso<=CAST(strftime('%Y',${INSTANTE},'-3 hours') AS INTEGER)+1`],
  ['habilitacoes_ativas','HABILITACAO_INDISPONIVEL',`NOT EXISTS(SELECT 1 FROM json_each(json_extract($declaracoes,'$.habilitacoes')) x WHERE ${habId("json_extract(x.value,'$.codigo')")} IS NULL)`],
 );
 if(corrigir)base.precondicao.push(
  ['pedido_na_versao','VERSAO_SUPERADA',"EXISTS(SELECT 1 FROM sol_solicitacoes WHERE id=$entidade AND tipo_codigo='COL' AND versao=$versao AND identificacao_estado<>'REJEITADA' AND estado_codigo NOT IN ('CANCELADO','CONCLUIDO'))"],
  ['conferencia_nao_iniciada','CONFERENCIA_INICIADA','EXISTS(SELECT 1 FROM col_pedidos WHERE solicitacao_id=$entidade AND conferencia_iniciada_em IS NULL AND colacao_periodo_id=$periodo)'],
  ['conteudo_alterado','SEM_ALTERACOES','NOT EXISTS(SELECT 1 FROM col_versoes v JOIN col_pedidos c ON c.solicitacao_id=v.solicitacao_id AND c.versao_conteudo_atual=v.versao WHERE v.solicitacao_id=$entidade AND v.conteudo_impressao=$conteudo_hash)'],
 );
 else base.precondicao.push(['um_pedido_ativo','PEDIDO_ATIVO_EXISTENTE',`NOT EXISTS(SELECT 1 FROM sol_solicitacoes s JOIN col_pedidos c ON c.solicitacao_id=s.id WHERE c.colacao_periodo_id=$periodo AND s.identificacao_estado<>'REJEITADA' AND s.estado_codigo<>'CANCELADO' AND (s.identidade_id=$conta OR (s.solicitante_pessoa_id=${ATOR} AND ${ATOR} IS NOT NULL)))`]);
 d.reutilizados.forEach((x,i)=>{
  Object.assign(base.params,{['reuse'+i]:x.documento_id,['reuse_tipo'+i]:x.tipo_codigo});
  base.precondicao.push(['reuso_titular_'+i,'DOCUMENTO_NAO_REUTILIZAVEL',`EXISTS(SELECT 1 FROM doc_documentos WHERE id=$reuse${i} AND tipo_codigo=$reuse_tipo${i} AND (${documentoDaPessoa('$reuse'+i)} OR EXISTS(SELECT 1 FROM col_documentos WHERE solicitacao_id=$entidade AND documento_id=$reuse${i} AND ${podeAlterarColacao()})))`]);
 });
 if(!corrigir)base.escritas.push(`INSERT INTO col_pedidos(solicitacao_id,colacao_periodo_id,ensaio) SELECT $entidade,$periodo,$ensaio WHERE ${MARCA}`);
 else base.escritas.push(`UPDATE col_pedidos SET versao_conteudo_atual=versao_conteudo_atual+1 WHERE solicitacao_id=$entidade AND ${MARCA}`);
 base.escritas.push(ingressoDeclarado(),registrarTextoDaVersao({campo:"'DIVERGENCIA_APONTADA'",versao:'(SELECT versao_conteudo_atual FROM col_pedidos WHERE solicitacao_id=$entidade)',texto:'$divergencia_apontada'}),
  `INSERT INTO col_versoes(solicitacao_id,versao,chave_envio,envio_impressao,conteudo_impressao,enviada_em,identidade_id,email_sessao,nome_informado,numero_usp_informado,ingresso_ano_informado,rg_numero,telefone_celular,email_alternativo,por_procuracao,procurador_nome,procurador_documento,colacao_antecipada,permanecera_matriculado,observacoes,divergencia)
   SELECT $entidade,c.versao_conteudo_atual,$chave,${IMPRESSAO},$conteudo_hash,${INSTANTE},$conta,(SELECT email_login FROM ace_identidades WHERE id=$conta),
    CASE WHEN s.identificacao_estado='CONFIRMADA' THEN (SELECT nome FROM pes_pessoas WHERE id=s.solicitante_pessoa_id) ELSE $nome_informado END,
    CASE WHEN s.identificacao_estado='CONFIRMADA' THEN (SELECT numero_usp FROM pes_pessoas WHERE id=s.solicitante_pessoa_id) ELSE $numero_usp_informado END,
    $ingresso,json_extract($declaracoes,'$.rg_numero'),json_extract($declaracoes,'$.telefone_celular'),json_extract($declaracoes,'$.email_alternativo'),json_extract($declaracoes,'$.por_procuracao'),json_extract($declaracoes,'$.procurador_nome'),json_extract($declaracoes,'$.procurador_documento'),json_extract($declaracoes,'$.colacao_antecipada'),json_extract($declaracoes,'$.permanecera_matriculado'),nullif($observacoes,''),json_extract($declaracoes,'$.divergencia')
   FROM col_pedidos c JOIN sol_solicitacoes s ON s.id=c.solicitacao_id WHERE c.solicitacao_id=$entidade AND ${MARCA}`,
  `INSERT INTO col_versao_habilitacoes(solicitacao_id,versao,habilitacao_id,situacao_declarada,ano_conclusao)
   SELECT $entidade,c.versao_conteudo_atual,${habId("json_extract(x.value,'$.codigo')")},json_extract(x.value,'$.situacao'),json_extract(x.value,'$.ano') FROM col_pedidos c,json_each(json_extract($declaracoes,'$.habilitacoes')) x WHERE c.solicitacao_id=$entidade AND ${MARCA}`,
 );
 anexosNoEnvio(base,d.anexos??[],{pessoaSql:'(SELECT solicitante_pessoa_id FROM sol_solicitacoes WHERE id=$entidade)',exigirPasta:false});
 for(const [i,a] of (d.anexos??[]).entries())base.escritas.push(`INSERT INTO col_documentos(solicitacao_id,versao,tipo_codigo,ordem,documento_id,origem) SELECT $entidade,versao_conteudo_atual,$anexo_tipo${i},${i+1},$anexo${i},'ENVIADO' FROM col_pedidos WHERE solicitacao_id=$entidade AND ${MARCA}`);
 for(const [i,x] of d.reutilizados.entries())base.escritas.push(`INSERT INTO col_documentos(solicitacao_id,versao,tipo_codigo,ordem,documento_id,origem) SELECT $entidade,versao_conteudo_atual,$reuse_tipo${i},${(d.anexos??[]).length+i+1},$reuse${i},'REUTILIZADO' FROM col_pedidos WHERE solicitacao_id=$entidade AND ${MARCA}`);
 base.escritas.push(...reacoesDe('col.VERSAO_RECEBIDA',extras).flatMap(r=>r.instrucoes()));
 base.fatosPublicados=['col.VERSAO_RECEBIDA'];
 return base;
}

export const iniciarConferencia=(pedido,condicao='1')=>`UPDATE col_pedidos SET conferencia_iniciada_em=${INSTANTE} WHERE solicitacao_id=${pedido} AND conferencia_iniciada_em IS NULL AND (${condicao}) AND ${MARCA}`;
export const operacoes=[
 {codigo:'COL.FORMULARIO.ABRIR',natureza:'LEITURA',exige:'CONTA_INSTITUCIONAL',entidade:'col_pedidos',entidadeId:()=>null,
  validar:d=>Object.keys(d).length?{motivo:'CAMPO_INVALIDO'}:null,
  montar:({env})=>({escritas:[],leituras:[`SELECT json_object('email',(SELECT email_login FROM ace_identidades WHERE id=$conta),'periodo',${REFERENCIA},'aberto',${recebimentoColacaoAberto()},'ensaio',${ensaioCol(env)?1:0},'pode_enviar',${podeProtocolarCol(env)},'agora',${INSTANTE},
   'identidade',(SELECT json_object('nome',p.nome,'numero_usp',p.numero_usp,'ingresso_ano',a.ingresso_ano) FROM pes_pessoas p LEFT JOIN pes_vinculos v ON v.pessoa_id=p.id AND v.tipo_codigo='ALUNO' AND v.encerrado_em IS NULL LEFT JOIN pes_vinculos_aluno a ON a.vinculo_id=v.id WHERE p.id=${ATOR}),
   'pedido',json(${retornoPedido(`(SELECT s.id FROM sol_solicitacoes s JOIN col_pedidos c ON c.solicitacao_id=s.id WHERE c.colacao_periodo_id=${REFERENCIA} AND s.identificacao_estado<>'REJEITADA' AND s.estado_codigo<>'CANCELADO' AND ${podeAlterarColacao('s.id')} ORDER BY s.recebido_em DESC LIMIT 1)`)}),
   'pedido_somente_acompanhamento',json((SELECT json_object('id',s.id,'protocolo',s.protocolo,'situacao',e.rotulo_publico) FROM sol_solicitacoes s JOIN col_pedidos c ON c.solicitacao_id=s.id JOIN sol_estados e ON e.tipo_codigo=s.tipo_codigo AND e.codigo=s.estado_codigo WHERE c.colacao_periodo_id=${REFERENCIA} AND s.identidade_id=$conta AND s.identificacao_estado='CONFIRMADA' AND NOT ${podeAlterarColacao('s.id')} ORDER BY s.recebido_em DESC LIMIT 1)),
   'reutilizaveis',json((SELECT json_group_array(json_object('documento_id',d.id,'tipo_codigo',d.tipo_codigo,'nome_arquivo',d.nome_arquivo,'recebido_em',d.recebido_em)) FROM doc_documentos d WHERE d.pessoa_id=${ATOR} AND ${ATOR} IS NOT NULL AND d.estado='NO_DRIVE' AND ${anexoDoAlunoColacaoSql()}))) AS dados WHERE ${MARCA}`]}),resultado:parse},
 {codigo:'COL.PEDIDO.ENVIAR',natureza:'ALTERACAO',exige:'CONTA_INSTITUCIONAL',entidade:'sol_solicitacoes',uuids:['id'],entidadeId:d=>d.id,envio:true,validar:d=>validarEnvio(d),montar:c=>montarEnvio(c,false),resultado:pedidoColacaoGravado},
 {codigo:'COL.PEDIDO.CORRIGIR',natureza:'ALTERACAO',exige:'CONTA_INSTITUCIONAL',entidade:'sol_solicitacoes',uuids:['id'],entidadeId:d=>d.id,titular:podeAlterarColacao(),envio:true,registroEnvio:'COL_VERSAO',validar:d=>validarEnvio(d,true),montar:c=>montarEnvio(c,true),resultado:pedidoColacaoGravado},
 {codigo:'COL.PEDIDOS.LISTAR',natureza:'LEITURA',exige:'PERFIL',entidade:'col_pedidos',escopo:EQUIPE,
  validar:d=>Object.keys(d).some(k=>!['pagina','periodo','estado','busca','sem_processo'].includes(k))||!Number.isInteger(d.pagina??0)||(d.pagina??0)<0||(d.pagina??0)>10000||(d.periodo!==undefined&&!/^\d{4}[12]$/.test(d.periodo))||(d.estado!==undefined&&!['RECEBIDO','AGUARDANDO_IDENTIFICACAO','ENCAMINHADO','BLOQUEADO','REJEITADO_IDENTIFICACAO','CANCELADO','CONCLUIDO'].includes(d.estado))||(d.busca!==undefined&&(typeof d.busca!=='string'||d.busca.length>100))||(d.sem_processo!==undefined&&typeof d.sem_processo!=='boolean')?{motivo:'CAMPO_INVALIDO'}:null,
  montar:({dados:d})=>{
   // SQLite lower() não remove acentos. A mesma busca deve encontrar o nome
   // declarado antes de existir cadastro ou processo, inclusive com acentos.
   const nome=Array.from('ÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇáàâãäéèêëíìîïóòôõöúùûüç').reduce((sql,c)=>`replace(${sql},'${c}','${c.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()}')`,'coalesce(s.nome_informado,\'\')');
   const filtro=`s.tipo_codigo='COL' AND ($periodo IS NULL OR c.colacao_periodo_id=$periodo) AND ($estado IS NULL OR s.estado_codigo=$estado)
    AND ($sem_processo=0 OR (s.estado_codigo IN('RECEBIDO','AGUARDANDO_IDENTIFICACAO','BLOQUEADO') AND NOT EXISTS(SELECT 1 FROM dip_processos p WHERE p.solicitacao_id=s.id AND p.cancelado_em IS NULL)))
    AND ($busca='' OR EXISTS(SELECT 1 FROM nomes_declarados n WHERE n.id=s.id AND instr(n.nome,$busca)>0) OR instr(coalesce(s.numero_usp_informado,''),$busca)>0 OR EXISTS(SELECT 1 FROM pes_pessoas p WHERE p.id=s.solicitante_pessoa_id AND (instr(p.nome_normalizado,$busca)>0 OR instr(coalesce(p.numero_usp,''),$busca)>0)))`;
   // O alias externo precisa diferir do s interno de retornoPedido: cada linha
   // deve abrir o próprio pedido, sem repetir o primeiro da consulta escalar.
   const filtroLista=filtro.replaceAll('s.','lista.').replaceAll('c.','cp.');
   return {params:{offset:(d.pagina??0)*50,periodo:d.periodo??null,estado:d.estado??null,sem_processo:d.sem_processo?1:0,busca:(d.busca??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase()},escritas:[],leituras:[`SELECT (WITH nomes_declarados AS MATERIALIZED(SELECT s.id,lower(${nome}) nome FROM sol_solicitacoes s WHERE s.tipo_codigo='COL' AND $busca<>'') SELECT json_object('total',(SELECT count(*) FROM sol_solicitacoes s JOIN col_pedidos c ON c.solicitacao_id=s.id WHERE ${filtro}),'pagina',$offset/50,'pedidos',json((SELECT json_group_array(json(x)) FROM (SELECT ${retornoPedido('lista.id',true)} x FROM sol_solicitacoes lista JOIN col_pedidos cp ON cp.solicitacao_id=lista.id WHERE ${filtroLista} ORDER BY lista.recebido_em DESC,lista.id LIMIT 50 OFFSET $offset))))) dados WHERE ${MARCA}`]};
  },resultado:parse},
 {codigo:'COL.PEDIDO.ABRIR',natureza:'LEITURA',exige:'PERFIL',entidade:'col_pedidos',escopo:EQUIPE,uuids:['id'],entidadeId:d=>d.id,validar:d=>!d.id||Object.keys(d).some(k=>k!=='id')?{motivo:'CAMPO_INVALIDO'}:null,
  montar:({env})=>({precondicao:[['pedido_existe','PEDIDO_INEXISTENTE',"EXISTS(SELECT 1 FROM col_pedidos WHERE solicitacao_id=$entidade)"]],escritas:[],leituras:[`SELECT json_set(${retornoPedido('$entidade',true)},'$.pode_identificar',${env.PORTAL_REAL==='1'?nivelMenuSql('pessoas')+'>=2':'1'},'$.versoes',json((SELECT json_group_array(json_object('versao',versao,'enviada_em',enviada_em)) FROM col_versoes WHERE solicitacao_id=$entidade)),'$.processos_candidatos',json((SELECT json_group_array(json_object('id',p.id,'versao',p.versao,'solicitacao_id',p.solicitacao_id,'nome',t.nome)) FROM dip_processos p JOIN pes_pessoas t ON t.id=p.pessoa_id JOIN sol_solicitacoes s ON s.solicitante_pessoa_id=p.pessoa_id JOIN col_pedidos c ON c.solicitacao_id=s.id AND c.colacao_periodo_id=p.colacao_periodo_id WHERE s.id=$entidade AND p.cancelado_em IS NULL${chamados1bLigada(env)?` AND (NOT (${VIRADA_EM_VIGOR}) OR ${visivelSql({origem:"'DIP'",id:'p.id',servico:"'DIP'",desde:'p.criado_em'})})`:''})),'$.encaminhamentos',json((SELECT json_group_array(json_object('versao',versao,'resultado',resultado,'motivo',motivo_codigo,'processo_id',processo_id,'ocorrido_em',ocorrido_em)) FROM dip_encaminhamentos WHERE solicitacao_id=$entidade))) dados WHERE ${MARCA}`]}),resultado:parse},
 {codigo:'COL.DOCUMENTO.ABRIR',natureza:'LEITURA',exige:'PERFIL',entidade:'col_pedidos',escopo:EQUIPE,uuids:['id','documento_id'],entidadeId:d=>d.id,
  validar:d=>!ehUuid(d.id)||!ehUuid(d.documento_id)||Object.keys(d).some(k=>!['id','documento_id'].includes(k))?{motivo:'CAMPO_INVALIDO'}:null,
  montar:async({dados:d})=>{const r=await emitirLeitura('$doc','COL.DOCUMENTO.ABRIR');return {...r,params:{...r.params,doc:d.documento_id},precondicao:[['documento_do_pedido','DOCUMENTO_INDISPONIVEL',"EXISTS(SELECT 1 FROM col_documentos c JOIN doc_documentos d ON d.id=c.documento_id WHERE c.solicitacao_id=$entidade AND d.id=$doc AND d.estado='NO_DRIVE')"]],leituras:[`SELECT json_object('documento_id',id,'versao',versao,'sha256',sha256,'formato',formato,'nome_arquivo',nome_arquivo,'tamanho_bytes',tamanho_bytes) dados FROM doc_documentos WHERE id=$doc AND ${MARCA}`]};},resultado:parse},
 {codigo:'COL.VERSAO.ABRIR',natureza:'LEITURA',exige:'PERFIL',entidade:'col_versoes',escopo:EQUIPE,uuids:['id'],entidadeId:d=>d.id,
  validar:d=>!ehUuid(d.id)||Object.keys(d).some(k=>!['id','versao'].includes(k))||!Number.isInteger(d.versao)||d.versao<1?{motivo:'CAMPO_INVALIDO'}:null,
  montar:({dados:d})=>({params:{versao:d.versao},precondicao:[['versao_existe','VERSAO_INEXISTENTE','EXISTS(SELECT 1 FROM col_versoes WHERE solicitacao_id=$entidade AND versao=$versao)']],escritas:[],leituras:[`SELECT json_object('dados',json(${conteudoVersao('$entidade','$versao')}),'anexos',${documentosDaVersao('$entidade','$versao',true)}) dados WHERE ${MARCA}`]}),resultado:parse},
 ...operacoesConfiguracaoColacao,
];
