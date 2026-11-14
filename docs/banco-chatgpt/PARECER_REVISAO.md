# Parecer técnico — terceira proposta GRADIP

**Veredito: INCOMPLETA.** O PR [#11](https://github.com/caiolunardi/GRADIP_Plataforma/pull/11) contém o pacote original, o aprofundamento do legado e o candidato SQL revisado com suas suítes. A validação da revisão ficou condicionada à execução local do schema, das transações de negócio e do Worker, interrompida pela indisponibilidade do executor. A sonda executada estabelece um caminho reproduzível do binding D1, com escopo mínimo.

## A — Seis falhas de partida

| Falha | Resultado | Restante |
| --- | --- | --- |
| Engenharia reversa parcial | Investigação dos 11 diretórios, quadro de versões, 49 regras ancoradas, 28 fichas de fontes e 233 caminhos no catálogo | Gerenciadores ausentes, layouts/fórmulas e implantação efetiva conferíveis só com novas fontes |
| Modelo incompleto | Revisão incorpora alternativas de currículo, itens, caso e sessões, diploma/análise, horário e publicação | Protocolo provisório, correção de colação, requisitos completos e fluxos administrativos ainda têm lacunas |
| Integridade insuficiente | 005 reexecutada, 006–008 acrescentam escopo, imutabilidade, relações e rebuild proposto | Reexecutar cenário de rebuild de pai e DDL integral; reconciliar bases 005 com casos de colação |
| Segurança incompleta | Projeções, grants por vínculo/unidade/operação, guarda transacional e segregação de texto modeladas | Rodar SQLite/D1/Worker; políticas de identidade institucional e escopo de campos, objetos e operações pendentes |
| Ausência de D1 | Sonda do binding D1 local via Miniflare/workerd passou | G5 exige schema completo e transações da arquitetura. A sonda não encerra esse gate |
| Publicação incompleta | 36 entradas literais publicadas, 28 individuais e hash agregado verificados. SQL histórico, revisado, testes e evidências integram o PR | A evidência do laboratório revisado deve ser acrescida em nova etapa após execução real |

## B — Legado e fontes

A matriz fixa o legado em a08959c557bce551907e75f1db3e1183c5647064. Confirma separadamente fontes versionadas, inferências, comportamento proposto e divergências. O código disponível do formulário de exclusão registra situação por disciplina. O painel conta e-mails distintos com disciplina não concluída. Habilitação tem dois contadores não equivalentes. Grade visual atual e publicação por snapshot são dois contratos. O conjunto consultado inclui bibliotecas compartilhadas e gerenciadores de habilitações e trancamento total. O estado efetivamente implantado e planilhas institucionais não foram verificados. [Matriz](MATRIZ_RASTREABILIDADE.md) e [inventário](revisao/INVENTARIO_LEGADO.md).

## C — Arquitetura

O esquema original declara 36 tabelas e o teste histórico contava 37 com sqlite_sequence. A revisão mantém pessoa, vínculo, conta, concessão, currículo, solicitação, grade, documento e outbox. Acrescenta 12 tabelas líquidas para declarar detalhes, separar texto restrito, versionar alternativas, desdobrar caso/análise/diploma, modelar slots e publicação e guardar asserções de lote. 48 é a contagem estática proposta antes da extensão 003, sem usar a contagem como critério de mérito. As partes de proteção e decisão são gates independentes. [Modelo e invariantes](revisao/MODELO_REVISTO.md).

## D — Evidência

- SQLite histórico: **36/36** no baseline e **10/10** no complemento. O baseline literal do Windows reportou as asserções aprovadas e depois erro de limpeza. Ao fechar a conexão apenas na cópia temporária, ambos encerraram com saída 0. [Log R0](evidencias/r0-reexecucao.json).
- D1 local: **1 sonda** com batch de criação de tabela STRICT, uma inserção e uma leitura. A sonda usou Miniflare 5.20261113.0-beta e workerd 2026-11-13. Metadados agregados no lote: 3 linhas lidas, 3 escritas e 8.192 bytes. [Log](evidencias/r5-sonda-workerd.txt).
- Validação em V8: **12/12** casos de entrada, sem SQLite ou Worker. Migração sintética da exclusão: **6/6** controles, 11 linhas, dois pedidos, uma duplicata idêntica, seis conflitos e uma rejeição por chave ausente. As quatro linhas prontas incluem a duplicata. [Serviço](evidencias/r4-validacao-v8.json) e [migração](evidencias/r7-migracao-sintetica.json).
- Worker da proposta, autorização no banco, concorrência revisada, rollback amplo e migrations 006–008: **NAO_EXECUTADO / BLOQUEADO_POR_AMBIENTE**. Publicar logs após reprodução e classificar cada cenário separadamente. A evidência histórica do SQL 005 não se estende ao 006. [Matriz de testes](revisao/TESTES_E_EVIDENCIAS.md).

## E–G — Riscos, comparação e decisões

Os riscos técnicos mais próximos são equivalência curricular e de colação, identidade provisória e escopo de dados sensíveis. O conjunto das lacunas classifica gravidade/probabilidade e consequência. O Claude representa correção de protocolo, encaminhamento, habilitações, regras e casos de diploma com mais fidelidade explicitada. O Grok reporta validação D1 mais ampla e verificação de autorização dentro do batch. A terceira conserva relações explícitas, outbox simples e congelamento verificável. Nenhuma proposta recebe decisão de adoção aqui. [Riscos](LACUNAS_E_EXCECOES.md) e [comparativo](revisao/COMPARACAO_ATUALIZADA.md).

A instituição precisa decidir: versão de oráculos acadêmicos e gerenciadores; identidade de egressos, cadastros provisórios e contas de setor; escopo administrativo e dados por campo; semântica de revisão D3 e publicação de grade; finalidade, retenção, custódia, jurisdição e termos de processamento; RPO/RTO, backups; plano Free ou Paid após medições simuladas e autorizadas. A decisão D-016 só orienta a investigação. A liberação de uma etapa futura depende de auditoria da versão e aprovação humana.

## H — GitHub e gates

Branch `chatgpt/arquitetura-banco-independente-20261114`, PR #11 em rascunho. Checkpoint `42e13928dabb95753999acbbc06393f73235ab19`; R0 `2ce38c9fe7b6c6ebcb89f7d1a0696af842fb952b`; R1 `da3be8f0e8ca56f805c8d222b69256bb562d5c6d`; evolução `ad6645487f953a358ac4bfc48d59d4434c643b5c`; o commit deste parecer contém consolidação, comparação, comandos e status. O escopo permitido é docs/banco-chatgpt. O próximo passo da aprovação técnica dependerá da prova do checkout final. [Checkpoints](CHECKPOINTS.md) e [manifesto](MANIFESTO_ARTEFATOS.md).

| Gate | Situação | Condição |
| --- | --- | --- |
| G0 — publicação | PASS | Pacote histórico e artefatos produzidos para entrega versionados com hashes |
| G1 — cobertura | PASS para fontes acessíveis | 11 módulos, matriz, fichas, divergências e lacunas explícitas |
| G2 — modelo revisado | PARCIAL | Correções no candidato SQL, família de cenários negativos sem execução completa |
| G3 — segurança | PARCIAL | Contratos, segregação e validação de entrada. SQL/Worker e identidade real pendentes |
| G4 — SQLite | PARCIAL | Suítes históricas aprovadas. Suíte SQLite revisada bloqueada |
| G5 — D1 local | BLOQUEADO_POR_AMBIENTE | Sonda positiva. DDL e transações do candidato aguardam execução |
| G6 — evolução | BLOQUEADO_POR_AMBIENTE | Rebuild/rollback/segunda evolução escritos, sem prova completa |
| G7 — integração/migração | PARCIAL | Transformação sintética aprovada. Carga, reconciliação de jobs e Workspace reais pendentes |
| G8 — comparação | PASS documental | HEADs confirmados, estudo separado de resultados relatados e provas desta rodada |
| G9 — entrega | PASS de publicação | Somente o PR #11 e a branch existente. Sem merge |

## I — Continuidade

1. Reproduzir R0 e confirmar o manifesto do checkout.
2. Executar 006–008 e todas as famílias da suíte em SQLite e D1/outros ambientes locais admitidos, inclusive W01 com identidade sintética. Classificar e corrigir comportamentos divergentes por caso.
3. Completar oráculos do legado para os fluxos com maior impacto. A decisão sobre grade, protocolo de colação e egressos muda o modelo.
4. Comparar as propostas com a mesma suíte de contratos e critérios. Revisão humana e deliberações acerca de dados institucionais antecedem quaisquer recursos remotos.
