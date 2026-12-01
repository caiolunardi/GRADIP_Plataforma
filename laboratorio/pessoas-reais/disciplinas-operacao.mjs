// Modo do operador que carrega a planilha DISCIPLINAS no catálogo
// (ImportarPessoas.ps1 -Disciplinas <arquivo.xlsx ou .csv> [-Plano]). Mesmo
// molde dos históricos: sem -Executar, só lê o banco e grava o plano na
// pasta privada; com -Executar, backup do D1, carga em grupos de
// disciplinas inteiras, requisitos por último e conferência. Nenhum
// e-mail, nenhum deploy, nenhum pedido tocado (EC-R22).
import {readFileSync,writeFileSync,existsSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {hash} from './importacao.mjs';
import {planejarDisciplinas,sqlCarga,sqlDisciplina,sqlRequisitos,CAMPOS} from './disciplinas.mjs';

const fail=m=>{throw new Error(m);};
const POR_ARQUIVO=40;
const existe=async(consulta,tabela)=>(await consulta(`SELECT count(*) AS n FROM sqlite_master WHERE type='table' AND name='${tabela}'`))[0].n===1;

export async function importarDisciplinas({csvPath,saida,consulta,sql,wr,executar,agora=()=>new Date().toISOString(),novoId=randomUUID}){
 if(!csvPath||!existsSync(csvPath))fail('ARQUIVO_DAS_DISCIPLINAS_AUSENTE');
 if(!await existe(consulta,'ec_disciplinas'))fail('MIGRATION_0053_AUSENTE_RODE_ATUALIZAR_PORTAIS');
 if(!await existe(consulta,'ec_ofertas'))fail('MIGRATION_0055_AUSENTE_RODE_ATUALIZAR_PORTAIS');
 const bytes=readFileSync(csvPath),lote=hash(bytes);
 const retrato={disciplinas:await consulta(`SELECT id,versao,${CAMPOS.join(',')} FROM ec_disciplinas`),anteriores:await consulta('SELECT disciplina_id,codigo FROM ec_codigos_anteriores'),
  ofertas:await consulta('SELECT curriculo_codigo,disciplina_id,tipo,periodo_ideal FROM ec_ofertas'),requisitos:await consulta('SELECT curriculo_codigo,disciplina_id,requisito_codigo,grupo,relacao FROM ec_requisitos'),
  curriculos:await consulta('SELECT codigo,curso_id,habilitacao_id FROM ec_curriculos'),
  habilitacoes:await consulta('SELECT h.id,h.curso_id,h.codigo_jupiter,h.nome_curto,h.ordem_principal,c.codigo_jupiter AS curso_codigo FROM ins_habilitacoes AS h JOIN ins_cursos AS c ON c.id=h.curso_id')};
 const plano=planejarDisciplinas(/\.csv$/i.test(csvPath)?bytes.toString('utf8'):bytes,{retrato,lote});
 const arquivo=join(saida,'disciplinas-plano-'+lote.slice(0,12)+'-privado.json');
 writeFileSync(arquivo,JSON.stringify({resumo:plano.resumo,divergencias:plano.divergencias,avisos:plano.avisos,
  alteradas:plano.disciplinas.filter(x=>x.acao==='ALTERADA').map(x=>({linha:x.linha,codigo:x.valores.codigo,mudancas:x.mudancas})),
  curriculos_novos:plano.curriculos_novos,disciplinas:plano.disciplinas},null,2),{mode:0o600});
 if(!executar)return {disciplinas:'PLANO',...resumoCurto(plano.resumo),escritas_remotas:0,emails_enviados:0,plano_privado:arquivo};
 const gravar=plano.disciplinas.filter(x=>x.acao!=='IGUAL');
 if(!gravar.length&&!plano.curriculos_novos.length)return {disciplinas:'NADA_A_IMPORTAR',...resumoCurto(plano.resumo),escritas_remotas:0,emails_enviados:0};
 const backup=join(saida,'backup-antes-disciplinas-'+agora().replace(/[:.]/g,'-')+'.sql');
 await wr(['d1','export','BANCO','--remote','--output',backup]);
 if(!existsSync(backup)||statSync(backup).size<1000||!readFileSync(backup,'utf8').includes('ec_disciplinas'))fail('BACKUP_VAZIO_OU_INCOMPLETO');
 const instante=agora(),carga=novoId();
 await sql('09-disciplinas-carga',sqlCarga({carga,lote,resumo:plano.resumo,agora:instante,curriculos_novos:plano.curriculos_novos}));
 for(let i=0;i<gravar.length;i+=POR_ARQUIVO)await sql('09-disciplinas-'+String(i/POR_ARQUIVO).padStart(3,'0'),gravar.slice(i,i+POR_ARQUIVO).flatMap(x=>sqlDisciplina(x,{carga,agora:instante})));
 const requisitos=sqlRequisitos(gravar);
 for(let i=0;i<requisitos.length;i+=200)await sql('09-disciplinas-requisitos-'+String(i/200).padStart(3,'0'),requisitos.slice(i,i+200));
 // Conferência: cada disciplina do plano foi gravada nesta carga e a oferta ficou como no arquivo.
 const gravadas=(await consulta(`SELECT count(*) AS n FROM ec_disciplinas WHERE importacao_id='${carga}'`))[0].n;
 if(gravadas!==gravar.length)fail('BASE_MUDOU_DURANTE_A_CARGA_REFACA_O_PLANO');
 const comOferta=plano.disciplinas.filter(x=>x.oferta);
 if(comOferta.length){
  const esperadas=comOferta.reduce((s,x)=>s+x.oferta.desejadas.length,0),reqEsperados=comOferta.reduce((s,x)=>s+x.oferta.desejadas.reduce((t,o)=>t+o.requisitos.length,0),0);
  const lista=comOferta.map(x=>`'${x.id}'`).join(','),cur=plano.resumo.oferta.curriculos.map(c=>`'${c}'`).join(',');
  const [o]=await consulta(`SELECT (SELECT count(*) FROM ec_ofertas WHERE disciplina_id IN (${lista}) AND curriculo_codigo IN (${cur})) AS ofertas,(SELECT count(*) FROM ec_requisitos WHERE disciplina_id IN (${lista}) AND curriculo_codigo IN (${cur})) AS requisitos`);
  if(o.ofertas!==esperadas||o.requisitos!==reqEsperados)fail('OFERTA_NAO_CONFERE_REFACA_O_PLANO');
 }
 if((await consulta('PRAGMA foreign_key_check')).length)fail('VIOLACAO_FK');
 const [t]=await consulta('SELECT (SELECT count(*) FROM ec_disciplinas) AS disciplinas,(SELECT count(*) FROM ec_ofertas) AS ofertas,(SELECT count(*) FROM ec_requisitos) AS requisitos,(SELECT count(*) FROM ec_curriculos) AS curriculos');
 return {disciplinas:'OK',...resumoCurto(plano.resumo),gravadas,total_no_catalogo:t.disciplinas,ofertas_na_base:t.ofertas,requisitos_na_base:t.requisitos,curriculos_na_base:t.curriculos,backup:'PRESERVADO_PRIVADAMENTE',emails_enviados:0,plano_privado:arquivo};
}
// O resumo vai inteiro para o plano privado; na tela, só as contagens.
function resumoCurto(r){const {por_universo,por_situacao,campos_alterados,...resto}=r;return resto;}
