# Rodada 038 — Banco, P1, mandato 07: o roteiro remoto corrigido e os controles provados no local

**Data local:** 16/11/2026, 14h26 (America/Sao_Paulo). **Branch:** `claude/p1-prova-remota`, a partir de `2655abb` (PR #20, mandato 06). **PR:** [#20](https://github.com/caiolunardi/GRADIP_Plataforma/pull/20), ensaio em rascunho, **sem merge**, com destino `claude/p1-ensaio-local-d1` (a branch do PR #19). **Mandato:** [Rodada 037 e Mandato 07](https://github.com/caiolunardi/GRADIP_Plataforma/blob/285def60c01e08ab8eb215b6b34b11aea900d9f8/Contexto/rodadas/2026-11-16-037-banco-p1-auditoria-mandato-06-e-correcoes.md#mandato-07--corrigir-o-roteiro-remoto-e-provar-os-controles-localmente), na branch `audit/chatgpt-p0-banco-claude-20261115`, pedido pelo responsável em 16/11/2026 às 13h55. **Decisões:** D-039 e D-040.

**Natureza.** Correção, sem conta. Os controles usaram respostas fictícias de um Wrangler falso, sem rede, e o D1 local do Wrangler 4.162.0 com dados fictícios. Nenhum banco remoto foi criado ou consultado, nenhuma conta ou token da Cloudflare foi usado e nenhum Worker foi publicado. A execução remota continua com o responsável, depois da auditoria independente desta correção, do registro do G0 e da autorização própria (D-040). Parecer do autor não é aprovação.

## Versões

| | SHA ou versão |
|---|---|
| Partida | `2655abbc2b4af47515351c86039b30a414740ac5` (PR #20, mandato 06) |
| Correções | `0341563` (identidade, alvo, Time Travel, matriz e controles) e `10d3ab7` (a matriz só aceita o alvo do modo local numa prova local) |
| SHA testado | `10d3ab73b8de68b1a2bff601bfe51409863ab704`, o `head_do_roteiro` das evidências |
| Relatório e evidências | o commit seguinte: `docs/banco/ensaios/P1_REMOTO.md` (seção 17 nova), `p1-remoto/saidas-teste-local/` refeitas e `p1-remoto/saidas-controle-remoto/` |
| Entrega | o commit que traz este registro, que só muda `Contexto/`; o SHA está na descrição do PR |
| Ferramentas | Node.js v22.23.4 (linux-x64); Wrangler 4.162.0, Miniflare 5.20261113.0-beta e workerd 1.20261113.1, fora do repositório; PowerShell 7.7.0 (linux-x64), com `POWERSHELL_TELEMETRY_OPTOUT=1` e `POWERSHELL_UPDATECHECK=Off` |

## Resultado

- **Identidade pela saída original.** A conta, o nome e o UUID são comparados na saída original do `whoami`, do `d1 list`, do `d1 create` e do `d1 info`, em memória. A ocultação vale só para o que é gravado, e o UUID devolvido pelo `create` entra na lista de trocas antes de o bruto ser gravado. Falha de comando, saída vazia e JSON inválido são falha de verificação.
- **Alvo reconfirmado.** A criação fixa o alvo (conta, nome e UUID) no `prova.json`. Antes de cada operação que escreve, restaura ou exclui, a etapa reconfirma o alvo, também na retomada por `-Etapas`, e para com código 3 se algo não conferir. A limpeza só passa com a exclusão confirmada e uma nova listagem válida sem o banco.
- **Time Travel.** A mudança de controle é conferida por consulta antes da restauração. Sem ela, a etapa para sem restaurar. A matriz exige o registro da mudança, a presença antes e a ausência depois.
- **Matriz.** Saída vazia, registro obrigatório ausente, alvo não reconfirmado e saídas do Wrangler falso viram itens falhos, e a matriz termina com código 1.
- **Controles com o Wrangler falso: 32 de 32, código 0.** Entre eles: conta e UUID corretos, com a ocultação conferida nas saídas e no bruto do `create`; conta errada; duas contas sem `CLOUDFLARE_ACCOUNT_ID`; identidade indisponível (quatro formas); nome igual com UUID diferente; `d1 info` com outro UUID; retomada com outra conta e sem alvo; limpeza correta e com listagem ou exclusão falha; restauração correta e com a mudança de controle falha; e 14 casos da matriz, com saídas faltando, vazias ou adulteradas. Nas saídas do mandato 06, o mesmo controle dá 29 de 32 e código 1.
- **Reexecuções.** No ensaio local, 41 de 41 itens, com o controle 10 de 10 (`[0,1,1,1,1,1,1,1,1,1]`). Pelo `comparar.mjs`, os 12 arquivos ficaram iguais aos registrados. O roteiro rodou as dez etapas no PowerShell com código 0, e a matriz deu 55 de 55. Os sete itens novos são os da reconfirmação do alvo.
- **Sem prova ainda:** o formato real das respostas da Cloudflare, a sessão remota do Wrangler (R2), o Worker de medição (R3) e o Windows PowerShell 5.1 no Windows (P1_REMOTO.md, seção 17.8).

## Como refazer

```bash
bash docs/banco/ensaios/p1-local/reproduzir.sh /tmp/ensaio-p1 /tmp/ensaio-p1-saidas
pwsh -NoProfile -File docs/banco/ensaios/p1-remoto/prova_remota.ps1 -Modo Local -Trabalho /tmp/ensaio-p1r -Instalar -Automatico -Etapas preparar,preflight,criar,migracoes,binding,controles,medicoes,recuperacao,worker,limpeza -AutorizarWorker
node --no-warnings docs/banco/ensaios/p1-remoto/controle_remoto.mjs /tmp/controle-p1r /tmp/ensaio-p1r/saidas
```

## Pendências

- Auditoria independente da correção.
- Registro do G0 e autorização própria da parte remota. Autorização à parte para o R3, se for medir a CPU.
- Execução pelo responsável e registro dos resultados remotos em outra rodada. Só então se decidem ADR-B004, ADR-B007, a forma do DDL (CL-2 na rota remota), o volume (DP-16) e o registro de recusa e conflito no batch.
