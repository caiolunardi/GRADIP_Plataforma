# Rodada 221 — Colação por semestre e etapas, e selo do Psicólogo nos cards (24/12/2026)

O responsável achou a tela de colação confusa e pediu a organização do sistema antigo, além do selo Ψ nos cards em qualquer parte do sistema.

## O que mudou

- **Entrada:** escolha da colação em cards por semestre, com "Adicionar nova colação" e busca de um aluno em todas elas.
- **Dentro da colação:** quatro etapas em abas com contagem, busca enquanto digita, filtro de antecipada e, nas etapas 3 e 4, selecionar todos.
- **Pedidos do formulário** no início da etapa 1, com a identificação decidida na própria janela.
- **Ficha e pedido na janela arrastável**, com situações por extenso no lugar dos códigos.
- **Selo Ψ** (`selo_psi`) em Diplomas, Pessoas, TT, TP, Exclusão, Habilitações e BUSP da Graduação.

Regras de conferência, documentos e e-mails não mudaram. Detalhes em `docs/formularios/COLACAO_DIPLOMAS.md`.

## Verificação

Testes de banco, frontend e navegador da colação atualizados; `tests/banco/p4_dip_colacoes.test.mjs` é novo. Conferido em imagem com dados fictícios, nos dois temas e em 390 px. **Não testado:** com os dados reais.

## Publicação

Só portal (`publicar.ps1`). Sem migration, sem mudança no adaptador e sem pacote novo da extensão.
