# L2 — diagnosticar antes de repetir

> Atualizacao da rodada109: H-04d/H-20/H-21 foram encerrados com as provas reais ja obtidas. A sequencia inicial estava correta; a consulta antiga nao reconhecia a recusa referenciada posterior. Nao executar nova tentativa para estes criterios. [Fecho e explicacao](PERMISSOES_ENCERRADAS.md). O texto abaixo e historico.


Rodada108, 24/11/2026. Produto original 5c8376cb7e91fdb9c7008b9771c09eafba9c30a4.

A tentativa de retomada parou primeiro por uma sessao ativa de teste. Apos orientacao de saida e nova execucao normal, passou esse estado, mas retornou ORDEM_ANTERIOR_NAO_CONFIRMADA_NAO_REPETIR: uma concessao, uma revogacao, zero leitura_negada e zero leitura_fora_da_janela. Os dois zeros referem-se a procura pela execucao original prevista; nao negam a resposta403 fotografada nem comprovam a ordem dos cliques. Causa remota ainda aberta. Nao liberar repeticao pelo resultado.

O servico original pode registrar uma recusa repetida com outro execucao_id, apontando o pedido no detalhe_json.execucao_pedida (unidade.mjs, recusaPrevia). Isso foi reproduzido localmente: leitura originalmente SUCESSO, depois da revogacao uma repeticao403/PERFIL_SEM_OPERACAO; a consulta anterior devolve zero leitura_negada e zero fora_da_janela porque consulta apenas a chave original. E uma explicacao possivel, nao um diagnostico remoto confirmado.

Atualizar apenas permissoes_p3.mjs e conferir_permissoes_p3.mjs deste commit no preparo RAIZ e executar diretamente:

`node --no-warnings <preparo-raiz>/conferir_permissoes_p3.mjs <preparo-raiz> <prova-P2> --diagnosticar`

Nao usar wrapper, seletor ou -Retomar nesta leitura: o alvo e o plano/base originais que deram origem ao ensaio, preservados na raiz. As fontes, identidade institucional/conta/nome/UUID, catalogo14/FK e hash da base/plano continuam verificados. Sem API Google/login/envio/carga/deploy.

Duas SELECTs adicionais: estado e ate50 eventos depois do marco original, mais sentinela de truncamento. Filtro restrito ao ator de teste ou a atribuicao temporaria original e aos codigos de sessao/permissao/Pessoas. Eventos do admin relativos a outras atribuicoes nao sao incluidos. Projecao: seq/instantes/codigos/resultado/motivo, etapa rotulada, correlacao ORIGINAL/REFERENCIA_A_ORIGINAL/OUTRA_EXECUCAO, ator TESTE/ADMINISTRADOR/OUTRO, flag de mesma sessao inicial e estado/instantes da sessao. Nenhum UUID/e-mail/nome/sujeito/cookie/hash de token e projetado. Saida privada e JSON resumido seguro para o chat. O resultado OK indica leitura executada, nao aceite funcional. nova_tentativa_liberada=false sempre.

12/12 controles locais da suite agrupada passaram com API original e SQLite real isolado; Google/DOM/HTTP/Wrangler simulados. Os novos controles validam modo diagnostico sem escrita nem identificadores e recusa em execucao alternativa. Nao alterar guarda da retomada ou criterios de fecho antes de receber o retorno remoto.
