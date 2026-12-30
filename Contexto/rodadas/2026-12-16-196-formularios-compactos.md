# Rodada 196 — Etapa 2: padrão compacto em todos os formulários do aluno (16/12/2026)

O responsável aprovou os prints do piloto do TT (rodada 195) em 16/12/2026, às 18h03: "Gostei, aprovo os prints". Esta rodada leva o mesmo padrão aos demais formulários e ao Meus pedidos. Muda só a apresentação: textos, campos, validações, declarações e operações ficam iguais.

## O que muda

- **Habilitação, Exclusão e Trancamento parcial.** Usam a mesma estrutura do TT e recebem o mesmo bloco de CSS, agora com escopo `:is(#trt-form,#hab-form,#exc-form,#trp-form)`:
  - moldura única com a faixa à esquerda e seções separadas por linha;
  - identificação em rótulo: valor;
  - "Meus pedidos deste serviço" numa linha, com classe `trt-meus`;
  - respostas Sim/Não e as escolhas de curso lado a lado;
  - caixas numéricas curtas;
  - linhas de disciplina (`trp-linha`, `exc-linha`) mais leves, com Código e Turma curtos.
- **Colação de grau.** Mesma moldura, com as seções separadas por linha em vez de quadros. Também ficam lado a lado Sim/Não e as habilitações, e as caixas de Nº USP, ano, celular e RG ficam curtas. O CSS tem escopo `[data-colacao-host] #colacao-form`.
- **Add & Drop dos intercambistas** (`src/modules/intercambio.js`):
  - mesma moldura;
  - nome e Nº USP na mesma linha;
  - Tipo com os dois botões de opção lado a lado (antes, os botões ficavam grandes e desalinhados);
  - linhas de disciplina curtas;
  - Enviar como botão principal à esquerda.
- **2ª via do BUSP do aluno.** Faixa à esquerda nos quadros do pedido, Nome, Número USP e E-mail numa linha, campos curtos. Com o caso "Roubo/Furto" escolhido: 1.235 → 1.134 px a 1440.
- **Meus pedidos** (`src/modules/meus-pedidos.js`):
  - os pedidos viram cards clicáveis inteiros, com a faixa (preferência do responsável de 16/12);
  - o card tem o nome acessível "Ver pedido: <serviço>…";
  - o filtro de situação fica com o rótulo ao lado da caixa;
  - Meus documentos fica mais compacto.
- Os testes de navegador que clicavam em "Ver pedido" agora procuram o card (`/^Ver pedido:/`).

## Medidas (altura da página no computador e no celular)

| Tela | 1440 antes → depois | 390 antes → depois |
| --- | --- | --- |
| Trancamento total | 1.778 → 1.390 | 2.629 → 2.099 |
| Abertura de habilitação | 2.481 → 1.818 | 3.727 → 2.932 |
| Exclusão de disciplinas | 2.595 → 1.892 | 3.363 → 2.667 |
| Trancamento parcial | 2.918 → 2.318 | 4.128 → 3.446 |
| Colação de grau | 2.389 → 2.101 | 3.135 → 2.766 |
| Add & Drop | 1.466 → 1.174 | 1.845 → 1.682 |
| Meus pedidos | 1.257 → 1.007 | 1.782 → 1.565 |
| 2ª via do BUSP (Roubo/Furto) | 1.235 → 1.134 | — |

## Verificação

`npm run verificar` (dados, frontend, banco, serviços, laboratório, navegador) sem falhas; P4 524/524 (211 telas do aluno + 313 demais).

Prints em `/mnt/project-files/ux-revisao/formularios-todos/`. Sem migration. Adaptador Apps Script sem mudança.
