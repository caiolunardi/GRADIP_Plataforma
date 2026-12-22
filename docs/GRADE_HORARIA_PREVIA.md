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
- `src/design/grade-preview.css`: ficha da disciplina e mapa de calor.
- `src/design/grade-tela.css`: tela cheia, quadro, agenda e cards (rodada 201).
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

## V1.9 — Snapshot de 2027/1 e refinamento visual (12/11/2026)

### Origem e seleção

O responsável forneceu uma planilha XLSX chamada `Grade Horária - 1º semestre de 2027 (1).xlsx`. A prévia utiliza **somente os campos acadêmicos**: código (C), nome (D), natureza (E), semestre ideal (I), créditos-aula (J), dia da semana (K), início (L), fim (M), docente(s) (H), sala (S) e nome da aba/departamento. As abas incluídas são **PSA, PSC, PSE, PST, Outras Unidades e Interdepartamentais**.

A aba **Outros Cursos** foi excluída integralmente por instrução do responsável, assim como as abas auxiliares **Informações** e **DataBase**.

Critérios de seleção: `Será oferecida=SIM` (coluna G); modalidade diferente de Prática; dia válido de segunda a sexta; horário inicial/final legível e válido; semestre ideal numérico de 1 a 10; tipo Obrigatória, Eletiva ou Livre.

**Resultado selecionado:** 52 disciplinas: 29 Obrigatórias, 9 Eletivas e 14 Livres, distribuídas em PSA (11), PSC (12), PSE (7), PST (13), Outras Unidades (6) e Interdepartamentais (3). Foram descartadas 33 linhas com oferta não confirmada/não oferecida e 3 com horário incompleto, além das linhas não acadêmicas. A seleção não equivale à afirmação de que um curso inteiro está ou não sendo ofertado.

Não são publicados: observações administrativas, vagas, dados de cadastro, e-mails, históricos de edição, campos de auditoria, tabelas auxiliares nas colunas U+ ou campos adicionais. Em particular, **o docente da coluna U não é automaticamente atribuído à disciplina da mesma linha**; essa coluna pertence a um controle auxiliar. O valor de docente vem exclusivamente da coluna H. Salas vêm somente da coluna S, que está vazia nos 52 registros selecionados: na ficha aparece **Não informada na planilha**, sem inventar sala.

### Implementação

- `src/modules/grade-2027-1-snapshot.js`: fotografia estática e limitada dos campos selecionados, sem uso do Google Sheets ou D1 no navegador.
- `src/modules/grade-preview.js`: cenário `2027/1` substituído pelo snapshot da planilha; `2026/2` continua um cenário **inteiramente fictício**, claramente identificado.
- A navegação por semestres ideais em abas e os modos Semana, Agenda e Mapa de calor continuam. Dados adicionais no cabeçalho/avisos identificam `2027/1` como **prévia não oficial**, sujeita a revisão e sem atualização automática.
- `src/design/grade-preview.css`: cards com fundo e borda temáticos — Obrigatória verde, Eletiva azul, Livre rosa — e interações de foco, hover, clique, microelevação e glow. Modal de ficha com faixa temática, badge, bloco hero de horário, cartões de informações e abertura animada, respeitando `prefers-reduced-motion`.
- `src/pages/render.js`: cabeçalho distingue o snapshot de 2027/1 dos demais módulos com dados fictícios; ajuda atualizada.
- Nenhuma alteração nas planilhas de origem, nos sistemas Apps Script, no banco, na autenticação ou na publicação de Workers.

### Segurança, limitações e homologação

Esta é uma **prévia visual em site beta público**, não uma grade horária oficialmente aprovada ou vinculada à produção. As informações acadêmicas de 2027/1 são uma fotografia limitada do arquivo fornecido. Podem estar incompletas ou sofrer alterações. Não usar para matrícula, atendimento ou planejamento administrativo real.

Antes de qualquer produção: auditar seleção e regras contra a versão efetivamente implantada do sistema de Grade Horária; definir autorização de divulgação institucional; homologar leitura dos dados; decidir contrato de grade publicada/rascunho e integração com banco; executar testes browser desktop/mobile, acessibilidade e regressão; validar os dois builds Vite.

Documentação de continuidade em `Contexto/rodadas/2026-11-12-010-grade-snapshot-cards-modais.md`.
