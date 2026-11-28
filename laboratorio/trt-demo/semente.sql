-- Somente no D1 NOVO gradip-demo-congregacao-20261130, após as 15 migrations.
-- A criação deste marcador impede o wrapper de operar no banco do B5.
CREATE TABLE demo_congregacao (id INTEGER PRIMARY KEY CHECK(id=1), marca TEXT NOT NULL);
INSERT INTO demo_congregacao VALUES(1,'GRADIP-CONGREGACAO-20261130-ISOLADO');
INSERT INTO pes_pessoas (id,nome,nome_normalizado,numero_usp,origem,criada_em,atualizada_em) VALUES
('00000000-0000-4000-8000-000000090001','Marina — aluna fictícia','marina aluna ficticia','9900001','EQUIPE',strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now')),
('00000000-0000-4000-8000-000000090002','Equipe — demonstração','equipe demonstracao','9900002','EQUIPE',strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now'));
INSERT INTO pes_emails (endereco,pessoa_id,tipo,principal,origem,registrado_em) VALUES
('aluna@exemplo.invalid','00000000-0000-4000-8000-000000090001','INSTITUCIONAL',1,'EQUIPE',strftime('%Y-%m-%dT%H:%M:%fZ','now')),
('equipe@exemplo.invalid','00000000-0000-4000-8000-000000090002','INSTITUCIONAL',1,'EQUIPE',strftime('%Y-%m-%dT%H:%M:%fZ','now'));
INSERT INTO ace_identidades (id,provedor,sujeito,email_login,pessoa_id,vinculacao,primeiro_acesso_em,ultimo_acesso_em) VALUES
('00000000-0000-4000-8000-000000090011','GOOGLE','demonstracao-aluna-20261130','aluna@exemplo.invalid','00000000-0000-4000-8000-000000090001','MANUAL',strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now')),
('00000000-0000-4000-8000-000000090012','GOOGLE','demonstracao-equipe-20261130','equipe@exemplo.invalid','00000000-0000-4000-8000-000000090002','MANUAL',strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now'));
INSERT INTO ace_atribuicoes (id,pessoa_id,modulo_codigo,perfil_codigo,inicio_em,concedida_em,concedida_por_pessoa_id) VALUES
('00000000-0000-4000-8000-000000090021','00000000-0000-4000-8000-000000090002','trt','ADMINISTRADOR',strftime('%Y-%m-%dT%H:%M:%fZ','now'),strftime('%Y-%m-%dT%H:%M:%fZ','now'),'00000000-0000-4000-8000-000000090002');
INSERT INTO ins_servicos (codigo,nome,regime,modulo_codigo,ativo,criado_em) VALUES
('TRT_DEMO','Trancamento total — demonstração','CONTINUO','trt',1,strftime('%Y-%m-%dT%H:%M:%fZ','now'));
