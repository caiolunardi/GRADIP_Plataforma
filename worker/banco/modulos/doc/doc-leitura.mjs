import {MARCA,INSTANTE} from '../../unidade.mjs';
import {sha256Hex} from '../../impressao.mjs';
import {todas,primeira} from '../../d1.mjs';
import {alteracao} from '../aud.mjs';
import {nivelMenuSql,DONO_DA_ATRIBUICAO,mestreDaConta} from '../../portal-politica.mjs';

import {chamados1bLigada,VIRADA_EM_VIGOR} from '../ate/alcance.mjs';
import {alcanceNoUso} from '../ate/aplicacao.mjs';
import {anexoDoAlunoColacaoSql,historicoDaEquipeSql} from '../../col-titularidade.mjs';
import {DO_SOLICITANTE} from '../cha/arquivos.mjs';
// Anexo que o aluno mandou num pedido: ligado a um pedido, fora do histórico
// da equipe e, na Colação, só os campos do aluno. Também os documentos que o
// formulário da Colação oferece para reutilizar (campos do aluno, mesmo sem
// pedido ligado, como os vindos do legado), para ele conferir antes de
// reaproveitar (08/12/2026): é a mesma lista que COL.FORMULARIO.ABRIR já mostra.
export const ANEXO_PROPRIO=(d)=>`NOT (${historicoDaEquipeSql(d)}) AND (${anexoDoAlunoColacaoSql(d)} OR EXISTS(SELECT 1 FROM doc_solicitacao_documentos lp JOIN sol_solicitacoes sp ON sp.id=lp.solicitacao_id WHERE lp.documento_id=${d}.id AND sp.tipo_codigo<>'COL'))`;
// Colação com a identificação pendente: o anexo ainda não tem pessoa (fica na
// pasta provisória do pedido até a equipe confirmar). Quem mandou, pela mesma
// conta, pode conferi-lo (08/12/2026); pedido rejeitado ou de outra conta, não.
export const ANEXO_DO_PEDIDO_PENDENTE=(d,conta)=>`${d}.pessoa_id IS NULL AND ${anexoDoAlunoColacaoSql(d)} AND EXISTS(SELECT 1 FROM doc_solicitacao_documentos lq JOIN sol_solicitacoes sq ON sq.id=lq.solicitacao_id WHERE lq.documento_id=${d}.id AND sq.tipo_codigo='COL' AND sq.identificacao_estado='PENDENTE' AND sq.identidade_id=${conta})`;
const resumo=s=>sha256Hex(new TextEncoder().encode(s));
export async function emitirLeitura(documentoSql,operacao='DIP.DOCUMENTO.ABRIR'){
 const token=btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
 return {params:{leitura_id:crypto.randomUUID(),leitura_hash:await resumo(token),leitura_operacao:operacao},devolver:{leitura:token},escritas:[
  `INSERT INTO doc_leituras(id,documento_id,operacao_codigo,documento_versao,identidade_id,sessao_id,token_hash,emitido_em,expira_em)
   SELECT $leitura_id,${documentoSql},$leitura_operacao,(SELECT versao FROM doc_documentos WHERE id=${documentoSql}),$conta,$sessao,$leitura_hash,${INSTANTE},strftime('%Y-%m-%dT%H:%M:%fZ',${INSTANTE},'+2 minutes') WHERE ${MARCA}`,
 ]};
}
export async function leituraPeloToken(db,token){
 if(typeof token!=='string'||!/^[A-Za-z0-9_-]{43}$/.test(token))return null;
 return (await todas(db,'SELECT id FROM doc_leituras WHERE token_hash=$h',{h:await resumo(token)})).linhas[0]??null;
}
// O bilhete não substitui sessão nem autorização: revogar acesso entre a
// emissão e o uso impede a leitura. Não transporta ID do Drive do cliente.
const permissao=`EXISTS(SELECT 1 FROM ace_atribuicoes a JOIN ace_identidades i ON i.id=l.identidade_id JOIN ace_perfis p ON p.modulo_codigo=a.modulo_codigo AND p.codigo=a.perfil_codigo AND p.ativo=1
 JOIN ace_operacoes o ON o.codigo=l.operacao_codigo AND o.ativa=1 JOIN ace_perfil_operacoes po ON po.modulo_codigo=a.modulo_codigo AND po.perfil_codigo=a.perfil_codigo AND po.operacao_codigo=l.operacao_codigo
 WHERE ${DONO_DA_ATRIBUICAO} AND a.revogada_em IS NULL AND a.inicio_em<=${INSTANTE} AND (a.fim_em IS NULL OR ${INSTANTE}<a.fim_em))`;
// Chamados, etapa 1B (AUD-09, ESC-R06): com as filas ligadas, o uso confere de
// novo se a conta do bilhete alcança o pedido do arquivo. O mesmo arquivo pode
// estar em mais de um pedido: vale o que a pessoa alcança agora, e a escolha é
// refeita dentro da gravação. Quem exerce o cargo lê sem o menu (CAR-R02).
const DO_ARQUIVO={
 'DIP.DOCUMENTO.ABRIR':'SELECT v.processo_id AS id FROM dip_processo_documentos v JOIN dip_processos p ON p.id=v.processo_id WHERE v.documento_id=$documento_da_leitura AND v.retirado_em IS NULL AND p.cancelado_em IS NULL',
 'COL.DOCUMENTO.ABRIR':'SELECT DISTINCT c.solicitacao_id AS id FROM col_documentos c WHERE c.documento_id=$documento_da_leitura',
 'SOL.IDENTIFICACAO.ANEXO_ABRIR':'SELECT DISTINCT c.solicitacao_id AS id FROM col_documentos c WHERE c.documento_id=$documento_da_leitura',
 'BUSP.DOCUMENTO.ABRIR':'SELECT b.solicitacao_id AS id FROM doc_solicitacao_documentos lb JOIN busp_pedidos b ON b.solicitacao_id=lb.solicitacao_id WHERE lb.documento_id=$documento_da_leitura',
};
DO_ARQUIVO['BUSP.FINANCEIRO.DOCUMENTO_ABRIR']=DO_ARQUIVO['BUSP.DOCUMENTO.ABRIR'];
// Chamados, etapa 2: o arquivo de uma mensagem pública. Não há menu nem perfil
// que o abra: só o alcance do chamado, pelo assunto que ele tem agora.
DO_ARQUIVO['CHA.ANEXO.ABRIR']='SELECT mg.chamado_id AS id FROM cha_mensagem_documentos AS md JOIN cha_mensagens AS mg ON mg.id=md.mensagem_id WHERE md.documento_id=$documento_da_leitura';
async function alcanceDoBilhete(db,env,id,agora){
 const nada={params:{},pedido:'1',cargo:'',chamado:'0',unidade:{}};
 if(!chamados1bLigada(env))return nada;
 const l=(await primeira(db,'SELECT operacao_codigo AS operacao,identidade_id AS conta,documento_id AS documento FROM doc_leituras WHERE id=$id',{id})).linha;
 if(!l||l.operacao==='DOC.DOCUMENTO.ABRIR')return nada;
 const pedidos=DO_ARQUIVO[l.operacao];if(!pedidos)return {...nada,pedido:'0'};
 const uso=alcanceNoUso(l.operacao,{conta:'$conta_da_leitura',pedido:'$pedido_da_leitura'});
 const params={conta_da_leitura:l.conta,documento_da_leitura:l.documento,pedido_da_leitura:null};
 for(const {id:pedido} of (await todas(db,pedidos,{documento_da_leitura:l.documento})).linhas){
  params.pedido_da_leitura=pedido;
  if((await primeira(db,`SELECT ${uso.previa('$agora')} AS ok`,{...params,agora})).linha?.ok===1)break;
 }
 return {params,pedido:`(${uso.alcanca} AND ($pedido_da_leitura IS NULL OR $pedido_da_leitura IN (${pedidos})))`,cargo:` OR ${uso.cargo}`,chamado:l.operacao==='CHA.ANEXO.ABRIR'?VIRADA_EM_VIGOR:'0',unidade:{alcance:{abrir:uso.abrir,fechar:uso.fechar}}};
}
export const operacaoLeitura={
 codigo:'DOC.LEITURA.USAR',natureza:'INTEGRACAO',exige:'SISTEMA',chamador:'adaptador',entidade:'doc_leituras',uuids:['leitura_id'],entidadeId:d=>d.leitura_id,
 validar:d=>!d.leitura_id||Object.keys(d).some(k=>!['leitura_id'].includes(k))?{motivo:'CAMPO_INVALIDO'}:null,
 montar:async({env,db,dados,agora})=>{const filas=await alcanceDoBilhete(db,env,dados.leitura_id,agora),menu=(id,nivel)=>env.PORTAL_REAL==='1'?`AND (${nivelMenuSql(id).replaceAll('$conta','l.identidade_id')}>=${nivel}${filas.cargo})`:'';return {...filas.unidade,params:filas.params,precondicao:[['alcance_do_pedido','LEITURA_INDISPONIVEL',filas.pedido],['leitura_autorizada','LEITURA_INDISPONIVEL',`EXISTS(SELECT 1 FROM doc_leituras l JOIN doc_documentos d ON d.id=l.documento_id JOIN ace_identidades i ON i.id=l.identidade_id JOIN ace_sessoes s ON s.id=l.sessao_id AND s.identidade_id=i.id
 WHERE l.id=$entidade AND l.usado_em IS NULL AND ${INSTANTE}<l.expira_em AND d.estado='NO_DRIVE' AND d.sha256 IS NOT NULL AND length(d.sha256)=64 AND d.sha256 NOT GLOB '*[^0-9a-f]*' AND typeof(d.tamanho_bytes)='integer' AND d.tamanho_bytes BETWEEN 1 AND 10485760 AND d.versao=l.documento_versao AND i.bloqueada_em IS NULL AND s.encerrada_em IS NULL AND ${INSTANTE}<s.expira_em
 AND ((l.operacao_codigo='DOC.DOCUMENTO.ABRIR' AND s.portal='ALUNO' AND ((i.pessoa_id IS NOT NULL AND d.pessoa_id=i.pessoa_id AND ${ANEXO_PROPRIO('d')}) OR (${ANEXO_DO_PEDIDO_PENDENTE('d','l.identidade_id')}) OR ${DO_SOLICITANTE('d.id',{conta:'l.identidade_id',pessoa:'i.pessoa_id'})}))
 OR (i.vinculacao='MANUAL' AND s.portal='EQUIPE' AND (${permissao} OR ${mestreDaConta.replaceAll('$conta','l.identidade_id')}${filas.cargo} OR ${filas.chamado})
 AND ((l.operacao_codigo='DIP.DOCUMENTO.ABRIR' AND EXISTS(SELECT 1 FROM dip_processo_documentos v JOIN dip_processos p ON p.id=v.processo_id WHERE v.documento_id=d.id AND v.retirado_em IS NULL AND p.cancelado_em IS NULL AND p.pessoa_id=d.pessoa_id)
 ${menu('diplomas',1)})
 OR (l.operacao_codigo='BUSP.DOCUMENTO.ABRIR' AND EXISTS(SELECT 1 FROM doc_solicitacao_documentos lb JOIN busp_pedidos b ON b.solicitacao_id=lb.solicitacao_id WHERE lb.documento_id=d.id) ${menu('gerenciador-busp',1)})
 OR (l.operacao_codigo='BUSP.FINANCEIRO.DOCUMENTO_ABRIR' AND EXISTS(SELECT 1 FROM doc_solicitacao_documentos lb JOIN busp_pedidos b ON b.solicitacao_id=lb.solicitacao_id WHERE lb.documento_id=d.id AND b.caso='PERDA_EXTRAVIO') ${menu('painel-financeiro',1)})
 OR (l.operacao_codigo='CHA.ANEXO.ABRIR' AND ${filas.chamado} AND EXISTS(SELECT 1 FROM cha_mensagem_documentos AS mc WHERE mc.documento_id=d.id))
 OR (l.operacao_codigo='COL.DOCUMENTO.ABRIR' AND EXISTS(SELECT 1 FROM col_documentos c WHERE c.documento_id=d.id) ${menu('diplomas',1)})
 OR (l.operacao_codigo='SOL.IDENTIFICACAO.ANEXO_ABRIR' AND EXISTS(SELECT 1 FROM col_documentos c JOIN col_pedidos p ON p.solicitacao_id=c.solicitacao_id JOIN sol_solicitacoes z ON z.id=p.solicitacao_id WHERE c.documento_id=d.id AND c.versao=p.versao_conteudo_atual AND z.identificacao_estado='PENDENTE')
 ${menu('pessoas',2)})))))`]],
 escritas:[`UPDATE doc_leituras SET usado_em=${INSTANTE} WHERE id=$entidade AND ${MARCA}`],
 leituras:[`SELECT json_object('documento_id',d.id,'drive_arquivo_id',d.drive_arquivo_id,'formato',d.formato,'sha256',d.sha256,'tamanho_bytes',d.tamanho_bytes,'nome_arquivo',d.nome_arquivo) dados FROM doc_leituras l JOIN doc_documentos d ON d.id=l.documento_id WHERE l.id=$entidade AND ${MARCA}`]};},
 resultado:(_db,_id,l)=>l?.[0]?JSON.parse(l[0].dados):null,
};

// Conferência na hora do uso (decisão do Caio, 08/12/2026): quando o
// adaptador, ao consumir um bilhete de leitura, não acha o arquivo no Drive
// (ou o acha na lixeira), avisa por aqui e o documento fica INDISPONIVEL, como
// faria a conferência diária. Nada é apagado (DOC-R04). Só vale logo depois
// do uso do bilhete (5 minutos) e para a mesma versão do documento; um
// documento que já mudou de estado não é tocado.
export const AUSENCIAS=['ARQUIVO_AUSENTE','ARQUIVO_NA_LIXEIRA'];
export const operacaoAusencia={
 codigo:'DOC.LEITURA.AUSENTE',natureza:'INTEGRACAO',exige:'SISTEMA',chamador:'adaptador',entidade:'doc_leituras',uuids:['leitura_id'],entidadeId:d=>d.leitura_id,
 validar:d=>!d.leitura_id||!AUSENCIAS.includes(d.codigo)||Object.keys(d).some(k=>!['leitura_id','codigo'].includes(k))?{motivo:'CAMPO_INVALIDO'}:null,
 montar:()=>({
  params:{},
  precondicao:[['leitura_recem_usada','LEITURA_INDISPONIVEL',`EXISTS(SELECT 1 FROM doc_leituras l JOIN doc_documentos d ON d.id=l.documento_id WHERE l.id=$entidade AND l.usado_em IS NOT NULL AND l.usado_em>strftime('%Y-%m-%dT%H:%M:%fZ',${INSTANTE},'-5 minutes') AND d.estado='NO_DRIVE' AND d.versao=l.documento_versao)`]],
  escritas:[
   alteracao({tabela:'doc_documentos',registro:'d.id',campo:'estado',anterior:'d.estado',novo:"'INDISPONIVEL'",de:'doc_leituras l JOIN doc_documentos d ON d.id=l.documento_id',condicao:"l.id=$entidade AND d.estado='NO_DRIVE' AND d.versao=l.documento_versao"}),
   `UPDATE doc_documentos SET estado='INDISPONIVEL',versao=versao+1 WHERE id=(SELECT documento_id FROM doc_leituras WHERE id=$entidade) AND estado='NO_DRIVE' AND versao=(SELECT documento_versao FROM doc_leituras WHERE id=$entidade) AND ${MARCA}`,
  ],
  leituras:[`SELECT json_object('documento_id',d.id,'estado',d.estado) dados FROM doc_leituras l JOIN doc_documentos d ON d.id=l.documento_id WHERE l.id=$entidade AND ${MARCA}`]}),
 resultado:(_db,_id,l)=>l?.[0]?JSON.parse(l[0].dados):null,
};
