# Rodada 104 — H-42/H-43 agrupados e preparados

Data: 24/11/2026. Produto fixo 5c8376cb7e91fdb9c7008b9771c09eafba9c30a4. Homologacao/D-040. Responsavel autorizou proximo bloco apos fecho H-46/E-4 da rodada 103.

## Preparacao

Dois documentos/bilhetes sinteticos, um PNG novo esperado. Carga auditada de manutencao, com backup/bookmark, alvo/fontes/14 migrations/catalogo/FK e preservacao do plano. O editor fica pronto antes da carga para nao consumir o prazo na configuracao. Prazo de dez minutos comeca no INSERT pelo relogio real do D1, sem alterar datas ou parametros. Reserva esperada conferida como 120 s no retorno do Worker.

Capacidades desta fixture nascem no pacote privado, especificas aos dois documentos/tamanho/hash; nao sao capturadas de usuarios nem sao credenciais OAuth. SQL/D1 guardam apenas hashes; plano e codigo gerados nao vao ao Git/chat. Registro e AUD.MANUTENCAO.REGISTRAR, nao uma emissao ficticiamente atribuida a sessao. Provas anteriores de login/emissao/transporte foram reutilizadas.

Funcao separada do editor usa Nucleo/fachada originais. H-42 descarta controladamente a resposta da criacao real Drive; testa TRANSFERENCIA_EM_CURSO, espera reserva real, retoma mesmo arquivo e confirma ja_concluido. H-43 descarta resposta de USAR apos abertura real, sem criar arquivo/concluir. A mesma funcao depois de onze minutos exige BILHETE_VENCIDO; ponto de parada impede repeticao de efeitos. JSON inclui todos os passos. ENVIO_DIRETO permanece ausente, sem deploy ou gatilho novo. O ensaio substitui o gesto instavel de fechar aba pela falha deterministica no mesmo protocolo servidor; nao e prova de UI literal.

Modo -Conferir apenas le D1 com SELECTs separados e copia leitura Google. H-42 e fechavel quando provas concordarem; H-43 observa cron diario, FALHA_TRANSFERENCIA e TRANSFERENCIA_NAO_CONCLUIDA ligada a reconciliacao. A espera diaria segue em paralelo aos proximos lotes; nao disparar cron nem repetir upload. [Roteiro](../../docs/auditorias/banco-p3-20261123/RETOMADA_PROXIMO_PASSO.md).

## Validacao local

- 19/19: runner carga/backup/bookmark/retomada/rollback/conta/alvo/fontes/catalogo/FK; CLI simulado e SQLite real.
- 10/10: fluxo editor com Nucleo/Codigo originais, reserva/exclusao/retomada/reexecucao e guardas; Google/HTTP/tempo simulados; controles de Drive detectam conteudo alterado, duplicata e arquivo H-43 indevido.
- 8/8: preparo privado, plano estavel, IDs separados, hash/estado invalidos recusados e nenhuma dependencia de token OAuth local.
- 5/5: fecho somente leitura, estados antes/depois da rotina, divergencia e falha na segunda consulta sem gravacao.
- Integrado API/Nucleo/rotinas originais e SQLite real: perda apos criacao H-42, exclusao, mesmo arquivo, repeticao, perda de USAR H-43, recusa vencida, limpeza e divergencia; 46 adulteracoes recusadas, SELECT sem escrita, FK zero. Relogio do banco controlado apenas no adaptador da fixture local.

42 controles aprovados mais integrado; PowerShell inspecionado, nao executado no Linux. Nenhuma operacao remota pelo auditor. Testes reais H-42/H-43 pendentes. Matriz conserva 7 H encerrados, 5 parciais, 42 pendentes; E-4 encerrado, cinco E pendentes, E-6 condicional. H-46/E-4 e H-51 a H-56 nao reabertos. Produto/migrations/parametros nao alterados, sem merge/deploy ou aceite integral P3.
