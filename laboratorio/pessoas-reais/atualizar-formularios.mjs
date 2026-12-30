// Atualização aditiva do calendário. Não importa pessoas nem recria janelas.
import {readFileSync,readdirSync,writeFileSync,mkdirSync,existsSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {checksum,checksumDeclarado} from '../../docs/banco/ferramentas/migracoes.mjs';
import {hash} from './importacao.mjs';
import {lerBase,acessosEfetivos,diferencasDeAcesso,ganhosNaEstrutura} from './acessos-efetivos.mjs';
export const MIGRATION_FORMULARIOS='0050_ins_formularios.sql';
// Migrations posteriores à 0050, só de dados de referência, que o
// -AtualizarPortais aplica com backup e conferência de preservação.
export const MIGRATIONS_ADITIVAS=['0051_trt_indeferimento.sql','0052_hab_abertura_habilitacoes.sql','0053_ec_catalogo_disciplinas.sql','0054_pes_exportacao.sql','0055_ec_disciplinas_completas.sql','0056_exc_exclusao_disciplinas.sql','0057_trp_trancamento_parcial.sql','0058_rc_regras_curriculares.sql','0059_doc_anexos_na_pasta_do_aluno.sql','0060_doc_anexos_dos_formularios.sql','0061_col_pedidos_colacao.sql','0062_dip_processos_diplomas.sql','0063_doc_provisorios_e_leituras.sql','0064_ec_estrutura_curricular.sql','0065_busp_segunda_via.sql','0066_pes_telefones.sql','0067_busp_cancelamento.sql','0068_mix_matricula_intercambistas.sql','0069_ins_unidades_setores.sql','0070_gh_grade_horaria.sql','0071_gh_historico.sql','0072_aud_imutabilidade.sql','0073_doc_aluno_abre_anexo.sql','0074_busp_equipe_abre_anexo.sql','0075_doc_conferencia_no_uso.sql','0076_ins_setores_gerenciador.sql','0077_ace_areas_permissao.sql','0078_ace_menu_subsistemas.sql','0079_gh_grade_publicada.sql','0080_gh_edicao_no_semestre.sql','0081_ate_cargos_e_configuracao.sql','0082_ate_responsabilidade.sql','0083_cha_chamados.sql'];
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
// Serviços que as migrations aditivas cadastram, todos fechados até a equipe
// programar a janela: 'HAB' (0052), 'EXC' (0056), 'TRP' (0057), 'COL' (0061),
// 'BUSP' (0065), 'MIX_INC' e 'MIX_EXC' (0068). A conferência de preservação
// vale para todos os outros serviços.
const SERVICOS_NOVOS="('HAB','EXC','TRP','COL','BUSP','MIX_INC','MIX_EXC')";
// ace_identidades (08/12/2026): o login de quem usa o portal durante a
// atualização muda o último acesso, o e-mail de login e a versão da conta, e
// o primeiro login cria a conta. Isso é uso, não cadastro: o retrato da conta
// fica só com as colunas que o login não toca e só com as contas que já
// existiam no instante do retrato inicial (o corte). Antes disso, um login no
// meio da atualização parava tudo em CADASTROS_OU_CALENDARIO_DIVERGENTES.
const CONTA_ESTAVEL='id,provedor,sujeito,pessoa_id,unidade_id,vinculacao,primeiro_acesso_em,bloqueada_em,bloqueio_motivo';
const ISO=/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/;
const leituraPreservada=(t,corte)=>{
 if(t==='ins_servicos')return 'SELECT * FROM ins_servicos WHERE codigo NOT IN '+SERVICOS_NOVOS+' ORDER BY 1,2';
 if(t==='ace_identidades'){if(!ISO.test(corte??''))falhar('CORTE_INVALIDO');return `SELECT ${CONTA_ESTAVEL} FROM ace_identidades WHERE primeiro_acesso_em < '${corte}' ORDER BY 1,2`;}
 return 'SELECT * FROM '+t+' ORDER BY 1,2';
};
// Retrato das tabelas preservadas. Uma migration aditiva pode acrescentar
// coluna a uma tabela preservada (a 0066 põe os telefones em pes_contatos):
// a coluna nova não conta, mas qualquer linha a mais, a menos ou com valor
// diferente nas colunas que já existiam conta. Sem 'colunas', o retrato usa
// as colunas atuais e devolve-as para a conferência depois da migration.
export function retratoPreservado(consulta,colunas=null,corte=new Date().toISOString(),excluir=[]){
 const tabelas={},vistas={};
 for(const t of preservadas.filter(t=>!excluir.includes(t))){
  const linhas=consulta(leituraPreservada(t,corte));
  const proprias=colunas?.[t]??[...new Set(linhas.flatMap(l=>Object.keys(l)))];
  vistas[t]=proprias;
  tabelas[t]=colunas?.[t]?linhas.map(l=>Object.fromEntries(proprias.filter(k=>k in l).map(k=>[k,l[k]]))):linhas;
 }
 return {hash:hash(JSON.stringify(tabelas)),colunas:vistas,corte};
}
export function atualizarFormularios({consulta,wr,raiz,saida,estado,save,controle,gravar}){
 if(conferirMigrations(consulta,raiz,{aceitarAnterior:true})>=18)return 0;
 estado.formularios??={};const corte=estado.formularios.corte??new Date().toISOString(),retrato=()=>hash(JSON.stringify(Object.fromEntries(preservadas.map(t=>[t,consulta(leituraPreservada(t,corte))]))));
 const antes=retrato();
 const f=estado.formularios;
 if(f.backup){if(!existsSync(f.backup.arquivo)||hash(readFileSync(f.backup.arquivo))!==f.backup.sha256)falhar('BACKUP_FORMULARIOS_DIVERGENTE');
  // Uma tentativa interrompida antes da migration só reutiliza o backup da mesma base.
  if(f.preservacao!==antes)falhar('BASE_MUDOU_APOS_BACKUP_FORMULARIOS');
 }else{
  const arquivo=join(saida,'backup-formularios-'+new Date().toISOString().replace(/[:.]/g,'-')+'.sql');
  wr(['d1','export','BANCO','--remote','--output',arquivo]);
  if(!existsSync(arquivo)||statSync(arquivo).size<1000||!readFileSync(arquivo,'utf8').includes('pes_pessoas'))falhar('BACKUP_FORMULARIOS_INCOMPLETO');
  f.backup={arquivo,sha256:hash(readFileSync(arquivo))};f.preservacao=antes;f.corte=corte;save();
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
export const MIGRATION_MENU='0078_ace_menu_subsistemas.sql';
// Relatório da 0078 na pasta de saída; qualquer diferença fora do previsto
// para (o backup tirado antes permite voltar).
export function conferirAcessos0078(antes,depois,saida){
 const dif=diferencasDeAcesso(antes,depois),ganhos=ganhosNaEstrutura(antes);
 writeFileSync(join(saida,'acessos-0078.json'),JSON.stringify({contas:Object.keys(antes).length,diferencas:dif,estrutura_pelo_catalogo:ganhos},null,1));
 console.log('Menu novo (0078): '+Object.keys(antes).length+' conta(s) conferida(s), '+dif.length+' diferença(s) de acesso.'+(ganhos.length?' '+ganhos.length+' conta(s) passam a abrir a Estrutura curricular pelo nível que tinham no Catálogo de disciplinas.':''));
 if(dif.length)falhar('ACESSOS_EFETIVOS_DIVERGENTES');
}
// Com 'pontoDeRetorno' (publicar.mjs), o retorno é o do próprio D1 (Time
// Travel), e nenhuma cópia dos cadastros sai da Cloudflare.
export function aplicarMigrationsAditivas({consulta,wr,raiz,saida,estado,save,controle,gravar,pontoDeRetorno}){
 const todas=migrationsEsperadas(raiz),feitas=conferirMigrations(consulta,raiz,{aceitarAditivas:true});
 const pendentes=todas.slice(feitas).map(m=>m.nome);if(!pendentes.length)return 0;
 if(!pendentes.every(n=>MIGRATIONS_ADITIVAS.includes(n)))falhar('MIGRATION_NAO_ADITIVA');
 const chave=pendentes.join(',');
 estado.aditivas??={};const a=estado.aditivas[chave]??={};
 // A retomada usa o mesmo corte das contas, para a mesma base dar o mesmo retrato.
 // A 0078 (menu reorganizado, 10/12/2026) reescreve as regras do portal sem
 // mudar o acesso de ninguém: ace_portal_acessos sai do retrato e a
 // conferência passa a ser conta por conta, pelo nível efetivo de cada menu.
 const menu0078=pendentes.includes(MIGRATION_MENU);const excluir=menu0078?['ace_portal_acessos']:[];
 const inicial=retratoPreservado(consulta,null,a.corte??new Date().toISOString(),excluir),antes=inicial.hash;
 if(a.backup){if(!existsSync(a.backup.arquivo)||hash(readFileSync(a.backup.arquivo))!==a.backup.sha256)falhar('BACKUP_ADITIVAS_DIVERGENTE');if(a.preservacao!==antes)falhar('BASE_MUDOU_APOS_BACKUP_ADITIVAS');}
 else if(pontoDeRetorno){a.backup={ponto:pontoDeRetorno()};a.preservacao=antes;a.corte=inicial.corte;save();}
 else{
  const arquivo=join(saida,'backup-migrations-'+new Date().toISOString().replace(/[:.]/g,'-')+'.sql');
  wr(['d1','export','BANCO','--remote','--output',arquivo]);
  if(!existsSync(arquivo)||statSync(arquivo).size<1000||!readFileSync(arquivo,'utf8').includes('pes_pessoas'))falhar('BACKUP_ADITIVAS_INCOMPLETO');
  a.backup={arquivo,sha256:hash(readFileSync(arquivo))};a.preservacao=antes;a.corte=inicial.corte;save();
 }
 const acessosAntes=menu0078?acessosEfetivos(lerBase(consulta),'antigo'):null;
 const pasta=join(saida,'migrations-aditivas-'+pendentes.map(n=>n.slice(0,4)).join('-'));mkdirSync(pasta,{recursive:true});
 for(const n of pendentes)writeFileSync(join(pasta,n),readFileSync(join(raiz,'migrations',n),'utf8').replace(/\r\n?/g,'\n'));
 if(JSON.stringify(readdirSync(pasta).filter(n=>n.endsWith('.sql')).sort())!==JSON.stringify(pendentes))falhar('PASTA_DE_MIGRATION_DIVERGENTE');
 const config=JSON.parse(readFileSync(controle,'utf8'));
 try{gravar(controle,{...config,d1_databases:config.d1_databases.map(b=>({...b,migrations_dir:pasta}))});wr(['d1','migrations','apply','BANCO','--remote']);}
 finally{gravar(controle,config);}
 conferirMigrations(consulta,raiz);
 if(retratoPreservado(consulta,inicial.colunas,inicial.corte,excluir).hash!==antes)falhar('CADASTROS_OU_CALENDARIO_DIVERGENTES');
 if(menu0078)conferirAcessos0078(acessosAntes,acessosEfetivos(lerBase(consulta),'novo'),saida);
 if(consulta('PRAGMA foreign_key_check').length)falhar('VIOLACAO_FK');
 a.aplicadas=pendentes;a.concluida_em=new Date().toISOString();save();return pendentes.length;
}
