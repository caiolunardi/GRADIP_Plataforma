# Rodada 239 · Nomeação e autoridade na substituição

**29/12/2026 · CHAMADOS-COR-1A05 · [PR #154](https://github.com/caiolunardi/GRADIP_Plataforma/pull/154) em rascunho.**

O responsável autorizou corrigir AUD-1A05-01 e AUD-1A05-02. A [retomada 238](https://github.com/caiolunardi/GRADIP_Plataforma/blob/59e05d405874a961ff548134f3a79e27bd8a678a/Contexto/rodadas/2026-12-29-238-portal-1a.md) continua na branch documental. A correção parte diretamente de `2917d11`. O parecer APTO, a CI e a VL 1.0 de 1.615 casos pertencem àquele candidato. CAR-R04 foi resolvida naquela versão.

## Mudanças

- O evento de sucesso consulta a pessoa da nomeação alvo. Se o mestre chefia hoje e age na nomeação de outra pessoa, registra MESTRE. Na própria chefia em exercício, inclusive renovação, continua TITULAR. O histórico usa o evento. Vale nos quatro comandos e na indicação junto com o afastamento. A guarda e as precondições de acesso permanecem iguais.
- A data inicial determina a nomeação em Serviços e destinos. O mestre pode alcançar outra titular programada. A janela atualiza nome, período e opções sem trocar o campo de data. Não envia se faltar nomeação autorizada ou se a escolha for a própria titular. O servidor continua recusando períodos que atravessam nomeações.
- Sem alteração de contrato, esquema, Apps Script, serviço legado ou operação remota de produção.

## Evidências e parada

No código anterior, a nova prova de tela falhou e a expressão SQL do evento retornou TITULAR nos seis casos da chefia alheia. Na correção, passaram os 35 casos de `node --test tests/frontend/chamados-1a.test.mjs`. Ensaio auxiliar em SQLite em memória com dados fictícios e a expressão `detalheSucesso` das operações reais confirmou 12 combinações (indicar, alterar, trocar, encerrar, registrar e alterar afastamento com indicação, na chefia própria e na de outra pessoa). Esse ensaio isolado não executa a transação do D1.

A [matriz](../../docs/chamados/etapa-1a/MATRIZ_DE_ACEITE.md) localiza os testes integrados. Wrangler e Docker indisponíveis neste ambiente. Consultar a CI no PR, obter a VL 1.0 e revisar a diferença a partir de `2917d11` no novo SHA. Preservar as evidências das partes inalteradas. Aguardar o responsável para aceite e integração. Publicação, observação e 1B continuam separadas.
