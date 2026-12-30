# Extensão por módulo: Ofícios

O mandato pede para mostrar, com o mesmo módulo nas três propostas, como um app novo acrescenta tabelas e relações próprias sem mexer no que já existe. O módulo é sintético e usa só dados fictícios. Ele foi escrito uma vez, com o mesmo enunciado, e traduzido para o esquema de cada autor.

## 1. O módulo

Ofícios é um processo interno da equipe, sem aluno solicitante.

- **Lote.** Uma emissão cria um lote com um ofício por destino. O destino é uma unidade ou uma pessoa.
- **Numeração.** Cada ofício recebe um número por órgão emissor e ano (por exemplo, `Of.CG/001/IP/01032027`), reservado no mesmo batch da emissão. Uma recusa não consome número.
- **Documento.** O ofício nasce sem documento. O adaptador cria um rascunho de e-mail e, mais tarde, o documento é ligado ao ofício.
- **Expedição.** Cada ofício gera uma tarefa para o adaptador Apps Script. A conclusão ou a falha da tarefa muda a expedição e grava um trâmite.
- **Trâmite.** Histórico só-acréscimo do ofício, com o ator e a execução.
- **Autorização.** Um perfil emite e outro só lê. A emissão vale só para o órgão do escopo de quem emite.

Os vínculos com o núcleo são os mesmos nas três: pessoa (quem emite, destinatário, ator do trâmite), unidade (órgão emissor, destino), documento (opcional) e a fila do adaptador.

## 2. O que foi tocado em cada proposta

### Claude `fb9d607`

| Item | Detalhe |
|---|---|
| Arquivos novos | `docs/banco/ddl/proposta/50_ofi.sql` (cópia do ensaio em `evidencias/ensaio/claude/50_ofi.sql`); `docs/banco/dominios/oficios/README.md` (cópia em `evidencias/ensaio/claude/dominios-oficios-README.md`) |
| Arquivos gerados de novo pela ferramenta | `docs/banco/DICIONARIO_DE_DADOS.md` e `docs/banco/diagramas/modulos.md`, por `ddl.mjs dicionario` (diferença em `evidencias/logs/ofi-claude-diff.txt`) |
| Arquivos existentes editados à mão | nenhum |
| Objetos novos | 6 tabelas (`ofi_contadores`, `ofi_lotes`, `ofi_oficios`, `ofi_expedicoes`, `ofi_tramites`, `ofi_escopos_emissao`) e 13 índices, todos com o prefixo `ofi_`; nenhum gatilho |
| Objetos existentes alterados | nenhum (comparação de `sqlite_master` objeto a objeto, CC-E1a) |
| Linhas de catálogo | `sis_modulos` +1 (módulo PLANEJADO), `ace_operacoes` +2 (`OFI.LOTE.EMITIR`, `OFI.OFICIOS.LISTAR`, ambas inativas), `ace_perfis` +2 (LEITOR, ADMINISTRADOR), `ace_perfil_operacoes` +3, `int_tipos_tarefa` +1 (`GMAIL.RASCUNHO.CRIAR`, inativo) |
| Relações com o núcleo | `ins_unidades` (órgão, destino, escopo), `pes_pessoas` (emissor, destinatário, ator, quem definiu o escopo), `doc_documentos` (opcional), `int_tarefas` (expedição), `aud_eventos` (pela `execucao_id` do lote e do trâmite), `ace_atribuicoes` (escopo de emissão) |
| Contratos afetados | nenhum contrato existente. O módulo entra desligado, como pede o [ADR-B009](https://github.com/caiolunardi/GRADIP_Plataforma/blob/fb9d6077b6e125e7a6c6544e8e51586762b07a1e/docs/banco/adr/ADR-B009-habilitacao-de-modulos-por-ambiente.md), e o contrato dele seria publicado no P4. A reserva e a conclusão de tarefas seguem o contrato da fila (`INTEGRACOES_GOOGLE.md`, seção 3), que a ferramenta ainda não implementa (P3) |
| Suítes do autor depois | `ddl.mjs conferir`: 51 verificações ok, com 19 arquivos, 109 tabelas e 209 índices. `ddl.mjs dicionario --conferir` acusa a divergência antes de o dicionário ser gerado de novo (código 1, como esperado) e fica de acordo depois |

### Grok `1e6297b`

| Item | Detalhe |
|---|---|
| Arquivos novos | `J_modulo_ficticio/oficios_ensaio.sql` (cópia em `evidencias/ensaio/grok/oficios_ensaio.sql`) e `F_DDL/13_ofi.sql`, que é o mesmo arquivo até a linha "Proteções do módulo" |
| Arquivos gerados de novo | `F_DDL/20_protecoes.sql`, por `gerar_protecoes.py`, com 7 gatilhos a mais (`evidencias/logs/ofi-grok-protecoes.diff`) |
| Arquivos existentes editados à mão | nenhum no ensaio. Para o trâmite ser só-acréscimo pelo gerador, a lista `APPEND_ONLY` de `F_DDL/gerar_protecoes.py` (L12) precisaria do nome novo; o ensaio escreveu esse oitavo gatilho no próprio arquivo do módulo |
| Objetos novos | 5 tabelas, 3 índices e 8 gatilhos, todos `ofi_` |
| Objetos existentes alterados | nenhum; o hash do núcleo é igual antes e depois |
| Linhas de catálogo | `sys_modulo` +1, `ace_permissao` +2, `ace_papel` +2, `ace_papel_permissao` +3, `aud_dicionario_evento` +2 |
| Relações com o núcleo | `org_unidade`, `pes_pessoa`, `doc_arquivo`, `int_job`, `aud_evento` |
| Contratos afetados | nenhum contrato existente. O vínculo genérico de documentos não serve: `doc_vinculo` só aceita cinco tipos de entidade (CHECK fechado em `F_DDL/07_doc.sql` L45), e o ensaio ligou o ofício direto ao arquivo. Um módulo que precise do vínculo genérico terá de reconstruir uma tabela do núcleo. `servico.concluir_job` não tem gancho para a reação do módulo nem trata falha (CC-E1e) |
| Suítes do autor depois | `verificar.py`: 51/51, com 81 tabelas, 163 gatilhos e 30 índices |

### GPT `c0b6e15`

| Item | Detalhe |
|---|---|
| Arquivos novos | migration `009_ofi_ensaio.sql`, com 11 instruções e `sha256` `de18ba20…`, montada por `roteiros/ofi_gpt_009.mjs` numa cópia do laboratório (`roteiros/ofi_gpt_preparar.mjs`) |
| Arquivos existentes editados | `revisao/lab/suite.mjs`, com quatro trocas para a suíte do autor rodar com o módulo: a lista de migrations, a contagem fixa de tabelas (48 para 53), a contagem do ledger (7 para 8) e a aplicação da 009 depois da 008 no M04 |
| Objetos novos | 5 tabelas, 2 índices e 2 gatilhos |
| Objetos existentes alterados | a visão `current_grant` do núcleo, apagada e recriada. As capacidades de cada papel são uma lista fechada dentro da visão (`revisao/sql/006_integridade.sql` L41–52), e `office.issue` só vale com a visão nova |
| Linhas de catálogo | `schema_migrations` +1; não há catálogo de capacidades nem de módulos |
| Relações com o núcleo | `org_unit`, `person`, `auth_account`, `auth_grant`, `document_object` |
| Contratos afetados | a visão `current_grant`, que todas as operações usam para autorizar. A fila comum também não serve: o CHECK de `integration_job` exige exatamente um de documento, pedido ou processo de diploma (`historico/pacote-2026-11-14/sql/001_baseline.sql` L204), e `claimJob` só reserva tarefa ligada a pedido (`revisao/lab/service.mjs` L218). O ensaio usou uma fila própria, `office_dispatch`, com reserva, conclusão e falha |
| Suítes do autor depois | `run-sqlite`: M00 e 20/20 |

## 3. Casos e resultado

As linhas completas estão em `evidencias/logs/ofi-*.jsonl`. Todas são RE.

| Caso | O que se exercita | Claude | Grok | GPT |
|---|---|---|---|---|
| CC-E1a | Aplicar o módulo e comparar o esquema objeto a objeto | CONFORME | CONFORME | NÃO CONFORME: `current_grant` recriada |
| CC-E1b | A 2ª linha de ofício viola um CHECK depois de contador, lote, 1º ofício, tarefa, expedição e trâmite | CONFORME: nada fica | CONFORME: nada fica | CONFORME: nada fica |
| CC-E1c | Emissão por perfil sem a permissão e por órgão fora do escopo | CONFORME: PERFIL_SEM_OPERACAO e FORA_DO_ESCOPO; nenhum número consumido | CONFORME: NAO_AUTORIZADO nos dois | CONFORME: AUTH_NOT_CURRENT nos dois |
| CC-E1d | Emissão autorizada de um lote com 2 destinos, sem documento; repetir | CONFORME: 2 números, 2 ofícios, 2 tarefas, 2 expedições, 2 trâmites, 1 evento; a repetição não muda nada | CONFORME: as mesmas contagens, com 2 jobs | CONFORME: as mesmas contagens, sem tarefa na fila comum |
| CC-E1e | Reservar as duas tarefas, concluir uma, falhar a outra com a reação do módulo no mesmo batch; repetir a falha | CONFORME: REPETICAO na repetição. Reserva e conclusão escritas para o ensaio a partir do contrato | CONFORME: a repetição devolve a resposta registrada. Reação e falha escritas para o ensaio | CONFORME, na fila própria do módulo: a repetição dá VERSION_CONFLICT |
| CC-E1f | A fila comum aceita uma tarefa sem documento, pedido ou processo? | sim (`int_tarefas`) | sim (`int_job`) | não: o CHECK recusa. No log, o veredito CONFORME quer dizer que a sondagem confirmou a recusa esperada; na matriz, a recusa é um achado A CORRIGIR |

## 4. Leitura

- **Tabelas e relações próprias.** As três aceitaram as cinco ou seis tabelas do módulo e as chaves estrangeiras para pessoa, unidade e documento, e as três desfazem a emissão inteira quando uma linha falha (CC-E1b).
- **O que obriga a mexer no núcleo.** No Claude, nada. No Grok, nada neste ensaio, mas o vínculo genérico de documentos tem a lista de entidades fechada. No GPT, a visão de autorização e a fila comum. As listas fechadas em tabelas do núcleo (`doc_vinculo.entidade_tipo` no Grok; as capacidades de `current_grant` e o CHECK de `integration_job` no GPT) são o ponto que um catálogo resolve: o módulo registra a sua linha em vez de reconstruir o objeto do núcleo.
- **Custo de manutenção.** No Claude, a ferramenta obriga a gerar o dicionário e os diagramas de novo e confere as convenções do módulo novo (prefixo, anotações, índice das chaves). No Grok, o gerador de proteções acrescenta os gatilhos, mas a lista de tabelas só-acréscimo é escrita à mão. No GPT, a suíte tem contagens fixas que mudam a cada módulo.
- **O que falta nas três.** A reação de um módulo à conclusão ou à falha de uma tarefa não existe pronta no executor de nenhuma delas: em todas, o ensaio precisou escrevê-la. No Claude, isso é do P3 (reações R5 e o executor da fila).
