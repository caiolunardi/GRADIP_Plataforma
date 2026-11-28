-- D1 exclusivo do piloto após as 15 migrations. Nenhuma identidade sintética.
CREATE TABLE demo_congregacao (id INTEGER PRIMARY KEY CHECK(id=1), marca TEXT NOT NULL);
INSERT INTO demo_congregacao VALUES(1,'GRADIP-CONGREGACAO-20261130-ISOLADO');
INSERT INTO ins_servicos (codigo,nome,regime,modulo_codigo,ativo,criado_em) VALUES
('TRT_DEMO','Trancamento total — piloto beta','CONTINUO','trt',1,strftime('%Y-%m-%dT%H:%M:%fZ','now'));
