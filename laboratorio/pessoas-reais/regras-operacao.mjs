// Modo do operador que carrega a planilha REGRAS_CURRICULARES
// (ImportarPessoas.ps1 -Regras <arquivo.xlsx> [-Plano]). Mesmo molde da
// carga das disciplinas: sem -Executar, só lê o banco e grava o plano na
// pasta privada; com -Executar, backup do D1, carga dos conjuntos novos e
// conferência. Conjunto que já está na base não é tocado (RC-R12).
// Nenhum e-mail, nenhum deploy, nenhum pedido tocado.
import {readFileSync,writeFileSync,existsSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {hash} from './importacao.mjs';
import {planejarRegras,sqlConjunto} from './regras.mjs';

const fail=m=>{throw new Error(m);};
const POR_ARQUIVO=10;
const existe=async(consulta,tabela)=>(await consulta(`SELECT count(*) AS n FROM sqlite_master WHERE type='table' AND name='${tabela}'`))[0].n===1;

export async function lerRetratoRegras(consulta){
 return {conjuntos:await consulta('SELECT id FROM rc_conjuntos'),ativos:await consulta("SELECT id,habilitacao_id,curriculo_codigo FROM rc_conjuntos WHERE estado='ATIVO'"),
  campos:await consulta('SELECT codigo,rotulo,ativo FROM rc_campos_parser'),
  habilitacoes:await consulta('SELECT h.id,h.codigo_jupiter,h.nome_curto,c.codigo_jupiter AS curso_codigo FROM ins_habilitacoes AS h JOIN ins_cursos AS c ON c.id=h.curso_id'),
  curriculos:await consulta('SELECT codigo,habilitacao_id FROM ec_curriculos'),disciplinas:await consulta('SELECT id,codigo,situacao FROM ec_disciplinas'),
  itens:await consulta("SELECT 'requisitos' AS lista,id FROM rc_requisitos_numericos UNION ALL SELECT 'grupos',id FROM rc_grupos UNION ALL SELECT 'disciplinas',id FROM rc_disciplinas_regra")};
}

export async function importarRegras({arquivo,saida,consulta,sql,wr,executar,agora=()=>new Date().toISOString()}){
 if(!arquivo||!existsSync(arquivo))fail('ARQUIVO_DAS_REGRAS_AUSENTE');
 if(!await existe(consulta,'rc_conjuntos'))fail('MIGRATION_0058_AUSENTE_RODE_ATUALIZAR_PORTAIS');
 const bytes=readFileSync(arquivo),lote=hash(bytes);
 const plano=planejarRegras(bytes,{retrato:await lerRetratoRegras(consulta)});
 const privado=join(saida,'regras-plano-'+lote.slice(0,12)+'-privado.json');
 writeFileSync(privado,JSON.stringify(plano,null,2),{mode:0o600});
 const tela={recusados:plano.conjuntos.filter(x=>x.acao==='RECUSADO').map(x=>({linha:x.linha,motivos:x.motivos.map(m=>m.motivo)})),
  ligacoes:plano.conjuntos.flatMap(x=>x.avisos.filter(a=>a.aviso==='ESTRUTURA_EM_TEXTO_LIGADA_AO_CURRICULO').map(a=>({conjunto:x.id,curriculo:a.curriculo})))};
 if(!executar)return {regras:'PLANO',...plano.resumo,...tela,escritas_remotas:0,emails_enviados:0,plano_privado:privado};
 const novos=plano.conjuntos.filter(x=>x.acao==='NOVO');
 if(!novos.length)return {regras:'NADA_A_IMPORTAR',...plano.resumo,...tela,escritas_remotas:0,emails_enviados:0};
 const backup=join(saida,'backup-antes-regras-'+agora().replace(/[:.]/g,'-')+'.sql');
 await wr(['d1','export','BANCO','--remote','--output',backup]);
 if(!existsSync(backup)||statSync(backup).size<1000||!readFileSync(backup,'utf8').includes('rc_conjuntos'))fail('BACKUP_VAZIO_OU_INCOMPLETO');
 // Instante com milissegundos (formato das colunas) e único por carga.
 const instante=agora();
 for(let i=0;i<novos.length;i+=POR_ARQUIVO)await sql('10-regras-'+String(i/POR_ARQUIVO).padStart(3,'0'),novos.slice(i,i+POR_ARQUIVO).flatMap(x=>sqlConjunto(x,{agora:instante})));
 // Conferência: cada conjunto novo foi gravado nesta carga, com todos os itens.
 const lista=novos.map(x=>`'${x.id.replaceAll("'","''")}'`).join(',');
 const [c]=await consulta(`SELECT (SELECT count(*) FROM rc_conjuntos WHERE id IN (${lista}) AND origem='PLANILHA' AND criado_em='${instante}') AS conjuntos,(SELECT count(*) FROM rc_requisitos_numericos WHERE conjunto_id IN (${lista})) AS requisitos,(SELECT count(*) FROM rc_grupos WHERE conjunto_id IN (${lista})) AS grupos,(SELECT count(*) FROM rc_disciplinas_regra WHERE conjunto_id IN (${lista})) AS disciplinas`);
 const r=plano.resumo;
 if(c.conjuntos!==novos.length||c.requisitos!==r.requisitos||c.grupos!==r.grupos||c.disciplinas!==r.disciplinas)fail('BASE_MUDOU_DURANTE_A_CARGA_REFACA_O_PLANO');
 if((await consulta('PRAGMA foreign_key_check')).length)fail('VIOLACAO_FK');
 const [t]=await consulta("SELECT count(*) AS conjuntos,sum(estado='ATIVO') AS ativos FROM rc_conjuntos");
 return {regras:'OK',...r,...tela,gravados:c.conjuntos,conjuntos_na_base:t.conjuntos,ativos_na_base:t.ativos,backup:'PRESERVADO_PRIVADAMENTE',emails_enviados:0,plano_privado:privado};
}
