// Regras curriculares (B6 do cronograma de migração): os conjuntos de
// regras de integralização por habilitação e currículo, que a equipe
// mantém no gerenciador e que o aluno usa na contagem de créditos, feita
// no navegador. No B7 a análise de histórico da colação e dos diplomas lê
// os mesmos conjuntos. Sessão, autorização, idempotência, instante e
// auditoria são do núcleo.
//   RC-R01  só conjuntos ATIVO vão à contagem do aluno;
//   RC-R06  correção de conjunto ATIVO guarda cópia antes e depois;
//   RC-R07  nada do aluno vai ao servidor: a consulta só entrega regras;
//   RC-R08  ativar exige rascunho completo e inativa, no mesmo batch, o
//           ATIVO da mesma habilitação e do mesmo currículo;
//   RC-R09  só o rascunho é editado à vontade; o ATIVO, só por correção
//           com motivo, sem mudar habilitação, currículo nem seleção; o
//           INATIVO, nunca; mudar um conjunto é copiá-lo;
//   RC-R10  um requisito por critério no conjunto;
//   RC-R11  rascunho descartado vira INATIVO, sem apagar.
import {MARCA,INSTANTE,ATOR} from '../unidade.mjs';
import {nivelMenuSql} from '../portal-politica.mjs';
import {todas} from '../d1.mjs';
import {PARSER_VERSION,ENGINE_VERSION} from '../../../shared/historico/config.mjs';
import {validarConjunto,errosDoConjunto,ID,CURRICULO} from '../../../shared/regras-curriculares.mjs';

export const MODULO='rc';
const EQUIPE="EXISTS (SELECT 1 FROM ace_sessoes WHERE id = $sessao AND portal = 'EQUIPE')";
const SESSAO="EXISTS (SELECT 1 FROM ace_sessoes WHERE id = $sessao)";
const parse=(_db,_id,leituras)=>leituras?.[0]?JSON.parse(leituras[0].dados):null;
const ESTADO_ORDEM="CASE c.estado WHEN 'ATIVO' THEN 0 WHEN 'RASCUNHO' THEN 1 ELSE 2 END";

// O conjunto inteiro como JSON: a ficha do gerenciador, a cópia da revisão
// (RC-R06) e a base da cópia (RC-R09) usam a mesma forma. Só requisitos,
// grupos e disciplinas ativos; o retirado fica na tabela com ativo = 0.
const REQUISITOS=c=>`json((SELECT json_group_array(json_object('id',id,'criterio',criterio,'rotulo',rotulo,'campo',campo_parser_codigo,'tipo_credito',tipo_credito,'operador',operador,'valor',valor,'unidade',unidade,'obrigatorio',obrigatorio,'descricao',descricao,'observacao',observacao)) FROM
 (SELECT r.*,p.tipo_credito FROM rc_requisitos_numericos AS r LEFT JOIN rc_campos_parser AS p ON p.codigo=r.campo_parser_codigo WHERE r.conjunto_id=${c} AND r.ativo=1 ORDER BY r.ordem,r.criterio)))`;
const GRUPOS=c=>`json((SELECT json_group_array(json_object('id',id,'nome',nome,'tipo',tipo_regra,'valor_minimo',valor_minimo,'unidade',unidade,'campo_soma',campo_soma,'observacao',observacao)) FROM
 (SELECT * FROM rc_grupos WHERE conjunto_id=${c} AND ativo=1 ORDER BY nome,id)))`;
const DISCIPLINAS=c=>`json((SELECT json_group_array(json_object('id',id,'codigo',codigo,'disciplina_id',disciplina_id,'nome',nome,'nome_informado',nome_informado,'no_catalogo',no_catalogo,'tipo',tipo_regra,'grupo_id',grupo_id,'status_aceitos',status_aceitos,'observacao',observacao)) FROM
 (SELECT d.*,coalesce(e.nome,d.nome_informado) AS nome,CASE WHEN d.disciplina_id IS NULL THEN 0 ELSE 1 END AS no_catalogo FROM rc_disciplinas_regra AS d LEFT JOIN ec_disciplinas AS e ON e.id=d.disciplina_id WHERE d.conjunto_id=${c} AND d.ativo=1 ORDER BY d.ordem,d.codigo)))`;
export const conjuntoJson=c=>`(SELECT json_object('id',c.id,'habilitacao_id',c.habilitacao_id,'curriculo_codigo',c.curriculo_codigo,'versao_regras',c.versao_regras,'vigencia_inicio',c.vigencia_inicio,'vigencia_fim',c.vigencia_fim,
 'estado',c.estado,'selecao_automatica',c.selecao_automatica,'criterio_selecao',c.criterio_selecao,'semestres_minimos',c.semestres_minimos,'semestres_maximos',c.semestres_maximos,
 'excedente_eletivas_compensa_livres',c.excedente_eletivas_compensa_livres,'observacao',c.observacao,'origem',c.origem,'copiado_de_id',c.copiado_de_id,'revisao',c.revisao,'versao',c.versao,
 'requisitos',${REQUISITOS('c.id')},'grupos',${GRUPOS('c.id')},'disciplinas',${DISCIPLINAS('c.id')}) FROM rc_conjuntos AS c WHERE c.id=${c})`;

// Leitura do conjunto, dos campos do leitor e do catálogo, para montar as
// gravações (a versão lida protege contra mudança no meio).
async function lerConjunto(db,id){
 const l=(await todas(db,`SELECT ${conjuntoJson('$id')} AS dados`,{id})).linhas[0]?.dados;
 return l?JSON.parse(l):null;
}
const camposDoLeitor=async db=>new Set((await todas(db,'SELECT codigo FROM rc_campos_parser WHERE ativo=1')).linhas.map(x=>x.codigo));
async function noCatalogo(db,codigos){
 if(!codigos.length)return new Map();
 const {linhas}=await todas(db,"SELECT id,codigo,nome FROM ec_disciplinas WHERE codigo IN (SELECT value FROM json_each($c)) AND situacao<>'SUBSTITUIDA'",{c:JSON.stringify(codigos)});
 return new Map(linhas.map(x=>[x.codigo,x]));
}

// As listas como serão gravadas: ordem pela posição na tela; disciplina do
// catálogo guarda o disciplina_id e não o nome informado.
function listas(dados,catalogo){
 return {
  requisitos:dados.requisitos.map((r,i)=>({id:r.id,criterio:r.criterio,rotulo:r.rotulo.trim(),campo:r.campo,operador:r.operador,valor:r.valor,unidade:r.unidade?.trim()||null,obrigatorio:r.obrigatorio,descricao:r.descricao?.trim()||null,observacao:r.observacao?.trim()||null,ordem:(i+1)*10})),
  grupos:dados.grupos.map(g=>({id:g.id,nome:g.nome.trim(),tipo:g.tipo,valor_minimo:g.valor_minimo,unidade:g.unidade?.trim()||null,campo_soma:g.tipo==='MIN_CREDITS'?g.campo_soma:null,observacao:g.observacao?.trim()||null})),
  disciplinas:dados.disciplinas.map((x,i)=>{const e=catalogo.get(x.codigo);return {id:x.id,codigo:x.codigo,disciplina_id:e?.id??null,nome_informado:e?null:(x.nome_informado?.trim()||null),nome:e?.nome??(x.nome_informado?.trim()||null),tipo:x.tipo,grupo_id:x.tipo==='GRUPO'?x.grupo_id:null,status_aceitos:x.status_aceitos?.trim()||null,observacao:x.observacao?.trim()||null,ordem:(i+1)*10};}),
 };
}
const j=campo=>`json_extract(value,'$.${campo}')`;
// Gravação das listas: tudo do conjunto fica inativo e o que veio volta
// ativo (assim trocar critérios ou códigos entre linhas não esbarra nos
// índices únicos parciais, RC-R10).
const ESCRITAS_LISTAS=[
 `UPDATE rc_requisitos_numericos SET ativo=0 WHERE conjunto_id=$entidade AND ativo=1 AND ${MARCA}`,
 `UPDATE rc_disciplinas_regra SET ativo=0 WHERE conjunto_id=$entidade AND ativo=1 AND ${MARCA}`,
 `UPDATE rc_grupos SET ativo=0 WHERE conjunto_id=$entidade AND ativo=1 AND ${MARCA}`,
 `INSERT INTO rc_requisitos_numericos (id,conjunto_id,criterio,rotulo,campo_parser_codigo,operador,valor,unidade,obrigatorio,descricao,ordem,ativo,observacao)
  SELECT ${j('id')},$entidade,${j('criterio')},${j('rotulo')},${j('campo')},${j('operador')},${j('valor')},${j('unidade')},${j('obrigatorio')},${j('descricao')},${j('ordem')},1,${j('observacao')} FROM json_each($requisitos) WHERE ${MARCA}
  ON CONFLICT (id) DO UPDATE SET criterio=excluded.criterio,rotulo=excluded.rotulo,campo_parser_codigo=excluded.campo_parser_codigo,operador=excluded.operador,valor=excluded.valor,unidade=excluded.unidade,obrigatorio=excluded.obrigatorio,descricao=excluded.descricao,ordem=excluded.ordem,ativo=1,observacao=excluded.observacao`,
 `INSERT INTO rc_grupos (id,conjunto_id,nome,tipo_regra,valor_minimo,unidade,campo_soma,ativo,observacao)
  SELECT ${j('id')},$entidade,${j('nome')},${j('tipo')},${j('valor_minimo')},${j('unidade')},${j('campo_soma')},1,${j('observacao')} FROM json_each($grupos) WHERE ${MARCA}
  ON CONFLICT (id) DO UPDATE SET nome=excluded.nome,tipo_regra=excluded.tipo_regra,valor_minimo=excluded.valor_minimo,unidade=excluded.unidade,campo_soma=excluded.campo_soma,ativo=1,observacao=excluded.observacao`,
 `INSERT INTO rc_disciplinas_regra (id,conjunto_id,codigo,disciplina_id,nome_informado,tipo_regra,grupo_id,status_aceitos,ativo,ordem,observacao)
  SELECT ${j('id')},$entidade,${j('codigo')},${j('disciplina_id')},${j('nome_informado')},${j('tipo')},${j('grupo_id')},${j('status_aceitos')},1,${j('ordem')},${j('observacao')} FROM json_each($disciplinas) WHERE ${MARCA}
  ON CONFLICT (id) DO UPDATE SET codigo=excluded.codigo,disciplina_id=excluded.disciplina_id,nome_informado=excluded.nome_informado,tipo_regra=excluded.tipo_regra,grupo_id=excluded.grupo_id,status_aceitos=excluded.status_aceitos,ativo=1,ordem=excluded.ordem,observacao=excluded.observacao`,
];
// Os identificadores das linhas são do conjunto: um id de outro conjunto
// não pode ser reaproveitado aqui.
const idsProprios=(tabela,param)=>`NOT EXISTS (SELECT 1 FROM json_each(${param}) AS x JOIN ${tabela} AS t ON t.id=json_extract(x.value,'$.id') WHERE t.conjunto_id<>$entidade)`;
const PRE_LISTAS=[
 ['ids_do_conjunto','ID_DE_OUTRO_CONJUNTO',`${idsProprios('rc_requisitos_numericos','$requisitos')} AND ${idsProprios('rc_grupos','$grupos')} AND ${idsProprios('rc_disciplinas_regra','$disciplinas')}`],
 ['campos_do_leitor','CAMPO_DO_HISTORICO_INEXISTENTE',"NOT EXISTS (SELECT 1 FROM json_each($requisitos) AS x WHERE NOT EXISTS (SELECT 1 FROM rc_campos_parser WHERE codigo=json_extract(x.value,'$.campo') AND ativo=1))"],
 ['habilitacao_existe','HABILITACAO_INEXISTENTE','EXISTS (SELECT 1 FROM ins_habilitacoes WHERE id=$habilitacao)'],
 ['curriculo_da_habilitacao','CURRICULO_DE_OUTRA_HABILITACAO','($curriculo IS NULL OR EXISTS (SELECT 1 FROM ec_curriculos WHERE codigo=$curriculo AND habilitacao_id=$habilitacao))'],
];
const INSERIR_CONJUNTO=`INSERT INTO rc_conjuntos (id,habilitacao_id,curriculo_codigo,versao_regras,vigencia_inicio,vigencia_fim,estado,selecao_automatica,criterio_selecao,semestres_minimos,semestres_maximos,excedente_eletivas_compensa_livres,observacao,origem,copiado_de_id,criado_em,criado_por_pessoa_id,revisao,ultima_revisao_em,ultima_revisao_por_pessoa_id,versao)
 SELECT $entidade,$habilitacao,$curriculo,$versao_regras,$vigencia_inicio,$vigencia_fim,'RASCUNHO',$selecao,$criterio_selecao,$semestres_min,$semestres_max,$compensa,$observacao,'PORTAL',$copiado_de,${INSTANTE},${ATOR},1,${INSTANTE},${ATOR},1 WHERE $versao=0 AND ${MARCA}`;
function paramsConjunto(d,l,extra={}){
 const t=v=>typeof v==='string'&&v.trim()?v.trim():null;
 return {versao:d.versao,habilitacao:d.habilitacao_id,curriculo:d.curriculo_codigo,versao_regras:t(d.versao_regras),vigencia_inicio:d.vigencia_inicio,vigencia_fim:d.vigencia_fim,selecao:d.selecao_automatica,criterio_selecao:t(d.criterio_selecao),
  semestres_min:d.semestres_minimos,semestres_max:d.semestres_maximos,compensa:d.excedente_eletivas_compensa_livres,observacao:t(d.observacao),copiado_de:null,
  requisitos:JSON.stringify(l.requisitos),grupos:JSON.stringify(l.grupos),disciplinas:JSON.stringify(l.disciplinas),...extra};
}

export async function montarSalvar({dados,db}){
 const atual=dados.versao>0?await lerConjunto(db,dados.id):null;
 const catalogo=await noCatalogo(db,dados.disciplinas.map(x=>x.codigo));
 const l=listas(dados,catalogo);
 const corrigindo=atual?.estado==='ATIVO';
 const motivo=dados.motivo?.trim()||null;
 // Um ATIVO corrigido nunca fica incompleto (RC-R09): a lista de pendências
 // é a mesma da ativação, sobre o conjunto como ficaria.
 const completo=corrigindo?errosDoConjunto({...dados,...l},{campos:await camposDoLeitor(db)}).length===0:true;
 return {params:paramsConjunto(dados,l,{corrigindo:corrigindo?1:0,motivo,antes:atual?JSON.stringify(atual):null}),
  precondicao:[
   ['versao','VERSAO_SUPERADA','(($versao=0 AND NOT EXISTS (SELECT 1 FROM rc_conjuntos WHERE id=$entidade)) OR EXISTS (SELECT 1 FROM rc_conjuntos WHERE id=$entidade AND versao=$versao))'],
   ['nao_inativo','CONJUNTO_INATIVO',"NOT EXISTS (SELECT 1 FROM rc_conjuntos WHERE id=$entidade AND estado='INATIVO')"],
   // O estado lido decide se é correção; se mudou, a versão já recusa.
   ['correcao_com_motivo','MOTIVO_OBRIGATORIO',"(NOT EXISTS (SELECT 1 FROM rc_conjuntos WHERE id=$entidade AND estado='ATIVO') OR ($corrigindo=1 AND $motivo IS NOT NULL))"],
   ['ativo_mantem_escopo','ATIVO_NAO_MUDA_HABILITACAO_NEM_CURRICULO',"NOT EXISTS (SELECT 1 FROM rc_conjuntos WHERE id=$entidade AND estado='ATIVO' AND (habilitacao_id<>$habilitacao OR curriculo_codigo IS NOT $curriculo OR selecao_automatica<>$selecao OR criterio_selecao IS NOT $criterio_selecao))"],
   ['ativo_completo','ATIVO_FICARIA_INCOMPLETO',completo?'1':'0'],
   ...PRE_LISTAS,
  ],
  detalheSucesso:"json_object('novo',CASE WHEN $versao=0 THEN 1 ELSE 0 END,'correcao',$corrigindo)",
  escritas:[
   INSERIR_CONJUNTO,
   `UPDATE rc_conjuntos SET habilitacao_id=$habilitacao,curriculo_codigo=$curriculo,versao_regras=$versao_regras,vigencia_inicio=$vigencia_inicio,vigencia_fim=$vigencia_fim,selecao_automatica=$selecao,criterio_selecao=$criterio_selecao,
     semestres_minimos=$semestres_min,semestres_maximos=$semestres_max,excedente_eletivas_compensa_livres=$compensa,observacao=$observacao,revisao=revisao+$corrigindo,ultima_revisao_em=${INSTANTE},ultima_revisao_por_pessoa_id=${ATOR},versao=versao+1
    WHERE id=$entidade AND $versao>0 AND ${MARCA}`,
   ...ESCRITAS_LISTAS,
   `INSERT INTO rc_revisoes (conjunto_id,revisao,revisao_anterior,registrada_em,registrada_por_pessoa_id,motivo,entidade_tipo,entidade_id,copia_antes_json,copia_depois_json,execucao_id)
    SELECT id,revisao,revisao-1,${INSTANTE},${ATOR},$motivo,'CONJUNTO',id,$antes,${conjuntoJson('$entidade')},$exec FROM rc_conjuntos WHERE id=$entidade AND $corrigindo=1 AND ${MARCA}`,
  ]};
}

export async function montarCopiar({dados,db,novoId=()=>crypto.randomUUID()}){
 const origem=await lerConjunto(db,dados.origem_id);
 const curriculo=dados.curriculo_codigo??origem?.curriculo_codigo??null;
 const hab=dados.curriculo_codigo?(await todas(db,'SELECT habilitacao_id FROM ec_curriculos WHERE codigo=$c',{c:dados.curriculo_codigo})).linhas[0]?.habilitacao_id??null:origem?.habilitacao_id??null;
 if(!origem||!hab)return {params:{origem_versao:-1},precondicao:[['origem_existe',origem?'CURRICULO_INEXISTENTE':'CONJUNTO_INEXISTENTE','0']],escritas:[]};
 // Identificadores novos (RC-R09); os grupos levam as disciplinas junto.
 const grupos=new Map(origem.grupos.map(g=>[g.id,novoId()]));
 const numerica=/^[0-9]+$/.test(origem.versao_regras??'');
 const copia={...origem,id:dados.id,versao:0,curriculo_codigo:curriculo,habilitacao_id:hab,selecao_automatica:0,versao_regras:numerica&&curriculo===origem.curriculo_codigo?String(Number(origem.versao_regras)+1):origem.versao_regras,
  requisitos:origem.requisitos.map(r=>({...r,id:novoId()})),grupos:origem.grupos.map(g=>({...g,id:grupos.get(g.id)})),
  disciplinas:origem.disciplinas.map(x=>({...x,id:novoId(),grupo_id:x.grupo_id?grupos.get(x.grupo_id):null}))};
 const l=listas(copia,await noCatalogo(db,copia.disciplinas.map(x=>x.codigo)));
 return {params:{...paramsConjunto(copia,l,{copiado_de:origem.id}),origem:origem.id,origem_versao:origem.versao},
  precondicao:[
   ['origem_inalterada','VERSAO_SUPERADA','EXISTS (SELECT 1 FROM rc_conjuntos WHERE id=$origem AND versao=$origem_versao)'],
   ['id_livre','CONJUNTO_JA_EXISTE','NOT EXISTS (SELECT 1 FROM rc_conjuntos WHERE id=$entidade)'],
   ...PRE_LISTAS.slice(1),
  ],
  detalheSucesso:"json_object('origem',$origem)",
  escritas:[INSERIR_CONJUNTO,...ESCRITAS_LISTAS.slice(3)]};
}

export async function montarAtivar({dados,db}){
 const atual=await lerConjunto(db,dados.id);
 const erros=atual?errosDoConjunto(atual,{campos:await camposDoLeitor(db)}):['inexistente'];
 return {params:{versao:dados.versao},
  precondicao:[
   ['versao','VERSAO_SUPERADA','EXISTS (SELECT 1 FROM rc_conjuntos WHERE id=$entidade AND versao=$versao)'],
   ['rascunho','SO_RASCUNHO_E_ATIVADO',"EXISTS (SELECT 1 FROM rc_conjuntos WHERE id=$entidade AND estado='RASCUNHO')"],
   ['completo','CONJUNTO_INCOMPLETO',erros.length?'0':'1'],
   ['curriculo_da_habilitacao','CURRICULO_DE_OUTRA_HABILITACAO','EXISTS (SELECT 1 FROM rc_conjuntos AS c JOIN ec_curriculos AS e ON e.codigo=c.curriculo_codigo AND e.habilitacao_id=c.habilitacao_id WHERE c.id=$entidade)'],
  ],
  // O evento registra qual ATIVO foi substituído (lido antes das escritas).
  detalheSucesso:"json_object('substituiu',(SELECT o.id FROM rc_conjuntos AS o JOIN rc_conjuntos AS c ON c.id=$entidade WHERE o.estado='ATIVO' AND o.habilitacao_id=c.habilitacao_id AND o.curriculo_codigo=c.curriculo_codigo AND o.id<>c.id))",
  escritas:[
   `UPDATE rc_conjuntos SET estado='INATIVO',versao=versao+1,ultima_revisao_em=${INSTANTE},ultima_revisao_por_pessoa_id=${ATOR}
    WHERE estado='ATIVO' AND id<>$entidade AND (habilitacao_id,curriculo_codigo)=(SELECT habilitacao_id,curriculo_codigo FROM rc_conjuntos WHERE id=$entidade) AND ${MARCA}`,
   `UPDATE rc_conjuntos SET estado='ATIVO',versao=versao+1,ultima_revisao_em=${INSTANTE},ultima_revisao_por_pessoa_id=${ATOR} WHERE id=$entidade AND ${MARCA}`,
  ]};
}

export function montarInativar({dados}){
 return {params:{versao:dados.versao},
  precondicao:[
   ['versao','VERSAO_SUPERADA','EXISTS (SELECT 1 FROM rc_conjuntos WHERE id=$entidade AND versao=$versao)'],
   ['nao_inativo','CONJUNTO_INATIVO',"EXISTS (SELECT 1 FROM rc_conjuntos WHERE id=$entidade AND estado IN ('RASCUNHO','ATIVO'))"],
  ],
  detalheSucesso:"json_object('estado_anterior',(SELECT estado FROM rc_conjuntos WHERE id=$entidade))",
  escritas:[`UPDATE rc_conjuntos SET estado='INATIVO',versao=versao+1,ultima_revisao_em=${INSTANTE},ultima_revisao_por_pessoa_id=${ATOR} WHERE id=$entidade AND ${MARCA}`]};
}

const HABILITACOES="json((SELECT json_group_array(json_object('id',id,'nome',nome,'nome_curto',nome_curto,'codigo',codigo_jupiter,'curso',curso)) FROM (SELECT h.*,c.codigo_jupiter AS curso FROM ins_habilitacoes AS h JOIN ins_cursos AS c ON c.id=h.curso_id ORDER BY coalesce(h.ordem_principal,99),h.nome)))";
const CURRICULOS="json((SELECT json_group_array(json_object('codigo',codigo,'habilitacao_id',habilitacao_id,'vigente',vigente,'duracao_minima',duracao_minima,'duracao_maxima',duracao_maxima)) FROM (SELECT * FROM ec_curriculos ORDER BY codigo)))";
const CAMPOS="json((SELECT json_group_array(json_object('codigo',codigo,'rotulo',rotulo,'tipo_credito',tipo_credito)) FROM (SELECT * FROM rc_campos_parser WHERE ativo=1 ORDER BY rowid)))";
const contar=(t,c)=>`(SELECT count(*) FROM ${t} WHERE conjunto_id=${c} AND ativo=1)`;
export function consultaLista(real){
 return `SELECT json_object('conjuntos',json((SELECT json_group_array(json_object('id',id,'habilitacao_id',habilitacao_id,'habilitacao',habilitacao,'curriculo_codigo',curriculo_codigo,'versao_regras',versao_regras,'estado',estado,'origem',origem,'revisao',revisao,'versao',versao,
   'ultima_revisao_em',ultima_revisao_em,'ultima_revisao_por',ultima_revisao_por,'requisitos',nr,'grupos',ng,'disciplinas',nd)) FROM
  (SELECT c.*,h.nome AS habilitacao,p.nome AS ultima_revisao_por,${contar('rc_requisitos_numericos','c.id')} AS nr,${contar('rc_grupos','c.id')} AS ng,${contar('rc_disciplinas_regra','c.id')} AS nd
   FROM rc_conjuntos AS c JOIN ins_habilitacoes AS h ON h.id=c.habilitacao_id LEFT JOIN pes_pessoas AS p ON p.id=c.ultima_revisao_por_pessoa_id
   ORDER BY coalesce(h.ordem_principal,99),h.nome,${ESTADO_ORDEM},c.curriculo_codigo,c.ultima_revisao_em DESC))),
  'habilitacoes',${HABILITACOES},'curriculos',${CURRICULOS},'campos',${CAMPOS},'editar',${real?nivelMenuSql('regras-curriculares')+'>=2':'1'}) AS dados WHERE ${MARCA}`;
}
export function consultaFicha(real){
 return `SELECT json_object('conjunto',json(${conjuntoJson('$entidade')}),'habilitacao',(SELECT h.nome FROM ins_habilitacoes AS h JOIN rc_conjuntos AS c ON c.habilitacao_id=h.id WHERE c.id=$entidade),
  'criado_em',(SELECT criado_em FROM rc_conjuntos WHERE id=$entidade),'criado_por',(SELECT p.nome FROM pes_pessoas AS p JOIN rc_conjuntos AS c ON c.criado_por_pessoa_id=p.id WHERE c.id=$entidade),
  'ultima_revisao_em',(SELECT ultima_revisao_em FROM rc_conjuntos WHERE id=$entidade),'ultima_revisao_por',(SELECT p.nome FROM pes_pessoas AS p JOIN rc_conjuntos AS c ON c.ultima_revisao_por_pessoa_id=p.id WHERE c.id=$entidade),
  'copiado_de',(SELECT json_object('id',o.id,'curriculo_codigo',o.curriculo_codigo,'versao_regras',o.versao_regras) FROM rc_conjuntos AS o JOIN rc_conjuntos AS c ON c.copiado_de_id=o.id WHERE c.id=$entidade),
  'revisoes',json((SELECT json_group_array(json_object('revisao',revisao,'registrada_em',registrada_em,'responsavel',responsavel,'motivo',motivo,'antes',json(copia_antes_json),'depois',json(copia_depois_json))) FROM
   (SELECT r.*,p.nome AS responsavel FROM rc_revisoes AS r LEFT JOIN pes_pessoas AS p ON p.id=r.registrada_por_pessoa_id WHERE r.conjunto_id=$entidade ORDER BY r.revisao DESC LIMIT 50))),
  'habilitacoes',${HABILITACOES},'curriculos',${CURRICULOS},'campos',${CAMPOS},'editar',${real?nivelMenuSql('regras-curriculares')+'>=2':'1'}) AS dados WHERE ${MARCA}`;
}
// O que a contagem de créditos recebe (RC-R01, RC-R07): só os conjuntos
// ATIVO, sem observações internas, sem quem revisou e sem identificadores
// de pessoa. As disciplinas obrigatórias vêm à parte; as de grupo, dentro
// do grupo.
const REGRAS_ATIVAS=`SELECT json_object('conjuntos',json((SELECT json_group_array(json(x)) FROM (SELECT json_object('id',c.id,'habilitacao_id',h.id,'habilitacao',h.nome,'habilitacao_curta',h.nome_curto,'curriculo_codigo',c.curriculo_codigo,'versao_regras',c.versao_regras,
  'semestres_minimos',c.semestres_minimos,'semestres_maximos',c.semestres_maximos,'excedente_eletivas_compensa_livres',c.excedente_eletivas_compensa_livres,'ultima_revisao_em',c.ultima_revisao_em,
  'requisitos',json((SELECT json_group_array(json_object('id',r.id,'criterio',r.criterio,'rotulo',r.rotulo,'campo',r.campo_parser_codigo,'tipo_credito',p.tipo_credito,'operador',r.operador,'valor',r.valor,'unidade',r.unidade,'descricao',r.descricao))
    FROM (SELECT * FROM rc_requisitos_numericos WHERE conjunto_id=c.id AND ativo=1 ORDER BY ordem,criterio) AS r LEFT JOIN rc_campos_parser AS p ON p.codigo=r.campo_parser_codigo)),
  'disciplinas',json((SELECT json_group_array(json_object('codigo',d.codigo,'nome',coalesce(e.nome,d.nome_informado))) FROM (SELECT * FROM rc_disciplinas_regra WHERE conjunto_id=c.id AND ativo=1 AND tipo_regra='OBRIGATORIA' ORDER BY ordem,codigo) AS d LEFT JOIN ec_disciplinas AS e ON e.id=d.disciplina_id)),
  'grupos',json((SELECT json_group_array(json_object('id',g.id,'nome',g.nome,'tipo',g.tipo_regra,'valor_minimo',g.valor_minimo,'unidade',g.unidade,
    'disciplinas',json((SELECT json_group_array(json_object('codigo',d.codigo,'nome',coalesce(e.nome,d.nome_informado))) FROM (SELECT * FROM rc_disciplinas_regra WHERE grupo_id=g.id AND conjunto_id=c.id AND ativo=1 ORDER BY ordem,codigo) AS d LEFT JOIN ec_disciplinas AS e ON e.id=d.disciplina_id))))
    FROM (SELECT * FROM rc_grupos WHERE conjunto_id=c.id AND ativo=1 ORDER BY nome,id) AS g))) AS x
  FROM rc_conjuntos AS c JOIN ins_habilitacoes AS h ON h.id=c.habilitacao_id WHERE c.estado='ATIVO' ORDER BY coalesce(h.ordem_principal,99),h.nome,c.curriculo_codigo)))) AS dados`;
export const CONSULTA_CONTAGEM=`${REGRAS_ATIVAS} WHERE ${MARCA}`;
// A mesma projeção sem login (RC-R13): GET /api/catalogo/regras, no portal do
// aluno. A pergunta não aceita dado nenhum e a resposta só tem regras.
export async function regrasPublicas(db){const r=await db.prepare(REGRAS_ATIVAS).first();return JSON.parse(r.dados);}

// Conferência do histórico pela GRADIP Bridge: os conjuntos ATIVO na forma que
// o motor do Gerenciador de Diplomas usa, mais o tipo de cada disciplina no
// currículo (o histórico só imprime os totais por tipo). Nada do aluno vem na
// pergunta (RC-R07) e nenhuma observação interna vai na resposta.
const CONSULTA_CONFERENCIA=`SELECT (SELECT json_group_array(json(x)) FROM (SELECT json_set(${conjuntoJson('c.id')},'$.curso_codigo',u.codigo_jupiter,'$.habilitacao_codigo',h.codigo_jupiter,'$.habilitacao',h.nome,'$.ultima_revisao_em',c.ultima_revisao_em,
  '$.ofertas',json((SELECT json_group_array(json_object('codigo',codigo,'nome',nome,'tipo',tipo)) FROM (SELECT d.codigo,d.nome,o.tipo FROM ec_ofertas AS o JOIN ec_disciplinas AS d ON d.id=o.disciplina_id WHERE o.curriculo_codigo=c.curriculo_codigo ORDER BY d.codigo)))) AS x
  FROM rc_conjuntos AS c JOIN ins_habilitacoes AS h ON h.id=c.habilitacao_id JOIN ins_cursos AS u ON u.id=h.curso_id WHERE c.estado='ATIVO' ORDER BY c.id)) AS dados WHERE ${MARCA}`;
const so=(o,campos)=>Object.fromEntries(campos.map(k=>[k,o[k]??null]));
export const paraConferencia=c=>({
 ...so(c,['id','estado','curso_codigo','habilitacao_codigo','habilitacao','curriculo_codigo','versao_regras','revisao','ultima_revisao_em','semestres_minimos','semestres_maximos','excedente_eletivas_compensa_livres']),
 requisitos:c.requisitos.map(r=>so(r,['criterio','rotulo','campo','operador','valor','unidade','obrigatorio','descricao'])),
 disciplinas:c.disciplinas.map(d=>so(d,['codigo','nome','tipo','grupo_id','status_aceitos'])),
 grupos:c.grupos.map(g=>so(g,['id','nome','tipo','valor_minimo','unidade','campo_soma'])),
 ofertas:(c.ofertas??[]).map(o=>so(o,['codigo','nome','tipo'])),
});

const validarId=d=>typeof d.id!=='string'||!ID.test(d.id)?{motivo:'CAMPO_INVALIDO',campo:'id'}:null;
const validarVersao=d=>{const extra=Object.keys(d).find(k=>!['id','versao'].includes(k));if(extra)return {motivo:'CAMPO_INVALIDO',campo:extra};return validarId(d)??(!Number.isInteger(d.versao)||d.versao<1?{motivo:'CAMPO_INVALIDO',campo:'versao'}:null);};
const resultadoConjunto=async(db,id)=>(await todas(db,'SELECT id,estado,versao,revisao FROM rc_conjuntos WHERE id=$id',{id})).linhas[0]??null;

export const operacoes=[
 {
  // Lista ({}) ou ficha ({id}); a ficha traz a lista de pendências da
  // ativação, calculada como na gravação (RC-R08).
  codigo:'RC.CONJUNTOS.CONSULTAR',natureza:'LEITURA',exige:'PERFIL',entidade:'rc_conjuntos',escopo:EQUIPE,
  entidadeId:d=>d.id??null,
  validar:d=>{const extra=Object.keys(d).find(k=>k!=='id');if(extra)return {motivo:'CAMPO_INVALIDO',campo:extra};return d.id!==undefined?validarId(d):null;},
  montar:({dados,env})=>{const real=env.PORTAL_REAL==='1';
   if(dados.id)return {precondicao:[['conjunto_existe','CONJUNTO_INEXISTENTE','EXISTS (SELECT 1 FROM rc_conjuntos WHERE id=$entidade)']],escritas:[],leituras:[consultaFicha(real)]};
   return {escritas:[],leituras:[consultaLista(real)]};},
  resultado:(db,id,leituras)=>{const r=parse(db,id,leituras);if(r?.conjunto){const campos=new Set((r.campos??[]).map(x=>x.codigo));r.erros=errosDoConjunto(r.conjunto,{campos});}return r;},
 },
 {
  codigo:'RC.CONJUNTO.SALVAR',natureza:'ALTERACAO',exige:'PERFIL',entidade:'rc_conjuntos',escopo:EQUIPE,entidadeId:d=>d.id,
  validar:validarConjunto,montar:montarSalvar,resultado:resultadoConjunto,
 },
 {
  codigo:'RC.CONJUNTO.COPIAR',natureza:'ALTERACAO',exige:'PERFIL',entidade:'rc_conjuntos',escopo:EQUIPE,entidadeId:d=>d.id,
  validar:d=>{const extra=Object.keys(d).find(k=>!['id','origem_id','curriculo_codigo'].includes(k));if(extra)return {motivo:'CAMPO_INVALIDO',campo:extra};
   if(validarId(d))return validarId(d);if(typeof d.origem_id!=='string'||!ID.test(d.origem_id)||d.origem_id===d.id)return {motivo:'CAMPO_INVALIDO',campo:'origem_id'};
   if(d.curriculo_codigo!==undefined&&d.curriculo_codigo!==null&&(typeof d.curriculo_codigo!=='string'||!CURRICULO.test(d.curriculo_codigo)))return {motivo:'CAMPO_INVALIDO',campo:'curriculo_codigo'};return null;},
  montar:montarCopiar,resultado:resultadoConjunto,
 },
 {codigo:'RC.CONJUNTO.ATIVAR',natureza:'ALTERACAO',exige:'PERFIL',entidade:'rc_conjuntos',escopo:EQUIPE,entidadeId:d=>d.id,validar:validarVersao,montar:montarAtivar,resultado:resultadoConjunto},
 {codigo:'RC.CONJUNTO.INATIVAR',natureza:'ALTERACAO',exige:'PERFIL',entidade:'rc_conjuntos',escopo:EQUIPE,entidadeId:d=>d.id,validar:validarVersao,montar:montarInativar,resultado:resultadoConjunto},
 {
  codigo:'RC.CONTAGEM.CONSULTAR',natureza:'LEITURA',exige:'CONTA_INSTITUCIONAL',entidade:'rc_conjuntos',titular:SESSAO,entidadeId:()=>null,
  // {} é a contagem do aluno; {conferencia:true}, a da GRADIP Bridge.
  validar:d=>{const extra=Object.keys(d).find(k=>k!=='conferencia');if(extra)return {motivo:'CAMPO_INVALIDO',campo:extra};return d.conferencia===undefined||d.conferencia===true?null:{motivo:'CAMPO_INVALIDO',campo:'conferencia'};},
  montar:({dados})=>({escritas:[],leituras:[dados.conferencia?CONSULTA_CONFERENCIA:CONSULTA_CONTAGEM]}),
  // Uma leitura vem como lista e a outra como objeto {conjuntos}.
  resultado:(db,id,leituras)=>{const r=parse(db,id,leituras);return Array.isArray(r)?{leitor:PARSER_VERSION,motor:ENGINE_VERSION,conjuntos:r.map(paraConferencia)}:r;},
 },
];
