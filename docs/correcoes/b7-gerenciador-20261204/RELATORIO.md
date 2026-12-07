# B7 — pedidos no gerenciador correto

**Data:** 04/12/2026, horário de Brasília. **Base:** `d5f3d475c41e5f219b1bb30da8b579d4a3fa266d`, árvore `9f4d5c3d9a9a68ef584a13909cc1fe5c1b046e72`. Continuação do PR #73, branch `feat/b7-colacao-diplomas-20261203`.

**Resultado local:** corrigida a jornada da equipe desde a notificação até a identificação e a abertura do processo. Pedidos já recebidos aparecem no gerenciador, inclusive o ensaio da conta mestre sem vínculo de aluno. Não precisam ser reenviados. A publicação dos Workers e a conferência do responsável são posteriores; este relatório não comprova a versão atualmente publicada nem homologa Google real.

## Problemas e correções

| Problema | Causa confirmada no código/teste local | Correção e efeito para a equipe |
|---|---|---|
| Aviso COL levava à Comunidade | A tarefa de identificação apontava para a rota genérica `pessoas`, que abre a Comunidade, em vez do atendimento COL. | Avisos COL apontam para Diplomas. Identificação e bloqueio abrem **Pedidos recebidos** com a situação correspondente. Roteamento conserva somente parâmetros admitidos. |
| Pendência não aparecia em Diplomas na barra lateral | A tarefa COL era atribuída ao módulo `pessoas` no cálculo de selos. | Contagem atribuída a Diplomas e, pela navegação já existente, à categoria **Formação e conclusão**. Leitores de Diplomas também veem a pendência; isso não lhes dá edição de Pessoas. |
| Colação filtrada mostrava zero processos apesar do protocolo recebido | A lista principal consultava somente `dip_processos`. Pedido com identificação pendente ainda não tem processo, conforme a regra vigente. | A mesma tela oferece **Pedidos aguardando encaminhamento**, com filtros de colação e busca e paginação própria. O pedido pode ser aberto antes de existir processo. A etapa continua sendo filtro apenas de processos, com explicação na tela. |
| Linhas/páginas podiam repetir um pedido | A subconsulta de retorno usava o mesmo alias `s` da lista externa; a comparação do ID deixava de correlacionar a linha externa. O teste de 52 pedidos retornava só um ID distinto na base anterior. | Alias externo distinto, mantendo correspondência entre linha, protocolo, conteúdo e pedido. O teste verifica as duas páginas, 52 IDs distintos e conteúdo persistido de cada um. |
| Contagem da identificação filtrada era global | A lista aceitava ID de pedido, mas seu total não aplicava esse ID. | Total e linhas aplicam o mesmo filtro; um detalhe não oferece paginação de outros pedidos. |
| Clique seguinte podia ser ignorado durante consulta | A tela B7 já recusava outro evento enquanto uma ação estava em curso, mas os controles continuavam aparentemente disponíveis. O navegador reproduziu isso após aplicar filtros. | O contêiner fica temporariamente `inert` e com `aria-busy`, com remoção ao terminar ou trocar a sessão e recuperação de foco. O teste segura a resposta local para verificar esse intervalo explicitamente. |

A descrição do PDF foi confirmada por inspeção e reproduções locais. Não se inferiu que o pedido real tivesse sido apagado: não foi consultado banco remoto. O caso local prova a mesma combinação de protocolo recebido, identificação pendente e nenhum processo criado.

## Conferência de identidade no próprio gerenciador

**Conferir pedido → Conferir identificação** mostra a conferência da fila de Pessoas restrita ao pedido escolhido. Busca de pessoa, vinculação, criação explícita, rejeição, versão e motivo reutilizam o código e as operações já existentes. A autorização continua exigindo edição de Pessoas; acesso somente a Diplomas permite consultar o pedido e informa a necessidade da equipe autorizada.

A confirmação relê o encaminhamento e o detalhe do pedido. Havendo processo ativo, **Abrir processo do pedido** abre a ficha. Um bloqueio permanece visível com sua causa e opções de vinculação/reprocessamento já existentes; o protocolo não é apresentado como confirmação de identidade nem como conclusão acadêmica. A fila geral em Pessoas continua disponível.

O filtro de **Pedidos recebidos** agora combina colação, situação e nome/número USP. A busca contempla também o nome declarado antes de existir cadastro, com tratamento de acentos comuns em português, e o cadastro confirmado. Rejeitados, cancelados e concluídos permanecem consultáveis no histórico; a entrada principal de pendências exclui os estados encerrados e pedidos já associados a processo ativo.

Não foram alteradas as decisões de login alternativo, destinatários de e-mail, pasta institucional, conferência humana, retenção de correções, históricos escolares exclusivos da equipe ou marca persistida de ensaio. Não se cria pessoa/processo para fazer a listagem aparecer.

## Evidências e resultados

| Verificação executada | Resultado |
|---|---|
| Dez testes novos, árvore anterior `d5f3d47` | **1/10**; nove falhas demonstram os comportamentos corrigidos |
| Os mesmos dez testes, código corrigido | **10/10** |
| Banco completo | **371/371** |
| B7 direcionada, incluindo seis novos testes de banco | **103/103** |
| Interface, incluindo quatro testes novos | **186/186** |
| Auditoria original do Grok | **14/14**, arquivos sem alteração |
| Operador e login alternativo | **28/28** |
| Duas jornadas completas no Chromium | **2/2** |
| Conferência de migrations | **162/162**, 31 migrations |
| DDL | **51 cenários, 15 planos**, tudo conferido |
| Mapa de campos | **893 colunas**, de acordo com DDL |
| Sintaxe | **329/329**, incluindo Apps Script |
| Builds aluno/equipe | **saída 0** |
| Diferença com a base e arquivos independentes | `git diff --check` sem erro; auditoria original, migrations, DDL, Apps Script e dependências preservados |

As suítes se sobrepõem: não somar as contagens como testes independentes. O teste de filtros inválidos já passa na base anterior; os outros nove do novo recorte falham nela. Comparação local usa worktree da mesma árvore da base remota e as mesmas dependências do lockfile, que não mudou.

### O que o navegador percorreu

1. Jornada extensa começa sem calendário/referência COL; equipe configura pela tela e aluna sem cadastro confirmado envia RG/certidão. Resposta perdida e retomada de anexo permanecem cobertas.
2. Equipe abre a central da conta, atualiza os avisos e confere o link COL; verifica o selo em Diplomas e Formação e conclusão, sem selo COL em Pessoas. O clique abre a lista de pedidos com identificação pendente.
3. Volta à tela principal, filtra a colação, encontra o pedido sem processo e abre seu detalhe. Uma resposta de consulta é suspensa localmente para provar a sinalização/bloqueio de interação; depois é liberada.
4. Confere a identidade no próprio Diplomas, escolhe explicitamente a pessoa, registra motivo e abre o processo resultante. A jornada continua pelas quatro etapas, PDF.js real com PDF sintético, histórico enviado pela equipe, documentos, avisos simulados e acompanhamento do aluno.
5. A outra jornada usa a conta mestre com `COL_LIBERADO=0`: envia o ensaio, encontra o pedido no gerenciador pelo semestre, abre o detalhe e confirma a persistência após recarga, sem criar processo automaticamente. Mantém também calendário, respostas condicionais, operação repetida, reabertura e recusa de outra conta.

## Reprodução das verificações

Node.js 24.22.3; npm 11.19.1. Os comandos abaixo são locais, na raiz do repositório, com dependências instaladas pelo lockfile. `GRADIP_MODELO` é apenas um modelo D1 local já migrado para acelerar as cópias de cada teste; sem a variável, as ferramentas preparam um modelo local novo.

```sh
npm ci
node --test --test-concurrency=1 tests/frontend/diplomas-entrada.test.mjs tests/banco/p4_col_gerenciador.test.mjs
npm run test:banco
npm run test:b7
npm run test:frontend
npm run test:b7:auditoria
npm run test:b7:e2e
node --test laboratorio/trt-demo/operador.test.mjs laboratorio/pessoas-reais/atualizar-portal.test.mjs laboratorio/pessoas-reais/login-alternativo.test.mjs laboratorio/pessoas-reais/trt-liberacao.test.mjs
node docs/banco/ferramentas/migracoes.mjs conferir
node --no-warnings docs/banco/ferramentas/ddl.mjs conferir
node --no-warnings docs/banco/ferramentas/ddl.mjs campos --conferir
npm run build:aluno
npm run build:servidores
git diff --check
```

Para Chromium, usar a instalação local do Playwright ou informar seu executável em `PLAYWRIGHT_CHROMIUM_EXECUTABLE`. Nesta execução, o binário local do Chromium foi preparado em diretório temporário, sem serviço externo. Para sintaxe, os 329 arquivos `.js/.mjs/.cjs/.gs` listados em `evidencias/sintaxe.log` foram enviados individualmente a `node --input-type=module --check`, sem executar o conteúdo.

Para o antes/depois, criar worktree da base `d5f3d47`, copiar **somente** os dois arquivos de testes novos e executar o primeiro comando de testes com as mesmas dependências. Não modificar a implementação antiga nem os testes independentes originais. `antes.log` e `direcionado.log` conservam os resultados, inclusive as falhas esperadas do antes.

[Índice de comandos e resultados](COMANDOS_E_RESULTADOS.md). As saídas em `evidencias/` têm caminhos locais substituídos por marcadores e sequências ANSI removidas. `fontes-sha256.json` identifica o conteúdo testado; `SHA256SUMS` permite conferir o pacote. O PDF e as capturas com dados reais do responsável não foram copiados para o Git.

## Publicação e conferência pelo responsável

Republicar os dois Workers pelo commit fixado desta correção usando o fluxo já existente `ImportarPessoas.ps1 -AtualizarPortais`. Esta rodada não altera migration, DDL, mapa de campos, Apps Script, escopo OAuth, acionador, dependência ou configuração real. Não é necessário reenviar pedidos já registrados nem importar Pessoas novamente.

Após a publicação, conferir o aviso COL no perfil, selo em Formação e conclusão → Diplomas, filtro da colação e abertura do pedido existente. A identificação pendente deve permanecer pendente até uma decisão explícita da equipe. Quem tem permissão de Pessoas pode conferir ali e abrir o processo resultante; a conta com consulta em Diplomas não ganha essa decisão.

## Limites

- Não foi verificado o estado do banco/contas/Workers atualmente publicados. O ensaio descrito é local e não executou e-mail, Drive, Docs ou Gmail institucionais reais.
- O parecer independente anterior aprova o `7c19378`; os acréscimos posteriores, incluindo esta rodada, não herdam automaticamente esse parecer. PR permanece aberto para revisão/aceite.
- PDF do Júpiter real, modelos, signatário, cerimônia, destinatários/cotas reais e reconciliação de documentos antigos sem resumo/tamanho continuam na homologação operacional já registrada.
- A consulta foi testada com múltiplos pedidos e duas páginas, não como ensaio de carga institucional. Não se alega medição de desempenho em produção.
