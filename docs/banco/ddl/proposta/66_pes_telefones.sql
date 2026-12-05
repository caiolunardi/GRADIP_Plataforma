-- =====================================================================
-- DDL ANOTADO — FONTE DE MIGRATION · B8
-- Módulo pes · telefones no cadastro da ficha.
-- Estado: PROPOSTO. Migration: migrations/0066_pes_telefones.sql
-- Natureza: EXPANSAO · Pacote: P4 · ADR: ADR-B007 · Regras: PES-R08
-- Registro: Acrescenta telefone e telefone secundário opcionais ao contato atual da pessoa, gravados na mesma ficha.

-- =====================================================================

ALTER TABLE pes_contatos ADD COLUMN telefone TEXT NULL CHECK (telefone IS NULL OR length(telefone) BETWEEN 8 AND 20); -- N2 | Telefone informado pela administração. Opcional.
ALTER TABLE pes_contatos ADD COLUMN telefone_secundario TEXT NULL CHECK (telefone_secundario IS NULL OR length(telefone_secundario) BETWEEN 8 AND 20); -- N2 | Segundo telefone. Opcional e distinto do primeiro só na validação da ficha.
