-- Dados fictícios para o D1 de homologação (pacote P2, mandato 08).
-- Nenhum dado real: nomes inventados, e-mails no domínio reservado
-- .invalid, Nº USP de nove dígitos começando por 99. Roda uma vez, num
-- banco recém-migrado (0001 a 0008), pelo procedimento de manutenção
-- direta (GOVERNANCA.md, seção 6): o último comando grava o evento
-- AUD.MANUTENCAO.REGISTRAR e as linhas de aud_alteracoes do que entrou.
--
-- Ensaio local (o que este PR rodou):
--   wrangler d1 execute BANCO --env homologacao --local --persist-to <pasta> --config wrangler.banco.jsonc --file docs/banco/homologacao/dados_ficticios.sql
-- No D1 de homologação, quem roda é o responsável (D-040), com --remote.
--
-- Fica de fora: contas Google, sessões e atribuições. Elas nascem do login
-- (pacote P3, ACE-R01) e a configuração de homologação não aceita
-- identidade injetada (worker/banco/identidade.mjs).

INSERT INTO ins_periodos_letivos (id, ano, semestre, criado_em) VALUES ('20271', 2027, 1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));
INSERT INTO ins_tipos_unidade (codigo, nome, descricao) VALUES ('DEPARTAMENTO', 'Departamento', 'Tipo fictício para a homologação.');
INSERT INTO ins_unidades (id, sigla, nome, ambito, tipo_codigo, criada_em, atualizada_em) VALUES ('a0000000-0000-4000-8000-000000000001', 'DFH', 'Departamento Fictício de Homologação', 'IPUSP', 'DEPARTAMENTO', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));
INSERT INTO ins_cursos (id, codigo_jupiter, nome, unidade_id, criado_em) VALUES ('a0000000-0000-4000-8000-000000000002', '99001', 'Curso Fictício de Homologação', 'a0000000-0000-4000-8000-000000000001', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));
INSERT INTO ins_habilitacoes (id, curso_id, codigo_jupiter, nome, nome_curto, criada_em) VALUES
  ('a0000000-0000-4000-8000-000000000003', 'a0000000-0000-4000-8000-000000000002', '0100', 'Habilitação Fictícia A', 'Fictícia A', strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('a0000000-0000-4000-8000-000000000004', 'a0000000-0000-4000-8000-000000000002', '0200', 'Habilitação Fictícia B', 'Fictícia B', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));
INSERT INTO pes_pessoas (id, nome, nome_normalizado, numero_usp, origem, criada_em, atualizada_em) VALUES
  ('a0000000-0000-4000-8000-000000000011', 'Aluna Ficticia de Homologacao', 'aluna ficticia de homologacao', '990000001', 'EQUIPE', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('a0000000-0000-4000-8000-000000000012', 'Servidor Ficticio de Homologacao', 'servidor ficticio de homologacao', '990000002', 'EQUIPE', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));
INSERT INTO pes_emails (endereco, pessoa_id, tipo, principal, origem, registrado_em) VALUES
  ('aluna.homologacao@exemplo.invalid', 'a0000000-0000-4000-8000-000000000011', 'OUTRO', 1, 'EQUIPE', strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('servidor.homologacao@exemplo.invalid', 'a0000000-0000-4000-8000-000000000012', 'OUTRO', 1, 'EQUIPE', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));
INSERT INTO pes_vinculos (id, pessoa_id, tipo_codigo, origem, registrado_em) VALUES
  ('a0000000-0000-4000-8000-000000000021', 'a0000000-0000-4000-8000-000000000011', 'ALUNO', 'EQUIPE', strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  ('a0000000-0000-4000-8000-000000000022', 'a0000000-0000-4000-8000-000000000012', 'SERVIDOR', 'EQUIPE', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));

-- Registro da manutenção (GOVERNANCA.md, seção 6, passo 4).
INSERT INTO aud_eventos (execucao_id, ocorrido_em, operacao_codigo, resultado, canal, detalhe_json)
  VALUES ('a0000000-0000-4000-8000-0000000000f1', strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), 'AUD.MANUTENCAO.REGISTRAR', 'SUCESSO', 'MANUTENCAO',
    json_object('motivo', 'Carga de dados fictícios da homologação (mandato 08)', 'arquivo', 'docs/banco/homologacao/dados_ficticios.sql', 'versao', 1));
INSERT INTO aud_alteracoes (evento_seq, tabela, registro_id, campo, operacao_registro, valor_novo, valor_omitido)
  SELECT (SELECT seq FROM aud_eventos WHERE execucao_id = 'a0000000-0000-4000-8000-0000000000f1'), 'ins_habilitacoes', id, 'codigo_jupiter', 'INCLUSAO', codigo_jupiter, 0 FROM ins_habilitacoes;
INSERT INTO aud_alteracoes (evento_seq, tabela, registro_id, campo, operacao_registro, valor_omitido)
  SELECT (SELECT seq FROM aud_eventos WHERE execucao_id = 'a0000000-0000-4000-8000-0000000000f1'), 'pes_pessoas', id, 'nome', 'INCLUSAO', 1 FROM pes_pessoas;
