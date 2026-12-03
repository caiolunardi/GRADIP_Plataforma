# Parecer — revisão independente do PR #72

Revisão do Grok, em 03/12/2026. O ChatGPT implementou. Este parecer confere o código e os testes; o relatório do implementador não foi tratado como prova.

## Conclusão

Aprovo integrar as duas correções, S-01 e SEG-007. Esta revisão não pede ajuste de código antes da integração.

1. **S-01 está corrigido** no recibo, no aviso, no indeferimento e na remessa ao adaptador, inclusive para mensagem que já estava na fila e para contato removido ou trocado antes dessa remessa.
2. **SEG-007 está corrigido**: a busca percorre as páginas, deduplica o id e, se o resultado fica incompleto, não cria nem escolhe pasta.
3. **As suítes completas passaram nos dois SHAs.** Não apareceu regressão em HAB, EXC, TRP, DOC, sessão ou fila.
4. **A integração local está aprovada.**

A aprovação local não é homologação de produção. Não consultei Cloudflare, D1 remoto, Gmail, Drive, Web App publicado nem portal. Publicar o Worker e a versão nova do Web App continua sendo passo do operador, depois do aceite. Atualizar só o Apps Script não aplica o S-01. Atualizar o Worker sem publicar a versão nova do Web App deixa a busca de pasta na versão antiga.

O head do PR #72, lido na API em 03/12/2026, é `8adacc5ea47fb8bd8fad45c61ea4ee6c4764616a`. É o SHA pedido. O head não andou. A base do PR é `d40dfe4a17aefa8da3ea748d3662c379bb5ed397`. O commit revisado é `fix: restringir copias do TRT e completar busca de pastas legadas`, na branch `fix/seguranca-envios-pastas-20261202`.

`docs/correcoes/seguranca-envios-pastas-20261202/REVISAO_GROK.md` pede o parecer e não indica outro caminho que exigisse push na branch do PR. O parecer ficou nesta branch nova, `audit/revisao-pr72-20261202`, criada a partir de `8adacc5`. Nenhum código de produto foi alterado. Não houve merge, rebase nem push na branch do PR #72, na `main` ou em branch do Claude.

## Ambiente e versões

| Ferramenta | Esta revisão | Relatório do implementador |
|---|---|---|
| Node | v22.23.5 | v24.22.3 |
| Wrangler | 4.162.0 | 4.162.0 |
| Vite | 7.1.0 | 7.1.0 |

O Node desta máquina é outro. As suítes pedidas passaram aqui. Isso fica como diferença de ambiente, separada do contrato do produto. O modelo D1 local foi criado nesta sessão; a ausência do temporário antigo não entrou como defeito.

Comandos e saídas: `evidencias/COMANDOS.md`, `evidencias/SUITES.txt`, `evidencias/adversarial-8adacc5.log`, `evidencias/adversarial-d40dfe4.log`, `evidencias/testes-do-pr-em-d40dfe4.log`.

## Testes executados

| Bateria | `8adacc5` | `d40dfe4` |
|---|---|---|
| `tests/banco/*.test.mjs` | 298/298, saída 0 | 280/280, saída 0 |
| `tests/frontend/*.test.mjs` | 171/171, saída 0 | 171/171, saída 0 |
| Operador, login alternativo e portal simulado | 20/20, saída 0 | 20/20, saída 0 |
| `migracoes.mjs conferir` | 147/147 | 147/147 |
| `node --check` de `Codigo.js` e `Nucleo.js` | saída 0 | saída 0 |
| Testes adversariais desta revisão | 16/16, saída 0 | 1/16 passou e 15 falharam |
| Testes finais do PR sobre o produto antigo, com o simulador novo | (já estão nos 298) | 33 passaram e 14 falharam, em 47 |

A base tem 280 testes de banco porque os 18 casos novos ainda não existem nesse SHA. Os 280 que já existiam passaram nos dois lados. Interface, operador e migrations têm o mesmo resultado nos dois SHAs. O arquivo de login alternativo entrou na bateria de 20 e passou nos dois; `worker/banco/pessoas-regras.mjs` e `worker/banco/google.mjs` não estão no diff.

### O que os testes do PR demonstram

Rodei os arquivos finais do PR em cima do produto de `d40dfe4`, trocando só o simulador e os testes. Catorze falharam pelo comportamento antigo:

- S-01: contato livre, contato de outra pessoa, contato histórico, troca entre preparação e batch, cópia revogada depois do recebimento, cópia antiga na fila. No contato livre, o produto antigo gravou 6 destinatários onde o teste espera 3 (um PARA por mensagem, sem CC).
- SEG-007: pasta exata na página seguinte, ambiguidade na página seguinte, busca incompleta, token repetido, limite, página vazia, varredura antes de criar, id repetido. Na busca incompleta, o erro veio `null` em vez de `BUSCA_DA_PASTA_INCOMPLETA`.

Três testes novos passam também no código antigo e, sozinhos, não provam a correção: a cópia positiva do contato atual, a ausência de CC quando o contato é o próprio login, e a preservação de CC de outro módulo. O teste do portal (`p4_portal_entrada.test.mjs`) também passa em `d40dfe4`. Ele documenta a entrada filtrada que já existia. Não é correção nova do S-14, e o próprio relatório diz que a API direta não mudou.

Os testes antigos de DOC, TRT e acompanhamento passaram com as fixtures novas. Eles continuam sendo regressão, não a prova do furo que foi fechado.

### Testes adversariais

O arquivo `testes/adversarial.test.mjs` usa o Worker real, o D1 local e o `Codigo.js`/`Nucleo.js` reais, com Drive e Gmail simulados. Em `8adacc5`, 16/16. Em `d40dfe4`, 15 falharam e 1 passou.

O que passou nos dois é a guarda de regressão: CC de mensagem marcada como `hab`, `exc` ou `trp` continua na remessa. No código antigo não havia filtro, então o teste também passa. A prova do S-01 está nos 15 que só passam depois da correção.

A primeira escrita do caso síncrono do Web App chamava `receberEnvio_` sem o callback do Worker e comparava um objeto de outro contexto de execução. Ajustei só esse teste e repeti. O código de produto permaneceu o de `8adacc5`. O log arquivado é a repetição verde.

## S-01 — o que foi conferido

O destinatário principal continua o e-mail da sessão. A cópia só entra se o endereço, em minúsculas, é um contato atual da mesma pessoa e é diferente do login.

- Recibo, no batch: `worker/banco/modulos/int.mjs:28-29`, chamado por `worker/banco/modulos/trt.mjs` quando o pedido não está em ensaio. A pessoa comparada é a da conta (`ace_identidades.pessoa_id`), pelo helper já existente `pessoaDoEmailAtual` em `worker/banco/pessoas-regras.mjs:11`. Esse helper não mudou. Ele exige e-mail presente em `pes_emails`, pessoa não arquivada e não incorporada, e igualdade com o institucional ou o alternativo atual. O fallback sem linha em `pes_contatos` continua o do helper.
- Aviso e indeferimento: `worker/banco/trt-aviso.mjs:16-18`, usado nas linhas 59 e 82. A pessoa comparada é `sol_solicitacoes.solicitante_pessoa_id`, não quem executa a operação. O teste com o e-mail institucional da equipe (`dois@exemplo.invalid`) não gerou CC no recibo, no aviso nem no indeferimento.
- Remessa ao adaptador: `worker/banco/modulos/int.mjs:93-97`, chamada por `worker/banco/api.mjs:169` na rota `reservar`. Há um único caminho. Homologação e produção do Worker usam esse código; a diferença de ambiente do Gmail está no adaptador.

Fila anterior: uma linha CC inserida à mão, como mensagem gravada antes da correção, permanece em `int_mensagem_destinatarios` e some do payload. Em `AMBIENTE=producao` o rascunho simulado sai só com PARA. Em `AMBIENTE=homologacao`, com `DESTINOS_PERMITIDOS` igual ao login, o envio também sai só com PARA. No produto antigo o mesmo teste devolveu o CC `terceiro.fila@provedor.invalid` no payload.

Contato removido ou trocado antes da reserva: apagar o e-mail, ou passar o alternativo atual para outro endereço, tira a cópia da remessa. O endereço novo não é acrescentado no lugar. As linhas históricas continuam na tabela. No produto antigo as duas cópias seguiam no payload.

Gmail e login alternativo, decisão A2: um `@gmail.com` fictício que não está no cadastro não entra em CC, e o PARA segue sendo enviado em produção. O mesmo domínio, quando é o alternativo atual da pessoa, entra em CC em produção. Na homologação, a lista `DESTINOS_PERMITIDOS` (`adaptador/apps-script/Nucleo.js:75-81`) continua recusando o destino que não está nela, com `DESTINO_NAO_PERMITIDO` e sem rascunho; com os dois endereços na lista, o envio ocorre. Não houve lista nova de domínios em produção. A suíte de login alternativo passou nos dois SHAs.

Identificação pendente: com `divergencia: true`, o pedido fica `PENDENTE` e `solicitante_pessoa_id` nulo. A linha de CC chega a ser gravada, porque o recibo compara com a pessoa da conta. Na reserva, a comparação é com o solicitante, e o payload leva só o PARA. Aviso e indeferimento já exigem identificação confirmada no módulo TRT, antes desta correção.

Pessoa arquivada ou incorporada entre o pedido e a reserva: a cópia sai do payload. O helper exclui `arquivada_em` e `incorporada_por_id`.

Janela depois que o adaptador já recebeu o payload: executei o Gmail simulado com o objeto da primeira reserva e a cópia ainda estava nele. Uma segunda leitura de `reservadas` para o mesmo `reserva_id`, depois de tirar o contato do cadastro, devolve só o PARA. O filtro atua na leitura da reserva. Não recolhe o que o adaptador já tem em memória, nem mensagem já entregue ao Gmail. É o limite que o relatório descreve. O teste `S-01: payload já montado não é recolhido` fixa esse comportamento. Não é falha da correção pedida.

O pacote `adaptador/producao-email/montar.mjs:27-28` copia os mesmos `Codigo.js` e `Nucleo.js`. A cópia local para uma pasta temporária ficou idêntica (`diff -q` sem diferença). Homologação e produção do adaptador são o mesmo fonte; `AMBIENTE` só liga ou desliga a lista fechada.

## SEG-007 — o que foi conferido

`adaptador/apps-script/Codigo.js:76-94` pede `nextPageToken` e `incompleteSearch`, páginas de 100, no máximo 100 páginas. Página vazia com token seguinte não encerra. Id repetido entra uma vez. Token repetido, `incompleteSearch` ou o limite com continuação lançam `BUSCA_DA_PASTA_INCOMPLETA` e descartam o que já foi visto.

`adaptador/apps-script/Nucleo.js:222-234` só decide ausência, uma pasta ou ambiguidade depois da busca completa. A conferência exata do Nº USP continua no núcleo. Pasta já registrada (`pasta_drive_id`, linha 217) e pasta achada por `gradipPessoa` (linha 220) continuam na frente e não dependem dessa busca. O teste com a pasta registrada passou mesmo com a busca por nome programada para falhar.

Casos que o teste do PR não separava e esta revisão executou no Drive simulado:

- Pasta exata só na terceira página (201 parciais antes): reutilizada, sem pasta nova. Com outra exata na primeira página e a segunda na terceira: `PASTA_DO_ALUNO_AMBIGUA`, nada criado, documento segue `AGUARDANDO_TRANSFERENCIA`. No código antigo a chamada pede `pageSize` 10 e não segue o token.
- Página vazia no meio e o mesmo id repetido antes de um segundo id exato: ambiguidade, não uma pasta só.
- `incompleteSearch`, token repetido, token que volta a um token anterior, ou limite de 100 páginas, todos com uma candidata já vista na primeira resposta: `BUSCA_DA_PASTA_INCOMPLETA`, zero criações, nenhuma pasta `PESSOA` registrada. No código antigo a busca incompleta devolveu sucesso (`erro` nulo) e ficou com a candidata da primeira página.
- Exceção na segunda página, depois de uma candidata: o `receberArquivo` rejeita, não cria arquivo nem pasta. O `doPost`, caminho síncrono do Web App, responde `FALHA_TEMPORARIA` (`Codigo.js:215-216`) e também não cria. No código antigo não houve rejeição: a primeira página bastou para escolher a pasta.
- Depois de `BUSCA_DA_PASTA_INCOMPLETA`, a repetição imediata recebe `TRANSFERENCIA_EM_CURSO`. Avançando o relógio local para depois da janela de 120 segundos, a busca completa reutiliza a pasta exata. O bilhete não fica concluído como sucesso na falha.
- O simulador novo, com 201 pastas parciais e a exata no fim, emitiu pelo menos três páginas, `pageSize` 100 e `pageToken` na segunda. O código antigo, com o simulador antigo, nem expõe `listagens`; a prova de contrato nesse caso é o Drive simulado que pagina de propósito, acima.

`criarPasta` e `criarArquivo` ficam depois da busca (`Nucleo.js:233-234` e o recebimento que só grava se houver pasta e conteúdo conferido). Resultado parcial não chega neles.

## Regressão

Banco, interface, operador (inclui TRT liberado, login alternativo e portal), migrations e sintaxe do Apps Script passaram em `8adacc5` e em `d40dfe4`. O filtro de remessa, quando a mensagem está marcada como `hab`, `exc` ou `trp`, mantém o CC. Sessões continuam de pé no mesmo cenário. Pasta registrada, pasta de outra pessoa, ensaio sem raiz e as regras antigas de anexo passaram no arquivo do PR também contra o produto antigo.

## Achados

Prioridade pelo efeito para o aluno e para a equipe. Refinamento sem efeito demonstrado não bloqueia estas duas correções.

### Comprovados

Nenhum defeito comprovado impede a integração.

O que ficou comprovado, com o comportamento novo no SHA revisado e a falha correspondente em `d40dfe4`:

| Efeito | Onde | Prova |
|---|---|---|
| CC livre, de outra pessoa ou histórico não entra em recibo, aviso e indeferimento | `int.mjs:28-29`, `trt-aviso.mjs:16-18` | adversarial no SHA novo; no antigo, 6 destinatários em vez de 3 |
| Fila antiga e contato removido ou trocado antes da reserva não saem no e-mail; o histórico da tabela permanece | `int.mjs:93-97`, `api.mjs:169` | payload só com PARA; rascunho de produção e de homologação sem CC. No antigo, o CC da fila veio no payload |
| Gmail fictício só recebe CC se for contato atual; a lista de homologação continua fechada | `Nucleo.js:75-81` | produção envia o alternativo `@gmail.com` cadastrado e não envia o livre; homologação recusa CC fora da lista |
| Identificação pendente não entrega a cópia | `trt-aviso.mjs:18` na remessa usa o solicitante, que fica nulo | linha de CC existe; payload só tem PARA |
| Pessoa arquivada ou incorporada perde a cópia na reserva | `pessoas-regras.mjs:11` | payload só com PARA |
| Busca incompleta, token repetido, token que reaparece, limite ou erro no meio não escolhe a pasta já vista nem cria outra | `Codigo.js:83-94`, `Nucleo.js:225-228`, `Codigo.js:216` | `BUSCA_DA_PASTA_INCOMPLETA` ou `FALHA_TEMPORARIA`, `criados = 0`. No antigo, a primeira página era tratada como resultado final |
| Duplicata na terceira página gera ambiguidade; uma única exata na terceira é reutilizada | `Codigo.js:84-85`, `Nucleo.js:230-231` | teste com 202 itens paginados de 100 em 100 |
| Pasta já escolhida no cadastro não passa pela busca paginada | `Nucleo.js:217` | arquivo cai na pasta registrada com a busca por nome derrubando erro |

Limite comprovado, sem bloqueio: depois que `reservadas` montou o payload, tirar o contato do cadastro não apaga essa cópia do objeto que o adaptador já recebeu. A leitura seguinte já omite o CC. Coincide com o desenho declarado (a rechecagem é na geração e na entrega ao adaptador).

### Inferências

- Os dois deploys do adaptador, o projeto completo e o de produção só de e-mail, recebem a mesma busca e o mesmo Gmail porque `montar.mjs` copia os dois arquivos. A cópia local foi idêntica. Isso não mostra a versão que está publicada agora.
- O login pelo e-mail alternativo segue a rota anterior. O diff não mexe em `google.mjs` nem no helper, e a suíte `login-alternativo.test.mjs` passou nos dois SHAs. Não reabri a decisão A2.
- Um endereço que já é contato atual da pessoa entra na remessa mesmo que não seja, letra por letra, o `email_contato` daquele pedido. O TRT só grava o contato declarado; o filtro da fila aceita qualquer contato atual daquela pessoa. Continua dentro da regra pedida (contato atual da mesma pessoa).
- `acharPorPropriedade` (`Codigo.js:68-71`) ainda lê uma página de tamanho 2, sem token. A consulta é por propriedade do aplicativo, não pelo nome legado. Não montei um caso em que isso escolhe a pasta errada. Fica de fora do SEG-007 como foi definido.
- O TRT não grava papel CCO. O filtro da remessa deixa passar papel diferente de CC. Não há, hoje, um CCO do TRT para vazar.

### Sugestões

Nenhuma é condição para integrar estas duas correções.

- Exceção genérica do Drive no meio da busca, no `doPost`, vira `FALHA_TEMPORARIA`, enquanto incompletude, token e limite viram `BUSCA_DA_PASTA_INCOMPLETA`. Os dois caminhos deixam de criar pasta. Unificar o código ajudaria a equipe a ler o motivo; o aluno já é orientado a tentar de novo ou procurar o Serviço de Graduação.
- O teto de 100 páginas de 100 itens recusa a busca em vez de criar pasta. É o lado seguro. Só apareceria para um aluno se houvesse mais de 10 mil pastas cujo nome contém aquele Nº USP.
- O S-14 permanece como está: o teste local mostra a entrada filtrada do portal e passa também na base. A API direta do banco não foi fechada nesta branch. Segue para a consolidação posterior, junto com o restante da auditoria do PR #71.

## Prioridade para alunos e equipe

O S-01 era o achado alto da auditoria do PR #71: a conta institucional podia copiar recibo, aviso e indeferimento para um endereço digitado no pedido. Isso fica restrito ao contato atual da própria pessoa, de novo na hora de mandar ao adaptador. O aluno continua recebendo o e-mail no login. Um contato válido já cadastrado, inclusive Gmail alternativo, continua podendo receber a cópia. Quem teve o contato trocado ou removido deixa de receber a cópia que ainda estava na fila; a mensagem principal segue.

O SEG-007 evita que uma pasta legada fora da primeira página seja ignorada, com pasta duplicada, ou que duas pastas exatas em páginas diferentes sejam tratadas como uma só. Busca pela metade não grava arquivo nem registra pasta. O aluno vê a transferência em aberto e pode repetir depois da janela curta. A equipe não precisa escolher uma pasta que o sistema teria inventado a partir de uma lista cortada.

Os outros achados da auditoria ficam para a rodada seguinte, como o responsável pediu.
