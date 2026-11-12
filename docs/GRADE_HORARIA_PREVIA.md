# Grade Horária web — prévia V1.7

**Estado:** demonstração interativa com dados integralmente fictícios. Não corresponde à grade acadêmica publicada.

## Fontes do legado
- `Sistemas_IPUSP_GoogleScript/sistemas/grade-horaria-visual/src/Codigo.gs` (v2.1).
- `Sistemas_IPUSP_GoogleScript/sistemas/grade-horaria-visual/src/GradeGrid.html`.
- `Sistemas_IPUSP_GoogleScript/docs/sistemas/grade-horaria-visual/README.md` e `MANUAL_OPERACAO.md`.

## Contrato observado
A consulta atual lê `GRADE_HORARIA_PREENCHIMENTO` e `INDEX_GRADE_HORARIA_VERSOES_ANTERIORES` via `ID_INDEX`. O backend exclui ofertas diferentes de SIM, modalidade Prática, semestre ideal fora de 1–10, dia fora de segunda–sexta e horários inválidos. Retorna código, nome, tipo, docentes, semestre, créditos-aula, dia, início, fim, sala e aba.

O quadro original utiliza 08:00–12:00 e 13:30–18:00, cores Obrigatória/Eletiva/Livre, tratamento de sobreposição, ficha da disciplina e exportação em PDF. Preparação, edição das secretarias, validação e auditoria pertencem a outros sistemas. A documentação de v2.1 não comprova que essa versão já foi implantada no `/exec`.

## Implementação da prévia
- `#/aluno/grade-aluno` no Portal do Aluno, em **Consultas acadêmicas**.
- `#/servidor/grade` no Portal dos Servidores, preservando a rota anterior.
- `src/modules/grade-preview.js`: dados e renderização, sem chamadas de rede ou banco.
- `src/design/grade-preview.css`: estilos isolados usando tema GRADIP.
- Cenários fictícios de 2027/1 e 2026/2, com códigos `*-DEMO-*`, docentes inventados e salas ilustrativas.
- Semestres ideais: paridade do período (1/3/5/7/9 ou 2/4/6/8/10) mais semestres extras presentes, segundo a documentação do legado.
- Filtros por semestre ideal, natureza e dia.
- Modos **Semana** (colunas, horário, blocos proporcionais e cartões lado a lado em sobreposições) e **Agenda** (lista por dia). Em celular a Agenda é o modo inicial.
- Botão de cada disciplina abre ficha demonstrativa de código, tipo, semestre, créditos, departamento, dia, horário, docente e sala.
- Sem edição, PDF, importação, geração de relatórios ou consulta real ao Google Sheets.

## Próxima etapa e limites
- Arquitetura de banco ainda está sendo estudada pelo Claude. Não antecipar tabelas, APIs ou regras para os futuros módulos de planejamento.
- O editor web das secretarias exigirá contratos separados para ofertas, horários, docentes, salas, conflitos, versões, aprovações e histórico.
- Antes de produção, decidir se alterações das secretarias entram imediatamente na grade pública ou se dependerão de publicação aprovada; não presumir que o contrato da aplicação atual já exige uma dessas alternativas.
- Preservar consulta de grades anteriores e exportação PDF ao implementar o backend.
- Não modificar nem republicar os Apps Scripts.

## Validações
- Testar `npm run build` e `npm run build:servidores`.
- Confirmar navegação e menu do aluno e do servidor.
- Abrir disciplina e conferir detalhe.
- Testar filtros por semestre, natureza e dia.
- Testar modos Semana/Agenda, mobile, teclado e tema escuro.
- Deploy Cloudflare **não realizado automaticamente**.

## V1.8 — Abas de semestre e mapa de concentração (12/11/2026)

Fonte técnica: `sistemas/estrutura-curricular/src/PainelAuditoria.html`, panorama implementado na versão 1.11.3 do código documentado. A função `mapaSemana` agrupa aulas por dia × hora, conta a presença de cada disciplina no intervalo e oferece detalhes da célula escolhida. **Essa concentração não constitui, por si só, conflito acadêmico.** O código legado também calcula ritmo de edições, progresso por departamento e disciplinas sem movimento, mas a prévia não simula esses indicadores porque exigiriam eventos e campos de andamento que ainda não existem nos dados demonstrativos.

Alterações na demonstração:
- Seleção do **semestre ideal** deixou de ser dropdown e virou barra de abas/botões: Todos, 1º/3º/5º/7º/9º (ou pares), incluindo semestres extras que tenham disciplinas. Comportamento segue a lógica da Grade Horária Visual original.
- O **semestre de referência** (ano/período, por exemplo 2027/1 e 2026/2) permanece em seletor próprio, por representar outra dimensão e poder envolver histórico longo.
- Terceira visualização **Mapa de calor**, além de Semana e Agenda.
- A concentração considera disciplinas que cruzam o intervalo horário, agrupadas por dia e hora, respeitando os filtros ativos de semestre ideal, natureza e dia. Cada célula interativa abre uma relação das disciplinas naquele intervalo.
- Azul com quatro intensidades relativas ao pico de concentração **do filtro atual**, nunca escala absoluta comparável entre grades; áreas vazias são neutras.
- Gráfico complementar de quantidade de disciplinas por dia e indicação do horário de maior concentração.
- Nenhuma informação do histórico de auditoria (edições, responsáveis, justificativas) foi inventada.
- Dados fictícios, sem D1, Sheets, gatilhos, edições, PDF ou operações reais.
