> Cópia documental com redações adicionais pelo revisor: nomes de máquina/diretório e prefixos de sessões/atribuição substituídos. O original recebido permanece privado; seu SHA-256 identifica o arquivo, não uma credencial. Os números, resultados e ressalvas do relato foram preservados. Esta cópia não é extrato D1 nem JSONL do tail. Para correções e status vigente, leia a revisão da rodada128.

# Relatório final — bloco paralelo t49u (P3, PR #35 @ fd66bde) — 27/11/2026

Todos os horários estão em BRT (UTC-3). Este relatório foi sanitizado: não traz e-mails, tokens, hashes nem valores de cookie, e os identificadores de sessões e atribuição foram substituídos por aliases nesta cópia.
Ambiente: worker e D1 `gradip-banco-homologacao`, perfil `gradip-institucional`, Wrangler 4.162.0, versão do worker `37d47335`. Todas as conferências finais foram feitas em D1 somente leitura.

## Preparação
- Conta institucional pessoal do responsável antes da rodada: não tinha `pes_emails`, identidade, sessão, atribuição nem admissão. A precondição de H-02, H-01 e H-50 estava atendida. Nenhum cadastro foi apagado.
- Preflight `conferir_preflight.mjs`: JA_APLICADA. Os helpers novos (`filtro_tail_e7.mjs`, `console_t49u.js`, `coleta_e7_tail.ps1`, `preparar_console_t49u.ps1`) foram testados em laboratório antes do uso.
- O responsável aceitou que a conta pessoal permaneça vinculada à pessoa fictícia depois da rodada (vínculo MANUAL, e-mail cadastrado e trilha de auditoria).

## Vereditos por critério

| Critério | Veredito | Evidência resumida |
|---|---|---|
| H-02 login sem cadastro | **PASS** | Login 2 às 11:56:32 (POST /api/sessao 200). A identidade foi criada como **PENDENTE**. `PES.PESSOA.ABRIR` → 403 `PERFIL_SEM_OPERACAO`, tanto às 11:5x quanto às 12:12:37 depois de novo login às 12:10:33. A saída às 12:08:20 e às 12:13:27 encerrou a sessão (SAIDA). |
| H-01 vínculo AUTOMATICA | **PARCIAL** | Pessoa fictícia criada (`PES.PESSOA.SALVAR` às 12:13:53) e e-mail cadastrado (`PES.EMAIL.SALVAR` às 12:14:37). No login 3, às 12:15:49, o vínculo ficou **AUTOMATICA**. O cookie `__Host-gradip_sessao` mostrou HttpOnly e Secure no DevTools. Em D1 só existe o hash da sessão. **SameSite apareceu truncado ("S…") e não foi lido por completo.** Falta só essa leitura para virar PASS. |
| H-50 papel temporário e confirmação de vínculo | **PASS** | `ACE.ATRIBUICAO.CONCEDER` pes.LEITOR às 12:24:51. Com o vínculo ainda AUTOMATICA, `PES.PESSOA.ABRIR` → 403 **VINCULO_NAO_CONFIRMADO** às 12:26:16. `ACE.IDENTIDADE.VINCULAR` às 12:27:11 confirmou o vínculo pela API administrativa. Depois disso, `PES.PESSOA.ABRIR` → 200 às 12:27:58 e às 12:32:32. A revogação veio às 13:02:01 (atribuição ATRIBUICAO_LEITOR, versão 2, com motivo). |
| H-06 token expirado | **PASS** | A credencial ficou só na memória da guia e foi reapresentada às 13:00:04.986 no painel, 213 s depois do `exp`, além da margem de 60 s mais 90 s. Resposta: 401 **TOKEN_EXPIRADO**. D1 tem `ace_entradas_recusadas` id 1 às 13:00:04.913, portal EQUIPE, motivo TOKEN_EXPIRADO. **Nenhuma sessão foi criada depois de 12:55.** A conta pessoal tem 3 sessões no total e 0 ativas. Não houve evento de aud. |
| E-7 CPU do login | **PASS** (medição) | O tail rodou de 11:43:36 a 13:13:09, com 64 linhas e 0 exceções. Uma reconexão automática do tail não causou perda visível. Os números estão na seção E-7 abaixo. |
| E-2 cotas Apps Script | **PARCIAL** | A leitura em D1 foi adiantada e não mostrou erro de cota visível. Falta ler o painel "Execuções" do projeto adaptador, da conta executora, para ver duração e erros de cota que D1 não registra. |
| H-39 primeira recepção de navegação | **PARCIAL** (D+31 pendente) | A primeira recepção foi às 12:07:32.663 (POST /api/navegacao 202, CPU 10 ms, parede 498 ms) e o registro está em `aud_navegacao`. A conferência do expurgo de 31 dias fica para cerca de 27–28/12/2026. |

## E-7: CPU versus tempo de parede (tail)

| Tipo de requisição | n | CPU (ms) | Parede (ms) |
|---|---|---|---|
| POST /api/sessao 200 (login) | 8 | mín 4 / mediana 8,5 / máx 12 | mín 552 / mediana ~671 / máx 838 |
| POST /api/sessao 401 (H-06, TOKEN_EXPIRADO) | 1 | 6 | 251 |
| DELETE /api/sessao (Sair) | 4 | 4–14 | 565–637 |
| POST /api/operacoes/* (200 e 403) | 11 | 5–16 | 629–1000 |
| POST /api/navegacao 202 | 1 | 10 | 498 |
| OPTIONS (preflight CORS) | 24 | 0–2 | 0–3 |
| CRON */5 (16 disparos; 9 com AUD.SELO.GERAR) | 16 | 2–24 | 149–2297 |

Leitura: o tempo de parede é dominado pela espera de I/O, isto é, a verificação do token Google e o D1. A CPU do login fica em 4–12 ms. O maior valor de CPU de toda a coleta foi 24 ms, num cron com selo, e o maior entre as requisições HTTP foi 16 ms. Nenhum outcome ficou diferente de `ok`. Se o plano do worker tiver limite de CPU de 10 ms, os picos de 12 a 24 ms precisam ser comparados com o limite efetivo da conta. Este relatório não verificou qual é esse limite.
Processo: a coleta terminou sozinha às 13:13:09. Às 13:14:35 não restava nenhum processo `wrangler`, `filtro_tail` ou `coleta_e7`. A saída bruta do tail fica só no diretório privado. O JSONL sanitizado tem apenas ts, versao, outcome, cpu, wall, excecoes, rota, status e rotinas.

## Estado final em D1 (somente leitura, ~13:06)
- Conta pessoal: vínculo **MANUAL**, versão 4, ligada à pessoa fictícia. Tem 3 sessões no total e 0 ativas. A última foi criada às 12:15:49.
- Atribuição temporária ATRIBUICAO_LEITOR (pes.LEITOR): revogada às 13:02:01, versão 2.
- Eventos desta rodada depois do seq 211: 212 `ACE.ATRIBUICAO.REVOGAR` SUCESSO, 213 `ACE.SESSAO.ENCERRAR` SUCESSO e 214 `AUD.SELO.GERAR`, este do cron.
- **Correção sobre a sessão do painel admin:** o C3 encerrou a sessão **ADMIN_SAIDA_CONFIRMADA**, criada às 11:51:19 e encerrada às 13:02:47 por SAIDA. Não foi a ORFA_ADMIN_3. A sessão ORFA_ADMIN_3, criada às 11:53:54, continua ativa e entra entre as órfãs.
- **Sessões ativas restantes: 4 órfãs, conforme o esperado:**
  - ORFA_EXECUTORA, da conta executora do adaptador (login acidental), criada às 11:50:14 e com expiração às 19:50:14;
  - ORFA_ADMIN_1, admin, expiração às 19:50:54;
  - ORFA_ADMIN_2, admin, expiração às 19:51:03;
  - ORFA_ADMIN_3, admin, expiração às 19:53:54.
- B5 preservado: a fila tem só `AUD.ANCORA.EXPORTAR` PENDENTE (1, disponível em 9999-12-31, que é a âncora estacionada). Há 123 documentos e 18 tarefas, e nenhum evento novo do canal ADAPTADOR depois do seq 183. Fixture, arquivos, planilha G7, projeto adaptador e conta executora não foram tocados. A conta executora só teve a sessão acidental, sem nenhuma operação. Não houve e-mail, deploy nem mudança de relógio.

## Desvios
1. **Login acidental da conta executora (11:50:14).** Ele aconteceu pelo painel admin e criou a sessão ORFA_EXECUTORA. Nenhuma operação foi feita com ela e o B5 não foi afetado. A sessão expira naturalmente às 19:50.
2. **Primeiro A1 com JSON incompleto.** Foi colado só o `codigo`, e a resposta foi `JSON_DA_OPERACAO_INVALIDO` no próprio helper, sem chegar à API. O passo foi repetido corretamente.
3. **Valor bruto do cookie de sessão colado no chat.** Isso aconteceu durante o B5 do roteiro. A sessão correspondente foi encerrada às 12:39:31 por SAIDA, então o valor não tem mais efeito. O D1 guarda só o hash.
4. **SameSite não foi lido por completo.** A coluna apareceu truncada ("S…") no DevTools. Por isso H-01 ficou PARCIAL.
5. **4 sessões órfãs:** a da conta executora e 3 de admin, criadas em logins repetidos entre 11:50 e 11:54. Elas não foram encerradas à força, para não usar credenciais nem rotas fora do roteiro, e expiram entre 19:50 e 19:53.

## Pendências
- [ ] **SameSite:** ler o atributo completo do cookie `__Host-gradip_sessao` com a coluna alargada no DevTools ou pela aba Application > Cookies, em qualquer login futuro. O esperado é Strict.
- [ ] **Sessões órfãs:** depois das 19:55 de hoje, confirmar em D1 que ORFA_EXECUTORA, ORFA_ADMIN_1, ORFA_ADMIN_2 e ORFA_ADMIN_3 têm `encerrada_em` com motivo EXPIRACAO e que restam 0 sessões ativas.
- [ ] **H-39 D+31:** por volta de 27–28/12/2026, confirmar o expurgo do registro de 27/11 às 12:07:32 em `aud_navegacao`.
- [ ] **E-2:** ler o painel "Execuções" do Apps Script do projeto adaptador (conta executora), com duração e erros de cota, sem disparar execução.
- [ ] **E-7, diária do B5 de 28/11 às 06:15:** iniciar a coleta passiva por volta das 06:00–06:05 no [COMPUTADOR_DE_ENSAIO] com `coleta_e7_tail.ps1`, que está em `[DIRETORIO_PRIVADO_DE_HELPERS]`, por cerca de 30 min e com saída no diretório privado. Depois, resumir CPU e parede do cron e da rotina diária.
