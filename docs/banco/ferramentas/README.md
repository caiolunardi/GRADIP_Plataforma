# Ferramenta de conferência do banco (`ddl.mjs`)

> **Estado: PROPOSTO (rodada 1, 12/11/2026).** A ferramenta é da documentação, não do sistema: não cria banco em lugar nenhum, não é migration e não fala com a Cloudflare. Ela carrega o DDL proposto num SQLite temporário em memória (`node:sqlite`), com dados fictícios, confere e descarta. O DDL nunca foi aplicado em banco nenhum.

## 1. Para que serve

O mandato pede que esquema, regras, documentação e testes não se separem com o tempo (seções 6 e 12; risco RI-11). A ferramenta é a parte mecânica disso: o que ela recusa não precisa de leitura humana para ser achado. Ela não substitui a revisão do PR ([GOVERNANCA.md](../GOVERNANCA.md), seção 5), nem os portões do pacote P1, que só o D1 responde ([INTEGRIDADE_E_CONCORRENCIA.md](../INTEGRIDADE_E_CONCORRENCIA.md), seção 12).

Precisa de Node.js com `node:sqlite` (22.5 ou mais novo; conferida com a 22.23.4). Nenhuma dependência externa, nenhum acesso à rede.

## 2. Comandos

Rodados da raiz do repositório:

| Comando | O que faz | Saída |
|---|---|---|
| `node --no-warnings docs/banco/ferramentas/ddl.mjs conferir` | compila o DDL e confere tudo da seção 3 | código 0 sem problema, 1 com problema |
| `node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario` | gera o [DICIONARIO_DE_DADOS.md](../DICIONARIO_DE_DADOS.md) e os arquivos de [diagramas/](../diagramas/README.md) a partir das anotações e do esquema | arquivos regravados |
| `node --no-warnings docs/banco/ferramentas/ddl.mjs dicionario --conferir` | só compara: falha se o dicionário ou um diagrama no Git estiver desatualizado em relação ao DDL | código 0 ou 1 |
| `node --no-warnings docs/banco/ferramentas/ddl.mjs impacto <alvo>` | análise de impacto de uma tabela, módulo, regra ou operação (seção 4) | texto; código 2 para alvo desconhecido ou uso errado |

O dicionário e os diagramas são gerados: nunca se editam à mão. Quem muda o DDL roda `dicionario` e põe o resultado no mesmo commit; a revisão roda `dicionario --conferir`.

## 3. O que `conferir` confere

1. **Compilação.** Os 18 arquivos de [ddl/proposta/](../ddl/proposta/) carregados em ordem, com `PRAGMA foreign_keys = ON`, seguidos de `foreign_key_check` e `integrity_check`. A saída diz quantas tabelas, índices, visões e gatilhos foram criados.
2. **Convenções** do [MODELO_LOGICO.md](../MODELO_LOGICO.md), seção 2: toda tabela tem o bloco de anotações com as nove marcas obrigatórias (`@dominio`, `@modulo`, `@finalidade`, `@classe`, `@retencao`, `@origem`, `@consumidores`, `@alteracao`, `@exclusao`); toda coluna tem classe e descrição; o nome da tabela começa pelo módulo, e o módulo está em `sis_modulos`; toda chave estrangeira tem índice que comece por ela e ação NO ACTION; todo índice tem o motivo em comentário; nenhuma tabela passa de 100 colunas nem padrão GLOB de 50 bytes (limites do D1); coluna com nome de tabela só nas seis referências polimórficas admitidas (seção 2.9).
3. **Dependências entre módulos**, tiradas das chaves estrangeiras: só para a mesma camada ou para baixo, sem ciclo (regras R1 e R2 da [ARQUITETURA.md](../ARQUITETURA.md), seção 4).
4. **Documentação**:
   - toda regra (`XX-Rnn`), decisão pendente (`DP-nn`) e lacuna (`L-nn`) citada em qualquer `.md` de `docs/banco/` ou no DDL está definida no [REGRAS_DE_NEGOCIO.md](../REGRAS_DE_NEGOCIO.md) ou no [RISCOS_E_LACUNAS.md](../RISCOS_E_LACUNAS.md);
   - todo código de operação ou de tipo de tarefa citado (`MODULO.OBJETO.ACAO`) está no catálogo, em `ace_operacoes` ou `int_tipos_tarefa` da proposta ou da simulação; o curinga (`EC.DISCIPLINA.*`) não é conferido;
   - todo `sis_modulos.documentacao` aponta para um arquivo que existe;
   - todo link relativo dos `.md` aponta para um arquivo que existe.
5. **Cenários com dados fictícios**, de C1 a C13, que provam no SQLite local o que o esquema e a unidade de trabalho garantem: unidade de trabalho com marca, conflito de versão e repetição (C1); batch desfeito pela chave estrangeira (C2, que no D1 é o portão G-D1-01); protocolo sem `RETURNING`, com o envio de sessão encerrada recusado sem consumir número (C3); auditoria só acrescentada e expurgo (C4); unicidades condicionais (C5); isolamento entre tipos de pedido (C6); colunas calculadas e visões (C7); teste de extensibilidade com o serviço hipotético, o nome social e a reconstrução de tabela referenciada, carregados de [ddl/simulacao/](../ddl/simulacao/) (C8); a receita de reconstrução que falha (C9); migração reproduzível (C10); direção das dependências em execução (C11); autorização dentro da escrita (C12, ACE-R09): controle positivo, revogação confirmada depois da checagem prévia com o pedido na versão esperada, o caso controlado só com a revogação e o mesmo caso no molde da versão auditada (`0bfa1b9`), que concluía o pedido, repetição depois da revogação, vigência, sessão encerrada ou expirada, conta bloqueada, perfil sem a operação, escopo da grade, tarefa que não nasce e atribuição de outra pessoa; vigência no instante da decisão, pelo relógio do banco (C13, ACE-R09): a atribuição que vence e a sessão que expira entre a checagem prévia e a decisão, também no envio do aluno, o instante exato do fim e da expiração, o controle positivo no limite, a hora lida só na primeira instrução nos cinco caminhos de escrita, a limpeza da marca no fim do batch e no rollback, o relógio real do SQLite e o mesmo caso no molde da entrega `a5e58d5`, que concluía o pedido. Cada recusa compara, antes e depois, estado e versão do pedido, linha do tempo, eventos de sucesso, alterações, marcas, tarefas e mensagens; no C13, também que a classificação e o evento de recusa têm o instante da decisão.
   - **Relógio controlado.** Só no banco temporário da ferramenta, a tabela `teste_relogio` e o gatilho `teste_relogio_na_marca` trocam o instante que a primeira instrução leu do relógio do banco pelo instante do cenário. O SQL da unidade de trabalho é o de produção: o C13e confere que a hora só é lida ali, e o C13g roda sem o gatilho, com o relógio real. Os dois objetos nascem e morrem com o banco em memória e não fazem parte do DDL.
6. **Planos de consulta** (`EXPLAIN QUERY PLAN`) das 13 consultas frequentes do [MODELO_LOGICO.md](../MODELO_LOGICO.md), seção 6, e da guarda de duas escritas dos cenários C12 e C13 (`TRT.PEDIDO.CONCLUIR` e `GH.LINHA.SALVAR`), inclusive a leitura do instante da decisão na marca: cada uma tem de usar índice, porque no D1 cada linha lida conta na cota diária (RI-04).

## 4. Análise de impacto

`impacto` percorre a cadeia da [MAPA_DE_DEPENDENCIAS.md](../MAPA_DE_DEPENDENCIAS.md), seção 4.1 (módulo, regra, operação, tabela, relacionamento, consumidor), e só lê: DDL, registro de regras e documentação. Exemplos:

```text
node --no-warnings docs/banco/ferramentas/ddl.mjs impacto ec_curriculos
node --no-warnings docs/banco/ferramentas/ddl.mjs impacto rc
node --no-warnings docs/banco/ferramentas/ddl.mjs impacto GH-R14
node --no-warnings docs/banco/ferramentas/ddl.mjs impacto GH.AUDITORIA.CONSULTAR
```

Para uma tabela, a saída traz o módulo, a finalidade, quem altera, os consumidores declarados, as regras que a citam, as operações e os perfis que as executam, as chaves que saem e as que chegam (quem quebra se a chave mudar), visões e gatilhos, as referências polimórficas que podem guardar o nome dela e os documentos que a citam. O procedimento que usa essa saída está na [MAPA_DE_DEPENDENCIAS.md](../MAPA_DE_DEPENDENCIAS.md), seção 4.2.

## 5. O que a ferramenta não confere

- **O que só o D1 responde**: atomicidade do batch, migrations que falham no meio, recursos de SQLite que o D1 pode não aceitar (portões G-D1-01 a G-D1-03 do pacote P1).
- **Leituras feitas pelo código.** A direção das dependências é conferida nas chaves estrangeiras; uma leitura de outro módulo feita pelo código, sem passar pelo contrato, só será conferida quando houver código (proposta para o pacote P2, [ADR-B010](../adr/ADR-B010-direcao-das-dependencias-em-execucao.md), seção 7).
- **Os números de risco** (`RI-nn`) não são conferidos contra o registro.
- **Esquema real contra o DDL.** As duas conferências propostas (esquema das migrations igual ao do DDL anotado; esquema da homologação igual ao das migrations) entram no pacote P2 ([PLANO_IMPLEMENTACAO.md](../PLANO_IMPLEMENTACAO.md), seção 5).
- **Sentido.** A ferramenta acha número citado que não existe e link quebrado; não acha regra mal escrita, decisão mal recomendada nem texto que contradiz outro texto. Isso é da revisão independente.
