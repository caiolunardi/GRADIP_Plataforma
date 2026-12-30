import {seloPsiSql} from './selo-psi.mjs';
import {MARCA} from './unidade.mjs';
import {nivelMenuSql} from './portal-politica.mjs';
import {validarPeriodoTrt,limitesPeriodoTrt} from '../../shared/trt-filtros.mjs';

const campos = new Set(['estado','pagina','resumo','termo','recebido_de','recebido_ate']);
export function validarFilaTrt(d) {
  const extra = Object.keys(d).find(k => !campos.has(k));
  if (extra) return {motivo:'CAMPO_INVALIDO',campo:extra};
  if ((d.estado !== undefined && !['PENDENTE','CONCLUIDO','INDEFERIDO'].includes(d.estado)) ||
      !Number.isInteger(d.pagina === undefined ? 0 : d.pagina) || (d.pagina ?? 0) < 0 || (d.pagina ?? 0) > 10000 ||
      (d.resumo !== undefined && typeof d.resumo !== 'boolean') ||
      (d.termo !== undefined && (typeof d.termo !== 'string' || d.termo.length > 100 || /[\u0000-\u001f\u007f]/.test(d.termo)))) return {motivo:'CAMPO_INVALIDO',campo:'filtro'};
  const campo = validarPeriodoTrt(d.recebido_de === undefined ? '' : d.recebido_de,d.recebido_ate === undefined ? '' : d.recebido_ate);
  return campo ? {motivo:'PERIODO_INVALIDO',campo} : null;
}

const escaparLike = s => s.replace(/[\\%_]/g,x => '\\' + x);
export function parametrosFilaTrt(d) {
  const termo = (d.termo ?? '').trim().toLowerCase();
  const nome = termo.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ');
  const limites = limitesPeriodoTrt(d.recebido_de ?? '',d.recebido_ate ?? '');
  return {estado:d.estado ?? 'PENDENTE',offset:(d.pagina ?? 0)*50,termo,padrao:'%'+escaparLike(termo)+'%',nome:'%'+escaparLike(nome)+'%',inicio:limites.inicio,fim:limites.fim};
}

// O cadastro já tem nome normalizado. Pedidos ainda sem pessoa conservam o
// nome informado; esta expressão cobre os acentos do português sem migration.
// Mantém a profundidade abaixo do limite de expressão do D1.
let nomeInformado = 'lower(s.nome_informado)';
for (const grupo of ['aáàâã','eéê','ií','oóôõ','uú','cç']) {
  for (const letra of grupo.slice(1)) for (const forma of [letra,letra.toUpperCase()]) {
    nomeInformado = `replace(${nomeInformado},'${forma}','${grupo[0]}')`;
  }
}
const origem = 'FROM sol_solicitacoes AS s LEFT JOIN pes_pessoas AS p ON p.id=s.solicitante_pessoa_id';
const filtro = `s.tipo_codigo='TRT' AND s.estado_codigo=$estado
 AND ($inicio IS NULL OR s.recebido_em >= $inicio) AND ($fim IS NULL OR s.recebido_em < $fim)
 AND ($termo='' OR coalesce(p.nome_normalizado,${nomeInformado}) LIKE $nome ESCAPE '\\'
 OR coalesce(p.numero_usp,s.numero_usp_informado) LIKE $padrao ESCAPE '\\'
 OR lower(s.id) LIKE $padrao ESCAPE '\\' OR lower(s.protocolo) LIKE $padrao ESCAPE '\\')`;

export function consultaFilaTrt(real) {
  return `SELECT json_object('pedidos',json((SELECT json_group_array(json_object('id',id,'protocolo',protocolo,'nome',nome,'numero_usp',numero_usp,'email',email,'recebido_em',recebido_em,'estado',estado_codigo,'versao',versao,'identificacao',identificacao_estado,'selo_psi',selo_psi,'concluido_em',encerrado_em)) FROM
   (SELECT s.id,s.protocolo,coalesce(p.nome,s.nome_informado) AS nome,coalesce(p.numero_usp,s.numero_usp_informado) AS numero_usp,s.email_envio AS email,s.recebido_em,s.estado_codigo,s.versao,s.identificacao_estado,${seloPsiSql('s.solicitante_pessoa_id')} AS selo_psi,s.encerrado_em
    ${origem} WHERE ${filtro} ORDER BY CASE WHEN $estado='PENDENTE' THEN s.recebido_em END ASC,s.encerrado_em DESC,s.recebido_em DESC,s.id LIMIT 50 OFFSET $offset))),
   'editar',${real?nivelMenuSql('gerenciador-trancamento')+'>=2':'1'},'total',(SELECT count(*) ${origem} WHERE ${filtro})) AS dados WHERE ${MARCA}`;
}

const eventos = `x.solicitacao_id=s.id AND x.tipo_codigo='TRT' AND (x.tipo_evento_codigo='RECEBIDA' OR
 (x.tipo_evento_codigo='ESTADO_ALTERADO' AND x.estado_novo_codigo IN ('PENDENTE','CONCLUIDO','INDEFERIDO')))`;
export const historicoEquipeTrt = `'eventos_total',(SELECT count(*) FROM sol_eventos AS x WHERE ${eventos}),
 'eventos',json((SELECT json_group_array(json(evento)) FROM (SELECT json_object('ocorrido_em',x.ocorrido_em,
  'rotulo',CASE WHEN x.tipo_evento_codigo='RECEBIDA' THEN 'Pedido recebido' WHEN x.estado_novo_codigo='CONCLUIDO' THEN 'Atendimento concluído' WHEN x.estado_novo_codigo='INDEFERIDO' THEN 'Pedido indeferido' ELSE 'Pedido reaberto' END,
  'responsavel',a.nome) AS evento FROM
   (SELECT x.* FROM sol_eventos AS x WHERE ${eventos} ORDER BY x.id DESC LIMIT 100) AS x
   LEFT JOIN pes_pessoas AS a ON a.id=x.ator_pessoa_id ORDER BY x.id ASC)))`;

// Relatórios do atendimento (B1), com a paridade do gerenciador v1.0 do
// legado: total e contagens por ano de ingresso e por ano/mês do pedido, do
// mais recente para o mais antigo, mais a situação. Datas em Brasília. Fora do
// ensaio, os pedidos de ensaio do mestre não entram nas contagens.
export function consultaRelatorioTrt(ensaio) {
  const ingresso = "coalesce(t.ingresso_ano_informado,(SELECT a.ingresso_ano FROM pes_vinculos AS v JOIN pes_vinculos_aluno AS a ON a.vinculo_id=v.id WHERE v.pessoa_id=s.solicitante_pessoa_id AND v.tipo_codigo='ALUNO' ORDER BY v.encerrado_em IS NULL DESC LIMIT 1))";
  const base = `SELECT s.estado_codigo AS estado, ${ingresso} AS ingresso, strftime('%Y', s.recebido_em, '-3 hours') AS ano, strftime('%Y-%m', s.recebido_em, '-3 hours') AS mes
    FROM sol_solicitacoes AS s JOIN trt_pedidos AS t ON t.solicitacao_id=s.id WHERE s.tipo_codigo='TRT'${ensaio ? '' : ' AND t.ensaio=0'}`;
  const grupo = (campo) => `json((SELECT json_group_array(json_object('chave',chave,'total',total)) FROM (SELECT coalesce(CAST(${campo} AS TEXT),'Não informado') AS chave,count(*) AS total FROM (${base}) GROUP BY ${campo} ORDER BY ${campo} IS NULL, ${campo} DESC)))`;
  return `SELECT json_object('relatorio',json_object('ensaio',${ensaio ? 1 : 0},
    'total',(SELECT count(*) FROM (${base})),
    'pendentes',(SELECT count(*) FROM (${base}) WHERE estado='PENDENTE'),
    'concluidos',(SELECT count(*) FROM (${base}) WHERE estado='CONCLUIDO'),
    'indeferidos',(SELECT count(*) FROM (${base}) WHERE estado='INDEFERIDO'),
    'por_ingresso',${grupo('ingresso')},'por_ano',${grupo('ano')},'por_mes',${grupo('mes')})) AS dados WHERE ${MARCA}`;
}
