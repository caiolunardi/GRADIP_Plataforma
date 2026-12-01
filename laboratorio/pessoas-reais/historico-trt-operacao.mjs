// Modo do operador que importa o histórico do Trancamento Total na base real
// (ImportarPessoas.ps1 -HistoricoTrt <csv>). Sem -Executar, só lê o banco e
// grava o plano na pasta privada. Com -Executar: backup do D1, carga em
// grupos de pedidos inteiros e conferência. Nenhum e-mail, nenhum deploy.
import {readFileSync,writeFileSync,existsSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {randomBytes} from 'node:crypto';
import {hash} from './importacao.mjs';
import {planejarHistorico,sqlPedidoHistorico} from './historico-trt.mjs';

const fail=m=>{throw new Error(m);};
export const ARQUIVO_SEGREDO='segredo-migracao-privado.txt';
const POR_ARQUIVO=10;

// O segredo da migração (HMAC dos IDs derivados) nasce uma vez e fica na
// pasta privada: o mesmo CSV gera sempre os mesmos IDs.
export function segredoDaMigracao(privada){
 const p=join(privada,ARQUIVO_SEGREDO);
 if(!existsSync(p))writeFileSync(p,randomBytes(48).toString('base64url')+'\n',{mode:0o600});
 const s=readFileSync(p,'utf8').trim();if(s.length<32)fail('SEGREDO_DA_MIGRACAO_INVALIDO');return s;
}

export async function importarHistoricoTrt({csvPath,privada,saida,consulta,sql,wr,executar,agora=()=>new Date().toISOString()}){
 if(!csvPath||!existsSync(csvPath))fail('CSV_DO_HISTORICO_AUSENTE');
 const bytes=readFileSync(csvPath),lote=hash(bytes),segredo=segredoDaMigracao(privada);
 const retrato={pessoas:await consulta('SELECT id,numero_usp FROM pes_pessoas WHERE incorporada_por_id IS NULL'),emails:await consulta('SELECT endereco,pessoa_id FROM pes_emails'),
  existentes:(await consulta("SELECT id FROM sol_solicitacoes WHERE tipo_codigo='TRT' AND origem='MIGRACAO'")).map(x=>x.id)};
 const plano=planejarHistorico(bytes.toString('utf8'),{segredo,retrato,lote});
 const arquivo=join(saida,'historico-trt-plano-'+lote.slice(0,12)+'-privado.json');
 writeFileSync(arquivo,JSON.stringify({resumo:plano.resumo,divergencias:plano.divergencias,pedidos:plano.pedidos},null,2),{mode:0o600});
 if(!executar)return {historico_trt:'PLANO',...plano.resumo,escritas_remotas:0,emails_enviados:0,plano_privado:arquivo};
 if(!plano.pedidos.length)return {historico_trt:'NADA_A_IMPORTAR',...plano.resumo,escritas_remotas:0,emails_enviados:0};
 const backup=join(saida,'backup-antes-historico-trt-'+agora().replace(/[:.]/g,'-')+'.sql');
 await wr(['d1','export','BANCO','--remote','--output',backup]);
 if(!existsSync(backup)||statSync(backup).size<1000||!readFileSync(backup,'utf8').includes('sol_solicitacoes'))fail('BACKUP_VAZIO_OU_INCOMPLETO');
 const instante=agora();
 // Pedidos inteiros por arquivo: uma retomada nunca acha meio pedido.
 for(let i=0;i<plano.pedidos.length;i+=POR_ARQUIVO)await sql('07-historico-trt-'+String(i/POR_ARQUIVO).padStart(3,'0'),plano.pedidos.slice(i,i+POR_ARQUIVO).flatMap(p=>sqlPedidoHistorico(p,{lote,agora:instante})));
 const ids=plano.pedidos.map(p=>"'"+p.id+"'").join(',');
 const migrados=(await consulta(`SELECT count(*) AS n FROM sol_eventos WHERE tipo_evento_codigo='MIGRADA' AND solicitacao_id IN (${ids})`))[0].n;
 if(migrados!==plano.pedidos.length)fail('HISTORICO_INCOMPLETO');
 if((await consulta('PRAGMA foreign_key_check')).length)fail('VIOLACAO_FK');
 return {historico_trt:'OK',...plano.resumo,importados:migrados,backup:'PRESERVADO_PRIVADAMENTE',emails_enviados:0,plano_privado:arquivo};
}
