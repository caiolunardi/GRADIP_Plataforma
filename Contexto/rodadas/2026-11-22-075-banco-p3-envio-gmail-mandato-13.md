# Rodada 075 — Banco, P3: envio direto para Gmail, C13g e roteiro Google (mandato 13)

**Data local:** 22/11/2026 (America/Sao_Paulo). **Branch:** `claude/p3-acesso-adaptador`, PR [#22](https://github.com/caiolunardi/GRADIP_Plataforma/pull/22) em rascunho, sem merge, para `claude/p2-migrations-nucleo`. **Partida:** `5a21edc` (HEAD reauditado na rodada 074). **Pedido:** o [mandato 13](https://github.com/caiolunardi/GRADIP_Plataforma/blob/ceaa6f387696d2bc5bc5ba75c3ca5d6ee7105f49/docs/auditorias/banco-p3-20261122/MANDATO_13.md), depois do [parecer do mandato 12](https://github.com/caiolunardi/GRADIP_Plataforma/blob/ceaa6f387696d2bc5bc5ba75c3ca5d6ee7105f49/docs/auditorias/banco-p3-20261122/PARECER_MANDATO_12.md) e da [rodada 074](https://github.com/caiolunardi/GRADIP_Plataforma/blob/ceaa6f387696d2bc5bc5ba75c3ca5d6ee7105f49/Contexto/rodadas/2026-11-22-074-banco-p3-reauditoria-mandato-12.md), na branch `audit/chatgpt-p0-banco-claude-20261115` em `ceaa6f3`.

**Natureza.** Correções e preparação, validadas no local, sem conta. Nenhum D1 remoto, conta da Cloudflare, conta Google, implantação, gatilho, envio real ou CI foi usado. Dados fictícios, Google simulado. Nenhuma decisão nova do responsável: as escolhas são do autor (DECISOES.md, registro do mandato 13), para a reauditoria. Nenhum resultado aqui é homologado.

## Versões

| | SHA |
|---|---|
| Partida | `5a21edc48f6466786d4473184ea81d8c04a4d5dd` |
| Código, testes, ferramentas, página, receitas e roteiro (testado, árvore limpa) | `d60b798f20e3dff840fe6b67b7547c5cd173549e` |
| Documentação e evidências | o commit seguinte, só `docs/` e `Contexto/` |

## Resultado

| Achado | Resposta |
|---|---|
| P3-M12-B-01 | Web App em `ANYONE_ANONYMOUS`, executando como a conta de execução, mesmos escopos. `ANYONE` não serve: exige o cookie do Google, que o `fetch` entre sites não leva sem credenciais, e a resposta do Google (`Access-Control-Allow-Origin: *`) não aceita credenciais. O `doPost` confere o pedido antes da trava, do Worker e do Drive (interruptor `ENVIO_DIRETO`, `text/plain`, tamanho do corpo, JSON, chaves, bilhete, base64); a autorização é só o bilhete, no Worker. Página `envio_ensaio.html`, receitas `p3_envio_gmail.json` e `p3_envio_gmail_fim.json`, H-51 a H-56 com a evidência mínima. Se a política do Workspace não oferecer "Qualquer pessoa", registrar e levar à DP-08 (a). |
| P3-M12-N-01 | O C13g de `ddl.mjs` e do `unidade.test.mjs` confere o instante entre leituras do próprio relógio do SQLite. Controle determinístico com o relógio do JavaScript ±5 s (`relogio_adiantado.mjs`), obrigatório no roteiro; o código de `5a21edc` falha nele, como no Windows do auditor. |
| P3-M12-N-03 | Roteiro com o login pessoal (G-1 a G-3) separado do adaptador e dos recursos institucionais (G-4 com o projeto automático a avaliar, G-4a, G-5 a G-10) e a lista do que ainda precisa de prova real. |
| P3-M12-N-02 | Sem migration. `DOMINIO_NAO_PERMITIDO` com domínio NULL junta três causas (Gmail sem admissão, Gmail com a rota fechada, conta sem `hd` de outro provedor) e não é contagem de erros de domínio; com domínio preenchido, é Workspace fora da lista. |

## Verificação

Os 7 testes novos (`p3_envio_gmail`) e os controles do relógio rodaram também no `5a21edc`, numa árvore de trabalho temporária: 4 dos 7 falham pelos motivos esperados (manifesto `DOMAIN`; sem `receberEnvio_`; o `doPost` antigo chama o Worker sem conferir), 3 passam (transporte, receitas, página), e o `ddl.mjs conferir` e o C13g do D1 falham com o relógio do JavaScript ±5 s (`saidas/regressao_5a21edc/`).

Roteiro local completo em `d60b798`, árvore limpa, saída 0, cada etapa com 0 em `etapas.jsonl`: verificador geral (`ddl.mjs conferir`) saída 0, e saída 0 com o relógio ±5 s, registrado à parte das suítes; dicionário e campos (449) com 0; migrations 77 de 77; catálogos 5 de 5 (D1 vazio e expansão 13 → 0046, 165 objetos); **178 de 178 testes** em 18 arquivos, 140 casos; controle C13g do D1 com ±5 s, 1 de 1. Node.js v22.23.4, Wrangler 4.162.0. Detalhe na seção 0 de `docs/banco/ensaios/P3.md`. Nenhuma falha de ambiente.

**Preservado:** as 13 migrations aplicadas e a 0046 auditada, sem alteração; o núcleo Gmail (D-048), DP-02, sessões 480/720 (D-046), autorização por operação e pelo instante do banco, C12/C13, DP-09, DP-10, DP-21, idempotência e retomada do bilhete; D-040, D-042, D-047; públicos separados (`GOOGLE_CLIENTES` ≠ `ADAPTADOR_AUDIENCIAS`).

## Pendências

- Reauditoria independente do mandato 13. O próximo comando remoto usa o SHA reauditado (D-040).
- Depois dela, o responsável aplica só a 0046, publica o Worker, faz a admissão inicial, o `diagnosticoIdentidade` (projeto automático) e a implantação do Web App para "Qualquer pessoa", e executa H-01 a H-56 e E-1 a E-7.
- Provar no Google: a política de implantação, o redirecionamento e o CORS do envio, o `getIdentityToken` dentro do `doPost` sem login, o tamanho máximo e as cotas.
- Último uso 5 min, bilhete 10 min e transferência 120 s seguem como propostas.
