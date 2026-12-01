-- =====================================================================
-- MIGRATION 0054_pes_exportacao.sql · GRADIP Plataforma · banco, pacote P4
-- Gerada por docs/banco/ferramentas/migracoes.mjs a partir do DDL anotado
-- docs/banco/ddl/proposta/54_pes_exportacao.sql (sha256 3d86f2c533ade6795bfea902493ffcbe4ff7154fd5cedf22e8028581c21239d4).
-- Não edite à mão: mude o DDL anotado e gere de novo, no mesmo commit.
-- Migration aplicada em banco compartilhado nunca é editada nem
-- renumerada; correção é migration nova (MIGRACOES.md, seção 2).
-- Corpo na forma A (D-041, CL-2): o DDL sem o cabeçalho, com os
-- comentários depois do ";". Última instrução: o registro desta migration
-- em sis_migracoes_registro, com o checksum (MIGRACOES.md, seção 3.1).
-- =====================================================================

INSERT INTO ace_operacoes (codigo, modulo_codigo, natureza, exige, criticidade, le_dado_restrito, descricao, desde, ativa) VALUES
  ('PES.PESSOAS.EXPORTAR', 'pes', 'LEITURA', 'PERFIL', 'MEDIA', 1, 'Devolve a lista inteira (até 5.000 pessoas) com os mesmos filtros da tela, inclusive ano e semestre de ingresso, consultados no servidor conforme o acesso atual, para a planilha CSV ou o PDF (PES-R09).', '0.2.0', 1);

INSERT INTO ace_perfil_operacoes (modulo_codigo, perfil_codigo, operacao_codigo)
  SELECT p.modulo_codigo, p.codigo, 'PES.PESSOAS.EXPORTAR' FROM ace_perfis AS p
  WHERE p.modulo_codigo = 'pes' AND p.codigo IN ('ADMINISTRADOR', 'LEITOR', 'PORTAL_GERENCIADO');
-- ==== registro da migration (I-3): checksum_sha256 = SHA-256 deste arquivo, com fins de linha LF e este valor trocado por 64 zeros ====
INSERT INTO sis_migracoes_registro (nome, modulo_codigo, natureza, reversivel, descricao, adr, regras, aplicada_em, checksum_sha256) VALUES ('0054_pes_exportacao.sql', 'pes', 'DADOS_REFERENCIA', 0, 'Acrescenta a operação de exportar a lista inteira de pessoas com os filtros da tela; não altera cadastros nem permissões de pessoas.', 'ADR-B007', 'PES-R09', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), '5564076fdf64f2fe3808a612231ab53971e592bb99eda823b824f8fe0832e0a1');
