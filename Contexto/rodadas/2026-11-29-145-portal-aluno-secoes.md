# Rodada 145 — Portal do aluno por seções e publicação conjunta

## Autorização e recorte

O responsável informou estar no ROG Ally, sem poder executar o comando da rodada 144. Autorizou prosseguir com a reformulação do segundo PDF e deixar um único deploy/conferência para depois. Essa instrução substitui a espera pela aprovação visual do login. A rodada 144 permanece como código concluído, ainda não publicado pelo responsável.

## Entrega

Sidebar com cinco seções do legado: Matrícula e disciplinas, Formação e conclusão, Benefícios e serviços, Intercambistas / Exchange Students e Atendimento online. Os formulários ficam no quadro central. Grade mantém acesso direto; Ajuda permanece como estava. O menu móvel usa as mesmas categorias e não reintroduz abas globais.

Busca local, sem Enter e em todas as seções, com resultados agrupados e comparação sem acentos. O campo não é reconstruído e mantém foco. Limpar o texto restaura a seção escolhida. Links antigos de formulários continuam válidos; a categoria correspondente é marcada no menu e o breadcrumb permite voltar. Os rótulos de apresentação destas páginas identificam catálogo de serviços e versão beta.

BUSP, intercâmbio e contagem de créditos foram acrescentados como prévias informativas. BUSP/intercâmbio são formulários externos no legado, sem seus campos completos versionados ali: não foram inventadas regras, campos obrigatórios ou documentos oficiais. A contagem apresenta suas etapas sem portar o motor. Atendimento não abre WhatsApp ou envia mensagem. O TRT mantém o serviço e os limites do ensaio vigente; os demais serviços não foram ativados.

Catálogo passa de 20 para 27 rotas (14 aluno, 12 equipe e uma entrada de laboratório). As rotas anteriores e os menus dos servidores são preservados. Abas internas dos fluxos também permanecem. Nenhuma mudança de backend, autenticação, autorização, importação ou migration nesta rodada; o novo login/e-mail alternativo é herdado da rodada 144, junto com sua configuração de publicação.

## Fontes

Metadados e padrões de busca do repositório `Sistemas_IPUSP_GoogleScript`, árvore `01f944dd429880365e681a8cfb2c3746f5243930`. Conferidos Codigo.gs, Painel.html, PainelContagemUI.html e PainelAtendimento.html; caminhos e blobs em [organização do aluno](../../docs/portal/ALUNO_POR_SECOES.md). Nenhum ID de formulário, telefone ou integração Google foi copiado para executar serviços.

## Validação

Frontend 109/109 e operador 6/6 aprovados. Jornada Chromium/workerd/D1 local aprovada, com dados fictícios, rede externa bloqueada e tokens assinados pela fixture. Categoria inicial, busca global, acentos, foco, vazio/limpeza, prévias, links antigos, Grade direta e menu móvel conferidos. Zero POSTs de operação de negócio durante o percurso do catálogo. As jornadas herdadas de login, Pessoas/permissões e ensaio TRT permanecem aprovadas.

Vinte recortes novos das cinco seções em 320/1280 px e claro/escuro sem violações axe ou overflow; somados aos dezesseis recortes herdados, 36 no percurso completo. Quatro builds reais concluídos, incluindo reservas públicas. Capturas locais revisadas em desktop e celular. Logs de sucesso e resumo em [validação](../../docs/portal/validacao-secoes/RESUMO.json).

Interface N2-C2. Autochecagem local, sem prova Google remota nova ou encerramento de critérios P3/B5. Os testes de autenticação da 144 são herdados, sem nova bateria remota ou mudança de política nesta rodada.

## Publicação

Branch própria empilhada sobre o PR #45, sem merge. A revisão combinada inclui os dois pedidos e usa `ImportarPessoas.ps1 -AtualizarPortais`, reutilizando o preparo privado e preservando os cadastros reais, sem nova importação/migrations. Nenhum deploy ou alteração remota em D1/Google pelo GPT. O responsável fará depois uma única publicação e conferência no PC autenticado.
