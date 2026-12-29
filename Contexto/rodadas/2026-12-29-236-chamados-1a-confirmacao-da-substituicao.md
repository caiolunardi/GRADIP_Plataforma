# Rodada 236 — Chamados, etapa 1A: a substituição vale como foi confirmada

**Mandato CHAMADOS-COR-1A04**, recebido em 29/12/2026 à 1h56 de Brasília. Código revisado `d0381ef3eb309c4cb7282f428846b672fc497362`, árvore `852195f2708c03ef783cf6470e4a8a435d1f361c`, base `main` em `6f1fe8315c6f24ef0b6d04df51bac89d039380bf`, mesma branch e mesmo [PR #154](https://github.com/caiolunardi/GRADIP_Plataforma/pull/154), em rascunho. Implementado pelo Claude. Sem merge, publicação, migration remota, chave real, consulta a cadastro institucional, envio ou Apps Script.

## Retomada

- Esta rodada corrige AUD-1A04-01, as variações confirmadas no mesmo fluxo e a pendência das janelas de edição. Os achados anteriores estão encerrados, e os testes deles continuam.
- Não havia trabalho posterior ao `d0381ef` na branch nem comentário no PR.
- A rodada anterior está na [235](2026-12-28-235-chamados-1a-nomeacoes-e-troca-em-curso.md).

## O defeito

A janela do afastamento dizia "Carla substitui a chefia de 03 a 05/03". O pedido levava só a pessoa, e o servidor escolhia a nomeação na hora de gravar: a primeira sem quem cobrisse. Se o mestre cobrisse a primeira e esvaziasse a segunda no meio, Carla recebia a chefia de 06 a 08/03, sem ninguém ter confirmado. A mudança da rodada 235 abriu essa porta.

## O que mudou

| Ponto | Correção |
|---|---|
| Pedido | `substituicao` leva também `titular_chefia_id`, `inicio` e `fim`, os que a tela mostrou |
| Servidor | No mesmo lote que grava, com o relógio do banco, compara o confirmado com o que o afastamento pede daquela nomeação. Diferente, recusa tudo (`COBERTURA_MUDOU`). Não escolhe nem ajusta |
| Pedido sem os campos | Recusa (`TELA_DESATUALIZADA`), com orientação para atualizar a página |
| Tela, na recusa | Relê, tira a escolha que perdeu validade, diz o que mudou e o que falta e espera nova confirmação. O que ainda serve fica. Se a releitura falha, não diz que atualizou |
| Prévia | Mostra sempre as datas da substituição |
| Janelas de edição | O campo travado mostra o início gravado. Prévia e envio usam o mesmo valor |

| Parte | Onde |
|---|---|
| Contrato e conferência | `worker/banco/modulos/ate.mjs` |
| Janelas do afastamento e da substituição | `src/modules/servicos-destinos.js` |
| Mensagens, releitura e início editado | `src/ui/ate.js` |
| Mesmo campo travado nas janelas da chefia e do parecerista | `src/modules/cargos.js` |
| Contrato e regras | [Módulo `ate`](../../docs/banco/dominios/atendimento/README.md) e CAR-R04, CAR-R07 e CFG-R08 em [REGRAS_DE_NEGOCIO.md](../../docs/banco/REGRAS_DE_NEGOCIO.md) |

**Sem migration, tabela, coluna ou operação nova.** Quem pode gravar também não mudou. Voltar atrás é voltar o código.

## Variações investigadas

**Confirmadas no `d0381ef` e corrigidas:**

1. Sentido inverso, da segunda nomeação para a primeira.
2. Mesma nomeação com o fim ou o começo mudado, para mais e para menos.
3. Nomeação encerrada e definida de novo com as mesmas datas.
4. Só o tempo passando: a janela confirmada depois que a primeira nomeação terminou.
5. Mudança do afastamento, com duas e com três nomeações.
6. Mudança entre preparar o pedido e executar o lote.
7. Titular de dois setores que perde um com a janela aberta. No segundo clique, a indicação ia para o outro setor.
8. Janela Indicar substituição do mestre, quando a chefia passa a outra pessoa. No segundo clique, a escolha ia para a chefia nova.

**Investigadas e já seguras:** `TROCAR`, `ALTERAR` e `INDICAR` no servidor, que recebem a nomeação, as datas ou a versão no pedido. Demora para confirmar o que já começou, porque só encurta o período confirmado.

## Leituras feitas ao implementar

1. **"A partir de agora".** O começo que já chegou e o começo em branco valem o instante da gravação. O fim precisa ser exatamente o confirmado.
2. **Qual motivo aparece.** Se a mudança deixou outra nomeação descoberta, o motivo continua sendo a falta de cobertura. A tela explica a mudança nos dois casos.
3. **Nomeação refeita com as mesmas datas** é outra nomeação, e a confirmação é pedida de novo.
4. **Repetição.** O pedido já entrava inteiro na conferência de conteúdo. Os campos novos entram junto.

## Paridade com o legado

O legado não tinha cargo, substituição nem afastamento da chefia. O acesso aos pedidos, as respostas, os destinatários e as filas não mudaram.

## Provas locais

Por caso, com o comportamento anterior e os controles separados, na [matriz de aceite](../../docs/chamados/etapa-1a/MATRIZ_DE_ACEITE.md).

| Verificação | Resultado |
|---|---|
| Casos novos de banco, `ate_confirmacao` | 27 de 27. No `d0381ef`, 24 falham e 3 são controles |
| `ate_troca`, da rodada anterior | 31 de 31 |
| Casos novos de tela | 5 de 5 |
| Suíte de tela completa | 291 de 291 |
| Jornada no navegador, com duas sessões | Passou |
| Outras suítes `ate_*`, `alcance_*`, `arquitetura` e as três que listam o catálogo do banco | Passaram |
| Tamanho das instruções SQL | A maior tem 73.886 bytes, e o limite do D1 é 100 mil. A mais funda tem 89 níveis, e o limite é 100. Eram 84.662 e 88 |

A CI e a validação em contêiner do SHA final ficam na descrição do PR, para não gerar outro commit.

O primeiro envio, `cd2defe`, teve uma falha em 625 casos de banco na CI: um teste de concorrência da rodada 234 que dependia da ordem de chegada. O comportamento estava certo nas duas ordens, também no `d0381ef`. O teste foi corrigido sem afrouxar o que confere, e o código do produto não mudou entre os dois envios. A explicação está na matriz.

**Herdado do `d0381ef`, porque não mudou:** painel de observação, migration 0081, regra de exercício do cargo, cálculo do alcance, guarda comum, expansão e volta do banco, e P-02 com conta de chefia.

## Fora do escopo, registrado

O mestre que também está como substituta num setor não vê Indicar, Trocar e Mudar naquele setor. É restrição da tela, sem risco de acesso. Está nas [pendências](../PENDENCIAS.md), junto com os ajustes de tela pedidos pelo responsável em 28/12.

## Pendente

1. Nova revisão independente, do delta `d0381ef` até a cabeça do PR, e aceite do responsável.
2. Permissão dada ao setor na 2ª via do BUSP: PR próprio, com decisão do responsável.
3. Publicação e semana de observação, com autorizações próprias. **Nenhum dia real foi observado.**
4. G-19 com a transferência real, vínculo duplo e criação de processo de diploma, na 1B.
