// Alcance efetivo dos pedidos (Chamados, etapa 1B; ESC-R01 a ESC-R10).
// Um pedido é alcançado por quem responde por ele, pela chefia em exercício
// no setor do serviço, pela equipe quando o serviço está aberto a "Qualquer
// pessoa do setor", por quem tem consulta liberada (só leitura) e pelo mestre.
//
// Vale com as duas condições: a chave CHAMADOS_1B=ligada no Worker da equipe
// (sem ela, nenhum SQL deste arquivo entra) e a virada em vigor no banco
// (ate_viradas). Com a virada desligada, tudo responde como antes da 1B.
//
// A decisão é tomada uma vez por execução, no instante do banco, e fica em
// ate_alcances_em_curso até o fim do batch. A guarda, a classificação, o
// evento, as escritas e as listas leem dali: a autoridade registrada é a
// mesma que permitiu o ato (ressalva 03).
import {INSTANTE,MARCA} from '../../unidade.mjs';
import {PESSOA_DA_CONTA,caminhoDaColuna,regraPessoal,emVigor,exerceCargo,impedimentoDoCargo,vinculoNoSetor,editaServico,contaLiberada,chamados1aLigada} from '../../ate-regras.mjs';
import {mestreDaConta} from '../../portal-politica.mjs';

export const chamados1bLigada=(env={})=>chamados1aLigada(env)&&env?.CHAMADOS_1B==='ligada';
export const VIRADA_EM_VIGOR='coalesce((SELECT ligada FROM ate_viradas ORDER BY versao DESC LIMIT 1),0)=1';
// A chave dos chamados (etapa 2), gravada pelo mestre: DESLIGADA, EQUIPE ou
// ABERTA. Sem linha, desligada: vale o portal da 1B.
export const POSICAO_DOS_CHAMADOS="coalesce((SELECT posicao FROM cha_entradas ORDER BY versao DESC LIMIT 1),'DESLIGADA')";
export const CHAMADOS_LIGADOS=`${POSICAO_DOS_CHAMADOS}<>'DESLIGADA'`;

// ---- Pessoa e serviço ----
// Cargo em exercício no setor u que abre o serviço do menu (coluna). A regra
// pessoal 0, gravada pelo mestre, não é contornada pelo cargo (CAR-R05).
export const cargoNoServico=(p,u,menu,t)=>`(CASE WHEN ${regraPessoal(p,caminhoDaColuna(menu))}=0 THEN NULL WHEN ${exerceCargo(p,u,'TITULAR',t)} THEN 'TITULAR' WHEN ${exerceCargo(p,u,'SUBSTITUTA',t)} THEN 'SUBSTITUTA' END)`;
// Quem pode ficar com um pedido (ATE-R03): vínculo ativo no setor e edição no
// serviço, pelo menu ou pelo cargo; no assunto restrito, também estar na lista
// dele. Atribuir nunca dá permissão a ninguém.
export const podeAtender=(p,u,menu,cargo,servico)=>`(${vinculoNoSetor(p,u)} AND ((${cargo} IS NOT NULL AND ${contaLiberada(p)}) OR ${editaServico(p,menu,servico)}))`;

// ---- Pedido ----
export const responsavelDe=(o,id,s)=>`(SELECT ri.responsavel_pessoa_id FROM ate_itens AS ri WHERE ri.origem=${o} AND ri.origem_id=${id} AND ri.servico_codigo=${s})`;
export const versaoDoItem=(o,id,s)=>`coalesce((SELECT vi.versao FROM ate_itens AS vi WHERE vi.origem=${o} AND vi.origem_id=${id} AND vi.servico_codigo=${s}),0)`;
export const consultaLiberada=(p,o,id,s,t)=>`EXISTS(SELECT 1 FROM ate_consultas AS kl WHERE kl.pessoa_id=${p} AND kl.servico_codigo=${s} AND kl.origem=${o} AND kl.origem_id=${id} AND ${emVigor('kl',t)})`;
// Aberto à equipe (DIS-R11): vale o destino que o setor tinha quando o pedido
// entrou. Mudar o destino não mexe no que está em andamento (DIS-R03).
export const abertoAEquipe=(s,u,quando)=>`EXISTS(SELECT 1 FROM ate_destinos AS de WHERE de.unidade_id=${u} AND de.servico_codigo=${s} AND de.modo_codigo='EQUIPE_DO_SETOR' AND ${emVigor('de',quando)})`;

// ---- Decisão ----
// 'CHA.*' vale por todos os assuntos dos chamados: a chefia cria assuntos na
// tela, e nenhuma lista do código precisa mudar por isso.
export const ASSUNTOS='CHA.*';
const lista=xs=>xs.map(x=>/^[A-Z][A-Z._]{1,39}$/.test(x)?`'${x}'`:(()=>{throw new Error('serviço fora da forma: '+x);})()).join(',');
const dosServicos=(coluna,xs)=>{const nomes=xs.filter(x=>x!==ASSUNTOS),familia=`${coluna} GLOB '${ASSUNTOS}'`;return nomes.length===xs.length?`${coluna} IN (${lista(nomes)})`:nomes.length?`(${coluna} IN (${lista(nomes)}) OR ${familia})`:familia;};
// Um grupo de serviços decididos do mesmo jeito:
//  modo PEDIDO    um pedido ou processo; objeto={origem,id} em SQL. O pedido
//                 precisa existir naquele serviço: se não existe, ou não é
//                 dele, a resposta é a mesma de quem não alcança;
//  modo CONJUNTO  lista e totais: diz se a pessoa vê o serviço todo ou só o
//                 que está com ela; o corte pedido a pedido é de visivelSql;
//  modo CHEFIA    relatório, configuração, painel e distribuição;
//  modo CRIACAO   processo novo, que nasce com quem criou (N-04);
//  modo DESFAZER  movimentação que a própria pessoa acabou de fazer ($feita):
//                 quem transferiu já não alcança o pedido, mas pode voltar
//                 atrás enquanto ninguém mais mexeu (TRA-R06).
// servicos é lista de códigos, ou servicoSql (o da modalidade do pedido).
function grupoSql({servicos,servicoSql,modo,objeto},{t,pessoa,mestre,leitura}){
 const quais=modo==='DESFAZER'?'s.codigo IN (SELECT md.servico_codigo FROM ate_movimentos AS md WHERE md.execucao_id=$feita)':servicoSql?`s.codigo=${servicoSql}`:dosServicos('s.codigo',servicos);
 const o=objeto&&`'${objeto.origem}'`,id=objeto?.id;
 const doServico=objeto?`EXISTS(SELECT 1 FROM ate_vw_fila AS fi WHERE fi.origem=${o} AND fi.origem_id=${id} AND fi.servico_codigo=q.servico)`:'1';
 const desde=objeto?`(SELECT fd.recebido_em FROM ate_vw_fila AS fd WHERE fd.origem=${o} AND fd.origem_id=${id} AND fd.servico_codigo=q.servico)`:t;
 const casos={
  PEDIDO:()=>[`WHEN q.apta AND ${responsavelDe(o,id,'q.servico')}=q.pessoa THEN 'RESPONSAVEL'`,"WHEN q.cargo IS NOT NULL THEN 'CHEFIA'",`WHEN q.apta AND ${abertoAEquipe('q.servico','q.setor',desde)} THEN 'EQUIPE'`,
   ...(leitura?[`WHEN q.apta AND ${consultaLiberada('q.pessoa',o,id,'q.servico',t)} THEN 'CONSULTA'`]:[]),`WHEN ${mestre} THEN 'MESTRE'`],
  CONJUNTO:()=>["WHEN q.cargo IS NOT NULL THEN 'CHEFIA'",`WHEN ${mestre} THEN 'MESTRE'`,`WHEN q.apta AND ${abertoAEquipe('q.servico','q.setor',t)} THEN 'EQUIPE'`,"WHEN q.apta THEN 'RESPONSAVEL'"],
  CHEFIA:()=>["WHEN q.cargo IS NOT NULL THEN 'CHEFIA'",`WHEN ${mestre} THEN 'MESTRE'`],
  DESFAZER:()=>{const meu=a=>`EXISTS(SELECT 1 FROM ate_movimentos AS md WHERE md.execucao_id=$feita AND md.servico_codigo=q.servico AND md.autor_pessoa_id=q.pessoa AND md.autoridade='${a}')`;
   return [`WHEN ${meu('CHEFIA')} AND q.cargo IS NOT NULL THEN 'CHEFIA'`,`WHEN ${meu('RESPONSAVEL')} AND q.apta THEN 'RESPONSAVEL'`,`WHEN ${meu('MESTRE')} AND ${mestre} THEN 'MESTRE'`];},
  CRIACAO:()=>["WHEN q.cargo IS NOT NULL THEN 'CHEFIA'","WHEN q.apta THEN 'RESPONSAVEL'",`WHEN ${mestre} THEN 'MESTRE'`],
 }[modo]();
 return `SELECT q.servico AS servico,q.setor AS setor,q.pessoa AS pessoa,q.cargo AS cargo,CASE WHEN q.setor IS NULL AND NOT ${mestre} THEN NULL WHEN NOT ${doServico} THEN NULL ${casos.join(' ')} END AS autoridade FROM (WITH c AS MATERIALIZED (SELECT s.codigo AS servico,v.unidade_id AS setor,s.menu_id AS menu,${pessoa} AS pessoa,${cargoNoServico(pessoa,'v.unidade_id','s.menu_id',t)} AS cargo FROM ate_servicos AS s JOIN ate_vw_servico_setor AS v ON v.servico_codigo=s.codigo WHERE ${quais}) SELECT c.servico AS servico,c.setor AS setor,c.pessoa AS pessoa,c.cargo AS cargo,${podeAtender('c.pessoa','c.setor','c.menu','c.cargo','c.servico')} AS apta FROM c) AS q`;
}
// alcance: {grupos, leitura, repeticao}. verComo: a pessoa vista é $ver_como,
// e o papel de mestre de quem olha não conta.
export function decisaoSql(alcance,t){
 const pessoa=alcance.verComo?'$ver_como':PESSOA_DA_CONTA,mestre=alcance.verComo?'0':mestreDaConta;
 return alcance.grupos.map(g=>grupoSql(g,{t,pessoa,mestre,leitura:!!alcance.leitura})).join(' UNION ALL ');
}
const EM_CURSO='ate_alcances_em_curso AS al WHERE al.execucao_id=$exec';
export const abrirAlcance=alcance=>`INSERT INTO ate_alcances_em_curso(execucao_id,servico_codigo,unidade_id,pessoa_id,cargo,autoridade) SELECT $exec,d.servico,d.setor,d.pessoa,d.cargo,d.autoridade FROM (${decisaoSql(alcance,INSTANTE)}) AS d WHERE ${VIRADA_EM_VIGOR}`;
export const FECHAR_ALCANCE='DELETE FROM ate_alcances_em_curso WHERE execucao_id=$exec';
// Quantos serviços precisam alcançar: o pedido e a criação, todos; a lista,
// nenhum, porque quem abre a tela recebe só o que é dela (ESC-R03).
const exigidos=alcance=>alcance.grupos.reduce((n,g)=>n+(g.modo==='CONJUNTO'?0:g.modo==='CHEFIA'&&!alcance.todos?Math.min(1,(g.servicos??[1]).length):(g.servicos??[1]).length),0);
export const foraDaLista=alcance=>{const l=alcance.grupos.filter(g=>g.modo==='CONJUNTO').flatMap(g=>g.servicos);return l.length?` AND NOT (${dosServicos('al.servico_codigo',l)})`:'';};
// A pessoa que acabou de transferir ou devolver já não alcança o pedido. A
// mesma execução repetida (rede que caiu) responde como repetição, e não como
// pedido inexistente; o conteúdo é conferido depois, como em toda repetição.
const jaFeita=operacao=>`EXISTS(SELECT 1 FROM aud_eventos AS jf WHERE jf.execucao_id=$exec AND jf.operacao_codigo='${operacao}' AND jf.resultado='SUCESSO' AND jf.ator_identidade_id=$conta)`;
// A condição da guarda, com o mesmo formato das de unidade.mjs. Na checagem
// prévia a decisão é calculada com a hora do Worker; no batch, lida da linha.
export function condicaoDoAlcance(operacao,alcance){
 const n=exigidos(alcance);if(!n)return [];
 const motivo=alcance.grupos.some(g=>g.modo==='CHEFIA'&&!g.objeto)?'EXIGE_CHEFIA':'PEDIDO_NAO_ENCONTRADO';
 // A lista que acompanha um pedido (os processos que dá para vincular) não
 // conta: alcançar alguma coisa nela não dá alcance ao pedido.
 const conta=t=>t===INSTANTE?`(SELECT count(*) FROM ${EM_CURSO} AND al.autoridade IS NOT NULL${foraDaLista(alcance)})`:`(SELECT count(*) FROM (${decisaoSql({...alcance,grupos:alcance.grupos.filter(g=>g.modo!=='CONJUNTO')},t)}) AS d WHERE d.autoridade IS NOT NULL)`;
 return [['alcance',motivo,t=>`(NOT (${VIRADA_EM_VIGOR}) OR ${conta(t)}>=${n}${alcance.repeticao?` OR ${jaFeita(operacao)}`:''})`]];
}
// O que vai no detalhe do evento: serviço, setor, cargo em exercício e a
// autoridade que permitiu o ato (ressalva 03; ESC-R10).
export const ALCANCE_NO_EVENTO=`(SELECT json_group_array(json_object('servico',al.servico_codigo,'setor',al.unidade_id,'cargo',al.cargo,'autoridade',al.autoridade)) FROM ${EM_CURSO})`;
export const detalheComAlcance=(detalhe,{verComo}={})=>`CASE WHEN ${VIRADA_EM_VIGOR} THEN json_set(coalesce(${detalhe??'NULL'},'{}'),'$.alcance',json(${ALCANCE_NO_EVENTO})${verComo?",'$.ver_como',$ver_como":''}) ELSE ${detalhe??'NULL'} END`;
// "Ver como": quem olha é o mestre, com as filas em vigor. Sem elas não há
// recorte nenhum, e a tela mostraria mais do que a pessoa escolhida vê.
export const SO_MESTRE_VE_COMO=[['ver_como','VER_COMO_SO_MESTRE',()=>mestreDaConta],['ver_como_filas','FILAS_DESLIGADAS',()=>VIRADA_EM_VIGOR],['ver_como_pessoa','PESSOA_INEXISTENTE',()=>'EXISTS(SELECT 1 FROM pes_pessoas AS vq WHERE vq.id=$ver_como)']];
// Nos atos de cargo da 1A, o papel usado já está no detalhe. Entram os cargos
// em exercício no mesmo instante: um ato exclusivo do mestre feito durante uma
// substituição mostra a autoridade MESTRE e o cargo SUBSTITUTA.
const CARGOS_EM_EXERCICIO=`(SELECT json_group_array(json_object('setor',cx.unidade_id,'cargo',cx.papel)) FROM ate_chefias AS cx WHERE cx.pessoa_id=${PESSOA_DA_CONTA} AND ${emVigor('cx',INSTANTE)} AND ${impedimentoDoCargo('cx',INSTANTE)} IS NULL)`;
export const detalheComCargos=detalhe=>`(SELECT json_set(dc.base,'$.autoridade',CASE json_extract(dc.base,'$.papel') WHEN 'MESTRE' THEN 'MESTRE' ELSE 'CHEFIA' END,'$.cargos',json(${CARGOS_EM_EXERCICIO})) FROM (SELECT ${detalhe??"'{}'"} AS base) AS dc)`;
// O cargo não abre o serviço para quem não tem o menu? Abre (CAR-R02): esta é
// a condição que entra no lugar do perfil e do menu.
export const CARGO_ABRE=['cargo_abre_servico','ACESSO_NAO_LIBERADO'];
export const cargoAbre=alcance=>[...CARGO_ABRE,t=>t===INSTANTE?`(${VIRADA_EM_VIGOR} AND EXISTS(SELECT 1 FROM ${EM_CURSO} AND al.cargo IS NOT NULL))`:`(${VIRADA_EM_VIGOR} AND EXISTS(SELECT 1 FROM (${decisaoSql(alcance,t)}) AS d WHERE d.cargo IS NOT NULL))`];

// ---- Dentro do batch: o que foi decidido ----
export const daDecisao=(coluna,s)=>`(SELECT al.${coluna} FROM ${EM_CURSO} AND al.servico_codigo=${s})`;
// Um pedido de uma lista aparece para quem está lendo? Vê o serviço todo
// (chefia, mestre) ou só o próprio, o aberto à equipe e o liberado.
export const visivelSql=({origem,id,servico,desde})=>`EXISTS(SELECT 1 FROM ${EM_CURSO} AND al.servico_codigo=${servico} AND (al.autoridade IN ('CHEFIA','MESTRE') OR (al.autoridade IS NOT NULL AND (${responsavelDe(origem,id,'al.servico_codigo')}=al.pessoa_id OR ${abertoAEquipe('al.servico_codigo','al.unidade_id',desde)} OR ${consultaLiberada('al.pessoa_id',origem,id,'al.servico_codigo',INSTANTE)}))))`;
// O serviço de uma linha de sol_solicitacoes.
export const servicoDoPedido=a=>`(CASE ${a}.tipo_codigo WHEN 'MIX' THEN (SELECT mm.servico_codigo FROM mix_pedidos AS mm WHERE mm.solicitacao_id=${a}.id) ELSE ${a}.tipo_codigo END)`;
// Uma leitura de lista com as tabelas de pedido encobertas: dentro dela,
// sol_solicitacoes e dip_processos são só o que a pessoa alcança. Subconsulta,
// total e agrupamento já nascem filtrados, antes de contar (ESC-R05).
export function comAlcance(leitura,{servico=servicoDoPedido('e')}={}){
 const dentro=leitura.trim();
 if(!/^SELECT\b/.test(dentro)||!dentro.includes(MARCA))throw new Error('leitura de lista fora da forma');
 return `SELECT * FROM (WITH sol_solicitacoes AS (SELECT e.* FROM main.sol_solicitacoes AS e WHERE NOT (${VIRADA_EM_VIGOR}) OR ${visivelSql({origem:"'SOL'",id:'e.id',servico,desde:'e.recebido_em'})}),dip_processos AS (SELECT e.* FROM main.dip_processos AS e WHERE NOT (${VIRADA_EM_VIGOR}) OR ${visivelSql({origem:"'DIP'",id:'e.id',servico:"'DIP'",desde:'e.criado_em'})}) ${dentro}) AS filtrada WHERE ${MARCA}`;
}
