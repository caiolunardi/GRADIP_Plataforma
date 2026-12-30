# Rodada 064 — Preparo do P3 executado e entrega do preflight de leitura

**Data:** 18/11/2026 (São Paulo).
**Base de código:** PR #22, `2a904de5e6c2fe79e2bd1e6343dda56e241f8c39`.
**Preparo:** invólucro da rodada 063, commit `9f47703`.

## Evidência recebida do responsável

O PowerShell do computador do P2 terminou com:

```json
{"preparo_p3":"OK","revisao":"2a904de5e6c2fe79e2bd1e6343dda56e241f8c39","wrangler":"4.162.0","banco":"gradip-homologacao","worker_url":"https://gradip-banco-homologacao.gradip-usp.workers.dev","empacotamento":"OK","consulta_preflight":"PRONTA_NAO_EXECUTADA","operacoes_remotas":0}
```

Diretório privado de continuidade: `%LOCALAPPDATA%\GRADIP\P3-homologacao\preparo-da446a1f35694da7a0eab6b2d98377ab`. O responsável informou login padrão com Wrangler 4.164.0 antes do preparo; o processo de preparo efetivamente usou 4.162.0 e não executou operação remota. Login bem-sucedido não é evidência de confirmação do alvo.

## Entrega desta rodada

[Conferência remota de leitura](../../docs/auditorias/banco-p3-20261118/PREFLIGHT_REMOTO.md) e invólucro Node para whoami/list/info e o SELECT auditado. Conta, nome e UUID são reconfirmados contra a prova privada original; configuração e fontes do preflight precisam coincidir com o código auditado. O perfil é `gradip-institucional`, a versão do Wrangler é 4.162.0, e o resumo compartilhável omite os identificadores.

Foram ensaiados **15/15 controles** em Node v24.22.3/Linux, com respostas fictícias do Wrangler e o classificador real do SHA auditado. Erro de processo, resposta inválida e divergências de alvo recusam a operação; PARADA/TRATAR não executam tratamento. Os testes também conferem ausência de comandos de escrita e remoção das credenciais alternativas dos processos filhos. [Evidências](../../docs/auditorias/banco-p3-20261118/VERIFICACOES_PREFLIGHT.jsonl).

## Limites

Apenas o preparo local foi executado pelo responsável e confirmado no JSON recebido. **Preflight remoto ainda pendente**; nenhuma saída real dessa consulta foi recebida. O auditor não executou Wrangler remoto, não acessou Cloudflare/Google e não aplicou migrations. Não houve mudança na branch do Claude, merge ou CI.

P3 permanece aprovado tecnicamente no escopo local. Sessões de equipe/servidores de 480 min e alunos de 720 min, absolutas, continuam aprovadas na D-046. Último uso de 5 min, bilhete de 10 min e transferência de 120 s permanecem propostas. Nenhuma nova decisão institucional foi tomada.

Próximo: o responsável executa o invólucro de leitura e compartilha só o JSON final. Depois, avaliar o resultado e preparar o passo correspondente, além dos recursos Google/OAuth/Apps Script de teste e dos cinco segredos para a homologação integral do P3, conforme D-040.
