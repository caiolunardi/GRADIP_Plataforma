# ADR-B003 — UUID em texto como chave das entidades, IDs estáveis na migração e referências polimórficas só em seis colunas

| Campo | Conteúdo |
|---|---|
| Data e estado | 12/11/2026; APROVADO (16/11/2026, pelo responsável, decisão D-039 do repositório), com a condição de implementação CL-3 |

## 1. Contexto

O legado identifica registros de formas diferentes: Registro ID em UUID (Trancamento total, Habilitações, Diplomas, Colação 2.0), `disciplina_id` como "disc_" + UUID (decisão de 15/10/2026, EC-R01), linha da planilha, Nº USP e e-mail. Os sistemas se referem uns aos outros por texto. A documentação do D1 avisa que inteiros de 64 bits perdem precisão no JavaScript acima de 2^53 e não declara `RETURNING`. A auditoria, a fila de tarefas e a linhagem da migração precisam apontar para registros de qualquer módulo.

## 2. Problema

Que forma de chave usar em cada tipo de tabela, como manter o ID de um registro migrado estável entre importações, e como a infraestrutura aponta para qualquer tabela sem depender de todos os domínios.

## 3. Alternativas avaliadas

| Alternativa | Avaliação |
|---|---|
| Inteiro sequencial em todas as tabelas | o ID só é conhecido depois de gravar, o que complica a idempotência sem `RETURNING`; os IDs do legado precisariam de tradução; o ID revela contagem e ordem |
| Chave de negócio como chave primária (Nº USP, e-mail) | o Nº USP pode faltar ou estar errado; o e-mail muda |
| UUID ordenado no tempo (v7) | ajudaria a localidade do índice, mas não é gerado nativamente pelo `crypto.randomUUID()` do Worker e não traz ganho medido para o volume previsto |
| UUID v4 em texto nas entidades, código natural nas referências, inteiro só em registros de acréscimo, composta nas associativas | escolhida |
| Uma chave estrangeira por tabela-alvo na infraestrutura | auditoria e fila dependeriam de todos os domínios, invertendo a regra R1 |
| Tabelas de auditoria por módulo | consultas transversais virariam UNION; o selo da auditoria ficaria dividido |

## 4. Decisão

1. Entidade criada pela plataforma: UUID versão 4 em texto minúsculo, gerado pelo Worker antes do batch ([MODELO_LOGICO.md](../MODELO_LOGICO.md), seção 2.2).
2. Tabela de referência: código natural, nunca reaproveitado. Semestre: AAAAS (INS-R01). Disciplina: "disc_" + UUID do legado (EC-R01).
3. Registro só acrescentado cuja ordem faz parte do sentido (eventos, alterações, tentativas, linhagem): inteiro sequencial.
4. Registro migrado: ID estável (MIG-R07), o Registro ID do legado quando existe, ou um ID derivado por HMAC-SHA-256 da fonte e da chave estável da linha, com segredo fora do Git e do banco, formatado como UUID ([ESTRATEGIA_MIGRACAO_LEGADO.md](../ESTRATEGIA_MIGRACAO_LEGADO.md), seção 5).
5. Referência polimórfica (par nome da tabela e ID) só nas seis colunas da [MODELO_LOGICO.md](../MODELO_LOGICO.md), seção 2.9; a ferramenta recusa qualquer outra. Todas as demais relações são chave estrangeira NO ACTION com índice.

## 5. Justificativa

- O Worker conhece o ID antes de gravar: repetir a operação gera as mesmas instruções e a unicidade recusa a segunda gravação.
- Os IDs do legado viram chave primária sem tradução, e importar de novo não duplica (cenários C10a e C10b para os lotes).
- Nenhuma chave inteira se aproxima de 2^53 (RI-14).
- A exceção polimórfica fica delimitada, com salvaguardas, em vez de espalhada.

## 6. Consequências

- O número de protocolo legível (`PCG-AAAAS-NNNNN`) é separado da chave e só existe onde o legado já o mostra.
- O nome de uma tabela fica gravado na auditoria, que não aceita alteração: tabela não é renomeada e o nome não é reaproveitado ([MIGRACOES.md](../MIGRACOES.md), seção 5).
- A reconciliação confere que todo par polimórfico aponta para registro existente ([INTEGRACOES_GOOGLE.md](../INTEGRACOES_GOOGLE.md), seção 8).
- O segredo da derivação dos IDs da migração precisa ser guardado pelo prazo em que uma reimportação for possível.

## 7. Riscos

- **UUID como texto ocupa mais espaço** que inteiro em índices. A medição do pacote P1 refaz o tamanho em 10 anos com o DDL real.
- **Perda do segredo da migração** impede gerar de novo os mesmos IDs derivados; a inserção guardada e a procura antes de criar continuam evitando duplicação, mas a reimportação precisaria casar pela linhagem.

## 8. Data e estado de aprovação

Proposto em 12/11/2026, na rodada 1 da arquitetura de dados. Aprovado em 16/11/2026 pelo responsável, que aceitou a recomendação do confronto das três propostas depois da revisão independente (decisão D-039 do repositório). A aprovação tem uma condição de implementação, a CL-3 do confronto (achado N-02 do parecer da P0): o CHECK das colunas UUID, que hoje confere só o conjunto de caracteres e o tamanho e aceita 36 hífens, passa a conferir os grupos 8-4-4-4-12, ou o limite fica documentado com um teste de entrada malformada. A correção entra no pacote P2, com as migrations do núcleo ([PLANO_IMPLEMENTACAO.md](../PLANO_IMPLEMENTACAO.md), seção 5).

## 9. Critérios para revisão

- A medição mostrar que o tamanho dos índices em texto pesa no limite do plano (DP-16).
- Surgir um segundo identificador institucional de pessoa que justifique tabela própria de identificadores ([ARQUITETURA.md](../ARQUITETURA.md), seção 3.1).
- Uma quarta categoria de infraestrutura precisar apontar para qualquer tabela, o que exigiria ampliar a lista das seis colunas por decisão registrada.
