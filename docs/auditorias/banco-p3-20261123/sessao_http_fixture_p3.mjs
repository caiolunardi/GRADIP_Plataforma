// Sessao sintetica para guardas HTTP H09/H10. Nao simula/declara novo login Google.
import {randomUUID} from 'node:crypto';
export const SHA='5c8376cb7e91fdb9c7008b9771c09eafba9c30a4';
const uuid=s=>typeof s==='string'&&/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(s);
const q=s=>"'"+s.replace(/'/g,"''")+"'";
const AGORA="strftime('%Y-%m-%dT%H:%M:%fZ','now')";
export function novoPlano(adm,token_hash){return validar({revisao:SHA,email:adm.email,pessoa:adm.pessoa,admissao:adm.admissao,token_hash,ids:Object.fromEntries(['sessao','evento','limpeza_anterior','limpeza_final'].map(k=>[k,randomUUID()]))});}
export function validar(p){if(!p||p.revisao!==SHA||typeof p.email!=='string'||!/^[^\s@]{1,64}@gmail\.com$/.test(p.email)||p.email!==p.email.toLowerCase()||![p.pessoa,p.admissao,...['sessao','evento','limpeza_anterior','limpeza_final'].map(k=>p.ids?.[k])].every(uuid)||new Set([p.pessoa,p.admissao,...Object.values(p.ids)]).size!==6||!/^[0-9a-f]{64}$/.test(p.token_hash))throw Error('PLANO_DE_SESSAO_INVALIDO');return p;}
const identidade=p=>`SELECT i.id FROM ace_identidades i JOIN ace_admissoes a ON a.identidade_id=i.id JOIN pes_pessoas p ON p.id=i.pessoa_id WHERE a.id=${q(p.admissao)} AND a.email=${q(p.email)} AND a.pessoa_id=${q(p.pessoa)} AND a.revogada_em IS NULL AND i.pessoa_id=a.pessoa_id AND i.email_login=a.email AND i.vinculacao='MANUAL' AND i.bloqueada_em IS NULL AND i.dominio_hospedado IS NULL AND p.nome_normalizado='pessoa ficticia do envio por gmail'`;
export function consultaPreparo(p){validar(p);return `SELECT (SELECT count(*) FROM (${identidade(p)})) conta_ficticia, (SELECT count(*) FROM ace_atribuicoes WHERE pessoa_id=${q(p.pessoa)} AND revogada_em IS NULL) perfis_teste, (SELECT count(*) FROM ace_sessoes WHERE identidade_id IN (${identidade(p)}) AND encerrada_em IS NULL AND expira_em>${AGORA}) sessoes_ativas, (SELECT count(*) FROM ace_atribuicoes) atribuicoes_total, (SELECT count(*) FROM ace_atribuicoes WHERE revogada_em IS NULL) atribuicoes_ativas_total`;
}
export function gerar(p){validar(p);const sess=q(p.ids.sessao),event=q(p.ids.evento);return `SELECT CASE WHEN (SELECT count(*) FROM (${identidade(p)}))=1 AND NOT EXISTS(SELECT 1 FROM ace_atribuicoes WHERE pessoa_id=${q(p.pessoa)} AND revogada_em IS NULL) AND NOT EXISTS(SELECT 1 FROM ace_sessoes WHERE identidade_id IN (${identidade(p)}) AND encerrada_em IS NULL AND expira_em>${AGORA}) AND NOT EXISTS(SELECT 1 FROM ace_sessoes WHERE id=${sess}) AND NOT EXISTS(SELECT 1 FROM aud_eventos WHERE execucao_id=${event}) THEN 1 ELSE json_extract('ESTADO_DE_TESTE_DIVERGENTE','$') END;
INSERT INTO ace_sessoes(id,identidade_id,token_hash,criada_em,expira_em,ultimo_uso_em,portal) SELECT ${sess},id,${q(p.token_hash)},${AGORA},strftime('%Y-%m-%dT%H:%M:%fZ','now','+5 minutes'),${AGORA},'EQUIPE' FROM (${identidade(p)});
INSERT INTO aud_eventos(execucao_id,ocorrido_em,operacao_codigo,resultado,canal,entidade_tabela,entidade_id,detalhe_json) VALUES(${event},${AGORA},'AUD.MANUTENCAO.REGISTRAR','SUCESSO','MANUTENCAO','ace_sessoes',${sess},json_object('motivo','Sessao sintetica H09/H10; login Google ja validado nas provas anteriores','arquivo','sessao_http_fixture_p3.mjs','versao',1,'novo_login_google',0));
INSERT INTO aud_alteracoes(evento_seq,tabela,registro_id,campo,operacao_registro,valor_novo,valor_omitido) VALUES((SELECT seq FROM aud_eventos WHERE execucao_id=${event}),'ace_sessoes',${sess},'portal','INCLUSAO','EQUIPE',0);
INSERT INTO aud_alteracoes(evento_seq,tabela,registro_id,campo,operacao_registro,valor_novo,valor_omitido) VALUES((SELECT seq FROM aud_eventos WHERE execucao_id=${event}),'ace_sessoes',${sess},'token_hash','INCLUSAO',NULL,1);
`;}
export function limpar(p,anteriores=false){validar(p);const exec=q(anteriores?p.ids.limpeza_anterior:p.ids.limpeza_final);const filtro=`identidade_id IN (${identidade(p)}) AND encerrada_em IS NULL${anteriores?` AND expira_em>${AGORA}`:` AND id=${q(p.ids.sessao)} AND token_hash=${q(p.token_hash)}`}`;return `INSERT INTO aud_eventos(execucao_id,ocorrido_em,operacao_codigo,resultado,canal,entidade_tabela,entidade_id,detalhe_json) SELECT ${exec},${AGORA},'AUD.MANUTENCAO.REGISTRAR','SUCESSO','MANUTENCAO','pes_pessoas',${q(p.pessoa)},json_object('motivo','Encerramento dirigido de sessoes da pessoa ficticia do ensaio HTTP','arquivo','sessao_http_fixture_p3.mjs','sessoes',(SELECT count(*) FROM ace_sessoes WHERE ${filtro})) WHERE EXISTS(SELECT 1 FROM ace_sessoes WHERE ${filtro}) AND NOT EXISTS(SELECT 1 FROM aud_eventos WHERE execucao_id=${exec});
UPDATE ace_sessoes SET encerrada_em=${AGORA},motivo_encerramento='SAIDA' WHERE ${filtro} AND EXISTS(SELECT 1 FROM aud_eventos WHERE execucao_id=${exec});
`;}
export function consultaFecho(p){validar(p);return `SELECT
 (SELECT count(*) FROM ace_sessoes WHERE id=${q(p.ids.sessao)}) sessao_existente,
 (SELECT count(*) FROM aud_eventos WHERE execucao_id=${q(p.ids.evento)}) evento_existente,
 (SELECT count(*) FROM ace_sessoes WHERE id=${q(p.ids.sessao)} AND identidade_id IN (${identidade(p)}) AND token_hash=${q(p.token_hash)} AND portal='EQUIPE') sessao_correta,
 (SELECT count(*) FROM ace_sessoes WHERE id=${q(p.ids.sessao)} AND encerrada_em IS NOT NULL AND motivo_encerramento='SAIDA') sessao_encerrada,
 (SELECT count(*) FROM aud_eventos WHERE execucao_id=${q(p.ids.evento)} AND canal='MANUTENCAO' AND operacao_codigo='AUD.MANUTENCAO.REGISTRAR' AND entidade_tabela='ace_sessoes' AND entidade_id=${q(p.ids.sessao)}) carga_auditada,
 (SELECT count(*) FROM aud_alteracoes WHERE evento_seq=(SELECT seq FROM aud_eventos WHERE execucao_id=${q(p.ids.evento)})) alteracoes_carga,
 (SELECT count(*) FROM aud_eventos WHERE sessao_id=${q(p.ids.sessao)} AND operacao_codigo='ACE.SESSAO.ENCERRAR' AND resultado='SUCESSO') saidas_api,
 (SELECT count(*) FROM aud_eventos e WHERE sessao_id=${q(p.ids.sessao)} AND operacao_codigo='ACE.ACESSO.NEGAR' AND resultado='NEGADO' AND motivo_codigo='SESSAO_INVALIDA' AND EXISTS(SELECT 1 FROM aud_eventos s WHERE s.sessao_id=e.sessao_id AND s.operacao_codigo='ACE.SESSAO.ENCERRAR' AND s.resultado='SUCESSO' AND s.seq<e.seq)) recusas_cookie_antigo,
 (SELECT count(*) FROM aud_eventos WHERE sessao_id=${q(p.ids.sessao)} AND operacao_codigo='ACE.SESSAO.INICIAR') logins_google_nesta_sessao,
 (SELECT count(*) FROM ace_sessoes WHERE identidade_id IN (${identidade(p)}) AND encerrada_em IS NULL AND expira_em>${AGORA}) sessoes_ativas,
 (SELECT count(*) FROM ace_atribuicoes WHERE pessoa_id=${q(p.pessoa)} AND revogada_em IS NULL) perfis_teste`;
}
export function fechoValido(r){return r?.sessao_correta===1&&r.sessao_encerrada===1&&r.carga_auditada===1&&r.alteracoes_carga===2&&r.saidas_api===1&&r.recusas_cookie_antigo===1&&r.logins_google_nesta_sessao===0&&r.sessoes_ativas===0&&r.perfis_teste===0;}
