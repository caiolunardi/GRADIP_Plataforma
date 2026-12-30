// Fecho H-53/H-55 e parte desligada do H-56. Somente SELECT, sem IDs no resultado.
export const SHA='5c8376cb7e91fdb9c7008b9771c09eafba9c30a4';
const UUID=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const q=s=>`'${s}'`;
export function validarPlano(p){
 const ks=['pessoa','admissao','documento','bilhete','execucao'];
 if(!p||!ks.every(k=>UUID.test(p[k]??''))||new Set(ks.map(k=>p[k])).size!==ks.length)throw Error('PLANO_DE_RECUSAS_INVALIDO');return p;
}
export function consultaFecho(p){
 validarPlano(p);const d=q(p.documento),b=q(p.bilhete),pessoa=q(p.pessoa),exec=q(p.execucao);
 const doc=`FROM doc_documentos WHERE id=${d}`;
 const bil=`FROM doc_bilhetes WHERE id=${b} AND documento_id=${d}`;
 const em=`FROM aud_eventos WHERE execucao_id=${exec}`;
 const sessao=`(SELECT sessao_id ${em})`;
 const inicio=`(SELECT seq FROM aud_eventos WHERE operacao_codigo='ACE.SESSAO.INICIAR' AND entidade_tabela='ace_sessoes' AND entidade_id=${sessao} AND resultado='SUCESSO')`;
 const fim=`(SELECT seq ${em})`;
 const h53=`FROM aud_eventos WHERE seq>${inicio} AND seq<${fim} AND operacao_codigo='DOC.BILHETE.USAR' AND canal='ADAPTADOR' AND motivo_codigo='BILHETE_INEXISTENTE' AND resultado='CONFLITO'`;
 const usa=`FROM aud_eventos WHERE entidade_tabela='doc_bilhetes' AND entidade_id=${b} AND operacao_codigo='DOC.BILHETE.USAR' AND canal='ADAPTADOR'`;
 const conclui=`FROM aud_eventos WHERE entidade_tabela='doc_documentos' AND entidade_id=${d} AND operacao_codigo='DOC.BILHETE.CONCLUIR' AND canal='ADAPTADOR'`;
 return `SELECT
 (SELECT count(*) ${doc}) documentos,
 (SELECT estado ${doc}) documento_estado,
 (SELECT count(*) ${doc} AND pessoa_id=${pessoa} AND tipo_codigo='RG' AND origem='ENVIO_TITULAR' AND formato='PDF' AND nome_arquivo=${q('GRADIP - Ensaio Recusa Gmail P3 - '+p.documento.slice(0,8)+'.pdf')}) documento_do_plano,
 (SELECT count(*) ${doc} AND tamanho_bytes=709 AND sha256='068ba101abc11eb168bead895b5b6d93b8766dc389281f2485b5c79dbc814118') hash_tamanho_declarados_conferem,
 (SELECT count(*) ${doc} AND drive_arquivo_id IS NULL AND transferido_em IS NULL) sem_arquivo_drive_registrado,
 (SELECT count(*) ${bil}) bilhetes,
 (SELECT tentativas ${bil}) tentativas,
 (SELECT count(*) ${bil} AND usado_em IS NOT NULL AND concluido_em IS NOT NULL AND transferencia_id IS NOT NULL AND transferencia_ate IS NOT NULL AND emitido_em<=usado_em AND usado_em<=concluido_em AND concluido_em<expira_em AND concluido_em<transferencia_ate) bilhete_concluido_no_prazo,
 (SELECT count(*) ${em} AND operacao_codigo='DOC.BILHETE.EMITIR' AND canal='API' AND resultado='SUCESSO' AND entidade_tabela='doc_documentos' AND entidade_id=${d} AND ator_pessoa_id=${pessoa}) eventos_emissao,
 coalesce(${inicio}<${fim},0) janela_auditavel_h53,
 (SELECT count(*) ${h53}) h53_recusas_na_janela,
 (SELECT count(*) ${h53} AND entidade_id IS NULL) h53_recusas_sem_entidade,
 (SELECT count(*) ${usa}) eventos_uso_total_h55,
 (SELECT count(*) ${usa} AND resultado='SUCESSO' AND json_extract(detalhe_json,'$.concluido')=0) h55_usos_abriram_transferencia,
 (SELECT count(*) ${usa} AND resultado='SUCESSO' AND json_extract(detalhe_json,'$.concluido')=1) h55_usos_apos_conclusao,
 (SELECT count(*) ${conclui}) eventos_conclusao,
 (SELECT count(*) ${conclui} AND resultado='SUCESSO' AND json_extract(detalhe_json,'$.sha256_confere')=0 AND json_extract(detalhe_json,'$.repeticao')=0) conclusoes_com_hash_divergente,
 (SELECT count(*) FROM aud_alteracoes WHERE tabela='doc_documentos' AND registro_id=${d} AND campo='estado' AND valor_anterior='AGUARDANDO_TRANSFERENCIA' AND valor_novo='FALHA_TRANSFERENCIA' AND valor_omitido=0) mudancas_para_falha,
 (SELECT count(*) FROM ace_admissoes WHERE id=${q(p.admissao)} AND pessoa_id=${pessoa} AND identidade_id IS NOT NULL AND consumida_em IS NOT NULL AND revogada_em IS NULL) admissoes_consumidas,
 (SELECT count(*) FROM ace_atribuicoes WHERE pessoa_id=${pessoa}) perfis_atribuidos,
 (SELECT count(*) FROM ace_sessoes WHERE identidade_id=(SELECT identidade_id FROM ace_admissoes WHERE id=${q(p.admissao)}) AND encerrada_em IS NULL AND expira_em>strftime('%Y-%m-%dT%H:%M:%fZ','now')) sessoes_ativas`;
}
export const ESPERADO=Object.freeze({documentos:1,documento_do_plano:1,hash_tamanho_declarados_conferem:1,sem_arquivo_drive_registrado:1,bilhetes:1,tentativas:1,bilhete_concluido_no_prazo:1,eventos_emissao:1,janela_auditavel_h53:1,h53_recusas_na_janela:1,h53_recusas_sem_entidade:1,eventos_uso_total_h55:1,h55_usos_abriram_transferencia:1,h55_usos_apos_conclusao:0,eventos_conclusao:1,conclusoes_com_hash_divergente:1,mudancas_para_falha:1,admissoes_consumidas:1,perfis_atribuidos:0,sessoes_ativas:0});
export function avaliarFecho(r){
 if(!r||Object.keys(ESPERADO).some(k=>r[k]!==null&&(!Number.isSafeInteger(r[k])||r[k]<0))||![null,'AGUARDANDO_TRANSFERENCIA','NO_DRIVE','FALHA_TRANSFERENCIA','INDISPONIVEL'].includes(r.documento_estado))throw Error('FECHO_REMOTO_INVALIDO');
 return r.documento_estado==='FALHA_TRANSFERENCIA'&&Object.entries(ESPERADO).every(([k,v])=>r[k]===v)?'OK':'DIVERGENTE';
}
