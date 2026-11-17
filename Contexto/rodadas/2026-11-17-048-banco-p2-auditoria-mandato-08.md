# Rodada 048 — Auditoria independente do P2 local

Auditoria de 17/11/2026 do [PR #21](https://github.com/caiolunardi/GRADIP_Plataforma/pull/21), em `86f897c049e9fd9edf6ce2a6281a17284bff60b2`, com base em `6828248735233c107dff93ba45d333bcc582b018`. O mandato 08 e a D-041 definem o recorte local das migrations `0001` a `0008`, a unidade de trabalho e as conferências. **Parecer: o P2 local precisa de correções antes do aceite.** Quatro verificações adicionais expuseram falhas de autorização e de regras de negócio. Uma quinta expôs uma aprovação indevida do conferidor de chaves estrangeiras. [Mandato 08](2026-11-17-046-banco-p1-aceite-e-mandato-08.md)

## Reexecução independente

O checkout tinha os 475 arquivos da árvore `d24c92e2b0c41646107b3756dd17b4bc7809373e`, conferida pelo Git, e o SHA final do PR. A comparação com `3d97a61`, testado pelo autor, confirma que a alteração posterior acrescentou documentação e saídas. Executei `docs/banco/ensaios/p2-local/reproduzir.sh` em Linux, com áreas de trabalho e saídas vazias, Node 22.23.4, npm 11.9.0 e a instalação de referência do Wrangler 4.162.0 reaproveitada do P1 (Miniflare 5.20261113.0-beta e workerd 1.20261113.1). Todos os casos usaram o D1 local e dados fictícios. [Roteiro](https://github.com/caiolunardi/GRADIP_Plataforma/blob/86f897c049e9fd9edf6ce2a6281a17284bff60b2/docs/banco/ensaios/p2-local/reproduzir.sh)

| Verificação | Resultado independente |
|---|---|
| DDL e dicionário | Ambos os comandos terminaram com código 0. |
| Migrations no D1 vazio | 8 aplicadas, 8 entradas nos dois registros e nenhuma pendência na segunda aplicação. |
| Pasta das migrations | 47 de 47. Os sete controles negativos da entrega foram recusados. |
| Catálogo no D1 local | 5 de 5, com 152 objetos e `foreign_key_check` executado com sucesso e zero linhas. Os seis controles negativos da entrega foram recusados. |
| Configuração de homologação exercitada em modo local | 5 de 5 após aplicar as migrations e carregar os dados fictícios em estado separado. |
| Suíte do autor | 80 de 80. Foram 35 testes da unidade de trabalho, 29 de regras, 7 de migrations e 9 de arquitetura. O roteiro saiu com código 0. |

## Correções para o aceite local

### SOL-R03 — A repetição da chave de envio precisa conferir o titular

A mesma conta repetiu o envio e recebeu `REPETICAO`, como previsto. Uma segunda conta fictícia, também com sessão válida, recebeu `REPETICAO` e o protocolo do pedido que já existia. O número de pedidos, tarefas e sequências ficou igual e o caminho deixou de registrar a recusa esperada. A classificação compara a impressão digital da chave e relê o pedido sem vincular a chave à `identidade_id` do titular. [Regra SOL-R03](https://github.com/caiolunardi/GRADIP_Plataforma/blob/86f897c049e9fd9edf6ce2a6281a17284bff60b2/docs/banco/REGRAS_DE_NEGOCIO.md#sol-r03--mesma-chave-de-envio-mesmo-pedido) · [Classificação](https://github.com/caiolunardi/GRADIP_Plataforma/blob/86f897c049e9fd9edf6ce2a6281a17284bff60b2/worker/banco/unidade.mjs#L74) · [Resultado](https://github.com/caiolunardi/GRADIP_Plataforma/blob/86f897c049e9fd9edf6ce2a6281a17284bff60b2/worker/banco/unidade.mjs#L147)

**Critério de correção.** Uma chave de outra conta recebe recusa tipada conforme SOL-R03, com auditoria e sem retorno de pedido ou protocolo. Faça a verificação de titularidade no próprio batch antes de permitir a releitura. Preserve o reenvio legítimo da mesma conta e as regras de impressão digital de I-1. Cubra os três resultados na regressão local.

### ACE-R09 — Uma divergência na classe do catálogo permite a escrita

No controle sintético, a operação permaneceu ativa no catálogo do D1, com exigência `PERFIL`, enquanto o código a classificava como `CONTA_INSTITUCIONAL`. A escrita sem atribuição retornou `SUCESSO` e criou um pedido. O serviço decide com `def.exige`, e o ramo institucional do SQL confere a atividade da operação. `conferirCatalogo` detecta a divergência quando chamado, mas a guarda em execução não confere a classe. [Contrato de autorização](https://github.com/caiolunardi/GRADIP_Plataforma/blob/86f897c049e9fd9edf6ce2a6281a17284bff60b2/docs/banco/AUTENTICACAO_E_PERMISSOES.md#3-autorizar-cada-operação) · [Serviço](https://github.com/caiolunardi/GRADIP_Plataforma/blob/86f897c049e9fd9edf6ce2a6281a17284bff60b2/worker/banco/servico.mjs#L50) · [Guarda](https://github.com/caiolunardi/GRADIP_Plataforma/blob/86f897c049e9fd9edf6ce2a6281a17284bff60b2/worker/banco/unidade.mjs#L46)

**Critério de correção.** Valide no batch que a operação ativa corresponde ao módulo, à natureza e à classe de autorização usados pelo código. Uma divergência deve recusar a alteração sem efeito de negócio. Inclua o controle em que a configuração do catálogo muda entre a preparação e a decisão do banco.

### Seleção da atribuição — Uma concessão futura impede o uso da vigente

Com uma atribuição válida para a operação de identificação, o serviço preparou o plano. Ao acrescentar outra atribuição compatível com início futuro em um segundo módulo, a mesma operação passou a responder `NEGADO / ATRIBUICAO_FORA_DA_VIGENCIA`. A consulta escolhe o maior `inicio_em` antes de filtrar vigência, atividade do perfil e escopo. O contrato admite perfis de um módulo que incluem operações de outro. [Contrato de autorização](https://github.com/caiolunardi/GRADIP_Plataforma/blob/86f897c049e9fd9edf6ce2a6281a17284bff60b2/docs/banco/AUTENTICACAO_E_PERMISSOES.md#3-autorizar-cada-operação) · [Seleção da atribuição](https://github.com/caiolunardi/GRADIP_Plataforma/blob/86f897c049e9fd9edf6ce2a6281a17284bff60b2/worker/banco/servico.mjs#L52)

**Critério de correção.** Selecione na fase de preparação uma atribuição válida para a operação e seu recurso. Revalide a atribuição selecionada no estado e no instante da transação, preservando o controle de revogação após a preparação. Cubra a convivência de uma atribuição válida com candidata futura ou fora do escopo.

### SOL-R08 — Identificação pendente válida fica sem transição de rejeição

O núcleo aceitou uma divergência de identificação de conta vinculada, guardando a pessoa provável e deixando o nome informado vazio. O tipo de pedido fictício tem estado de rejeição. Ao decidir pela rejeição com motivo válido, a equipe recebeu `CONFLITO / REJEICAO_SEM_NOME_INFORMADO`. O pedido continuou pendente e aberto. O recebimento admite a pessoa provável como evidência, enquanto a rejeição exige nome informado e retira a referência à pessoa provável. [Recebimento](https://github.com/caiolunardi/GRADIP_Plataforma/blob/86f897c049e9fd9edf6ce2a6281a17284bff60b2/worker/banco/modulos/sol.mjs#L68) · [Rejeição](https://github.com/caiolunardi/GRADIP_Plataforma/blob/86f897c049e9fd9edf6ce2a6281a17284bff60b2/worker/banco/modulos/sol.mjs#L183) · [Invariante do DDL](https://github.com/caiolunardi/GRADIP_Plataforma/blob/86f897c049e9fd9edf6ce2a6281a17284bff60b2/docs/banco/ddl/proposta/08_sol.sql#L151)

**Critério de correção.** Torne o recebimento e a rejeição compatíveis para as pendências que o núcleo admite. No tipo com estado de rejeição, o caso de pessoa provável precisa ser encerrado com o motivo visível ao titular e permitir novo pedido, preservando os vínculos históricos e a proteção das informações internas da identificação.

## Conferidor antes da homologação

**R-05.** Com um retrato válido e uma saída sintética de verificação de FK marcada como falha, o comando `catalogo` saiu com código 0 e pontuou 5 de 5. O leitor extrai os resultados sem conferir se a instrução foi bem-sucedida. Exija o envelope de sucesso e a lista de resultados da instrução esperada antes de interpretar zero linhas como sucesso. Cubra resposta vazia e resposta com erro, além da violação de FK já testada. [Leitor e verificador](https://github.com/caiolunardi/GRADIP_Plataforma/blob/86f897c049e9fd9edf6ce2a6281a17284bff60b2/docs/banco/ferramentas/migracoes.mjs#L205)

## GitHub Actions e próxima entrega

Na execução `44108038275`, o job `banco` concluiu em falha com zero passos registrados e log indisponível. O comentário da entrega informa que o GitHub recusou iniciar o job por cobrança ou limite de gastos. A regularização permite repetir a CI. Os cinco resultados independentes acima foram obtidos no D1 local. [Job banco](https://github.com/caiolunardi/GRADIP_Plataforma/actions/runs/44108038275/job/134125677975) · [Comentário do PR](https://github.com/caiolunardi/GRADIP_Plataforma/pull/21#issuecomment-6951605618)

O Claude entrega as correções em atualização do PR #21, com as regressões novas e o roteiro completo reexecutado em checkout limpo. A reauditoria repete a aplicação local e verifica esses casos antes da decisão operacional sobre o D1 de homologação, conforme D-040. A DP-16 tem o encaminhamento aprovado na D-041 e a DP-25 segue aberta.
