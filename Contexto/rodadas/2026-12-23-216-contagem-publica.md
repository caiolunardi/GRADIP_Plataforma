# Rodada 216 — Contagem de créditos sem login (23/12/2026)

Pedido do responsável: às vezes o aluno quer algo rápido. A contagem passa a abrir para qualquer pessoa, com os currículos cadastrados numa lista (RC-R13).

## O que mudou

- `GET /api/catalogo/regras`, só no portal do aluno: conjuntos ATIVO, sem observação interna. Recusa outro método, pergunta com dados e outra origem. Não grava nada.
- `src/modules/contagem-creditos.js`: sem login. Uma lista com um item por currículo ativo; conjunto novo ativado aparece sozinho. "Contar também outra habilitação" abre a segunda lista, sem repetir a habilitação já escolhida.
- `RC.CONTAGEM.CONSULTAR` não muda: a GRADIP Bridge continua usando, com conta institucional.

## Verificação

Banco (`p4_rc`), telas (`regras-curriculares`, `contagem-browser`) e o percurso completo com o Worker (`regras.browser`): a equipe ativa um conjunto e a página, sem sessão, conta com ele. O percurso pegou um defeito que só apareceria publicado: a troca de endereço de `acesso.js` só entende texto, e a tela passava um objeto `URL`.

**Não testado:** celular de verdade.

## Publicação

Portal (`publicar.ps1`). Sem migration, sem mudança no adaptador e sem pacote novo da extensão.
