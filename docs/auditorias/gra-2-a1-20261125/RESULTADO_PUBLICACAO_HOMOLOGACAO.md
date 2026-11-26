# GRA-2-A1: publicação do candidato `06949b7` na homologação

**Publicado só no Worker `gradip-banco-homologacao`.** S0 PASS (leitura remota no D1 e HTTP sem escrita). S5 está coberto pelos testes local e Docker. S1 a S4 e S6 **não foram executados**: dependem do Google, do adaptador e da rotina diária. Este documento não substitui nenhuma das outras provas. O PASS local (Linux do Grokbot, 184/184 e 86/86), o PASS Docker (`RESULTADO_DOCKER.md`), a prova remota no D1 (este documento, S0), a prova no navegador (não produzida) e o efeito no Google (não produzido) continuam separados.

## Cabeçalho (seção 8)

- **Quem autoriza e finalidade:** o responsável pelo GRADIP, mensagens t22u e t26u, item 6, de 26/11/2026. O texto autoriza "publicar exclusivamente no Worker gradip-banco-homologacao o candidato 06949b7…", preservando segredos, variáveis, crons e esquema, sem migrations, merge, restauração de banco nem operação em produção. Finalidade defensiva: colocar em homologação a correção do nosso próprio Worker para o defeito GRA-2-A1 (retorno da conferência acima do limite deixava a tarefa presa).
- **Repositório e revisão:** `caiolunardi/GRADIP_Plataforma`, candidato `06949b7beeba4d1d2211ad755722e541b3b74e52` (PR #27), base `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`. O pacote seguido foi `PACOTE_PUBLICACAO_REVISAO.md` (commit `8d132aa`).
- **Ambiente:** a conta Cloudflare e o D1 `gradip-homologacao` da prova privada do P2. O Worker é `gradip-banco-homologacao`, só em `workers.dev`, sem rota e com um único ambiente (`homologacao`). Usado o PC do trabalho, Wrangler 4.162.0, perfil institucional.
- **Recursos e fixtures:** nenhuma fixture criada. Leituras no D1 de homologação e três requisições HTTP sem escrita (abaixo).
- **Operações autorizadas e efeitos externos:**
  - **Feito:**
    - Uma publicação (`wrangler deploy`), com tag `gra2a1-06949b7`. A publicação regravou os dois crons com os mesmos valores.
    - Leituras de D1, um bookmark de time travel e um export privado. Nenhum dos três altera o banco.
  - **Não feito:** migration, merge, restauração do D1, mudança de segredo, variável, cron ou esquema, produção, ciclo do adaptador ou consumo da fila.
- **Evidência e limitações:** os IDs de versão, o bookmark, o export, a configuração efetiva, as saídas do Wrangler e a fila completa ficam fora do Git. Estão em `%LOCALAPPDATA%\GRADIP\P3-homologacao\gra2a1-publicacao-20261126T130707Z\saidas\privado\`. Este documento não traz IDs, endereços nem tokens.

## Sequência (horário de Brasília, 26/11/2026)

1. **Clone separado.** Clone novo do GitHub em pasta própria, `checkout --detach` em `06949b7`, árvore limpa. O checkout `D:\Projetos\GRADIP_Plataforma` não foi usado nem tocado.
2. **Código conferido.**
   - HEAD igual ao SHA.
   - `int.mjs` com sha256 `6a459d0865840b4f96525b974073f2b88f142007222043940ce16665f24c9048`.
   - Em relação a `5c8376c`, só `worker/banco/modulos/int.mjs` muda dentro de `worker/`, `migrations/`, `adaptador/` e `wrangler.banco.jsonc`.
   - A conferência se repete no início de cada fase.
3. **Configuração efetiva.**
   - Gerada com `docs/banco/homologacao/p3_configuracao.mjs` a partir do `prova.json` do P2, fora do repositório. O sha256 do arquivo efetivo é `b4a10525e47805ceec5f16f03815c3fc328a2ef0cf89d5ec3c87242a3f17492c`.
   - Conferida contra a prova antes de **cada** chamada do Wrangler:
     - `account_id` igual à conta esperada;
     - binding `BANCO` com `database_name` `gradip-homologacao` e `database_id` igual ao UUID da prova;
     - nome do Worker `gradip-banco-homologacao` e `workers_dev` verdadeiro;
     - nenhuma rota e só o ambiente `homologacao`;
     - `main` no clone conferido;
     - crons `*/5 * * * *` e `15 9 * * *`.
   - O hash do arquivo também foi conferido antes de cada chamada.
   - O `whoami` do perfil mostra a conta da prova.
4. **Dry-run e comparação com a versão no ar (10:09).**
   - Havia 1 deployment, com 100% numa versão. Essa versão foi criada pela publicação de 23/11, e o registro privado dessa publicação mostra os mesmos dois crons.
   - **Bindings:** os 14 da versão no ar (`versions view`) são iguais aos do arquivo efetivo mais os segredos: 8 variáveis com os mesmos valores, D1 `BANCO` com o UUID da prova e 5 segredos.
   - **Segredos:** `secret list` mostra os 5 esperados (só nomes): `ADAPTADOR_AUDIENCIAS`, `DOMINIOS_PERMITIDOS`, `GOOGLE_CLIENTES`, `IMPRESSAO_CHAVE`, `ORIGENS`.
   - **Compatibilidade:** a data de compatibilidade é a mesma (2026-11-13).
   - **Dry-run:** OK, e o pacote gerado contém a correção (`RETORNO_ACIMA_DO_LIMITE`).
   - **Resultado:** nenhuma diferença em crons, variáveis, bindings ou segredos, portanto não houve parada.
5. **Antes de qualquer escrita (10:09).**
   - ID da versão anterior registrado em `estado-fases.json` (chave `anterior`).
   - Bookmark de time travel em `bookmark-antes.json`.
   - Export do D1 em `export-antes.sql`: 351.145 bytes, sha256 `aaed55e6…7b29`.
   - Retrato da fila (próxima seção).
6. **Publicação (10:10:11 a 10:10:28).**
   - Repetidos antes: hash do arquivo efetivo, versão no ar igual à registrada e segredos 5/5.
   - `wrangler deploy --tag gra2a1-06949b7`.
   - Nova versão com 100% do tráfego. O ID está em `estado-fases.json` (chave `novo`).
7. **S0, logo depois** (próxima seção).

## Retrato da fila antes da publicação (só leitura, nada consumido)

A fila tinha **6** tarefas `PENDENTE`, não 4. A rotina das 06:15 de 26/11 criou mais um par antes da publicação, na versão antiga. Todas têm 0 tentativas, nenhuma reserva e nenhum erro. A versão sanitizada está em `saidas/fila-antes.sanitizada.json` (sha256 `efd321d2…2ab9`). A versão completa, com IDs, origem e payload, está em `privado/fila-antes.privado.json`.

| Criada em (horário de Brasília) | Tipo | Payload (chaves, bytes) | Origem (evento no mesmo instante) |
|---|---|---|---|
| 24/11 06:15:06 | `AUD.ANCORA.EXPORTAR` | `evento_seq`, `hash`; 91 | `AUD.ANCORA.CRIAR`, `ROTINA_AGENDADA`, SUCESSO |
| 24/11 06:15:07 | `DRIVE.CONFERENCIA.EXECUTAR` | `itens`, `cobertura`; 525 | `INT.RECONCILIACAO.EXECUTAR`, `ROTINA_AGENDADA`, SUCESSO |
| 25/11 06:15:06 | `AUD.ANCORA.EXPORTAR` | `evento_seq`, `hash`; 92 | `AUD.ANCORA.CRIAR`, `ROTINA_AGENDADA`, SUCESSO |
| 25/11 06:15:06 | `DRIVE.CONFERENCIA.EXECUTAR` | `itens`, `cobertura`; 1371 | `INT.RECONCILIACAO.EXECUTAR`, `ROTINA_AGENDADA`, SUCESSO |
| 26/11 06:15:07 | `AUD.ANCORA.EXPORTAR` | `evento_seq`, `hash`; 92 | `AUD.ANCORA.CRIAR`, `ROTINA_AGENDADA`, SUCESSO |
| 26/11 06:15:08 | `DRIVE.CONFERENCIA.EXECUTAR` | `itens`, `cobertura`; 1371 | `INT.RECONCILIACAO.EXECUTAR`, `ROTINA_AGENDADA`, SUCESSO |

**Origem:** todas vêm da rotina agendada `15 9 * * *` (06:15 em São Paulo), não de um operador. Elas se acumulam porque o adaptador não reservou nenhuma tarefa desde 24/11. A conferência mais recente tem 8 itens, ciclo 1, `repetida` 1 e `fim` 1.

## Smoke

| Item | Resultado | Evidência |
|---|---|---|
| **S0** | **PASS** (remoto, leitura) | Ver o detalhe abaixo. |
| S1 | **Não executado** | Precisa do Google e do adaptador. |
| S2 | **Não executado** | Precisa do Google, do adaptador e do Drive de ensaio. |
| S3 | **Não executado** | Depende de S2 e da rotina do dia seguinte. |
| S4 | **Não executado** | Depende de S2 e S3. |
| S5 | **Coberto fora do remoto** (como previsto no pacote) | As recusas 422 e 409 estão provadas no PASS local e no PASS Docker. Não houve retorno forjado na homologação. |
| S6 | **Nada a limpar** | Nenhuma fixture foi criada e o Drive não foi tocado. |

**Detalhe de S0:**

- **Versão no ar:** a vigente é a nova (100%), diferente da anterior, com a anotação `workers/tag` = `gra2a1-06949b7`.
- **Configuração preservada:** os 14 bindings da nova versão são iguais aos da anterior, e os segredos continuam 5/5.
- **D1:** catálogo 5/5, 14 migrations, 0 violações de FK.
- **Fila:** intacta (mesmos IDs, estados, versões e tentativas).
- **Contagens antes e depois da publicação**, iguais:
  - tarefas: `AUD.ANCORA.EXPORTAR` PENDENTE 3, `DRIVE.CONFERENCIA.EXECUTAR` PENDENTE 3, `DRIVE.PASTA.CRIAR` CONCLUIDA 1;
  - divergência `TRANSFERENCIA_NAO_CONCLUIDA` ABERTA 1;
  - documentos: `NO_DRIVE` 7, `FALHA_TRANSFERENCIA` 4;
  - eventos de auditoria: 129;
  - conferências com resultado resumido: 0.
- **HTTP:**
  - OPTIONS `/api/sessao` com a origem de cada portal: 204, com CORS e credenciais. São 2 requisições, ambas OK.
  - POST `/api/sessao` com credencial fictícia: 401 `TOKEN_MALFORMADO`. Esse token é recusado antes do banco.
  - Os eventos ficaram inalterados depois do HTTP.

**Limite de S0:** o hash do código publicado foi provado pela origem e não por leitura do conteúdo remoto. O que se sabe:

- o pacote saiu do clone conferido, com o `int.mjs` do candidato, imediatamente antes do deploy;
- o pacote do dry-run contém a correção;
- a versão no ar leva a tag do candidato.

O Wrangler 4 não devolve o conteúdo da versão publicada. Por isso, a comparação direta do hash remoto não foi feita.

## O que falta para S1 a S4 e S6 (depende do Google)

1. **Diagnosticar a origem da fila antes de qualquer ciclo do adaptador.** As 6 tarefas acima seriam consumidas pelo primeiro ciclo.
   - Decidir se as três `AUD.ANCORA.EXPORTAR` e as três `DRIVE.CONFERENCIA.EXECUTAR` acumuladas devem ser processadas como estão.
   - A conferência mais antiga (24/11) foi criada pela versão anterior. O limite do retorno vale no retorno, então a versão nova também a trata.
2. **Sessão Google da conta de execução e cliente do adaptador** (Apps Script) já admitidos. Isso está na outra frente do mandato.
3. **S1:** rodar o adaptador uma vez. Esperado: tarefa `CONCLUIDA`, `resultado_json` igual ao retorno inteiro e divergências exatas.
4. **S2:** com os documentos fictícios `NO_DRIVE` do plano privado (B5), tirar do lugar 41 ou mais de uma mesma página no Drive de ensaio. Depois, esperar a rotina das 06:15 e rodar o adaptador. Esperado: `CONCLUIDA`, divergências novas iguais às diferenças sem repetição, e `resumido` no `resultado_json` se passar de 4000 caracteres.
5. **S3 e S4:** ler o D1 após a rotina do dia seguinte e após uma nova execução no mesmo dia.
6. **S6:** restaurar os arquivos de ensaio no Drive e tratar as divergências de fixture conforme o plano privado.

A rotina diária continua ativa e vai criar mais um par de tarefas às 06:15 de cada dia. Isso é efeito normal do sistema, sem relação com esta publicação.

## Reversão

Não houve falha, portanto não houve reversão. Se for preciso reverter, o caminho é `wrangler rollback` para a versão anterior, cujo ID está em `estado-fases.json` (instrução em `privado/REVERSAO.txt`), ou publicar `5c8376c` pela mesma configuração efetiva. O D1 não deve ser restaurado automaticamente. O bookmark e o export existem só como garantia.

## Arquivos privados (fora do Git)

| Arquivo em `saidas\privado\` | Conteúdo |
|---|---|
| `estado-fases.json` | Versão anterior, versão nova, horários e hash da configuração |
| `wrangler.efetivo.jsonc` | Configuração efetiva |
| `bookmark-antes.json` e `export-antes.sql` | Bookmark de time travel e export do D1 |
| `fila-antes.privado.json` e `fila-depois.privado.json` | Fila completa |
| `conferir-*`, `publicar-*`, `depois-*` (`.stdout.txt` e `.stderr.txt`) | Saídas do Wrangler |

O roteiro usado, `publicar_gra2a1.mjs` (sha256 `d3971a98…02cb`), fica na pasta da rodada. Ele contém o subdomínio e, por isso, não está no Git.
