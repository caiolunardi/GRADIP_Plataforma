# M — Migração de planilhas: extração, linhagem, reconciliação e rollback

## Princípio e pré-condições

A primeira migração é **somente ensaio sintético**. Não existe acesso autorizado neste mandato a dados ou planilhas reais. A futura migração institucional exige inventário de fontes reais, responsável pelo tratamento, backup verificado, ambiente aprovado, aceites técnicos e corte humano. Fonte histórica e app legado continuam íntegros até comprovada substituição.

## Sequência por domínios (não realizar agora)

| Onda | Fonte lógica / aba observada | Destino alvo | Gate indispensável |
|---|---|---|---|
| 0 | `ID_INDEX`, `PERMISSOES_DE_ACESSO`, `PERIODOS` | catálogo de integração, `auth_grant`, `request_window` | tipagem e titularidade das permissões; não migrar como IDs públicos |
| 1 | `PLANILHA_ALUNOS`, `PLANILHA_DOCENTES`, `SERVIDORES` | `person`, identificadores, e-mails e vínculos | conflitos/duplicatas por Nº USP e email; identidade de egresso |
| 2 | `DISCIPLINAS`, `ESTRUTURA_CURRICULAR`, `REGRAS_CURRICULARES` | currículos e disciplinas versionados | algoritmo de compensação e grupos provado por oráculos |
| 3 | `ABERTURA_HABILITACOES` atual e `2021 - 2022` | `academic_request`, histórico, `habilitation_request` | distinguir coluna J e K; pendente divergente; linhas sem Nome |
| 4 | `EXCLUSAO_DISCIPLINAS`, `TRANCAMENTO_*` | solicitações e itens | posição de colunas, pedido agrupado, gerenciadores fora do Git |
| 5 | `PEDIDOS_COLACAO`, `EMISSAO_DIPLOMAS`/`Diplomas` | protocolos, casos, etapas | não duplicar mesma colação e não apagar pasta por pedido |
| 6 | `GRADE_HORARIA_PREENCHIMENTO`, índices e backups | ciclos/submissões/ofertas/snapshots | reconciliação por semestre, departamento, turma e natureza |
| 7 | auditorias existentes e comprovantes de e-mail | história com proveniência | política LGPD, integridade e cadeia de custódia aprovadas |

## Protocolo de extração futura

1. Inventariar cada planilha por chave, aba, cabeçalhos exatos, posição, tipos reais, uso de fórmula, contagem, última atualização e proprietário. **Não incluir os IDs em Git**.
2. Exportar snapshot a armazenagem controlada; calcular `SHA-256` do arquivo bruto e manifestos (hash, data, ambiente, ferramenta, schema de origem, codificação). Não depender da linha atual como identidade permanente.
3. Construir `migration_batch` STAGED e `migration_lineage` com `source_tab`, chave de linha sintética + digest, tabela destino e outcome.
4. Parsing isolado: preservar valores originais cifrados/restritos em zona staging aprovada; normalizar formatos de data/branco/acentuação e identificar conflitos sem inventar correção. Não inferir situação `pendente` de coluna K silenciosamente.
5. Resolver pessoas com regra verificável de identificador + email verificado, marcar duplicatas/ambiguidade como `CONFLICT`, não fusão heurística.
6. Validar contagem, soma por estado/tipo/semestre, amostras por processo, integridade FK, `PRAGMA foreign_key_check` e `integrity_check` (SQLite). Conciliar versões de documentos e referências de Drive por conta de serviço, sem mover arquivo em ensaio.
7. Comparar leitura antiga/nova em shadow mode, com desvio documentado e aceite humano da regra. Finalizar cada onda com rollback ensaiado antes do corte.
8. Virada única por módulo com chave de configuração e janela de freeze; após corte, evitar escrita simultânea no legado e no banco. Retorno requer reconciliação de deltas e decisão humana; não presumir rollback de e-mails/documentos já gerados.

## Exemplo de regra de reconciliação que não pode ser “corrigida” automaticamente

Abertura de habilitações: gerenciador considera como pendente toda linha cuja coluna K não contenha “conclu”; painel somente conta `pendente` exatamente. Um importador deve guardar tanto o valor bruto da célula quanto a interpretação escolhida, produzir relatório de divergências e pedir decisão sobre qual semântica regerá o novo indicador.

## Critérios para interromper migração

Chave duplicada ambígua, arquivo de origem não íntegro, snapshot mudou durante execução, campo obrigatório ausente, data impossível, documento que aponta a pasta de outra pessoa, curso/colação contraditórios, autorização inacessível, fila externa sem prova de idempotência, ou violação de política institucional. `BLOCKED` não é erro “reparado em silêncio”.

**Rollback:** restaurar snapshot do banco pré-onda (plano do provedor), reconfigurar tráfego para o legado somente após revalidar as gravações feitas no intervalo, preservar linhagem e evidências. Nunca excluir o Drive para “desfazer” colação ou tratamento.
