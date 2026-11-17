# Evolução do esquema por migrations

> **Estado: PROPOSTO (rodada 1, 12/11/2026).** Nenhuma migration existe ainda: implementar migrations está fora do que esta rodada autoriza. Este documento define como elas serão escritas, numeradas, registradas, ensaiadas e revertidas, para a mudança de esquema ser controlada desde a primeira (mandato, seção 4.5).

## 1. Onde ficam

| Pasta | Conteúdo | Estado |
|---|---|---|
| `docs/banco/ddl/proposta/` | DDL anotado da proposta, um arquivo por futura migration | proposto; não é pasta de migrations |
| `docs/banco/ddl/simulacao/` | mudanças hipotéticas do teste de extensibilidade | nunca vira migration |
| `migrations/` na raiz do repositório (padrão do Wrangler, `migrations_dir`) | migrations reais, aplicadas por `wrangler d1 migrations apply` | a criar no pacote P2, depois do P1 |

A documentação do D1 (Migrations, conferida em 12/11/2026) descreve migrations como arquivos `.sql` numa pasta, aplicados em ordem e registrados numa tabela do próprio banco (`d1_migrations`, configurável por `migrations_table`). Ela não descreve o que acontece quando uma migration falha no meio; esse comportamento é o portão G-D1-02 (seção 11).

## 2. Nomes e numeração

- Forma: `NNNN_<módulo>_<o_que_muda>.sql`, por exemplo `0041_pes_nome_social.sql`.
- Faixas de número por camada, para que as migrations iniciais fiquem agrupadas: `0001`–`0009` sistema, núcleo e transversal; `0010`–`0019` estrutura e regras curriculares; `0020`–`0029` pedidos e diplomas; `0030`–`0039` grade; `0040` em diante, migração do legado e mudanças posteriores, em ordem de criação.
- Uma migration muda tabelas de um módulo só. Mudança que atravessa módulos vira uma migration por módulo, na ordem das dependências.
- Migration aplicada em qualquer banco compartilhado (homologação ou produção) nunca é editada nem renumerada. Correção é migration nova.
- Duas branches com migrations novas: a segunda a entrar renumera a sua antes do merge e roda o ensaio local de novo.

A correspondência entre os arquivos da proposta e as futuras migrations está no cabeçalho de cada arquivo e no resumo do [DICIONARIO_DE_DADOS.md](DICIONARIO_DE_DADOS.md).

## 3. Registro

O Wrangler grava em `d1_migrations` só o nome e o instante. A proposta acrescenta `sis_migracoes_registro`, que a própria migration preenche na sua última instrução:

| Coluna | Para quê |
|---|---|
| `nome` | o mesmo nome de `d1_migrations` |
| `modulo_codigo` | dono das tabelas alteradas |
| `natureza` | classe da mudança (seção 4); CONTRACAO e RECONSTRUCAO seguem a seção 6 |
| `reversivel` | 1 quando existe migration compensatória testada; 0 exige restauração (seção 7) |
| `descricao`, `adr`, `regras` | por que a mudança existe e quais regras ela atende |
| `aplicada_em` | instante informado pela migration (no P2, o relógio do banco na aplicação) |
| `checksum_sha256` | o checksum do próprio arquivo (I-3, seção 3.1) |

Assim o banco responde, sozinho, que mudanças sofreu, de que tipo e com qual justificativa. A ferramenta `docs/banco/ferramentas/migracoes.mjs` cruza `sis_migracoes_registro` com a pasta `migrations/` e com `d1_migrations` ([GOVERNANCA.md](GOVERNANCA.md), seção 5).

### 3.1 Checksum, fins de linha e o campo que contém o próprio hash (I-3, pacote P2)

Convenção das migrations `0001` a `0008` (mandato 08, D-041), conferida por `migracoes.mjs conferir` e `migracoes.mjs catalogo`:

1. **O que entra no hash.** O arquivo inteiro, do primeiro ao último byte: o corpo (o DDL do recorte na forma A, com os comentários depois do `;`) e a instrução de registro. Nada fica de fora, para que qualquer alteração depois da aplicação mude o valor.
2. **Fins de linha.** Antes do hash, todo `\r\n` e todo `\r` sozinho viram `\n`. O arquivo no repositório tem só LF (`.gitattributes`: `migrations/*.sql text eol=lf`), e a conferência recusa CRLF (item M-07), porque o `sqlite_master` guarda o texto como veio e o CR mudaria o esquema gravado.
3. **O campo que contém o próprio hash.** A última instrução de cada migration é a linha dela em `sis_migracoes_registro`, e o último literal dessa instrução, `'<64 hexadecimais>');` no fim do arquivo, é o checksum. Para calcular, esse literal é trocado por 64 zeros; o resultado é o SHA-256 em hexadecimal minúsculo do texto UTF-8 assim obtido. Quem confere repete a troca e compara.
4. **Comentário de marca.** A instrução de registro vem depois da linha `-- ==== registro da migration (I-3) ... ====`, que diz a convenção a quem lê o arquivo.
5. **O que o Wrangler não faz.** O Wrangler grava em `d1_migrations` só o nome e não percebe arquivo alterado depois de aplicado (`wrangler d1 migrations list` continua sem pendência). A alteração aparece na conferência do banco: o checksum gravado deixa de bater com o do arquivo (item R-04; teste `I-3` em `tests/banco/migracoes.test.mjs`).
6. **Correspondência dos nomes.** `d1_migrations.name`, `sis_migracoes_registro.nome` e o nome do arquivo são o mesmo texto (`NNNN_<modulo>_<assunto>.sql`); a conferência recusa nome sem registro, registro sem nome e ordem diferente da pasta (R-02, R-03).
7. **Comentários e o `prepare()` (CL-2).** A rota das migrations aplica o arquivo como está. Quem prepara instruções isoladas pelo binding (testes, ferramentas, o Worker) recebe cada instrução cortada do primeiro caractere útil até antes do `;`, sem comentários, porque o `prepare()` do D1 recusa o comentário depois do `;`; a conferência prova que as duas rotas montam o mesmo esquema e os mesmos dados (M-10), e o Worker recusa SQL com comentário (`worker/banco/d1.mjs`).

## 4. Naturezas de mudança

| Natureza | O que é | Exige | Reversão |
|---|---|---|---|
| CRIACAO | tabela, índice ou visão nova, sem tocar no que existe | ensaio local | `DROP` da tabela nova, se nada a usa |
| EXPANSAO | coluna nova que aceita NULL ou tem padrão, índice novo, linha nova em tabela de referência | ensaio local; o código antigo continua funcionando | migration compensatória (por exemplo, voltar a não usar a coluna; a remoção física é uma CONTRACAO futura) |
| CONTRACAO | retirar coluna, tabela ou valor de domínio | o código já não usa o que sai (seção 5); cópia antes; seção 6 se a tabela é referenciada | restauração (seção 7) |
| RECONSTRUCAO | recriar tabela para mudar o que `ALTER TABLE` não muda no SQLite (CHECK, chave, tipo, NOT NULL) | seção 6 | restauração |
| DADOS_REFERENCIA | linhas de tabelas de referência (tipos, estados, operações, perfis) | código só acrescentado, nunca reaproveitado | desativar (`ativo = 0`), nunca apagar linha usada |
| TRANSFORMACAO_DADOS | mudança em linhas de negócio (preencher coluna nova, converter formato) | idempotente, em lotes que caibam em 30 s, com contagem antes e depois registrada | migration compensatória, quando o valor anterior foi guardado; senão restauração |

`ALTER TABLE ADD COLUMN` no SQLite não aceita coluna NOT NULL sem padrão nem coluna com restrição UNIQUE: essas mudanças são RECONSTRUCAO.

## 5. Expandir e contrair

Código e banco não mudam no mesmo instante. Toda mudança que quebraria a versão anterior do código é feita em etapas:

1. **Expandir:** migration acrescenta a estrutura nova (coluna, tabela, valor) sem tirar a antiga.
2. **Código de transição:** a versão nova do Worker grava nas duas formas (ou só na nova, com leitura das duas) e passa a ler a nova.
3. **Transformar:** migration de dados preenche a estrutura nova a partir da antiga, em lotes idempotentes.
4. **Conferir:** contagens e consultas de comparação mostram que nada ficou de fora.
5. **Contrair:** depois que nenhuma versão em uso lê a forma antiga, migration retira a estrutura velha (seção 6, se for tabela referenciada).

Regras que decorrem disso:

- Coluna nunca é renomeada nem tem o significado trocado de uma vez: é coluna nova, transição e retirada da antiga.
- Tabela também não é renomeada e o nome dela nunca é reaproveitado: ele fica gravado nas referências polimórficas da auditoria, que não aceitam alteração (AUD-R02; [MODELO_LOGICO.md](MODELO_LOGICO.md), seção 2.9). Trocar o nome é criar a tabela nova, transição e retirada da antiga, e o nome antigo continua reservado.
- A versão do Worker em produção sempre funciona com o esquema atual e com o esquema da próxima migration de expansão. Isso permite aplicar a migration antes de publicar o código.
- O contrato do módulo ([contratos/README.md](contratos/README.md)) muda de versão na expansão (versão menor) e na contração (versão maior).
- O legado já pratica a primeira metade: "colunas novas sempre ao final, nunca reordenar" nas Regras Curriculares (RC-R05).

A simulação `ddl/simulacao/91_pes_nome_social_simulacao.sql` é uma EXPANSAO (cenário C8c); `92_gh_reconstrucao_simulacao.sql` é a CONTRACAO correspondente a uma coluna que o código deixou de usar (cenário C8d).

## 6. Reconstrução de tabela referenciada

Retirar coluna, mudar CHECK ou mudar chave exige recriar a tabela. Quando outras tabelas a referenciam, a ordem dos passos importa, porque o D1 aplica chaves estrangeiras e não deixa desligá-las.

**Procedimento proposto** (conferido no SQLite 3.53 local; no D1 é o portão G-D1-02):

```sql
PRAGMA defer_foreign_keys = ON;                       -- conferência das chaves no fim da transação
CREATE TABLE gh_grupos_copia AS SELECT … FROM gh_grupos;  -- 1. cópia auxiliar
DROP TABLE gh_grupos;                                  -- 2. apaga a tabela (as filhas ficam órfãs por enquanto)
CREATE TABLE gh_grupos ( … definição nova … );          -- 3. recria com o MESMO nome
INSERT INTO gh_grupos (…) SELECT … FROM gh_grupos_copia; -- 4. reinsere; as filhas deixam de estar órfãs
DROP TABLE gh_grupos_copia;                            -- 5. apaga a cópia
CREATE UNIQUE INDEX gh_grupos_padrao ON gh_grupos (padrao) WHERE padrao = 1; -- 6. recria índices e gatilhos
INSERT INTO sis_migracoes_registro (…) VALUES (…);     -- 7. registro
```

O que os ensaios locais mostraram (`ddl.mjs conferir`, cenários C8d e C9, e o ensaio de onze variações feito nesta rodada):

| Variação | Resultado no SQLite local |
|---|---|
| Sem `defer_foreign_keys` | falha já no `DROP TABLE`, por chave estrangeira |
| Receita comum: criar tabela nova, copiar, apagar a antiga, renomear a nova, com `defer_foreign_keys` | **falha no COMMIT**: as linhas do pai foram inseridas antes do `DROP`, e a conferência adiada não as conta |
| `legacy_alter_table = ON`, com ou sem `defer_foreign_keys` | não resolve |
| `foreign_keys = OFF` fora da transação (receita da documentação do SQLite) | funciona, mas o D1 não permite desligar chaves estrangeiras |
| Procedimento acima (cópia auxiliar, mesmo nome, reinserção) | **funciona**, e as referências das tabelas filhas continuam válidas |
| Procedimento acima com cópia incompleta (um pai some) | falha no COMMIT e nada muda: o erro é seguro |

Cuidados obrigatórios na reconstrução:

1. Índices, gatilhos e visões que dependem da tabela somem com ela e têm de ser recriados na mesma migration. A lista sai de `sqlite_master` antes de começar.
2. A cópia é tirada de `SELECT` explícito com a lista de colunas, nunca `SELECT *`.
3. Antes, um bookmark do Time Travel e uma exportação da tabela (seção 7). Depois, `PRAGMA foreign_key_check` e contagem de linhas igual à de antes.
4. Tabela grande demais para 30 segundos de execução exige outro desenho (tabela nova com expandir e contrair), decidido em ADR.
5. Se o portão G-D1-02 mostrar que `defer_foreign_keys` não vale dentro de uma migration do D1, reconstrução de tabela referenciada fica proibida, e a mudança passa a ser sempre tabela nova com expandir e contrair.

## 7. Reversão e restauração

| Situação | Como volta |
|---|---|
| Migration reversível (`reversivel = 1`) | migration compensatória, escrita e ensaiada junto com a original |
| Migration irreversível (`reversivel = 0`) | restauração pelo Time Travel para o instante anterior, usando o bookmark tirado antes de aplicar, ou pela exportação feita antes |
| Erro lógico descoberto depois (dados errados gravados pela aplicação) | correção por operação auditada; Time Travel só se a correção não for possível, porque ele desfaz também as alterações legítimas posteriores |

Antes de toda migration em produção: `wrangler d1 time-travel info` para registrar o bookmark, exportação da(s) tabela(s) afetada(s) quando a natureza for CONTRACAO, RECONSTRUCAO ou TRANSFORMACAO_DADOS, e registro desses dois itens no PR. A restauração é destrutiva (sobrescreve o banco e cancela consultas em andamento) e devolve outro bookmark para desfazer a própria restauração.

## 8. Dados de referência

Tipos, estados, operações, perfis, formatos e semelhantes entram por migration de DADOS_REFERENCIA, nunca pela tela, exceto onde a tabela tem operação própria e auditada (por exemplo, `DOC.TIPO.SALVAR`). Serviços e janelas (`ins_servicos`, `ins_janelas`) não entram por migration: são dados de cada ambiente, mantidos pela tela (`INS.SERVICO.SALVAR`, `INS.JANELA.SALVAR`) e, na produção, criados primeiro pela migração do legado a partir da PERIODOS ([ADR-B009](adr/ADR-B009-habilitacao-de-modulos-por-ambiente.md), INS-R06). Os perfis LEITOR e ADMINISTRADOR de cada módulo nascem na migration de criação do módulo. Código usado nunca é apagado nem reaproveitado; é desativado.

## 9. Ensaio e ambientes

Toda migration passa, nesta ordem, por:

1. **Local:** SQLite do `wrangler dev` vazio, todas as migrations desde a primeira, dados fictícios, e as conferências da ferramenta (convenções, cenários, planos de consulta, dicionário).
2. **Homologação:** D1 próprio, só com dados fictícios. Aplicação pelo Wrangler, conferência de `d1_migrations` e de `sis_migracoes_registro`, testes da API.
3. **Produção:** só depois de revisão e aprovação expressa (DP-01), com bookmark e exportação prévios (seção 7).

Os mesmos arquivos são aplicados nos três ambientes. Nenhum ambiente recebe SQL que não esteja numa migration, exceto pelo procedimento de manutenção registrada ([GOVERNANCA.md](GOVERNANCA.md), seção 6). Por isso nenhuma migration liga ou desliga um módulo num ambiente só: isso é configuração do Worker de cada ambiente ([ARQUITETURA.md](ARQUITETURA.md), seção 7).

## 10. Índices e desempenho

- Índice novo é EXPANSAO. Antes de criar, o PR mostra a consulta que precisa dele e o plano (`EXPLAIN QUERY PLAN`) antes e depois.
- Cada índice soma uma linha escrita a cada gravação na coluna indexada (cobrança do D1). Por isso a proposta usa índices parciais onde a coluna é muitas vezes NULL.
- `PRAGMA optimize` (sem argumento negativo, que a documentação do D1 não aceita) roda depois de migrations que criam índices.
- Criar índice em tabela grande precisa caber em 30 segundos; senão, ADR.

## 11. Portões que dependem do D1

| Portão | Pergunta | Se falhar |
|---|---|---|
| G-D1-01 | um batch com uma instrução que falha desfaz as anteriores? | a unidade de trabalho ([INTEGRIDADE_E_CONCORRENCIA.md](INTEGRIDADE_E_CONCORRENCIA.md), seção 3) é refeita antes de qualquer migration |
| G-D1-02 | uma migration que falha no meio deixa o banco como estava? `PRAGMA defer_foreign_keys = ON` vale até o fim da migration? | migration passa a ter uma instrução de DDL por arquivo, e reconstrução de tabela referenciada fica proibida (seção 6, cuidado 5) |
| G-D1-03 | índice parcial, coluna gerada, visão, gatilho e `ON CONFLICT` funcionam no D1 local e remoto? | alternativas de [MODELO_LOGICO.md](MODELO_LOGICO.md), seção 2.12 |
