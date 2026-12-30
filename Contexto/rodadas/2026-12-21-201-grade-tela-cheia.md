# Rodada 201 — Grade horária em tela cheia (21/12/2026)

Pedido do responsável em 21/12/2026: a grade do portal é bonita, mas ficava escondida; ela deve ser a protagonista, como no app antigo, com volta fácil ao portal.

## Decisões do responsável

- Tela cheia, com barra fina no topo e "← Voltar ao portal": aprovada pelos prints (23h45).
- Cards em cor sólida, como no legado: recusados (23h38). Ficam os cards em degradê do portal, ampliados.
- Ficha da disciplina: sem mudança.
- Nos cards: rolagem com o rolinho quando o texto não cabe, e o brilho do menu lateral na cor de cada card (23h45).

## O que mudou

Vale para `#/aluno/grade-aluno` e `#/servidor/grade` (o card "Alunos" da Grade horária).

- **Moldura:** menu lateral, cabeçalho, título e rodapé do portal ficam ocultos na grade. A entrada e a saída funcionam pelo menu, pelo endereço e pelo botão voltar do navegador. O servidor volta à página da Grade horária; o aluno, ao painel.
- **Barra e rodapé:** semestre, dia e modo numa linha só; legenda, natureza, contagem e o aviso de prévia não oficial embaixo.
- **Quadro:** ocupa a altura da janela. Com aulas simultâneas, o dia alarga; em "Todos", o quadro rola para o lado.
- **Cards:** com o mouse em cima ou foco do teclado, o nome aparece inteiro e o card rola. Na ponta do texto, o rolinho volta a rolar a grade.
- **Brilho:** mesmos tempos e movimento da rodada 198, em verde, azul ou rosa. Sem animação para movimento reduzido.
- **Esc** volta ao portal; com a ficha aberta, só fecha a ficha.
- **Último semestre:** guardado só no navegador (`gradip-grade-semestre`).

Saiu da tela do servidor o quadro "Planejamento e publicação — próxima etapa", que descrevia o fluxo antes de ele existir (B11). O CSS da grade antiga sem uso foi removido.

## Fora desta rodada

Os dados continuam os da prévia da planilha 2027/1. Exportar PDF e consultar grades anteriores, que existem no legado, seguem pendentes.

## Verificação

- `npm test`: 246/246, com quatro testes novos em `tests/frontend/grade-tela.test.mjs`.
- P4 completo (525): 517 passaram; 8 falharam porque o teste procurava o aviso "não oficial" no cabeçalho, agora oculto na grade. O teste passou a exigir o aviso no rodapé da grade, e as 28 combinações da grade foram repetidas: 28/28.
- Jornada nova P4-F07: rolinho no card, Esc, entrada pelo menu, botão voltar e último semestre.
- Em 1366×768, nenhum card corta texto fora das reticências, em todos os semestres.
- `laboratorio/pessoas-reais/browser.test.mjs`: verde, depois de trocar o seletor da tela antiga, apontado pela CI.
- Não rodados localmente: banco, serviços e demais jornadas (ficam com a CI). O rolinho só foi testado no Chromium.

Não há migration, e o adaptador não muda. **Candidata para revisão; nada publicado.**
