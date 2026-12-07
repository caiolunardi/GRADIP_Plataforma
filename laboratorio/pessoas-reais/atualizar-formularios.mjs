// Atualização aditiva do calendário. Não importa pessoas nem recria janelas.
import {readFileSync,readdirSync,writeFileSync,mkdirSync,existsSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {checksum,checksumDeclarado} from '../../docs/banco/ferramentas/migracoes.mjs';
import {hash} from './importacao.mjs';
export const MIGRATION_FORMULARIOS='0050_ins_formularios.sql';
// Migrations posteriores à 0050, só de dados de referência, que o
// -AtualizarPortais aplica com backup e conferência de preservação.
export const MIGRATIONS_ADITIVAS=['0051_trt_indeferimento.sql','0052_hab_abertura_habilitacoes.sql','0053_ec_catalogo_disciplinas.sql','0054_pes_exportacao.sql','0055_ec_disciplinas_completas.sql','0056_exc_exclusao_disciplinas.sql','0057_trp_trancamento_parcial.sql','0058_rc_regras_curriculares.sql','0059_doc_anexos_na_pasta_do_aluno.sql','0060_doc_anexos_dos_formularios.sql','0061_col_pedidos_colacao.sql','0062_dip_processos_diplomas.sql','0063_doc_provisorios_e_leituras.sql','0064_ec_estrutura_curricular.sql','0065_busp_segunda_via.sql','0066_pes_telefones.sql','0067_busp_cancelamento.sql','0068_mix_matricula_intercambistas.sql'];
const falhar=m=>{throw new Error(m);};
export function migrationsEsperadas(raiz){
 const nomes=readdirSync(join(raiz,'migrations')).filter(n=>n.endsWith('.sql')).sort();
 if(nomes.length!==18+MIGRATIONS_ADITIVAS.length||nomes[17]!==MIGRATION_FORMULARIOS||JSON.stringify(nomes.slice(18))!==JSON.stringify(MIGRATIONS_ADITIVAS))falhar('RECORTE_DE_MIGRATIONS_DIVERGENTE');
 return nomes.map(nome=>{const texto=readFileSync(join(raiz,'migrations',nome),'utf8');if(checksum(texto)!==checksumDeclarado(texto))falhar('CHECKSUM_LOCAL_DIVERGENTE');return{nome,checksum_sha256:checksum(texto)};});
}
// O banco remoto tem um prefixo das migrations do repositório: todas, ou
// faltando a 0050 (aceitarAnterior) ou as aditivas (aceitarAditivas).
export function conferirMigrations(consulta,raiz,{aceitarAnterior=false,aceitarAditivas=false}={}){
 const todas=migrationsEsperadas(raiz),d1=consulta('SELECT name FROM d1_migrations ORDER BY name').map(r=>r.name),registro=consulta('SELECT nome,checksum_sha256 FROM sis_migracoes_registro ORDER BY nome');
 const minimo=aceitarAnterior?17:aceitarAditivas?18:todas.length,esperado=todas.slice(0,d1.length);
 if(d1.length<minimo||d1.length>todas.length||JSON.stringify(d1)!==JSON.stringify(esperado.map(x=>x.nome))||JSON.stringify(registro)!==JSON.stringify(esperado))falhar('MIGRATIONS_OU_CHECKSUMS_DIVERGENTES');
 return d1.length;
}
const preservadas=['pes_pessoas','pes_emails','pes_contatos','pes_vinculos','pes_vinculos_aluno','doc_pastas','doc_pastas_importadas','ins_unidades','ins_contatos_setor','ace_mestres','ace_identidades','ace_portal_acessos','ace_atribuicoes','ins_servicos','ins_janelas','ins_periodos_letivos'];
// A 0052 cadastra o serviço novo 'HAB' (Abertura de habilitação) e a 0056,
// o 'EXC' (Exclusão de disciplinas) e a 0057, o 'TRP' (Trancamento parcial),
// ambos fechados até programarem a janela; a
// conferência de preservação vale para todos os outros serviços.
const SERVICOS_NOVOS="('HAB','EXC','TRP','COL')";
const leituraPreservada=t=>t==='ins_servicos'?'SELECT * FROM ins_servicos WHERE codigo NOT IN '+SERVICOS_NOVOS+' ORDER BY 1,2':'SELECT * FROM '+t+' ORDER BY 1,2';
export function atualizarFormularios({consulta,wr,raiz,saida,estado,save,controle,gravar}){
 if(conferirMigrations(consulta,raiz,{aceitarAnterior:true})>=18)return 0;
 const retrato=()=>hash(JSON.stringify(Object.fromEntries(preservadas.map(t=>[t,consulta(leituraPreservada(t))]))));
 const antes=retrato();
 estado.formularios??={};const f=estado.formularios;
 if(f.backup){if(!existsSync(f.backup.arquivo)||hash(readFileSync(f.backup.arquivo))!==f.backup.sha256)falhar('BACKUP_FORMULARIOS_DIVERGENTE');
  // Uma tentativa interrompida antes da migration só reutiliza o backup da mesma base.
  if(f.preservacao!==antes)falhar('BASE_MUDOU_APOS_BACKUP_FORMULARIOS');
 }else{
  const arquivo=join(saida,'backup-formularios-'+new Date().toISOString().replace(/[:.]/g,'-')+'.sql');
  wr(['d1','export','BANCO','--remote','--output',arquivo]);
  if(!existsSync(arquivo)||statSync(arquivo).size<1000||!readFileSync(arquivo,'utf8').includes('pes_pessoas'))falhar('BACKUP_FORMULARIOS_INCOMPLETO');
  f.backup={arquivo,sha256:hash(readFileSync(arquivo))};f.preservacao=antes;save();
 }
 const pasta=join(saida,'migration-formularios');mkdirSync(pasta,{recursive:true});
 writeFileSync(join(pasta,MIGRATION_FORMULARIOS),readFileSync(join(raiz,'migrations',MIGRATION_FORMULARIOS),'utf8').replace(/\r\n?/g,'\n'));
 if(JSON.stringify(readdirSync(pasta).filter(n=>n.endsWith('.sql')).sort())!==JSON.stringify([MIGRATION_FORMULARIOS]))falhar('PASTA_DE_MIGRATION_DIVERGENTE');
 const config=JSON.parse(readFileSync(controle,'utf8'));
 try{gravar(controle,{...config,d1_databases:config.d1_databases.map(b=>({...b,migrations_dir:pasta}))});
  // A pasta isolada contém somente a adição revisada; outras migrations não entram.
  wr(['d1','migrations','apply','BANCO','--remote']);
 }finally{gravar(controle,config);}
 if(conferirMigrations(consulta,raiz,{aceitarAditivas:true})!==18)falhar('MIGRATIONS_OU_CHECKSUMS_DIVERGENTES');
 if(retrato()!==antes)falhar('CADASTROS_OU_CALENDARIO_DIVERGENTES');
 if(consulta('PRAGMA foreign_key_check').length)falhar('VIOLACAO_FK');
 f.concluida=true;f.concluida_em=new Date().toISOString();save();return 1;
}

// Aplica as migrations aditivas que faltam no banco remoto (estado novo do
// TT, 0051; Abertura de Habilitações, 0052): backup próprio antes, pasta isolada só com as pendentes, e
// conferência de que cadastros, acessos e calendário não mudaram. Retomada:
// o backup só é reaproveitado se a base continuar a mesma.
export function aplicarMigrationsAditivas({consulta,wr,raiz,saida,estado,save,controle,gravar}){
 const todas=migrationsEsperadas(raiz),feitas=conferirMigrations(consulta,raiz,{aceitarAditivas:true});
 const pendentes=todas.slice(feitas).map(m=>m.nome);if(!pendentes.length)return 0;
 if(!pendentes.every(n=>MIGRATIONS_ADITIVAS.includes(n)))falhar('MIGRATION_NAO_ADITIVA');
 const retrato=()=>hash(JSON.stringify(Object.fromEntries(preservadas.map(t=>[t,consulta(leituraPreservada(t))]))));
 const antes=retrato(),chave=pendentes.join(',');
 estado.aditivas??={};const a=estado.aditivas[chave]??={};
 if(a.backup){if(!existsSync(a.backup.arquivo)||hash(readFileSync(a.backup.arquivo))!==a.backup.sha256)falhar('BACKUP_ADITIVAS_DIVERGENTE');if(a.preservacao!==antes)falhar('BASE_MUDOU_APOS_BACKUP_ADITIVAS');}
 else{
  const arquivo=join(saida,'backup-migrations-'+new Date().toISOString().replace(/[:.]/g,'-')+'.sql');
  wr(['d1','export','BANCO','--remote','--output',arquivo]);
  if(!existsSync(arquivo)||statSync(arquivo).size<1000||!readFileSync(arquivo,'utf8').includes('pes_pessoas'))falhar('BACKUP_ADITIVAS_INCOMPLETO');
  a.backup={arquivo,sha256:hash(readFileSync(arquivo))};a.preservacao=antes;save();
 }
 const pasta=join(saida,'migrations-aditivas-'+pendentes.map(n=>n.slice(0,4)).join('-'));mkdirSync(pasta,{recursive:true});
 for(const n of pendentes)writeFileSync(join(pasta,n),readFileSync(join(raiz,'migrations',n),'utf8').replace(/\r\n?/g,'\n'));
 if(JSON.stringify(readdirSync(pasta).filter(n=>n.endsWith('.sql')).sort())!==JSON.stringify(pendentes))falhar('PASTA_DE_MIGRATION_DIVERGENTE');
 const config=JSON.parse(readFileSync(controle,'utf8'));
 try{gravar(controle,{...config,d1_databases:config.d1_databases.map(b=>({...b,migrations_dir:pasta}))});wr(['d1','migrations','apply','BANCO','--remote']);}
 finally{gravar(controle,config);}
 conferirMigrations(consulta,raiz);
 if(retrato()!==antes)falhar('CADASTROS_OU_CALENDARIO_DIVERGENTES');
 if(consulta('PRAGMA foreign_key_check').length)falhar('VIOLACAO_FK');
 a.aplicadas=pendentes;a.concluida_em=new Date().toISOString();save();return pendentes.length;
}
