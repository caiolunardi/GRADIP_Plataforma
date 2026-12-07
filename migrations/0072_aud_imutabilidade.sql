-- =====================================================================
-- MIGRATION 0072_aud_imutabilidade.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/72_aud_imutabilidade.sql (sha256 afc37cf4dbde727a235798c3b06fa76f260f890de056c3dd01b9059b78c0d3ec).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

-- Até aqui só a trilha (aud_*) e as entregas e avais da grade (gh_entregas,
-- gh_avais) tinham gatilhos; os outros registros declarados "só inserção"
-- dependiam de o Worker ser o único escritor. O Worker não altera nem apaga
-- nenhuma destas tabelas; os gatilhos passam a recusar também um engano de
-- outro escritor (console do D1, script de operação).
CREATE TRIGGER col_versoes_sem_alteracao BEFORE UPDATE ON col_versoes BEGIN SELECT RAISE(ABORT, 'col_versoes aceita só inclusão'); END;
CREATE TRIGGER col_versoes_sem_exclusao BEFORE DELETE ON col_versoes BEGIN SELECT RAISE(ABORT, 'col_versoes aceita só inclusão'); END;
CREATE TRIGGER col_versao_habilitacoes_sem_alteracao BEFORE UPDATE ON col_versao_habilitacoes BEGIN SELECT RAISE(ABORT, 'col_versao_habilitacoes aceita só inclusão'); END;
CREATE TRIGGER col_versao_habilitacoes_sem_exclusao BEFORE DELETE ON col_versao_habilitacoes BEGIN SELECT RAISE(ABORT, 'col_versao_habilitacoes aceita só inclusão'); END;
CREATE TRIGGER col_documentos_sem_alteracao BEFORE UPDATE ON col_documentos BEGIN SELECT RAISE(ABORT, 'col_documentos aceita só inclusão'); END;
CREATE TRIGGER col_documentos_sem_exclusao BEFORE DELETE ON col_documentos BEGIN SELECT RAISE(ABORT, 'col_documentos aceita só inclusão'); END;
CREATE TRIGGER dip_encaminhamentos_sem_alteracao BEFORE UPDATE ON dip_encaminhamentos BEGIN SELECT RAISE(ABORT, 'dip_encaminhamentos aceita só inclusão'); END;
CREATE TRIGGER dip_encaminhamentos_sem_exclusao BEFORE DELETE ON dip_encaminhamentos BEGIN SELECT RAISE(ABORT, 'dip_encaminhamentos aceita só inclusão'); END;
CREATE TRIGGER dip_comunicacoes_sem_alteracao BEFORE UPDATE ON dip_comunicacoes BEGIN SELECT RAISE(ABORT, 'dip_comunicacoes aceita só inclusão'); END;
CREATE TRIGGER dip_comunicacoes_sem_exclusao BEFORE DELETE ON dip_comunicacoes BEGIN SELECT RAISE(ABORT, 'dip_comunicacoes aceita só inclusão'); END;
CREATE TRIGGER dip_notas_sem_alteracao BEFORE UPDATE ON dip_notas BEGIN SELECT RAISE(ABORT, 'dip_notas aceita só inclusão'); END;
CREATE TRIGGER dip_notas_sem_exclusao BEFORE DELETE ON dip_notas BEGIN SELECT RAISE(ABORT, 'dip_notas aceita só inclusão'); END;
CREATE TRIGGER rc_revisoes_sem_alteracao BEFORE UPDATE ON rc_revisoes BEGIN SELECT RAISE(ABORT, 'rc_revisoes aceita só inclusão'); END;
CREATE TRIGGER rc_revisoes_sem_exclusao BEFORE DELETE ON rc_revisoes BEGIN SELECT RAISE(ABORT, 'rc_revisoes aceita só inclusão'); END;
CREATE TRIGGER ec_cargas_sem_alteracao BEFORE UPDATE ON ec_cargas BEGIN SELECT RAISE(ABORT, 'ec_cargas aceita só inclusão'); END;
CREATE TRIGGER ec_cargas_sem_exclusao BEFORE DELETE ON ec_cargas BEGIN SELECT RAISE(ABORT, 'ec_cargas aceita só inclusão'); END;
CREATE TRIGGER ec_historico_sem_alteracao BEFORE UPDATE ON ec_historico BEGIN SELECT RAISE(ABORT, 'ec_historico aceita só inclusão'); END;
CREATE TRIGGER ec_historico_sem_exclusao BEFORE DELETE ON ec_historico BEGIN SELECT RAISE(ABORT, 'ec_historico aceita só inclusão'); END;
CREATE TRIGGER ec_importacoes_sem_alteracao BEFORE UPDATE ON ec_importacoes BEGIN SELECT RAISE(ABORT, 'ec_importacoes aceita só inclusão'); END;
CREATE TRIGGER ec_importacoes_sem_exclusao BEFORE DELETE ON ec_importacoes BEGIN SELECT RAISE(ABORT, 'ec_importacoes aceita só inclusão'); END;
CREATE TRIGGER ec_importacao_curriculos_sem_alteracao BEFORE UPDATE ON ec_importacao_curriculos BEGIN SELECT RAISE(ABORT, 'ec_importacao_curriculos aceita só inclusão'); END;
CREATE TRIGGER ec_importacao_curriculos_sem_exclusao BEFORE DELETE ON ec_importacao_curriculos BEGIN SELECT RAISE(ABORT, 'ec_importacao_curriculos aceita só inclusão'); END;
CREATE TRIGGER ec_alteracoes_importacao_sem_alteracao BEFORE UPDATE ON ec_alteracoes_importacao BEGIN SELECT RAISE(ABORT, 'ec_alteracoes_importacao aceita só inclusão'); END;
CREATE TRIGGER ec_alteracoes_importacao_sem_exclusao BEFORE DELETE ON ec_alteracoes_importacao BEGIN SELECT RAISE(ABORT, 'ec_alteracoes_importacao aceita só inclusão'); END;
CREATE TRIGGER ec_importacao_partes_sem_alteracao BEFORE UPDATE ON ec_importacao_partes BEGIN SELECT RAISE(ABORT, 'ec_importacao_partes aceita só inclusão'); END;
CREATE TRIGGER ec_importacao_partes_sem_exclusao BEFORE DELETE ON ec_importacao_partes BEGIN SELECT RAISE(ABORT, 'ec_importacao_partes aceita só inclusão'); END;

-- Só contra alteração: a importação de pessoas do operador (sqlLimpeza em
-- laboratorio/pessoas-reais/importacao.mjs) apaga os pedidos de TRT de teste
-- da conta mestre e das personas fictícias com os eventos, notas e decisões.
CREATE TRIGGER sol_eventos_sem_alteracao BEFORE UPDATE ON sol_eventos BEGIN SELECT RAISE(ABORT, 'sol_eventos aceita só inclusão'); END;
CREATE TRIGGER sol_notas_sem_alteracao BEFORE UPDATE ON sol_notas BEGIN SELECT RAISE(ABORT, 'sol_notas aceita só inclusão'); END;
CREATE TRIGGER sol_decisoes_identificacao_sem_alteracao BEFORE UPDATE ON sol_decisoes_identificacao BEGIN SELECT RAISE(ABORT, 'sol_decisoes_identificacao aceita só inclusão'); END;
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0072_aud_imutabilidade.sql', 'aud', 'EXPANSAO', 0, 'Gatilhos contra alteração e exclusão nas versões e documentos da Colação, nos encaminhamentos, comunicações e notas de Diplomas, nas revisões de regras e no livro da Estrutura Curricular; contra alteração nos eventos, notas e decisões de identificação dos pedidos. Nenhuma tabela ou dado muda.', 'ADR-B007', 'Pedido do Caio em 07/12/2026 ("pode corrigir esses pontos"), sobre o informativo I-1 da auditoria de segurança e do banco.', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), '2e4633ec618c62134b9fa5786a1f525498616195ef5136e8365ba3095cd6524a');
