# L2 — H-04d, H-20 e H-21 na mesma rodada

Produto original fixado em `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`. Preparacao nao encerra cenarios; aguardar dois JSONs do navegador e fecho D1. D-040: responsavel executa tudo remotamente. H-43 aguarda a rotina diaria em paralelo, sem repetir carga/Apps Script/Drive.

## Alcance

1. Gmail ja admitido, sem perfil: leitura e escrita recusadas com HTTP 403/PERFIL_SEM_OPERACAO.
2. Administrador concede somente `pes.LEITOR` a pessoa ficticia desse Gmail, pela API original.
3. Na MESMA sessao de teste: leitura do proprio cadastro ficticio passa; criacao de outra pessoa ficticia continua recusada.
4. Administrador revoga essa unica atribuicao pela API e sai. Revogacao encerra as sessoes do teste no mesmo batch.
5. Cookie antigo ainda no navegador: leitura recusada; navegacao vazia recebe 401/SESSAO_INVALIDA.
6. Novo login real do mesmo Gmail: continua sem leitura; sai.
7. D1 somente leitura confere oito eventos planejados, ordem/sessoes/atores, retirada do perfil e ausencia das duas pessoas cuja escrita foi recusada.

Nao revoga admissao nem bloqueia identidade. A unica permissao temporaria e de leitura no cadastro Pessoas; os dois alvos de escrita sao novos UUIDs sinteticos, nunca alteracoes de cadastros existentes. Durante o ensaio, o perfil LEITOR tem o alcance real do modulo Pessoas; o painel consulta somente a pessoa ficticia. Nao abrir outros gerenciadores nesse intervalo. O administrador conserva seus tres perfis originais. ENVIO_DIRETO continua ausente; nao ha Apps Script, arquivo, bilhete ou upload neste bloco.

## Executar

**Dois perfis Chrome separados sao obrigatorios.** Duas guias do mesmo perfil compartilham o cookie do Worker; um login substituiria o outro. Use o perfil isolado do Gmail de teste e o perfil habitual do administrador.

Apos obter os arquivos deste commit em seu preparo privado, execute `permissoes_p3.ps1` sem opcoes. Ele gera um plano privado estavel, verifica fontes/catalogo/14 migrations/FK/conta/D1 e faz uma leitura inicial: admissao consumida com vinculo MANUAL, nenhum perfil ou sessao ativa do teste, administrador valido e UUIDs nunca usados. Guarda marco de auditoria e copia o painel TESTE.

No perfil Chrome isolado, abra o portal ALUNO, cole o codigo no Console e entre com o Gmail de teste. Espere as duas recusas iniciais e mantenha a guia aberta.

Execute o mesmo PowerShell com `-Administrador`; ele copia o outro painel. No outro perfil Chrome, portal EQUIPE, cole e entre com seu Gmail administrador. **Conceder leitor**. Volte ao TESTE: **Testar leitor**. Volte ao ADMINISTRADOR: **Revogar leitor**. Volte ao TESTE: **Conferir revogacao**, depois clique novamente no Google com o Gmail de teste. Os dois paineis devem terminar OK e com sessao encerrada. Copie os dois JSONs.

Por fim, execute `permissoes_p3.ps1 -Conferir` e envie o JSON D1 junto com os dois anteriores. Nao precisa repetir outra conferencia ou abrir o Apps Script.

## Interrupcao e retirada do perfil

Se houve tentativa de concessao, mantenha o painel administrador aberto e use **Revogar leitor**, inclusive se a resposta da concessao se perdeu. O painel permite essa retirada e usa os mesmos UUIDs; nao cria outro perfil. A saida/fechamento do administrador ficam indisponiveis enquanto houver concessao possivel sem revogacao confirmada. Se a retirada falhar ou uma guia fechar, preserve plano/paineis, envie somente os JSONs e nao reinicie a bateria. O plano privado conserva atribuicao/execucoes para diagnostico e retirada dirigida; nao exclua o arquivo. Nao compartilhe tokens, cookies ou planos privados.

Nao execute o modo inicial novamente depois de salvar a base. O preflight recusa esse reinicio; `-Administrador` e `-Conferir` reutilizam a mesma base. Repetir leituras negativas deliberadamente cria novas recusas e nao melhora a prova.

## Validacao local

`node --no-warnings docs/auditorias/banco-p3-20261123/testes_permissoes_p3.mjs <diretorio-do-produto-fixado>`: 8/8 controles, API original com 14 migrations e SQLite real isolado; Google, DOM, transporte HTTP e Wrangler simulados. Ciclo completo, fecho divergente, falha no fecho, conta Google incorreta sem requisicao, resposta de concessao perdida com retirada, fonte adulterada, conta Cloudflare divergente e UUID/injecao invalido. Fechos e preflight sem escrita; SQLs separados menores que 6 KB, sem UNION. Sem operacoes remotas. PowerShell 5.1 segue os invocadores anteriores; sua execucao real continua a cargo do responsavel.

H-04b/H-04c, assinatura/token expirado, demais permissoes, replay depois da saida H-10 e outros cenarios nao sao encerrados por este bloco. A recusada sessao de revogacao nao e prova de replay apos logout.
