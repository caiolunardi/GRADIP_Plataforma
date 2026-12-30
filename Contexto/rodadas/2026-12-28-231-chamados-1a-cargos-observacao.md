# Rodada 231 — Chamados, etapa 1A: cargos, configuração e alcance em observação

**Mandato CHAMADOS-IMP-1A01**, recebido em 27/12/2026 às 22h54 de Brasília. Base `main` em `6f1fe8315c6f24ef0b6d04df51bac89d039380bf`, branch `feat/chamados-1a-cargos-observacao`. Implementado pelo Claude. Entrega para no PR em rascunho: sem merge, publicação, migration remota, chave real, consulta a cadastro institucional, envio ou Apps Script.

## Retomada

- O [PR #153](https://github.com/caiolunardi/GRADIP_Plataforma/pull/153) (Frente A) foi aceito e integrado em 27/12/2026 às 22h43 de Brasília. **Integração não é publicação.**
- A arquitetura, o cronograma e a maquete da REV-02 não mudaram. O pacote e as somas seguem iguais.
- Frentes B e C, etapa 1B e seguintes continuam sem autorização.

## O que foi feito

| Parte | Onde |
|---|---|
| Migration 0081: 14 tabelas, uma visão, catálogos e 13 operações. Só cria | `migrations/0081_ate_cargos_e_configuracao.sql`, gerada de `docs/banco/ddl/proposta/81_ate.sql` |
| Módulo `ate`: cargos, setor do serviço, destinos, prazos, afastamentos, cadastros e leitura da observação | `worker/banco/modulos/ate.mjs`, `worker/banco/ate-regras.mjs` |
| Autoridade por cargo e chave por operação no caminho comum | `worker/banco/unidade.mjs`, `worker/banco/servico.mjs` |
| Trava entre Graduação e Contabilidade também ao dar menu | `worker/banco/modulos/ace.mjs`, reação do `ate` |
| Inventário e medição do alcance | `worker/banco/alcance-declaracoes.mjs`, `worker/banco/alcance.mjs`, `scripts/inventario-alcance.mjs` |
| Telas Cargos e Serviços e destinos | `src/modules/cargos.js`, `src/modules/servicos-destinos.js`, `src/modules/chamados-1a.js`, `src/ui/ate.js`, `src/design/cargos.css` |
| Rotas e chave no portal | `laboratorio/trt-demo/worker.mjs`, `src/main.js`, `src/pages/render.js`, `src/modules/catalog.js` |

Uso, chave, ordem de publicação, volta, decisões e limites: [docs/chamados/etapa-1a](../../docs/chamados/etapa-1a/README.md). Dados: [módulo `ate`](../../docs/banco/dominios/atendimento/README.md).

## Decisão do responsável nesta rodada

O mestre pode chefiar um setor, com a trava do Financeiro (27/12/2026, 23h11). Registrada em [DECISOES.md](../DECISOES.md).

## Paridade com o legado

O legado não tinha cargo, distribuição nem alcance por pedido, então não há regra antiga a reproduzir nas telas novas. O contrato existente que a 1A toca é a separação entre Graduação e Contabilidade na 2ª via do BUSP (BUSP-R10, `busp_menus_exclusivos`, N-03). Ele foi preservado. A trava nova soma-se a ele. Provas: as suítes `p4_busp*` sem alteração e `ate_segregacao.test.mjs`.

## Catálogo

Eram 189 operações no código. São 202, com as 13 do `ate`. Nenhuma operação antiga mudou de código, exigência ou natureza. O banco tem 226 registros, 24 deles sem código, todos explicados no [inventário](../../docs/chamados/etapa-1a/INVENTARIO_ALCANCE.md).

## Provas locais

Detalhe por requisito, com comando e limite, na [matriz de aceite](../../docs/chamados/etapa-1a/MATRIZ_DE_ACEITE.md).

| Verificação | Resultado |
|---|---|
| Testes novos: 49 de banco, 10 de tela e 1 jornada no navegador | Passaram |
| Suítes dos sete formulários com a chave desligada e com conta de chefia | 106 de 106 em cada |
| Demais suítes de banco, serviços e laboratório | Passaram |
| `node scripts/verificar.mjs --etapa frontend` | 268 de 268 |
| Suítes de navegador que já existiam | 22 de 23 passaram |
| P4 | 469 de 469 |
| DDL e migrations (`conferir`) | Sem divergência |

**A que não passou localmente.** `tests/trt/browser.test.mjs` para na espera das animações da tela do gerenciador até o limite de 180 segundos. A base `6f1fe83`, sem nenhuma mudança desta rodada, para no mesmo ponto neste computador, com o Chromium instalado aqui. Na CI da base ela passou. Não é tratada como aprovada localmente: vale o resultado do contêiner e da CI, que usam o navegador fixado pelo projeto.

`tests/setores/browser.test.mjs` só procura o navegador no local padrão do Playwright e precisou desse caminho para rodar aqui. Passou.

**Herdado, não repetido:** auditoria da arquitetura, maquete, provas da Frente A e a CI da base ([execução 52204247890](https://github.com/caiolunardi/GRADIP_Plataforma/actions/runs/52204247890)). O verde da base não certifica a 1A.

Os resultados da CI e da validação em contêiner do SHA final ficam na descrição do PR, para não gerar outro commit.

## Achados

1. Na 2ª via do BUSP e no Painel Financeiro, a permissão dada ao setor mostra o menu às pessoas dele, mas as operações respondem `PERFIL_SEM_OPERACAO`. É anterior à 1A. Não foi mudado, porque alteraria o acesso atual.
2. `BUSP.PAINEL.RESUMO` exige o menu da Graduação no código, e a arquitetura §13.3 a coloca no Financeiro. O inventário segue o código.
3. `ImportarPessoas.ps1 -AtualizarPortais` recompõe a configuração do Worker e desligaria a chave. O `publicar.ps1` a conserva.

## Próximas decisões

1. Revisão independente do GPT e aceite do responsável.
2. Integração e publicação, com autorizações separadas. Migration 0081 antes do Worker, chave desligada. O adaptador não muda.
3. Janela para a [semana de observação](../../docs/chamados/etapa-1a/OBSERVACAO.md). **Pendente: nenhum dia real foi observado.**
4. A 1B depende dessa semana e de chefia em exercício em todo setor que recebe pedido.

Não repetir a auditoria de arquitetura, a maquete ou as suítes sem mudança relevante ou falha específica.
