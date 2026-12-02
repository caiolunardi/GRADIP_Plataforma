# Mandato de correções — para o autor do código

02/12/2026. Sai do parecer e dos achados em `docs/auditorias/seguranca-20261202/`. Não altera decisão já tomada (A2, prazos, Web App anônimo). Não inclui merge.

Ordem: o que bloqueia a virada com e-mail real primeiro.

## 1. S-01 — destino do e-mail (alta)

Antes de `TRT_LIBERADO=1` com adaptador em `producao`:

- O CC de recibo, aviso e indeferimento do TRT só pode ser um endereço que já é contato atual daquela pessoa, ou o próprio `email_envio`. Endereço livre digitado no formulário não entra em `int_mensagem_destinatarios`. HAB, EXC e TRP não têm esse CC; não criar um.
- Em `adaptador/apps-script/Nucleo.js`, a checagem de `DESTINOS_PERMITIDOS` (ou uma lista de domínios equivalente, decidida pelo responsável) vale também com `ambiente === 'producao'`, nos papéis PARA, CC, CCO e no Reply-To (S-15).
- Teste: o caso “produção envia CC para `terceiro@exemplo.invalid`” de `testes/adversarial.test.mjs` deve passar a falhar o envio. O caso de homologação continua recusando.

## 2. S-02 — erro do motor (média)

- `decidir` / a API não colocam `e.message` do D1 no JSON do cliente.
- O cliente recebe código estável (`FALHA` / motivo fixo).
- Log do Worker, se houver, sem corpo, sem e-mail, sem token, sem SQL completo se o SQL puder carregar valor ligado.
- Teste: o gatilho “falha sintetica do ensaio” não aparece mais na resposta; o pedido continua desfeito.

## 3. S-03 e S-04 — cabeçalhos do HTML (média e baixa)

No worker que serve os dois portais (`laboratorio/trt-demo/worker.mjs`), em toda resposta de documento, inclusive o fallback depois de `ENCERRA_EM`:

- `Content-Security-Policy` com `default-src 'self'`, `base-uri 'self'`, `object-src 'none'`, `frame-ancestors 'none'`, e `script-src` que permita só o que a página carrega (o GIS em `accounts.google.com`).
- `X-Content-Type-Options: nosniff`.
- `Referrer-Policy` e `Cross-Origin-Opener-Policy` também no fallback.
- `btn` em `src/ui/trt-gerenciador.js`, `hab-gerenciador.js`, `exc-gerenciador.js` e `trp-gerenciador.js`: o rótulo passa por `esc`.

Não é pedido trocar o `innerHTML` inteiro nesta correção.

## 4. S-05 — `nbf` (baixa)

Em `worker/banco/google.mjs` `verificar`, recusar o token se `nbf` for finito e o relógio for anterior a `nbf` menos a margem já usada no `exp`. Motivo pode ser o `TOKEN_EXPIRADO` já existente ou um motivo novo, desde que a lista de recusas assinadas e a tabela `ace_entradas_recusadas` aceitem o valor. O teste do `nbf` um dia à frente deve deixar de receber `ok: true`.

## 5. S-09 — id de arquivo (baixa)

`drive_arquivo_id` em `DOC.BILHETE.CONCLUIR` usa o mesmo `DRIVE_ID` da pasta.

## 6. S-12 — ano de ingresso (média, segunda passada)

No envio do TRT, o ano gravado tem de ser o do vínculo de aluno ativo. Ano livre só com o mesmo tratamento de divergência de cadastro, sem gravar o inteiro do JSON como se fosse o oficial. O teste “o ano de ingresso gravado é o do cliente” deve deixar de aceitar 2000 quando o vínculo é 2024.

## 7. S-14 — bilhete avulso (média, segunda passada)

Desativar no catálogo `DOC.BILHETE.EMITIR` e `DOC.ARQUIVO.RECEBER`, ou recusar nome com barra, barra invertida e caractere de controle e usar o nome gerado no servidor, como em `anexosNoEnvio`. O teste que hoje recebe HTTP 200 e grava `../segredo.pdf` deve passar a recusar.

## 8. S-13, S-15, S-16, S-17, S-18, S-20 (baixas, segunda passada)

- Login novo encerra as outras sessões da mesma identidade, ou a tela oferece sair de todas.
- Reply-To entra na lista de destinos do adaptador.
- Exceção do Gmail antes do aceite volta `FALHA_REPROCESSAVEL`, não `INCERTO`.
- A consulta do Drive não concatena o id; rejeita o que não casa com o regex.
- Decisão de disciplina, se a ordem de preferência for obrigatória, exige não haver pendente com ordem menor.
- S-18 (poliglota PDF) não pede mudança de regra além do `nosniff` do item 3.

## 9. S-11 — prazo da demonstração (informativa)

Não é correção de segurança. O teste `tests/navigation/browser.test.mjs` quebra com 410 desde `2026-12-02T03:00:00.000Z` porque a demonstração sem `PORTAL_REAL` encerra a API. Se o teste ainda for usado, congelar o relógio ou apontar para o portal real. Não reabrir a demonstração só para o teste passar.

## Não fazer neste mandato

- Não reabrir a migration 0048 (S-06). A PK de `endereco` fica.
- Não mudar a regra do e-mail alternativo (S-07) sem decisão nova do responsável. Pode, se couber no mesmo PR, um texto na ficha dizendo que o alternativo passa a ser acesso.
- Não publicar nem apontar o navegador para `worker/banco/index.mjs` (S-08). Se for inevitável, a lista de operações do portal tem de existir lá também.
- Não tratar este mandato como homologação de Google, Drive ou dos portais no ar.

## Como saber que fechou

Rodar de novo, só local:

- `node --test docs/auditorias/seguranca-20261202/testes/adversarial.test.mjs docs/auditorias/seguranca-20261202/testes/passada2.test.mjs` com os testes do S-01, S-12 e S-14 ajustados ao comportamento novo (os testes desta pasta documentam o defeito; a correção pode atualizá-los no PR de correção, citando este mandato).
- `npm test` e `npm run test:banco`.

Nada de D1 remoto, `wrangler` remoto, `clasp` ou deploy para fechar o mandato.
