# Correções de 07/12/2026 — o que mudou em cada achado

Base: main `5f9153e`, branch `claude/seguranca-correcoes-20261207` (PR #91, mesclado). S-12 e S-13 vieram depois, num segundo PR sobre a main `f48d61c`. Nada aqui é dado real.

Os testes de `testes/` reproduzem o defeito no commit auditado (`d40dfe4`). Ficam como registro da auditoria e **não** foram invertidos: o comportamento novo é provado em `tests/banco/seguranca_correcoes_20261207.test.mjs` (18 testes) e `tests/estrutura/browser-csp.test.mjs` (PDF.js e OCR no Chromium com a CSP ligada). O MANDATO_CORRECOES permite atualizar os testes desta pasta; preferi não reescrever a prova original.

## Corrigidos neste PR

| Achado | Correção | Teste novo |
|---|---|---|
| S-02 | `unidade.mjs` devolve só `FALHA_NO_BANCO`/`FALHA_DE_PREPARO`; o texto do motor vai para o log do Worker (300 caracteres), não para o cliente. Recusa de validador só devolve motivo e campo em forma de código. | S-02 |
| S-03, S-04, SEG-006 | `laboratorio/trt-demo/worker.mjs` acrescenta CSP, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `COOP` e `Permissions-Policy` a toda resposta, inclusive estáticos e o fallback pós-prazo. A CSP libera só o Google Identity, o Web App do adaptador, a prévia do Drive e `wasm-unsafe-eval` para o OCR/PDF.js. Os quatro gerenciadores escapam o rótulo dos botões. | S-03/S-04/SEG-006, S-03 btn, browser-csp |
| S-05 | `google.mjs` recusa `nbf` futuro (além da margem) com `TOKEN_EXPIRADO`. | S-05 |
| S-09 | `DOC.BILHETE.CONCLUIR` exige `DRIVE_ID` também no id do arquivo. | S-09 |
| S-14 | `DOC.BILHETE.EMITIR` e `DOC.ARQUIVO.RECEBER` recusam nome com barra, barra invertida, caractere de controle, `.` e `..`. | S-14 |
| S-15 | No adaptador, o Reply-To entra na lista de destinos fora de produção; em produção precisa ser `usp.br`. O operador recusa `RESPONDER_PARA` fora da USP. | S-15 |
| S-01 (lado do adaptador) | Em produção, no máximo 5 destinatários por mensagem e endereço com forma válida. O lado do Worker (CC só contatos da pessoa) já estava fechado desde a rodada 164. | S-01/S-15 produção |
| S-17 | `Codigo.js` recusa id de pasta e valor de propriedade fora de `[A-Za-z0-9_-]` antes de montar a consulta do Drive (`ID_DO_DRIVE_INVALIDO`, falha definitiva). | S-17 |
| SEG-001 | O portal da equipe ganha `scheduled` (selos, expiração de sessões e bilhetes, expurgo da navegação) e o operador publica os crons `*/5` e diário só no portal da equipe. Âncora e reconciliação só com `ROTINAS_INTEGRACAO=1`. | SEG-001 ×2 |
| SEG-002 (lado do Worker) | Bilhete inexistente volta 409 sem gravar evento; cliente sem autorização volta 403. | SEG-002 |
| SEG-003 | `execucao_id` inválido não vai mais para a trilha; o detalhe só diz o tipo. | SEG-003 |
| SEG-004 | Cache das chaves do Google: uma busca por vez e espera de 10 s depois de uma falha. | SEG-004 ×2 |
| SEG-005 | Cliente do adaptador errado recebe 403 mesmo com a fila vazia. | SEG-005 |
| S-12 | Decisão do responsável (07/12): Trancamento total, Habilitação e Exclusão só aceitam o ano de ingresso do vínculo de aluno ativo; outro ano só com a divergência marcada, que deixa a identificação pendente. Os formulários travam o campo como nome e Nº USP. | S-12 |
| S-13 | Decisão do responsável (07/12): as sessões simultâneas continuam; o menu da conta ganha “Sair de todos os lugares”, que encerra as sessões abertas de todas as contas da mesma pessoa (conta de setor: só a própria conta). | S-13 |

## Testes de `testes/` depois deste PR

- Passam a falhar porque o defeito foi corrigido: 4, 6, 10, 13, 15, 16, 17, 18, 19, 20, 26, 29, 30, 32.
- Já falhavam na main `5f9153e` antes deste PR: 5, 7, 8, 9, 21, 22.
- Continuam passando: os controles (2, 3, 11, 12, 23–25, 28), o 27 (login novo não derruba a sessão anterior, mantido por decisão) e os itens abaixo.

## Decisões do responsável em 07/12

Prazos de sessão mantidos (equipe 8 h, aluno 12 h, bilhete 10 min, transferência 2 min). Sem HMAC entre o adaptador e o Worker: vale o token Google da conta de execução, conferido por público e conta.

## Ficam abertos, de propósito

| Achado | Por quê |
|---|---|
| S-01 (produção sem lista fechada) | Em produção o aviso precisa chegar ao aluno. O Worker só põe em CC contatos da própria pessoa; o adaptador limita a 5. |
| SEG-002 (lado do adaptador) | O bilhete inventado ainda pega a trava e chama o Worker uma vez. Mover a trava quebra a nova tentativa da página em `TRANSFERENCIA_EM_CURSO`; o custo por bilhete falso caiu para uma chamada sem gravação. |
| S-16 | Troca documentada em INT-R05: na dúvida, não reenviar. |
| S-18 | A prévia é do Drive, não do portal; o portal agora manda `nosniff`. |
| S-19 | Só ferramenta de desenvolvimento; depende de rever a pinagem do wrangler. |
| S-20 | Regra de negócio, não de segurança. |
| S-06, S-07, S-08, S-10, S-11 | Informativos, sem correção pedida. |

## O que o responsável faz depois do merge

1. No PC de casa, `-AtualizarPortais` como de costume (publica a CSP e os crons do portal da equipe).
2. Colar `Codigo.js` e `Nucleo.js` no editor do adaptador de produção.
3. Conferir que `RESPONDER_PARA` é um endereço `usp.br` (o operador recusa outro).
