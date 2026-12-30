# Rodada 233 — Chamados, etapa 1A: decisões do responsável depois de ver as telas

**Decisões recebidas em 28/12/2026, às 14h06 e às 14h09 de Brasília.** Base `main` em `6f1fe8315c6f24ef0b6d04df51bac89d039380bf`, sobre `a907b2ef58bdddb8ca0a0f915ebb29aed4fc770f`, mesma branch e mesmo [PR #154](https://github.com/caiolunardi/GRADIP_Plataforma/pull/154), em rascunho. Implementado pelo Claude. Sem merge, publicação, migration remota, chave real, consulta a cadastro institucional, envio ou Apps Script.

## Retomada

- A revisão independente ainda não tinha visto a rodada 232. As duas rodadas podem ser revisadas juntas, na cabeça do PR.
- As correções dos achados AUD-1A01-01 a 04 não mudaram.
- As decisões estão em [DECISOES.md](../DECISOES.md). O pacote REV-02 não foi editado: a decisão nova prevalece onde diverge.

## O que mudou

| Decisão | Efeito |
|---|---|
| O parecerista responde só à equipe | Saíram a coluna "Resposta" e a opção na tela Cargos, o campo em `ATE.PARECERISTA.GRAVAR` e três colunas de `ate_pareceristas`. A tela diz que só a equipe responde a quem pediu |
| Qualquer pessoa do apoio financeiro atende a etapa financeira do BUSP | Terceiro modo de destino, "Qualquer pessoa do setor" (DIS-R11), na tela Serviços e destinos. Setor em que todos os serviços usam esse modo não precisa de chefia |

| Parte | Onde |
|---|---|
| Migration, ainda não publicada | `docs/banco/ddl/proposta/81_ate.sql`, `migrations/0081_ate_cargos_e_configuracao.sql` e os arquivos gerados |
| Destino previsto e gravação | `worker/banco/ate-regras.mjs`, `worker/banco/modulos/ate.mjs` |
| Regra de alcance em observação, com os motivos `FILA_DO_SETOR` e `FORA_DO_SETOR` | `worker/banco/alcance.mjs` |
| Telas | `src/modules/cargos.js`, `src/modules/servicos-destinos.js`, `src/ui/ate.js`, `src/design/cargos.css` |

**A migration 0081 foi editada**, e não corrigida por outra, porque nunca saiu do PR. Quem tiver aplicado a versão anterior num banco local de teste precisa recriar esse banco.

## Leituras feitas ao implementar

1. **"Cadastrado no serviço de apoio financeiro"** é ter vínculo ativo no setor. Além disso, a pessoa precisa da permissão de alterar no Painel BUSP, que é a mesma exigida hoje.
2. **Nada é marcado sozinho.** A etapa financeira continua nascendo sem setor. Depois de definir o setor, o mestre marca "Qualquer pessoa do setor". A escolha fica no histórico e pode ser trocada.
3. **O modo serve a qualquer serviço**, e não só ao BUSP. Não há exceção com nome de setor no código.
4. **Trava preservada.** A separação entre quem emite e quem confirma o pagamento (BUSP-R10, N-03) não mudou.

## Paridade com o legado

No legado, qualquer pessoa autorizada no painel do Financeiro confirmava o pagamento, sem chefia. O modo novo mantém isso quando a 1B passar a valer. Pareceres não existiam no legado.

## Provas locais

Por caso, na [matriz de aceite](../../docs/chamados/etapa-1a/MATRIZ_DE_ACEITE.md), seção "Decisões do responsável".

| Verificação | Resultado |
|---|---|
| Suítes `ate_*` e `alcance_*`, e as três que listam o catálogo do banco | Passaram |
| Suíte de tela completa | 276 de 276 |
| Jornada das telas no navegador, com o passo do BUSP | Passou |
| Expansão com a 0081 nova e código da `main` sobre o banco novo | Passaram. 106 de 106 na volta |
| Tamanho das instruções SQL | Abaixo de 100 mil bytes, o limite do D1 |

A CI e a validação em contêiner do SHA final ficam na descrição do PR, para não gerar outro commit.

## Pendente

1. Revisão independente das rodadas 232 e 233 e aceite do responsável.
2. **Permissão dada ao setor na 2ª via do BUSP.** Hoje ela mostra o menu às pessoas, e as operações recusam. Para "qualquer pessoa cadastrada" valer sem marcar uma por uma, é preciso corrigir isso em PR próprio, porque muda acesso em produção. Falta a decisão do responsável.
3. Na 1B: mostrar quem pegou o pedido quando a fila é do setor inteiro.
4. Quando os externos entrarem: prazo por quem pede, que poderá ser maior.
5. Publicação e semana de observação, com autorizações próprias. **Nenhum dia real foi observado.**
