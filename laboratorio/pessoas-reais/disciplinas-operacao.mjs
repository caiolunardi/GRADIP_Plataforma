// Modo do operador que carrega a planilha DISCIPLINAS no catálogo mínimo
// (ImportarPessoas.ps1 -Disciplinas <csv> [-Plano]). Mesmo molde dos
// históricos: sem -Executar, só lê o banco e grava o plano na pasta
// privada; com -Executar, backup do D1, carga em grupos de disciplinas
// inteiras e conferência. Nenhum e-mail, nenhum deploy, nenhum pedido
// tocado (EC-R22).
import {readFileSync,writeFileSync,existsSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {hash} from './importacao.mjs';
import {planejarDisciplinas,sqlCarga,sqlDisciplina,CAMPOS} from './disciplinas.mjs';

const fail=m=>{throw new Error(m);};
const POR_ARQUIVO=40;

export async function importarDisciplinas({csvPath,saida,consulta,sql,wr,executar,agora=()=>new Date().toISOString(),novoId=randomUUID}){
 if(!csvPath||!existsSync(csvPath))fail('CSV_DAS_DISCIPLINAS_AUSENTE');
 if((await consulta("SELECT count(*) AS n FROM sqlite_master WHERE type='table' AND name='ec_disciplinas'"))[0].n!==1)fail('MIGRATION_0053_AUSENTE_RODE_ATUALIZAR_PORTAIS');
 const bytes=readFileSync(csvPath),lote=hash(bytes);
 const retrato={disciplinas:await consulta(`SELECT id,versao,${CAMPOS.join(',')} FROM ec_disciplinas`),anteriores:await consulta('SELECT disciplina_id,codigo FROM ec_codigos_anteriores')};
 const plano=planejarDisciplinas(bytes.toString('utf8'),{retrato,lote});
 const arquivo=join(saida,'disciplinas-plano-'+lote.slice(0,12)+'-privado.json');
 writeFileSync(arquivo,JSON.stringify({resumo:plano.resumo,divergencias:plano.divergencias,avisos:plano.avisos,alteradas:plano.disciplinas.filter(x=>x.acao==='ALTERADA').map(x=>({linha:x.linha,codigo:x.valores.codigo,mudancas:x.mudancas})),disciplinas:plano.disciplinas},null,2),{mode:0o600});
 if(!executar)return {disciplinas:'PLANO',...plano.resumo,escritas_remotas:0,emails_enviados:0,plano_privado:arquivo};
 const gravar=plano.disciplinas.filter(x=>x.acao!=='IGUAL');
 if(!gravar.length)return {disciplinas:'NADA_A_IMPORTAR',...plano.resumo,escritas_remotas:0,emails_enviados:0};
 const backup=join(saida,'backup-antes-disciplinas-'+agora().replace(/[:.]/g,'-')+'.sql');
 await wr(['d1','export','BANCO','--remote','--output',backup]);
 if(!existsSync(backup)||statSync(backup).size<1000||!readFileSync(backup,'utf8').includes('ec_disciplinas'))fail('BACKUP_VAZIO_OU_INCOMPLETO');
 const instante=agora(),carga=novoId();
 await sql('09-disciplinas-carga',sqlCarga({carga,lote,resumo:plano.resumo,agora:instante}));
 for(let i=0;i<gravar.length;i+=POR_ARQUIVO)await sql('09-disciplinas-'+String(i/POR_ARQUIVO).padStart(3,'0'),gravar.slice(i,i+POR_ARQUIVO).flatMap(x=>sqlDisciplina(x,{carga,agora:instante})));
 const gravadas=(await consulta(`SELECT count(*) AS n FROM ec_disciplinas WHERE importacao_id='${carga}'`))[0].n;
 if(gravadas!==gravar.length)fail('BASE_MUDOU_DURANTE_A_CARGA_REFACA_O_PLANO');
 if((await consulta('PRAGMA foreign_key_check')).length)fail('VIOLACAO_FK');
 const total=(await consulta('SELECT count(*) AS n FROM ec_disciplinas'))[0].n;
 return {disciplinas:'OK',...plano.resumo,gravadas,total_no_catalogo:total,backup:'PRESERVADO_PRIVADAMENTE',emails_enviados:0,plano_privado:arquivo};
}
