# Conta e navegação dos portais

A navegação principal dos portais Aluno e Servidores usa exclusivamente a sidebar. A preferência antiga `gradip-beta-nav-mode` é descartada. Não existe botão para converter o menu principal em abas.

As abas internas pertencem ao serviço e permanecem disponíveis. Em Diplomas continuam Dados Pessoais, Histórico Escolar, Colação de Grau e Emissão de Diploma, inclusive navegação por teclado. O componente compartilhado de abas não foi alterado.

Em telas de até 790 px, o botão de menu abre a mesma navegação em um diálogo vertical. O diálogo reutiliza os controles existentes de foco, Escape e fundo inerte. A filtragem de serviços da equipe é a mesma da sidebar; a autorização efetiva continua no Worker.

## Menu da conta

A última posição do cabeçalho, à direita do logotipo da USP, reúne a conta e as preferências. Essa ordem é mantida no celular e na navegação por teclado. Com sessão válida, mostra iniciais, primeiro nome e, ao abrir, nome completo, e-mail, área e vínculos de cargo/setor cadastrados.

| Opção | Comportamento |
|---|---|
| Minha identificação | Consulta nome, e-mail, número USP e vínculos. Não oferece edição. |
| Meus acessos | Mostra os módulos/perfis vigentes da própria conta e seus setores; no aluno, informa o alcance de solicitações próprias. |
| Aparência | Sistema, Claro ou Escuro. A preferência de tema continua local. |
| Sair da conta | Usa a saída existente da API, encerra a sessão e limpa os dados mantidos na página. |

Sem sessão, oferece preferências e o encaminhamento ao login Google do serviço. O cabeçalho não inicializa um segundo botão do SDK Google que poderia disputar a autenticação com o formulário. A home não força login. Em builds de prévia sem API não há identidade fictícia apresentada como autenticada.

Os nomes de perfil exibidos não atribuem direitos. Módulos ainda em preparação podem ter permissões cadastradas; isso não implementa seus fluxos. Alterações cadastrais e de permissões continuam nas fichas administrativas autorizadas.

## Consulta da própria sessão

`POST /api/sessao/consultar` recebe somente `{}` e devolve metadados da conta resolvida pelo cookie. Não aceita ID de pessoa/identidade no corpo. Reutiliza as verificações existentes de origem, cabeçalho, portal, sessão, expiração e bloqueio; a consulta também revalida esses limites no próprio SELECT.

O resultado contém apenas os dados da própria conta, vínculos do portal e atribuições vigentes. Conta AUTOMATICA não recebe lista de perfis liberados. Não devolve token, cookie, credencial ou sujeito Google. Resposta `no-store`; dados de identidade permanecem na memória da página e são descartados na saída/troca de conta. A leitura reutiliza a atualização de último uso da sessão já limitada pelo núcleo, sem escrita de cadastro, concessão ou evento de login.

As barras de identidade/saída de Pessoas e Trancamento foram substituídas pelo menu único. Uma operação com resposta inconclusiva deve ser confirmada antes de sair; rascunho alterado exige a confirmação de descarte já usada na navegação. O TRT invalida leituras pendentes e apaga o rascunho na saída, nos dois portais.

## Publicação e verificação

Esta rodada não acrescenta migration. Permanecem as 16 do candidato Pessoas. O bootstrap mantém a conta, as provas privadas e o banco beta existentes, preservando versões/exportação antes de atualizar somente os dois Workers beta. Não é um deploy da instância de auditoria P3/B5.

Usar `laboratorio/trt-demo/PrepararDemonstracao.ps1` da revisão fixada da branch `feat/sidebar-conta-portais-20261128`, conforme o comando entregue com o PR. O gate da publicação inclui os cenários novos de conta e navegação, além da regressão de Pessoas e TRT.

Após publicar, conferir nos dois links beta: a sidebar, a conta correta, a aparência no menu, a saída e o novo login. Em Diplomas, conferir as quatro etapas. No celular, abrir e fechar o menu. Notificações serão uma etapa posterior; este pacote não cria alertas ou contagens sem fonte de dados.

As autochecagens estão em [RESUMO.json](validacao/RESUMO.json). São provas locais com D1/workerd e Chromium, contas e JWKS fictícios; não representam nova execução OAuth/Google remota ou fecho de critérios P3.
