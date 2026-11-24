# H-07, H-08 e H-09 — uma rodada, um Gmail de teste

> Rodada111: este roteiro manual foi substituido, a pedido do responsavel, pelo [comando unico](HTTP_UNICO_SIMPLIFICADO.md). H07/H08 encerrados com as provas ja obtidas. Nao repetir as trocas de Console, paineis e contas abaixo; preservadas apenas como historico.


Produto original fixado em `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`. Preparado na rodada110; criterios continuam pendentes ate os tres resultados reais. D-040: responsavel executa Cloudflare/Google. O auditor prepara e testa somente localmente. Nenhuma alteracao do produto, migrations, permissoes ou deploy.

## Conta e sequencia

Use o Gmail de teste ja admitido, sem perfis, em seu perfil Chrome isolado. Nesta rodada sao **duas guias do MESMO perfil Chrome**, com o MESMO cookie do Worker. Administrador nao participa. ENVIO_DIRETO permanece ausente; nao ha Apps Script ou arquivo a enviar.

1. Execute `autenticacao_p3.ps1` sem opcoes no preparo RAIZ. Ele valida conta institucional/nome/UUID/fontes/catalogo14/FK e estado sem sessao ativa ou perfil de teste. Faz automaticamente as tres requisicoes H08, sem cookie/token, e confere que nao mudaram os registros de acesso. Copia o painel EQUIPE.
2. Nesse perfil Chrome, abra o portal EQUIPE, cole no Console e entre com o Gmail de teste. O painel muda exatamente um byte da assinatura do token original, preserva cabecalho/payload e envia somente a versao alterada ao Worker com credentials omit. Esperado401/ASSINATURA_INVALIDA. O original continua apenas em memoria, ainda sem login na plataforma. Mantenha essa guia aberta, sem F5.
3. Execute o wrapper com `-Continuar`. D1 somente leitura compara estado com a base ANTES do login valido: contas, sessoes, versao/acesso da identidade, admissao, eventos do teste e recusas de entrada. Se houve mudanca, para. Se nao, salva checkpoint privado e copia um pequeno comando. Cole esse comando no Console da MESMA GUIA EQUIPE. Ele libera o login original, exige200/MANUAL/EQUIPE e prova cookie funcional com navegacao vazia202. Um checkpoint criado antes da resposta H07 nao libera a continuacao.
4. No painel EQUIPE, clique **3. Copiar teste do ALUNO**. Abra o portal ALUNO em outra guia do MESMO perfil Chrome e cole no Console. Nao entre novamente pelo Google nessa guia. O cookie EQUIPE deve produzir403/PORTAL_DIVERGENTE. Copie esse JSON H09.
5. Volte a EQUIPE. Depois de confirmar o H09, marque o checkbox e clique **5. Encerrar sessao e concluir**. Espere200/SUCESSO e sessao_encerrada=true. Copie o JSON EQUIPE.
6. Execute o wrapper com `-Conferir`. Envie esse JSON D1, o JSON EQUIPE e o JSON H09 do ALUNO. H08 reaparece na conferencia final: nao precisa copiar sua primeira saida separadamente.

Se houver falha apos login valido, o painel oferece **Interromper e sair** sem depender da confirmacao H09. Antes do login valido, **Descartar credencial e fechar** apaga a referencia em memoria. Preserve plano/base/checkpoint/resultados; nao repita ou abra outro plano sem diagnostico.

## Provas e limites

H07: assinatura Google real alterada em um byte e401 ASSINATURA_INVALIDA, seguida de checkpoint sem mudancas no estado de acesso antes de usar a credencial original. O codigo original recusa esse token antes de chamar D1. Verificacao local usa verificador original com RSA real e conta zero chamadas ao binding D1 para a assinatura alterada. O checkpoint remoto compara registros relevantes de identidade/sessao/admissao/entrada/auditoria do teste; nao promete checksum global do banco enquanto o cron de auditoria continua ativo.

H08: HTTP POST sem credenciais, executado pelo Node do responsavel para ler explicitamente os codigos403. Casos: origem ficticia nao permitida, ausencia de X-Gradip-Requisicao, content-type text/plain. Corpos vazios JSON `{}`; destino fixo Worker de homologacao; esperado ORIGEM_NAO_PERMITIDA/CABECALHO_AUSENTE/TIPO_DE_CONTEUDO. A ausencia de CORS impediria o JavaScript da pagina de ler essas respostas; TypeError sozinho nao e contado como prova.

H09: navegador ALUNO apresenta seu cookie HttpOnly EQUIPE do MESMO perfil Chrome, sem extrai-lo nem copia-lo. Controle positivo EQUIPE202 antecede o ALUNO403/PORTAL_DIVERGENTE. Dados de navegacao vazios nao geram trilha de navegacao; a API recusa portal antes da operacao. A conferencia final exige um login EQUIPE e uma saida, mesma sessao, nenhum perfil novo e nenhuma identidade nova. O resultado do navegador H09 e necessario alem do D1: portal divergente e recusado antes de registrar evento.

Tokens originais/alterados nunca sao escritos em arquivo, localStorage, clipboard, JSON ou log. O unico codigo copiado entre guias e um probe fixo sem segredo. A ponte na guia EQUIPE expoe so o metodo continuar, nunca a credencial. Ela verifica lote, fase e checkpoint posterior a prova. O cookie segue HttpOnly; nao se pede que o responsavel o copie. O fecho D1 OK nao aprova automaticamente os codigos HTTP: combinar os dois JSONs do navegador e H08.

## Validacao local

10/10 controles integrados, API e verificador Google originais, assinatura RSA2048 real de teste, 14 migrations e SQLite real isolado. JWKS/Google/DOM/HTTP/Wrangler simulados; zero operacoes remotas. Ciclo completo; resposta H08 divergente; resposta H07 divergente; estado mudou antes do checkpoint; continuacao anterior a prova; ALUNO em perfil sem cookie; fecho antes de sair; fonte adulterada; conta Cloudflare divergente; UUID/injecao invalido. Nenhuma escrita nas conferencias D1, zero chamadas D1 nas quatro recusas previas H07/H08. SQLs pequenos separados, sem UNION. Comando local: `node --no-warnings docs/auditorias/banco-p3-20261123/testes_autenticacao_p3.mjs <produto-fixado>`.

Nao inclui token vencido(H06), outro cliente OAuth(H05), replay apos saida(H10), sessao expirada(H11), permissao/admin ou H43. H43 aguarda a rotina diaria em paralelo. Os H04d/H20/H21 da rodada109 permanecem encerrados e nao sao repetidos aqui.
