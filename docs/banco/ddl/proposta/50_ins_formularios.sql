-- =====================================================================
-- Delegação da configuração dos formulários; não altera calendários.
-- Migration: migrations/0050_ins_formularios.sql
-- Natureza: DADOS_REFERENCIA · Pacote: P4 · ADR: ADR-B007 · Regras: ACE-R09, INS-R02, INS-R04
-- Registro: Acrescenta perfil gerenciado de configuração de formulários sem conceder acessos ou alterar serviços e janelas.
-- =====================================================================

INSERT INTO ace_perfis(modulo_codigo,codigo,nome,descricao)
 VALUES('ins','PORTAL_GERENCIADO','Formulários por seção e menu','Consulta e configuração de recebimento condicionadas ao menu, com autorização no batch.');
INSERT INTO ace_perfil_operacoes(modulo_codigo,perfil_codigo,operacao_codigo) VALUES
 ('ins','PORTAL_GERENCIADO','INS.CADASTROS.CONSULTAR'),
 ('ins','PORTAL_GERENCIADO','INS.SERVICO.SALVAR');
