# Parecer — auditoria de segurança de ponta a ponta

02/12/2026. Auditor independente. O autor do código não participou desta rodada.

## Veredito

**Seguro com condições.**

Não é seguro liberar a virada para os alunos com o envio real de e-mail ligado do jeito que está. O núcleo de identidade, sessão, autorização no batch e o isolamento do pedido do aluno se sustentam no que foi provado em D1 local. O caminho que falta fechar é o do e-mail institucional e, junto, o de erros do motor e o de cabeçalhos do HTML.

A segunda passada (mesmo dia, à noite) não mudou esse veredito. Confirmou o S-01 e estreitou o alcance: o CC livre é do trancamento total, não de HAB, EXC ou TRP. Acrescentou duas médias: o ano de ingresso do TRT é o inteiro que o aluno manda (S-12), e a API do banco, sem a lista do portal, ainda emite bilhete avulso com nome escolhido pelo cliente, inclusive `../` (S-14). Detalhe em `RELATORIO_COMPLEMENTAR.md`.

Este parecer não homologa produção, Google, Drive, Gmail nem os portais publicados. Nada disso foi acessado.

## Resposta ao objetivo

A pergunta era se a informação dos alunos e da equipe trafega e fica guardada de forma segura em todo o caminho, do navegador ao Worker, ao D1, à fila, ao adaptador e ao Drive/Gmail, e de volta.

No trecho provado:

- Quem não tem conta não abre sessão. O token precisa de assinatura RS256, emissor do Google, público configurado, validade e `email_verified`. `alg: none` é recusado e não vira linha de auditoria.
- O cookie é `__Host-gradip_sessao`, HttpOnly, Secure, SameSite=Strict, sem `Domain`. A origem fora da lista não recebe `Access-Control-Allow-Origin`. O cabeçalho `X-Gradip-Requisicao` é exigido na API do navegador.
- O aluno autenticado grava e lê o próprio pedido. Outra conta, no ensaio local, não vê a lista, não abre o pedido pelo id e recebe 403 na ficha da equipe. Campo `pessoa_id` ou `solicitante_pessoa_id` vindo do cliente é recusado. A janela sazonal fechada recusa no servidor com `confirmou: true`.
- A decisão de autorização volta a ser tomada no batch, com o relógio do banco. Conta bloqueada e sessão encerrada entram nessa guarda. A conta de setor não passa em escrita (`CONTA_PESSOAL`).
- O bilhete de anexo é opaco (32 bytes, só o SHA-256 no banco). A consulta do titular não devolve id do Drive. O Web App anônimo só aceita bilhete mais arquivo; não é um proxy da fila.
- A trilha omite e-mail e texto livre na classe que não é `COPIA`. Gatilhos impedem alterar ou apagar `aud_eventos`.

O trecho que não está seguro para a virada:

- O aluno informa `email_contato`. O recibo e o aviso da equipe, inclusive o motivo do indeferimento, copiam esse endereço em CC. No adaptador com `ambiente === 'producao'`, `DESTINOS_PERMITIDOS` não é consultada. Qualquer endereço que passe no formato recebe o texto, enviado pela conta institucional. Fora de produção a mesma chamada é recusada. Prova nos testes adversariais 1 e 9.
- Uma falha de SQL devolve o texto do motor no JSON (`motivo`). Prova no teste 10.
- O HTML do portal real sai sem Content-Security-Policy, sem `X-Frame-Options` e sem `X-Content-Type-Options`. O script do Google Identity Services é carregado de `accounts.google.com`. Não achei um XSS provado com dado do atacante nas telas lidas; o `esc()` cobre os campos de pessoa que conferi. A ausência de CSP continua sendo condição, porque o desenho usa `innerHTML`.

Quem lê e quem altera, em uma frase por salto: o navegador só fala com a origem do próprio portal; o Worker do portal só deixa passar a lista de operações do piloto; o Worker do banco só grava se a guarda do batch admitir a marca; o adaptador só age com o token de identidade da conta de execução registrada em `int_clientes`; o Drive e o Gmail são dessa conta, não do aluno. O aluno não recebe id de arquivo. A equipe, quando a ficha passar a usar `anexosDoPedido`, recebe o id para abrir no Drive com a própria conta Google.

## Base

| | |
|---|---|
| Repositório | `caiolunardi/GRADIP_Plataforma` |
| Partida | `main` em `d40dfe4a17aefa8da3ea748d3662c379bb5ed397` (01/12/2026 23:36 -0300), árvore `dbb7badc25ae415d3cb10f11d925bb0110d9bda7`, working tree limpa, 0 commits à frente desse SHA |
| Migrations no SHA | 0001–0008 e 0041–0060 (28 arquivos) |
| Commit do parecer | `c15f2de84ba8c79b340730691684f15ce8dc5090`, árvore `5b9997d0acc26683a8fc819e0eb38058bd481ab3` |
| Registro | o commit seguinte nesta branch só grava essa linha; o tip é esse registro |

O runtime informado da homologação P3 (`06949b7`) não foi lido nem comparado. Esta auditoria é do `main` acima, que já passou desse ponto.

### PRs abertos no início

26 PRs abertos. Nenhum entra no código auditado: a base é o `main`, e esses PRs não estão nele. Não li o diff deles além do título e do head, para não misturar rascunho com o que está entregue.

Fora do escopo, de propósito: **#1** (`grok/arquitetura-banco-independente`) e **#11** (`chatgpt/arquitetura-banco-independente-20261114`). Não foram alterados.

O **#22** (`claude/p3-acesso-adaptador`, head `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`) está **fechado e não marcado como merged** no GitHub (`merged: false`, fechado em 30/11/2026). O commit `5c8376c` **é ancestral** de `d40dfe4` (`git merge-base --is-ancestor` verdadeiro; 0 commits do head fora do `main`). O código do P3 desse PR já está na árvore auditada. Não há escopo extra a puxar do #22.

O #69 (`claude/leia-me-curl-webapp`, aberto, base `main`) é documentação do adaptador e não está em `d40dfe4`. Ficou de fora.

Os demais abertos são pareceres, P5/P6 visuais ou a pilha de auditoria do P3 empilhada fora do `main` (#2–#4, #10, #12, #14–#18, #23–#26, #28–#36).

## O que a nota de 01/12 não se confirmou

A migration `0048` cria `UNIQUE (endereco, pessoa_id)` em `pes_emails`. No esquema aplicado desde a `0003`, `endereco` já é `PRIMARY KEY`. Um segundo par com o mesmo endereço nem chega a existir. O `CREATE UNIQUE INDEX` passa no banco migrado (teste 12) e num SQLite mínimo com a PK (teste 7). O índice só falha se a tabela já tiver pares duplicados, o que a PK impede. Não é defeito da migration no caminho `0001`→`0060`.

## O que segurou, com a prova ao lado

| Controle | Prova |
|---|---|
| Cookie `__Host-`, HttpOnly, Secure, SameSite=Strict, sem Domain | teste adversarial 8 |
| CORS: origem estranha 403, sem reflexo do `Allow-Origin` | teste 8 |
| `alg: none` recusado | teste 3 |
| IDOR do pedido TRT entre duas contas fictícias | teste 8 |
| Campo de pessoa vindo do cliente recusado | teste 8 |
| Repetir `execucao_id` de outro não devolve o motivo | teste 9 |
| Janela sazonal no servidor | teste 11 |
| Lista fechada de destinos fora de produção | teste 2 |
| PK de e-mail e índice 0048 | testes 7 e 12 |
| Suíte de frontend `npm test` | 171/171, ver `testes/SAIDA.md` |

A suíte `tests/banco` rodou no mesmo D1 local: 280/280. Detalhe em `testes/SAIDA.md`.

O teste de navegador `tests/navigation/browser.test.mjs`, depois do build local e do Chromium, falha no login com **410**. É o prazo `ENCERRA_EM` da demonstração sem `PORTAL_REAL`, já vencido em 02/12/2026 03:00 UTC. O portal com `PORTAL_REAL=1` não usa esse prazo. Não confirmei a falha de tela atribuída ao B2 em 01/12: o teste morre antes da tela. `tests/trt/browser.test.mjs` abriu o Chromium e não concluiu; o processo foi interrompido. Isso fica como falha de execução do ensaio, não como defeito de contrato provado.

## Condições (bloqueiam a virada com alunos e e-mail real)

1. **S-01**, antes de `TRT_LIBERADO=1` com adaptador em `producao`: o CC não pode ser um endereço livre, ou a produção precisa da mesma lista fechada da homologação. O modo ENSAIO não enfileira esse e-mail; a condição aparece quando o envio deixa o ensaio.
2. **S-02**, antes da virada: falha interna não devolve texto do motor ao cliente.
3. **S-03**, antes da virada: CSP, `X-Content-Type-Options: nosniff` e proibição de frame no HTML dos dois portais, inclusive no fallback.
4. Não publicar `worker/banco/index.mjs` como origem do navegador. Esse entrypoint não tem a lista de operações do `laboratorio/trt-demo/worker.mjs`. Os scripts de publicação que li apontam o portal para o worker do laboratório. Isso é o desenho atual, não uma homologação de que o deploy real está assim: não consultei a Cloudflare.
5. Operação: com `PORTAL_REAL=1` e `LOGIN_EMAIL_ALTERNATIVO=1`, o e-mail alternativo atual é credencial de login (Gmail ou qualquer Workspace cujo endereço esteja no contato). É a decisão já registrada em 30/11 (A2). Não é achado novo. Quem grava a ficha está emitindo acesso.
6. Segunda passada, antes de confiar no ano escrito no pedido de trancamento: gravar o ano do vínculo (S-12).
7. Segunda passada, se a URL do worker do banco puder ser chamada por um navegador: desligar `DOC.BILHETE.EMITIR` (S-14). No portal que passa pela lista de operações, essa chamada já não entra.

## Decisão, recomendação e prova

- Decisão do responsável, já registrada: e-mails da base são confiáveis e o login pelo alternativo é automático (A2); prazos 480/720 min; Web App `ANYONE_ANONYMOUS` com bilhete como autorização (mandato 13). Este parecer não reabre essas decisões. Registra o efeito: o alternativo é credencial, e o Web App aberto depende do bilhete e de o `doPost` não encaminhar outra rota.
- Recomendação deste auditor: as condições 1 a 3 acima, nesta ordem. Detalhe em `MANDATO_CORRECOES.md`.
- Prova: só o que o teste local ou a leitura com arquivo e linha sustenta. Onde a leitura não virou teste, o achado diz **inferido**.

## O que não foi coberto

- Cloudflare, D1 remoto, `wrangler` remoto, Google real, Apps Script implantado, portais publicados, contas reais, deploy e CI.
- O runtime `06949b7` e o ambiente `homologacao` ao vivo.
- Conclusão de `tests/trt/browser.test.mjs` (Chromium aberto, processo interrompido sem asserção). A falha 410 do teste de navegação está registrada (S-11).
- Leitura linha a linha de cada prévia visual antiga (P5/P6) e dos PRs abertos.
- Corrida real de dois adaptadores no Google. A reserva no batch confere `versao`; isso foi lido em `int.mjs`, não medido com dois processos.
