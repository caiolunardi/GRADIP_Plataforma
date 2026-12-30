// Peças comuns do módulo cha (Chamados, etapa 2): a chave de entrada, a leitura
// de um chamado e as gravações que todas as operações usam. $entidade é sempre
// o chamado.
//
// Ordem de uma gravação: mensagem, arquivos, evento (que lê a situação de
// antes), ciclo e pausa, a linha do chamado e, por fim, o e-mail.
import {INSTANTE,MARCA,ATOR,SEQ_DO_EVENTO} from '../../unidade.mjs';
import {ehUuid} from '../../uuid.mjs';
import {CONTAS_DA_PESSOA} from '../../pessoas-regras.mjs';
import {alteracao} from '../aud.mjs';
import {chamados1bLigada,daDecisao,VIRADA_EM_VIGOR} from '../ate/alcance.mjs';
import {itemDoChamado} from '../ate/movimentos.mjs';
import {invalido,exige} from '../ate/pecas.mjs';

export const MODULO='cha';
export {invalido,exige};
export {primeiro,semDados,lista,nomeDe,siglaDe,parse,juntar} from '../ate/pecas.mjs';

// ---- A chave (projeto, seção 2) ----
// Uma linha gravada pelo mestre. DESLIGADA: nada dos chamados existe para
// ninguém. EQUIPE: a equipe configura, registra e atende. ABERTA: quem tem
// cadastro também abre.
export const POSICOES=['DESLIGADA','EQUIPE','ABERTA'];
export const POSICAO="coalesce((SELECT posicao FROM cha_entradas ORDER BY versao DESC LIMIT 1),'DESLIGADA')";
export const ENTRADA_LIGADA=['entrada_ligada','CHAMADOS_DESLIGADOS',`${POSICAO}<>'DESLIGADA'`];
export const ENTRADA_ABERTA=['entrada_aberta','CHAMADOS_FECHADOS',`${POSICAO}='ABERTA'`];

// ---- Entrada ----
export const soAsChaves=(d,chaves)=>{const sobra=Object.keys(d??{}).find(k=>!chaves.includes(k));return sobra?invalido(sobra):null;};
const CONTROLE=/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;
export const textoValido=(v,campo,min,max)=>exige(typeof v==='string'&&!CONTROLE.test(v)&&v.trim().length>=min&&v.length<=max,campo);
export const linhaValida=(v,campo,min,max)=>exige(typeof v==='string'&&!/[\u0000-\u001f\u007f]/.test(v)&&v.trim().length>=min&&v.length<=max,campo);
export const LIMITE_DA_MENSAGEM=4000;
export const mensagemValida=(v,campo='texto')=>textoValido(v,campo,1,LIMITE_DA_MENSAGEM);
export const inteiro=(v,campo,min=0)=>exige(Number.isInteger(v)&&v>=min&&v<=1_000_000,campo);
export const uuidDe=(v,campo)=>exige(ehUuid(v),campo);
export const DIA=/^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
export const diaValido=(v,campo)=>exige(typeof v==='string'&&DIA.test(v)&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v,campo);
export const ASSUNTO=/^CHA\.[A-Z][A-Z_]{1,35}$/;
export const assuntoValido=(v,campo='assunto')=>exige(typeof v==='string'&&ASSUNTO.test(v),campo);

// ---- O chamado ----
export const O_CHAMADO='cha_chamados AS c WHERE c.id=$entidade';
export const doChamado=(campo)=>`(SELECT c.${campo} FROM ${O_CHAMADO})`;
export const ASSUNTO_DELE=doChamado('assunto_codigo');
export const naSituacao=(...s)=>`${doChamado('situacao')} IN (${s.map(x=>`'${x}'`).join(',')})`;
// Quem pediu: a conta que abriu, ou qualquer conta da mesma pessoa. Nunca quem
// só digitou o pedido (S-18).
export const DELE=c=>`((${c}.solicitante_pessoa_id IS NOT NULL AND ${c}.solicitante_pessoa_id=${ATOR}) OR ${c}.identidade_id IN ${CONTAS_DA_PESSOA})`;
export const TITULAR=`EXISTS(SELECT 1 FROM ${O_CHAMADO} AND ${DELE('c')})`;
// A equipe: o alcance é o das filas, pelo assunto que o chamado tem agora.
export const ALCANCE=(extra={})=>({grupos:[{servicoSql:`(SELECT assunto_codigo FROM cha_chamados WHERE id=$entidade)`,modo:'PEDIDO',objeto:{origem:'CHA',id:'$entidade'}}],...extra});
export const AUTORIDADE=daDecisao('autoridade',ASSUNTO_DELE);
export const CARGO=daDecisao('cargo',ASSUNTO_DELE);
export const ITEM=itemDoChamado;
export const daEquipe=(codigo,def)=>({codigo,exige:'PERFIL',natureza:'ALTERACAO',entidade:'cha_chamados',uuids:['id'],entidadeId:d=>d.id,autoridade:'EQUIPE',ligada:chamados1bLigada,alcance:()=>ALCANCE(def.natureza==='LEITURA'?{leitura:true}:{repeticao:true}),...def});
export const doTitular=(codigo,def)=>({codigo,exige:'CONTA_INSTITUCIONAL',natureza:'ALTERACAO',entidade:'cha_chamados',uuids:['id'],entidadeId:d=>d.id,titular:TITULAR,...def});
export const FILAS=['filas_ligadas','FILAS_DESLIGADAS',VIRADA_EM_VIGOR];

// ---- Condições de concorrência ----
// A última mensagem que a pessoa viu vem antes da versão: um complemento que
// chegou no meio é para ler, e não um conflito qualquer (CHA-R09, CMP-R05).
export const VISTA=['mensagem_vista','MENSAGEM_NOVA',`${doChamado('ultima_mensagem')}=$vista`];
export const VERSAO=['versao','VERSAO_SUPERADA',`${doChamado('versao')}=$versao`];
export const ABERTO=['aberto','CHAMADO_ENCERRADO',`${doChamado('situacao')}<>'ENCERRADO'`];

// ---- Gravações ----
export const FUNCAO_PUBLICA='Serviço de Graduação';
// A mensagem usa $mensagem (o id que a tela gerou) e $texto.
export const gravarMensagem=({autor,natureza,ciclo=doChamado('ciclo')})=>[`INSERT INTO cha_mensagens(id,chamado_id,numero,ciclo,autor_tipo,autor_pessoa_id,funcao_publica,natureza_codigo,texto,enviada_em,execucao_id) SELECT $mensagem,c.id,c.ultima_mensagem+1,${ciclo},'${autor}',${ATOR},${autor==='EQUIPE'?`'${FUNCAO_PUBLICA}'`:'NULL'},'${natureza}',$texto,${INSTANTE},$exec FROM ${O_CHAMADO} AND ${MARCA}`];
// nova: situação depois, em SQL. O evento lê a situação e a versão de antes.
export const gravarEvento=({tipo,nova="c.situacao",mensagem='NULL',detalhe='NULL',autoridade=AUTORIDADE,cargo=CARGO,ator=ATOR,ciclo='c.ciclo',assunto='c.assunto_codigo',somar=1,condicao=''})=>`INSERT INTO cha_eventos(chamado_id,tipo_codigo,situacao_anterior,situacao_nova,assunto_codigo,ciclo,versao,mensagem_id,detalhe,ator_pessoa_id,cargo,autoridade,ocorrido_em,execucao_id,evento_seq) SELECT c.id,'${tipo}',c.situacao,${nova},${assunto},${ciclo},c.versao+${somar},${mensagem},${detalhe},${ator},${cargo},${autoridade},${INSTANTE},$exec,${SEQ_DO_EVENTO} FROM ${O_CHAMADO} AND ${MARCA}${condicao?` AND ${condicao}`:''}`;
export const PELO_TITULAR={autoridade:"'SOLICITANTE'",cargo:'NULL'};
export const PELO_SISTEMA={autoridade:"'SISTEMA'",cargo:'NULL',ator:'NULL'};
// Situação do chamado. Quem sai da espera perde a área, o lembrete e o "desde".
export const mudarChamado=({situacao=null,mensagem=false,mais='',condicao='',quem='id=$entidade'})=>[
 ...(situacao?[alteracao({tabela:'cha_chamados',registro:'id',campo:'situacao',anterior:'situacao',novo:`'${situacao}'`,de:'cha_chamados',condicao:`${quem} AND situacao<>'${situacao}'${condicao?` AND ${condicao}`:''}`})]:[]),
 `UPDATE cha_chamados SET versao=versao+1${mensagem?',ultima_mensagem=ultima_mensagem+1':''}${situacao?`,situacao='${situacao}',situacao_alterada_em=CASE WHEN situacao='${situacao}' THEN situacao_alterada_em ELSE ${INSTANTE} END,encerrado_em=${situacao==='ENCERRADO'?INSTANTE:'NULL'},aguardando_desde=${situacao.startsWith('AGUARDANDO')?INSTANTE:'NULL'}${situacao==='AGUARDANDO_AREA'?'':',area_aguardada=NULL,lembrete_em=NULL'}`:''}${mais?','+mais:''} WHERE ${quem} AND ${MARCA}${condicao?` AND ${condicao}`:''}`,
];
// O que a equipe leu ou escreveu até aqui já foi visto (CMP-R04).
export const marcarVisto=(condicao='1')=>`INSERT INTO cha_vistos(chamado_id,ultima_mensagem,visto_em) SELECT c.id,c.ultima_mensagem,${INSTANTE} FROM ${O_CHAMADO} AND c.ultima_mensagem>0 AND ${MARCA} AND ${condicao} ON CONFLICT(chamado_id) DO UPDATE SET ultima_mensagem=excluded.ultima_mensagem,visto_em=excluded.visto_em WHERE excluded.ultima_mensagem>cha_vistos.ultima_mensagem`;
// Depois de gravar, a tela recebe a versão e a última mensagem.
export const ESTADO=`SELECT json_object('id',c.id,'protocolo',c.protocolo,'versao',c.versao,'ultima_mensagem',c.ultima_mensagem,'situacao',c.situacao) AS dados FROM ${O_CHAMADO} AND ${MARCA}`;
export const estadoAtual=async(db,id,l)=>{
 if(l?.[0])return JSON.parse(l[0].dados);
 const r=await db.prepare('SELECT id,protocolo,versao,ultima_mensagem,situacao FROM cha_chamados WHERE id=?1').bind(id).first();return r??null;
};
