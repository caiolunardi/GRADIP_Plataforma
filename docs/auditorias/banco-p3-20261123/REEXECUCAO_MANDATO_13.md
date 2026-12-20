# Reexecução independente — Mandato 13

23/11/2026. Revisão `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`, código `d60b798f20e3dff840fe6b67b7547c5cd173549e`. Resultado: **saída 0, 178/178 testes, 140 casos**.

## Ambiente e fontes

Confira [versoes.json](evidencias/versoes.json) e [RESUMO_MANDATO_13.json](RESUMO_MANDATO_13.json). Executado em Linux x64, Node v24.22.3, npm 11.19.1 e Wrangler 4.162.0. O autor usou Node v22.23.4; não se atribui essa versão à reexecução independente.

O acesso de rede ao Git foi substituído, no ambiente do auditor, pela leitura dos blobs pela API conectada do GitHub. Foram verificados os 601 arquivos, a árvore e o objeto do commit; o checkout reconstruído corresponde ao SHA original e permaneceu limpo. Os objetos da base `2a904de` necessários ao teste da 0046 também foram reconstruídos e conferidos. Não houve alteração no roteiro, nos testes ou no código do autor.

## Comando original

Num clone completo com Git, Node 22.13 ou superior e uma pasta de trabalho vazia:

```bash
git checkout --detach 5c8376cb7e91fdb9c7008b9771c09eafba9c30a4
bash docs/banco/ensaios/p3-local/reproduzir.sh /tmp/gradip-m13-trabalho /tmp/gradip-m13-saidas
```

Na execução do auditor foi reutilizada uma instalação externa e conferida do Wrangler 4.162.0 por `WRANGLER_FERRAMENTAS`. O registro do Wrangler foi direcionado à pasta de auditoria por `WRANGLER_REGISTRY_PATH`. Variáveis alternativas `CF_API_TOKEN`, `CF_API_KEY`, `CF_EMAIL` foram removidas antes da execução; o roteiro remove as `CLOUDFLARE_*`. Somente D1 local e dados fictícios foram usados. Não foi acionado GitHub Actions.

`saida_roteiro.txt` contém 0. [etapas.jsonl](evidencias/etapas.jsonl) registra 11 etapas com 0. O [resumo da matriz](RESUMO_MANDATO_13.json) confere os 178 testes com os rodapés dos 18 TAPs; os controles de relógio ficam separados e não inflam a contagem.

## Provas adicionais

```bash
node docs/auditorias/banco-p3-20261123/provas_independentes.mjs /caminho/do/checkout/auditado
```

Resultado: [6/6](provas_independentes.jsonl). A fachada do adaptador é a real; os serviços Google são simulados pelo apoio de testes da revisão auditada. IDs e conteúdo são fictícios. Os testes não avaliam CORS, disponibilidade da implantação anônima, audiência real do token ou cotas do Google.

## Preparação local para o responsável

[preparar_p3_m13.ps1](preparar_p3_m13.ps1) é uma cópia do invólucro anterior, mudando somente o SHA fixado de `2a904de` para `5c8376c`. Não altera o checkout principal; exporta o código para uma nova pasta privada, gera configuração, faz `deploy --dry-run` e prepara a consulta sem executá-la remotamente.

O núcleo Node desse invólucro foi extraído e executado no Linux com uma prova P2 **fictícia**, fora do Git: configuração e empacotamento OK, consulta pronta, **zero operações remotas**. A chamada PowerShell 5.1 completa não foi executada nesta máquina Linux. O novo preparo não torna os invólucros antigos de aplicação/preflight compatíveis com a 0046.

[Resultado do preparo equivalente](evidencias/preparo_equivalente.json) · [Parecer](REAUDITORIA_MANDATO_13.md)

## Integridade das evidências

[MANIFESTO_SHA256.json](MANIFESTO_SHA256.json) lista os hashes das evidências publicadas. Foram preservados os arquivos originais de saída do roteiro; o roteiro já troca a pasta de trabalho por `<trabalho>`. O caminho próprio desta máquina, quando existente em metadados complementares, foi substituído. Não se publicam prova P2 real, UUID ou conta institucional, tokens, chaves ou configurações privadas.


[Comando do próximo preparo local](PROXIMO_PASSO.md).
