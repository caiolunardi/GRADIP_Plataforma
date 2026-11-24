# Rodada 107 — permissoes: tentativa interrompida e retomada dirigida preparada

Responsavel apresentou login teste e recusas iniciais OK, conferencia final executada antes da etapa administrativa (DIVERGENTE somente leitura), imagens de administrador concedendo/revogando/saindo OK e imagem do teste com leitura_com_perfil 403/PERFIL_SEM_OPERACAO. O painel tinha mensagem generica de rede/CORS mesmo recebendo JSON HTTP normalmente. A sequencia e compativel com revogar antes de testar leitor; nao tratar a hipotese como confirmada sem D1. [Registro parcial](../../docs/auditorias/banco-p3-20261123/PERMISSOES_TENTATIVA_1_PARCIAL.json).

Preparado modo -Retomar: conserva plano/base/provas da tentativa anterior, prepara subpasta privada com novos UUIDs e somente cliente Google publico, mantem as fontes originais fixadas. Preflight D1 somente leitura exige ausencia de perfil/sessao ativa e confirma uma concessao/revogacao e a leitura recusada fora da janela entre ambas. Se nao confirmar, para sem copiar painel. Se passar, os modos Administrador/Conferir do wrapper raiz selecionam a nova tentativa automaticamente.

Painel corrigido: etapas numeradas em ordem global, aviso para trocar de perfil apos conceder, confirmacao de leitura200/escrita403 antes da revogacao normal, retirada de emergencia preservada e resposta divergente diferenciada de falha de transporte. Cor dos textos de instrucao explicita para legibilidade no tema escuro. Recarregar as paginas antes de colar a nova tentativa.

10/10 controles locais passaram usando API original e SQLite real isolado; Google/DOM/HTTP/Wrangler simulados. Inclui ordem invertida e retomada sem sobrescrever evidencias, e bloqueio da retomada quando a ordem nao explica a recusa. Nenhuma operacao remota do auditor, alteracao do produto/migrations, deploy ou merge. H-04d/H-20/H-21 continuam pendentes de provas completas; nenhuma mudanca de contagem. H-43 segue em espera diaria independente e nao deve ser repetido.

Proximo: responsavel executar -Retomar, enviar preflight e seguir a nova numeracao dos paineis. [Instrucoes](../../docs/auditorias/banco-p3-20261123/PERMISSOES_AGRUPADAS.md).
