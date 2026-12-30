# Contratos do Worker (comandos e consultas)

Convenções: toda requisição autenticada (cookie de sessão → `ace_sessao`); comandos exigem cabeçalho `Idempotency-Key` (16–128 caracteres); respostas de erro `{ "erro": CODIGO, "mensagem": texto }`. **Cada comando = um único batch atômico.** Ordem padrão do batch: asserções → negócio → auditoria → jobs → idempotência.

## Códigos de erro (vindos do banco ou do serviço)

| Código | Origem | HTTP |
|---|---|---|
| `NAO_AUTENTICADO` | serviço | 401 |
| `NAO_AUTORIZADO` | serviço / `sys_assercao` | 403 |
| `CONFLITO_VERSAO` | `sys_assercao` | 409 |
| `IDEMPOTENCIA_CORPO_DIFERENTE` | serviço (`hash_requisicao` diverge) | 422 |
| `JANELA_FECHADA` | `sys_assercao` | 409 |
| `DUPLICIDADE` | `sys_assercao` (política BLOQUEAR) / UNIQUE | 409 |
| `CONFIRMACAO_NECESSARIA` | serviço (política CONFIRMAR) | 409 |
| `TRANSICAO_INVALIDA`, `MOTIVO_OBRIGATORIO`, `ESTADO_INICIAL_INVALIDO`, `TIPO_INATIVO`, `LIMITE_ITENS` | gatilhos | 422 |
| `APPEND_ONLY`, `EXCLUSAO_FISICA_PROIBIDA`, `CAMPO_IMUTAVEL`, `VERSAO_NAO_INCREMENTADA` | gatilhos (indicam defeito do serviço) | 500 |
| `RULESET_IMUTAVEL`, `GRADE_IMUTAVEL`, `SUBMISSAO_RATIFICADA_IMUTAVEL` | gatilhos | 409 |
| `DOCUMENTO_INVALIDO` | gatilho `doc_arquivo` | 422 |

## Comandos

| Comando | Permissão | Batch (resumo) | Eventos | Jobs |
|---|---|---|---|---|
| `POST /sol/{tipo}` submeter | `solicitacao.submeter` | asserção janela aberta (`per_janela` SUBMISSAO contém agora) · asserção duplicidade conforme política · `UPDATE sol_protocolo_seq` (upsert) · `INSERT sol_solicitacao` (protocolo lido da seq no mesmo batch) · `sol_versao` 1 · `sol_item_disciplina`* · `sol_det_*` · `sol_habilitacao_pedida`* | `SOLICITACAO.CRIAR` | `EMAIL_RECIBO` |
| `POST /sol/{id}/versoes` corrigir | dono + `solicitacao.submeter` | asserção versão · asserção estado ∈ {estado inicial, EM_CORRECAO} · `sol_versao` n+1 · itens n+1 · `UPDATE sol_solicitacao versao_conteudo` (+transição EM_CORRECAO→RECEBIDO na colação) | `SOLICITACAO.CORRIGIR` | `EMAIL_RECIBO` |
| `POST /sol/{id}/transicoes` | permissão da transição em `sol_transicao` | asserção versão · `UPDATE estado_codigo, atualizado_por, motivo_transicao` (gatilho grava histórico) · `concluido_em` quando terminal | `SOLICITACAO.TRANSICIONAR` + `aud_alteracao(estado)` | `EMAIL_*` conforme `ntf_modelo` |
| `POST /sol/{id}/comentarios` | dono (ALUNO) ou `solicitacao.tratar` (EQUIPE) | `INSERT sol_comentario` | `SOLICITACAO.COMENTAR` | opcional `EMAIL_COMENTARIO` |
| `POST /pessoas/{id}` editar | `pessoa.editar` | asserção versão · `UPDATE pes_pessoa` · encerrar/criar `pes_identificador` | `PESSOA.ALTERAR` (+alterações mascaradas nível ≥3) | — |
| `POST /colacao/cadastro/decisoes` | `pessoa.decidir_cadastro` | `col_decisao_cadastro` · (VINCULAR) encerra identificador antigo + cria novo · (CRIAR) `pes_pessoa`+identificadores+vínculo · `UPDATE sol_det_colacao situacao_cadastro` | `CADASTRO.DECIDIR` | `EMAIL_DECISAO` (REJEITAR) |
| `POST /colacao/processos/{id}/etapas` | permissão em `col_transicao` | asserção versão · `UPDATE col_processo etapa` (gatilho histórico) | `COLACAO.TRANSICIONAR` | `EMAIL_*`, `GERAR_DOCUMENTO` |
| `POST /acesso/atribuicoes` · `DELETE` (=revogar) | `acesso.administrar` | `INSERT`/`UPDATE ace_atribuicao` · (revogar) `UPDATE ace_sessao revogada_em` das sessões da pessoa se ficar sem papel | `ACESSO.CONCEDER` / `ACESSO.REVOGAR` | — |
| `PUT /periodos/{id}` | `periodo.configurar` | asserção versão · `UPDATE per_janela` (gatilho anti-sobreposição) | `PERIODO.ALTERAR` | — |
| `POST /curriculo/importacoes/{id}/ativar` | `curriculo.importar` | asserção PREPARADA+versão · aplica `aca_importacao_alteracao` · `UPDATE aca_importacao ATIVADA` | `CURRICULO.IMPORTAR` | — |
| `POST /regras/{id}/ativar` | `regra.ativar` | asserção versão · `UPDATE reg_ruleset` anterior ATIVO→INATIVO · RASCUNHO→ATIVO | `REGRA.ATIVAR` | — |
| `POST /grade/{id}/submissoes` | `grade.editar_departamento` no escopo da unidade | `grd_submissao` | `GRADE.SUBMETER` | `EMAIL_GRADE` |
| `POST /grade/{id}/publicar` | `grade.publicar` | asserção sem conflitos abertos (se P-13 = bloquear) · `UPDATE grd_grade PUBLICADA` | `GRADE.PUBLICAR` | `EXPORTAR_PLANILHA_ESPELHO` |

## Endpoints do executor de integração (Apps Script, D-004)

Autenticação do executor: conta de serviço Google → `id_token` com `aud` do Worker, mapeada a uma pessoa técnica com papel `EXECUTOR_INTEGRACAO` (decisão de credencial pendente, P-15; **nenhuma credencial criada aqui**).

| Endpoint | Batch |
|---|---|
| `POST /int/jobs/reservar?max=N` | para cada job `PENDENTE` com `disponivel_em ≤ agora`: `UPDATE … SET estado='EM_EXECUCAO', lease_dono, lease_ate, tentativas+1, versao+1 WHERE id=? AND versao=?` + `INSERT int_tentativa` (perdedor da corrida recebe `CONFLITO_VERSAO` e pula) |
| `POST /int/jobs/{id}/concluir` | asserção `lease_dono` = executor e `estado='EM_EXECUCAO'` · `UPDATE int_job CONCLUIDO, resultado_json` · fecha `int_tentativa` · efeitos (ex.: `doc_arquivo.referencia_externa`, `ntf_mensagem ENVIADA`) · `aud_evento INTEGRACAO.JOB_CONCLUIR` · `sys_idempotencia(escopo='int.job.concluir', chave=job_id:tentativa)` |
| `POST /int/jobs/{id}/falhar` | idem; `PENDENTE` com `disponivel_em = agora + base·2^tentativas` ou `FALHOU` se esgotou |
| cron `expirar_leases` | `EM_EXECUCAO` com `lease_ate < agora` → `PENDENTE` + tentativa `LEASE_EXPIRADO` |

## Consultas

| Consulta | Permissão | Observação |
|---|---|---|
| `GET /sol/minhas` | `solicitacao.ler_propria` | filtro `solicitante_id = sessão`; nunca expõe comentários `INTERNO` nem `motivo_cadastro` |
| `GET /sol?tipo=&estado=` | `solicitacao.ler` (escopo SOL_TIPO) | paginação por (`submetida_em`, `id`) |
| `GET /pendencias` | `solicitacao.ler` | visão `sol_pendencias_por_tipo` |
| `GET /pessoas?q=` | `pessoa.ler` (sensível → `PESSOA.LER` auditado fora do batch) | busca no servidor, paginada (corrige ACE-11) |
| `GET /grade/publica/{semestre}` | público | visão `vw_grade_publica` |
| `GET /auditoria` | `auditoria.ler` | filtros por entidade/ator/período |
