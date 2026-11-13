# Grade Horária — fluxo colaborativo departamental (protótipo V2.0)

**Estado:** apenas prévia visual interativa (teaser). **Não implementa autenticação, persistência, envio de dados, ratificação real ou lançamento no Júpiter.** Todas as pessoas, turmas, estados, prazos e contagens usados no fluxo são fictícios ou ilustrativos.

## Motivação e escopo
Hoje a secretaria distribui cópias da planilha por departamento, docentes preenchem e a secretaria transfere os dados para a planilha consolidada do Serviço de Graduação. A proposta futura reduz transcrições, permite autoria docente, revisão departamental e consolidação institucional, mantendo o lançamento no Júpiter sob responsabilidade administrativa competente.

A modelagem apresentada aqui **não constitui regra de negócio aprovada**. É uma hipótese de UX para discutir na Congregação e posteriormente auditar com os sistemas e regulamentos reais.

## Quatro telas navegáveis no Portal dos Servidores
| Rota | Papel simulado | Conteúdo |
|---|---|---|
| `#/servidor/fluxo-grade` | Secretaria departamental | Disciplinas, indicadores, tabela de preenchimento, fluxo e prévia semanal |
| `#/servidor/fluxo-grade-docente` | Docente | Disciplinas atribuídas, ficha de horários/docentes/vagas e botões de rascunho/envio simulado |
| `#/servidor/fluxo-grade-revisao` | Secretaria/ratificação | Lista de propostas, ficha, checklist e solicitação de ajustes/conferência simuladas |
| `#/servidor/fluxo-grade-consolidacao` | Serviço de Graduação | Recebimento departamental, quadro consolidado, mapa de concentração e prontidão para Júpiter |

A navegação entre papéis é livre **somente para demonstrar o fluxo**. Não existe qualquer autorização por função no protótipo.

## Estado e interação
- Os exemplos ficam definidos em `src/modules/grade-workflow-preview.js`; estilos isolados em `src/design/grade-workflow-preview.css`.
- `makeGradeFlowState()` inicia um estado **somente em memória** do navegador, compartilhado entre as quatro telas.
- É possível escolher disciplina/turma, alternar entre teóricas e práticas, pesquisar, preencher formulário, simular rascunho/envio, solicitar ajustes, marcar conferida, escolher departamento e simular prontidão para lançamento.
- Os botões não fazem operações de rede, não armazenam dados em localStorage, não alteram banco/planilhas, não geram documentos e não enviam e-mails. Recarregar a página reinicia o estado.
- As mensagens informam explicitamente que a ação foi simulada.
- Não há botão de ratificação oficial no protótipo: **conferência** e **ratificação formal** são atos diferentes, e a definição da autoridade competente depende de confirmação administrativa.

## Regras de UX para avaliação
- O docente preenche apenas campos sob sua responsabilidade; código, nome, semestre ideal, natureza e créditos são mostrados como dados curriculares não editáveis.
- Na produção, permissões devem combinar usuário, vínculo, atribuição por disciplina/turma e competência para conferir ou ratificar. A navegação visível não substitui autorização no backend.
- O departamento visualiza apenas o seu escopo; Graduação tem panorama consolidado.
- Disciplinas interdepartamentais e participações de docentes de outros departamentos exigem fluxo específico.
- Cada etapa deverá gerar versão e histórico de aprovação para impedir alteração silenciosa depois da ratificação.
- A grade em edição não é a grade publicada aos alunos.
- O mapa de concentração conta disciplinas simultâneas, não conflitos ou circulação real de pessoas.
- O lançamento no Júpiter permanece manual até eventual decisão e autorização de integração institucional.

## Pendências para fase funcional
1. Revisar o desenho com a arquitetura de dados proposta pelo Claude e identificar lacunas de entidade/estado/atribuição.
2. Definir quem oficialmente ratifica cada proposta e se há deliberação em reunião, assinatura ou registro documental.
3. Levantar contratos reais das turmas práticas, colaboradores, docentes responsáveis, vagas e campos de sala.
4. Homologar validações e regras de conflito com as operações do Apps Script.
5. Definir regras de múltiplas ofertas, atribuições cruzadas, devolução, retificação e versão pós-submissão.
6. Projetar autenticação Google, autorização do backend, transações e trilha de auditoria.
7. Fazer testes desktop/celular e revisão de acessibilidade antes da apresentação e da fase funcional.
8. Não associar os números e dados ilustrativos destes protótipos à planilha real de 2027/1.

## Limites
Trabalho restrito ao frontend compartilhado do Portal dos Servidores. Nada foi alterado nos sistemas legados, Portal do Aluno, Cloudflare, D1, Júpiter, APIs ou nos arquivos `docs/banco/`. Deploy manual pendente.
