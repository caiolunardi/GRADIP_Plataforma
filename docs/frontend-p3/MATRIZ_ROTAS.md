# P3 — Matriz de 20 rotas da plataforma (inspeção de código)

**Critério:** inventário de fontes do catálogo em main com revisão P3; a tabela é verificação de implementação **em código**, não teste de UI em navegador. Os públicos fixos somam 7 rotas Aluno + 12 Servidores; o laboratório tem 1 rota inicial.

| Público | Rota do catálogo | Tipo | Diagnóstico P3 e ação |
|---|---|---|---|
| Laboratório | inicio | home | Separação dos públicos já existe; sem modificação, validar percurso P4 |
| Aluno | painel-solicitacoes | requests | Catálogo de 5 formulários e consulta; sem alteração, ações permanecem demo |
| Aluno | abertura-form | form | Sem alteração; depender de validação/dirty guard P2 e teste de zoom |
| Aluno | exclusao-form | form | Sem alteração; campos repetíveis da P2; validar foco e remoção |
| Aluno | trancamento-parcial | form | Sem alteração; repetir validação de campos requeridos |
| Aluno | trancamento-total | form | Sem alteração; mensagem de simulação permanece |
| Aluno | colacao-form | form | Sem alteração; uploads não armazenam nada; verificar idioma/labels |
| Aluno | grade-aluno | timetable | Corrigida hierarquia de título, texto completo em Agenda, viewport e fonte do chip |
| Servidores | painel-servidores | servers | Busca por gerenciadores/descrição agora filtra 7 tiles reais no escopo e anuncia vazio |
| Servidores | pessoas | people | Busca por nome/número/vínculo, faceta exata e 5 linhas visíveis; nome de ficha distinguível |
| Servidores | gerenciador-habilitacoes | manager | Busca efetiva por protocolo/nome/tipo; contador/vazio; abas P2 preservadas |
| Servidores | gerenciador-trancamento | manager | Mesmo contrato de filtro; sem linha inventada na aba Concluídos; DEMO-005 é fixture estática preexistente |
| Servidores | diplomas | diplomas | Abas P2 mantidas, funcionalidade de documentos não portada; sem mudanças |
| Servidores | estrutura | curriculum | Busca de código/nome e natureza funcional; filtro de habilitação sem dados removido; sem link para a mesma tela em Currículos |
| Servidores | grade | timetable | Texto "Horários por dia e semestre" evita insinuar ser grade pessoal do servidor; CSS/viewport/fonte |
| Servidores | auditoria | audit-preview | h2 de contexto não duplica título do shell; filtros internos existentes preservados; ícone explícito |
| Servidores | fluxo-grade | grade-workflow | h2 contextual; busca de disciplinas com contador e vazio, sem mexer na regra de seleção |
| Servidores | fluxo-grade-docente | grade-workflow | h2 contextual; formulário/validações P2 mantidos, não é envio real |
| Servidores | fluxo-grade-revisao | grade-workflow | h2 contextual, funções demo inalteradas |
| Servidores | fluxo-grade-consolidacao | grade-workflow | h2 contextual, funções demo inalteradas |

## Auditoria transversal

- **Navegação:** 20 rotas do catálogo continuam renderizando em ensaio isolado; desconhecida retorna canônico com aviso sem expor parte não confiável.
- **Busca:** 4 tipos de página com filtros compartilhados por escopo + pesquisa especializada da secretaria; nenhuma busca chama backend.
- **Conteúdo:** nenhuma ação administrativa da prévia foi transformada em gravação real.
- **Responsividade:** visão Agenda deixa de aplicar ellipsis ao código/departamento; visão semanal permanece fixa para não sobrepor aulas. O modal conserva título completo.
- **Acessibilidade:** a semântica de Dialog/Tabs/Form/Toast P2 não foi reescrita, exigindo regressão dinâmica na P4.
- **Privacidade:** nenhum campo da Grade 2027/1 ou nome de docente foi reescrito/copied para documentação; consulta segue não oficial.
