// Piloto P4: recebe o requerimento; nenhuma alteração automática no Júpiter.
// Sessão, autorização, idempotência, instante e auditoria são do núcleo.
import {mestreDaConta,nivelMenuSql} from '../portal-politica.mjs';
import { MARCA, INSTANTE } from '../unidade.mjs';
import { recebimento, validarRecebimento, pedidoGravado, declaracaoAceita, mudancaDeEstado } from './sol.mjs';
import { copiaDaMensagem } from './int.mjs';
import { servicoAberto } from './ins.mjs';
import {ehUuid} from '../uuid.mjs';
import {consultaMeusPedidos,consultaResumoAtendimento,pedidoProprio} from '../trt-acompanhamento.mjs';

export const MODULO = 'trt';
export const DECLARACAO = 'TRT-3761-8752-20261128-v1';
const EMAIL = /^[^\s@<>\u0000-\u001f\u007f]+@[^\s@<>\u0000-\u001f\u007f]+\.[^\s@<>\u0000-\u001f\u007f]+$/;
const ALUNO = "EXISTS (SELECT 1 FROM ace_sessoes WHERE id = $sessao AND portal = 'ALUNO')";
const EQUIPE = "EXISTS (SELECT 1 FROM ace_sessoes WHERE id = $sessao AND portal = 'EQUIPE')";
const PENDENTE = "EXISTS (SELECT 1 FROM sol_solicitacoes AS s JOIN sol_estados AS e ON e.tipo_codigo = s.tipo_codigo AND e.codigo = s.estado_codigo WHERE s.tipo_codigo = 'TRT' AND s.identidade_id = $conta AND e.classe = 'ABERTA')";
const parse = (_db, _id, leituras) => leituras?.[0] ? JSON.parse(leituras[0].dados) : null;
const campos = new Set(['id','chave_envio','nome_informado','numero_usp_informado','ingresso_ano','email_contato','justificativa','confirmou','ciente_pendente','declaracao_versao','divergencia']);

function validarEnvio(d) {
  const extra = Object.keys(d).find(k => !campos.has(k));
  if (extra) return { motivo: 'CAMPO_INVALIDO', campo: extra };
  if (!d.id) return { motivo: 'CAMPO_INVALIDO', campo: 'id' };
  if (typeof d.nome_informado !== 'string' || !d.nome_informado.trim()) return { motivo:'CAMPO_INVALIDO', campo:'nome_informado' };
  if (typeof d.numero_usp_informado !== 'string' || !/^[0-9]{1,15}$/.test(d.numero_usp_informado)) return { motivo:'CAMPO_INVALIDO', campo:'numero_usp_informado' };
  if (d.ingresso_ano!==null&&(!Number.isInteger(d.ingresso_ano) || d.ingresso_ano < 2000 || d.ingresso_ano > 2200)) return { motivo:'CAMPO_INVALIDO', campo:'ingresso_ano' };
  if (typeof d.email_contato !== 'string' || d.email_contato.length > 200 || d.email_contato.length < 6 || !EMAIL.test(d.email_contato)) return { motivo:'CAMPO_INVALIDO', campo:'email_contato' };
  if (d.confirmou !== true) return { motivo:'CONFIRMACAO_NECESSARIA', campo:'confirmou' };
  if (d.ciente_pendente !== undefined && typeof d.ciente_pendente !== 'boolean') return { motivo:'CAMPO_INVALIDO', campo:'ciente_pendente' };
  if (d.declaracao_versao !== DECLARACAO) return { motivo:'DECLARACAO_DESATUALIZADA', campo:'declaracao_versao' };
  if (d.justificativa !== undefined && typeof d.justificativa !== 'string') return { motivo:'CAMPO_INVALIDO', campo:'justificativa' };
  if ((d.justificativa?.length ?? 0) > 4000) return { motivo:'TEXTO_LONGO_DEMAIS', campo:'justificativa' };
  return validarRecebimento({ ...d, textos: {} });
}

const HISTORICO_PROPRIO = `SELECT s.id, s.protocolo, e.rotulo_publico AS situacao, s.recebido_em FROM sol_solicitacoes AS s JOIN sol_estados AS e ON e.tipo_codigo = s.tipo_codigo AND e.codigo = s.estado_codigo WHERE s.tipo_codigo = 'TRT' AND s.identidade_id = $conta ORDER BY s.recebido_em DESC, s.id DESC LIMIT 20`;

export const operacoes = [
  {
    codigo:'TRT.FORMULARIO.CONSULTAR', natureza:'LEITURA', exige:'CONTA_INSTITUCIONAL', entidade:'trt_pedidos',
    titular: `${ALUNO} AND ${pedidoProprio}`,entidadeId:d=>d.acompanhamento===true?(d.pedido_id??null):null,
    conteudo:d=>d.acompanhamento===true?{acompanhamento:true,pagina:d.pagina??0,estado:d.estado??'',pedido_id:d.pedido_id??null}:{},
    validar(d){if(Object.keys(d).some(k=>!['acompanhamento','pagina','estado','pedido_id'].includes(k))||(d.acompanhamento!==undefined&&typeof d.acompanhamento!=='boolean'))return{motivo:'CAMPO_INVALIDO'};
     if(d.acompanhamento!==true&&Object.keys(d).some(k=>k!=='acompanhamento'))return{motivo:'CAMPO_INVALIDO'};
     if(!Number.isInteger(d.pagina??0)||(d.pagina??0)<0||(d.pagina??0)>10000||!['','PENDENTE','CONCLUIDO'].includes(d.estado??'')||(d.pedido_id!==undefined&&d.pedido_id!==null&&!ehUuid(d.pedido_id)))return{motivo:'CAMPO_INVALIDO'};return null;},
    montar: ({env,dados:d}) => d.acompanhamento===true?{params:{pedido_proprio:d.pedido_id??null,estado:d.estado??'',offset:(d.pagina??0)*20},escritas:[],leituras:[consultaMeusPedidos(env.PORTAL_REAL==='1')]}:({ params:{ declaracao:DECLARACAO,pedido_proprio:null }, precondicao:env.PORTAL_REAL==='1'?[['ensaio_mestre','CONTA_NAO_ADMITIDA',mestreDaConta]]:[], escritas:[],
      leituras:[`SELECT json_object('declaracao_versao', $declaracao, 'aberto', ${servicoAberto("'trt'")}, 'ano_atual', CAST(strftime('%Y', ${INSTANTE}, '-3 hours') AS INTEGER),
        'ensaio',${env.PORTAL_REAL==='1'?1:0},'email', i.email_login, 'nome', p.nome, 'numero_usp', p.numero_usp,
        'ingresso_ano', (SELECT a.ingresso_ano FROM pes_vinculos AS v JOIN pes_vinculos_aluno AS a ON a.vinculo_id=v.id WHERE v.pessoa_id=p.id AND v.tipo_codigo='ALUNO' AND v.encerrado_em IS NULL),
        'pendente', ${PENDENTE}, 'pedidos', json((SELECT json_group_array(json_object('id', id, 'protocolo', protocolo, 'situacao', situacao, 'recebido_em', recebido_em)) FROM (${HISTORICO_PROPRIO})))) AS dados
        FROM ace_identidades AS i LEFT JOIN pes_pessoas AS p ON p.id = i.pessoa_id WHERE i.id = $conta AND ${MARCA}`] }),
    resultado:parse,
  },
  {
    codigo:'TRT.PEDIDO.ENVIAR', natureza:'ALTERACAO', exige:'CONTA_INSTITUCIONAL', entidade:'sol_solicitacoes', envio:true,
    titular:ALUNO, uuids:['id'], entidadeId:d=>d.id, validar:validarEnvio,
    montar:({dados,env})=>{
      const ensaio=env.PORTAL_REAL==='1';
      const textos = dados.justificativa?.trim() ? { JUSTIFICATIVA:dados.justificativa } : {};
      const r = recebimento({ tipo:'TRT', modulo:'trt', estadoPendente:'PENDENTE', emitirRecibo:!ensaio,dados:{...dados,textos} });
      Object.assign(r.params,{ ensaio:ensaio?1:0,ingresso:ensaio?null:dados.ingresso_ano, email_contato:dados.email_contato.toLowerCase(), ciente_pendente:dados.ciente_pendente?1:0, declaracao:DECLARACAO });
      r.precondicao.push(
        ['ano_ingresso_valido','ANO_INGRESSO_INVALIDO',`(($ensaio=1 AND ${mestreDaConta}) OR ($ensaio=0 AND $ingresso IS NOT NULL AND $ingresso <= CAST(strftime('%Y', ${INSTANTE}, '-3 hours') AS INTEGER)))`],
        ['pendencia_confirmada','PEDIDO_PENDENTE',`($ciente_pendente = 1 OR NOT ${PENDENTE})`],
        ['cadastro_conferido','CADASTRO_DIVERGENTE',`($divergencia = 1 OR NOT EXISTS (SELECT 1 FROM ace_identidades WHERE id = $conta AND pessoa_id IS NOT NULL) OR EXISTS (SELECT 1 FROM ace_identidades AS i JOIN pes_pessoas AS p ON p.id = i.pessoa_id WHERE i.id = $conta AND p.nome = $nome_informado AND (p.numero_usp IS NULL OR p.numero_usp = $numero_usp_informado)))`]
      );
      if(ensaio)r.precondicao.push(['ensaio_mestre','CONTA_NAO_ADMITIDA',mestreDaConta]);
      r.escritas.push(
        `INSERT INTO trt_pedidos (solicitacao_id, tipo_codigo, ingresso_ano_informado, email_contato, confirmou_trancamento, ciente_pedido_pendente,ensaio) SELECT $entidade, 'TRT', $ingresso, $email_contato, 1, $ciente_pendente,$ensaio WHERE ${MARCA}`,
        ...declaracaoAceita(), ...(ensaio?[]:copiaDaMensagem())
      );
      return r;
    },
    // Dados relidos do banco; o browser nunca inventa protocolo ou sucesso.
    resultado:pedidoGravado,
  },
  {
    codigo:'TRT.PEDIDOS.LISTAR', natureza:'LEITURA', exige:'PERFIL', entidade:'trt_pedidos', escopo:EQUIPE,
    validar:d=>(d.estado!==undefined&&!['PENDENTE','CONCLUIDO'].includes(d.estado)) || (d.pagina!==undefined&&(!Number.isInteger(d.pagina)||d.pagina<0||d.pagina>10000)) || (d.resumo!==undefined&&typeof d.resumo!=='boolean') ? {motivo:'CAMPO_INVALIDO',campo:'filtro'} : null,
    montar:({dados,env})=>dados.resumo===true?{escritas:[],leituras:[consultaResumoAtendimento(env.PORTAL_REAL==='1')]}:({ params:{estado:dados.estado??'PENDENTE',offset:(dados.pagina??0)*50}, escritas:[],
      leituras:[`SELECT json_object('pedidos', json((SELECT json_group_array(json_object('id',id,'nome',nome,'numero_usp',numero_usp,'recebido_em',recebido_em,'estado',estado_codigo,'versao',versao,'identificacao',identificacao_estado)) FROM
        (SELECT s.id, coalesce(p.nome,s.nome_informado) AS nome, coalesce(p.numero_usp,s.numero_usp_informado) AS numero_usp, s.recebido_em,s.estado_codigo,s.versao,s.identificacao_estado FROM sol_solicitacoes AS s LEFT JOIN pes_pessoas AS p ON p.id = s.solicitante_pessoa_id WHERE s.tipo_codigo='TRT' AND s.estado_codigo=$estado ORDER BY s.recebido_em,s.id LIMIT 50 OFFSET $offset))),
        'editar',${env.PORTAL_REAL==='1'?nivelMenuSql('gerenciador-trancamento')+'>=2':'1'},'total',(SELECT count(*) FROM sol_solicitacoes WHERE tipo_codigo='TRT' AND estado_codigo=$estado)) AS dados WHERE ${MARCA}`] }),
    resultado:parse,
  },
  {
    codigo:'TRT.PEDIDO.ABRIR', natureza:'LEITURA', exige:'PERFIL', entidade:'sol_solicitacoes', escopo:EQUIPE, uuids:['id'], entidadeId:d=>d.id,
    validar:d=>d.id?null:{motivo:'CAMPO_INVALIDO',campo:'id'},
    montar:()=>({ precondicao:[['pedido_trt','PEDIDO_INEXISTENTE',"EXISTS (SELECT 1 FROM trt_pedidos WHERE solicitacao_id=$entidade)"]], escritas:[],
      leituras:[`SELECT json_object('id',s.id,'nome',coalesce(p.nome,s.nome_informado),'numero_usp',coalesce(p.numero_usp,s.numero_usp_informado),'email',s.email_envio,'email_contato',t.email_contato,'ingresso_ano',t.ingresso_ano_informado,'recebido_em',s.recebido_em,'estado',s.estado_codigo,'versao',s.versao,'identificacao',s.identificacao_estado,'declaracao_versao',s.declaracao_versao,
        'ensaio',t.ensaio,'justificativa',(SELECT texto FROM sol_textos_restritos WHERE solicitacao_id=s.id AND campo='JUSTIFICATIVA' ORDER BY revisao DESC LIMIT 1)) AS dados FROM trt_pedidos AS t JOIN sol_solicitacoes AS s ON s.id=t.solicitacao_id LEFT JOIN pes_pessoas AS p ON p.id=s.solicitante_pessoa_id WHERE s.id=$entidade AND ${MARCA}`] }),
    resultado:parse,
  },
  ...[['CONCLUIR','PENDENTE','CONCLUIDO'],['REABRIR','CONCLUIDO','PENDENTE']].map(([acao,de,para])=>({
    codigo:`TRT.PEDIDO.${acao}`, natureza:'ALTERACAO', exige:'PERFIL', entidade:'sol_solicitacoes', escopo:EQUIPE, uuids:['id'], entidadeId:d=>d.id,
    validar:d=>d.id&&Number.isInteger(d.versao)&&d.versao>0?null:{motivo:'CAMPO_INVALIDO',campo:'versao'},
    montar:({dados})=>{ const r=mudancaDeEstado({tipo:'TRT',de:[de],para});r.params.versao=dados.versao;
      r.precondicao.push(['identificacao_confirmada','IDENTIFICACAO_PENDENTE',"EXISTS (SELECT 1 FROM sol_solicitacoes WHERE id=$entidade AND identificacao_estado='CONFIRMADA')"]);return r;},
    resultado:pedidoGravado,
  })),
];
