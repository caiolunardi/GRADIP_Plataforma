// Fecho H-51/H-52: somente SELECT; nenhum ID privado vai ao resultado.
export const SHA='5c8376cb7e91fdb9c7008b9771c09eafba9c30a4';
export const PDF_SHA256='068ba101abc11eb168bead895b5b6d93b8766dc389281f2485b5c79dbc814118';
export const PDF_BYTES=709;
const UUID=/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const q=s=>`'${s}'`;
export function validarPlano(p){
 if(!p||!['pessoa','admissao','documento','bilhete','execucao'].every(k=>UUID.test(p[k]??''))||new Set(['pessoa','admissao','documento','bilhete','execucao'].map(k=>p[k])).size!==5)throw Error('PLANO_DE_ENVIO_INVALIDO');
 return p;
}
export function consultaFecho(p){
 validarPlano(p);const d=q(p.documento),b=q(p.bilhete),pessoa=q(p.pessoa),nome=q('GRADIP - Ensaio Gmail P3 - '+p.documento.slice(0,8)+'.pdf');
 const doc=`FROM doc_documentos WHERE id=${d}`;
 const bil=`FROM doc_bilhetes WHERE id=${b} AND documento_id=${d}`;
 const usa=`FROM aud_eventos WHERE entidade_tabela='doc_bilhetes' AND entidade_id=${b} AND operacao_codigo='DOC.BILHETE.USAR' AND canal='ADAPTADOR' AND resultado='SUCESSO'`;
 const conclui=`FROM aud_eventos WHERE entidade_tabela='doc_documentos' AND entidade_id=${d} AND operacao_codigo='DOC.BILHETE.CONCLUIR' AND canal='ADAPTADOR' AND resultado='SUCESSO'`;
 return `SELECT
 (SELECT count(*) ${doc}) documentos,
 (SELECT estado ${doc}) documento_estado,
 (SELECT count(*) ${doc} AND pessoa_id=${pessoa} AND tipo_codigo='RG' AND origem='ENVIO_TITULAR' AND formato='PDF' AND nome_arquivo=${nome}) documento_do_plano,
 (SELECT count(*) FROM doc_documentos WHERE nome_arquivo=${nome}) documentos_com_mesmo_nome,
 (SELECT count(*) ${doc} AND tamanho_bytes=${PDF_BYTES} AND sha256='${PDF_SHA256}') hash_tamanho_conferem,
 (SELECT count(*) ${doc} AND drive_arquivo_id IS NOT NULL AND transferido_em IS NOT NULL AND armazenamento_temporario_ref IS NULL) transferencia_registrada,
 (SELECT count(*) ${bil}) bilhetes,
 (SELECT tentativas ${bil}) tentativas,
 (SELECT count(*) ${bil} AND usado_em IS NOT NULL AND concluido_em IS NOT NULL AND transferencia_id IS NOT NULL AND transferencia_ate IS NOT NULL AND emitido_em<=usado_em AND usado_em<=concluido_em AND concluido_em<expira_em AND concluido_em<transferencia_ate) bilhete_concluido_no_prazo,
 (SELECT count(*) FROM aud_eventos WHERE execucao_id=${q(p.execucao)} AND operacao_codigo='DOC.BILHETE.EMITIR' AND canal='API' AND resultado='SUCESSO' AND entidade_tabela='doc_documentos' AND entidade_id=${d} AND ator_pessoa_id=${pessoa}) eventos_emissao,
 (SELECT count(*) ${usa}) eventos_apresentacao,
 (SELECT count(*) ${usa} AND json_extract(detalhe_json,'$.concluido')=0) apresentacoes_abriram_transferencia,
 (SELECT count(*) ${usa} AND json_extract(detalhe_json,'$.concluido')=1) apresentacoes_ja_concluidas,
 (SELECT count(*) ${conclui}) eventos_conclusao,
 (SELECT count(*) ${conclui} AND json_extract(detalhe_json,'$.sha256_confere')=1 AND json_extract(detalhe_json,'$.repeticao')=0) conclusoes_com_hash_conferido,
 (SELECT count(*) FROM aud_alteracoes WHERE tabela='doc_documentos' AND registro_id=${d} AND campo='estado' AND valor_anterior='AGUARDANDO_TRANSFERENCIA' AND valor_novo='NO_DRIVE' AND valor_omitido=0) mudancas_para_no_drive,
 (SELECT count(*) FROM ace_admissoes WHERE id=${q(p.admissao)} AND pessoa_id=${pessoa} AND unidade_id IS NULL AND identidade_id IS NOT NULL AND consumida_em IS NOT NULL AND revogada_em IS NULL) admissoes_consumidas,
 (SELECT count(*) FROM ace_atribuicoes WHERE pessoa_id=${pessoa}) perfis_atribuidos,
 (SELECT count(*) FROM ace_sessoes WHERE identidade_id=(SELECT identidade_id FROM ace_admissoes WHERE id=${q(p.admissao)}) AND encerrada_em IS NULL AND expira_em>strftime('%Y-%m-%dT%H:%M:%fZ','now')) sessoes_ativas`;
}
export const ESPERADO=Object.freeze({documentos:1,documento_do_plano:1,documentos_com_mesmo_nome:1,hash_tamanho_conferem:1,transferencia_registrada:1,bilhetes:1,tentativas:1,bilhete_concluido_no_prazo:1,eventos_emissao:1,eventos_apresentacao:2,apresentacoes_abriram_transferencia:1,apresentacoes_ja_concluidas:1,eventos_conclusao:1,conclusoes_com_hash_conferido:1,mudancas_para_no_drive:1,admissoes_consumidas:1,perfis_atribuidos:0,sessoes_ativas:0});
export function avaliarFecho(r){
 if(!r||Object.keys(ESPERADO).some(k=>r[k]!==null&&(!Number.isSafeInteger(r[k])||r[k]<0))||![null,'AGUARDANDO_TRANSFERENCIA','NO_DRIVE','FALHA_TRANSFERENCIA','INDISPONIVEL'].includes(r.documento_estado))throw Error('FECHO_REMOTO_INVALIDO');
 return r.documento_estado==='NO_DRIVE'&&Object.entries(ESPERADO).every(([k,v])=>r[k]===v)?'OK':'DIVERGENTE';
}
