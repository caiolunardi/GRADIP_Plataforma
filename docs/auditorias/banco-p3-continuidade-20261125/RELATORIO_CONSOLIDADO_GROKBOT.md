# GRADIP P3 — relatório consolidado do executor (Grokbot), até 25/11/2026 16h (horário de Brasília)

## 1. Cabeçalho (seção 8 do mandato)

| Campo | Registro |
|---|---|
| Autorização | Responsável pelo projeto GRADIP: mandato "GRADIP P3 no Docker" (24/11), mandato de continuidade (25/11) e encaminhamento `docs/auditorias/banco-p3-continuidade-20261125/ENCAMINHAMENTO_GROKBOT.md` em `8ba8438` (PR #26). |
| Finalidade | Defensiva: validar autenticação, autorização, expiração de sessão, filas, anexos e reconciliação do **próprio** sistema GRADIP, com fixtures próprias e dados fictícios. Os testes negativos verificam recusas esperadas e não atuam sobre terceiros. |
| Repositório | `caiolunardi/GRADIP_Plataforma` |
| Produto de referência | `5c8376cb7e91fdb9c7008b9771c09eafba9c30a4` (não alterado; nenhum deploy) |
| Ambiente remoto | Cloudflare D1 `gradip-homologacao` (conta e UUID conferidos contra a prova privada P2 em toda execução), Worker `gradip-banco-homologacao`, perfil Wrangler `gradip-institucional`. Produção não foi tocada. |
| Hosts | `<PC_TRABALHO>` (Windows; Docker Desktop com WSL 2 desde 25/11) e o Linux do executor. A Fase A de 24/11 rodou em outro PC do responsável, sem o material privado. |
| Fora do escopo, não executado | Produção, restauração de banco, merge, deploy, procedimento H37, login Google pelo executor. |
| Material privado | Configuração, IDs operacionais, backups, bookmarks, jornais e logs ficam em `%LOCALAPPDATA%\GRADIP\…` e em `D:\Projetos\_grokbot\privado`, fora do Git e fora dos contêineres. |

## 2. Resumo por tipo de evidência (um tipo não substitui outro)

| Tipo | Resultado |
|---|---|
| PASS local (nativo) | Executores: Linux 40/40 e Windows 40/40 em `42959f8`. GRA-2-A1 candidato: 184/184 (`test:banco`) e 86/86 (`test:frontend`), Linux. |
| PASS Docker sem rede | Fase A 24/11: 178/178 + 17/17 + contrato 7/7. Fase A 25/11 no `<PC_TRABALHO>`: 178/178 + 17/17. **Executores 25/11: 40/40**, `--network none --read-only`. |
| Prova remota no D1 | H43: leitura completa, H42/H43 OK. **B1: execução real, `CONFERIDA/PASS`, limpeza confirmada.** |
| Prova no navegador | Nenhuma nesta continuidade (as provas de navegador de H42/H43 são de 24/11, anteriores). |
| Efeito confirmado no Google | **Nenhum** nesta continuidade: 0 e-mails, 0 arquivos, 0 planilhas. |
| Propostos para encerramento (para revisão) | **H43, H-11, H-13** |

## 3. Fase A — laboratório Docker offline (PR #24, 24/11)

- `laboratorio/p3-docker/Rodar.ps1` na revisão `535e292`: imagem `gradip-p3-lab-a9358885:1`
  (`sha256:48173b58…0fca`), testes originais do produto 178/178 (140 casos), integração 17/17 (W01–W17,
  com navegador), contrato 7/7, rede `none`, sem credenciais montadas. Tentativa 1 interrompida por erro
  de invocação, preservada. Achado A-1 (baixo): `base_digest` nulo; o digest da base foi registrado
  a partir do log de build.
- Repetida em 25/11 no `<PC_TRABALHO>` com o laboratório em `42959f8`: imagem `gradip-p3-lab-ad812324:1`
  (`sha256:150469166870143eb211f7092f3ee105278f2cbb8b766363c8c8b93aca9e23af`), PASS, 178/178 + 17/17,
  `build_exit` 0, `execucao_exit` 0. O achado A-1 se repete.
- Alcance: só o laboratório local (Miniflare, Google simulado). Não fecha critério remoto.

## 4. Executores externos B1/B4/B5 (PR #25)

### 4.1 Correções da revisão externa
1. **Consulta e plano não escrevem:** `exigirSomenteLeitura` recusa SQL mutante ou com várias
   instruções em todo `consultar()`. `--apenas-conferir` recebe só uma visão somente leitura, sem
   `marcador`/`exportar` e com `aplicar` que sempre recusa. O adaptador local exige `{escrita:true}`.
2. **Autorização não clonável e amarrada ao alvo:** é emitida depois das conferências e ligada a um
   digest (conta, nome e UUID do D1, perfil, Worker, árvore do produto, prova P2, allowlist, lote,
   nível). A validade fica num `WeakMap` do módulo. Cópia, clone ou JSON são recusados. Tem uso único e
   é revogada quando a reconferência do alvo diverge. A configuração é congelada em profundidade.
3. **Falha propaga:** `resultado_geral` só é PASS com todos os casos executados OK e a limpeza
   confirmada. Exit codes: 0 plano/PASS, 1 recusa, 2 FAIL, 3 passo externo pendente. A limpeza roda no
   `finally`.
4. **Arquivo `--config` do Wrangler:** um arquivo exclusivo por instância (`wrangler-<uuid>.privado.json`,
   criado com `wx`, modo 0400). Ele é relido e comparado byte a byte com o alvo autorizado antes de cada
   chamada. Alteração, remoção ou troca por link impedem a chamada ao processo, em consulta e em escrita.
5. **Validação por lote:** o B1 não exige os blocos Google/Apps Script; B4/B5 exigem.
6. **GRA-2-A1 no B5:** com o produto original, H-45, H-40 e E-3 não recebem `PROPOSTA_DE_FECHO` em
   homologação (`PARCIAL_BLOQUEADO_GRA-2-A1`). H-35/H-36 não são afetados.

### 4.2 Testes
| Revisão | Ambiente | Resultado |
|---|---|---|
| `07f3d5f` | Linux, Windows | 34/34 (histórico) |
| `9336557` | Linux, Windows | 39/39 |
| **`42959f8`** | Linux; Windows nativo; **Docker sem rede** (`testes/Rodar-Testes.ps1`, imagem `150469…23af`, Node 24.11.1) | **40/40; 40/40; 40/40, exit 0** |

Ponta atual do PR #25: `fd1a872` (só documentos depois de `42959f8`).

## 5. GRA-2-A1 — correção candidata (PR #27, `06949b7`, sem merge/deploy)

- Defeito: `worker/banco/modulos/int.mjs:90` recusa `retorno` acima de 4000 caracteres. Uma página de
  conferência com **≥ 38 divergências** (código mais longo; ~41 com códigos mistos) nunca conclui, a
  reconciliação repete a página todo dia e nenhuma divergência dessa página é registrada.
- Candidata (só `int.mjs`): retorno acima de 4000 é aceito apenas para a tarefa
  `DRIVE.CONFERENCIA.EXECUTAR` gravada no D1, `EM_EXECUCAO`, com reserva e cliente válidos, e com cada
  diferença pertencendo à página. Todas as divergências são persistidas no mesmo batch, e
  `resultado_json` guarda um resumo de até 4000. O `INSERT` usa `DISTINCT`.
- Testes: 6 novos (41 e 100 divergências, fronteira, recusas 422/409, outros tipos, atomicidade).
  Controle negativo: os 6 falham contra o original. `test:banco` 184/184, `test:frontend` 86/86 (Linux).
  Docker e homologação: não executados.
- Afetados enquanto o original estiver publicado: H-45, H-40 e E-3. Independentes: H-35 e H-36.

## 6. H43 — consolidação (PR #28)

- Leitura D1 somente leitura em 25/11 12:35 pelo verificador original: H42 OK, H43 OK, catálogo 5/5,
  14 migrations, FK 0, 0 operações Google. JSON completo publicado sem alteração (SHA-256 da linha `8f05b815…7199d`).
- Ligação com 24/11: mesma fixture (plano inalterado; documento, carga auditada e uso/recusa
  `BILHETE_VENCIDO` iguais). Novo: `FALHA_TRANSFERENCIA` com alteração auditada pela rotina
  (`DOC.BILHETES.ENCERRAR`, `ROTINA_AGENDADA`) e divergência `TRANSFERENCIA_NAO_CONCLUIDA` com o mesmo
  instante de uma `INT.RECONCILIACAO.EXECUTAR` da rotina. Sem Drive registrado. Ausência no Drive
  provada em 24/11.
- Fecho proposto: **H43 ENCERRADO**. Limite: a ausência no Drive foi conferida antes da rotina.
- **Incidente (efeito local, declarado):** o verificador original grava no diretório de preparo que
  recebe. A leitura de 12:35 sobrescreveu `conferencia-retomada.json` e criou uma pasta de saídas no
  preparo P3 histórico. A versão anterior continua íntegra em outra pasta de saídas do mesmo preparo.
  `retomada-plano.json` e `retomada-ok.json` não mudaram. A leitura veio antes do encaminhamento que
  proíbe alterar os preparos históricos. Nada foi restaurado, para não haver segunda alteração.
  Mitigação: o preflight dos executores passou a receber só um **espelho** de 5 arquivos (conferido por
  SHA-256) em `%LOCALAPPDATA%\GRADIP\P3-externo`. Nenhuma execução posterior recebeu o preparo histórico.

## 7. B1 — H-11 e H-13 em homologação (25/11, 15:15–15:34)

**Gate:** só executado depois do PASS Docker 40/40. Configuração privada criada a partir da prova
P2, do espelho do preparo e dos planos privados. A identidade de teste é o Gmail de teste já admitido
no P3, com **0 perfis ativos**. As sessões são sintéticas (só o hash do token vai ao D1) e não
representam login Google. Os três perfis da conta administradora foram preservados (3 atribuições
ativas antes e depois).

**Jornal (tentativa 1, única):** guardas OK (produto limpo, conta/UUID conferem, Wrangler 4.162.0,
preflight `JA_APLICADA`, catálogo 5/5, 14 migrations, FK 0) → estado `VAZIO` → bookmark e export
privados (333330 bytes) → carga (9 instruções) → execução → conferência → limpeza.
`CONFERIDA/PASS`, exit 0. A interrupção da sessão do agente durante a espera não afetou o processo,
que terminou normalmente. Não houve segunda tentativa.

| Critério | Nível | Status | Obtido |
|---|---|---|---|
| H-11 | `HOST_SERVICO_REAL` (API hospedada + SQL remoto só leitura + cron real observado) | `PROPOSTA_DE_FECHO` | 202 antes do prazo; depois de 5 min, `ACE.SESSAO.ENCERRAR` → 403 `NEGADO/SESSAO_INVALIDA` e navegação → 401; negação auditada (1); a rotina agendada real encerrou com `EXPIRACAO` (evento alinhado com `encerrada_em`); prazo 5 min |
| H-13 | `HOST_SERVICO_REAL` (API hospedada + amostragem de `ultimo_uso_em`) | `PROPOSTA_DE_FECHO` | 18 sondas em 18,1 min; 3 mudanças observadas de `ultimo_uso_em`, intervalos 5,45/5,33/5,33 min (≤ 1 a cada 5 min); ≈ 9,9 linhas/h por sessão ativa |

**H-13, dois métodos:**
1. *Mudanças observadas* (amostragem do valor de `ultimo_uso_em` após cada requisição): 3 em 18,1 min.
2. *Escrita física no D1* (`wrangler d1 insights`, analytics da Cloudflare, somente leitura, janela de
   1 h, banco inteiro): a instrução `UPDATE ace_sessoes SET ultimo_uso_em … WHERE … ultimo_uso_em < agora − 5 min`
   rodou 27 vezes e escreveu **4 linhas** (sem índice sobre a coluna: 1 linha por atualização efetiva).
   A métrica é agregada por forma de consulta e não isola a fixture, então a 4.ª linha não é atribuível.
   Mesmo atribuindo as 4 às duas sessões sintéticas, fica dentro do critério.

**Limitação declarada:** o prazo de 5 min é da sessão sintética; `SESSAO_EQUIPE_MINUTOS` global
continua 480 e o Worker não foi alterado.

**Limpeza:** confirmada pela consulta de conferência (0 sessões abertas do plano, 1 evento de
limpeza, 0 perfis na identidade de teste). Nada foi apagado; a carga e a limpeza ficam auditadas.

**Efeitos remotos do B1:** 2 linhas em `ace_sessoes`; eventos `AUD.MANUTENCAO.REGISTRAR` (carga ×2,
limpeza ×1) com `aud_alteracoes`. Efeitos do próprio produto: negação auditada, encerramento pela
rotina, 3 atualizações de `ultimo_uso_em`, encerramento `SAIDA`.

## 8. Efeitos externos reais (toda a continuidade de 25/11)

| Sistema | Efeito |
|---|---|
| D1 homologação | Escritas apenas do B1 (acima), com bookmark e export antes. Leituras: H43, conferências, catálogo/FK, `d1 insights`. |
| Worker homologação | 21 requisições HTTP do B1 (1 + 18 navegações, 1 `ACE.SESSAO.ENCERRAR` e 1 navegação depois do prazo) com as sessões sintéticas. Nenhum deploy. |
| Google (Gmail, Drive, Sheets, Apps Script) | Nenhum. |
| Preparo histórico local | Incidente do §6 (sobrescrita de 1 arquivo-resumo e criação de 1 pasta de saídas). |
| GitHub | Commits e PRs #25, #27, #28 e este; nenhum merge. |

## 9. Pendências e critérios abertos

**Exigem ação do responsável (Google; o executor não faz login Google):**
1. Identificar no editor o projeto Apps Script de homologação e conferir as propriedades, sem alterar
   código ou implantação. Localmente só existe a URL de implantação do Web App, que não identifica o projeto.
2. B4: confirmar as 3 caixas próprias/de teste (PARA/CC/CCO) na allowlist do adaptador antes dos 2 envios.
3. B5: indicar ou autorizar a pasta isolada de teste no Drive (101+ arquivos fictícios gerados pelo
   executor) e o acesso de edição à planilha G-7 de homologação.
4. Opcional: conferência somente leitura do Drive para H43 depois da rotina.

**Decisão de revisão:** fechos propostos H43, H-11, H-13; diff do PR #27 (GRA-2-A1) e um eventual
encaminhamento para publicá-lo em homologação.

**Recorte B4/B5 (10 critérios; não é o saldo integral do P3):** H-31, H-33, H-34, H-44, H-47 (B4);
H-45, H-40, H-35, H-36, E-3 (B5), todos dependentes dos itens 1 a 3. H-45, H-40 e E-3 continuam sujeitos
ao GRA-2-A1 enquanto o produto original estiver publicado. H-38 continua roteiro; H30/H32/H41 não são
aprovados por roteiro.

> **Correção (25/11, rodada 121):** a versão anterior chamava os 10 de "critérios ainda abertos neste
> escopo", o que podia ser lido como saldo do P3. O saldo integral reconciliado pela revisão
> (`SALDO_INTEGRAL_121.json`) tem **36 abertos não condicionais**: 10 no recorte B4/B5 e 26 fora dele.
> O mapeamento dos 26 está em `grokbot/RELATORIO_RODADA121_GROKBOT.md`. A descrição do extrato B1
> também foi corrigida: ver `grokbot/ERRATA_B1_EXTRATO_20261125.md` (bytes originais publicados à parte).

## 10. Referências (revisões fixas)

- Encaminhamento: `8ba8438` (PR #26)
- Executores: PR #25, `fd1a872` (código `42959f8`)
- GRA-2-A1: PR #27, `06949b7`
- H43, B1 e continuidade: PR #28, `030d3b2` — `docs/auditorias/banco-p3-continuidade-20261125/grokbot/`
- Fase A: PR #24, `docs/auditorias/grokbot-p3-docker-20261124/`
