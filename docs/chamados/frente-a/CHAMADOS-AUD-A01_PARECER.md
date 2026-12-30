# CHAMADOS-AUD-A01: parecer da Frente A (PR #153)

27/12/2026. Revisão somente leitura. Nenhum teste foi repetido e nada foi alterado no projeto, no PR ou no Google.

## Resposta para Caio

**A Frente A pode seguir para a preparação da homologação controlada.** Não encontrei defeito que a bloqueie. O reenvio repetido foi corrigido: depois de um envio de resultado incerto, o sistema só volta a chamar o Gmail com uma nova decisão humana.

**O PR ainda não pode ser integrado e nada pode ser publicado.** Falta resolver a varredura de dados, que está vermelha por textos do meu pacote REV-02 e não pela Frente A. Falta também o relatório da validação em contêiner e o seu aceite. A publicação depende ainda da prova na conta de teste do Google.

| Decisão | Resultado |
|---|---|
| 1. Parecer técnico | **APTO COM RESSALVAS** para `05ddf36`. Três ressalvas baixas, nenhuma impede a homologação |
| 2. Integração do PR | **Não integrar ainda.** Três pendências, listadas abaixo |
| 3. Homologação e publicação | Pode ser preparada. Executar e publicar pedem autorizações próprias, que este parecer não dá |

Aviso de independência: escrevi a arquitetura e o pacote REV-02 que a Frente A segue. Não participei do código. Este parecer verifica o código contra o que foi aprovado e não serve como segunda opinião sobre a arquitetura.

## Plano usado

Comecei pelas transições de maior risco: autorização humana, chamada ao Gmail, gravação da segunda marca, perda da conclusão e vencimento da reserva. Depois vi a exclusão de marcas, o espaço cheio e as duas travas. Reaproveitei os testes da rodada 229 e a CI do GitHub. O rastreio do código bastou para as dúvidas que restaram.

**Identidade.** Base `419cc7a`, código testado `05ddf36` (árvore `00d7e3a`, 13 arquivos, +825 e −64), cabeça `9be828e` (só 9 arquivos de documentação a mais). O PR continua aberto, em rascunho e nessa mesma cabeça.

**Evidência mais nova que a rodada 229.** A CI [52117009099](https://github.com/caiolunardi/GRADIP_Plataforma/actions/runs/52117009099) rodou sobre a junção de `9be828e` com `419cc7a`. Passaram 929 testes de suíte (o banco foi de 458 na base para 479, os 21 novos), 35 jornadas de navegador e 469 casos do P4. São execuções da CI, não minhas.

## 1. Parecer técnico

**A. Reenvio de e-mail incerto: corrigido.** Segui a sequência decisiva no código:

1. A equipe autoriza o reenvio. O banco marca a autorização e zera as tentativas (`int.mjs:350-351`).
2. A reserva R é a primeira tentativa. A marca passa a `ENVIANDO:R` e é relida antes do envio (`Nucleo.js:89-133`).
3. O Gmail é chamado uma vez (`Nucleo.js:136`).
4. A gravação de `ENVIADA` falha. O erro é contido e o resultado segue como sucesso, com o identificador real (`Nucleo.js:144-145`).
5. A conclusão não chega ao banco. No vencimento, a mensagem vira `ENVIO_INCERTO`, a tarefa vira `FALHA_DEFINITIVA` e a autorização é retirada (`int.mjs:247-251`).
6. A tarefa não pode mais ser reservada. Reapresentar a mesma reserva também não envia, porque a marca já é a dela (`Nucleo.js:92`).

Total: uma chamada ao Gmail por decisão humana. O ensaio de conclusão perdida usa o mesmo caminho. Se a primeira marca não puder ser gravada, o Gmail não é chamado.

**B. Limpeza das marcas: segura.** A rota existe só no Worker da equipe e responde 404 no portal do aluno. Exige token, cliente, conta, permissão de Gmail e ambiente corretos. O banco decide a idade (mais de 35 dias, limite estrito) e exige mensagem enviada, tarefa concluída e mesmo identificador (`int.mjs:83-108`). A resposta é validada inteira antes da primeira exclusão, cada marca é relida e o teto é de 200 por ciclo (`Nucleo.js:247-302`).

**C. Espaço cheio: não consome trabalho.** A conta de 477.386 bytes está certa e a parada acontece antes de reservar (`Nucleo.js:235-242` e `316`). Marcas incertas nunca são apagadas. Com identificadores de 16 caracteres, o limite equivale a cerca de 186 e-mails por dia durante 36 dias.

**D. Travas: corretas no código.** O ciclo usa a trava de usuário e o envio de arquivo usa a de script. Não há pedido repetido da mesma trava. A de script é solta antes de mover o arquivo, inclusive em erro. Que as duas sejam independentes no Google é o esperado pela [documentação](https://developers.google.com/apps-script/reference/lock/lock-service), mas só a conta de teste prova.

**E. Contratos: preservados.** O trecho que fala com o Gmail não mudou: rascunho e envio, nome, cópias, endereço de resposta e identificador. Não há migration, manifesto, dependência, formulário ou CI no delta.

### Testes decisivos

| Teste | Evidência herdada | Minha inspeção | Execução nova | Conclusão | O que falta |
|---|---|---|---|---|---|
| F-11 | 60 dias, 80 e 160 por dia, 14.400 entregas, 4 incertas retidas, picos de 204.740 e 409.220 bytes | Refiz a conta dos picos à mão (71 bytes por marca, 36 dias) e fecha. O diário de entregas não depende das marcas | Nenhuma | Passa no simulador | Volume é hipótese. Tempo e cotas reais. A rota desse teste é simulada, a real foi testada à parte |
| AT-04A | Seis arquivos de 10 MiB, cinco pessoas, cinco pastas, e-mail concluído durante o envio | Uma aquisição por arquivo. O ciclo conclui mesmo com a trava de script negada | Nenhuma | Passa no simulador | Travas, busca do Drive e tempos reais |
| AT-05A | PARA, CC, CCO, nome, resposta com e sem, identificador, repetição sem segundo envio | O trecho do Gmail é igual ao da base | Nenhuma | Passa no simulador | Remetente e cabeçalhos numa caixa real |
| AT-14A | 34, 35 e 36 dias, 500 e 502 marcas, falhas, vencimento e perda de conclusão no D1 local | As asserções cobrem a sequência decisiva: dois envios no total, o incerto e o autorizado | Nenhuma | Passa no D1 local | Repetir com o Worker e o D1 de homologação |

Os quatro testes já existentes que mudaram não perderam cobertura. Três passaram a usar a nova fachada ou a identificar a reserva autorizada, e um ganhou as recusas da rota nova.

### Ressalvas

**AUD-A01-01. Uma tarefa inválida descarta o lote inteiro, sem aviso.** Baixa. Não bloqueia a homologação. Recomendo corrigir antes de publicar. Origem: Frente A.
- Onde: `adaptador/apps-script/Nucleo.js:318`, com `reservaValida` em `304-310`.
- Sequência: o banco reserva até dez tarefas. Uma vem fora do formato esperado, por exemplo com mensagem que não está `PRONTA`. O adaptador devolve lista vazia e não registra nada. Em cinco minutos, os outros e-mails do lote vencem e viram `ENVIO_INCERTO` sem ter sido tentados.
- Esperado: só a tarefa inválida é recusada e as outras seguem. Observado no código: todas se perdem. Na base, cada tarefa era tratada em separado (`Nucleo.js:200-215`).
- Alcance: nenhum fluxo normal atual cria essa tarefa. O único caminho que achei combina a limpeza da importação de pessoas (`importacao.mjs:78-79`) com um reprocesso manual. O risco maior é futuro: se o formato da reserva mudar sem o adaptador acompanhar, a fila se esvazia em `ENVIO_INCERTO`, dez por minuto.
- Correção mínima: recusar só a tarefa inválida e registrar um código no log.
- Teste decisivo: lote com uma inválida e uma válida. A válida sai uma vez e a inválida não chega ao Gmail.

**AUD-A01-02. E-mail parado só aparece no registro do Apps Script.** Baixa. Não bloqueia a homologação. Origem: Frente A.
- Onde: `Nucleo.js:316` (espaço cheio) e `Codigo.js:184-195` (Worker fora do ar ou propriedade ausente).
- Sequência: o ciclo para sem reservar e termina como execução normal. Na base, Worker inacessível aparecia como execução com falha. A conferência diária do banco (`int.mjs:426-450`) não aponta e-mail esperando na fila.
- Impacto: os alunos ficam sem aviso e a equipe não percebe. Nada se perde nem se repete.
- Correção mínima: uma divergência diária para e-mail disponível na fila há mais de um dia. Até existir, alguém olha o registro.
- Teste decisivo: e-mail pendente há 25 horas gera uma divergência, uma só vez.

**AUD-A01-03. A espera por pasta gasta tentativa e tempo da reserva.** Baixa. A medir na homologação. Origem: Frente A.
- Onde: `Nucleo.js:40-44`, usada em pasta e mover arquivo.
- Sequência: com envios de arquivo em curso, cada tarefa de pasta espera até 20 s e, se não conseguir, consome uma das cinco tentativas. Na base, o ciclo inteiro era pulado sem gastar tentativa. A reserva de pasta dura 120 s e a de e-mail, 300 s.
- Impacto: em pico longo, uma tarefa de pasta pode falhar em definitivo. Um e-mail atrás de muitas delas pode vencer sem ser enviado. A checagem de prazo (`Nucleo.js:133`) impede envio duplicado.
- É hipótese, não defeito demonstrado. Só mudar se a medição real mostrar ocorrência.

## 2. Integração do PR

| ID | Pendência | Situação |
|---|---|---|
| AUD-A01-04 | "Dados sensíveis" vermelha, o que também reprova "CI concluída" | **Herdada.** As mesmas 22 ocorrências, nas mesmas linhas, na base `419cc7a` e no PR. São 20 de `noreply@usp.br` e 2 endereços de exemplo, em `docs/chamados/rev-02/`. Nenhuma falha nova |
| AUD-A01-05 | Relatório da validação em contêiner (primeiro selo, `docs/governanca/CI.md:36`) | Não executada por falta de Docker. As suítes verdes da CI reduzem o risco, mas não substituem a regra |
| Aceite | Seu aceite deste parecer e do PR | Pendente |

Correção mínima da AUD-A01-04: registrar `noreply@usp.br` com motivo em `scripts/dados-publicos.json` e trocar os dois exemplos por endereços já permitidos. Teste decisivo: `node scripts/verificar.mjs --etapa dados` com zero ocorrências. Exige sua autorização.

Atenção: a `main` não tem proteção no GitHub. O site deixaria integrar mesmo com a CI vermelha. Quem segura é a regra do projeto.

## 3. Homologação e publicação

Prova mínima, em conta de teste, com dados sintéticos e destinos em lista fechada:

1. **Ambiente isolado.** Worker e D1 de homologação próprios. O Worker real só aceita `producao` na rota nova, então a limpeza não pode ser ensaiada contra ele (`api.mjs:172-175`).
2. **AT-05A.** Remetente, nome, cópias, resposta e identificador vistos na caixa de destino.
3. **AT-14A.** Marcas de 34 e 36 dias, Worker fora do ar, espaço cheio e conclusão perdida, com zero segundo envio.
4. **AT-04A.** Gatilho e Web App na mesma conta, para provar que as duas travas não se bloqueiam.
5. **F-11 curto.** Cerca de 6.000 marcas, medindo a duração do ciclo e da rota com 500 pares, e o consumo frente às [cotas](https://developers.google.com/apps-script/guides/services/quotas) (6 minutos por execução, 6 horas de gatilho e 100.000 chamadas por dia no Workspace).
6. **Volta atrás.** Repor o script anterior com o gatilho parado. Ele não reconhece `ENVIANDO:<reserva>` (`Nucleo.js:71` da base) e traz de volta o defeito do reenvio. Não autorizar reenvio enquanto ele estiver no ar.

A ordem continua: Worker primeiro, Apps Script depois. Numa recuperação do D1, o gatilho fica parado até a conferência. O reprocesso de e-mail incerto não tem tela no portal, então esse passo do ensaio será técnico.

## Checkpoint

- **Revisado:** `05ddf3619916fcab7cae1cca86548c275d38aaf4`. Cabeça do PR: `9be828e9f13ae3b721f158186ea35e12d2aaa7bd`.
- **Evidência aceita:** 222 testes Node e 3 jornadas da rodada 229, mais a CI 52117009099. Tudo em D1 local e Google simulado.
- **Abertos:** AUD-A01-01, 02 e 03 (ressalvas), AUD-A01-04 e 05 (integração).
- **Quando testar de novo:** mudança em `Nucleo.js` ou `Codigo.js` pede `frente_a_adaptador`, `frente_a_worker` e os testes P3 do adaptador. Mudança em `int.mjs` ou `api.mjs` pede `frente_a_worker` e a fila. Mudança só na lista de dados permitidos pede só a varredura. A CI completa roda uma vez, na cabeça final.
- **Próxima decisão:** autorizar uma rodada curta de correção com AUD-A01-01 e AUD-A01-04, no mesmo PR, enquanto se prepara o ambiente de teste. Assim a homologação roda uma vez só, no código final. A AUD-A01-02 pode esperar, com alguém olhando o registro, e a AUD-A01-03 depende da medição.
