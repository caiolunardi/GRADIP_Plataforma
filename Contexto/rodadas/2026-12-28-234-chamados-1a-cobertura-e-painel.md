# Rodada 234 — Chamados, etapa 1A: cobertura do afastamento e painel de observação

**Mandato CHAMADOS-COR-1A02**, recebido em 28/12/2026 às 16h22 de Brasília. Código revisado `8fe1f6b31fd58308b3e95d77b0998bb757d90ab6`, base `main` em `6f1fe8315c6f24ef0b6d04df51bac89d039380bf`, mesma branch e mesmo [PR #154](https://github.com/caiolunardi/GRADIP_Plataforma/pull/154), em rascunho. Implementado pelo Claude. Sem merge, publicação, migration remota, chave real, consulta a cadastro institucional, envio ou Apps Script.

## Retomada

- Esta rodada corrige só AUD-1A02-01 e AUD-1A02-02. Os achados AUD-1A01-01 a 04, a Frente A, o pacote REV-02 e as decisões da rodada 233 não foram reabertos.
- As decisões do responsável continuam: o bloqueio pessoal em um serviço suspende a substituição inteira no setor e só sai pela mão de alguém. O mestre pode chefiar a Graduação.
- O registro das rodadas anteriores continua na [232](2026-12-28-232-chamados-1a-correcoes.md) e na [233](2026-12-28-233-chamados-1a-decisoes-do-responsavel.md).

## O que mudou

| Achado | Causa | Correção |
|---|---|---|
| AUD-1A02-01, sem saída | Trocar quem substitui pedia dois passos, encerrar e indicar, e cada um era recusado por causa do outro | Ação `TROCAR` em `ATE.CHEFIA.SUBSTITUIR` (CAR-R12) e o botão **Trocar pessoa** em Serviços e destinos. Tudo numa gravação só, com o afastamento preservado |
| AUD-1A02-01, datas novas | A conferência da substituta valia só no registro, e olhava só o bloqueio | Datas fora das já gravadas exigem substituição que valha, como no registro. Vale para bloqueio, falta de vínculo e acesso dos dois lados do BUSP |
| AUD-1A02-02 | Não haver mais partes era tratado como lista completa | A tela compara a lista com os totais, em linhas e em ocorrências, por tipo. Se não bate, diz "Lista desatualizada" e oferece **Atualizar a lista** |

| Parte | Onde |
|---|---|
| Troca, cobertura das datas novas e proteção do afastamento | `worker/banco/modulos/ate.mjs` |
| Janela da troca, avisos e orientação na janela do afastamento | `src/modules/servicos-destinos.js`, `src/ui/ate.js` |
| Conferência da lista da observação | `src/modules/cargos.js`, `src/design/cargos.css` |
| Regras | CAR-R04, CAR-R07 e CAR-R12 em [REGRAS_DE_NEGOCIO.md](../../docs/banco/REGRAS_DE_NEGOCIO.md) |

**Sem migration, tabela, coluna ou operação nova.** O modelo já comportava a troca. O gatilho que impede duas substitutas no mesmo período não foi tocado. A consulta da observação também não mudou, porque os dados que ela já devolvia bastam. Voltar atrás é voltar o código.

## Leituras feitas ao implementar

1. **Troca com a substituição em curso.** A que sai termina no instante da gravação e a nova entra no mesmo instante. O que a anterior fez fica como estava.
2. **Substituição que ampara mais de um afastamento.** Os que estão em aberto passam juntos, e a janela mostra quais são. Os já terminados continuam ligados a quem substituiu na época.
3. **Trecho sem afastamento.** A pessoa pode escolher um período menor. Se ele deixar um afastamento descoberto, a troca é recusada.
4. **Chefia de dois setores.** O afastamento vale para a pessoa inteira. Por isso ele também segura a substituição do outro setor que ela chefia. Antes, dava para encerrar essa substituição e deixar o setor descoberto. Foi corrigido junto, porque é a mesma regra.
5. **Redução.** Dentro das datas gravadas, dá para reduzir, mudar quem cobre os pedidos ou encerrar, mesmo com a substituta impedida. Voltar às datas de antes já é ampliar.
6. **Conferência da lista.** No meio da leitura, só dá para conferir o tipo que já foi lido inteiro. O resto é conferido no fim. A tela não recarrega sozinha.

## Paridade com o legado

O legado não tinha cargo, substituição nem observação. O acesso aos pedidos, as respostas, os destinatários e as filas não mudaram.

## Provas locais

Por caso, com o comportamento anterior, o limite e quando repetir, na [matriz de aceite](../../docs/chamados/etapa-1a/MATRIZ_DE_ACEITE.md).

| Verificação | Resultado |
|---|---|
| Troca e afastamento, casos novos de banco | 19 de 19. No `8fe1f6b`, nenhum passa |
| Leitura da observação com banco, consulta e controlador reais, casos novos | 4 de 4. No `8fe1f6b`, os dois do defeito falham e os dois controles passam |
| Casos novos de tela | 7 de 7 |
| Jornada das telas no navegador, com as duas correções | Passou |
| Suítes `ate_*`, `alcance_*` e as três que listam o catálogo do banco | Passaram |
| Suíte de tela completa | 283 de 283 |
| Tamanho das instruções SQL | A maior tem 84.149 bytes, e o limite do D1 é 100 mil. A mais funda tem 88 níveis, e o limite é 100 |

A CI e a validação em contêiner do SHA final ficam na descrição do PR, para não gerar outro commit.

**Herdado do `8fe1f6b`, porque não mudou:** migration 0081, regra de exercício do cargo, cálculo do alcance, guarda comum, expansão e volta do banco, e P-02 com conta de chefia.

## Pendente

1. Nova revisão independente, do delta `8fe1f6b` até a cabeça do PR, e aceite do responsável.
2. Permissão dada ao setor na 2ª via do BUSP: PR próprio, com decisão do responsável.
3. Publicação e semana de observação, com autorizações próprias. **Nenhum dia real foi observado.**
4. G-19 com a transferência real, vínculo duplo e criação de processo de diploma, na 1B.
