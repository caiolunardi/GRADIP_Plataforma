# A1 — Fichas das planilhas (15 itens cada)

> Fase 2. Fichas montadas **exclusivamente a partir do código e da documentação do legado** (commit `a08959c`). Nenhuma planilha real foi aberta, lida ou exportada (proibição do mandato). Volume real de linhas: **não medido** (LAC-13). Destinos citam as tabelas da proposta (entregáveis D/F).

## 1. `ID_INDEX`

| Item | Conteúdo |
|---|---|
| 1. Chave lógica | ID_INDEX |
| 2. Finalidade | Catálogo de recursos: chave → ID de planilha/pasta por ambiente |
| 3. Abas | primeira aba (`Página1`) |
| 4. Colunas e localização | A Chave, B Tipo (`spreadsheet`/pasta), C ID de Produção, D Homologação (só com `AMBIENTE=homologacao`); achadas por título, sem acento/caixa |
| 5. Identificador de linha | Chave (texto único) |
| 6. Quem grava | responsável (manual) |
| 7. Quem lê | todos os sistemas |
| 8. Granularidade | 1 linha = 1 recurso lógico |
| 9. Classificação (níveis 0–4) | 1 (IDs internos) |
| 10. Validações existentes | chave repetida/sem ID = erro; tipo conferido só em alguns sistemas |
| 11. Concorrência | nenhuma (cache 10 min) |
| 12. Auditoria/histórico | nenhum |
| 13. Defeitos e riscos | IDs reais só em planilha (bom); tipo nem sempre conferido; homologação dependente de coluna |
| 14. Destino no novo modelo | `sys_recurso_externo` (chave, tipo, ambiente, referência) — valor nunca versionado |
| 15. Evidência | `docs/ARQUITETURA_GERAL.md` §1; `*/Configuracao.gs` |

## 2. `PLANILHA_ALUNOS`

| Item | Conteúdo |
|---|---|
| 1. Chave lógica | PLANILHA_ALUNOS |
| 2. Finalidade | Cadastro central de alunos (nº USP, nome, ingresso, e-mails, pasta) |
| 3. Abas | `Página1` (única) |
| 4. Colunas e localização | `Número USP`, `Nome do Aluno`, `Ingresso` (AAAA/S), `eMail`, `ID da Pasta`, `eMail Secundario`; formulários e Pessoas leem **por título**; Diplomas e Colação 2.0 leem **por posição** A,B,C,D,E,F |
| 5. Identificador de linha | nº USP de fato (sem unicidade garantida) |
| 6. Quem grava | Comunidade IPUSP (ficha, fila de cadastro), Colação legado (autocadastro, pasta) |
| 7. Quem lê | formulários, Diplomas, Estrutura, Colação 2.0 |
| 8. Granularidade | 1 linha = 1 aluno (esperado; duplicidade possível) |
| 9. Classificação (níveis 0–4) | 2 |
| 10. Validações existentes | Pessoas confere identidade da linha antes de salvar; Colação detecta e-mail/nº USP repetidos |
| 11. Concorrência | ScriptLock por projeto (não entre projetos) |
| 12. Auditoria/histórico | nenhum |
| 13. Defeitos e riscos | escritores múltiplos; duplicidade não impedida; e-mail secundário serve de identidade em uns e não em outros; ID de pasta Drive em célula |
| 14. Destino no novo modelo | `pes_pessoa`, `pes_identificador` (NUSP, EMAIL_USP, EMAIL_SECUNDARIO), `pes_vinculo` (ALUNO, ingresso), `doc_pasta_pessoa` |
| 15. Evidência | `busca-alunos/src/Codigo.gs`; `pedido-colacao-grau/src/ColacaoIdentidade.gs`; `DiplomasBackend.gs` l. 69–75 |

## 3. `PLANILHA_DOCENTES`

| Item | Conteúdo |
|---|---|
| 1. Chave lógica | PLANILHA_DOCENTES |
| 2. Finalidade | Cadastro de docentes |
| 3. Abas | primeira aba |
| 4. Colunas e localização | `N. USP`, `NOME`, `M / F`, `E-mail`, `TRATAMENTO` (fórmula ignorada), `ID da Pasta`, `eMail Secundario` (por título) |
| 5. Identificador de linha | nome+e-mail (identidade de linha) |
| 6. Quem grava | Comunidade IPUSP |
| 7. Quem lê | Comunidade IPUSP, Estrutura (auditoria), Painel (saudação/auditoria) |
| 8. Granularidade | 1 linha = 1 docente |
| 9. Classificação (níveis 0–4) | 2 |
| 10. Validações existentes | NOME e e-mail obrigatórios |
| 11. Concorrência | ScriptLock |
| 12. Auditoria/histórico | nenhum |
| 13. Defeitos e riscos | gênero usado para tratamento (Prof./Profª.) — dado pessoal com finalidade a validar |
| 14. Destino no novo modelo | `pes_pessoa`, `pes_vinculo` (DOCENTE, unidade), `pes_identificador` |
| 15. Evidência | `busca-alunos/src/Codigo.gs` (CABECALHOS_DOCENTES) |

## 4. `SERVIDORES`

| Item | Conteúdo |
|---|---|
| 1. Chave lógica | SERVIDORES |
| 2. Finalidade | Cadastro de servidores e de contas de setor |
| 3. Abas | primeira aba |
| 4. Colunas e localização | `E-MAIL`, `NOME`, `Setor`, `N.USP`, `TIPO` (SERVIDOR/SETOR), `ID da Pasta`, `eMail Secundario` |
| 5. Identificador de linha | nome+e-mail |
| 6. Quem grava | Comunidade IPUSP |
| 7. Quem lê | Comunidade IPUSP, Estrutura, Painel |
| 8. Granularidade | 1 linha = 1 servidor **ou** 1 setor (mistura de entidades) |
| 9. Classificação (níveis 0–4) | 2 (pessoa) / 0–1 (setor) |
| 10. Validações existentes | TIPO vazio → inferência por prefixo do nome |
| 11. Concorrência | ScriptLock |
| 12. Auditoria/histórico | nenhum |
| 13. Defeitos e riscos | entidade pessoa e unidade organizacional na mesma tabela; inferência frágil |
| 14. Destino no novo modelo | `pes_pessoa`+`pes_vinculo` (SERVIDOR) e `org_unidade`+`org_contato` (SETOR) |
| 15. Evidência | `busca-alunos/src/Codigo.gs` (INICIOS_NOME_SETOR) |

## 5. `PERMISSOES_DE_ACESSO`

| Item | Conteúdo |
|---|---|
| 1. Chave lógica | PERMISSOES_DE_ACESSO |
| 2. Finalidade | Lista de acesso por sistema da equipe |
| 3. Abas | uma aba por sistema: `PAINEL_SERVIDORES`, `ESTRUTURA_CURRICULAR`, `GERENCIADOR_HABILITACOES`, `EMISSAO_DIPLOMAS`, `PESSOAS_IPUSP` |
| 4. Colunas e localização | A N. USP, B Nome, C e-mail, D Observação, E Perfil (`LEITOR`/`ADMINISTRADOR`), linha 1 títulos |
| 5. Identificador de linha | e-mail (sem unicidade) |
| 6. Quem grava | responsável (manual) |
| 7. Quem lê | 5 sistemas da equipe |
| 8. Granularidade | 1 linha = 1 pessoa × sistema |
| 9. Classificação (níveis 0–4) | 2 |
| 10. Validações existentes | coringa/grupo/texto incompleto ignorado; e-mail repetido → menor perfil |
| 11. Concorrência | cache 60 s (revogação em até 1 min) |
| 12. Auditoria/histórico | nenhum (alterações na lista não são auditadas) |
| 13. Defeitos e riscos | **perfil desconhecido = leitor** (Painel, Estrutura) × **sem acesso** (Habilitações, Pessoas, Diplomas); sem vigência nem quem concedeu |
| 14. Destino no novo modelo | `ace_papel`, `ace_permissao`, `ace_papel_permissao`, `ace_atribuicao` (vigência, concedido_por, revogado_em) |
| 15. Evidência | `*/Acesso*.gs`; `abertura-habilitacoes/MODELO_DE_DADOS.md` §2 |

## 6. `PERIODOS`

| Item | Conteúdo |
|---|---|
| 1. Chave lógica | PERIODOS |
| 2. Finalidade | Janelas de abertura de cada formulário |
| 3. Abas | `Página1` (ou primeira) |
| 4. Colunas e localização | A identificação (texto exato), B link, C tipo (`sazonal`/`continuo`), D–G 1ª janela (data, hora), H–K 2ª janela, L não usada, M semestre da colação (AAAA/S), N–Q retificação (Exclusão) — **posição fixa** |
| 5. Identificador de linha | texto da coluna A |
| 6. Quem grava | Painel dos servidores |
| 7. Quem lê | Painel de Solicitações, formulários |
| 8. Granularidade | 1 linha = 1 formulário (2 janelas fixas) |
| 9. Classificação (níveis 0–4) | 0–1 |
| 10. Validações existentes | janela incompleta não vale; Exclusão exige retificação |
| 11. Concorrência | ScriptLock + conferência de que a linha ainda é do formulário |
| 12. Auditoria/histórico | auditoria do Painel (antes/depois) |
| 13. Defeitos e riscos | datas ora `Date` ora texto; colunas extras por formulário; só 2 janelas por ano; identificação por texto |
| 14. Destino no novo modelo | `sol_tipo` + `per_janela` (n janelas, `abre_em`/`fecha_em` com fuso) + `per_janela_atributo` |
| 15. Evidência | `painel-servidores/src/ConfigFormulario*.gs`; `painel-solicitacoes/src/Codigo.gs` |

## 7. `REGRAS_CURRICULARES`

| Item | Conteúdo |
|---|---|
| 1. Chave lógica | REGRAS_CURRICULARES |
| 2. Finalidade | Regras versionadas para contagem de créditos e análise de histórico |
| 3. Abas | `README`, `CURRICULOS`, `REQUISITOS_NUMERICOS`, `DISCIPLINAS`, `GRUPOS_REGRAS`, `ANALISE_HISTORICO`, `DICIONARIO`, `AUDITORIA_REGRAS_CURRICULARES` |
| 4. Colunas e localização | snake_case por título (ex.: `ruleset_id`, `status`, `revisao`; `requisito_id`, `criterio`, `operador`, `valor`) |
| 5. Identificador de linha | IDs estáveis por entidade |
| 6. Quem grava | Painel (regras), Diplomas (`ANALISE_HISTORICO`) |
| 7. Quem lê | Painel de Solicitações (só ATIVO), Diplomas |
| 8. Granularidade | 1 linha = 1 ruleset/requisito/regra/grupo/análise |
| 9. Classificação (níveis 0–4) | 1 (regras) / 3 (`ANALISE_HISTORICO`: nº USP, nome, dados extraídos) |
| 10. Validações existentes | cabeçalhos obrigatórios; `snapshotToken`; validação de ruleset |
| 11. Concorrência | `snapshotToken` SHA-256 + ScriptLock |
| 12. Auditoria/histórico | `AUDITORIA_REGRAS_CURRICULARES` (PREPARADA/CONFIRMADA/FALHOU) + núcleo do Painel |
| 13. Defeitos e riscos | exclusão física de requisito/disciplina/grupo; dado pessoal de alto impacto na mesma planilha das regras |
| 14. Destino no novo modelo | `reg_ruleset`, `reg_requisito_numerico`, `reg_regra_disciplina`, `reg_grupo`, `sys_dominio_valor`, `reg_analise_historico` |
| 15. Evidência | `ConfigRegrasCurricularesRepository.gs` l. 27–90 |

## 8. `DISCIPLINAS`

| Item | Conteúdo |
|---|---|
| 1. Chave lógica | DISCIPLINAS |
| 2. Finalidade | Base única de disciplinas |
| 3. Abas | `DISCIPLINAS`, `OFERTA_HABILITACAO`, `HISTORICO`, `DICIONARIO`, `LEIA-ME` |
| 4. Colunas e localização | snake_case por título (40 colunas: `disciplina_id`, `codigo`, `codigos_anteriores`, `universo`, créditos, CH, `situacao`, `substituida_por`, `revisao`…) |
| 5. Identificador de linha | `disciplina_id` = `disc_` + UUID |
| 6. Quem grava | Estrutura (migração) |
| 7. Quem lê | Exclusão, Trancamento Parcial, grade |
| 8. Granularidade | 1 linha = 1 disciplina; oferta = disciplina × currículo |
| 9. Classificação (níveis 0–4) | 0 |
| 10. Validações existentes | código único entre não substituídas; migração recusa duplicidade |
| 11. Concorrência | ScriptLock; escrita por aba (não transacional) |
| 12. Auditoria/histórico | aba `HISTORICO` (CRIADA/ALTERADA por campo) |
| 13. Defeitos e riscos | escrita em 3 abas sem transação; formulários aceitam código fora do cadastro com nome digitado |
| 14. Destino no novo modelo | `aca_disciplina`, `aca_disciplina_codigo`, `aca_oferta_curricular`, `aud_*` |
| 15. Evidência | `estrutura-curricular/src/BaseDisciplinas.gs` |

## 9. `ESTRUTURA_CURRICULAR`

| Item | Conteúdo |
|---|---|
| 1. Chave lógica | ESTRUTURA_CURRICULAR |
| 2. Finalidade | Base curricular importada do Júpiter + ajustes |
| 3. Abas | Sobre, Disciplinas, Disciplinas por habilitação, Requisitos, Currículos, Importações, Alterações, Ajustes manuais, Disciplinas para outros cursos (+ `_nova_*`, `_anterior_*`, metadados) |
| 4. Colunas e localização | por título (dicionário em `Esquema.gs`) |
| 5. Identificador de linha | código Júpiter / currículo / identificador próprio (outros cursos) |
| 6. Quem grava | Estrutura Curricular |
| 7. Quem lê | Estrutura Curricular |
| 8. Granularidade | várias granularidades por aba |
| 9. Classificação (níveis 0–4) | 0–1 |
| 10. Validações existentes | esquema 3; manifesto; diário de gravação |
| 11. Concorrência | ScriptLock + manifesto + diário (compensam ausência de transação) |
| 12. Auditoria/histórico | abas Importações e Alterações |
| 13. Defeitos e riscos | complexidade técnica para simular transação |
| 14. Destino no novo modelo | `aca_curso`, `aca_habilitacao`, `aca_curriculo`, `aca_oferta_curricular`, `aca_requisito`, `aca_importacao`, `aca_importacao_alteracao`, `aca_ajuste_manual` |
| 15. Evidência | `docs/sistemas/estrutura-curricular/MODELO_DE_DADOS.md` |

## 10. `EXCLUSAO_DISCIPLINAS`

| Item | Conteúdo |
|---|---|
| 1. Chave lógica | EXCLUSAO_DISCIPLINAS |
| 2. Finalidade | Pedidos de exclusão de disciplinas |
| 3. Abas | `Respostas ao formulário 1` |
| 4. Colunas e localização | **posição fixa** A carimbo, B e-mail, C nº USP, D nome, F ano, G curso(s), H concluirá?, I ciência, J `CÓDIGO - Nome`, K turma, L Pedido ID, P observações, Q–S fluxo antigo, T situação |
| 5. Identificador de linha | `Pedido ID` (só linhas novas); linhas antigas = 1 pedido cada |
| 6. Quem grava | formulário (A–P), gerenciador ausente (T) |
| 7. Quem lê | Painel (B, J, T), gerenciador ausente (L, T) |
| 8. Granularidade | 1 linha = 1 disciplina de um pedido |
| 9. Classificação (níveis 0–4) | 2 |
| 10. Validações existentes | ver regras EXC-* |
| 11. Concorrência | ScriptLock (formulário) |
| 12. Auditoria/histórico | nenhum |
| 13. Defeitos e riscos | sem duplicidade conferida; situação texto livre; gerenciador ausente (LAC-01) |
| 14. Destino no novo modelo | `sol_solicitacao` (tipo EXCLUSAO_DISCIPLINAS) + `sol_item_disciplina` + `sol_det_exclusao` |
| 15. Evidência | `exclusao-disciplinas/formulario/src/Codigo.gs` l. 38–90 |

## 11. `TRANCAMENTO_PARCIAL_MATRICULA`

| Item | Conteúdo |
|---|---|
| 1. Chave lógica | TRANCAMENTO_PARCIAL_MATRICULA |
| 2. Finalidade | Pedidos de trancamento parcial |
| 3. Abas | primeira aba |
| 4. Colunas e localização | por título: `Situação do Pedido`, carimbo, e-mail, `Número USP`, `Nome`, créditos, menos de 12?, concluirá?, `Disciplina 1…6`, `Justificativa`, declaração |
| 5. Identificador de linha | nenhum (sem ID de pedido) |
| 6. Quem grava | formulário; gerenciador ausente |
| 7. Quem lê | Painel (col. 1 e 6 por posição) |
| 8. Granularidade | 1 linha = 1 pedido (disciplinas em colunas) |
| 9. Classificação (níveis 0–4) | 2 |
| 10. Validações existentes | ver regras TPA-* |
| 11. Concorrência | ScriptLock (formulário) |
| 12. Auditoria/histórico | nenhum |
| 13. Defeitos e riscos | sem ID; contagem do Painel por posição diverge do formulário por título |
| 14. Destino no novo modelo | `sol_solicitacao` (TRANCAMENTO_PARCIAL) + `sol_item_disciplina` + `sol_det_trancamento_parcial` |
| 15. Evidência | `trancamento-parcial/formulario/src/Codigo.gs` l. 80–120 |

## 12. `TRANCAMENTO_TOTAL_MATRICULA`

| Item | Conteúdo |
|---|---|
| 1. Chave lógica | TRANCAMENTO_TOTAL_MATRICULA |
| 2. Finalidade | Pedidos de trancamento total |
| 3. Abas | primeira aba |
| 4. Colunas e localização | por título: `Situação`, carimbo, e-mail, `Nome Completo`, `Número USP`, `Ano de Ingresso`, `E-mail para contato`, `Justificativa`, confirmação; gerenciador cria `Data de Conclusão`, `Registro ID`, `Versão`, `E-mail Enviado` |
| 5. Identificador de linha | `Registro ID` (UUID, gerenciador) |
| 6. Quem grava | formulário e gerenciador |
| 7. Quem lê | Painel (col. A) |
| 8. Granularidade | 1 linha = 1 pedido |
| 9. Classificação (níveis 0–4) | 2 |
| 10. Validações existentes | pendente do mesmo e-mail exige confirmação |
| 11. Concorrência | ScriptLock + Versão + reserva de e-mail |
| 12. Auditoria/histórico | nenhum |
| 13. Defeitos e riscos | gerenciador sem autorização no servidor; v1.0 em uso fora do Git |
| 14. Destino no novo modelo | `sol_solicitacao` (TRANCAMENTO_TOTAL) + `sol_det_trancamento_total` |
| 15. Evidência | `trancamento-total/*/src/Codigo.gs` |

## 13. `ABERTURA_HABILITACOES`

| Item | Conteúdo |
|---|---|
| 1. Chave lógica | ABERTURA_HABILITACOES |
| 2. Finalidade | Pedidos de abertura de Bacharelado/Licenciatura |
| 3. Abas | `Respostas ao formulário 2` (atual), `2021 - 2022` (histórica, só leitura) |
| 4. Colunas e localização | A–K título+posição exatos; L+ `Registro ID`, `Versão`, `E-mail Enviado`, `Data de Conclusão` por título |
| 5. Identificador de linha | `Registro ID` (UUID) |
| 6. Quem grava | formulário (linha nova), gerenciador (J, K, L+), Google Forms (legado) |
| 7. Quem lê | Painel (K) |
| 8. Granularidade | 1 linha = 1 pedido (pode pedir as duas habilitações) |
| 9. Classificação (níveis 0–4) | 2 |
| 10. Validações existentes | esquema exato; observações ≤ 2.000 |
| 11. Concorrência | ScriptLock + Versão + reserva de e-mail com marca |
| 12. Auditoria/histórico | núcleo de auditoria (`AUDITORIA_ABERTURA_HABILITACOES`) |
| 13. Defeitos e riscos | coluna J mistura aluno e equipe; reabrir mantém data de conclusão; histórico sem ID |
| 14. Destino no novo modelo | `sol_solicitacao` (ABERTURA_HABILITACAO) + `sol_habilitacao_pedida` + `sol_comentario` (autor aluno × equipe) |
| 15. Evidência | `abertura-habilitacoes/MODELO_DE_DADOS.md` |

## 14. `SEGUNDA_VIA_BUSP`

| Item | Conteúdo |
|---|---|
| 1. Chave lógica | SEGUNDA_VIA_BUSP |
| 2. Finalidade | Pedidos de 2ª via do Bilhete USP |
| 3. Abas | desconhecidas (código ausente) |
| 4. Colunas e localização | Painel lê col. 4 (nome) e col. 9 (status) por posição |
| 5. Identificador de linha | desconhecido |
| 6. Quem grava | formulário ausente (LAC-03) |
| 7. Quem lê | Painel |
| 8. Granularidade | desconhecida |
| 9. Classificação (níveis 0–4) | 2 |
| 10. Validações existentes | desconhecidas |
| 11. Concorrência | desconhecida |
| 12. Auditoria/histórico | desconhecido |
| 13. Defeitos e riscos | sistema inteiro fora do Git |
| 14. Destino no novo modelo | tipo futuro `SEGUNDA_VIA_BUSP` em `sol_tipo` (estados a decidir) |
| 15. Evidência | `painel-servidores/src/Code.gs` l. 32–38 |

## 15. `MATRICULA_INTERCAMBISTAS`

| Item | Conteúdo |
|---|---|
| 1. Chave lógica | MATRICULA_INTERCAMBISTAS |
| 2. Finalidade | Inclusão/exclusão de disciplinas de intercambistas |
| 3. Abas | desconhecidas |
| 4. Colunas e localização | Painel lê col. 1 (situação), 4 (tipo `inclusao`/`exclusao`), 5 (e-mail) |
| 5. Identificador de linha | desconhecido |
| 6. Quem grava | formulário ausente (LAC-04) |
| 7. Quem lê | Painel |
| 8. Granularidade | desconhecida |
| 9. Classificação (níveis 0–4) | 2 |
| 10. Validações existentes | desconhecidas |
| 11. Concorrência | desconhecida |
| 12. Auditoria/histórico | desconhecido |
| 13. Defeitos e riscos | sistema inteiro fora do Git; público pode não ter conta `usp.br` |
| 14. Destino no novo modelo | tipo futuro `MATRICULA_INTERCAMBISTA` com subjanelas |
| 15. Evidência | `painel-servidores/src/Code.gs` l. 40–47; `painel-solicitacoes/src/Codigo.gs` |

## 16. `PEDIDOS_COLACAO`

| Item | Conteúdo |
|---|---|
| 1. Chave lógica | PEDIDOS_COLACAO |
| 2. Finalidade | Pedidos de colação protocolados (2.0) |
| 3. Abas | `PROTOCOLOS`, `VERSOES`, `DOCUMENTOS`, `EVENTOS`, `DECISOES_CADASTRO`, `ENCAMINHAMENTOS` |
| 4. Colunas e localização | por título; texto com apóstrofo; datas ISO 8601 com fuso |
| 5. Identificador de linha | `Protocolo ID` (UUID) + `Protocolo` `PCG-AAAAS-NNNNN` + `Chave de envio` |
| 6. Quem grava | formulário (4 abas), Pessoas (decisões), Diplomas (encaminhamentos) |
| 7. Quem lê | os três |
| 8. Granularidade | 1 linha = 1 pedido / versão / documento / evento / decisão / tentativa |
| 9. Classificação (níveis 0–4) | 3 (RG, documentos, telefone, procurador) |
| 10. Validações existentes | chave de envio idempotente; documentos com SHA-256; estados separados |
| 11. Concorrência | ScriptLock + chave de envio + releitura |
| 12. Auditoria/histórico | aba `EVENTOS` (só nomes de campos alterados) |
| 13. Defeitos e riscos | nenhum grave; numeração do protocolo pode recomeçar se linhas forem apagadas (mitigado no nome da pasta) |
| 14. Destino no novo modelo | `sol_solicitacao` (COLACAO_GRAU) + `sol_versao` + `doc_arquivo`/`doc_vinculo` + `col_decisao_cadastro` + `col_encaminhamento` + `aud_evento` |
| 15. Evidência | `pedido-colacao-grau/MODELO_DE_DADOS.md` §F |

## 17. `EMISSAO_DIPLOMAS`

| Item | Conteúdo |
|---|---|
| 1. Chave lógica | EMISSAO_DIPLOMAS |
| 2. Finalidade | Processo de cada aluno até o diploma |
| 3. Abas | `Diplomas`, `INFOS` |
| 4. Colunas e localização | 34 títulos exatos (ver 4.9); `INFOS`: tipos de arquivo + Secretário Geral (linha 2, C/D) |
| 5. Identificador de linha | `Registro ID` (UUID) + `Versão` |
| 6. Quem grava | Diplomas (único escritor, inclusive via encaminhador) |
| 7. Quem lê | Painel, Colação 2.0 |
| 8. Granularidade | 1 linha = 1 aluno × colação |
| 9. Classificação (níveis 0–4) | 3 |
| 10. Validações existentes | etapa exigida por ação; versão; extensões proibidas; upload ≤ 15 MB |
| 11. Concorrência | ScriptLock + Versão + reservas `ENVIANDO…` |
| 12. Auditoria/histórico | sem núcleo de auditoria; `ANALISE_HISTORICO` só para análise |
| 13. Defeitos e riscos | **exclusão física de linha sem auditoria**; etapas derivadas de 3 textos `OK`; dado de cargo (Secretário Geral) misturado com tipos de arquivo |
| 14. Destino no novo modelo | `col_colacao`, `col_processo`, `col_processo_habilitacao`, `doc_*`, `ntf_*`, `sys_parametro` (cargo vigente) |
| 15. Evidência | `emissao-diplomas/src/DiplomasBackend.gs` l. 1–120, 530–560 |

## 18. `GRADE_HORARIA_PREENCHIMENTO`

| Item | Conteúdo |
|---|---|
| 1. Chave lógica | GRADE_HORARIA_PREENCHIMENTO |
| 2. Finalidade | Planilha que as secretarias preenchem |
| 3. Abas | PSA, PSC, PSE, PST, Interdepartamentais, Outras Unidades, Acesso, Informações, DataBase |
| 4. Colunas e localização | linha 3 cabeçalho; C–M posição fixa; Sala por título; B:S escrita pelo envio |
| 5. Identificador de linha | linha da planilha (sem ID); código da disciplina |
| 6. Quem grava | Estrutura (envio), secretarias (manual), `Validacoes.gs` |
| 7. Quem lê | Grade visual, auditoria da grade |
| 8. Granularidade | 1 linha = 1 oferta (disciplina) no semestre |
| 9. Classificação (níveis 0–4) | 1 (docentes nomeados) |
| 10. Validações existentes | conflito obrigatória × optativa; prática; fórmula de fim |
| 11. Concorrência | proteção de abas; sem trava de edição concorrente |
| 12. Auditoria/histórico | auditoria por semestre (gatilho) |
| 13. Defeitos e riscos | semestre pelo nome do arquivo; colagem > 50 linhas sem validação; capacidade 996 linhas por aba |
| 14. Destino no novo modelo | `grd_grade`, `grd_oferta`, `grd_oferta_docente`, `grd_horario`, `grd_submissao` (fluxo departamental, proposto) |
| 15. Evidência | `EnvioGrade.gs`, `Validacoes.gs`, `Protecao.gs`, `grade-horaria-visual/src/Codigo.gs` |

## 19. `INDEX_GRADE_HORARIA_VERSOES_ANTERIORES`

| Item | Conteúdo |
|---|---|
| 1. Chave lógica | INDEX_GRADE_HORARIA_VERSOES_ANTERIORES |
| 2. Finalidade | Índice das cópias de grades de semestres anteriores (+ pasta `BACKUP_GRADES_ANTERIORES`) |
| 3. Abas | primeira aba |
| 4. Colunas e localização | A `Semestre` (AAAA/S), B `ID` (cópia), C `Auditoria_ID` |
| 5. Identificador de linha | Semestre |
| 6. Quem grava | Estrutura (envio) |
| 7. Quem lê | Grade visual |
| 8. Granularidade | 1 linha = 1 semestre |
| 9. Classificação (níveis 0–4) | 1 |
| 10. Validações existentes | — |
| 11. Concorrência | ScriptLock |
| 12. Auditoria/histórico | — |
| 13. Defeitos e riscos | IDs de arquivo em célula; cópia inteira do arquivo como versão |
| 14. Destino no novo modelo | `grd_grade` (situação ENCERRADA, imutável) + `doc_arquivo` (cópia de segurança) |
| 15. Evidência | `EnvioGrade.gs`; `AuditoriaGrade.gs` |

## 20. `AUDITORIA_GRADES_ANTERIORES`

| Item | Conteúdo |
|---|---|
| 1. Chave lógica | AUDITORIA_GRADES_ANTERIORES |
| 2. Finalidade | Pasta com uma planilha de auditoria por semestre |
| 3. Abas | `Sobre`, `Edições`, `Aberturas` |
| 4. Colunas e localização | 17 colunas em `Edições`; 3 em `Aberturas` |
| 5. Identificador de linha | `ID do evento` |
| 6. Quem grava | Estrutura (gatilhos) |
| 7. Quem lê | painel de auditoria da Estrutura |
| 8. Granularidade | 1 linha = 1 célula editada (ou resumo de colagem) |
| 9. Classificação (níveis 0–4) | 2 (e-mail de quem editou) |
| 10. Validações existentes | colagem > 300 células resumida |
| 11. Concorrência | ScriptLock |
| 12. Auditoria/histórico | é a própria auditoria |
| 13. Defeitos e riscos | e-mail ausente fora do domínio; valor anterior ausente em colagens |
| 14. Destino no novo modelo | `aud_evento` + `aud_alteracao` (origem `IMPORTACAO_LEGADO`, sem recalcular) |
| 15. Evidência | `AuditoriaGrade.gs` l. 40–50 |

## 21. AUDITORIA_PAINEL_SERVIDORES / AUDITORIA_ABERTURA_HABILITACOES

| Item | Conteúdo |
|---|---|
| 1. Chave lógica | AUDITORIA_PAINEL_SERVIDORES / AUDITORIA_ABERTURA_HABILITACOES |
| 2. Finalidade | Auditoria do núcleo comum |
| 3. Abas | `EVENTOS_<ano>`, `ALTERACOES_<ano>`, `SESSOES`, `RESUMO_DIARIO`, `PENDENCIAS`, `DICIONARIO`, `LEIA-ME` |
| 4. Colunas e localização | 31 + 10 colunas (texto puro) |
| 5. Identificador de linha | `evento_id` + `seq` + `hash` encadeado |
| 6. Quem grava | Painel; Gerenciador de Habilitações |
| 7. Quem lê | responsável |
| 8. Granularidade | 1 linha = 1 evento / 1 campo alterado |
| 9. Classificação (níveis 0–4) | 2 |
| 10. Validações existentes | códigos do dicionário; origem navegador × servidor |
| 11. Concorrência | ScriptLock; propriedade `AUDITORIA_ULTIMO_EVENTO` |
| 12. Auditoria/histórico | é a própria auditoria (selo encadeado) |
| 13. Defeitos e riscos | **não atômica**: alteração não é desfeita se a gravação da auditoria falhar depois |
| 14. Destino no novo modelo | `aud_evento`, `aud_alteracao`, `aud_dicionario_evento`, `aud_selo` — import sem recalcular hash (`hash_legado`) |
| 15. Evidência | `shared/auditoria/Auditoria.gs`; `docs/auditoria/MODELO.md` |

## 22. `SISTEMAS`

| Item | Conteúdo |
|---|---|
| 1. Chave lógica | SISTEMAS |
| 2. Finalidade | Lista dos projetos Apps Script (nome, aba de permissões, link `/exec`) |
| 3. Abas | `Página1` |
| 4. Colunas e localização | `SISTEMA`, `ABA_PERMISSOES`, `LINK_EXEC` |
| 5. Identificador de linha | SISTEMA |
| 6. Quem grava | responsável |
| 7. Quem lê | nenhum sistema (só a equipe) |
| 8. Granularidade | 1 linha = 1 projeto × ambiente |
| 9. Classificação (níveis 0–4) | 1 |
| 10. Validações existentes | — |
| 11. Concorrência | — |
| 12. Auditoria/histórico | — |
| 13. Defeitos e riscos | URLs internas; não lida por código |
| 14. Destino no novo modelo | `sys_modulo` (catálogo de módulos/aplicações) + `sys_recurso_externo` |
| 15. Evidência | `docs/ARQUITETURA_GERAL.md` §2 |

## 23. Recursos Drive e modelos (`PASTA_RAIZ_ALUNOS`, `PASTA_PROVISORIOS_COLACAO`, `TEMPLATE_*`, `BACKUP_GRADES_ANTERIORES`, `OFICIOS`)

| Item | Conteúdo |
|---|---|
| 1. Chave lógica | Recursos Drive e modelos (`PASTA_RAIZ_ALUNOS`, `PASTA_PROVISORIOS_COLACAO`, `TEMPLATE_*`, `BACKUP_GRADES_ANTERIORES`, `OFICIOS`) |
| 2. Finalidade | Armazenamento de documentos e modelos |
| 3. Abas | — |
| 4. Colunas e localização | — |
| 5. Identificador de linha | ID do Drive |
| 6. Quem grava | Diplomas, Colação, Estrutura |
| 7. Quem lê | Diplomas, Colação, Estrutura |
| 8. Granularidade | 1 pasta por aluno / protocolo |
| 9. Classificação (níveis 0–4) | 3 (documentos pessoais) |
| 10. Validações existentes | extensões proibidas, tamanho, SHA-256 (Colação 2.0) |
| 11. Concorrência | ScriptLock |
| 12. Auditoria/histórico | EVENTOS (Colação) |
| 13. Defeitos e riscos | arquivo enviado à lixeira em substituição; convenções de nome diferentes entre Colação e Diplomas |
| 14. Destino no novo modelo | Drive continua como armazenamento; banco guarda metadados e hash: `doc_arquivo`, `doc_vinculo`, `doc_modelo`, `doc_pasta_pessoa` |
| 15. Evidência | `pedido-colacao-grau/MODELO_DE_DADOS.md` §D; `DiplomasBackend.gs` |
