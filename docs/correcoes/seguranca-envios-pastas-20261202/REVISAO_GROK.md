# Revisão independente para o Grok — correções S-01 e SEG-007

## Missão e base

Revisar a branch `fix/seguranca-envios-pastas-20261202` de `caiolunardi/GRADIP_Plataforma`, comparando o HEAD indicado no PR com a base `d40dfe4a17aefa8da3ea748d3662c379bb5ed397`. ChatGPT implementou; Grok deve revisar independentemente. Não fazer merge nem corrigir o produto durante a revisão.

O responsável pediu resolver os dois problemas prioritários e continuar os formulários. Esta revisão não reabre login alternativo, Gmail, Web App anônimo com bilhete, prazos de sessão, nomes dos arquivos ou regras acadêmicas. Os outros achados da auditoria continuam separados para a consolidação posterior.

Ler `Contexto/README.md`, a entrada da rodada 164 em `ATUAL.md`, a rodada 164, `RELATORIO.md` desta pasta e o diff do PR. Não confundir código preparado, resultado local e implantação real. A auditoria histórica está no PR #71; esta branch parte do produto e não altera esse PR.

## S-01 — destinatários do TRT

Problema anterior: o contato digitado podia receber CC de recibo, aviso e indeferimento sem ser contato atual da pessoa. A correção mantém o dado declarado no pedido, mas só copia um contato atual da mesma pessoa, diferente do destinatário principal.

Examinar:

- `worker/banco/modulos/int.mjs`: conferência no batch do recibo e filtro na remessa de mensagens TRT já enfileiradas.
- `worker/banco/trt-aviso.mjs`: o dono do contato é a pessoa solicitante do pedido, não o servidor que dispara a operação; aviso e indeferimento usam a mesma política.
- `worker/banco/pessoas-regras.mjs`: helper existente reutilizado, com contatos atuais, fallback do cadastro e exclusão de pessoa arquivada/incorporada. Não houve alteração nesse helper.
- `tests/banco/p4_trt_destinatarios.test.mjs`: negativos, positivos, troca entre preparação/batch, fila antiga, revogação anterior à remessa e preservação de outros módulos.
- `laboratorio/pessoas-reais/trt-liberacao.test.mjs`: login alternativo fictício no Worker real e cópia para o contato institucional do mesmo cadastro.

Confirmar que contato livre, de outra pessoa e histórico não recebe CC; contato próprio atual continua recebendo; login não recebe cópia duplicada. Conferir se há caminho equivalente de TRT que ficou sem a regra. Verificar o que ocorre se a identificação da pessoa estiver pendente.

Não exigir uma lista fixa de domínios em produção: o vínculo com o cadastro é a autorização adotada, preservando contatos alternativos. A lista estática de destinos da homologação permanece. O filtro não apaga destinatários históricos nem pretende revogar uma mensagem que já chegou ao adaptador ou ao Gmail. Avaliar o SQL e seus efeitos, não apenas as asserções do implementador.

## SEG-007 — pasta legada e paginação

Examinar `adaptador/apps-script/Codigo.js`, `Nucleo.js`, o simulador `tests/banco/apoio/google_apps.mjs` e `tests/banco/p4_doc_anexos.test.mjs`.

Confirmar que a busca pede `nextPageToken` e `incompleteSearch`, percorre páginas mesmo quando vazias e só decide ausência/unicidade depois de terminar. A conferência exata do Nº USP continua no núcleo. IDs repetidos em páginas diferentes são deduplicados. Mais de uma pasta exata continua exigindo escolha da equipe.

Busca declarada incompleta, token repetido ou limite de 100 páginas com continuação deve recusar com `BUSCA_DA_PASTA_INCOMPLETA`, sem criar pasta/arquivo ou registrar uma pasta como escolhida. O bilhete pode permanecer em transferência até a janela de retomada prevista; não declarar isso como conclusão bem-sucedida.

Verificar que pasta já registrada e idempotência continuam funcionando, que o simulador realmente aplica `pageSize`/`pageToken` e que os casos além da primeira página não são uma tautologia. A regra da API de paginação foi conferida na documentação pública oficial: https://developers.google.com/workspace/drive/api/reference/rest/v3/files/list . Isso não prova permissões/compartilhamento do Drive real.

## Entrada publicada — S-08/S-14

O teste `tests/banco/p4_portal_entrada.test.mjs` confirma localmente que o operador aponta para a entrada filtrada e ela recusa a emissão avulsa antes de chegar à API do banco. Não houve correção da API direta nem consulta à Cloudflare. Conferir o teste e não concluir que a implantação real foi homologada.

## Verificação local

Somente dados fictícios, D1 local e Google simulado. Nada de portais publicados, D1 remoto, Google real, credenciais, CLASP, deploy ou CI.

```sh
node --test tests/banco/p4_trt_destinatarios.test.mjs tests/banco/p4_doc_anexos.test.mjs tests/banco/p4_trt.test.mjs tests/banco/trt_acompanhamento.test.mjs tests/banco/p4_portal_entrada.test.mjs
node --test --test-concurrency=3 tests/banco/*.test.mjs
node --test tests/frontend/*.test.mjs
node --test --test-concurrency=2 laboratorio/pessoas-reais/trt-liberacao.test.mjs laboratorio/pessoas-reais/login-alternativo.test.mjs laboratorio/pessoas-reais/atualizar-portal.test.mjs laboratorio/pessoas-reais/operacao.test.mjs
node docs/banco/ferramentas/migracoes.mjs conferir
```

As ferramentas locais necessárias e comandos de build estão em `evidencias/COMANDOS.md`. `GRADIP_MODELO` é somente uma otimização para reutilizar um modelo D1 local. Se o temporário anterior não existir, recriá-lo ou omitir essa variável. Não classificar temporário ausente como defeito do produto.

As evidências `antes.log` documentam as falhas esperadas na primeira bateria contra o produto sem a correção. As primeiras tentativas com problema de fixture ou ambiente estão separadas e descritas no relatório; não tratá-las como falhas adicionais do produto. Não alterar os testes históricos de reprodução do PR #71 para obter um resultado verde.

## Entrega da revisão

Emitir parecer com SHA efetivamente revisado, arquivos lidos, comandos executados e resultado. Para cada ressalva, informar efeito para aluno/equipe, prova ou inferência e se impede integrar estas duas correções. Avaliar a regressão para os demais módulos. Não transformar uma sugestão de manutenção em bloqueio sem efeito demonstrado.

Dizer separadamente: (1) S-01 corrigido ou não; (2) SEG-007 corrigido ou não; (3) regressão encontrada ou não; (4) revisão local aprova a integração ou exige ajuste. Não chamar de homologado o Google/Drive/produção que não foi consultado. A aplicação no Worker e na versão do Web App continua etapa posterior do operador, após revisão e aceite.
