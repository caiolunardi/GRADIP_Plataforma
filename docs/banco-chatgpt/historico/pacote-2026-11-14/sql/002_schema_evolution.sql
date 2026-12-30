-- Exemplo de EXPAND: coluna opcional, sem reescrever registros.
ALTER TABLE academic_term ADD COLUMN display_label TEXT;
UPDATE academic_term SET display_label = CAST(year AS TEXT)||'/'||CAST(semester AS TEXT)
 WHERE display_label IS NULL;
CREATE INDEX IF NOT EXISTS idx_term_display_label ON academic_term(display_label);
