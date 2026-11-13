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
