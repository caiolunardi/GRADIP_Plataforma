# Rodada 144 — Login no menu, botão e contato alternativo

## Pedido e recorte

O responsável confirmou as etiquetas anteriores e enviou dois PDFs. Primeiro: login direto pelo menu da conta, botão integrado ao tema e possibilidade de e-mail alternativo Google. Perguntado sobre incluir a alteração de autenticação nesta etapa, respondeu explicitamente “Incluir também o e-mail alternativo agora”. Segundo: portal do aluno dividido por seções, a iniciar somente depois da conferência visual do botão. Este pacote implementa o primeiro pedido; não altera o catálogo ou a sidebar do aluno.

## Implementação

O menu contém um botão real do SDK Google. Removido o atalho que apenas focalizava outro botão ou navegava para o formulário. O popup é explícito; o usuário permanece na tela. Compartilhamento de formato arredondado, português, espaçamento e temas claro/escuro entre menu e módulos dos dois portais. O dispatcher usa o estado de cada botão para encaminhar o retorno corretamente; uma consulta anônima esperada não remonta o botão durante a escolha da conta. Sem One Tap, seleção automática ou clique simulado no iframe.

Na base real, o opt-in `LOGIN_EMAIL_ALTERNATIVO=1` habilita a rota CADASTRO para Gmail/Workspace com e-mail atual reconhecido. O sujeito continua vindo do token Google validado. A identidade nasce AUTOMATICA, associada à pessoa existente; não cria pessoa, perfil, admissão ou privilégio mestre. A confirmação administrativa da nova conta e a matriz de menus são independentes. Aluno sem vínculo funcional não entra na equipe. O ensaio de trancamento permanece exclusivo da identidade mestre original.

O resolvedor exige contato atual e pertencimento em pes_emails. Endereços antigos não autorizam; alterar ou remover o alternativo encerra sessões e bloqueia a identidade antiga. A guarda revalida no batch, inclusive se o contato mudar depois da preparação. A política P3 permanece padrão sem o opt-in; SQL das tabelas novas é gerado somente no modo novo. Verificado login Workspace legado sem a tabela de contatos da 0048.

## Validação

Frontend 106/106; operador 6/6. Regressão final de autenticação/pessoas/conta/arquitetura: 37/37 e dois testes novos de login alternativo aprovados, executados com D1/workerd e tokens Google fictícios. Os cenários incluem Gmail e Workspace alternativos, mesma pessoa, aluno/equipe, ausência de cadastro, sujeito divergente, token não verificado/público incorreto, confirmação separada, consulta sem edição, revogação de contato e mudança entre a preparação e o batch. Uma asserção de recusa inicialmente usava payload inválido (recebia 422); corrigido para uma escrita válida, que recebe 403. A suíte integral anterior também executou 206/206 durante a implementação.

Quatro builds reais concluídos. Jornada Chromium local aprovada: menu de login nos dois portais, mesma rota, temas/larguras, busca incremental, ficha, permissões e ensaio do mestre. As oito combinações do menu (Aluno/Equipe × 320/1280 px × claro/escuro) e os oito recortes de lista/matriz são conferidos com axe, sem violações detectadas. Após reinício do ambiente, o Chromium precisou ser extraído novamente; não foi falha do produto. A aparência do SDK nas capturas é representada pela fixture, não prova de janela Google real.

## Publicação

O operador de atualização dos dois portais configura o opt-in, preservando os preparos, a base real, versões anteriores e importação concluída. Sem nova migration ou carga. Nenhuma operação remota, deploy ou Google real pelo GPT. A publicação será feita com a revisão fixada no PC autenticado; a conferência visual pelo responsável precede a reformulação por seções.

Branch empilhada sobre o PR #44, sem merge. Autochecagens locais, sem alegar revisão independente ou fecho de critérios P3/B5. Interface N2-C2; ajuste localizado de autenticação N3-C2.
