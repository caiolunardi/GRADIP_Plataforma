# Rodada110 — H07/H08/H09 agrupados, preparados

Responsavel solicitou executar os tres criterios. Produto original continua 5c8376cb7e91fdb9c7008b9771c09eafba9c30a4. Nenhuma alteracao de produto/migration, deploy ou merge.

Um Gmail de teste, sem perfis, duas guias do MESMO perfil Chrome. H08 automatico no Node do responsavel: tres POSTs sem credenciais para origem/header/content-type invalidos,403 com motivos explicitos. Painel EQUIPE usa token Google real, altera exatamente um byte da assinatura e exige401 ASSINATURA_INVALIDA, mantendo original somente em memoria. Checkpoint D1 antes do login valido exige estado de acesso inalterado e libera continuacao por comando privado do mesmo lote. Entao login EQUIPE200, cookie controle202, probe no ALUNO com o mesmo cookie exige403 PORTAL_DIVERGENTE. Volta a EQUIPE para saida200. Fecho D1 exige um login/saida na mesma sessao EQUIPE, nenhum perfil/identidade novo e zero sessoes ativas.

Fontes63/conta/perfil institucional/nome/UUID/catalogo14/FK/base e checkpoint fixados. Sem copiar JWT/cookie ou usar Apps Script/ENVIO_DIRETO. Codigo copiado entre guias nao contem credencial. Ponte expoe somente continuar, guarda fase/lote/instante, descarta token original apos login. Saida de emergencia preservada. Wrapper opera o preparo RAIZ e nao usa seletor da tentativa de permissoes antiga.

10/10 controles integrados: API e verificador originais, RSA2048 real, SQLite isolado14migrations; JWKS/Google/DOM/HTTP/Wrangler simulados. Inclui falhas, checkpoint precoce/divergente, perfil Chrome errado, falta de saida e guardas de fontes/alvo/UUID. Zero chamadas D1 nas recusas H07/H08; conferencias sem escrita. Auditor nao executou nada remoto.

[Instrucoes](../../docs/auditorias/banco-p3-20261123/AUTENTICACAO_AGRUPADA.md). Proximo: responsavel executar roteiro, enviar JSON EQUIPE, JSON ALUNO e fecho PowerShell. H07/H08/H09 seguem PENDENTES ate provas reais. Contagem mantida:11 H encerrados,5 parciais,38 pendentes. H04d/H20/H21 encerrados; H43 aguarda cron em paralelo. P3 integral/P4 ainda pendentes.
