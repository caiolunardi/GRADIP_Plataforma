import {seloPsiSql} from './selo-psi.mjs';
import {CONFERENCIAS_PESSOAS} from '../../shared/pessoas-conferencia.mjs';
import {MARCA} from './unidade.mjs';
import {MESTRE_ATOR,noSetor,emailUsp,emailAlternativo} from './pessoas-regras.mjs';

const pasta="EXISTS(SELECT 1 FROM doc_pastas WHERE pessoa_id=p.id AND finalidade='PESSOA' AND nullif(trim(drive_pasta_id),'') IS NOT NULL)";
const candidatoUsp="(SELECT count(*) FROM pes_emails WHERE pessoa_id=p.id AND endereco LIKE '%@usp.br')";
const emailsAEscolher=`NOT EXISTS(SELECT 1 FROM pes_contatos WHERE pessoa_id=p.id) AND ${candidatoUsp}>1`;
const condicoes={
 EMAIL_USP_AUSENTE:`nullif(trim(${emailUsp('p.id')}),'') IS NULL AND NOT (${emailsAEscolher})`,
 EMAIL_USP_ESCOLHER:emailsAEscolher,
 INGRESSO_AUSENTE:"EXISTS(SELECT 1 FROM pes_vinculos AS v LEFT JOIN pes_vinculos_aluno AS a ON a.vinculo_id=v.id WHERE v.pessoa_id=p.id AND v.tipo_codigo='ALUNO' AND v.encerrado_em IS NULL AND a.ingresso_ano IS NULL)",
 CARGO_SETOR_AUSENTE:"EXISTS(SELECT 1 FROM pes_vinculos AS v WHERE v.pessoa_id=p.id AND v.tipo_codigo IN ('SERVIDOR','DOCENTE') AND v.encerrado_em IS NULL AND (nullif(trim(v.cargo),'') IS NULL OR NOT EXISTS(SELECT 1 FROM ins_unidades AS u WHERE u.id=v.unidade_id AND u.encerrada_em IS NULL)))",
 PASTA_ESCOLHER:`NOT ${pasta} AND (SELECT count(*) FROM doc_pastas_importadas WHERE pessoa_id=p.id)>1`,
 CONTA_CONFIRMAR:`${MESTRE_ATOR} AND EXISTS(SELECT 1 FROM pes_vinculos WHERE pessoa_id=p.id AND tipo_codigo IN ('SERVIDOR','DOCENTE') AND encerrado_em IS NULL) AND EXISTS(SELECT 1 FROM ace_identidades WHERE pessoa_id=p.id AND bloqueada_em IS NULL AND vinculacao<>'MANUAL')`,
 EMAIL_ALTERNATIVO_AUSENTE:`nullif(trim(${emailAlternativo('p.id')}),'') IS NULL`,
 PASTA_AUSENTE:`NOT ${pasta} AND (SELECT count(*) FROM doc_pastas_importadas WHERE pessoa_id=p.id)<=1`,
};
const codigos=CONFERENCIAS_PESSOAS.map(x=>x.codigo);
const pendente=CONFERENCIAS_PESSOAS.filter(x=>!x.complementar).map(x=>x.codigo).join(' OR ');
// O CTE limita a base pela MESMA atribuição/setor da lista antes de contar.
// O termo só é parâmetro SQL e nunca integra a trilha de auditoria.
export function consultaConferenciaPessoas(){
 const flags=codigos.map(k=>`CASE WHEN ${condicoes[k]} THEN 1 ELSE 0 END AS ${k}`).join(',');
 const totais=codigos.map(k=>`'${k}',coalesce(sum(${k}),0)`).join(',');
 const marcas=codigos.map(k=>`CASE WHEN p.${k}=1 THEN ',"${k}"' ELSE '' END`).join(' || ');
 const filtro=`($pendencia='' OR ($pendencia='A_CONFERIR' AND (${pendente})) OR ${codigos.map(k=>`($pendencia='${k}' AND ${k}=1)`).join(' OR ')})`;
 return `SELECT (WITH base AS MATERIALIZED (
  SELECT p.id,p.nome,p.nome_normalizado,p.numero_usp,${emailUsp('p.id')} AS email_usp,${flags}
  FROM pes_pessoas AS p WHERE p.incorporada_por_id IS NULL AND p.arquivada_em IS NULL AND ${noSetor('p.id')}
   AND ($tipo='' OR EXISTS(SELECT 1 FROM pes_vinculos WHERE pessoa_id=p.id AND tipo_codigo=$tipo AND encerrado_em IS NULL))
   AND ($ingano IS NULL OR EXISTS(SELECT 1 FROM pes_vinculos AS v JOIN pes_vinculos_aluno AS a ON a.vinculo_id=v.id WHERE v.pessoa_id=p.id AND v.tipo_codigo='ALUNO' AND v.encerrado_em IS NULL AND a.ingresso_ano=$ingano AND ($ingsem IS NULL OR a.ingresso_semestre=$ingsem)))
   AND ($termo='' OR p.nome_normalizado LIKE $padrao ESCAPE '\\' OR p.numero_usp=$termo OR EXISTS(SELECT 1 FROM pes_emails WHERE pessoa_id=p.id AND endereco=$termo))
 ), filtradas AS (SELECT * FROM base WHERE ${filtro})
 SELECT json_object('total',(SELECT count(*) FROM filtradas),
  'pessoas',(SELECT json_group_array(json_object('id',p.id,'nome',p.nome,'numero_usp',p.numero_usp,'email_usp',p.email_usp,'selo_psi',${seloPsiSql('p.id')},
   'vinculos',(SELECT json_group_array(tipo_codigo) FROM pes_vinculos WHERE pessoa_id=p.id AND encerrado_em IS NULL),
   'conferencias',json('[' || substr(${marcas},2) || ']')))
   FROM (SELECT * FROM filtradas ORDER BY nome_normalizado,id LIMIT 50 OFFSET $offset) AS p),
  'conferencia',json((SELECT json_object('total',count(*),'pessoas_a_conferir',coalesce(sum(CASE WHEN ${pendente} THEN 1 ELSE 0 END),0),
   'contas_visiveis',${MESTRE_ATOR},'totais',json_object(${totais})) FROM base)))) AS dados WHERE ${MARCA}`;
}

export function resultadoConferencia(db,id,leituras){
 const dados=leituras?.[0]?JSON.parse(leituras[0].dados):null;
 if(dados?.conferencia&&!dados.conferencia.contas_visiveis)delete dados.conferencia.totais.CONTA_CONFIRMAR;
 return dados;
}
