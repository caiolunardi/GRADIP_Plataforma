# Atendimento: cargos e configuração dos setores

> **Estado: IMPLEMENTADO na etapa 1A dos chamados (28/12/2026), migration `0081_ate_cargos_e_configuracao`, atrás da chave `CHAMADOS_1A`, desligada por padrão.** Cobre o módulo `ate`: quem chefia cada setor, quem substitui, para quem irá o pedido novo de cada serviço, os prazos, os afastamentos e a contagem do que a regra de alcance faria. A distribuição de pedidos e a recusa por alcance são da etapa 1B e não existem aqui.

As regras estão em [REGRAS_DE_NEGOCIO.md, seção 5.19](../../REGRAS_DE_NEGOCIO.md), com os códigos da [arquitetura](../../../chamados/rev-02/CHAMADOS-ARQ-01_ARQUITETURA_DEFINITIVA_REVISADA.md). O uso, a chave e o roteiro da semana de observação estão em [docs/chamados/etapa-1a](../../../chamados/etapa-1a/README.md).

## 1. Tabelas

| Tabela | O que guarda | Quem escreve |
|---|---|---|
| `ate_servicos` | Os 11 serviços que recebem pedido, com o menu, o lado (Graduação ou Contabilidade) e a sigla do setor inicial | Migration |
| `ate_modos_destino`, `ate_parametros_tipos`, `ate_orgaos` | Catálogos: modos de destino, parâmetros numéricos com padrão e limites, órgãos de parecer | Migration |
| `ate_servico_setores` | Setor que atende cada serviço, com vigência. Sem linha, vale a sigla inicial | Mestre |
| `ate_chefias` | Titular e substituta de cada setor, com vigência e nome exibido do cargo | Mestre; a titular indica a substituição |
| `ate_autorizacoes`, `ate_pareceristas` | Cadastro de quem poderá conferir identidade e dar parecer, com vigência. O parecer vai para a equipe: não há autorização para responder ao solicitante | Mestre |
| `ate_destinos`, `ate_prazos`, `ate_parametros` | Destino, prazo de cada serviço e prazo do setor. Cada mudança é uma versão nova | Chefia em exercício ou mestre |
| `ate_afastamentos` | Quem está fora, de quando a quando e quem cobre. Sem motivo | Chefia em exercício ou mestre |
| `ate_historico` | Quem mudou o quê, em que papel, o valor antigo e o novo. Só acréscimo, por gatilho | Toda escrita do módulo |
| `ate_observacoes` | Contagem diária da regra de alcance. Sem pedido, pessoa ou texto | O Worker, depois da resposta |

A visão `ate_vw_servico_setor` diz o setor vigente de cada serviço. A tabela de pedidos (`sol_solicitacoes`) não ganha coluna nem vínculo novo.

## 2. Vigência e relógio

Início incluído, fim excluído, sempre em UTC e pelo relógio do banco dentro da mesma gravação. A situação (programada, em vigor, encerrada) é calculada na leitura e não fica gravada: a substituição começa e termina sozinha.

A tela pede e mostra dias em Brasília. O "último dia" da tela é incluído e vira meia-noite do dia seguinte no banco.

## 3. Autoridade

As 13 operações são `PERFIL` no catálogo e declaram uma **autoridade** no lugar do escopo de perfil. Nenhum perfil recebe essas operações, e nenhum cargo vira atribuição de perfil.

| Autoridade | Quem passa | Operações |
|---|---|---|
| `MESTRE` | Só a administração mestre | `ATE.CARGOS.CONSULTAR`, `ATE.CHEFIA.GRAVAR`, `ATE.SERVICO.SETOR`, `ATE.AUTORIZACAO.GRAVAR`, `ATE.PARECERISTA.GRAVAR`, `ATE.OBSERVACAO.CONSULTAR` |
| `TITULAR` | Titular em exercício, para a própria chefia, ou mestre | `ATE.CHEFIA.SUBSTITUIR` |
| `CHEFIA` | Titular ou substituta em exercício no setor, ou mestre | `ATE.CONFIG.CONSULTAR`, `ATE.DESTINO.GRAVAR`, `ATE.PRAZO.GRAVAR`, `ATE.PARAMETRO.GRAVAR`, `ATE.AFASTAMENTO.GRAVAR` |
| `EQUIPE` | Qualquer conta pessoal da equipe, só para ver os próprios cargos | `ATE.CARGOS.MEUS` |

A autoridade é conferida no lote da gravação, no instante do banco. Encerrar a chefia entre a preparação e a gravação derruba a gravação inteira.

**Exercício do cargo.** Além da vigência, a pessoa precisa de cadastro e vínculo ativos no setor e não pode ter o lado oposto do BUSP. Perder qualquer um desses tira o exercício na hora, sem apagar o cargo.

Quem substitui precisa de mais duas coisas, também conferidas a cada uso:

- estar ligada a uma titular **do mesmo setor e em vigência** naquele instante. O afastamento da titular não encerra a vigência dela;
- não ter bloqueio pessoal (0) em nenhum serviço do setor. O bloqueio dado depois da indicação suspende a substituição inteira naquele setor. Retirado o bloqueio, a mesma indicação volta a valer.

A regra está num lugar só, `impedimentoDoCargo` (`worker/banco/ate-regras.mjs`), usada pela guarda da gravação, pela consulta, pelas telas e pela observação. As consultas devolvem o campo `impedimento`: vazio, `SEM_VINCULO`, `CHEFIA_FORA_DO_PERIODO`, `BLOQUEIO_PESSOAL` ou `FUNCOES_INCOMPATIVEIS`. Ele não diz qual serviço nem qual regra.

**Adiar a chefia.** `ATE.CHEFIA.GRAVAR` recusa (`SUBSTITUICAO_ANTES_DA_CHEFIA`) o novo início que deixaria uma substituição em vigor ou programada, no todo ou em parte, antes da chefia. Encurtar pelo fim continua cortando a substituição na mesma gravação.

**Afastar a chefia.** `ATE.AFASTAMENTO.GRAVAR` exige, para cada chefia da pessoa no período, uma substituição que cubra as datas e que esteja sem `impedimento` (`AFASTAMENTO_EXIGE_SUBSTITUICAO`). Vale ao registrar e ao levar o afastamento para datas novas, antes ou depois das gravadas. Dentro das datas gravadas, a substituta que ficou impedida não impede reduzir, mudar quem cobre os pedidos ou encerrar. `substituicao_id` é quem fica na chefia. `cobertura_pessoa_id`, opcional, é quem recebe os pedidos novos.

**A mesma pessoa em duas nomeações.** A renovação cria outra linha em `ate_chefias`, até no mesmo setor. Cada nomeação é conferida pelo próprio `id`, no trecho em que a vigência dela, o afastamento e o tempo que falta cumprir se encontram. O objeto `substituicao`, que cria uma substituição no mesmo envio, cobre **uma** nomeação, a que vier escrita nele. As outras precisam já estar cobertas, ou nada é gravado. A tela não cria várias de uma vez. Ela diz cada período que falta e manda acertar em Substituição da chefia.

**O que foi confirmado é o que se grava.** O objeto `substituicao` de `REGISTRAR` e de `ALTERAR` leva a intenção inteira:

| Campo | O que é |
|---|---|
| `id` | Identificador da substituição nova |
| `pessoa_id` | Quem substitui |
| `titular_chefia_id` | A nomeação da titular que a tela mostrou |
| `inicio` | Começo do trecho mostrado, ou `null` para "a partir de agora" |
| `fim` | Fim do trecho mostrado, excluído |

Dentro do lote da gravação, com o relógio do banco, o servidor calcula o trecho que o afastamento pede daquela nomeação e compara com o confirmado (precondição `trecho_confirmado`). Os dois limites, a nomeação, o setor e a pessoa afastada precisam bater. Se não batem, a resposta é `COBERTURA_MUDOU` e nada é gravado. O servidor nunca troca de nomeação nem ajusta as datas. Um começo que já chegou e `null` são o mesmo instante, o da gravação, e por isso a demora de quem confirma não gera recusa sozinha.

- Se a mudança deixou **outra** nomeação sem quem cubra, o motivo continua `AFASTAMENTO_EXIGE_SUBSTITUICAO`. Se já há outra substituição no trecho, `SUBSTITUICAO_JA_EXISTE`.
- Sem um dos três últimos campos, a resposta é `TELA_DESATUALIZADA`: o pedido veio de uma tela aberta antes desta regra, e a pessoa precisa recarregar a página. Tipo errado, campo a mais ou fim antes do início é `CAMPO_INVALIDO`.
- Os campos entram na impressão do pedido. Repetir com a mesma chave devolve o recibo, sem indicar de novo. Com outra nomeação ou outra data, é `CONTEUDO_DIVERGENTE`.

Na recusa, a tela relê, tira a pessoa indicada se a nomeação, as datas ou ela mesma deixaram de servir, diz o que falta agora e espera outra confirmação. Os outros campos ficam. Se a releitura falha, ela não diz que atualizou. A janela vale só para o setor em que foi aberta.

**Trocar quem substitui.** `ATE.CHEFIA.SUBSTITUIR` com `acao: 'TROCAR'` faz tudo num lote:

1. a substituição de `id` termina no instante da gravação, ou no próprio início, se ainda não começou;
2. a de `nova_id` entra nesse mesmo instante e vai até o fim escolhido. Só quando a de `id` ainda não começou dá para escolher outra data de início;
3. os afastamentos em aberto ligados à primeira passam para a nova, com as mesmas datas, e ganham uma versão. Os que já terminaram continuam ligados a quem substituiu na época.

A nova pessoa passa pelas mesmas conferências de uma indicação. Só a substituição que sai fica fora da conferência de sobreposição, e o gatilho do banco continua valendo. A tela envia a versão da substituição e a lista dos afastamentos que mostrou (`afastamentos`, com `id` e `versao`). Se algum mudou, entrou ou saiu desde então, a resposta é `VERSAO_SUPERADA` e nada é gravado. Encurtar o período a ponto de descobrir um afastamento é recusado (`AFASTAMENTO_DEPENDE`), mesmo que ele tenha sido registrado em outro setor que a pessoa também chefia. Com a substituição em curso, um início futuro é recusado (`INICIO_JA_PASSOU`), porque deixaria um intervalo sem ninguém. Vale o relógio do banco: se ela começou com a janela aberta, a tela relê, mostra a troca a partir de agora e pede nova confirmação. Nas janelas **Mudar** (afastamento, substituição, chefia e parecerista) é igual: depois que o período começa, o campo travado mostra o início gravado, e é ele que conta na prévia e no envio.

## 4. Trava entre Graduação e Contabilidade

Conferida no servidor nos dois sentidos: ao dar cargo, ao indicar substituição, ao trocar o setor de um serviço e em `ACE.PORTAL.CONFIGURAR`. Vale a permissão efetiva, com a regra pessoal à frente da regra do setor, e contam os cargos já programados.

O acesso amplo do mestre não conta como menu exclusivo. O mestre pode chefiar um setor e só é recusado se tiver regra pessoal ou de setor, ou cargo, do outro lado (decisão do responsável, 27/12/2026).

A parte de `ACE.PORTAL.CONFIGURAR` só entra com a chave ligada.

## 5. Gravação, repetição e conflito

As escritas usam o caminho comum do portal ([INTEGRIDADE_E_CONCORRENCIA.md](../../INTEGRIDADE_E_CONCORRENCIA.md)): um lote por gravação, `execucao_id` para repetir sem duplicar, versão para recusar tela antiga (`VERSAO_SUPERADA`), evento na auditoria e linha em `ate_historico`. Lote com um item recusado não grava nenhum.

**Repetição.** O mesmo `execucao_id` com o mesmo conteúdo responde `REPETICAO` e o resultado funcional da primeira vez, mesmo que outra pessoa tenha mudado o registro depois. Nada é gravado de novo. A autorização de agora é conferida antes. Num registro, a versão é a enviada mais um, porque a guarda só gravou com ela em vigor. Nas listas, o setor e todos os itens são refeitos do `ate_historico` até a última linha daquela execução. O estado atual vem sempre da consulta.

**Leitura da observação.** `ATE.OBSERVACAO.CONSULTAR` devolve `totais`, `grupos` e `ocorrencias` do período inteiro e até 100 `linhas`. `proxima` traz a posição para pedir a parte seguinte em `depois`. A ordem é a decisão e a identidade da linha, que não mudam com a contagem. A janela fica presa ao dia em que a leitura começou.

## 6. Modos de destino

| Modo | `pessoa_id` | Destino previsto |
|---|---|---|
| `CHEFIA_DISTRIBUI` | Vazio | Sem responsável até a chefia escolher |
| `PESSOA` | Obrigatório | A pessoa, ou quem cobre o afastamento dela |
| `EQUIPE_DO_SETOR` | Vazio | Todo o setor. Sem ninguém com vínculo e permissão de alterar, Sem responsável |

O banco recusa a combinação errada, e a operação também. No `EQUIPE_DO_SETOR`, a regra de alcance em observação conta `FILA_DO_SETOR` para quem tem vínculo e edição e `FORA_DO_SETOR` para quem só tem o menu. A chefia e o mestre seguem as próprias regras. `ATE.CARGOS.CONSULTAR` devolve `precisa_chefia` por setor, falso só quando todos os serviços dele estão nesse modo.

## 7. Dependências

Lê `ins_unidades`, `pes_pessoas`, `pes_vinculos`, `ace_portal_acessos`, `ace_mestres` e `ace_identidades`. Reage a dois fatos:

- `ace.PORTAL_CONFIGURANDO`: recusa o menu do outro lado para quem ocupa cargo. Só com a chave ligada.
- `pes.PESSOA_INCORPORADA`: passa cargo, afastamento, destino e cadastros vigentes para o cadastro que fica. Vale também com a chave desligada, para o que ficou guardado não apontar para um cadastro que saiu. Sem registros, nada muda.

Um setor com cargo ou configuração guardada conta como setor em uso e não pode ser excluído.

## 8. O que não está aqui

Responsável gravado no pedido, fila, transferência, distribuição, recusa por alcance, contagem de prazo, pedido de parecer e conferência de identidade. Os dados desta etapa só preparam as próximas.
