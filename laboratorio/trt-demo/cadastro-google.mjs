// Configuração nominal privada e carga exclusiva do D1 do piloto.
// Nenhuma conta real, token ou credencial Google consta neste arquivo.
import {createHash} from 'node:crypto';
export const IDS={pessoa:'00000000-0000-4000-8000-000000090003',vinculo:'00000000-0000-4000-8000-000000090023',atribuicao:'00000000-0000-4000-8000-000000090033'};
export function conferirCadastro(c){
 if(!c||!/^[a-z0-9_-]+\.apps\.googleusercontent\.com$/i.test(c.google_client_id??''))throw new Error('CLIENTE_GOOGLE_AUSENTE_OU_INVALIDO');
 if(typeof c.email!=='string'||!/^[a-z0-9._+-]+@usp\.br$/i.test(c.email))throw new Error('EMAIL_INSTITUCIONAL_INVALIDO');
 if(typeof c.nome!=='string'||!c.nome.trim()||c.nome.length>500||/[\u0000-\u001f]/.test(c.nome))throw new Error('NOME_DE_TESTE_INVALIDO');
 if(!/^[0-9]{1,15}$/.test(c.numero_usp??''))throw new Error('NUMERO_USP_DE_TESTE_INVALIDO');
 if(!Number.isInteger(c.ingresso_ano)||c.ingresso_ano<2000||c.ingresso_ano>new Date().getFullYear()||![1,2].includes(c.ingresso_semestre))throw new Error('INGRESSO_DE_TESTE_INVALIDO');
 return {...c,email:c.email.toLowerCase(),nome:c.nome.trim()};
}
const q=s=>"'"+String(s).replaceAll("'","''")+"'";
export const hashCadastro=c=>createHash('sha256').update(JSON.stringify([c.google_client_id,c.email,c.nome,c.numero_usp,c.ingresso_ano,c.ingresso_semestre])).digest('hex');
export function sqlCadastro(config){
 const c=conferirCadastro(config),now="strftime('%Y-%m-%dT%H:%M:%fZ','now')",p=q(IDS.pessoa),v=q(IDS.vinculo),a=q(IDS.atribuicao);
 const normalizado=c.nome.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
 return [
  'CREATE TABLE IF NOT EXISTS demo_cadastros (id INTEGER PRIMARY KEY CHECK(id=1), pessoa_id TEXT NOT NULL REFERENCES pes_pessoas(id), hash_config TEXT NOT NULL, registrado_em TEXT NOT NULL, origem TEXT NOT NULL, identidade_id TEXT NULL REFERENCES ace_identidades(id), vinculo_confirmado_em TEXT NULL)',
  "INSERT INTO pes_pessoas (id,nome,nome_normalizado,numero_usp,origem,criada_em,atualizada_em) VALUES ("+p+","+q(c.nome)+","+q(normalizado)+","+q(c.numero_usp)+",'EQUIPE',"+now+","+now+")",
  "INSERT INTO pes_emails (endereco,pessoa_id,tipo,principal,origem,registrado_em) VALUES ("+q(c.email)+","+p+",'INSTITUCIONAL',1,'EQUIPE',"+now+")",
  "INSERT INTO pes_vinculos (id,pessoa_id,tipo_codigo,origem,registrado_em) VALUES ("+v+","+p+",'ALUNO','EQUIPE',"+now+")",
  "INSERT INTO pes_vinculos_aluno (vinculo_id,ingresso_ano,ingresso_semestre) VALUES ("+v+","+c.ingresso_ano+","+c.ingresso_semestre+")",
  "INSERT INTO ace_atribuicoes (id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES ("+a+","+p+",'trt','ADMINISTRADOR',"+now+","+now+","+p+")",
  "UPDATE ace_sessoes SET encerrada_em="+now+",motivo_encerramento='REVOGACAO' WHERE encerrada_em IS NULL AND identidade_id IN (SELECT id FROM ace_identidades WHERE sujeito IN ('demonstracao-aluna-20261130','demonstracao-equipe-20261130'))",
  "UPDATE ace_identidades SET bloqueada_em="+now+",bloqueio_motivo='Persona fictícia desativada na troca para Google real.',versao=versao+1 WHERE bloqueada_em IS NULL AND sujeito IN ('demonstracao-aluna-20261130','demonstracao-equipe-20261130')",
  "INSERT INTO demo_cadastros (id,pessoa_id,hash_config,registrado_em,origem) VALUES (1,"+p+","+q(hashCadastro(c))+","+now+",'CADASTRO_ACADEMICO_TESTE_AGUARDANDO_GOOGLE')"
 ];
}

export function sqlConfirmacao(config){
 const c=conferirCadastro(config),p=q(IDS.pessoa),email=q(c.email),now="strftime('%Y-%m-%dT%H:%M:%fZ','now')";
 const valida="SELECT i.id FROM ace_identidades AS i WHERE i.provedor='GOOGLE' AND i.email_login="+email+" AND i.pessoa_id="+p+" AND i.dominio_hospedado='usp.br' AND i.bloqueada_em IS NULL AND i.vinculacao IN ('AUTOMATICA','MANUAL') AND EXISTS (SELECT 1 FROM aud_eventos AS e JOIN ace_sessoes AS s ON s.id=e.sessao_id WHERE e.ator_identidade_id=i.id AND e.operacao_codigo='ACE.SESSAO.INICIAR' AND e.resultado='SUCESSO' AND s.portal='ALUNO') AND EXISTS (SELECT 1 FROM demo_cadastros WHERE id=1 AND pessoa_id="+p+" AND hash_config="+q(hashCadastro(c))+")";
 return [
  "UPDATE ace_identidades SET vinculacao='MANUAL',versao=versao+1 WHERE vinculacao='AUTOMATICA' AND id IN ("+valida+")",
  "UPDATE demo_cadastros SET identidade_id=("+valida+"),vinculo_confirmado_em=coalesce(vinculo_confirmado_em,"+now+") WHERE id=1 AND hash_config="+q(hashCadastro(c))+" AND EXISTS ("+valida+")"
 ];
}
