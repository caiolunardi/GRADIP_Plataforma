# Central de Auditoria — prévia GRADIP (Etapa 1)

**Estado:** apenas interface ilustrativa, sem coleta, banco, identidade validada, auditoria ou API. Data: 12/11/2026.

## Referências verificadas no Apps Script
- docs/auditoria/README.md e MODELO.md: núcleo compartilhado, eventos catalogados, antes/depois, sessões, navegação, hashes, consolidação, níveis de criticidade e falhas parciais conhecidas.
- sistemas/estrutura-curricular/src/AuditoriaGrade.gs: edição por célula e por semestre, campo, aba, disciplina, anterior/novo, evento ID e abertura da planilha. Edições múltiplas não têm oldValue confiável; identidade pode não ser revelada pelo Google.
- sistemas/estrutura-curricular/src/AuditoriaPainel.gs e PainelAuditoria.html: panorama, filtros, histórico e movimento por pessoas.
- docs/sistemas/abertura-habilitacoes/AUDITORIA.md: Gerenciador de Habilitações também usa núcleo comum; anota alteração e leitura. Falha após alteração em outra planilha não é atômica.

## Entrega visual
- Rota no Portal dos Servidores: #/servidor/auditoria, sem equivalente no Portal do Aluno.
- Alternar atividades de alunos e gerenciadores; pesquisar; filtrar módulo, ator e tipo; abrir detalhe; antes e depois não sensível; panorama por módulo.
- Todos os 14 eventos são sintéticos; datas, nomes e identificadores inventados. Os resultados não representam atividades reais.
- Verificação de integridade, autenticação e persistência são explicitamente marcadas como ausentes.
- Nenhuma captura de navegação ou conteúdo de formulários. Não registra ou envia dados.

## Contrato futuro a validar
- Operação imutável identificada por código e versão; ID de evento; instante do servidor; ator autenticado; perfil autorizado; módulo/registro; resultado e correlação.
- Alterações de negócio e auditoria no mesmo batch/transação, rejeitando escrita se falhar a auditoria; leituras e páginas não bloqueadas por falha de telemetria.
- Política N0-N4, acesso à auditoria pelo backend e direito de consulta limitado por finalidade; não coletar justificativas, dados civis, arquivos, tokens ou termos de busca que revelem dados pessoais sem base e minimização aprovadas.
- Não inventar retenção: A VALIDAR INSTITUCIONALMENTE. Diferenciar histórico do pedido e auditoria.
- Reconciliar desenho com contratos aud_/ace_/sol_/doc_ da proposta do Claude após auditoria e aprovação.

## Etapas sugeridas
1. **Realizada:** interface de exemplo com filtros, linha do tempo e panoramas.
2. Detalhe por registro/processo, correlação entre eventos e filtros de tempo.
3. Backend, RBAC, persistência atômica, testes negativos, integridade e homologação.
4. Exportações controladas, indicadores e relatórios institucionais.

Sem deploy, sem alteração de Apps Script e sem modificação da branch de arquitetura do Claude.
