# Rodada 235 — Chamados, etapa 1A: duas nomeações seguidas e troca em curso

**Mandato CHAMADOS-COR-1A03**, recebido em 28/12/2026 às 22h31 de Brasília. Código revisado `cf4d59ab74cc090b8abb55c1b455b94edc415c19`, árvore `a5a5cc47ca5df0e67dc66207190eebbbe2e199c2`, base `main` em `6f1fe8315c6f24ef0b6d04df51bac89d039380bf`, mesma branch e mesmo [PR #154](https://github.com/caiolunardi/GRADIP_Plataforma/pull/154), em rascunho. Implementado pelo Claude. Sem merge, publicação, migration remota, chave real, consulta a cadastro institucional, envio ou Apps Script.

## Retomada

- Esta rodada corrige só a variante de AUD-1A02-01 entre nomeações e o instante da troca em curso. AUD-1A02-02 está encerrado. As decisões sobre mestre, bloqueio por setor, pareceristas e destino coletivo não foram reabertas.
- Não havia trabalho posterior ao `cf4d59a` na branch nem comentário no PR.
- A rodada anterior está na [234](2026-12-28-234-chamados-1a-cobertura-e-painel.md).

## O que mudou

| Ponto | Causa | Correção |
|---|---|---|
| Afastamento sobre duas nomeações da mesma pessoa no setor | Criar uma substituição no mesmo envio tirava o setor inteiro da conferência, embora ela cobrisse uma nomeação só. A tela olhava só a primeira | O servidor confere cada nomeação pelo `id`. A substituição criada junto cobre a primeira do setor que ainda não tem quem cubra, e só essa sai da conferência. A tela mostra cada período que falta e o que fazer |
| Troca em curso com início futuro | A anterior terminava na hora e a nova só começava na data escolhida | Recusa (`INICIO_JA_PASSOU`) antes de encerrar a anterior. Sem data, as duas se encontram no mesmo instante do banco |

| Parte | Onde |
|---|---|
| Conferência por nomeação e troca contínua | `worker/banco/modulos/ate.mjs` |
| Janela do afastamento, lista, aba da substituição e janela da troca | `src/modules/servicos-destinos.js`, `src/design/cargos.css` |
| Mensagem da recusa | `src/ui/ate.js` |
| Regras | CAR-R07 e CAR-R12 em [REGRAS_DE_NEGOCIO.md](../../docs/banco/REGRAS_DE_NEGOCIO.md) |

**Sem migration, tabela, coluna, operação, campo ou motivo novo.** Quem pode gravar também não mudou. Voltar atrás é voltar o código.

## Leituras feitas ao implementar

1. **Qual nomeação a substituição criada junto cobre.** Antes, sempre a primeira. Agora, a primeira que ainda não tem quem cubra. Com a primeira já resolvida, a janela pode completar a segunda.
2. **A tela pede uma pessoa só quando falta uma coisa só.** Com dois períodos a acertar, ela não oferece a escolha, que pareceria resolver tudo. Manda acertar em Substituição da chefia.
3. **A orientação precisa ser possível.** A aba só trabalhava com a nomeação atual. Agora, a própria titular indica e troca também na nomeação seguinte dela, como o servidor já permitia. A de outra pessoa continua com a administração.
4. **Outro setor.** A tela só vê o setor aberto e diz isso. O servidor confere todos.
5. **Janela aberta quando a substituição começa.** O servidor decide pelo relógio do banco. Se a pessoa tinha escolhido outra data, a troca é recusada e a janela passa a mostrar a troca de agora, para confirmar de novo. Se não tinha, a troca vale na hora, sem intervalo.

## Paridade com o legado

O legado não tinha cargo, substituição nem afastamento da chefia. O acesso aos pedidos, as respostas, os destinatários e as filas não mudaram.

## Provas locais

Por caso, com o comportamento anterior e os controles separados, na [matriz de aceite](../../docs/chamados/etapa-1a/MATRIZ_DE_ACEITE.md).

| Verificação | Resultado |
|---|---|
| Casos novos de banco em `ate_troca` | 12 de 12. No `cf4d59a`, 9 falham e 3 são controles |
| `ate_troca` inteira | 31 de 31 |
| Casos novos de tela | 3 de 3 |
| Suíte de tela completa | 286 de 286 |
| Jornada das telas no navegador, com os dois pontos | Passou |
| Outras suítes `ate_*`, `alcance_*`, `arquitetura` e as três que listam o catálogo do banco | Passaram |
| Tamanho das instruções SQL | A maior tem 84.662 bytes, e o limite do D1 é 100 mil. A mais funda tem 88 níveis, e o limite é 100. Eram 84.149 e 88 |

A CI e a validação em contêiner do SHA final ficam na descrição do PR, para não gerar outro commit.

**Herdado do `cf4d59a`, porque não mudou:** painel de observação, migration 0081, regra de exercício do cargo, cálculo do alcance, guarda comum, expansão e volta do banco, e P-02 com conta de chefia.

## Fora do escopo, registrado

Nas janelas **Mudar** o afastamento e **Mudar** a substituição, uma data escolhida antes de o período começar continua no campo travado depois da recusa. Nada é gravado errado. Está nas [pendências](../PENDENCIAS.md).

## Pendente

1. Nova revisão independente, do delta `cf4d59a` até a cabeça do PR, e aceite do responsável.
2. Permissão dada ao setor na 2ª via do BUSP: PR próprio, com decisão do responsável.
3. Publicação e semana de observação, com autorizações próprias. **Nenhum dia real foi observado.**
4. G-19 com a transferência real, vínculo duplo e criação de processo de diploma, na 1B.
