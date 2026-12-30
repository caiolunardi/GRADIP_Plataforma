# Rodada 240. Histórico de setor e cargo das pessoas (29/12/2026)

Frente D dos chamados, em PR próprio e em rascunho. Sem migration, sem publicação, sem Apps Script e sem dado real. O PR #154 (etapa 1A) e o PR #155 (arquitetura da avaliação) não foram alterados por este trabalho.

## Pedido

O responsável decidiu, às 17h37 de Brasília, guardar o histórico de onde cada pessoa trabalhou (D-65). O achado veio da arquitetura da avaliação dos chamados.

## O defeito

Salvar a ficha com outro setor ou cargo trocava o valor na mesma linha de `pes_vinculos` (`PES.FICHA.SALVAR`). O valor antigo não ficava em lugar nenhum, nem na trilha.

## O que mudou

Só `worker/banco/modulos/pes.mjs`, na gravação da ficha. A regra é a PES-R10, em [REGRAS_DE_NEGOCIO.md](../../docs/banco/REGRAS_DE_NEGOCIO.md), e a leitura do histórico está no [documento de Pessoas](../../docs/banco/dominios/pessoas/README.md).

1. Mudar o setor ou o cargo de servidor ou docente encerra o vínculo com a data do dia e abre outro, com início no mesmo dia.
2. Completar um campo vazio não abre período nem afirma uma data de início.
3. Corrigir no mesmo dia o que foi registrado no dia também não abre período. A trilha guarda o setor anterior e o novo. Do cargo, guarda só que mudou, porque é texto livre.
4. O dia em que um vínculo termina passa a ser o de São Paulo. Antes, depois das 21h, a data saía com um dia a mais.
5. A tela não muda. A ficha é reaberta depois de salvar, como já era, e recebe o vínculo novo.

## Por que as permissões não mudam

O acesso, o alcance por setor, os menus herdados e as nomeações do candidato 1A leem só o vínculo ativo, e a pessoa nunca fica sem ele: encerrar e abrir acontecem na mesma gravação. A exceção está na conferência das ressalvas, abaixo.

## Consequências

- **Setor com histórico não pode ser excluído, só encerrado.** A trava já existia para setor em uso, e agora alcança quem passou por ele.
- **Mudanças anteriores à publicação não voltam ao banco.** O setor da carga inicial ainda pode ser conferido na planilha de origem, que é privada.
- **A data é a do dia em que a ficha foi salva**, e não a da portaria. Um engano corrigido em outro dia aparece como período.
- **A importação inicial** (`laboratorio/pessoas-reais/importacao.mjs`) continua trocando o valor na linha. Ela é a conversão do piloto, já concluída, e refazê-la revoga os acessos. Não é caminho do dia a dia.

## Provas

| Verificação | Resultado |
| --- | --- |
| Os cinco casos novos sobre o código do `main` `6f1fe83` | 5 de 5 falham, o que confirma o defeito |
| Os mesmos casos e os sete que já existiam em `tests/banco/pessoas_gerenciador.test.mjs`, com a correção, Node 22.24.0 e D1 local | 12 de 12 passam |
| O mesmo arquivo, com os dois casos das ressalvas 07 e 08 | 14 de 14 passam |
| Todas as suítes, o navegador e o P4 | Na CI do PR |

Os casos novos cobrem troca de setor e de cargo, retirada do setor, campo vazio completado, engano corrigido no mesmo dia, virada do dia em São Paulo, servidor que também é docente e aluno, saída e volta, alcance por setor, permissão concedida, conta do mestre, envio repetido e falha no meio da gravação. Critério `SA-13` da arquitetura da avaliação.

## Ressalvas 07 e 08 do cronograma

A revisão da avaliação dos chamados (PR #155, `17ea3f8`) deixou dois pontos para este PR.

- **08, acesso ao histórico: havia um defeito aqui, e foi corrigido.** `PES.PESSOA.ABRIR` devolve os vínculos encerrados. Com o histórico, quem só alcança o setor novo passaria a receber o setor anterior e as datas. Nenhuma tela usa essa operação, mas ela responde pela API. Agora os encerrados só vão a quem alcança todos os setores. `PES.FICHA.ABRIR`, que a tela usa, já devolvia só o ativo.
- **07, mudanças no mesmo dia: conferido, sem mudança no código.** O setor do meio e a hora de cada mudança ficam na trilha, e um atendimento feito entre as duas pode ser situado. O cargo do meio se perde, porque é texto livre. Engano e mudança de verdade continuam iguais no registro. Separar os dois exigiria perguntar na ficha, e isso é decisão do responsável.

O caso da ressalva 08 falha em `ede495d` e passa com a correção. O da 07 passa nos dois.

## O que falta

- Revisão independente e aceite do responsável. Merge e publicação são dele.
- Depois da integração do PR #154, levar a decisão a `Contexto/DECISOES.md` e o estado a `ATUAL.md`. Eles não foram tocados aqui para não conflitar com aquele trabalho.
- Mostrar o histórico na ficha é ideia futura, sem pedido.
