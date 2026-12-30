-- GERADO por gerar_protecoes.py — não editar à mão.
-- Tabelas: 76; append-only: 12; com versão: 28.

CREATE TRIGGER trg_sys_modulo_sem_delete BEFORE DELETE ON sys_modulo BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_sys_parametro_sem_delete BEFORE DELETE ON sys_parametro BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_sys_parametro_versao BEFORE UPDATE ON sys_parametro WHEN NEW.versao IS NOT OLD.versao + 1 BEGIN SELECT RAISE(ABORT, 'VERSAO_NAO_INCREMENTADA'); END;
CREATE TRIGGER trg_sys_recurso_externo_sem_delete BEFORE DELETE ON sys_recurso_externo BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_sys_recurso_externo_versao BEFORE UPDATE ON sys_recurso_externo WHEN NEW.versao IS NOT OLD.versao + 1 BEGIN SELECT RAISE(ABORT, 'VERSAO_NAO_INCREMENTADA'); END;
CREATE TRIGGER trg_org_unidade_sem_delete BEFORE DELETE ON org_unidade BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_org_unidade_versao BEFORE UPDATE ON org_unidade WHEN NEW.versao IS NOT OLD.versao + 1 BEGIN SELECT RAISE(ABORT, 'VERSAO_NAO_INCREMENTADA'); END;
CREATE TRIGGER trg_org_contato_sem_delete BEFORE DELETE ON org_contato BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_pes_pessoa_sem_delete BEFORE DELETE ON pes_pessoa BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_pes_pessoa_versao BEFORE UPDATE ON pes_pessoa WHEN NEW.versao IS NOT OLD.versao + 1 BEGIN SELECT RAISE(ABORT, 'VERSAO_NAO_INCREMENTADA'); END;
CREATE TRIGGER trg_pes_identificador_sem_delete BEFORE DELETE ON pes_identificador BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_aca_semestre_sem_delete BEFORE DELETE ON aca_semestre BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_aca_curso_sem_delete BEFORE DELETE ON aca_curso BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_aca_habilitacao_sem_delete BEFORE DELETE ON aca_habilitacao BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_aca_importacao_sem_delete BEFORE DELETE ON aca_importacao BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_aca_importacao_versao BEFORE UPDATE ON aca_importacao WHEN NEW.versao IS NOT OLD.versao + 1 BEGIN SELECT RAISE(ABORT, 'VERSAO_NAO_INCREMENTADA'); END;
CREATE TRIGGER trg_aca_importacao_alteracao_sem_update BEFORE UPDATE ON aca_importacao_alteracao BEGIN SELECT RAISE(ABORT, 'APPEND_ONLY'); END;
CREATE TRIGGER trg_aca_importacao_alteracao_sem_delete BEFORE DELETE ON aca_importacao_alteracao BEGIN SELECT RAISE(ABORT, 'APPEND_ONLY'); END;
CREATE TRIGGER trg_aca_curriculo_sem_delete BEFORE DELETE ON aca_curriculo BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_aca_curriculo_versao BEFORE UPDATE ON aca_curriculo WHEN NEW.versao IS NOT OLD.versao + 1 BEGIN SELECT RAISE(ABORT, 'VERSAO_NAO_INCREMENTADA'); END;
CREATE TRIGGER trg_aca_disciplina_sem_delete BEFORE DELETE ON aca_disciplina BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_aca_disciplina_versao BEFORE UPDATE ON aca_disciplina WHEN NEW.versao IS NOT OLD.versao + 1 BEGIN SELECT RAISE(ABORT, 'VERSAO_NAO_INCREMENTADA'); END;
CREATE TRIGGER trg_aca_disciplina_codigo_sem_delete BEFORE DELETE ON aca_disciplina_codigo BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_aca_ajuste_manual_sem_delete BEFORE DELETE ON aca_ajuste_manual BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_pes_vinculo_sem_delete BEFORE DELETE ON pes_vinculo BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_pes_vinculo_versao BEFORE UPDATE ON pes_vinculo WHEN NEW.versao IS NOT OLD.versao + 1 BEGIN SELECT RAISE(ABORT, 'VERSAO_NAO_INCREMENTADA'); END;
CREATE TRIGGER trg_ace_papel_sem_delete BEFORE DELETE ON ace_papel BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_ace_permissao_sem_delete BEFORE DELETE ON ace_permissao BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_ace_papel_permissao_sem_delete BEFORE DELETE ON ace_papel_permissao BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_ace_atribuicao_sem_delete BEFORE DELETE ON ace_atribuicao BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_ace_atribuicao_versao BEFORE UPDATE ON ace_atribuicao WHEN NEW.versao IS NOT OLD.versao + 1 BEGIN SELECT RAISE(ABORT, 'VERSAO_NAO_INCREMENTADA'); END;
CREATE TRIGGER trg_ace_sessao_sem_delete BEFORE DELETE ON ace_sessao BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_reg_ruleset_sem_delete BEFORE DELETE ON reg_ruleset BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_reg_ruleset_versao BEFORE UPDATE ON reg_ruleset WHEN NEW.versao IS NOT OLD.versao + 1 BEGIN SELECT RAISE(ABORT, 'VERSAO_NAO_INCREMENTADA'); END;
CREATE TRIGGER trg_reg_analise_historico_sem_update BEFORE UPDATE ON reg_analise_historico BEGIN SELECT RAISE(ABORT, 'APPEND_ONLY'); END;
CREATE TRIGGER trg_reg_analise_historico_sem_delete BEFORE DELETE ON reg_analise_historico BEGIN SELECT RAISE(ABORT, 'APPEND_ONLY'); END;
CREATE TRIGGER trg_sol_tipo_sem_delete BEFORE DELETE ON sol_tipo BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_sol_tipo_versao BEFORE UPDATE ON sol_tipo WHEN NEW.versao IS NOT OLD.versao + 1 BEGIN SELECT RAISE(ABORT, 'VERSAO_NAO_INCREMENTADA'); END;
CREATE TRIGGER trg_sol_estado_sem_delete BEFORE DELETE ON sol_estado BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_sol_transicao_sem_delete BEFORE DELETE ON sol_transicao BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_per_janela_sem_delete BEFORE DELETE ON per_janela BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_per_janela_versao BEFORE UPDATE ON per_janela WHEN NEW.versao IS NOT OLD.versao + 1 BEGIN SELECT RAISE(ABORT, 'VERSAO_NAO_INCREMENTADA'); END;
CREATE TRIGGER trg_sol_protocolo_seq_sem_delete BEFORE DELETE ON sol_protocolo_seq BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_sol_solicitacao_sem_delete BEFORE DELETE ON sol_solicitacao BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_sol_solicitacao_versao BEFORE UPDATE ON sol_solicitacao WHEN NEW.versao IS NOT OLD.versao + 1 BEGIN SELECT RAISE(ABORT, 'VERSAO_NAO_INCREMENTADA'); END;
CREATE TRIGGER trg_sol_historico_estado_sem_update BEFORE UPDATE ON sol_historico_estado BEGIN SELECT RAISE(ABORT, 'APPEND_ONLY'); END;
CREATE TRIGGER trg_sol_historico_estado_sem_delete BEFORE DELETE ON sol_historico_estado BEGIN SELECT RAISE(ABORT, 'APPEND_ONLY'); END;
CREATE TRIGGER trg_sol_versao_sem_update BEFORE UPDATE ON sol_versao BEGIN SELECT RAISE(ABORT, 'APPEND_ONLY'); END;
CREATE TRIGGER trg_sol_versao_sem_delete BEFORE DELETE ON sol_versao BEGIN SELECT RAISE(ABORT, 'APPEND_ONLY'); END;
CREATE TRIGGER trg_sol_item_disciplina_sem_update BEFORE UPDATE ON sol_item_disciplina BEGIN SELECT RAISE(ABORT, 'APPEND_ONLY'); END;
CREATE TRIGGER trg_sol_item_disciplina_sem_delete BEFORE DELETE ON sol_item_disciplina BEGIN SELECT RAISE(ABORT, 'APPEND_ONLY'); END;
CREATE TRIGGER trg_sol_comentario_sem_update BEFORE UPDATE ON sol_comentario BEGIN SELECT RAISE(ABORT, 'APPEND_ONLY'); END;
CREATE TRIGGER trg_sol_comentario_sem_delete BEFORE DELETE ON sol_comentario BEGIN SELECT RAISE(ABORT, 'APPEND_ONLY'); END;
CREATE TRIGGER trg_sol_det_trancamento_parcial_sem_delete BEFORE DELETE ON sol_det_trancamento_parcial BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_sol_det_trancamento_total_sem_delete BEFORE DELETE ON sol_det_trancamento_total BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_sol_det_exclusao_sem_delete BEFORE DELETE ON sol_det_exclusao BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_sol_det_colacao_sem_delete BEFORE DELETE ON sol_det_colacao BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_sol_det_colacao_versao BEFORE UPDATE ON sol_det_colacao WHEN NEW.versao IS NOT OLD.versao + 1 BEGIN SELECT RAISE(ABORT, 'VERSAO_NAO_INCREMENTADA'); END;
CREATE TRIGGER trg_doc_tipo_sem_delete BEFORE DELETE ON doc_tipo BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_doc_arquivo_sem_delete BEFORE DELETE ON doc_arquivo BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_doc_arquivo_versao BEFORE UPDATE ON doc_arquivo WHEN NEW.versao IS NOT OLD.versao + 1 BEGIN SELECT RAISE(ABORT, 'VERSAO_NAO_INCREMENTADA'); END;
CREATE TRIGGER trg_doc_vinculo_sem_delete BEFORE DELETE ON doc_vinculo BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_doc_modelo_sem_delete BEFORE DELETE ON doc_modelo BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_doc_gerado_sem_delete BEFORE DELETE ON doc_gerado BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_doc_gerado_versao BEFORE UPDATE ON doc_gerado WHEN NEW.versao IS NOT OLD.versao + 1 BEGIN SELECT RAISE(ABORT, 'VERSAO_NAO_INCREMENTADA'); END;
CREATE TRIGGER trg_col_colacao_sem_delete BEFORE DELETE ON col_colacao BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_col_colacao_versao BEFORE UPDATE ON col_colacao WHEN NEW.versao IS NOT OLD.versao + 1 BEGIN SELECT RAISE(ABORT, 'VERSAO_NAO_INCREMENTADA'); END;
CREATE TRIGGER trg_col_transicao_sem_delete BEFORE DELETE ON col_transicao BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_col_processo_sem_delete BEFORE DELETE ON col_processo BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_col_processo_versao BEFORE UPDATE ON col_processo WHEN NEW.versao IS NOT OLD.versao + 1 BEGIN SELECT RAISE(ABORT, 'VERSAO_NAO_INCREMENTADA'); END;
CREATE TRIGGER trg_col_historico_etapa_sem_update BEFORE UPDATE ON col_historico_etapa BEGIN SELECT RAISE(ABORT, 'APPEND_ONLY'); END;
CREATE TRIGGER trg_col_historico_etapa_sem_delete BEFORE DELETE ON col_historico_etapa BEGIN SELECT RAISE(ABORT, 'APPEND_ONLY'); END;
CREATE TRIGGER trg_col_processo_habilitacao_sem_delete BEFORE DELETE ON col_processo_habilitacao BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_col_processo_habilitacao_versao BEFORE UPDATE ON col_processo_habilitacao WHEN NEW.versao IS NOT OLD.versao + 1 BEGIN SELECT RAISE(ABORT, 'VERSAO_NAO_INCREMENTADA'); END;
CREATE TRIGGER trg_col_decisao_cadastro_sem_update BEFORE UPDATE ON col_decisao_cadastro BEGIN SELECT RAISE(ABORT, 'APPEND_ONLY'); END;
CREATE TRIGGER trg_col_decisao_cadastro_sem_delete BEFORE DELETE ON col_decisao_cadastro BEGIN SELECT RAISE(ABORT, 'APPEND_ONLY'); END;
CREATE TRIGGER trg_col_encaminhamento_sem_delete BEFORE DELETE ON col_encaminhamento BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_col_encaminhamento_versao BEFORE UPDATE ON col_encaminhamento WHEN NEW.versao IS NOT OLD.versao + 1 BEGIN SELECT RAISE(ABORT, 'VERSAO_NAO_INCREMENTADA'); END;
CREATE TRIGGER trg_grd_grade_sem_delete BEFORE DELETE ON grd_grade BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_grd_grade_versao BEFORE UPDATE ON grd_grade WHEN NEW.versao IS NOT OLD.versao + 1 BEGIN SELECT RAISE(ABORT, 'VERSAO_NAO_INCREMENTADA'); END;
CREATE TRIGGER trg_grd_oferta_sem_delete BEFORE DELETE ON grd_oferta BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_grd_oferta_versao BEFORE UPDATE ON grd_oferta WHEN NEW.versao IS NOT OLD.versao + 1 BEGIN SELECT RAISE(ABORT, 'VERSAO_NAO_INCREMENTADA'); END;
CREATE TRIGGER trg_grd_submissao_sem_delete BEFORE DELETE ON grd_submissao BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_grd_submissao_versao BEFORE UPDATE ON grd_submissao WHEN NEW.versao IS NOT OLD.versao + 1 BEGIN SELECT RAISE(ABORT, 'VERSAO_NAO_INCREMENTADA'); END;
CREATE TRIGGER trg_aud_dicionario_evento_sem_delete BEFORE DELETE ON aud_dicionario_evento BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_aud_evento_sem_update BEFORE UPDATE ON aud_evento BEGIN SELECT RAISE(ABORT, 'APPEND_ONLY'); END;
CREATE TRIGGER trg_aud_evento_sem_delete BEFORE DELETE ON aud_evento BEGIN SELECT RAISE(ABORT, 'APPEND_ONLY'); END;
CREATE TRIGGER trg_aud_alteracao_sem_update BEFORE UPDATE ON aud_alteracao BEGIN SELECT RAISE(ABORT, 'APPEND_ONLY'); END;
CREATE TRIGGER trg_aud_alteracao_sem_delete BEFORE DELETE ON aud_alteracao BEGIN SELECT RAISE(ABORT, 'APPEND_ONLY'); END;
CREATE TRIGGER trg_aud_selo_sem_update BEFORE UPDATE ON aud_selo BEGIN SELECT RAISE(ABORT, 'APPEND_ONLY'); END;
CREATE TRIGGER trg_aud_selo_sem_delete BEFORE DELETE ON aud_selo BEGIN SELECT RAISE(ABORT, 'APPEND_ONLY'); END;
CREATE TRIGGER trg_int_job_sem_delete BEFORE DELETE ON int_job BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_int_job_versao BEFORE UPDATE ON int_job WHEN NEW.versao IS NOT OLD.versao + 1 BEGIN SELECT RAISE(ABORT, 'VERSAO_NAO_INCREMENTADA'); END;
CREATE TRIGGER trg_int_tentativa_sem_delete BEFORE DELETE ON int_tentativa BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_int_reconciliacao_sem_delete BEFORE DELETE ON int_reconciliacao BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_int_divergencia_sem_delete BEFORE DELETE ON int_divergencia BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_int_divergencia_versao BEFORE UPDATE ON int_divergencia WHEN NEW.versao IS NOT OLD.versao + 1 BEGIN SELECT RAISE(ABORT, 'VERSAO_NAO_INCREMENTADA'); END;
CREATE TRIGGER trg_ntf_modelo_sem_delete BEFORE DELETE ON ntf_modelo BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_ntf_mensagem_sem_delete BEFORE DELETE ON ntf_mensagem BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_ntf_mensagem_versao BEFORE UPDATE ON ntf_mensagem WHEN NEW.versao IS NOT OLD.versao + 1 BEGIN SELECT RAISE(ABORT, 'VERSAO_NAO_INCREMENTADA'); END;
CREATE TRIGGER trg_mig_lote_sem_delete BEFORE DELETE ON mig_lote BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_mig_lote_versao BEFORE UPDATE ON mig_lote WHEN NEW.versao IS NOT OLD.versao + 1 BEGIN SELECT RAISE(ABORT, 'VERSAO_NAO_INCREMENTADA'); END;
CREATE TRIGGER trg_mig_linha_origem_sem_update BEFORE UPDATE ON mig_linha_origem BEGIN SELECT RAISE(ABORT, 'APPEND_ONLY'); END;
CREATE TRIGGER trg_mig_linha_origem_sem_delete BEFORE DELETE ON mig_linha_origem BEGIN SELECT RAISE(ABORT, 'APPEND_ONLY'); END;
CREATE TRIGGER trg_mig_divergencia_sem_delete BEFORE DELETE ON mig_divergencia BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
CREATE TRIGGER trg_mig_divergencia_versao BEFORE UPDATE ON mig_divergencia WHEN NEW.versao IS NOT OLD.versao + 1 BEGIN SELECT RAISE(ABORT, 'VERSAO_NAO_INCREMENTADA'); END;
CREATE TRIGGER trg_mig_mapa_valor_sem_delete BEFORE DELETE ON mig_mapa_valor BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;

-- pes_identificador: tipo/valor/pessoa imutáveis; encerramento uma única vez
CREATE TRIGGER trg_pes_identificador_imutavel BEFORE UPDATE ON pes_identificador
WHEN NEW.tipo IS NOT OLD.tipo OR NEW.valor_normalizado IS NOT OLD.valor_normalizado OR NEW.pessoa_id IS NOT OLD.pessoa_id
  OR NEW.valido_desde IS NOT OLD.valido_desde OR (OLD.valido_ate IS NOT NULL AND NEW.valido_ate IS NOT OLD.valido_ate)
BEGIN SELECT RAISE(ABORT, 'CAMPO_IMUTAVEL'); END;
-- int_tentativa: só fecha uma vez
CREATE TRIGGER trg_int_tentativa_fecha_uma_vez BEFORE UPDATE ON int_tentativa
WHEN OLD.terminado_em IS NOT NULL OR NEW.job_id IS NOT OLD.job_id OR NEW.numero IS NOT OLD.numero
BEGIN SELECT RAISE(ABORT, 'APPEND_ONLY'); END;
-- aud_dicionario_evento: código e categoria nunca mudam (AUD-04)
CREATE TRIGGER trg_aud_dicionario_imutavel BEFORE UPDATE ON aud_dicionario_evento
WHEN NEW.codigo IS NOT OLD.codigo OR NEW.categoria IS NOT OLD.categoria
BEGIN SELECT RAISE(ABORT, 'CAMPO_IMUTAVEL'); END;
-- grd_oferta_docente: imutável após publicação
CREATE TRIGGER trg_grd_oferta_docente_imutavel_i BEFORE INSERT ON grd_oferta_docente
WHEN (SELECT g.situacao FROM grd_oferta o JOIN grd_grade g ON g.id = o.grade_id WHERE o.id = NEW.oferta_id) IN ('PUBLICADA','ENCERRADA')
BEGIN SELECT RAISE(ABORT, 'GRADE_IMUTAVEL'); END;
CREATE TRIGGER trg_grd_oferta_docente_imutavel_d BEFORE DELETE ON grd_oferta_docente
WHEN (SELECT g.situacao FROM grd_oferta o JOIN grd_grade g ON g.id = o.grade_id WHERE o.id = OLD.oferta_id) IN ('PUBLICADA','ENCERRADA')
BEGIN SELECT RAISE(ABORT, 'GRADE_IMUTAVEL'); END;
-- sol_habilitacao_pedida: só enquanto a solicitação está no estado inicial
CREATE TRIGGER trg_sol_habilitacao_pedida_d BEFORE DELETE ON sol_habilitacao_pedida
WHEN (SELECT s.estado_codigo FROM sol_solicitacao s WHERE s.id = OLD.solicitacao_id) IS NOT
     (SELECT t.estado_inicial FROM sol_solicitacao s JOIN sol_tipo t ON t.codigo = s.tipo_codigo WHERE s.id = OLD.solicitacao_id)
BEGIN SELECT RAISE(ABORT, 'EXCLUSAO_FISICA_PROIBIDA'); END;
