// Catálogo mínimo de disciplinas (B3 do cronograma de migração). Só o
// cadastro que os formulários e a equipe consultam: código, nome,
// créditos, situação e códigos anteriores. A carga da planilha DISCIPLINAS
// é do operador, com plano (EC-R20); aqui ficam a consulta da equipe, a
// ficha (cadastro manual e alteração) e a consulta restrita dos
// formulários (EC-R21). Currículos, ofertas e grade entram no B10.
//   EC-R02  código único entre as não substituídas, conferido no batch;
//   EC-R03  troca de código pela ficha = mesma disciplina: o código
//           antigo vai para ec_codigos_anteriores;
//   EC-R05  carga horária 15 h por crédito-aula + 30 h por crédito-trabalho;
//   EC-R22  pedido já recebido não é reescrito (nada aqui toca pedidos).
import {retratoEstrutura} from './ec/base-estrutura.mjs';
import {operacoesEstrutura,montarEdicao,efetivas} from './ec/estrutura.mjs';
import {operacoesImportacao} from './ec/importacao-estrutura.mjs';
import {MARCA,INSTANTE,ATOR} from '../unidade.mjs';
import {nivelMenuSql} from '../portal-politica.mjs';
import {todas} from '../d1.mjs';
import {validarFicha,normalizarCodigo,CODIGO,ID_DISCIPLINA,UNIVERSOS,SITUACOES,LIMITE_CONSULTA,cargaHoraria,totalCreditos} from '../../../shared/disciplinas.mjs';

export const MODULO='ec';
const EQUIPE="EXISTS (SELECT 1 FROM ace_sessoes WHERE id = $sessao AND portal = 'EQUIPE')";
const SESSAO="EXISTS (SELECT 1 FROM ace_sessoes WHERE id = $sessao)";
const parse=(_db,_id,leituras)=>leituras?.[0]?JSON.parse(leituras[0].dados):null;
export const POR_PAGINA=50;

// Nome sem acentos, para a busca (o mesmo recurso do gerenciador do TT).
let nomeSemAcento='lower(d.nome)';
for(const grupo of ['aáàâã','eéê','ií','oóôõ','uú','cç'])for(const letra of grupo.slice(1))for(const forma of [letra,letra.toUpperCase()])nomeSemAcento=`replace(${nomeSemAcento},'${forma}','${grupo[0]}')`;
const escaparLike=s=>s.replace(/[\\%_]/g,x=>'\\'+x);
const semAcento=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s+/g,' ').trim();

const CAMPOS_LISTA=new Set(['termo','universo','situacao','pagina']);
export function validarConsulta(d){
 if(d.id!==undefined)return Object.keys(d).length!==1||typeof d.id!=='string'||!ID_DISCIPLINA.test(d.id)?{motivo:'CAMPO_INVALIDO',campo:'id'}:null;
 const extra=Object.keys(d).find(k=>!CAMPOS_LISTA.has(k));if(extra)return {motivo:'CAMPO_INVALIDO',campo:extra};
 if(d.termo!==undefined&&(typeof d.termo!=='string'||d.termo.length>100||/[\u0000-\u001f\u007f]/.test(d.termo)))return {motivo:'CAMPO_INVALIDO',campo:'termo'};
 if(d.universo!==undefined&&d.universo!==''&&!Object.hasOwn(UNIVERSOS,d.universo))return {motivo:'CAMPO_INVALIDO',campo:'universo'};
 if(d.situacao!==undefined&&d.situacao!==''&&!Object.hasOwn(SITUACOES,d.situacao))return {motivo:'CAMPO_INVALIDO',campo:'situacao'};
 if(d.pagina!==undefined&&(!Number.isInteger(d.pagina)||d.pagina<0||d.pagina>10000))return {motivo:'CAMPO_INVALIDO',campo:'pagina'};
 return null;
}
export function parametrosConsulta(d){
 const termo=(d.termo??'').trim();
 return {termo,codigo:'%'+escaparLike(normalizarCodigo(termo))+'%',nome:'%'+escaparLike(semAcento(termo))+'%',universo:d.universo??'',situacao:d.situacao??'',offset:(d.pagina??0)*POR_PAGINA};
}
const ANTERIORES=id=>`json((SELECT json_group_array(codigo) FROM (SELECT codigo FROM ec_codigos_anteriores WHERE disciplina_id=${id} ORDER BY codigo)))`;
const filtro=`($universo='' OR d.universo=$universo) AND ($situacao='' OR d.situacao=$situacao)
 AND ($termo='' OR d.codigo LIKE $codigo ESCAPE '\\' OR ${nomeSemAcento} LIKE $nome ESCAPE '\\'
  OR EXISTS (SELECT 1 FROM ec_codigos_anteriores AS a WHERE a.disciplina_id=d.id AND a.codigo LIKE $codigo ESCAPE '\\'))`;
const ULTIMA_CARGA="(SELECT json_object('importada_em',importada_em,'linhas',linhas,'novas',novas,'alteradas',alteradas,'iguais',iguais,'recusadas',recusadas) FROM ec_cargas ORDER BY importada_em DESC, id LIMIT 1)";
const contagem=(campo,valores)=>`json_object(${valores.map(v=>`'${v}',(SELECT count(*) FROM ec_disciplinas WHERE ${campo}='${v}')`).join(',')})`;
export function consultaLista(real){
 return `SELECT json_object('total',(SELECT count(*) FROM ec_vw_disciplinas_efetivas AS d WHERE ${filtro}),'pagina',$offset/${POR_PAGINA},'limite',${POR_PAGINA},
  'disciplinas',json((SELECT json_group_array(json_object('id',id,'codigo',codigo,'nome',nome,'universo',universo,'departamento',departamento,'creditos_aula',creditos_aula,'creditos_trabalho',creditos_trabalho,'situacao',situacao,'versao',versao,'anteriores',json(anteriores))) FROM
   (SELECT d.*,${ANTERIORES('d.id')} AS anteriores FROM ec_vw_disciplinas_efetivas AS d WHERE ${filtro} ORDER BY d.codigo,d.id LIMIT ${POR_PAGINA} OFFSET $offset))),
  'editar',${real?nivelMenuSql('disciplinas')+'>=2':'1'},'ultima_carga',json(${ULTIMA_CARGA}),
  'contagens',json_object('total',(SELECT count(*) FROM ec_vw_disciplinas_efetivas),'situacao',${contagem('situacao',Object.keys(SITUACOES))},'universo',${contagem('universo',Object.keys(UNIVERSOS))})) AS dados WHERE ${MARCA}`;
}
// Campos da planilha completa (migration 0055) e a oferta por habilitação,
// com os requisitos, para a ficha (EC-R06, EC-R07, EC-R11).
const COMPLETO=`json_object('departamento_tipo',d.departamento_tipo,'ce_estagio',d.ce_estagio,'cp_praticas',d.cp_praticas,'ext_extensao',d.ext_extensao,'atpa',d.atpa,
  'semestre_oferecimento',d.semestre_oferecimento,'na_estrutura_atual',d.na_estrutura_atual,'selecionada_para_grade',d.selecionada_para_grade,'curso_atendido',d.curso_atendido,
  'modalidade',d.modalidade,'observacao_grade',d.observacao_grade,'observacao_interna',d.observacao_interna,'ativacao_jupiter',d.ativacao_jupiter,'desativacao_jupiter',d.desativacao_jupiter)`;
const OFERTAS=`(SELECT json_group_array(json_object('curriculo',curriculo_codigo,'habilitacao',habilitacao,'tipo',tipo,'periodo_ideal',periodo_ideal,'semestre',semestre_oferecimento,'requisitos',json(requisitos))) FROM
  (SELECT o.curriculo_codigo,coalesce(h.nome_curto,o.curriculo_codigo) AS habilitacao,o.tipo,o.periodo_ideal,o.semestre_oferecimento,
    (SELECT json_group_array(json_object('codigo',requisito_codigo,'grupo',grupo,'relacao',relacao,'nome',nome)) FROM
     (SELECT r.requisito_codigo,r.grupo,r.relacao,rd.nome FROM ec_requisitos AS r LEFT JOIN ec_disciplinas AS rd ON rd.id=r.requisito_disciplina_id
      WHERE r.curriculo_codigo=o.curriculo_codigo AND r.disciplina_id=o.disciplina_id ORDER BY r.grupo,r.requisito_codigo)) AS requisitos
   FROM ec_ofertas AS o JOIN ec_curriculos AS c ON c.codigo=o.curriculo_codigo LEFT JOIN ins_habilitacoes AS h ON h.id=c.habilitacao_id
   WHERE o.disciplina_id=d.id ORDER BY coalesce(h.ordem_principal,99),o.curriculo_codigo))`;
export function consultaFicha(real){
 return `SELECT json_object('id',d.id,'codigo',d.codigo,'versao_jupiter',d.versao_jupiter,'nome',d.nome,'universo',d.universo,'departamento',d.departamento,'prefixo',d.prefixo,
  'creditos_aula',d.creditos_aula,'creditos_trabalho',d.creditos_trabalho,'creditos_total',d.creditos_total,'ch_total',d.ch_total,'situacao',d.situacao,
  'substituida_por',(SELECT codigo FROM ec_vw_disciplinas_efetivas WHERE id=d.substituida_por_id),'link_jupiter',d.link_jupiter,'origem_registro',d.origem_registro,
  'criada_em',d.criada_em,'atualizada_em',d.atualizada_em,'atualizada_por',(SELECT nome FROM pes_pessoas WHERE id=d.atualizada_por_pessoa_id),'versao',d.versao,
  'carga',json((SELECT json_object('importada_em',importada_em) FROM ec_cargas WHERE id=d.importacao_id)),'codigos_anteriores',${ANTERIORES('d.id')},
  'editar',${real?nivelMenuSql('disciplinas')+'>=2':'1'},'completo',${COMPLETO},'ofertas',json(${OFERTAS}),
  'historico',json((SELECT json_group_array(json_object('operacao',operacao,'campo',campo,'antes',valor_anterior,'depois',valor_novo,'origem',origem,'responsavel',responsavel,'registrado_em',registrado_em)) FROM
   (SELECT h.*,p.nome AS responsavel FROM ec_historico AS h LEFT JOIN pes_pessoas AS p ON p.id=h.pessoa_id WHERE h.disciplina_id=d.id ORDER BY h.id DESC LIMIT 100)))) AS dados
  FROM ec_vw_disciplinas_efetivas AS d WHERE d.id=$entidade AND ${MARCA}`;
}

// Campos que a ficha grava e que vão para o histórico, na ordem da ficha.
const CAMPOS_HISTORICO=['codigo','nome','universo','departamento','creditos_aula','creditos_trabalho','creditos_total','ch_total','situacao','link_jupiter'];
const PARAMETRO={codigo:'$codigo',nome:'$nome',universo:'$universo',departamento:'$departamento',creditos_aula:'$aula',creditos_trabalho:'$trabalho',creditos_total:'$total',ch_total:'$ch',situacao:'$situacao',link_jupiter:'$link'};
const ANTERIORES_TEXTO=id=>`(SELECT group_concat(codigo,', ') FROM (SELECT codigo FROM ec_codigos_anteriores WHERE disciplina_id=${id} ORDER BY codigo))`;
const NOVOS_ANTERIORES_TEXTO="(SELECT group_concat(value,', ') FROM (SELECT value FROM json_each($anteriores) ORDER BY value))";

export function montarFicha({dados,anteriores,ch,preservarCreditos=false}){
 const aula=dados.creditos_aula,trabalho=dados.creditos_trabalho;
 const params={versao:dados.versao,codigo:dados.codigo,nome:dados.nome.trim().replace(/\s+/g,' '),universo:dados.universo,departamento:dados.departamento?.trim()||null,
  aula:preservarCreditos?null:aula,trabalho:preservarCreditos?null:trabalho,total:preservarCreditos?null:totalCreditos(aula,trabalho),ch:preservarCreditos?null:(ch===undefined?cargaHoraria(aula,trabalho):ch),situacao:dados.situacao,link:dados.link_jupiter||null,anteriores:JSON.stringify([...anteriores].sort())};
 const existente='$versao>0';
 const historico=CAMPOS_HISTORICO.filter(c=>!preservarCreditos||!['creditos_aula','creditos_trabalho','creditos_total','ch_total'].includes(c)).map(c=>`INSERT INTO ec_historico (disciplina_id,operacao,campo,valor_anterior,valor_novo,origem,pessoa_id,registrado_em)
   SELECT id,'ALTERADA','${c}',CAST(${c} AS TEXT),CAST(${PARAMETRO[c]} AS TEXT),'FICHA',${ATOR},${INSTANTE} FROM ec_disciplinas WHERE id=$entidade AND ${existente} AND ${c} IS NOT ${PARAMETRO[c]} AND ${MARCA}`);
 const creditoInsert=preservarCreditos?'NULL,NULL,NULL,NULL':'$aula,$trabalho,$total,$ch';
 const creditoUpdate=preservarCreditos?'':',creditos_aula=$aula,creditos_trabalho=$trabalho,creditos_total=$total,ch_total=$ch';
 return {params,
  precondicao:[
   ['versao','VERSAO_SUPERADA',"(($versao=0 AND NOT EXISTS (SELECT 1 FROM ec_disciplinas WHERE id=$entidade)) OR EXISTS (SELECT 1 FROM ec_disciplinas WHERE id=$entidade AND versao=$versao))"],
   ['nao_substituida','DISCIPLINA_SUBSTITUIDA',"NOT EXISTS (SELECT 1 FROM ec_disciplinas WHERE id=$entidade AND situacao='SUBSTITUIDA')"],
   ['codigo_livre','CODIGO_EM_USO',"NOT EXISTS (SELECT 1 FROM ec_disciplinas WHERE codigo=$codigo AND id<>$entidade AND situacao<>'SUBSTITUIDA')"],
   ['codigo_nao_anterior','CODIGO_ANTERIOR_DE_OUTRA',"NOT EXISTS (SELECT 1 FROM ec_codigos_anteriores WHERE codigo=$codigo AND disciplina_id<>$entidade)"],
   ['anteriores_livres','CODIGO_ANTERIOR_EM_USO',"NOT EXISTS (SELECT 1 FROM json_each($anteriores) AS j WHERE EXISTS (SELECT 1 FROM ec_disciplinas WHERE codigo=j.value AND id<>$entidade AND situacao<>'SUBSTITUIDA'))"],
   ['autor_identificado','CONTA_DE_SETOR',`${ATOR} IS NOT NULL`],
  ],
  detalheSucesso:"json_object('nova',CASE WHEN $versao=0 THEN 1 ELSE 0 END)",
  escritas:[
   `INSERT INTO ec_disciplinas (id,codigo,nome,universo,departamento,creditos_aula,creditos_trabalho,creditos_total,ch_total,situacao,link_jupiter,origem_registro,criada_em,criada_por_pessoa_id,atualizada_em,atualizada_por_pessoa_id,versao)
    SELECT $entidade,$codigo,$nome,$universo,$departamento,${creditoInsert},$situacao,$link,'Cadastro manual',${INSTANTE},${ATOR},${INSTANTE},${ATOR},1 WHERE $versao=0 AND ${MARCA}`,
   `INSERT INTO ec_historico (disciplina_id,operacao,campo,origem,pessoa_id,registrado_em) SELECT $entidade,'CRIADA',NULL,'FICHA',${ATOR},${INSTANTE} WHERE $versao=0 AND ${MARCA}`,
   ...historico,
   `INSERT INTO ec_historico (disciplina_id,operacao,campo,valor_anterior,valor_novo,origem,pessoa_id,registrado_em)
    SELECT $entidade,'ALTERADA','codigos_anteriores',${ANTERIORES_TEXTO('$entidade')},${NOVOS_ANTERIORES_TEXTO},'FICHA',${ATOR},${INSTANTE} WHERE ${existente} AND ${ANTERIORES_TEXTO('$entidade')} IS NOT ${NOVOS_ANTERIORES_TEXTO} AND ${MARCA}`,
   `UPDATE ec_disciplinas SET codigo=$codigo,nome=$nome,universo=$universo,departamento=$departamento${creditoUpdate},situacao=$situacao,link_jupiter=$link,
    atualizada_em=${INSTANTE},atualizada_por_pessoa_id=${ATOR},versao=versao+1 WHERE id=$entidade AND ${existente} AND ${MARCA}`,
   `DELETE FROM ec_codigos_anteriores WHERE disciplina_id=$entidade AND codigo NOT IN (SELECT value FROM json_each($anteriores)) AND ${MARCA}`,
   `INSERT INTO ec_codigos_anteriores (disciplina_id,codigo,registrado_em) SELECT $entidade,value,${INSTANTE} FROM json_each($anteriores) WHERE ${MARCA} ON CONFLICT DO NOTHING`,
  ]};
}

export const operacoes=[
 ...operacoesImportacao,...operacoesEstrutura,
 {
  // Lista do catálogo ({termo, universo, situacao, pagina}) ou ficha ({id}).
  codigo:'EC.DISCIPLINAS.CONSULTAR',natureza:'LEITURA',exige:'PERFIL',entidade:'ec_disciplinas',escopo:EQUIPE,
  entidadeId:d=>d.id??null,validar:validarConsulta,
  montar:async({dados,env,db})=>{const real=env.PORTAL_REAL==='1';
   if(dados.id){const r=await retratoEstrutura(db),d=efetivas(r).find(x=>x.id===dados.id);const ofertas=(d?.oferta.ofertas??[]).map(o=>({curriculo:o.curriculo_codigo,habilitacao:r.ins_habilitacoes.find(h=>h.id===r.ec_curriculos.find(c=>c.codigo===o.curriculo_codigo)?.habilitacao_id)?.nome_curto??o.curriculo_codigo,tipo:o.tipo,periodo_ideal:o.periodo_ideal,semestre:o.periodo_ideal?(o.periodo_ideal%2?1:2):null,requisitos:r.ec_requisitos.filter(x=>x.disciplina_id===dados.id&&x.curriculo_codigo===o.curriculo_codigo).map(x=>({codigo:x.requisito_codigo,grupo:x.grupo,relacao:x.relacao,nome:r.ec_disciplinas.find(t=>t.id===x.requisito_disciplina_id)?.nome??null}))}));return {precondicao:[['disciplina_existe','DISCIPLINA_INEXISTENTE','EXISTS (SELECT 1 FROM ec_disciplinas WHERE id=$entidade)'],['base','PREVIA_DESATUALIZADA','EXISTS(SELECT 1 FROM ec_estado WHERE revisao=$base)']],params:{ofertas:JSON.stringify(ofertas),semestre_efetivo:d?.semestre_efetivo??null,base:r.estado.revisao},escritas:[],leituras:[consultaFicha(real).replace('json('+OFERTAS+')','json($ofertas)').replace("'semestre_oferecimento',d.semestre_oferecimento","'semestre_oferecimento',$semestre_efetivo")]};}
   return {params:parametrosConsulta(dados),escritas:[],detalheSucesso:`json_object('pagina',$offset/${POR_PAGINA},'busca',$termo<>'','universo',$universo,'situacao',$situacao)`,leituras:[consultaLista(real)]};},
  resultado:parse,
 },
 {
  codigo:'EC.DISCIPLINA.SALVAR',natureza:'ALTERACAO',exige:'PERFIL',entidade:'ec_disciplinas',escopo:EQUIPE,entidadeId:d=>d.id,
  validar:validarFicha,
  // Troca de código pela ficha (EC-R03, mesma disciplina): o código que
  // está gravado entra nos anteriores. Créditos e carga horária não são
  // gravados por esta ficha; se o pedido os altera, a resposta nomeia a
  // recusa e os outros campos seguem.
  montar:async({dados,db})=>{
   const registro=(await todas(db,'SELECT * FROM ec_vw_disciplinas_efetivas WHERE id=$id',{id:dados.id})).linhas[0],atual=registro?.codigo;
   const anteriores=new Set(dados.codigos_anteriores);if(atual&&atual!==dados.codigo)anteriores.add(atual);
   const diferem=['creditos_aula','creditos_trabalho','ch_total'].filter(k=>dados[k]!==undefined&&dados[k]!==(registro?.[k]??null));
   const recusa=diferem.length?{campo:diferem[0],motivo:'CREDITOS_SO_NA_ESTRUTURA',campos:diferem}:null;
   const leitura=["SELECT json_object('recusa',json($recusa_creditos)) AS dados WHERE "+MARCA];
   const ficha=montarFicha({dados,anteriores,preservarCreditos:true});
   const comRecusa=base=>({...base,params:{...base.params,recusa_creditos:recusa?JSON.stringify(recusa):null},leituras:leitura});
   if(!registro?.dados_jupiter)return comRecusa(ficha);
   const campos=Object.fromEntries(['nome','departamento'].map(k=>[k,dados[k]]));
   const edicao=await montarEdicao({db,dados:{id:dados.id,versao:dados.versao,campos}});
   return comRecusa({...edicao,params:{...ficha.params,...edicao.params,codigo:dados.codigo},precondicao:[...edicao.precondicao,...ficha.precondicao,['universo','ORIGEM_JUPITER_PRESERVADA',dados.universo===registro.universo?'1':'0']],escritas:[...edicao.escritas,...ficha.escritas.filter(x=>['codigo','situacao','link_jupiter'].some(k=>x.includes("'ALTERADA','"+k+"'"))),`UPDATE ec_disciplinas SET codigo=$codigo,situacao=$situacao,link_jupiter=$link,selecionada_para_grade=CASE WHEN $situacao='EXCLUIDA' THEN 0 ELSE selecionada_para_grade END WHERE id=$entidade AND ${MARCA}`,...ficha.escritas.filter(x=>x.startsWith('DELETE FROM ec_codigos_anteriores')||x.startsWith('INSERT INTO ec_codigos_anteriores')||x.includes("'codigos_anteriores'"))]});
  },
  resultado:async(db,id,leituras)=>{
   const row=(await todas(db,'SELECT id,codigo,versao FROM ec_disciplinas WHERE id=$id',{id})).linhas[0]??null;
   if(!row)return null;
   const aviso=leituras?.[0]?.dados?JSON.parse(leituras[0].dados):{};
   return aviso.recusa?{...row,recusa:aviso.recusa}:row;
  },
 },
 {
  // Consulta restrita dos formulários (EC-R21): até dez códigos; devolve
  // só o código atual, o nome, os créditos e se está ativa. O código
  // anterior vira o atual quando aponta uma disciplina só. Código fora do
  // catálogo volta como não encontrado, sem recusa.
  codigo:'EC.CATALOGO.CONSULTAR',natureza:'LEITURA',exige:'CONTA_INSTITUCIONAL',entidade:'ec_disciplinas',titular:SESSAO,entidadeId:()=>null,
  validar:d=>{if(Object.keys(d).some(k=>k!=='codigos')||!Array.isArray(d.codigos)||!d.codigos.length||d.codigos.length>LIMITE_CONSULTA||d.codigos.some(c=>typeof c!=='string'||!CODIGO.test(normalizarCodigo(c))))return {motivo:'CAMPO_INVALIDO',campo:'codigos'};return null;},
  conteudo:d=>({codigos:[...new Set(d.codigos.map(normalizarCodigo))]}),
  montar:({dados})=>({params:{codigos:JSON.stringify([...new Set(dados.codigos.map(normalizarCodigo))])},escritas:[],
   leituras:[`SELECT json_object('disciplinas',json((SELECT json_group_array(json_object('codigo_informado',c.value,'encontrada',CASE WHEN d.id IS NULL THEN 0 ELSE 1 END,
     'codigo',d.codigo,'nome',d.nome,'creditos_aula',d.creditos_aula,'creditos_trabalho',d.creditos_trabalho,'ativa',CASE WHEN d.situacao='ATIVA' THEN 1 ELSE 0 END,'pelo_codigo_anterior',CASE WHEN d.id IS NOT NULL AND d.codigo<>c.value THEN 1 ELSE 0 END))
    FROM json_each($codigos) AS c LEFT JOIN ec_vw_disciplinas_efetivas AS d ON d.id=coalesce(
     (SELECT id FROM ec_vw_disciplinas_efetivas WHERE codigo=c.value AND situacao<>'SUBSTITUIDA'),
     (SELECT id FROM ec_vw_disciplinas_efetivas WHERE codigo=c.value ORDER BY atualizada_em DESC LIMIT 1),
     (SELECT min(disciplina_id) FROM ec_codigos_anteriores WHERE codigo=c.value HAVING count(DISTINCT disciplina_id)=1))))) AS dados WHERE ${MARCA}`]}),
  resultado:parse,
 },
];
