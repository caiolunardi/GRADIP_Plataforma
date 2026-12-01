# Rodada 155 — B1, parte 1: liberação do TT, relatórios, aviso ao aluno e adaptador de e-mail

**Executor:** Claude. **Pedido:** B1 (Trancamento Total completo), depois da consolidação da rodada 154. Decisão do responsável em 30/11/2026: um único projeto Apps Script de produção, na conta institucional que é a remetente, envia todos os e-mails do portal.

## O que mudou

1. **Modo do TT (`worker/banco/trt-modo.mjs`).** Na base real, sem `TRT_LIBERADO=1`, o TT continua no ensaio do mestre. Com a chave, qualquer pessoa com vínculo `ALUNO` vigente (ou o mestre) pede; o pedido não é de ensaio. `Meus pedidos` devolve `ensaio` e `pode_solicitar`; o catálogo e o resumo de atendimento seguem o mesmo modo.
2. **Relatórios da equipe (`TRT.RELATORIO.GERAR`, já no catálogo desde a 0047).** Totais, pendentes, concluídos, por ano de ingresso, por ano e por mês (Brasília). Fora do ensaio, os pedidos de ensaio não entram.
3. **Aviso ao aluno (`TRT.ALUNO.AVISAR`, já no catálogo).** Modelos `ATENDIDO` (só com o pedido concluído) e `LIVRE` (10 a 2.000 caracteres). Não sai em pedido de ensaio, nem duas vezes em 2 minutos; repetir o mesmo modelo pede `reenviar`. Vai para o e-mail de login do pedido, com cópia ao contato informado quando é outro, e `responder para` = `RESPONDER_PARA_GRADUACAO` (variável do Worker). As escritas em `int_` e `sol_` ficam em funções exportadas pelos próprios módulos (ADR-B004, PES-R08).
4. **Adaptador no Worker real.** `POST /api/adaptador/reservar` e `/concluir` existem só com `PORTAL_REAL=1` e `ADAPTADOR_AUDIENCIAS` preenchido. O token é o da conta de execução, conferido contra `int_clientes.conta_execucao`; o público dos portais não serve. O envio direto (bilhetes) continua fechado.
5. **Adaptador de produção só de e-mail (`adaptador/producao-email/`).** Mesmo Codigo.js e Nucleo.js, com manifesto mínimo (identidade, chamada externa, Gmail), sem Drive e sem Web App. `montar.mjs` monta a pasta do clasp fora do repositório; o ID do script entra só pela linha de comando. `LEIA-ME.md` tem a instalação, a conferência da fila antes de ligar o gatilho e o primeiro envio com `DESTINOS_PERMITIDOS`. `diagnosticoIdentidade` passa a rodar também com `AMBIENTE=producao`.

6. **Telas do gerenciador.** Na ficha do pedido, "Avisar o aluno por e-mail": aviso de atendimento (só com o pedido concluído), mensagem livre e a lista dos avisos com a situação do envio; repetir o mesmo aviso pede um segundo clique. Abaixo da fila, "Relatórios": totais e tabelas por ingresso, ano e mês. Fora do ensaio e só para quem edita.
7. **Operador.** `envios-privado.json` (fora do Git) faz o `-AtualizarPortais` configurar o Worker da equipe e gravar a conta remetente em `int_clientes`, com evento de auditoria. É a única escrita desse modo; sem o arquivo, nada muda.
8. **Histórico do TT.** `historico-trt.mjs` (plano e SQL) e o modo `-HistoricoTrt` do operador (plano sem escrita; execução com backup, carga por pedidos inteiros e conferência). Ensaio no container com a planilha real enviada pelo responsável (20 linhas, todas concluídas; 17 sem data de conclusão), sem gravar nada no repositório nem no D1. A identificação só pode ser medida na base real.

## Falta no B1

- Rodar `-HistoricoTrt` no PC de casa: primeiro com `-Plano`, depois para valer.
- Publicar e ligar o adaptador (o clasp push e as propriedades do script já foram feitos pelo responsável em 30/11), primeiro envio com `DESTINOS_PERMITIDOS` e virada para `producao` com gatilho de 1 minuto.

## Validação

Banco 232/232, frontend 124/124, laboratório (sem navegador) 29/29, formulários no Chromium 1/1. O teste "Portal real no Chromium" já falhava no `main` (texto "Cadastros reais" não encontrado), antes desta rodada; fica registrado para correção à parte. A jornada `tests/trt/browser.test.mjs` também falha no `main` neste container (o login fictício não abre a sessão entre portas diferentes); as telas novas foram conferidas por renderização e captura. Nenhuma operação remota, migration ou publicação.

## Depois da publicação (30/11, noite)

- Primeiro e-mail real pelo adaptador de produção (teste para o responsável), depois de corrigir o aud publicado (`1` lido no lugar de `l`). O ciclo passa a registrar no log a recusa do Worker.
- Histórico do TT carregado no D1 real pelo responsável: 20 pedidos concluídos, backup preservado, nenhum e-mail.
- Textos aprovados pelo responsável: a confirmação ganha a linha "Você receberá um aviso assim que seu pedido for processado." e a assinatura; o aviso de atendimento troca o identificador interno pela data do pedido e orienta a conferir a matrícula no Jupiterweb.
- Decisão do responsável (30/11, 20h20): estar na base de alunos é pré-requisito do portal do aluno. Quem entra com e-mail fora da base vê "Você não está cadastrado na base de dados de alunos do IPUSP com este e-mail. Favor contatar o Serviço de Graduação diretamente pelo e-mail gradip@usp.br." (código `ALUNO_NAO_CADASTRADO`, sem registro no banco).
- Indeferimento (TRT-R10, migration 0051, dados de referência): `TRT.PEDIDO.INDEFERIR` com motivo obrigatório (10 a 2.000 caracteres), que vai ao aluno por e-mail (`AVISO_REJEICAO`) no mesmo batch e fica como nota visível em Meus pedidos; o pedido de ensaio não envia e-mail; `TRT.PEDIDO.REABRIR` também reabre o indeferido. Fila, relatórios, resumo e Meus pedidos contam e filtram os indeferidos. O `-AtualizarPortais` aplica a 0051 com backup antes de publicar.
