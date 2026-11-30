// Atualização aditiva do calendário. Não importa pessoas nem recria janelas.
import {readFileSync,readdirSync,writeFileSync,mkdirSync,existsSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {checksum,checksumDeclarado} from '../../docs/banco/ferramentas/migracoes.mjs';
import {hash} from './importacao.mjs';
export const MIGRATION_FORMULARIOS='0050_ins_formularios.sql';
const falhar=m=>{throw new Error(m);};
export function migrationsEsperadas(raiz){
 const nomes=readdirSync(join(raiz,'migrations')).filter(n=>n.endsWith('.sql')).sort();
 if(nomes.length!==18||nomes.at(-1)!==MIGRATION_FORMULARIOS)falhar('RECORTE_DE_MIGRATIONS_DIVERGENTE');
 return nomes.map(nome=>{const texto=readFileSync(join(raiz,'migrations',nome),'utf8');if(checksum(texto)!==checksumDeclarado(texto))falhar('CHECKSUM_LOCAL_DIVERGENTE');return{nome,checksum_sha256:checksum(texto)};});
}
export function conferirMigrations(consulta,raiz,{aceitarAnterior=false}={}){
 const todas=migrationsEsperadas(raiz),d1=consulta('SELECT name FROM d1_migrations ORDER BY name').map(r=>r.name),registro=consulta('SELECT nome,checksum_sha256 FROM sis_migracoes_registro ORDER BY nome');
 const esperado=aceitarAnterior&&d1.length===17?todas.slice(0,-1):todas;
 if(JSON.stringify(d1)!==JSON.stringify(esperado.map(x=>x.nome))||JSON.stringify(registro)!==JSON.stringify(esperado))falhar('MIGRATIONS_OU_CHECKSUMS_DIVERGENTES');
 return d1.length;
}
const preservadas=['pes_pessoas','pes_emails','pes_contatos','pes_vinculos','pes_vinculos_aluno','doc_pastas','doc_pastas_importadas','ins_unidades','ins_contatos_setor','ace_mestres','ace_identidades','ace_portal_acessos','ace_atribuicoes','ins_servicos','ins_janelas','ins_periodos_letivos'];
export function atualizarFormularios({consulta,wr,raiz,saida,estado,save,controle,gravar}){
 if(conferirMigrations(consulta,raiz,{aceitarAnterior:true})===18)return 0;
 const retrato=()=>hash(JSON.stringify(Object.fromEntries(preservadas.map(t=>[t,consulta('SELECT * FROM '+t+' ORDER BY 1,2')]))));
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
 conferirMigrations(consulta,raiz);
 if(retrato()!==antes)falhar('CADASTROS_OU_CALENDARIO_DIVERGENTES');
 if(consulta('PRAGMA foreign_key_check').length)falhar('VIOLACAO_FK');
 f.concluida=true;f.concluida_em=new Date().toISOString();save();return 1;
}
