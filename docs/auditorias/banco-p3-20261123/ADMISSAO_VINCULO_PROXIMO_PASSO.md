# H04b + H04c — uma conferencia somente de leitura

Preparada conferencia conjunta H04b/H04c, somente leitura do D1 gradip-homologacao pelo responsavel(D040), a partir do plano privado envio-gmail-plano.json ja existente. Um comando PowerShell atualiza tres auxiliares e executa um unico Node; sem navegador/Console, selecao de conta, nova concessao ou novo login.

## O que sera conferido

Consulta usa UUIDs originais da criacao da pessoa e concessao, eventos API correspondentes e primeiro evento real ACE.SESSAO.INICIAR da identidade. Confere concessao/pessoa ficticia/destino, omissao do email nos valores e detalhe da trilha, ordem concessao antes do primeiro login, unica alteracao de identidade_id no evento do login, inclusoes MANUAL/pessoa no mesmo evento, dominio_hospedado NULL e identidade/consumo correspondentes. Logins posteriores e sessao sintetica111 nao sao usados como primeiro login.

## Prova historica de identidade NULL

Identidade NULL na concessao e uma reconstrucao historica, explicitamente identificada no JSON: concessao anterior a criacao da identidade e ao consumo, nenhuma inclusao de identidade_id na trilha da concessao e uma unica vinculacao posterior no primeiro login, combinadas com as guardas do codigo original fixado. O estado atual consumido nao e apresentado como retrato anterior. A alteracao original registra anterior NULL por padrao; essa linha sozinha nao prova valor anterior. A conclusao depende tambem da ordem e das guardas ADMISSAO_LIVRE/sem_conta_do_email do produto original, cujo hash e reconfirmado. Nao recriar admissao nem repetir login para preencher historia ausente.

## Executar

Atualizar conferir_preflight.mjs,FONTES_ADMISSAO.json,conferir_admissao_vinculo_p3.mjs no preparo RAIZ. Executar `node --no-warnings <preparo>/conferir_admissao_vinculo_p3.mjs <preparo> <prova-P2>`. Nao precisa -Conferir, painel ou Apps Script. Enviar somente conferencia_admissao_vinculo_p3. ENVIO_DIRETO permanece ausente.

OK requer H04b/H04c completos e estado de teste sem perfis vigentes/sessoes ativas. DIVERGENTE/INTERROMPIDA preserva os logs e nao libera repeticao das operacoes originais. Pode reexecutar a leitura sem criar novos IDs; a conferencia nao limpa sessoes nem altera registros.

Preservados alvo institucional/nome/UUID pela prova P2, Wrangler4.162.0, fontes63 normalizadas LF/CRLF,14 migrations/catalogo5/5 e FK. Reconfere estabilidade de planos/configuracao/fontes antes de cada consulta. Apenas whoami/list/info e consultas SQL fixas permitidas; nenhum export/apply/arquivo SQL/deploy/secret/Google. Logs privados locais; resumo somente contagens e codigos, com validacao estrita das chaves/tipos para nao propagar dados inesperados. Nao le segredos-worker.json.

## Validacao local e alcance

23/23 controles locais com API original5c8376c e SQLite real isolado; Google/Wrangler simulados, zero operacoes remotas pelo auditor. Positivo real da API local e logins posteriores, adulteracoes de trilha/vinculo/dominio/ordem/consumo/pessoa, injecao por UUID, envelope com campo extra/tipo indevido, runner somente leitura sem PII, arquivo de segredos ilegivel, recusas de conta/catalogo/FK/transporte/mudanca de plano/fonte adulterada/preparo em Git. SQL5,642 bytes no exemplo; compostos de no maximo3 termos, abaixo do limite D1 ja observado. O runner nao promete execucao PowerShell5.1 no Linux.

H04b/H04c continuam PARCIAIS ate resultado remoto. Matriz inalterada:15 H encerrados(um com errata),4 parciais,35 pendentes; E4 encerrado,cinco E pendentes,E6 condicional. H43 aguarda rotina diaria em paralelo. Sem mudanca de criterios/produto/migrations/parametros, merge/deploy ou aceite integral P3/P4.


## Fecho115 — leitura remota recebida OK

Responsavel enviou conferencia_admissao_vinculo_p3 OK, somente leitura do D1 gradip-homologacao no produto fixado5c8376c. Pessoa/concessao API/destino conferem; email omitido na concessao e zero exposicao nos valores/detalhes da trilha examinada. Ordem concessao antes do primeiro login, uma unica vinculacao de identidade_id no evento do primeiro login, identidade criada MANUAL, pessoa correspondente, dominio_hospedado NULL e admissao consumida uma unica vez. Zero perfis vigentes/sessoes ativas no teste, catalogo5/5,14 migrations e FK zero.

H04b e H04c encerrados pelo conjunto das provas reais anteriores e leitura atual. Preservada a qualificacao RECONSTRUIDA_PELA_TRILHA_E_GUARDA_ORIGINAL: identidade NULL na concessao e inferida da cronologia/trilha em conjunto com ADMISSAO_LIVRE/sem_conta_do_email do codigo original fixado. Nao e leitura do valor antigo em snapshot. A linha de alteracao com anterior NULL, preenchido por padrao pelo produto, nao e usada sozinha como prova. Resultado original preservado sem retirar essa limitacao.

Matriz:17 H encerrados(um com errata documental nao bloqueante),2 parciais,35 pendentes; E4 encerrado,cinco E pendentes,E6 condicional. P3 integral/P4 continuam pendentes. [JSON original recebido](ADMISSAO_VINCULO_RESPONSAVEL_OK.json). Nao repetir esta conferencia; o preparo acima fica como historico.
