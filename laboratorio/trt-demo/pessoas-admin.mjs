// Preparo do administrador da instância beta. Config nominal é privada.
// A âncora exige identidade criada por login Google real e já confirmada.
import {randomUUID} from 'node:crypto';
import {IDS,conferirCadastro,hashCadastro} from './cadastro-google.mjs';
const q=s=>"'"+String(s).replaceAll("'","''")+"'";
export const SETOR_ADMIN='00000000-0000-4000-8000-000000090041';
export const VINCULO_ADMIN='00000000-0000-4000-8000-000000090042';
export function sqlVinculoAdministrador(){const now="strftime('%Y-%m-%dT%H:%M:%fZ','now')",p=q(IDS.pessoa),setor=q(SETOR_ADMIN);return [
 `INSERT INTO ins_unidades(id,sigla,nome,ambito,tipo_codigo,criada_em,atualizada_em) SELECT ${setor},'GRADIP','Serviço de Graduação','IPUSP','SETOR',${now},${now} WHERE NOT EXISTS(SELECT 1 FROM ins_unidades WHERE sigla='GRADIP' AND ambito='IPUSP')`,
 `INSERT INTO pes_vinculos(id,pessoa_id,tipo_codigo,unidade_id,cargo,origem,registrado_em) SELECT ${q(VINCULO_ADMIN)},${p},'SERVIDOR',(SELECT id FROM ins_unidades WHERE sigla='GRADIP' AND ambito='IPUSP'),'Administração do sistema','EQUIPE',${now} WHERE NOT EXISTS(SELECT 1 FROM pes_vinculos WHERE pessoa_id=${p} AND tipo_codigo IN ('SERVIDOR','DOCENTE') AND encerrado_em IS NULL)`
 ];}
export function sqlAdministrador(config,identidade,modulos){const c=conferirCadastro(config);if(!/^[0-9a-f-]{36}$/.test(identidade)||!Array.isArray(modulos)||modulos.some(m=>!/^[a-z][a-z0-9_]{1,15}$/.test(m)))throw new Error('PREPARO_MESTRE_INVALIDO');
 const p=q(IDS.pessoa),i=q(identidade),now="strftime('%Y-%m-%dT%H:%M:%fZ','now')";
 const valida=`EXISTS(SELECT 1 FROM ace_identidades AS i JOIN demo_cadastros AS c ON c.pessoa_id=i.pessoa_id WHERE i.id=${i} AND i.provedor='GOOGLE' AND i.pessoa_id=${p} AND i.email_login=${q(c.email)} AND i.dominio_hospedado='usp.br' AND i.bloqueada_em IS NULL AND i.vinculacao='MANUAL' AND c.id=1 AND c.hash_config=${q(hashCadastro(c))} AND EXISTS(SELECT 1 FROM aud_eventos WHERE ator_identidade_id=i.id AND operacao_codigo='ACE.SESSAO.INICIAR' AND resultado='SUCESSO')) AND NOT EXISTS(SELECT 1 FROM ace_mestres WHERE pessoa_id<>${p} OR identidade_id<>${i})`;
 return [
  "CREATE TABLE IF NOT EXISTS demo_pessoas_preparos(id INTEGER PRIMARY KEY CHECK(id=1),pessoa_id TEXT NOT NULL REFERENCES pes_pessoas(id),identidade_id TEXT NOT NULL REFERENCES ace_identidades(id),registrada_em TEXT NOT NULL,origem TEXT NOT NULL)",
  ...sqlVinculoAdministrador().map(s=>s+` AND ${valida}`),
  `INSERT INTO ace_mestres(pessoa_id,identidade_id,registrada_em) SELECT ${p},${i},${now} WHERE ${valida} AND NOT EXISTS(SELECT 1 FROM ace_mestres WHERE pessoa_id=${p})`,
  ...modulos.flatMap(m=>[
   `UPDATE ace_atribuicoes SET revogada_em=${now},revogada_por_pessoa_id=${p},motivo_revogacao='Preparo explícito da administração mestre.',versao=versao+1 WHERE pessoa_id=${p} AND modulo_codigo=${q(m)} AND revogada_em IS NULL AND (perfil_codigo<>'ADMINISTRADOR' OR escopo_unidade_id IS NOT NULL) AND ${valida}`,
   `INSERT INTO ace_atribuicoes(id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) SELECT ${q(randomUUID())},${p},${q(m)},'ADMINISTRADOR',${now},${now},${p} WHERE ${valida} AND EXISTS(SELECT 1 FROM ace_perfis WHERE modulo_codigo=${q(m)} AND codigo='ADMINISTRADOR' AND ativo=1) AND NOT EXISTS(SELECT 1 FROM ace_atribuicoes WHERE pessoa_id=${p} AND modulo_codigo=${q(m)} AND perfil_codigo='ADMINISTRADOR' AND escopo_unidade_id IS NULL AND revogada_em IS NULL)`
  ]),
  `INSERT INTO demo_pessoas_preparos(id,pessoa_id,identidade_id,registrada_em,origem) SELECT 1,${p},${i},${now},'OPERADOR_CONFIG_PRIVADA_LOGIN_GOOGLE_CONFERIDO' WHERE ${valida} AND NOT EXISTS(SELECT 1 FROM demo_pessoas_preparos WHERE id=1)`
 ];
}
