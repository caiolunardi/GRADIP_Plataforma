# Grade horária, recorte das teóricas (B11): implementação candidata

Rodada 175, 07/12/2026. Branch `claude/grade-horaria-teoricas-20261207`, a partir da `main` em `7accc85` com o guia [`FLUXO_E_CONTRATOS_GRADE_HORARIA.md`](FLUXO_E_CONTRATOS_GRADE_HORARIA.md) (branch `docs/grade-horaria-fluxo-contratos`, já com o PR #84) incorporado por merge.

**Candidata para revisão. Não publicada, sem migration remota e sem homologação com dados reais.** Implementa só o que o guia marca como DECIDIDO pelo responsável (06–07/12/2026). O que está EM ABERTO ou PROPOSTA ficou de fora ou aparece abaixo como escolha técnica a confirmar.

## O que entra

| Peça | Arquivo |
|---|---|
| Regras puras comuns ao navegador e ao Worker | `shared/grade-horaria/regras.mjs` |
| Tabelas e operações (DDL anotada → migration) | `docs/banco/ddl/proposta/70_gh.sql` → `migrations/0070_gh_grade_horaria.sql` |
| Operações do Worker | `worker/banco/modulos/gh.mjs` (registrado em `worker/banco/catalogo.mjs`) |
| Telas (docente, secretaria, Graduação) | `src/modules/grade-horaria.js`, `src/design/grade-horaria.css`, ligações em `src/pages/render.js` e `src/main.js` |
| Portal real (worker do laboratório e operador) | `gh` em `MODULOS_HABILITADOS` e as 11 operações na lista da equipe (`laboratorio/trt-demo/worker.mjs`); `0070` em `MIGRATIONS_ADITIVAS` (`laboratorio/pessoas-reais/atualizar-formularios.mjs`) |
| Testes | `tests/frontend/grade-horaria.test.mjs`, `tests/banco/p4_gh.test.mjs`, `laboratorio/pessoas-reais/grade.browser.test.mjs`; `npm run test:b11` e `npm run test:b11:e2e` |

A migration 0070 só cria tabelas `gh_*`, triggers e operações e muda o estado do módulo `gh` para `EM_DESENVOLVIMENTO`. Não toca tabelas preservadas pelo `-AtualizarPortais` nem dados existentes. Os nomes evitam os da proposta antiga `30_gh.sql` (não aplicada).

## Modelo

- `gh_ciclos`: um por período letivo (`20272` etc.), `PREPARACAO` → `LIBERADO`, prazo de envio, `revisao` (muda a cada gravação no ciclo) e `revisao_fixos` (muda quando a Graduação altera horário ou modalidade de obrigatória do Psicólogo).
- `gh_turmas`: uma por disciplina teórica no ciclo (§6, D-1). Guarda o retrato da Estrutura (código, nome, grupo PSA/PSC/PSE/PST/INTER/OUTRAS, departamento, tipo principal, tipo e semestre ideal na Formação de Psicólogo, créditos-aula), a ficha (oferta, justificativa, encontros em JSON, vagas por público, marcação “conforme anterior”), a exceção da CG, a turma aberta, `versao` (concorrência otimista da ficha) e `versao_departamental` (base do aval das 470).
- `gh_ministrantes`: participação declarada, com retirada lógica (nada é apagado).
- `gh_entregas`: envio de cada departamento (imutável).
- `gh_avais`: aval de cada departamento a cada 470 representada, com a versão departamental avalizada (imutável).

## Autorização (§8, D-5)

O menu do portal é condição necessária, mas não basta. Cada operação confere no batch a pessoa e o objeto (`escopo` e pré-condições), e o retrato lido em `montar` precisa continuar valendo no batch.

| Papel | Quem é | Operações | Objeto |
|---|---|---|---|
| Docente | vínculo `DOCENTE` ativo + menu `fluxo-grade-docente` | `GH.DOCENTE.CONSULTAR`, `GH.PARTICIPACAO.SALVAR`, `GH.FICHA.SALVAR` | turmas do próprio departamento e 470; a ficha só se for ministrante declarado (§9.7) |
| Secretaria | vínculo `SERVIDOR` ativo no departamento + menu `fluxo-grade` | `GH.DEPARTAMENTO.CONSULTAR`, `GH.CONFERENCIA.SALVAR`, `GH.MINISTRANTE.SALVAR`, `GH.ENTREGA.ENVIAR` | turmas do departamento e 470 com docente do departamento; ministrante só docente do próprio departamento |
| Graduação | menu `fluxo-grade-consolidacao` (ou o mestre) | `GH.GRADUACAO.CONSULTAR`, `GH.CICLO.CRIAR`, `GH.CICLO.LIBERAR`, `GH.TURMA.SALVAR` | todo o ciclo, inclusive depois do envio |

- O perfil `PORTAL_GERENCIADO` do módulo `gh` recebe as 11 operações uma a uma; os perfis antigos `DOCENTE`, `DEPARTAMENTO` e `OPERADOR` recebem as do próprio papel.
- O mestre passa pelo escopo (regra da plataforma), mas sem vínculo do papel não grava como docente nem como secretaria (`SEM_DEPARTAMENTO`).
- **Ver como** (decidido em 07/12/2026): nas telas do docente e da secretaria, o mestre escolhe uma pessoa (docentes e servidores dos departamentos, com o cargo) e vê a tela como ela. As operações do docente e da secretaria aceitam `como`; no batch, `VER_COMO_SO_MESTRE` recusa quem não é mestre e o escopo da pessoa escolhida vale de novo (`FORA_DO_ESCOPO`). O que for salvo vale de verdade; a autoria (`alterada_por`, `declarado_por`, auditoria) fica com o mestre, e a tela avisa isso.
- Depois do envio do departamento, docentes e secretaria daquele departamento só consultam (`ENTREGA_JA_ENVIADA`), inclusive nas 470 que ele representa.
- No quadro (grade visual), as turmas dos outros departamentos aparecem só com código, nome, tipo, semestre e horário: sem vagas, ministrantes nem justificativas.

## Decisão → implementação → evidência

| Decisão do guia (DECIDIDO) | Implementação | Evidência |
|---|---|---|
| §6 / D-1: universo = disciplinas da Estrutura do semestre (ímpar → 1º, par → 2º), uma turma por teórica | `turmasDaEstrutura`: disciplinas marcadas “Adicionada à grade” na Estrutura (como a prévia B10), sem excluídas/substituídas/externas; `AMBOS` entra nos dois semestres | `p4_gh`: “o ciclo vem da Estrutura do semestre” (disciplina de período ímpar fica fora) |
| §6: obrigatórias com 70 vagas definidas pela Graduação | `VAGAS_OBRIGATORIAS=70` na criação; Graduação altera em `GH.TURMA.SALVAR` | idem |
| Origem da grade (decidido em 07/12/2026, substitui “só o horário das obrigatórias”): a primeira grade vem da Estrutura; as seguintes partem do que foi ministrado no último ciclo do mesmo semestre (horário, vagas, exceção da CG e ministrantes); a Graduação ajusta antes de liberar | `GH.CICLO.CRIAR` (`turmasDaGradeAnterior`): copia obrigatórias (com horário, vagas e exceção da CG), optativas oferecidas e práticas; dados da disciplina (nome, tipo, semestre ideal, créditos) da Estrutura atual; optativa volta em branco (oferta, horário e vagas) e, quando o docente marca “Sim”, a ficha sugere o horário e as vagas do oferecimento anterior para ele conferir e salvar; “Não” pede só a justificativa (decidido em 07/12/2026); ministrante só com vínculo docente ativo; o que a Estrutura tirou do semestre fica fora e é listado. `GH.TURMA.INCLUIR` acrescenta qualquer disciplina da Estrutura durante a preparação | `p4_gh`: “o ano seguinte”; Chromium: 2027/2 a partir de 2026/2 e inclusão |
| Grade antiga como histórico (07/12/2026) | `historico` em `gh_ciclos` (0071): criada pela Graduação, editada como qualquer ciclo, as regras de horário não barram (registra o que aconteceu), não é liberada (`CICLO_HISTORICO`) e não aparece ao docente nem à secretaria | `p4_gh`: “grade antiga cadastrada como histórico…”; Chromium |
| Ele marca teórica/prática antes de enviar | `GH.CICLO.LIBERAR` exige a preparação sem pendências (modalidade, horário e vagas das obrigatórias) | `p4_gh`: `PREPARACAO_INCOMPLETA` |
| §9.1: fim = início + créditos-aula; optativa não cruza obrigatória do Psicólogo do mesmo semestre ideal; Licenciatura não bloqueia | `problemasDoHorario` (mesmas funções na tela e no Worker); fim automático na tela com um encontro | frontend: “conflito por encontro…”; `p4_gh`: “conflito por encontro, fracionamento…” |
| §9.3: docente fraciona sozinho; conflito checado por encontro; soma igual aos créditos | encontros (até 5) validados um a um; `DURACAO_DIFERENTE` | idem |
| §9.9: segunda 13h30–18h reservada; exceção só da Graduação com autorização da CG | `SEGUNDA_RESERVADA`; `excecao_cg` + registro só em `GH.TURMA.SALVAR`; docente/secretaria não mexem num horário com exceção | `p4_gh`: “o ciclo vem da Estrutura…” |
| §9.11: janelas 08h–12h e 13h30–18h | `FORA_DA_JANELA` | frontend e `p4_gh` |
| §9.4: aviso imediato sem apagar; servidor revalida ao salvar e no envio | tela mostra os problemas e mantém o rascunho; Worker recusa; envio recalcula as pendências | Chromium: aviso de conflito antes de salvar; `p4_gh`: “envio da secretaria…” |
| §9.4: optativa “será oferecida” sem vagas pendente; “Definir vagas conforme oferecimento anterior” é só marcação, trava os campos, não pende e vai para a Graduação | `fichaNova` limpa as vagas com a marcação; `pendenciasDaGraduacao` lista `VAGAS_CONFORME_ANTERIOR`; o registro das vagas pela Graduação guarda quem e quando | `p4_gh`: “vagas conforme o oferecimento anterior…” |
| §9.4: vagas por público (Psicologia, fora, intercambistas, 60+) | quatro campos por turma; a tela mostra as vagas do oferecimento anterior quando existem | idem |
| “Turma aberta” no Júpiter | caixa da Graduação; só com vagas registradas (`VAGAS_NAO_REGISTRADAS`) | idem |
| §9.6: não oferta exige justificativa; não exige horário, vagas nem ministrante; o bloco sai do quadro | `fichaNova` limpa encontros e vagas; pendência só da justificativa | `p4_gh`: “envio da secretaria…” |
| §9.7: docente marca só a própria participação; não marcar ≠ não oferta; co-docentes editam a mesma ficha | `GH.PARTICIPACAO.SALVAR`; ficha com `versao` otimista (`VERSAO_SUPERADA`, a tela mantém o rascunho e mostra a versão gravada) | `p4_gh`: “autorização…”; frontend: conflito de versão |
| Obrigatória (07/12/2026): horário e 70 vagas de Psicologia da Graduação; docente e secretaria podem oferecer vagas a livres USP, intercambistas e 60+ | `fichaNova` mantém horário e Psicologia e grava só os demais públicos; botão “Vagas para outros públicos” | `p4_gh`: “autorização…”; frontend: “telas…” |
| Vagas (07/12/2026): livres USP, intercambistas e 60+ opcionais (em branco pode); aviso acima de 75 alunos, sem limite máximo | `pendenciasDaTurma` exige só Psicologia; `avisoCapacidade` na ficha e na lista | frontend: “pendências…”; `p4_gh`: “envio…” |
| Conflito depois da mudança da obrigatória (07/12/2026): deixa conflitar | `conflitosPosteriores` vira aviso na turma e item `CONFLITO_APOS_MUDANCA` na Graduação; horário que não mudou não é revalidado; horário novo que cruza continua recusado | `p4_gh`: “conflito por encontro…”; frontend: “pendências…” |
| §§4–5, D-5: só a secretaria encaminha, com 100% completo, no prazo; depois só leitura; Graduação prorroga sem reabrir | `GH.ENTREGA.ENVIAR` (prazo com dia e hora de São Paulo escolhidos pela Graduação, decisão de 07/12/2026; assinatura do que a secretaria viu, revalidação no batch); `GH.CICLO.LIBERAR` prorroga só para data posterior | `p4_gh`: “envio…”, “prazo de envio e prorrogação”, “corrida…” |
| §9.10: 470 com aval de cada departamento representado; mudança depois de um envio: basta o aval do departamento atual; 470 sem ministrante é pendência da Graduação, não abre turma nem impede envio | `gh_avais` por versão departamental; `situacao470`; `pendenciasDaGraduacao` | `p4_gh`: “470 com dois departamentos…” |
| §9.8: sugestões por dia ou “a partir de” | `sugestoes` (passos de 30 min, encontro único, sem cruzar obrigatória; sobreposição com optativa só ordena) | frontend: “sugestões…” |
| §9.2: práticas depois das teóricas | prática não recebe horário (`PRATICA_SEM_HORARIO`) e fica fora das pendências | `p4_gh` e frontend |

Jornada integrada no Chromium (`grade.browser.test.mjs`, Worker real local, D1 efêmero, Google fictício): a Graduação cria 2027/2 a partir da Estrutura, define o horário da obrigatória e libera; o docente se declara ministrante, vê o aviso de conflito com a obrigatória antes de salvar, troca o dia e grava; a secretaria encaminha e a tela passa a só consulta. Sem estouro horizontal em 320 px e 1280 px.

## Escolhas confirmadas pelo responsável (07/12/2026)

1. **Quem é secretaria:** a pessoa que ele cadastra na Comunidade como servidora vinculada ao departamento (cargo secretária/secretário), com o menu da secretaria; pode haver mais de uma por departamento. Ele usa o “ver como” para testar.
2. **Não oferta:** em geral o docente marca e justifica; se a disciplina chega em branco e a secretaria marca, ela justifica.
3. **Docentes externos:** o docente só ministra no próprio departamento e nas 470; casos especiais a Graduação cadastra.
4. **Vagas:** obrigatórias com 70 de Psicologia; livres USP, intercambistas e 60+ são opcionais do docente (também nas obrigatórias), em branco pode; aviso acima de 75–80 alunos (sala), sem limite máximo.
5. **Prazo:** dia e hora escolhidos pela Graduação (ex.: meio-dia), no horário de São Paulo.
6. **Horário que passa a conflitar** porque a obrigatória mudou: deixa conflitar, sem bloquear; aparece como aviso para o departamento e para a Graduação.
7. **Tela “Conferência e ratificação”:** sai do menu do portal conectado; a conferência e o envio (que vale como aval das 470) ficam na tela da secretaria. A rota antiga mostra um atalho para lá. Nos demais ambientes continua a prévia antiga.

## Fora deste recorte

Carga da planilha antiga da grade (o cadastro do histórico é pela tela); exclusão de disciplina da grade em preparação; práticas; e-mails e notificações (§7/§12, sem decisão); turmas paralelas; exportação para o Júpiter; Drive por setor; histórico de alteração de horário fixo depois da liberação (ponto menor em aberto). O veredito do parecer para abrir 2027/2 real continua dependendo da aceitação dele e dos sete pontos menores.

## Grade publicada aos alunos (rodada 217)

Em Serviço de Graduação, “Grade para os alunos” publica o retrato das teóricas oferecidas com horário (GH-R15). `#/aluno/grade-aluno`, sem login, mostra só o publicado; sem nenhuma publicação, segue a prévia de 2027/1. Vale também para grade histórica, que assim vira a consulta às grades anteriores.

## Edição durante o semestre (rodada 224)

A grade 2027/1 veio da planilha dos departamentos, e o responsável a declarou oficial em 24/12/2026. Em Serviço de Graduação:

1. **Carregar a grade dos departamentos** (GH-R17) leva a planilha ao semestre 2027/1. Não troca o que já foi preenchido na tela; lista o que não entrou e o que conferir. Some depois da primeira publicação.
2. **Publicar para os alunos** (GH-R15).
3. **Abrir turma**, **Editar** e **Fechar turma** (GH-R16), a partir daí. "Grade para os alunos" lista as mudanças ainda não publicadas; **Publicar de novo** as leva aos alunos.

O horário que não mudou não é revalidado quando a Graduação salva a ficha: a planilha tem uma aula na segunda à tarde (PSA2811), e o resto da ficha precisa continuar editável. Horário novo segue todas as regras.

Turmas paralelas da mesma disciplina seguem fora (guia, §6).

## Paridade com o legado

As regras vêm do guia, que cita o legado `Sistemas_IPUSP_GoogleScript` em `01f944dd429880365e681a8cfb2c3746f5243930` (planilha das secretarias e `Codigo.gs` da grade v2.1, §§9.1 e 9.5) e registra as mudanças autorizadas pelo responsável em 06–07/12/2026 (fichas por docente, conflito só com obrigatórias do Psicólogo, 470 por aval). Nesta rodada as fontes do Apps Script não foram relidas além do que o guia já cita; a correspondência acima é entre decisão do guia, código e teste.

## Publicação (só com o responsável)

Nada foi publicado. Quando ele autorizar: `-AtualizarPortais` no PC de casa aplica a 0070 (aditiva, com cópia de segurança, como as 0061–0069), depois a publicação dos portais. Para usar: dar o menu `fluxo-grade-docente` aos docentes, `fluxo-grade` às secretarias e `fluxo-grade-consolidacao` à Graduação (o mestre já tem), conferir que cada pessoa tem o vínculo do departamento certo e que PSA/PSC/PSE/PST existem como unidades do IP.
