# Relatório complementar — segunda passada

02/12/2026, noite. Mesma base `d40dfe4a17aefa8da3ea748d3662c379bb5ed397`. Partida desta passada: `a3aec64dfe020b386fce907c4a19fd7ab3fd1e93`. O veredito das duas passadas continua **seguro com condições**.

## Escopo e método

Reli o adaptador (`Nucleo.js` e `Codigo.js` inteiros), as rotas do `worker/banco/api.mjs`, do `index.mjs` (cron) e do `laboratorio/trt-demo/worker.mjs`, os envios e decisões de TRT, HAB, EXC e TRP, o módulo `doc`, a guarda em `unidade.mjs`, o expurgo em `aud.mjs`, o importador `sqlValor` e o operador `operacao.mjs`. Para cada suspeita nova houve teste em `testes/passada2.test.mjs`, salvo onde a nota diz inferido.

Não houve Cloudflare, D1 remoto, Google, portal publicado, segredo, correção de produto nem merge.

## Tabela de rotas

Papel “portal” é a lista em `laboratorio/trt-demo/worker.mjs`. “Banco” é `criarApi` sem essa lista. CSRF é origem permitida + `X-Gradip-Requisicao: 1` + JSON, em `sessao.mjs`.

| Rota | Método | Quem | Autorização | CSRF | Entrada | Lacuna |
|---|---|---|---|---|---|---|
| `/api/sessao` | POST | navegador | token Google, rota, guarda do batch | sim | objeto com `credencial` | `nbf` não entra (S-05) |
| `/api/sessao` | DELETE | sessão | `ACE.SESSAO.ENCERRAR` só dessa sessão | sim | corpo ignorado | não derruba as outras sessões (S-13) |
| `/api/sessao/consultar` | POST | sessão | sessão aberta; o alvo é o cookie | sim | corpo tem de ser `{}` | nenhuma achada |
| `/api/navegacao` | POST | sessão | insert confere sessão, prazo e conta não bloqueada | sim | `limparEventoDeNavegacao` descarta o resto | o portal responde 404; o banco aceita (S-08) |
| `/api/operacoes/CODIGO` | POST | sessão | catálogo, perfil ou conta, guarda no batch | sim | `validar` de cada operação | o banco não tem a lista do portal (S-08, S-14) |
| `/api/*` | OPTIONS | navegador | origem na lista | o preflight injeta o cabeçalho para testar a origem | métodos POST e DELETE | origem estranha fica 403, sem `Allow-Origin` |
| `/api/adaptador/reservar` | POST | adaptador | Bearer, audiência, `int_clientes`, tipo | não; é Bearer | até 10, UUID, versão | aluno com cookie não entra |
| `/api/adaptador/concluir` | POST | adaptador | reserva vigente e do mesmo cliente | não | resultado e retorno com forma | conclusão perdida deixa a tarefa até o fim do prazo |
| `/api/adaptador/bilhetes/usar` | POST | adaptador | cliente com `DRIVE.ARQUIVO.ENVIAR` | não | bilhete de 43 caracteres | no portal, só com `ENVIO_DIRETO=1` |
| `/api/adaptador/bilhetes/concluir` | POST | adaptador | transferência daquele documento | não | SHA-256; pasta com regex; arquivo só tamanho (S-09) | |
| outro `/api/` | * | — | 404 | sim, se passou da origem | | |
| `/api/catalogo/formularios` | GET | anônimo, portal aluno | `FORMULARIOS_ATIVO=1` | não se aplica | recusa query string | não devolve pessoa |
| `/__demo/contexto` | GET | anônimo | marca do banco confere | não se aplica | | devolve a URL do Web App se o envio está aberto; a URL não é senha |
| estático e fallback | GET, HEAD | anônimo | prazo da demonstração | | | sem CSP (S-03); fallback sem os outros cabeçalhos (S-04); API da demonstração 410 depois do prazo (S-11) |
| cron `*/5 * * * *` | relógio | rotina | identidade de rotina, sem HTTP | | | sela e expira sessão |
| cron `15 9 * * *` | relógio | rotina | idem | | | âncora, encerra bilhete vencido, reconcilia, apaga navegação com mais de 30 dias |
| outro cron | relógio | rotina | cai na rotina frequente | | | não eleva privilégio |
| `doPost` do Apps Script | POST | anônimo | bilhete; `ENVIO_DIRETO=ABERTO` | não há cookie | `conferirEnvio` | não encaminha reserva nem conclusão |
| `cicloDoAdaptador` | gatilho | conta de execução | trava de 1 s | | | se a trava falha, o ciclo não roda |
| `ensaioConclusaoPerdida` | editor | só `AMBIENTE=homologacao` | trava | | | não é URL |
| `diagnosticoIdentidade` | editor | | | | | loga `aud`, `iss`, `exp`, `email_verified`; não loga e-mail nem token |

Lacunas que viraram achado estão na coluna da direita. O restante da tabela foi lido e não gerou achado novo.

## Fila e adaptador

O ciclo reserva, executa e conclui uma tarefa por vez (`Nucleo.js` `ciclo`). A reserva no banco só grava se `id` e `versao` ainda batem (`int.mjs`, por volta da linha 198). Duas reservas da mesma linha: uma não muda. Se o adaptador cai depois de executar e antes de concluir, a tarefa fica `EM_EXECUCAO` até `reservada_ate`. Depois disso volta a ser candidata. E-mail com reserva vencida vai a `ENVIO_INCERTO` e `FALHA_DEFINITIVA`, sem segundo envio automático. Arquivo no Drive é achado pela propriedade `gradipTarefa` ou `gradipDocumento` antes de criar outro.

Quem enfileira: o batch de uma operação já autorizada (recibo do aluno, aviso da equipe, âncora da rotina). O adaptador não cria tarefa; só reserva e conclui as do seu cliente. Conta de aluno em `/api/adaptador/reservar` não tem o Bearer e leva 401.

O que a segunda passada mediu de novo está em S-15, S-16, S-17 e S-18.

## Achados novos

Os textos longos estão em `ACHADOS.md`. Aqui, o mínimo para ler sem o outro arquivo.

### S-12 — ano de ingresso do cliente

- **Severidade:** média. **Prova:** provado.
- **Onde:** `worker/banco/modulos/trt.mjs`, pré-condição `ano_ingresso_valido`, por volta da linha 68.
- **Evidência:** vínculo 2024, JSON com 2000, HTTP 200, coluna `ingresso_ano_informado` = 2000. `passada2.test.mjs`.
- **Impacto:** a equipe vê um ano que não é o do cadastro.
- **Correção:** gravar o ano do vínculo.

### S-13 — sessão anterior sobrevive ao login novo

- **Severidade:** baixa. **Prova:** provado.
- **Onde:** `ACE.SESSAO.INICIAR` não encerra as outras; `ACE.SESSAO.ENCERRAR` fecha uma.
- **Evidência:** dois cookies do mesmo sujeito, os dois com HTTP 200 em `TRT.FORMULARIO.CONSULTAR`.
- **Impacto:** cookie copiado vale até 8 h ou 12 h, ou até bloqueio.
- **Correção:** encerrar as outras sessões no login, ou “sair de todos”.

### S-14 — bilhete avulso na API do banco

- **Severidade:** média. **Prova:** provado.
- **Onde:** `doc.mjs` `DOC.BILHETE.EMITIR`, linhas 136–139. O portal não lista o código (`trt-demo/worker.mjs`).
- **Evidência:** aluno fictício recebe HTTP 200, bilhete em `devolvido`, nome gravado `../segredo.pdf`. O validador também aceita byte nulo no nome.
- **Impacto:** o envio avulso que saiu do portal continua na API crua. Não é IDOR: o documento fica na pessoa da sessão. Quem só usa o portal não chega nessa operação.
- **Correção:** desativar a operação ou gerar o nome no servidor e barrar `\`, `/` e controle.

### S-15 — Reply-To fora da lista

- **Severidade:** baixa. **Prova:** provado.
- **Onde:** `Nucleo.js` linhas 74–85.
- **Evidência:** homologação com lista só do aluno; `responder_para` de outro domínio é enviado.
- **Correção:** conferir o Reply-To junto com PARA, CC e CCO.

### S-16 — exceção do Gmail vira incerto e não reenvia

- **Severidade:** baixa. **Prova:** provado.
- **Onde:** `Nucleo.js` linhas 82–88.
- **Evidência:** a primeira chamada lança erro; a segunda não chama o Gmail. As duas voltam `INCERTO`.
- **Impacto:** falha antes do aceite trava o aviso. Reprocesso manual pode duplicar se a primeira chegou a sair. O desenho evita o duplo envio automático. Está certo nisso e largo no `catch`.
- **Correção:** `FALHA_REPROCESSAVEL` quando der para saber que não houve aceite.

### S-17 — consulta do Drive com id colado

- **Severidade:** baixa. **Prova:** concatenação provada; uso com id malicioso inferido.
- **Onde:** `Codigo.js` linha 69.
- **Evidência:** o fonte concatena `pasta` entre aspas. Um id com aspas muda a consulta. Os escritores que li usam regex sem aspas.
- **Correção:** não concatenar; rejeitar id fora do regex.

### S-18 — PDF com HTML depois do cabeçalho

- **Severidade:** baixa. **Prova:** provado.
- **Onde:** `formatoPeloConteudo` no Worker e no `Nucleo.js`.
- **Evidência:** `%PDF-` + `<script>` devolve `PDF` nos dois.
- **Impacto:** a prévia é do Drive, não do nosso HTML.
- **Correção:** nenhuma além do `nosniff` do S-03.

### S-19 — npm audit

- **Severidade:** informativa. **Prova:** provado no relatório do npm.
- **Onde:** `ws` via `miniflare` via `wrangler` de desenvolvimento. 3 altas, 0 críticas.
- **Impacto:** não está no bundle do aluno. O operador ainda exige wrangler `4.162.0` e recusa outra versão.
- **Correção:** quando a pinagem for revista, subir o wrangler.

### S-20 — decisão de disciplina fora de ordem

- **Severidade:** baixa. **Prova:** inferido.
- **Onde:** `exc.mjs` `EXC.ITEM.DECIDIR` por volta da linha 183 e o equivalente do TRP.
- **Evidência:** a pré-condição é “pendente”, não “menor ordem pendente”. Não houve HTTP desta operação nesta passada.
- **Impacto:** a equipe pode fechar o pedido pela última disciplina. O aluno não chama essa operação (perfil + portal EQUIPE). O teste da segunda passada mostrou o aluno levando 403 em `TRT.PEDIDO.CONCLUIR`.
- **Correção:** só se a ordem de preferência for obrigatória.

## Revisão dos achados 1 a 11

| ID | O que a segunda passada fez |
|---|---|
| S-01 | Severidade **alta** mantida. O CC livre é do TRT (recibo no envio e motivo no indeferimento). HAB, EXC e TRP não copiam contato digitado. O mandato antigo pedia o mesmo desenho nos quatro; isso foi corrigido no texto. |
| S-02 | Mantido, média, provado. Nenhuma rota nova devolve menos texto de erro. |
| S-03 | Mantido, média. Não apareceu XSS novo. `link_jupiter` só aceita `https://` (`shared/disciplinas.mjs` linha 34) e na ficha é campo, não link solto. |
| S-04 | Mantido, baixa. |
| S-05 | Mantido, baixa. Emissor, público e `alg: none` continuam como na primeira passada. Não há confusão HMAC/RSA: a chave importada é RSASSA e `alg` tem de ser RS256. |
| S-06 | Mantido. A hipótese da 0048 segue não reproduzida. |
| S-07 | Mantido, informativa. Decisão do responsável. |
| S-08 | Mantido e ficou concreto no S-14: a lista do portal é o que segura o bilhete avulso. |
| S-09 | Mantido, baixa, inferido. O S-17 é a consulta; o S-09 é o id de arquivo sem o regex. |
| S-10 | A varredura por padrão no histórico (PEM, `AIza`, `AKIA`, `ghp_`, Slack, JWT) continua sem commit. Não repeti valor. |
| S-11 | Mantido. O 410 do teste de navegação é esse prazo, não uma falha de tela do B2. |

Nenhuma severidade dos 1–11 subiu ou desceu.

## O que a fila faz se o adaptador cai

| Momento da queda | Efeito |
|---|---|
| Antes de reservar | Nada muda. |
| Depois de reservar, antes de executar | No fim do prazo a tarefa volta. E-mail vira incerto e não reenvia sozinho. |
| Durante o Gmail, com exceção | `INCERTO`, propriedade `ENVIANDO`, segundo ciclo não envia (S-16). |
| Gmail ok, conclusão perdida | Igual à reserva vencida: incerto, sem segundo envio, até a equipe confirmar reprocesso. |
| Drive ok, conclusão perdida | A propriedade `gradipDocumento` / `gradipTarefa` acha o arquivo na tentativa seguinte. |
| `doPost` no meio do upload | A trava solta no `finally`. O bilhete fica em transferência até o prazo curto; a outra apresentação leva `TRANSFERENCIA_EM_CURSO` ou, depois, pode retomar pelo hash. |

## Operação e segredos

`laboratorio/pessoas-reais/operacao.mjs` não escreve no remoto sem `--executar`. Confere conta, nome do banco e UUID antes. Apaga token de API do ambiente do processo. Recusa wrangler que não seja `4.162.0`. `sqlValor` duplica aspas simples. Isso segurou. O risco que sobra é operacional: o alvo está fixo nos nomes `gradip-plataforma-beta` e `gradip-servidores-beta`. Não executei o script.

## O que segue sem cobertura

- Google, Drive, Gmail, D1 remoto, portais no ar, runtime `06949b7`.
- Corrida de dois adaptadores de verdade. A versão no batch foi lida, não medida com dois processos.
- HTTP de `EXC.ITEM.DECIDIR` e `TRP.ITEM.DECIDIR` (S-20 ficou inferido).
- `tests/trt/browser.test.mjs` não terminou na primeira passada e não foi repetido.
- Varredura de segredo é por padrão, não leitura ocular de cada blob do histórico.

## Veredito consolidado

**Seguro com condições.**

As condições da primeira passada continuam. A segunda acrescenta: não tratar o ano de ingresso informado como o do cadastro (S-12); não expor a API do banco ao navegador enquanto `DOC.BILHETE.EMITIR` existir (S-14). O bloqueio principal da virada com e-mail real continua sendo o S-01.
