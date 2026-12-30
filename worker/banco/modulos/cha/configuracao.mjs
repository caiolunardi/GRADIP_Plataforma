// A chave, os assuntos e as respostas prontas (Chamados, etapa 2; CHA-R04 a
// R06, seções 12 e 18.4). A chave é do mestre; o resto, da chefia do setor em
// exercício ou do mestre. Cada mudança fica na trilha da auditoria.
import {INSTANTE,MARCA,ATOR} from '../../unidade.mjs';
import {alteracao} from '../aud.mjs';
import {UUID_SQL} from '../int.mjs';
import {papelNoSetor,setorAtivo,vinculoNoSetor} from '../../ate-regras.mjs';
import {VIRADA_EM_VIGOR,chamados1bLigada} from '../ate/alcance.mjs';
import {avisosDoSetor} from '../ate/avisos-setor.mjs';
import {assuntoPronto,setorDoAssunto,criarServico,renomearServico,ligarAssuntos} from '../ate/assuntos.mjs';
import {diaDe} from '../../ate-prazos.mjs';
import {POSICOES,POSICAO,ENTRADA_LIGADA,FILAS,LIMITE_DA_MENSAGEM,invalido,primeiro,exige,soAsChaves,semDados,linhaValida,textoValido,inteiro,uuidDe,assuntoValido,lista,nomeDe,siglaDe,parse,juntar} from './pecas.mjs';

export const operacoes=[];
const registrar=(codigo,def)=>operacoes.push({codigo,exige:'PERFIL',natureza:'ALTERACAO',ligada:chamados1bLigada,...def});
const VERSAO_DA_CHAVE='coalesce((SELECT max(versao) FROM cha_entradas),0)';
const ABERTOS="(SELECT count(*) FROM cha_chamados WHERE situacao<>'ENCERRADO')";
const EM_USO='cha_assuntos AS a JOIN ate_servicos AS s ON s.codigo=a.codigo WHERE a.ativo=1';

// ---- A chave (projeto, seção 2): só o mestre ----
registrar('CHA.ENTRADA.CONSULTAR',{natureza:'LEITURA',entidade:'cha_entradas',entidadeId:()=>null,autoridade:'MESTRE',validar:semDados,
 montar:()=>({escritas:[],leituras:[
  `SELECT json_object('posicao',${POSICAO},'versao',${VERSAO_DA_CHAVE},'filas',(${VIRADA_EM_VIGOR}),'abertos',${ABERTOS},'dias_cadastrados',(SELECT count(*) FROM ins_dias_sem_expediente AS d WHERE d.retirado_em IS NULL AND d.dia>=${diaDe(INSTANTE)}),'historico',${lista(`json_object('versao',e.versao,'posicao',e.posicao,'quando',e.registrada_em,'autor',${nomeDe('e.autor_pessoa_id')})`,'FROM cha_entradas AS e ORDER BY e.versao DESC LIMIT 20')}) AS dados WHERE ${MARCA}`,
  `SELECT json_object('assuntos',${lista(`json_object('codigo',a.codigo,'nome',s.nome,'setor',${siglaDe(setorDoAssunto('s'))},'pronto',${assuntoPronto('s')})`,`FROM ${EM_USO} ORDER BY a.fixo,s.ordem,s.nome`)}) AS dados WHERE ${MARCA}`,
 ]}),resultado:juntar});
registrar('CHA.ENTRADA.GRAVAR',{entidade:'cha_entradas',entidadeId:()=>null,autoridade:'MESTRE',
 validar:d=>soAsChaves(d,['posicao','versao'])??primeiro(exige(POSICOES.includes(d.posicao),'posicao'),inteiro(d.versao,'versao')),
 montar:({dados:d})=>({params:{versao:d.versao,posicao:d.posicao},detalheSucesso:"json_object('papel','MESTRE','posicao',$posicao)",
  precondicao:[['versao','VERSAO_SUPERADA',`${VERSAO_DA_CHAVE}=$versao`],['muda','ENTRADA_SEM_MUDANCA',`${POSICAO}<>$posicao`],
   ...(d.posicao==='DESLIGADA'
    // A trava da seção 18.4: não se desliga com pedido aberto.
    ?[['sem_abertos','CHAMADOS_ABERTOS',`${ABERTOS}=0`]]
    :[FILAS,['assuntos_prontos','SERVICO_SEM_CHEFIA',`NOT EXISTS(SELECT 1 FROM ${EM_USO} AND NOT ${assuntoPronto('s')})`]])],
  escritas:[`INSERT INTO cha_entradas(versao,posicao,registrada_em,autor_pessoa_id,execucao_id) SELECT $versao+1,$posicao,${INSTANTE},${ATOR},$exec WHERE ${MARCA}`,
   ...ligarAssuntos(d.posicao==='DESLIGADA'?0:1)],
  leituras:[`SELECT json_object('versao',versao,'posicao',posicao,'quando',registrada_em) AS dados FROM cha_entradas WHERE execucao_id=$exec AND ${MARCA}`]}),
 async resultado(db,_id,l,{p}={}){return l?.[0]?JSON.parse(l[0].dados):await db.prepare('SELECT versao,posicao,registrada_em AS quando FROM cha_entradas WHERE execucao_id=?1').bind(p.exec).first()??null;}});

// ---- O que a chefia configura ----
const DO_SETOR='ate_vw_servico_setor AS v JOIN cha_assuntos AS a ON a.codigo=v.servico_codigo JOIN ate_servicos AS s ON s.codigo=a.codigo WHERE v.unidade_id=$setor';
const doSetor=['setor','SETOR_INEXISTENTE',setorAtivo('$setor')];
export const FORMULARIOS=['TRT','TRP','EXC','HAB','MIX_INC','MIX_EXC','COL','BUSP'];
registrar('CHA.CONFIG.CONSULTAR',{natureza:'LEITURA',entidade:'ins_unidades',uuids:['unidade_id'],entidadeId:d=>d.unidade_id,autoridade:'CHEFIA',validar:d=>soAsChaves(d,['unidade_id'])??uuidDe(d.unidade_id,'unidade_id'),
 montar:({dados:d})=>({params:{setor:d.unidade_id},escritas:[],precondicao:[doSetor],leituras:[
  `SELECT json_object('posicao',${POSICAO},'papel',${papelNoSetor(INSTANTE)},'avisos',${avisosDoSetor('$setor')},'assuntos',${lista(`json_object('codigo',a.codigo,'nome',s.nome,'orientacao',a.orientacao,'publico',a.publico,'restrito',a.restrito,'fixo',a.fixo,'ativo',a.ativo,'versao',a.versao,'formularios',json((SELECT json_group_array(f.servico_codigo) FROM cha_assunto_formularios AS f WHERE f.assunto_codigo=a.codigo)),'pessoas',${lista(`json_object('id',ap.pessoa_id,'nome',${nomeDe('ap.pessoa_id')},'no_setor',${vinculoNoSetor('ap.pessoa_id','$setor')})`,'FROM cha_assunto_pessoas AS ap WHERE ap.assunto_codigo=a.codigo AND ap.fim_em IS NULL')},'abertos',(SELECT count(*) FROM cha_chamados AS ca WHERE ca.assunto_codigo=a.codigo AND ca.situacao<>'ENCERRADO'))`,`FROM ${DO_SETOR} ORDER BY a.ativo DESC,a.fixo,s.ordem,s.nome`)}) AS dados WHERE ${MARCA}`,
  `SELECT json_object('prontas',${lista("json_object('id',pr.id,'titulo',pr.titulo,'texto',pr.texto,'assunto',pr.assunto_codigo,'ativa',pr.ativa,'versao',pr.versao,'usada',(SELECT count(*) FROM cha_mensagem_prontas AS mp WHERE mp.pronta_id=pr.id))",'FROM cha_prontas AS pr WHERE pr.unidade_id=$setor ORDER BY pr.ativa DESC,pr.titulo COLLATE NOCASE,pr.id')},'pessoas',${lista("json_object('id',p.id,'nome',p.nome)",`FROM pes_pessoas AS p WHERE ${vinculoNoSetor('p.id','$setor')} ORDER BY p.nome_normalizado,p.id LIMIT 300`)},'formularios',${lista("json_object('codigo',fs.codigo,'nome',fs.nome)",`FROM ate_servicos AS fs WHERE fs.codigo IN (${FORMULARIOS.map(f=>`'${f}'`).join(',')}) AND fs.ativo=1 ORDER BY fs.ordem`)}) AS dados WHERE ${MARCA}`,
 ]}),resultado:juntar});

// O código sai do nome, uma vez, e vai no endereço da tela. Só letras: número
// vira palavra, para "Prova 1" e "Prova 2" serem assuntos diferentes.
const ALGARISMOS=['ZERO','UM','DOIS','TRES','QUATRO','CINCO','SEIS','SETE','OITO','NOVE'];
export const codigoDoAssunto=nome=>'CHA.'+nome.normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\d/g,x=>` ${ALGARISMOS[x]} `).toUpperCase().replace(/[^A-Z]+/g,'_').replace(/^_+|_+$/g,'').slice(0,34).replace(/_+$/,'');
export const PUBLICOS=['CADASTRO','TODOS','EQUIPE'];
const semRepetir=(v,campo,maximo,cada)=>exige(Array.isArray(v)&&v.length<=maximo&&new Set(v).size===v.length&&v.every(cada),campo);
const simOuNao=(v,campo)=>exige(typeof v==='boolean',campo);
const DAS_PESSOAS='(SELECT value AS id FROM json_each($pessoas))';
registrar('CHA.ASSUNTO.GRAVAR',{entidade:'cha_assuntos',uuids:['unidade_id'],entidadeId:()=>null,autoridade:'CHEFIA',
 validar:d=>soAsChaves(d,['unidade_id','codigo','versao','nome','orientacao','publico','restrito','ativo','formularios','pessoas'])??primeiro(uuidDe(d.unidade_id,'unidade_id'),d.codigo===null?null:assuntoValido(d.codigo,'codigo'),inteiro(d.versao,'versao'),exige((d.codigo===null)===(d.versao===0),'versao'),linhaValida(d.nome,'nome',2,80),d.codigo===null?assuntoValido(codigoDoAssunto(d.nome),'nome'):null,d.orientacao===null?null:textoValido(d.orientacao,'orientacao',2,600),exige(PUBLICOS.includes(d.publico),'publico'),simOuNao(d.restrito,'restrito'),simOuNao(d.ativo,'ativo'),semRepetir(d.formularios,'formularios',FORMULARIOS.length,f=>FORMULARIOS.includes(f)),semRepetir(d.pessoas,'pessoas',50,x=>uuidDe(x,'pessoas')===null),exige(d.restrito||!d.pessoas.length,'pessoas')),
 montar({dados:d}){
  const novo=d.codigo===null,codigo=d.codigo??codigoDoAssunto(d.nome);
  const campos={orientacao:'$orientacao',publico:'$publico',restrito:'CAST($restrito AS INTEGER)',ativo:'CAST($ativo AS INTEGER)'};
  return {params:{setor:d.unidade_id,codigo,versao:d.versao,nome:d.nome.trim(),orientacao:d.orientacao?.trim()??null,publico:d.publico,restrito:d.restrito?1:0,ativo:d.ativo?1:0,formularios:JSON.stringify(d.formularios),pessoas:JSON.stringify(d.pessoas)},
   detalheSucesso:`json_object('papel',${papelNoSetor(INSTANTE)},'assunto',$codigo,'setor',$setor)`,
   precondicao:[doSetor,ENTRADA_LIGADA,
    novo?['codigo_livre','ASSUNTO_EXISTENTE','NOT EXISTS(SELECT 1 FROM ate_servicos WHERE codigo=$codigo)']:['do_setor','ASSUNTO_INEXISTENTE',`EXISTS(SELECT 1 FROM ${DO_SETOR} AND a.codigo=$codigo)`],
    ...(novo?[]:[['versao','VERSAO_SUPERADA','EXISTS(SELECT 1 FROM cha_assuntos WHERE codigo=$codigo AND versao=$versao)'],['fixo','ASSUNTO_FIXO',"NOT EXISTS(SELECT 1 FROM cha_assuntos WHERE codigo=$codigo AND fixo=1 AND NOT ($ativo=1 AND $restrito=0 AND $publico='TODOS'))"]]),
    ['nome_livre','ASSUNTO_EXISTENTE',"NOT EXISTS(SELECT 1 FROM ate_servicos AS sx JOIN cha_assuntos AS ax ON ax.codigo=sx.codigo WHERE lower(sx.nome)=lower($nome) AND ax.ativo=1 AND $ativo=1 AND sx.codigo<>$codigo)"],
    ['alguem_recebe','FALTA_QUEM_RECEBE','($restrito=0 OR json_array_length($pessoas)>0)'],
    ['pessoas_do_setor','PESSOA_FORA_DO_SETOR',`NOT EXISTS(SELECT 1 FROM ${DAS_PESSOAS} AS q WHERE NOT ${vinculoNoSetor('q.id','$setor')} AND NOT EXISTS(SELECT 1 FROM cha_assunto_pessoas AS ja WHERE ja.assunto_codigo=$codigo AND ja.pessoa_id=q.id AND ja.fim_em IS NULL))`]],
   escritas:[
    ...(novo?[...criarServico(),`INSERT INTO cha_assuntos(codigo,orientacao,publico,restrito,fixo,ativo,versao,alterado_em) SELECT $codigo,$orientacao,$publico,$restrito,0,$ativo,1,${INSTANTE} WHERE ${MARCA}`,
      ...Object.entries(campos).map(([campo,valor])=>alteracao({tabela:'cha_assuntos',registro:'$codigo',campo,operacao:'INCLUSAO',novo:valor,condicao:`${valor} IS NOT NULL`}))]
     :[...renomearServico(),...Object.entries(campos).map(([campo,valor])=>alteracao({tabela:'cha_assuntos',registro:'codigo',campo,anterior:campo,novo:valor,de:'cha_assuntos',condicao:`codigo=$codigo AND ${campo} IS NOT ${valor}`})),
      `UPDATE cha_assuntos SET orientacao=$orientacao,publico=$publico,restrito=$restrito,ativo=$ativo,versao=versao+1,alterado_em=${INSTANTE} WHERE codigo=$codigo AND ${MARCA}`]),
    alteracao({tabela:'cha_assunto_formularios',registro:'f.assunto_codigo',campo:'servico_codigo',operacao:'EXCLUSAO',anterior:'f.servico_codigo',de:'cha_assunto_formularios AS f',condicao:'f.assunto_codigo=$codigo AND f.servico_codigo NOT IN (SELECT value FROM json_each($formularios))'}),
    `DELETE FROM cha_assunto_formularios WHERE assunto_codigo=$codigo AND servico_codigo NOT IN (SELECT value FROM json_each($formularios)) AND ${MARCA}`,
    alteracao({tabela:'cha_assunto_formularios',registro:'$codigo',campo:'servico_codigo',operacao:'INCLUSAO',novo:'j.value',de:'json_each($formularios) AS j',condicao:'NOT EXISTS(SELECT 1 FROM cha_assunto_formularios AS f WHERE f.assunto_codigo=$codigo AND f.servico_codigo=j.value)'}),
    `INSERT INTO cha_assunto_formularios(assunto_codigo,servico_codigo) SELECT $codigo,j.value FROM json_each($formularios) AS j WHERE NOT EXISTS(SELECT 1 FROM cha_assunto_formularios AS f WHERE f.assunto_codigo=$codigo AND f.servico_codigo=j.value) AND ${MARCA}`,
    `UPDATE cha_assunto_pessoas SET fim_em=${INSTANTE},retirada_por_pessoa_id=${ATOR} WHERE assunto_codigo=$codigo AND fim_em IS NULL AND pessoa_id NOT IN ${DAS_PESSOAS} AND ${MARCA}`,
    `INSERT INTO cha_assunto_pessoas(id,assunto_codigo,pessoa_id,inicio_em,incluida_por_pessoa_id) SELECT ${UUID_SQL},$codigo,q.id,${INSTANTE},${ATOR} FROM ${DAS_PESSOAS} AS q WHERE NOT EXISTS(SELECT 1 FROM cha_assunto_pessoas AS ja WHERE ja.assunto_codigo=$codigo AND ja.pessoa_id=q.id AND ja.fim_em IS NULL) AND ${MARCA}`,
   ]};
 },
 // A repetição responde o mesmo: o código e a versão que a primeira vez deixou.
 resultado:(_db,_id,_l,{p}={})=>({codigo:p.codigo,versao:p.versao+1})});

// ---- Respostas prontas: não mudam mensagem já enviada ----
registrar('CHA.PRONTA.GRAVAR',{entidade:'cha_prontas',uuids:['id','unidade_id'],entidadeId:d=>d.id,autoridade:'CHEFIA',
 validar:d=>soAsChaves(d,['id','versao','unidade_id','titulo','texto','assunto','ativa'])??primeiro(inteiro(d.versao,'versao'),uuidDe(d.unidade_id,'unidade_id'),linhaValida(d.titulo,'titulo',2,80),textoValido(d.texto,'texto',1,LIMITE_DA_MENSAGEM),d.assunto===null?null:assuntoValido(d.assunto),simOuNao(d.ativa,'ativa'),exige(d.versao>0||d.ativa,'ativa')),
 montar({dados:d}){
  const campos={titulo:'$titulo',texto:'$texto',assunto_codigo:'$assunto',ativa:'CAST($ativa AS INTEGER)'};
  return {params:{setor:d.unidade_id,versao:d.versao,titulo:d.titulo.trim(),texto:d.texto.trim(),assunto:d.assunto,ativa:d.ativa?1:0},detalheSucesso:`json_object('papel',${papelNoSetor(INSTANTE)},'setor',$setor)`,
   precondicao:[doSetor,ENTRADA_LIGADA,d.versao===0?['nova','VERSAO_SUPERADA','NOT EXISTS(SELECT 1 FROM cha_prontas WHERE id=$entidade)']:['versao','VERSAO_SUPERADA','EXISTS(SELECT 1 FROM cha_prontas WHERE id=$entidade AND unidade_id=$setor AND versao=$versao)'],
    ['assunto','ASSUNTO_INEXISTENTE',`($assunto IS NULL OR EXISTS(SELECT 1 FROM ${DO_SETOR} AND a.codigo=$assunto))`],
    ['titulo_livre','TITULO_REPETIDO','NOT EXISTS(SELECT 1 FROM cha_prontas WHERE unidade_id=$setor AND ativa=1 AND $ativa=1 AND id<>$entidade AND lower(titulo)=lower($titulo))']],
   escritas:d.versao===0
    ?[`INSERT INTO cha_prontas(id,unidade_id,titulo,texto,assunto_codigo,ativa,versao,alterada_em) SELECT $entidade,$setor,$titulo,$texto,$assunto,$ativa,1,${INSTANTE} WHERE ${MARCA}`,...Object.entries(campos).map(([campo,valor])=>alteracao({tabela:'cha_prontas',registro:'$entidade',campo,operacao:'INCLUSAO',novo:valor,condicao:`${valor} IS NOT NULL`}))]
    :[...Object.entries(campos).map(([campo,valor])=>alteracao({tabela:'cha_prontas',registro:'id',campo,anterior:campo,novo:valor,de:'cha_prontas',condicao:`id=$entidade AND ${campo} IS NOT ${valor}`})),`UPDATE cha_prontas SET titulo=$titulo,texto=$texto,assunto_codigo=$assunto,ativa=$ativa,versao=versao+1,alterada_em=${INSTANTE} WHERE id=$entidade AND ${MARCA}`]};
 },resultado:(_db,id,_l,{p}={})=>({id,versao:p.versao+1})});
