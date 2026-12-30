# Um comando PowerShell — concluir H09 e complementar H10

Rodada111. Produto original fixado em5c8376cb7e91fdb9c7008b9771c09eafba9c30a4. Responsavel pediu reduzir a operacao a um comando, evitando trocas de contas/guias/Console. H07 e H08 encerrados com os resultados reais ja apresentados; os roteiros manuais110 ficam historicos para este caso.

## O que o comando faz

1. Confere as provas privadas H07/H08 existentes e seu vinculo ao plano original, fontes63, perfil institucional, conta/nome/UUID, catalogo14 e FK. Exige admissao ativa e pessoa de teste cujo nome normalizado e exatamente o usado no cadastro ficticio do ensaio anterior. Exige zero perfis vigentes nessa pessoa.
2. Salva backup SQL e marcador de recuperacao privados. Se houver sessao antiga aberta dessa pessoa ficticia, encerra somente essas sessoes, com registro AUD.MANUTENCAO.REGISTRAR. Perfis e admissao ficam preservados.
3. Gera segredo aleatorio novo em memoria; grava apenas seu SHA256 numa sessao sintetica EQUIPE de5 minutos, ligada a identidade ja admitida. A carga e explicitamente auditada como MANUTENCAO; nao e registrada como login Google. Nenhuma pessoa/perfil/identidade e criada.
4. Faz chamadas HTTPS reais ao Worker original: cookie EQUIPE + origem EQUIPE recebe202 no controle vazio; o mesmo cookie + origem ALUNO recebe403 PORTAL_DIVERGENTE; saida EQUIPE recebe200/SUCESSO e Set-Cookie apagando o cookie; reapresentacao do cookie antigo recebe403 NEGADO/SESSAO_INVALIDA.
5. Confere D1: carga auditada, sessao correta e encerrada, saida API e recusa posterior com evento, zero sessoes ativas/perfis no teste e contagens de atribuicoes preservadas. Em falha intermediaria tenta a saida via API; se o transporte falhar, encerra apenas a sessao criada, por manutencao dirigida auditada. Saida principal continua DIVERGENTE nesse caso: limpeza nao transforma teste falho em aprovado.
6. Remove SQLs temporarios, descarta o segredo e imprime um unico JSON. Mantem plano, backup, marcador e evidencias no preparo privado. Reexecucao de um resultado OK reconfere D1 e reaproveita o resumo, sem repetir HTTP ou criar sessao. Tentativa interrompida fica preservada para diagnostico.

## Alcance exato

Esta e uma prova de protocolo HTTP no Worker remoto, com sessao sintetica auditada. O H09 verifica a guarda entre o portal guardado na sessao e a origem da requisicao; usa headers de origem controlados pelo cliente HTTP, sem fingir que um navegador mudou seu header Origin. O H10 complementa a lacuna de reapresentacao do cookie antigo: a resposta da saida apaga o cookie e o cookie guardado so em memoria passa a ser recusado com evento. O funcionamento anterior de cookies/login/logout no navegador permanece nas provas ja existentes.

O login Google foi validado em rodadas anteriores e H07 usa a prova real do token Google alterado da rodada110; esta sessao sintetica nao e usada para alegar novo login OAuth ou novo ensaio de SameSite/HttpOnly no navegador. Sessoes, backends e guardas sao os originais do produto, sem modificar codigo/configuracao/segredos. A sessao sintetica nao concede permissoes. Encerrar H09/H10 exige ainda o resultado remoto completo do responsavel; preparo local nao aprova criterios.

Somente D1 gradip-homologacao, perfil gradip-institucional e Worker gradip-banco-homologacao. Nenhum Apps Script, Drive, arquivo ou e-mail e enviado. ENVIO_DIRETO permanece ausente. Nao ha navegador novo, copia de token/cookie, selecao de conta ou Console. O segredo temporario nao entra em arquivo/argumento/log; so seu hash em SQL privado e no D1. Resumo final nao inclui email, UUIDs ou valores de cookie.

## Executar

Atualizar no preparo RAIZ os5 auxiliares do commit publicado: conferir_preflight.mjs,FONTES_ADMISSAO.json,autenticacao_p3.mjs,sessao_http_fixture_p3.mjs,ensaio_http_unico_p3.mjs. Executar:

`node --no-warnings <preparo>/ensaio_http_unico_p3.mjs <preparo> <prova-P2>`

Enviar somente o ultimo JSON. O comando nao usa o seletor privado da tentativa antiga de permissoes, nem os comandos -Continuar/-Conferir da receita110.

## Validacao local

16/16 controles com API original e SQLite real isolado,14 migrations. Wrangler e transporte HTTPS simulados; nenhuma operacao remota pelo auditor. Ciclo completo e reexecucao sem repetir; sessao antiga ficticia; resposta H09 divergente; falha de rede com limpeza dirigida; resposta perdida depois da carga; SQL parcialmente aplicado; fonte adulterada; conta Cloudflare errada; prova H07 invalida; pessoa fora do nome ficticio esperado; perfil vigente; marcador/backup invalidos; configuracao mudando depois do backup. Conferidos FK zero, limpeza e ausencia do segredo bruto em arquivos/saidas. Sem testes novos para documentacao ou criterio ja aprovado.

Comando local: `node --no-warnings docs/auditorias/banco-p3-20261123/testes_http_unico_p3.mjs <produto-fixado>`.

Se uma tentativa parou ANTES de criar qualquer sessao ou evento da fixture (por exemplo, backup falhou), a reexecucao comprova ausencia de ambos, arquiva o plano antigo, conserva os UUIDs e gera outra credencial somente em memoria. Nao reutiliza segredo perdido nem modifica carga remota preexistente. Controle de retomada apos backup sem carga incluido.


## Correcao112: execucao nao interativa

A primeira execucao remota parou no export antes da carga. Diagnostico sanitizado indicou confirmacao interativa. O invocador usa agora --skip-confirmation em d1 export e --yes em d1 execute --file. Ambas as flags foram conferidas na fonte oficial e ajuda CLI real do Wrangler4.162.0; backup segue obrigatorio. Atualizar somente ensaio_http_unico_p3.mjs e executar novamente. O plano sem carga e retomado com os mesmos UUIDs conforme a guarda existente. Nova falha informa status do processo/codigo permitido/indicio de prompt, sem mensagem bruta privada.


## Fecho113: execucao remota aprovada

Responsavel apresentou teste_http_unico_p3 OK no produto 5c8376c: controle EQUIPE202, cookie EQUIPE na origem ALUNO403/PORTAL_DIVERGENTE, saida200/SUCESSO com cookie apagado e replay do cookie antigo403/NEGADO/SESSAO_INVALIDA. D1 confirma carga auditada, sessao correta/encerrada, uma saida API, recusa posterior com evento, zero sessoes ativas/perfis de teste e perfis preservados. Backup/marcador salvos privadamente, catalogo5/5,14 migrations e FK zero.

H09/H10 encerrados no alcance dos criterios originais: protocolo HTTP remoto com sessao sintetica auditada, combinado com provas reais anteriores Google/browser. Nenhum novo login OAuth ou nova prova de SameSite/HttpOnly e alegado. H07/H08 reutilizados; nao repetir este ensaio. [Resultado original recebido](HTTP_UNICO_RESPONSAVEL_OK.json). A interrupcao do export da rodada112 foi superada pela execucao completa; seus registros historicos permanecem preservados.
