# Operação dos portais beta: Pessoas e piloto de trancamento

O Gerenciador de Pessoas é funcional: pesquisa, ficha, contatos, vínculos, cargo/setor, referência da pasta e configuração individual de acesso. Ver [contrato e dados](../../docs/pessoas/GERENCIADOR.md). A mesma publicação preserva o piloto de trancamento total já utilizado pelo responsável.

| Serviço | URL |
|---|---|
| Pessoas | https://gradip-servidores-beta.gradip-usp.workers.dev/#/servidor/pessoas |
| Serviços da equipe | https://gradip-servidores-beta.gradip-usp.workers.dev/#/servidor/painel-servidores |
| Trancamento total — aluno | https://gradip-plataforma-beta.gradip-usp.workers.dev/#/aluno/trancamento-total |
| Trancamento total — equipe | https://gradip-servidores-beta.gradip-usp.workers.dev/#/servidor/gerenciador-trancamento |

## Navegação e conta

Os dois portais usam sidebar, recolhida em menu vertical no celular. As abas de etapas dentro dos gerenciadores permanecem. No cabeçalho, a conta concentra identificação e acessos somente para consulta, aparência e saída. A edição continua nas fichas administrativas. Ver [conta e navegação](../../docs/portal/CONTA_E_NAVEGACAO.md).

Esta atualização não cria migration: reutiliza as 16 do cadastro de Pessoas. Não é necessário refazer o cadastro nominal ou o login de preparo já conferido.

## Atualização no PC já autenticado

Usar `PrepararDemonstracao.ps1` da revisão fixada no PR, passando `-Revisao`, `-Repositorio`, `-ContaEsperada` e `-Perfil default`. A conta Cloudflare e o Google Web client já configurados são reutilizados. **Não usar `--profile` com `login` ou `whoami`**; o executor seleciona o perfil pelo ambiente do processo filho. Não é necessário Grok.

O bootstrap cria um checkout separado, instala ferramentas privadas, faz quatro builds e o gate local, verifica os dois bundles com dry-run e só então chama `publicar.mjs --executar`. Sem `--executar`, o publicador apenas mostra o plano e não acessa a rede nem cria pasta de operação.

Esta revisão atualiza o piloto existente, com a conta nominal já validada pelo Google e confirmada manualmente. A âncora mestre exige essa prova no D1 e a configuração privada correspondente. Se faltar, a operação para com `LOGIN_GOOGLE_CONFIRMADO_DO_MESTRE_PENDENTE`; não semeia identidade ou inventa login.

A operação remota:

1. Confere conta, nome e UUID do D1 exclusivo do piloto contra a prova privada.
2. Preserva as versões beta e exporta o D1 para arquivo privado antes da expansão.
3. Aplica as 16 migrations; as 15 anteriores permanecem iguais. Mantém pessoas, identidades, pedidos e histórico existentes.
4. Prepara a administração mestre da conta nominal já conferida, com atribuições explícitas por módulo e registro técnico de manutenção. Retomar o preparo não duplica atribuições.
5. Publica somente os dois Workers beta da tabela e confere contexto, autenticação obrigatória, catálogo, FK e administração mestre. O resultado ainda exige o ensaio real pelo responsável; não é apresentado como uma nova prova OAuth remota.

Configuração, prova, exportações, segredo de impressão e logs ficam na pasta privada da operação, fora do Git. Não publicar nem colar seus conteúdos em relatórios. O operador não lê tokens Google e não pede senha.

## Uso

A administração abre Pessoas e usa **Nova pessoa** ou **Abrir ficha**. Pode cadastrar os setores, marcar vínculos simultâneos e salvar a ficha. A área de acesso configura cada módulo separadamente. Departamento/docente exigem setor compatível. A grade, o aproveitamento e o financeiro continuam em preparação; guardar uma permissão não implementa o respectivo fluxo.

Depois do primeiro login de um colaborador cadastrado, sua conta aparece na ficha para confirmação pela administração. Até ser confirmada, não executa operações de perfil. Aluno sem vínculo funcional não entra na equipe. Retirar vínculo funcional ou mudar permissões encerra/revoga os acessos correspondentes no servidor.

Uma resposta perdida mantém a mesma intenção: usar **Confirmar mesma operação**. Uma versão superada exige **Atualizar ficha** antes de editar novamente. Não reiniciar o cadastro para tentar confirmar a mesma gravação.

## Limites e reversão

- O banco é `gradip-demo-congregacao-20261130`, com identificação beta de teste. A base real da planilha ainda não foi importada.
- Pessoas permanece ativo na equipe após a apresentação. O piloto TRT mantém seu encerramento em 02/12/2026 às 00h BRT; o portal do aluno passa à reserva visual.
- Não há efeito no Júpiter, nos arquivos Drive, no Apps Script ou em e-mails reais. Não são criados crons. A instância P3/B5 não é acessada ou modificada.
- Em falha operacional, preservar a pasta privada. Uma reversão de versão deve usar os dois IDs preservados pelo operador; a migration é aditiva e não exige apagar/restaurar o D1. Não fazer um deploy genérico dos assets antigos por cima deste Worker.

Os encaminhamentos anteriores com personas e códigos fictícios estão preservados no histórico Git. O acesso vigente é Google real, verificado pelo núcleo no servidor.
