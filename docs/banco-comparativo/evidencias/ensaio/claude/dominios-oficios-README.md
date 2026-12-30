# Ofícios (ensaio do confronto)

> **Estado: ENSAIO DESCARTÁVEL (15/11/2026).** Este arquivo só existe na cópia local usada pelo confronto das propostas de banco (mandato 03). Não é proposta de módulo, e o processo real ainda tem as decisões abertas da ideia do legado.

## 1. Módulos e tabelas

O módulo `ofi` está em [ddl/proposta/50_ofi.sql](../../ddl/proposta/50_ofi.sql), com seis tabelas: `ofi_contadores`, `ofi_lotes`, `ofi_oficios`, `ofi_expedicoes`, `ofi_tramites` e `ofi_escopos_emissao` (órgãos pelos quais cada atribuição pode emitir, no padrão de `gh_escopos_edicao`).

## 2. Fluxo

A equipe emite um lote (OFI.LOTE.EMITIR). No mesmo batch, o serviço reserva um número por destino no contador do órgão e do ano, grava os ofícios em RASCUNHO, sem documento, e pede uma tarefa GMAIL.RASCUNHO.CRIAR por destino. O adaptador reserva as tarefas (INT.TAREFA.RESERVAR) e devolve o desfecho (INT.TAREFA.CONCLUIR). A reação de `ofi`, no mesmo batch da conclusão, grava o desfecho em `ofi_expedicoes` e um trâmite.

## 3. Dependências

Para baixo: `ins` (órgão e destino), `pes` (quem emite e o destinatário), `doc` (documento opcional), `int` (fila) e `aud` (eventos). Nenhum módulo depende de `ofi`.
