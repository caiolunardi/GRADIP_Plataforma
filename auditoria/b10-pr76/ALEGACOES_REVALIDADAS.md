# Alegações revalidadas

As contagens não foram somadas. “Confirmada” significa que esta auditoria rodou o comando e obteve o mesmo número. “Não reexecutada” significa que o relatório do executor ficou sem prova nova.

| Alegação | Declarado | Observado aqui | Situação |
| --- | --- | --- | --- |
| Banco completo | 371/371 | não reexecutado | Não reexecutada |
| B10 direcionado | 40/40 | 40/40, saída 0 | Confirmada |
| Interface | 189/189 | 189/189, saída 0 | Confirmada |
| B7 direcionado | 103/103 | 103/103, saída 0 | Confirmada |
| Auditoria original da B7 | 14/14 | 14/14, saída 0 | Confirmada |
| Operador, publicação, login e disciplinas | 36/36 | não reexecutado | Não reexecutada |
| Chromium B10 | 2/2 | não reexecutado | Não reexecutada |
| Chromium Colação/Diplomas | 2/2 | não reexecutado | Não reexecutada |
| Comparações com o legado | 14 idênticas | o comando documentado sai 1, antes de comparar; com a trava de hash removida só na auditoria, 14 idênticas | Não confirmada como comando; o comportamento desses 14 cenários, sim |
| Migrations | 167/167, 32 migrations | 167/167, 32 registros, saída 0 | Confirmada |
| DDL | 51 cenários e 15 planos | 51 cenários ok e 15 planos de índice, saída 0 | Confirmada |
| Sintaxe | 358 arquivos sem erro | 0 erros. O conjunto exato de 358 arquivos não foi reproduzido: o commit tem 356 fontes `.js`/`.mjs`/`.cjs` fora de dependências e de `dist` | Parcialmente confirmada |
| Builds dos dois portais | saída 0 | não reexecutados | Não reexecutada |

## O que a suíte verde não mostrou

A suíte B10 de 40 testes passou nesta auditoria e mesmo assim não vê:

- a carga horária própria ser substituída quando o catálogo muda o crédito;
- o crédito acima de 99, aceito na Estrutura, impedir a gravação do nome no catálogo;
- o curso atendido, oferecido na ficha da Estrutura, derrubar a gravação inteira de uma disciplina que não é de outros cursos;
- o comando de paridade contra o commit fixado do legado.

Esses quatro pontos estão em B10-AUD-001, B10-AUD-002 e B10-AUD-003.

## Alegações que a leitura confirmou sem tratar suíte como prova

- A migration 0064 é aditiva. O diff contra `672f3a49` não altera migrations já existentes.
- A expansão sobre banco anterior povoado preserva disciplina, oferta, alias, observação e seleção fictícios.
- A preparação não inclui a observação interna e separa os seis grupos pelo código em uso.
- Conta de setor, leitor, aluno e os menus Estrutura e Catálogo ficam separados no serviço local com a política de portal ligada.
- O modelo de português e a fonte da fixture têm os hashes declarados. As bibliotecas de OCR estão nas versões declaradas.
- B11 não foi implementado nem cobrado como falta.
