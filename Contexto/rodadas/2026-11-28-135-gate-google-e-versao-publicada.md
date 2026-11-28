# Rodada 135 — gate Google aprovado e diagnóstico da versão publicada

Data: 28/11/2026. Continuação do PR #38 em 1a96247c1b2397848d0c0abf549a5ec63d0df329. Sem merge ou deploy.

## Relato e diagnóstico

O responsável relatou que o formulário abria diretamente, sem pedir login. A abertura do URL público em uma aba sem login mostrou **PRÉVIA VISUAL**, **Formulário demonstrativo**, **Simular envio** e **Sem conexão com a produção**. Era a prévia antiga; o piloto com Google ainda não havia sido publicado nesse link. Essa observação não indica uma sessão real aceita sem autenticação.

URL conferido: https://gradip-plataforma-beta.gradip-usp.workers.dev/#/aluno/trancamento-total

## Retomada do executor e ajuste

O executor local voltou a ficar disponível. Uma cópia separada recebeu os arquivos publicados; 142 arquivos de runtime, migrations, testes e assets tiveram seus blobs conferidos contra a árvore do candidato, sem divergência.

A primeira rodada desta retomada passou 23/24. O navegador encontrou o aviso inicial “Entre com sua conta para continuar” antes de terminar o login da equipe; a asserção esperava imediatamente um aviso de vínculo. Foi corrigida somente a espera do teste para aguardar o texto específico de vínculo não confirmado. Não houve alteração de produto ou relaxamento de autenticação.

## Resultado final

| Verificação | Resultado |
|---|---|
| Gate direcionado: operador, jornada, TRT/banco e frontend | 24/24 PASS, 0 falha, 0 skip, 0 cancelamento; 27,9 s |
| Jornada Chromium | PASS: home pública, recusas de credencial/assinatura/conta/público, login local assinado, cadastro pré-carregado, equipe negada antes da confirmação, envio, abertura, conclusão, consulta e saída |
| Troca das personas anteriores | PASS: histórico preservado, sessões encerradas, bloqueio com motivo e nenhuma identidade Google inventada |
| Builds Vite | 4/4, aluno/equipe conectados e respectivos builds públicos de reserva |
| Dry-runs Wrangler 4.162.0 | 2/2, sem publicação |
| Node 24.22.3 — conferência de sintaxe | 14/14 arquivos alterados, exit 0 |

O Chromium usa o protocolo Google com RSA/JWKS fictício exclusivamente local. O banco é D1 real local, isolado e descartado pelos testes. Nada comprova ainda o login com a conta real no ambiente publicado.

## Próximo passo autorizado

Grok executa o [encaminhamento atualizado](../../laboratorio/trt-demo/README.md) no PC autorizado: gate nativo do bootstrap, configuração privada/OAuth existente, publicação dos dois Workers beta, primeiro login Google do aluno, confirmação nominal do vínculo de teste, atendimento pela mesma conta e conferência final somente de leitura.

Sem nova campanha P3, sem alteração no B5, sem envio real de e-mail e sem cópia de cookie/token no chat. O saldo das auditorias permanece igual. O impedimento atual do usuário é **versão ainda não publicada**, não ausência do código de login.
