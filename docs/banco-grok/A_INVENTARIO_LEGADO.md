# A — Inventário do legado e reconhecimento dos dois repositórios

> Entregável A da proposta independente do Grok (`docs/banco-grok/`). Fase 1 (reconhecimento) e Fase 2 (engenharia reversa).
> Data de consulta: 13/11/2026 (America/Sao_Paulo). Nenhum dado real, ID de planilha, URL `/exec`, token ou dado pessoal foi copiado para este arquivo: recursos são citados pela **chave lógica** do `ID_INDEX` e pessoas por papéis.

## 1. Bases analisadas

| Repositório | Papel | Ramo | Commit analisado | Data do commit |
|---|---|---|---|---|
| `caiolunardi/Sistemas_IPUSP_GoogleScript` | **fonte primária** (legado Apps Script, público) | `main` | `a08959c557bce551907e75f1db3e1183c5647064` | 11/11/2026 16:07 (UTC-3) |
| `caiolunardi/GRADIP_Plataforma` | alvo (laboratório visual Vite + Workers) | `main` | `5827c1a9d553a5427a1792c416febc5351c85a06` | 13/11/2026 00:02 (UTC-3) |

O legado foi clonado **somente para leitura** (push desabilitado no clone local). A branch do Claude (`claude/arquitetura-banco-rodada-1`) existe no alvo, mas **não foi aberta** nas fases 1–7 (isolamento exigido pelo mandato).

## 2. Reconhecimento do alvo (GRADIP_Plataforma)

| Item | Achado | Evidência |
|---|---|---|
| Estado | V1.6–V2.0 visual: 14+ telas de prévia, dados fictícios em memória, **sem backend, banco, login ou autorização** | `README.md`, `docs/ARQUITETURA.md`, `Contexto/ATUAL.md` |
| Publicação | dois Workers de assets estáticos (`wrangler.jsonc` → Portal do Aluno; `wrangler.servidores.jsonc` → Portal dos Servidores) | `package.json`, `wrangler*.jsonc` |
| Catálogo | `src/modules/catalog.js`: módulos, rotas por público (aluno/servidor), formulários de exemplo, perfis fictícios `P-001…` | `src/modules/catalog.js` |
| Prévias com impacto no banco | Grade Horária (consulta), fluxo colaborativo da grade (Docente → Secretaria → Ratificação → Graduação), Central de Auditoria | `docs/GRADE_HORARIA_PREVIA.md`, `docs/FLUXO_GRADE_DEPARTAMENTAL_PREVIA.md`, `docs/AUDITORIA_GRADIP_PREVIA.md` |
| Decisões que vinculam o banco | D-003 (interface antes do banco), D-004 (Apps Script auxiliar assíncrono), D-010/D-012 (exibição ≠ autorização), **D-013 (login Google OIDC validado no backend + lista de e-mails autorizados no D1, permissões por perfil/recurso/operação, revogação)** | `Contexto/DECISOES.md` |
| Pendências declaradas | "Modelar banco SQL beta de pessoas, e-mails, vínculos e atribuições"; "Etapa 3 da auditoria: transações, controle de acesso por operação, retenção, testes negativos com D1 homologado" | `Contexto/PENDENCIAS.md` |
| Telas | **apenas prévias visuais**, não evidência de regra de negócio (regra do mandato) | `src/pages/render.js` |
| Ponto de atenção | `src/modules/grade-2027-1-snapshot.js` é um snapshot estático, "não oficial", extraído de um XLSX real de 2027/1 (52 disciplinas, campos acadêmicos). Não contém dado de aluno, mas é dado institucional real versionado: tratar na governança (ver L) | `README.md` §V1.9 |

## 3. Reconhecimento do legado (Sistemas_IPUSP_GoogleScript)

### 3.1 Governança e documentação lidas

`AGENTS.md`, `CLAUDE.md`, `START_HERE.md`, `CONTRIBUTING.md`, `SECURITY.md`, `DEVELOPMENT_LOCAL.md`, `docs/ARQUITETURA_GERAL.md`, `docs/GLOSSARIO.md`, `docs/SISTEMAS.md`, `docs/auditoria/{README,MODELO}.md`, `docs/seguranca/*` (classificação de dados níveis 0–4, LGPD, segredos, repositório público, propostas de retenção e falhas parciais), `docs/arquitetura/{ADR-001, GUIA_DE_CONTINUIDADE_E_LEGADO, GUIA_DE_MIGRACAO_TECNOLOGICA}.md`, `docs/governanca/*`, os `MODELO_DE_DADOS.md`, `DADOS_E_SEGURANCA.md`, `REGRAS*.md`, `CONTRATO*.md` de cada sistema e os CSVs de `dados-ficticios/`.

Princípios do legado que esta proposta adota como **restrições de projeto** (citação resumida):

1. "Migrar não é traduzir funções linha por linha" — separar regra administrativa, algoritmo, persistência, integração, autenticação, interface (`GUIA_DE_MIGRACAO_TECNOLOGICA.md` §1).
2. "Invariante não é o mesmo que comportamento antigo. Um comportamento atual pode ser defeito" (§4).
3. "Correção silenciosa de registro histórico é proibida"; "não deduplicar silenciosamente"; "migrar trilhas de auditoria sem recalcular nem reordenar" (§3).
4. "Nunca duas fontes de verdade em funcionamento sem sincronização explícita" (§6, passo 12).
5. O desenho de abas `_nova_*`/manifesto da Estrutura Curricular "existe para compensar a falta de transação; num banco, a garantia vem de uma transação" (§5).
6. Classificação de dados níveis 0–4 (`CLASSIFICACAO_DE_DADOS.md`): nº USP, nome, e-mail, situação acadêmica, histórico e documentos são nível 2–3.

### 3.2 Estatística do código (sem testes)

| Pasta `sistemas/` | linhas `.gs` | linhas `.html` | suítes de teste `.js` | docs `.md` |
|---|---:|---:|---:|---:|
| abertura-habilitacoes (formulário + gerenciador) | 3.765 | 5.298 | 7 | 26 |
| busca-alunos (Gerenciador de Pessoas / Comunidade IPUSP) | 1.544 | 3.111 | 4 | 7 |
| emissao-diplomas (Colação de Grau e Diplomas + Histórico) | 13.064 | 8.603 | 6 | 9 |
| estrutura-curricular (+ planilha-grade) | 7.866 | 12.459 | 60 | 28 |
| exclusao-disciplinas (formulário) | 1.028 | 2.577 | 2 | 7 |
| grade-horaria-visual | 425 | 3.996 | 2 | 5 |
| painel-servidores | 6.079 | 8.209 | 4 | 5 |
| painel-solicitacoes | 1.102 | 5.750 | 5 | 5 |
| pedido-colacao-grau (2.0, em PR no legado) | 1.494 | 2.339 | 3 | 12 |
| trancamento-parcial (formulário) | 1.029 | 2.523 | 2 | 7 |
| trancamento-total (formulário + gerenciador) | 1.701 | 3.132 | 3 | 8 |
| `shared/` (Auditoria.gs, ConfigSeguraExemplo.gs, tema, ajuda) | 489 | — | — | 3 |

Total de `.gs` (inclui testes embutidos e baseline sanitizada): 40.839 linhas em 77 arquivos.

### 3.3 Varredura de segredos e dados pessoais no código legado

Feita por script (`notes/scan.py`, não versionado) sobre todos os `.gs` fora de `testes/`:

- **Nenhum ID de planilha/pasta literal** foi encontrado nos `.gs` (as strings longas encontradas são nomes de chaves, constantes e UUIDs de teste).
- `sistemas/painel-solicitacoes/src/Codigo.gs` contém **URLs `/exec` literais** dos formulários dos alunos (o legado as classifica como nível 0 — públicas para o aluno). **Não foram reproduzidas** aqui; no novo modelo viram dado de configuração (`tipo_solicitacao.url_externa_legado`), não código.
- O único e-mail literal é a **caixa institucional do setor** (remetente), usada como `EMAIL_REMETENTE`. É canal institucional publicado; mesmo assim, no modelo é parâmetro (`parametro_sistema`), não constante.

### 3.4 Testes de caracterização do legado executados (somente leitura, em cópia temporária)

Rodadas as 20 suítes de backend listadas no `ci.yml` do legado, numa cópia em `/tmp` (o clone não foi alterado). Resultado real:

| Suíte | Resultado |
|---|---|
| busca-alunos `testar_backend.js` | 51/51 |
| busca-alunos `testar_acesso.js` | 91 ok, 0 falha |
| busca-alunos `testar_fila_cadastro.js` | 31 ok, 0 falha |
| grade-horaria-visual `testar_backend.js` | 40 ok, 0 falha |
| exclusao-disciplinas `testar_backend.js` | 37 ok, 0 falha |
| trancamento-parcial `testar_backend.js` | 40 ok, 0 falha |
| trancamento-total formulário `testar_backend.js` | 27 ok, 0 falha |
| trancamento-total gerenciador `testar_backend.js` | 19 ok, 0 falha |
| abertura-habilitacoes gerenciador `testar_backend.js` | 105 ok, 0 falha |
| abertura-habilitacoes gerenciador `testar_equivalencia.js` | 27 ok, 0 falha |
| abertura-habilitacoes formulário `testar_backend.js` | 38 ok, 0 falha |
| painel-solicitacoes `testar_contagem.js` | 36 ok, 0 falha |
| pedido-colacao-grau `testar_backend.js` | 81 ok |
| painel-servidores `testar_acesso.js` | 114 ok, 0 falha |
| painel-servidores `testar_saudacao.js` | 18 ok, 0 falha |
| painel-servidores `testar_auditoria.js` | 69 ok, 0 falha |
| emissao-diplomas `testar_acesso.js` | 40 ok, 0 falha |
| emissao-diplomas `testar_historico.js` | "ok" (sem contagem impressa) |
| emissao-diplomas `testar_integridade.js` | 20 ok, 0 falha |
| emissao-diplomas `testar_encaminhador.js` | 25 ok, 0 falha |

20 de 20 suítes terminaram com código de saída 0. Elas servem de **baseline de comportamento** (não de regra administrativa).

### 3.5 Mapa dos sistemas exigidos pelo mandato × código disponível

| # | Sistema (mandato) | Pasta no legado | Código no Git? | Estado documentado no legado |
|---|---|---|---|---|
| 1 | Painel de Solicitações (alunos) | `sistemas/painel-solicitacoes` | sim (v1.5) | v1.3/1.4 implantadas; v1.5 não |
| 2 | Painel dos Servidores | `sistemas/painel-servidores` | sim (1.4) | 1.3 no `/exec` (com IDs literais fora do Git); 1.4 pendente |
| 3 | Gerenciador de Pessoas / Comunidade IPUSP | `sistemas/busca-alunos` | sim (v1.5) | v1.3 verificada; v1.4/1.5 em PR |
| 4 | Abertura de Habilitações | `sistemas/abertura-habilitacoes/{formulario,gerenciador}` | sim (form 2.0, ger. 2.1) | form 2.0 implantado 05/11/2026; ger. 2.1 implantado 22/10/2026 |
| 5 | Exclusão de Disciplinas | `sistemas/exclusao-disciplinas/formulario` | **só formulário** | gerenciador da equipe **fora do repositório** |
| 6 | Trancamento Parcial | `sistemas/trancamento-parcial/formulario` | **só formulário** | gerenciador **fora do repositório** |
| 7 | Trancamento Total | `sistemas/trancamento-total/{formulario,gerenciador}` | sim (form 1.3, ger. 1.1) | ger. em uso é v1.0, fora do Git |
| 8 | Pedido de Colação de Grau | `sistemas/pedido-colacao-grau` | **só a 2.0 (em PR)** | legado em uso é privado, fora do Git |
| 9 | Emissão de Diplomas | `sistemas/emissao-diplomas` | sim (4.1.0) | 4.0.0 em produção; 4.0.1/4.1.0 em PR |
| 10 | Estrutura e Regras Curriculares | `sistemas/estrutura-curricular` + `painel-servidores/ConfigRegrasCurriculares*` | sim | Estrutura até 1.13.0 sem homologação; Regras no Painel |
| 11 | Grade Horária (planilha das secretarias, auditoria, visão pública) | `estrutura-curricular/{planilha-grade,src/AuditoriaGrade.gs,src/EnvioGrade.gs}` + `grade-horaria-visual` | sim | validações 1.1 sem colagem no Google; visual v2.1 |
| — | Geradores de documentos | `emissao-diplomas/src/DiplomasBackend.gs` (certificado, ofício, lista de formandos, ZIP), `HistoricoRelatorios.gs` (relatórios de análise), `ColacaoRecibo.gs`, recibos dos formulários | sim | — |
| — | Integrações | Júpiter (CSV/PDF importados no navegador), Drive, Gmail/MailApp, Docs templates | sim | — |
| — | Módulos compartilhados | `shared/auditoria/Auditoria.gs`, `shared/seguranca`, tema e ajuda | sim | cópias verificadas por `ferramentas/verificar_copias_shared.js` |

As lacunas formais (código ausente) estão na seção 6 deste arquivo.

## 4. Engenharia reversa por sistema (Fase 2)

Convenções: **L** = lê, **G** = grava; "endpoint" = função pública chamada por `google.script.run`; chaves lógicas do `ID_INDEX` em `MAIÚSCULAS`. Todos os Web Apps rodam como "Executar como: eu" (conta institucional dona das planilhas) e identificam a pessoa por `Session.getActiveUser()`; quando o mesmo domínio `usp.br` não se aplica, o e-mail vem vazio.

### 4.1 Painel de Solicitações (alunos) — `sistemas/painel-solicitacoes`

- **Endpoints:** `doGet`, `obterSistemas`, `obterCurriculosContagem`; diagnósticos `diagnosticarPeriodos`, `diagnosticarContagemCreditos`.
- **Dados:** L `PERIODOS` (primeira aba; A = identificação do formulário, C = tipo, D–G 1ª janela, H–K 2ª janela); L `REGRAS_CURRICULARES` (abas `CURRICULOS`, `REQUISITOS_NUMERICOS`, `DISCIPLINAS`, `GRUPOS_REGRAS`, `DICIONARIO`, só rulesets `ATIVO`). Não grava nada.
- **Lógica:** catálogo de formulários é uma constante `SISTEMAS` no código (nome, descrição, ícone, link `/exec`, identificação em `PERIODOS` ou `subPeriodos`, categoria). Estado "aberto" = tipo começando por `cont` **ou** agora dentro de alguma janela completa (comparação de texto `yyyy-MM-dd HH:mm` no fuso fixo); janela incompleta nunca vale; ano com 2 dígitos vira `20xx`. Contagem de créditos é calculada **no navegador** (`PainelContagemMotor.html`), sem enviar números ao servidor; cache de 300 s.
- **Observações:** links `/exec` literais no código (configuração misturada com código); a regra de abertura é reimplementada de modo diferente em cada formulário (ver 4.5–4.8).

### 4.2 Painel dos Servidores — `sistemas/painel-servidores`

- **Endpoints de leitura:** `obterContadoresPendencias`, `obterFormulariosConfig`, `listarRulesetsCurriculares`, `obterRulesetCurricular`, `listarHistoricoRevisoesRuleset`, `obterDetalheAuditoriaRuleset`, `listarRequisitosRuleset`, `listarDisciplinasRuleset`, `listarGruposRuleset`, `obterDicionarioRegrasCurriculares`, `validarRulesetCurricular`.
- **Endpoints que gravam (todos embrulhados por `auditarAlteracao_`):** `salvarConfigFormulario`, `salvarConfigColacao`, `salvarConfigExclusaoDisciplinas`, `desativarFormulario`, `salvarDadosGeraisRuleset`, `salvar/excluirRequisitoCurricular`, `salvar/excluirDisciplinaCurricular`, `salvar/excluirGrupoCurricular`, `ativar/inativarRulesetCurricular`, `criarNovaVersaoRuleset`, `criarRulesetParaOutroCurriculo`, migração `migrarRegrasCurricularesMultiCurriculoERevisaoV1`; manutenção `prepararAuditoriaPainel`, `verificarIntegridadeAuditoria`, `consolidarAuditoriaPainel`; `registrarEventosPainel` (lotes do navegador).
- **Acesso:** aba `PAINEL_SERVIDORES` de `PERMISSOES_DE_ACESSO` (C = e-mail, E = perfil); `ADMINISTRADOR` altera; `LEITOR`, **perfil vazio ou desconhecido = leitor**; fora da aba = não abre; cache 60 s.
- **Pendências (card):** lidas de 7 planilhas, cada uma com critério próprio: Diplomas = `Status — Dados Pessoais` ≠ `OK` com nome preenchido; Habilitações = situação (col. K) exatamente `pendente`; Trancamento Total = col. A ≠ `concluído` (com nome na col. D); Trancamento Parcial = col. A = `pendente` exato (nome na col. F); BUSP = três textos de status na col. I; Intercambistas = col. A `pendente` por tipo na col. D; Exclusão = col. T ≠ `concluído`. Em erro, cada contador devolve **0 silenciosamente**.
- **Períodos:** grava `PERIODOS` por **posição fixa** A–Q: genérico D–K (data como `Date`); Colação usa D–G + M (semestre `AAAA/S`) e grava sempre `sazonal`; Exclusão usa D–K + N/O/P/Q (retificação) gravadas **como texto** porque o formulário faz `split("/")`.
- **Regras Curriculares:** repositório único por cabeçalho; identidade por IDs estáveis (`ruleset_id`, `requisito_id`, `regra_disciplina_id`, `grupo_id`); concorrência por `snapshotToken` (SHA-256 da linha lida); status `RASCUNHO`/`ATIVO`/`INATIVO`; `revisao` + aba `AUDITORIA_REGRAS_CURRICULARES` com estados `PREPARADA`/`CONFIRMADA`/`FALHOU` (preparação-confirmação em duas escritas); exclusão de requisito/disciplina/grupo usa `deleteRow` (exclusão física).
- **Auditoria:** núcleo `Auditoria.gs` (ver 4.12) na planilha `AUDITORIA_PAINEL_SERVIDORES`.

### 4.3 Gerenciador de Pessoas / Comunidade IPUSP — `sistemas/busca-alunos`

- **Endpoints:** `listarAlunosParaBusca`, `listarComunidadeParaBusca`, `obterFicha`, `obterFichaAluno`, `salvarFicha`, `salvarFichaAluno`, `gerarPdfListaAlunos`, fila `obterFilaCadastro`, `decidirCadastro`, `prepararDecisoesCadastro`.
- **Dados:** L/G `PLANILHA_ALUNOS` (títulos `Número USP`, `Nome do Aluno`, `Ingresso` `AAAA/S`, `eMail`, `eMail Secundario`, `ID da Pasta`), `PLANILHA_DOCENTES` (`N. USP`, `NOME`, `M / F`, `E-mail`, `TRATAMENTO` ignorada, `ID da Pasta`, `eMail Secundario`), `SERVIDORES` (`E-MAIL`, `NOME`, `Setor`, `N.USP`, `TIPO` = `SERVIDOR`|`SETOR`, `ID da Pasta`, `eMail Secundario`). Setor sem `TIPO` é inferido por prefixos do nome ("Setor", "Serviço", "Secretaria"…). L `PEDIDOS_COLACAO` (PROTOCOLOS, VERSOES, DOCUMENTOS); G `DECISOES_CADASTRO` (`Quando`, `Protocolo ID`, `Versão`, `Decisão`, `Nº USP`, `Ação`, `E-mail anterior`, `E-mail novo`, `Motivo`, `Quem`).
- **Acesso (v1.4, em PR):** aba `PESSOAS_IPUSP`; perfil vazio/desconhecido = **sem acesso**; e-mail repetido = menor perfil; salvar exige ADMINISTRADOR **e** ser editor da planilha do cadastro; a fila só existe para ADMINISTRADOR.
- **Concorrência:** gravação "só do que mudou", com conferência de identidade da linha (`numeroUsp`+`nome` para alunos; `nome`+`email` para docentes/servidores) e de conflito de valor; `ScriptLock`.
- **Defeito documentado (v1.3):** leitura sem autorização no servidor e busca feita no navegador sobre o cadastro inteiro (corrigido só na v1.4 em PR).
- **Fila de cadastro:** VINCULAR (troca de e-mail nunca automática), CRIAR (recusado se nº USP ou e-mail já existem), REJEITAR (motivo ≤ 300, enviado ao aluno). Após criar, reler: nº USP repetido → decisão `DUPLICIDADE`.

### 4.4 Abertura de Habilitações — formulário 2.0 e gerenciador 2.1

- **Formulário (endpoints `obterDadosIniciais`, `registrarSolicitacao`):** L `PLANILHA_ALUNOS`, `PERIODOS` (linha "Pedido de Abertura de Habilitação"); G **só linha nova** na aba `Respostas ao formulário 2` (A–K por esquema exato título+posição; qualquer diferença bloqueia). Situação inicial `pendente` (minúsculas, porque o Painel conta esse texto). Programas: "Bacharelado em Psicologia", "Licenciatura em Psicologia", separados por `, `. Observações ≤ 2.000. Pedido pendente do mesmo e-mail exige confirmação. Recibo por e-mail. A aba `2021 - 2022` é só leitura.
- **Gerenciador (endpoints `obterPendentes`, `obterConcluidosRecentes`, `obterDetalhe`, `buscarHistorico`, `obterRelatorio`, `salvarPedido`, `atribuirIdentificador`, `executarMigracaoRegistroId`, `executarRecuperacaoRegistro`):** acesso pela aba `GERENCIADOR_HABILITACOES` (perfil vazio/desconhecido = sem acesso). Situação "concluído" = contém `conclu`; "pendente" = qualquer outro valor (inclui vazio). Concluir grava `Concluído` + `Data de Conclusão` (mantida se já concluído); reabrir grava `pendente` e **mantém** a data antiga. Observação da equipe e comentário do aluno **dividem a mesma célula J**. E-mail com reserva `ENVIANDO… <data>` + marca da operação, enviado fora da trava, confirmado depois (`ENVIADO`, `FALHOU`, `ENVIADO_SEM_REGISTRO`, `REENVIO_NECESSARIO`). `Registro ID` (UUID) + `Versão` criadas por migração controlada com código de confirmação em Script Property.

### 4.5 Exclusão de Disciplinas — formulário 1.2 (gerenciador ausente)

- **Endpoints:** `obterCatalogoDisciplinas`, `obterDadosIniciais`, `registrarSolicitacao`.
- **Dados:** L `PLANILHA_ALUNOS` (por título), `DISCIPLINAS` (aba `DISCIPLINAS`, `codigo`, `nome`, `creditos_aula`, `situacao`, `codigos_anteriores`; exclui `substituida`), `PERIODOS` (só tipo `sazonal`; exige datas de retificação N/O ou P/Q); G `EXCLUSAO_DISCIPLINAS` aba `Respostas ao formulário 1` **por posição fixa A–P**: **uma linha por disciplina**, `Pedido ID` (col. L) igual em todas as linhas do envio; Q–T nunca tocadas (T = situação, gravada pelo gerenciador ausente).
- **Validações:** login `@usp.br`; nº USP só dígitos ≤ 15; ano 4 dígitos; ≥ 1 curso entre "Formação de Psicólogo(a)", "Bacharelado", "Licenciatura" (unidos por ` + `); 1–6 disciplinas, sem repetição; código alfanumérico; código fora do cadastro aceita nome digitado (≤ 150); turma obrigatória (≤ 20); declaração "a exclusão é irreversível"; observações ≤ 4.000; textos iniciados por `= + - @` neutralizados; período conferido também no envio.
- **Sem conferência de duplicidade** de pedido (documentado como lacuna).

### 4.6 Trancamento Parcial — formulário 1.2 (gerenciador ausente)

- Igual à Exclusão em infraestrutura; grava `TRANCAMENTO_PARCIAL_MATRICULA` **por título** (`Situação do Pedido`, `Carimbo de data/hora`, `Endereço de e-mail`, `Número USP`, `Nome`, `Número de créditos-aula em que está matriculado(a)`, `Após o trancamento, você ficará com menos de 12 créditos-aula?`, `Você concluirá o curso neste semestre?`, `Disciplina 1…6`, `Justificativa`, declaração achada pelo começo "Declaro estar ciente" ou 4ª coluna). **Uma linha por pedido** (disciplinas em 6 colunas), sem identificador de pedido. Créditos 1–99; justificativa opcional ≤ 4.000; nunca cria coluna.
- **Divergência:** o Painel dos servidores conta pendências deste sistema pela **coluna 1 = `pendente`** e nome na coluna 6, enquanto o formulário localiza por título — se a planilha for reordenada, a contagem quebra sem erro.

### 4.7 Trancamento Total — formulário 1.3 e gerenciador 1.1

- **Formulário:** L `PLANILHA_ALUNOS` (abre mesmo se o cadastro falhar); G `TRANCAMENTO_TOTAL_MATRICULA` por título (`Situação`, `Carimbo de data/hora`, `Endereço de e-mail`, `Nome Completo`, `Número USP`, `Ano de Ingresso`, `E-mail para contato`, `Justificativa`, confirmação "Está ciente…" ou 9ª coluna). Pedido pendente do mesmo e-mail exige `confirmarNovoPedido`, conferido **dentro da trava**. Justificativa opcional (citação da Resolução CoG 3761/1990 sobre até dois anos sem justificativa). Recibo ao login e cópia ao e-mail de contato.
- **Gerenciador 1.1 (não implantado; em uso v1.0 fora do Git):** primeira aba; cria `Data de Conclusão`, `Registro ID`, `Versão`, `E-mail Enviado`; reserva `ENVIANDO…` com validade de 10 min; reabrir para Pendente **limpa** a data de conclusão (diferente de Habilitações). **Nenhuma autorização no servidor** (documentado em `DADOS_E_SEGURANCA_GERENCIADOR.md`).

### 4.8 Pedido de Colação de Grau — 2.0/2.1 (em PR; legado em uso é privado)

- **Endpoints:** `obterDadosIniciais`, `enviarPedidoColacao`, `listarMeusPedidos`, `reenviarComprovanteColacao`, `prepararPlanilhaPedidosColacao`.
- **Dados:** G `PEDIDOS_COLACAO` (abas `PROTOCOLOS`, `VERSOES`, `DOCUMENTOS`, `EVENTOS`), G pasta `PASTA_PROVISORIOS_COLACAO` (subpasta `<protocolo> · <8 primeiros do Protocolo ID>`); L `PLANILHA_ALUNOS` (por posição A–F), `PERIODOS` (linha "Pedido de Colação de Grau", janela D–G e semestre M), `EMISSAO_DIPLOMAS` aba `Diplomas` (regra D3 de correção); L `DECISOES_CADASTRO`, `ENCAMINHAMENTOS`.
- **Modelo mais maduro do legado:** protocolo `PCG-AAAAS-NNNNN` atribuído **só depois** de gravar; **chave de envio** gerada pela página garante idempotência (mesma chave → mesmo protocolo); versões (1 no envio, +1 por correção); documentos com SHA-256, tamanho, formato (PDF/JPEG/PNG, ≤ 10 MB, ≤ 5 arquivos) e origem `ENVIADO`/`REUTILIZADO`; três estados separados — Recebimento (RECEBENDO→RECEBIDO), Cadastro (CONFIRMADO/PENDENTE + motivo), Encaminhamento (do Gerenciador de Diplomas); eventos `PROTOCOLO_CRIADO`, `CORRECAO_INICIADA`, `RETOMADA`, `RECEBIDO`, `CORRECAO_RECEBIDA`, `RECIBO_ENVIADO`, `RECIBO_FALHOU`; datas ISO 8601 com fuso; linhas nunca apagadas. Falha no recibo não desfaz o pedido.
- **Identidade:** CONFIRMADO só com exatamente uma linha da central com o e-mail da sessão na col. D, nº USP preenchido e único; caso contrário PENDENTE com motivo (`SEM_CADASTRO`, `EMAIL_REPETIDO`, `NUSP_VAZIO`, `NUSP_REPETIDO`, `NOME_VAZIO`, `CONFLITO_NUSP`, `DIVERGENCIA_APONTADA`, `CADASTRO_INDISPONIVEL`); a página nunca sabe o motivo. E-mail secundário **não** serve para identidade aqui.

### 4.9 Emissão de Diplomas (Gerenciador de Colação de Grau e Diplomas 4.1.0)

- **Endpoints (28 em `DiplomasBackend.gs`):** `obterColacoes`, `obterAlunos`, `obterDetalheAluno`, `garantirPasta`, `obterTiposDeArquivo`, `uploadArquivo`, `excluirArquivo`, `salvarEdicaoAluno`, `salvarDadosPessoaisEConfirmar`, `confirmarDadosPessoais`, `devolverParaConferencia`, `salvarRequisitosEAvancar`, `devolverParaHistorico`, `salvarColacaoEAvancar`, `devolverParaColacao`, `salvarDiplomaEEnviarEmail`, `enviarEmailColacaoLote`, `enviarEmailColacaoIndividual`, `desmarcarEmailEnviado`, `obter/salvarObservacoes`, `gerarDocumento`, `gerarZipDocumentos`, `adicionarAluno`, `excluirAluno`, `excluirAlunosEmLote`, `gerarListaFormandos`; encaminhador (`executarEncaminhadorColacao`, gatilho de 5 min, até 25 por execução); histórico (`prepararAnaliseHistorico`, `historicoCriarSessaoAnalise`, `avaliarHistoricoExtraido`, relatórios individuais/consolidados, consultas de sessões).
- **Dados:** L/G `EMISSAO_DIPLOMAS` aba `Diplomas` (34 cabeçalhos exatos: `Registro ID`, `Versão`, `Nome completo`, `Nº USP`, `E-mail`, `Habilitação(ões) solicitada(s)`, `M/F`, `Nº RG`, `Status — Dados Pessoais`, `Colação`, conclusão/ano por habilitação, pasta, `Ofício gerado?`, `Certificado gerado?`, colação realizada/diploma emitido por habilitação, e-mails enviados, `Diploma Expedido`, `Status — Histórico Escolar`, `Status — Colação e Encerramento`, cumpre requisitos por habilitação, + 9 campos do formulário de colação); aba `INFOS` (tipos de arquivo; nome e gênero do Secretário Geral na linha 2, C/D). L `PLANILHA_ALUNOS` **por posição fixa** (A nº USP, B nome, D e-mail, E ID da pasta) — divergente dos formulários que leem por título. L/G `PASTA_RAIZ_ALUNOS` (uma pasta por aluno), modelos `TEMPLATE_CERTIFICADO_ID`, `TEMPLATE_OFICIO_ID`, `TEMPLATE_FORMANDOS_ID`; G aba `ANALISE_HISTORICO` de `REGRAS_CURRICULARES` (append-only); L/G `PEDIDOS_COLACAO` (`ENCAMINHAMENTOS`) e move documentos de `PASTA_PROVISORIOS_COLACAO`.
- **Máquina de estados (calculada da planilha, nunca do cliente):** `dados_pessoais` (Status ≠ OK) → `historico` (Status Histórico ≠ OK) → `colacao` (Status Colação/Encerramento ≠ OK) → `diploma`. Cada ação exige a etapa atual (`exigirEtapa_`) e a versão (`exigirVersaoAtual_`). Rótulos: Pendente, Em análise, Colação de Grau, Emissão de Diploma.
- **Exclusões físicas:** `excluirAluno`/`excluirAlunosEmLote` fazem `deleteRow` **sem trilha de auditoria** no núcleo comum; `excluirArquivo` e substituição mandam arquivos à lixeira.
- **E-mail:** lotes em CCO de até 49 destinatários; reservas `ENVIANDO…`; `MailApp.getRemainingDailyQuota` conferida.
- **Análise de histórico:** parser do PDF no navegador; motor no servidor decide `APTO`/`NAO_APTO`/`CONFERIR` ("na dúvida, CONFERIR"; nulo nunca é zero); consultivo — a decisão de avançar é humana; sessão assinada com chave em Script Property; Licenciatura registrada como "não implementada".

### 4.10 Estrutura e Regras Curriculares — `sistemas/estrutura-curricular`

- **Endpoints:** `obterDadosPainel`, `prepararImportacao`, `confirmarImportacao`, `obterPaginaRevisao`, `verificarImportacao`, `salvarDisciplina`, `resolverSalvamentoPendente`, `excluirDisciplinas`, `adicionarAGrade`, `removerDaGrade`, `resolverLotePendente`, `cadastrarNovaGrade`, `cadastrarDisciplinaOutros`, `previaDisciplinasUnidade`, `incluirDisciplinasUnidade`, `previaEnvioGrade`, `enviarGradeParaPreenchimento`, `obterAuditoriaGrade`, migração `simular/migrarDisciplinasParaBaseUnica`.
- **Dados:** L/G `ESTRUTURA_CURRICULAR` (9 abas: Sobre, Disciplinas, Disciplinas por habilitação, Requisitos, Currículos, Importações, Alterações, Ajustes manuais, Disciplinas para outros cursos; esquema 3; metadados de manifesto/diário; abas técnicas `_nova_*`/`_anterior_*`); G `DISCIPLINAS` (base única, abas `DISCIPLINAS`, `OFERTA_HABILITACAO`, `HISTORICO`, `DICIONARIO`, `LEIA-ME`; PK `disc_<UUID>`; código único entre não substituídas; universo `IP`/`IP_PARA_OUTRAS`/`OUTRA_PARA_IP`/`EXTERNA`; situação Ativa/Fora da estrutura atual/Excluída/Substituída); G `GRADE_HORARIA_PREENCHIMENTO`, `INDEX_GRADE_HORARIA_VERSOES_ANTERIORES`, pastas `BACKUP_GRADES_ANTERIORES` e `AUDITORIA_GRADES_ANTERIORES`; L `PERMISSOES_DE_ACESSO` aba `ESTRUTURA_CURRICULAR` (perfil vazio/desconhecido = **leitor**).
- **Importação do Júpiter:** CSV/PDF lidos no navegador (`pdfjs`, OCR `tesseract.js`), enviados em lotes guardados em Script Properties; preparação em abas `_nova_*` e ativação por manifesto — o próprio legado registra que isso "existe para compensar a falta de transação".
- **Camadas:** dados oficiais importados nunca são sobrescritos por ajustes; `Ajustes manuais` são sobreposição; "Disciplinas para outros cursos" têm identidade própria.

### 4.11 Grade Horária — planilha das secretarias, auditoria e visão pública

- **Planilha das secretarias (`GRADE_HORARIA_PREENCHIMENTO`):** abas PSA, PSC, PSE, PST, Interdepartamentais, Outras Unidades; cabeçalho na linha 3; dados 4–999; colunas C Código, D Nome, E Tipo (Obrigatória/Eletiva/Livre), F Modalidade, G Será oferecida, H Docente(s), I Semestre Ideal, J Créditos Aula, K Dia, L Início, M Fim (fórmula = início + créditos-aula horas), "Sala" por título; T+ práticas, nunca tocadas. Aba `Acesso` (aba → e-mails autorizados) aplicada como proteção de abas, reaplicada de hora em hora.
- **Validação (`onEdit`):** modalidade Prática → dia "Horário Variável" e início "-- : --"; **conflito**: eletiva/livre não pode sobrepor obrigatória do mesmo semestre ideal no mesmo dia (procura nas 6 abas) → apaga dia/início e anota; colagem > 50 linhas não é verificada.
- **Envio (Estrutura Curricular):** confere contagens com a prévia, faz cópia de segurança do arquivo, cria/reaproveita a auditoria do semestre, apaga B4:S999, grava C, D, E, I, J, M, renomeia o arquivo com o semestre. Tipo/semestre ideal preferem Psicólogo, depois Bacharelado, depois Licenciatura. **O semestre da grade vem do NOME do arquivo.**
- **Auditoria por semestre:** gatilhos instaláveis de edição e abertura; aba `Edições` (17 colunas: data, semestre, origem, e-mail, aba, célula, linha, coluna, campo, código, disciplina, valor anterior, valor novo, tipo, células no evento, observação, ID do evento) e `Aberturas`; colagens > 300 células viram resumo; e-mail só para contas do domínio.
- **Visão pública (`grade-horaria-visual` v2.1):** L planilha atual e cópias pelo índice; entra só linha com Será oferecida = SIM, modalidade ≠ Prática, semestre ideal 1–10, dia seg–sex, HH:mm válido com fim > início. Conteúdo da grade atual nunca em cache.

### 4.12 Módulos compartilhados, geradores de documentos e integrações

- **`shared/auditoria/Auditoria.gs` (núcleo copiado em Painel e Habilitações):** abas `EVENTOS_<ano>` (31 colunas, incluindo `seq`, `hash_anterior`, `hash` SHA-256 encadeado e `hash_alteracoes`), `ALTERACOES_<ano>` (antes/depois por campo), `SESSOES`, `RESUMO_DIARIO`, `PENDENCIAS`, `DICIONARIO`, `LEIA-ME`; resultados `OK`/`RECUSADO`/`CONFLITO`/`ERRO`/`NEGADO`; categorias e criticidades fixas; códigos `OBJETO.ACAO` nunca reaproveitados. **Limite declarado:** se a gravação final da auditoria falhar depois da alteração, a alteração **não é desfeita** (não atômico). Se a planilha de auditoria não abrir **antes**, nada é alterado.
- **Geradores de documentos:** certificado de conclusão, ofício de encaminhamento de diploma (usa nome/gênero do Secretário Geral da aba `INFOS`), lista de formandos/convite (modelos Docs copiados a cada geração), ZIP de documentos, PDF da lista da Comunidade IPUSP, relatórios de análise de histórico (Docs temporários enviados à lixeira), recibos de e-mail dos formulários.
- **Integrações:** Júpiter (somente por arquivos exportados, sem API), Google Drive (pastas por aluno, provisórias por protocolo, backups e auditorias da grade), Gmail/MailApp (recibos, avisos, lotes), Google Docs (modelos), gatilhos de tempo/edição/abertura.

## 5. Contratos entre sistemas (quem escreve × quem lê)

| Recurso | Escritor(es) | Leitores | Risco |
|---|---|---|---|
| `PLANILHA_ALUNOS` | Comunidade IPUSP (ficha, fila de cadastro), Colação legado (autocadastro e pasta) | 5 formulários, Diplomas, Estrutura, Colação 2.0 | **escritores múltiplos**; leitura por título em uns e por posição em outros |
| `PERIODOS` | Painel dos servidores | Painel de Solicitações, formulários | posição fixa; datas como `Date` ou texto conforme o formulário |
| `ABERTURA_HABILITACOES` | formulário (linha nova) e gerenciador (J, K, L+) | Painel (K = `pendente`) | **J mistura comentário do aluno e observação da equipe**; Forms grava fora da trava |
| `TRANCAMENTO_TOTAL_MATRICULA` | formulário e gerenciador | Painel (col. A) | ver 4.7 |
| `EXCLUSAO_DISCIPLINAS` / `TRANCAMENTO_PARCIAL_MATRICULA` | formulário e gerenciador **ausente** | Painel (posição) | regra de tratamento desconhecida |
| `PEDIDOS_COLACAO` | formulário (4 abas), Pessoas (`DECISOES_CADASTRO`), Diplomas (`ENCAMINHAMENTOS`) | os três | um escritor por aba (bom desenho) |
| `EMISSAO_DIPLOMAS` | Diplomas (único escritor desde o encaminhador) | Painel, Colação 2.0 | exclusão física de linha |
| `REGRAS_CURRICULARES` | Painel (regras), Diplomas (`ANALISE_HISTORICO`) | Painel de Solicitações, Diplomas | duas aplicações escrevem na mesma planilha |
| `GRADE_HORARIA_PREENCHIMENTO` | secretarias (manual), Estrutura (envio), `Validacoes.gs` | Grade visual, auditoria | semestre derivado do nome do arquivo |

## 6. Lacunas formais (código ou regra ausente)

| ID | Lacuna | Impacto no modelo | Tratamento proposto |
|---|---|---|---|
| LAC-01 | Gerenciador de **Exclusão de Disciplinas** fora do repositório | estados e tratamento da equipe desconhecidos | modelar com estados mínimos `PENDENTE`/`CONCLUIDO` marcados **pendente de decisão do responsável** |
| LAC-02 | Gerenciador de **Trancamento Parcial** fora do repositório | idem | idem |
| LAC-03 | Formulário e gerenciador de **2ª via do BUSP** fora do repositório (só contagem no Painel: três textos de status) | estados inferidos só pelo Painel | tipo de solicitação registrado como extensão futura; estados do Painel como **evidência**, não regra |
| LAC-04 | Formulário e gerenciador de **Matrícula de Intercambistas** fora do repositório | subperíodos inclusão/exclusão conhecidos só pelo Painel de Solicitações | idem |
| LAC-05 | **Formulário de Colação legado** (em uso) privado e fora do Git | contrato só pela documentação `MODELO_DE_DADOS.md` seções A–E | migração precisa de inventário próprio antes do corte |
| LAC-06 | **Formulário de Abertura de Habilitação v1.0** e gerenciador v1.0 fora do Git (substituídos) | linhas antigas gravadas por eles e pelo Google Forms | importar marcando origem |
| LAC-07 | **Gerenciador de Trancamento Total v1.0** em uso fora do Git (ID literal) | comportamento real em produção não auditável | idem |
| LAC-08 | **Painel dos servidores 1.3** em produção tem IDs literais fora do Git | — | não afeta o modelo |
| LAC-09 | **Gerenciador de Ofícios e Modelos**: só ideia | — | não modelar como sistema; prever extensão |
| LAC-10 | Análise de histórico da **Licenciatura** "não implementada" | regra ausente | `reg_ruleset` aceita a habilitação; motor marca `CONFERIR` |
| LAC-11 | Retenção, base legal e acesso aos dados de auditoria marcados "A VALIDAR INSTITUCIONALMENTE" | política de retenção indefinida | coluna de retenção só após a decisão P-14 (não incluída no DDL) |
| LAC-12 | Valores reais distintos das colunas de situação nunca levantados (proibido ler planilhas reais nesta rodada) | mapeamento de estados legados incompleto | tabela de mapeamento `mig_mapa_valor` preenchida na migração, com aprovação |
| LAC-13 | Volumes reais (linhas por planilha) desconhecidos | dimensionamento | medição com dados sintéticos e parâmetros (ver I) |
