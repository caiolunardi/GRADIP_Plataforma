# Reexecução independente do mandato 12

22/11/2026, São Paulo.

## Fonte e método

PR #22, HEAD `5a21edc48f6466786d4473184ea81d8c04a4d5dd`, árvore `be40e806bde0e93cb2d42dc19ac5047ac25f85d4`. O conector GitHub forneceu o commit original, a árvore e 73 arquivos de delta a partir do checkout conferido `2a904de`. Cada delta foi conferido como blob Git; a árvore integral de 582 arquivos e o objeto assinado do commit foram reproduzidos. Checkout limpo antes/depois. A comparação `803dc8b..5a21edc` só contém docs/Contexto/evidências.

Node 24.18.0, npm 11.16.0, Windows x64, SQLite do Node 3.53.1. Wrangler 4.162.0 e dependências coincidem com a referência do autor. Foi reutilizada uma instalação externa existente, sem alterar dependências do checkout.

O Bash original não foi executado nesta máquina. A [transcrição Windows](reexecutar-windows.mjs) externa segue os passos do `reproduzir.sh` atual: DDL/dicionário/campos, conferência de migrations, banco vazio/reaplicação, P2 povoado, estado de 13 migrations, preflight JA_APLICADA, única pendência 0046, aplicação/reaplicação, catálogos e todas as 17 suítes.

A transcrição preserva a saída 1 do verificador DDL e continua os outros passos apenas para diagnóstico; o status final mantém a falha. **Não é uma execução global 0.** Não se alterou a asserção nem o fonte do autor para fazê-la passar.

## Comandos de reprodução local

Os programas ficam fora do checkout. `$checkout` é o SHA auditado; `$ferramentas` contém Wrangler 4.162.0. As pastas de trabalho devem ser novas.

```powershell
node .\reexecutar-windows.mjs $ferramentas isolado $checkout
node .\retestar_portabilidade.mjs $checkout $ferramentas $modelo14
node --no-warnings .\provas_independentes_m12.mjs $checkout $modelo14 $ferramentas
node .\diagnosticar_relogio.mjs
```

O último programa usa os checkouts-base e atual indicados em seu código; ajustar esses caminhos locais. O observador usa `--experimental-vm-modules`, mantém a condição original e acrescenta medições, sem escrever no checkout.

Variáveis de autenticação Cloudflare são removidas dos filhos. Telemetria desabilitada; registro/logs do Wrangler em pastas de trabalho próprias; todos os comandos D1 usam --local. Nenhuma chamada aos serviços reais do Google.

## Resultado funcional e ambiente

A execução integral inicial no ambiente isolado rodou 171 testes: 169 passaram e 2 falharam. Ambos os erros ocorreram ao criar D1 local com configurações temporárias no caminho de temporários do sandbox Windows, que contém `#!sandbox`; o Wrangler retornou internal error. Na primeira tentativa anterior, o registro global do Wrangler também estava fora da área gravável e foi redirecionado por WRANGLER_REGISTRY_PATH.

Reexecutaram-se **somente** as suítes afetadas, sem alterar fonte, versão ou expectativas, configurando TEMP/TMP para uma pasta própria e gravável. Elas passaram: `p3_gmail_0046` 1/1; `p3_transicao_0042` 2/2. A recuperação ao trocar apenas os temporários sustenta a classificação como limitação do ambiente; a causa interna exata do SDK não foi demonstrada.

Resultado consolidado: **171/171**, 134 registros de casos. Os 125 registros da execução integral e os 10 do reteste estão preservados separadamente. Ao consolidar, não se duplicou a linha idêntica de imutabilidade que a suíte de expansão já havia emitido antes de falhar; nenhum registro original foi retirado.

A [suíte completa](SUITE_MANDATO_12.txt) conserva as duas falhas iniciais e os TAPs dos retestes. A [matriz](MATRIZ_CONSOLIDADA.jsonl) identifica os resultados consolidados. O [resumo](RESUMO_MANDATO_12.json) registra a origem por arquivo.

| Conferência | Resultado |
|---|---|
| Dicionário/diagramas e campos | conferidos |
| Migrations | 77/77 |
| D1 vazio e reaplicação | 14 migrations; sem pendências; catálogo 5/5 |
| Expansão no ambiente local de homologação | 8 → 13 → 14; somente 0046 pendente; catálogo 5/5 |
| P3 povoado, teste dedicado | preservação de linhas, histórico, identidades/sessões; FK/checksums; 13 arquivos inalterados; aprovado no reteste |
| Provas adicionais | 6/6 |

## C13g do verificador DDL

A execução isolada do verificador geral terminou com 1, exclusivamente por C13g. As outras conferências/cenários/planos do seu relatório não acusaram falha. A execução inicial anterior do mesmo fonte havia passado; outras repetições falharam no mesmo C13g.

Observações com a asserção preservada:
- base `2a904de`, duas execuções: instante SQLite 1 ms anterior ao JavaScript antes do batch;
- HEAD, duas execuções: 2 ms e 1 ms anteriores;
- nas quatro: instante entre as leituras SQLite antes/depois, SUCESSO, datas gravadas iguais e zero marcas.

[Saída original Windows](DDL_ORIGINAL_WINDOWS.txt) · [Medições](DIAGNOSTICO_C13G.json). O observador não comprova precisão absoluta do relógio externo; comprova a inconsistência da comparação entre referenciais neste ambiente. O ajuste recomendado está no parecer N-01.

## Provas adicionais

[Programa](provas_independentes_m12.mjs) · [JSONL](provas_independentes.jsonl): concorrência do mesmo sujeito, disputa sintética por admissão, rollback de login, desbloqueio sem reviver cookie, confirmação de vínculo na escrita e revogação do gestor antes de admitir outra conta.

Os registros não contêm tokens. Dois erros iniciais nas próprias fixtures do auditor foram corrigidos antes da execução válida: código de consulta não existente substituído por operação de teste existente, e revogação simulada preenchendo o ator exigido pelo CHECK. Não eram falhas do código auditado.

## Limites

A evidência cobre D1 local e Google simulado. Não comprova cookies/CORS no navegador real, acesso Google ao Web App, token real do Apps Script, política institucional, quotas/CPU ou recuperação remota.

A incompatibilidade DOMAIN/Gmail é uma conclusão estática de configuração apoiada na documentação Google, não uma recusa remota observada. O parecer separa esse impedimento do resultado do login e da 0046. Nada foi publicado ou aplicado remotamente pelo auditor.
