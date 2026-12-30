# Parecer técnico — terceira proposta GRADIP

**Veredito: APTA_PARA_AUDITORIA_COMPARATIVA.** O [PR #11](https://github.com/caiolunardi/GRADIP_Plataforma/pull/11) contém a entrega histórica, o levantamento do legado, o esquema revisado e as evidências da execução integral da suíte publicada em SQLite e D1 local. A cobertura de regras acadêmicas e das integrações tem as ressalvas abaixo. O veredito autoriza a comparação técnica do candidato dentro do mandato documental e sintético.

## A — Seis falhas de partida

| Falha | Resultado | Restante |
| --- | --- | --- |
| Engenharia reversa parcial | Investigação dos 11 diretórios, quadro de versões, 49 regras ancoradas, 28 fichas de fontes e 233 caminhos no catálogo | Gerenciadores ausentes, layouts/fórmulas e implantação efetiva conferíveis só com novas fontes |
| Modelo incompleto | Revisão incorpora alternativas de currículo, itens, caso e sessões, diploma/análise, horário e publicação | Protocolo provisório, correção de colação, requisitos completos e fluxos administrativos ainda têm lacunas |
| Integridade insuficiente | 006–008 verificados nos dois bancos, incluindo vínculos, subtipo, unicidade, rollback e reconstrução de pai referenciado | Casos de colação preexistentes em 005 precisam de mapeamento explícito. Equivalência curricular completa continua pendente |
| Segurança incompleta | D1/SQLite validaram revogação e escopo. Worker local verificou leitura, escrita e projeção por concessão | OIDC, sessão, autorização institucional de arquivos e cobertura de todos os módulos são condições para dados reais |
| Ausência de D1 | 22/22 cenários em Miniflare/workerd, com DDL, batches, Worker e métricas de cinco operações | Desempenho, restauração e limites de produção exigem prova própria |
| Publicação incompleta | 36 entradas literais recuperadas, 28 hashes e agregado histórico reproduzidos. SQL, testes e logs Linux versionados | Avaliar a adequação de domínio em auditoria independente |

## B — Legado e fontes

A matriz fixa o legado em a08959c557bce551907e75f1db3e1183c5647064. Confirma separadamente fontes versionadas, inferências, comportamento proposto e divergências. O código disponível do formulário de exclusão registra situação por disciplina. O painel conta e-mails distintos com disciplina não concluída. Habilitação tem dois contadores não equivalentes. Grade visual atual e publicação por snapshot são dois contratos. O conjunto consultado inclui bibliotecas compartilhadas e gerenciadores de habilitações e trancamento total. O estado efetivamente implantado e planilhas institucionais não foram verificados. [Matriz](MATRIZ_RASTREABILIDADE.md) e [inventário](revisao/INVENTARIO_LEGADO.md).

## C — Arquitetura

O esquema original declara 36 tabelas e o teste histórico contava 37 com sqlite_sequence. A revisão mantém pessoa, vínculo, conta, concessão, currículo, solicitação, grade, documento e outbox. Acrescenta 12 tabelas líquidas para declarar detalhes, separar texto restrito, versionar alternativas, desdobrar caso/análise/diploma, modelar horários e publicação e guardar asserções de lote. M00 confirmou 48 tabelas antes da extensão 003 nos dois bancos. [Modelo e invariantes](revisao/MODELO_REVISTO.md).

## D — Evidência

- **SQLite histórico:** 36/36 na baseline e 10/10 no complemento. As suítes foram reexecutadas em Linux pelo verificador que fecha a conexão na cópia de teste. [Log](evidencias/r0-sqlite-historico-linux.log).
- **SQLite revisado:** 21/21 em node:sqlite 3.53.4, incluindo a instalação do zero, as transações, concorrência, autorização e reconstrução com FKs. [Log](evidencias/r4-sqlite-revisao-linux.log).
- **D1 local e Worker:** 22/22 em Miniflare 5.20261113.0-beta e workerd 2026-11-13. W01 executou Request/Response com identidade sintética. A primeira execução D1 mostrou que o runtime bloqueava `integrity_check`. Os testes finais usam `quick_check` no D1 e conferem as FKs e valores exatos nos dois bancos. SQL 006–008 preservado. [Primeira execução](evidencias/r5-d1-primeira-execucao-linux.log) · [Log final](evidencias/r5-d1-worker-linux.log).
- **Validação e migração:** 12/12 entradas e 6/6 controles de transformação. MIG02 verificou staging de 11 linhas, rollback do lote e repetição sem duplicar linhagem em ambos os bancos. O lote de staging não altera os pedidos. [Migração](revisao/GOOGLE_MIGRACAO.md).
- **Custo sintético:** cinco lotes medidos. Por exemplo, exclusão com dois itens consumiu 30 linhas lidas e 33 escritas no lote de mutação. O relatório delimita o custo da amostra e o que falta medir. [Custos](revisao/INFRA_CUSTOS.md).

## E–G — Riscos, comparação e decisões

Os riscos técnicos mais próximos são equivalência curricular e de colação, identidade provisória e escopo de dados sensíveis. Claude detalha as correções de protocolo, o encaminhamento, as habilitações e as saídas acadêmicas de diplomas. Grok documenta concessões por tipo de solicitação, encerramento de sessões e sua própria prova de D1. A terceira demonstrou seus contratos, incluindo a reconstrução de uma tabela-pai referenciada e controle de acesso em Request/Response do Worker local. [Riscos](LACUNAS_E_EXCECOES.md) · [Comparativo](revisao/COMPARACAO_ATUALIZADA.md).

A instituição precisa decidir: versão de oráculos acadêmicos e gerenciadores; identidade de egressos, cadastros provisórios e contas de setor; escopo administrativo e dados por campo; semântica de revisão D3 e publicação de grade; finalidade, retenção, custódia, jurisdição e termos de processamento; RPO/RTO, backups; plano Free ou Paid após medições simuladas e autorizadas. A decisão D-016 só orienta a investigação. A liberação de uma etapa futura depende de auditoria da versão e aprovação humana.

## H — GitHub e gates

O PR #11 permanece em rascunho na branch `chatgpt/arquitetura-banco-independente-20261114`. O checkpoint independente `42e13928dabb95753999acbbc06393f73235ab19` e o agregado das 28 entradas continuam verificáveis. Os arquivos de retomada foram acrescentados em `docs/banco-chatgpt/`. [Checkpoints e SHAs](CHECKPOINTS.md) · [Manifesto](MANIFESTO_ARTEFATOS.md).

| Gate | Situação | Condição |
| --- | --- | --- |
| G0 — publicação | PASS | Pacote histórico e artefatos produzidos para entrega versionados com hashes |
| G1 — cobertura | PASS para fontes acessíveis | 11 módulos, matriz, fichas, divergências e lacunas explícitas |
| G2 — modelo revisado | PASS no recorte proposto | Consistência negativa exercitada. Lacunas de domínio e reconciliação de dados legados registradas |
| G3 — segurança | PASS em laboratório | Leitura, escrita, escopo, projeção e revogação com identidade sintética. Homologação de identidade e arquivo continua pendente |
| G4 — SQLite | PASS | 36/36 e 10/10 históricos mais 21/21 revisados |
| G5 — D1 local | PASS | 22/22 com DDL completo, batches e Worker W01 |
| G6 — evolução | PASS em laboratório | Base limpa e populada, falha atômica, rebuild pai/filha, 008 posterior e verificação de integridade |
| G7 — integração/migração | PASS no recorte sintético | Contratos de falha, staging de exclusão e lease de job demonstrados. Carga final e Workspace reais seguem pendentes |
| G8 — comparação | PASS documental | HEADs confirmados, estudo separado de resultados relatados e provas desta rodada |
| G9 — entrega | PASS de publicação | Somente o PR #11 e a branch existente. Sem merge |

## I — Continuidade

1. Auditor independente reproduz os logs e confronta as três propostas com os mesmos contratos.
2. Completar oráculos para colação, exclusão, trancamento, currículos e indicadores, com as fontes autorizadas.
3. Deliberar identidade, custódia, retenção e residência antes de uma prova supervisionada. Dimensionamento, restauração e integração real dependem do ambiente que a USP aprovar.
