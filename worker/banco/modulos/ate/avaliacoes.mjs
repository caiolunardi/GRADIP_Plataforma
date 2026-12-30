// Avaliação do atendimento (Chamados, etapa 2; CHAMADOS-ARQ-02, SAT-R01 a
// SAT-R13). Uma nota de 1 a 5 e um comentário opcional por conclusão, dados por
// quem pediu. A nota não aparece na ficha, na fila, nos avisos nem na busca:
// só a chefia do setor lê a lista, e cada servidor, o próprio resumo.
import {INSTANTE,MARCA,ATOR} from '../../unidade.mjs';
import {diaDe} from '../../ate-prazos.mjs';
import {CONTAS_DA_PESSOA} from '../../pessoas-regras.mjs';
import {ehUuid} from '../../uuid.mjs';
import {invalido,exige,primeiro,lista,parse} from './pecas.mjs';
import {ALCANCADOS,NA_EXECUCAO,NO_SETOR,VE_O_SETOR,soAsChaves,paginaValida,TODOS} from './painel.mjs';
import {FILAS_LIGADAS} from './movimentos.mjs';
import {chamados1bLigada} from './alcance.mjs';

export const operacoes=[];
export const DIAS_PARA_AVALIAR=30,LIMITE_DO_COMENTARIO=1000,DE_CINCO_EM_CINCO=5;
const HOJE=diaDe(INSTANTE);
// Quem respondia pelo pedido quando ele foi concluído. Reabrir, transferir e
// mudar o assunto depois não mudam a resposta.
const RESPONSAVEL_NA_CONCLUSAO=k=>`(SELECT mv.para_pessoa_id FROM ate_movimentos AS mv WHERE mv.origem=${k}.origem AND mv.origem_id=${k}.origem_id AND mv.ocorrido_em<=${k}.encerrado_em ORDER BY mv.id DESC LIMIT 1)`;
const FEITA=(o,id,ciclo)=>`ate_avaliacoes AS av WHERE av.origem=${o} AND av.origem_id=${id} AND av.ciclo=${ciclo}`;
// O convite está aberto? Desfecho que se avalia, 30 dias, ainda sem resposta, e
// quem lê não é quem respondia pelo pedido (SAT-R02, R03, R06, R08). Quem
// chama já conferiu que o ciclo é o atual e que o pedido é da pessoa.
export const CONVITE_ABERTO=(o,id,ciclo)=>`EXISTS(SELECT 1 FROM ate_ciclos AS kv JOIN ate_desfechos AS dv ON dv.codigo=kv.desfecho_codigo WHERE kv.origem=${o} AND kv.origem_id=${id} AND kv.numero=${ciclo} AND kv.encerrado_em IS NOT NULL AND dv.avaliavel=1 AND ${HOJE}<=date(${diaDe('kv.encerrado_em')},'+${DIAS_PARA_AVALIAR} days') AND NOT EXISTS(SELECT 1 FROM ${FEITA(o,id,ciclo)}) AND ${RESPONSAVEL_NA_CONCLUSAO('kv')} IS NOT ${ATOR})`;
export const avaliacaoDoCiclo=(o,id,ciclo)=>`json_object('ciclo',${ciclo},'feita',json((SELECT json_object('nota',av.nota,'comentario',av.comentario,'em',av.avaliado_em) FROM ${FEITA(o,id,ciclo)})),'pergunta',json((SELECT json_object('versao',pe.versao,'pt',pe.pergunta,'en',pe.pergunta_en) FROM ate_avaliacao_perguntas AS pe WHERE pe.ativa=1)))`;

// ---- Enviar (quem pediu) ----
// Nesta etapa, só chamados; na 4, também os formulários.
const DELE=`EXISTS(SELECT 1 FROM cha_chamados AS cz WHERE cz.id=$pedido AND $origem='CHA' AND ((cz.solicitante_pessoa_id IS NOT NULL AND cz.solicitante_pessoa_id=${ATOR}) OR cz.identidade_id IN ${CONTAS_DA_PESSOA}))`;
const JA_FEITA=`EXISTS(SELECT 1 FROM ${FEITA('$origem','$pedido','$ciclo')})`;
operacoes.push({codigo:'ATE.AVALIACAO.ENVIAR',natureza:'ALTERACAO',exige:'CONTA_INSTITUCIONAL',entidade:'ate_avaliacoes',uuids:['id','pedido'],entidadeId:d=>d.id,titular:DELE,
 validar:d=>soAsChaves(d,['id','origem','pedido','ciclo','nota','comentario','pergunta'])??primeiro(exige(d.origem==='CHA','origem'),exige(Number.isInteger(d.ciclo)&&d.ciclo>=1&&d.ciclo<=10000,'ciclo'),exige(Number.isInteger(d.nota)&&d.nota>=1&&d.nota<=5,'nota'),
  exige(d.comentario===null||(typeof d.comentario==='string'&&d.comentario.length<=LIMITE_DO_COMENTARIO&&!/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(d.comentario)),'comentario'),exige(Number.isInteger(d.pergunta)&&d.pergunta>=1&&d.pergunta<=10000,'pergunta')),
 montar:({dados:d})=>({params:{origem:d.origem,pedido:d.pedido,ciclo:d.ciclo,nota:d.nota,comentario:d.comentario?.trim()||null,pergunta:d.pergunta},
  precondicao:[
   // Avaliada em outra aba: a resposta é a que já existe (SAT-R04).
   ['ciclo_atual','PEDIDO_REABERTO',`(${JA_FEITA} OR EXISTS(SELECT 1 FROM cha_chamados AS cz WHERE cz.id=$pedido AND cz.situacao='ENCERRADO' AND cz.ciclo=$ciclo))`],
   ['convite','AVALIACAO_INDISPONIVEL',`(${JA_FEITA} OR ${CONVITE_ABERTO('$origem','$pedido','$ciclo')})`],
   ['pergunta','PERGUNTA_INEXISTENTE','EXISTS(SELECT 1 FROM ate_avaliacao_perguntas WHERE versao=$pergunta)']],
  escritas:[`INSERT INTO ate_avaliacoes(id,origem,origem_id,ciclo,nota,comentario,avaliado_em,pergunta_versao,entrada_codigo) SELECT $entidade,$origem,$pedido,$ciclo,$nota,$comentario,${INSTANTE},$pergunta,'PORTAL' WHERE NOT ${JA_FEITA} AND ${MARCA}`],
  leituras:[`SELECT json_object('nota',av.nota,'comentario',av.comentario,'em',av.avaliado_em,'agora',CASE WHEN av.id=$entidade THEN 1 ELSE 0 END) AS dados FROM ${FEITA('$origem','$pedido','$ciclo')} AND ${MARCA}`]}),
 resultado:async(db,id,l)=>{if(l?.[0])return JSON.parse(l[0].dados);const r=await db.prepare('SELECT nota,comentario,avaliado_em AS em,1 AS agora FROM ate_avaliacoes WHERE id=?1').bind(id).first();return r??null;}});

// ---- Lista e planilha da chefia (seção 7) ----
// Mês da conclusão, assunto, desfecho, nota e comentário. Sem protocolo, sem
// nome e sem a ordem de chegada, que ajudaria a achar o pedido. Assunto
// restrito fica fora (SAT-R13).
const CONCLUIDAS=`SELECT c.origem AS origem,c.origem_id AS origem_id,c.ciclo AS ciclo,c.servico_codigo AS servico,c.estado_codigo AS desfecho,c.unidade_id AS setor,c.responsavel_pessoa_id AS responsavel,substr(${diaDe('c.concluido_em')},1,7) AS mes FROM ate_vw_conclusoes AS c WHERE c.ciclo IS NOT NULL AND NOT EXISTS(SELECT 1 FROM cha_assuntos AS ra WHERE ra.codigo=c.servico_codigo AND ra.restrito=1)`;
const NO_FILTRO=`x.setor=$setor AND ($de IS NULL OR x.mes>=$de) AND ($ate IS NULL OR x.mes<=$ate) AND ($servico IS NULL OR x.servico=$servico) AND ($desfecho IS NULL OR x.desfecho=$desfecho) AND ($responsavel IS NULL OR x.responsavel=$responsavel)`;
const RESPOSTAS=`(${CONCLUIDAS}) AS x JOIN ate_avaliacoes AS a ON a.origem=x.origem AND a.origem_id=x.origem_id AND a.ciclo=x.ciclo WHERE ${NO_FILTRO}`;
// Convite oferecido (SAT-R10, ressalva 01): o aviso de conclusão saiu, ou a
// própria pessoa cancelou, ou a resposta chegou pela página. Uma vez por
// conclusão, e toda resposta está no total.
const CONVIDADA=`EXISTS(SELECT 1 FROM ate_desfechos AS dc WHERE dc.codigo=x.desfecho AND dc.avaliavel=1) AND (x.desfecho='CANCELADO' OR EXISTS(SELECT 1 FROM cha_notificacoes AS nc JOIN int_mensagens AS mc ON mc.id=nc.mensagem_id WHERE nc.chamado_id=x.origem_id AND nc.finalidade='CONCLUIDO' AND nc.ciclo=x.ciclo AND mc.estado='ENVIADA') OR EXISTS(SELECT 1 FROM ate_avaliacoes AS ac WHERE ac.origem=x.origem AND ac.origem_id=x.origem_id AND ac.ciclo=x.ciclo))`;
const LINHA=`json_object('mes',x.mes,'servico',(SELECT s.nome FROM ate_servicos AS s WHERE s.codigo=x.servico),'desfecho',(SELECT d.nome FROM ate_desfechos AS d WHERE d.codigo=x.desfecho),'nota',a.nota,'comentario',a.comentario)`;
const MES=/^\d{4}-(0[1-9]|1[0-2])$/;
const FILTROS=['setor','de','ate','servico','desfecho','responsavel'];
const filtroValido=d=>primeiro(exige(ehUuid(d.setor),'setor'),exige(d.de===undefined||MES.test(d.de),'de'),exige(d.ate===undefined||MES.test(d.ate),'ate'),exige(d.servico===undefined||/^[A-Z][A-Z_.]{1,39}$/.test(d.servico),'servico'),exige(d.desfecho===undefined||/^[A-Z_]{3,30}$/.test(d.desfecho),'desfecho'));
const paramsDoFiltro=d=>({setor:d.setor,de:d.de??null,ate:d.ate??null,servico:d.servico??null,desfecho:d.desfecho??null,responsavel:d.responsavel??null});
const daChefia=(codigo,def)=>operacoes.push({codigo,exige:'PERFIL',natureza:'LEITURA',autoridade:'EQUIPE',ligada:chamados1bLigada,entidade:'ate_avaliacoes',entidadeId:()=>null,uuids:['setor','responsavel'],alcance:()=>({grupos:[{servicos:TODOS,modo:'CHEFIA'}],leitura:true}),resultado:parse,...def});
const ORDEM='ORDER BY x.mes DESC,x.servico,a.nota,a.id';
const POR_NOTA=`json((SELECT json_group_object(n.nota,n.total) FROM (SELECT a.nota AS nota,count(*) AS total FROM ${RESPOSTAS} GROUP BY a.nota) AS n))`;
daChefia('ATE.AVALIACAO.LISTAR',{validar:d=>soAsChaves(d,[...FILTROS,'pagina'])??filtroValido(d)??exige(paginaValida(d.pagina),'pagina'),
 montar:({dados:d})=>({params:{...paramsDoFiltro(d),offset:(d.pagina??0)*30},escritas:[],precondicao:[FILAS_LIGADAS,NO_SETOR],leituras:[
  `SELECT json_object('avaliacoes',${lista(LINHA,`FROM ${RESPOSTAS} ${ORDEM} LIMIT 30 OFFSET $offset`)},'total',(SELECT count(*) FROM ${RESPOSTAS}),'por_nota',${POR_NOTA},'convites',(SELECT count(*) FROM (${CONCLUIDAS}) AS x WHERE ${NO_FILTRO} AND ${CONVIDADA}),'servicos',${lista("json_object('codigo',s.codigo,'nome',s.nome)",`FROM ${ALCANCADOS} JOIN ate_servicos AS s ON s.codigo=al.servico_codigo WHERE ${NA_EXECUCAO} AND ${VE_O_SETOR} AND al.unidade_id=$setor AND s.codigo GLOB 'CHA.*' ORDER BY s.ordem,s.nome`)},'desfechos',${lista("json_object('codigo',d.codigo,'nome',d.nome)",'FROM ate_desfechos AS d WHERE d.avaliavel=1 ORDER BY d.nome')},'pessoas',${lista("json_object('id',p.id,'nome',p.nome)",`FROM pes_pessoas AS p WHERE p.id IN (SELECT x.responsavel FROM (${CONCLUIDAS}) AS x WHERE x.setor=$setor AND x.responsavel IS NOT NULL) ORDER BY p.nome_normalizado`)}) AS dados WHERE ${MARCA}`]})});
export const LIMITE_DA_PLANILHA=5000;
daChefia('ATE.AVALIACAO.EXPORTAR',{validar:d=>soAsChaves(d,FILTROS)??filtroValido(d),
 montar:({dados:d})=>({params:paramsDoFiltro(d),escritas:[],precondicao:[FILAS_LIGADAS,NO_SETOR,['tamanho','LISTA_GRANDE_DEMAIS',`(SELECT count(*) FROM ${RESPOSTAS})<=${LIMITE_DA_PLANILHA}`]],leituras:[
  `SELECT json_object('avaliacoes',${lista(LINHA,`FROM ${RESPOSTAS} ${ORDEM}`)}) AS dados WHERE ${MARCA}`]})});

// ---- O resumo do servidor (D-63) ----
// Só o próprio: quantas respostas e quantas de cada nota, sem comentário e sem
// pedido. Muda de cinco em cinco (ressalva 05): a diferença entre dois resumos
// nunca é uma nota só. Com menos de cinco, diz só que ainda não há.
const MINHAS=`SELECT a.nota AS nota,a.avaliado_em AS em,a.id AS id FROM ate_avaliacoes AS a JOIN ate_ciclos AS k ON k.origem=a.origem AND k.origem_id=a.origem_id AND k.numero=a.ciclo WHERE ${RESPONSAVEL_NA_CONCLUSAO('k')}=${ATOR} AND NOT EXISTS(SELECT 1 FROM cha_chamados AS rc JOIN cha_assuntos AS ra ON ra.codigo=rc.assunto_codigo WHERE a.origem='CHA' AND rc.id=a.origem_id AND ra.restrito=1)`;
operacoes.push({codigo:'ATE.AVALIACAO.RESUMIR',natureza:'LEITURA',exige:'PERFIL',autoridade:'EQUIPE',ligada:chamados1bLigada,entidade:'ate_avaliacoes',entidadeId:()=>null,alcance:()=>({grupos:[{servicos:TODOS,modo:'CONJUNTO'}],leitura:true}),validar:d=>Object.keys(d).length?invalido():null,
 montar:()=>({escritas:[],precondicao:[FILAS_LIGADAS],leituras:[`SELECT json_object('minimo',${DE_CINCO_EM_CINCO},'respostas',(SELECT count(*) FROM (${MINHAS}))/${DE_CINCO_EM_CINCO}*${DE_CINCO_EM_CINCO},'por_nota',json((SELECT json_group_object(q.nota,q.total) FROM (SELECT w.nota AS nota,count(*) AS total FROM (SELECT z.* FROM (${MINHAS}) AS z ORDER BY z.em,z.id LIMIT ((SELECT count(*) FROM (${MINHAS}))/${DE_CINCO_EM_CINCO}*${DE_CINCO_EM_CINCO})) AS w GROUP BY w.nota) AS q))) AS dados WHERE ${MARCA}`]}),resultado:parse});
