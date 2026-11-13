# L — Backlog de remediação por gravidade, alcance e dependência

**Apenas planejamento.** Nenhum item autoriza alteração de `src`, nem entrada de dados reais, nem decisão de framework. Ordenação: impacto em usuário e risco + reutilização, não contagem artificial de arquivos.

| Prioridade | IDs | Problema comum | Cobertura estimada de consumidores | Dependência/critério de aceite |
|---|---|---|---|---|
| P0 — antes de qualquer backend real | GUX-011 | escape e validação por contexto dos IDs do workflow | secretaria/docente/revisão; futuros consumidores de API | testes negativos de DOM/atributo e origem de ID; sink não explorável com payload |
| P1 — acesso essencial | GUX-001 | diálogo acessível e inert/focus trap | Pessoas, Grade, Ajuda e ações simuladas | teclado Tab/Shift+Tab/Escape e retorno de foco |
| P1 — acesso essencial | GUX-002 | abas APG ou semântica nativa correta | 4 páginas gerenciais | arrows/Home/End, panel associado e foco |
| P1 — acesso essencial | GUX-003, GUX-004 | foco/estado após rota e repaint | todos portais, Grade, Auditoria, abas | foco nunca perde contexto, conteúdo anunciado e campos preservados |
| P1 — preparação de formulário | GUX-005, GUX-014 | required/erros associados por campo | 5 formulários, ficha docente | casos inválidos visíveis e acessíveis, sem falsa persistência |
| P2 — qualidade de interação | GUX-006 | alterações não salvas da ficha | 1 rota docente | aviso/descarte ou draft em memória |
| P2 — integridade semântica | GUX-008, GUX-009, GUX-010, GUX-016 | estados vazios e registros inexistentes | 2 gerenciadores, Pessoas, Secretaria | sem registro fantasma, sem fallback errado, zero resultado comunicado |
| P2 — escalabilidade de produto | GUX-007 | contratos de primitives, escape e testes | dezenas de consumidores lógicos | ficha para C-01/08/10/14/18/19/20/21 e suites |
| P2 — validação antes de escolher stack | GUX-012, GUX-013 | re-render/bundle sem métricas | central Auditoria e dois builds | performance medida e orçamento por público; sem refatoração por hipótese |
| P3 — consistência | GUX-015 | seletor de tema entre abas | shell ambos públicos | browser storage event/cross-tab em mesma origem |
| P3 — conforto | GUX-017 | redução de movimento no scroll por JS | 5 formulários | reduz movimento e preserva foco |

## Sequência recomendada para autorização futura (não executar nesta rodada)

1. Reproduzir em browser e medir contra a baseline, sem dados reais; classificar definitivamente os `PROVÁVEL`.
2. Elaborar contratos de Shell/Dialog/Tabs/Campo/EstadoVazio com WAI-ARIA APG e LUX, incluindo rollback.
3. Resolver pontos compartilhados primeiro e testar regressões em todas as rotas consumidoras.
4. Introduzir estados de erro, vazio e loading sem antecipar a semântica de confirmação do backend.
5. Só depois de métricas, decidir atualização parcial/código dinâmico/biblioteca leve.
6. Antes de autenticação e dados reais: autorização server, validação de negócio, sanitização de logs, aprovação institucional e trilha de auditoria são projetos separados.

## Verificação de eficácia

Um backlog só diminui quando cada item tem: PR de correção isolado, critérios de aceitação, evidência browser (quando interativo), testes negativos, SHA, ambiente e aceite. **Não** dar baixa com screenshot bonito ou apenas build verde.
