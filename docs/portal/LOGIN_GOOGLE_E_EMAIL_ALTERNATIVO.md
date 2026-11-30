# Login Google e e-mail alternativo

## Interface

O menu Conta contém seu próprio botão “Continuar com Google”. O clique usa o botão oficial do SDK e inicia o fluxo popup do Google, permanecendo na tela atual. Não direciona o foco para outro botão nem muda a rota para iniciar o login. O mesmo componente atende os acessos no conteúdo de Pessoas/Trancamento e o cabeçalho dos dois portais.

O botão tem formato arredondado, largura adaptada ao espaço, texto em português e aparência clara/escura. O G permanece oficial. O portal controla espaçamento e integração; o SDK controla o conteúdo e a janela do provedor. O retorno é encaminhado ao botão que iniciou o login, mesmo com vários botões na página. O tema pode mudar sem reinicializar o cliente.

## E-mail cadastrado

O login aceita a conta institucional existente e o e-mail alternativo atual da ficha quando o token Google demonstra uma conta Gmail ou Workspace. A assinatura, o público, a validade e o e-mail verificado continuam sendo conferidos no servidor. Gmail usa `@gmail.com`; Workspace precisa do domínio hospedado (`hd`) correspondente ao endereço. Um endereço de outro provedor usado para criar uma conta Google, sem essa autoridade sobre o domínio, não entra por esta regra.

O endereço precisa pertencer à pessoa em `pes_emails` e ser um contato atual (`pes_contatos`, ou o resolvedor existente quando a ficha ainda não tem linha nessa tabela). Endereços históricos, pessoas arquivadas/incorporadas e associações com outro sujeito são recusados. Não se normalizam pontos ou sufixos + dos endereços.

A nova identidade Google fica vinculada à mesma pessoa, com seus dados e número USP do cadastro. Não cria outra pessoa ou atribuição de perfil. Na equipe, nasce AUTOMATICA e aguarda confirmação administrativa. Para autorizar o uso: abrir a ficha, confirmar a nova conta em Contas Google e configurar os menus permitidos. Confirmação e permissão são independentes; consulta não concede edição. A identidade mestre original permanece protegida.

Alunos podem entrar no próprio portal e consultar sua identificação; aluno sem vínculo funcional não entra no portal da equipe. O trancamento da instância real continua como ensaio exclusivo da administração. Esta rodada não ativa formulários adicionais nem permite trancamentos acadêmicos dos demais alunos.

A guarda do batch verifica novamente o endereço atual antes de abrir a sessão. Se o contato for retirado entre a preparação e o batch, não cria identidade ou sessão. Trocar ou retirar o alternativo na ficha encerra as sessões e bloqueia a identidade que usava o endereço anterior. O endereço pode permanecer no histórico sem servir de login.

## Configuração e publicação

Opt-in: `PORTAL_REAL=1` e `LOGIN_EMAIL_ALTERNATIVO=1`. Sem ambos, a política padrão Workspace/Gmail admitido continua vigente. O modo novo gera suas consultas de contatos atuais somente quando habilitado, preservando o login legado em esquemas anteriores.

O operador de Pessoas reais configura a opção nos dois Workers existentes. Publicar a revisão fixada com `ImportarPessoas.ps1 -AtualizarPortais`, no PC autenticado, reutilizando o preparo privado. O operador confere conta, UUID, custódia e versões, preserva os cadastros e não executa nova importação ou migrations. Não exige outro cliente OAuth ou novo segredo Google.

## Verificação e limites da evidência

Testes locais usam banco D1/workerd e tokens assinados pela fixture, sem Google real. O navegador exercita o login pelo menu e a permanência na rota, temas, larguras, cadastro, permissões e TRT. A aparência do SDK nas capturas é representada pela fixture; a janela Google real deve ser conferida depois da publicação. Isso não substitui prova remota ou revisão independente.

Fontes oficiais consultadas: [integração do Sign in with Google](https://developers.google.com/identity/gsi/web/guides/integrate), [referência JavaScript](https://developers.google.com/identity/gsi/web/reference/js-reference) e [diretrizes visuais](https://developers.google.com/identity/branding-guidelines). O fluxo é iniciado pelo botão do SDK, sem simular clique em iframe ou substituí-lo por um gatilho programático.


## Fundo do iframe — rodada 149

O componente compartilhado fixa `color-scheme: light` e `background: transparent` no contêiner e no iframe do botão. Isso evita a pintura de canvas opaco por incompatibilidade de esquemas, sem alterar o `theme` enviado ao SDK, a marca, o contorno ou a área de clique. Sem recorte/overflow oculto, interceptação de clique ou alteração do conteúdo interno do iframe. A [especificação CSS de ajuste de cores](https://www.w3.org/TR/css-color-adjust-1/Overview.html#color-scheme-effect) descreve o canvas opaco quando o esquema do iframe e o do documento incorporado diferem.

O ensaio local usa um iframe de outra origem com canvas transparente, sem Google ou autenticação reais. Reproduz o fundo branco e confere o pixel externo após a correção em 320/1280 px e claro/escuro. A aparência no SDK real permanece para a conferência do responsável após atualizar os portais.
