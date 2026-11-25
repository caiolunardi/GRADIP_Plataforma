# GRA-2-A1: pacote de publicação para revisão

Data: 25/11/2026 (America/Sao_Paulo).

> **NÃO PUBLICADO. NÃO DEPLOYADO. BANCO NÃO ALTERADO.**
> Este pacote é só para revisão. Nada aqui foi aplicado na homologação nem na produção. Nenhum `wrangler deploy`, nenhuma escrita em D1, nenhum merge. Aplicar exige um encaminhamento próprio do responsável, depois da revisão do diff e das provas.

## 1. Cabeçalho (seção 8)

- **Quem autoriza e finalidade:** o responsável pelo GRADIP (mandato de continuidade de 25/11/2026, seção 7; encaminhamento de revisão da rodada 121, item 3). Finalidade defensiva: preparar, para revisão, a publicação de uma correção do nosso próprio Worker de homologação.
- **Repositório e revisão:** `caiolunardi/GRADIP_Plataforma`; candidato `06949b7beeba4d1d2211ad755722e541b3b74e52` (PR #27); original `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`.
- **Alvo previsto (futuro):** Worker `gradip-banco-homologacao`, D1 `gradip-homologacao`, conferidos contra a prova privada de conta e UUID (o nome sozinho não comprova o alvo). Produção fora de escopo.
- **Evidências até aqui:** PASS local (184/184 e 86/86) e PASS Docker sem rede (184/184 e 86/86, `RESULTADO_DOCKER.md`). Prova remota no D1, prova no navegador e efeito no Google: **nenhum**, ainda.
- **Efeitos externos produzidos pelo preparo deste pacote:** nenhum.

## 2. O que muda

Um arquivo de código: `worker/banco/modulos/int.mjs` (85 linhas alteradas). Sem migration, sem mudança no adaptador Apps Script, no contrato HTTP, nas variáveis do Worker, nos crons nem no esquema do D1. O restante do commit é documentação e testes.

- Hashes: `HASHES.md`. Original `9aaeeaed…f6b3`, candidato `6a459d08…c9048`.
- Diff do código: `int.mjs.5c8376c-para-06949b7.diff` (também em `git diff 5c8376c 06949b7 -- worker/banco/modulos/int.mjs`).
- Desenho e consumidores conferidos: `CORRECAO_GRA-2-A1.md`.

Resumo do comportamento:
- retorno até 4000 caracteres: igual ao original;
- só o sucesso da tarefa `DRIVE.CONFERENCIA.EXECUTAR` gravada no D1, com reserva ativa e vigente do cliente, aceita até 20000 caracteres, com cada diferença presa à página gravada;
- todas as diferenças viram `int_divergencias` no mesmo batch; `resultado_json` guarda só o resumo (`conferidos`, `diferencas_total`, `diferencas_em`, `resumido`);
- qualquer outro caso acima de 4000 continua recusado.

## 3. Pré-requisitos antes de qualquer publicação (para o encaminhamento futuro)

1. Revisão do diff e das provas por quem aprova; aprovação registrada.
2. Conferir conta Cloudflare e UUID do D1 contra a prova privada; perfil institucional.
3. Conferir que o código a publicar tem os hashes de `HASHES.md` (`sha256sum worker/banco/modulos/int.mjs`) e que o HEAD é `06949b7` ou um commit que só adicione arquivos fora de `worker/`.
4. Registrar, no plano privado, o identificador da versão atual do Worker de homologação (para a reversão) e o bookmark do D1 antes de qualquer escrita de ensaio.
5. Estado de base lido (somente leitura): tarefas de conferência por estado, contagem de `int_divergencias`, página atual (`payload_json.cobertura`), documentos `NO_DRIVE`.
6. Não publicar enquanto houver tarefa de conferência `EM_EXECUCAO` com reserva vigente de um ensaio em curso (H-40/H-45 do original).

## 4. Smoke previsto em homologação (para depois da publicação autorizada)

Nenhum passo foi executado. Passos de escrita só usam fixtures: a pasta isolada de ensaio e os 101 ou mais arquivos fictícios já autorizados no mandato, registrados no plano privado.

| # | Passo | Tipo | Critério de sucesso |
|---|---|---|---|
| S0 | Confirmar que a versão publicada tem o hash do candidato; ler o estado de base (item 5 acima) | Leitura | Hash igual a `6a459d08…c9048`; contagens anotadas |
| S1 | Regressão do caminho pequeno: deixar a rotina diária gerar uma página sem diferenças ou com poucas (até 37 de código longo), e o adaptador concluir | Rotina real + adaptador | Tarefa `CONCLUIDA`; `resultado_json` igual ao retorno inteiro (sem `resumido`); divergências, se houver, exatas |
| S2 | Caso do defeito: com os 101+ documentos fictícios `NO_DRIVE`, tirar do lugar ou para a lixeira, no Drive de ensaio, 41 ou mais deles de uma mesma página; deixar a rotina diária (06:15 em São Paulo) criar a página e o adaptador concluir | Rotina real + adaptador + Drive (só fixtures) | Tarefa `CONCLUIDA` (antes: presa em `EM_EXECUCAO`); número de `int_divergencias` novas igual ao número de itens movidos ou removidos; `resultado_json.resumido = 1`, `diferencas_total` igual a esse número e tamanho ≤ 4000; os ausentes e os da lixeira viram `INDISPONIVEL` e só esses; nenhuma duplicata aberta |
| S3 | Avanço da página: a conferência do dia seguinte | Rotina real | `cobertura.repetida = 0` e `cobertura.desde` igual ao último item da página concluída |
| S4 | Idempotência: a rotina do mesmo dia roda de novo | Rotina real | Nenhuma tarefa, divergência ou evento de conclusão novo |
| S5 | Controle de recusas | Não executado em remoto | As recusas (422 e 409) estão provadas nos testes locais e no Docker; não se forja retorno com o token da conta de execução na homologação |
| S6 | Limpeza: restaurar os arquivos de ensaio no Drive; tratar as divergências de fixture como o plano privado definir | Fixtures | Estado de ensaio restaurado; divergências de fixture não ficam sem dono |

Critério global: S0 a S4 com os valores esperados, sem erro de Worker nos logs do período, sem divergência em registros que não sejam fixture. S1 a S3 dependem da rotina diária real; esperar não é prova sem a leitura do D1 depois.

### Efeitos externos esperados

- **Worker de homologação:** uma versão nova (na publicação futura). Sem produção.
- **D1 de homologação:** escritas normais do próprio sistema nas tabelas `int_tarefas`, `int_tentativas`, `int_divergencias`, `aud_eventos`, `aud_alteracoes` e `doc_documentos`, só para fixtures. Nenhuma migration.
- **Drive:** só a movimentação ou a lixeira de arquivos fictícios na pasta isolada de ensaio, feita para criar as diferenças, e a restauração depois.
- **Gmail e planilha G-7:** nenhum efeito deste smoke (os envios do B4 e as âncoras do B5 são outras provas e não dependem dele).
- **Segredos:** nada novo; credenciais e IDs reais ficam fora do Git.

## 5. Reversão do código (sem migration)

1. Reimplantar a versão anterior do Worker de homologação, cujo identificador foi registrado no plano privado antes da publicação, ou republicar a partir de `5c8376c` (`git checkout 5c8376c -- worker/banco/modulos/int.mjs` em branch própria, revisada). Conferir `sha256sum worker/banco/modulos/int.mjs` = `9aaeeaede7cd73fb6df08ceee34381a6983664d392fe76ed6d4013b59909f6b3`.
2. Não há migration a desfazer: esquema, CHECKs e dados continuam válidos.
3. Dados escritos pelo candidato continuam compatíveis com o original: `resultado_json` resumido é JSON válido com menos de 4000 caracteres, e nenhum código lê esse campo; as divergências e os estados `INDISPONIVEL` são dados normais do sistema.
4. Depois da reversão, o defeito original volta: páginas com 38 ou mais diferenças deixam de concluir. H-40, H-45 e E-3 voltam a ficar parciais.
5. A reversão do código não desfaz o Drive de ensaio; ver S6.
6. Esta é a descrição do procedimento. Nenhum passo foi executado e a publicação não existe.

## 6. O que continua pendente

- Revisão e aprovação do pacote.
- Encaminhamento próprio para publicar na homologação.
- Smoke S0 a S4 e a prova remota no D1.
- Enquanto o original estiver publicado, H-40, H-45 e E-3 seguem parciais; não fechar contornando o limite nem truncando diferenças.
