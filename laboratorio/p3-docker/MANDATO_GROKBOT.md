# Mandato de execução — GRADIP P3 no Docker

**Destinatário:** Grokbot com acesso autorizado ao PC do responsável e ao Docker Desktop.

**Objetivo:** assumir a operação das baterias, executar o laboratório reproduzível, automatizar os lotes externos que forem viáveis e entregar relatório verificável. O responsável não deve ter que alternar PowerShell, contas e Console por caso. Trabalhe com rigor e autonomia, sem economizar esforço na investigação de uma falha. Não reduza exigências para produzir PASS.

## 1. Autorização e fronteira

Caio autorizou a mudança para Docker e a preparação/execução automatizada dos testes. Pode criar clones/branches próprios, imagem e contêiner isolados, fixtures fictícias e relatórios; pode corrigir o **harness de testes** em branch própria e repetir localmente até concluir. Pode usar a homologação já configurada nos lotes autorizados e com as guardas abaixo, no host. Não peça aprovação para cada comando reversível necessário dentro desse escopo.

Não há autorização neste mandato para: alterar produto ou migration, fazer merge, publicar Worker/Web App, abrir produção, trocar segredo/cliente OAuth/política, migrar planilhas reais, restaurar D1 existente ou começar os formulários. Achado no produto vira relatório/PR proposto, não correção silenciosa durante a prova. Recuperação H37 exige aprovação específica do plano, alvo e ponto escolhidos.

Não misture este projeto com Lunaris Licita/Acervo/Hermes ou outros ambientes do PC. Nenhum `docker system prune`, limpeza global, remoção de volumes de terceiros ou montagem do socket Docker.

## 2. Fontes e leitura inicial

Repositório privado: `https://github.com/caiolunardi/GRADIP_Plataforma`.

Branch de preparação: `audit/chatgpt-p3-docker-20261124`, derivada de `audit/chatgpt-p0-banco-claude-20261115` em `495dde0feb16ca561baeedb7e611659e736a4e60`. O prompt que acompanha este documento informa o **SHA exato do laboratório**: use-o como revisão imutável inicial, não uma ponta futura sem conferir o diff.

Produto imutável: **`5c8376cb7e91fdb9c7008b9771c09eafba9c30a4`**. A revisão do laboratório é diferente da revisão do produto; registre ambas.

Leia, nesta ordem:

1. Eventual `AGENTS.md` aplicável; `Contexto/README.md`, `HANDOFF_2026-11-13.md`, `ATUAL.md`, `DECISOES.md`, `PENDENCIAS.md` e a rodada 120.
2. `laboratorio/p3-docker/README.md`, `PLANO_EXTERNO.md`, `cobertura.json`, `VALIDACAO_PREPARO.json`, Dockerfile, Compose, `Rodar.ps1` e o executor.
3. `docs/auditorias/banco-p3-20261123/MATRIZ_P3_REMOTA.json/.md`; evidências citadas na linha que você vai complementar.
4. No produto fixado: `docs/banco/ensaios/P3_HOMOLOGACAO.md`, `P3.md`, `docs/banco/PLANO_IMPLEMENTACAO.md`, autenticação/permissões, integrações e os módulos/testes pertinentes.

Entenda o critério antes de executá-lo. A matriz atual contém 54 H e 7 E: **20 H já encerrados**, **34 H abertos**, **5 E pendentes** e **E6 condicional**. H31/H43 são parciais. E4 já está encerrado. Não refaça os 20 H só porque começou outro executor.

## 3. Preparação do PC e Git

Origem local: `D:\Projetos\GRADIP_Plataforma`. Preserve o worktree e as alterações do responsável. Inspecione estado/branches sem reset/clean/checkout forçado nele. Use clone separado para a revisão do laboratório. Se o objeto não existir localmente, faça apenas `git fetch` da branch de auditoria; não integre mudanças à branch de trabalho do responsável.

No clone privado, confira o SHA do laboratório, crie branch de execução `audit/grokbot-p3-docker-<data>-<sufixo>` e leia as fontes acima. O código original do produto será clonado pelo script com `.git` autossuficiente, sem hardlinks, fixado em LF. Não substitua isso por worktree cujo `.git` aponte para caminho Windows inacessível no contêiner.

Confira Docker Desktop, engine Linux, Compose v2, espaço e memória. Pode iniciar o Docker Desktop. Não reinstale, atualize ou reinicialize o sistema desnecessariamente. Se o daemon/WSL exigir intervenção humana, explique uma única ação específica e continue toda tarefa independente. Não exponha Docker por TCP.

## 4. Fase A — executar tudo localmente

Execute do checkout limpo/commitado do laboratório:

```powershell
& '<checkout-do-laboratorio>\laboratorio\p3-docker\Rodar.ps1' -Repositorio 'D:\Projetos\GRADIP_Plataforma'
```

Substitua apenas o caminho do checkout. Não use `-ExecutionPolicy Bypass` global nem altere a política permanente. Se a política da sessão bloquear um arquivo já inspecionado, use a execução de ScriptBlock em memória ou uma exceção apenas no processo, preservando parâmetros e `PSScriptRoot`; registre a escolha.

O script cria `%LOCALAPPDATA%\GRADIP\P3-docker\rodada-*`, constrói a imagem e executa todos os gates. **Build pode usar Internet; execução não.** Não acrescente rede, mounts de credenciais, portas, `privileged`, `SYS_ADMIN` ou volume de produção para fazer passar. O Chromium visita somente os servidores locais do teste. Não use sessão Google real nessa fase.

Durante a execução, leia as mensagens de atividade e examine os logs privados. Ausência de saída por poucos segundos não justifica matar uma bateria. Use os timeouts do executor; diagnostique processos quando realmente excedidos. Ao fim, confira:

- `host.json`: SHA do laboratório, engine/contexto local, imagem, build/execução com exit 0.
- `summary.json`: todos os gates PASS, 178/178 originais, 140 casos, 17/17 integrações e `docker_validado_nesta_execucao: true`.
- `base/etapas.jsonl`: 11 etapas; catálogos local/expansão 5/5; 14 migrations e FK zero.
- `contrato.tap`: 7/7 controles, sem skip/todo/cancelamento.
- `integracao/integracao.json`: navegador executado, nenhum passo omitido, Google simulado declarado.
- Hashes, fonte original preservada e nenhum efeito externo.

O Docker local não é prova de Google real, cron Cloudflare, cotas, `hd`, Time Travel ou CPU hospedada. A página Chromium do laboratório testa transporte da API; não prova formulários acadêmicos funcionais.

### Falhas da fase A

Não devolva ao responsável um comando avulso para ele depurar. Leia o log, localize a causa e classifique: ambiente, harness, produto ou dependência externa.

- **Ambiente/harness:** corrija apenas `laboratorio/p3-docker/*` em sua branch, com diff explícito. Preserve produto, critérios, versão de referência e evidências anteriores. Commit antes da nova rodada. Repita primeiro o gate afetado; quando passar, faça uma rodada completa em pasta nova. Registre tentativas e SHA final.
- **Versão/imagem indisponível:** não troque versões silenciosamente. Investigue imagem/tag/digest, lockfile e compatibilidade. Uma troca necessária de ferramenta exige justificativa e relatório de diferença, sem chamar a revisão anterior de aprovada.
- **Produto:** preserve a falha, caso mínimo e provas; não contorne a guarda, retire teste, altere expected, acelere relógio remoto ou modifique o módulo para passar.
- **Retomada:** nenhum arquivo de resultado antigo pode contar como prova da nova execução. Diretórios falhos não são sobrescritos.

O preparador não tem Docker neste ambiente. `VALIDACAO_PREPARO.json` distingue testes diretos de build/run Docker. O primeiro PASS Docker deve ser demonstrado por você; não presumido.

## 5. Fase B — consolidar evidência já existente

Somente depois da fase A, no **host**, use o preparo privado já existente:

```text
%LOCALAPPDATA%\GRADIP\P3-homologacao\preparo-14333259e87147cb933988c1d72c9f2c
%LOCALAPPDATA%\GRADIP\P2-homologacao
```

Essas pastas têm material privado. Não as copie para o Git/Docker. Não imprima seu conteúdo, tokens ou chaves. Configuração e provas de alvo podem ser lidas pelo verificador original, sem expor valores no relatório.

Execute `Conferir-H43.ps1 -Saidas <nova-pasta-privada>`. O script reutiliza somente leitura do D1 e as guardas do ensaio anterior. Se H43 vier OK, associe a prova às evidências Drive anteriores e proponha o fecho para revisão. Se continuar aguardando rotina, registre a pendência e siga as tarefas independentes; não recrie a carga e não substitua a rotina natural por uma chamada manual sem declarar isso.

## 6. Fase C — assumir os lotes externos viáveis

Use `PLANO_EXTERNO.md` como ordem de trabalho. O Docker não recebe credenciais; os conectores a serviços reais ficam no host com a sessão institucional existente. Prepare drivers por lote e teste-os localmente **antes** de tocar na homologação. Reutilize o núcleo e o SQL originais; agrupe recurso, execução e conferência em um único fluxo retomável.

Priorize: B1 tempo/sessões, B4 fila/Google e B5 auditoria/reconciliação. Inicie esperas reais cedo e faça trabalho independente enquanto elas passam. B2/B3 usam contas reais de teste; reúna todas as dependências de contas/consentimento numa única solicitação, só depois de consultar o que já existe no PC. Não peça que o responsável cole tokens, copie IDs privados para chat ou rode Console por caso.

As guardas do plano externo são obrigatórias: conta/UUID/produto/fontes, backup/bookmark antes de escrita, fixture auditada, preservação de perfis externos, cleanup confirmado e método de prova explícito. Nunca confirme destino só pelo nome `gradip-homologacao`.

Alvos permitidos já configurados:

```text
Worker: https://gradip-banco-homologacao.gradip-usp.workers.dev
Equipe: https://gradip-servidores-beta.gradip-usp.workers.dev
Aluno: https://gradip-plataforma-beta.gradip-usp.workers.dev
Perfil Wrangler: gradip-institucional
D1: gradip-homologacao (UUID deve conferir com a prova privada)
```

Não publicar o `worker-laboratorio.mjs` ou seus endpoints `/__lab`. As barreiras remotas usam os procedimentos originais admitidos pelo projeto e declaram se a prova foi API hospedada ou serviço original/SQL remoto. Não apresentar uma prova como a outra.

O Apps Script de homologação e os recursos de teste já configurados podem ser usados para executar os ensaios. Pode criar arquivos de **ensaio** no projeto de homologação pelo editor/CLASP e removê-los depois conforme plano; preservar `Codigo.js`, `Nucleo.js`, manifesto, deploy e propriedades de configuração originais. Se não conseguir identificar inequivocamente o projeto de homologação pelos preparos, não escolha um script pela aparência/nome: registre a dependência. Nunca dar `clasp push` indiscriminado sobre projeto com códigos não sincronizados.

Enviar mensagens reais é permitido apenas nos casos previstos do ensaio e para caixas **do próprio responsável/testes autorizados**, já verificadas na allowlist privada. Não enviar para alunos, servidores, colegas ou listas. Conteúdo inteiramente fictício, assunto marcado de ensaio, número de envios limitado ao cenário; não esgotar cotas. Para H44 é necessária a conferência real de PARA/CC/CCO; o simulador não a substitui.

`ENVIO_DIRETO` permanece ausente. Os ensaios de envio direto já passaram; não há motivo para reabri-lo nesta rodada. Não revogue a admissão de teste até concluir tudo que depende dela; H04e/f/H12/H48 têm sequência própria. Não altere a conta administradora real nem seus três perfis.

H37 fica como dependência de autorização específica. H39 pode permanecer pendente conforme o roteiro. E1/E2/E5/E7 exigem dados reais; programe/colete o que for permitido sem criar rotina permanente ou esgotar cota. E6 não é ativado sem sua condição.

Se uma dependência externa impedir um lote, marque os critérios afetados nominalmente e prossiga nos demais. Não execute apenas testes fáceis e anuncie P3 concluída. Não conte a implementação futura de um driver como teste executado.

## 7. Evidências e publicação do relatório

Guarde logs brutos, planos, backups, exports, IDs operacionais, conteúdo de mensagem e credenciais somente no diretório privado. Não publique `.env`, `.dev.vars`, `.clasp.json`, tokens, cookies, client secrets, códigos de autorização, arquivo de conta Google, bancos/exports ou capturas com dados reais.

Preparar um pacote sanitizado com:

1. `RELATORIO_GROKBOT.md`: resultado e alcance; SHAs laboratório/produto; SO/engine, Node e ferramentas; imagem/digest; gates, tempos e tentativas; achados com evidência e severidade; ausência/presença de efeito remoto; limpeza e limitações.
2. `summary.json` e `host.json` sanitizados; `cobertura-resultados.json`; JSON de integração com contagens/booleans. Caminhos pessoais substituídos por marcadores, sem alterar status ou valores de teste.
3. Hashes dos logs privados e dos artefatos publicados, identificando quais bytes cada hash representa. Preservar hash original e hash da versão sanitizada separadamente.
4. Para cada H/E novo: status esperado/obtido, nível local/host/serviço real, provas D1/Google/navegador exigidas, origem da evidência, estado da limpeza, dependência residual. Antes/depois da matriz, preservando os 20 fechos anteriores.
5. Contagem de intervenções humanas realmente necessárias. A meta de ≥70% menos operação manual não é licença para reclassificar simulação como homologação.

Revise o pacote por conteúdo sensível antes do commit. Publique apenas relatório/harness em **branch e PR próprios**, sem merge, contra `audit/chatgpt-p3-docker-20261124`; o corpo do PR deve declarar o produto testado e todo limite. Se GitHub não estiver autenticado, preserve o relatório local e informe esse bloqueio; não invente URL de PR.

Não substitua as evidências históricas. Os resultados remotos novos são propostas de fecho para revisão independente; não dê aceite integral P3 nem P4 por conta própria.

## 8. Resposta final ao responsável

Entregue uma resposta curta com:

- PASS/FAIL/BLOQUEADO do laboratório Docker, contagens e SHA exato.
- Link do PR e relatório sanitizado, ou caminho local real se publicação bloqueada.
- Quais critérios ganharam prova remota nova, quais ainda dependem de conta/tempo/decisão e qual a próxima ação única.
- Se houve mudança no produto, deploy, produção, restauração ou efeito Google; esperado: nenhum na fase A e somente fixtures autorizadas nas fases externas.

Se o laboratório falhar, diga qual gate e o que você fez para diagnosticá-lo. Não repasse uma nova bateria de comandos manuais ao responsável.
