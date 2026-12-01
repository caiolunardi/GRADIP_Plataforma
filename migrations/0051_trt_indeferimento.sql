-- =====================================================================
-- MIGRATION 0051_trt_indeferimento.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/51_trt_indeferimento.sql (sha256 b0d39dbfc4a9bfe8e465f60391c68c1817f5590c98c6f6310a73f32603df824a).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

INSERT INTO sol_estados (tipo_codigo, codigo, rotulo, rotulo_publico, classe, requer_acao_equipe, inicial, ordem, descricao, ativo) VALUES
  ('TRT', 'INDEFERIDO', 'Indeferido', 'Indeferido', 'ENCERRADA', 0, 0, 3, 'Indeferido pela equipe; o motivo vai ao aluno por e-mail na mesma transação (TRT-R10). Pode ser reaberto (TRT-R02).', 1);

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('TRT.PEDIDO.INDEFERIR', 'trt', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Indefere o pedido pendente conferindo a versão; o motivo, obrigatório, vai ao aluno por e-mail na mesma transação (TRT-R10).', '0.2.0', 1);

INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT modulo_codigo, codigo, 'TRT.PEDIDO.INDEFERIR' FROM ace_perfis WHERE modulo_codigo = 'trt' AND codigo IN ('ADMINISTRADOR', 'PORTAL_GERENCIADO');
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0051_trt_indeferimento.sql', 'trt', 'DADOS_REFERENCIA', 0, 'Acrescenta o estado Indeferido e a operação de indeferir com motivo; não altera pedidos nem permissões de pessoas.', 'ADR-B007', 'TRT-R02, TRT-R10', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'acde2bbb6731235acfb606af1caf3db89a7b7ebb1960a2533b02dafa29fbc4e7');
