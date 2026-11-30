-- =====================================================================
-- Indeferimento do trancamento total, com o motivo enviado ao aluno.
-- Migration: migrations/0051_trt_indeferimento.sql
-- Natureza: DADOS_REFERENCIA · Pacote: P4 · ADR: ADR-B007 · Regras: TRT-R02, TRT-R10
-- Registro: Acrescenta o estado Indeferido e a operação de indeferir com motivo; não altera pedidos nem permissões de pessoas.
-- =====================================================================

INSERT INTO sol_estados (tipo_codigo, codigo, rotulo, rotulo_publico, classe, requer_acao_equipe, inicial, ordem, descricao, ativo) VALUES
  ('TRT', 'INDEFERIDO', 'Indeferido', 'Indeferido', 'ENCERRADA', 0, 0, 3, 'Indeferido pela equipe; o motivo vai ao aluno por e-mail na mesma transação (TRT-R10). Pode ser reaberto (TRT-R02).', 1);

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('TRT.PEDIDO.INDEFERIR', 'trt', 'ALTERACAO', 'PERFIL', 'ALTA', 0, 'Indefere o pedido pendente conferindo a versão; o motivo, obrigatório, vai ao aluno por e-mail na mesma transação (TRT-R10).', '0.2.0', 1);

INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT modulo_codigo, codigo, 'TRT.PEDIDO.INDEFERIR' FROM ace_perfis WHERE modulo_codigo = 'trt' AND codigo IN ('ADMINISTRADOR', 'PORTAL_GERENCIADO');
