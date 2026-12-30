// H-54: SELECT antes/depois da rotina diaria, sem adiantar relogios ou rotinas.
export const SHA='5c8376cb7e91fdb9c7008b9771c09eafba9c30a4';
const UUID=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const q=s=>`'${s}'`;
export function validarPlano(p){const ks=['pessoa','admissao','documento','bilhete','execucao'];if(!p||!ks.every(k=>UUID.test(p[k]??''))||new Set(ks.map(k=>p[k])).size!==5)throw Error('PLANO_DE_PRAZO_INVALIDO');return p;}
export function consultaFecho(p){
 validarPlano(p);const d=q(p.documento),b=q(p.bilhete),pessoa=q(p.pessoa);
 const doc=`FROM doc_documentos WHERE id=${d}`;
 const bil=`FROM doc_bilhetes WHERE id=${b} AND documento_id=${d}`;
 const usa=`FROM aud_eventos WHERE entidade_tabela='doc_bilhetes' AND entidade_id=${b} AND operacao_codigo='DOC.BILHETE.USAR' AND canal='ADAPTADOR'`;
 const mudanca=`FROM aud_alteracoes WHERE tabela='doc_documentos' AND registro_id=${d} AND campo='estado' AND valor_anterior='AGUARDANDO_TRANSFERENCIA' AND valor_novo='FALHA_TRANSFERENCIA' AND valor_omitido=0`;
 const rotinas=`FROM aud_eventos WHERE operacao_codigo='DOC.BILHETES.ENCERRAR' AND canal='ROTINA_AGENDADA' AND ocorrido_em>=(SELECT expira_em ${bil})`;
 return `SELECT
 (SELECT count(*) ${doc}) documentos,
 (SELECT estado ${doc}) documento_estado,
 (SELECT count(*) ${doc} AND pessoa_id=${pessoa} AND tipo_codigo='RG' AND origem='ENVIO_TITULAR' AND formato='PDF' AND nome_arquivo=${q('GRADIP - Ensaio Prazo Gmail P3 - '+p.documento.slice(0,8)+'.pdf')}) documento_do_plano,
 (SELECT count(*) ${doc} AND tamanho_bytes=709 AND sha256='068ba101abc11eb168bead895b5b6d93b8766dc389281f2485b5c79dbc814118') hash_tamanho_declarados_conferem,
 (SELECT count(*) ${doc} AND drive_arquivo_id IS NULL AND transferido_em IS NULL) sem_arquivo_drive_registrado,
 (SELECT count(*) ${bil}) bilhetes,
 (SELECT tentativas ${bil}) tentativas,
 (SELECT count(*) ${bil} AND expira_em<=strftime('%Y-%m-%dT%H:%M:%fZ','now')) bilhete_vencido,
 (SELECT count(*) ${bil} AND usado_em IS NULL AND concluido_em IS NULL AND transferencia_id IS NULL AND transferencia_ate IS NULL AND tentativas=0) transferencia_nunca_iniciada,
 (SELECT count(*) FROM aud_eventos WHERE execucao_id=${q(p.execucao)} AND operacao_codigo='DOC.BILHETE.EMITIR' AND canal='API' AND resultado='SUCESSO' AND entidade_tabela='doc_documentos' AND entidade_id=${d} AND ator_pessoa_id=${pessoa}) eventos_emissao,
 (SELECT count(*) ${usa}) eventos_uso_total,
 (SELECT count(*) ${usa} AND resultado='CONFLITO' AND motivo_codigo='BILHETE_VENCIDO') recusas_bilhete_vencido,
 (SELECT count(*) ${usa} AND resultado='SUCESSO') usos_com_sucesso,
 (SELECT count(*) FROM aud_eventos WHERE entidade_tabela='doc_documentos' AND entidade_id=${d} AND operacao_codigo='DOC.BILHETE.CONCLUIR') eventos_conclusao,
 (SELECT count(*) ${mudanca}) mudancas_para_falha,
 (SELECT count(*) ${mudanca} AND evento_seq IN (SELECT seq FROM aud_eventos WHERE operacao_codigo='DOC.BILHETES.ENCERRAR' AND canal='ROTINA_AGENDADA' AND resultado='SUCESSO')) mudancas_por_rotina_diaria,
 (SELECT count(*) ${rotinas} AND resultado='SUCESSO') rotinas_diarias_sucesso_apos_vencimento,
 (SELECT count(*) ${rotinas} AND resultado<>'SUCESSO') rotinas_diarias_falhas_apos_vencimento,
 (SELECT count(*) FROM ace_admissoes WHERE id=${q(p.admissao)} AND pessoa_id=${pessoa} AND identidade_id IS NOT NULL AND consumida_em IS NOT NULL AND revogada_em IS NULL) admissoes_consumidas,
 (SELECT count(*) FROM ace_atribuicoes WHERE pessoa_id=${pessoa}) perfis_atribuidos,
 (SELECT count(*) FROM ace_sessoes WHERE identidade_id=(SELECT identidade_id FROM ace_admissoes WHERE id=${q(p.admissao)}) AND encerrada_em IS NULL AND expira_em>strftime('%Y-%m-%dT%H:%M:%fZ','now')) sessoes_ativas`;
}
export const ESPERADO=Object.freeze({documentos:1,documento_do_plano:1,hash_tamanho_declarados_conferem:1,sem_arquivo_drive_registrado:1,bilhetes:1,tentativas:0,bilhete_vencido:1,transferencia_nunca_iniciada:1,eventos_emissao:1,eventos_uso_total:1,recusas_bilhete_vencido:1,usos_com_sucesso:0,eventos_conclusao:0,rotinas_diarias_falhas_apos_vencimento:0,admissoes_consumidas:1,perfis_atribuidos:0,sessoes_ativas:0});
const variaveis=['mudancas_para_falha','mudancas_por_rotina_diaria','rotinas_diarias_sucesso_apos_vencimento'];
export function avaliarFecho(r){
 if(!r||[...Object.keys(ESPERADO),...variaveis].some(k=>r[k]!==null&&(!Number.isSafeInteger(r[k])||r[k]<0))||![null,'AGUARDANDO_TRANSFERENCIA','FALHA_TRANSFERENCIA','NO_DRIVE','INDISPONIVEL'].includes(r.documento_estado))throw Error('FECHO_REMOTO_INVALIDO');
 if(Object.entries(ESPERADO).some(([k,v])=>r[k]!==v))return 'DIVERGENTE';
 if(r.documento_estado==='AGUARDANDO_TRANSFERENCIA'&&r.mudancas_para_falha===0&&r.mudancas_por_rotina_diaria===0&&r.rotinas_diarias_sucesso_apos_vencimento===0)return 'AGUARDANDO_ROTINA_DIARIA';
 if(r.documento_estado==='FALHA_TRANSFERENCIA'&&r.mudancas_para_falha===1&&r.mudancas_por_rotina_diaria===1&&r.rotinas_diarias_sucesso_apos_vencimento>=1)return 'OK';
 return 'DIVERGENTE';
}
