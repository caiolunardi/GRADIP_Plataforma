# CHAMADOS-AUD-01 — Relatório de Remediação

> **Documento histórico da rodada de 25/12/2026.** O parecer `CHAMADOS-REV-02` apontou 20 correções, aceitas no mesmo dia e feitas em 27/12/2026. Onde este relatório diverge, valem a [arquitetura](CHAMADOS-ARQ-01_ARQUITETURA_DEFINITIVA_REVISADA.md) e a [matriz das correções](CHAMADOS-REV-02_MATRIZ_CORRECOES.md). As afirmações de "0 contradições residuais" e "8/8 PASSOU" se referem àquela rodada; os testes atuais da maquete estão em [CHAMADOS-REV-02_TESTES_MAQUETE.md](CHAMADOS-REV-02_TESTES_MAQUETE.md). A única mudança neste texto, além desta nota, é o link do cronograma, que estava quebrado.

> **Checkout exclusivo:** `C:\Users\Graduação IP\Desktop\gradip`
> **Branch local:** `revisao/chamados-aud-01`
> **SHA inicial:** `af0fcd6e4f451c74667c8df7223e4c1cec37f13a` (`Merge pull request #151 from caiolunardi/claude/chamados-docs-20261224`)
> **Escopo:** exclusivamente documentação revisada e artefatos demonstrativos (maquete + capturas). **Zero** código operacional, migrations reais, infraestrutura, Apps Script, commits remotos, push, PR, merge ou deploy.

---

## 1. Arquivos entregues (e preservação dos originais)

Nenhum arquivo pré-existente do repositório (`docs/chamados/README.md`, `BASE_NO_GRADIP.md`, `REFERENCIA_USPDEV.md`, `worker/`, `migrations/`, `src/`, `adaptador/`) nem os arquivos originais em `Downloads` foram modificados.

### Novos arquivos gerados em `docs/chamados/revisao-aud-01/`

| Arquivo | Função |
| --- | --- |
| [CHAMADOS-ARQ-01_ARQUITETURA_DEFINITIVA_REVISADA.md](CHAMADOS-ARQ-01_ARQUITETURA_DEFINITIVA_REVISADA.md) | Arquitetura definitiva consolidada, revisada e autossuficiente (22 seções, 2.819 linhas) |
| [CHAMADOS-AUD-01_MATRIZ_22_ACHADOS.md](CHAMADOS-AUD-01_MATRIZ_22_ACHADOS.md) | Matriz de rastreabilidade dos 22 achados (`AUD-01`–`AUD-22`), autocrítica e diretrizes `N-01`–`N-07` / `D-58` |
| [CHAMADOS-AUD-01_CRONOGRAMA_DEFINITIVO.md](CHAMADOS-AUD-01_CRONOGRAMA_DEFINITIVO.md) | Cronograma atualizado com dependências, travas, estratégia de migração/reversão e aceite por etapa |
| [CHAMADOS-AUD-01_RELATORIO_REMEDIACAO.md](CHAMADOS-AUD-01_RELATORIO_REMEDIACAO.md) | Este relatório |
| [central-navegavel.html](central-navegavel.html) | Maquete navegável corrigida (51 ajustes cirúrgicos, rascunhos isolados por aba, OTP único, foco visível etc.) |
| [INDICE.md](CAPTURAS/INDICE.md) / [INDICE.html](CAPTURAS/INDICE.html) | Índice atualizado das 158 telas (316 PNGs), marcando as **20 telas atualizadas (40 PNGs)** |

### Pacote consolidado para transferência ao Claude

- `docs/chamados/CHAMADOS-ARQ-01_PACOTE_REVISADO.zip` — contém todos os documentos revisados, `central-navegavel.html`, `CAPTURAS/INDICE.md`, `CAPTURAS/INDICE.html` e os **316 PNGs completos** (40 atualizados + 276 originais preservados byte-a-byte).

---

## 2. Telas atualizadas nas capturas (20 códigos × 2 temas = 40 PNGs)

`SOL-1.1`, `SOL-2.1`, `SOL-5.4`, `EXT-1.3`, `EXT-1.5`, `SRV-1.1`, `SRV-5.1`, `SRV-6.1`, `SRV-10.1`, `SRV-11.1`, `SRV-11.2`, `CHE-1.1`, `CHE-1C.1`, `CHE-4.1`, `CHE-6.1`, `CHE-7.1`, `CHE-8.3`, `CHE-8.4`, `CHE-9.4`, `MES-1.1`.

As demais **138 telas (276 PNGs)** foram preservadas **byte-a-byte** a partir de `CHAMADOS-ARQ-01_CAPTURAS.zip`.

---

## 3. Evidências das verificações realizadas

| Verificação | Ambiente / Ferramenta | Resultado |
| --- | --- | --- |
| Consistência da arquitetura revisada | Script Node (`build_arq_revisada.cjs`, 56 edições exatas + 7 ajustes finais) + varredura regex de contradições residuais | **0 contradições residuais** (`sol_notas`, `MailApp`, `INT.TAREFA.REPROCESSAR`, `Nada de resumo diário`, `Qualquer chefia ou o mestre`, `depende da D-58` limpos) |
| Sintaxe JavaScript da maquete corrigida | `new Function(...)` nos 2 blocos `<script>` inline | **2/2 OK** |
| Testes E2E em navegador real (maquete) | **Google Chrome 159.0.8154.113 headless via CDP** (Node v26.15.1, perfil temporário isolado) | **8/8 PASSOU**: (1) `AUD-02` rascunhos isolados servidor + `Anexar` sem `tabindex="-1"`; (2) `AUD-02` rascunhos isolados parecerista; (3) `AUD-15` aviso não-pausa + `Outro assunto` desmarcado + auto-encerramento na transferência; (4) `AUD-17` `Retomar` + `Salvar` + `selos +1` + recado persistido + rótulo retido `"Enviar e concluir mesmo assim"`; (5) `AUD-16` `#otp` único `one-time-code` e paste `"417 902"`; (6) `AUD-17` filtros `CHE-9.4` + `HIS-R09` não sobrescreve; (7) `AUD-21` `SOL-1.1` `MIX`, `SOL-2.1` sem WhatsApp, `SOL-5.4` marcador permanente; (8) `AUD-19`/`21`/`N-05`/`N-07` em Configurações |
| Inspeção visual das capturas novas | Leitura direta em alta resolução (10 PNGs verificados, claro e escuro) | Detectou e corrigiu bug flex em `CHE-8.4_escuro` (`<b>somente</b>` dentro de `<label>`); **re-capturado e re-verificado limpo** |
| Integridade do código operacional | `git status --short` e `git rev-parse HEAD` | SHA inalterado (`af0fcd6e4f451c74667c8df7223e4c1cec37f13a`); apenas arquivos novos em `docs/chamados/` |
| Integridade do ZIP consolidado | Contagem de entradas e conferência de PNGs após empacotamento | Validado pelo script de empacotamento (registrado no resumo final desta sessão) |

---

## 4. Limitações explícitas (o que **NÃO** está provado por esta rodada)

- **Nada foi implementado nem testado em backend/D1/Workspace real:** todos os achados de código (`AUD-01`, `AUD-03`–`AUD-15`, `AUD-18`–`AUD-20`) foram remediados **apenas em especificação, contratos, cronograma e testes exigidos** (`AT-01`–`AT-21`).
- **Alias `noreply@usp.br` (`N-06`):** a existência e autorização do alias *send-as* no Workspace do IPUSP **continuam pendentes de comprovação em homologação futura**, preservando `GmailApp.createDraft(...).send().getId()`.
- **Acessibilidade e usabilidade com usuários reais:** leitores de tela reais (NVDA/JAWS/VoiceOver), toque em aparelho físico e teste sem explicação prévia com servidores do GRADIP (`AT-18`, `AT-21`) seguem pendentes das etapas correspondentes.
- **Volume/cotas reais:** não foram consultados banco D1 de produção nem permissões atuais dos servidores.
- **Decisões institucionais em aberto:** `D-27` (Etapa 1A), `D-56` (Etapa 4), `D-15`/`D-16`/`D-21`/`D-22` (Etapa 5), `D-09` (Etapa 7) e `D-36` (adiada).
- **635 verificações da rodada anterior:** não foram reexecutadas integralmente nesta remediação; foram substituídas pelos testes direcionados em Chrome CDP para os fluxos alterados.

---

## 5. Instruções objetivas para a revisão posterior pelo Claude

1. **Conferir primeiro a consistência transversal** em `CHAMADOS-ARQ-01_ARQUITETURA_DEFINITIVA_REVISADA.md`:
   - Núcleo próprio `cha_*` sem qualquer referência remanescente que sugira inserir `CHA` em `sol_solicitacoes` ou reconstruir `sol_solicitacoes` (`N-01`/`AUD-01`/`AUD-08`/`AUD-12`).
   - Preservação de `GmailApp.createDraft(...).send().getId()` (`N-06`/`AUD-03`), sem suposição de retorno de ID em `GmailApp.sendEmail()`.
   - Segregação `busp_menus_exclusivos` preservada (`N-03`/`AUD-06`), CPF fora do BUSP (`N-02`/`AUD-05`), `DIP.PROCESSO.ADICIONAR` com autor (`N-04`/`AUD-10`), `INS.DIAS.GRAVAR` mestre-only (`N-05`/`AUD-13`), resumo diário opcional (`N-07`/`AUD-19`) e `D-58` ratificada.
2. **Cruzar com `CHAMADOS-AUD-01_MATRIZ_22_ACHADOS.md` e `CHAMADOS-AUD-01_CRONOGRAMA_DEFINITIVO.md`:** confirmar que cada achado tem etapa, critério de aceite e teste (`AT-*`) sem antecipar itens da Etapa 5/6 para a Etapa 1A/1B.
3. **Inspecionar `central-navegavel.html` e as capturas marcadas como `atualizada (AUD-01)` no `INDICE.html`:** validar visualmente `AUD-02`, `AUD-15`, `AUD-16`, `AUD-17`, `AUD-19`, `AUD-21` e `AUD-22`.
4. **Somente após aceite expresso do responsável pelo projeto**, iniciar a implementação **por etapa separada**, em PR próprio, começando pela **Frente A** (adaptador de e-mail) e **Etapa 1A** (cargos/configuração/observação). Não publicar em produção nem ligar chaves `1B`/`5`/`6` sem cumprir os testes e revisões independentes listados no cronograma.
