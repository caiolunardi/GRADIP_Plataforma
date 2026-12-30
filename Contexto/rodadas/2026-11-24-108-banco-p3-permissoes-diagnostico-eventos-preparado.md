# Rodada108 — permissoes: ordem nao confirmada; ler eventos antes de repetir

Responsavel executou retomada107: preparo local OK, preflight DIVERGENTE por sessoes_ativas_teste1, demais guardas corretas. Orientado encerramento pelo DELETE original no perfil ALUNO. A execucao normal posterior chegou a guarda de ordem: concessoes1, revogacoes1, leitura_negada0, leitura_fora_da_janela0; retomada parou sem liberar painel. Estado inicial limpo passou nessa segunda execucao; hipotese anterior sobre cliques nao confirmada.

Investigacao do codigo identificou limitacao da consulta anterior: apenas execucao_id original. recusaPrevia pode usar UUID alternativo e apontar execucao_pedida quando a chave original ja existe. Reproduzido localmente: leitura originalSUCESSO, recusa repetida403 apos revogacao em outra chave; consulta anterior devolve os mesmos dois zeros. Isso e possibilidade, nao prova da causa remota.

Preparado --diagnosticar no runner original para plano/base da RAIZ, com estado e cronologia limitada de eventos originais/referenciados e eventos de sessao. Guarda completa de fontes/conta/D1/catalogo14/FK e base/hash permanece; apenas SELECT. Projecao sanitizada, sem UUIDs/e-mails/tokens/cookies/sujeitos. Nao cria plano, nao chama Google/API e nunca libera nova tentativa ou altera criterios.

12/12 controles locais da suite agrupada, API original e SQLite real isolado; demais transportes simulados, zero operacoes remotas do auditor. [Roteiro](../../docs/auditorias/banco-p3-20261123/DIAGNOSTICO_PERMISSOES.md). Proximo: responsavel executar apenas diagnostico e enviar JSON. Preservar as duas tentativas, nao conceder/revogar ou repetir navegador ate entender o historico.

Contagem inalterada:8 H encerrados,5 parciais,41 pendentes; H04d/H20/H21 sem fecho completo. H43 continua independente aguardando rotina diaria. Produto/migrations/merge/deploy intactos.
