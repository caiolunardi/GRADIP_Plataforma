# Rodada 142 — Busca durante a digitação em Pessoas

O responsável confirmou a visualização da base real e solicitou aplicar a busca sem Enter ou clique em Buscar. A lista agora consulta após uma pausa de 300 ms; trocar vínculo aplica imediatamente. Limpar o texto refaz a consulta geral e mudar filtros retorna à primeira página. Enter e Buscar continuam disponíveis.

Somente a região dos resultados é substituída, preservando campo, foco e cursor. Uma sequência de consulta e a geração do controlador impedem respostas antigas de substituir filtros novos ou repor a lista após desmontagem/saída. Esperas pendentes são canceladas ao sair da lista. Resultados antigos são substituídos por um status durante a consulta. A API, suas regras de correspondência e a autorização permanecem as mesmas.

Para publicar sem repetir a importação, o operador ganhou `--atualizar-portal` e o PowerShell `-AtualizarPortal`. O modo exige o marcador real e a carga concluída, reutiliza o preparo privado e publica somente EQUIPE. Não aplica migrations nem executa a carga ou SQL de escrita. Preserva a versão anterior no histórico privado e mantém o resultado da importação original. Não solicita o ZIP novamente; utiliza o lote já extraído.

Mudança de interface N2-C2. Sem alteração de modelo ou de política de acesso. Validação: frontend 99/99; operador 5/5, incluindo simulação do fluxo completo que publica só EQUIPE com consultas SELECT/PRAGMA e recusa conversão pendente; Chromium + D1 local com paginação, digitação agrupada, foco/cursor, limpeza, vínculo e respostas fora de ordem. A jornada de cadastro/acessos e o ensaio de TRT continuam aprovados; 4 recortes de acessibilidade da matriz sem violações.

A base real já publicada permanece. A publicação da melhoria ainda será feita pelo PC autenticado. Branch própria sobre o PR #42, sem merge. Não executar novamente a importação para instalar esta mudança.
