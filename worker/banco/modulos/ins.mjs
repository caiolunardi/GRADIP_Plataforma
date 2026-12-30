// Módulo ins (Institucional). Cadastro institucional e serviços com
// janelas. Neste pacote: a habilitação com o código de quatro dígitos
// (DP-07), a regra de serviço aberto (INS-R02, INS-R04, INS-R06), usada
// pelo recebimento de pedidos no mesmo batch, e a consulta do aluno, que
// fecha o serviço quando a leitura falha (INS-R05).
import {emEnsaioHab} from '../hab-modo.mjs';
import {emEnsaioExc} from '../exc-modo.mjs';
import {emEnsaioTrp} from '../trp-modo.mjs';
import { MARCA, INSTANTE } from '../unidade.mjs';
import { alteracao } from './aud.mjs';
import { todas } from '../d1.mjs';
import {EQUIPE_SQL,MESTRE_ATOR} from '../pessoas-regras.mjs';
import {nivelMenuSql} from '../portal-politica.mjs';
import {servicoAberto,janelaVigente,servicoAbertoPorCodigo,janelaVigentePorCodigo} from '../janelas-servicos.mjs';
import {validarConfiguracao,consultaConfiguracao,MODULOS_CONFIGURAVEIS_SQL} from '../ins-formularios.mjs';
import {emEnsaio} from '../trt-modo.mjs';
import {normalizarJanela} from '../../../shared/formularios-periodos.mjs';
import {operacoesDias} from './ins/dias.mjs';
export {servicoAberto,janelaVigente,servicoAbertoPorCodigo,janelaVigentePorCodigo};

export const MODULO = 'ins';

// DP-07 (D-041): quatro dígitos do Júpiter, como texto, com os zeros à
// esquerda. Número ou forma curta do legado (0, 100, 200) é recusado aqui;
// a equivalência dessas formas é da migração de dados (pacote P5).
export const CODIGO_HABILITACAO = /^[0-9]{4}$/;

// INS-R04 e INS-R02: serviço CONTINUO aberto enquanto ativo; SAZONAL só
// dentro de uma janela, inclusiva nas duas pontas, no instante t. INS-R06:
// o serviço é achado pelo módulo do tipo de pedido.

const parse=(_db,_id,l)=>l?.[0]?JSON.parse(l[0].dados):null;
const servicoConfiguravelSql=`EXISTS(SELECT 1 FROM ins_servicos WHERE codigo=$entidade AND modulo_codigo IN ${MODULOS_CONFIGURAVEIS_SQL})`;
const ensaioDe=(env,modulo)=>env.PORTAL_REAL==='1'&&env[modulo+'_LIBERADO']!=='1';
// Um estado por formulário; sem a chave própria, BUSP e Intercambistas herdavam a do Trancamento total.
export const ensaios=env=>({trt:emEnsaio(env),hab:emEnsaioHab(env),exc:emEnsaioExc(env),trp:emEnsaioTrp(env),col:ensaioDe(env,'COL'),busp:ensaioDe(env,'BUSP'),mix:ensaioDe(env,'MIX')});
const operacoesFormularios=[{
 codigo:'INS.CADASTROS.CONSULTAR',natureza:'LEITURA',exige:'PERFIL',entidade:'ins_servicos',escopo:EQUIPE_SQL,
 validar:d=>Object.keys(d).some(k=>k!=='ano')||(d.ano!==undefined&&(!Number.isInteger(d.ano)||d.ano<1900||d.ano>2200))?{motivo:'CAMPO_INVALIDO',campo:'ano'}:null,
 montar:({dados,env,agora})=>({params:{ano:dados.ano??Number(new Date(Date.parse(agora)-10800000).getUTCFullYear())},escritas:[],leituras:[consultaConfiguracao(env.PORTAL_REAL==='1',emEnsaio(env),ensaios(env))]}),resultado:parse,
},{
 codigo:'INS.SERVICO.SALVAR',natureza:'ALTERACAO',exige:'PERFIL',entidade:'ins_servicos',entidadeId:d=>d.codigo,escopo:EQUIPE_SQL,validar:validarConfiguracao,
 montar:montarConfiguracaoServico,resultado:parse,
}];

export function montarConfiguracaoServico({dados:d,env},{servicoSql='$entidade'}={}){
  const js=d.janelas.map(j=>({...j,...(j.remover?{}:normalizarJanela(j))})),params={versao:d.versao,regime:d.regime,ativo:d.ativo?1:0,ano:d.ano,ids:JSON.stringify(js.map(j=>j.id)),janelas:JSON.stringify(js)};
  const precondicao=[['servico_configuravel','FORMULARIO_NAO_CONFIGURAVEL',servicoConfiguravelSql.replaceAll('$entidade',servicoSql)],['versao','VERSAO_SUPERADA',`EXISTS(SELECT 1 FROM ins_servicos WHERE codigo=${servicoSql} AND versao=$versao)`]];
  const escritas=[];
  for(let i=0;i<js.length;i++){
   const j=js[i],p='j'+i;
   Object.assign(params,{[p+'_id']:j.id,[p+'_periodo']:j.periodo,[p+'_versao']:j.versao,[p+'_ano']:Number(j.periodo.slice(0,4)),[p+'_semestre']:Number(j.periodo[4])});
   const id='$'+p+'_id',periodo='$'+p+'_periodo',ver='$'+p+'_versao';
   precondicao.push([p+'_versao','VERSAO_SUPERADA',j.versao===0?`NOT EXISTS(SELECT 1 FROM ins_janelas WHERE id=${id} OR (servico_codigo=${servicoSql} AND periodo_letivo_id=${periodo}))`:`EXISTS(SELECT 1 FROM ins_janelas WHERE id=${id} AND servico_codigo=${servicoSql} AND periodo_letivo_id=${periodo} AND versao=${ver})`]);
   if(j.remover){
    precondicao.push([p+'_remocao','JANELA_COM_HISTORICO',`EXISTS(SELECT 1 FROM ins_janelas WHERE id=${id} AND abre_em>${INSTANTE}) AND NOT EXISTS(SELECT 1 FROM sol_solicitacoes WHERE janela_id=${id})`]);
    for(const campo of ['abre_em','fecha_em','periodo_letivo_id'])escritas.push(alteracao({tabela:'ins_janelas',registro:id,campo,operacao:'EXCLUSAO',anterior:campo,de:'ins_janelas',condicao:`id=${id}`}));
    escritas.push(`DELETE FROM ins_janelas WHERE id=${id} AND ${MARCA}`);continue;
   }
   Object.assign(params,{[p+'_abre']:j.abre_em,[p+'_fecha']:j.fecha_em});const abre='$'+p+'_abre',fecha='$'+p+'_fecha';
   precondicao.push([p+'_sobreposicao','JANELAS_SOBREPOSTAS',`NOT EXISTS(SELECT 1 FROM ins_janelas WHERE servico_codigo=${servicoSql} AND id NOT IN (SELECT value FROM json_each($ids)) AND abre_em<=${fecha} AND ${abre}<=fecha_em)`]);
   escritas.push(alteracao({tabela:'ins_periodos_letivos',registro:periodo,campo:'id',operacao:'INCLUSAO',novo:periodo,condicao:`NOT EXISTS(SELECT 1 FROM ins_periodos_letivos WHERE id=${periodo})`}),
    `INSERT INTO ins_periodos_letivos(id,ano,semestre,criado_em) SELECT ${periodo},$${p}_ano,$${p}_semestre,${INSTANTE} WHERE NOT EXISTS(SELECT 1 FROM ins_periodos_letivos WHERE id=${periodo}) AND ${MARCA}`);
   if(j.versao===0){
    for(const [campo,novo]of [['abre_em',abre],['fecha_em',fecha],['periodo_letivo_id',periodo]])escritas.push(alteracao({tabela:'ins_janelas',registro:id,campo,operacao:'INCLUSAO',novo}));
    escritas.push(`INSERT INTO ins_janelas(id,servico_codigo,periodo_letivo_id,abre_em,fecha_em,criada_em,atualizada_em) SELECT ${id},${servicoSql},${periodo},${abre},${fecha},${INSTANTE},${INSTANTE} WHERE ${MARCA}`);
   }else{
    for(const[campo,novo]of [['abre_em',abre],['fecha_em',fecha]])escritas.push(alteracao({tabela:'ins_janelas',registro:id,campo,anterior:campo,novo,de:'ins_janelas',condicao:`id=${id} AND ${campo}<>${novo}`}));
    escritas.push(`UPDATE ins_janelas SET abre_em=${abre},fecha_em=${fecha},atualizada_em=${INSTANTE},versao=versao+1 WHERE id=${id} AND ${MARCA}`);
   }
  }
  precondicao.push(['calendario_sazonal','JANELA_OBRIGATORIA',`($ativo=0 OR $regime='CONTINUO' OR EXISTS(SELECT 1 FROM json_each($janelas) WHERE coalesce(json_extract(value,'$.remover'),0)=0) OR EXISTS(SELECT 1 FROM ins_janelas WHERE servico_codigo=${servicoSql} AND substr(periodo_letivo_id,1,4)=CAST(CAST($ano AS INTEGER) AS TEXT) AND id NOT IN (SELECT value FROM json_each($ids))))`]);
  for(const[campo,novo]of [['regime','$regime'],['ativo','$ativo']])escritas.push(alteracao({tabela:'ins_servicos',registro:servicoSql,campo,anterior:campo,novo,de:'ins_servicos',condicao:`codigo=${servicoSql} AND ${campo}<>${novo}`}));
  escritas.push(`UPDATE ins_servicos SET regime=$regime,ativo=$ativo,versao=versao+1 WHERE codigo=${servicoSql} AND ${MARCA}`);
  return{params,precondicao,escritas,detalheSucesso:"json_object('regime',$regime,'ativo',$ativo,'ano',$ano)",leituras:[consultaConfiguracao(env.PORTAL_REAL==='1',emEnsaio(env),ensaios(env))]};
}


export const operacoes = [
  ...operacoesFormularios,
  ...operacoesDias,
  {
    codigo: 'INS.HABILITACAO.SALVAR', natureza: 'ALTERACAO', exige: 'PERFIL', entidade: 'ins_habilitacoes',
    uuids: ['id', 'curso_id'], entidadeId: (d) => d.id,
    validar(d) {
      if (d.codigo_jupiter !== null && d.codigo_jupiter !== undefined && !(typeof d.codigo_jupiter === 'string' && CODIGO_HABILITACAO.test(d.codigo_jupiter))) return { motivo: 'HABILITACAO_CODIGO_INVALIDO', campo: 'codigo_jupiter' };
      if (typeof d.nome !== 'string' || d.nome.length < 2 || d.nome.length > 200) return { motivo: 'CAMPO_INVALIDO', campo: 'nome' };
      if (typeof d.nome_curto !== 'string' || d.nome_curto.length < 2 || d.nome_curto.length > 60) return { motivo: 'CAMPO_INVALIDO', campo: 'nome_curto' };
      return null;
    },
    montar: ({ dados }) => ({
      params: { curso: dados.curso_id, codigo: dados.codigo_jupiter ?? null, nome: dados.nome, nome_curto: dados.nome_curto },
      precondicao: [
        ['curso_existe', 'CURSO_INEXISTENTE', 'EXISTS (SELECT 1 FROM ins_cursos WHERE id = $curso)'],
        ['habilitacao_nova', 'HABILITACAO_EXISTENTE', 'NOT EXISTS (SELECT 1 FROM ins_habilitacoes WHERE id = $entidade)'],
        ['codigo_livre', 'HABILITACAO_CODIGO_EM_USO', '($codigo IS NULL OR NOT EXISTS (SELECT 1 FROM ins_habilitacoes WHERE curso_id = $curso AND codigo_jupiter = $codigo))'],
      ],
      escritas: [
        `INSERT INTO ins_habilitacoes (id, curso_id, codigo_jupiter, nome, nome_curto, criada_em) SELECT $entidade, $curso, $codigo, $nome, $nome_curto, ${INSTANTE} WHERE ${MARCA}`,
        alteracao({ tabela: 'ins_habilitacoes', registro: '$entidade', campo: 'codigo_jupiter', operacao: 'INCLUSAO', novo: '$codigo' }),
      ],
    }),
    resultado: async (db, id) => (await todas(db, 'SELECT id, codigo_jupiter, typeof(codigo_jupiter) AS tipo FROM ins_habilitacoes WHERE id = $id', { id })).linhas[0] ?? null,
  },
];

operacoes.push({codigo:'INS.SETOR.SALVAR',natureza:'ALTERACAO',exige:'PERFIL',entidade:'ins_unidades',uuids:['id'],entidadeId:d=>d.id,escopo:`${EQUIPE_SQL} AND ${MESTRE_ATOR}`,
 validar(d){if(Object.keys(d).some(k=>!['id','sigla','nome','tipo','versao'].includes(k))||typeof d.sigla!=='string'||!d.sigla.trim()||d.sigla.length>40||typeof d.nome!=='string'||d.nome.trim().length<2||d.nome.length>200||!['SETOR','DEPARTAMENTO','SERVICO'].includes(d.tipo)||!Number.isInteger(d.versao)||d.versao<0)return{motivo:'CAMPO_INVALIDO'};return null;},
 montar:({dados:d})=>({params:{sigla:d.sigla.trim().toUpperCase(),nome:d.nome.trim(),tipo:d.tipo,versao:d.versao},precondicao:[
  ['versao','VERSAO_SUPERADA',"(($versao=0 AND NOT EXISTS(SELECT 1 FROM ins_unidades WHERE id=$entidade)) OR EXISTS(SELECT 1 FROM ins_unidades WHERE id=$entidade AND versao=$versao AND encerrada_em IS NULL))"],
  ['sigla_livre','SETOR_EXISTENTE',"NOT EXISTS(SELECT 1 FROM ins_unidades WHERE sigla=$sigla AND ambito='IPUSP' AND id<>$entidade)"]
 ],escritas:[
  `INSERT INTO ins_tipos_unidade(codigo,nome) SELECT $tipo,CASE $tipo WHEN 'DEPARTAMENTO' THEN 'Departamento' WHEN 'SERVICO' THEN 'Serviço' ELSE 'Setor' END WHERE ${MARCA} AND NOT EXISTS(SELECT 1 FROM ins_tipos_unidade WHERE codigo=$tipo)`,
  `INSERT INTO ins_unidades(id,sigla,nome,ambito,tipo_codigo,criada_em,atualizada_em) SELECT $entidade,$sigla,$nome,'IPUSP',$tipo,${INSTANTE},${INSTANTE} WHERE $versao=0 AND ${MARCA}`,
  `UPDATE ins_unidades SET sigla=$sigla,nome=$nome,tipo_codigo=$tipo,atualizada_em=${INSTANTE},versao=versao+1 WHERE id=$entidade AND $versao>0 AND ${MARCA}`,
  alteracao({tabela:'ins_unidades',registro:'$entidade',campo:'sigla'})
 ],leituras:[`SELECT id,sigla,nome,tipo_codigo,versao FROM ins_unidades WHERE id=$entidade AND ${MARCA}`]}),resultado:(_db,_id,l)=>l?.[0]??null});

// Gerenciador de setores sobre a unidade que já existe (ins_unidades).
// Ativo é encerrada_em nulo. O e-mail opcional é a caixa de ins_contatos_setor.
// O vínculo da pessoa continua em pes_vinculos.unidade_id. Estas operações não
// mexem na herança das regras do setor. Acesso (08/12/2026, pedido do Caio):
// menu Setores do portal (1 consulta, 2 altera); de saída só o mestre o tem,
// e ele pode liberar a outras pessoas ou setores em Pessoas → Acessos.
// Escopo: mestre ou quem tem o menu Setores (pessoal ou herdado do setor).
// No portal real a guarda do menu ainda exige o nível 2 para alterar.
const ESCOPO_SETORES=`${EQUIPE_SQL} AND (${MESTRE_ATOR} OR ${nivelMenuSql('setores')}>=1)`;
const TIPOS_SETOR=['ADMINISTRATIVO','DEPARTAMENTO_ACADEMICO'];
const SIGLA_SETOR=/^[A-Z0-9-]{1,40}$/;
const EMAIL_SETOR=/^[^\s@<>]+@usp\.br$/;
const TELEFONE_SETOR=/^[0-9()+\-. /ramlRAML]{8,40}$/;
const CAMPOS_SETOR=['id','nome','sigla','tipo','localizacao','telefone','email_institucional','ativo','versao'];
const DATA_FIM=`CASE WHEN $ativo=1 THEN NULL ELSE coalesce(encerrada_em, substr(${INSTANTE},1,10)) END`;
const EMAIL_ATUAL=`(SELECT email FROM ins_contatos_setor WHERE unidade_id=u.id ORDER BY registrado_em, email LIMIT 1)`;
// Mesmo conjunto do gatilho ins_unidades_exclusao_sem_uso (0076), menos a
// caixa institucional do próprio setor, que a exclusão apaga junto, mais os
// cargos e a configuração do setor (0081), que a chave estrangeira protege.
export const USO_DA_UNIDADE=id=>`(EXISTS(SELECT 1 FROM ins_unidades WHERE unidade_superior_id=${id})
 OR EXISTS(SELECT 1 FROM ins_cursos WHERE unidade_id=${id})
 OR EXISTS(SELECT 1 FROM pes_vinculos WHERE unidade_id=${id})
 OR EXISTS(SELECT 1 FROM ace_identidades WHERE unidade_id=${id})
 OR EXISTS(SELECT 1 FROM ace_atribuicoes WHERE unidade_id=${id}) OR EXISTS(SELECT 1 FROM ace_atribuicoes WHERE escopo_unidade_id=${id})
 OR EXISTS(SELECT 1 FROM ace_admissoes WHERE unidade_id=${id})
 OR EXISTS(SELECT 1 FROM ace_portal_acessos WHERE unidade_id=${id})
 OR EXISTS(SELECT 1 FROM ec_disciplinas WHERE unidade_id=${id}) OR EXISTS(SELECT 1 FROM ec_disciplinas WHERE departamento_id=${id}) OR EXISTS(SELECT 1 FROM ec_disciplinas WHERE unidade_atendida_id=${id})
 OR EXISTS(SELECT 1 FROM ec_ajustes_disciplina WHERE departamento_id=${id})
 OR EXISTS(SELECT 1 FROM gh_turmas WHERE departamento_id=${id}) OR EXISTS(SELECT 1 FROM gh_ministrantes WHERE departamento_id=${id})
 OR EXISTS(SELECT 1 FROM gh_entregas WHERE departamento_id=${id}) OR EXISTS(SELECT 1 FROM gh_avais WHERE departamento_id=${id})
 OR EXISTS(SELECT 1 FROM ate_chefias WHERE unidade_id=${id}) OR EXISTS(SELECT 1 FROM ate_servico_setores WHERE unidade_id=${id})
 OR EXISTS(SELECT 1 FROM ate_destinos WHERE unidade_id=${id}) OR EXISTS(SELECT 1 FROM ate_prazos WHERE unidade_id=${id}) OR EXISTS(SELECT 1 FROM ate_parametros WHERE unidade_id=${id})
 OR EXISTS(SELECT 1 FROM ate_afastamentos WHERE unidade_id=${id}) OR EXISTS(SELECT 1 FROM ate_historico WHERE unidade_id=${id})
 OR EXISTS(SELECT 1 FROM ate_itens WHERE unidade_id=${id}) OR EXISTS(SELECT 1 FROM ate_lotes WHERE unidade_id=${id}) OR EXISTS(SELECT 1 FROM ate_movimentos WHERE unidade_origem_id=${id}) OR EXISTS(SELECT 1 FROM ate_movimentos WHERE unidade_destino_id=${id}))`;
const PESSOAS_DO_SETOR=`(SELECT count(DISTINCT pessoa_id) FROM pes_vinculos WHERE unidade_id=u.id AND encerrado_em IS NULL)`;
const SETOR_JSON=`json_object('id',u.id,'nome',u.nome,'sigla',u.sigla,'tipo',u.tipo_codigo,'localizacao',u.localizacao,'telefone',u.telefone,'email_institucional',${EMAIL_ATUAL},'ativo',CASE WHEN u.encerrada_em IS NULL THEN 1 ELSE 0 END,'encerrada_em',u.encerrada_em,'versao',u.versao,'pessoas',${PESSOAS_DO_SETOR},'em_uso',CASE WHEN ${USO_DA_UNIDADE('u.id')} THEN 1 ELSE 0 END)`;
const textoOpcional=(v,max,min=2)=>{if(v==null)return null;if(typeof v!=='string')return undefined;const t=v.trim().replace(/\s+/g,' ');if(!t)return null;if(t.length<min||t.length>max||/[\u0000-\u001f<>]/.test(t))return undefined;return t;};
function normalizarSetor(d){
  if(!d||typeof d!=='object'||Object.keys(d).some(k=>!CAMPOS_SETOR.includes(k)))return null;
  if(typeof d.nome!=='string'||d.nome.trim().length<2||d.nome.trim().length>200||/[\u0000-\u001f]/.test(d.nome))return null;
  if(typeof d.sigla!=='string'||!SIGLA_SETOR.test(d.sigla.trim().toUpperCase()))return null;
  if(typeof d.tipo!=='string'||!/^[A-Za-z0-9_]{2,40}$/.test(d.tipo.trim())||typeof d.ativo!=='boolean'||!Number.isInteger(d.versao)||d.versao<0)return null;
  const email=d.email_institucional==null||d.email_institucional===''?null:String(d.email_institucional).trim().toLowerCase();
  if(email!==null&&(email.length>254||!EMAIL_SETOR.test(email)))return null;
  const localizacao=textoOpcional(d.localizacao,200);if(localizacao===undefined)return null;
  const telefone=textoOpcional(d.telefone,40,8);if(telefone===undefined||(telefone!==null&&!TELEFONE_SETOR.test(telefone)))return null;
  return {nome:d.nome.trim(),sigla:d.sigla.trim().toUpperCase(),tipo:d.tipo.trim().toUpperCase(),localizacao,telefone,email,ativo:d.ativo?1:0,versao:d.versao};
}
operacoes.push({codigo:'INS.SETORES.CONSULTAR',natureza:'LEITURA',exige:'PERFIL',entidade:'ins_unidades',entidadeId:()=>null,escopo:ESCOPO_SETORES,menu:'setores',
 validar:d=>Object.keys(d).length?{motivo:'CAMPO_INVALIDO'}:null,
 montar:()=>({escritas:[],leituras:[`SELECT json_object('setores',json(coalesce((SELECT json_group_array(${SETOR_JSON}) FROM (SELECT * FROM ins_unidades ORDER BY CASE WHEN encerrada_em IS NULL THEN 0 ELSE 1 END, sigla, id) AS u),json_array()))) AS dados WHERE ${MARCA}`]}),resultado:parse});
operacoes.push({codigo:'INS.SETORES.SALVAR',natureza:'ALTERACAO',exige:'PERFIL',entidade:'ins_unidades',uuids:['id'],entidadeId:d=>d.id,escopo:ESCOPO_SETORES,menu:'setores',
 async validar(d,{db}){
  const s=normalizarSetor(d);if(!s)return{motivo:'CAMPO_INVALIDO'};
  if(TIPOS_SETOR.includes(s.tipo))return null;
  if(s.versao===0)return{motivo:'CAMPO_INVALIDO',campo:'tipo'};
  const atual=(await todas(db,'SELECT tipo_codigo FROM ins_unidades WHERE id=$id',{id:d.id})).linhas[0];
  return atual?.tipo_codigo===s.tipo?null:{motivo:'CAMPO_INVALIDO',campo:'tipo'};
 },
 montar({dados}){const s=normalizarSetor(dados);
  const params={nome:s.nome,sigla:s.sigla,tipo:s.tipo,localizacao:s.localizacao,telefone:s.telefone,email:s.email,ativo:s.ativo,versao:s.versao};
  const fimNovo=`CASE WHEN $ativo=1 THEN NULL ELSE substr(${INSTANTE},1,10) END`;
  const precondicao=[
   ['versao','VERSAO_SUPERADA',"(($versao=0 AND NOT EXISTS(SELECT 1 FROM ins_unidades WHERE id=$entidade)) OR EXISTS(SELECT 1 FROM ins_unidades WHERE id=$entidade AND versao=$versao))"],
   ['sigla_livre','SIGLA_EM_USO',"NOT EXISTS(SELECT 1 FROM ins_unidades WHERE sigla=$sigla AND ambito='IPUSP' AND id<>$entidade)"],
   ['email_livre','EMAIL_EM_USO','($email IS NULL OR NOT EXISTS(SELECT 1 FROM ins_contatos_setor WHERE email=$email AND unidade_id<>$entidade))'],
   ['email_preservado','CONTATO_NAO_REMOVIDO','($email IS NOT NULL OR NOT EXISTS(SELECT 1 FROM ins_contatos_setor WHERE unidade_id=$entidade))'],
  ];
  const escritas=[
   `INSERT INTO ins_tipos_unidade(codigo,nome) SELECT $tipo,CASE $tipo WHEN 'DEPARTAMENTO_ACADEMICO' THEN 'Departamento acadêmico' WHEN 'ADMINISTRATIVO' THEN 'Administrativo' ELSE $tipo END WHERE ${MARCA} AND NOT EXISTS(SELECT 1 FROM ins_tipos_unidade WHERE codigo=$tipo)`,
  ];
  for(const [campo,novo] of [['nome','$nome'],['sigla','$sigla'],['tipo_codigo','$tipo'],['localizacao','$localizacao'],['telefone','$telefone']]){
   escritas.push(alteracao({tabela:'ins_unidades',registro:'$entidade',campo,operacao:'INCLUSAO',novo,condicao:`$versao=0 AND ${novo} IS NOT NULL`}));
   escritas.push(alteracao({tabela:'ins_unidades',registro:'$entidade',campo,anterior:campo,novo,de:'ins_unidades',condicao:`id=$entidade AND $versao>0 AND ${campo} IS NOT ${novo}`}));
  }
  escritas.push(alteracao({tabela:'ins_unidades',registro:'$entidade',campo:'encerrada_em',operacao:'INCLUSAO',novo:fimNovo,condicao:'$versao=0 AND $ativo=0'}));
  escritas.push(alteracao({tabela:'ins_unidades',registro:'$entidade',campo:'encerrada_em',anterior:'encerrada_em',novo:DATA_FIM,de:'ins_unidades',condicao:`id=$entidade AND $versao>0 AND encerrada_em IS NOT ${DATA_FIM}`}));
  escritas.push(`INSERT INTO ins_unidades(id,sigla,nome,ambito,tipo_codigo,localizacao,telefone,encerrada_em,criada_em,atualizada_em) SELECT $entidade,$sigla,$nome,'IPUSP',$tipo,$localizacao,$telefone,${fimNovo},${INSTANTE},${INSTANTE} WHERE $versao=0 AND ${MARCA}`);
  escritas.push(`UPDATE ins_unidades SET sigla=$sigla,nome=$nome,tipo_codigo=$tipo,localizacao=$localizacao,telefone=$telefone,encerrada_em=${DATA_FIM},atualizada_em=${INSTANTE},versao=versao+1 WHERE id=$entidade AND $versao>0 AND ${MARCA}`);
  escritas.push(alteracao({tabela:'ins_contatos_setor',registro:'$email',campo:'unidade_id',operacao:'INCLUSAO',novo:'$entidade',condicao:'$email IS NOT NULL AND NOT EXISTS(SELECT 1 FROM ins_contatos_setor WHERE unidade_id=$entidade)'}));
  escritas.push(`INSERT INTO ins_contatos_setor(email,unidade_id,registrado_em) SELECT $email,$entidade,${INSTANTE} WHERE $email IS NOT NULL AND NOT EXISTS(SELECT 1 FROM ins_contatos_setor WHERE unidade_id=$entidade) AND ${MARCA}`);
  escritas.push(alteracao({tabela:'ins_contatos_setor',registro:'email',campo:'email',anterior:'email',novo:'$email',de:'ins_contatos_setor',condicao:'unidade_id=$entidade AND $email IS NOT NULL AND email<>$email AND email=(SELECT email FROM ins_contatos_setor WHERE unidade_id=$entidade ORDER BY registrado_em, email LIMIT 1)'}));
  escritas.push(`UPDATE ins_contatos_setor SET email=$email WHERE unidade_id=$entidade AND $email IS NOT NULL AND email<>$email AND email=(SELECT email FROM ins_contatos_setor WHERE unidade_id=$entidade ORDER BY registrado_em, email LIMIT 1) AND ${MARCA}`);
  return {params,precondicao,escritas,detalheSucesso:`json_object('sigla',$sigla,'tipo',$tipo,'ativo',$ativo,'desativado',CASE WHEN $versao>0 AND $ativo=0 AND EXISTS(SELECT 1 FROM ins_unidades WHERE id=$entidade AND encerrada_em IS NULL) THEN 1 ELSE 0 END)`,leituras:[`SELECT ${SETOR_JSON} AS dados FROM ins_unidades AS u WHERE u.id=$entidade AND ${MARCA}`]};
 },resultado:parse});
// Exclusão (08/12/2026): só a unidade sem uso nenhum sai, com a própria caixa
// institucional. Com uso, SETOR_EM_USO, e o caminho é desativar. A trilha
// guarda os valores apagados; o gatilho da 0076 recusa também fora do Worker.
operacoes.push({codigo:'INS.SETORES.EXCLUIR',natureza:'ALTERACAO',exige:'PERFIL',entidade:'ins_unidades',uuids:['id'],entidadeId:d=>d.id,escopo:ESCOPO_SETORES,menu:'setores',
 validar:d=>!d||typeof d!=='object'||Object.keys(d).some(k=>!['id','versao'].includes(k))||!Number.isInteger(d.versao)||d.versao<1?{motivo:'CAMPO_INVALIDO'}:null,
 montar({dados}){
  const escritas=[];
  for(const campo of ['sigla','nome','tipo_codigo','localizacao','telefone','encerrada_em'])
   escritas.push(alteracao({tabela:'ins_unidades',registro:'$entidade',campo,operacao:'EXCLUSAO',anterior:campo,de:'ins_unidades',condicao:`id=$entidade AND ${campo} IS NOT NULL`}));
  escritas.push(alteracao({tabela:'ins_contatos_setor',registro:'email',campo:'unidade_id',operacao:'EXCLUSAO',anterior:'unidade_id',de:'ins_contatos_setor',condicao:'unidade_id=$entidade'}));
  escritas.push(`DELETE FROM ins_contatos_setor WHERE unidade_id=$entidade AND ${MARCA}`);
  escritas.push(`DELETE FROM ins_unidades WHERE id=$entidade AND versao=$versao AND ${MARCA}`);
  return {params:{versao:dados.versao},precondicao:[
   ['setor_existe','SETOR_INEXISTENTE','EXISTS(SELECT 1 FROM ins_unidades WHERE id=$entidade)'],
   ['versao','VERSAO_SUPERADA','EXISTS(SELECT 1 FROM ins_unidades WHERE id=$entidade AND versao=$versao)'],
   ['sem_uso','SETOR_EM_USO',`NOT ${USO_DA_UNIDADE('$entidade')}`],
  ],escritas,detalheSucesso:"json_object('excluido',1)",leituras:[`SELECT json_object('id',$entidade,'excluido',NOT EXISTS(SELECT 1 FROM ins_unidades WHERE id=$entidade)) AS dados WHERE ${MARCA}`]};
 },resultado:parse});

// INS.SERVICOS.CONSULTAR (leitura): os serviços dos módulos e se cada um
// está aberto no instante dado. Falha ao ler as janelas fecha tudo (INS-R05).
export async function servicosParaAluno(db, instante) {
  try {
    const { linhas } = await todas(db, `SELECT s.codigo, s.modulo_codigo, ${servicoAbertoPorCodigo('s.codigo', '$instante')} AS aberto FROM ins_servicos AS s WHERE s.ativo = 1 AND s.modulo_codigo IS NOT NULL ORDER BY s.codigo`, { instante });
    return { leitura: 'OK', servicos: linhas.map((l) => ({ codigo: l.codigo, modulo: l.modulo_codigo, aberto: l.aberto === 1 })) };
  } catch {
    return { leitura: 'FALHOU', servicos: [] };
  }
}

// Referência acadêmica compartilhada: o consumidor compõe estas instruções no
// próprio batch; a escrita institucional permanece sob responsabilidade de ins.
export function instrucoesPeriodo({id='$periodo',ano='$ano',semestre='$semestre'}={}){
 return [alteracao({tabela:'ins_periodos_letivos',registro:id,campo:'id',operacao:'INCLUSAO',novo:id,condicao:`NOT EXISTS(SELECT 1 FROM ins_periodos_letivos WHERE id=${id})`}),
  `INSERT INTO ins_periodos_letivos(id,ano,semestre,criado_em) SELECT ${id},${ano},${semestre},${INSTANTE} WHERE NOT EXISTS(SELECT 1 FROM ins_periodos_letivos WHERE id=${id}) AND ${MARCA}`];
}
