// Modo do operador que importa o histórico da Abertura de Habilitações na
// base real (ImportarPessoas.ps1 -HistoricoHab <csv> [-AbaHistorica]
// [-ConcluirSemSituacao]). Mesmo molde do TT: sem -Executar, só lê o banco e
// grava o plano na pasta privada; com -Executar, backup do D1, carga em
// grupos de pedidos inteiros e conferência. Nenhum e-mail, nenhum deploy.
import {readFileSync,writeFileSync,existsSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {hash} from './importacao.mjs';
import {segredoDaMigracao} from './historico-trt-operacao.mjs';
import {planejarHistoricoHab,sqlPedidoHistoricoHab} from './historico-hab.mjs';

const fail=m=>{throw new Error(m);};
const POR_ARQUIVO=10;

export async function importarHistoricoHab({csvPath,aba='ATUAL',concluirSemSituacao=false,privada,saida,consulta,sql,wr,executar,agora=()=>new Date().toISOString()}){
 if(!csvPath||!existsSync(csvPath))fail('CSV_DO_HISTORICO_AUSENTE');
 if((await consulta("SELECT count(*) AS n FROM sqlite_master WHERE type='table' AND name='hab_pedidos'"))[0].n!==1)fail('MIGRATION_0052_AUSENTE_RODE_ATUALIZAR_PORTAIS');
 const bytes=readFileSync(csvPath),lote=hash(bytes),segredo=segredoDaMigracao(privada);
 const retrato={pessoas:await consulta('SELECT id,numero_usp FROM pes_pessoas WHERE incorporada_por_id IS NULL'),emails:await consulta('SELECT endereco,pessoa_id FROM pes_emails'),
  existentes:(await consulta("SELECT id FROM sol_solicitacoes WHERE tipo_codigo='HAB' AND origem='MIGRACAO'")).map(x=>x.id)};
 const plano=planejarHistoricoHab(bytes.toString('utf8'),{segredo,retrato,lote,aba,concluirSemSituacao});
 const arquivo=join(saida,'historico-hab-'+aba.toLowerCase()+'-plano-'+lote.slice(0,12)+'-privado.json');
 writeFileSync(arquivo,JSON.stringify({resumo:plano.resumo,divergencias:plano.divergencias,pedidos:plano.pedidos},null,2),{mode:0o600});
 if(!executar)return {historico_hab:'PLANO',...plano.resumo,escritas_remotas:0,emails_enviados:0,plano_privado:arquivo};
 if(!plano.pedidos.length)return {historico_hab:'NADA_A_IMPORTAR',...plano.resumo,escritas_remotas:0,emails_enviados:0};
 const backup=join(saida,'backup-antes-historico-hab-'+agora().replace(/[:.]/g,'-')+'.sql');
 await wr(['d1','export','BANCO','--remote','--output',backup]);
 if(!existsSync(backup)||statSync(backup).size<1000||!readFileSync(backup,'utf8').includes('sol_solicitacoes'))fail('BACKUP_VAZIO_OU_INCOMPLETO');
 const instante=agora();
 // Pedidos inteiros por arquivo: uma retomada nunca acha meio pedido.
 for(let i=0;i<plano.pedidos.length;i+=POR_ARQUIVO)await sql('08-historico-hab-'+aba.toLowerCase()+'-'+String(i/POR_ARQUIVO).padStart(3,'0'),plano.pedidos.slice(i,i+POR_ARQUIVO).flatMap(p=>sqlPedidoHistoricoHab(p,{lote,agora:instante})));
 const ids=plano.pedidos.map(p=>"'"+p.id+"'").join(',');
 const migrados=(await consulta(`SELECT count(*) AS n FROM sol_eventos WHERE tipo_evento_codigo='MIGRADA' AND solicitacao_id IN (${ids})`))[0].n;
 if(migrados!==plano.pedidos.length)fail('HISTORICO_INCOMPLETO');
 if((await consulta('PRAGMA foreign_key_check')).length)fail('VIOLACAO_FK');
 return {historico_hab:'OK',...plano.resumo,importados:migrados,backup:'PRESERVADO_PRIVADAMENTE',emails_enviados:0,plano_privado:arquivo};
}
