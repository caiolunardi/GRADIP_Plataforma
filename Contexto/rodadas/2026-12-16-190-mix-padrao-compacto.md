# Rodada 190 — Matrícula dos Intercambistas no padrão compacto (16/12/2026)

Etapa 1 da revisão de UX, terceira parte, depois do TT (rodada 188) e de Exclusão e Parcial (rodada 189). O responsável aprovou o modelo da HAB em 16/12/2026, às 10h53, e pediu o mesmo em todos os gerenciadores. Às 14h43 pediu também os filtros com o rótulo ao lado da caixa "em todos os gerenciadores, onde for pertinente". Colação, BUSP e a Central como entrada única vêm depois.

## Regras preservadas

- A decisão continua por disciplina (Incluir/Não incluir ou Excluir/Não excluir), com motivo obrigatório quando não atendida.
- A última decisão conclui o pedido; o Salvar pode decidir só parte das disciplinas.
- O e-mail com o resultado continua saindo no mesmo batch da decisão, com as disciplinas decididas naquele Salvar, como no legado.

Novidade, pela decisão do responsável para a HAB (16/12/2026, 08h16): a caixa **Avisar o aluno por e-mail / Email the student**, marcada por padrão. Desmarcada, a decisão é gravada sem e-mail.

## O que muda na tela

- **A fila vira cartões clicáveis.** Cada cartão mostra nome, nº USP, disciplinas com turma, data do pedido, situação e e-mail.
- **"Fila / Queue" vira um seletor com o rótulo ao lado** (Inclusões pendentes, Exclusões pendentes, Concluídos), no lugar dos três botões. Em Concluídos aparece também "Buscar / Search", ao lado do seletor.
- **O pedido abre na janela sobreposta** arrastável, com os dados em "rótulo: valor" (Pedido, E-mail, Recebido em, Identificação, Observações). O Protocolo sai da ficha; continua gravado e no e-mail.
- **O bloco Atendimento** lista as disciplinas pendentes com as duas opções excludentes, motivo quando "Não incluir", "Desmarcar", a caixa de aviso e um **Salvar** no rodapé, ao lado de **Fechar**.
- Sem "Abrir em janela separada" nesta rodada (o gerenciador MIX ainda não tem rota própria de janela).
- Os estilos de `compacto.css` passam a valer também para `[data-mix-host]`, o que deixa o formulário do aluno um pouco mais curto (1.588 → 1.466 px a 1440 px). Campos, textos e regras do formulário são os mesmos.

Alturas a 1440 px: fila 1.145 → 944 px; pedido aberto 1.482 → 944 px (a janela fica sobre a fila, em vez de abrir no fim da página).

## Servidor (sem migration)

- `MIX.DECISOES.SALVAR` aceita `avisar` (booleano, opcional). Sem ele ou com `true`, o comportamento é o de antes. Com `false`, grava decisões e conclusão sem a mensagem `AVISO`.

## Código

- `src/modules/intercambio.js`: fila em cartões (`renderCartoesPedidos`), ficha com `renderFichaModal`, radios por disciplina, motivo, "Desmarcar", aviso e Salvar; o fechar devolve o foco ao cartão.
- `src/design/compacto.css`: `[data-mix-host]` nas listas `:is(...)` e estilo de cartão estático (Concluídos).
- `worker/banco/modulos/mix.mjs`: campo `avisar`.

## Verificação

- `tests/banco/p4_mix.test.mjs`: teste novo, "Avisar o aluno por e-mail" desmarcado grava a decisão sem e-mail.
- `tests/frontend/intercambio.test.mjs`: teste novo do gerenciador compacto (cartões, ficha, radios, aviso, Salvar).
- `tests/intercambio/browser.test.mjs`: fluxo atualizado (cartão → janela → Incluir → Salvar → Fechar).
- Resultados no contêiner: `npm run verificar -- --sem-navegador` tudo OK (dados, frontend 238, banco 446, serviços 87, laboratório 62); `p4_mix` e `piloto_mix` 6/6; `tests/intercambio/browser.test.mjs` 1/1.

Prints antes/depois em `/mnt/project-files/ux-revisao/depois-mix/` (fora do repositório).

Sem migration. Adaptador Apps Script sem mudança.
