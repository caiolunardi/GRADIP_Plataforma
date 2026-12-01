-- =====================================================================
-- Gerenciador de Pessoas: exportação da lista filtrada (B3).
-- Migration: migrations/0054_pes_exportacao.sql
-- Natureza: DADOS_REFERENCIA · Pacote: P4 · ADR: ADR-B007 · Regras: PES-R09
-- Registro: Acrescenta a operação de exportar a lista inteira de pessoas com os filtros da tela; não altera cadastros nem permissões de pessoas.
-- =====================================================================

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('PES.PESSOAS.EXPORTAR', 'pes', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Devolve a lista inteira (até 5.000 pessoas) com os mesmos filtros da tela, inclusive ano e semestre de ingresso, consultados no servidor conforme o acesso atual, para a planilha CSV ou o PDF (PES-R09).', '0.2.0', 1);

INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT p.modulo_codigo, p.codigo, 'PES.PESSOAS.EXPORTAR' FROM ace_perfis AS p
  WHERE p.modulo_codigo = 'pes' AND p.codigo IN ('ADMINISTRADOR', 'LEITOR', 'PORTAL_GERENCIADO');
