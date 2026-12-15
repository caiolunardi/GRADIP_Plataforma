# J — Prova de extensibilidade (módulo fictício)

**Módulo:** "Reserva de Sala de Estudo" — **fictício**, criado só para a prova; não é requisito do IPUSP.

**Arquivo:** [`J_modulo_ficticio/reserva_sala_estudo.sql`](J_modulo_ficticio/reserva_sala_estudo.sql).

## O que o módulo adiciona

| Tipo de mudança | Itens |
|---|---|
| Linhas de catálogo | `sys_modulo` (1), `ace_permissao` (1), `ace_papel` (1), `ace_papel_permissao` (2), `sol_tipo` (1, `CONTINUO`, política `BLOQUEAR`, prefixo `RSE`), `sol_estado` (4), `sol_transicao` (3), `aud_dicionario_evento` (1) |
| DDL **nova** | `sol_det_reserva_sala_estudo` (detalhe 1:1) + gatilho de proibição de DELETE |
| DDL **alterada no núcleo** | **nenhuma** |

## Verificação (V-EXT-01, saída real)

1. `hash_esquema` = SHA-256 de `type|name|sql` de todos os objetos de `sqlite_master` **antes** do módulo: `7ac5f4bc7cc97cb5…`.
2. Aplica o módulo.
3. Recalcula o hash **só dos objetos que já existiam**: `7ac5f4bc7cc97cb5…` → **idêntico**.
4. Objetos novos: `sol_det_reserva_sala_estudo`, `trg_sol_det_reserva_sala_estudo_sem_delete`.
5. Ciclo de vida com o **mesmo serviço genérico** (`servico.submeter/transicionar`), sem código novo:
   - submissão aceita sem janela (modo `CONTINUO`) → protocolo `RSE-20271-00001`;
   - 2º pedido do mesmo aluno com o 1º em aberto → `DUPLICIDADE` (política `BLOQUEAR`);
   - operador da graduação tentando aprovar → `NAO_AUTORIZADO` (a transição exige `reserva_sala.aprovar`);
   - pessoa com papel `GESTOR_SALAS` aprova → `APROVADA` (histórico e auditoria gravados pelos mecanismos do núcleo).

## Consequências para os módulos reais

- BUSP 2ª via (LAC-03) e Intercambistas (LAC-04) entram do mesmo jeito quando os estados forem decididos (P-02).
- Um módulo que precise de regra que não cabe em transição/janela/política (ex.: conflito de horário de sala) implementa a regra no **serviço** e, se for invariante de dado, num gatilho **na sua própria tabela** — nunca no núcleo.
- Limite conhecido: o domínio de `doc_vinculo.entidade_tipo` e de `doc_gerado.entidade_tipo` é um `CHECK`; um módulo que anexe documentos a uma entidade nova exige migração desse CHECK (no SQLite/D1, recriar a tabela). Alternativa proposta: anexar sempre à `SOL_VERSAO` do pedido (já suportado).
