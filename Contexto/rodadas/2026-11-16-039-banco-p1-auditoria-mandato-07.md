# Rodada 039 — Auditoria independente do Mandato 07

**Data:** 16/11/2026, São Paulo. **Fase:** P1, preparação da prova remota. **Resultado:** correções de execução verificadas localmente. Roteiro apto para o ensaio no D1 descartável após G0 e autorização específica. O aceite do P1 depende das provas remotas e da conferência independente dos registros de recuperação e exclusão.

Auditei o PR #20 em `e330bd670852d07a60c30ccbd8e6aca740276cd7`, com checkout completo e limpo e a árvore Git conferida. Entre o SHA testado pelo autor, `10d3ab73b8de68b1a2bff601bfe51409863ab704`, e o final, os 30 arquivos alterados são evidências e registros de contexto. Reexecutei a ferramenta do SHA final. [PR #20](https://github.com/caiolunardi/GRADIP_Plataforma/pull/20) · [Rodada 038](https://github.com/caiolunardi/GRADIP_Plataforma/blob/e330bd670852d07a60c30ccbd8e6aca740276cd7/Contexto/rodadas/2026-11-16-038-banco-p1-mandato-07-roteiro-remoto-corrigido.md) · [Relatório do Mandato 07](https://github.com/caiolunardi/GRADIP_Plataforma/blob/e330bd670852d07a60c30ccbd8e6aca740276cd7/docs/banco/ensaios/P1_REMOTO.md#L433)

## Reexecução independente

| Ensaio | Resultado | Código |
| --- | --- | --- |
| `p1-local/reproduzir.sh` | 41 de 41 itens e 10 de 10 controles | 0 |
| Comparação das saídas do P1 local | 12 de 12 arquivos equivalentes pelo comparador do ensaio | 0 |
| `prova_remota.ps1 -Modo Local`, dez etapas, incluindo Worker simulado e limpeza local | 55 de 55 itens, com os mesmos critérios e resultados da matriz publicada | 0 |
| `controle_remoto.mjs`, com as saídas publicadas e com as saídas da nova execução | 32 de 32 em cada execução, com Wrangler fictício | 0, 0 |

Ambiente Linux x64, Node v22.23.4, npm 10.9.9, Wrangler 4.162.0, Miniflare 5.20261113.0-beta, workerd 1.20261113.1 e PowerShell 7.7.0. Conferi as somas dos 54 arquivos do ensaio D1 local e dos 100 do roteiro PowerShell. A execução em Windows PowerShell 5.1 ficou fora desta reexecução.

A revisão automática interrompeu a primeira tentativa do PowerShell ao detectar um acesso a `workers.cloudflare.com`. Identifiquei no Miniflare fixado a busca de `/cf.json` para popular `request.cf`. Reexecutei a partir de uma pasta vazia com `NODE_ENV=test`, que usa os metadados padrão locais do Miniflare, e com a telemetria do PowerShell desativada. Todos os ensaios usaram dados fictícios, e a conta institucional ficou fora da execução.

A recuperação local confirmou a necessidade de reordenar a cópia SQL. A carga direta no banco vazio terminou com código 1 e `no such table: main.gh_grupos`. Após reordenação, a carga teve código 0, retrato igual ao ponto escolhido, `integrity_check` igual a `ok` e zero violações de chave estrangeira.

## Correções verificadas

- Comparei os formatos de identidade do roteiro com o código do Wrangler 4.162.0 e conferi, nos testes, o uso das respostas originais, a persistência da identidade confirmada e a ocultação dos identificadores nas evidências.
- No caso de nome igual com UUID diferente, as etapas de escrita, recuperação e limpeza pararam após a consulta da lista. Na recuperação positiva, a consulta da linha de controle foi seguida por `whoami`, `d1 list` e `d1 info` imediatamente antes do `restore`. Com a alteração de controle falha, a chamada de restauração ficou ausente.
- Na limpeza positiva, conferi a sequência `whoami`, `d1 list`, `d1 info`, `d1 delete` e nova `d1 list`. Os controles de lista inválida ou banco ainda listado produziram parada. [Guarda de alvo](https://github.com/caiolunardi/GRADIP_Plataforma/blob/e330bd670852d07a60c30ccbd8e6aca740276cd7/docs/banco/ensaios/p1-remoto/etapa.mjs#L151) · [Recuperação e limpeza](https://github.com/caiolunardi/GRADIP_Plataforma/blob/e330bd670852d07a60c30ccbd8e6aca740276cd7/docs/banco/ensaios/p1-remoto/etapa.mjs#L503)

## Ressalva de aceite — cobertura da matriz

A matriz verifica se há pelo menos um `alvo-confirmado` por etapa. A recuperação remota tem dois pontos obrigatórios, antes do selo e imediatamente antes do `restore`. A matriz também usa o modo de cada registro de Time Travel e de limpeza para escolher seus critérios. Testei as três omissões abaixo com saídas fictícias reunidas para exercitar apenas a matriz. O cenário de referência simulado passou com 55 de 55 e código 0.

| Variação da evidência fictícia | Resultado observado |
| --- | --- |
| Retirar só o `alvo-confirmado` de `restaurar pelo Time Travel` em `07-recuperacao.jsonl` | 55 de 55, código 0 |
| Trocar a evidência de recuperação pela local, preservando a confirmação remota antes do selo | 53 de 53, código 0 |
| Trocar o registro final de limpeza pelo local, preservando a confirmação remota do alvo | 55 de 55, código 0 |

A guarda do executável permanece presente e foi exercitada na sequência acima. Trato a lacuna como ressalva de evidência. No aceite do P1, confira os dois registros de alvo na recuperação, a alteração de controle antes e sua ausência depois, e os registros remotos de exclusão e listagem posterior. [Validação por etapa](https://github.com/caiolunardi/GRADIP_Plataforma/blob/e330bd670852d07a60c30ccbd8e6aca740276cd7/docs/banco/ensaios/p1-remoto/matriz_remota.mjs#L45) · [Validação de recuperação e limpeza](https://github.com/caiolunardi/GRADIP_Plataforma/blob/e330bd670852d07a60c30ccbd8e6aca740276cd7/docs/banco/ensaios/p1-remoto/matriz_remota.mjs#L143)

**Complemento para Claude.** A partir de `e330bd6` no PR #20, faça a matriz exigir os dois pontos de confirmação da recuperação remota e a correspondência do modo de Time Travel e de limpeza com o modo da prova. Acrescente os três controles negativos acima e mantenha um controle positivo de cada modo com evidências coerentes. Reexecute os controles usando as saídas locais publicadas e registre o SHA e os resultados em `Contexto/`. O escopo é a matriz e seus controles.

## Retomada do P1

G0 e autorização específica seguem pendentes. O primeiro ensaio remoto usa um D1 novo descartável (R1) e a sessão de proxy temporária do Wrangler (R2), só com dados fictícios. O responsável executa no PowerShell, conforme D-040. A exclusão do D1 é uma etapa separada. O Worker de medição de CPU (R3) tem autorização própria. [G0 no plano](https://github.com/caiolunardi/GRADIP_Plataforma/blob/743a406c311c65c085fc40d0fd51a9bc8f36ff15/docs/banco/PLANO_IMPLEMENTACAO.md#L296) · [Recursos do ensaio](https://github.com/caiolunardi/GRADIP_Plataforma/blob/e330bd670852d07a60c30ccbd8e6aca740276cd7/docs/banco/ensaios/P1_REMOTO.md#L99)

ADR-B004 e ADR-B007 seguem propostos. O fechamento exige o resultado remoto das migrations, dos cenários pelo binding, do Time Travel e da limpeza, além de uma decisão sobre as medições e o critério de capacidade DP-16. [Plano do P1](https://github.com/caiolunardi/GRADIP_Plataforma/blob/743a406c311c65c085fc40d0fd51a9bc8f36ff15/docs/banco/PLANO_IMPLEMENTACAO.md#L113)
