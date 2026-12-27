# CHAMADOS-REV-02. Parecer da revisão final da arquitetura

Data: 25/12/2026. Rodada só de leitura. Base de código conferida: `af0fcd6`.
Objeto: `docs/chamados/revisao-aud-01/` e o pacote `CHAMADOS-ARQ-01_PACOTE_REVISADO.zip`.
"ARQ" é a arquitetura definitiva revisada.

## 1. Veredito

**REQUER REVISÃO antes do congelamento.** A revisão é curta e só de texto e maquete. A estrutura está aprovada e não há motivo técnico para redesenho.

O núcleo próprio `cha_*` é a escolha certa: `sol_solicitacoes` exige `email_envio` e identidade, e 14 tabelas apontam para ela. Com o núcleo separado, os formulários ficam como estão.

O congelamento não cabe ainda por três motivos:

- A Frente A, que é a primeira a ser implementada, tem três contratos que levariam a código errado ou a um bloqueio por terceiros (REV-01, REV-02 e REV-03).
- O núcleo `cha_*` ainda não diz como guarda histórico, anexos e reações próprios (REV-04).
- O critério da etapa 0 é "zero contradição documental aberta", e há contradições abertas.

## 2. Matriz dos 22 achados

A avaliação é da especificação. Nada disto está implementado.

| Achado | Gravidade | Situação | Motivo |
| --- | --- | --- | --- |
| AUD-01 Núcleo dos chamados | Crítico | Parcial | Decisão certa, contrato incompleto (REV-04) |
| AUD-02 Rascunhos isolados | Crítico | Parcial | A regra está certa. A maquete perde texto (REV-05) |
| AUD-03 Adaptador e OTP | Crítico | Parcial | REV-03, REV-09 e REV-10 |
| AUD-04 Reenviar aviso | Alto | Parcial | Não alcança diplomas (REV-06) |
| AUD-05 CPF por e-mail | Alto | Suficiente | Recomendo antecipar |
| AUD-06 Graduação e Contabilidade | Alto | Suficiente | Falta levar a garantia às operações (REV-18) |
| AUD-07 Lotes de 100 | Alto | Suficiente | `json_each` resolve o limite de 100 parâmetros |
| AUD-08 Identificação só nos formulários | Alto | Suficiente | |
| AUD-09 Revogação e sessão externa | Alto | Suficiente | Dois ajustes de redação (REV-19) |
| AUD-10 Inventário de operações | Alto | Suficiente | 189 operações e 31 de conta institucional conferidas |
| AUD-11 Marcas e destinatário | Alto | **Insuficiente** | REV-01 e REV-02 |
| AUD-12 Notas internas | Médio | Suficiente | Tabela própria, sem coluna de visibilidade |
| AUD-13 Dias sem expediente | Médio | Parcial | Peculiaridade local sem regra (REV-11) |
| AUD-14 Limites de complemento | Médio | Parcial | Conflita com a D-51 (REV-12) |
| AUD-15 Parecer e transferência | Médio | Parcial | Estado final e desfazer em aberto (REV-15) |
| AUD-16 Foco e código único | Médio | Suficiente | Falta teste com leitor de tela |
| AUD-17 Ajustes de tela | Médio | Parcial | "Descartar" e resposta retida (REV-05) |
| AUD-18 Vazamento nas listas | Médio | Parcial | Resta uma subconsulta em intercambistas (REV-07) |
| AUD-19 Resumo e gov.br | Médio | Parcial | REV-08 e REV-14 |
| AUD-20 Textos e arquivos | Baixo | Parcial | Lista incompleta (REV-17) |
| AUD-21 Polimento das telas | Baixo | Suficiente | Códigos internos na tela (REV-16) |
| AUD-22 Ícones | Baixo | Suficiente | |

Total: 10 suficientes, 11 parciais e 1 insuficiente.

## 3. Novos achados

### Altos

**REV-01. A limpeza das marcas de e-mail ficou só "por idade".**
- Onde: ARQ, AVI-R07 e seção 15.1; cronograma, Frente A.
- Evidência: a marca guarda apenas `ENVIANDO` ou `ENVIADA:<id>`, sem data (`Nucleo.js:65-109`). O adaptador não sabe sozinho o que tem 35 dias. O texto também deixou de fora o que foi aprovado em 25/12: apagar só o que o banco confirma como enviado, nunca apagar envio incerto e não reservar tarefa sem espaço. O defeito já reproduzido, em que um reenvio autorizado pode sair três vezes, não aparece.
- O bloqueio de reenvio acima de 35 dias acrescenta pouco. Mensagem `ENVIADA` já não pode ser reprocessada hoje, e o caso de risco é o envio incerto com a marca apagada.
- Correção: restaurar o critério aprovado. O adaptador pergunta ao Worker, em rota só de leitura, quais marcas estão confirmadas. O Worker é publicado antes do Apps Script. Se a segunda marca não couber, o adaptador informa sucesso. O alerta de 70% sai, ou ganha destinatário e canal.

**REV-02. O cancelamento de avisos na transferência está no ponto errado do código.**
- Onde: ARQ, AVI-R11 e seção 16; AT-14.
- Evidência: `reservadas()` roda depois do lote que já pôs a tarefa em `EM_EXECUCAO` (`worker/banco/api.mjs:193-194`). Cancelar ou omitir ali gera falha falsa ou envio incerto falso.
- Correção: cancelar no mesmo lote da transferência, com o `cancelarTarefas` que já existe em `int.mjs`. Como segunda defesa, conferir o destinatário antes ou dentro do lote de reserva.

**REV-03. O alias `noreply@usp.br` virou condição para aceitar a Frente A.**
- Onde: ARQ, N-06 e AVI-R01; AT-05; seção 18.2.
- Evidência: não há prova institucional de que o alias exista ou esteja autorizado. A captura de 10/11/2026 mostra outra coisa: a opção `noReply` do Apps Script já entregou mensagem como `noreply@usp.br`. O argumento do id não sustenta a trava, porque o código trata o id do Gmail como opcional (`RETORNO_EXIGIDO` está vazio para esse tipo de tarefa).
- Efeito: a etapa 2 exige a Frente A em produção. Um terceiro que não responda para o projeto inteiro.
- Correção: aceitar a limpeza e a trava sem o alias, e separar o remetente em AT-05 próprio, com duas rotas. Rota 1: `sendEmail` com `noReply`, sem id, confirmando pela tarefa. Rota 2: alias, se a USP o autorizar.

**REV-04. O núcleo `cha_*` está incompleto.**
- Onde: ARQ, 8.3, 13.2, 16.1 e 16.2.
- Evidência:
  - A seção 16.1 manda usar `doc_pastas_solicitacoes` como está, mas a chave dela aponta para `sol_solicitacoes` (migration 0063), e `doc.mjs` acha a pasta pelo pedido. Um chamado sem cadastro não consegue anexar. Um com cadastro cai na pasta do aluno, contra a seção 8.3.
  - Falta a tabela de eventos numerados, de que as seções 13.5 e 13.7 dependem.
  - Faltam as reações a `int.TAREFA_CONCLUIDA` e `pes.PESSOA_INCORPORADA`. Sem a segunda, juntar dois cadastros deixa chamados presos ao cadastro antigo.
  - A tabela da seção 13.2 está quebrada no meio.
- Correção: acrescentar `cha_eventos`, a pasta própria e as duas reações, e pôr `doc.mjs` na lista "Adaptar" de 16.2.

### Médios

**REV-05. A maquete perde texto e mistura a resposta retida entre chamados.** Os três pontos do Dot foram reproduzidos no navegador, em cópia da maquete.
- "Descartar" não descarta. O texto volta, porque o rascunho por pedido e aba continua guardado. Na versão anterior funcionava.
- A retenção é global. Com a resposta do chamado A retida, o aviso e o botão aparecem no chamado B. O teste enviou e concluiu B sem mostrar a mensagem nova que tinha chegado nele. Este defeito já existia na minha versão.
- O preenchimento automático não grava o rascunho. "Usar na resposta" abre o campo vazio. "Respostas prontas" some ao anexar arquivo, ao abrir "Nova previsão" ou quando a resposta fica retida. Na versão anterior funcionava.
- O que funciona: texto digitado fica isolado por chamado e por aba, também no parecer.
- Correção: guardar texto, retenção, ação retida e anexo por chamado e aba; gravar todo preenchimento pela mesma função; acrescentar os três casos ao AT-03; escrever isso na seção 10.2, porque o U-11 usa a maquete como referência.

**REV-06. "Tentar de novo" não alcança diplomas.** ARQ, 13.4, `ATE.NOTIFICACAO.REENVIAR`. Os avisos de diploma estão em `dip_comunicacoes` (`dip-documentos.mjs:81-82`), e não em `sol_notificacoes`. Correção: incluir essa ligação e dizer o que acontece com os avisos da própria Central.

**REV-07. Resta um vazamento em intercambistas.** Em `mix.mjs`, `concluidosSql` tem uma subconsulta de disciplinas que junta por e-mail. Ela mostra decisões de colega mesmo com o filtro antes do agrupamento. Correção: aplicar o alcance também nessa subconsulta e nos totais das abas, e fazer o AT-19 conferir os itens, não só as contagens.

**REV-08. O resumo diário (N-07) está cedo demais.** Ele usa dia útil, mas o calendário só chega na etapa 2. Seria também o primeiro e-mail do módulo, antes da Frente A. Não tem operação nem teste próprios. Correção: mover para a etapa 2 e criar o teste.

**REV-09. Testes AT fora da etapa certa.** Comparei a seção 17.13 com a 18.2.
- AT-04 mistura a concorrência (Frente A) com a prioridade do código por e-mail (etapa 6). Dividir em AT-04A e AT-04B. O critério de cinco envios de 10 MB sem `ADAPTADOR_OCUPADO` precisa dizer se os envios continuam um por vez.
- AT-14 mistura a Frente A com a 1B, e a parte da 1B não é exigida em etapa nenhuma.
- AT-12 (parte 1B), AT-16 (parte 6) e AT-18 (parte 2) estão na tabela de testes e faltam na lista da etapa.
- AT-21, o teste com servidores, não é exigido em nenhuma etapa.

**REV-10. A separação das travas não diz como.** No projeto do adaptador só há a trava de script e a de usuário, e as duas valem para a mesma conta. A trava do envio de arquivo também impede criar duas pastas para o mesmo aluno (`Nucleo.js:247-275`). Correção: nomear a trava do ciclo e a do envio, e manter uma trava curta na criação da pasta.

**REV-11. A "peculiaridade do setor" (N-05) não tem regra.** Não há registro na seção 13.2, efeito definido nem teste, e o texto fala em "suspensão". Ninguém pediu essa função. Correção: retirar da primeira entrega ou declarar que é só um aviso, sem efeito em prazo.

**REV-12. Os limites de complemento contrariam a D-51.** A seção 14.2 traz 10 por hora e 200 MB por dia por pedido, e a CMP-R08 e a seção 19.3 não trazem. Um envio completo tem 50 MB, então o quinto envio do dia já seria recusado. Correção: ao passar do limite, pedir verificação, como diz a CMP-R09, e não recusar.

**REV-13. Falta a volta atrás depois da etapa 2.** A seção 18.4 e os testes P-07 e G-28 dizem que desligar a chave traz a tela anterior. Para os chamados não existe tela anterior: pedidos abertos sumiriam com o prazo correndo. Correção: desligar a etapa 2 só impede chamados novos. Os abertos continuam visíveis e respondíveis, e a chave da 1B não desliga enquanto houver chamado aberto.

**REV-14. A conferência gov.br já vem marcada.** Em `SRV-11.2`, os três itens nascem marcados e aparecem também em "No balcão" e "Procuração". Essa conferência libera documento pessoal a externo. Correção: itens desmarcados, visíveis só no gov.br, com o registro liberado quando os três estiverem marcados, também no servidor.

### Baixos

- **REV-15. Transferir para quem está dando o parecer.** A regra cita só a chefia, mas o servidor também transfere. Falta dizer que o parecer fica `CANCELADO` e que a espera termina, e falta conciliar com a TRA-R07. Na maquete revisada, "Desfazer" não devolve o parecer.
- **REV-16. Telas e capturas.** Há códigos internos em textos de tela (N-03, N-05, N-07, HIS-R09), e o externo lê "Na etapa 5 entra só o botão Google". A captura `SRV-10.1` manda ler a mensagem nova "acima", mas ela não aparece; na captura anterior aparecia. O atalho Ctrl+Enter, previsto na seção 10, não funciona na tela de computador da maquete.
- **REV-17. Lista do AUD-20 incompleta.** Faltam `dip-documentos.mjs:75,81`, `sol.mjs`, `src/modules/atendimento.js:7`, `src/modules/trancamento-total.js:24` e `shared/intercambio-texto.mjs:8`.
- **REV-18. Exclusividade do Financeiro.** Levar a regra às operações `ATE.CHEFIA.GRAVAR` e `ATE.CHEFIA.SUBSTITUIR`, e ao caminho inverso, em `ACE.PORTAL.CONFIGURAR`.
- **REV-19. Sessão externa.** `ace_sessoes.portal` só aceita ALUNO e EQUIPE, então "externo" se decide pela identidade sem cadastro. A regra do `hd` precisa dizer que conta `@gmail.com` não tem esse campo e continua aceita.
- **REV-20. Divergências entre documentos.** O cronograma põe D-15, D-16 e D-21 como travas da etapa 5, e a ARQ 19.4 dá saída para as três sem resposta. O link do relatório para o cronograma está quebrado (`DEFINIVO`), como o Dot apontou. O AT-20 fixa 8 chaves, e serão mais na etapa 6, com `cha_chamados`.

### Fora do escopo, no código atual

O e-mail do BUSP à Contabilidade usa o e-mail do aluno como endereço de resposta (`busp.mjs:89`), e o adaptador recusa em definitivo endereço de resposta fora de `usp.br` (`Nucleo.js:17,99`). Para aluno com Gmail, esse aviso não sairia. Concluí por leitura, sem testar. O BUSP está aberto, por isso convém conferir logo.

## 4. Coerência entre arquitetura, maquete e cronograma

- **Arquitetura e código:** coerentes na estrutura. As divergências são REV-02, REV-04, REV-06 e REV-07.
- **Arquitetura e maquete:** as 20 telas modificadas correspondem às regras nos dois temas. As exceções são REV-05, REV-14 e REV-16.
- **Arquitetura e cronograma:** a ordem das etapas está certa. As exceções são REV-08, REV-09, REV-13 e REV-20.
- **Frente A e etapa 6:** a Frente A pode ser feita e homologada sozinha, desde que o AT-04 seja dividido e o alias deixe de ser condição.
- **Corrigido na especificação:** os 10 tratamentos suficientes. **Depende de implementação e teste real:** tudo, em especial D1 com 100 itens, envio pelo Google, reconstrução de `ace_identidades` e uso por servidores.

## 5. Decisões que dependem do responsável

| Nº | Decisão | Recomendação |
| --- | --- | --- |
| 1 | Como o e-mail sai como noreply | Opção `noReply` do Apps Script; alias só se a USP autorizar |
| 2 | Resumo diário para a chefia | Mover para a etapa 2 |
| 3 | Peculiaridade local do setor | Retirar da primeira entrega |
| 4 | Limites de 10 por hora e 200 MB por dia | Pedir verificação ao passar, sem recusar |
| 5 | CPF no e-mail do BUSP | Antecipar em PR próprio, com o endereço de resposta |
| 6 | D-58 e N-01 a N-07 constam como decididas por você | Confirmar, com as mudanças 1 a 3 |

Mais adiante: D-56 na etapa 4 e D-09 na etapa 7. Na etapa 5, só a D-22, do plano pago da Cloudflare, impede o início; D-15, D-16 e D-21 têm saída prevista. A D-27 ajuda a dimensionar a 1A e não trava. As chefias precisam estar preenchidas antes da 1B, um parecerista antes da 2B e quem confere identidade antes da 5.

## 6. Próxima etapa e condições mínimas

1. Você responde às seis decisões.
2. Uma rodada curta corrige os textos e a maquete, com esta lista. Sem código.
3. Conferência só das diferenças e congelamento, com PR de documentação na etapa 0.
4. A Frente A é a primeira implementação, com autorização própria.

Condições mínimas para a Frente A:
- REV-01, REV-03 e REV-10 corrigidos no texto;
- AT-04A e o teste da limpeza escritos, e o AT-05 separado do aceite;
- Worker publicado antes do Apps Script, com volta atrás descrita;
- homologação com conta de teste, sem dados reais.

A etapa 1A não depende da Frente A. Ela pode começar depois do congelamento e com o portal estável.

## 7. Limites desta revisão

- O parecer original `CHAMADOS-AUD-01_PARECER_INDEPENDENTE.md` não está na pasta nem no pacote. Reconstruí os achados pela matriz e conferi no código.
- Nada foi testado no Google nem no D1. A maquete foi testada em navegador, em cópia.
- Das 316 capturas, vi as 40 modificadas.
- Nada foi alterado na pasta vinculada nem no repositório.
