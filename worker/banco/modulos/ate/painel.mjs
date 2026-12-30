// Módulo ate (Atendimento), etapa 1B dos chamados: o que cada pessoa vê ao
// entrar. "Minha fila" para quem atende e o painel do setor para a chefia
// (arquitetura, seções 10.2 e 13.4). Só leitura.
//
// O servidor nunca recebe o que é de um colega, nem em número (ESC-R05). A
// chefia recebe números no painel e uma fila de cada vez. Os setores e os
// serviços saem da decisão de alcance da própria execução.
import {INSTANTE,MARCA} from '../../unidade.mjs';
import {ehUuid} from '../../uuid.mjs';
import {emVigor,impedimentoDoCargo} from '../../ate-regras.mjs';
import {limitesPeriodoTrt,validarPeriodoTrt} from '../../../../shared/trt-filtros.mjs';
import {ATRASADO,PARADO,PREVISAO,VENCE,PROXIMA_COBRANCA} from '../../ate-prazos.mjs';
import {chamados1bLigada,abertoAEquipe,ASSUNTOS} from './alcance.mjs';
import {FILAS_LIGADAS,recebeSql} from './movimentos.mjs';
import {LER_ENVIOS,MARCA_DO_ENVIO,MESTRE_OLHANDO} from './avisos.mjs';
import {SETORES_SEM_CHEFIA} from './filas.mjs';
import {MODULO,invalido,exige,primeiro,lista,nomeDe,siglaDe,parse,juntar} from './pecas.mjs';

export {MODULO};
export const operacoes=[];
const registrar=(codigo,def)=>operacoes.push({codigo,exige:'PERFIL',natureza:'LEITURA',ligada:chamados1bLigada,entidade:'ate_itens',entidadeId:()=>null,autoridade:'EQUIPE',...def});
export const SERVICOS=['TRT','TRP','EXC','HAB','MIX_INC','MIX_EXC','COL','DIP','BUSP','BUSP.FINANCEIRO','SOL.IDENTIFICACAO'];
// Os pedidos das filas: os formulários, os diplomas e todos os assuntos dos
// chamados. "Pedidos anteriores" é só dos primeiros: chamado nenhum existia.
export const TODOS=[...SERVICOS,ASSUNTOS];
const filtravel=s=>TODOS.includes(s)||(typeof s==='string'&&/^CHA\.[A-Z_]{1,36}$/.test(s));
export const POR_PAGINA=30;

// ---- Entrada ----
export const soAsChaves=(d,chaves)=>{const sobra=Object.keys(d??{}).find(k=>!chaves.includes(k));return sobra?invalido(sobra):null;};
const texto=v=>v===undefined||(typeof v==='string'&&v.length<=100&&!/[\u0000-\u001f\u007f]/.test(v));
export const paginaValida=v=>v===undefined||(Number.isInteger(v)&&v>=0&&v<=10000);
export const buscaValida=d=>primeiro(exige(texto(d.termo),'termo'),exige(d.servico===undefined||filtravel(d.servico),'servico'),exige(paginaValida(d.pagina),'pagina'));
export const periodoValido=(de,ate)=>{const campo=validarPeriodoTrt(de===undefined?'':de,ate===undefined?'':ate);return campo?{motivo:'PERIODO_INVALIDO',campo}:null;};
const escapar=s=>s.replace(/[\\%_]/g,x=>'\\'+x);
export function paramsDaBusca(d){
 const termo=(d.termo??'').trim().toLowerCase(),limpo=termo.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ');
 return {servico_filtro:d.servico??null,termo,padrao:'%'+escapar(termo)+'%',nome_busca:'%'+escapar(limpo)+'%',offset:(d.pagina??0)*POR_PAGINA};
}
export const paramsDoPeriodo=(de,ate)=>{const l=limitesPeriodoTrt(de??'',ate??'');return {de:l.inicio,ate:l.fim};};

// ---- Peças ----
export const ALCANCADOS='ate_alcances_em_curso AS al';
export const NA_EXECUCAO='al.execucao_id=$exec AND al.autoridade IS NOT NULL';
export const ITEM_DA_FILA='LEFT JOIN ate_itens AS i ON i.origem=f.origem AND i.origem_id=f.origem_id AND i.servico_codigo=f.servico_codigo';
export const VE_O_SETOR="al.autoridade IN ('CHEFIA','MESTRE')";
// Busca por nome, número USP ou protocolo, com o nome de quem ainda não tem
// cadastro confirmado lido do que a pessoa informou.
export const COMBINA=`($termo='' OR EXISTS(SELECT 1 FROM pes_pessoas AS pb WHERE pb.id=f.solicitante_pessoa_id AND (pb.nome_normalizado LIKE $nome_busca ESCAPE '\\' OR pb.numero_usp LIKE $padrao ESCAPE '\\')) OR (f.origem='SOL' AND EXISTS(SELECT 1 FROM sol_solicitacoes AS sb WHERE sb.id=f.origem_id AND (lower(sb.protocolo) LIKE $padrao ESCAPE '\\' OR (sb.solicitante_pessoa_id IS NULL AND (lower(sb.nome_informado) LIKE $padrao ESCAPE '\\' OR sb.numero_usp_informado LIKE $padrao ESCAPE '\\'))))) OR (f.origem='CHA' AND EXISTS(SELECT 1 FROM cha_chamados AS cb WHERE cb.id=f.origem_id AND (lower(cb.protocolo) LIKE $padrao ESCAPE '\\' OR lower(cb.nome_informado) LIKE $padrao ESCAPE '\\'))))`;
export const DO_SERVICO=`($servico_filtro IS NULL OR f.servico_codigo=$servico_filtro OR ($servico_filtro='${ASSUNTOS}' AND f.origem='CHA'))`;
const informado=(campo,y)=>`(SELECT ${campo} FROM sol_solicitacoes WHERE id=${y}.origem_id AND ${y}.origem='SOL')`;
export const nomeDoPedido=y=>`coalesce(${nomeDe(y+'.solicitante_pessoa_id')},${informado('nome_informado',y)},(SELECT nome_informado FROM cha_chamados WHERE id=${y}.origem_id AND ${y}.origem='CHA'))`;
export const numeroDoPedido=y=>`coalesce((SELECT numero_usp FROM pes_pessoas WHERE id=${y}.solicitante_pessoa_id),${informado('numero_usp_informado',y)})`;
const contar=(tabela,y,um,varios)=>`(SELECT count(*)||CASE count(*) WHEN 1 THEN ' ${um}' ELSE ' ${varios}' END FROM ${tabela} WHERE solicitacao_id=${y}.origem_id)`;
const periodo=x=>`'Colação '||substr(${x},1,4)||'/'||substr(${x},5)`;
// A etapa em que o processo de diploma está: a primeira ainda não concluída.
export const etapaDe=id=>`(SELECT et.codigo FROM dip_etapas AS et WHERE NOT EXISTS(SELECT 1 FROM dip_processo_etapas AS pe WHERE pe.processo_id=${id} AND pe.etapa_codigo=et.codigo AND pe.situacao='OK') ORDER BY et.ordem LIMIT 1)`;
// Uma linha do que está dentro do pedido, para reconhecer sem abrir.
export const resumoDoPedido=y=>`CASE ${y}.servico_codigo WHEN 'EXC' THEN ${contar('exc_itens',y,'disciplina','disciplinas')} WHEN 'TRP' THEN ${contar('trp_itens',y,'disciplina','disciplinas')} WHEN 'MIX_INC' THEN ${contar('mix_itens',y,'disciplina','disciplinas')} WHEN 'MIX_EXC' THEN ${contar('mix_itens',y,'disciplina','disciplinas')}
 WHEN 'HAB' THEN (SELECT group_concat(pg.nome,', ') FROM hab_pedido_programas AS hp JOIN hab_programas AS pg ON pg.codigo=hp.programa_codigo WHERE hp.solicitacao_id=${y}.origem_id)
 WHEN 'BUSP' THEN (SELECT CASE caso WHEN 'ROUBO_FURTO' THEN 'Roubo ou furto' ELSE 'Perda ou extravio' END FROM busp_pedidos WHERE solicitacao_id=${y}.origem_id)
 WHEN 'COL' THEN (SELECT ${periodo('colacao_periodo_id')} FROM col_pedidos WHERE solicitacao_id=${y}.origem_id)
 WHEN 'DIP' THEN (SELECT ${periodo('dp.colacao_periodo_id')}||coalesce(' · '||(SELECT nome FROM dip_etapas WHERE codigo=${etapaDe('dp.id')}),'') FROM dip_processos AS dp WHERE dp.id=${y}.origem_id)
 WHEN 'SOL.IDENTIFICACAO' THEN (SELECT tp.nome FROM sol_solicitacoes AS sr JOIN sol_tipos AS tp ON tp.codigo=sr.tipo_codigo WHERE sr.id=${y}.origem_id) ELSE (SELECT rc.resumo FROM cha_chamados AS rc WHERE rc.id=${y}.origem_id AND ${y}.origem='CHA') END`;
// "Só atribuído" ou "Em atendimento" (arquitetura, 4.2): alguém da equipe já
// anotou, decidiu uma parte ou mudou a situação. Sai do que já aconteceu,
// ninguém preenche nada. No chamado, é a primeira resposta ou a espera de outra
// área. O encaminhamento automático da colação não conta, e a
// etapa da Contabilidade e a conferência de identificação acabam no primeiro
// ato: até lá, são só atribuídas.
export const emAtendimento=y=>`CASE WHEN ${y}.servico_codigo IN ('BUSP.FINANCEIRO','SOL.IDENTIFICACAO') THEN 0 WHEN ${y}.origem='CHA' THEN EXISTS(SELECT 1 FROM cha_eventos AS ec WHERE ec.chamado_id=${y}.origem_id AND ec.tipo_codigo IN ('RESPONDIDO','PERGUNTADO','AGUARDA_AREA')) WHEN ${y}.origem='DIP' THEN EXISTS(SELECT 1 FROM dip_processo_etapas AS pa WHERE pa.processo_id=${y}.origem_id) OR EXISTS(SELECT 1 FROM dip_notas AS na WHERE na.processo_id=${y}.origem_id) ELSE EXISTS(SELECT 1 FROM sol_notas AS na WHERE na.solicitacao_id=${y}.origem_id) OR EXISTS(SELECT 1 FROM sol_eventos AS ea WHERE ea.solicitacao_id=${y}.origem_id AND ea.tipo_evento_codigo IN ('ESTADO_ALTERADO','NOTA_ACRESCENTADA')) END`;

// ---- Prazo e novidades (etapa 2; PRZ-R09, CMP-R04; arquitetura, 4.2) ----
// O ciclo aberto de um pedido. Quem não tem ciclo (formulário, até a etapa 4)
// não tem data, nem atraso, nem cobrança.
const DO_CICLO=y=>`FROM ate_ciclos AS k WHERE k.origem=${y}.origem AND k.origem_id=${y}.origem_id AND k.encerrado_em IS NULL`;
// "Cobrou" dura até a equipe responder ou dar data nova.
const COBROU=`EXISTS(SELECT 1 FROM ate_cobrancas AS cb WHERE cb.origem=k.origem AND cb.origem_id=k.origem_id AND cb.ciclo=k.numero AND cb.registrada_em>coalesce(${PREVISAO('k','registrada_em')},'') AND NOT EXISTS(SELECT 1 FROM cha_mensagens AS mc WHERE mc.chamado_id=k.origem_id AND mc.autor_tipo<>'SOLICITANTE' AND mc.enviada_em>=cb.registrada_em))`;
// Quem cobrou vai ao alto; logo abaixo, os atrasados; depois, pela idade.
export const urgencia=y=>`coalesce((SELECT CASE WHEN ${COBROU} THEN 0 WHEN ${ATRASADO('k',INSTANTE)} THEN 1 END ${DO_CICLO(y)}),2)`;
const prazoDaLinha=y=>`(SELECT json_object('data',${VENCE('k')},'prometida',k.prazo_em,'atrasado',${ATRASADO('k',INSTANTE)},'parado',${PARADO('k')},'cobrou',${COBROU},'cobrar_em',${PROXIMA_COBRANCA('k')}) ${DO_CICLO(y)})`;
// O que quem pediu escreveu e ninguém abriu ainda.
const NAO_VISTAS=y=>`FROM cha_mensagens AS nv WHERE nv.chamado_id=${y}.origem_id AND nv.autor_tipo='SOLICITANTE' AND nv.natureza_codigo<>'ABERTURA' AND nv.numero>coalesce((SELECT vi.ultima_mensagem FROM cha_vistos AS vi WHERE vi.chamado_id=${y}.origem_id),0)`;
const respostaNova=y=>`EXISTS(SELECT 1 ${NAO_VISTAS(y)} AND nv.natureza_codigo IN ('RESPOSTA','REABERTURA'))`;
const chamadoDaLinha=y=>`CASE WHEN ${y}.origem='CHA' THEN (SELECT json_object('protocolo',c.protocolo,'situacao',c.situacao,'ciclo',c.ciclo,'area',c.area_aguardada,'lembrete',c.lembrete_em,'equipe',c.origem_codigo='EQUIPE','complementos',(SELECT count(*) ${NAO_VISTAS(y)} AND nv.natureza_codigo='COMPLEMENTO'),'resposta_nova',${respostaNova(y)},'reaberto',EXISTS(SELECT 1 ${NAO_VISTAS(y)} AND nv.natureza_codigo='REABERTURA'),'restrito',(SELECT ca.restrito FROM cha_assuntos AS ca WHERE ca.codigo=c.assunto_codigo)) FROM cha_chamados AS c WHERE c.id=${y}.origem_id) END`;
export const COLUNAS='f.origem AS origem,f.origem_id AS origem_id,f.servico_codigo AS servico_codigo,f.situacao AS situacao,f.estado_nome AS estado_nome,f.recebido_em AS recebido_em,f.encerrado_em AS encerrado_em,f.importado AS importado,f.solicitante_pessoa_id AS solicitante_pessoa_id,f.versao_pedido AS versao_pedido';
export const linhaDoPedido=(y,extra='')=>`json_object('origem',${y}.origem,'id',${y}.origem_id,'servico',${y}.servico_codigo,'versao',${y}.versao,'nome',${nomeDoPedido(y)},'numero_usp',${numeroDoPedido(y)},'resumo',${resumoDoPedido(y)},'situacao',${y}.situacao,'estado',${y}.estado_nome,'recebido_em',${y}.recebido_em,'encerrado_em',${y}.encerrado_em,'importado',${y}.importado,'desde',${y}.desde_em,'em_atendimento',${emAtendimento(y)},'tipo',CASE WHEN ${y}.servico_codigo='SOL.IDENTIFICACAO' THEN (SELECT tipo_codigo FROM sol_solicitacoes WHERE id=${y}.origem_id) END,'prazo',json(${prazoDaLinha(y)}),'chamado',json(${chamadoDaLinha(y)})${extra})`;
// Abertos: quem cobrou, os atrasados e depois do mais antigo para o mais novo;
// concluídos, do mais recente.
const ORDEM="ORDER BY urgencia,CASE WHEN $situacao='CONCLUIDO' THEN NULL ELSE recebido_em END ASC,encerrado_em DESC,recebido_em DESC,origem_id";
const trinta=(de,extra)=>`json((SELECT json_group_array(json(t.linha)) FROM (SELECT ${linhaDoPedido('y',extra)} AS linha FROM (SELECT * FROM (SELECT z.*,CASE WHEN z.situacao='FAZER' THEN ${urgencia('z')} ELSE 2 END AS urgencia FROM (${de}) AS z) ${ORDEM} LIMIT ${POR_PAGINA} OFFSET $offset) AS y) AS t))`;
const quantos=de=>`(SELECT count(*) FROM (${de}))`;
// A marca do que a pessoa alcança: só somas de versões. Muda quando algo muda,
// sem dizer o quê nem de quem.
const somas=de=>`(SELECT count(*)||'.'||coalesce(sum(x.versao),0)||'.'||coalesce(sum(x.versao_pedido),0)||'.'||coalesce(sum((SELECT count(*) FROM ate_cobrancas AS cm WHERE cm.origem=x.origem AND cm.origem_id=x.origem_id)),0) FROM (${de}) AS x)`;
const lerMarca=pecas=>`SELECT json_object('marca',${pecas.join("||'/'||")}) AS dados WHERE ${MARCA}`;

// ---- Minha fila ----
// O que está com a pessoa; nos serviços abertos a "Qualquer pessoa do setor",
// também o que ninguém pegou ainda (DIS-R11). A chefia vê esses no painel.
const DESTINO_ABERTO="al.servico_codigo IN (SELECT servico_codigo FROM ate_destinos WHERE modo_codigo='EQUIPE_DO_SETOR')";
const DO_FILTRO=`${DO_SERVICO} AND ${COMBINA}`;
const comigo=(situacao,filtro='1')=>`SELECT ${COLUNAS},i.versao AS versao,i.desde_em AS desde_em,NULL AS consulta_ate FROM ${ALCANCADOS} JOIN ate_itens AS i ON i.responsavel_pessoa_id=al.pessoa_id AND i.servico_codigo=al.servico_codigo JOIN ate_vw_fila AS f ON f.origem=i.origem AND f.origem_id=i.origem_id AND f.servico_codigo=i.servico_codigo WHERE ${NA_EXECUCAO} AND f.situacao=${situacao} AND ${filtro}`;
const daEquipe=(situacao,filtro='1')=>`SELECT ${COLUNAS},coalesce(i.versao,0) AS versao,i.desde_em AS desde_em,NULL AS consulta_ate FROM ${ALCANCADOS} JOIN ate_vw_fila AS f ON f.servico_codigo=al.servico_codigo ${ITEM_DA_FILA} WHERE ${NA_EXECUCAO} AND al.autoridade IN ('EQUIPE','RESPONSAVEL') AND ${DESTINO_ABERTO} AND f.classe='ABERTA' AND f.situacao=${situacao} AND f.situacao<>'CONCLUIDO' AND i.responsavel_pessoa_id IS NULL AND ${abertoAEquipe('al.servico_codigo','al.unidade_id','f.recebido_em')} AND ${filtro}`;
// Pedido anterior recebido só para consultar, até a data (HIS-R05, HIS-R10).
const paraConsulta=(filtro='1')=>`SELECT ${COLUNAS},coalesce(i.versao,0) AS versao,k.inicio_em AS desde_em,max(k.fim_em) AS consulta_ate FROM ${ALCANCADOS} JOIN ate_consultas AS k ON k.pessoa_id=al.pessoa_id AND k.servico_codigo=al.servico_codigo AND ${emVigor('k',INSTANTE)} JOIN ate_vw_fila AS f ON f.origem=k.origem AND f.origem_id=k.origem_id AND f.servico_codigo=k.servico_codigo ${ITEM_DA_FILA} WHERE ${NA_EXECUCAO} AND i.responsavel_pessoa_id IS NOT al.pessoa_id AND ${filtro} GROUP BY f.origem,f.origem_id,f.servico_codigo`;
const minha=(situacao,filtro)=>`${comigo(situacao,filtro)} UNION ALL ${daEquipe(situacao,filtro)}`;
const marcaDaPessoa=()=>lerMarca([somas(minha("'FAZER'")),somas(minha("'ESPERA'")),somas(paraConsulta()),MARCA_DO_ENVIO]);
export const GUIAS=['FAZER','ESPERA','CONCLUIDO','CONSULTA'];
const deTodos=modo=>({grupos:[{servicos:TODOS,modo}],leitura:true});
registrar('ATE.FILA.MINHA',{alcance:()=>deTodos('CONJUNTO'),
 validar:d=>soAsChaves(d,['situacao','servico','termo','pagina'])??exige(GUIAS.includes(d.situacao),'situacao')??buscaValida(d),
 montar:({dados:d})=>{const de=d.situacao==='CONSULTA'?paraConsulta(DO_FILTRO):minha('$situacao',DO_FILTRO);
  return {params:{situacao:d.situacao,...paramsDaBusca(d)},escritas:[],precondicao:[FILAS_LIGADAS],leituras:[
   `SELECT json_object('situacao',$situacao,'agora',${INSTANTE},'pedidos',${trinta(de,`,'consulta_ate',y.consulta_ate,'sem_responsavel',CASE WHEN y.consulta_ate IS NULL AND NOT EXISTS(SELECT 1 FROM ate_itens AS ir WHERE ir.origem=y.origem AND ir.origem_id=y.origem_id AND ir.servico_codigo=y.servico_codigo AND ir.responsavel_pessoa_id IS NOT NULL) THEN 1 ELSE 0 END,'recado',(SELECT mr.recado FROM ate_movimentos AS mr WHERE mr.origem=y.origem AND mr.origem_id=y.origem_id AND mr.servico_codigo=y.servico_codigo AND mr.versao=y.versao AND y.consulta_ate IS NULL)`)}) AS dados WHERE ${MARCA}`,
   `SELECT json_object('total',${quantos(de)}) AS dados WHERE ${MARCA}`,
   `SELECT json_object('fazer',${quantos(minha("'FAZER'"))},'espera',${quantos(minha("'ESPERA'"))},'consulta',${quantos(paraConsulta())}) AS dados WHERE ${MARCA}`,
   // Para o aviso do perfil e os números do menu: o que falta fazer, por serviço.
   `SELECT json_object('por_servico',${lista("json_object('servico',g.servico_codigo,'fazer',g.fazer,'mais_antigo',g.antigo)",`FROM (SELECT m.servico_codigo AS servico_codigo,count(*) AS fazer,min(m.recebido_em) AS antigo FROM (${minha("'FAZER'")}) AS m GROUP BY m.servico_codigo) AS g`)}) AS dados WHERE ${MARCA}`,
   // Os serviços que a pessoa atende, para o filtro da tela, e o cargo dela.
   `SELECT json_object('servicos',${lista("json_object('codigo',s.codigo,'nome',s.nome)",`FROM ${ALCANCADOS} JOIN ate_servicos AS s ON s.codigo=al.servico_codigo WHERE ${NA_EXECUCAO} ORDER BY s.ordem`)},'chefia',EXISTS(SELECT 1 FROM ${ALCANCADOS} WHERE ${NA_EXECUCAO} AND ${VE_O_SETOR})) AS dados WHERE ${MARCA}`,
   marcaDaPessoa(),
   // E-mails parados ou que não saíram, para o aviso do perfil e a Central.
   LER_ENVIOS,
   `SELECT json_object('sem_chefia',json(CASE WHEN ${MESTRE_OLHANDO} THEN ${SETORES_SEM_CHEFIA} ELSE '[]' END)) AS dados WHERE ${MARCA}`,
  ]};},resultado:juntar});

// ---- Painel do setor ----
// u é o setor, em SQL: o parâmetro na fila, o escolhido no painel. Quem está
// com um pedido e perdeu o acesso já não responde por ele: conta em "Sem
// responsável" na hora, e a rotina do dia registra (ATE-R09).
const doSetor=u=>`${NA_EXECUCAO} AND ${VE_O_SETOR} AND al.unidade_id=${u}`;
const atendemEm=u=>`atendem AS MATERIALIZED (SELECT pv.pessoa AS pessoa,sv.codigo AS servico FROM (SELECT DISTINCT vp.pessoa_id AS pessoa FROM pes_vinculos AS vp WHERE vp.unidade_id=${u} AND vp.encerrado_em IS NULL) AS pv JOIN ate_vw_servico_setor AS v ON v.unidade_id=${u} JOIN ate_servicos AS sv ON sv.codigo=v.servico_codigo WHERE ${recebeSql('pv.pessoa')})`;
const DONO='(SELECT ap.pessoa FROM atendem AS ap WHERE ap.pessoa=i.responsavel_pessoa_id AND ap.servico=f.servico_codigo)';
const doPainel=(u,condicao)=>`SELECT ${COLUNAS},coalesce(i.versao,0) AS versao,i.desde_em AS desde_em,${DONO} AS dono FROM ${ALCANCADOS} JOIN ate_vw_fila AS f ON f.servico_codigo=al.servico_codigo ${ITEM_DA_FILA} WHERE ${doSetor(u)} AND ${condicao}`;
const ABERTOS="f.classe='ABERTA' AND f.situacao<>'CONCLUIDO'";
const marcaDoSetor=u=>lerMarca([somas(`SELECT f.origem AS origem,f.origem_id AS origem_id,f.versao_pedido AS versao_pedido,coalesce(i.versao,0) AS versao FROM ${ALCANCADOS} JOIN ate_vw_fila AS f ON f.servico_codigo=al.servico_codigo ${ITEM_DA_FILA} WHERE ${doSetor(u)} AND ${ABERTOS}`),MARCA_DO_ENVIO]);
const afastada=p=>`FROM ate_afastamentos AS af WHERE af.pessoa_id=${p} AND ${emVigor('af',INSTANTE)} ORDER BY af.inicio_em DESC LIMIT 1`;
const somar=(onde,extra='')=>`json_object('fazer',(SELECT count(*) FROM abertos AS b WHERE ${onde} AND b.situacao='FAZER'),'espera',(SELECT count(*) FROM abertos AS b WHERE ${onde} AND b.situacao='ESPERA'),'mais_antigo',(SELECT min(b.recebido_em) FROM abertos AS b WHERE ${onde} AND b.situacao='FAZER'),'atrasados',(SELECT count(*) FROM abertos AS b WHERE ${onde} AND b.urgencia<2),'respostas',(SELECT count(*) FROM abertos AS b WHERE ${onde} AND b.resposta=1)${extra})`;
export const NO_SETOR=['setor','EXIGE_CHEFIA',`EXISTS(SELECT 1 FROM ${ALCANCADOS} WHERE ${doSetor('$setor')})`];
// Sem setor pedido, abre o do cargo da pessoa; para o mestre, o primeiro.
const ALVO=`alvo AS MATERIALIZED (SELECT coalesce($setor,(SELECT al.unidade_id FROM ${ALCANCADOS} WHERE ${NA_EXECUCAO} AND ${VE_O_SETOR} ORDER BY al.cargo IS NULL,al.servico_codigo LIMIT 1)) AS id)`,NO_ALVO='(SELECT alvo.id FROM alvo)';
// Só números, só do setor, sem o nome de quem pediu.
registrar('ATE.PAINEL.CONSULTAR',{alcance:()=>deTodos('CHEFIA'),uuids:['setor'],validar:d=>soAsChaves(d,['setor']),
 montar:({dados:d})=>({params:{setor:d.setor??null},escritas:[],precondicao:[FILAS_LIGADAS,...(d.setor?[NO_SETOR]:[])],leituras:[
  `SELECT * FROM (WITH ${ALVO},${atendemEm(NO_ALVO)},abertos AS MATERIALIZED (SELECT z.*,${urgencia('z')} AS urgencia,CASE WHEN z.origem='CHA' THEN ${respostaNova('z')} ELSE 0 END AS resposta FROM (${doPainel(NO_ALVO,ABERTOS)}) AS z) SELECT json_object('agora',${INSTANTE},'marca',${somas('SELECT origem,origem_id,versao,versao_pedido FROM abertos')}||'/'||${MARCA_DO_ENVIO},'setor',${NO_ALVO},'sigla',${siglaDe(NO_ALVO)},'sem_responsavel',json(${somar('b.dono IS NULL')}),
   'pessoas',${lista(`json_object('id',p.id,'nome',p.nome,'eu',CASE WHEN p.id=(SELECT al.pessoa_id FROM ${ALCANCADOS} WHERE al.execucao_id=$exec LIMIT 1) THEN 1 ELSE 0 END,'ausente_ate',(SELECT af.fim_em ${afastada('p.id')}),'cobre',${nomeDe(`(SELECT af.cobertura_pessoa_id ${afastada('p.id')})`)},'servicos',json((SELECT json_group_array(ax.servico) FROM atendem AS ax WHERE ax.pessoa=p.id)),'pendencias',json(${somar('b.dono=p.id')}))`,'FROM pes_pessoas AS p WHERE p.id IN (SELECT pessoa FROM atendem) ORDER BY p.nome COLLATE NOCASE,p.id')},
   'por_servico',${lista("json_object('servico',g.servico_codigo,'fazer',g.fazer,'espera',g.espera,'sem_responsavel',g.sem)","FROM (SELECT b.servico_codigo AS servico_codigo,sum(b.situacao='FAZER') AS fazer,sum(b.situacao='ESPERA') AS espera,sum(b.dono IS NULL) AS sem FROM abertos AS b GROUP BY b.servico_codigo) AS g")}) AS dados) AS painel WHERE ${MARCA}`,
  `SELECT json_object('setores',${lista(`json_object('id',x.setor,'sigla',${siglaDe('x.setor')},'cargo',x.cargo,'cargo_ate',(SELECT ch.fim_em FROM ate_chefias AS ch WHERE ch.unidade_id=x.setor AND ch.pessoa_id=x.pessoa AND ch.papel=x.cargo AND ${emVigor('ch',INSTANTE)} LIMIT 1),'servicos',json((SELECT json_group_array(json_object('codigo',s.codigo,'nome',s.nome)) FROM (SELECT z.codigo AS codigo,z.nome AS nome FROM ${ALCANCADOS} JOIN ate_servicos AS z ON z.codigo=al.servico_codigo WHERE ${NA_EXECUCAO} AND al.unidade_id=x.setor ORDER BY z.ordem) AS s)))`,
   `FROM (SELECT al.unidade_id AS setor,max(al.cargo) AS cargo,max(al.pessoa_id) AS pessoa FROM ${ALCANCADOS} WHERE ${NA_EXECUCAO} AND ${VE_O_SETOR} AND al.unidade_id IS NOT NULL GROUP BY al.unidade_id) AS x ORDER BY x.cargo IS NULL,${siglaDe('x.setor')}`)}) AS dados WHERE ${MARCA}`,
 ]}),resultado:juntar});

// Uma fila por chamada: a de uma pessoa do setor ou "Sem responsável".
registrar('ATE.FILA.CONSULTAR',{alcance:()=>deTodos('CHEFIA'),uuids:['setor','pessoa_id'],
 validar:d=>soAsChaves(d,['setor','pessoa_id','situacao','servico','termo','pagina'])??primeiro(exige(ehUuid(d.setor),'setor'),exige(d.pessoa_id===null||ehUuid(d.pessoa_id),'pessoa_id'),
  // Concluído sem responsável é assunto de "Pedidos anteriores".
  exige(['FAZER','ESPERA','ABERTOS',...(d.pessoa_id?['CONCLUIDO']:[])].includes(d.situacao),'situacao'))??buscaValida(d),
 montar:({dados:d})=>{
  const situacao=d.situacao==='ABERTOS'?ABERTOS:d.situacao==='CONCLUIDO'?'f.situacao=$situacao':`f.classe='ABERTA' AND f.situacao=$situacao`,de=`SELECT * FROM (${doPainel('$setor',`${situacao} AND ${DO_FILTRO}${d.pessoa_id?' AND i.responsavel_pessoa_id=$pessoa':''}`)}) WHERE dono IS $pessoa`,com=sql=>`SELECT * FROM (WITH ${atendemEm('$setor')} ${sql}) AS painel WHERE ${MARCA}`;
  return {params:{setor:d.setor,pessoa:d.pessoa_id,situacao:d.situacao,...paramsDaBusca(d)},escritas:[],precondicao:[FILAS_LIGADAS,NO_SETOR],leituras:[
   com(`SELECT json_object('situacao',$situacao,'pessoa',$pessoa,'nome',CASE WHEN EXISTS(SELECT 1 FROM atendem AS an WHERE an.pessoa=$pessoa) THEN ${nomeDe('$pessoa')} END,'agora',${INSTANTE},'pedidos',${trinta(de,`,'recado',(SELECT mr.recado FROM ate_movimentos AS mr WHERE mr.origem=y.origem AND mr.origem_id=y.origem_id AND mr.servico_codigo=y.servico_codigo AND mr.versao=y.versao)`)}) AS dados`),
   com(`SELECT json_object('total',${quantos(de)}) AS dados`),
  ]};},resultado:juntar});

// ---- Mudou alguma coisa? ----
// A tela pergunta de tempo em tempo e só relê a fila se a marca mudou.
registrar('ATE.NOVIDADE.CONSULTAR',{alcance:d=>({grupos:[{servicos:TODOS,modo:d.setor?'CHEFIA':'CONJUNTO'}],leitura:true}),uuids:['setor'],validar:d=>soAsChaves(d,['setor']),
 montar:({dados:d})=>({params:{setor:d.setor??null},escritas:[],precondicao:[FILAS_LIGADAS,...(d.setor?[NO_SETOR]:[])],leituras:[d.setor?marcaDoSetor('$setor'):marcaDaPessoa()]}),resultado:parse});

// ---- Ver como ----
// De quem o mestre pode ver as filas: quem atende algum serviço do próprio
// setor ou exerce cargo nele. A leitura em si usa as mesmas operações da tela,
// com a pessoa escolhida no lugar da conta (servico.mjs), e não grava nada.
registrar('ATE.VER_COMO.CONSULTAR',{autoridade:'MESTRE',validar:d=>soAsChaves(d,[]),
 montar:()=>({params:{},escritas:[],precondicao:[FILAS_LIGADAS],leituras:[
  `SELECT json_object('pessoas',${lista("json_object('id',p.id,'nome',p.nome,'setor',x.sigla,'cargo',x.cargo)",`FROM (SELECT q.pessoa AS pessoa,q.unidade AS unidade,${siglaDe('q.unidade')} AS sigla,q.cargo AS cargo FROM (SELECT vp.pessoa_id AS pessoa,vp.unidade_id AS unidade,(SELECT ch.papel FROM ate_chefias AS ch WHERE ch.pessoa_id=vp.pessoa_id AND ch.unidade_id=vp.unidade_id AND ${emVigor('ch',INSTANTE)} AND ${impedimentoDoCargo('ch',INSTANTE)} IS NULL LIMIT 1) AS cargo FROM pes_vinculos AS vp WHERE vp.encerrado_em IS NULL AND vp.unidade_id IN (SELECT unidade_id FROM ate_vw_servico_setor) GROUP BY vp.pessoa_id,vp.unidade_id) AS q WHERE q.cargo IS NOT NULL OR EXISTS(SELECT 1 FROM ate_vw_servico_setor AS v JOIN ate_servicos AS sv ON sv.codigo=v.servico_codigo WHERE v.unidade_id=q.unidade AND ${recebeSql('q.pessoa')})) AS x JOIN pes_pessoas AS p ON p.id=x.pessoa ORDER BY x.sigla,p.nome COLLATE NOCASE,p.id`)}) AS dados WHERE ${MARCA}`]}),resultado:parse});
