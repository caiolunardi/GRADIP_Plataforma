# B — Catálogo de regras rastreáveis

> Fase 3. Cada regra tem ID estável, enunciado, **classe**, evidência (arquivo do legado em `a08959c` ou decisão do alvo em `5827c1a`) e o tratamento proposto no modelo. **Comportamento do legado nunca é promovido a regra administrativa**: ele entra como `COD` (evidência) e, quando afeta direito de aluno ou ato administrativo, como `PEND` até o responsável decidir.

## Classes

| Classe | Significado | Efeito no modelo |
|---|---|---|
| `DOC` | Documentada na governança/documentação do legado ou do alvo | restrição técnica, sem valor de norma |
| `APR` | Aprovada pelo responsável (decisão registrada `D-xxx` no alvo) | obrigatória |
| `COD` | Confirmada em código do legado (comportamento observado) | parametrizável; nunca embutida como constante |
| `DEF` | Defeito ou risco do legado | **não** reproduzir; tem teste negativo quando aplicável |
| `PROP` | Proposta desta arquitetura | adotar se aprovada; reversível |
| `PEND` | Pendente de decisão do responsável | modelo suporta as alternativas; valor padrão conservador |

Uma regra pode combinar classes (ex.: `COD+PEND`: o código faz assim, mas é ato administrativo a confirmar).

## 1. Identidade, acesso e autorização (`ACE`)

| ID | Regra | Classe | Evidência | Tratamento |
|---|---|---|---|---|
| ACE-01 | Login Google (OIDC) validado no backend; e-mail do navegador nunca é identidade | APR | `Contexto/DECISOES.md` D-013 | `ace_sessao` criada só após validação do token no Worker |
| ACE-02 | Permissão verificada no backend por perfil/recurso/operação, não pelo menu | APR | D-010, D-012, D-013 | `ace_permissao(recurso, operacao)` + `ace_papel_permissao`; teste negativo V-SEG |
| ACE-03 | Revogação de acesso prevista | APR | D-013 | `ace_atribuicao.revogado_em`; checagem por requisição (sem cache longo) |
| ACE-04 | Sem senhas próprias | APR | D-013 | nenhuma coluna de senha |
| ACE-05 | Lista de e-mails autorizados por sistema; coringas, grupos e texto incompleto ignorados | COD | `*/Acesso*.gs` | `ace_atribuicao` exige pessoa identificada; sem curinga |
| ACE-06 | Perfil vazio/desconhecido = **LEITOR** (Painel, Estrutura) × **SEM_ACESSO** (Habilitações, Pessoas, Diplomas) | COD+DEF+PEND | `painel-servidores/src/AcessoPainel.gs`; `estrutura-curricular/src/Acesso.gs`; `abertura-habilitacoes/gerenciador/src/Acesso.gs` l. 23; `emissao-diplomas/src/DiplomasAcesso.gs` l. 29; `busca-alunos/src/PessoasAcesso.gs` l. 36 | proposta: **negar sempre** (fail closed) — papel inexistente não concede nada; decisão P-01 |
| ACE-07 | E-mail repetido na lista → menor perfil | COD | `PessoasAcesso.gs` | desnecessário: unicidade `(pessoa, papel, escopo)` ativa |
| ACE-08 | Revogação efetiva em até 60 s (cache) | COD | `AcessoPainel.gs` (cache 60 s) | sem cache de permissão no Worker ou TTL ≤ 60 s parametrizado (PROP) |
| ACE-09 | Salvar ficha de pessoa exige ADMINISTRADOR **e** ser editor da planilha | COD | `busca-alunos` v1.4 | permissão `pessoa.editar`; a segunda condição deixa de existir (planilha some) |
| ACE-10 | Gerenciador de Trancamento Total sem autorização no servidor | DEF | `docs/sistemas/trancamento-total/DADOS_E_SEGURANCA_GERENCIADOR.md` | toda operação do tipo exige `solicitacao.tratar` no escopo do tipo |
| ACE-11 | Comunidade IPUSP v1.3 entregava o cadastro inteiro ao navegador sem autorização de leitura | DEF | `busca-alunos` v1.3 (corrigido em PR v1.4) | leitura paginada, filtrada no servidor, auditada (`PESSOA.LER`) |
| ACE-12 | Aluno só vê os próprios pedidos | COD | `ColacaoPedidos.gs` `listarMeusPedidos` | consulta sempre filtrada por `pessoa_id` da sessão |
| ACE-13 | Escopo departamental (secretaria vê só o seu departamento) | DOC+PEND | `docs/FLUXO_GRADE_DEPARTAMENTAL_PREVIA.md` | `ace_atribuicao.escopo_tipo = 'UNIDADE'`; P-08 |
| ACE-14 | A lista de acesso é alterada sem auditoria | DEF | planilha `PERMISSOES_DE_ACESSO` (manual) | toda mudança em `ace_*` gera `aud_evento` na mesma unidade atômica |

## 2. Pessoas e cadastro (`PES`)

| ID | Regra | Classe | Evidência | Tratamento |
|---|---|---|---|---|
| PES-01 | Nº USP identifica o aluno; só dígitos, ≤ 15 | COD | `exclusao-disciplinas/formulario/src/Codigo.gs` | `pes_identificador(tipo='NUSP')` com CHECK de dígitos; único por tipo |
| PES-02 | Nº USP repetido no cadastro não é impedido | DEF | `ColacaoIdentidade.gs` (motivo `NUSP_REPETIDO`) | UNIQUE `(tipo, valor)` em `pes_identificador`; duplicidade de origem vai para `mig_divergencia` |
| PES-03 | Troca de e-mail nunca automática; exige decisão humana com motivo | COD | `busca-alunos` fila (`VINCULAR`) | `col_decisao_cadastro` + auditoria; identificador antigo encerrado (`valido_ate`), não apagado |
| PES-04 | CRIAR cadastro recusado se nº USP ou e-mail já existem | COD | fila de cadastro | constraint UNIQUE garante; recusa com erro de negócio |
| PES-05 | E-mail secundário vale como identidade no Trancamento, **não** na Colação | COD+PEND | formulários × `ColacaoIdentidade.gs` | `pes_identificador.uso_login` (0/1) por identificador; P-04 |
| PES-06 | Servidor e setor convivem na mesma planilha; setor inferido por prefixo do nome | DEF | `busca-alunos/src/Codigo.gs` | separar `pes_pessoa` × `org_unidade` |
| PES-07 | Gênero (M/F) usado para tratamento (Prof./Profª.) e documentos | COD+PEND | `PLANILHA_DOCENTES`, `INFOS`, ofício | campo `tratamento` livre opcional, nível 2; finalidade a validar (P-05) |
| PES-08 | Identidade CONFIRMADA na Colação só com exatamente uma linha do e-mail, nº USP preenchido e único; senão PENDENTE com motivo, sem revelar o motivo ao aluno | COD | `ColacaoIdentidade.gs` | `sol_det_colacao.situacao_cadastro` + `motivo_cadastro` (nível 2, não exposto ao aluno) |
| PES-09 | Uma pessoa pode ter vários vínculos (aluno, docente, servidor) | PROP | — | `pes_vinculo` N:1 `pes_pessoa` com vigência |

## 3. Períodos e janelas (`PER`)

| ID | Regra | Classe | Evidência | Tratamento |
|---|---|---|---|---|
| PER-01 | Formulário aberto se tipo começa com `cont` **ou** agora dentro de uma janela completa | COD | `painel-solicitacoes/src/Codigo.gs` | `per_janela` com `abre_em`/`fecha_em` (UTC) + `sol_tipo.modo_abertura` (`CONTINUO`/`JANELA`) |
| PER-02 | Janela incompleta nunca vale | COD | idem | `CHECK (abre_em IS NOT NULL AND fecha_em IS NOT NULL AND fecha_em > abre_em)` |
| PER-03 | Ano de 2 dígitos vira `20xx` | DEF | idem | não aceitar; datas ISO 8601 |
| PER-04 | No máximo 2 janelas por formulário | COD+DEF | `PERIODOS` D–K | n janelas por tipo/semestre |
| PER-05 | Exclusão exige datas de retificação além da janela | COD+PEND | `exclusao-disciplinas/formulario/src/Codigo.gs` | `per_janela.finalidade` (`SUBMISSAO`, `RETIFICACAO`); P-06 |
| PER-06 | Período reconferido no momento do envio (não só ao abrir a página) | COD | formulários | backend valida a janela na transação de submissão |
| PER-07 | Regra de abertura reimplementada por formulário | DEF | §4.1, 4.5–4.8 do inventário | função única no backend |
| PER-08 | Colação tem semestre (`AAAA/S`) associado à janela | COD | `PERIODOS` col. M | `per_janela.semestre_id` |
| PER-09 | Fuso horário fixo (America/Sao_Paulo) na comparação | COD | painel | armazenar UTC; exibir no fuso parametrizado `sys_parametro('fuso')` |

## 4. Solicitações — núcleo (`SOL`)

| ID | Regra | Classe | Evidência | Tratamento |
|---|---|---|---|---|
| SOL-01 | Todo pedido tem identificador estável próprio | PROP (COD em Colação, Habilitações, Trancamento Total; ausente em Parcial) | `Registro ID`, `Protocolo ID` | `sol_solicitacao.id` (UUID) + `protocolo` legível por tipo |
| SOL-02 | Submissão idempotente por chave gerada no cliente | COD (Colação) → PROP geral | `ColacaoPedidos.gs` (chave de envio) | `sys_idempotencia(escopo, chave, hash_requisicao, resposta)`; mesma chave + corpo diferente = erro |
| SOL-03 | Protocolo `PCG-AAAAS-NNNNN` atribuído depois de gravar, sequencial por colação | COD | `ColacaoPedidos.gs` l. 123 | `sol_protocolo_seq(tipo, semestre)` incrementado na mesma transação; UNIQUE `protocolo` |
| SOL-04 | Pedido pendente do mesmo aluno exige confirmação para novo envio | COD+PEND | `trancamento-total/formulario` (`confirmarNovoPedido`), Habilitações | `sol_tipo.politica_duplicidade` (`PERMITIR`, `CONFIRMAR`, `BLOQUEAR`); P-07 |
| SOL-05 | Exclusão e Trancamento Parcial não conferem duplicidade | DEF | §4.5, 4.6 | política explícita por tipo (SOL-04) |
| SOL-06 | Estado do pedido é texto livre comparado por substring (`conclu`) ou igualdade (`pendente`) | DEF | Habilitações gerenciador; Painel | `sol_estado` catálogo por tipo + FK; contadores por consulta única |
| SOL-07 | Transições de estado explícitas e verificadas no servidor | PROP (COD em Diplomas `exigirEtapa_`) | `DiplomasBackend.gs` | `sol_transicao(tipo, de, para, permissao)`; trigger/serviço recusa transição não cadastrada |
| SOL-08 | Concorrência otimista por versão | COD (Habilitações, Trancamento Total, Diplomas) | `exigirVersaoAtual_` `DiplomasBackend.gs` l. 482 | `versao` em toda tabela mutável; `UPDATE … WHERE versao = ?` + asserção de 1 linha |
| SOL-09 | Reabrir pedido mantém (Habilitações) ou limpa (Trancamento Total) a data de conclusão | COD+PEND | §4.4 × §4.7 | `sol_historico_estado` guarda todas as datas; `concluido_em` reflete último estado — P-09 |
| SOL-10 | Comentário do aluno e observação da equipe na mesma célula | DEF | Habilitações col. J | `sol_comentario(autor_tipo ALUNO/EQUIPE, visibilidade)` |
| SOL-11 | Linhas de pedido nunca apagadas | COD (Colação) → PROP geral | `pedido-colacao-grau/MODELO_DE_DADOS.md` | sem DELETE em `sol_*` (trigger); cancelamento é estado |
| SOL-12 | Disciplinas de um pedido: 1–6, sem repetição | COD+PEND | Exclusão, Parcial | `sol_item_disciplina` UNIQUE `(solicitacao, disciplina)`; limite em `sol_tipo.max_itens_disciplina`, conferido por gatilho (P-10) |
| SOL-13 | Código de disciplina fora do cadastro aceito com nome digitado | COD+PEND | Exclusão | `sol_item_disciplina.disciplina_id` NULL permitido + `codigo_informado`/`nome_informado` |
| SOL-14 | Exclusão grava uma linha por disciplina com `Pedido ID` repetido | COD | Exclusão l. 38–90 | normalizado: 1 solicitação × n itens |
| SOL-15 | Textos começando com `= + - @` neutralizados | COD | Exclusão l. 29 | desnecessário no banco (sem fórmula); manter na **exportação** para planilha |
| SOL-16 | Limites de texto: observações 2.000 (Habilitações, Colação) / 4.000 (Exclusão, Parcial, Total) | COD | `Utilidades.gs` l. 6; `Codigo.gs` l. 106/131/93 | CHECK `length()` parametrizado por tipo |
| SOL-17 | Trancamento Parcial: créditos 1–99; "menos de 12 créditos?" declarado pelo aluno | COD+PEND | `trancamento-parcial/formulario` | `sol_det_trancamento_parcial` (valores declarados, não calculados) |
| SOL-18 | Trancamento Total: justificativa opcional (cita Resolução CoG 3761/1990) | DOC+PEND | `trancamento-total/formulario` | campo opcional; regra normativa a confirmar (P-11) |
| SOL-19 | Declaração de ciência obrigatória ("exclusão irreversível", etc.) | COD | formulários | `sol_versao.declaracoes_json` + texto/versão do termo aceito |
| SOL-20 | Correção do pedido cria nova versão; versão 1 no envio | COD (Colação) → PROP geral | Colação | `sol_versao(solicitacao, numero, conteudo_json, hash)` |
| SOL-21 | Contadores de pendência devolvem 0 em erro | DEF | `painel-servidores/src/Code.gs` | erro visível; contagem por consulta indexada `(tipo, estado)` |
| SOL-22 | Exclusão/Parcial/BUSP/Intercambistas: estados reais desconhecidos | PEND | LAC-01..04 | estados mínimos `PENDENTE`→`CONCLUIDO`/`INDEFERIDO` como dado (P-02) |

## 5. Colação e diplomas (`COL`)

| ID | Regra | Classe | Evidência | Tratamento |
|---|---|---|---|---|
| COL-01 | Três estados independentes: recebimento, cadastro, encaminhamento | COD | `pedido-colacao-grau/MODELO_DE_DADOS.md` | colunas separadas em `sol_det_colacao` + `col_encaminhamento` |
| COL-02 | Etapas do processo: dados pessoais → histórico → colação → diploma | COD | `DiplomasBackend.gs` | `col_processo.etapa` com transições em `sol_transicao`-like (`col_transicao`) |
| COL-03 | Cada ação exige a etapa atual e a versão | COD | `exigirEtapa_`, `exigirVersaoAtual_` | asserção no batch |
| COL-04 | Excluir aluno do processo apaga a linha sem auditoria | DEF | `DiplomasBackend.gs` `excluirAluno` | exclusão lógica (`cancelado_em`, motivo) + auditoria |
| COL-05 | Análise de histórico consultiva: APTO / NAO_APTO / CONFERIR; "na dúvida, CONFERIR"; nulo ≠ zero | COD+DOC | `emissao-diplomas` histórico | `reg_analise_historico.resultado` CHECK; decisão humana em `col_processo` separada |
| COL-06 | Licenciatura sem análise automática | DOC (LAC-10) | — | resultado `CONFERIR` |
| COL-07 | Documentos: PDF/JPEG/PNG, ≤ 10 MB, ≤ 5 por envio, SHA-256 | COD | `ColacaoConfig.gs` l. 46–47 | `doc_arquivo` (mime, bytes, sha256) + limites em `sys_parametro` |
| COL-08 | Upload na equipe ≤ 15 MB | COD | `DiplomasBackend.gs` l. 51 | parâmetro distinto por origem |
| COL-09 | Documento reutilizado entre versões é referenciado, não copiado | COD | Colação `REUTILIZADO` | `doc_vinculo(arquivo, solicitacao_versao, origem)` |
| COL-10 | Encaminhamento à Diplomas em lote (≤ 25 por execução, gatilho 5 min) | COD | `DiplomasEncaminhador.gs` | `int_job` tipo `COLACAO_ENCAMINHAR` |
| COL-11 | E-mails em CCO ≤ 49; quota diária consultada | COD | `DiplomasBackend.gs` | `ntf_mensagem` + job; limite como parâmetro do adaptador |
| COL-12 | Secretário Geral (nome/gênero) mantido junto dos tipos de arquivo | DEF | aba `INFOS` | `sys_parametro` com vigência (`cargo.secretario_geral`) |
| COL-13 | Falha no recibo não desfaz o pedido | COD | Colação | recibo é job posterior; falha registrada em `int_tentativa` |

## 6. Currículo, disciplinas e regras curriculares (`ACA`/`REG`)

| ID | Regra | Classe | Evidência | Tratamento |
|---|---|---|---|---|
| ACA-01 | Código de disciplina único entre não substituídas | COD | `BaseDisciplinas.gs` | índice único parcial `WHERE situacao <> 'SUBSTITUIDA'` |
| ACA-02 | Códigos anteriores preservados | COD | `codigos_anteriores` | `aca_disciplina_codigo(disciplina, codigo, valido_ate)` |
| ACA-03 | Dado oficial importado nunca sobrescrito por ajuste manual | COD+DOC | Estrutura `Ajustes manuais` | `aca_ajuste_manual` como camada separada; visão efetiva = oficial ⊕ ajuste |
| ACA-04 | Importação do Júpiter é por arquivo, com prévia e ativação | COD | `Importacao.gs` | `aca_importacao` (PREPARADA/ATIVADA/DESCARTADA) + alterações; ativação em batch atômico |
| ACA-05 | Universo da disciplina: IP, IP_PARA_OUTRAS, OUTRA_PARA_IP, EXTERNA | COD | `DISCIPLINAS` | CHECK por domínio |
| ACA-06 | Tipo/semestre ideal preferem Psicólogo > Bacharelado > Licenciatura | COD+PEND | `EnvioGrade.gs` | `aca_oferta_curricular` por habilitação; prioridade como parâmetro (P-12) |
| REG-01 | Ruleset com status RASCUNHO/ATIVO/INATIVO e revisão | COD | `ConfigRegrasCurricularesRepository.gs` | `reg_ruleset(status, revisao)`; no máximo 1 ATIVO por currículo (índice parcial) — PROP |
| REG-02 | Só rulesets ATIVO alimentam o Painel do aluno | COD | `painel-solicitacoes` | consulta filtrada |
| REG-03 | Remoção de requisito/disciplina/grupo é física | DEF | `ConfigRegrasCurricularesRepository.gs` l. 547 | ruleset ATIVO imutável; edição só em RASCUNHO; nova revisão em vez de apagar |
| REG-04 | Contagem de créditos no navegador, sem enviar números | COD | `PainelContagemMotor.html` | mantido como cálculo de cliente; servidor não persiste (minimização) — PROP |

## 7. Grade horária (`GRD`)

| ID | Regra | Classe | Evidência | Tratamento |
|---|---|---|---|---|
| GRD-01 | Eletiva/Livre não pode sobrepor Obrigatória do mesmo semestre ideal, mesmo dia | COD+PEND | `Validacoes.gs` | verificação no serviço; violação vira pendência, não bloqueio silencioso (P-13) |
| GRD-02 | Modalidade Prática → "Horário Variável" | COD | `Validacoes.gs` | `grd_horario` opcional para práticas |
| GRD-03 | Fim = início + créditos-aula horas | COD | fórmula col. M | coluna calculada/validada (CHECK) |
| GRD-04 | Semestre da grade vem do nome do arquivo | DEF | `EnvioGrade.gs` | `grd_grade.semestre_id` FK |
| GRD-05 | Colagem > 50 linhas sem validação | DEF | `Validacoes.gs` | validação no servidor para qualquer volume |
| GRD-06 | Visão pública: só Será oferecida = SIM, não prática, semestre 1–10, seg–sex, HH:mm válido | COD | `grade-horaria-visual` | visão `vw_grade_publica` |
| GRD-07 | Grade em edição ≠ grade publicada; ratificação gera versão imutável | DOC+PEND | `FLUXO_GRADE_DEPARTAMENTAL_PREVIA.md` | `grd_grade.situacao` + `grd_submissao` versionada (P-08) |
| GRD-08 | Lançamento no Júpiter permanece manual | DOC | idem | nenhuma integração; exportação |

## 8. Auditoria, integração e operação (`AUD`/`INT`)

| ID | Regra | Classe | Evidência | Tratamento |
|---|---|---|---|---|
| AUD-01 | Alteração de negócio e auditoria na mesma transação; falha na auditoria rejeita a escrita | DOC (alvo) + PROP | `docs/AUDITORIA_GRADIP_PREVIA.md` | batch único (verificado em G) |
| AUD-02 | Auditoria legada não atômica (alteração fica se a auditoria falhar depois) | DEF | `shared/auditoria/Auditoria.gs`; `docs/auditoria/MODELO.md` | não reproduzir |
| AUD-03 | Encadeamento SHA-256 dos eventos | COD | `Auditoria.gs` | selagem assíncrona (`aud_selo`) para não serializar escritas — PROP |
| AUD-04 | Códigos de evento `OBJETO.ACAO` nunca reaproveitados | COD | `docs/auditoria/MODELO.md` | `aud_dicionario_evento` sem DELETE |
| AUD-05 | Leituras/telemetria não bloqueiam páginas | DOC | alvo | eventos de leitura fora da transação crítica |
| AUD-06 | Retenção "A VALIDAR INSTITUCIONALMENTE" | DOC+PEND | LAC-11 | coluna de retenção não incluída no DDL até a decisão P-14 |
| AUD-07 | Não coletar justificativas, dados civis, arquivos, tokens em auditoria | DOC | alvo | `aud_alteracao` registra só campos ≤ nível 2; nível 3 mascarado (hash) |
| INT-01 | Navegador não chama Apps Script; Apps Script é executor auxiliar assíncrono | APR | D-004 | fila `int_job` + endpoint autenticado |
| INT-02 | E-mail com reserva `ENVIANDO…` e confirmação posterior | COD | `Pedidos.gs` l. 21 | `int_job` com `lease_ate`, estados e chave idempotente |
| INT-03 | Sem dados reais nem gravação institucional no beta | APR | D-002, D-013 | este trabalho usa só dados sintéticos |

## 9. Matriz de pendências originadas aqui

As decisões `P-xx` são detalhadas em `L_RISCOS_PENDENCIAS.md`. Resumo: P-01 perfil desconhecido; P-02 estados dos tipos sem gerenciador; P-04 e-mail secundário como login; P-05 finalidade de gênero/tratamento; P-06 retificação; P-07 política de duplicidade; P-08 escopo e ratificação departamental; P-09 data de conclusão ao reabrir; P-10 limite de disciplinas; P-11 justificativa no trancamento total; P-12 prioridade de habilitação na grade; P-13 conflito de grade bloqueia ou alerta; P-14 retenção de auditoria.

## 10. Contagem (calculada sobre as linhas desta tabela)

Total: **95 regras**. Agrupamento pela classe dominante (ordem de precedência DEF > PEND > APR > COD puro > demais):

| Classe dominante | Regras |
|---|---|
| DEF (inclui `COD+DEF`, `COD+DEF+PEND`) | 19 |
| PEND (`COD+PEND`, `DOC+PEND`, `PEND`) | 15 |
| APR | 6 |
| COD puro | 41 |
| DOC, PROP e `COD→PROP` | 14 |

(P-03 = escolha do provedor de banco, originada na Fase 7.)
