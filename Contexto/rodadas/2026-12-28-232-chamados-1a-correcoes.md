# Rodada 232 — Chamados, etapa 1A: correção dos quatro achados

**Mandato CHAMADOS-COR-1A01**, recebido em 28/12/2026 às 10h31 de Brasília. Código revisado `6917c3286e042159920cc7ff6f7ad802ab4f143f`, base `main` em `6f1fe8315c6f24ef0b6d04df51bac89d039380bf`, mesma branch e mesmo [PR #154](https://github.com/caiolunardi/GRADIP_Plataforma/pull/154), em rascunho. Implementado pelo Claude. Sem merge, publicação, migration remota, chave real, consulta a cadastro institucional, envio ou Apps Script.

## Retomada

- Esta rodada corrige só os achados AUD-1A01-01 a 04. Arquitetura, decisões, cronograma e pacote REV-02 não mudaram.
- A decisão de 27/12 sobre o mestre e a chefia da Graduação está encerrada e foi preservada, sem exceção com nome ou e-mail no código.
- O registro da implementação continua na [rodada 231](2026-12-28-231-chamados-1a-cargos-observacao.md).

## O que mudou

| Achado | Causa | Correção |
|---|---|---|
| AUD-1A01-01 | Adiar a chefia não olhava as substituições, e a autorização de quem substitui não olhava a chefia substituída | `ATE.CHEFIA.GRAVAR` recusa o adiamento incompatível no mesmo lote. A substituição só vale ligada a uma titular do mesmo setor, em vigência |
| AUD-1A01-02 | O bloqueio pessoal era conferido só na indicação | A regra de exercício confere o bloqueio a cada uso. Uma definição só, `impedimentoDoCargo`, para guarda, consulta, telas e observação |
| AUD-1A01-03 | A repetição relia o estado atual, e as listas respondiam vazio | A repetição refaz o resultado da primeira vez: versão enviada mais um, ou o histórico até aquela execução |
| AUD-1A01-04 | A consulta cortava em 500 linhas antes de somar, e a tela somava o que recebia | Totais calculados no banco sobre o período inteiro. Lista em partes de 100, com ordem fixa e aviso de lista parcial |

| Parte | Onde |
|---|---|
| Regra de exercício do cargo e bloqueio no setor | `worker/banco/ate-regras.mjs` |
| Adiamento, cobertura de afastamento novo, repetição e leitura da observação | `worker/banco/modulos/ate.mjs` |
| O caminho comum informa ao módulo que é repetição. Os outros módulos não usam e não mudam | `worker/banco/servico.mjs` |
| A observação usa a mesma regra de exercício | `worker/banco/alcance.mjs` |
| Avisos, recibo da repetição e lista em partes | `src/ui/ate.js`, `src/modules/cargos.js`, `src/modules/servicos-destinos.js`, `src/design/cargos.css` |

**Sem migration, tabela, coluna ou operação nova.** Voltar atrás é voltar o código. As consultas ganharam campos (`impedimento`, `totais`, `grupos`, `ocorrencias`, `ate`, `proxima`), e as chamadas de antes continuam aceitas.

## Leituras feitas ao implementar

1. **Alcance do bloqueio.** Suspende a substituição inteira naquele setor, e não só o serviço bloqueado. É a mesma medida que a arquitetura §2.5 já usa para recusar a indicação. Só o bloqueio explícito (0) conta.
2. **Afastamento.** Uma substituta bloqueada não serve de cobertura para um afastamento novo da chefia. O já registrado fica como está, com aviso para ajustar.
3. **Ordem da lista.** Dentro de cada tipo, as linhas seguem a operação, e não a quantidade. A quantidade muda com o portal em uso e faria linha sumir ou se repetir entre as partes.

## Paridade com o legado

O legado não tinha cargo, substituição, repetição de configuração nem observação. A separação da 2ª via do BUSP (BUSP-R10, N-03) foi preservada e testada de novo.

## Provas locais

Por caso, com o comportamento anterior e o limite, na [matriz de aceite](../../docs/chamados/etapa-1a/MATRIZ_DE_ACEITE.md).

| Verificação | Resultado |
|---|---|
| Casos novos de banco: 16 de vigência e bloqueio, 8 de repetição e 7 da observação | 31 de 31. No `6917c32`, 29 falham e 2 são controles |
| Casos novos de tela | 6 de 6 |
| Jornada das telas no navegador, ampliada com os quatro casos | Passou |
| Suítes da 1A afetadas e P-02 com conta de chefia | Passaram, sem mudança nos arquivos |
| Suíte de tela completa | 274 de 274 |
| Tamanho das instruções SQL | A maior tem 65.498 caracteres. O limite do D1 é 100 mil bytes |

A CI e a validação em contêiner do SHA final ficam na descrição do PR, para não gerar outro commit.

**Herdado, não repetido:** auditorias, Frente A, maquete e a prova de expansão e volta da migration 0081.

## Pendente

1. Nova revisão independente e aceite do responsável.
2. Publicação e semana de observação, com autorizações próprias. **Nenhum dia real foi observado.**
3. G-19 com a transferência real, vínculo duplo e criação de processo de diploma, na 1B.
4. A diferença entre o menu herdado do setor e o perfil das operações na 2ª via do BUSP continua fora deste PR.
